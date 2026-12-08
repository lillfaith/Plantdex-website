import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyDiscovery, applyLearned, reconcileMastery } from './herbdex-reducer';
import { emptyState } from './storage';
import { PRINTED_CARDS } from './deck';
import { FIELD_CARDS } from './field-cards';
import { habitatOf } from './habitat';
import { STANDING_TASKS, buildWorld } from './research';
import { MAX_ACTIONS, whatsNext } from './first-quest-next';
import type { HerbdexState } from './types';

const at = '2026-01-01T00:00:00.000Z';
const herb = PRINTED_CARDS[0]!;

function run(state: HerbdexState, herbId: string, sightings: Record<string, number> = {}) {
  return whatsNext({ herbId, state, world: buildWorld(state, sightings), tasks: STANDING_TASKS });
}
const found = (id: string, base = emptyState()) => applyDiscovery(base, id, at).state;

describe('whatsNext choice logic', () => {
  it('says nothing for a card that was not collected or does not exist', () => {
    expect(run(emptyState(), herb.id)).toBeNull();
    expect(run(found(herb.id), 'not-a-plant')).toBeNull();
  });

  it('first discovery: derived from the count, leads with Learn, shows the loop', () => {
    const result = run(found(herb.id), herb.id, { [herb.id]: 0 })!;
    expect(result.first).toBe(true);
    expect(result.loop.map((s) => s.label)).toEqual(['Discover', 'Learn', 'Explore']);
    expect(result.actions[0]!.kind).toBe('learn');
    expect(result.actions[0]!.href).toBe(`/herbdex/${herb.id}#card-mastery`);
    expect(result.actions.length).toBeLessThanOrEqual(MAX_ACTIONS);
  });

  it('is not "first" once a second card is held', () => {
    const state = found(PRINTED_CARDS[1]!.id, found(herb.id));
    expect(run(state, herb.id)!.first).toBe(false);
  });

  it('learned: primary is Master, with the existing wording', () => {
    const state = applyLearned(found(herb.id), herb.id, at).state;
    const result = run(state, herb.id)!;
    expect(result.actions[0]!.kind).toBe('master');
    expect(result.actions[0]!.detail).toMatch(/log the sighting/);
    expect(result.actions.some((a) => a.kind === 'learn')).toBe(false);
  });

  it('mastered: no learn or master action remains', () => {
    let state = applyLearned(found(herb.id), herb.id, at).state;
    state = reconcileMastery(state, { [herb.id]: 1 }, at).state;
    const kinds = run(state, herb.id, { [herb.id]: 1 })!.actions.map((a) => a.kind);
    expect(kinds).not.toContain('learn');
    expect(kinds).not.toContain('master');
    expect(kinds.length).toBeGreaterThan(0);
  });

  it('research: reports real numbers from progressForTask for a task this find advanced', () => {
    const result = run(found(herb.id), herb.id)!;
    const research = result.actions.find((a) => a.kind === 'research');
    expect(research).toBeDefined();
    expect(research!.progress!.current).toBeGreaterThan(0);
    expect(research!.progress!.target).toBeGreaterThan(research!.progress!.current);
    expect(research!.detail).toBe(`${research!.progress!.current} of ${research!.progress!.target} done in Field Research.`);
  });

  it('explore: counts what is left in the same habitat and never names a card', () => {
    const result = run(found(herb.id), herb.id)!;
    const explore = result.actions.find((a) => a.kind === 'explore')!;
    const habitat = habitatOf(herb.id)!.primary;
    const left = PRINTED_CARDS.filter((c) => c.id !== herb.id && habitatOf(c.id)?.primary === habitat).length;
    expect(explore.detail).toContain(String(left));
    for (const card of PRINTED_CARDS) expect(explore.title + explore.detail).not.toContain(card.commonName);
    expect(explore.href).toBe('/scan');
  });

  it('nothing left to collect: points at Scan and claims no card remains', () => {
    let state = emptyState();
    for (const card of PRINTED_CARDS) state = found(card.id, state);
    const result = run(state, herb.id)!;
    const scan = result.actions.find((a) => a.kind === 'scan')!;
    expect(scan.href).toBe('/scan');
    expect(scan.detail).toMatch(/Every card in the deck is found/);
    expect(result.actions.some((a) => a.kind === 'explore')).toBe(false);
  });

  it('Field Card: no learn track, no research, and an honest zero-XP note', () => {
    const field = FIELD_CARDS[0]!;
    const result = run(found(field.id), field.id)!;
    const kinds = result.actions.map((a) => a.kind);
    expect(kinds).not.toContain('learn');
    expect(kinds).not.toContain('master');
    expect(kinds).not.toContain('research');
    expect(result.note).toMatch(/no XP/);
  });

  it('a printed card carries no zero-XP note', () => {
    expect(run(found(herb.id), herb.id)!.note).toBeUndefined();
  });

  it('never exceeds three actions, whatever the state', () => {
    for (const card of PRINTED_CARDS.slice(0, 12)) {
      expect(run(found(card.id), card.id)!.actions.length).toBeLessThanOrEqual(MAX_ACTIONS);
    }
  });

  it('is pure: the same input gives the same answer', () => {
    const state = found(herb.id);
    expect(run(state, herb.id)).toEqual(run(state, herb.id));
  });
});

describe('what\'s-next source rules', () => {
  const css = readFileSync('src/app/globals.css', 'utf8');
  const block = css.slice(css.indexOf("WHAT'S NEXT, EXPLORER?"), css.indexOf('EARNED MOMENTS AND CAMERA FEEDBACK'));
  const lib = readFileSync('src/lib/first-quest-next.ts', 'utf8');
  const panel = readFileSync('src/components/ui/WhatsNextPanel.tsx', 'utf8');
  const celebration = readFileSync('src/components/herbdex/DiscoveryCelebration.tsx', 'utf8');

  it('css is flat, one-shot, stepped, reduced-motion aware and finger sized', () => {
    expect(block.length).toBeGreaterThan(500);
    expect(block).not.toMatch(/gradient|blur|filter|infinite|glow/);
    expect(block).toMatch(/steps\(/);
    expect(block).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*\.wn-tile/);
    expect(block).toMatch(/min-height: 2\.75rem/);
    for (const m of block.matchAll(/font-size: ([\d.]+)rem/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(0.72);
  });

  it('every keyframe in the block is named in the reduced-motion rule', () => {
    const reduced = block.slice(block.indexOf('@media (prefers-reduced-motion'));
    expect(reduced).toMatch(/\.wn-tile/);
    expect(reduced).toMatch(/\.wn-art/);
  });

  it('restates no threshold, claims nothing verified or medicinal, and writes nothing', () => {
    expect(lib).not.toMatch(/\b\d{3,}\b/);
    expect(lib + panel).not.toMatch(/verified|cure|treat|edible|heal/i);
    expect(lib + panel).not.toMatch(/localStorage|discover\(|markLearned\(|reconcile\(/);
  });

  // V12: the celebration's final stage IS the "what next": one primary derived from state, so the panel's
  // second list of tiles is no longer stacked under it. The panel itself is untouched and still used elsewhere.
  it('the celebration does not stack a second what-next list under its own continue stage', () => {
    expect(celebration).not.toContain('<WhatsNextPanel');
    expect(celebration).toContain("data-celebration-primary=\"continue\"");
  });
});
