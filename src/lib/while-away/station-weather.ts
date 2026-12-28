/**
 * REAL STATION WEATHER FOR "WHILE YOU WERE AWAY". Pure: it reads normalised sky readings (see `supabase/functions/weather-observations/nws.ts`) and
 * the away interval it is handed, never a clock of its own and never the network.
 *
 * FIRST EVENT: AN OVERCAST ONSET. Sky cover went from not-overcast to overcast and stayed that way. Measured on a real KGVL response, stations
 * flap between BKN and OVC within five minutes, so a bare "this reading is overcast and the last was not" would announce a new onset every
 * few minutes. An onset therefore needs all of:
 *   1. a usable reading just before it that was NOT overcast, no more than `MAX_GAP_MS` earlier (a longer silence means we do not know when
 *      it turned);
 *   2. no overcast reading in the hour before it (otherwise it is the same cloud deck flickering);
 *   3. it holds: at least two readings in the hour that follows, and most of them overcast.
 * A reading with no sky data is not a reading (the server already drops it). Nothing here guesses clear skies from silence.
 *
 * MEASURED HISTORY. A reading may also carry temperature, humidity, wind, gust and last-hour precipitation (`tempC`, `rh`, `windMs`, `gustMs`, `precipMm`), each
 * present only when the station reported it and the provider did not flag it as failed. `hourlyHistory` lays them out hour by hour for the rules that will need them.
 * NO TRIGGER READS THEM YET: temperature, humidity and wind thresholds need rule-specific validation (nobody has supplied any), so `weatherForRules` still emits only
 * overcast and rain onsets and every trigger that would need a threshold stays disabled (`UNSUPPORTED_TRIGGERS` in `rules.ts`).
 *
 * SKIPPED, NEVER INFERRED: a feed whose newest reading is older than `FEED_MAX_AGE_MS` produces no note at all, and so does a feed with no
 * usable readings. The note says only what a station reported: where, and when. No plant is named and nothing is predicted.
 */

export const HOUR = 3_600_000;
export const WINDOW_MS = 72 * HOUR;
export const FEED_MAX_AGE_MS = 3 * HOUR;
export const MAX_GAP_MS = 3 * HOUR;
export const QUIET_BEFORE_MS = HOUR;
export const CONFIRM_WINDOW_MS = HOUR;

export type Sky = 'clear' | 'few' | 'scattered' | 'broken' | 'overcast';

export interface SkyReading {
  t: number;
  sky: Sky;
  /** Each is only ever `true`: the observation itself reported it. Absent means "not reported", never "it is dry" or "it is calm". */
  rain?: true;
  thunder?: true;
  snow?: true;
  windy?: true;
  tempC?: number;
  rh?: number;
  windMs?: number;
  gustMs?: number;
  precipMm?: number;
}

export interface StationMeta {
  id: string;
  name: string;
  area: string;
  regionId: string;
  /** Present only when the station was chosen by distance from a coarse home point (the server guarantees it is within range), in km. */
  distanceKm?: number;
}

export interface StationFeed {
  station: StationMeta;
  /** When the shared cache last refreshed from the NWS (epoch ms). */
  fetchedAt: number;
  readings: SkyReading[];
}

export interface OvercastOnset {
  /** The first overcast reading of the episode. */
  at: number;
  /** How long it stayed overcast, from `at` to the last overcast reading of the run (readings less than an hour apart). */
  hours: number;
}

/** Ranges a measured value must sit in to be believed. Anything outside, or not a finite number, is dropped (never clamped, never zeroed). */
const RANGES = { tempC: [-60, 60], rh: [0, 100], windMs: [0, 100], gustMs: [0, 100], precipMm: [0, 500] } as const;

function numeric(r: Record<string, unknown>): Pick<SkyReading, 'tempC' | 'rh' | 'windMs' | 'gustMs' | 'precipMm'> {
  const out: Record<string, number> = {};
  for (const [key, [low, high]] of Object.entries(RANGES)) {
    const v = r[key];
    if (typeof v === 'number' && Number.isFinite(v) && v >= low && v <= high) out[key] = v;
  }
  return out;
}

const SKIES: readonly string[] = ['clear', 'few', 'scattered', 'broken', 'overcast'];

