import { homePreview, PILOT_RULES, ruleStage, SUPPORTED_TRIGGERS, type FieldStage, type RuleTrigger, type WhileAwayRule } from './rules';
import { placeFor, solarDaysBetween, type Place } from './solar';
import { calendarCaption, calendarSlots, CALENDAR_RECORDS, isSpeciesOfGenusCard, QUALIFYING_GROWTH, recordFor, STATE_ZONES, type CalendarRecord } from './regional-calendar';

/**
 * THE WHILE-YOU-WERE-AWAY ENGINE: PURE, NO CLOCK, NO STORAGE, NO NETWORK.
 *
 * Everything it needs is an argument, which is what makes the awkward cases (a 10 p.m. return, DST,
 * stale weather, four eligible cards) testable as plain data. It awards nothing and touches no
 * progression state: an event is a line of text about a card the player already owns.
 */

export const HOUR = 3_600_000;
/** Nothing older than this is ever shown, whatever its own TTL says. */
export const LOOKBACK_MS = 72 * HOUR;
/** Weather observations older than this are treated as unknown, not as "still true". */
export const WEATHER_MAX_AGE_MS = 6 * HOUR;
/** A field-stage observation is only good for this long (a reviewed window would replace it). */
export const STAGE_MAX_AGE_MS = 21 * 24 * HOUR;
export const FEED_LIMIT = 3;

export interface OwnedCard {
  herbId: string;
  cardNumber: number;
  commonName: string;
  /** The card's own binomial. Rules match it exactly; a genus-only match is never enough. */
  scientificName: string;
  /** ISO timestamp the card was discovered; an event must come after it. */
  discoveredAt: number;
  /** Garden growth drawing index (0 sprout .. 2 flowering): display and tie-break only, never evidence. */
  growthIndex: number;
}

/** What the plant is doing in the field. TEST fixtures only today; no live source exists. */
export interface StageEvidence {
  herbId: string;
  stage: FieldStage;
  /** The taxon the observation was recorded against. Must equal the rule's `source_taxon`. */
  taxon: string;
  observedAt: number;
  /** How the stage is known (see `stage-evidence.ts`). Absent means TEST fixture. */
  basis?: 'sighting' | 'regional' | 'season' | 'fixture';
}

/** Calendar notes read the player's state and recent sightings, never garden mastery. */
export interface CalendarContext {
  /** The two-letter state the player chose, or null. A state with no reviewed record has no calendar note. */
  stateCode: string | null;
  /** Rule id to when a recent sighting of the matching stage was logged (only a record that needs a qualified stage reads this). */
  qualified: Readonly<Record<string, number>>;
}

export interface WeatherEpisode {
  kind: 'rain_onset' | 'overcast_onset';
  startsAt: number;
  /** When it cleared or dried. Absent means "still going". */
  endsAt?: number;
  /** Consecutive hours observed (overcast needs two). */
  hours: number;
}

export interface AwayContext {
  regionId: string | null;
  weather: WeatherEpisode[];
  /** When the weather was fetched/recorded; null means unknown, which disables weather rules. */
  weatherAt: number | null;
  stages: StageEvidence[];
  calendar?: CalendarContext;
}

export interface AwayInterval {
  id: string;
  start: number;
  end: number;
}

export interface AwayEvent {
  id: string;
  ruleId: string;
  trigger: RuleTrigger;
  herbId: string;
  commonName: string;
  cardNumber: number;
  headline: string;
  /** The full field note, kept in the data. */
  note: string;
  /** The concise line Home shows. */
  preview: string;
  priority: 3 | 4 | 5;
  at: number;
  expiresAt: number;
  growthIndex: number;
  sourceTitle: string;
  sourceUrl: string;
  /** `fixture` while the stage or weather came from TEST fixtures. Never shown as live. */
  basis: 'fixture' | 'live';
  /** How sure the plant's real-world stage is: a recent sighting, regional bloom data, a printed-season hint, or a TEST fixture. */
  stageBasis?: 'sighting' | 'regional' | 'season' | 'fixture' | 'calendar';
  stageObservedAt?: number;
  /** For a calendar note: where the window comes from and how coarse it is. Always shown beneath the note, so month-level data never reads as an observation. */
  calendarCaption?: string;
}

interface Slot {
  at: number;
  expiresAt: number;
}

function solarWindows(rule: WhileAwayRule, place: Place, from: number, to: number): Slot[] {
  const out: Slot[] = [];
  const days = solarDaysBetween(from, to, place);
  days.forEach((day, index) => {
    const nextSunrise = days[index + 1]?.sunrise ?? day.sunrise + 24 * HOUR;
    if (rule.trigger === 'sunset') {
      // "Start at sunset, expire at sunrise or TTL."
      out.push({ at: day.sunset, expiresAt: Math.min(day.sunset + rule.ttl_hours * HOUR, nextSunrise) });
    } else if (rule.trigger === 'local_morning') {
      // "Start at sunrise + 1 hour. Expire at solar noon or TTL."
      const at = day.sunrise + HOUR;
      out.push({ at, expiresAt: Math.min(at + rule.ttl_hours * HOUR, day.solarNoon) });
    }
  });
  return out;
}

