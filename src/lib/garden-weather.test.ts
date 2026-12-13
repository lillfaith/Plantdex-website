import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GARDEN_WEATHER_MAX_AGE_MS, gardenWeatherDecision, reliableAreaFor, weatherFromReading } from './garden-weather';
import { normalizeObservations, rainFromPresentWeather, stationInfo } from '../../supabase/functions/weather-observations/nws';
import type { StationFeed } from './while-away/station-weather';

const NOW = Date.parse('2026-12-13T18:00:00Z');
const MIN = 60_000;
const feedFor = (code: string, readings: StationFeed['readings'], stateForStation = code): StationFeed => ({
  station: stationInfo(stateForStation, 'KXXX', 'Test station'),
  fetchedAt: NOW,
  readings,
});

describe('which observation counts', () => {
  const il = (r: StationFeed['readings']) => gardenWeatherDecision('IL', feedFor('IL', r), NOW);
  it('uses the latest reading when it is under 90 minutes old', () => {
    const d = il([{ t: NOW - 3 * 60 * MIN, sky: 'overcast' }, { t: NOW - 20 * MIN, sky: 'clear' }]);
    expect(d).toMatchObject({ used: true, weather: 'clear', ageMs: 20 * MIN });
  });
  it('drops to the normal sky at 90 minutes, and one minute before it still counts', () => {
    expect(il([{ t: NOW - 89 * MIN, sky: 'few' }]).used).toBe(true);
    expect(il([{ t: NOW - GARDEN_WEATHER_MAX_AGE_MS, sky: 'few' }])).toEqual({ used: false, reason: 'stale' });
    expect(il([{ t: NOW - 5 * 60 * MIN, sky: 'few' }])).toEqual({ used: false, reason: 'stale' });
  });
  it('never uses an older reading to stand in for a stale newest one', () => {
    expect(il([{ t: NOW - 30 * MIN, sky: 'clear' }, { t: NOW - 100 * MIN, sky: 'clear' }]).used).toBe(true);
    expect(il([{ t: NOW - 100 * MIN, sky: 'overcast' }]).used).toBe(false);
  });
  it('treats no readings, no feed and a future-dated reading as no weather', () => {
    expect(il([])).toEqual({ used: false, reason: 'no-reading' });
    expect(gardenWeatherDecision('IL', null, NOW)).toEqual({ used: false, reason: 'no-feed' });
    expect(il([{ t: NOW + 60 * MIN, sky: 'clear' }])).toEqual({ used: false, reason: 'future' });
  });
});

describe('a reliable station match', () => {
  const r = [{ t: NOW - 10 * MIN, sky: 'clear' as const }];
  it('accepts a state inside one ecological region, with its own station', () => {
    expect(reliableAreaFor('IL')).toBe('ok');
    expect(gardenWeatherDecision('IL', feedFor('IL', r), NOW).used).toBe(true);
  });
  it('refuses a state that spans several regions, however fresh the reading (Georgia)', () => {
    expect(reliableAreaFor('GA')).toBe('broad-area');
    expect(gardenWeatherDecision('GA', feedFor('GA', r), NOW)).toEqual({ used: false, reason: 'broad-area' });
  });
  it('refuses no selection and an unknown state', () => {
    expect(gardenWeatherDecision(null, feedFor('IL', r), NOW)).toEqual({ used: false, reason: 'no-state' });
    expect(gardenWeatherDecision('ZZ', feedFor('IL', r), NOW)).toEqual({ used: false, reason: 'no-state' });
  });
  it('refuses a feed resolved for a different state than the one selected', () => {
    expect(gardenWeatherDecision('IL', feedFor('IL', r, 'IA'), NOW)).toEqual({ used: false, reason: 'station-mismatch' });
  });
});

