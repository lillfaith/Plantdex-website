import type { Metadata } from 'next';
import '@/components/learn/world-landing.css';
import Link from 'next/link';
import { SafetyNotice } from '@/components/SafetyNotice';
import { pixelObject } from '@/lib/pixel-art';
import { PageAtmosphere } from '@/components/PageAtmosphere';

export const metadata: Metadata = {
  title: 'Learn',
  description:
    'Background reading for the Plantdex deck — a glossary of herbal terminology and general guides to traditional preparation methods.',
};

type TileArt = 'book' | 'magnifier' | 'mortar' | 'emblem' | 'journal' | 'seasons';
type Tile = { href: string; object: TileArt; accent: string; title: string };

/** Three rows of two, each row with one line that says what the pair is for. */
const ROWS: { caption: string; tiles: [Tile, Tile] }[] = [
  {
    caption: 'Learn what you found and keep a personal record of it.',
    tiles: [
      { href: '/learn/plants', object: 'book', accent: '#6fcf7e', title: 'Plant Library' },
      { href: '/journal', object: 'journal', accent: '#f2a7cf', title: 'Journal' },
    ],
  },
  {
    caption: 'See what to look for next and explore the herbalism behind your cards.',
    tiles: [
      { href: '/seasons', object: 'seasons', accent: '#ffd45c', title: 'Seasons' },
      { href: '/learn/preparations', object: 'mortar', accent: '#f0a95a', title: 'Preparations' },
    ],
  },
  {
    caption: 'Look up a term or open the full safety guide.',
    tiles: [
      { href: '/learn/glossary', object: 'magnifier', accent: '#c9a4ff', title: 'Glossary' },
      { href: '/safety', object: 'emblem', accent: '#ff9f9f', title: 'Herbal Safety' },
    ],
  },
];

export default function LearnPage() {
  return (
    <main id="main" data-restore="v1" className="d2-explore mx-auto max-w-[520px] pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      <PageAtmosphere theme="home" />
      <div className="px-4 pt-6 max-sm:pt-[3.25rem]">
        <h1 className="font-display text-gold-plate text-3xl font-extrabold">Explore</h1>
        {/* Guides and reference for the deck: the vocabulary on the cards, not a course in identification. */}
        <p className="d2-sr-only sr-only">Guides and reference for the deck.</p>
      </div>
      <nav aria-label="Explore sections" className="rc-tabs mx-4 mt-2">
        {/* Habitats live in World now: this opens the same page and the same progress. */}
        <Link href="/habitats/" className="rc-tab" data-explore-habitats>Habitats</Link>
        <Link href="/herbdex/research" className="rc-tab">Research</Link>
        <a href="#learn" aria-current="true" className="rc-tab rc-tab--cur">Learn</a>
      </nav>

      <section id="learn" aria-labelledby="learn-heading" className="px-4 pt-8">
        <h2 id="learn-heading" className="font-display text-xl font-extrabold text-violet-50">Learn</h2>
        <div className="mt-3 space-y-5">
          {ROWS.map((row) => (
            <div key={row.caption}>
              <ul className="grid grid-cols-2 gap-3">
                {row.tiles.map((tile) => (
                  <li key={tile.href}>
                    <Link
                      href={tile.href}
                      style={{ ['--accent' as string]: tile.accent }}
                      className="learn-tile flex h-full min-h-36 flex-col items-center gap-1.5 px-3 pt-3 pb-3.5 text-center"
                    >
                      <span aria-hidden="true" className="learn-art block h-[72px] w-[72px]" style={{ backgroundImage: pixelObject(tile.object) }} />
                      <h3 className="font-display text-lg leading-tight font-bold text-gold-300">{tile.title}</h3>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-center text-xs leading-snug text-violet-200">{row.caption}</p>
            </div>
          ))}
        </div>
        {/* An index page: the warning belongs on the page that actually describes methods,
            and /safety is listed above as a destination in its own right. */}
        <div className="mt-8">
          <SafetyNotice variant="brief" />
        </div>
      </section>
    </main>
  );
}
