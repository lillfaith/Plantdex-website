import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import scene from './garden22.json';
import { FOLIAGE_COLOURS, FOLIAGE_H, FOLIAGE_RUNS, FOLIAGE_W } from './pixel-garden-foliage';

const pixels = FOLIAGE_RUNS.flatMap(([c, x, y, n]) => Array.from({ length: n }, (_, i) => ({ c, x: x + i, y })));
const slots = scene.slots.empty;
const inRect = (x: number, y: number, [x0, y0, x1, y1]: [number, number, number, number]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

describe('garden foliage overlay', () => {
  it('stays small and subtle: about one percent of the scene at most', () => {
    expect(pixels.length).toBeGreaterThan(40);
    expect(pixels.length / (FOLIAGE_W * FOLIAGE_H)).toBeLessThan(0.0125);
  });
  it('is on the scene grid and uses only declared colours, no pixel twice', () => {
    for (const p of pixels) {
      expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThan(FOLIAGE_W);
      expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThan(FOLIAGE_H);
      expect(FOLIAGE_COLOURS[p.c]).toBeTruthy();
    }
    expect(new Set(pixels.map((p) => `${p.x},${p.y}`)).size).toBe(pixels.length);
  });
  it('keeps clear of every bed, plant zone, stake label and the title sky', () => {
    for (const p of pixels) {
      expect(p.y, 'sky/title').toBeGreaterThan(scene.ground_top + 3);
      for (const s of slots) {
        const [bx, by] = s.bed_xy as [number, number], [bw, bh] = s.size as [number, number], [fx, fy] = s.foot as [number, number];
        expect(inRect(p.x, p.y, [bx - 2, by - 2, bx + bw + 1, by + bh + 1]), `bed ${s.id}`).toBe(false);
        expect(inRect(p.x, p.y, [fx - 24, fy - 40, fx + 24, fy + 1]), `plant ${s.id}`).toBe(false);
        expect(inRect(p.x, p.y, [fx + 6, fy - 5, fx + 32, fy + 8]), `stake ${s.id}`).toBe(false);
      }
    }
  });
  it('is decoration only and flag-gated', () => {
    const src = readFileSync(join(__dirname, '../components/ui/GardenFoliage.tsx'), 'utf8');
    expect(src).toContain('aria-hidden="true"');
    expect(src).toContain('pointer-events-none');
    expect(src).not.toMatch(/onClick|<button|<a |href=/);
    expect(src).toContain("process.env.NEXT_PUBLIC_GARDEN_FOLIAGE === 'on'");
    const view = readFileSync(join(__dirname, '../components/garden/GardenView.tsx'), 'utf8');
    expect(view.match(/<GardenFoliage \/>/g)?.length).toBe(1);
  });
});
