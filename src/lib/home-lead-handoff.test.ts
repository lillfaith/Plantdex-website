import { describe, expect, it } from 'vitest';
import { homeCandidates, homeStateFor } from './profile-home-state';
import type { HerbdexState } from './types';

const T = '2026-06-01T12:00:00.000Z';
const base = (over: Partial<HerbdexState>): HerbdexState => ({ discoveries: {}, learned: {}, mastered: {}, research: {}, achievements: {}, ...over }) as HerbdexState;

describe('after a card is mastered, the next eligible plant takes the Home hero', () => {
  const ids = ['taraxacum-officinale', 'oxalis-stricta', 'cichorium-intybus'];
  const disc = Object.fromEntries(ids.map((id) => [id, T]));
  it('another learned card replaces the mastered one as "ready to master"', () => {
    const before = base({ discoveries: disc, learned: { 'taraxacum-officinale': T, 'oxalis-stricta': T } });
    expect(homeStateFor({ state: before, researchActive: false })).toBe('mastery');
    const dandelion = homeCandidates(before).toMaster.some((c) => c.id === 'taraxacum-officinale');
    expect(dandelion).toBe(true);
    const after = base({ discoveries: disc, learned: before.learned, mastered: { 'taraxacum-officinale': T } });
    const { toMaster } = homeCandidates(after);
    expect(toMaster.map((c) => c.id)).not.toContain('taraxacum-officinale');
    expect(toMaster.length).toBeGreaterThan(0);
    expect(homeStateFor({ state: after, researchActive: false })).toBe('mastery');
  });
  it('with nothing left to master, a discovered card becomes "ready to learn"', () => {
    const after = base({ discoveries: disc, learned: { 'taraxacum-officinale': T }, mastered: { 'taraxacum-officinale': T } });
    expect(homeCandidates(after).toMaster).toHaveLength(0);
    expect(homeStateFor({ state: after, researchActive: false })).toBe('learning');
    expect(homeCandidates(after).toLearn.map((c) => c.id)).not.toContain('taraxacum-officinale');
  });
  it('with everything mastered the hero is the collector state, not a stale card', () => {
    const all = Object.fromEntries(ids.map((id) => [id, T]));
    expect(homeStateFor({ state: base({ discoveries: all, learned: all, mastered: all }), researchActive: false })).toBe('collector');
  });
});
