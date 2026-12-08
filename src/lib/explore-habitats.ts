import { getCatalogueEntry } from './catalogue';
import { HABITAT_LABEL, type HabitatClass } from './habitat';
import { habitatsViewModel, type HabitatsViewModel } from './habitat-view-model';
import { selectionToPreference, selectionLabel, type RegionSelection } from './region-selection';
import {
  allCollectibleIds, ecoRegionById, habitatsOfSpecies, occurrenceForRegion, regionMembership, stateByCode, stateSpecies,
} from './species-regions';

/**
 * The Explore habitats view for a region selection: the five habitats, the plants recorded in the chosen regions for
 * each, and what the player holds of them.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * A LENS OVER DISCOVERIES. It reads `discoveries` and the generated regional dataset, writes nothing, awards nothing and
 * imports no reducer, progression module or store (`explore-habitats.test.ts` reads the source and fails if one appears).
 * COLLECTED is the player's own card, never derived from a region; the regional list only decides which plants are SHOWN.
 *
 * ONE CATALOGUE, COUNTED ONCE. The list for several regions is the union of each region's ESTABLISHED and OCCASIONAL
 * plants, deduplicated, so a plant recorded in two chosen regions is one tile and one count. The per-habitat figures
 * overlap (a plant in two habitats is in both); the total is the unique count and never the sum of the habitats. Plants
 * the build does not carry (the 85 draft cards while the activation gate is closed) are not in the catalogue and are not
 * listed or counted. The nine Field Cards are earned with XP, are in no regional list, and are in none of these totals.
 *
 * SELECTION GUIDES; IT NEVER BLOCKS. Nothing here is read by the scanner or by the discovery path, so a plant found
 * outside the chosen regions is recorded exactly as one found inside them, and a collected card or a completed quest never
 * changes because the lens moved. A record is a statement about a region or a state, not about where somebody stands.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export interface RegionObjective {
  /** Habitats of the five where this selection lists at least one plant recorded often. */
  readonly steps: number;
  /** Of those, the habitats where the player holds at least one such plant. */
  readonly started: number;
  /** The habitats still at nothing, in habitat order. */
  readonly open: readonly HabitatClass[];
  /** ONE sentence: what to do next. Null when there is nothing to find in this scope. */
  readonly next: string | null;
}

export interface ExploreView {
  readonly vm: HabitatsViewModel;
  readonly objective: RegionObjective;
  readonly label: string;
}

function nameOf(id: string): string {
  return ecoRegionById(id)?.name ?? stateByCode(id)?.name ?? id;
}

export function exploreHabitats(
  discoveries: Readonly<Record<string, unknown>>,
  selection: RegionSelection,
): ExploreView {
  const vm = habitatsViewModel({
    discoveries,
    enabled: true,
    preference: selectionToPreference(selection),
    membership: regionMembership(),
    stateId: selection.state,
    legacyRegionId: null,
    occurrence: occurrenceForRegion,
    stateSpecies,
    regionName: nameOf,
    cardLookup: getCatalogueEntry,
    habitatsFor: habitatsOfSpecies,
    everywhere: allCollectibleIds(),
  });
  const label = selectionLabel(selection);
  return { vm, objective: objectiveFor(vm, label), label };
}

/**
 * The objective is the existing Habitat Trail idea applied to a selection: a step is a habitat where the scope lists a
 * plant recorded often, and it is started once the player holds any such plant. Built from supply, never from a round
 * number, so it cannot ask for what the scope does not hold, and it pays nothing: finishing is a mark, not XP.
 */
export function objectiveFor(vm: HabitatsViewModel, label: string): RegionObjective {
  const stepSections = vm.habitats.filter((s) => s.tiles.some((t) => !t.recordedOccasionally));
  const started = stepSections.filter((s) => s.tiles.some((t) => !t.recordedOccasionally && t.status === 'collected'));
  const open = stepSections.filter((s) => !started.includes(s)).map((s) => s.habitat);
  let next: string | null = null;
  if (stepSections.length > 0) {
    const where = vm.scope.mode === 'all' ? '' : ` recorded in ${label}`;
    if (open.length > 0) next = `Find your first ${HABITAT_LABEL[open[0]!].toLowerCase()} plant${where}.`;
    else if (vm.total.collected < vm.total.total) next = `Every habitat is started. Find another plant${where}.`;
    else next = 'Everything listed here is in your collection.';
  }
  return { steps: stepSections.length, started: started.length, open, next };
}
