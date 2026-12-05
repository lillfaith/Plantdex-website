import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { HerbdexState } from './types';
import { PRINTED_CARDS } from './deck';
import { progressFromState, RESEARCH_XP } from './progression';
import { slotsUnlockedAt } from './field-cards';
import { DAILY_BOARD_SIZE } from './research';

/**
 * `supabase/functions/herbdex-action/handler.ts` is Deno source (explicit `.ts` imports), so it is loaded
 * through a computed path and described structurally; `npm run check:edge` type-checks the real thing.
 */
type Pay = 'ok' | 'already' | 'not_offered' | 'daily_cap_reached';
interface Deps {
  load(): Promise<{ state: HerbdexState; sightingCounts: Record<string, number>; offers: { task_id: string; board_day: string }[] }>;
  recordOffers(ids: string[]): Promise<{ boardDay: string; open: string[] }>;
  payDaily(id: string): Promise<Pay>;
  saveMastered(ids: string[], at: string): Promise<boolean>;
  saveStandingResearch(ids: string[], at: string): Promise<boolean>;
  saveAchievements(ids: string[], at: string): Promise<boolean>;
  canWriteDerived(needs: boolean): boolean;
  now(): Date;
}
interface Result { status: number; body: { completedResearchIds: string[]; dailyOffers: string[]; boardDay: string; masteredIds: string[] } }
const path = ['..', '..', 'supabase', 'functions', 'herbdex-action', 'handler'].join('/');
const { handleReconcile } = (await import(/* @vite-ignore */ path)) as { handleReconcile(d: Deps): Promise<Result> };

/** An in-memory stand-in for the database that mirrors 0017's functions and gate exactly. */
class FakeDb {
  accounts = new Map<string, { s: HerbdexState; sightings: Record<string, number>; offers: { task_id: string; board_day: string; at: number }[] }>();
  clock = new Date('2026-12-01T10:00:00Z');
  seq = 0;
  size = DAILY_BOARD_SIZE;
  account(id: string) {
    let a = this.accounts.get(id);
    if (!a) {
      a = { s: { discoveries: {}, learned: {}, mastered: {}, research: {}, achievements: {} } as HerbdexState, sightings: {}, offers: [] };
      this.accounts.set(id, a);
    }
    return a;
  }
  day() { return this.clock.toISOString().slice(0, 10); }
  open(id: string) { const a = this.account(id); return a.offers.filter((o) => !a.s.research[o.task_id]).map((o) => o.task_id); }
  dailyToday(id: string) {
    return Object.entries(this.account(id).s.research).filter(([k, v]) => k.startsWith('daily:') && v.slice(0, 10) === this.day()).length;
  }
  /** Satisfy a task the way a real player would. */
  satisfy(id: string, taskId: string) {
    const a = this.account(id); const [, tpl, herb] = taskId.split(':') as [string, string, string];
    const t = this.clock.toISOString();
    a.s.discoveries[herb] ??= t;
    if (tpl === 'learn' || tpl === 'master') a.s.learned[herb] ??= t;
    if (tpl === 'revisit' || tpl === 'master') a.sightings[herb] = 1;
    if (tpl === 'master') a.s.mastered[herb] ??= t;
  }
  deps(id: string): Deps {
    const a = this.account(id);
    return {
      load: async () => ({ state: structuredClone(a.s), sightingCounts: { ...a.sightings }, offers: a.offers.map(({ task_id, board_day }) => ({ task_id, board_day })) }),
      recordOffers: async (ids) => {
        const room = Math.min(ids.length, this.size) - this.open(id).length;
        if (room > 0 && !a.offers.some((o) => o.board_day === this.day())) {
          for (const t of [...new Set(ids)].filter((x) => !a.s.research[x]).sort().slice(0, room)) {
            if (!a.offers.some((o) => o.task_id === t)) a.offers.push({ task_id: t, board_day: this.day(), at: this.seq++ });
          }
        }
        return { boardDay: this.day(), open: this.open(id) };
      },
      payDaily: async (t) => this.pay(id, t),
      saveMastered: async (ids, at) => { for (const h of ids) a.s.mastered[h] ??= at; return true; },
      saveStandingResearch: async (ids, at) => { for (const t of ids) a.s.research[t] ??= at; return true; },
      saveAchievements: async (ids, at) => { for (const t of ids) a.s.achievements[t] ??= at; return true; },
      canWriteDerived: () => true,
      now: () => this.clock,
    };
  }
  pay(id: string, taskId: string): Pay {
    const a = this.account(id);
    if (a.s.research[taskId]) return 'already';
    if (!a.offers.some((o) => o.task_id === taskId)) return 'not_offered';
    if (this.dailyToday(id) >= this.size) return 'daily_cap_reached';
    a.s.research[taskId] = this.clock.toISOString();
    return 'ok';
  }
  run(id: string) { return handleReconcile(this.deps(id)); }
  xp(id: string) { return progressFromState(this.account(id).s).xp; }
  dailies(id: string) { return Object.keys(this.account(id).s.research).filter((k) => k.startsWith('daily:')); }
}

