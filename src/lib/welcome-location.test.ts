import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CAPITALS, EXTRA_ANCHORS, MAX_ANCHOR_KM, askForCoarseState, stateForPosition, GEOLOCATION_OPTIONS } from './welcome-location';
import { SELECTABLE_STATES } from './state-selection';

const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const MODULE = readFileSync('src/lib/welcome-location.ts', 'utf8');
const CODE = strip(MODULE);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) out.push(path);
  }
  return out;
}

describe('the position becomes a state on the device', () => {
  it('names the state for ordinary positions', () => {
    expect(stateForPosition(34.2979, -83.8241)).toBe('GA'); // Gainesville, GA
    expect(stateForPosition(41.8781, -87.6298)).toBe('IL'); // Chicago
    expect(stateForPosition(31.7619, -106.485)).toBe('TX'); // El Paso: nearer Santa Fe than Austin, but its own anchor wins
    expect(stateForPosition(32.7157, -117.1611)).toBe('CA'); // San Diego
  });

  it('is a nearest-point guess and says so: a border town can come out as the neighbour', () => {
    // Texarkana, Texas lies nearer Little Rock than Dallas. The page asks the player to confirm for exactly this reason.
    expect(stateForPosition(33.4251, -94.0477)).toBe('AR');
    expect(MODULE).toMatch(/NEAREST-POINT guess/);
  });

  it('answers nothing outside the covered states, or for rubbish', () => {
    expect(stateForPosition(51.5072, -0.1276)).toBeNull(); // London
    expect(stateForPosition(35.0, -40.0)).toBeNull(); // open ocean
    expect(stateForPosition(Number.NaN, -80)).toBeNull();
    expect(stateForPosition(95, 10)).toBeNull();
    expect(MAX_ANCHOR_KM).toBeGreaterThan(0);
  });

  it('only ever names a state the picker offers', () => {
    const offered = new Set(SELECTABLE_STATES.map((state) => state.code));
    for (const [code] of [...CAPITALS, ...EXTRA_ANCHORS]) {
      const named = stateForPosition(...(([...CAPITALS, ...EXTRA_ANCHORS].find((a) => a[0] === code)!.slice(1)) as [number, number]));
      if (named) expect(offered.has(named)).toBe(true);
    }
  });

  it('keeps its capitals equal to the weather function\'s own table', () => {
    const nws = readFileSync('supabase/functions/weather-observations/nws.ts', 'utf8');
    for (const [code, lat, lon] of CAPITALS) {
      expect(nws, code).toContain(`P('${code}', `);
      expect(nws.match(new RegExp(`P\\('${code}', '[^']+', (-?[0-9.]+), (-?[0-9.]+)\\)`))!.slice(1).map(Number), code).toEqual([lat, lon]);
    }
  });
});

describe('the request itself', () => {
  afterEach(() => vi.unstubAllGlobals());

  function stubGeo(impl: (ok: (p: unknown) => void, fail: (e: { code: number }) => void, opts: unknown) => void) {
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: impl } });
  }

  it('asks coarsely, briefly and once', async () => {
    let seen: unknown;
    stubGeo((ok, _fail, opts) => {
      seen = opts;
      ok({ coords: { latitude: 34.2979, longitude: -83.8241 } });
    });
    const answer = await askForCoarseState();
    expect(answer).toEqual({ kind: 'state', code: 'GA' });
    expect(seen).toEqual({ enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
    expect(GEOLOCATION_OPTIONS.enableHighAccuracy).toBe(false);
    // The answer carries no coordinate at all.
    expect(JSON.stringify(answer)).not.toMatch(/34\.29|83\.82|latitude|longitude/);
  });

  it.each([
    [1, 'denied'],
    [2, 'unavailable'],
    [3, 'timeout'],
  ])('maps error code %i to %s without throwing', async (code, kind) => {
    stubGeo((_ok, fail) => fail({ code }));
    expect(await askForCoarseState()).toEqual({ kind });
  });

  it('reports an unsupported platform and a throwing one the same way', async () => {
    vi.stubGlobal('navigator', {});
    expect(await askForCoarseState()).toEqual({ kind: 'unsupported' });
    stubGeo(() => {
      throw new Error('blocked');
    });
    expect(await askForCoarseState()).toEqual({ kind: 'unsupported' });
  });

  it('says outside when the reading is not near a covered state', async () => {
    stubGeo((ok) => ok({ coords: { latitude: 51.5, longitude: -0.12 } }));
    expect(await askForCoarseState()).toEqual({ kind: 'outside' });
  });
});

describe('a coordinate has nowhere to go', () => {
  it('stores, sends, logs and tracks nothing', () => {
    expect(CODE).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|supabase|console\.|track\(|analytics|JSON\.stringify|watchPosition|import\(/);
    // No module-level mutable state that could hold a reading.
    expect(CODE).not.toMatch(/^(let|var)\s/m);
  });

  it('is the ONLY source file in src that mentions the geolocation API', () => {
    const offenders = walk('src')
      .filter((file) => !file.endsWith('welcome-location.ts'))
      .filter((file) => /geolocation|getCurrentPosition|watchPosition/i.test(strip(readFileSync(file, 'utf8'))));
    expect(offenders).toEqual([]);
  });

  it('is reached only through the flag-gated dynamic import in the welcome region page', () => {
    const importers = walk('src').filter((file) => /welcome-location'/.test(readFileSync(file, 'utf8')) && !file.endsWith('welcome-location.ts'));
    expect(importers.map((file) => file.replace(/\\/g, '/'))).toEqual(['src/components/start/WelcomeRegion.tsx']);
    const region = strip(readFileSync('src/components/start/WelcomeRegion.tsx', 'utf8'));
    expect(region).toMatch(/process\.env\.NEXT_PUBLIC_WELCOME_LOCATION === 'on'\) \{\s*const mod = await import\('@\/lib\/welcome-location'\)/);
    // A type-only import is erased; any other static import of the module would defeat the flag.
    expect(region).not.toMatch(/^import (?!type).*welcome-location'/m);
  });

  it('asks only when a button is tapped, never on mount', () => {
    const region = strip(readFileSync('src/components/start/WelcomeRegion.tsx', 'utf8'));
    expect(region).not.toMatch(/useEffect/);
    expect(region).toMatch(/onClick=\{\(\) => void askForLocation\(\)\}/);
    expect(region).not.toMatch(/localStorage|fetch\(|latitude|longitude|coords/);
  });

  it('defaults the build flag to off in the config', () => {
    const config = strip(readFileSync('next.config.ts', 'utf8'));
    expect(config).toMatch(/NEXT_PUBLIC_WELCOME_LOCATION: process\.env\.NEXT_PUBLIC_WELCOME_LOCATION === 'on' \? 'on' : 'off'/);
  });
});
