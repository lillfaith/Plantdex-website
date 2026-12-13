import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeObservations, skyFromLayers, STATIONS } from '../../../supabase/functions/weather-observations/nws';
import { FEED_MAX_AGE_MS, HOUR, overcastOnsets, parseFeed, stationNote, type SkyReading, type StationFeed } from './station-weather';

/** A REAL KGVL response (269 rows, 2026-12-10 to 2026-12-13), fetched from api.weather.gov and committed trimmed. */
const REAL = JSON.parse(readFileSync('supabase/functions/weather-observations/fixtures/kgvl-2026-12-13.json', 'utf8'));
const FETCHED = Date.parse('2026-12-13T20:29:35Z');
const readings = normalizeObservations(REAL, FETCHED);
const feed: StationFeed = { station: STATIONS.KGVL!, fetchedAt: FETCHED, readings };

describe('normalising a real station response', () => {
  it('keeps only readings that carry sky data, oldest first, inside the 72-hour window', () => {
    expect(REAL.features.length).toBe(269);
    expect(readings.length).toBeGreaterThan(100);
    expect(readings.length).toBeLessThan(REAL.features.length); // the rest had NO sky data and were dropped, not read as clear
    expect(readings.every((r, i) => i === 0 || r.t > readings[i - 1]!.t)).toBe(true);
    expect(readings[0]!.t).toBeGreaterThanOrEqual(FETCHED - 72 * HOUR);
    expect(readings.at(-1)!.t).toBeLessThanOrEqual(FETCHED);
  });

  it('never reads an empty layer list as clear sky', () => {
    expect(skyFromLayers([])).toBeNull();
    expect(skyFromLayers(undefined)).toBeNull();
    expect(skyFromLayers([{ amount: 'WAT' }])).toBeNull();
    // The real 15:55Z row says CLR in its raw message but has an empty layer list: it must not be a reading.
    const empty = REAL.features.filter((f: { properties: { cloudLayers: unknown[] } }) => f.properties.cloudLayers.length === 0).length;
    expect(empty).toBeGreaterThan(50);
  });

  it('classes the highest-covering layer, and treats vertical visibility as overcast', () => {
    expect(skyFromLayers([{ amount: 'FEW' }, { amount: 'OVC' }])).toBe('overcast');
    expect(skyFromLayers([{ amount: 'SCT' }, { amount: 'BKN' }])).toBe('broken');
    expect(skyFromLayers([{ amount: 'CLR' }])).toBe('clear');
    expect(skyFromLayers([{ amount: 'VV' }])).toBe('overcast');
  });

  it('refuses a station that is not on the allow-list', () => {
    expect(Object.keys(STATIONS)).toEqual(['KGVL']);
  });
});

describe('overcast onsets on the real data', () => {
  it('finds confirmed onsets and ignores BKN/OVC flicker', () => {
    const onsets = overcastOnsets(readings, { from: FETCHED - 72 * HOUR, to: FETCHED });
    expect(onsets.length).toBeGreaterThan(0);
    const raw = readings.filter((r, i) => r.sky === 'overcast' && readings[i - 1]?.sky !== 'overcast').length;
    expect(onsets.length).toBeLessThan(raw); // flicker was the point: bare transitions overcount
    // The 13:45Z onset on 12-13 held for 6.4 hours. The five-minute BKN/OVC flickers inside it (16:50Z) and after the 10:55Z deck (11:55Z) are not new onsets.
    const times = onsets.map((o) => new Date(o.at).toISOString().slice(0, 16));
    expect(times).toContain('2026-12-13T13:45');
    expect(times).not.toContain('2026-12-13T16:50');
    expect(times).not.toContain('2026-12-13T11:55');
    expect(onsets.find((o) => new Date(o.at).toISOString().startsWith('2026-12-13T13:45'))!.hours).toBeGreaterThan(6);
  });

  it('produces one factual note for the away interval, naming the station and the observation time', () => {
    const note = stationNote(feed, { start: FETCHED - 8 * HOUR, end: FETCHED }, FETCHED);
    expect(note).not.toBeNull();
    expect(note!.headline).toBe('Skies turned overcast');
    expect(note!.where).toMatch(/^Station KGVL, Gainesville \(North Georgia\) · observed /);
    expect(note!.where).toMatch(/8:45 AM EST/);
    expect(note!.at).toBe(Date.parse('2026-12-13T13:45:00Z'));
    expect(JSON.stringify(note)).not.toMatch(/dandelion|flower|bloom|rain|will|likely/i); // weather only: no plant, no prediction
  });

  it('only counts onsets inside the away interval', () => {
    // An interval that ends before the 13:45Z onset must not report it.
    expect(stationNote(feed, { start: FETCHED - 8 * HOUR, end: Date.parse('2026-12-13T13:00:00Z') }, FETCHED)?.at).not.toBe(Date.parse('2026-12-13T13:45:00Z'));
    expect(stationNote(feed, { start: FETCHED - 8 * HOUR, end: Date.parse('2026-12-13T16:00:00Z') }, FETCHED)?.at).toBe(Date.parse('2026-12-13T13:45:00Z'));
  });

  it('caps the evaluation at 72 hours however long the player was away', () => {
    const note = stationNote(feed, { start: FETCHED - 30 * 24 * HOUR, end: FETCHED }, FETCHED);
    expect(note).not.toBeNull();
    expect(note!.at).toBeGreaterThanOrEqual(FETCHED - 72 * HOUR);
  });
});

