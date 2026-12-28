/**
 * LOCAL SOLAR EVENTS, COMPUTED ON THE DEVICE. NO NETWORK, NO CLOCK READ.
 *
 * Sunrise, sunset and solar noon for a calendar date at a latitude/longitude, from the standard
 * "Almanac for Computers" algorithm (accurate to a couple of minutes, which is what a
 * "the sun set while you were away" line needs). It is deterministic: the same inputs give the same
 * instants on every device, which is what lets the Home panel's tests pin real values.
 *
 * SCOPE. The algorithm returns UTC hours for the date; for longitudes west of Greenwich in the
 * Americas those land on the same UTC date as the local date, which is the only part of the world
 * supported: the lower-48 states and DC (`STATE_PLACES`). A sunset that falls after UTC midnight is
 * carried onto the next UTC day in `solarDay`. `supportsRegion` states that boundary rather than hiding it.
 *
 * DST needs nothing here: instants are UTC. The local CALENDAR DATE of an instant comes from `Intl`
 * with the region's IANA zone (`localYmd`), so a spring-forward or fall-back day is still one date.
 */

export interface Ymd {
  y: number;
  m: number;
  d: number;
}

export interface SolarDay {
  sunrise: number;
  sunset: number;
  solarNoon: number;
}

const RAD = Math.PI / 180;
const ZENITH = 90.833; // official: sun's upper limb at the horizon, with refraction

function dayOfYear({ y, m, d }: Ymd): number {
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86_400_000);
}

function norm(value: number, mod: number): number {
  return ((value % mod) + mod) % mod;
}

function eventUtcHours(date: Ymd, lat: number, lon: number, rising: boolean): number | null {
  const lngHour = lon / 15;
  const n = dayOfYear(date);
  const t = n + ((rising ? 6 : 18) - lngHour) / 24;
  const meanAnomaly = 0.9856 * t - 3.289;
  const trueLon = norm(
    meanAnomaly + 1.916 * Math.sin(meanAnomaly * RAD) + 0.02 * Math.sin(2 * meanAnomaly * RAD) + 282.634,
    360,
  );
  let ra = norm(Math.atan(0.91764 * Math.tan(trueLon * RAD)) / RAD, 360);
  ra += Math.floor(trueLon / 90) * 90 - Math.floor(ra / 90) * 90;
  ra /= 15;
  const sinDec = 0.39782 * Math.sin(trueLon * RAD);
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosH = (Math.cos(ZENITH * RAD) - sinDec * Math.sin(lat * RAD)) / (cosDec * Math.cos(lat * RAD));
  if (cosH > 1 || cosH < -1) return null; // sun never rises or sets that day (not reachable in Georgia)
  const hourAngle = (rising ? 360 - Math.acos(cosH) / RAD : Math.acos(cosH) / RAD) / 15;
  const localMeanTime = hourAngle + ra - 0.06571 * t - 6.622;
  return norm(localMeanTime - lngHour, 24);
}

/** Sunrise, sunset and solar noon (UTC ms) for one calendar date, or null at a polar edge. */
export function solarDay(date: Ymd, lat: number, lon: number): SolarDay | null {
  const rise = eventUtcHours(date, lat, lon, true);
  const set = eventUtcHours(date, lat, lon, false);
  if (rise === null || set === null) return null;
  const base = Date.UTC(date.y, date.m - 1, date.d);
  const sunrise = base + rise * 3_600_000;
  let sunset = base + set * 3_600_000;
  if (sunset < sunrise) sunset += 86_400_000; // sets after UTC midnight
  return { sunrise, sunset, solarNoon: (sunrise + sunset) / 2 };
}

/** The local calendar date of an instant in an IANA zone. */
export function localYmd(ms: number, timeZone: string): Ymd {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(
    new Date(ms),
  );
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get('year'), m: get('month'), d: get('day') };
}

export function addDays(date: Ymd, days: number): Ymd {
  const next = new Date(Date.UTC(date.y, date.m - 1, date.d + days));
  return { y: next.getUTCFullYear(), m: next.getUTCMonth() + 1, d: next.getUTCDate() };
}

export interface Place {
  regionId: string;
  timeZone: string;
  lat: number;
  lon: number;
}

/**
 * EVERY STATE THE APP CAN SELECT, each at its capital (the same point the weather function asks the National Weather Service about, so a note about sunset and a note
 * about the sky describe the same place), with the IANA zone its calendar is read in. `solar.test.ts` holds the coordinates equal to the weather function's own table.
 * A state that spans two zones is read in its capital's zone, which moves a sunset by under an hour. Arizona does not observe daylight time, and its zone says so.
 * GEORGIA KEEPS ITS ORIGINAL POINT (the state's approximate centre), not its capital: it was the launched region, and its sunset and sunrise times are pinned to it.
 */
