import { getCatalogueEntry } from './catalogue';
import { packetRecipe, type PacketRecipe } from './seed-packet';
import { mintablePacketInput } from './species-identity';
import { normalizeName } from './plant-match';

/**
 * PLANT IN GARDEN: the one 1.5-second planting moment, reused by the discovery reveal and the Seed Shelf. Pure: it names the timeline, builds the link
 * and the packet, and reads no clock and no store.
 *
 * IT SAVES NOTHING, BECAUSE THE GARDEN IS DERIVED. A plant stands in a bed because the card is in the collection (`garden.ts`, `garden-scene.ts`); there is
 * no placement to write, so a double tap or a reload cannot plant twice and there is nothing to retry. The animation is a view over that fact. It never
 * writes a discovery, so camera verification, XP and every reward stay exactly where they were: a Seed Shelf packet can be planted only once its card is
 * already collected.
 */
export const PLANTING_PARAM = 'planting';
export const PLANTING_MS = 1500;

/** The beats of the animation, in milliseconds from the start. The CSS reads the same numbers through custom properties. */
export const PLANTING_TIMELINE = {
  packetEnd: 300, // the packet rises slightly and tilts toward the soil
  seedsStart: 300, // three or four seeds tumble out, one at a time
  seedsEnd: 800,
  soilEnd: 1100, // a few soil pixels bounce where they land
  sparkleEnd: 1500, // one gold sparkle reveals the plant
} as const;

export const SEED_COUNT = 4;
export const SOIL_COUNT = 5;

/** When seed `i` starts to tumble: evenly spaced so the last one is away with time to land before 800 ms. */
export function seedStartMs(i: number): number {
  return PLANTING_TIMELINE.seedsStart + Math.round((i * (PLANTING_TIMELINE.seedsEnd - PLANTING_TIMELINE.seedsStart - 200)) / (SEED_COUNT - 1));
}

export type PlantingPhase = 'packet' | 'seeds' | 'soil' | 'sparkle' | 'done';

export function phaseAt(ms: number): PlantingPhase {
  if (ms < PLANTING_TIMELINE.packetEnd) return 'packet';
  if (ms < PLANTING_TIMELINE.seedsEnd) return 'seeds';
  if (ms < PLANTING_TIMELINE.soilEnd) return 'soil';
  if (ms < PLANTING_TIMELINE.sparkleEnd) return 'sparkle';
  return 'done';
}

/** The Garden, opened on the plant's own bed page with the one-shot flag. The hash is the Garden's existing tile focus. */
export function plantingHref(herbId: string): string {
  return `/garden/?${PLANTING_PARAM}=${herbId}#plant-${herbId}`;
}

/** The species' Herbalism tab on its card page. */
export function herbalismHref(herbId: string): string {
  return `/herbdex/${herbId}#herbal-knowledge`;
}

/** A catalogue id from `?planting=`, or null. Anything else is "not a planting visit". */
export function plantingFromSearch(search: string): string | null {
  const id = new URLSearchParams(search).get(PLANTING_PARAM);
  return id && /^[a-z0-9-]+$/.test(id) && getCatalogueEntry(id) ? id : null;
}

/** The packet for a species, drawn exactly as the Seed Shelf would draw it (same recipe, same inputs). */
export function packetForSpecies(scientificName: string): PacketRecipe {
  return packetRecipe(mintablePacketInput({ speciesKey: normalizeName(scientificName), scientificName }));
}
