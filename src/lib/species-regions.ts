import regionsJson from '@/data/species-regions.json';
import statesJson from '@/data/species-states.json';
import { getCatalogueEntry } from './catalogue';
import { HABITATS, habitatsOf, type HabitatClass } from './habitat';
import type { RegionalSpecies } from './quest-board';

/**
 * Where each collectible plant is recorded, across the owner's ten ecological regions.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * GENERATED DATA, READ-ONLY HERE. `species-regions.json` and `species-states.json` are written by
 * `scripts/regions/build_species_regions.py` and are never hand-edited (`species-regions.test.ts`
 * re-runs the generator and fails on any difference). The statuses are EVIDENCE, with the rule that
 * produced each one written into the file:
 *
 *   ESTABLISHED   well recorded: strong records in states that lie mostly inside the region.
 *   OCCASIONAL    recorded only in part of the region, or only weakly.
 *   INSUFFICIENT  the evidence covers this region and holds no sufficient record. NOT absence.
 *   PENDING       the evidence needed to decide has not been collected.
 *
 * Only ESTABLISHED and OCCASIONAL make a plant eligible for a region's list. The owner's own
 * provisional region codes never upgrade a status, and a habitat suggesting presence is not evidence
 * of it. Selection only GUIDES: nothing here is read to refuse a discovery, and it records no
 * location. A record is a statement about a region or a state, never about where somebody stands.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const ECO_REGION_CODES = ['NF', 'NE', 'AP', 'SE', 'GC', 'MW', 'GP', 'RM', 'SW', 'PC'] as const;
export type EcoRegionCode = (typeof ECO_REGION_CODES)[number];

export const REGION_STATUSES = ['ESTABLISHED', 'OCCASIONAL', 'INSUFFICIENT', 'PENDING'] as const;
export type RegionStatus = (typeof REGION_STATUSES)[number];
export type RegionConfidence = 'high' | 'medium' | 'low' | 'none';

export interface EcoRegion {
  code: EcoRegionCode;
  /** The stable preference id, `ecoregion-se`. Lower-case, a slug, never a coordinate. */
  id: string;
  name: string;
}

/** `[status, confidence, listedInTheOwnersProvisionalAssignment]` */
type Cell = readonly [RegionStatus, RegionConfidence, boolean];

export interface SpeciesRegionRecord {
  id: string;
  cardNumber: number;
  scientificName: string;
  set: 'printed' | 'expansion';
  habitats: readonly HabitatClass[];
  habitatSource: string | null;
  evidenceScope: 'species' | 'genus';
  evidenceBasis: string;
  sources: readonly string[];
  researchDate: string;
  provisionalRegions: readonly EcoRegionCode[];
  regions: Readonly<Record<EcoRegionCode, Cell>>;
}

export interface DataSource {
  label: string;
  url: string;
  retrieved: string;
}

export interface SpeciesState {
  code: string;
  name: string;
  /** Regions holding a meaningful share of this state's land. Informational: a state is never a region. */
  regions: readonly EcoRegionCode[];
  basis: 'georgia-survey' | 'state-evidence-printed-only';
  confirmed: readonly string[];
  occasional: readonly string[];
}

const DATA = regionsJson as unknown as {
  regions: { code: EcoRegionCode; name: string }[];
  species: SpeciesRegionRecord[];
  sources: Record<string, DataSource>;
  thresholds: Record<string, number>;
  inputs: Record<string, string>;
};
const STATE_DATA = statesJson as unknown as { states: SpeciesState[] };

export const regionId = (code: EcoRegionCode): string => `ecoregion-${code.toLowerCase()}`;

export const ECO_REGIONS: readonly EcoRegion[] = DATA.regions.map((r) => ({ code: r.code, id: regionId(r.code), name: r.name }));
export const DATA_SOURCES: Readonly<Record<string, DataSource>> = DATA.sources;
export const SPECIES_STATES: readonly SpeciesState[] = STATE_DATA.states;

