'use client';

import Link from 'next/link';
import { deckCtaEvent, track, type CtaPlacement } from '@/lib/analytics';
import { isCommerceLive } from '@/lib/shop';

/**
 * The link from the educational site into the shop. Its label follows the sale state; see
 * `ctaLabel` below.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * FOUR PLACEMENTS, AND DELIBERATELY NOT MORE.
 *
 * Home, Herbdex, plant profile and footer. The temptation on a site with 45 plant pages is
 * to put a buy prompt on every panel, and the result is a field guide that reads as an
 * advertisement — which is the opposite of what makes somebody trust it enough to buy. Each
 * placement appears ONCE per page, below the content it interrupts rather than above it.
 *
 * Nothing educational is gated, moved or shortened to make room for one. A plant page still
 * opens with the plant.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Each placement is its own analytics goal (`deck_cta_home` and friends) because "which
 * placement earns a click" is the whole question a CTA asks, and Plausible's Starter plan
 * has no custom properties to answer it with. See `src/lib/analytics.ts`.
 */

const COPY: Record<CtaPlacement, { line: string }> = {
  home: { line: 'The collectible field companion this world is built around.' },
  herbdex: { line: 'Take the collection outside — printed, illustrated, pocket-sized.' },
  plant: { line: 'This card, in your hand, where the plant is.' },
  footer: { line: '' },
};

/**
 * The label, RESOLVED FROM THE SALE STATE rather than typed once and forgotten.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * "GET THE DECK" IS A PROMISE THE PAGE BEHIND IT CANNOT KEEP WHILE THE SHOP IS OFF.
 *
 * All four placements said it unconditionally, and `/shop` resolves its own state from
 * `isCommerceLive()` — so with the Stripe variables unset, four buttons across the site
 * offered to sell a deck and every one of them landed on a page reading "Not on sale yet".
 * That is the shape this repository has now shipped three times in the other direction:
 * `/terms` denying a shop that existed, `/privacy` denying analytics that were wired in,
 * the landing page denying a sale configuration could switch on. A CTA asserting a sale
 * that is switched OFF is the same bug facing the other way, and it greets a buyer from a
 * vendor table on the first tap.
 *
 * So it is derived from the same predicate the destination reads, and it therefore REVERTS
 * BY ITSELF: set the Payment Link and the price and every placement says "Get the deck"
 * again with no edit here. Nothing about the four placements, their analytics events or the
 * rule that a CTA never displaces a safety notice changes.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The footer is shorter than the rest on purpose: it is a row of wayfinding links, and a
 * verb there would make it the only instruction in a list of destinations.
 */
function ctaLabel(placement: CtaPlacement): string {
  // THE HOME BUTTON NAMES THE PRODUCT, the others name the object. It is the one placement a
  // stranger meets before they know what any of this is, and it replaced a sentence rather
  // than a button — so it says what tapping it does. The rest keep "Get the deck", which is
  // the right words on a page that has already shown somebody a card.
  if (isCommerceLive()) return placement === 'home' ? 'Buy the Plantdex' : 'Get the deck';
  // OFF, NOTHING SAYS BUY. Identical to before: a label asserting a sale the checkout refuses
  // is the bug this file documents three times, and it greets a buyer on the first tap.
  return placement === 'footer' ? 'The deck' : 'See the deck';
}

