import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lightForMinutes, localMinutes, SKY_COLOR, SKY_RECHECK_MS, skyPhaseAt, skyPhaseForMinutes } from './garden-sky';

const at = (h: number, m: number) => h * 60 + m;
const read = (p: string) => readFileSync(p, 'utf8');

describe('the four phases and their boundaries', () => {
  it('uses the specified colours', () => {
    expect(SKY_COLOR).toEqual({ dawn: '#E2BDD3', day: '#ADCEE0', dusk: '#AB8AC4', night: '#40375F' });
  });
  it('switches exactly at 05:00, 08:00, 17:00 and 20:00', () => {
    expect(skyPhaseForMinutes(at(4, 59))).toBe('night');
    expect(skyPhaseForMinutes(at(5, 0))).toBe('dawn');
    expect(skyPhaseForMinutes(at(7, 59))).toBe('dawn');
    expect(skyPhaseForMinutes(at(8, 0))).toBe('day');
    expect(skyPhaseForMinutes(at(16, 59))).toBe('day');
    expect(skyPhaseForMinutes(at(17, 0))).toBe('dusk');
    expect(skyPhaseForMinutes(at(19, 59))).toBe('dusk');
    expect(skyPhaseForMinutes(at(20, 0))).toBe('night');
  });
  it('treats midnight as night, on both sides of it', () => {
    expect(skyPhaseForMinutes(at(23, 59))).toBe('night');
    expect(skyPhaseForMinutes(0)).toBe('night');
    expect(skyPhaseForMinutes(at(0, 1))).toBe('night');
    expect(skyPhaseForMinutes(1440)).toBe('night');
  });
  it('gives every minute of the day a phase, in order', () => {
    const seen: string[] = [];
    for (let m = 0; m < 1440; m++) {
      const p = skyPhaseForMinutes(m);
      if (seen[seen.length - 1] !== p) seen.push(p);
    }
    expect(seen).toEqual(['night', 'dawn', 'day', 'dusk', 'night']);
  });
});

describe('the same UTC instant, read in two different time zones', () => {
  it('is a different phase in each', () => {
    const instant = new Date('2026-12-13T13:30:00Z');
    expect(skyPhaseAt(instant, 'America/New_York')).toBe('day'); // 08:30
    expect(skyPhaseAt(instant, 'Asia/Tokyo')).toBe('night'); // 22:30
    expect(skyPhaseAt(instant, 'America/Los_Angeles')).toBe('dawn'); // 05:30
    expect(skyPhaseAt(instant, 'Europe/London')).toBe('day'); // 13:30
  });
});

describe('the zone helper agrees with itself across a daylight-saving change', () => {
  it('06:30 local on the day clocks go forward is still dawn', () => {
    expect(skyPhaseAt(new Date('2026-03-08T10:30:00Z'), 'America/New_York')).toBe('dawn'); // 06:30 EDT
    expect(localMinutes(new Date('2026-03-08T06:30:00Z'), 'America/New_York')).toBe(at(1, 30)); // 01:30 EST, before the jump
    expect(localMinutes(new Date('2026-03-08T07:30:00Z'), 'America/New_York')).toBe(at(3, 30)); // 03:30 EDT, after it
  });
});

describe('the scene brightness curve', () => {
  it('is dimmest at night, brightest in the afternoon, and never so dim or so bright that it stops being readable', () => {
    const all = Array.from({ length: 1440 }, (_, m) => lightForMinutes(m));
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0.78);
    expect(Math.max(...all)).toBeLessThanOrEqual(1.07);
    expect(lightForMinutes(at(14, 0))).toBe(1.07);
    expect(lightForMinutes(at(2, 0))).toBe(0.78);
    expect(lightForMinutes(at(23, 0))).toBe(0.78);
    expect(lightForMinutes(at(14, 0))).toBeGreaterThan(lightForMinutes(at(9, 0)));
    expect(lightForMinutes(at(14, 0))).toBeGreaterThan(lightForMinutes(at(18, 0)));
    expect(lightForMinutes(at(18, 0))).toBeGreaterThan(lightForMinutes(at(21, 0)));
  });
  it('is continuous: neighbouring minutes never jump', () => {
    for (let m = 1; m < 1440; m++) expect(Math.abs(lightForMinutes(m) - lightForMinutes(m - 1))).toBeLessThanOrEqual(0.0101);
  });
});

describe('what the sky does not read', () => {
  const lib = read('src/lib/garden-sky.ts').replace(/\/\*[\s\S]*?\*\//g, '');
  const hook = read('src/components/garden/useGardenSky.ts');
  it('no location, weather, region, storage, network or permission', () => {
    for (const code of [lib, hook]) {
      expect(code).not.toMatch(/geolocation|navigator\.permissions|fetch\(|localStorage|sessionStorage|region|weather|quest/i);
    }
  });
  it('re-reads the clock every minute and when the app returns to the foreground', () => {
    expect(SKY_RECHECK_MS).toBe(60000);
    expect(hook).toContain('setInterval(notify, SKY_RECHECK_MS)');
    expect(hook).toContain("addEventListener('visibilitychange'");
    expect(hook).toContain('new Date()'); // the clock is read on each check, never cached
  });
  it('crossfades, and changes instantly under reduced motion', () => {
    const css = read('src/components/garden/garden-sky.css');
    expect(css).toMatch(/transition: background-color 1500ms ease, filter 1500ms/);
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*transition: none/);
    expect(css).toContain('opacity 1500ms');
  });
});
