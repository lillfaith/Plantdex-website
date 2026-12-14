import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { BuyButton } from '@/components/shop/BuyButton';
import { SafetyNotice } from '@/components/SafetyNotice';
import { assetPath } from '@/lib/asset-path';
import { CURRENT_COLLECTION } from '@/lib/collection';
import {
  BONUS_DISCLAIMER,
  BONUS_ITEMS,
  DECK_CARD_COUNT,
  DECK_SELLING_POINTS,
  INCLUDED,
  NOT_INCLUDED,
  PHYSICAL_CARD_COUNT,
  PRODUCT_HERO,
  PRODUCT_PHOTOS,
  checkoutLink,
  displayPrice,
  isCommerceLive,
  pricePerCard,
} from '@/lib/shop';

export const metadata: Metadata = {
  title: 'Get the deck',
  description: `The physical ${CURRENT_COLLECTION.name} deck — ${PHYSICAL_CARD_COUNT} illustrated cards of the common wild plants growing around you.`,
};

/**
 * THE PRODUCT PAGE.
 *
 * Written as a page about a deck of cards, not as a storefront template. There is no
 * star-rating row, no "customers also bought", no urgency banner and no stock counter —
 * partly because those are the generic pattern the brief rules out, and partly because
 * every one of them would be a claim this project cannot support. A scarcity line about a
 * deck nobody has ordered yet is a fabricated inventory claim, which AGENTS.md prohibits
 * outright.
 *
 * WHAT IS SHOWN IS WHAT IS TRUE. The card count comes from the deck data. The images are
 * the actual card fronts and backs in this repository. The "what's included" list is
 * checkable line by line against `src/lib/shop.ts`. Shipping, returns and the price come
 * from the owner and Stripe; until they exist this page says so rather than guessing.
 */
