import { getCatalogueEntry } from './catalogue';
import { packetRecipe, type PacketRecipe } from './seed-packet';
import { mintablePacketInput } from './species-identity';
import { normalizeName } from './plant-match';

/**
 * PLANT IN GARDEN: the one 2.2-second planting moment, reused by the discovery reveal and the Seed Shelf. Pure: it names the timeline, builds the link
 * and the packet, and reads no clock and no store.
 *
 * IT SAVES NOTHING, BECAUSE THE GARDEN IS DERIVED. A plant stands in a bed because the card is in the collection (`garden.ts`, `garden-scene.ts`); there is
 * no placement to write, so a double tap or a reload cannot plant twice and there is nothing to retry. The animation is a view over that fact. It never
 * writes a discovery, so camera verification, XP and every reward stay exactly where they were: a Seed Shelf packet can be planted only once its card is
 * already collected.
 */
export const PLANTING_PARAM = 'planting';
export const PLANTING_MS = 2200;
/** How long one seed takes to tumble from the packet's mouth to the soil: slow enough to follow. */
export const SEED_FALL_MS = 400;
/** The card reveal that precedes a Seed Shelf planting: it holds this long, then planting begins on its own (or at once on a tap). */
export const REVEAL_MS = 2200;

/** The beats of the animation, in milliseconds from the start. The CSS reads the same numbers through custom properties. */
export const PLANTING_TIMELINE = {
  packetEnd: 600, // the packet appears above and to the right and turns toward the soil
  seedsStart: 600, // four seeds pour out, one at a time, slowly
  seedsEnd: 1400,
  soilEnd: 1800, // a few soil pixels bounce where they land
  sparkleEnd: 2200, // one gold sparkle reveals the plant
} as const;

export const SEED_COUNT = 4;
export const SOIL_COUNT = 5;

/** When seed `i` starts to tumble: evenly spaced so the last one is away with time to land before 800 ms. */
export function seedStartMs(i: number): number {
  return PLANTING_TIMELINE.seedsStart + Math.round((i * (PLANTING_TIMELINE.seedsEnd - PLANTING_TIMELINE.seedsStart - SEED_FALL_MS)) / (SEED_COUNT - 1));
}

export type PlantingPhase = 'packet' | 'seeds' | 'soil' | 'sparkle' | 'done';

export function phaseAt(ms: number): PlantingPhase {
  if (ms < PLANTING_TIMELINE.packetEnd) return 'packet';
  if (ms < PLANTING_TIMELINE.seedsEnd) return 'seeds';
  if (ms < PLANTING_TIMELINE.soilEnd) return 'soil';
  if (ms < PLANTING_TIMELINE.sparkleEnd) return 'sparkle';
  return 'done';
}

/**
 * The Garden, opened on the plant's own bed page with the one-shot flag, at the TOP of the page where the planting plays.
 * NO `#plant-<id>` HASH, deliberately: that hash is the Garden's "scroll to this plant's tile" deep link, and the tile sits far below the scene (in the
 * regional guide and the plant lists), so a planting link that carried it dropped the player where the animation was not (burdock, the Card of the Day, was
 * planted off-screen and the animation was missed). Every identification path builds its planting link here, so this is the one place that decides it.
 */
export function plantingHref(herbId: string, reveal = false): string {
  return `/garden/?${PLANTING_PARAM}=${herbId}${reveal ? `&${REVEAL_PARAM}=card` : ''}`;
}

/** `reveal=card`: the Seed Shelf asks the Garden to show the plant's card first, then plant it. */
export const REVEAL_PARAM = 'reveal';
export function revealFromSearch(search: string): boolean {
  return new URLSearchParams(search).get(REVEAL_PARAM) === 'card';
}

/** The species' Herbalism tab on its card page. */
export function herbalismHref(herbId: string): string {
  return `/herbdex/${herbId}#herbal-knowledge`;
}

/** The top of the species' own card page: where "Learn my new card" lands, so the card is read from its first line and not from a mid-page tab. */
export function cardTopHref(herbId: string): string {
  return `/herbdex/${herbId}`;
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