/** A collector who has found, learned, sighted and mastered the whole printed deck: every daily is satisfied. */
function fullCollector(db: FakeDb, id: string) {
  for (const h of PRINTED_CARDS) db.satisfy(id, `daily:master:${h.id}`);
}

describe('the exploit: a client cannot choose what it is paid for', () => {
  it('180 satisfied daily ids pay nothing, because none was ever offered', async () => {
    const db = new FakeDb(); fullCollector(db, 'a');
    const ids = (['find', 'learn', 'revisit', 'master'] as const).flatMap((t) => PRINTED_CARDS.map((h) => `daily:${t}:${h.id}`));
    expect(ids).toHaveLength(180);
    const results = await Promise.all(ids.map((t) => db.deps('a').payDaily(t)));
    expect(new Set(results)).toEqual(new Set(['not_offered']));
    expect(db.dailies('a')).toEqual([]);
  });
  it('a full reconcile on a fully satisfied account offers nothing and pays no daily; XP only moves by standing tasks', async () => {
    const db = new FakeDb(); fullCollector(db, 'a');
    const r = await db.run('a');
    expect(r.status).toBe(200);
    expect(db.dailies('a')).toEqual([]);
    const standing = Object.keys(db.account('a').s.research);
    for (const t of standing) expect(t.startsWith('daily:')).toBe(false);
  });
  it('the request body is not an input: the handler has no parameter for task ids, and index.ts ignores the field', () => {
    const src = readFileSync('supabase/functions/herbdex-action/index.ts', 'utf8');
    // Only the deprecated interface member and the ignored-count log line ever mention it.
    const lines = src.split('\n').filter((l) => l.includes('dailyTaskIds'));
    expect(lines).toHaveLength(3);
    expect(src).not.toMatch(/researchTaskById|dailyTaskIds[^\n]*(recordOffers|payDaily)/);
    expect(src).toContain('DEPRECATED AND IGNORED');
    expect(readFileSync('supabase/functions/herbdex-action/handler.ts', 'utf8')).not.toContain('dailyTaskIds');
  });
});

describe('honest play still pays', () => {
  it('offers three, pays 25 XP each once satisfied, and standing behaviour is unchanged', async () => {
    const db = new FakeDb();
    const first = await db.run('a');
    expect(first.body.dailyOffers).toHaveLength(DAILY_BOARD_SIZE);
    expect(first.body.boardDay).toBe('2026-12-01');
    expect(first.body.completedResearchIds.filter((t) => t.startsWith('daily:'))).toEqual([]);
    for (const t of first.body.dailyOffers) db.satisfy('a', t);
    const before = db.xp('a');
    const second = await db.run('a');
    const paid = second.body.completedResearchIds.filter((t) => t.startsWith('daily:'));
    expect(paid.sort()).toEqual([...first.body.dailyOffers].sort());
    expect(RESEARCH_XP.daily).toBe(25);
    const standingXp = db.xp('a') - before - 25 * paid.length;
    expect(standingXp).toBeGreaterThanOrEqual(0); // anything else is standing research the same call also paid
    expect(db.dailies('a')).toHaveLength(3);
  });
  it('a retried and a replayed request pay nothing more; derived XP does not move', async () => {
    const db = new FakeDb();
    const first = await db.run('a');
    for (const t of first.body.dailyOffers) db.satisfy('a', t);
    await db.run('a');
    const xp = db.xp('a');
    for (let i = 0; i < 5; i++) await db.run('a');
    await Promise.all(Array.from({ length: 10 }, () => db.run('a')));
    expect(db.xp('a')).toBe(xp);
    expect(db.dailies('a')).toHaveLength(3);
  });
  it('the board fills once per UTC day, not on every request, and the next UTC day refills', async () => {
    const db = new FakeDb();
    const first = await db.run('a');
    for (const t of first.body.dailyOffers) db.satisfy('a', t);
    await db.run('a');
    const same = await db.run('a');
    expect(db.account('a').offers).toHaveLength(3);
    expect(same.body.dailyOffers).toHaveLength(3); // today's board stays visible, ticked
    db.clock = new Date('2026-12-02T00:00:01Z');
    const next = await db.run('a');
    expect(db.account('a').offers).toHaveLength(6);
    expect(next.body.boardDay).toBe('2026-12-02');
    expect(next.body.dailyOffers.filter((t) => !db.account('a').s.research[t])).toHaveLength(3);
  });
  it('an unpaid offer carries over without topping the board above its size', async () => {
    const db = new FakeDb();
    await db.run('a');
    db.clock = new Date('2026-12-02T09:00:00Z');
    const next = await db.run('a');
    expect(db.account('a').offers).toHaveLength(3);
    expect(next.body.dailyOffers).toHaveLength(3);
  });
});

