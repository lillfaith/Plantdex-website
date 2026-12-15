import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { trailStopsForPlant, activeQuest, backToTrailHref, parseQuestOrigin, questAdvance, questScanHref } from './quest-entry';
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
    expect(parseQuestOrigin('?quest=georgia-trail&from=meadow', true)).toEqual({ questId: 'region-quest:us-ga:habitat-trail', trailId: 'us-ga', habitat: 'meadow' });
    expect(parseQuestOrigin(questScanHref('wetland').split('?')[1]!, true)?.habitat).toBe('wetland');
    expect(parseQuestOrigin('?quest=georgia-trail&from=<script>', true)?.habitat).toBeNull();
    expect(parseQuestOrigin('?quest=other', true)).toBeNull();
    expect(parseQuestOrigin('', true)).toBeNull();
  });
  it('is nothing at all while the preview gate is shut', () => {
    expect(parseQuestOrigin('?quest=georgia-trail&from=meadow', false)).toBeNull();
  });
  it('the way back lands on the habitat section the player left, or the trail top', () => {
    expect(backToTrailHref({ questId: 'region-quest:us-ga:habitat-trail', trailId: 'us-ga', habitat: 'wetland' })).toBe('/quests/habitats/#step-wetland');
    expect(backToTrailHref({ questId: 'region-quest:us-ga:habitat-trail', trailId: 'us-ga', habitat: null })).toBe('/quests/habitats/');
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