/** Strictly validate an untrusted feed (a function response or a stored copy). Anything malformed is "no feed". */
export function parseFeed(value: unknown): StationFeed | null {
  const v = value as { station?: Record<string, unknown>; fetchedAt?: unknown; readings?: unknown } | null;
  const s = v?.station;
  if (!v || !s || typeof s.id !== 'string' || typeof s.name !== 'string' || typeof s.area !== 'string' || typeof s.regionId !== 'string') return null;
  if (typeof v.fetchedAt !== 'number' || !Number.isFinite(v.fetchedAt) || !Array.isArray(v.readings)) return null;
  const readings: SkyReading[] = [];
  for (const r of v.readings as Array<{ t?: unknown; sky?: unknown; rain?: unknown; thunder?: unknown; snow?: unknown; windy?: unknown }>) {
    if (typeof r?.t === 'number' && Number.isFinite(r.t) && typeof r.sky === 'string' && SKIES.includes(r.sky)) {
      readings.push({
        t: r.t,
        sky: r.sky as Sky,
        ...(r.rain === true ? { rain: true as const } : {}),
        ...(r.thunder === true ? { thunder: true as const } : {}),
        ...(r.snow === true ? { snow: true as const } : {}),
        ...(r.windy === true ? { windy: true as const } : {}),
        ...numeric(r as Record<string, unknown>),
      });
    }
  }
  readings.sort((a, b) => a.t - b.t);
  const km = typeof s.distanceKm === 'number' && Number.isFinite(s.distanceKm) && s.distanceKm >= 0 && s.distanceKm <= 200 ? Math.round(s.distanceKm) : undefined;
  return { station: { id: s.id, name: s.name, area: s.area, regionId: s.regionId, ...(km !== undefined ? { distanceKm: km } : {}) }, fetchedAt: v.fetchedAt, readings };
}

/** Readings inside the 72-hour window and not from the future. */
export function usableReadings(feed: StationFeed, now: number): SkyReading[] {
  return feed.readings.filter((r) => r.t <= now && r.t >= now - WINDOW_MS);
}

export function overcastOnsets(readings: readonly SkyReading[], range: { from: number; to: number }): OvercastOnset[] {
  const out: OvercastOnset[] = [];
  readings.forEach((reading, i) => {
    if (reading.sky !== 'overcast' || reading.t < range.from || reading.t > range.to) return;
    const prev = readings[i - 1];
    if (!prev || prev.sky === 'overcast' || reading.t - prev.t > MAX_GAP_MS) return;
    if (readings.some((r) => r.sky === 'overcast' && r.t >= reading.t - QUIET_BEFORE_MS && r.t < reading.t)) return;
    const after = readings.filter((r) => r.t >= reading.t && r.t <= reading.t + CONFIRM_WINDOW_MS);
    const overcast = after.filter((r) => r.sky === 'overcast').length;
    if (overcast < 2 || overcast / after.length < 0.6) return;
    let end = reading.t;
    for (let j = i + 1; j < readings.length; j += 1) {
      const next = readings[j]!;
      if (next.t - end > HOUR) break;
      if (next.sky === 'overcast') end = next.t;
    }
    out.push({ at: reading.t, hours: Math.round(((end - reading.t) / HOUR) * 10) / 10 });
  });
  return out;
}

/**
 * The first observation of rain after a dry spell: a reading that reports rain, whose predecessor (less than MAX_GAP_MS earlier) did not, with no rain reported in the hour before.
 * "Not reported" is not "dry" in the feed, but it is the only dry signal an observation gives, so a rain reading with no earlier reading to compare against is never an onset.
 */
export function rainOnsets(readings: readonly SkyReading[], range: { from: number; to: number }): number[] {
  const out: number[] = [];
  readings.forEach((reading, i) => {
    if (reading.rain !== true || reading.t < range.from || reading.t > range.to) return;
    const prev = readings[i - 1];
    if (!prev || prev.rain === true || reading.t - prev.t > MAX_GAP_MS) return;
    if (readings.some((r) => r.rain === true && r.t >= reading.t - QUIET_BEFORE_MS && r.t < reading.t)) return;
    out.push(reading.t);
  });
  return out;
}

export interface WeatherForRules {
  weather: ({ kind: 'overcast_onset'; startsAt: number; hours: number } | { kind: 'rain_onset'; startsAt: number; hours: number })[];
  /** When the newest usable reading was observed, or null when there is nothing the rules may rely on (no feed, no readings, or a stale feed). */
  weatherAt: number | null;
}

