import type { Metadata } from 'next';
import Link from 'next/link';
import type { Herb } from '@/lib/types';
import { DISCLAIMER, PRINTED_CARDS } from '@/lib/deck';
import { siteCautionFor } from '@/lib/card-cautions';
import { citedCardCount } from '@/lib/card-sources';
import { PlantdexIcon } from '@/components/icons/PlantdexIcon';
import { CONTAMINATION_LABEL, CONTAMINATION_WARNING } from '@/lib/foraging-safety';

export const metadata: Metadata = {
  title: 'Herbal safety',
  description:
    'The full safety information for Plantdex — the deck’s own disclaimer, how to treat identification, and where the plant information on this site comes from.',
};

/**
 * The full safety page.
 *
 * This exists so the short "Herbal Safety" notice elsewhere can be short. The brief asks
 * for LESS VISUAL DOMINANCE, NOT LESS SAFETY — so every word the deck prints is here in
 * full, and the notices that link here still carry the substance rather than reducing to
 * a bare link.
 *
 * Everything on this page is either (a) the deck's own disclaimer, verbatim, or (b)
 * general practice about how to treat wild plants — never a claim about a particular
 * species, which the cards do not support and this project does not invent.
 */

const CARDS_WITH_WARNINGS = PRINTED_CARDS.filter((herb) => herb.warning);

/**
 * Plants where the SITE adds a caution the printed card does not carry.
 *
 * Listed separately from the printed warnings rather than folded in with them, because a
 * reader holding the deck has to be able to tell which of the two they are looking at.
 * The bar for adding one is in `src/lib/card-cautions.ts`.
 */
const CARDS_WITH_SITE_CAUTIONS = PRINTED_CARDS.filter((herb) => siteCautionFor(herb));

/** General practice, deliberately species-agnostic. */
const PRACTICE = [
  {
    title: 'Identification comes before everything else',
    body: 'A card, an app, or a photograph is not an identification. Confirm any wild plant against reliable regional references and, where you can, qualified local expertise. If you are not certain, you have not identified it — and “fairly sure” is not certain.',
  },
  {
    title: 'Look-alikes are the real risk',
    body: 'Several common plants have look-alikes that range from unpleasant to deadly, and the resemblance is often closest at exactly the growth stage people go looking. Where a card in this deck prints a warning about a look-alike, that warning is shown on the plant’s page before anything else.',
  },
  {
    title: 'A possible match is a guess',
    body: 'Plant ID suggests what a plant might be. It can be wrong, and a card preview is only a picture of a card. Neither confirms a species, and neither says a plant is safe to touch, eat or use.',
  },
  {
    title: 'Finding is not the same as using',
    body: 'This site is built around recording plants you have found. Logging a discovery is a note that you saw something; it is not a confirmation that you identified it correctly, and it never makes a plant safe to eat, drink, or apply to skin.',
  },
  {
    title: 'Traditional use is history, not evidence',
    body: 'The cards describe how plants have been used traditionally and historically. That a practice is old does not mean it works, and does not mean it is safe. Where a plant has been studied, that research is a separate matter and is cited separately.',
  },
  {
    title: 'Some people need to be more careful than others',
    body: 'Plants interact with medications and with existing conditions. The deck’s own disclaimer singles out pregnancy, nursing, taking medication, and having a medical condition — speak to a healthcare professional first in any of those cases.',
  },
  {
    title: 'Allergies do not announce themselves',
    body: 'A plant that is fine for most people can still cause a reaction in you, including on skin contact alone. Reactions can also appear on a later exposure after an uneventful first one.',
  },
  {
    // THE CONTAMINATION SENTENCE LIVES HERE AND NOT IN A SECTION OF ITS OWN. This item already
    // existed and already made this point in general terms; adding a second block beside it
    // saying the same thing more sharply is how the full disclaimer ended up on three pages
    // and stopped being read.
    //
    // IT IS NOW THE WHOLE ITEM, at 203 characters against a 250 budget. It previously carried
    // the warning PLUS two more sentences — roadsides and residues, then foraging rules and
    // leaving enough of the patch — and ran past 600. What came out to meet the budget was the
    // legality-and-etiquette half, which is a different subject from contamination and reads
    // perfectly well as an item of its own if it is wanted back.
    title: 'Where you pick matters as much as what',
    body: `${CONTAMINATION_LABEL}: ${CONTAMINATION_WARNING}`,
  },];

