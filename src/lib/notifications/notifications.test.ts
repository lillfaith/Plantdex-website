import { describe, expect, it } from 'vitest';
import { PRINTED_CARDS } from '../deck';
import { emptyState } from '../herbdex-state';
import { getCatalogueEntry } from '../catalogue';
import { siteCautionFor } from '../card-cautions';
import { ECO_REGION_CODES } from '../species-regions';
import type { HerbdexState } from '../types';
import { collectionCandidates, companionCandidates, factCandidates, leaderboardCandidates, regionalCandidates, seasonalCandidates } from './content';
import { isAllowedRoute } from './deep-link';
import { parsePrefs } from './preferences';
import { diffPlan, ID_FLOOR, plan, respectQuietHours, type CardOfTheDaySource } from './schedule';
import { DEFAULT_PREFS, type NotificationPrefs } from './types';

const on: NotificationPrefs = { ...DEFAULT_PREFS, enabled: true };
const NOW = new Date(2026, 6, 10, 7, 0, 0); // local 10 Jul 2026, 07:00
const T = '2026-07-10T00:00:00.000Z';
const withFound = (...ids: string[]): HerbdexState => ({
  ...emptyState(),
  discoveries: Object.fromEntries(ids.map((i) => [i, T])),
});
const FORBIDDEN = /spotted|recent|nearby|right now|just now|today only|hurry|last chance|\bfree\b|sale/i;

