import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * FIELD RESEARCH WITH THE EXPANSION ACTIVE (AUTOMATED). The pool is every collectible card; every standing
 * task stays completable against real supply; and no daily asks a player to go and FIND an expansion plant
 * (no regional data). Default-build behaviour is pinned by research.test.ts.
 */
const at = '2026-01-01T00:00:00.000Z';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function load(mode: 'off' | 'active') {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_EXPANSION', mode);
  return {
    research: await import('./research'),
    reducer: await import('./herbdex-reducer'),
    state: await import('./herbdex-state'),
    deck: await import('./deck'),
  };
}

describe('Field Research, expansion active', () => {
  it('uses every collectible card as its pool, and Collection 01 alone when the gate is closed', async () => {
    const on = await load('active');
    expect(on.research.RESEARCH_POOL).toHaveLength(125);
    const off = await load('off');
    expect(off.research.RESEARCH_POOL).toHaveLength(45);
  });
  it('is completable end to end: mastering every collectible completes every standing task', async () => {
    const { research, reducer, state: st, deck } = await load('active');
    let state = st.emptyState();
    const counts: Record<string, number> = {};
    for (const herb of deck.COLLECTIBLE_CARDS) {
      state = reducer.applyDiscovery(state, herb.id, at).state;
      state = reducer.applyLearned(state, herb.id, at).state;
      state = { ...state, mastered: { ...state.mastered, [herb.id]: at } };
      counts[herb.id] = 2;
    }
    const world = research.buildWorld(state, counts);
    for (const task of research.STANDING_TASKS) {
      expect(research.progressForTask(task, world).qualifies, task.id).toBe(true);
    }
  });
  it('sizes every step against real supply', async () => {
    const { research } = await load('active');
    for (const task of research.STANDING_TASKS) for (const step of task.steps) expect(step.target).toBeGreaterThan(0);
    const winter = research.STANDING_TASKS.find((t) => t.id === 'seasonal:winter')!;
    expect(winter.herbIds.length).toBeGreaterThanOrEqual(1);
    for (const step of winter.steps) expect(step.target).toBeLessThanOrEqual(winter.herbIds.length);
  });
  it('never offers a find daily for an expansion card, whatever the date', async () => {
    const { research, state: st, deck } = await load('active');
    const world = research.buildWorld(st.emptyState(), {});
    const printed = new Set(deck.PRINTED_CARDS.map((h) => h.id));
    for (let d = 1; d <= 28; d += 1) {
      const key = `2026-02-${String(d).padStart(2, '0')}`;
      for (const task of research.pickDailyTasks(world, key, new Set(), 3)) {
        const [, template, herbId] = task.id.split(':');
        if (template === 'find') expect(printed.has(herbId!), task.id).toBe(true);
      }
    }
  });
  it('can offer a learn daily for an expansion card once it has been found', async () => {
    const { research, reducer, state: st } = await load('active');
    const found = reducer.applyDiscovery(st.emptyState(), 'cornus-florida', at).state;
    const world = research.buildWorld(found, {});
    const task = research.researchTaskById('daily:learn:cornus-florida');
    expect(task).toBeDefined();
    expect(research.progressForTask(task!, world).done).toBe(false);
  });
});