export const STATE_PLACES: readonly (readonly [string, number, number, string])[] = [
  ['AL', 32.38, -86.3, 'America/Chicago'],
  ['AZ', 33.45, -112.07, 'America/Phoenix'],
  ['AR', 34.75, -92.29, 'America/Chicago'],
  ['CA', 38.58, -121.49, 'America/Los_Angeles'],
  ['CO', 39.74, -104.99, 'America/Denver'],
  ['CT', 41.76, -72.69, 'America/New_York'],
  ['DE', 39.16, -75.52, 'America/New_York'],
  ['DC', 38.91, -77.04, 'America/New_York'],
  ['FL', 30.44, -84.28, 'America/New_York'],
  ['GA', 32.75, -83.4, 'America/New_York'],
  ['ID', 43.62, -116.2, 'America/Boise'],
  ['IL', 39.78, -89.65, 'America/Chicago'],
  ['IN', 39.77, -86.16, 'America/Indiana/Indianapolis'],
  ['IA', 41.59, -93.63, 'America/Chicago'],
  ['KS', 39.05, -95.68, 'America/Chicago'],
  ['KY', 38.2, -84.87, 'America/New_York'],
  ['LA', 30.45, -91.19, 'America/Chicago'],
  ['ME', 44.31, -69.78, 'America/New_York'],
  ['MD', 38.98, -76.49, 'America/New_York'],
  ['MA', 42.36, -71.06, 'America/New_York'],
  ['MI', 42.73, -84.56, 'America/New_York'],
  ['MN', 44.95, -93.09, 'America/Chicago'],
  ['MS', 32.3, -90.18, 'America/Chicago'],
  ['MO', 38.58, -92.17, 'America/Chicago'],
  ['MT', 46.59, -112.04, 'America/Denver'],
  ['NE', 40.81, -96.7, 'America/Chicago'],
  ['NV', 39.16, -119.77, 'America/Los_Angeles'],
  ['NH', 43.21, -71.54, 'America/New_York'],
  ['NJ', 40.22, -74.76, 'America/New_York'],
  ['NM', 35.69, -105.94, 'America/Denver'],
  ['NY', 42.65, -73.76, 'America/New_York'],
  ['NC', 35.78, -78.64, 'America/New_York'],
  ['ND', 46.81, -100.78, 'America/Chicago'],
  ['OH', 39.96, -83.0, 'America/New_York'],
  ['OK', 35.47, -97.52, 'America/Chicago'],
  ['OR', 44.94, -123.04, 'America/Los_Angeles'],
  ['PA', 40.27, -76.88, 'America/New_York'],
  ['RI', 41.82, -71.41, 'America/New_York'],
  ['SC', 34.0, -81.03, 'America/New_York'],
  ['SD', 44.37, -100.35, 'America/Chicago'],
  ['TN', 36.16, -86.78, 'America/Chicago'],
  ['TX', 30.27, -97.74, 'America/Chicago'],
  ['UT', 40.76, -111.89, 'America/Denver'],
  ['VT', 44.26, -72.58, 'America/New_York'],
  ['VA', 37.54, -77.44, 'America/New_York'],
  ['WA', 47.04, -122.9, 'America/Los_Angeles'],
  ['WV', 38.35, -81.63, 'America/New_York'],
  ['WI', 43.07, -89.4, 'America/Chicago'],
  ['WY', 41.14, -104.82, 'America/Denver'],
];

export const PLACES: readonly Place[] = STATE_PLACES.map(([code, lat, lon, timeZone]) => ({ regionId: `us-${code.toLowerCase()}`, timeZone, lat, lon }));

export function placeFor(regionId: string | null | undefined): Place | null {
  return PLACES.find((place) => place.regionId === regionId) ?? null;
}

export function supportsRegion(regionId: string | null | undefined): boolean {
  return placeFor(regionId) !== null;
}

/** Every solar day that could matter between two instants (a day either side, then filtered by the caller). */
export function solarDaysBetween(from: number, to: number, place: Place): SolarDay[] {
  const first = addDays(localYmd(from, place.timeZone), -1);
  const last = addDays(localYmd(to, place.timeZone), 1);
  const days: SolarDay[] = [];
  for (let cursor = first, guard = 0; guard < 12; guard += 1) {
    const day = solarDay(cursor, place.lat, place.lon);
    if (day) days.push(day);
    if (cursor.y === last.y && cursor.m === last.m && cursor.d === last.d) break;
    cursor = addDays(cursor, 1);
  }
  return days;
}