export default function ShopPage() {
  const link = checkoutLink();
  const price = displayPrice();
  const perCard = pricePerCard();
  /*
   * LIVE, not merely configured. Setting the two Stripe variables is no longer enough to
   * open a checkout: the Terms of Sale have to be in force too. `checkoutLink()` returns
   * null under the same condition, so `link!` below cannot resolve to a real URL while this
   * is false — the branch and the href cannot disagree.
   */
  const configured = isCommerceLive();

  return (
    <main id="main" className="mx-auto max-w-4xl px-4 py-10 max-sm:pt-[5.5rem] sm:py-14">
      <header className="text-center">
        <p className="text-xs font-bold tracking-[0.25em] text-violet-300 uppercase">
          {CURRENT_COLLECTION.name}
        </p>
        <h1 className="font-display mt-3 text-3xl leading-tight font-extrabold text-gold-plate sm:text-5xl">
          The Plantdex deck
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-violet-200">
          {DECK_CARD_COUNT} illustrated species cards &mdash; plus an icon guide and a disclaimer
          card, {PHYSICAL_CARD_COUNT} in all &mdash; covering the common wild plants of waysides,
          lawns, hedges and waste ground. The ones you walk past every day, not the ones you
          travel to find. It is a deck meant to be carried and used, which is the only reason
          a printed thing beats a website.
        </p>

        {/*
          THE BUY BUTTON ABOVE THE FOLD, AND THE PURCHASE PANEL STILL BELOW.

          A second control rather than a moved one, deliberately. The Order section further
          down carries the fine print a buyer is entitled to before paying — who takes the
          payment, what Stripe confirms on its own page, shipping, returns, terms of sale —
          and hoisting all of that up here would put conditions in front of somebody who has
          not yet seen the product. Hoisting the button ALONE would leave that section
          explaining a purchase with no way to make it.

          So: the decision is offered where somebody arrives already knowing they want it,
          and the full panel stays where the detail belongs.

          GATED ON THE SAME `configured`, which is `isCommerceLive()`. Off, this renders
          nothing at all and the panel below says "Not on sale yet" — one refusal, not two.
        */}
        {configured && (
          <div className="mt-6 flex justify-center">
            <BuyButton href={link!} price={price!} />
          </div>
        )}
      </header>

      {/*
        THE PHOTOGRAPH LEADS, AND THE RENDERS FOLLOW.

        Everything below this was a render — the same generated artwork the site draws on
        every other page. Renders show what is PRINTED; they cannot show what ARRIVES, and a
        buyer deciding whether to spend money on a physical object is weighing the second.
        So the object in a hand goes first and the artwork detail comes after it.
      */}
      <figure className="mt-8">
        <Image
          src={assetPath(`/product/${PRODUCT_HERO.file}.webp`)}
          alt={PRODUCT_HERO.alt}
          width={PRODUCT_HERO.width}
          height={PRODUCT_HERO.height}
          priority
          className="w-full rounded-2xl border border-violet-800/60"
        />
        <figcaption className="mt-2 text-center text-xs text-violet-400">
          {PRODUCT_HERO.caption}
        </figcaption>
      </figure>

      {/* ── What the deck is for ─────────────────────────────────────────────── */}
      {/*
        THE CARD ART CAME OUT OF THIS PAGE, and the reason is that it was the wrong argument
        in the wrong place. Three card fronts and a back render sat here showing what a card
        LOOKS like — which the hero photograph, the two photographs below and the whole of
        /herbdex already do, several of them better and with the real printed object rather
        than the source art. What the page had nowhere was a reason to want one.

        Three reasons, in the owner's own words. Deliberately not a feature grid with icons:
        this page is written as a page about a deck of cards rather than a storefront template,
        and a three-up row of icons is the generic pattern it avoids everywhere else.

        Each is an opening line and the sentence that backs it, so the page can be skimmed down
        the leads alone — which is how anybody reads a product page on a phone.
      */}
      <section className="mt-10" aria-labelledby="why-heading">
        <h2 id="why-heading" className="sr-only">
          What the deck is for
        </h2>
        <ul className="space-y-5">
          {DECK_SELLING_POINTS.map((point) => (
            <li key={point.lead}>
              <p className="text-sm font-bold text-gold-300">{point.lead}</p>
              <p className="mt-1 text-sm leading-relaxed text-violet-200">{point.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Photographs of the printed deck ──────────────────────────────────── */}
      <section className="mt-10" aria-labelledby="photos-heading">
        <h2 id="photos-heading" className="sr-only">
          Photographs of the printed deck
        </h2>
        {/*
          Two photographs, at the `thumb` variant because they are drawn at about half
          width — 600px covers 390 CSS px at DPR 3 with room over. Naming the 1100px file here
          would ship four times the bytes to draw the same pixels, which is the one lever
          `unoptimized` leaves available.
        */}
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {PRODUCT_PHOTOS.map((photo) => (
            <li key={photo.file}>
              <figure>
                <Image
                  src={assetPath(`/product/thumb/${photo.file}.webp`)}
                  alt={photo.alt}
                  width={photo.width}
                  height={photo.height}
                  loading="lazy"
                  className="w-full rounded-xl border border-violet-800/60"
                />
                <figcaption className="mt-2 text-center text-xs text-violet-400">
                  {photo.caption}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Physical ↔ digital ───────────────────────────────────────────────── */}
      <section className="panel mt-10 p-5 sm:p-6" aria-labelledby="digital-heading">
        <h2
          id="digital-heading"
          className="text-sm font-bold tracking-wide text-gold-400 uppercase"
        >
          How the deck and this site fit together
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-violet-200">
          <strong className="text-violet-100">The deck is your field companion; Plantdex is
          the world it connects to.</strong> Every card in the box has a page here under the
          same number, and every page has a card. Neither is a teaser for the other.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-violet-200">
          The cards are what you carry. The site is what you keep: find a plant outdoors, log
          it here, and its card joins your collection — discovered, then learned, then
          mastered.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-violet-300">
          {/*
            THE FREE-TO-USE CLAIM USED TO BE MADE HERE TOO, AND IT IS MADE THREE TIMES ON
            THIS PAGE: in `NOT_INCLUDED`, here, and in "What the price covers". A fact
            repeated three times in one scroll reads as a thing being insisted on. It is
            argued once now, where it does actual work — next to the price it justifies —
            and this section goes back to answering only its own heading.
          */}
          What the deck adds is the thing a website cannot: {DECK_CARD_COUNT} printed cards
          in your pocket, no signal required, in the hedgerow where you actually need
          them.{' '}
          <Link href="/herbdex" className="underline underline-offset-2 hover:text-gold-400">
            Explore the collection
          </Link>{' '}
          to see what the cards connect to.
        </p>
      </section>

      {/* ── What's included ──────────────────────────────────────────────────── */}
      <section className="mt-8 grid gap-4 sm:grid-cols-2" aria-labelledby="included-heading">
        <div className="panel p-5">
          <h2
            id="included-heading"
            className="text-sm font-bold tracking-wide text-gold-400 uppercase"
          >
            What you get
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-violet-200">
            {INCLUDED.map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden className="text-gold-400">
                  &#43;
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel p-5">
          <h2 className="text-sm font-bold tracking-wide text-violet-300 uppercase">
            What there isn&rsquo;t
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-violet-300">
            {NOT_INCLUDED.map((item) => (
              <li key={item} className="flex gap-2">
                <span aria-hidden className="text-violet-500">
                  &minus;
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── What the price covers ────────────────────────────────────────────── */}
      {/*
        THE PAGE IS ASKED TO JUSTIFY A PRICE, AND THE ONLY HONEST MATERIAL IS ARITHMETIC.

        No comparison to a competitor's deck (nobody has priced one), no "normally X" anchor
        against a number that never existed, no value stack adding up invented worth. What
        there is: the owner's own price divided by a card count read from the deck, what a
        card physically carries, and what the purchase does NOT oblige anybody to.

        `pricePerCard()` returns null unless it can parse the owner's price string exactly,
        so a currency it does not understand omits this line rather than printing a figure
        in the wrong units beside a real one.

        It sits after "What you get" and before the pack-ins: the deck earns the price, the
        extras are a reason to feel good about it, and neither is the fine print below.
      */}
      <section className="panel mt-8 p-5 sm:p-6" aria-labelledby="value-heading">
        <h2 id="value-heading" className="text-sm font-bold tracking-wide text-gold-400 uppercase">
          {price ? `What ${price} covers` : 'What the price covers'}
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-violet-200">
          {perCard && (
            <>
              <strong className="text-violet-100">{perCard} a card.</strong>{' '}
            </>
          )}
          {PHYSICAL_CARD_COUNT} cards, each printed on both sides &mdash; the portrait on one,
          six fields of detail on the other. Nothing to charge, nothing to update, and no
          version of this that stops working because a signal dropped or a company folded.
        </p>

        <p className="mt-3 text-sm leading-relaxed text-violet-200">
          <strong className="text-violet-100">You are buying the object, not access.</strong>{' '}
          Plantdex online is free for everyone with or without the cards, and nothing
          here is gated behind owning one. A deck that only worked once you had paid twice
          would be a worse deck.
        </p>

        <p className="mt-3 text-sm leading-relaxed text-violet-200">
          <strong className="text-violet-100">Every card was transcribed, not scraped.</strong>{' '}
          Each of the {DECK_CARD_COUNT} species pages on this site is typed out from the
          printed card of the same number &mdash; and where a card carries an error, the site
          reproduces it faithfully and says so instead of quietly correcting it. You can check
          the whole deck before you buy any of it.
        </p>

        <p className="mt-3 text-xs leading-relaxed text-violet-400">
          Postage and any tax are confirmed on Stripe&rsquo;s own page before you pay, so
          nothing is added after the fact.
        </p>
      </section>

      {/* ── Also in the box ──────────────────────────────────────────────────── */}
      {/*
        A SEPARATE SECTION FROM "What you get", and the separation is the honest part.
        That list promises things checkable against this repository; these are pack-ins
        whose only guarantee is that the owner puts them in. Running them together would
        borrow the first list's credibility for claims it cannot cover.

        It sits AFTER the deck itself and before the order panel: a buyer should decide
        about the deck on the deck, meet the extras as a reason to feel good about it, and
        then be offered the button. Leading with the extras would sell the wrong product.
      */}
      <section className="mt-8" aria-labelledby="bonus-heading">
        <div className="panel p-5 sm:p-6">
          <h2
            id="bonus-heading"
            className="text-sm font-bold tracking-wide text-gold-400 uppercase"
          >
            Also in the box
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-violet-300">
            Every deck ships with a few extras. They are not the product and they are not why
            to buy it — they are what makes opening the envelope better than opening a box.
          </p>

          <ul className="mt-5 grid gap-5 sm:grid-cols-3">
            {BONUS_ITEMS.map((item) => (
              <li key={item.title} className="flex flex-col gap-3">
                {/*
                  TRANSPARENT ARTWORK, NOT A PURPLE RECTANGLE. The obvious way to make a
                  cut-out "blend in" is to fill its background with the page purple, and it
                  does not work here: `.panel` is a translucent color-mix sitting on a fixed
                  radial gradient, so a flat fill lands as a visibly flatter block exactly
                  where the item is. An alpha channel composites against whatever is actually
                  behind it, on the panel and on the page ground alike, and survives a theme
                  change for free.
                */}
                {item.file ? (
                  /*
                    A FRAMED PHOTOGRAPH, not a floating cut-out, and that was measured
                    rather than chosen. The cut-out path in `build:product` works well on a
                    plain contrasting backdrop; it fails on a photograph taken on a desk,
                    because the flood fill needs one backdrop colour and uneven lighting
                    gives it four different corners. Attempted on this image it removed 12%
                    of the pixels — nothing — and a saturation split did no better, the desk
                    reading 0.26 against the cards' 0.24. A rounded frame is what the
                    picture actually wants, and it reads as intentional where a bad cut-out
                    reads as a mistake.
                  */
                  <div className="overflow-hidden rounded-lg border border-violet-500/25">
                    <Image
                      src={`/product/${item.file}.webp`}
                      alt={item.alt ?? item.title}
                      width={1100}
                      height={586}
                      className="h-32 w-full object-cover"
                    />
                  </div>
                ) : (
                  /*
                    NOT YET PHOTOGRAPHED, and it says so rather than standing in a stock
                    image of a product nobody has confirmed is the one that ships. It is a
                    real state: the owner has the objects and has not pointed a camera at
                    them. `aria-hidden` because the text underneath already carries it.
                  */
                  <div
                    aria-hidden
                    className="flex h-32 w-full items-center justify-center rounded-lg border border-dashed border-violet-500/50 text-xs text-violet-400"
                  >
                    Photograph to come
                  </div>
                )}
                <div>
                  {/* Two lines reserved: one title wraps and the others do not, and without this the
    three bodies start at three different heights. */}
                  <h3 className="min-h-[2.75rem] text-sm font-bold text-violet-100 sm:min-h-[3.25rem]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-violet-300">{item.detail}</p>
                </div>
              </li>
            ))}
          </ul>

          {/*
            The non-affiliation line travels WITH the mention rather than living in the
            footer. A buyer reading "a real trading card from the game that started it" forms
            an impression right there, and a disclaimer two pages away does not reach them.
          */}
          <p className="mt-5 border-t border-violet-500/25 pt-4 text-xs leading-relaxed text-violet-400">
            {BONUS_DISCLAIMER}
          </p>
        </div>
      </section>

      {/* ── Buying ───────────────────────────────────────────────────────────── */}
      <section className="panel mt-8 p-5 sm:p-6" aria-labelledby="buy-heading">
        <h2 id="buy-heading" className="text-sm font-bold tracking-wide text-gold-400 uppercase">
          {configured ? 'Order' : 'Not on sale yet'}
        </h2>

        {configured ? (
          <>
            <div className="mt-4">
              <BuyButton href={link!} price={price!} />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-violet-400">
              Payment is taken by Stripe on their own secure page. Plantdex never sees or
              stores your card details. Apple Pay and Google Pay appear there when your
              device and browser support them.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-violet-400">
              Your delivery address, the countries this deck can be sent to, quantity, and any
              tax are all confirmed on that page before you pay.
            </p>
            <p className="mt-3 text-xs text-violet-400">
              <Link
                href="/shipping"
                className="underline underline-offset-2 hover:text-gold-400"
              >
                Shipping
              </Link>
              {' · '}
              <Link href="/returns" className="underline underline-offset-2 hover:text-gold-400">
                Returns and refunds
              </Link>
              {' · '}
              <Link
                href="/terms-of-sale"
                className="underline underline-offset-2 hover:text-gold-400"
              >
                Terms of sale
              </Link>
            </p>
          </>
        ) : (
          /*
           * THE HONEST UNCONFIGURED STATE.
           *
           * No price, no button, no "coming soon — join the waitlist" box. There is no
           * waitlist, and inventing one would be exactly the fabricated scarcity claim the
           * project rules out. The page is still worth reading: everything above it is true
           * today.
           */
          <>
            <p className="mt-3 text-sm leading-relaxed text-violet-200">
              The printed deck isn&rsquo;t for sale yet. When it is, this page is where it will
              be, with the price, the countries it ships to and the return terms all stated
              before you pay.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-violet-300">
              In the meantime the whole collection is free to use.{' '}
              <Link
                href="/herbdex"
                className="font-semibold text-gold-400 underline underline-offset-2 hover:text-gold-300"
              >
                Open the collection
              </Link>
              .
            </p>
          </>
        )}
      </section>

      {/* Standard weight, not brief: this page discusses a deck about identifying and
          preparing wild plants, which is precisely the risk the full notice exists for. */}
      <div className="mt-8">
        <SafetyNotice
          variant="standard"
          context="This deck describes wild plants, including how they have traditionally been prepared and eaten."
        />
      </div>
    </main>
  );
}
