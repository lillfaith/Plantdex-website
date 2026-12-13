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
    for (const f of ['src/lib/while-away/station-client.ts', 'src/lib/while-away/station-weather.ts', 'src/components/while-away/StationPanel.tsx']) {
      expect(read(f), f).not.toMatch(/api\.weather\.gov/);
    }
    expect(read('supabase/functions/weather-observations/index.ts')).toContain("const NWS = 'https://api.weather.gov'");
    expect(read('src/lib/while-away/station-client.ts')).toContain("functions.invoke('weather-observations'");
  });

  it('nothing about the player goes with the request but the state they chose: no coordinates, no account', () => {
    const client = read('src/lib/while-away/station-client.ts');
    expect(client).toContain('{ body: { state } }');
    expect(client).not.toMatch(/\blat\b|\blon\b|coords|userId|user\.id|geolocation/);
    expect(read('src/components/while-away/StationPanel.tsx')).not.toMatch(/geolocation|navigator\./);
  });

  it('the server follows only NWS URLs and refuses a state outside the allow-list', () => {
    const fn = read('supabase/functions/weather-observations/index.ts');
    expect(fn).toContain('url.startsWith(`${NWS}/`)');
    expect(fn).toContain("error: 'unknown_state'");
    expect(fn).toContain('CACHE_TTL_MS = 60 * 60_000');
  });

  it('station mode runs no draft plant rule; only station-preview does, and labels every such row', () => {
    const panel = read('src/components/while-away/StationPanel.tsx');
    expect(panel).toContain('if (preview && note && interval)');
    expect(panel).toContain('Preview · sample plant stage, not observed');
    expect(panel).toContain("data-while-away={preview ? 'station-preview' : 'station'}");
  });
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

describe('station-preview: real weather, fixture plant stage, always labelled', () => {
  it('drives the pilot overcast rule from the real onset with a sample stage, and no other rule fires', async () => {
    const { eligibleEvents } = await import('./engine');
    const { fixtureContext, fixtureRules, FIXTURE_REGION } = await import('./fixtures');
    const { overcastOnsets, usableReadings } = await import('./station-weather');
    // Three hours after the 13:45Z onset: the overcast has held for the two hours the rule needs, and its 6-hour life has not run out (it is gone by the evening).
    const at = Date.parse('2026-12-13T17:00:00Z');
    const readings = usableReadings(response, at);
    const onsets = overcastOnsets(readings, { from: at - 8 * HOUR, to: at });
    expect(onsets.length).toBeGreaterThan(0);
    const owned = [{ herbId: 'claytonia-virginica', cardNumber: 73, commonName: 'Virginia Spring Beauty', scientificName: 'Claytonia virginica', discoveredAt: at - 20 * 24 * HOUR, growthIndex: 0 }];
    const rows = eligibleEvents({
      owned,
      interval: { id: 'x', start: at - 8 * HOUR, end: at },
      context: { regionId: FIXTURE_REGION, weather: onsets.map((o) => ({ kind: 'overcast_onset' as const, startsAt: o.at, hours: o.hours })), weatherAt: readings.at(-1)!.t, stages: fixtureContext('morning', at).stages },
      now: at,
      rules: fixtureRules('morning'),
      basis: 'fixture',
    }).filter((row) => row.trigger === 'overcast_onset');
    expect(rows.map((r) => r.herbId)).toEqual(['claytonia-virginica']);
    expect(rows.every((r) => r.basis === 'fixture')).toBe(true);
  });
});
