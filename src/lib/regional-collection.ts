/**
 * THE REGIONAL COLLECTION: which cards of the expansion a player is pointed at for the state they chose.
 *
 * Two surfaces read it and nothing else: World -> Habitats ("Noteworthy Plants in [State]", every eligible card) and World -> Garden ("Look for These in [State]",
 * up to three undiscovered picks). Pure and read-only. It imports no store, reducer or progression module, so it cannot award, record or change anything: a
 * find still goes through the ordinary scan and card-unlock path, and any regional quest is a lens over the same discoveries, so a qualifying scan counts the same
 * whether the player started in the Garden or tapped Scan directly.
 *
 * ELIGIBLE = a card the build carries (the released expansion cards) whose species has a record in THAT STATE (the generated state evidence, confirmed or occasional).
 * "Recorded in the state" is the whole claim: no plant is promised to be nearby, the wording stays at state level, and nothing here is a medicinal claim.
 *
 * THE PICKS ARE DETERMINISTIC, NOT STORED. They are a function of (player scope, state, week) and of which cards are already found, so they are identical on
 * every reload and on every device for the whole week with no storage and nothing to migrate. When a featured plant is found, ONLY its slot changes: every
 * slot has a fixed base pick computed WITHOUT looking at discoveries, and a found card is replaced from that slot's own ranked list.
 */
import type { Herb, Season } from './types';
import { EXPANSION_CARDS } from './expansion';
import { habitatsOfSpecies, stateByCode } from './species-regions';
import type { HabitatClass } from './habitat';

export interface NoteworthyPlant {
  herb: Herb;
  /** ESTABLISHED in the state's evidence = confirmed; OCCASIONAL = likely. */
  occurrence: 'confirmed' | 'likely';
  /** The plant's primary habitat class, when the reviewed profile has one. */
  habitat: HabitatClass | null;
}

/** Released expansion cards recorded in a state, in card order. Empty for no state or an unknown one. */
export function noteworthyForState(stateCode: string | null | undefined, cards: readonly Herb[] = EXPANSION_CARDS): NoteworthyPlant[] {
  const state = stateByCode(stateCode);
  if (!state) return [];
  const confirmed = new Set(state.confirmed);
  const occasional = new Set(state.occasional);
  const out: NoteworthyPlant[] = [];
  for (const herb of cards) {
    const occurrence = confirmed.has(herb.id) ? 'confirmed' : occasional.has(herb.id) ? 'likely' : null;
    if (!occurrence) continue;
    out.push({ herb, occurrence, habitat: habitatsOfSpecies(herb.id)[0] ?? null });
  }
  return out.sort((a, b) => a.herb.cardNumber - b.herb.cardNumber);
}

/** The Northern-Hemisphere season a date falls in (meteorological), matching the card seasons. */
export function seasonOf(now: Date): Season {
  const m = now.getMonth();
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'autumn';
}

