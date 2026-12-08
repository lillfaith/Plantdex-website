import type { Herb } from './types';
import { PRINTED_DECK_SIZE } from './deck';
import { EXPANSION_CARDS, EXPANSION_MODE } from './expansion';

/**
 * COLLECTIONS.
 *
 * The 45-card deck is Plantdex **Collection 01** — a complete product in its own right,
 * not a partial one. This module exists so that stays true if a second collection is ever
 * printed: nothing else in the codebase should assume Plantdex is forever exactly one deck
 * of exactly 45 cards.
 *
 * Two things it is careful NOT to do:
 *
 *  • It does not claim a second collection exists. There is no future collection here with
 *    a name, a size, a date or a price, because none of those things are real yet, and
 *    inventing them would be selling something that does not exist.
 *
 *  • It does not hand-edit generated data. `src/data/herbs.json` comes from
 *    scripts/build_deck.py; every card in the printed deck belongs to Collection 01 by
 *    definition, so membership is resolved here rather than stamped 45 times. A future
 *    deck can carry an explicit `collectionId` per card and `collectionOf()` will prefer
 *    it — which is the whole point of the fallback.
 */

/**
 * Whether a collection was physically printed or exists only in the app.
 *
 * This is what lets a future digital collection declare itself rather than being inferred.
 * `collectionOf()` falls back to Collection 01 for a card that names no collection, which
 * is correct for the printed 45 — they predate collections existing — and would silently
 * make a digital card a member of the physical deck. So a digital entry must name its
 * collection, and `catalogue.test.ts` fails if one does not.
 */
export type CollectionMedium = 'printed' | 'digital';

/**
 * Physical availability lives on the COLLECTION, never the card. Deliberately only a status:
 * no dates, prices, stock or preorder fields (commerce rules in CLAUDE.md). Only an `in-print`
 * collection may show shop/physical-card copy.
 */
export interface PhysicalAvailability {
  status: 'in-print' | 'not-printed';
}

export interface Collection {
  id: string;
  /** Full name, e.g. "Plantdex Collection 01". */
  name: string;
  /** Short form for inline use, e.g. "Collection 01". */
  shortName: string;
  /** Number of plant cards. */
  size: number;
  /** True for the collection currently in print and tracked by this Herbdex. */
  current: boolean;
  /**
   * Printed collections are physical products someone bought; digital ones never went to
   * press. Card counts, Field Research supply and Seed Shelf eligibility are all about the
   * printed sets, and this is how they say so.
   */
  medium: CollectionMedium;
  /** Whether a physical deck of this collection exists. Field Cards and the draft expansion: not-printed. */
  physical: PhysicalAvailability;
}

export const COLLECTION_01: Collection = {
  id: 'collection-01',
  name: 'Plantdex Collection 01',
  shortName: 'Collection 01',
  size: PRINTED_DECK_SIZE,
  current: true,
  medium: 'printed',
  physical: { status: 'in-print' },
};

/**
 * FIELD CARDS — digital-only, earned by XP, never printed.
 *
 * Registered here because the code genuinely requires it: `collectionOf()` resolves a card's
 * collection through `getCollection()`, and `catalogue.test.ts` fails any digital entry whose
 * `collectionId` does not resolve. Without a registered object a Field Card would fall back
 * to Collection 01 — exactly the trap that fallback was documented as.
 *
 * `medium: 'digital'` is what keeps it honest. Nothing about Field Cards implies a physical
 * object: they were never printed, nobody was posted one, and `isInPrintedCollection` is
 * false for every one of them. The rule that "nothing may claim a second collection exists"
 * is about a second DECK, and `PRINTED_COLLECTIONS` below is the set that rule governs.
 */
