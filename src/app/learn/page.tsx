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
    <main id="main" data-restore="v1" className="d2-explore mx-auto max-w-[520px] pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      <PageAtmosphere theme="home" />
      <div className="px-4 pt-6">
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
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {SECTIONS.map((section) => (
            <li key={section.href}>
              <Link
                href={section.href}
                style={{ ['--accent' as string]: section.accent }}
                className="learn-tile flex h-full min-h-36 flex-col items-center gap-1.5 px-3 pt-3 pb-3.5 text-center"
              >
                <span aria-hidden="true" className="learn-art block h-[72px] w-[72px]" style={{ backgroundImage: pixelObject(section.object) }} />
                <h3 className="font-display text-lg leading-tight font-bold text-gold-300">{section.title}</h3>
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
      </section>
    </main>
  );
}
