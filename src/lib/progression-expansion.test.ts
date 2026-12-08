import { afterEach, describe, expect, it, vi } from 'vitest';

/** THE LADDER WITH THE EXPANSION ACTIVE (AUTOMATED). Extended upward only; default build untouched. */
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function load(mode: 'off' | 'active') {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_EXPANSION', mode);
  return { p: await import('./progression'), f: await import('./field-cards'), d: await import('./deck') };
}

describe('level ladder, expansion active', () => {
  it('keeps the default ladder byte-for-byte and appends levels only above the old top', async () => {
    const off = await load('off');
    const on = await load('active');
    expect(off.p.LEVELS).toHaveLength(11);
    expect(on.p.LEVELS.slice(0, 11)).toEqual(off.p.LEVELS);
    const extra = on.p.LEVELS.slice(11);
    expect(extra.length).toBeGreaterThan(0);
    let floor = off.p.LEVELS[10]!.minXp;
    for (const level of extra) {
      expect(level.minXp).toBeGreaterThan(floor);
      floor = level.minXp;
    }
    expect(extra.map((l) => l.level)).toEqual(extra.map((_, i) => 12 + i));
  });
  it('never moves a player who is already on the old ladder (same XP, same level)', async () => {
    const off = await load('off');
    const on = await load('active');
    for (const xp of [0, 249, 250, 599, 600, 8000, 14_999, 15_000, 15_500, 19_999]) {
      expect(on.p.progressFromXp(xp).level, String(xp)).toBe(off.p.progressFromXp(xp).level);
    }
  });
  it('leaves every Field Card threshold untouched, and the top level is reachable by collecting', async () => {
    const off = await load('off');
    const on = await load('active');
    expect(on.f.FIELD_CARD_SLOTS.map((s) => s.xp)).toEqual(off.f.FIELD_CARD_SLOTS.map((s) => s.xp));
    expect(on.p.LEVELS[on.p.LEVELS.length - 1]!.minXp).toBeLessThanOrEqual(on.p.MAX_COLLECTION_XP);
    expect(on.d.COLLECTIBLE_CARDS).toHaveLength(125);
  });
});
