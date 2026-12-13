/**
 * NWS STATION OBSERVATIONS, NORMALISED. Pure: no network, no Deno APIs, no clock (the caller passes `now`), so the same file is
 * unit-tested under vitest and imported by the edge function.
 *
 * WHAT IS KEPT. Only the sky cover of each usable reading and when it was observed. Not the raw METAR, not temperature, not wind:
 * the app asks one factual question (was it overcast?) and the cache holds nothing it does not answer it with.
 *
 * WHAT IS DISCARDED, and why it matters. Measured against a real KGVL response (see `fixtures/`), more than a third of a station's
 * 5-minute rows carry NO sky data at all (`cloudLayers: []`, `textDescription: ""`) even when their raw message says CLR. An empty
 * layer list is therefore "unknown", never "clear": reading it as clear would invent clear skies and, one row later, an "onset".
 */

export const HOUR_MS = 3_600_000;
/** How far back a reading may be and still be served. Matches the app's away-interval cap. */
export const WINDOW_MS = 72 * HOUR_MS;

export interface StationInfo {
  id: string;
  /** Where the instrument is, as the NWS names it. */
  name: string;
  /** The area the note may say it speaks for. */
  area: string;
  regionId: string;
  timeZone: string;
}

/** The allow-list. One station to start; a caller cannot ask the function to fetch anything that is not listed here. */
export const STATIONS: Readonly<Record<string, StationInfo>> = Object.freeze({
  KGVL: {
    id: 'KGVL',
    name: 'Gilmer Memorial Airport, Gainesville',
    area: 'North Georgia',
    regionId: 'us-ga',
    timeZone: 'America/New_York',
  },
});

export type Sky = 'clear' | 'few' | 'scattered' | 'broken' | 'overcast';

export interface SkyReading {
  /** Epoch milliseconds of the observation. */
  t: number;
  sky: Sky;
}

const RANK: Readonly<Record<string, number>> = { CLR: 0, SKC: 0, FEW: 1, SCT: 2, BKN: 3, OVC: 4, VV: 4 };
const NAME: readonly Sky[] = ['clear', 'few', 'scattered', 'broken', 'overcast'];

/**
 * Sky cover for one reading: the highest-covering recognised layer, or null when the reading has no usable sky data.
 * `VV` (vertical visibility, a sky obscured by fog or precipitation) counts as overcast, as it does in a METAR ceiling.
 */
export function skyFromLayers(layers: unknown): Sky | null {
  if (!Array.isArray(layers) || layers.length === 0) return null;
  let best = -1;
  for (const layer of layers) {
    const amount = (layer as { amount?: unknown } | null)?.amount;
    if (typeof amount !== 'string') continue;
    const rank = RANK[amount];
    if (rank !== undefined && rank > best) best = rank;
  }
  return best < 0 ? null : NAME[best]!;
}

/** Usable readings inside the 72-hour window, oldest first, one per timestamp. Anything else is dropped, not guessed at. */
export function normalizeObservations(raw: unknown, now: number): SkyReading[] {
  const features = (raw as { features?: unknown } | null)?.features;
  if (!Array.isArray(features)) return [];
  const byTime = new Map<number, Sky>();
  for (const feature of features) {
    const props = (feature as { properties?: Record<string, unknown> } | null)?.properties;
    if (!props || typeof props.timestamp !== 'string') continue;
    const t = Date.parse(props.timestamp);
    if (!Number.isFinite(t) || t > now + 5 * 60_000 || t < now - WINDOW_MS) continue;
    const sky = skyFromLayers(props.cloudLayers);
    if (sky === null) continue;
    byTime.set(t, sky);
  }
  return [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([t, sky]) => ({ t, sky }));
}
