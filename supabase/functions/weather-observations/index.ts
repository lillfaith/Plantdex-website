import { createClient } from 'npm:@supabase/supabase-js@2';
import { normalizeObservations, observationStationsUrl, pickStation, STATE_POINTS, stationCandidates, stationInfo, WINDOW_MS, type SkyReading, type StationResult } from './nws.ts';

/**
 * weather-observations: the shared, hourly-cached sky readings behind "While you were away", for any US state the app can select.
 *
 * ONE UPSTREAM REFRESH PER STATE PER HOUR, FOR EVERYBODY. Every player asks this function, never the National Weather Service, so the
 * NWS sees one polite client and the app's traffic cannot grow its load. The cache is a table nobody but this function can touch
 * (`weather_obs_cache`, migration 0025: RLS on, no policies).
 *
 * NO PERSON IS INVOLVED. The request names a STATE from a fixed allow-list; it carries no coordinates, no account and no device identifier, and
 * nothing about the caller is stored or sent upstream. The place asked about is the state capital, and the NWS (which covers every US state) names the
 * observation stations nearest to it; the first with usable sky readings is used. The upstream User-Agent identifies the app, as NWS asks.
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

async function getJson(url: string): Promise<unknown> {
  // Only ever follow a URL on the NWS host.
  if (!url.startsWith(`${NWS}/`)) throw new Error('host');
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/geo+json' }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`nws ${res.status}`);
  return res.json();
}

async function readingsFor(stationId: string, now: number): Promise<SkyReading[]> {
  const start = new Date(now - WINDOW_MS).toISOString();
  const end = new Date(now).toISOString();
  let url: string | null = `${NWS}/stations/${stationId}/observations?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}&limit=200`;
  const features: unknown[] = [];
  for (let page = 0; url && page < MAX_PAGES; page += 1) {
    const body = (await getJson(url)) as { features?: unknown[]; pagination?: { next?: string } };
    if (Array.isArray(body.features)) features.push(...body.features);
    url = body.pagination?.next ?? null;
  }
  return normalizeObservations({ features }, now);
}

/** Up to three stations nearest the state's point, each with its readings; `pickStation` chooses which to serve. */
async function resolve(code: string, now: number): Promise<StationResult> {
  const point = STATE_POINTS[code]!;
  const listUrl = observationStationsUrl(await getJson(`${NWS}/points/${point.lat},${point.lon}`));
  if (!listUrl) throw new Error('no stations');
  const results: StationResult[] = [];
  for (const candidate of stationCandidates(await getJson(listUrl))) {
    try {
      results.push({ ...candidate, readings: await readingsFor(candidate.id, now) });
    } catch {
      /* a station that fails is simply not a candidate */
    }
  }
  const chosen = pickStation(results, now);
  if (!chosen) throw new Error('no usable station');
  return chosen;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'GET' && req.method !== 'POST') return json({ error: 'method' }, 405);

  let requested = 'GA';
  if (req.method === 'POST') {
    try {
      const body = (await req.json()) as { state?: unknown };
      if (typeof body.state === 'string') requested = body.state.toUpperCase();
    } catch {
      /* an empty body means the default state */
    }
  }
  if (!Object.prototype.hasOwnProperty.call(STATE_POINTS, requested)) return json({ error: 'unknown_state' }, 400);

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const now = Date.now();
  const { data: cached } = await admin.from('weather_obs_cache').select('station_id, station_name, fetched_at, readings').eq('state_code', requested).maybeSingle();
  const cachedAt = cached ? Date.parse(cached.fetched_at as string) : NaN;
  const cachedReadings = cached && Array.isArray(cached.readings) ? (cached.readings as SkyReading[]) : null;
  const cachedStation = cached ? stationInfo(requested, cached.station_id as string, cached.station_name as string) : null;

  if (cachedStation && cachedReadings && Number.isFinite(cachedAt) && now - cachedAt < CACHE_TTL_MS) {
    return json({ station: cachedStation, fetchedAt: cachedAt, readings: cachedReadings, cached: true });
  }

  try {
    const found = await resolve(requested, now);
    await admin.from('weather_obs_cache').upsert({ state_code: requested, station_id: found.id, station_name: found.name, fetched_at: new Date(now).toISOString(), readings: found.readings });
    return json({ station: stationInfo(requested, found.id, found.name), fetchedAt: now, readings: found.readings, cached: false });
  } catch {
    // Serve what we have, marked as stale, rather than nothing; the app skips a feed whose newest reading is too old.
    if (cachedStation && cachedReadings && Number.isFinite(cachedAt)) return json({ station: cachedStation, fetchedAt: cachedAt, readings: cachedReadings, cached: true, stale: true });
    return json({ error: 'unavailable' }, 502);
  }
});
