/**
 * NWS STATION OBSERVATIONS, NORMALISED. Pure: no network, no Deno APIs, no clock (the caller passes `now`), so the same file is
 * unit-tested under vitest and imported by the edge function.
 *
 * WHAT IS KEPT. The sky cover of each usable reading and when it was observed, plus five measured values when the observation carries them: air temperature,
 * relative humidity, sustained wind, gust and precipitation over the last hour (`tempC`, `rh`, `windMs`, `gustMs`, `precipMm`). Not the raw METAR, and no value the
 * provider flagged as failed, questionable or bad. A value the observation does not carry is ABSENT, never zero: a missing reading is not a dry, calm or freezing one.
 * Today only the sky and the flags below feed a note. The measured values are history for rules that need rule-specific thresholds nobody has validated yet,
 * so no trigger reads them.
 *
 * WHAT IS DISCARDED, and why it matters. Measured against a real KGVL response (see `fixtures/`), more than a third of a station's
 * 5-minute rows carry NO sky data at all (`cloudLayers: []`, `textDescription: ""`) even when their raw message says CLR. An empty
 * layer list is therefore "unknown", never "clear": reading it as clear would invent clear skies and, one row later, an "onset".
 */

export const HOUR_MS = 3_600_000;
/** How far back a reading may be and still be served. Matches the app's away-interval cap. */
export const WINDOW_MS = 72 * HOUR_MS;

export interface StatePoint {
  code: string;
  name: string;
  /** A populated point for the state (its capital), NOT anybody's location. The NWS picks the observation stations nearest to it. */
  lat: number;
  lon: number;
}

const P = (code: string, name: string, lat: number, lon: number): [string, StatePoint] => [code, { code, name, lat, lon }];

/**
 * THE ALLOW-LIST: the states the app can select (matches `SPECIES_STATES`). The request names a STATE, never a coordinate: the app knows only the
 * state the player chose, and the point used here is the state capital, so nothing about where a player actually is can reach this function or the NWS.
 * That is also the honest limit of the feature: a note describes the sky at a station near the capital, and says so.
 */
export const STATE_POINTS: Readonly<Record<string, StatePoint>> = Object.freeze(
  Object.fromEntries([
    P('AL', 'Alabama', 32.38, -86.3), P('AZ', 'Arizona', 33.45, -112.07), P('AR', 'Arkansas', 34.75, -92.29), P('CA', 'California', 38.58, -121.49),
    P('CO', 'Colorado', 39.74, -104.99), P('CT', 'Connecticut', 41.76, -72.69), P('DE', 'Delaware', 39.16, -75.52), P('DC', 'District of Columbia', 38.91, -77.04),
    P('FL', 'Florida', 30.44, -84.28), P('GA', 'Georgia', 33.75, -84.39), P('ID', 'Idaho', 43.62, -116.2), P('IL', 'Illinois', 39.78, -89.65),
    P('IN', 'Indiana', 39.77, -86.16), P('IA', 'Iowa', 41.59, -93.63), P('KS', 'Kansas', 39.05, -95.68), P('KY', 'Kentucky', 38.2, -84.87),
    P('LA', 'Louisiana', 30.45, -91.19), P('ME', 'Maine', 44.31, -69.78), P('MD', 'Maryland', 38.98, -76.49), P('MA', 'Massachusetts', 42.36, -71.06),
    P('MI', 'Michigan', 42.73, -84.56), P('MN', 'Minnesota', 44.95, -93.09), P('MS', 'Mississippi', 32.3, -90.18), P('MO', 'Missouri', 38.58, -92.17),
    P('MT', 'Montana', 46.59, -112.04), P('NE', 'Nebraska', 40.81, -96.7), P('NV', 'Nevada', 39.16, -119.77), P('NH', 'New Hampshire', 43.21, -71.54),
    P('NJ', 'New Jersey', 40.22, -74.76), P('NM', 'New Mexico', 35.69, -105.94), P('NY', 'New York', 42.65, -73.76), P('NC', 'North Carolina', 35.78, -78.64),
    P('ND', 'North Dakota', 46.81, -100.78), P('OH', 'Ohio', 39.96, -83.0), P('OK', 'Oklahoma', 35.47, -97.52), P('OR', 'Oregon', 44.94, -123.04),
    P('PA', 'Pennsylvania', 40.27, -76.88), P('RI', 'Rhode Island', 41.82, -71.41), P('SC', 'South Carolina', 34.0, -81.03), P('SD', 'South Dakota', 44.37, -100.35),
    P('TN', 'Tennessee', 36.16, -86.78), P('TX', 'Texas', 30.27, -97.74), P('UT', 'Utah', 40.76, -111.89), P('VT', 'Vermont', 44.26, -72.58),
    P('VA', 'Virginia', 37.54, -77.44), P('WA', 'Washington', 47.04, -122.9), P('WV', 'West Virginia', 38.35, -81.63), P('WI', 'Wisconsin', 43.07, -89.4),
    P('WY', 'Wyoming', 41.14, -104.82),
  ]),
);