function weatherWindows(rule: WhileAwayRule, place: Place, context: AwayContext, now: number, from: number, to: number): Slot[] {
  if (context.weatherAt === null || now - context.weatherAt > WEATHER_MAX_AGE_MS) return []; // unknown or stale
  const days = solarDaysBetween(from, to, place);
  const out: Slot[] = [];
  for (const episode of context.weather) {
    if (episode.kind !== rule.trigger) continue;
    let expiresAt = episode.startsAt + rule.ttl_hours * HOUR;
    if (episode.endsAt !== undefined) expiresAt = Math.min(expiresAt, episode.endsAt);
    if (rule.trigger === 'overcast_onset') {
      // "Change to sustained overcast during daylight", two consecutive hours, "expire at clearing, sunset or TTL".
      if (episode.hours < 2) continue;
      const day = days.find((d) => episode.startsAt >= d.sunrise && episode.startsAt < d.sunset);
      if (!day) continue;
      expiresAt = Math.min(expiresAt, day.sunset);
    }
    out.push({ at: episode.startsAt, expiresAt });
  }
  return out;
}

function windowsFor(rule: WhileAwayRule, place: Place, context: AwayContext, now: number, from: number, to: number): Slot[] {
  return rule.trigger === 'sunset' || rule.trigger === 'local_morning'
    ? solarWindows(rule, place, from, to)
    : weatherWindows(rule, place, context, now, from, to);
}

export interface EligibleInput {
  owned: readonly OwnedCard[];
  interval: AwayInterval | null;
  context: AwayContext | null;
  now: number;
  rules?: readonly WhileAwayRule[];
  basis?: 'fixture' | 'live';
  /** Reviewed regional calendars. Defaults to the owner-approved bundle. */
  calendar?: readonly CalendarRecord[];
}

/** Priority desc, event time desc, planted/grown plants first, then a stable card id. */
const RANK = { sighting: 3, regional: 2, calendar: 2, season: 1, fixture: 0 } as const;
export function compareEvents(a: AwayEvent, b: AwayEvent): number {
  // Regional bloom data and sightings lift flower-specific notes above a season hint, after priority.
  return b.priority - a.priority || RANK[b.stageBasis ?? 'fixture'] - RANK[a.stageBasis ?? 'fixture'] || b.at - a.at || b.growthIndex - a.growthIndex || a.herbId.localeCompare(b.herbId) || a.ruleId.localeCompare(b.ruleId);
}

/**
 * Every event a returning player is eligible to see, already ordered and de-duplicated by card.
 * Anything missing, unknown or unsupported yields NO event rather than a guess.
 */
export function eligibleEvents({ owned, interval, context, now, rules = PILOT_RULES, basis = 'fixture', calendar = CALENDAR_RECORDS }: EligibleInput): AwayEvent[] {
  if (!interval || !context || interval.end <= interval.start) return [];
  const place = placeFor(context.regionId); // null (unsupported or missing region) still allows calendar notes, which need a state, not a solar place
  const from = Math.max(interval.start, now - LOOKBACK_MS);
  const to = Math.min(interval.end, now);
  if (to <= from) return [];

  const events: AwayEvent[] = [];
  for (const rule of rules) {
    if (!SUPPORTED_TRIGGERS.includes(rule.trigger)) continue; // an unsupported trigger is research, never behaviour
    const card = owned.find((c) => c.cardNumber === rule.card_id);
    if (!card) continue; // not owned
    // Species-specific: a genus match is not enough. The ONE exception is a calendar note for a species of a genus card ("Rubus spp."), which also needs the player's
    // own sighting to have identified exactly that species (see `calendarEvents`).
    const genusCard = rule.trigger === 'local_stage_start' && isSpeciesOfGenusCard(card.scientificName, rule.source_taxon);
    if (card.scientificName !== rule.source_taxon && !genusCard) continue;
    if (rule.trigger === 'local_stage_start') {
      events.push(...calendarEvents(rule, card, context, calendar, now, from, to, basis, genusCard));
      continue;
    }
    if (!place) continue; // solar and weather rules need a supported place
    const stage = ruleStage(rule);
    const evidence = context.stages.find(
      (e) => e.herbId === card.herbId && e.stage === stage && e.taxon === rule.source_taxon && now - e.observedAt <= STAGE_MAX_AGE_MS,
    );
    if (!evidence) continue; // wrong stage, other taxon, or no/old evidence
    for (const slot of windowsFor(rule, place, context, now, from, to)) {
      if (slot.at < from || slot.at > to) continue; // not inside the away interval / lookback
      if (slot.at < card.discoveredAt) continue; // before the player owned the card
      if (now >= slot.expiresAt) continue; // expired
      events.push({
        id: `${rule.rule_id}@${slot.at}`,
        ruleId: rule.rule_id,
        trigger: rule.trigger,
        herbId: card.herbId,
        commonName: card.commonName,
        cardNumber: card.cardNumber,
        headline: rule.headline,
        note: rule.notification,
        preview: homePreview(rule),
        priority: rule.priority,
        at: slot.at,
        expiresAt: slot.expiresAt,
        growthIndex: card.growthIndex,
        sourceTitle: rule.source_title,
        sourceUrl: rule.source_url,
        basis,
        stageBasis: evidence.basis ?? 'fixture',
        stageObservedAt: evidence.observedAt,
      });
    }
  }
  events.sort(compareEvents);
  const seen = new Set<string>();
  return events.filter((event) => (seen.has(event.herbId) ? false : (seen.add(event.herbId), true)));
}

