import { EMPTY_PREFERENCE, addExtra, setHome, type RegionPreference } from './region-preference';
import {
  ECO_REGIONS, ECO_REGION_CODES, isKnownRegionId, regionId, stateByCode, statesForRegions,
  type EcoRegionCode,
} from './species-regions';

/**
 * What a player has chosen to see in Explore: any number of the ten regions, optionally one state, or Everywhere.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * A CHOICE, NEVER A READING. No location permission, no detection, no coordinate: the value is a list of region
 * codes and one state code, and `parseSelection` REBUILDS it from validated parts, so a stored blob carrying any other
 * key cannot smuggle one back. Nothing here can refuse a discovery, change a collected card or revisit a completed
 * quest: it is a lens over what is SHOWN, and the scanner never reads it.
 *
 * EVERYWHERE IS A STATE OF ITS OWN, NOT THE ABSENCE OF ONE. A device that has never chosen has no stored selection at
 * all (and may migrate the legacy Georgia choice); a player who chose Everywhere has one with no regions. The two
 * differ, otherwise "Everywhere" would silently turn back into Georgia the next time the legacy key was read.
 *
 * THE STATE FILTER IS APPLIED LAST AND IS NEVER A REGION. Georgia is a state. It narrows the plants shown to those with
 * a record in it; it does not choose a region, and it is dropped when the regions change to ones the state does not
 * lie in, so the two can never describe an empty intersection by accident.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export interface RegionSelection {
  /** Region codes in the order they were chosen. Empty means Everywhere. */
  readonly regions: readonly EcoRegionCode[];
  /** A state code from the dataset, or null. */
  readonly state: string | null;
}

export const EVERYWHERE: RegionSelection = Object.freeze({ regions: Object.freeze([]) as readonly EcoRegionCode[], state: null });

const isCode = (v: unknown): v is EcoRegionCode => typeof v === 'string' && (ECO_REGION_CODES as readonly string[]).includes(v);

/** Rebuild from validated parts. Anything unrecognised loses only the offending entry; garbage is `null` (never chosen). */
export function parseSelection(raw: unknown): RegionSelection | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.regions)) return null;
  const regions: EcoRegionCode[] = [];
  for (const c of r.regions) if (isCode(c) && !regions.includes(c)) regions.push(c);
  const state = typeof r.state === 'string' && stateByCode(r.state) ? r.state : null;
  return { regions, state };
}

/** The only shape ever written: codes and a state code. */
export function serializeSelection(sel: RegionSelection): string {
  return JSON.stringify({ regions: sel.regions, state: sel.state });
}

export function isEverywhere(sel: RegionSelection): boolean {
  return sel.regions.length === 0 && sel.state === null;
}

/** Keep the state only while it still lies in a chosen region (or no region is chosen). */
function reconcileState(regions: readonly EcoRegionCode[], state: string | null): string | null {
  if (state === null || regions.length === 0) return state;
  return statesForRegions(regions).some((s) => s.code === state) ? state : null;
}

/** Add or remove one region. Same object back when the code is not a region. */
export function toggleRegion(sel: RegionSelection, code: EcoRegionCode): RegionSelection {
  if (!isCode(code)) return sel;
  const regions = sel.regions.includes(code) ? sel.regions.filter((c) => c !== code) : [...sel.regions, code];
  return { regions, state: reconcileState(regions, sel.state) };
}

export function setState(sel: RegionSelection, state: string | null): RegionSelection {
  const next = state !== null && stateByCode(state) ? state : null;
  return next === sel.state ? sel : { regions: sel.regions, state: next };
}

export function chooseEverywhere(sel: RegionSelection): RegionSelection {
  return isEverywhere(sel) ? sel : EVERYWHERE;
}

/**
 * MIGRATION. Until now the only regional choice was the legacy single id (`us-ga`) read by `/quests` and by Explore.
 * Georgia becomes the regions most of its land lies in plus the state filter, which keeps the plants it showed
 * (the Georgia survey is the state list) and leaves the legacy key untouched for the screens still reading it.
 * Any other legacy value is not migrated: it names no region.
 */
export function migrateLegacyRegion(legacyId: string | null | undefined): RegionSelection | null {
  if (legacyId !== 'us-ga') return null;
  const ga = stateByCode('GA');
  return ga ? { regions: ga.regions, state: 'GA' } : null;
}

/** The existing multi-region preference shape (home first), which `habitatsViewModel` and `region-collection` read. */
export function selectionToPreference(sel: RegionSelection): RegionPreference {
  let pref = EMPTY_PREFERENCE;
  sel.regions.forEach((code, i) => {
    const id = regionId(code);
    pref = i === 0 ? setHome(pref, id, 'manual', isKnownRegionId) : addExtra(pref, id, isKnownRegionId);
  });
  return pref;
}

export function regionNames(sel: RegionSelection): string[] {
  return sel.regions.map((c) => ECO_REGIONS.find((r) => r.code === c)?.name ?? c);
}

/** A short label for the selector button: Everywhere, one or two names, or a count. */
export function selectionLabel(sel: RegionSelection): string {
  const stateName = sel.state ? stateByCode(sel.state)?.name : null;
  const base =
    sel.regions.length === 0 ? 'Everywhere' : sel.regions.length <= 2 ? regionNames(sel).join(' + ') : `${sel.regions.length} regions`;
  return stateName ? `${base}, ${stateName}` : base;
}

/** The scope as it reads inside a sentence: one name, or "your selected regions" once there are two or more. */
export function selectionPhrase(sel: RegionSelection): string {
  const stateName = sel.state ? stateByCode(sel.state)?.name : null;
  // A chosen state is the whole scope in words: the ecological regions it lies in are stored with it but are never shown to the player.
  if (stateName) return stateName;
  return sel.regions.length === 0 ? '' : sel.regions.length === 1 ? (regionNames(sel)[0] ?? '') : 'your selected regions';
}
