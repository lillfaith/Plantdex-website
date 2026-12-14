import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gardenNextStep, suggestNextPlant } from './garden-next-step';
import { printedCardsInDeckOrder, isPrintedCardId } from './deck';
import type { HerbdexState } from './types';
import type { GardenEntry } from './garden';

const e = (herbId: string, stage: GardenEntry['stage']): GardenEntry => ({ herbId, stage });
const A = 'taraxacum-officinale';
const B = 'rumex-obtusifolius';
const C = 'solidago-canadensis';
const D = 'ambrosia-artemisiifolia';

describe('the next step from a mastered plant', () => {
  it('prefers a learned plant for a repeat find over a discovered plant to learn', () => {
    expect(gardenNextStep([e(A, 'flowering'), e(B, 'sprout'), e(C, 'growing')], A)).toEqual({ kind: 'find', herbId: C });
  });
  it('falls back to a discovered plant ready to learn', () => {
    expect(gardenNextStep([e(A, 'flowering'), e(B, 'sprout'), e(C, 'sprout')], A)).toEqual({ kind: 'learn', herbId: B });
  });
  it('is null when no companion can advance, so the habitats button stays', () => {
    expect(gardenNextStep([e(A, 'flowering'), e(B, 'flowering')], A)).toBeNull();
    expect(gardenNextStep([e(A, 'flowering')], A)).toBeNull();
  });
  it('ties break by garden order, and never recommends the plant itself', () => {
    expect(gardenNextStep([e(A, 'growing'), e(B, 'growing'), e(C, 'growing')], A)).toEqual({ kind: 'find', herbId: B });
    expect(gardenNextStep([e(D, 'growing'), e(C, 'growing')], null)).toEqual({ kind: 'find', herbId: D });
  });
  it('refreshes with progress: the same garden one step later gives a different answer', () => {
    const before = [e(A, 'flowering'), e(B, 'growing'), e(C, 'sprout')];
    const after = [e(A, 'flowering'), e(B, 'flowering'), e(C, 'sprout')];
    expect(gardenNextStep(before, A)).toEqual({ kind: 'find', herbId: B });
    expect(gardenNextStep(after, A)).toEqual({ kind: 'learn', herbId: C });
  });
  it('never recommends a plant outside the printed-deck mastery scope', () => {
    expect(gardenNextStep([e(A, 'flowering'), e('not-a-card', 'growing')], A)).toBeNull();
  });
});

describe('the Garden wires it in for a mastered selection only', () => {
  const src = readFileSync('src/components/garden/GardenView.tsx', 'utf8');
  it('uses the recommendation, with the habitats as the fallback', () => {
    expect(src).toContain("selectedEntry?.stage === 'flowering' ? gardenNextStep(garden, selectedEntry.herbId) : null");
    expect(src).toContain("selectedEntry?.stage === 'flowering' ? suggestNextPlant(state, selectedEntry.herbId");
    expect(src).toContain("nextAction ?? { href: '/habitats/', label: 'Explore habitats' }");
    expect(src).toContain('`Find ${nextHerb.commonName} again`');
    expect(src).toContain('`Learn ${nextHerb.commonName}`');
  });
});

describe('the plant suggested after mastery', () => {
  const deck = printedCardsInDeckOrder();
  const day = '2026-01-01T00:00:00.000Z';
  const stateWith = (m: string[], l: string[] = [], d: string[] = []): HerbdexState => ({
    discoveries: Object.fromEntries([...d, ...l, ...m].map((id) => [id, day])),
    learned: Object.fromEntries([...l, ...m].map((id) => [id, day])),
    mastered: Object.fromEntries(m.map((id) => [id, day])),
    research: {},
    achievements: {},
  } as unknown as HerbdexState);

  it('is the lowest card number the player has not found, and exists in the printed deck', () => {
    const s = suggestNextPlant(stateWith([deck[0]!.id]), deck[0]!.id);
    expect(s).toMatchObject({ herbId: deck[1]!.id, kind: 'discover', href: `/herbdex/${deck[1]!.id}` });
    expect(isPrintedCardId(s!.herbId)).toBe(true);
  });
  it('is deterministic and reads no clock or random draw', () => {
    const st = stateWith([deck[0]!.id]);
    expect(suggestNextPlant(st, deck[0]!.id)).toEqual(suggestNextPlant(st, deck[0]!.id));
    const src = readFileSync('src/lib/garden-next-step.ts', 'utf8');
    expect(src).not.toMatch(/Math\.random|Date\.now|new Date/);
  });
  it('offers a discovered-but-not-learned card, and never a learned, mastered or excluded one', () => {
    const [a, b, c, d] = deck;
    const st = stateWith([a!.id], [b!.id], [c!.id]);
    expect(suggestNextPlant(st, a!.id)).toMatchObject({ herbId: c!.id, kind: 'learn' });
    expect(suggestNextPlant(st, a!.id, [c!.id])).toMatchObject({ herbId: d!.id, kind: 'discover' });
    for (const id of [a!.id, b!.id]) expect(suggestNextPlant(st, a!.id)?.herbId).not.toBe(id);
  });
  it('is null once every other card is learned or mastered', () => {
    const ids = deck.map((h) => h.id);
    expect(suggestNextPlant(stateWith(ids), ids[0]!)).toBeNull();
  });
});