describe('what each observation looks like', () => {
  it('maps sky cover to the four garden weathers', () => {
    expect(weatherFromReading({ t: 1, sky: 'clear' })).toBe('clear');
    for (const sky of ['few', 'scattered', 'broken'] as const) expect(weatherFromReading({ t: 1, sky })).toBe('partly');
    expect(weatherFromReading({ t: 1, sky: 'overcast' })).toBe('overcast');
  });
  it('shows rain only when the observation reports it, and cloud alone never does', () => {
    expect(weatherFromReading({ t: 1, sky: 'overcast', rain: true })).toBe('rain');
    expect(weatherFromReading({ t: 1, sky: 'overcast' })).toBe('overcast');
    expect(weatherFromReading({ t: 1, sky: 'clear', rain: true })).toBe('rain');
  });
  it('reads rain from NWS present weather: liquid at the station, not snow, ice or vicinity', () => {
    expect(rainFromPresentWeather([{ weather: 'rain', intensity: 'light' }])).toBe(true);
    expect(rainFromPresentWeather([{ weather: 'thunderstorms' }])).toBe(true);
    expect(rainFromPresentWeather([{ weather: 'drizzle' }])).toBe(true);
    for (const w of ['snow', 'freezing_rain', 'fog_mist', 'haze', 'hail', 'ice_pellets']) expect(rainFromPresentWeather([{ weather: w }])).toBe(false);
    expect(rainFromPresentWeather([{ weather: 'rain', modifier: 'in_vicinity' }])).toBe(false);
    expect(rainFromPresentWeather([])).toBe(false);
    expect(rainFromPresentWeather(null)).toBe(false);
  });
  it('normalises an observation with rain into a reading flagged rain, and leaves dry ones unflagged', () => {
    const raw = {
      features: [
        { properties: { timestamp: new Date(NOW - 10 * MIN).toISOString(), cloudLayers: [{ amount: 'OVC' }], presentWeather: [{ weather: 'rain' }] } },
        { properties: { timestamp: new Date(NOW - 70 * MIN).toISOString(), cloudLayers: [{ amount: 'OVC' }], presentWeather: [] } },
        { properties: { timestamp: new Date(NOW - 130 * MIN).toISOString(), presentWeather: [{ weather: 'rain' }] } },
      ],
    };
    const out = normalizeObservations(raw, NOW);
    expect(out).toEqual([
      { t: NOW - 130 * MIN, sky: 'overcast', rain: true },
      { t: NOW - 70 * MIN, sky: 'overcast' },
      { t: NOW - 10 * MIN, sky: 'overcast', rain: true },
    ]);
  });
});

describe('the Garden keeps this visual-only', () => {
  const code = (p: string) => readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  it('imports no progression, reducer, notification-rule or store module', () => {
    const lib = code('src/lib/garden-weather.ts');
    for (const bad of ['progression', 'herbdex-reducer', 'while-away/rules', 'while-away/engine', 'HerbdexState', 'discover']) expect(lib).not.toContain(bad);
  });
});

describe('the Garden weather layer stays art and stays off by default', () => {
  const hook = readFileSync('src/components/garden/useGardenWeather.ts', 'utf8');
  const view = readFileSync('src/components/garden/GardenView.tsx', 'utf8');
  it('is behind its own build flag, TEST only', () => {
    expect(hook).toContain("process.env.NEXT_PUBLIC_GARDEN_WEATHER === 'on'");
  });
  it('reuses the shared station source and makes no request for an unreliable area', () => {
    expect(hook).toContain("from '@/lib/while-away/station-client'");
    expect(hook).toContain("reliableAreaFor(code) === 'ok'");
    expect(hook).not.toMatch(/fetch\(|supabase\.functions|api\.weather\.gov/);
  });
  it('is imported by no progression, reducer, rules or notification module', () => {
    for (const f of ['src/lib/progression.ts', 'src/lib/herbdex-reducer.ts', 'src/lib/garden.ts', 'src/lib/while-away/rules.ts', 'src/lib/while-away/engine.ts']) {
      expect(readFileSync(f, 'utf8')).not.toMatch(/garden-weather|useGardenWeather/);
    }
  });
  it('shows no station detail or reading in the Garden itself; diagnostics carry them', () => {
    expect(view).not.toMatch(/station\.|Test station|observedAt|ageMs/);
    expect(readFileSync('src/components/while-away/StationDiagnostics.tsx', 'utf8')).toContain('Garden sky weather');
  });
  it('is still under reduced motion', () => {
    const css = readFileSync('src/components/garden/garden-sky.css', 'utf8');
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*\.d2-gscene__wx, \.d2-gscene__rain \{ animation: none/);
  });
});
