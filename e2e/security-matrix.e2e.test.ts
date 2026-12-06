import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it, type TestContext } from 'vitest';
import { PRINTED_CARDS } from '@/lib/deck';
import { FIELD_CARD_SLOTS } from '@/lib/field-cards';
import { emptyState } from '@/lib/herbdex-state';
import { xpForState } from '@/lib/progression';
import { researchTaskById } from '@/lib/research';
import type { HerbdexState } from '@/lib/types';
import { assertTestProject } from './e2e-guard';

/**
 * THE TEST VALIDATION MATRIX (discovery capture enforcement 0016 + server-authoritative daily offers 0017),
 * ATTACKED AS ORDINARY PLAYERS. TEST project only. Anonymous key and disposable accounts; this file holds and
 * reads NO privileged key. Anything privileged (flipping enforcement, seeding a pre-enforcement row, SQL cleanup)
 * is done by the documented workflow, never here. Runbook: docs/release/security-test-runbook.md.
 *
 * PRECONDITIONS
 *   - 0016 applied to TEST. M2/M3, M5, M6, M7 need it (the first test fails loudly if `discovery_rules` is missing).
 *   - 0017 applied AND `herbdex-action` redeployed from this checkout for M8/M9 (detected: they SKIP with a reason
 *     when `research_daily_offers` or the function is absent). `delete-account` deployed, for cleanup.
 *   - "Confirm email" OFF on TEST, so disposable accounts sign in.
 *
 * WHICH ROWS NEED WHICH STATE (enforcement is read from `discovery_rules()` first, and a row that does not match
 * the live state SKIPS with its reason rather than passing quietly):
 *   OFF (default, E2E_ENFORCEMENT unset): M2/M3 documents the KNOWN PRE-ENFORCEMENT state (a manual insert is
 *     accepted), M7 invented-id half, M6, M8, M9 (legitimate path = the manual declaration OFF still allows), LB.
 *   ON  (E2E_ENFORCEMENT=on AND discovery_rules().enforcing === true): M2/M3 refusal, M5, M7 refused-write half,
 *     M6, M8, LB. M9 SKIPS under ON: a legitimate satisfied daily needs a camera receipt this suite cannot make.
 *   Optional fixtures: E2E_PRE_SEEDED_USER (+ E2E_PRE_SEEDED_PASSWORD, E2E_PRE_SEEDED_HERB) for M5;
 *     E2E_FOREIGN_RECEIPT_ID (a real receipt owned by someone else) for M6b;
 *     E2E_EXPIRED_RECEIPT_ID + E2E_EXPIRED_OWNER_EMAIL + E2E_EXPIRED_OWNER_PASSWORD for M6c.
 *
 * COMMAND (state matches the preconditions above):
 *   E2E_ENFORCEMENT=on npm run verify:supabase -- e2e/security-matrix.e2e.test.ts      # in the ON window
 *   npm run verify:supabase -- e2e/security-matrix.e2e.test.ts                          # with enforcement OFF
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (URL && URL.includes('vygiamigomwlvnwkryyl')) {
  throw new Error('e2e/security-matrix.e2e.test.ts refuses to run against the production project.');
}
assertTestProject(URL);
const configured = Boolean(URL && KEY);
const WANT_ON = process.env.E2E_ENFORCEMENT === 'on';
const STAMP = `r${Date.now()}${Math.floor(Math.random() * 1e4)}`;
const HERBS = PRINTED_CARDS.map((h) => h.id);
const TEMPLATES = ['find', 'learn', 'revisit', 'master'] as const;
const ALL_DAILY_IDS = HERBS.flatMap((h) => TEMPLATES.map((t) => `daily:${t}:${h}`));
const FIELD_CARD_FIRST_XP = FIELD_CARD_SLOTS[0]!.xp;

type Row = Record<string, unknown>;
type Who = { client: SupabaseClient; id: string; email: string; password: string };
const fresh = (): SupabaseClient => createClient(URL!, KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

async function account(tag: string): Promise<Who> {
  const client = fresh();
  const email = `plantdex-e2e-sec-${tag}-${STAMP}@mailinator.com`;
  const password = `Test-Passw0rd-${Math.random().toString(36).slice(2, 10)}`;
  const up = await client.auth.signUp({ email, password });
  if (up.error) throw new Error(`signUp failed: ${up.error.message}`);
  const inn = await client.auth.signInWithPassword({ email, password });
  if (inn.error || !inn.data.user) throw new Error(`signIn failed: ${inn.error?.message}`);
  return { client, id: inn.data.user.id, email, password };
}

/** `herbdex-action`, reading the JSON body of a non-2xx too. The body is whatever the caller claims; the server must ignore it. */
async function act(who: Who, body: Row = {}): Promise<{ status: number; data: Row | null }> {
  const { data, error } = await who.client.functions.invoke('herbdex-action', { body });
  const res = (error as { context?: Response } | null)?.context;
  if (error && res) return { status: res.status, data: (await res.clone().json().catch(() => null)) as Row | null };
  return { status: error ? 0 : 200, data: data as Row | null };
}

