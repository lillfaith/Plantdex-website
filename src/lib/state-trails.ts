/**
 * STATE HABITAT TRAILS, derived and never stored.
 *
 * One definition per state, computed from two canonical inputs and nothing else:
 *   1. the state's CONFIRMED species list (`species-states.json`: occasional / likely / unknown are out), and
 *   2. each card's habitat memberships (`species-regions.json`, via `habitatsOfSpecies`), limited to ACTIVE cards (printed deck + approved expansion; held cards and the
 *      digital Field Cards are out).
 * A stop is one of the five habitats; it lists every confirmed active card whose memberships include that habitat. One collected card
 * completes a stop, a card may fill several stops, and unique cards are counted once. This measures collection coverage, not travel and
 * not local availability: a state record plus a general habitat is two separate facts and the trail claims neither a sighting nor a location.
 *
 * GEORGIA is the exception on purpose: it keeps its original definition (`region-quest.ts`, the Georgia survey over the first 45 cards) and
 * its stored progress, and is never widened silently. This module only describes the OTHER states. A state whose data cannot support five
 * stops of at least two distinct cards each is DISABLED, and says why (`problems`), rather than shipping a trail that cannot be finished.
 *
 * Gated by `NEXT_PUBLIC_STATE_TRAILS` (`on`/`preview`). The OWNER APPROVED the 47 data-backed trails on 2026-12-15, so the release flag file sets it. Alaska and Hawaii stay disabled (no confirmed data).
 */
import { HABITATS, HABITAT_LABEL, type HabitatClass } from './habitat';
import { PRINTED_CARDS } from './deck';
import { EXPANSION_CARDS } from './expansion';
import { habitatsOfSpecies, SPECIES_STATES, stateByCode } from './species-regions';

export const MIN_CARDS_PER_STOP = 2;
/** Trail order, as the reference package lists it. The map draws its own order; this is the data order. */
export const TRAIL_HABITATS: readonly HabitatClass[] = ['woodland', 'meadow', 'wetland', 'wayside', 'garden'];

export function stateTrailsPreviewEnabled(value: string | undefined = process.env.NEXT_PUBLIC_STATE_TRAILS): boolean {
  // `on` ships them (owner approved the 47 trails, 2026-12-15); `preview` is the same switch for TEST bundles. Anything else is off.
  return value === 'on' || value === 'preview';
}

export interface StateTrailStop {
  order: number;
  habitat: HabitatClass;
  label: string;
  herbIds: readonly string[];
}

export interface StateTrailDefinition {
  code: string;
  stateName: string;
  /** `us-xx`, the stable trail id (Georgia keeps `us-ga`). */
  trailId: string;
  /** `region-quest:us-xx:habitat-trail`. */
  questId: string;
  /** "[State] Habitat Trail", resolved from the state, never hard-coded. */
  name: string;
  basis: 'confirmed state records';
  enabled: boolean;
  /** Why a state is disabled; empty when enabled. */
  problems: readonly string[];
  stops: readonly StateTrailStop[];
}

export const GEORGIA_CODE = 'GA';
/** DC is browsable but out of scope for trails (the scope is the 50 states). */
const OUT_OF_SCOPE = new Set(['DC']);
/** States the product names that the species data does not yet cover. They stay disabled and are reported, never guessed. */
export const MISSING_STATE_DATA: readonly { code: string; name: string }[] = [
  { code: 'AK', name: 'Alaska' },
  { code: 'HI', name: 'Hawaii' },
];

export function trailIdFor(code: string): string {
  return `us-${code.toLowerCase()}`;
}
export function questIdFor(code: string): string {
  return `region-quest:${trailIdFor(code)}:habitat-trail`;
}
export function trailNameFor(stateName: string): string {
  return `${stateName} Habitat Trail`;
}

/** The one shared eligibility rule: which cards a trail may name. */
export function activeCardIds(): ReadonlySet<string> {
  return new Set([...PRINTED_CARDS, ...EXPANSION_CARDS].map((card) => card.id));
}

export function buildStateTrail(code: string, active: ReadonlySet<string> = activeCardIds()): StateTrailDefinition | null {
  const state = stateByCode(code);
  if (!state || OUT_OF_SCOPE.has(state.code)) return null;
  const confirmed = state.confirmed.filter((id) => active.has(id));
  const stops: StateTrailStop[] = TRAIL_HABITATS.map((habitat, index) => ({
    order: index + 1,
    habitat,
    label: HABITAT_LABEL[habitat],
    herbIds: [...new Set(confirmed.filter((id) => habitatsOfSpecies(id).includes(habitat)))],
  }));
  const problems: string[] = [];
  for (const stop of stops) {
    if (stop.herbIds.length < MIN_CARDS_PER_STOP) {
      problems.push(`${stop.label}: ${stop.herbIds.length} confirmed active card(s), needs ${MIN_CARDS_PER_STOP}`);
    }
  }
  return {
    code: state.code,
    stateName: state.name,
    trailId: trailIdFor(state.code),
    questId: questIdFor(state.code),
    name: trailNameFor(state.name),
    basis: 'confirmed state records',
    enabled: problems.length === 0,
    problems,
    stops,
  };
}

let cache: ReadonlyMap<string, StateTrailDefinition> | null = null;

/** Every non-Georgia state trail, keyed by state code. Memoised: the inputs are static. */
export function stateTrails(): ReadonlyMap<string, StateTrailDefinition> {
  if (!cache) {
    const map = new Map<string, StateTrailDefinition>();
    for (const state of SPECIES_STATES) {
      if (state.code === GEORGIA_CODE) continue;
      const trail = buildStateTrail(state.code);
      if (trail) map.set(state.code, trail);
    }
    cache = map;
  }
  return cache;
}

/** An ENABLED trail for a state other than Georgia, or null. */
export function enabledStateTrail(code: string | null | undefined): StateTrailDefinition | null {
  if (!code || code === GEORGIA_CODE || !stateTrailsPreviewEnabled()) return null;
  const trail = stateTrails().get(code);
  return trail?.enabled ? trail : null;
}

/** Trail id (`us-xx`) -> state code, for trails that exist (Georgia always; the rest only while the preview is on). */
export function stateCodeForTrailId(trailId: string | null | undefined): string | null {
  if (!trailId) return null;
  if (trailId === trailIdFor(GEORGIA_CODE)) return GEORGIA_CODE;
  for (const trail of stateTrails().values()) if (trail.trailId === trailId && trail.enabled && stateTrailsPreviewEnabled()) return trail.code;
  return null;
}

export const ALL_HABITATS_FOR_TRAILS = HABITATS;