export default function SafetyPage() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="mb-2">
        <Link href="/" className="-ml-2 inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-violet-300 hover:text-gold-400">
          ← Plantdex
        </Link>
      </nav>

      <h1 className="font-display flex items-center gap-3 text-3xl font-extrabold text-gold-plate">
        <PlantdexIcon name="safety" className="shrink-0 text-2xl text-gold-400" />
        Herbal safety
      </h1>
      <p className="mt-1 text-sm text-violet-300">
        The full version of the notice you see around the site.
      </p>

      {/* The deck's own words, first and unedited. */}
      <section
        aria-labelledby="deck-disclaimer"
        className="panel mt-6 border-gold-500/40 bg-gold-500/[0.06] p-5"
      >
        <h2
          id="deck-disclaimer"
          className="text-sm font-bold tracking-wide text-gold-400 uppercase"
        >
          The deck’s disclaimer
        </h2>
        <p className="mt-1 text-xs text-violet-400">
          Printed on card #47, reproduced here word for word.
        </p>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-violet-100">
          <p>{DISCLAIMER.main}</p>
          <p>{DISCLAIMER.availability}</p>
        </div>
      </section>

      <section aria-labelledby="practice-heading" className="mt-8">
        <h2 id="practice-heading" className="font-display text-xl font-bold text-gold-plate">
          How to treat a wild plant
        </h2>
        <p className="mt-1 text-sm text-violet-300">
          General practice, not advice about any particular species.
        </p>
        <div className="mt-4 space-y-3">
          {PRACTICE.map((item) => (
            <article key={item.title} className="panel p-5">
              <h3 className="text-sm font-bold text-gold-300">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-violet-200">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      {CARDS_WITH_WARNINGS.length > 0 && (
        <section aria-labelledby="warnings-heading" className="mt-8">
          <h2 id="warnings-heading" className="font-display text-xl font-bold text-gold-plate">
            Warnings printed in this deck
          </h2>
          <p className="mt-1 text-sm text-violet-300">
            {CARDS_WITH_WARNINGS.length === 1
              ? 'One card in the deck carries a printed warning.'
              : `${CARDS_WITH_WARNINGS.length} cards in the deck carry a printed warning.`}{' '}
            Each is shown on that plant’s page above anything else, and is never hidden
            behind a tap — including while the card is still undiscovered.
          </p>
          <WarningList
            items={CARDS_WITH_WARNINGS.map((herb) => ({ herb, text: herb.warning! }))}
          />
        </section>
      )}

      {CARDS_WITH_SITE_CAUTIONS.length > 0 && (
        <section aria-labelledby="site-cautions-heading" className="mt-8">
          <h2 id="site-cautions-heading" className="font-display text-xl font-bold text-gold-plate">
            Cautions this site adds
          </h2>
          <p className="mt-1 text-sm text-violet-300">
            {CARDS_WITH_SITE_CAUTIONS.length === 1
              ? 'One plant carries a caution that its card does not print.'
              : `${CARDS_WITH_SITE_CAUTIONS.length} plants carry a caution their cards do not print.`}{' '}
            The deck is printed, so where a well-documented risk is missing from a card, the
            site is the only place it can be said. Each is shown on that plant’s page at the
            same weight as a printed warning, and labelled as added here so the card in your
            hand is never misquoted.
          </p>
          <WarningList
            items={CARDS_WITH_SITE_CAUTIONS.map((herb) => ({
              herb,
              text: siteCautionFor(herb)!,
            }))}
          />
        </section>
      )}

      {/* Where the information comes from — part of Update 3's citation work, and the
          honest answer to "how do you know this?" for a product about plants. */}
      <section aria-labelledby="sources-heading" className="mt-8">
        <h2 id="sources-heading" className="font-display text-xl font-bold text-gold-plate">
          Where the plant information comes from
        </h2>
        <div className="panel mt-4 space-y-3 p-5 text-sm leading-relaxed text-violet-200">
          {/*
            "THE PHYSICAL CARD" WAS TRUE OF THE WHOLE SITE AND STOPPED BEING SO AT CARD #48.
            Field Cards are digital-only and earned with XP, so a sentence promising every
            field on the site came off a printed card was, for eight of them, describing an
            object that does not exist. The transcription rule itself is unchanged and applies
            to both — FIELD_CARD_ISSUES records errors on Field Card artwork exactly as
            KNOWN_CARD_ISSUES does for the deck — so what needed naming was the SOURCE, not
            the standard. Same fix as the provenance chip on every card page, and the two must
            keep saying the same thing.
          */}
          <p>
            Every plant field on this site — traits, compounds, taste, preparations, usable
            parts, season, encounter rate — is transcribed directly from that plant’s own
            Plantdex card, including the card’s own wording. For Collection 01 that card is the
            printed one in the deck; Field Cards are digital-only Plantdex cards earned with
            XP, and have no printed counterpart. Nothing presented as the card’s own text has
            been added, expanded or paraphrased.
          </p>
          <p>
            Where a card contains an error, it is transcribed as printed and recorded
            separately rather than quietly corrected, so the site and the deck in your hands
            never disagree.
          </p>
          <p>
            The site does add three things, and each says so where it appears: a note on
            the cards with a known printing error; on the few plants where a
            well-documented risk is missing from the card, a caution labelled as added
            here; and on every plant, field notes on how to recognise it, where it grows
            and what it is commonly confused with — none of which any card prints. Anything
            the site adds is separate from the transcription, never mixed into it, and
            carries its own sources rather than borrowing the card&rsquo;s.
          </p>
          <p>
            A citation only appears on this site once a person has opened the source and
            confirmed it supports what it is attached to. Unverified references are held
            outside the site entirely rather than shown with a caveat — a half-shown citation
            still borrows the credibility of a real one.
          </p>
          <p>
            {citedCardCount()} of the {PRINTED_CARDS.length} plants now carry independent references,
            checked that way, under “Sources” on their page, along with a note on how strong
            the evidence behind that card actually is. They cite the plant as a whole rather
            than any one section, so a section of a card is still transcription unless it
            says otherwise.
          </p>
          <p className="text-violet-300">
            The remaining three cite only the deck: two are held while their printed backs are
            being checked, and one is a card whose back belongs to another plant entirely.
            References will appear on them as that work is done, not before.
          </p>
        </div>
      </section>

      <p className="mt-8 text-center text-xs text-violet-400">
        Plantdex is an educational product. It does not diagnose, treat, or prescribe, and
        nothing on this site is a substitute for professional medical advice.
      </p>
    </main>
  );
}

/**
 * The list of plants carrying a warning, linked to their pages.
 *
 * Shared by the printed-warning and site-caution sections so the two read identically —
 * what separates them is the heading and the sentence above, which is where the
 * distinction actually matters.
 */
function WarningList({ items }: { items: { herb: Herb; text: string }[] }) {
  return (
    <ul className="mt-4 space-y-2">
      {items.map(({ herb, text }) => (
        <li key={herb.id}>
          <Link
            href={`/herbdex/${herb.id}`}
            className="panel flex items-start gap-3 p-4 transition-colors hover:bg-plum-600/50"
          >
            <PlantdexIcon name="safety" className="mt-0.5 shrink-0 text-lg text-stat-temp" />
            <span className="min-w-0 break-words">
              <span className="block text-sm font-bold text-violet-100">
                {herb.commonName}{' '}
                <span className="font-normal text-violet-400 tabular-nums">
                  · Card #{String(herb.cardNumber).padStart(2, '0')}
                </span>
              </span>
              <span className="block text-sm text-violet-200">{text}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
