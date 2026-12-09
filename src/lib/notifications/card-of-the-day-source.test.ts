import { describe, expect, it } from 'vitest';
import { PRINTED_CARDS } from '../deck';
import type { CardOfTheDayInfo } from '../coins';
import { cardOfTheDaySourceFor } from './card-of-the-day-source';
import { CARD_OF_THE_DAY_ROUTE, isAllowedRoute } from './deep-link';
import { diffPlan, plan } from './schedule';
import { DEFAULT_PREFS } from './types';
import { emptyState } from '../herbdex-state';

const herbId = PRINTED_CARDS[3]!.id;
const info = (over: Partial<CardOfTheDayInfo> = {}): CardOfTheDayInfo => ({
  day: '2026-12-09', herbId, reward: 50, completed: false, resetsAt: Date.parse('2026-12-10T00:00:00Z'), payoutsEnabled: true, ...over,
});
const prefs = { ...DEFAULT_PREFS, enabled: true, categories: { ...DEFAULT_PREFS.categories, cardOfTheDay: true } };
const run = (now: Date, i: CardOfTheDayInfo | null) =>
  plan({ now, prefs, state: emptyState(), regions: [], board: null, cardOfTheDay: cardOfTheDaySourceFor(i), days: 3 }).filter((n) => n.category === 'cardOfTheDay');

describe('Card of the Day notification source', () => {
  it('plans one notification inside the server day and never beyond the UTC reset', () => {
    // TZ is whatever the runner uses; build the clock from local parts so the 09:00 local slot is tomorrow-or-today deterministically.
    const now = new Date(Date.parse('2026-12-09T00:30:00Z'));
    const planned = run(now, info());
    for (const n of planned) {
      expect(n.fireAt.getTime()).toBeGreaterThanOrEqual(Date.parse('2026-12-09T00:00:00Z'));
      expect(n.fireAt.getTime()).toBeLessThan(Date.parse('2026-12-10T00:00:00Z'));
      expect(n.route).toBe(CARD_OF_THE_DAY_ROUTE);
      expect(isAllowedRoute(n.route)).toBe(true);
    }
    expect(planned.length).toBeLessThanOrEqual(1);
  });
  it('plans nothing once the day is completed, which cancels a pending reminder', () => {
    const now = new Date(Date.parse('2026-12-09T00:30:00Z'));
    const before = run(now, info());
    const after = run(now, info({ completed: true }));
    expect(after).toHaveLength(0);
    expect(diffPlan(before.map((n) => n.id), after).cancel).toEqual(before.map((n) => n.id));
  });
  it('plans nothing without a server pick, and for a fire time after the reset', () => {
    const now = new Date(Date.parse('2026-12-09T00:30:00Z'));
    expect(run(now, null)).toHaveLength(0);
    const src = cardOfTheDaySourceFor(info());
    expect(src('2026-12-10', new Date('2026-12-10T00:00:00Z'))).toBeNull(); // exactly the reset
    expect(src('2026-12-10', new Date('2026-12-09T23:59:59Z'))?.herbId).toBe(herbId);
    expect(src('2026-12-08', new Date('2026-12-08T12:00:00Z'))).toBeNull(); // before the day
  });
  it('is replaced the next day by the next pick', () => {
    const next = info({ day: '2026-12-10', herbId: PRINTED_CARDS[4]!.id, resetsAt: Date.parse('2026-12-11T00:00:00Z') });
    expect(cardOfTheDaySourceFor(next)('x', new Date('2026-12-10T12:00:00Z'))?.herbId).toBe(PRINTED_CARDS[4]!.id);
    expect(cardOfTheDaySourceFor(next)('x', new Date('2026-12-09T12:00:00Z'))).toBeNull();
  });
});
