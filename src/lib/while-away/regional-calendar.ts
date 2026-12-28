import bundle from './calendar-rules.json';
import { addDays, localYmd, STATE_PLACES, type Ymd } from './solar';
import type { WhileAwayRule } from './rules';

/**
 * REVIEWED REGIONAL CALENDARS FOR `local_stage_start` NOTES. PURE: NO CLOCK, NO STORAGE, NO NETWORK.
 *
 * Source of record: `docs/while-away/regional-calendar.source.json`, imported from the phenology research handoff by
 * `scripts/while-away/import_phenology.py`. THIS MODULE READS ONLY `calendar-rules.json`, which `extract_calendar.py` fills from the OWNER'S approvals
 * (`calendar-approvals.json`: 66 notes and 103 state windows approved 2026-12-28; two held for rewording). Nothing reaches a player that the owner has not approved.
 *
 * WHAT A RECORD MAY AND MAY NOT SAY.
 *  - It is joined by RULE ID, the card's EXACT scientific name and a STATE code. A named region or a locality has no reviewed mapping onto the state the app
 *    knows, so it never matches (and the extractor refuses to bundle one). A state with no record is not supported: no default, no national average.
 *  - Dates are month-days read in the state's own IANA zone. Most sources give a MONTH, so the first of a month is an operational boundary, not an
 *    observation: the caption says "may be beginning", never "bloomed today" (`calendarCaption`). `year_round` / no-onset records have a null start and
 *    never schedule an annual onset. A null end means no calendar end is inferred.
 *  - A record flagged `qualified_stage_observation_required_before_firing` (a combined flower/fruit proxy, or an ambiguous stage) fires only with a recent sighting
 *    of the matching stage. The window alone is never evidence that a part is present.
 *  - Mature seed, fruit or edibility are never inferred from flowering dates. A calendar note is not permission to harvest.
 */

export type DatePrecision =
  | 'month'
  | 'partial_month'
  | 'meteorological_season'
  | 'week_of_month'
  | 'month_start_event_end'
  | 'year_round'
  | 'season_convention'
  | 'month_start_seasonal_end'
  | 'reported_day_range'
  | 'month_start_only';

export interface CalendarRecord {
  key: string;
  rule_id: string;
  card_id: number;
  plant: string;
  catalog_taxon: string;
  required_source_taxon: string;
  rule_stage: string;
  evidence_stage: string;
  region_type: 'state' | 'named_region' | 'locality';
  region_code: string;
  region_label: string;
  start_month_day: string | null;
  end_month_day: string | null;
  date_precision: DatePrecision;
  timing_type: string;
  source_url: string;
  source_title: string;
  evidence_summary: string;
  notes: string;
  evidence_quality: string;
  qualified_stage_observation_required_before_firing: boolean;
  calendar_review_status: string;
  publish_status: string;
}

/** Approved rules and records only: exactly what `calendar-approvals.json` lists. */
export const CALENDAR_RULES: readonly WhileAwayRule[] = bundle.rules as unknown as WhileAwayRule[];
export const CALENDAR_RECORDS: readonly CalendarRecord[] = bundle.records as unknown as CalendarRecord[];

/**
 * The IANA zone each state's calendar is read in: the zone of its capital (`STATE_PLACES`). A state that spans two zones is read in this one, which moves a window
 * boundary by at most an hour and never by a day (the boundary is local midnight).
 */
export const STATE_ZONES: Readonly<Record<string, string>> = Object.freeze(Object.fromEntries(STATE_PLACES.map(([code, , , zone]) => [code, zone])));

const HOUR = 3_600_000;

export function parseMonthDay(value: string | null): { m: number; d: number } | null {
  const match = value ? /^(\d{2})-(\d{2})$/.exec(value) : null;
  if (!match) return null;
  const m = Number(match[1]);
  const d = Number(match[2]);
  return m >= 1 && m <= 12 && d >= 1 && d <= 31 ? { m, d } : null;
}

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** A month-day in a given year. 02-29 in a common year is read as 03-01, never skipped and never moved earlier. */
function ymdIn(year: number, md: { m: number; d: number }): Ymd {
  return md.m === 2 && md.d === 29 && !isLeap(year) ? { y: year, m: 3, d: 1 } : { y: year, m: md.m, d: md.d };
}