describe('caps, accounts and Field Cards', () => {
  it('the per-day cap holds even if more than a board of tasks are offered and satisfied', async () => {
    const db = new FakeDb();
    const a = db.account('a');
    fullCollector(db, 'a');
    for (let i = 0; i < 8; i++) a.offers.push({ task_id: `daily:find:${PRINTED_CARDS[i]!.id}`, board_day: '2026-12-01', at: i });
    // They are already satisfied, but the handler only pays offered ones and the DB stops at the cap.
    await db.run('a');
    expect(db.dailies('a')).toHaveLength(DAILY_BOARD_SIZE);
    expect(db.dailyToday('a')).toBeLessThanOrEqual(DAILY_BOARD_SIZE);
  });
  it('two accounts on one browser: each is offered for itself, and B cannot claim A\'s offer', async () => {
    const db = new FakeDb();
    const a = await db.run('a'); fullCollector(db, 'b');
    const b = await db.run('b');
    expect(b.body.dailyOffers.filter((t) => a.body.dailyOffers.includes(t))).toEqual([]);
    for (const t of a.body.dailyOffers) expect(await db.deps('b').payDaily(t)).toBe('not_offered');
    expect(db.dailies('b')).toEqual([]);
  });
  it('fabricated research cannot unlock a Field Card: a hostile run leaves XP and slots equal to the honest baseline', async () => {
    const hostile = new FakeDb(); fullCollector(hostile, 'h');
    const honest = new FakeDb(); fullCollector(honest, 'h');
    const ids = PRINTED_CARDS.map((h) => `daily:master:${h.id}`);
    await Promise.all(ids.map((t) => hostile.deps('h').payDaily(t)));
    await hostile.run('h'); await honest.run('h');
    expect(hostile.xp('h')).toBe(honest.xp('h'));
    expect(slotsUnlockedAt(hostile.xp('h')).map((s) => s.xp)).toEqual(slotsUnlockedAt(honest.xp('h')).map((s) => s.xp));
  });
  it('a legacy completion stays, is not re-offered, and does not count against today', async () => {
    const db = new FakeDb(); const a = db.account('a');
    const legacy = `daily:find:${PRINTED_CARDS[0]!.id}`;
    a.s.research[legacy] = '2026-06-01T00:00:00.000Z'; a.s.discoveries[PRINTED_CARDS[0]!.id] = '2026-06-01T00:00:00.000Z';
    const r = await db.run('a');
    expect(a.s.research[legacy]).toBe('2026-06-01T00:00:00.000Z');
    expect(r.body.dailyOffers).not.toContain(legacy);
    expect(db.dailyToday('a')).toBe(0);
  });
  it('a failing offer write fails the request before anything is paid', async () => {
    const db = new FakeDb(); const d = db.deps('a');
    d.recordOffers = async () => { throw new Error('boom'); };
    expect((await handleReconcile(d)).status).toBe(500);
    expect(db.dailies('a')).toEqual([]);
  });
});
