/**
 * THE ONE PLACE PLANTDEX MAY ASK A PHONE WHERE IT IS.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WHAT THIS IS FOR. One question, asked once, on the welcome's location page and only after the
 * player taps "Use my location": which STATE should Plantdex show first? The answer is a two-letter
 * code. Nothing else leaves this module.
 *
 * WHAT IT DELIBERATELY DOES NOT DO, and `welcome-location.test.ts` pins every line of it:
 *
 *   - It never STORES a coordinate: no localStorage, sessionStorage, IndexedDB, cookie or module
 *     variable. The position exists as the two arguments of one callback and is gone when it returns.
 *   - It never SENDS one: no fetch, XHR, beacon, Supabase call or analytics event. `track()` takes
 *     no payload at all, so a position could not be attached to one even by mistake.
 *   - It never LOGS one. No console call.
 *   - It asks for COARSE, uncached-ish, short-lived data only: `enableHighAccuracy: false`, an
 *     8-second timeout, a position at most five minutes old.
 *   - It is the ONLY file in `src` that may mention the geolocation API. The tests that used to say
 *     "no geolocation anywhere" now say "no geolocation anywhere except here".
 *   - It has no watcher (`watchPosition`), so there is no background or repeated reading.
 *
 * HOW A POSITION BECOMES A STATE, ENTIRELY ON THE DEVICE. The nearest of a small table of anchor
 * points (every state capital, plus the largest city of states that are long or lopsided) wins,
 * as long as it lies within `MAX_ANCHOR_KM`. This is a NEAREST-POINT guess, not a boundary test:
 *
 *   - Near a state line it can name the neighbour. A person in Texarkana, Texas is 270 km from
 *     Dallas and 230 km from Little Rock, so it answers Arkansas. That is WHY the welcome shows
 *     the answer and asks the player to confirm or change it; the code is never saved unconfirmed.
 *   - There is no polygon data in the bundle and none was invented. Real borders would need a
 *     boundary dataset (about 100 KB simplified); the anchors cost 3 KB and the confirmation step
 *     covers the gap. If a dataset is added later, only `stateForPosition` changes.
 *   - Outside the covered states (another country, open water) the answer is `outside`, and the
 *     page falls back to the picker. The cutoff is a distance, not a country test.
 *
 * THE OS PROMPT NEVER FIRES WITHOUT A TAP. `askForCoarseState` is only called from a button's
 * click handler, with the explanation already on screen. It is behind `NEXT_PUBLIC_WELCOME_LOCATION`
 * at the call site, so a build with the flag off does not contain this file at all.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { stateByCode } from './species-regions';

export type CoarseStateResult =
  | { readonly kind: 'state'; readonly code: string }
  /** A position was read but is not near any state Plantdex covers. */
  | { readonly kind: 'outside' }
  | { readonly kind: 'denied' }
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'timeout' }
  | { readonly kind: 'unsupported' };

/** An anchor further than this from the reading is not "near" anything we cover. */
export const MAX_ANCHOR_KM = 450;

export const GEOLOCATION_OPTIONS = Object.freeze({
  enableHighAccuracy: false,
  timeout: 8000,
  maximumAge: 300000,
});

type Anchor = readonly [code: string, lat: number, lon: number];

/** State capitals. These equal `STATE_POINTS` in the weather function; `welcome-location.test.ts` checks it. */
export const CAPITALS: readonly Anchor[] = [
  ['AL', 32.38, -86.3], ['AZ', 33.45, -112.07], ['AR', 34.75, -92.29], ['CA', 38.58, -121.49],
  ['CO', 39.74, -104.99], ['CT', 41.76, -72.69], ['DE', 39.16, -75.52], ['DC', 38.91, -77.04],
  ['FL', 30.44, -84.28], ['GA', 33.75, -84.39], ['ID', 43.62, -116.2], ['IL', 39.78, -89.65],
  ['IN', 39.77, -86.16], ['IA', 41.59, -93.63], ['KS', 39.05, -95.68], ['KY', 38.2, -84.87],
  ['LA', 30.45, -91.19], ['ME', 44.31, -69.78], ['MD', 38.98, -76.49], ['MA', 42.36, -71.06],
  ['MI', 42.73, -84.56], ['MN', 44.95, -93.09], ['MS', 32.3, -90.18], ['MO', 38.58, -92.17],
  ['MT', 46.59, -112.04], ['NE', 40.81, -96.7], ['NV', 39.16, -119.77], ['NH', 43.21, -71.54],
  ['NJ', 40.22, -74.76], ['NM', 35.69, -105.94], ['NY', 42.65, -73.76], ['NC', 35.78, -78.64],
  ['ND', 46.81, -100.78], ['OH', 39.96, -83.0], ['OK', 35.47, -97.52], ['OR', 44.94, -123.04],
  ['PA', 40.27, -76.88], ['RI', 41.82, -71.41], ['SC', 34.0, -81.03], ['SD', 44.37, -100.35],
  ['TN', 36.16, -86.78], ['TX', 30.27, -97.74], ['UT', 40.76, -111.89], ['VT', 44.26, -72.58],
  ['VA', 37.54, -77.44], ['WA', 47.04, -122.9], ['WV', 38.35, -81.63], ['WI', 43.07, -89.4],
  ['WY', 41.14, -104.82],
];