describe('missing or stale data produces NO note', () => {
  const interval = { start: FETCHED - 8 * HOUR, end: FETCHED };

  it('no feed at all', () => {
    expect(stationNote(null, interval, FETCHED)).toBeNull();
  });

  it('a feed with no usable readings (every row had no sky data)', () => {
    const rowsWithoutSky = { features: REAL.features.filter((f: { properties: { cloudLayers: unknown[] } }) => f.properties.cloudLayers.length === 0) };
    const empty = { ...feed, readings: normalizeObservations(rowsWithoutSky, FETCHED) };
    expect(empty.readings).toHaveLength(0);
    expect(stationNote(empty, interval, FETCHED)).toBeNull();
  });

  it('a stale feed: the newest reading is older than the freshness limit, even though an onset exists in the interval', () => {
    const later = FETCHED + FEED_MAX_AGE_MS + 60 * 60_000;
    expect(stationNote(feed, { start: FETCHED - 8 * HOUR, end: later }, later)).toBeNull();
  });

  it('an onset after a silence is skipped: the previous reading is too old to know when the sky changed', () => {
    const sparse: SkyReading[] = [
      { t: FETCHED - 7 * HOUR, sky: 'broken' },
      { t: FETCHED - 2 * HOUR, sky: 'overcast' },
      { t: FETCHED - HOUR, sky: 'overcast' },
      { t: FETCHED - 5 * 60_000, sky: 'overcast' },
    ];
    expect(stationNote({ ...feed, readings: sparse }, interval, FETCHED)).toBeNull();
  });

  it('a lone overcast reading is not confirmed', () => {
    const lone: SkyReading[] = [
      { t: FETCHED - 90 * 60_000, sky: 'broken' },
      { t: FETCHED - 30 * 60_000, sky: 'overcast' },
      { t: FETCHED - 5 * 60_000, sky: 'broken' },
    ];
    expect(stationNote({ ...feed, readings: lone }, interval, FETCHED)).toBeNull();
  });

  it('no away interval, or an empty one', () => {
    expect(stationNote(feed, null, FETCHED)).toBeNull();
    expect(stationNote(feed, { start: FETCHED, end: FETCHED }, FETCHED)).toBeNull();
  });

  it('a malformed stored or returned feed is "no feed"', () => {
    expect(parseFeed({ station: {}, readings: [] })).toBeNull();
    expect(parseFeed({ station: STATIONS.KGVL!, fetchedAt: 'yesterday', readings: [] })).toBeNull();
    // One unrecognised sky value drops that reading only.
    expect(parseFeed({ station: STATIONS.KGVL!, fetchedAt: FETCHED, readings: [{ t: 1, sky: 'overcast' }, { t: 2, sky: 'lava' }] })!.readings).toHaveLength(1);
  });
});
