import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { supabase } from '@/lib/supabase-client';
import { createRemoteHerbdexStorage } from '@/lib/remote-herbdex-storage';
import { progressFromState, xpForState } from '@/lib/progression';
import { profileStats } from '@/lib/profile-stats';
import { getCollectibleCard } from '@/lib/deck';

/**
 * CARD OF THE DAY, END TO END AGAINST THE REAL TEST PROJECT (migration 0028 applied, payout switch ON). No mocked backend.
 *
 * A disposable account opens a capture session, sends ONE photograph through the DEPLOYED identify-plant function and its real provider, claims the receipt and is paid 50 coins and 200 XP; then a
 * duplicate capture and a replay pay nothing; then a FRESH sign-in reads the same coins, XP, level and profile statistics back through the app's own adapter. A second account that already HOLDS the
 * card is paid too. The only stand-in is the lens: the photograph is cropped from the card's own art (e2e/cotd-photo.py).
 *
 * TEST PROJECT ONLY (guard.setup.ts). Skipped without credentials. Spends a few provider identifications from TEST's allowance.
 */
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const configured = Boolean(SB_URL && KEY && process.env.COTD_E2E_PASSWORD);
const STAMP = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
type Row = Record<string, unknown>;
const fresh = (): SupabaseClient => createClient(SB_URL!, KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
const TODAY = new Date().toISOString().slice(0, 10);

/** The two dedicated, pre-confirmed accounts (supabase/seeds/test-cotd-accounts.sql). The password comes from the environment, never from the repository. Re-running on the same UTC day needs the rollback seed first. */
async function account(tag: 'new' | 'held'): Promise<{ client: SupabaseClient; user: User; email: string; password: string }> {
  const client = fresh();
  const email = `cotd-e2e-${tag}@plantdex-test.invalid`;
  const password = process.env.COTD_E2E_PASSWORD;
  if (!password) throw new Error('COTD_E2E_PASSWORD is not set');
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) throw new Error(`signIn failed for ${tag}: ${error?.message}`);
  return { client, user: data.user, email, password };
}

async function capture(client: SupabaseClient, photo: Uint8Array, herbId: string): Promise<{ receiptId: string | null; observationId: string; answer: string[] }> {
  const opened = await client.rpc('open_capture_session');
  expect(opened.error, JSON.stringify(opened.error)).toBeNull();
  const s = opened.data as Row;
  const form = new FormData();
  form.append('image', new File([photo as BlobPart], 'scan-0.jpg', { type: 'image/jpeg' }));
  form.append('organ', 'auto');
  form.append('purpose', 'collect');
  form.append('capture_session_id', String(s.session_id));
  form.append('capture_nonce', String(s.nonce));
  const { data, error } = await client.functions.invoke('identify-plant', { body: form });
  expect(error, JSON.stringify(error)).toBeNull();
  const body = data as Row;
  const candidates = (body.candidates ?? []) as Row[];
  const { data: rows } = await client.from('capture_receipts').select('id,herb_id').eq('observation_id', String(body.observationId));
  const mine = (rows ?? []).find((r) => (r as Row).herb_id === herbId) as Row | undefined;
  return { receiptId: mine ? String(mine.id) : null, observationId: String(body.observationId), answer: candidates.slice(0, 4).map((c) => String(c.scientificName ?? c.name)) };
}

const evidence: Record<string, unknown> = {};

