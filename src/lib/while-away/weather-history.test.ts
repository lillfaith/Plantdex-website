// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { humidityPct, measuredValues, normalizeObservations, precipitationMm, speedMs, stationInfo, temperatureC, windyFromObservation } from '../../../supabase/functions/weather-observations/nws';
import { FEED_MAX_AGE_MS, HOUR, hourlyHistory, parseFeed, weatherForRules, type StationFeed } from './station-weather';
import { PILOT_RULES, SUPPORTED_TRIGGERS, UNSUPPORTED_TRIGGERS } from './rules';
import { CALENDAR_RULES } from './regional-calendar';

const NOW = Date.parse('2026-12-14T18:00:00Z');
const q = (value: number | null, unitCode: string, qualityControl?: string) => ({ value, unitCode, ...(qualityControl ? { qualityControl } : {}) });
const feature = (minutesAgo: number, extra: Record<string, unknown>) => ({
  properties: { timestamp: new Date(NOW - minutesAgo * 60_000).toISOString(), cloudLayers: [{ amount: 'BKN' }], ...extra },
});

describe('measured values from an NWS observation', () => {
  it('reads each documented unit into one unit', () => {
    expect(temperatureC(q(5.64, 'wmoUnit:degC'))).toBe(5.6);
    expect(temperatureC(q(50, 'wmoUnit:degF'))).toBe(10);
    expect(humidityPct(q(81.4, 'wmoUnit:percent'))).toBe(81);
    expect(speedMs(q(36, 'wmoUnit:km_h-1'))).toBe(10);
    expect(speedMs(q(5, 'wmoUnit:m_s-1'))).toBe(5);
    expect(precipitationMm(q(2.5, 'wmoUnit:mm'))).toBe(2.5);
    expect(precipitationMm(q(0.1, 'wmoUnit:in'))).toBe(2.5);
  });

  it('treats missing as unknown, never as zero', () => {
    for (const missing of [null, undefined, q(null, 'wmoUnit:degC'), {}, { value: Number.NaN }]) {
      expect(temperatureC(missing)).toBeNull();
      expect(humidityPct(missing)).toBeNull();
      expect(speedMs(missing)).toBeNull();
      expect(precipitationMm(missing)).toBeNull();
    }
    expect(measuredValues({})).toEqual({});
    expect(measuredValues({ temperature: q(0, 'wmoUnit:degC') })).toEqual({ tempC: 0 }); // a real zero is kept, a missing one is not invented
  });

  it('drops a value the provider flagged as failed, questionable or bad, and one outside any believable range', () => {
    for (const flag of ['X', 'Q', 'B', 'T']) expect(temperatureC(q(5, 'wmoUnit:degC', flag))).toBeNull();
    for (const flag of ['V', 'S', 'C', 'G', 'Z']) expect(temperatureC(q(5, 'wmoUnit:degC', flag))).toBe(5);
    expect(temperatureC(q(150, 'wmoUnit:degC'))).toBeNull();
    expect(humidityPct(q(140, 'wmoUnit:percent'))).toBeNull();
    expect(precipitationMm(q(-1, 'wmoUnit:mm'))).toBeNull();
    // A flagged wind value cannot make a "windy" flag either.
    expect(windyFromObservation({ windSpeed: q(60, 'wmoUnit:km_h-1', 'X') })).toBe(false);
    expect(windyFromObservation({ windSpeed: q(60, 'wmoUnit:km_h-1', 'V') })).toBe(true);
  });

  it('adds the values to a reading without changing what the sky logic sees', () => {
    const raw = { features: [feature(30, { temperature: q(8.2, 'wmoUnit:degC', 'V'), relativeHumidity: q(70, 'wmoUnit:percent'), windSpeed: q(18, 'wmoUnit:km_h-1'), windGust: q(36, 'wmoUnit:km_h-1'), precipitationLastHour: q(null, 'wmoUnit:mm') })] };
    const [reading] = normalizeObservations(raw, NOW);
    expect(reading).toMatchObject({ sky: 'broken', tempC: 8.2, rh: 70, windMs: 5, gustMs: 10 });
    expect(reading).not.toHaveProperty('precipMm'); // the station did not report it
  });

  it('is unchanged for the real committed response, which carries no measured values', () => {
    const real = JSON.parse(readFileSync('supabase/functions/weather-observations/fixtures/kgvl-2026-12-13.json', 'utf8'));
    const readings = normalizeObservations(real, Date.parse('2026-12-13T20:29:35Z'));
    expect(readings.length).toBeGreaterThan(100);
    expect(readings.some((r) => 'tempC' in r || 'rh' in r || 'windMs' in r || 'precipMm' in r)).toBe(false);
  });
});