/**
 * What the existing plant notification rules may take from a station feed: overcast onsets, and when the weather was last known.
 * A feed that is missing, empty or stale gives `weatherAt: null`, which the engine reads as "weather unknown" and skips every weather rule.
 * Nothing here names a plant or a station; it is weather, as the rules' own `signal_data` asks for.
 */
export function weatherForRules(feed: StationFeed | null, now: number): WeatherForRules {
  if (!feed) return { weather: [], weatherAt: null };
  const readings = usableReadings(feed, now);
  const newest = readings[readings.length - 1];
  if (!newest || now - newest.t > FEED_MAX_AGE_MS) return { weather: [], weatherAt: null };
  const range = { from: now - WINDOW_MS, to: now };
  const weather: WeatherForRules['weather'] = [
    ...overcastOnsets(readings, range).map((o) => ({ kind: 'overcast_onset' as const, startsAt: o.at, hours: o.hours })),
    ...rainOnsets(readings, range).map((at) => ({ kind: 'rain_onset' as const, startsAt: at, hours: 1 })),
  ];
  return { weather, weatherAt: newest.t };
}

export interface HourlyObservation {
  /** UTC start of the hour. */
  hourStart: number;
  /** When the last reading of the hour was observed (ISO 8601 UTC: `new Date(observedAt).toISOString()`). */
  observedAt: number;
  stationId: string;
  /** The state the station speaks for, e.g. `us-ga`. */
  regionId: string;
  /** Each is null when no reading in the hour carried it: missing is unknown, never 0. */
  tempC: number | null;
  rh: number | null;
  windMs: number | null;
  gustMs: number | null;
  precipMm: number | null;
  sky: Sky | null;
  /** True if any reading in the hour reported rain, thunder or snow at the station. */
  precipitating: boolean;
  samples: number;
}

/**
 * Observed history laid out one row per UTC hour, oldest first, over the last 72 hours. The hour keeps its LAST reading's values (each field taken from the last reading
 * that carried it) and never an average that would hide a gap. A feed that is missing or stale returns nothing: stale weather is not weather, and an old row never reads as
 * "still true". Forecasts are not observations and never enter this feed.
 */
export function hourlyHistory(feed: StationFeed | null, now: number): HourlyObservation[] {
  if (!feed) return [];
  const readings = usableReadings(feed, now);
  const newest = readings[readings.length - 1];
  if (!newest || now - newest.t > FEED_MAX_AGE_MS) return [];
  const byHour = new Map<number, SkyReading[]>();
  for (const reading of readings) {
    const hour = Math.floor(reading.t / HOUR) * HOUR;
    byHour.set(hour, [...(byHour.get(hour) ?? []), reading]);
  }
  return [...byHour.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([hourStart, rows]) => {
      const last = <K extends 'tempC' | 'rh' | 'windMs' | 'gustMs' | 'precipMm'>(key: K): number | null => {
        for (let i = rows.length - 1; i >= 0; i -= 1) {
          const v = rows[i]![key];
          if (typeof v === 'number') return v;
        }
        return null;
      };
      return {
        hourStart,
        observedAt: rows[rows.length - 1]!.t,
        stationId: feed.station.id,
        regionId: feed.station.regionId,
        tempC: last('tempC'),
        rh: last('rh'),
        windMs: last('windMs'),
        gustMs: last('gustMs'),
        precipMm: last('precipMm'),
        sky: rows[rows.length - 1]!.sky,
        precipitating: rows.some((r) => r.rain === true || r.thunder === true || r.snow === true),
        samples: rows.length,
      };
    });
}

export interface StationDiagnostics {
  stationId: string;
  stationName: string;
  area: string;
  fetchedAt: number;
  readingCount: number;
  newest: SkyReading | null;
  onsets: OvercastOnset[];
  /** The latest raw readings, newest first. */
  recent: SkyReading[];
}

/** For the TEST diagnostics block only: the station, the timestamps and the raw readings behind a decision. Never rendered to players. */
export function stationDiagnostics(feed: StationFeed, now: number, recent = 12): StationDiagnostics {
  const readings = usableReadings(feed, now);
  return {
    stationId: feed.station.id,
    stationName: feed.station.name,
    area: feed.station.area,
    fetchedAt: feed.fetchedAt,
    readingCount: readings.length,
    newest: readings[readings.length - 1] ?? null,
    onsets: overcastOnsets(readings, { from: now - WINDOW_MS, to: now }),
    recent: readings.slice(-recent).reverse(),
  };
}
