import { supabase } from '../supabase-client';
import { HOUR, parseFeed, type StationFeed } from './station-weather';
import type { KV } from './store';

/**
 * Fetch the shared station feed. The app NEVER calls the National Weather Service: it asks the `weather-observations` edge function, whose own
 * cache refreshes at most hourly for everybody. This module adds a device copy so a return within the hour makes no request at all.
 *
 * Nothing about the player goes with the request except the STATE they chose: no coordinates, no account. The server resolves a station near that state's capital.
 */
export const STATION_CACHE_KEY = 'plantdex.while-away-station.v2';
export const DEVICE_CACHE_MS = HOUR;

export type StationInvoke = (state: string) => Promise<unknown>;

const defaultInvoke: StationInvoke = async (state) => {
  if (!supabase) return null;
  const { data, error } = await supabase.functions.invoke('weather-observations', { body: { state } });
  return error ? null : data;
};

function readDeviceCopy(kv: KV | null, state: string): { cachedAt: number; feed: StationFeed } | null {
  if (!kv) return null;
  try {
    const raw = kv.getItem(`${STATION_CACHE_KEY}:${state}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { cachedAt?: unknown; feed?: unknown };
    const feed = parseFeed(parsed.feed);
    return feed && typeof parsed.cachedAt === 'number' ? { cachedAt: parsed.cachedAt, feed } : null;
  } catch {
    return null;
  }
}

/** The freshest feed available, or null. A failed request falls back to the device copy; the freshness rule then decides whether it may be used. */
export async function loadStationFeed(kv: KV | null, state: string, now: number, invoke: StationInvoke = defaultInvoke): Promise<StationFeed | null> {
  const copy = readDeviceCopy(kv, state);
  if (copy && now - copy.cachedAt < DEVICE_CACHE_MS && copy.cachedAt <= now) return copy.feed;
  let feed: StationFeed | null = null;
  try {
    feed = parseFeed(await invoke(state));
  } catch {
    feed = null;
  }
  if (!feed) return copy?.feed ?? null;
  try {
    kv?.setItem(`${STATION_CACHE_KEY}:${state}`, JSON.stringify({ cachedAt: now, feed }));
  } catch {
    /* a device that refuses storage just asks again next time */
  }
  return feed;
}
