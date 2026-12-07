import { describe, expect, it } from 'vitest';
import { emptyState } from './herbdex-state';
import { homeStateFor, homeWaiting } from './profile-home-state';
import { PRINTED_CARDS } from './deck';

const [a, b, c] = PRINTED_CARDS;
const T = (n: number) => `2026-01-0${n}T00:00:00.000Z`;
const base = () => emptyState();

describe('home state priority', () => {
  it('new when nothing is discovered, even with research active', () => {
    expect(homeStateFor({ state: base(), researchActive: true })).toBe('new');
  });
  it('first discovery for exactly one unlearned find', () => {
    const s = { ...base(), discoveries: { [a!.id]: T(1) } };
    expect(homeStateFor({ state: s, researchActive: true })).toBe('firstDiscovery');
  });
  it('mastery beats learning beats research', () => {
    const s = { ...base(), discoveries: { [a!.id]: T(1), [b!.id]: T(2) }, learned: { [a!.id]: T(3) } };
    expect(homeStateFor({ state: s, researchActive: true })).toBe('mastery');
    expect(homeWaiting({ state: s, researchActive: true })).toEqual(['mastery', 'learning', 'research']);
    const s2 = { ...s, learned: {} };
    expect(homeStateFor({ state: s2, researchActive: true })).toBe('learning');
  });
  it('research then collector', () => {
    const s = {
      ...base(),
      discoveries: { [a!.id]: T(1), [b!.id]: T(2), [c!.id]: T(3) },
      learned: { [a!.id]: T(1), [b!.id]: T(2), [c!.id]: T(3) },
      mastered: { [a!.id]: T(1), [b!.id]: T(2), [c!.id]: T(3) },
    };
    expect(homeStateFor({ state: s, researchActive: true })).toBe('research');
    expect(homeStateFor({ state: s, researchActive: false })).toBe('collector');
  });
});
