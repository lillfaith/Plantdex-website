'use client';

import Image from 'next/image';
import Link from 'next/link';
import { collectionProgress, overallProgress } from '@/lib/collection-progress';
import { EXPANSION_CARDS, EXPANSION_MODE } from '@/lib/expansion';
import { EXPANSION_COLLECTION } from '@/lib/collection';
import { chipArt } from '@/lib/card-art';
import { useHerbdex } from '@/state/HerbdexProvider';

/**
 * The draft expansion collection on the Herbdex, rendered ONLY while the activation gate lets
 * cards in (test builds; nothing at all otherwise). Its numbers are its own: the Collection 01
 * header above keeps meaning "of 45". New cards here are found only through the camera scan.
 */
export function ExpansionSection() {
  const { state, ready } = useHerbdex();
  if (EXPANSION_CARDS.length === 0) return null;
  const rows = ready ? collectionProgress(state) : [];
  const own = rows.find((r) => r.collection.id === EXPANSION_COLLECTION.id);

  return (
    <section aria-labelledby="expansion-heading" className="panel mt-6 space-y-3 p-4" data-testid="expansion-section">
      <h2 id="expansion-heading" className="font-display text-lg font-bold text-gold-plate">
        {EXPANSION_MODE === 'active' ? `${EXPANSION_COLLECTION.name} collection` : `${EXPANSION_COLLECTION.name} · unreviewed draft`}
      </h2>
      <p className="text-xs text-violet-200">
        {EXPANSION_MODE === 'active'
          ? 'Digital cards, not printed. '
          : 'Private test cards, not printed and not for release. '}
        Found only by scanning the plant with the in-app camera; a photo from your library can help identify a plant
        but cannot collect a card.
      </p>
      {own && (
        <p className="text-sm text-violet-100" data-testid="expansion-progress">
          {own.discovered} of {own.total} discovered in this collection
        </p>
      )}
      <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
        {EXPANSION_CARDS.map((herb) => {
          const found = ready && Boolean(state.discoveries[herb.id]);
          return (
            <li key={herb.id}>
              <Link href={`/herbdex/${herb.id}`} className="block text-center text-xs text-violet-100">
                <Image
                  src={chipArt(herb)}
                  alt=""
                  width={56}
                  height={90}
                  unoptimized
                  loading="lazy"
                  className={found ? '' : 'opacity-60'}
                />
                <span className="block truncate">#{herb.cardNumber}</span>
                <span className="block truncate">{found ? herb.commonName : 'Not found'}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * A one-line switcher at the TOP of the Collection, test builds only. The draft section used to sit
 * below the 45 locked rectangles of Collection 01, so on a phone it was effectively undiscoverable
 * ("0 of 45" and nothing else). Both collections and the overall total are named here; the cards
 * themselves stay where they are. Renders nothing when the expansion gate is closed.
 */
export function ExpansionJumpBar() {
  const { state, ready } = useHerbdex();
  if (EXPANSION_CARDS.length === 0 || !ready) return null;
  const rows = collectionProgress(state);
  const all = overallProgress(state);
  return (
    <nav aria-label="Collections" data-testid="expansion-jump" className="mt-2 space-y-1.5">
      {/* The sets, as jump links. Collection 01's count is the "Collected" stat above, so it is not
          repeated here; the Expansion carries its own count because its cards sit below the grid. */}
      <div className="d2-cap flex flex-wrap items-center gap-x-4 gap-y-1 text-violet-100">
        {rows.map((r) => {
          const expansion = r.collection.id === EXPANSION_COLLECTION.id;
          return (
            <a
              key={r.collection.id}
              href={expansion ? '#expansion-heading' : '#main'}
              className="font-bold underline underline-offset-4"
            >
              {expansion ? `${r.collection.name} \u00b7 ${r.discovered}/${r.total}` : `${r.collection.shortName} (active set)`}
            </a>
          );
        })}
      </div>
      {/* The overall total is a different thing from either set, so it is a labelled pill and never a trailing clause. */}
      <p
        className="inline-flex items-center rounded-full border border-gold-500/60 bg-gold-500/[0.08] px-2.5 py-0.5 text-[0.78rem] font-bold text-gold-200"
        data-testid="expansion-overall"
      >
        All collectible cards: {all.discovered} of {all.total}
      </p>
    </nav>
  );
}
