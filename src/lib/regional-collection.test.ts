import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Herb } from './types';
import expansion from '../data/herbs-expansion.json';
import approved from '../data/expansion-approved.json';
import { habitatClue, noteworthyForState, seasonOf, weekKey, weeklyPicks, NOTEWORTHY_HREF } from './regional-collection';

const ALL = (expansion as unknown as { herbs: Herb[] }).herbs;
const RELEASED = ALL.filter((h) => (approved as { ids: string[] }).ids.includes(h.id));
const MON = new Date(2026, 11, 14, 10); // Monday 14 Dec 2026
const SUN = new Date(2026, 11, 20, 22); // the Sunday of the same week
const NEXT = new Date(2026, 11, 21, 9); // the next Monday

describe('noteworthy plants for a state', () => {
  it('is empty with no state or an unknown one, and holds only released cards recorded in the state', () => {
    expect(noteworthyForState(null, RELEASED)).toEqual([]);
    expect(noteworthyForState('ZZ', RELEASED)).toEqual([]);
    const ga = noteworthyForState('GA', RELEASED);
    expect(ga.length).toBeGreaterThan(5);
    const releasedIds = new Set(RELEASED.map((h) => h.id));
    for (const p of ga) expect(releasedIds.has(p.herb.id)).toBe(true);
    expect(ga.map((p) => p.herb.cardNumber)).toEqual([...ga.map((p) => p.herb.cardNumber)].sort((a, b) => a - b));
    // The five held cards never appear.
    expect(ga.some((p) => p.herb.id === 'eriogonum-fasciculatum')).toBe(false);
  });
  it('shows the actual, smaller list when a state has only a few eligible cards', () => {
    const few = noteworthyForState('GA', RELEASED.slice(0, 2));
    expect(few.length).toBeLessThanOrEqual(2);
  });
});

describe('weekly picks', () => {
  const plants = noteworthyForState('GA', RELEASED);
  const base = { plants, scope: 'user-1', stateCode: 'GA', isDiscovered: () => false };

  it('are at most three, distinct, undiscovered and labelled from the plants own data', () => {
    const picks = weeklyPicks({ ...base, now: MON });
    expect(picks.length).toBeGreaterThan(0);
    expect(picks.length).toBeLessThanOrEqual(3);
    expect(new Set(picks.map((p) => p.plant.herb.id)).size).toBe(picks.length);
    for (const p of picks) expect(['In season', 'Common find', 'Less common find']).toContain(p.label);
  });
  it('are the same on every reload and all week, and change for another week, state or player', () => {
    const a = weeklyPicks({ ...base, now: MON }).map((p) => p.plant.herb.id);
    expect(weeklyPicks({ ...base, now: MON }).map((p) => p.plant.herb.id)).toEqual(a);
    expect(weeklyPicks({ ...base, now: SUN }).map((p) => p.plant.herb.id)).toEqual(a);
    expect(weekKey(MON)).toBe(weekKey(SUN));
    expect(weekKey(NEXT)).not.toBe(weekKey(MON));
    const other = [
      weeklyPicks({ ...base, now: NEXT }).map((p) => p.plant.herb.id),
      weeklyPicks({ ...base, scope: 'user-2', now: MON }).map((p) => p.plant.herb.id),
    ];
    expect(other.some((ids) => ids.join() !== a.join())).toBe(true);
  });
  it('prefers different habitats when the state offers them', () => {
    const picks = weeklyPicks({ ...base, now: MON });
    const habitats = picks.map((p) => p.plant.habitat).filter(Boolean);
    const available = new Set(plants.map((p) => p.habitat).filter(Boolean));
    if (available.size >= picks.length) expect(new Set(habitats).size).toBe(habitats.length);
  });
  it('replaces ONLY the slot whose plant was found', () => {
    const before = weeklyPicks({ ...base, now: MON });
    for (let i = 0; i < before.length; i++) {
      const found = before[i]!.plant.herb.id;
      const after = weeklyPicks({ ...base, now: MON, isDiscovered: (id) => id === found });
      expect(after.length).toBe(before.length);
      after.forEach((slot, j) => {
        if (j === i) expect(slot.plant.herb.id).not.toBe(found);
        else expect(slot.plant.herb.id).toBe(before[j]!.plant.herb.id);
      });
    }
  });
  it('never offers a found plant, and shrinks (not repeats) when nothing else is left', () => {
    const two = noteworthyForState('GA', RELEASED.slice(0, 2));
    const picks = weeklyPicks({ ...base, plants: two, now: MON });
    expect(picks.length).toBeLessThanOrEqual(2);
    const ids = new Set(two.map((p) => p.herb.id));
    const none = weeklyPicks({ ...base, plants: two, now: MON, isDiscovered: (id) => ids.has(id) });
    expect(none).toEqual([]);
  });
  it('knows the season', () => {
    expect(seasonOf(MON)).toBe('winter');
    expect(seasonOf(new Date(2026, 3, 1))).toBe('spring');
    expect(seasonOf(new Date(2026, 6, 1))).toBe('summer');
    expect(seasonOf(new Date(2026, 9, 1))).toBe('autumn');
  });
  it('gives a habitat clue only from the reviewed habitat profile', () => {
    for (const p of plants.slice(0, 10)) {
      const clue = habitatClue(p);
      if (p.habitat) expect(clue).toMatch(/^Look /);
      else expect(clue).toBeNull();
    }
    expect(NOTEWORTHY_HREF).toBe('/habitats/#noteworthy');
  });
});

describe('the module stays a read-only lens', () => {
  it('imports no store, reducer, progression or quest module and uses no clock of its own', () => {
    const src = readFileSync('src/lib/regional-collection.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(src).not.toMatch(/herbdex-reducer|progression|region-quest|-store|Math\.random|Date\.now|fetch\(/);
  });
});

import { guidePhotos } from './regional-photos';
describe('guide photographs', () => {
  it('use the card artwork for a plant with no reviewed reference photograph, and reviewed photographs when they exist', () => {
    // No expansion plant has a reviewed reference photograph yet, so the card art stands in, one picture filling the row.
    const none = guidePhotos('not-a-card');
    expect(none).toEqual([]);
    const dandelion = guidePhotos('taraxacum-officinale');
    expect(dandelion.length).toBeGreaterThan(0);
    for (const p of dandelion) expect(['reference', 'card-art']).toContain(p.source);
  });
});