describe('the hour-by-hour history', () => {
  const station = stationInfo('GA', 'KGVL', 'Gainesville, Gilmer Memorial Airport');
  const raw = {
    features: [
      feature(150, { temperature: q(9, 'wmoUnit:degC'), relativeHumidity: q(60, 'wmoUnit:percent') }),
      feature(130, { temperature: q(10, 'wmoUnit:degC') }), // humidity missing here: the hour keeps the earlier real one
      feature(70, { presentWeather: [{ weather: 'rain' }], precipitationLastHour: q(1.5, 'wmoUnit:mm') }),
      feature(20, { temperature: q(7, 'wmoUnit:degC'), relativeHumidity: q(90, 'wmoUnit:percent') }),
    ],
  };
  const readings = normalizeObservations(raw, NOW);
  const feed: StationFeed = { station, fetchedAt: NOW, readings };

  it('lays out one row per hour with explicit nulls, station and region attached', () => {
    const rows = hourlyHistory(feed, NOW);
    expect(rows.map((r) => r.hourStart)).toEqual([...rows.map((r) => r.hourStart)].sort((a, b) => a - b));
    expect(rows.every((r) => r.stationId === 'KGVL' && r.regionId === 'us-ga')).toBe(true);
    const rainy = rows.find((r) => r.precipitating)!;
    expect(rainy.precipMm).toBe(1.5);
    expect(rainy.tempC).toBeNull(); // nothing in that hour measured it: unknown, not 0
    const last = rows[rows.length - 1]!;
    expect(last).toMatchObject({ tempC: 7, rh: 90, windMs: null, precipMm: null });
    expect(new Date(last.observedAt).toISOString()).toBe(new Date(NOW - 20 * 60_000).toISOString());
  });

  it('returns nothing for a missing or stale feed, and never the future', () => {
    expect(hourlyHistory(null, NOW)).toEqual([]);
    expect(hourlyHistory(feed, NOW + FEED_MAX_AGE_MS + 3 * HOUR)).toEqual([]);
    expect(hourlyHistory(feed, NOW - 6 * HOUR)).toEqual([]);
  });

  it('survives a round trip through the client parser, and discards a malformed value rather than zeroing it', () => {
    const parsed = parseFeed(JSON.parse(JSON.stringify(feed)))!;
    expect(parsed.readings).toEqual(readings);
    const dirty = JSON.parse(JSON.stringify(feed));
    dirty.readings[0].tempC = 'warm';
    dirty.readings[0].rh = 400;
    dirty.readings[0].windMs = null;
    const [first] = parseFeed(dirty)!.readings;
    expect(first).not.toHaveProperty('tempC');
    expect(first).not.toHaveProperty('rh');
    expect(first).not.toHaveProperty('windMs');
  });
});

describe('unsupported triggers stay disabled', () => {
  it('weather notes still come only from overcast and rain onsets, however much history there is', () => {
    const feed: StationFeed = { station: stationInfo('GA', 'KGVL', 'x'), fetchedAt: NOW, readings: normalizeObservations({ features: [feature(40, { temperature: q(-3, 'wmoUnit:degC'), relativeHumidity: q(20, 'wmoUnit:percent'), windSpeed: q(50, 'wmoUnit:km_h-1') })] }, NOW) };
    const { weather } = weatherForRules(feed, NOW);
    expect(weather.every((w) => w.kind === 'rain_onset' || w.kind === 'overcast_onset')).toBe(true);
  });

  it('names every trigger it does not support, and bundles no rule that uses one', () => {
    const source = (JSON.parse(readFileSync('docs/while-away/notification-rules.source.json', 'utf8')) as { rules: { trigger: string }[] }).rules;
    const all = new Set(source.map((r) => r.trigger));
    for (const trigger of all) expect([...SUPPORTED_TRIGGERS, ...Object.keys(UNSUPPORTED_TRIGGERS)], trigger).toContain(trigger);
    for (const trigger of Object.keys(UNSUPPORTED_TRIGGERS)) expect(SUPPORTED_TRIGGERS as readonly string[]).not.toContain(trigger);
    expect(Object.keys(UNSUPPORTED_TRIGGERS)).toHaveLength(11);
    for (const rule of [...PILOT_RULES, ...CALENDAR_RULES]) expect(SUPPORTED_TRIGGERS).toContain(rule.trigger);
  });
});
