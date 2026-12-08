import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOGUE } from './catalogue';
import { PRINTED_CARDS } from './deck';
import { exploreHabitats } from './explore-habitats';
import { HABITATS } from './habitat';
import { EVERYWHERE, setState, toggleRegion } from './region-selection';
import { SPECIES_RECORDS, statusIn, type EcoRegionCode } from './species-regions';

const none = {};
const everyPrinted = Object.fromEntries(PRINTED_CARDS.map((h) => [h.id, '2026-01-01T00:00:00.000Z']));
const sel = (...codes: EcoRegionCode[]) => codes.reduce((s, c) => toggleRegion(s, c), EVERYWHERE);
const ids = (view: ReturnType<typeof exploreHabitats>) => view.vm.habitats.flatMap((h) => h.tiles.map((t) => t.herbId));

describe('Explore habitats for a selection', () => {
  it('Everywhere is the whole collectible catalogue this build carries, counted once', () => {
    const v = exploreHabitats(none, EVERYWHERE);
    expect(v.vm.state).toBe('ready');
    expect(v.vm.scope.mode).toBe('all');
    // Expansion is off by default, so the build's catalogue is the 45 printed cards; with the test gate open it is 130.
    // Field Cards are in the catalogue and in no regional list, so they are never in this count.
    const covered = new Set(SPECIES_RECORDS.map((r) => r.id));
    const expected = CATALOGUE.filter((h) => covered.has(h.id)).length; // unclassified plants count in the total, not in a band
    expect(v.vm.total.total).toBe(expected);
    expect(ids(v).some((id) => !covered.has(id))).toBe(false);
    expect(v.vm.total.collected).toBe(0);
  });

  it('one region lists exactly the plants ESTABLISHED or OCCASIONAL there, never INSUFFICIENT or PENDING', () => {
    const v = exploreHabitats(none, sel('PC'));
    const shown = new Set(ids(v));
    for (const rec of SPECIES_RECORDS.filter((r) => r.set === 'printed')) {
      const s = statusIn(rec.id, 'PC')!;
      const eligible = s === 'ESTABLISHED' || s === 'OCCASIONAL';
      if (rec.habitats.length > 0) expect(shown.has(rec.id), `${rec.id} ${s}`).toBe(eligible);
    }
  });

  it('several regions are the deduplicated union: no double counting, and the total is not the sum of the habitats', () => {
    const a = exploreHabitats(none, sel('NE'));
    const b = exploreHabitats(none, sel('PC'));
    const both = exploreHabitats(none, sel('NE', 'PC'));
    const union = new Set([...ids(a), ...ids(b)]);
    expect(both.vm.total.total).toBe(union.size);
    expect(both.vm.total.total).toBeLessThan(a.vm.total.total + b.vm.total.total);
    const sumOfHabitats = both.vm.habitats.reduce((n, h) => n + h.count.total, 0);
    expect(sumOfHabitats).toBeGreaterThan(both.vm.total.total); // overlap exists, and the total ignores it
  });

  it('collected is the player\'s own cards, whatever the region, and never exceeds the total', () => {
    const v = exploreHabitats(everyPrinted, sel('SW'));
    expect(v.vm.total.collected).toBe(v.vm.total.total);
    for (const h of v.vm.habitats) expect(h.count.collected).toBe(h.count.total);
    // Changing the lens never changes what is held.
    const other = exploreHabitats(everyPrinted, sel('NF'));
    expect(other.vm.total.collected).toBe(other.vm.total.total);
  });

  it('the state filter narrows the list last, and Georgia keeps its survey plants', () => {
    const ga = exploreHabitats(none, setState(sel('SE', 'GC'), 'GA'));
    const wide = exploreHabitats(none, sel('SE', 'GC'));
    expect(ga.vm.total.total).toBeLessThanOrEqual(wide.vm.total.total);
    expect(ga.vm.total.total).toBeGreaterThan(25);
    expect(ga.vm.scope.label).toContain('Georgia');
  });

  it('a state with no list for a plant says nothing about absence: the scope reads as a record, not a ban', () => {
    const v = exploreHabitats(none, setState(EVERYWHERE, 'GA'));
    expect(v.vm.scope.mode).toBe('all');
    expect(v.vm.state).toBe('ready');
  });

  it('every selectable region yields a ready, non-empty view for the printed deck', () => {
    for (const code of ['NF', 'NE', 'AP', 'SE', 'GC', 'MW', 'GP', 'RM', 'SW', 'PC'] as const) {
      const v = exploreHabitats(none, sel(code));
      expect(v.vm.state, code).toBe('ready');
      expect(v.vm.total.total, code).toBeGreaterThan(30);
      expect(v.vm.habitats.map((h) => h.habitat)).toEqual([...HABITATS]);
    }
  });

  it('the objective is built from supply and moves with the collection, never past it', () => {
    const empty = exploreHabitats(none, sel('MW'));
    expect(empty.objective.started).toBe(0);
    expect(empty.objective.steps).toBeGreaterThan(0);
    expect(empty.objective.next).toMatch(/^Find your first \w+ plant recorded in /);
    const full = exploreHabitats(everyPrinted, sel('MW'));
    expect(full.objective.started).toBe(full.objective.steps);
    expect(full.objective.next).toBe('Everything listed here is in your collection.');
  });

  it('imports no reducer, progression module or store, and reads no location', () => {
    const src = readFileSync('src/lib/explore-habitats.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(src).not.toMatch(/herbdex-reducer|progression|-store'|geolocation|navigator\./);
  });
});
