import { describe, expect, it } from 'vitest';
import { compareEvents, eligibleEvents, FEED_LIMIT, HOUR, LOOKBACK_MS, pickFeed, type AwayEvent, type OwnedCard } from './engine';
import { fixtureContext, fixtureRules } from './fixtures';
import { solarDay, placeFor, solarDaysBetween, localYmd } from './solar';

const DISCOVERED = Date.parse('2026-11-01T12:00:00Z');
const card = (cardNumber: number, herbId: string, commonName: string, scientificName: string, growthIndex = 0): OwnedCard => ({
  herbId, cardNumber, commonName, scientificName, discoveredAt: DISCOVERED, growthIndex,
});
const DANDELION = card(1, 'taraxacum-officinale', 'Dandelion', 'Taraxacum officinale', 1);
const WOOD_SORREL = card(9, 'oxalis-stricta', 'Wood Sorrel', 'Oxalis stricta', 1);
const CHICORY = card(21, 'cichorium-intybus', 'Chicory', 'Cichorium intybus', 0);
const SPRING_BEAUTY = card(73, 'claytonia-virginica', 'Virginia Spring Beauty', 'Claytonia virginica', 0);
const ALL = [DANDELION, WOOD_SORREL, CHICORY, SPRING_BEAUTY];

// 10 p.m. EST on 12 Dec 2026, back after a day out.
const EVENING = Date.parse('2026-12-13T03:00:00Z');
const EVENING_AWAY = { id: 'a', start: Date.parse('2026-12-12T20:00:00Z'), end: EVENING };
// 10 a.m. EST on 12 Dec 2026.
const MORNING = Date.parse('2026-12-12T15:00:00Z');
const MORNING_AWAY = { id: 'm', start: Date.parse('2026-12-11T23:00:00Z'), end: MORNING };

const run = (scenario: Parameters<typeof fixtureContext>[0], now: number, interval: typeof EVENING_AWAY, owned: readonly OwnedCard[] = ALL) =>
  eligibleEvents({ owned, interval, context: fixtureContext(scenario, now), now, rules: fixtureRules(scenario) });
const names = (events: AwayEvent[]) => events.map((e) => e.commonName);

