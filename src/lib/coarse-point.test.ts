import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { coarsePoint, coarsePointFromText, coarseText, isCoarse, roundCoarse } from './coarse-point';
import { coarsePointFromText as serverFromText } from '../../supabase/functions/_shared/coarse-point';

const decimals = (n: number) => (String(n).split('.')[1] ?? '').length;

describe('rounding to 0.1 degree', () => {
  it('rounds, never leaves a floating tail, never returns negative zero', () => {
    expect(roundCoarse(34.29786)).toBe(34.3);
    expect(roundCoarse(-83.82412)).toBe(-83.8);
    expect(roundCoarse(0.04)).toBe(0);
    expect(Object.is(roundCoarse(-0.04), -0)).toBe(false);
    expect(coarseText(34.0)).toBe('34.0');
  });
  it('no input of any kind leaves more than one decimal', () => {
    for (let i = 0; i < 5000; i += 1) {
      const lat = (Math.random() - 0.5) * 180;
      const lon = (Math.random() - 0.5) * 360;
      const point = coarsePoint(lat, lon)!;
      expect(decimals(point.lat), String(lat)).toBeLessThanOrEqual(1);
      expect(decimals(point.lon), String(lon)).toBeLessThanOrEqual(1);
      expect(isCoarse(point.lat)).toBe(true);
      expect(coarseText(lat)).toMatch(/^-?\d{1,2}\.\d$/);
    }
  });
  it('refuses what is not a position', () => {
    for (const bad of [[Number.NaN, 1], [1, Infinity], [91, 0], [0, 181], ['34', '-83'], [null, 3], [undefined, undefined]]) {
      expect(coarsePoint(bad[0], bad[1])).toBeNull();
    }
    expect(coarsePointFromText('34.29786', '-83.82412')).toEqual({ lat: 34.3, lon: -83.8 });
    for (const bad of ['', ' ', 'abc', '34,5', '1e3', '34.', '--3', '34.2978612']) expect(coarsePointFromText(bad, '-83')).toBeNull();
  });
  it('is the same file on the edge runtime, and behaves the same', () => {
    expect(readFileSync('supabase/functions/_shared/coarse-point.ts', 'utf8')).toBe(readFileSync('src/lib/coarse-point.ts', 'utf8'));
    expect(serverFromText('34.29786', '-83.82412')).toEqual({ lat: 34.3, lon: -83.8 });
  });
});

describe('what reaches a network call', () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
    vi.doUnmock('./supabase-client');
  });

  it('the weather request body carries at most one decimal even when handed a precise point', async () => {
    const invoke = vi.fn(async () => ({ data: null, error: null }));
    vi.doMock('./supabase-client', () => ({ supabase: { functions: { invoke }, auth: { getSession: async () => ({ data: { session: null } }) } } }));
    const { loadStationFeed } = await import('./while-away/station-client');
    await loadStationFeed(null, 'GA', 1000, undefined, { lat: 34.29786123, lon: -83.82412456 });
    expect(invoke).toHaveBeenCalled();
    for (const call of invoke.mock.calls as unknown as [string, { body: Record<string, unknown> }][]) {
      expect(call[0]).toBe('weather-observations');
      for (const key of ['lat', 'lon']) {
        const value = call[1].body[key];
        if (value !== undefined) expect(decimals(value as number)).toBeLessThanOrEqual(1);
      }
    }
    expect((invoke.mock.calls[0] as unknown as [string, { body: unknown }])[1].body).toEqual({ state: 'GA', lat: 34.3, lon: -83.8 });
    // The second call (no station near the point) is state only, with no point at all.
    expect((invoke.mock.calls[1] as unknown as [string, { body: unknown }])[1].body).toEqual({ state: 'GA' });
  });

  it('a state-only request sends no point', async () => {
    const invoke = vi.fn(async () => ({ data: null, error: null }));
    vi.doMock('./supabase-client', () => ({ supabase: { functions: { invoke } } }));
    const { loadStationFeed } = await import('./while-away/station-client');
    await loadStationFeed(null, 'GA', 1000);
    expect((invoke.mock.calls[0] as unknown as [string, { body: unknown }])[1].body).toEqual({ state: 'GA' });
  });

  it('the identification hint is the stored point, rounded, and absent when there is none', async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) }, addEventListener() {}, removeEventListener() {} });
    vi.doMock('./supabase-client', () => ({ supabase: { auth: { getSession: async () => ({ data: { session: null } }) } } }));
    const { shareablePoint } = await import('./home-area-share');
    expect(await shareablePoint()).toBeNull();
    // A record written by something that did not round (an older build, a hand edit) is rounded on the way out.
    store.set('plantdex.home-area.v1:device', JSON.stringify({ source: 'device', state: 'GA', lat: 34.29786, lon: -83.82412, savedAt: 1 }));
    expect(await shareablePoint()).toEqual({ lat: 34.3, lon: -83.8 });
    store.set('plantdex.home-area.v1:device', JSON.stringify({ source: 'manual', state: 'GA', town: 'Gainesville', savedAt: 1 }));
    expect(await shareablePoint()).toBeNull();
  });

  it('the server side rounds again and the scan form uses fixed one-decimal text', () => {
    const scans = readFileSync('src/lib/scans.ts', 'utf8');
    expect(scans).toMatch(/form\.append\('hint_lat', coarseText\(hint\.lat\)\)/);
    expect(scans).toMatch(/form\.append\('hint_lon', coarseText\(hint\.lon\)\)/);
    const identify = readFileSync('supabase/functions/identify-plant/index.ts', 'utf8');
    expect(identify).toMatch(/coarsePointFromText\(form\.get\('hint_lat'\), form\.get\('hint_lon'\)\)/);
    expect(readFileSync('supabase/functions/identify-plant/providers.ts', 'utf8')).toMatch(/roundCoarse\(value\)/);
    const weather = readFileSync('supabase/functions/weather-observations/index.ts', 'utf8');
    expect(weather).toMatch(/coarsePoint\(body\.lat, body\.lon\)/);
    expect(weather).toMatch(/coarseText\(point\.lat\)/);
  });
});
