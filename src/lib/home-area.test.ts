import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyLocationResult, clearHomeArea, cleanTown, noteManualRegion, parseHomeArea, readHomeArea, saveDeviceArea, saveManualArea, sharedPoint,
} from './home-area';
import { readSelection } from './region-selection-store';
import { refreshDue, REFRESH_EVERY_MS } from '@/components/start/HomeAreaRefresh';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('window', {
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
    addEventListener() {},
    removeEventListener() {},
  });
});
afterEach(() => vi.unstubAllGlobals());

const raw = (scope = 'device') => store.get(`plantdex.home-area.v1:${scope}`);

describe('the home area store', () => {
  it('rounds before it writes: nothing finer than 0.1 degree ever reaches storage', () => {
    saveDeviceArea('device', { state: 'GA', point: { lat: 34.29786123, lon: -83.82412456 } }, 5);
    expect(readHomeArea('device')).toEqual({ source: 'device', state: 'GA', lat: 34.3, lon: -83.8, savedAt: 5 });
    expect(raw()).not.toMatch(/\d\.\d{2,}/);
  });
  it('selects the state as the region automatically for a device area', () => {
    saveDeviceArea('device', { state: 'GA', point: { lat: 34.3, lon: -83.8 } }, 1);
    expect(readSelection('device')?.state).toBe('GA');
  });
  it('is per scope', () => {
    saveDeviceArea('user-a', { state: 'GA', point: { lat: 34.3, lon: -83.8 } }, 1);
    expect(readHomeArea('user-b')).toBeNull();
    expect(raw('user-a')).toBeDefined();
  });
  it('a player\'s own state choice sticks: the area becomes manual, loses its point, and re-detection cannot overwrite it', () => {
    saveDeviceArea('device', { state: 'GA', point: { lat: 34.3, lon: -83.8 } }, 1);
    noteManualRegion('device', 'IL', 2);
    expect(readHomeArea('device')).toEqual({ source: 'manual', state: 'IL', savedAt: 2 });
    expect(sharedPoint('device')).toBeNull();
    expect(saveDeviceArea('device', { state: 'GA', point: { lat: 34.3, lon: -83.8 } }, 3)).toBe(false);
    expect(readHomeArea('device')?.state).toBe('IL');
  });
  it('picking the same state changes nothing; All states removes the area', () => {
    saveDeviceArea('device', { state: 'GA', point: { lat: 34.3, lon: -83.8 } }, 1);
    noteManualRegion('device', 'GA', 2);
    expect(readHomeArea('device')?.source).toBe('device');
    noteManualRegion('device', null, 3);
    expect(readHomeArea('device')).toBeNull();
  });
  it('a manual area with a nearby city carries that city\'s coarse point; a typed town carries none', () => {
    saveManualArea('device', { state: 'GA', town: 'Gainesville', point: null }, 1);
    expect(sharedPoint('device')).toBeNull();
    saveManualArea('device', { state: 'GA', town: 'Atlanta', point: { lat: 33.75, lon: -84.39 } }, 2);
    expect(sharedPoint('device')).toEqual({ lat: 33.8, lon: -84.4 });
  });
  it('removing it removes the only thing that can be shared, and leaves the chosen region', () => {
    saveDeviceArea('device', { state: 'GA', point: { lat: 34.3, lon: -83.8 } }, 1);
    clearHomeArea('device');
    expect(sharedPoint('device')).toBeNull();
    expect(readSelection('device')?.state).toBe('GA');
  });
  it('drops anything invalid instead of repairing it', () => {
    expect(parseHomeArea({ source: 'cloud', state: 'GA', savedAt: 1 })).toBeNull();
    expect(parseHomeArea({ source: 'device', state: 'ZZ', savedAt: 1 })).toBeNull();
    expect(parseHomeArea({ source: 'device', state: 'GA' })).toBeNull();
    expect(parseHomeArea({ source: 'device', state: 'GA', lat: 34.29786, savedAt: 1 })).toEqual({ source: 'device', state: 'GA', savedAt: 1 });
    expect(cleanTown('  <b>Gainesville</b>\u0000 ')).toBe('bGainesville/b');
  });
});

describe('denial and every other failure fall back to manual and write nothing', () => {
  it.each(['denied', 'unavailable', 'timeout', 'unsupported', 'outside'] as const)('%s', (kind) => {
    expect(applyLocationResult('device', { kind }, 1)).toBe('manual');
    expect(readHomeArea('device')).toBeNull();
    expect(readSelection('device')).toBeNull();
    expect(store.size).toBe(0);
  });
  it('a state result is saved', () => {
    expect(applyLocationResult('device', { kind: 'state', code: 'IL', point: { lat: 41.9, lon: -87.6 } }, 1)).toBe('saved');
    expect(readHomeArea('device')?.state).toBe('IL');
  });
  it('the manual step still saves a state-only area with no coordinate at all', () => {
    expect(saveManualArea('device', { state: 'IL' }, 1)).toBe(true);
    expect(sharedPoint('device')).toBeNull();
  });
});

describe('the daily refresh', () => {
  const now = 10 * REFRESH_EVERY_MS;
  it('only for a device area, at most once a day, counting failed attempts', () => {
    expect(refreshDue(null, null, now)).toBe(false);
    expect(refreshDue({ source: 'manual' }, null, now)).toBe(false);
    expect(refreshDue({ source: 'device' }, null, now)).toBe(true);
    expect(refreshDue({ source: 'device' }, now - 1000, now)).toBe(false);
    expect(refreshDue({ source: 'device' }, now - REFRESH_EVERY_MS - 1, now)).toBe(true);
  });
});

describe('silent first set-up for somebody who allowed location but never set an area', () => {
  it('is due only with no area, no chosen state and no earlier removal, and respects the daily attempt window', () => {
    expect(refreshDue(null, null, 1000, true)).toBe(true);
    expect(refreshDue(null, null, 1000, false)).toBe(false); // a state is chosen, or the player removed the area
    expect(refreshDue(null, 1000, 1000 + 60_000, true)).toBe(false); // tried a minute ago
    expect(refreshDue({ source: 'manual' }, null, 1000, true)).toBe(false); // a manual area is never touched
  });
  it('never prompts, honours a removal, and keeps the selected state in step with a saved area', () => {
    const src = readFileSync('src/components/start/HomeAreaRefresh.tsx', 'utf8');
    expect(src).toContain('locationAlreadyAllowed()');
    expect(src).toContain('!homeAreaOptedOut(scope)');
    expect(src).toMatch(/writeSelection\(scope, selectionForState\(area\.state\)\)/);
    const area = readFileSync('src/lib/home-area.ts', 'utf8');
    expect(area).toMatch(/clearHomeArea[\s\S]*setOptOut\(scope, true\)/);
    expect(area).toMatch(/function write\([\s\S]*setOptOut\(scope, false\)/);
  });
  it('the journal region and the field-note place start from the saved home state, and stay editable', () => {
    expect(readFileSync('src/components/journal/MySightings.tsx', 'utf8')).toContain('regionTyped ?? approximateLocationLabel(homeArea)');
    expect(readFileSync('src/components/scan/SaveToFieldNotes.tsx', 'utf8')).toContain('placeChoice ?? Boolean(placeName)');
  });
});