describe.skipIf(!configured)('Card of the Day, live (TEST project)', () => {
  let pick = '';
  let photo: Uint8Array;
  let photoB: Uint8Array;
  let A: Awaited<ReturnType<typeof account>>;
  let B: Awaited<ReturnType<typeof account>>;
  let receiptA: string | null = null;

  beforeAll(async () => {
    A = await account('new');
    B = await account('held');
    const { data } = await A.client.rpc('card_of_the_day');
    pick = String((data as Row).herb_id);
    execFileSync('python3', ['-I', 'e2e/cotd-photo.py', `public/cards/${pick}.webp`, `/tmp/cotd-e2e-${STAMP}.jpg`]);
    photo = new Uint8Array(readFileSync(`/tmp/cotd-e2e-${STAMP}.jpg`));
    execFileSync('python3', ['-I', 'e2e/cotd-photo.py', `public/cards/${pick}.webp`, `/tmp/cotd-e2e-b-${STAMP}.jpg`, 'b']);
    photoB = new Uint8Array(readFileSync(`/tmp/cotd-e2e-b-${STAMP}.jpg`));
  });
  afterAll(async () => {
    console.log('COTD_E2E_EVIDENCE', JSON.stringify(evidence));
    await A?.client.auth.signOut();
    await B?.client.auth.signOut();
    await supabase?.auth.signOut();
  });

  it('the day, the reward and the reset agree: one pick, 50 coins, 200 XP, resets at the next UTC midnight', async () => {
    const { data } = await A.client.rpc('card_of_the_day');
    const d = data as Row;
    expect(d.day).toBe(TODAY);
    expect(d.payouts_enabled, 'payout switch must be ON in TEST for this run').toBe(true);
    expect(d.reward).toBe(50);
    expect(d.xp_reward).toBe(200);
    expect(d.completed).toBe(false);
    const nextMidnight = Date.parse(`${TODAY}T00:00:00Z`) + 24 * 3_600_000;
    expect(Date.parse(String(d.resets_at))).toBe(nextMidnight);
    const { data: b } = await B.client.rpc('card_of_the_day');
    expect((b as Row).herb_id).toBe(pick);
    evidence.day = { pick, resets_at: d.resets_at };
  });

  it('a NEW discovery of the day\'s card through the real provider pays 50 coins and 200 XP, once', async () => {
    const r = await capture(A.client, photo, pick);
    evidence.providerAnswerA = r.answer;
    expect(r.receiptId, `the real provider did not give a receipt for ${pick}; its answer: ${JSON.stringify(r.answer)}. Not a pass.`).toBeTruthy();
    receiptA = r.receiptId;
    const claim = await A.client.rpc('claim_discovery', { p_receipt_id: receiptA });
    const c = claim.data as Row;
    expect(c.ok, JSON.stringify(c)).toBe(true);
    expect(c.status).toBe('claimed');
    expect(c.coins_awarded).toBe(50);
    expect(c.xp_awarded).toBe(200);
    const again = (await A.client.rpc('claim_discovery', { p_receipt_id: receiptA })).data as Row;
    expect(again.coins_awarded).toBe(0);
    expect(again.xp_awarded).toBe(0);
    evidence.claimA = { first: { status: c.status, coins: c.coins_awarded, xp: c.xp_awarded }, replay: { status: again.status, coins: again.coins_awarded, xp: again.xp_awarded } };
  });

  it('a SECOND real capture of the same card the same day pays nothing more', async () => {
    const r = await capture(A.client, photo, pick);
    if (!r.receiptId) return; // the provider may not return a second receipt for the same species; nothing to claim then, nothing paid
    const claim = (await A.client.rpc('claim_discovery', { p_receipt_id: r.receiptId })).data as Row;
    expect(claim.ok).toBe(true);
    expect(claim.coins_awarded).toBe(0);
    expect(claim.xp_awarded).toBe(0);
    evidence.secondCaptureA = { status: claim.status, coins: claim.coins_awarded, xp: claim.xp_awarded };
  });

  it('coins, completed flag and the ledger agree', async () => {
    const bal = (await A.client.rpc('coin_balance')).data;
    expect(Number(bal)).toBe(50);
    const { data: ledger } = await A.client.from('coin_ledger').select('amount,reason,ref').eq('user_id', A.user.id);
    expect(ledger).toEqual([{ amount: 50, reason: 'card_of_the_day', ref: TODAY }]);
    expect(((await A.client.rpc('card_of_the_day')).data as Row).completed).toBe(true);
  });

  it('a FRESH sign-in reads the same XP, level, coins and profile statistics through the app adapter (and again after reopening)', async () => {
    const read = async () => {
      await supabase!.auth.signOut();
      const { error } = await supabase!.auth.signInWithPassword({ email: A.email, password: A.password });
      expect(error).toBeNull();
      const state = await createRemoteHerbdexStorage(A.user.id).load();
      return { state, stats: profileStats(state), xp: xpForState(state), level: progressFromState(state).level };
    };
    const first = await read();
    const discoveryXp = getCollectibleCard(pick)?.xp ?? 0;
    expect(Object.keys(first.state.discoveries)).toContain(pick);
    expect(Object.keys(first.state.research)).toContain(`cotd:${TODAY}`);
    expect(first.xp).toBe(discoveryXp + 200);
    expect(first.stats.cardOfTheDayCompleted).toBe(1);
    expect(first.stats.researchCompleted).toBe(0);
    expect(first.stats.progress.xp).toBe(first.xp);
    const second = await read();
    expect(second.xp).toBe(first.xp);
    expect(second.level).toBe(first.level);
    expect(second.stats.cardOfTheDayCompleted).toBe(1);
    expect(Number((await supabase!.rpc('coin_balance')).data)).toBe(50);
    evidence.reopen = { xp: first.xp, discoveryXp, cotdXp: 200, level: first.level, cardOfTheDayCompleted: first.stats.cardOfTheDayCompleted, coinBalance: 50, stableAcrossReopen: second.xp === first.xp };
  });

  it('a plant the player ALREADY HOLDS is still eligible: the daily reward is paid for a repeat capture', async () => {
    const own = await B.client.from('discoveries').insert({ user_id: B.user.id, herb_id: pick, discovered_at: new Date(Date.now() - 30 * 86_400_000).toISOString() });
    expect(own.error, JSON.stringify(own.error)).toBeNull();
    const r = await capture(B.client, photoB, pick);
    expect(r.receiptId, `no receipt for ${pick}; provider answered ${JSON.stringify(r.answer)}`).toBeTruthy();
    const c = (await B.client.rpc('claim_discovery', { p_receipt_id: r.receiptId })).data as Row;
    expect(c.status).toBe('already_held');
    expect(c.coins_awarded).toBe(50);
    expect(c.xp_awarded).toBe(200);
    evidence.heldB = { status: c.status, coins: c.coins_awarded, xp: c.xp_awarded };
  });

  it('a client cannot write a ledger row or flip the switch (the only paths to the reward are the server\'s)', async () => {
    const w = await A.client.from('coin_ledger').insert({ user_id: A.user.id, amount: 50, reason: 'card_of_the_day', ref: '2099-01-01' });
    expect(w.error).toBeTruthy();
    const f = await A.client.rpc('set_coin_payouts', { p_on: false });
    expect(f.error).toBeTruthy();
  });
});
