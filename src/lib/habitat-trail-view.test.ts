import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { habitatTrailView } from './habitat-trail-view';

const T = '2026-12-01T12:00:00.000Z';
const found = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, T]));

describe('the Habitat Trail on the Habitats tab', () => {
  it('empty: five habitats, none explored, the first one recommended', () => {
    const v = habitatTrailView({ stateCode: 'GA', discoveries: {} })!;
    expect(v.total).toBe(5);
    expect(v.done).toBe(0);
    expect(v.recommended).toBe('woodland');
    expect(v.stops.map((s) => s.status)).toEqual(['current', 'open', 'open', 'open', 'open']);
    expect(v.stops.map((s) => s.habitat)).toEqual(['woodland', 'wetland', 'meadow', 'wayside', 'garden']);
  });
  it('partial: one qualifying plant per habitat counts, and the next open habitat is the recommended one', () => {
    // Chicory is a meadow and wayside plant; horsetail a wetland and wayside plant.
    const v = habitatTrailView({ stateCode: 'GA', discoveries: found('cichorium-intybus', 'equisetum-arvense') })!;
    expect(v.done).toBe(3);
    expect(v.stops.map((s) => [s.habitat, s.status])).toEqual([['woodland', 'current'], ['wetland', 'done'], ['meadow', 'done'], ['wayside', 'done'], ['garden', 'open']]);
    expect(v.recommended).toBe('woodland');
  });
  it('complete: five of five, nothing recommended', () => {
    const v = habitatTrailView({ stateCode: 'GA', discoveries: found('cichorium-intybus', 'equisetum-arvense', 'viola-sororia') })!;
    expect(v.done).toBe(5);
    expect(v.recommended).toBeNull();
    expect(v.stops.every((s) => s.status === 'done')).toBe(true);
  });
  it('needs no Start press: it is derived from discoveries alone', () => {
    const src = readFileSync('src/lib/habitat-trail-view.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(src).not.toMatch(/started|trail-start|useTrailStart/);
  });
  it('respects the selected region: a state with no trail, or no state, has none', () => {
    expect(habitatTrailView({ stateCode: 'CA', discoveries: {} })).toBeNull();
    expect(habitatTrailView({ stateCode: null, discoveries: {} })).toBeNull();
  });
  it('is pure: imports no store, reducer or progression module and writes nothing', () => {
    const src = readFileSync('src/lib/habitat-trail-view.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(src).not.toMatch(/herbdex-reducer|progression|localStorage|Date\.now/);
  });
});

describe('the interactive map', () => {
  const map = readFileSync('src/components/quests/HabitatTrailMap.tsx', 'utf8');
  const css = readFileSync('src/components/quests/habitat-trail-map.css', 'utf8');
  it('opens a habitat from each terrain, as a button the size of the landmark', () => {
    expect(map).toContain('onClick={() => onSelect(stop.habitat)}');
    expect(map).toContain('TRAIL_LANDMARKS[stop.habitat]');
  });
  it('is layered, with empty slots for foliage, companions and atmosphere, none implemented', () => {
    expect(map).toContain('data-layer="foliage"');
    expect(map).toContain('data-layer="companions"');
    expect(map).toContain('data-layer="atmosphere"');
  });
  it('the next-habitat pulse runs three times and rests, and only without reduced motion', () => {
    expect(css).toMatch(/prefers-reduced-motion: no-preference[\s\S]*htm-pulse 2200ms ease-in-out 3 both/);
    expect(css).not.toMatch(/infinite/);
  });
  it('draws the tick as an SVG (a check glyph renders as emoji on some phones)', () => {
    expect(map).not.toMatch(/✓|✔|✅/);
  });
});

describe('the Habitats tab', () => {
  const tab = readFileSync('src/components/learn/HabitatExplorer.tsx', 'utf8');
  it('puts the trail first, then "Explore Habitats", then the cards, with the sources collapsed', () => {
    const order = ['Habitat Trail', '<HabitatTrailMap', 'Explore Habitats', 'data-habitat-tiles', 'data-about-habitat-data'].map((n) => tab.indexOf(n));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(tab).toContain('About habitat data');
  });
  it('removed the five circles: the map is the only control for the trail', () => {
    expect(tab).not.toContain('TrailCircles');
  });
  it('is behind the same preview flag as the rest of the Georgia trail', () => {
    expect(tab).toContain('georgiaQuestPreviewEnabled()');
  });
});

describe('completed habitats (World tab) instead of explored ones', () => {
  it('counts only the habitats it is told are completed, and recommends the first that is not', () => {
    const v = habitatTrailView({ stateCode: 'GA', discoveries: found('cichorium-intybus', 'equisetum-arvense', 'viola-sororia'), completedHabitats: ['wetland'] })!;
    expect(v.done).toBe(1); // every habitat has a plant found, but only one is completed
    expect(v.stops.map((s) => [s.habitat, s.status])).toEqual([['woodland', 'current'], ['wetland', 'done'], ['meadow', 'open'], ['wayside', 'open'], ['garden', 'open']]);
    expect(v.recommended).toBe('woodland');
    expect(v.stops[1]!.ariaLabel).toContain('completed');
  });
  it('none completed is 0 of 5 whatever has been found; all completed is 5 of 5', () => {
    expect(habitatTrailView({ stateCode: 'GA', discoveries: found('cichorium-intybus'), completedHabitats: [] })!.done).toBe(0);
    const all = habitatTrailView({ stateCode: 'GA', discoveries: {}, completedHabitats: ['woodland', 'wetland', 'meadow', 'wayside', 'garden'] })!;
    expect(all.done).toBe(5);
    expect(all.recommended).toBeNull();
  });
  it('the World tab passes completion and says "completed"', () => {
    const src = readFileSync('src/components/learn/HabitatExplorer.tsx', 'utf8');
    expect(src).toContain('completedHabitats');
    expect(src).toMatch(/word="completed"/);
    expect(src).toMatch(/s\.count\.collected >= s\.count\.total/);
  });
});
