/**
 * THE HABITAT TRAIL ON THE HABITATS TAB, as data. Pure; it reads the discoveries it is handed and writes nothing.
 *
 * It is the existing trail (`trailProgress`: one qualifying plant found in each of the five habitats, from the same discovery records everything else uses),
 * with ONE difference from the Field Quests page: it does not wait for a "Start" press. A habitat is explored once a qualifying plant is found, whether or not
 * anyone pressed Start, so existing players keep every bit of progress they already have and nothing is fabricated.
 *
 * It is NOT the Habitat Collection. That is the per-habitat "8 of 48 plants found" on the five cards below the map, from `exploreHabitats`: every eligible species
 * in a habitat, for the selected region. Two systems, two counts, one source of discoveries.
 *
 * A state without a trail has none (today only Georgia does). Choosing a state only changes what is shown.
 */
import { MAP_ORDER, type StopStatus } from './quest-entry';
import { trailProgress } from './region-quest';
import { stateByCode } from './species-regions';
import { trailForState } from './state-selection';

type Habitat = (typeof MAP_ORDER)[number];

export interface HabitatTrailView {
  name: string;
  done: number;
  total: number;
  /** The next habitat the trail recommends: the first not yet explored, in trail order. Null when every habitat is explored. */
  recommended: Habitat | null;
  stops: readonly { habitat: Habitat; label: string; status: StopStatus; ariaLabel: string }[];
}

const WORDS: Record<StopStatus, string> = { done: 'explored', current: 'next habitat to explore', open: 'not yet explored' };
const COMPLETED_WORDS: Record<StopStatus, string> = { done: 'completed, every plant found', current: 'next habitat to complete', open: 'not yet completed' };

/**
 * `completedHabitats`, when given, makes the view count COMPLETED habitats (every plant recorded for the habitat, in the player's region, found) instead of
 * EXPLORED ones (one plant found). The World tab passes it, so "3 of 5 habitats completed" agrees with the "12 of 12 plants found" on the habitat cards
 * beneath the map; without it the view keeps the one-plant-per-habitat trail rule that Home, Scan and the quest chip use.
 */
export function habitatTrailView(input: {
  stateCode: string | null | undefined;
  discoveries: Readonly<Record<string, unknown>>;
  completedHabitats?: readonly string[];
}): HabitatTrailView | null {
  const state = stateByCode(input.stateCode);
  const def = trailForState(state?.code);
  if (!def) return null;
  const progress = trailProgress(input.discoveries, def.trailId);
  if (!progress) return null;
  const byHabitat = new Map(progress.steps.map((step) => [step.habitat, step]));
  const completed = input.completedHabitats ? new Set(input.completedHabitats) : null;
  const isDone = (habitat: Habitat) => (completed ? completed.has(habitat) : byHabitat.get(habitat)!.done);
  const words = completed ? COMPLETED_WORDS : WORDS;
  const recommended = MAP_ORDER.find((habitat) => byHabitat.has(habitat) && !isDone(habitat)) ?? null;
  const stops = MAP_ORDER.filter((habitat) => byHabitat.has(habitat)).map((habitat) => {
    const step = byHabitat.get(habitat)!;
    const status: StopStatus = isDone(habitat) ? 'done' : habitat === recommended ? 'current' : 'open';
    return { habitat, label: step.label, status, ariaLabel: `${step.label}, ${words[status]}. Open its plants.` };
  });
  return { name: def.name, done: stops.filter((s) => s.status === 'done').length, total: stops.length, recommended, stops };
}