export const FIELD_CARDS_COLLECTION: Collection = {
  id: 'field-cards',
  name: 'Plantdex Field Cards',
  shortName: 'Field Cards',
  /*
   * Nine when the set is complete, and nine NOW rather than "however many are finished".
   * A player who has unlocked two should read "2 of 9", not "2 of 2" — the size is the
   * shape of the set, not a count of what has been drawn. `field-cards.test.ts` pins this
   * against FIELD_CARD_SLOTS so the two cannot drift.
   */
  size: 9,
  /* Collection 01 is what the Herbdex tracks and what the deck in somebody's hand is. */
  current: false,
  medium: 'digital',
  physical: { status: 'not-printed' },
};

/**
 * Every collection this app knows about, printed or not.
 *
 * Use `PRINTED_COLLECTIONS` for anything about physical decks — card counts, completion,
 * Field Research supply, Seed Shelf eligibility. This wider list exists so a Field Card can
 * resolve its own name and nothing more.
 */
/**
 * PLACEHOLDER COLLECTION ID. The owner has NOT assigned an id or name for cards #57-141.
 * `collection-02-draft` / "Expansion (draft)" are stand-ins so the architecture can be built
 * and tested; renaming is one edit here plus scripts/build_deck.py and
 * scripts/expansion/build_rows.py. It is a DIGITAL collection: not printed, no shop copy.
 */
export const EXPANSION_COLLECTION_ID = 'collection-02-draft';

export const EXPANSION_COLLECTION: Collection = {
  id: EXPANSION_COLLECTION_ID,
  // `active` = owner-approved cards, no draft wording; `test` keeps the draft label for the review build.
  name: EXPANSION_MODE === 'active' ? 'Expansion' : 'Expansion (draft)',
  shortName: EXPANSION_MODE === 'active' ? 'Expansion' : 'Expansion (draft)',
  size: EXPANSION_CARDS.length,
  current: false,
  medium: 'digital',
  physical: { status: 'not-printed' },
};

/** The expansion collection exists only while it has active cards: a closed gate is absence. */
export const COLLECTIONS: readonly Collection[] =
  EXPANSION_CARDS.length > 0
    ? [COLLECTION_01, FIELD_CARDS_COLLECTION, EXPANSION_COLLECTION]
    : [COLLECTION_01, FIELD_CARDS_COLLECTION];

/**
 * Collections that were physically printed. Exactly one, and that is the invariant.
 *
 * Deleted once as an unused export and reinstated when Field Cards arrived, which is the
 * honest arc: it had no caller until there was a second collection to exclude.
 */
export const PRINTED_COLLECTIONS: readonly Collection[] = COLLECTIONS.filter(
  (collection) => collection.medium === 'printed',
);

const BY_ID = new Map(COLLECTIONS.map((collection) => [collection.id, collection]));

export function getCollection(id: string): Collection | undefined {
  return BY_ID.get(id);
}

/** The collection currently in print. */
export const CURRENT_COLLECTION = COLLECTION_01;

/** True when this card belongs to a collection that was physically printed. */
export function isInPrintedCollection(herb: Herb): boolean {
  return collectionOf(herb).medium === 'printed';
}

/**
 * Which collection a card belongs to.
 *
 * Prefers an explicit `collectionId` on the card and falls back to the current collection,
 * so cards generated before collections existed keep working and cards from a future deck
 * can simply declare themselves.
 */
export function collectionOf(herb: Herb): Collection {
  return (herb.collectionId ? getCollection(herb.collectionId) : undefined) ?? CURRENT_COLLECTION;
}

/**
 * A card's number within its own collection.
 *
 * Identical to `cardNumber` today. It exists as its own function because a second
 * collection would number its cards from #01 again, and every "Card #12" in the UI should
 * be reading a within-collection number even while the two happen to be the same.
 */
export function cardNumberInCollection(herb: Herb): number {
  return herb.cardNumberInCollection ?? herb.cardNumber;
}

/** "Collection 01 · Card #12" — the standard way to identify a physical card. */
export function cardLabel(herb: Herb): string {
  return `${collectionOf(herb).shortName} · Card #${String(cardNumberInCollection(herb)).padStart(2, '0')}`;
}
