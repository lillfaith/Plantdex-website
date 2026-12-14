/**
 * THE ONE PLACE PLANTDEX MAY ASK A PHONE WHERE IT IS.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WHAT THIS IS FOR. One question, asked once, on the welcome's location page and only after the
 * player taps "Use my location": which STATE should Plantdex show first? The answer is a two-letter
 * code. Nothing else leaves this module.
 *
 * WHAT IT DELIBERATELY DOES NOT DO, and `welcome-location.test.ts` pins every line of it. (Updated 2026-12-14: the
 * owner approved keeping and sending a COARSE point, so the result now carries the reading rounded to 0.1 degree
 * (about 11 km) and nothing finer. The raw reading is still never stored, logged or held beyond the callback.)
 *
 *   - It never STORES anything itself: no localStorage, sessionStorage, IndexedDB, cookie or module
 *     variable. The raw position exists as the arguments of one callback and is gone when it returns;
 *     only the 0.1 degree rounding is handed on, to the home-area store.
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
 *   - Near a state line it can name the neighbour. A person in Texarkana, Texas is about 260 km from
 *     Dallas and 220 km from Little Rock, so it answers Arkansas. That is WHY the welcome shows
 *     the answer and lets the player change it (a change makes the area `manual`).
 *   - There is no polygon data in the bundle and none was invented. Real borders would need a
 *     boundary dataset (about 100 KB simplified); the anchors cost 3 KB and the confirmation step
 *     covers the gap. If a dataset is added later, only `stateForPosition` changes.
 *   - Outside the covered states (another country, open water) the answer is `outside`, and the
 *     page falls back to the picker. The cutoff is a distance, not a country test.
 *
 * THE OS PROMPT NEVER FIRES WITHOUT A TAP. `askForCoarseState` is called from a button's click
 * handler with the explanation already on screen, or, for the once-a-day refresh, only after
 * `locationAlreadyAllowed()` says the permission is already granted (so the OS shows nothing). It is behind `NEXT_PUBLIC_WELCOME_LOCATION`
 * at the call site, so a build with the flag off does not contain this file at all.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { coarsePoint, type CoarsePoint } from './coarse-point';
import { PLACES } from './home-places';
import { stateByCode } from './species-regions';

export type CoarseStateResult =
  /** The state and the reading ALREADY ROUNDED to 0.1 degree. The raw reading never leaves this module. */
  | { readonly kind: 'state'; readonly code: string; readonly point: CoarsePoint }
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

const ANCHORS = PLACES;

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
  for (const anchor of ANCHORS) {
    const km = distanceKm(lat, lon, anchor.lat, anchor.lon);
    if (km < bestKm) {
      bestKm = km;
      best = anchor.state;
    }
  }
  if (best === null || bestKm > MAX_ANCHOR_KM) return null;
  return stateByCode(best) ? best : null;
}

/**
 * Has the player ALREADY allowed location for this app? Never prompts: it only reads the permission state, and
 * answers false wherever the platform cannot say (an unknown is not a yes, so nothing is ever asked silently).
 */
export async function locationAlreadyAllowed(): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.permissions) return false;
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status.state === 'granted';
  } catch {
    return false;
  }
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
          const point = coarsePoint(position.coords.latitude, position.coords.longitude);
          resolve(code && point ? { kind: 'state', code, point } : { kind: 'outside' });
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