export interface StationInfo {
  id: string;
  /** As the NWS names it: "City, Airport". */
  name: string;
  /** The state the note may say it speaks for. */
  area: string;
  regionId: string;
}

export function stationInfo(code: string, id: string, name: string): StationInfo {
  return { id, name, area: STATE_POINTS[code]!.name, regionId: `us-${code.toLowerCase()}` };
}

/** From a `/points/{lat},{lon}` response: the URL listing the stations nearest that point, or null. Only an NWS URL is ever returned. */
export function observationStationsUrl(points: unknown): string | null {
  const url = (points as { properties?: { observationStations?: unknown } } | null)?.properties?.observationStations;
  return typeof url === 'string' && url.startsWith('https://api.weather.gov/') ? url : null;
}

/** From a station-list response: candidate stations, nearest first (the NWS orders them by distance). Malformed entries are dropped. */
export function stationCandidates(list: unknown, limit = 3): { id: string; name: string }[] {
  const features = (list as { features?: unknown } | null)?.features;
  if (!Array.isArray(features)) return [];
  const out: { id: string; name: string }[] = [];
  for (const f of features) {
    const p = (f as { properties?: { stationIdentifier?: unknown; name?: unknown } } | null)?.properties;
    if (typeof p?.stationIdentifier === 'string' && /^[A-Z0-9]{3,5}$/.test(p.stationIdentifier) && typeof p.name === 'string' && p.name.length > 0 && p.name.length <= 120) {
      out.push({ id: p.stationIdentifier, name: p.name });
      if (out.length >= limit) break;
    }
  }
  return out;
}

export type Sky = 'clear' | 'few' | 'scattered' | 'broken' | 'overcast';

