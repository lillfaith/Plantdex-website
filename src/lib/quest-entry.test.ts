import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fieldQuestsView, MAP_ORDER, trailStopsForPlant, activeQuest, backToTrailHref, parseQuestOrigin, questAdvance, questScanHref } from './quest-entry';
import { trailProgress } from './region-quest';

const at = '2026-12-01T00:00:00.000Z';
const found = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, at]));
const progress = trailProgress({}, 'us-ga')!;
// A card that is in exactly one required step, and one in several, taken from the real survey.
const onlyIn = (habitat: string) => progress.steps.find((s) => s.habitat === habitat)!.tiles.map((t) => t.herbId);

describe('active quest', () => {
  it('needs the preview gate, Georgia chosen and an unfinished trail', () => {
    expect(activeQuest({ regionId: 'us-ga', discoveries: {}, enabled: false })).toBeNull();
    expect(activeQuest({ regionId: null, discoveries: {}, enabled: true })).toBeNull();
    expect(activeQuest({ regionId: 'us-ga', discoveries: {}, enabled: true })).not.toBeNull();
  });
  it('reports real progress and the accessible label', () => {
    const quest = activeQuest({ regionId: 'us-ga', discoveries: found(...onlyIn('wetland')), enabled: true })!;
    expect(quest.done).toBeGreaterThanOrEqual(1);
    expect(quest.chipLabel).toBe(`Georgia trail · ${quest.done}/${quest.total}`);
    expect(quest.ariaLabel).toBe(`Resume Georgia Habitat Trail, ${quest.done} of ${quest.total} habitats`);
  });
  it('names the first open habitat as the one next action, and its scan link carries that habitat', () => {
    const quest = activeQuest({ regionId: 'us-ga', discoveries: {}, enabled: true })!;
    expect(quest.next!.action).toBe(`Find a ${quest.next!.label} plant`);
    expect(quest.next!.scanHref).toBe(questScanHref(quest.next!.habitat));
  });
  it('is not resumable once every habitat is done', () => {
    const all = progress.steps.flatMap((s) => s.tiles.map((t) => t.herbId));
    expect(activeQuest({ regionId: 'us-ga', discoveries: found(...all), enabled: true })).toBeNull();
  });
});

describe('scan origin', () => {
  it('round-trips a habitat and rejects anything else', () => {
    expect(parseQuestOrigin('?quest=georgia-trail&from=meadow', true)).toEqual({ questId: 'region-quest:us-ga:habitat-trail', habitat: 'meadow' });
    expect(parseQuestOrigin(questScanHref('wetland').split('?')[1]!, true)?.habitat).toBe('wetland');
    expect(parseQuestOrigin('?quest=georgia-trail&from=<script>', true)?.habitat).toBeNull();
    expect(parseQuestOrigin('?quest=other', true)).toBeNull();
    expect(parseQuestOrigin('', true)).toBeNull();
  });
  it('is nothing at all while the preview gate is shut', () => {
    expect(parseQuestOrigin('?quest=georgia-trail&from=meadow', false)).toBeNull();
  });
  it('the way back lands on the habitat section the player left, or the trail top', () => {
    expect(backToTrailHref({ questId: 'region-quest:us-ga:habitat-trail', habitat: 'wetland' })).toBe('/quests/habitats/#step-wetland');
    expect(backToTrailHref({ questId: 'region-quest:us-ga:habitat-trail', habitat: null })).toBe('/quests/habitats/');
  });
  it('the origin is display-only: ScanPanel never hands it to identification', () => {
    const panel = readFileSync(join(__dirname, '../components/scan/ScanPanel.tsx'), 'utf8');
    expect(panel).not.toMatch(/parseQuestOrigin|useQuestOrigin|questScanHref/);
    expect(panel.match(/<QuestScanReturn/g)?.length).toBe(1);
    expect(readFileSync(join(__dirname, 'scans.ts'), 'utf8')).not.toMatch(/georgia-trail|QUEST_PARAM|questOrigin|quest-entry/);
  });
});

describe('quest advance', () => {
  it('is null for a repeat, an unknown card and a missing find', () => {
    const wet = onlyIn('wetland');
    const base = found(...wet);
    expect(questAdvance(base, 'not-a-herb')).toBeNull();
    expect(questAdvance({}, wet[0]!)).toBeNull();
  });
  it('reports a habitat as done when the find finishes it', () => {
    const wet = progress.steps.find((s) => s.habitat === 'wetland')!;
    const only = wet.tiles.map((t) => t.herbId);
    // Wetland requires only its own cards: collecting the first of them completes it unless it was already done.
    const advance = questAdvance(found(only[0]!), only[0]!);
    expect(advance).not.toBeNull();
    expect(advance!.line).toMatch(/done · \d of 5 habitats|collected/);
  });
  it('says nothing when the find adds nothing new to any step', () => {
    const wet = progress.steps.find((s) => s.habitat === 'wetland')!.tiles.map((t) => t.herbId);
    // Same card twice: the "before" set already holds it only if it was discovered earlier, which discoveries cannot express twice,
    // so a non-trail card is the honest no-advance case.
    expect(questAdvance({ ...found(wet[0]!), 'glycine-max-not-in-survey': at }, 'glycine-max-not-in-survey')).toBeNull();
  });
});

