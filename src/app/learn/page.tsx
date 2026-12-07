import type { Metadata } from 'next';
import Link from 'next/link';
import { SafetyNotice } from '@/components/SafetyNotice';
import { pixelObject } from '@/lib/pixel-art';
import { PageAtmosphere } from '@/components/PageAtmosphere';
import { HABITATS, HABITAT_BLURB, HABITAT_LABEL, herbIdsInHabitat } from '@/lib/habitat';
import { GEORGIA } from '@/lib/region-species';
import { isFindable } from '@/lib/quest-board';
import { PRINTED_DECK_SIZE } from '@/lib/deck';

/** Real counts: printed cards of each habitat class that are recorded in Georgia (confirmed or likely). */
const RECORDED = new Set(GEORGIA.filter((entry) => isFindable(entry)).map((entry) => entry.herbId));
const ATLAS = HABITATS.map((habitat) => {
  const ids = herbIdsInHabitat(habitat);
  return { habitat, total: ids.length, recorded: ids.filter((id) => RECORDED.has(id)).length };
});

export const metadata: Metadata = {
  title: 'Learn',
  description:
    'Background reading for the Plantdex deck — a glossary of herbal terminology and general guides to traditional preparation methods.',
};

const SECTIONS: {
  href: string;
  object: 'book' | 'magnifier' | 'mortar' | 'emblem';
  accent: string;
  title: string;
  body: string;
}[] = [
  { href: '/learn/plants', object: 'book', accent: '#6fcf7e', title: 'Plant library', body: 'Every plant, field guide first.' },
  { href: '/learn/glossary', object: 'magnifier', accent: '#c9a4ff', title: 'Glossary', body: 'What the words mean.' },
  { href: '/learn/preparations', object: 'mortar', accent: '#f0a95a', title: 'Preparations', body: 'How teas, tinctures and salves are made.' },
  { href: '/quests', object: 'magnifier', accent: '#80b889', title: 'Quests', body: 'Challenges to take outdoors.' },
  { href: '/journal', object: 'book', accent: '#f2a7cf', title: 'Journal', body: 'Your own field notes.' },
  { href: '/herbdex/research', object: 'emblem', accent: '#ffd45c', title: 'Research', body: 'Field research and challenges.' },
  { href: '/seasons', object: 'book', accent: '#80b889', title: 'Seasons', body: 'What is in season.' },
  { href: '/safety', object: 'emblem', accent: '#ffd45c', title: 'Herbal safety', body: 'Warnings and how to stay careful.' },
];

export default function LearnPage() {
  return (
    <main id="main" data-ground="lavender" data-shade="learn" className="mx-auto max-w-3xl px-4 py-8">
      <PageAtmosphere theme="learn" />
      <h1 className="font-display text-3xl font-extrabold text-gold-plate">Explore</h1>
      {/*
        WHAT "LEARN" MEANS HERE, WHICH IS NARROWER THAN THE WORD.

        "Background for the deck" describes a category, not a use. A first-time visitor
        reading a nav label called Learn reasonably expects to be taught plants — and this
        section teaches VOCABULARY: the words printed on the cards, the methods those words
        name, and the safety language the rest of the site is written in. Saying so is what
        stops the page being opened for the wrong reason and closed disappointed.

        IT MAY NOT OPEN WITH THE GLOSSARY'S OWN WORDS. The first draft read "What the words
        on the cards mean", and the Glossary card two lines below begins "What the words
        mean" — the same sentence twice within one screen, which reads as a stutter and makes
        the intro look like a caption for the first card rather than for all three. The nav
        label and the three destinations are unchanged; only this sentence is.
      */}
      <p className="mt-1 text-sm leading-relaxed text-violet-300">Guides and reference for the deck.</p>

      <section aria-labelledby="atlas-heading" className="mt-5">
        <h2 id="atlas-heading" className="font-display text-xl font-bold text-gold-300">Atlas</h2>
        <p className="mt-1 text-xs text-violet-300">
          Statewide records, not what grows near you. {RECORDED.size} of {PRINTED_DECK_SIZE} cards are recorded in Georgia.
        </p>
        <ul className="mt-3 space-y-2">
          {ATLAS.map(({ habitat, total, recorded }) => (
            <li key={habitat}>
              <Link href="/herbdex" className="learn-tile flex min-h-16 w-full flex-col gap-0.5 px-4 py-3">
                <span className="font-display text-lg font-bold text-gold-300">{HABITAT_LABEL[habitat]}</span>
                <span className="text-xs text-violet-200">{HABITAT_BLURB[habitat]}</span>
                <span className="text-xs font-semibold text-violet-100">
                  {recorded} of {total} {HABITAT_LABEL[habitat]} cards recorded in Georgia
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <h2 className="font-display mt-8 text-xl font-bold text-gold-300">Learn</h2>
      <ul className="mt-3 grid grid-cols-2 gap-3.5">
        {SECTIONS.map((section) => (
          <li key={section.href}>
            <Link
              href={section.href}
              style={{ ['--accent' as string]: section.accent }}
              className="learn-tile flex h-full min-h-40 flex-col items-center gap-1.5 px-3 pt-3 pb-3.5 text-center"
            >
              <span
                aria-hidden="true"
                className="learn-art block h-[72px] w-[72px]"
                style={{ backgroundImage: pixelObject(section.object) }}
              />
              <h2 className="font-display text-lg leading-tight font-bold text-gold-300">
                {section.title}
              </h2>
              <p className="text-xs leading-snug text-violet-200">{section.body}</p>
            </Link>
          </li>
        ))}
      </ul>

      {/* An index page: the warning belongs on the page that actually describes methods,
          and /safety is listed above as a destination in its own right. */}
      <div className="mt-8">
        <SafetyNotice variant="brief" />
      </div>
    </main>
  );
}
