import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * EXISTING-PLAYER COMPATIBILITY (AUTOMATED). A saved state from rc/v1 - written before any
 * expansion code existed - loads unchanged, and its XP, level and achievements are identical
 * with the expansion gate off AND on (no expansion discoveries in it).
 */
const T = '2026-01-02T03:04:05.000Z';
const RC_V1_SAVE = {
  version: 1,
  discoveries: Object.fromEntries(
    ['taraxacum-officinale', 'rumex-obtusifolius', 'solidago-canadensis', 'plantago-major', 'trifolium-pratense', 'echinacea-purpurea'].map((id) => [id, T]),
  ),
  learned: { 'taraxacum-officinale': T, 'plantago-major': T },
  mastered: { 'taraxacum-officinale': T },
  research: {},
  achievements: { 'first-find': T },
};

async function under(mode: 'off' | 'test') {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_EXPANSION', mode);
  const { parseState } = await import('./herbdex-state');
  const { progressFromState } = await import('./progression');
  const { newlyUnlocked } = await import('./achievements');
  const { masteryTotals } = await import('./mastery');
  const { PRINTED_DECK_SIZE } = await import('./deck');
  const state = parseState(JSON.parse(JSON.stringify(RC_V1_SAVE)));
  const p = progressFromState(state);
  return { state, xp: p.xp, level: p.level, achievements: newlyUnlocked(state), totals: masteryTotals(state), size: PRINTED_DECK_SIZE };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('a saved rc/v1 state', () => {
  it('loads unchanged under both modes', async () => {
    for (const mode of ['off', 'test'] as const) {
      const r = await under(mode);
      expect(r.state.discoveries).toEqual(RC_V1_SAVE.discoveries);
      expect(r.state.learned).toEqual(RC_V1_SAVE.learned);
      expect(r.state.mastered).toEqual(RC_V1_SAVE.mastered);
      expect(r.state.achievements).toEqual(RC_V1_SAVE.achievements);
    }
  });
  it('has identical XP, level, achievements and Collection 01 totals with the gate off and on', async () => {
    const off = await under('off');
    const on = await under('test');
    expect(on.xp).toBe(off.xp);
    expect(on.level).toEqual(off.level);
    expect(on.achievements).toEqual(off.achievements);
    expect(on.totals).toEqual(off.totals);
    expect(on.size).toBe(45);
    expect(off.xp).toBeGreaterThan(0);
  });
  it('credits an expansion discovery its own card XP only when the gate is on, never changing the 45-card total', async () => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_EXPANSION', 'test');
    const { xpForDiscoveries } = await import('./progression');
    const { getCollectibleCard } = await import('./deck');
    expect(xpForDiscoveries(['cornus-florida'])).toBe(getCollectibleCard('cornus-florida')!.xp);
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_EXPANSION', 'off');
    const off = await import('./progression');
    expect(off.xpForDiscoveries(['cornus-florida'])).toBe(0);
  });
});
