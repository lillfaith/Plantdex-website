import { supabase } from '../supabase-client';
import { HOUR, parseFeed, type StationFeed } from './station-weather';
import type { KV } from './store';

/**
 * Fetch the shared station feed. The app NEVER calls the National Weather Service: it asks the `weather-observations` edge function, whose own
 * cache refreshes at most hourly for everybody. This module adds a device copy so a return within the hour makes no request at all.
 *
 * WHAT GOES WITH THE REQUEST: the STATE, and, only when the player has a home area that carries one, a COARSE point (rounded to 0.1 degree, about 11 km,
 * here and again on the server): never a precise position, never a track, no account. With the point the server serves the nearest station within range;
 * without it, a station near the state capital. If the server has no station near the point, this asks again with the state alone.
 */
import { coarsePoint, type CoarsePoint } from '../coarse-point';

export const STATION_CACHE_KEY = 'plantdex.while-away-station.v2';
export const DEVICE_CACHE_MS = HOUR;

export type StationInvoke = (state: string, point?: CoarsePoint) => Promise<unknown>;

const defaultInvoke: StationInvoke = async (state, point) => {
  if (!supabase) return null;
  const rounded = point ? coarsePoint(point.lat, point.lon) : null;
  const { data, error } = await supabase.functions.invoke('weather-observations', { body: rounded ? { state, lat: rounded.lat, lon: rounded.lon } : { state } });
  return error ? null : data;
};

/** The device-copy key: per state, and per 0.1 degree cell when a point is used. */
const cacheKey = (state: string, point: CoarsePoint | null) => `${STATION_CACHE_KEY}:${state}${point ? `:${point.lat.toFixed(1)},${point.lon.toFixed(1)}` : ''}`;

function readDeviceCopy(kv: KV | null, key: string): { cachedAt: number; feed: StationFeed } | null {
  if (!kv) return null;
  try {
    const raw = kv.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { cachedAt?: unknown; feed?: unknown };
    const feed = parseFeed(parsed.feed);
    return feed && typeof parsed.cachedAt === 'number' ? { cachedAt: parsed.cachedAt, feed } : null;
  } catch {
    return null;
  }
}

/**
 * The freshest feed available, or null. A failed request falls back to the device copy; the freshness rule then decides whether it may be used.
 * `near` is the coarse home point, when there is one; it is rounded again here so nothing finer can be put on the wire by a caller.
 */
export async function loadStationFeed(kv: KV | null, state: string, now: number, invoke: StationInvoke = defaultInvoke, near?: CoarsePoint | null): Promise<StationFeed | null> {
  const point = near ? coarsePoint(near.lat, near.lon) : null;
  const key = cacheKey(state, point);
  const copy = readDeviceCopy(kv, key);
  if (copy && now - copy.cachedAt < DEVICE_CACHE_MS && copy.cachedAt <= now) return copy.feed;
  let feed: StationFeed | null = null;
  try {
    feed = parseFeed(point ? await invoke(state, point) : await invoke(state));
    // No station within range of the point: ask once more for the station near the state capital, with no point.
    if (!feed && point) feed = parseFeed(await invoke(state));
  } catch {
    feed = null;
  }
  if (!feed) return copy?.feed ?? null;
  try {
    kv?.setItem(key, JSON.stringify({ cachedAt: now, feed }));
  } catch {
    /* a device that refuses storage just asks again next time */
  }
  return feed;
}