describe('truthfulness', () => {
  it('regional says recorded-in-your-region, never spotted/recent/nearby, and skips found plants', () => {
    const all = ECO_REGION_CODES.flatMap((c) => regionalCandidates(emptyState(), [c]));
    expect(all.length).toBeGreaterThan(0);
    for (const c of all) {
      expect(c.title).toMatch(/has been recorded in (parts of )?your region!/);
      expect(`${c.title} ${c.body}`).not.toMatch(FORBIDDEN);
      expect(c.evidence).toMatch(/species-regions\.json/);
    }
    const first = all[0]!;
    const id = first.key.replace('regional:', '');
    expect(regionalCandidates(withFound(id), ECO_REGION_CODES).some((c) => c.key === first.key)).toBe(false);
  });

  it('regional is silent with no chosen region', () => {
    expect(regionalCandidates(emptyState(), [])).toEqual([]);
  });

  it('seasonal quotes the season printed on the card for that day', () => {
    const winter = seasonalCandidates(emptyState(), new Date(2026, 0, 15));
    expect(winter.length).toBeGreaterThan(0);
    for (const c of winter) {
      const id = c.key.split(':')[1]!;
      expect(getCatalogueEntry(id)!.season).toBe('winter');
      expect(c.title).toContain("It's winter");
    }
  });

  it('leaderboard exists only with a snapshot, says when, and expires', () => {
    expect(leaderboardCandidates(null)).toEqual([]);
    const [c] = leaderboardCandidates({ fetchedAt: NOW.getTime(), standing: 4, pointsToNext: 12 });
    expect(c!.title).toMatch(/^.{1,3} Last time you checked, you were #4/);
    expect(c!.validUntil).toBeGreaterThan(NOW.getTime());
    const p = plan({ now: NOW, prefs: { ...on, categories: onlyCategory('leaderboard') }, state: emptyState(), regions: [], board: { fetchedAt: NOW.getTime(), standing: 4, pointsToNext: 12 }, days: 7 });
    expect(p.length).toBeGreaterThan(0);
    expect(Math.max(...p.map((n) => n.fireAt.getTime()))).toBeLessThanOrEqual(NOW.getTime() + 2 * 86_400_000 + 1);
  });

  it('facts repeat a printed field verbatim, only for found cards, never hazard cards', () => {
    const everything = withFound(...PRINTED_CARDS.map((h) => h.id));
    const facts = factCandidates(everything);
    expect(facts.length).toBeGreaterThan(20);
    for (const f of facts) {
      const id = f.key.split(':')[1]!;
      const herb = getCatalogueEntry(id)!;
      expect(herb.warning).toBeUndefined();
      expect(siteCautionFor(herb)).toBeUndefined();
      const field = f.key.endsWith('aromatic') ? herb.back.aromatic : herb.back.compounds;
      for (const word of field) expect(f.body.toLowerCase()).toContain(word.toLowerCase());
      expect(f.evidence).toBe(`herbs.json ${id}.back.${f.key.split(':')[2]}`);
      expect(`${f.title} ${f.body}`.replace(herb.commonName, '')).not.toMatch(/heal|treat|cure|edible|safe|eat|taste|medic/i);
    }
    expect(factCandidates(emptyState())).toEqual([]);
    expect(facts.some((f) => f.key.includes('achillea') || f.key.includes('sambucus'))).toBe(false);
  });

  it('companion follows the real garden stage', () => {
    const id = PRINTED_CARDS[0]!.id;
    const c = companionCandidates(withFound(id));
    expect(c).toHaveLength(1);
    expect(c[0]!.title).toContain('sprout');
    expect(c[0]!.body).toContain('Learn its card');
    const learned: HerbdexState = { ...withFound(id), learned: { [id]: T } };
    expect(companionCandidates(learned)[0]!.body).toContain('Find it again');
    const mastered: HerbdexState = { ...learned, mastered: { [id]: T } };
    expect(companionCandidates(mastered)).toEqual([]);
    expect(companionCandidates(emptyState())).toEqual([]);
  });

  it('collection counts are the real counts', () => {
    const c = collectionCandidates(withFound(PRINTED_CARDS[0]!.id, PRINTED_CARDS[1]!.id));
    expect(c[0]!.title).toContain(`2 of ${PRINTED_CARDS.length}`);
    expect(collectionCandidates(emptyState()).some((x) => x.key.startsWith('collection:found'))).toBe(false);
  });

  it('every planned notification is playful and has an allowed deep link', () => {
    const state = withFound(PRINTED_CARDS[0]!.id);
    const p = plan({ now: NOW, prefs: { ...on, maxPerDay: 3, categories: { ...on.categories, cardOfTheDay: true } }, state, regions: ['SE'], board: { fetchedAt: NOW.getTime(), standing: 2, pointsToNext: 5 }, cardOfTheDay: cotd });
    expect(p.length).toBeGreaterThan(10);
    for (const n of p) {
      expect(isAllowedRoute(n.route)).toBe(true);
      expect(n.title).toMatch(/\p{Extended_Pictographic}/u);
      expect(`${n.title} ${n.body}`).not.toMatch(FORBIDDEN);
    }
  });
});

function onlyCategory(c: keyof typeof DEFAULT_PREFS.categories) {
  return Object.fromEntries(Object.keys(DEFAULT_PREFS.categories).map((k) => [k, k === c])) as NotificationPrefs['categories'];
}
const cotd: CardOfTheDaySource = () => ({ herbId: PRINTED_CARDS[5]!.id });

describe('scheduling', () => {
  const base = { now: NOW, state: withFound(PRINTED_CARDS[0]!.id), regions: ['SE' as const], board: null };

  it('plans nothing while disabled', () => {
    expect(plan({ ...base, prefs: DEFAULT_PREFS })).toEqual([]);
  });

  it('respects the daily cap and never repeats a key', () => {
    for (const cap of [1, 2, 3] as const) {
      const p = plan({ ...base, prefs: { ...on, maxPerDay: cap } });
      const perDay = new Map<string, number>();
      for (const n of p) perDay.set(n.fireAt.toDateString(), (perDay.get(n.fireAt.toDateString()) ?? 0) + 1);
      expect(Math.max(...perDay.values())).toBeLessThanOrEqual(cap);
      expect(new Set(p.map((n) => n.key)).size).toBe(p.length);
      expect(new Set(p.map((n) => n.id)).size).toBe(p.length);
      for (const n of p) expect(n.id).toBeGreaterThanOrEqual(ID_FLOOR);
    }
  });

  it('Card of the Day only when subscribed, one per day, outside the cap', () => {
    expect(plan({ ...base, prefs: on, cardOfTheDay: cotd }).some((n) => n.category === 'cardOfTheDay')).toBe(false);
    const sub = { ...on, categories: { ...on.categories, cardOfTheDay: true } };
    const p = plan({ ...base, prefs: sub, cardOfTheDay: cotd });
    const c = p.filter((n) => n.category === 'cardOfTheDay');
    expect(c).toHaveLength(7);
    expect(c.every((n) => n.fireAt.getHours() === 11 && n.fireAt.getMinutes() === 30)).toBe(true);
    expect(p.length).toBeGreaterThan(c.length); // regular notifications still flow
    expect(plan({ ...base, prefs: sub }).some((n) => n.category === 'cardOfTheDay')).toBe(false); // no pick => silent
  });

  it('per-category toggles', () => {
    const p = plan({ ...base, prefs: { ...on, categories: onlyCategory('seasonal') } });
    expect(p.length).toBeGreaterThan(0);
    expect(p.every((n) => n.category === 'seasonal')).toBe(true);
  });

  it('skips recent keys', () => {
    const first = plan({ ...base, prefs: on })[0]!;
    const next = plan({ ...base, prefs: on, recentKeys: [first.key] });
    expect(next.some((n) => n.key === first.key)).toBe(false);
  });

  it('quiet hours', () => {
    const q = { ...on, quietHours: { enabled: true, startMinutes: 21 * 60, endMinutes: 8 * 60 } };
    expect(respectQuietHours(22 * 60, q)).toBeNull();
    expect(respectQuietHours(6 * 60, q)).toBe(8 * 60);
    expect(respectQuietHours(12 * 60, q)).toBe(12 * 60);
    expect(respectQuietHours(2 * 60, { ...q, quietHours: { ...q.quietHours, enabled: false } })).toBe(120);
    const night = plan({ ...base, prefs: { ...q, deliveryMinutes: 23 * 60 } });
    expect(night).toEqual([]);
    const early = plan({ ...base, prefs: { ...q, deliveryMinutes: 5 * 60 }, now: new Date(2026, 6, 10, 1, 0) });
    expect(early.every((n) => n.fireAt.getHours() * 60 + n.fireAt.getMinutes() >= 8 * 60)).toBe(true);
    for (const n of plan({ ...base, prefs: { ...q, maxPerDay: 3, deliveryMinutes: 19 * 60 } })) {
      const m = n.fireAt.getHours() * 60 + n.fireAt.getMinutes();
      expect(m < 21 * 60 && m >= 8 * 60).toBe(true);
    }
  });

  it('never schedules in the past, and is deterministic', () => {
    const p = plan({ ...base, prefs: { ...on, deliveryMinutes: 6 * 60 } });
    expect(p.every((n) => n.fireAt.getTime() > NOW.getTime())).toBe(true);
    expect(plan({ ...base, prefs: on }).map((n) => n.id)).toEqual(plan({ ...base, prefs: on }).map((n) => n.id));
  });

  it('a state change cancels outdated notifications and keeps the rest', () => {
    const a = plan({ ...base, prefs: on });
    const b = plan({ ...base, prefs: on, state: withFound(PRINTED_CARDS[0]!.id, PRINTED_CARDS[1]!.id) });
    const d = diffPlan([...a.map((n) => n.id), 5], b);
    expect(d.cancel).not.toContain(5); // not ours
    expect(d.schedule.length).toBeLessThanOrEqual(b.length);
    expect(diffPlan(a.map((n) => n.id), a)).toEqual({ cancel: [], schedule: [] });
    expect(diffPlan(a.map((n) => n.id), []).cancel).toHaveLength(a.length);
  });
});

describe('preferences and routes', () => {
  it('parsePrefs rebuilds from validated parts', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    const p = parsePrefs({ enabled: true, maxPerDay: 9, deliveryMinutes: 99999, evil: 1, categories: { regional: false, nope: true } });
    expect(p.enabled).toBe(true);
    expect(p.maxPerDay).toBe(DEFAULT_PREFS.maxPerDay);
    expect(p.deliveryMinutes).toBe(DEFAULT_PREFS.deliveryMinutes);
    expect(p.categories.regional).toBe(false);
    expect('evil' in p).toBe(false);
    expect(DEFAULT_PREFS.categories.cardOfTheDay).toBe(false);
  });
  it('deep links are allow-listed', () => {
    expect(isAllowedRoute('/herbdex/taraxacum-officinale')).toBe(true);
    expect(isAllowedRoute('/garden')).toBe(true);
    for (const bad of ['https://evil.example', '//evil', '/admin', '/herbdex/../x', 5, null]) expect(isAllowedRoute(bad)).toBe(false);
  });
});
