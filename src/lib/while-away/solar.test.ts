// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { STATE_POINTS } from '../../../supabase/functions/weather-observations/nws';
import { SPECIES_STATES } from '../species-regions';
import { localYmd, placeFor, PLACES, solarDay, STATE_PLACES, supportsRegion } from './solar';

describe('solar support covers every state the app can select', () => {
  it('has exactly the states the weather function serves, at the same point, so a sunset note and a sky note describe one place', () => {
    expect(STATE_PLACES.map(([code]) => code).sort()).toEqual(Object.keys(STATE_POINTS).sort());
    for (const [code, lat, lon] of STATE_PLACES) {
      if (code === 'GA') continue; // the launched region keeps its original centre point, which its sunset times are pinned to
      expect(lat, code).toBe(STATE_POINTS[code]!.lat);
      expect(lon, code).toBe(STATE_POINTS[code]!.lon);
    }
    for (const { code } of SPECIES_STATES) expect(supportsRegion(`us-${code.toLowerCase()}`), code).toBe(true);
    expect(PLACES).toHaveLength(49);
    expect(supportsRegion('us-ak')).toBe(false);
    expect(supportsRegion(null)).toBe(false);
  });

  it('every zone is a real IANA zone, and a sun rises and sets on every day of the year in every state', () => {
    for (const p of PLACES) {
      expect(() => new Intl.DateTimeFormat('en-US', { timeZone: p.timeZone }), p.regionId).not.toThrow();
      for (const [m, d] of [[1, 15], [3, 20], [6, 21], [9, 22], [12, 21]] as const) {
        const day = solarDay({ y: 2027, m, d }, p.lat, p.lon);
        expect(day, `${p.regionId} ${m}/${d}`).not.toBeNull();
        expect(day!.sunset, `${p.regionId} ${m}/${d}`).toBeGreaterThan(day!.sunrise);
        expect(day!.sunset - day!.sunrise, p.regionId).toBeLessThan(17 * 3_600_000);
        expect(day!.sunset - day!.sunrise, p.regionId).toBeGreaterThan(8 * 3_600_000);
        // The sun is up at local solar noon on the SAME local calendar day the date names (no day is lost or doubled across the date line of UTC).
        const noonLocal = localYmd(day!.solarNoon, p.timeZone);
        expect(noonLocal, `${p.regionId} ${m}/${d}`).toEqual({ y: 2027, m, d });
      }
    }
  });

  // Published almanac times (US Naval Observatory / timeanddate, state capitals), to within a few minutes of the algorithm's own accuracy.
  const MIN = 60_000;
  const local = (ms: number, tz: string) => new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms));
  const minutes = (hhmm: string) => Number(hhmm.split(':')[0]) * 60 + Number(hhmm.split(':')[1]);
  const cases: [string, { y: number; m: number; d: number }, string, string][] = [
    ['us-wa', { y: 2026, m: 12, d: 21 }, '07:58', '16:20'], // Olympia
    ['us-mt', { y: 2026, m: 12, d: 21 }, '08:15', '16:32'], // Helena
    ['us-az', { y: 2026, m: 12, d: 21 }, '07:30', '17:23'], // Phoenix: no daylight time
    ['us-ga', { y: 2026, m: 6, d: 21 }, '06:25', '20:54'], // Atlanta
    ['us-mt', { y: 2026, m: 6, d: 21 }, '05:37', '21:31'], // Helena, daylight time
    ['us-ca', { y: 2026, m: 6, d: 21 }, '05:42', '20:31'], // Sacramento
  ];
  for (const [region, date, rise, set] of cases) {
    it(`${region} ${date.y}-${date.m}-${date.d}: sunrise ${rise}, sunset ${set} local`, () => {
      const place = placeFor(region)!;
      const day = solarDay(date, place.lat, place.lon)!;
      expect(Math.abs(minutes(local(day.sunrise, place.timeZone)) - minutes(rise))).toBeLessThanOrEqual(12);
      expect(Math.abs(minutes(local(day.sunset, place.timeZone)) - minutes(set))).toBeLessThanOrEqual(12);
      void MIN;
    });
  }
});
