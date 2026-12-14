import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeObservations, stationInfo } from '../../../supabase/functions/weather-observations/nws';
import { loadStationFeed, STATION_CACHE_KEY } from './station-client';
import { HOUR } from './station-weather';

const NOW = Date.parse('2026-12-13T20:29:35Z');
const response = {
  station: stationInfo('GA', 'KGVL', 'Gainesville, Gilmer Memorial Airport'),
  fetchedAt: NOW,
  readings: normalizeObservations(JSON.parse(readFileSync('supabase/functions/weather-observations/fixtures/kgvl-2026-12-13.json', 'utf8')), NOW),
};
const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe('the station feed on the device', () => {
  it('asks the function once and keeps a device copy; a return within the hour makes no request', async () => {
    const kv = memory();
    let calls = 0;
    const invoke = async () => (calls += 1, response);
    expect((await loadStationFeed(kv, 'GA', NOW, invoke))?.readings.length).toBe(response.readings.length);
    expect(calls).toBe(1);
    await loadStationFeed(kv, 'GA', NOW + 30 * 60_000, invoke);
    expect(calls).toBe(1);
    await loadStationFeed(kv, 'GA', NOW + HOUR + 1, invoke);
    expect(calls).toBe(2);
  });

  it('a failed or malformed response yields no feed, or the last good device copy', async () => {
    const kv = memory();
    expect(await loadStationFeed(kv, 'GA', NOW, async () => null)).toBeNull();
    expect(await loadStationFeed(kv, 'GA', NOW, async () => ({ station: 'KGVL' }))).toBeNull();
    expect(await loadStationFeed(kv, 'GA', NOW, async () => { throw new Error('offline'); })).toBeNull();
    await loadStationFeed(kv, 'GA', NOW, async () => response);
    const later = await loadStationFeed(kv, 'GA', NOW + 2 * HOUR, async () => null);
    expect(later?.fetchedAt).toBe(NOW); // the stale copy is returned; `stationNote`'s freshness rule decides whether it may be used
    expect(kv.m.has(`${STATION_CACHE_KEY}:GA`)).toBe(true);
    // Another state's feed is a separate copy.
    let washington = 0;
    await loadStationFeed(kv, 'WA', NOW, async () => (washington += 1, response));
    expect(washington).toBe(1);
  });
});

describe('the weather source guards', () => {
  const read = (p: string) => readFileSync(p, 'utf8');
  it('the app never calls the NWS: only the edge function does', () => {
    for (const f of ['src/lib/while-away/station-client.ts', 'src/lib/while-away/station-weather.ts', 'src/components/while-away/WhileAwayPanel.tsx', 'src/components/while-away/useStationContext.ts']) {
      expect(read(f), f).not.toMatch(/api\.weather\.gov/);
    }
    expect(read('supabase/functions/weather-observations/index.ts')).toContain("const NWS = 'https://api.weather.gov'");
    expect(read('src/lib/while-away/station-client.ts')).toContain("functions.invoke('weather-observations'");
  });

  it('the request carries the state, plus a COARSE point only when a home area supplies one: no account, no precise position', () => {
    const client = read('src/lib/while-away/station-client.ts');
    expect(client).toContain('{ state, lat: rounded.lat, lon: rounded.lon } : { state }');
    expect(client).toContain('coarsePoint(point.lat, point.lon)');
    expect(client).not.toMatch(/coords|userId|user\.id|geolocation/);
    expect(read('src/components/while-away/useStationContext.ts')).not.toMatch(/geolocation|navigator\./);
  });

  it('the server follows only NWS URLs and refuses a state outside the allow-list', () => {
    const fn = read('supabase/functions/weather-observations/index.ts');
    expect(fn).toContain('url.startsWith(`${NWS}/`)');
    expect(fn).toContain("error: 'unknown_state'");
    expect(fn).toContain('CACHE_TTL_MS = 60 * 60_000');
  });

  // (what station mode may and may not show is pinned in station-rules.test.ts)
});

describe('the weather cache table', () => {
  const sql = readFileSync('supabase/migrations/0025_weather_obs_cache.sql', 'utf8');
  it('is locked to the service role: RLS on, no policy, no grants', () => {
    expect(sql).toMatch(/enable row level security/);
    expect(sql).not.toMatch(/create policy/i);
    expect(sql).toMatch(/revoke all on public\.weather_obs_cache from anon, authenticated/);
  });
  it('holds a place and its readings, never a person', () => {
    const columns = sql.slice(sql.indexOf('create table'), sql.indexOf('alter table'));
    expect(columns).toMatch(/state_code text primary key/);
    expect(columns).not.toMatch(/user|account|device|\blat|\blon|coord|email|photo/i);
  });
});