/** The UTC offset (ms, east positive) a zone has at an instant. */
function offsetAt(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - Math.floor(utcMs / 1000) * 1000;
}

/** The instant a local calendar day begins in a zone (DST-safe: it is the real local midnight, 23, 24 or 25 hours after the day before). */
export function zonedStartOfDay(date: Ymd, timeZone: string): number {
  const guess = Date.UTC(date.y, date.m - 1, date.d);
  const first = guess - offsetAt(guess, timeZone);
  return guess - offsetAt(first, timeZone);
}

/** Every instant a record's window opens (local midnight of its start day) inside [from, to]. A record with no start never schedules an onset. */
export function startInstants(record: Pick<CalendarRecord, 'start_month_day'>, timeZone: string, from: number, to: number): number[] {
  const start = parseMonthDay(record.start_month_day);
  if (!start) return [];
  const out: number[] = [];
  for (let year = localYmd(from, timeZone).y - 1; year <= localYmd(to, timeZone).y + 1; year += 1) {
    const at = zonedStartOfDay(ymdIn(year, start), timeZone);
    if (at >= from && at <= to) out.push(at);
  }
  return out;
}

/** The instant the window that opened at `openedAt` closes (the start of the day AFTER its last day), or null when the source gives no calendar end. */
export function windowEnd(record: Pick<CalendarRecord, 'start_month_day' | 'end_month_day'> & Partial<Pick<CalendarRecord, 'date_precision'>>, timeZone: string, openedAt: number): number | null {
  const start = parseMonthDay(record.start_month_day);
  const end = parseMonthDay(record.end_month_day);
  if (!start || !end) return null;
  const opened = localYmd(openedAt, timeZone);
  const wraps = end.m < start.m || (end.m === start.m && end.d < start.d); // an end earlier in the calendar than the start spans New Year
  const endYear = wraps ? opened.y + 1 : opened.y;
  // A season convention that ends "02-28" means the last day of February, which is the 29th in a leap year.
  const seasonal = record.date_precision === 'meteorological_season' || record.date_precision === 'season_convention';
  const lastDay = ymdIn(endYear, seasonal && end.m === 2 && end.d === 28 && isLeap(endYear) ? { m: 2, d: 29 } : end);
  return zonedStartOfDay(addDays(lastDay, 1), timeZone);
}

export interface CalendarSlot {
  at: number;
  expiresAt: number;
}

/** When the window opens inside [from, to], each with the moment the note stops being offered: its TTL, or the window's own end if sooner. */
export function calendarSlots(rule: Pick<WhileAwayRule, 'ttl_hours'>, record: CalendarRecord, timeZone: string, from: number, to: number): CalendarSlot[] {
  return startInstants(record, timeZone, from, to).map((at) => {
    const close = windowEnd(record, timeZone, at);
    const ttlEnd = at + rule.ttl_hours * HOUR;
    return { at, expiresAt: close === null ? ttlEnd : Math.min(ttlEnd, close) };
  });
}