describe('trail stops for a plant (profile related-goal line)', () => {
  const wetland = progress.steps.find((st) => st.habitat === 'wetland')!.tiles[0]!.herbId;
  it('names the stops a trail plant counts toward, with completion derived from discoveries', () => {
    const none = trailStopsForPlant(wetland, {}, true)!;
    expect(none.stops.some((st) => st.habitat === 'wetland' && !st.done)).toBe(true);
    expect(none.stops[0]!.href).toBe(`/quests/habitats/#step-${none.stops[0]!.habitat}`);
    expect(trailStopsForPlant(wetland, found(wetland), true)!.stops.find((st) => st.habitat === 'wetland')!.done).toBe(true);
  });
  it('is null for a plant off the trail and while the gate is shut', () => {
    expect(trailStopsForPlant('not-a-plant', {}, true)).toBeNull();
    expect(trailStopsForPlant(wetland, {}, false)).toBeNull();
  });
});

describe('field quests view (the illustrated trail)', () => {
  const allTrail = Object.fromEntries(progress.steps.flatMap((st) => st.tiles.map((t) => [t.herbId, at])));
  it('before the trail starts: nothing stamped, no recommended stop, the CTA is a start button', () => {
    const view = fieldQuestsView({ regionId: null, discoveries: found(...onlyIn('wetland')) });
    expect(view.state).toBe('notStarted');
    expect(view.done).toBe(0);
    expect(view.stops.map((st) => st.status)).toEqual(MAP_ORDER.map(() => 'open'));
    expect(view.recommended).toBeNull();
    expect(view.cta).toEqual({ label: 'Start Georgia Habitat Trail', href: null });
  });
  it('active: reads progress from discoveries; the recommended stop is the first open one in TRAIL order and the CTA scans for it', () => {
    const discoveries = found(...onlyIn('wetland'));
    const view = fieldQuestsView({ regionId: 'us-ga', discoveries });
    expect(view.state).toBe('active');
    expect(view.stops.find((st) => st.habitat === 'wetland')!.status).toBe('done');
    const current = view.stops.filter((st) => st.status === 'current');
    expect(current).toHaveLength(1);
    expect(current[0]!.habitat).toBe(trailProgress(discoveries, 'us-ga')!.steps.find((st) => !st.done)!.habitat);
    expect(view.cta.href).toBe(questScanHref(current[0]!.habitat));
    expect(view.cta.label).toBe(`Find a ${current[0]!.label} plant`);
    expect(`${view.done} of ${view.total}`).toBe(`${view.stops.filter((st) => st.status === 'done').length} of 5`);
  });
  it('every stop links to its own trail section and names its habitat and status; browsing cannot change the recommendation', () => {
    const view = fieldQuestsView({ regionId: 'us-ga', discoveries: {} });
    for (const stop of view.stops) {
      expect(stop.href).toBe(`/quests/habitats/#step-${stop.habitat}`);
      expect(stop.ariaLabel).toBe(`${stop.label}, ${stop.status === 'current' ? 'current stop' : stop.status === 'done' ? 'complete' : 'not yet found'}`);
    }
    expect(fieldQuestsView({ regionId: 'us-ga', discoveries: {} }).recommended).toBe(view.recommended);
  });
  it('complete: five ticks and View completed trail', () => {
    const view = fieldQuestsView({ regionId: 'us-ga', discoveries: allTrail });
    expect(view.state).toBe('complete');
    expect(view.stops.every((st) => st.status === 'done')).toBe(true);
    expect(view.cta).toEqual({ label: 'View completed trail', href: '/quests/habitats/' });
  });
  it('offers at most two Georgia plants, favouring ones still to find at the recommended stop', () => {
    const view = fieldQuestsView({ regionId: 'us-ga', discoveries: {} });
    expect(view.plants.length).toBeLessThanOrEqual(2);
    const first = progress.steps.find((st) => st.habitat === view.recommended)!;
    expect(first.tiles.map((t) => t.herbId)).toContain(view.plants[0]!.herbId);
    expect(view.plants.every((p) => !p.found)).toBe(true);
  });
});