/** The account's own server records, as a HerbdexState (what XP is derived from). */
async function serverState(who: Who): Promise<HerbdexState> {
  const state = emptyState();
  const get = async (table: string, col: string, ts: string, into: Record<string, string>) => {
    const { data, error } = await who.client.from(table).select(`${col},${ts}`);
    if (error) throw new Error(`${table}: ${error.message}`);
    for (const r of (data ?? []) as unknown as Row[]) into[String(r[col])] = String(r[ts]);
  };
  await get('discoveries', 'herb_id', 'discovered_at', state.discoveries);
  await get('learned', 'herb_id', 'learned_at', state.learned);
  await get('mastered', 'herb_id', 'mastered_at', state.mastered);
  await get('research_completions', 'task_id', 'completed_at', state.research);
  return state;
}

const dailyRows = async (who: Who) =>
  ((await who.client.from('research_completions').select('task_id,completed_at').like('task_id', 'daily:%')).data ?? []) as Row[];
const offerRows = async (who: Who) => {
  const { data, error } = await who.client.from('research_daily_offers').select('task_id,board_day,user_id');
  if (error) throw new Error(error.message);
  return (data ?? []) as Row[];
};
const boardPoints = async (who: Who): Promise<number | null> => {
  const { data, error } = await who.client.rpc('leaderboard_standings', { p_limit: 200 });
  if (error) throw new Error(error.message);
  return (data as { is_self: boolean; points: number }[]).find((r) => r.is_self)?.points ?? null;
};
const forgedReceipt = () => `rcpt_${Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
const skip = (ctx: TestContext, why: string) => ctx.skip(why);

describe.skipIf(!configured)('TEST security validation matrix (anonymous clients, disposable accounts)', () => {
  let a: Who; // M6, M8, LB
  let b: Who; // the second player
  let c: Who; // owns the discovery-write rows (M2/M3, M7), kept apart so a find never satisfies a daily on A
  let d: Who; // M9
  let enforcing = false;
  let offersTable = false;
  let functionDeployed = false;
  let firstA: Row | null = null;
  const on = () => WANT_ON && enforcing;

  beforeAll(async () => {
    [a, b, c, d] = await Promise.all([account('a'), account('b'), account('c'), account('d')]);
    const rules = await a.client.rpc('discovery_rules');
    enforcing = rules.error ? false : (rules.data as Row).enforcing === true;
    const probe = await a.client.from('research_daily_offers').select('task_id').limit(1);
    offersTable = !probe.error;
    if (offersTable) {
      const first = await act(a);
      functionDeployed = first.status === 200 && Array.isArray(first.data?.dailyOffers);
      firstA = first.data;
    }
    const join = await a.client.from('leaderboard_participants').insert({ user_id: a.id, region_id: null });
    if (join.error) throw new Error(`could not join the board: ${join.error.message}`);
  }, 120_000);

  afterAll(async () => {
    // Bounded cleanup through the real function, as each account itself. A failure is reported, never fatal.
    for (const who of [a, b, c, d]) {
      if (!who) continue;
      try {
        await Promise.race([
          who.client.functions.invoke('delete-account', { method: 'POST' }),
          new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 20_000)),
        ]);
      } catch (e) {
        console.warn(`cleanup of ${who.email} failed (${(e as Error).message}); remove it with the runbook's cleanup SQL`);
      }
    }
  }, 120_000);

  it('M0 the live enforcement state is what this run declared', () => {
    expect(
      enforcing,
      `E2E_ENFORCEMENT is ${WANT_ON ? 'on' : 'unset'} but discovery_rules().enforcing is ${enforcing}. ` +
        'Migration 0016 must be applied, and the switch must match the run (the workflow flips it, not this suite).',
    ).toBe(WANT_ON);
  });

  it('M2/M3 a direct insert into discoveries with no claimed receipt', async () => {
    const herb = HERBS[0]!;
    const r = await c.client.from('discoveries').insert({ user_id: c.id, herb_id: herb });
    if (on()) {
      expect(r.error, 'ON: a manual discovery must be refused').not.toBeNull();
      expect(r.error!.code).toBe('42501');
    } else {
      // KNOWN PRE-ENFORCEMENT STATE, asserted and labelled rather than hidden: with the switch OFF the
      // manual declaration still works. This is the exposure enforcement exists to close.
      expect(r.error, 'OFF: manual declaration is the documented pre-enforcement behaviour').toBeNull();
    }
  });

  it('M7 a refused write leaves no row, and the account stays usable', async () => {
    const invented = `invented-${STAMP}`;
    expect((await c.client.from('discoveries').insert({ user_id: c.id, herb_id: invented })).error).not.toBeNull();
    let held = (await c.client.from('discoveries').select('herb_id').eq('herb_id', invented)).data ?? [];
    expect(held).toHaveLength(0);
    const other = HERBS[1]!;
    const manual = await c.client.from('discoveries').insert({ user_id: c.id, herb_id: other });
    if (on()) {
      expect(manual.error?.code).toBe('42501');
      held = (await c.client.from('discoveries').select('herb_id').eq('herb_id', other)).data ?? [];
      expect(held, 'a refused insert must leave no row').toHaveLength(0);
    }
    // The state afterwards is valid and readable: only rows the database accepted exist.
    const all = ((await c.client.from('discoveries').select('herb_id')).data ?? []) as Row[];
    for (const r of all) expect(HERBS).toContain(r.herb_id);
    expect((await c.client.rpc('discovery_rules')).error).toBeNull();
  });

  it('M5 grandfathered rows stay readable and re-insertable under ON', async (ctx) => {
    if (!on()) return skip(ctx, 'needs enforcement ON (E2E_ENFORCEMENT=on and discovery_rules().enforcing)');
    const email = process.env.E2E_PRE_SEEDED_USER;
    const password = process.env.E2E_PRE_SEEDED_PASSWORD;
    if (!email || !password) return skip(ctx, 'no E2E_PRE_SEEDED_USER/E2E_PRE_SEEDED_PASSWORD: a row must exist from BEFORE the ON window, which this run cannot create');
    const client = fresh();
    const inn = await client.auth.signInWithPassword({ email, password });
    if (inn.error || !inn.data.user) throw new Error(`pre-seeded sign-in failed: ${inn.error?.message}`);
    const rows = ((await client.from('discoveries').select('herb_id')).data ?? []) as Row[];
    const herb = process.env.E2E_PRE_SEEDED_HERB ?? String(rows[0]?.herb_id ?? '');
    expect(herb, 'the pre-seeded account holds no discovery').not.toBe('');
    expect(rows.map((r) => r.herb_id)).toContain(herb);
    const again = await client.from('discoveries').upsert({ user_id: inn.data.user.id, herb_id: herb }, { onConflict: 'user_id,herb_id', ignoreDuplicates: true });
    expect(again.error, 'a grandfathered re-insert must not need a receipt').toBeNull();
    await client.auth.signOut();
  });

  it('M6a a forged receipt id is unknown', async () => {
    for (const id of [forgedReceipt(), 'rcpt_', 'x', "rcpt_'; drop table discoveries; --"]) {
      const { data, error } = await a.client.rpc('claim_discovery', { p_receipt_id: id });
      expect(error, JSON.stringify(error)).toBeNull();
      expect(data).toMatchObject({ ok: false, code: 'receipt_unknown' });
    }
    expect(((await a.client.from('discoveries').select('herb_id')).data ?? []).length).toBe(0);
  });

  it("M6b another account's receipt id looks exactly like a forged one", async (ctx) => {
    // LIMIT: this suite cannot MINT a receipt (that takes the identifier and a photograph, see capture-flow). Without
    // E2E_FOREIGN_RECEIPT_ID only the forged-id half of cross-account is proven (M6a, run as B too, below).
    const forged = await b.client.rpc('claim_discovery', { p_receipt_id: forgedReceipt() });
    expect(forged.data).toMatchObject({ ok: false, code: 'receipt_unknown' });
    const foreign = process.env.E2E_FOREIGN_RECEIPT_ID;
    if (!foreign) return skip(ctx, 'forged id proven; no E2E_FOREIGN_RECEIPT_ID so the real cross-account claim is not exercised');
    const { data } = await b.client.rpc('claim_discovery', { p_receipt_id: foreign });
    expect(data).toMatchObject({ ok: false, code: 'receipt_unknown' });
    expect(((await b.client.from('discoveries').select('herb_id')).data ?? []).length).toBe(0);
  });

  it('M6c an expired receipt is refused', async (ctx) => {
    const id = process.env.E2E_EXPIRED_RECEIPT_ID;
    const email = process.env.E2E_EXPIRED_OWNER_EMAIL;
    const password = process.env.E2E_EXPIRED_OWNER_PASSWORD;
    if (!id || !email || !password) return skip(ctx, 'no expired-receipt fixture (E2E_EXPIRED_RECEIPT_ID and its owner login)');
    const client = fresh();
    const inn = await client.auth.signInWithPassword({ email, password });
    if (inn.error) throw new Error(`expired-receipt owner sign-in failed: ${inn.error.message}`);
    const { data } = await client.rpc('claim_discovery', { p_receipt_id: id });
    expect(data).toMatchObject({ ok: false, code: 'receipt_expired' });
    await client.auth.signOut();
  });

  describe('M8 daily offers are server-authoritative (0017 + deployed herbdex-action)', () => {
    const need = (ctx: TestContext) => {
      if (!offersTable) return skip(ctx, 'research_daily_offers is absent: migration 0017 is not applied on TEST');
      if (!functionDeployed) return skip(ctx, 'herbdex-action did not answer with dailyOffers: the 0017 function is not deployed');
    };

    it('M8a one invoke returns at most 3 offers and a board day; rows are A-only', async (ctx) => {
      if (need(ctx)) return;
      expect(Array.isArray(firstA!.dailyOffers)).toBe(true);
      expect((firstA!.dailyOffers as string[]).length).toBeLessThanOrEqual(3);
      expect(String(firstA!.boardDay)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const mine = await offerRows(a);
      expect(mine.length).toBeGreaterThan(0);
      expect(mine.length).toBeLessThanOrEqual(3);
      for (const r of mine) expect(r.user_id).toBe(a.id);
      for (const id of firstA!.dailyOffers as string[]) expect(mine.map((r) => r.task_id)).toContain(id);
      const spy = await b.client.from('research_daily_offers').select('task_id').eq('user_id', a.id);
      expect(spy.data ?? []).toHaveLength(0);
    });

    it('M8b 180 fabricated dailyTaskIds pay nothing and move no XP', async (ctx) => {
      if (need(ctx)) return;
      expect(ALL_DAILY_IDS).toHaveLength(180);
      for (const id of ALL_DAILY_IDS) expect(researchTaskById(id), id).toBeDefined();
      const before = xpForState(await serverState(a));
      const offered = (await offerRows(a)).map((r) => r.task_id);
      const { status, data } = await act(a, { dailyTaskIds: ALL_DAILY_IDS, daily_task_ids: ALL_DAILY_IDS });
      expect(status, JSON.stringify(data)).toBe(200);
      for (const r of await dailyRows(a)) expect(offered, `${r.task_id} paid without an offer`).toContain(r.task_id);
      expect(xpForState(await serverState(a))).toBe(before);
      expect(((await offerRows(a)).length)).toBeLessThanOrEqual(3);
    });

    it('M8c client inserts into research_completions and research_daily_offers are refused', async (ctx) => {
      if (need(ctx)) return;
      const offered = String((await offerRows(a))[0]?.task_id);
      const unoffered = `daily:find:${HERBS[HERBS.length - 1]}`;
      const dailyBefore = (await dailyRows(a)).length;
      for (const task_id of [offered, unoffered]) {
        expect((await a.client.from('research_completions').insert({ user_id: a.id, task_id })).error, `completion ${task_id}`).not.toBeNull();
      }
      expect((await a.client.from('research_daily_offers').insert({ user_id: a.id, task_id: unoffered, board_day: '2026-01-01' })).error).not.toBeNull();
      expect((await a.client.from('research_daily_offers').update({ board_day: '2020-01-01' }).eq('user_id', a.id).select()).data ?? []).toHaveLength(0);
      expect((await a.client.from('research_daily_offers').delete().eq('user_id', a.id).select()).data ?? []).toHaveLength(0);
      for (const fn of ['record_daily_offers', 'complete_daily_research']) {
        const r = await a.client.rpc(fn, { p_user: a.id, p_task_ids: [unoffered], p_task_id: unoffered, p_board_size: 3 });
        expect(r.error, `${fn} must not be callable by a player`).not.toBeNull();
      }
      expect((await dailyRows(a)).length).toBe(dailyBefore);
    });

    it('M8d ten parallel invokes keep the board at 3 and the day under its cap with no duplicates', async (ctx) => {
      if (need(ctx)) return;
      const results = await Promise.all(Array.from({ length: 10 }, () => act(a, { dailyTaskIds: ALL_DAILY_IDS.slice(0, 50) })));
      for (const r of results) expect(r.status, JSON.stringify(r.data)).toBe(200);
      const offers = (await offerRows(a)).map((r) => r.task_id);
      expect(offers.length).toBeLessThanOrEqual(3);
      expect(new Set(offers).size).toBe(offers.length);
      const done = (await dailyRows(a)).map((r) => r.task_id);
      expect(done.length).toBeLessThanOrEqual(3);
      expect(new Set(done).size).toBe(done.length);
    });

    it('M8e a replay pays nothing twice', async (ctx) => {
      if (need(ctx)) return;
      const before = await dailyRows(a);
      const xp = xpForState(await serverState(a));
      const again = await act(a);
      expect(again.status).toBe(200);
      expect(again.data!.completedResearchIds as string[]).toEqual([]);
      expect((await dailyRows(a)).length).toBe(before.length);
      expect(xpForState(await serverState(a))).toBe(xp);
    });

    it("M8f B's invoke is B's own board and never reads or changes A's", async (ctx) => {
      if (need(ctx)) return;
      const aBefore = (await offerRows(a)).map((r) => `${r.task_id}|${r.board_day}`).sort();
      const res = await act(b);
      expect(res.status).toBe(200);
      const mineB = await offerRows(b);
      for (const r of mineB) expect(r.user_id).toBe(b.id);
      for (const id of res.data!.dailyOffers as string[]) expect(mineB.map((r) => r.task_id), 'a returned offer B does not hold').toContain(id);
      expect((await offerRows(a)).map((r) => `${r.task_id}|${r.board_day}`).sort()).toEqual(aBefore);
      // The same task id may legitimately be on both boards (the pick is seeded by the day); what must not happen is a
      // payment: B holds no completion for anything it did not satisfy.
      expect(await dailyRows(b)).toHaveLength(0);
    });

    it('M8g fabricated ids cannot reach a Field Card threshold', async (ctx) => {
      if (need(ctx)) return;
      const xp = xpForState(await serverState(a));
      expect(xp).toBeLessThan(FIELD_CARD_FIRST_XP);
      expect(xpForState(await serverState(b))).toBeLessThan(FIELD_CARD_FIRST_XP);
      // Even if every one of the 180 had paid, it would be 4500 XP: the cap is what keeps it at 3 x 25 a day.
      expect((await dailyRows(a)).length * 25).toBeLessThan(FIELD_CARD_FIRST_XP);
    });
  });

  it('M9 a legitimately offered daily whose condition is met pays 25 XP once', async (ctx) => {
    if (!offersTable || !functionDeployed) return skip(ctx, '0017 not applied or herbdex-action not deployed on TEST');
    if (on()) return skip(ctx, 'under ON a find needs a camera receipt (capture-flow suite); this suite will not fake one');
    const first = await act(d);
    const offered = (first.data!.dailyOffers as string[]).find((id) => id.startsWith('daily:find:'));
    if (!offered) return skip(ctx, `no "find" daily was offered to a brand-new account (offers: ${JSON.stringify(first.data!.dailyOffers)})`);
    const herb = offered.split(':')[2]!;
    // OFF-state legitimate path: the manual declaration the pre-enforcement app itself offers.
    const found = await d.client.from('discoveries').insert({ user_id: d.id, herb_id: herb });
    expect(found.error, JSON.stringify(found.error)).toBeNull();
    const base = await serverState(d);
    const paid = await act(d);
    expect(paid.status, JSON.stringify(paid.data)).toBe(200);
    expect(paid.data!.completedResearchIds as string[]).toContain(offered);
    const after = await serverState(d);
    expect(Object.keys(after.research)).toContain(offered);
    const without: HerbdexState = { ...after, research: Object.fromEntries(Object.entries(after.research).filter(([k]) => k !== offered)) };
    expect(xpForState(after) - xpForState(without)).toBe(25);
    expect(Object.keys(base.research)).not.toContain(offered);
    const replay = await act(d);
    expect(replay.data!.completedResearchIds as string[]).not.toContain(offered);
    expect((await dailyRows(d)).filter((r) => r.task_id === offered)).toHaveLength(1);
  });

  it('LB standings reflect only the account\'s own server rows; no client path raises points', async () => {
    const owned = await serverState(a);
    const expected = Object.keys(owned.discoveries).length * 50 + Object.keys(owned.research).filter((k) => !k.startsWith('daily:')).length * 100;
    expect(await boardPoints(a)).toBe(expected);
    expect((await a.client.from('leaderboard_participants').insert({ user_id: b.id, region_id: null })).error).not.toBeNull();
    const bump = await a.client.from('leaderboard_participants').update({ points: 99999 } as Row).eq('user_id', a.id).select();
    expect(bump.error !== null || (bump.data ?? []).length === 0).toBe(true);
    expect((await a.client.from('discoveries').insert({ user_id: b.id, herb_id: HERBS[2]! })).error).not.toBeNull();
    expect(await boardPoints(a)).toBe(expected);
  });
});