export interface SkyReading {
  /** Epoch milliseconds of the observation. */
  t: number;
  sky: Sky;
  /** Each is present only (and only true) when the observation itself reports it at the station. */
  rain?: true;
  thunder?: true;
  snow?: true;
  windy?: true;
  /** Air temperature, degrees Celsius. */
  tempC?: number;
  /** Relative humidity, percent. */
  rh?: number;
  /** Sustained wind, metres per second. */
  windMs?: number;
  /** Peak gust, metres per second. */
  gustMs?: number;
  /** Precipitation over the last hour, millimetres. Absent when the station did not report it (most do not). */
  precipMm?: number;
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

/** NWS `presentWeather` kinds, grouped. Only what falls at the station counts: "in the vicinity" is not here, and fog, haze, hail and freezing rain are not drawn. */
const RAIN_KINDS: ReadonlySet<string> = new Set(['rain', 'rain_showers', 'drizzle']);
const THUNDER_KINDS: ReadonlySet<string> = new Set(['thunderstorms']);
const SNOW_KINDS: ReadonlySet<string> = new Set(['snow', 'snow_showers', 'snow_grains']);

export interface Conditions {
  rain?: true;
  thunder?: true;
  snow?: true;
}

/** What the observation itself reports falling at the station now. Silence is never precipitation. */
export function conditionsFromPresentWeather(present: unknown): Conditions {
  const out: Conditions = {};
  if (!Array.isArray(present)) return out;
  for (const p of present) {
    const item = p as { weather?: unknown; modifier?: unknown } | null;
    if (typeof item?.weather !== 'string' || item.modifier === 'in_vicinity') continue;
    if (RAIN_KINDS.has(item.weather)) out.rain = true;
    if (THUNDER_KINDS.has(item.weather)) out.thunder = true;
    if (SNOW_KINDS.has(item.weather)) out.snow = true;
  }
  return out;
}

/** True only when the observation reports liquid rain (including a thunderstorm) at the station. */
export function rainFromPresentWeather(present: unknown): boolean {
  const c = conditionsFromPresentWeather(present);
  return c.rain === true || c.thunder === true;
}

/** Sustained wind at or above 32 km/h (20 mph), or a gust at or above 48 km/h (30 mph), counts as windy. */
export const WINDY_SUSTAINED_KMH = 32;
export const WINDY_GUST_KMH = 48;

function kmh(q: unknown): number | null {
  const v = (q as { value?: unknown; unitCode?: unknown } | null)?.value;
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  const qc = (q as { qualityControl?: unknown }).qualityControl;
  if (typeof qc === 'string' && REJECTED_QC.has(qc)) return null; // a value the provider flagged as failed is not a wind reading, so it cannot make a "windy" flag either
  const unit = String((q as { unitCode?: unknown }).unitCode ?? '');
  if (unit.includes('m_s')) return v * 3.6;
  if (unit.includes('mi_h')) return v * 1.609344;
  return v; // wmoUnit:km_h-1, the NWS default
}

export function windyFromObservation(props: Record<string, unknown>): boolean {
  const sustained = kmh(props.windSpeed);
  const gust = kmh(props.windGust);
  return (sustained !== null && sustained >= WINDY_SUSTAINED_KMH) || (gust !== null && gust >= WINDY_GUST_KMH);
}

/** NWS quality-control codes that say the value failed: X failed, Q questionable, B bad, T erroneous. Anything else, including no code, is kept. */
const REJECTED_QC: ReadonlySet<string> = new Set(['X', 'Q', 'B', 'T']);

/** The numeric `value` of an NWS quantity, unless it is missing, not finite, or carries a failing quality code. Never a default. */
function measured(q: unknown): { value: number; unit: string } | null {
  const quantity = q as { value?: unknown; unitCode?: unknown; qualityControl?: unknown } | null;
  if (typeof quantity?.value !== 'number' || !Number.isFinite(quantity.value)) return null;
  if (typeof quantity.qualityControl === 'string' && REJECTED_QC.has(quantity.qualityControl)) return null;
  return { value: quantity.value, unit: String(quantity.unitCode ?? '') };
}

const within = (value: number, low: number, high: number): number | null => (value >= low && value <= high ? value : null);
const round1 = (value: number) => Math.round(value * 10) / 10;

export function temperatureC(q: unknown): number | null {
  const m = measured(q);
  if (!m) return null;
  const c = m.unit.includes('degF') ? (m.value - 32) * (5 / 9) : m.unit.includes('K') ? m.value - 273.15 : m.value;
  const ok = within(c, -60, 60);
  return ok === null ? null : round1(ok);
}

export function humidityPct(q: unknown): number | null {
  const m = measured(q);
  const ok = m ? within(m.value, 0, 100) : null;
  return ok === null ? null : Math.round(ok);
}

/** Metres per second from the NWS speed quantity (km/h by default, as `kmh` reads it). */
export function speedMs(q: unknown): number | null {
  const km = kmh(q);
  if (km === null) return null;
  const ms = within(km / 3.6, 0, 100);
  return ms === null ? null : round1(ms);
}

export function precipitationMm(q: unknown): number | null {
  const m = measured(q);
  if (!m) return null;
  const mm = m.unit.endsWith(':m') ? m.value * 1000 : m.unit.includes('cm') ? m.value * 10 : m.unit.includes(':in') ? m.value * 25.4 : m.value;
  const ok = within(mm, 0, 500);
  return ok === null ? null : round1(ok);
}

/** The measured values one observation carries, each present only when real. */
export function measuredValues(props: Record<string, unknown>): Pick<SkyReading, 'tempC' | 'rh' | 'windMs' | 'gustMs' | 'precipMm'> {
  const out: Pick<SkyReading, 'tempC' | 'rh' | 'windMs' | 'gustMs' | 'precipMm'> = {};
  const t = temperatureC(props.temperature);
  const rh = humidityPct(props.relativeHumidity);
  const wind = speedMs(props.windSpeed);
  const gust = speedMs(props.windGust);
  const rain = precipitationMm(props.precipitationLastHour);
  if (t !== null) out.tempC = t;
  if (rh !== null) out.rh = rh;
  if (wind !== null) out.windMs = wind;
  if (gust !== null) out.gustMs = gust;
  if (rain !== null) out.precipMm = rain;
  return out;
}

/** Usable readings inside the 72-hour window, oldest first, one per timestamp. Anything else is dropped, not guessed at. */
export function normalizeObservations(raw: unknown, now: number): SkyReading[] {
  const features = (raw as { features?: unknown } | null)?.features;
  if (!Array.isArray(features)) return [];
  const byTime = new Map<number, SkyReading>();
  for (const feature of features) {
    const props = (feature as { properties?: Record<string, unknown> } | null)?.properties;
    if (!props || typeof props.timestamp !== 'string') continue;
    const t = Date.parse(props.timestamp);
    if (!Number.isFinite(t) || t > now + 5 * 60_000 || t < now - WINDOW_MS) continue;
    const cond = conditionsFromPresentWeather(props.presentWeather);
    const falling = cond.rain === true || cond.thunder === true || cond.snow === true;
    // A reading with no cloud data is dropped, unless it reports precipitation: that falls from cloud, so it is overcast rather than unknown.
    const sky = skyFromLayers(props.cloudLayers) ?? (falling ? 'overcast' : null);
    if (sky === null) continue;
    byTime.set(t, { t, sky, ...cond, ...(windyFromObservation(props) ? { windy: true as const } : {}), ...measuredValues(props) });
  }
  return [...byTime.values()].sort((a, b) => a.t - b.t);
}

/** A feed whose newest reading is older than this is skipped by the app, so the server prefers a station that is not. Mirrors the client's limit. */
export const FRESH_MS = 3 * HOUR_MS;
export const MIN_READINGS = 3;

export interface StationResult {
  id: string;
  name: string;
  readings: SkyReading[];
}

/**
 * Of the nearest stations (nearest first), the one to serve: the nearest whose newest reading is fresh; if none is fresh, the nearest with enough
 * readings at all (the app will then correctly show nothing). Real KGVL-style stations sometimes report sparsely, so "nearest" alone is not enough.
 */
export function pickStation(results: readonly StationResult[], now: number): StationResult | null {
  const usable = results.filter((r) => r.readings.length >= MIN_READINGS);
  const fresh = usable.find((r) => now - r.readings[r.readings.length - 1]!.t <= FRESH_MS);
  return fresh ?? usable[0] ?? null;
}

/**
 * A reading's distance check: stations near a COARSE point (0.1 degree, about 11 km), nearest first.
 *
 * The NWS lists the stations nearest a point with their coordinates. A station is served only when it lies within
 * `MAX_STATION_KM` of the point asked about, so the sky described is a sky the player can see, not "somewhere in
 * the same state". Pure, like everything else in this file.
 */
export const MAX_STATION_KM = 80;

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export interface NearStation {
  id: string;
  name: string;
  distanceKm: number;
}

/** From a station-list response: valid stations within range of the point, nearest first, at most `limit`. A station without coordinates is dropped. */
export function stationsNear(list: unknown, point: { lat: number; lon: number }, limit = 3, maxKm = MAX_STATION_KM): NearStation[] {
  const features = (list as { features?: unknown } | null)?.features;
  if (!Array.isArray(features)) return [];
  const out: NearStation[] = [];
  for (const f of features) {
    const feature = f as { properties?: { stationIdentifier?: unknown; name?: unknown }; geometry?: { coordinates?: unknown } } | null;
    const p = feature?.properties;
    const c = feature?.geometry?.coordinates;
    if (typeof p?.stationIdentifier !== 'string' || !/^[A-Z0-9]{3,5}$/.test(p.stationIdentifier)) continue;
    if (typeof p.name !== 'string' || p.name.length === 0 || p.name.length > 120) continue;
    if (!Array.isArray(c) || typeof c[0] !== 'number' || typeof c[1] !== 'number') continue;
    const distanceKm = haversineKm(point.lat, point.lon, c[1], c[0]);
    if (Number.isFinite(distanceKm) && distanceKm <= maxKm) out.push({ id: p.stationIdentifier, name: p.name, distanceKm: Math.round(distanceKm) });
  }
  return out.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, limit);
}
