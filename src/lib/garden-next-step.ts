import type { GardenEntry } from './garden';
import type { HerbdexState } from './types';
import { printedCardsInDeckOrder } from './deck';
import { stageFor, tracksMastery } from './mastery';

/**
 * THE NEXT STEP FROM A MASTERED PLANT.
 *
 * A mastered plant has nothing left to do, so the Garden's primary action asks a better question: which of the player's OTHER planted companions can move
 * forward now? Pure, and derived from the garden entries alone, so it refreshes the moment progress saves and stores nothing of its own.
 *
 * Preference order, fixed:
 *   1. a LEARNED plant (growing) that is eligible for a repeat find: "Find [plant] again" (the same flow the growing stage already uses);
 *   2. a DISCOVERED plant (sprout) that is ready to learn: "Learn [plant]" (the card's own mastery track).
 * Ties break by the garden's own order (deck order), never by a clock or a random draw, so a reload shows the same suggestion. A plant outside the
 * printed-deck mastery scope (a Field Card) can never advance a stage, so it is never recommended. `null` means no companion can advance.
 */
export type GardenNextStep =
  | { kind: 'find'; herbId: string }
  | { kind: 'learn'; herbId: string };

export function gardenNextStep(entries: readonly GardenEntry[], excludeHerbId?: string | null): GardenNextStep | null {
  const eligible = entries.filter((e) => e.herbId !== excludeHerbId && tracksMastery(e.herbId));
  const learned = eligible.find((e) => e.stage === 'growing');
  if (learned) return { kind: 'find', herbId: learned.herbId };
  const discovered = eligible.find((e) => e.stage === 'sprout');
  if (discovered) return { kind: 'learn', herbId: discovered.herbId };
  return null;
}

/**
 * THE PLANT TO TRY AFTER A MASTERED ONE (informational, for the companion panel).
 *
 * Another PRINTED-deck card the player has not discovered, or has discovered but not yet learned: never one that is mastered, learned, a Field Card or
 * the selected plant itself. Picked by card number, lowest first, with no clock and no random draw, so a reload shows the same plant. `excludeHerbIds`
 * lets the caller keep it from naming the plant the action bar already points at. `null` once nothing qualifies. It reads stored state only and writes none.
 */
export interface PlantSuggestion {
  herbId: string;
  commonName: string;
  href: string;
  kind: 'discover' | 'learn';
}

export function suggestNextPlant(
  state: HerbdexState,
  selectedHerbId: string | null,
  excludeHerbIds: readonly string[] = [],
): PlantSuggestion | null {
  for (const herb of printedCardsInDeckOrder()) {
    if (herb.id === selectedHerbId || excludeHerbIds.includes(herb.id)) continue;
    const stage = stageFor(state, herb.id);
    if (stage !== null && stage !== 'discovered') continue;
    return {
      herbId: herb.id,
      commonName: herb.commonName,
      href: `/herbdex/${herb.id}`,
      kind: stage === null ? 'discover' : 'learn',
    };
  }
  return null;
}