/**
 * Large cities of states where the capital sits far from most of the state (Austin for El Paso,
 * Sacramento for San Diego). They only improve the nearest-point guess; each names its own state.
 */
export const EXTRA_ANCHORS: readonly Anchor[] = [
  ['TX', 32.78, -96.8], ['TX', 29.76, -95.37], ['TX', 31.76, -106.49], ['TX', 29.42, -98.49],
  ['CA', 34.05, -118.24], ['CA', 32.72, -117.16], ['CA', 37.77, -122.42],
  ['FL', 25.76, -80.19], ['FL', 27.95, -82.46], ['FL', 30.33, -81.66],
  ['NY', 40.71, -74.01], ['NY', 42.89, -78.88],
  ['IL', 41.88, -87.63], ['PA', 39.95, -75.17], ['PA', 40.44, -80.0],
  ['MI', 42.33, -83.05], ['OH', 41.5, -81.69], ['OH', 39.1, -84.51],
  ['WA', 47.61, -122.33], ['WA', 47.66, -117.43], ['OR', 45.52, -122.68],
  ['GA', 32.08, -81.09], ['MT', 45.78, -108.5], ['NM', 35.08, -106.65],
  ['AZ', 32.22, -110.97], ['NC', 35.23, -80.84], ['TN', 35.15, -90.05],
  ['MO', 39.1, -94.58], ['MO', 38.63, -90.2], ['NJ', 40.74, -74.17],
  ['MD', 39.29, -76.61], ['VA', 36.85, -75.98], ['WI', 43.04, -87.91],
  ['NE', 41.26, -95.93], ['OK', 36.15, -95.99], ['KY', 38.25, -85.76],
  ['LA', 29.95, -90.07], ['AL', 33.52, -86.8], ['AL', 30.69, -88.04],
  ['SC', 32.78, -79.93], ['NV', 36.17, -115.14],
];

const ANCHORS: readonly Anchor[] = [...CAPITALS, ...EXTRA_ANCHORS];

/** Great-circle distance in kilometres (haversine). */
function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * The state whose nearest anchor is closest to this position, or null when none is within
 * `MAX_ANCHOR_KM` or the state is not one Plantdex has a selection for. Pure; stores nothing.
 */
export function stateForPosition(lat: number, lon: number): string | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  let best: string | null = null;
  let bestKm = Infinity;
  for (const [code, anchorLat, anchorLon] of ANCHORS) {
    const km = distanceKm(lat, lon, anchorLat, anchorLon);
    if (km < bestKm) {
      bestKm = km;
      best = code;
    }
  }
  if (best === null || bestKm > MAX_ANCHOR_KM) return null;
  return stateByCode(best) ? best : null;
}

/**
 * Ask the phone once, coarsely, and answer with a state code or the reason there is none.
 * Resolves in every case and never rejects; the caller treats every non-`state` answer the same
 * way (show the state picker, no nag). The coordinates live only inside the success callback.
 */
export function askForCoarseState(): Promise<CoarseStateResult> {
  return new Promise((resolve) => {
    const geo = typeof navigator === 'undefined' ? undefined : navigator.geolocation;
    if (!geo || typeof geo.getCurrentPosition !== 'function') {
      resolve({ kind: 'unsupported' });
      return;
    }
    try {
      geo.getCurrentPosition(
        (position) => {
          const code = stateForPosition(position.coords.latitude, position.coords.longitude);
          resolve(code ? { kind: 'state', code } : { kind: 'outside' });
        },
        (error) => {
          resolve({ kind: error.code === 1 ? 'denied' : error.code === 3 ? 'timeout' : 'unavailable' });
        },
        { ...GEOLOCATION_OPTIONS },
      );
    } catch {
      resolve({ kind: 'unsupported' });
    }
  });
}