describe('solar events (real, local, no network)', () => {
  const place = placeFor('us-ga')!;
  const hm = (ms: number) =>
    new Date(ms).toLocaleTimeString('en-US', { timeZone: place.timeZone, hour12: false, hour: '2-digit', minute: '2-digit' });
  const minutes = (text: string) => Number(text.slice(0, 2)) * 60 + Number(text.slice(3));

  it.each([
    [{ y: 2026, m: 12, d: 13 }, '07:27', '17:28'],
    [{ y: 2026, m: 6, d: 21 }, '06:25', '20:44'],
    [{ y: 2026, m: 3, d: 8 }, '07:53', '19:36'], // DST starts this day
    [{ y: 2026, m: 11, d: 1 }, '06:51', '17:42'], // DST ends this day
  ])('matches known Georgia times for %j', (date, rise, set) => {
    const day = solarDay(date, place.lat, place.lon)!;
    expect(Math.abs(minutes(hm(day.sunrise)) - minutes(rise))).toBeLessThanOrEqual(3);
    expect(Math.abs(minutes(hm(day.sunset)) - minutes(set))).toBeLessThanOrEqual(3);
  });

  it('keeps one solar day per local date across both DST changes', () => {
    for (const around of ['2026-03-08T16:00:00Z', '2026-11-01T16:00:00Z']) {
      const t = Date.parse(around);
      const days = solarDaysBetween(t - 24 * HOUR, t + 24 * HOUR, place);
      const dates = days.map((d) => JSON.stringify(localYmd(d.sunset, place.timeZone)));
      expect(new Set(dates).size).toBe(dates.length);
      expect(days.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('eligibility', () => {
  it('a 10 p.m. return shows the sunset and rain responses, newest first', () => {
    const events = run('evening', EVENING, EVENING_AWAY);
    expect(names(events)).toEqual(['Dandelion', 'Wood Sorrel']);
    expect(events.every((e) => e.basis === 'fixture')).toBe(true);
    const sunset = events.find((e) => e.ruleId === '9-sunset-leaf')!;
    expect(sunset.expiresAt).toBeGreaterThan(EVENING); // runs until sunrise
  });

  it('a morning return shows morning, overcast and rain events', () => {
    expect(names(run('morning', MORNING, MORNING_AWAY))).toEqual(['Dandelion', 'Virginia Spring Beauty', 'Chicory']);
  });

  it('shows nothing for a card the player does not own', () => {
    expect(names(run('evening', EVENING, EVENING_AWAY, [WOOD_SORREL]))).toEqual(['Wood Sorrel']);
    expect(run('evening', EVENING, EVENING_AWAY, [])).toEqual([]);
  });

  it('shows nothing when the plant is in the wrong stage, and uses the stage rule that fits', () => {
    expect(names(run('evening', EVENING, EVENING_AWAY, [DANDELION]))).toEqual(['Dandelion']);
    const seed = run('wrongstage', EVENING, EVENING_AWAY, [DANDELION]);
    expect(seed.map((e) => e.ruleId)).toEqual(['1-rain_onset-mature_seed']);
  });

  it('is species-specific: a genus-only card never matches', () => {
    const genusOnly = { ...DANDELION, scientificName: 'Taraxacum sp.' };
    expect(run('evening', EVENING, EVENING_AWAY, [genusOnly])).toEqual([]);
  });

  it('ignores events from before the player owned the card', () => {
    const late = { ...WOOD_SORREL, discoveredAt: EVENING - HOUR };
    expect(run('evening', EVENING, EVENING_AWAY, [late])).toEqual([]);
  });

  it('skips everything without a region, or in an unsupported one', () => {
    const base = fixtureContext('evening', EVENING);
    for (const regionId of [null, 'us-ak', 'us-hi', 'ca-on']) {
      expect(eligibleEvents({ owned: ALL, interval: EVENING_AWAY, context: { ...base, regionId }, now: EVENING })).toEqual([]);
    }
  });

  it('skips with no context, no interval, or an empty interval', () => {
    const context = fixtureContext('evening', EVENING);
    expect(eligibleEvents({ owned: ALL, interval: EVENING_AWAY, context: null, now: EVENING })).toEqual([]);
    expect(eligibleEvents({ owned: ALL, interval: null, context, now: EVENING })).toEqual([]);
    expect(eligibleEvents({ owned: ALL, interval: { id: 'z', start: EVENING, end: EVENING }, context, now: EVENING })).toEqual([]);
  });

  it('treats stale or missing weather as unknown, but solar events still work', () => {
    expect(run('stale', EVENING, EVENING_AWAY, [DANDELION])).toEqual([]);
    const stale = fixtureContext('stale', EVENING);
    const withSunset = { ...stale, stages: [...stale.stages, { herbId: WOOD_SORREL.herbId, stage: 'leaf' as const, taxon: 'Oxalis stricta', observedAt: EVENING }] };
    expect(names(eligibleEvents({ owned: [DANDELION, WOOD_SORREL], interval: EVENING_AWAY, context: withSunset, now: EVENING }))).toEqual(['Wood Sorrel']);
    expect(eligibleEvents({ owned: [DANDELION], interval: EVENING_AWAY, context: { ...stale, weatherAt: null }, now: EVENING })).toEqual([]);
  });

  it('expires events at their own TTL, at sunrise (sunset rule) and at solar noon (morning rule)', () => {
    // The world is observed at EVENING and the player returns later: nothing is rebuilt around the later time.
    const observed = fixtureContext('evening', EVENING);
    const later = (now: number, owned: OwnedCard[]) =>
      eligibleEvents({ owned, interval: { ...EVENING_AWAY, end: now }, context: observed, now, rules: fixtureRules('evening') });
    expect(names(later(EVENING + 1.5 * HOUR, [DANDELION]))).toEqual(['Dandelion']); // inside the 4 h TTL
    expect(later(EVENING + 3 * HOUR, [DANDELION])).toEqual([]); // rain began 2 h before EVENING, TTL 4 h
    expect(names(later(EVENING + 5 * HOUR, [WOOD_SORREL]))).toEqual(['Wood Sorrel']); // 3 a.m., still before sunrise
    expect(later(Date.parse('2026-12-13T13:00:00Z'), [WOOD_SORREL])).toEqual([]); // 8 a.m., after sunrise

    const morning = fixtureContext('morning', MORNING);
    const chicory = (now: number) =>
      eligibleEvents({ owned: [CHICORY], interval: { ...MORNING_AWAY, end: now }, context: { ...morning, weatherAt: now }, now, rules: fixtureRules('morning') });
    expect(names(chicory(MORNING))).toEqual(['Chicory']);
    expect(chicory(Date.parse('2026-12-12T18:00:00Z'))).toEqual([]); // 1 p.m., after solar noon
  });

  it('never looks back further than 72 hours', () => {
    const wideAway = { id: 'w', start: EVENING - 6 * 24 * HOUR, end: EVENING };
    const events = eligibleEvents({ owned: [WOOD_SORREL], interval: wideAway, context: fixtureContext('evening', EVENING), now: EVENING });
    for (const event of events) expect(event.at).toBeGreaterThanOrEqual(EVENING - LOOKBACK_MS);
  });

  it('works on the spring-forward and fall-back days', () => {
    for (const [now, local] of [['2026-03-09T03:00:00Z', '2026-03-08'], ['2026-11-02T03:00:00Z', '2026-11-01']] as const) {
      const t = Date.parse(now);
      const away = { id: 'd', start: t - 8 * HOUR, end: t };
      const ctx = fixtureContext('evening', t);
      const owned = { ...WOOD_SORREL, discoveredAt: Date.parse('2026-01-02T12:00:00Z') };
      const events = eligibleEvents({ owned: [owned], interval: away, context: ctx, now: t });
      expect(events).toHaveLength(1);
      expect(JSON.stringify(localYmd(events[0]!.at, 'America/New_York'))).toBe(JSON.stringify({ y: Number(local.slice(0, 4)), m: Number(local.slice(5, 7)), d: Number(local.slice(8)) }));
    }
  });
});

describe('ordering', () => {
  const event = (over: Partial<AwayEvent>): AwayEvent => ({
    id: 'x', ruleId: 'r', trigger: 'rain_onset', herbId: 'a', commonName: 'A', cardNumber: 1, headline: '', note: '', preview: '', priority: 3, at: 0, expiresAt: 1,
    growthIndex: 0, sourceTitle: '', sourceUrl: '', basis: 'fixture', ...over,
  });

  it('sorts priority first, then recency, then grown plants, then a stable id', () => {
    const list = [
      event({ id: '1', herbId: 'b', priority: 3, at: 900 }),
      event({ id: '2', herbId: 'c', priority: 5, at: 100 }),
      event({ id: '3', herbId: 'd', priority: 5, at: 200 }),
      event({ id: '4', herbId: 'f', priority: 5, at: 200, growthIndex: 2 }),
      event({ id: '5', herbId: 'e', priority: 5, at: 200, growthIndex: 2 }),
    ].sort(compareEvents);
    expect(list.map((e) => e.id)).toEqual(['5', '4', '3', '2', '1']);
  });
});

describe('the feed: limit, reuse and rotation', () => {
  const rotation = () => run('rotation', MORNING, MORNING_AWAY);

  it('four species are eligible in the rotation fixture and the first view shows three', () => {
    const eligible = rotation();
    expect(eligible).toHaveLength(4);
    const first = pickFeed(eligible, [], false);
    expect(first.rows).toHaveLength(FEED_LIMIT);
  });

  it('refresh brings the unseen one in and, over refreshes, shows every species', () => {
    const eligible = rotation();
    let { rows, seen } = pickFeed(eligible, [], false);
    const shown = new Set(rows.map((r) => r.herbId));
    const previous = rows.map((r) => r.id).join();
    ({ rows, seen } = pickFeed(eligible, seen, true));
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.id).join()).not.toBe(previous);
    rows.forEach((r) => shown.add(r.herbId));
    expect(shown.size).toBe(4);
    for (let i = 0; i < 6; i += 1) {
      const before = rows.map((r) => r.id).join();
      ({ rows, seen } = pickFeed(eligible, seen, true));
      expect(rows.map((r) => r.id).join()).not.toBe(before);
    }
  });

  it('reuses the set when three or fewer are eligible, and shows fewer than three when it must', () => {
    const three = run('morning', MORNING, MORNING_AWAY);
    expect(pickFeed(three, [], true).rows).toHaveLength(3);
    const two = run('evening', EVENING, EVENING_AWAY);
    expect(pickFeed(two, [], true).rows).toEqual(two);
    expect(pickFeed(run('sparse', EVENING, EVENING_AWAY), [], true).rows).toHaveLength(1);
  });

  it('an empty feed stays empty', () => {
    expect(pickFeed([], [], true)).toEqual({ rows: [], seen: [] });
    expect(run('empty', EVENING, EVENING_AWAY)).toEqual([]);
  });
});
