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
}

export interface StationMeta {
  id: string;
  name: string;
  area: string;
  regionId: string;
  timeZone: string;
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

const SKIES: readonly string[] = ['clear', 'few', 'scattered', 'broken', 'overcast'];

/** Strictly validate an untrusted feed (a function response or a stored copy). Anything malformed is "no feed". */
export function parseFeed(value: unknown): StationFeed | null {
  const v = value as { station?: Record<string, unknown>; fetchedAt?: unknown; readings?: unknown } | null;
  const s = v?.station;
  if (!v || !s || typeof s.id !== 'string' || typeof s.name !== 'string' || typeof s.area !== 'string' || typeof s.regionId !== 'string' || typeof s.timeZone !== 'string') return null;
  if (typeof v.fetchedAt !== 'number' || !Number.isFinite(v.fetchedAt) || !Array.isArray(v.readings)) return null;
  const readings: SkyReading[] = [];
  for (const r of v.readings as Array<{ t?: unknown; sky?: unknown }>) {
    if (typeof r?.t === 'number' && Number.isFinite(r.t) && typeof r.sky === 'string' && SKIES.includes(r.sky)) readings.push({ t: r.t, sky: r.sky as Sky });
  }
  readings.sort((a, b) => a.t - b.t);
  return { station: { id: s.id, name: s.name, area: s.area, regionId: s.regionId, timeZone: s.timeZone }, fetchedAt: v.fetchedAt, readings };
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

export interface StationNote {
  id: string;
  at: number;
  headline: string;
  /** "Station KGVL, Gainesville (North Georgia) · observed Sat 11:50 AM ET" */
  where: string;
  hours: number;
}

function observedLabel(at: number, now: number, timeZone: string): string {
  const day = now - at > 20 * HOUR ? { weekday: 'short' as const } : {};
  const text = new Intl.DateTimeFormat('en-US', { timeZone, ...day, hour: 'numeric', minute: '2-digit' }).format(new Date(at));
  const zone = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' }).formatToParts(new Date(at)).find((p) => p.type === 'timeZoneName')?.value ?? '';
  return `${text} ${zone}`.trim();
}

/**
 * The one weather-only note for an away interval, or null. `null` is the correct answer whenever the data cannot support a statement:
 * no feed, no usable readings, a stale feed, no interval, or no confirmed onset inside the interval.
 */
export function stationNote(feed: StationFeed | null, interval: { start: number; end: number } | null, now: number): StationNote | null {
  if (!feed || !interval || interval.end <= interval.start) return null;
  const readings = usableReadings(feed, now);
  const newest = readings[readings.length - 1];
  if (!newest || now - newest.t > FEED_MAX_AGE_MS) return null;
  const from = Math.max(interval.start, now - WINDOW_MS);
  const to = Math.min(interval.end, now);
  if (to <= from) return null;
  const onsets = overcastOnsets(readings, { from, to });
  const latest = onsets[onsets.length - 1];
  if (!latest) return null;
  const place = feed.station.name.split(',').pop()!.trim();
  return {
    id: `station-overcast@${feed.station.id}@${latest.at}`,
    at: latest.at,
    headline: 'Skies turned overcast',
    where: `Station ${feed.station.id}, ${place} (${feed.station.area}) · observed ${observedLabel(latest.at, now, feed.station.timeZone)}`,
    hours: latest.hours,
  };
}
