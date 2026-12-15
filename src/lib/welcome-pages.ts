/**
 * Small, pure facts about the welcome's pages, kept out of the components so tests can pin them.
 */

/**
 * The location step is a BUILD flag. `next.config.ts` defines it as the literal 'off' unless the
 * build says 'on', so with it off the bundler drops the geolocation module from the export.
 */
export const WELCOME_LOCATION_ON = process.env.NEXT_PUBLIC_WELCOME_LOCATION === 'on';

/**
 * The cards the welcome's slideshow turns through: the SAME five the Home page's card ring deals
 * (`SHOWCASE_CARDS` in `app/page.tsx`), so the welcome previews exactly the spread the player is
 * about to land on. A named list for the reason that one is: adding a card to the deck must never
 * silently change this. `welcome-pages.test.ts` fails if the two lists drift apart.
 */
export const WELCOME_SLIDESHOW_CARDS = [
  'taraxacum-officinale',
  'urtica-dioica',
  'plantago-major',
  'achillea-millefolium',
  'quercus-spp',
] as const;

/**
 * Milliseconds each card is held at the front before the ring turns to the next. OWNER INSTRUCTION (2026-12-15): the whole spin of the five
 * cards takes 5 seconds, so one second each; Pause and Next card let a player read at their own pace. Pinned by `welcome-pages.test.ts`.
 */
export const WELCOME_SLIDE_MS = 1000;
export const WELCOME_SLIDE_MIN_MS = 1000;

/** How many of a card's printed Healing Traits pop up with it. The first two as printed: no choosing, no reordering. */
export const WELCOME_TRAITS_PER_CARD = 3;

/** The label over the traits (it is the framing: the owner removed the extra sentence under them). Traditional use as the deck prints it, never a claim. */
export const WELCOME_TRAITS_LABEL = 'Traditional use';

/**
 * The traits shown with a card: the first three entries of its printed Healing Traits, verbatim. A pure function of the card's own
 * data, so no trait can appear here that the card does not print, and the same card always shows the same three.
 */
export function slideTraits(card: { readonly back: { readonly healingTraits: readonly string[] } }): readonly string[] {
  return card.back.healingTraits.slice(0, WELCOME_TRAITS_PER_CARD);
}

/** The next card index, wrapping. */
export function nextSlide(current: number, count: number): number {
  return count <= 0 ? 0 : (current + 1) % count;
}
