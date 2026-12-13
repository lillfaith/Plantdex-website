import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gardenNextStep } from './garden-next-step';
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
    expect(src).toContain("nextAction ?? { href: '/habitats/', label: 'Explore habitats' }");
    expect(src).toContain('`Find ${nextHerb.commonName} again`');
    expect(src).toContain('`Learn ${nextHerb.commonName}`');
  });
});

describe('mastered plants glow in their bed', () => {
  it('marks only mastered plants, with a static lavender glow', () => {
    const src = readFileSync('src/components/garden/GardenView.tsx', 'utf8');
    const css = readFileSync('src/components/garden/garden-sky.css', 'utf8');
    expect(src).toContain("data-mastered={stage === 'flowering' ? 'true' : undefined}");
    expect(css).toMatch(/\[data-mastered='true'\] \{ filter: drop-shadow/);
    expect(css.slice(css.indexOf("[data-mastered='true']"), css.indexOf("[data-mastered='true']") + 220)).not.toMatch(/animation/);
  });
});
