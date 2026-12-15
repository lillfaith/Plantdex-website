import Link from 'next/link';
import Image from 'next/image';
import { PRINTED_DECK_SIZE, getPrintedCard, printedCardsInDeckOrder } from '@/lib/deck';
import { SafetyNotice } from '@/components/SafetyNotice';
import { DeckCta } from '@/components/shop/DeckCta';
import { DonateButton } from '@/components/support/DonateButton';
import { PlantSprite } from '@/components/PlantSprite';
import { CardShowcase } from '@/components/game/CardShowcase';
import { assetPath } from '@/lib/asset-path';
import { PlantdexIcon } from '@/components/icons/PlantdexIcon';
import { TakeTourButton } from '@/components/start/TakeTourButton';
import { HomeQuestEntry } from '@/components/start/HomeQuestEntry';
import { ReturningHome } from '@/components/herbdex/ReturningHome';
import { FirstQuestCard } from '@/components/herbdex/FirstQuestCard';
import { FirstTimeHome, HomeFirstTimeGate } from '@/components/herbdex/FirstTimeHome';
import { EYEBROW } from '@/components/ui/accents';
import { CardOfTheDay } from '@/components/coins/CardOfTheDay';
import { CommunityInvite } from '@/components/community/CommunityInvite';
import { PageAtmosphere } from '@/components/PageAtmosphere';

/**
 * The four species whose creatures lead the landing page.
 *
 * They are also the four with authored growth stages, which is not a coincidence: these
 * are the characters the project is furthest along with, so they are the ones worth
 * putting first. Kept as a named list rather than "the first four in deck order" so that
 * adding a card can never silently change what the front page shows.
 */
const HERO_CREATURES = [
  'taraxacum-officinale',
  'trifolium-pratense',
  'achillea-millefolium',
  'viola-sororia',
] as const;

/**
 * The five cards in the showcase fan.
 *
 * FIVE, BECAUSE FOUR OF THEM HAVE TO SIT BEHIND THE FIFTH. `CardShowcase` holds one card out
 * and fans the rest, so the list length is the fan's own geometry rather than a round number.
 *
 * Chosen for spread rather than for favourites: #01 Dandelion (Common, and the first card
 * anybody meets), #08 Nettle, #14 Plantain — the Backyard Collection's own plant, and about
 * as findable as a wild medicinal gets — #33 Yarrow (Rare) and #45 Oak (Epic). Three tiers,
 * five different card grounds, and every one of them prints at least three Healing Traits,
 * which is what the fan deals out underneath. Rendered in DECK ORDER, so Dandelion is the
 * card held when the page loads.
 *
 * A NAMED LIST RATHER THAN "the first five in deck order", for the same reason
 * `HERO_CREATURES` is one: adding a card to the deck must never silently change what the
 * front page shows.
 */
const SHOWCASE_CARDS = [
  'taraxacum-officinale',
  'urtica-dioica',
  'plantago-major',
  'achillea-millefolium',
  'quercus-spp',
] as const;

/**
 * Landing page.
 *
 * Deliberately NOT a storefront, even now that /shop exists. The front page introduces the
 * deck and routes into the Herbdex; selling happens on its own page, reached by one restrained
 * CTA below the explainer. AGENTS.md forbids placeholder text and fabricated shipping or
 * inventory claims, which is why nothing here quotes a price or a delivery time — /shop reads
 * both from configuration and says the deck is not on sale when they are unset.
 */
