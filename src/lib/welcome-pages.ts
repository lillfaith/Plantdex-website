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

/** Milliseconds each card is held at the front before the ring turns to the next. */
export const WELCOME_SLIDE_MS = 2600;

/** The next card index, wrapping. */
export function nextSlide(current: number, count: number): number {
  return count <= 0 ? 0 : (current + 1) % count;
}