/** A key that changes on Monday: "2026-W51". The week the picks hold for. */
export function weekKey(now: Date): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day + 3); // the Thursday of this week decides its ISO year
  const first = new Date(d.getFullYear(), 0, 4);
  const week = 1 + Math.round(((d.getTime() - first.getTime()) / 86400000 - 3 + ((first.getDay() + 6) % 7)) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export type PickRole = 'common' | 'seasonal' | 'less-common';
const ROLES: readonly PickRole[] = ['common', 'seasonal', 'less-common'];

export interface RegionalPick {
  role: PickRole;
  plant: NoteworthyPlant;
  /** What the row says about itself, from the plant's own data: "Common find", "In season" or "Less common find". */
  label: string;
}

function labelFor(plant: NoteworthyPlant, now: Date): string {
  if (plant.herb.season === seasonOf(now)) return 'In season';
  return plant.herb.rarity === 'Common' ? 'Common find' : 'Less common find';
}

export function weeklyPicks(opts: {
  plants: readonly NoteworthyPlant[];
  isDiscovered: (herbId: string) => boolean;
  scope: string;
  stateCode: string;
  now: Date;
  /** A plant with reference images is preferred in every slot, so the Garden is not left with a suggestion that has nothing to show; the plant stays in the state's Habitats list either way. */
  hasPhotos?: (herbId: string) => boolean;
}): RegionalPick[] {
  const { plants, isDiscovered, scope, stateCode, now, hasPhotos } = opts;
  const photoRank = (p: NoteworthyPlant): number => (hasPhotos && !hasPhotos(p.herb.id) ? 1 : 0);
  if (plants.length === 0) return [];
  const seed = `${scope}|${stateCode}|${weekKey(now)}`;
  const season = seasonOf(now);

  const matches: Record<PickRole, (p: NoteworthyPlant) => boolean> = {
    common: (p) => p.herb.rarity === 'Common',
    seasonal: (p) => p.herb.season === season,
    'less-common': (p) => p.herb.rarity !== 'Common',
  };
  const ranked = (role: PickRole): NoteworthyPlant[] =>
    plants
      .filter(matches[role])
      .sort((a, b) => photoRank(a) - photoRank(b) || hash(`${seed}|${role}|${a.herb.id}`) - hash(`${seed}|${role}|${b.herb.id}`) || a.herb.cardNumber - b.herb.cardNumber);

  // BASE PICKS: ignore discoveries entirely, prefer a different habitat from the picks already made, never repeat a card.
  const base = new Map<PickRole, NoteworthyPlant>();
  const taken = new Set<string>();
  const habitatsTaken = new Set<string>();
  for (const role of ROLES) {
    const list = ranked(role).filter((p) => !taken.has(p.herb.id));
    const freshHabitat = (p: NoteworthyPlant) => !p.habitat || !habitatsTaken.has(p.habitat);
    // A plant WITH images wins over one without; among equals a habitat not yet used wins.
    const choice = list.find((p) => photoRank(p) === 0 && freshHabitat(p)) ?? list.find((p) => photoRank(p) === 0) ?? list.find(freshHabitat) ?? list[0];
    if (!choice) continue;
    base.set(role, choice);
    taken.add(choice.herb.id);
    if (choice.habitat) habitatsTaken.add(choice.habitat);
  }

  // SLOTS: a found base pick is replaced from its OWN ranked list (then from any undiscovered plant), so only that slot moves.
  const used = new Set<string>();
  const slots: RegionalPick[] = [];
  const anyRanked = [...plants].sort((a, b) => photoRank(a) - photoRank(b) || hash(`${seed}|any|${a.herb.id}`) - hash(`${seed}|any|${b.herb.id}`) || a.herb.cardNumber - b.herb.cardNumber);
  for (const role of ROLES) {
    const own = base.get(role);
    if (own && !isDiscovered(own.herb.id) && !used.has(own.herb.id)) {
      used.add(own.herb.id);
      slots.push({ role, plant: own, label: labelFor(own, now) });
      continue;
    }
    const pool = [...ranked(role), ...anyRanked];
    const baseOthers = new Set([...base.values()].map((p) => p.herb.id));
    const next = pool.find((p) => !isDiscovered(p.herb.id) && !used.has(p.herb.id) && !baseOthers.has(p.herb.id) );
    if (next) {
      used.add(next.herb.id);
      slots.push({ role, plant: next, label: labelFor(next, now) });
    }
  }
  return slots;
}

/** One short habitat clue per habitat class, worded from `HABITAT_BLURB` (the reviewed profile). It says where to look and makes no identification claim. */
const CLUE: Record<HabitatClass, string> = {
  woodland: 'Look along woodland edges and thickets.',
  meadow: 'Look in sunny meadows and old fields.',
  wetland: 'Look near streams, ditches and wet ground.',
  wayside: 'Look along sunny paths and roadsides.',
  garden: 'Look around lawns and garden beds.',
};

/** The plant's clue, or null when its reviewed profile has no habitat class. */
export function habitatClue(plant: NoteworthyPlant): string | null {
  return plant.habitat ? CLUE[plant.habitat] : null;
}

/** The Habitats section's anchor, which the Garden's "See all" link targets. */
export const NOTEWORTHY_ANCHOR = 'noteworthy';
export const NOTEWORTHY_HREF = `/habitats/#${NOTEWORTHY_ANCHOR}`;