const BY_REGION_ID = new Map(ECO_REGIONS.map((r) => [r.id, r]));
const RECORDS = new Map(DATA.species.map((s) => [s.id, s]));

/** Every plant the dataset covers, in card order. The 9 Field Cards are not here: they are earned with XP. */
export const SPECIES_RECORDS: readonly SpeciesRegionRecord[] = DATA.species;

export function isKnownRegionId(id: string): boolean {
  return BY_REGION_ID.has(id);
}
export function ecoRegionById(id: string | null | undefined): EcoRegion | null {
  return (id && BY_REGION_ID.get(id)) || null;
}
export function codeOf(id: string): EcoRegionCode | null {
  return BY_REGION_ID.get(id)?.code ?? null;
}
export function recordFor(herbId: string): SpeciesRegionRecord | undefined {
  return RECORDS.get(herbId);
}

/** The status of a plant in a region, or null for a plant the dataset does not hold. */
export function statusIn(herbId: string, code: EcoRegionCode): RegionStatus | null {
  return RECORDS.get(herbId)?.regions[code]?.[0] ?? null;
}

/** Eligible for a region's list: ESTABLISHED or OCCASIONAL, and present in this build's catalogue. */
function eligibleIn(rec: SpeciesRegionRecord, code: EcoRegionCode): 'confirmed' | 'likely' | null {
  const status = rec.regions[code][0];
  if (status === 'ESTABLISHED') return 'confirmed';
  if (status === 'OCCASIONAL') return 'likely';
  return null;
}

/**
 * Species recorded in a region, as the quest board's own occurrence shape (`confirmed` is ESTABLISHED,
 * `likely` is OCCASIONAL), restricted to cards this build actually carries: with the expansion gate
 * closed the 85 draft cards are not in the catalogue and are not listed.
 */
export function occurrenceForRegion(id: string): readonly RegionalSpecies[] {
  const code = codeOf(id);
  if (!code) return [];
  const out: RegionalSpecies[] = [];
  for (const rec of DATA.species) {
    const occurrence = eligibleIn(rec, code);
    if (occurrence && getCatalogueEntry(rec.id)) out.push({ herbId: rec.id, occurrence });
  }
  return out;
}

/** Region id -> species ids recorded there (the membership shape `region-collection.ts` takes). */
export function regionMembership(): Readonly<Record<string, readonly string[]>> {
  return Object.fromEntries(ECO_REGIONS.map((r) => [r.id, occurrenceForRegion(r.id).map((e) => e.herbId)]));
}

/** Plants in this build's catalogue that the dataset covers: the "Everywhere" collection. */
export function allCollectibleIds(): string[] {
  return DATA.species.filter((rec) => getCatalogueEntry(rec.id)).map((rec) => rec.id);
}

export function stateByCode(code: string | null | undefined): SpeciesState | null {
  return (code && SPECIES_STATES.find((s) => s.code === code)) || null;
}

/** Species with a record in a state (strong or weak), for the optional state filter. */
export function stateSpecies(code: string): readonly string[] {
  const state = stateByCode(code);
  return state ? [...state.confirmed, ...state.occasional] : [];
}

/** States that hold a meaningful share of at least one of the given regions' land. */
export function statesForRegions(codes: readonly EcoRegionCode[]): readonly SpeciesState[] {
  if (codes.length === 0) return SPECIES_STATES;
  return SPECIES_STATES.filter((s) => s.regions.some((r) => codes.includes(r)));
}

/** Habitat classes for a plant: the confirmed classification for the printed deck, the reviewed profile for the rest. */
export function habitatsOfSpecies(herbId: string): HabitatClass[] {
  const printed = habitatsOf(herbId);
  if (printed.length > 0) return printed;
  return [...(RECORDS.get(herbId)?.habitats ?? [])];
}

export { HABITATS };
