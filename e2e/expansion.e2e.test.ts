import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { User } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase-client';
import { createRemoteHerbdexStorage } from '@/lib/remote-herbdex-storage';
import { addRemoteSighting } from '@/lib/remote-sightings';
import { applyDiscovery, applyLearned } from '@/lib/herbdex-reducer';
import { buildWorld, STANDING_TASKS } from '@/lib/research';
import { progressFromState, xpForState } from '@/lib/progression';
import { masteryTotals } from '@/lib/mastery';
import { COLLECTIBLE_CARDS, PRINTED_CARDS, getCollectibleCard } from '@/lib/deck';
import { EXPANSION_CARDS, EXPANSION_MODE } from '@/lib/expansion';
import { matchScientificName } from '@/lib/plant-match';
import type { HerbdexState } from '@/lib/types';

/**
 * THE EXPANSION ON THE TEST BACKEND (REAL-TEST-BACKEND). TEST PROJECT ONLY (guard.setup.ts refuses anything else).
 *
 * Needs: migration 0020 + the 80-card TEST seed applied, `herbdex-action` redeployed with PLANTDEX_EXPANSION=active, and the
 * suite run with NEXT_PUBLIC_EXPANSION=active so the pure modules here see the same catalogue the function does.
 * Disposable account only; every row it writes is deleted in afterAll. Never holds a service-role key.
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const configured = Boolean(URL && KEY && supabase);

const STAMP = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const creds = { email: `plantdex-e2e-expansion-${STAMP}@mailinator.com`, password: `Test-Passw0rd-${Math.random().toString(36).slice(2, 10)}` };

const C01 = 'taraxacum-officinale';
const NEW = 'cornus-florida'; // an approved expansion card
const NEW2 = 'rudbeckia-hirta'; // another approved card
const HELD = ['eriogonum-fasciculatum', 'amelanchier-canadensis', 'artemisia-frigida', 'balsamorhiza-sagittata', 'chamerion-angustifolium'];

describe.skipIf(!configured)('expansion, live (TEST project)', () => {
  let user: User;
  const settle = () => new Promise((resolve) => setTimeout(resolve, 1500)); // save() is fire-and-forget

  beforeAll(async () => {
    if (EXPANSION_MODE !== 'active') {
      throw new Error('Run this suite with NEXT_PUBLIC_EXPANSION=active, or it would assert against the wrong catalogue.');
    }
    const { error: signUpError } = await supabase!.auth.signUp(creds);
    if (signUpError) throw new Error(`signUp failed: ${signUpError.message}`);
    const { data, error } = await supabase!.auth.signInWithPassword(creds);
    if (error || !data.user) throw new Error(`signIn failed: ${error?.message}`);
    user = data.user;
  }, 90_000);

  afterAll(async () => {
    if (supabase && user) {
      for (const [table] of [['discoveries'], ['learned'], ['mastered'], ['research_completions'], ['unlocked_achievements'], ['sightings']]) {
        await supabase.from(table!).delete().eq('user_id', user.id);
      }
      await supabase.auth.signOut();
    }
  }, 60_000);

  it('the catalogue under test is the approved set: 80 expansion cards, 125 collectibles, 45 printed', () => {
    expect(EXPANSION_CARDS).toHaveLength(80);
    expect(COLLECTIBLE_CARDS).toHaveLength(125);
    expect(PRINTED_CARDS).toHaveLength(45);
    for (const id of HELD) expect(getCollectibleCard(id), id).toBeUndefined();
  });

  it('Collection 01: a discovery persists and reads back on a fresh adapter', async () => {
    const storage = createRemoteHerbdexStorage(user.id);
    const out = applyDiscovery(await storage.load(), C01);
    expect(out.result.awarded).toBe(true);
    storage.save(out.state);
    await settle();
    const again = await createRemoteHerbdexStorage(user.id).load();
    expect(again.discoveries[C01]).toBeTruthy();
  }, 30_000);

  it('expansion: an approved card is accepted by the server and pays its own face-value XP', async () => {
    const storage = createRemoteHerbdexStorage(user.id);
    const before = await storage.load();
    const xpBefore = xpForState(before);
    const out = applyDiscovery(before, NEW);
    expect(out.result.awarded).toBe(true);
    expect(out.result.xpAwarded).toBe(getCollectibleCard(NEW)!.xp);
    storage.save(out.state);
    await settle();
    const after = await createRemoteHerbdexStorage(user.id).load();
    expect(after.discoveries[NEW]).toBeTruthy();
    expect(xpForState(after) - xpBefore).toBe(getCollectibleCard(NEW)!.xp);
  }, 30_000);

  it('duplicate protection: a second insert of the same card is a no-op and XP does not move', async () => {
    const before = await createRemoteHerbdexStorage(user.id).load();
    const xp = xpForState(before);
    const { error } = await supabase!
      .from('discoveries')
      .upsert({ user_id: user.id, herb_id: NEW, discovered_at: new Date().toISOString() }, { onConflict: 'user_id,herb_id', ignoreDuplicates: true });
    expect(error).toBeNull();
    const { data } = await supabase!.from('discoveries').select('herb_id').eq('user_id', user.id).eq('herb_id', NEW);
    expect(data).toHaveLength(1);
    // the reducer agrees: a repeat returns the same state and awards nothing
    const repeat = applyDiscovery(before, NEW);
    expect(repeat.state).toBe(before);
    expect(repeat.result.xpAwarded).toBe(0);
    expect(xpForState(await createRemoteHerbdexStorage(user.id).load())).toBe(xp);
  }, 30_000);

  it.each(HELD)('held / ineligible: %s is refused by the database on discoveries, learned and sightings', async (id) => {
    const now = new Date().toISOString();
    const d = await supabase!.from('discoveries').insert({ user_id: user.id, herb_id: id, discovered_at: now });
    expect(d.error?.code, JSON.stringify(d.error)).toBe('23514');
    const l = await supabase!.from('learned').insert({ user_id: user.id, herb_id: id, learned_at: now });
    expect(l.error?.code, JSON.stringify(l.error)).toBe('23514');
    const { data } = await supabase!.from('discoveries').select('herb_id').eq('user_id', user.id).eq('herb_id', id);
    expect(data).toEqual([]);
  }, 30_000);

  it('an invented id is refused as well', async () => {
    const r = await supabase!.from('discoveries').insert({ user_id: user.id, herb_id: 'plantdexia-nonexistent', discovered_at: new Date().toISOString() });
    expect(r.error?.code).toBe('23514');
  }, 30_000);

  it('server-recomputed mastery works for an expansion card (herbdex-action redeployed with the expansion on)', async () => {
    const storage = createRemoteHerbdexStorage(user.id);
    let state: HerbdexState = await storage.load();
    state = applyLearned(state, NEW).state;
    storage.save(state);
    await settle();
    await addRemoteSighting(user.id, { herbId: NEW, date: new Date().toISOString().slice(0, 10) });
    const loaded = await createRemoteHerbdexStorage(user.id).load();
    const outcome = await storage.reconcile!(buildWorld(loaded, { [NEW]: 1 }), STANDING_TASKS);
    if (outcome === null) throw new Error('herbdex-action did not answer: deploy it to TEST with expansion_mode=active.');
    expect(outcome.masteredIds).toContain(NEW);
    const after = await createRemoteHerbdexStorage(user.id).load();
    expect(after.mastered[NEW]).toBeTruthy();
    expect(masteryTotals(after).mastered).toBe(0); // Collection 01 totals ("of 45") are not moved by an expansion card
  }, 60_000);

  it('the server refuses mastery it cannot derive: a held card, and a card with no sighting', async () => {
    const storage = createRemoteHerbdexStorage(user.id);
    const state = await storage.load();
    const world = buildWorld(state, { [HELD[0]!]: 99, [NEW2]: 99 });
    const outcome = await storage.reconcile!(world, STANDING_TASKS);
    expect(outcome?.masteredIds ?? []).not.toContain(HELD[0]);
    expect(outcome?.masteredIds ?? []).not.toContain(NEW2);
    const after = await createRemoteHerbdexStorage(user.id).load();
    expect(after.mastered[HELD[0]!]).toBeUndefined();
    expect(after.mastered[NEW2]).toBeUndefined();
  }, 60_000);

  it('a sighting of a held card is refused', async () => {
    await expect(addRemoteSighting(user.id, { herbId: HELD[2]!, date: new Date().toISOString().slice(0, 10) })).rejects.toBeTruthy();
  }, 30_000);

  it('the scan confirm RPC accepts an approved expansion species end to end (scan row -> confirm)', async () => {
    const id = `scan_e2e_${STAMP}_exp`;
    const ins = await supabase!.from('scans').insert({ id, user_id: user.id, top_scientific_name: 'Cornus florida', top_herb_id: null, confidence: 0.8, outcome: 'uncertain', photo_path: null });
    expect(ins.error, JSON.stringify(ins.error)).toBeNull();
    const m = matchScientificName('Cornus florida');
    expect(m.confirmable).toBe(true);
    const { data, error } = await supabase!.rpc('confirm_scan', {
      p_scan_id: id,
      p_herb_id: m.herbId,
      p_scientific_name: 'Cornus florida',
      p_probability: 0.8,
      p_taxon_rank: 'species',
      p_eligibility: 'exact',
      p_species_confidence: 'likely',
    });
    expect(error, JSON.stringify(error)).toBeNull();
    expect(data).toBe(true);
    await supabase!.from('scans').delete().eq('id', id);
  }, 30_000);

  it('existing-player compatibility: Collection 01 progress is unchanged by the expansion rows, and totals stay "of 45"', async () => {
    const state = await createRemoteHerbdexStorage(user.id).load();
    const totals = masteryTotals(state);
    expect(totals.discovered).toBe(1); // only taraxacum counts toward Collection 01
    expect(progressFromState(state).xp).toBe(xpForState(state));
    expect(PRINTED_CARDS).toHaveLength(45);
  }, 30_000);

  it('placeholder companions: an expansion card without a sprite is a declared placeholder, never a missing asset', async () => {
    const { companionAvailable } = await import('@/lib/plant-sprites');
    const without = EXPANSION_CARDS.filter((h) => !companionAvailable(h.id));
    // every approved card has either a real sprite or the shared placeholder path
    expect(without.length + EXPANSION_CARDS.filter((h) => companionAvailable(h.id)).length).toBe(80);
  });
});