/** Every state's name, for one check: a note's wording may not name a state other than the one its window is for. */
export const STATE_NAMES: Readonly<Record<string, string>> = Object.freeze({ AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' });

const NAMES_LONGEST_FIRST = Object.values(STATE_NAMES).sort((x, y) => y.length - x.length);
const isLetter = (ch: string | undefined) => ch !== undefined && /[A-Za-z]/.test(ch);

/**
 * The states a note's wording names, as codes. The plant's own common name is removed first ("New York Ironweed" is a plant, not a place). A note that says
 * "Florida" to a player in North Carolina would be wrong in a way no window can fix, so a calendar note whose text names a state fires ONLY in that state.
 */
export function statesNamedIn(text: string, plantName: string): string[] {
  const codes = new Map(Object.entries(STATE_NAMES).map(([code, name]) => [name, code]));
  let rest = plantName ? text.split(plantName).join(' ') : text;
  const found = new Set<string>();
  for (const name of NAMES_LONGEST_FIRST) {
    // Whole words only, longest name first, and a name found is blanked so "West Virginia" does not also report "Virginia".
    for (let at = rest.indexOf(name); at !== -1; at = rest.indexOf(name, at + 1)) {
      if (isLetter(rest[at - 1]) || isLetter(rest[at + name.length])) continue;
      found.add(codes.get(name)!);
      rest = `${rest.slice(0, at)}${' '.repeat(name.length)}${rest.slice(at + name.length)}`;
    }
  }
  return [...found].sort();
}

/** A card that names a whole genus ("Rubus spp.") rather than one species. */
export function isGenusCard(scientificName: string): boolean {
  return /^[A-Z][a-z]+ spp\.$/.test(scientificName);
}

/** True when `speciesTaxon` ("Rubus allegheniensis") is a species of the genus a genus card names. */
export function isSpeciesOfGenusCard(cardScientificName: string, speciesTaxon: string): boolean {
  return isGenusCard(cardScientificName) && /^[A-Z][a-z]+ [a-z-]+$/.test(speciesTaxon) && speciesTaxon.split(' ')[0] === cardScientificName.split(' ')[0];
}

/** Species-level ranks, and the confidences that count as a verified species. A section, a genus or an unresolved answer is none of these. */
export const SPECIES_RANKS: readonly string[] = ['species', 'subspecies', 'variety', 'form'];
export const VERIFIED_CONFIDENCES: readonly string[] = ['high', 'moderate'];

/** The one record that governs a rule in a state, or null: none, or more than one (an unresolved conflict is never guessed at). */
export function recordFor(records: readonly CalendarRecord[], rule: Pick<WhileAwayRule, 'rule_id' | 'source_taxon'> & Partial<Pick<WhileAwayRule, 'headline' | 'notification' | 'plant'>>, stateCode: string): CalendarRecord | null {
  const named = statesNamedIn(`${rule.headline ?? ''} ${rule.notification ?? ''}`, rule.plant ?? '');
  if (named.length > 0 && !(named.length === 1 && named[0] === stateCode)) return null; // the wording names another place
  const found = records.filter(
    (r) => r.rule_id === rule.rule_id && r.region_type === 'state' && r.region_code === stateCode && r.required_source_taxon === rule.source_taxon,
  );
  return found.length === 1 ? found[0]! : null;
}

/** The growth stages a player can log that qualify each calendar stage. Stages with no honest mapping are absent, so such a record can never fire. */
export const QUALIFYING_GROWTH: Readonly<Record<string, readonly string[]>> = Object.freeze({
  flower: ['flowering', 'budding'],
  fruit: ['fruiting'],
  winter_fruit: ['fruiting'],
  flower_or_fruit: ['flowering', 'budding', 'fruiting'],
});

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function monthDayLabel(value: string | null, precise: boolean): string | null {
  const md = parseMonthDay(value);
  if (!md) return null;
  return precise ? `${MONTHS[md.m - 1]} ${md.d}` : MONTHS[md.m - 1]!;
}

/** How coarse each source's dates really are, in the words a reader needs. */
export const PRECISION_UNIT: Readonly<Record<DatePrecision, string>> = Object.freeze({
  month: 'by month',
  partial_month: 'by part of a month',
  meteorological_season: 'by season',
  season_convention: 'by season',
  week_of_month: 'by week of the month',
  month_start_event_end: 'by month, ending with a local event rather than a date',
  month_start_seasonal_end: 'by month, ending with the season',
  month_start_only: 'by month, with no reported end',
  reported_day_range: 'as a day range',
  year_round: 'as year-round',
});

/**
 * The line shown beneath a calendar note: where the window comes from and how coarse it is. Month-level data never reads as an observation. Pure text over
 * the record, so the owner approves exactly what a player will see (`wording-approval-pack`).
 */
export function calendarCaption(record: CalendarRecord): string {
  const precise = record.date_precision === 'reported_day_range';
  const start = monthDayLabel(record.start_month_day, precise);
  const end = monthDayLabel(record.end_month_day, precise);
  const span = start ? (end ? `${start} to ${end}` : `from ${start}`) : 'no start date';
  const proxy = record.evidence_stage !== record.rule_stage ? ' It reports more than this one stage.' : '';
  const lead = precise ? 'The local season may be beginning.' : 'The local season may be beginning, though no day is known.';
  return `${lead} ${record.region_label} reports ${span} ${PRECISION_UNIT[record.date_precision]} (${record.source_title}).${proxy}`;
}
