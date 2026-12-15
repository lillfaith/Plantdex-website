/**
 * THE STATE A PLAYER IS BROWSING, shared by Field Quests and World -> Habitats.
 *
 * One selection, the existing `RegionSelection` store: a state code, plus the ecological regions that state lies in. The regions are an
 * internal detail the habitat view model needs, derived here from the state and never offered to the player. Picking a state only changes
 * what is SHOWN. It starts nothing, writes no discovery and touches no quest, which is why a trail has its own start record
 * (`trail-start.ts`) rather than reading this.
 */
import { EVERYWHERE, type RegionSelection } from './region-selection';
import { SPECIES_STATES, stateByCode, type SpeciesState } from './species-regions';
import { enabledStateTrail } from './state-trails';

/** Every state the species data covers, A to Z. */
export const SELECTABLE_STATES: readonly SpeciesState[] = [...SPECIES_STATES].sort((a, b) => a.name.localeCompare(b.name));

/** The selection for a state (or all states when null/unknown). Same shape the legacy Georgia migration produced. */
export function selectionForState(code: string | null | undefined): RegionSelection {
  const state = stateByCode(code);
  return state ? { regions: state.regions, state: state.code } : EVERYWHERE;
}

export function stateCodeOf(selection: RegionSelection): string | null {
  return selection.state && stateByCode(selection.state) ? selection.state : null;
}

export const ALL_STATES_LABEL = 'All states';

/** The chip's words: the state's name, or "All states". */
export function stateChipLabel(selection: RegionSelection): string {
  const state = stateByCode(selection.state);
  return state ? state.name : ALL_STATES_LABEL;
}

/** Trails that exist. A state appears here only when a real trail has been built for it. */
export const TRAIL_STATES: Readonly<Record<string, { trailId: string; name: string }>> = Object.freeze({
  GA: { trailId: 'us-ga', name: 'Georgia Habitat Trail' },
});

export function trailForState(code: string | null | undefined): { trailId: string; name: string } | null {
  if (code && TRAIL_STATES[code]) return TRAIL_STATES[code]!;
  const other = enabledStateTrail(code);
  return other ? { trailId: other.trailId, name: other.name } : null;
}
