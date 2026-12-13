/**
 * Small wording helpers for the Habitats browse screen. Pure.
 *
 * The compact region label is what the control near the top reads (Georgia, not the long list of ecoregions a state sits in); the
 * long names and the data explanation live inside the picker. The tile label states what the number counts, so it can never be read
 * as trail progress: "1 of 31 plants found" counts plants, "3 of 5 trail stops complete" counts the quest.
 */
import { regionNames, type RegionSelection } from './region-selection';
import { stateByCode } from './species-regions';

export function compactRegionLabel(selection: RegionSelection): string {
  const stateName = selection.state ? stateByCode(selection.state)?.name : null;
  if (stateName) return stateName;
  if (selection.regions.length === 0) return 'Everywhere';
  if (selection.regions.length === 1) return regionNames(selection)[0] ?? '1 region';
  return `${selection.regions.length} regions`;
}

export function plantsFoundLabel(found: number, total: number): string {
  return `${found} of ${total} ${total === 1 ? 'plant' : 'plants'} found`;
}

export function trailStopsLabel(done: number, total: number): string {
  return `${done} of ${total} trail stops complete`;
}