export function DeckCta({
  placement,
  className = '',
}: {
  placement: CtaPlacement;
  className?: string;
}) {
  const { line } = COPY[placement];
  const label = ctaLabel(placement);
  /*
   * EVERY PLACEMENT GOES TO `/shop`, AND THE HOME ONE USED TO SKIP IT.
   *
   * It linked straight at the Stripe Payment Link for a while, on the argument that a
   * stranger tapping "Buy the Plantdex" had already decided and `/shop` was asking them to
   * decide twice. That argument was about the `/shop` of the time — a price, a deck
   * description and a button. The page now states what else is in the box, who the pack-ins
   * are and are not affiliated with, and the guarantee covering each one, so skipping it
   * takes a buyer PAST the material disclosures and lands them on a card form having never
   * been shown what they are buying. A funnel that converts by withholding the contents is
   * not the thing to optimise.
   *
   * `checkout_started` therefore fires in exactly one place again — `BuyButton` on `/shop`,
   * which owns the pointerdown/click beacon handling an outbound navigation needs. There is
   * no outbound navigation here at all now, so this component needs none of it: all four
   * placements are client-side route changes that never unload the page.
   */

  // The footer's is a quiet text link — a footer is wayfinding, and a button there would be
  // the loudest thing on every page of the site.
  if (placement === 'footer') {
    return (
      <Link
        href="/shop"
        onClick={() => track(deckCtaEvent(placement))}
        className={`inline-flex min-h-11 items-center font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300 ${className}`}
      >
        {label}
      </Link>
    );
  }

  /*
   * LAVENDER ON HOME, GOLD EVERYWHERE ELSE, and the split is why it is per-placement rather
   * than a change to the component.
   *
   * Home is the one placement that LEADS its page — it sits above the two free actions, where
   * an outlined button would read as the quietest of three. The other three interrupt content
   * somebody is already reading, and a filled button there would be the loudest thing on a
   * plant page, which is the rule about never displacing what a reader came for.
   *
   * `violet-300` is the deck's existing lavender; no colour was added. Measured at 9.12:1
   * against `violet-deep`, comfortably past AA, which is the whole reason the text goes dark
   * on it rather than staying light — contrast is a property of the token, so a filled light
   * button takes dark type or it takes a different token.
   */
  // SIZE IS PER-PLACEMENT FOR THE SAME REASON THE COLOUR IS. Home leads its page and takes the
  // wider padding and the larger type; the other three interrupt content somebody is already
  // reading, and growing them there would make a buy prompt the biggest thing on a plant page.
  //
  // `min-h-12` is shared and unchanged, so the button's HEIGHT is identical at both sizes —
  // which is what keeps the landing page's 40px-either-side centring true after this change
  // rather than needing to be measured again.
  //
  // WIDTH AND HEIGHT ARE PART OF IT. The home button sat at 188px beside two 320px buttons,
  // all three the same height — so the landing page offered three actions at three different
  // widths, and the one meant to lead was the smallest.
  //
  // 256 WIDE AGAINST THEIR 320, AND 56 TALL AGAINST THEIR 48. Narrower and taller, which is a
  // different thing from simply bigger: a button that matched their width and beat their
  // height was the largest object in the hero and started to read as a banner. Pulling the
  // width in makes it a distinct SHAPE rather than a bigger version of its neighbours, and
  // the height is what keeps it first.
  //
  // 256 is exactly four fifths of 320 rather than a number that looked right. A proportion
  // that can be stated is the difference between a deliberate relationship and an arbitrary
  // one, and 188 was arbitrary — it was whatever the text happened to measure.
  // V1.1: the lavender pill was off-identity on a real device (owner recording); Home's buy link is now the same
  // quiet gold outline as the others, so the scan key is the one filled action on that page.
  const button =
    placement === 'home'
      ? 'min-h-12 px-8 text-sm border border-gold-400/70 text-gold-300 hover:bg-gold-400 hover:text-plum-900 focus-visible:ring-gold-300'
      : 'min-h-12 px-6 text-sm border border-gold-400/70 text-gold-300 hover:bg-gold-400 hover:text-plum-900 focus-visible:ring-gold-300';

  const shared = `inline-flex items-center justify-center rounded-full font-bold transition focus-visible:ring-2 focus-visible:outline-none ${button}`;

  return (
    <div className={`flex flex-col items-center gap-2 text-center ${className}`}>
      <Link href="/shop" onClick={() => track(deckCtaEvent(placement))} className={shared}>
        {label}
      </Link>
      {line && <p className="text-xs text-violet-400">{line}</p>}
    </div>
  );
}
