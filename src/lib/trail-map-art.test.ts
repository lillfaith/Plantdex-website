import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TRAIL_LANDMARKS, TRAIL_MAP } from './trail-map-art';
import { MAP_ORDER } from './quest-entry';

describe('trail map art', () => {
  it('is a 192x144 PNG with a landmark for each of the five habitats, all inside the picture', () => {
    const png = readFileSync(join(process.cwd(), 'public/quests/georgia-trail-map.png'));
    expect(png.readUInt32BE(16)).toBe(TRAIL_MAP.width);
    expect(png.readUInt32BE(20)).toBe(TRAIL_MAP.height);
    expect(Object.keys(TRAIL_LANDMARKS).sort()).toEqual([...MAP_ORDER].sort());
    for (const box of Object.values(TRAIL_LANDMARKS)) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w).toBeLessThanOrEqual(TRAIL_MAP.width);
      expect(box.y + box.h).toBeLessThanOrEqual(TRAIL_MAP.height);
      // a label sits fully inside the picture (a pill is at most ~40 native px wide and ~8 tall) and a crop centre can show a whole circle
      expect(box.lx).toBeGreaterThan(20);
      expect(box.lx).toBeLessThan(TRAIL_MAP.width - 20);
      expect(box.ly).toBeGreaterThan(5);
      expect(box.ly).toBeLessThan(TRAIL_MAP.height - 5);
    }
  });
  it('has a separate transparent outline layer for every habitat, so the highlight can move without touching the artwork', () => {
    for (const habitat of MAP_ORDER) {
      const png = readFileSync(join(process.cwd(), `public/quests/georgia-trail-outline-${habitat}.png`));
      expect(png.readUInt32BE(16)).toBe(TRAIL_MAP.width);
      expect(png.readUInt32BE(20)).toBe(TRAIL_MAP.height);
      expect(png[25]).toBe(6); // colour type 6 = RGBA
    }
  });
  it('carries no UI: the generator writes only the picture and the landmark boxes', () => {
    const py = readFileSync(join(process.cwd(), 'scripts/sprite_sources/trail_map.py'), 'utf8');
    expect(py).not.toMatch(/ImageFont|ImageDraw\.Draw|\.text\(/);
  });
});
