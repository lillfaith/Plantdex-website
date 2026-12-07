import type { Metadata } from 'next';
import Link from 'next/link';
import { SafetyNotice } from '@/components/SafetyNotice';
import { pixelObject } from '@/lib/pixel-art';
import { PageAtmosphere } from '@/components/PageAtmosphere';
import { HABITATS, HABITAT_BLURB, HABITAT_LABEL, herbIdsInHabitat } from '@/lib/habitat';
import { GEORGIA } from '@/lib/region-species';
import { isFindable } from '@/lib/quest-board';
import { PRINTED_DECK_SIZE } from '@/lib/deck';
import { ExploreAtlas, type AtlasBand } from '@/components/explore/ExploreAtlas';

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

const CROPS: Record<string, { crop: number; flora: { name: string; width: number; left: number }[] }> = {
  woodland: { crop: 42, flora: [{ name: 'fern', width: 150, left: 244 }, { name: 'foxglove', width: 66, left: 276 }] },
  meadow: { crop: 66, flora: [{ name: 'coneflower', width: 96, left: 264 }, { name: 'rudbeckia', width: 96, left: 296 }] },
  wetland: { crop: 48, flora: [] },
  wayside: { crop: 66, flora: [] },
  garden: { crop: 66, flora: [{ name: 'phlox', width: 96, left: 268 }, { name: 'lavender', width: 90, left: 302 }] },
};
const BANDS: AtlasBand[] = ATLAS.map(({ habitat, total }) => ({
  habitat,
  label: HABITAT_LABEL[habitat],
  blurb: HABITAT_BLURB[habitat],
  total,
  recordedIds: herbIdsInHabitat(habitat).filter((id) => RECORDED.has(id)),
  ...(CROPS[habitat] ?? { crop: 48, flora: [] }),
}));

export default function LearnPage() {
  return (
    <main id="main" data-ground="midnight" data-shade="learn" className="env-play d2-explore mx-auto max-w-[520px] pb-8">
      <PageAtmosphere theme="learn" />
      <div className="px-4 pt-6">
        <h1 className="d2-display text-violet-50">Explore</h1>
        {/* Guides and reference for the deck: the vocabulary on the cards, not a course in identification. */}
        <p className="d2-sr-only sr-only">Guides and reference for the deck.</p>
      </div>
      <nav aria-label="Explore sections" className="d2-tabs mx-4 mt-2">
        <a href="#atlas" aria-current="true">Atlas</a>
        <Link href="/herbdex/research">Research</Link>
        <a href="#learn">Learn</a>
      </nav>

      <ExploreAtlas bands={BANDS} recordedTotal={RECORDED.size} deckSize={PRINTED_DECK_SIZE} />

      <section id="learn" aria-labelledby="learn-heading" className="px-4 pt-8">
        <h2 id="learn-heading" className="d2-section">Learn</h2>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {SECTIONS.map((section) => (
            <li key={section.href}>
              <Link
                href={section.href}
                style={{ ['--accent' as string]: section.accent }}
                className="learn-tile flex h-full min-h-36 flex-col items-center gap-1.5 px-3 pt-3 pb-3.5 text-center"
              >
                <span aria-hidden="true" className="learn-art block h-[72px] w-[72px]" style={{ backgroundImage: pixelObject(section.object) }} />
                <h3 className="d2-label d2-label--strong">{section.title}</h3>
                <p className="d2-cap">{section.body}</p>
              </Link>
            </li>
          ))}
        </ul>
        {/* An index page: the warning belongs on the page that actually describes methods,
            and /safety is listed above as a destination in its own right. */}
        <div className="mt-8">
          <SafetyNotice variant="brief" />
        </div>
      </section>
    </main>
  );
}