/**
 * A reviewed regional window opening during the absence. ALL of: a record for exactly this rule, this taxon and this STATE (a missing or conflicting record is
 * ineligible, never defaulted), a zone to read its dates in, a real start date, and, for a record that says a stage observation is required, a recent sighting of
 * that stage. The note is offered once per opening and expires with its TTL or the window's own end.
 */
function calendarEvents(rule: WhileAwayRule, card: OwnedCard, context: AwayContext, records: readonly CalendarRecord[], now: number, from: number, to: number, basis: 'fixture' | 'live', genusCard: boolean): AwayEvent[] {
  const stateCode = context.calendar?.stateCode ?? null;
  if (!stateCode) return [];
  const zone = STATE_ZONES[stateCode];
  if (!zone) return [];
  const record = recordFor(records, rule, stateCode);
  if (!record || record.card_id !== card.cardNumber) return [];
  let observedAt: number | undefined;
  // A genus card says nothing about which species the player found: only a sighting that identified exactly this species can carry the note.
  if (record.qualified_stage_observation_required_before_firing || genusCard) {
    if (!QUALIFYING_GROWTH[record.rule_stage]) return [];
    observedAt = context.calendar?.qualified[rule.rule_id];
    if (observedAt === undefined || now - observedAt > STAGE_MAX_AGE_MS) return [];
  }
  const out: AwayEvent[] = [];
  for (const slot of calendarSlots(rule, record, zone, from, to)) {
    if (slot.at < card.discoveredAt || now >= slot.expiresAt) continue;
    out.push({
      id: `${rule.rule_id}@${slot.at}`,
      ruleId: rule.rule_id,
      trigger: rule.trigger,
      herbId: card.herbId,
      commonName: card.commonName,
      cardNumber: card.cardNumber,
      headline: rule.headline,
      note: rule.notification,
      preview: homePreview(rule),
      priority: rule.priority,
      at: slot.at,
      expiresAt: slot.expiresAt,
      growthIndex: card.growthIndex,
      sourceTitle: record.source_title,
      sourceUrl: record.source_url,
      basis,
      stageBasis: 'calendar',
      ...(observedAt !== undefined ? { stageObservedAt: observedAt } : {}),
      calendarCaption: calendarCaption(record),
    });
  }
  return out;
}

export interface FeedPick {
  rows: AwayEvent[];
  /** Event ids in the order they were last shown (oldest first), to carry into the next refresh. */
  seen: string[];
}

/**
 * Choose what to show. `refresh` rotates unseen events in first; with `limit` or fewer eligible the
 * whole set is reused. Fewer than `limit` is fine, and an empty feed is simply empty.
 */
export function pickFeed(eligible: readonly AwayEvent[], seen: readonly string[], refresh: boolean, limit: number = FEED_LIMIT): FeedPick {
  const eligibleIds = new Set(eligible.map((e) => e.id));
  const seenLive = seen.filter((id) => eligibleIds.has(id));
  if (eligible.length <= limit || !refresh) {
    const rows = eligible.slice(0, limit);
    return { rows, seen: [...seenLive.filter((id) => !rows.some((r) => r.id === id)), ...rows.map((r) => r.id)] };
  }
  const unseen = eligible.filter((e) => !seenLive.includes(e.id));
  const oldestFirst = seenLive.map((id) => eligible.find((e) => e.id === id)!).filter(Boolean);
  const rows = [...unseen, ...oldestFirst].slice(0, limit).sort(compareEvents);
  return { rows, seen: [...seenLive.filter((id) => !rows.some((r) => r.id === id)), ...rows.map((r) => r.id)] };
}
