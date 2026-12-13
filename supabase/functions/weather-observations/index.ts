import { createClient } from 'npm:@supabase/supabase-js@2';
import { normalizeObservations, STATIONS, WINDOW_MS, type SkyReading } from './nws.ts';

/**
 * weather-observations: the shared, hourly-cached sky readings behind "While you were away".
 *
 * ONE UPSTREAM CALL PER STATION PER HOUR, FOR EVERYBODY. Every player asks this function, never the National Weather Service, so the
 * NWS sees one polite client and the app's traffic cannot grow its load. The cache is a table nobody but this function can touch
 * (`weather_obs_cache`, migration 0025: RLS on, no policies).
 *
 * NO PERSON IS INVOLVED. The request names a station from a fixed allow-list; it carries no coordinates, no account and no device
 * identifier, and nothing about the caller is stored or sent upstream. The upstream User-Agent identifies the app, as NWS asks.
 *
 * A concurrent cold start can fetch twice. That costs one extra request in an hour, so it is not guarded.
 */

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const USER_AGENT = Deno.env.get('NWS_USER_AGENT') ?? 'PlantDex weather-observations (https://plantdex.online)';

const CACHE_TTL_MS = 60 * 60_000;
const MAX_PAGES = 6;
const NWS = 'https://api.weather.gov';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

async function fetchFromNws(stationId: string, now: number): Promise<SkyReading[]> {
  const start = new Date(now - WINDOW_MS).toISOString();
  const end = new Date(now).toISOString();
  let url: string | null = `${NWS}/stations/${stationId}/observations?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}&limit=200`;
  const features: unknown[] = [];
  for (let page = 0; url && page < MAX_PAGES; page += 1) {
    // Only ever follow a continuation that stays on the NWS host.
    if (!url.startsWith(`${NWS}/`)) break;
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/geo+json' }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`nws ${res.status}`);
    const body = (await res.json()) as { features?: unknown[]; pagination?: { next?: string } };
    if (Array.isArray(body.features)) features.push(...body.features);
    url = body.pagination?.next ?? null;
  }
  return normalizeObservations({ features }, now);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'GET' && req.method !== 'POST') return json({ error: 'method' }, 405);

  let requested = 'KGVL';
  if (req.method === 'POST') {
    try {
      const body = (await req.json()) as { station?: unknown };
      if (typeof body.station === 'string') requested = body.station;
    } catch {
      /* an empty body means the default station */
    }
  }
  const station = STATIONS[requested];
  if (!station) return json({ error: 'unknown_station' }, 400);

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const now = Date.now();
  const { data: cached } = await admin.from('weather_obs_cache').select('fetched_at, readings').eq('station_id', station.id).maybeSingle();
  const cachedAt = cached ? Date.parse(cached.fetched_at as string) : NaN;
  const cachedReadings = cached && Array.isArray(cached.readings) ? (cached.readings as SkyReading[]) : null;

  if (cachedReadings && Number.isFinite(cachedAt) && now - cachedAt < CACHE_TTL_MS) {
    return json({ station, fetchedAt: cachedAt, readings: cachedReadings, cached: true });
  }

  try {
    const readings = await fetchFromNws(station.id, now);
    await admin.from('weather_obs_cache').upsert({ station_id: station.id, fetched_at: new Date(now).toISOString(), readings });
    return json({ station, fetchedAt: now, readings, cached: false });
  } catch {
    // Serve what we have, marked as stale, rather than nothing; the app skips a feed whose newest reading is too old.
    if (cachedReadings && Number.isFinite(cachedAt)) return json({ station, fetchedAt: cachedAt, readings: cachedReadings, cached: true, stale: true });
    return json({ error: 'unavailable' }, 502);
  }
});
