import { describe, expect, it } from 'vitest';
import { fieldQuestsView } from './field-quests-view';
import { questScanHref } from './quest-entry';
import { trailProgress } from './region-quest';
import { selectionForState, stateChipLabel, trailForState, SELECTABLE_STATES } from './state-selection';
import { startedTrails, withStarted, parseStarted } from './trail-start';
import { stateByCode } from './species-regions';

const at = '2026-12-01T00:00:00.000Z';
const found = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, at]));
const progress = trailProgress({}, 'us-ga')!;
const onlyIn = (habitat: string) => progress.steps.find((s) => s.habitat === habitat)!.tiles.map((t) => t.herbId);
const allTrail = Object.fromEntries(progress.steps.flatMap((st) => st.tiles.map((t) => [t.herbId, at])));

describe('field quests view: one state selection, an explicit trail start', () => {
  it('browsing Georgia WITHOUT starting shows the trail at zero with a Start button, whatever has been found', () => {
    const view = fieldQuestsView({ stateCode: 'GA', started: [], discoveries: found(...onlyIn('wetland')) });
    expect(view.trail!.state).toBe('notStarted');
    expect(view.trail!.done).toBe(0);
    expect(view.trail!.stops.every((st) => st.status === 'open')).toBe(true);
    expect(view.trail!.recommended).toBeNull();
    expect(view.trail!.cta).toEqual({ label: 'Start Georgia Habitat Trail', href: null });
  });
  it('active: progress is derived from discoveries; the recommended stop is the first open one and the CTA scans for it', () => {
    const discoveries = found(...onlyIn('wetland'));
    const view = fieldQuestsView({ stateCode: 'GA', started: ['us-ga'], discoveries });
    const trail = view.trail!;
    expect(trail.state).toBe('active');
    expect(trail.stops.find((st) => st.habitat === 'wetland')!.status).toBe('done');
    const current = trail.stops.filter((st) => st.status === 'current');
    expect(current).toHaveLength(1);
    expect(current[0]!.habitat).toBe(trailProgress(discoveries, 'us-ga')!.steps.find((st) => !st.done)!.habitat);
    expect(trail.cta.href).toBe(questScanHref(current[0]!.habitat));
    expect(trail.cta.label).toBe(`Find a ${current[0]!.label} plant`);
  });
  it('stops link to their own trail section with a name carrying habitat and status; the recommendation does not depend on anything browsed', () => {
    const a = fieldQuestsView({ stateCode: 'GA', started: ['us-ga'], discoveries: {} });
    for (const stop of a.trail!.stops) {
      expect(stop.href).toBe(`/quests/habitats/#step-${stop.habitat}`);
      expect(stop.ariaLabel).toBe(`${stop.label}, ${stop.status === 'current' ? 'current stop' : stop.status === 'done' ? 'complete' : 'not yet found'}`);
    }
  });
  it('complete: five ticks and View completed trail', () => {
    const view = fieldQuestsView({ stateCode: 'GA', started: ['us-ga'], discoveries: allTrail });
    expect(view.trail!.state).toBe('complete');
    expect(view.trail!.stops.every((st) => st.status === 'done')).toBe(true);
    expect(view.trail!.cta).toEqual({ label: 'View completed trail', href: '/quests/habitats/' });
  });
  it('trail availability exists only for a state that has a trail', () => {
    expect(trailForState('GA')).not.toBeNull();
    for (const state of SELECTABLE_STATES.filter((s) => s.code !== 'GA')) expect(trailForState(state.code)).toBeNull();
    expect(fieldQuestsView({ stateCode: 'AL', started: [], discoveries: {} }).trail).toBeNull();
    expect(fieldQuestsView({ stateCode: null, started: [], discoveries: {} }).trail).toBeNull();
  });
  it('changing state never loses or ends a trail already started: it is offered as a way back from a state without one', () => {
    const discoveries = found(...onlyIn('wetland'));
    const away = fieldQuestsView({ stateCode: 'AL', started: ['us-ga'], discoveries });
    expect(away.trail).toBeNull();
    expect(away.resume!.done).toBeGreaterThanOrEqual(1);
    const back = fieldQuestsView({ stateCode: 'GA', started: ['us-ga'], discoveries });
    expect(back.trail!.done).toBe(away.resume!.done);
    expect(fieldQuestsView({ stateCode: 'AL', started: [], discoveries }).resume).toBeNull();
  });
  it('plants are the browsed state\'s own confirmed records, at most two, unfound first, and named for that state', () => {
    for (const code of ['GA', 'AL', 'CA']) {
      const view = fieldQuestsView({ stateCode: code, started: [], discoveries: {} });
      const state = stateByCode(code)!;
      expect(view.stateName).toBe(state.name);
      expect(view.plants.length).toBeGreaterThan(0);
      expect(view.plants.length).toBeLessThanOrEqual(2);
      for (const plant of view.plants) expect(state.confirmed).toContain(plant.herbId);
    }
    expect(fieldQuestsView({ stateCode: null, started: [], discoveries: {} }).plants).toEqual([]);
  });
  it('favours the recommended stop\'s plants while a Georgia trail is under way', () => {
    const view = fieldQuestsView({ stateCode: 'GA', started: ['us-ga'], discoveries: {} });
    const stop = progress.steps.find((st) => st.habitat === view.trail!.recommended)!;
    expect(stop.tiles.map((t) => t.herbId)).toContain(view.plants[0]!.herbId);
  });
});

describe('state selection and trail start records', () => {
  it('a state selection carries its internal regions and is the same shape the migration wrote', () => {
    const sel = selectionForState('GA');
    expect(sel.state).toBe('GA');
    expect(sel.regions).toEqual(stateByCode('GA')!.regions);
    expect(stateChipLabel(sel)).toBe('Georgia');
    expect(stateChipLabel(selectionForState(null))).toBe('All states');
    expect(selectionForState('ZZ')).toEqual(selectionForState(null));
  });
  it('a trail counts as started from its own record, or from the legacy Georgia choice, never from browsing', () => {
    expect(startedTrails(null, null)).toEqual([]);
    expect(startedTrails(null, 'us-ga')).toEqual(['us-ga']);
    expect(startedTrails(withStarted(null, 'us-ga'), null)).toEqual(['us-ga']);
    expect(parseStarted('not json')).toEqual([]);
    expect(parseStarted(JSON.stringify(['us-ga', 'xx', 3]))).toEqual(['us-ga']);
    expect(withStarted(null, 'us-xx')).toBe('[]');
  });
});