export default function HomePage() {
  const showcase = printedCardsInDeckOrder().filter((herb) =>
    SHOWCASE_CARDS.includes(herb.id as (typeof SHOWCASE_CARDS)[number]),
  );

  const creatures = (
    <>
        {/*
          The creatures, at full size and full growth.

          These are the deck's own characters and they are the most distinctive thing the
          project has, so they lead — a row of them animating is what a visitor should meet
          first. Deliberately the FLOWERING stage of each: the front page is the invitation,
          and a seedling would be advertising the least of what is here.

          Four species with four different colours — gold, rose, cream, violet — chosen so
          the row reads as a set rather than as four of the same plant.

          ONE ROW AT EVERY WIDTH, never wrapping. Wrapping was the first attempt and on a
          390px phone it stacked them one per line: a full screen of creatures that pushed
          the call to action below the fold and left the last one behind the bottom nav.
          Each sits in an equal flex column and scales to it, which `PlantSprite`'s `fit`
          now supports while still animating.
        */}
        <ul
          aria-label="Plant characters from the deck"
          className="home-hero-comp mx-auto mt-4 flex w-full max-w-[11.5rem] items-end justify-center gap-1.5"
        >
          {HERO_CREATURES.map((herbId) => {
            const herb = getPrintedCard(herbId);
            if (!herb) return null;
            return (
              <li key={herbId} className="min-w-0 flex-1">
                <Link
                  href={`/herbdex/${herb.id}`}
                  className="flex flex-col items-center rounded-2xl px-1 py-1 transition-transform hover:-translate-y-1 motion-reduce:hover:translate-y-0"
                >
                  {/*
                    A LIT PATCH OF GROUND UNDER EACH CREATURE. Every sprite is authored on a
                    shared ground line, so they were already standing on something; the page
                    just did not draw it, and four characters floating on a gradient read as
                    stickers. An ellipse behind the feet is the cheapest way to say "this one
                    is standing here" — green, because the ground in this world is.
                  */}
                  <span className="relative block w-full">
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-[4%] -bottom-1 -z-10 h-6 rounded-[50%] bg-band-leaf/35 blur-md sm:h-8"
                    />
                    <PlantSprite
                      herbId={herb.id}
                      alt={`Pixel-art character for ${herb.commonName}`}
                      fit
                      className="w-full drop-shadow-[0_6px_16px_rgba(23,16,28,0.6)]"
                    />
                  </span>
                  {/*
                    THE NAME IS A PLATE FROM `sm` UP, AND A BARE LABEL BELOW IT. The plate's
                    padding and border cost about 22px, and at 390px four columns have none
                    to spare: it shipped reading "Dandeli...", "Red Clo...", "Wild Vio...".
                    A decoration that eats the word it decorates is not a decoration, so on a
                    phone the label goes back to what it was.
                  */}
                  <span className="home-hero-name sr-only mt-2 max-w-full text-center text-[0.72rem] leading-tight font-semibold text-violet-200 min-[360px]:text-[0.8rem] sm:mt-2 sm:rounded-full sm:border sm:border-gold-500/35 sm:bg-plum-800/70 sm:px-2.5 sm:py-0.5 sm:text-xs">
                    {herb.commonName}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

    </>
  );
  const introCopy = (
    <>
        {/* Species count, not card count: the printed deck is 47 cards because it also
            carries an icon guide and a disclaimer. /shop states both; saying "45-card deck"
            here and "47 in all" there is the kind of small inconsistency a buyer notices. */}
        {/*
          THE RULES ARE PART OF THE EYEBROW, not a separate ornament. They fade out at the
          far end rather than stopping, so the line reads as light catching an edge instead
          of as a border somebody drew. `aria-hidden` on both: the sentence is the content.
        */}
        <p className="home-hero-eyebrow flex items-center justify-center gap-3 max-sm:pt-8 text-xs font-bold tracking-[0.25em] text-violet-300 uppercase">
          <span
            aria-hidden="true"
            className="hidden h-px w-16 bg-gradient-to-r from-transparent to-gold-500/50 sm:block"
          />
          {PRINTED_DECK_SIZE} illustrated species
          <span
            aria-hidden="true"
            className="hidden h-px w-16 bg-gradient-to-l from-transparent to-gold-500/50 sm:block"
          />
        </p>
        <p className="home-hero-tagline mx-auto mt-4 max-w-xl text-base leading-relaxed text-violet-200 sm:text-lg">
          Common wild medicinal plants around you, as a collectible deck.
        </p>

        {/* A rule with a sparkle on it: the break between the promise and the characters. */}
        <div aria-hidden="true" className="home-hero-divider mx-auto mt-5 flex max-w-sm items-center gap-3">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-band-leaf/45" />
          <PlantdexIcon name="sprout" className="text-sm text-gold-400" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-band-leaf/45" />
        </div>

    </>
  );

  return (
    <main id="main" data-restore="v1" className="mx-auto max-w-5xl px-4 pt-2 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:py-16">
      <PageAtmosphere theme="home" />
      <noscript><style>{`.ff-gate{opacity:1!important}`}</style></noscript>
      <section className="text-center">
        {/* HEADER ROW: the small crest on the left; the trophy and profile marks are the shell's fixed corner pair on the right, so all three share one row. */}
        <div data-home-header="true" className="home-top flex min-h-[54px] items-center justify-start pr-[7.5rem] text-left">
        {/*
          THE LOGO IS THE HEADING, not a picture above one. The badge already carries the
          word, so rendering both would print "Plantdex" twice at the top of the page and
          leave a screen reader hearing it twice as well. The <h1> keeps its place in the
          document outline and the alt text carries the name; `priority` because this is
          the largest element in the first viewport and lazy-loading it would hand a
          visitor an empty hero for a beat.
        */}
        {/*
          THE GLOW IS BEHIND THE BADGE, NOT ON IT. A drop-shadow on the image would trace the
          crest's own outline and read as a sticker; a soft radial behind it reads as the
          thing being lit. Blurred, gold, and well under the badge's own brightness so the
          art stays the brightest thing on the page.
        */}
        {/*
          A QUARTER SMALLER THAN IT SHIPPED, AND THE GLOW CAME WITH IT. 160 -> 120 and
          208 -> 156, which is 0.75 exactly rather than the nearest tidy Tailwind step: the
          badge is the page's own name, and a logo resized by eye is the one element a
          visitor compares against every other version of it they have seen.

          The radial behind it moved by the same factor (44 -> 33, 56 -> 42). It was tuned
          to sit just outside the crest, so leaving it at full size would have turned a lit
          badge into a badge with a halo around it — the sticker read the glow exists to
          avoid.

          The asset itself is untouched, and this is its only instance in the app: the
          favicon is `src/app/icon.png`, a separate file, and the nav badge is the player's
          own avatar rather than the logo.
        */}
        <h1 className="home-hero-logo relative">
          <span className="sr-only">Plantdex</span>
          <span
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 -z-10 h-33 w-33 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-500/15 blur-2xl sm:h-42 sm:w-42"
          />
          <Image
            src={assetPath('/plantdex-logo.webp')}
            alt=""
            aria-hidden="true"
            width={640}
            height={683}
            priority
            className="h-auto w-[3.25rem] sm:w-39"
          />
        </h1>
        </div>
        <HomeFirstTimeGate first={<>{introCopy}{creatures}<FirstTimeHome deck={<DeckCta placement="home" />} /><CardOfTheDay className="mx-auto mt-4 max-w-md" /></>} returning={<ReturningHome creatures={creatures} deck={<DeckCta placement="home" />} />}>
        {introCopy}
        {creatures}
        {/* FIRST FIND LEADS. The existing starter objective (the `first-find` achievement and its Amber Ring frame),
            shown to a player with no discoveries and nobody else: it renders nothing once a find exists. It links to /scan
            and pays nothing itself; no new progression. */}
        <div className="mx-auto max-w-md text-left">
          <FirstQuestCard browse />
        </div>

        {/*
          THE BUY BUTTON LEADS, AND IT IS THE PAGE'S ONLY ONE.

          It used to sit at the very bottom, under the note from the creator — the last thing
          before the end of a long page. It is now the first action, above the two free ones.

          MOVED, NOT DUPLICATED. The footer already carries a quiet second link to /shop on
          every page, and `DeckCta`'s own note gives the reason a third would be wrong: a site
          with 45 plant pages that puts a buy prompt on every panel reads as an advertisement,
          which is the opposite of what makes somebody trust it enough to buy. The `home`
          placement kept its single instance and its analytics goal; only its position changed.

          THE LABEL STILL DERIVES FROM `isCommerceLive()`. This page used to carry a sentence
          about the sale state and carries a button instead, so the honesty that sentence
          provided has to come from the button: with the Stripe variables unset, or terms still
          draft, it reads "See the deck" and offers to sell nothing. That is the failure this
          repository has shipped three times in one direction or the other, and `shop.test.ts`
          guards it.

          WHAT WENT WITH THE SENTENCE. It also said the digital Plantdex is FREE — a fact a
          stranger cannot otherwise tell from this page, and one now stated only on /shop,
          which is the wrong side of the question. Raised with the owner rather than quietly
          kept, and it matters more with the button leading than it did with it below.
        */}
        {/*
          CENTRED ON THE BUTTON, NOT ON THE BLOCK, and the two are not the same thing here.
          The CTA is a button with a line of copy under it, so an equal margin top and bottom
          leaves the BUTTON high: measured at 24px above and 48px below, because the companion
          line and its gap occupy 24 of that lower space before the next element starts.

          40 above and 16 below puts 40px either side of the button itself. The lower figure is
          the one doing the work and it cannot go much below 16 — the companion line belongs to
          the button, and crowding it against the sentence underneath would group it with the
          wrong element.
        */}
        <div className="mt-3">
          <DeckCta placement="home" />
        </div>

        {/*
          THE LOOP, IN ONE SENTENCE, WHERE THE DECISION IS MADE.

          Everything below this explains the product properly — the three numbered steps, the
          showcase, the note from the creator. All of it is below the fold on a 390px phone,
          and a stranger who cannot tell what this IS does not scroll to find out. Four short
          clauses naming the four things the navigation is made of is what the page owed them
          before the buttons, not after.

          Deliberately one line and not a panel: the brief here was "do not make the homepage
          busier", and a bordered explainer between the creatures and the call to action would
          be exactly that.
        */}
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-violet-200">
          Find plants outside. Scan them. Build your collection. Learn each card and grow your
          Garden.
        </p>

        {/*
          TWO WAYS IN, BECAUSE THERE ARE TWO PEOPLE HERE.

          "Explore the collection" is for somebody at a table with the deck. "Identify a plant"
          is for somebody standing in front of something they cannot name, which is the whole
          reason this is a field guide and not a website. That second person had no route in
          from the front page at all, and the one entry point that existed sat near the bottom
          of the Herbdex — measured at y=563 on a 390x720 phone with the nav floor at 662, so
          barely a strip of it cleared the bar.

          SCAN NOW CARRIES THE GRADIENT, AND THE ORDER IS THE ARGUMENT. The Herbdex led here
          for as long as the deck was the product. It is not what a first-time visitor can
          DO: arriving with no deck and no discoveries, "Explore the collection" opens a wall of
          45 silhouettes and a progress bar reading 0%, which is the collection at its least
          legible. Identifying something growing is the one action that works on the first
          visit and produces the first card — so it takes the primary treatment, and the
          collection becomes the outlined peer rather than the other way round.

          The classes are swapped between the two links; neither treatment is new.
        */}
        {/*
          ONE SCALE THROUGH THE HERO, and the gaps shrink as the things either side of them get
          more closely related:

            32  subtitle to the creatures          a section change
            48  creatures to BUY                   the largest gap on the page, and what
                                                   isolates the buy signal
             8  BUY to its line                    the line belongs to the button
            24  that line to the loop sentence     leaving the buy group
            16  loop sentence to the buttons       the sentence introduces them
            12  between the two buttons            one pair

          The 48 above and 8+16+24 below also keep the button optically centred between the
          creatures and the sentence, which is where it was put deliberately.
        */}
        <div className="mx-auto mt-3 flex max-w-md scroll-mb-28 flex-row items-stretch justify-center gap-2">
          <Link
            href="/scan"
            className="flex min-h-12 flex-1 items-center justify-center rounded-full bg-gradient-to-r from-gold-500 to-pink-accent px-3 text-center text-sm leading-tight font-bold text-violet-deep shadow-card transition-transform hover:scale-[1.03] motion-reduce:hover:scale-100 sm:px-6 sm:text-base"
          >
            Identify a plant
          </Link>
          <Link
            href="/herbdex"
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-gold-500/70 bg-plum-800/60 px-3 text-center text-sm leading-tight font-bold text-gold-300 transition-colors hover:bg-plum-700 sm:px-6 sm:text-base"
          >
            Explore the collection
          </Link>
        </div>
        {/* THE REGIONAL QUEST ENTRY (owner decision 2026-11-27): one prominent card under the two free actions, below the buy button's group. */}
        <div className="mx-auto mt-4 max-w-md">
          <HomeQuestEntry />
        </div>
      </HomeFirstTimeGate>
      </section>

      <section aria-labelledby="cards-heading" className="mt-14">
        <h2
          id="cards-heading"
          className="text-center text-xs font-bold tracking-[0.2em] text-violet-300 uppercase"
        >
          Cards from the deck
        </h2>
        {/* One quiet line, well below the hero. The primary action on this page is still
            getting the deck; this only says the world could get bigger. */}
        <p className="mx-auto mt-2 max-w-lg text-center text-sm text-violet-400">
          The first Plantdex collection begins with {PRINTED_DECK_SIZE} plants — with room for the
          world to grow.
        </p>
        {/*
          A HAND OF CARDS, NOT A GRID OF THEM. See `CardShowcase` for the whole argument; in
          short, a uniform grid of product images is how a catalogue presents stock, and this
          is the page that has to make somebody want to collect these.

          THE RARITY AURA CAME OFF, AND THAT IS A DECISION RATHER THAN A CASUALTY. The
          showcase lights the card you are LOOKING AT, in gold, and rarity has no business in
          that signal: Common is 21 of the 45 cards and has no aura at all, so a tier glow
          cannot say "this is the one in front" without promoting every featured Common to
          Uncommon. The tier is still named under the fan and the aura still does its job in
          the Herbdex grid, where the cards sit side by side and the comparison is the point.
        */}
        <div className="mt-5">
          <CardShowcase cards={showcase} />
        </div>
      </section>

      {/*
        HOW TO USE THE SITE — which is not the same thing this section used to say.

        It read "Learn the card / Find it outside / Log the find", and every word of that
        assumed a deck already in your hands. The deck is not on sale yet, so step one was
        something almost nobody arriving here could do, and the scanner — the one thing any
        visitor can use immediately, and now the second item in the nav — went unmentioned
        on the page that is supposed to explain the product.

        So it describes the loop a stranger can actually start: photograph something, see
        what Plantdex makes of it, keep the result. The deck is still the destination (the
        showcase sits above and the CTA below); it is no longer the PREREQUISITE.

        AND IT IS NOT THREE PANELS ANY MORE. It was three identical bordered boxes, which is
        the same thing the mastery track was criticised for — it says "here are three boxes"
        rather than "here is a route". The numbered nodes survive because this genuinely is a
        sequence, which is the only thing that earns numbering; the boxes do not.

        STEP 2 IS WORDED THE WAY IT IS ON PURPOSE. "It suggests a species. You decide whether
        it looks right" is the honest description of a photographic identifier, and putting
        that in the hook rather than only in a notice is what keeps the invitation and the
        caution from contradicting each other.
      */}
      <section aria-labelledby="how-heading" className="mt-14">
        <h2
          id="how-heading"
          className="font-display text-center text-2xl font-bold text-gold-plate"
        >
          Point your phone at a weed
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-center text-sm text-violet-300">
          That is the whole game.
        </p>
        <p className="mt-1 text-center">
          <TakeTourButton />
        </p>
        <ol className="mx-auto mt-7 grid max-w-3xl gap-7 sm:grid-cols-3 sm:gap-5">
          {[
            {
              step: '1',
              title: 'Snap it',
              body: 'A leaf, a flower, or the whole plant. Anything growing.',
            },
            {
              step: '2',
              title: 'Plantdex has a go',
              body: 'It suggests a species. You decide whether it looks right.',
            },
            {
              step: '3',
              title: 'Keep it either way',
              body: `${PRINTED_DECK_SIZE} species have a card. Everything else becomes a seed packet.`,
            },
          ].map((item) => (
            <li key={item.step} className="text-center sm:text-left">
              <span className="font-display inline-flex h-8 w-8 items-center justify-center rounded-full bg-gold-500 text-sm font-bold text-violet-deep">
                {item.step}
              </span>
              <h3 className="mt-3 font-bold text-violet-100">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-violet-300">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/*
        A NOTE FROM THE CREATOR, AND THE RESTRAINT IS THE POINT.

        It sits here — after the explanation, before the shop CTA — so it reaches somebody who
        has read what Plantdex is and is still interested, rather than a stranger who has not
        yet been told. Not in the hero, where it would be a pitch.

        NO SURFACE, DELIBERATELY. No panel, no border, no background, no card. A card would
        make this an element of the product; the absence of one is what lets it read as a
        person speaking. The only separation is a short pixel rule — the deck's own divider,
        already in globals.css — because a box here would undo the whole effect.

        The words are the author's own and are not ours to tune. Two changes were made, both
        approved by them explicitly: a missing "as", and Plantdex capitalised to match every
        other user-facing instance in the app.
      */}
      <section aria-labelledby="note-heading" className="mt-14">
        <div aria-hidden="true" className="pixel-rule mx-auto w-16" />
        <h2
          id="note-heading"
          className={`mt-4 flex items-center justify-center gap-1.5 text-center ${EYEBROW} text-violet-300`}
        >
          <PlantdexIcon name="sprout" className="text-sm text-gold-400" aria-hidden="true" />
          A note from the creator
        </h2>
        {/* Left-aligned inside a centred column: four sentences centred would be ragged on
            both edges and harder to read at 390px, while the eyebrow above still anchors it. */}
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-violet-300">
          Thank you for giving time to this project. I find great purpose in helping people
          discover how useful and unique the plants under them are, each with their own secret
          abilities and traits. I hope you enjoy collecting each one as much as I did and
          growing your Plantdex collection, slowly growing more familiar with your surroundings
          and these gifts from God.
        </p>
        {/*
          THE ONLY PLACE ON THE SITE THAT ASKS FOR A DONATION, and it renders nothing until a
          destination is configured — see `src/lib/support.ts`. It belongs under the note
          rather than in the hero: the hero's job is the one dominant action, and a second
          money prompt up there would split it.
        */}
        <DonateButton />
      </section>


      <CommunityInvite className="mx-auto mt-6 max-w-md" />

      <div className="mt-14">
        <SafetyNotice variant="brief" />
      </div>
    </main>
  );
}
