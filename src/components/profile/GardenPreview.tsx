import Link from 'next/link';
import { getCollectibleCard } from '@/lib/deck';
import type { GardenEntry } from '@/lib/garden';
import { PlantSprite } from '../PlantSprite';

/**
 * A glimpse of the garden: up to three plants at the growth stage the real Garden draws them at, on one short strip of soil.
 * No captions: the names are the sprites' labels and the Garden has the detail. There is no separate progression behind this.
 */
export function GardenPreview({ entries }: { entries: GardenEntry[] }) {
  const shown = entries.slice(0, 3);
  return (
    <section aria-labelledby="profile-garden" className="pf-card" data-profile-garden>
      <div className="flex items-center justify-between gap-3">
        <h2 id="profile-garden" className="font-display text-lg font-extrabold text-gold-300">Growing right now</h2>
        <Link href="/garden/" className="inline-flex min-h-11 shrink-0 items-center text-sm font-bold text-gold-300 underline-offset-2 hover:underline">Visit my Garden &rsaquo;</Link>
      </div>
      {shown.length > 0 ? (
        <ul className="flex items-end justify-around gap-2">
          {shown.map((entry) => {
            const herb = getCollectibleCard(entry.herbId);
            if (!herb) return null;
            return (
              <li key={entry.herbId}>
                <Link href={`/herbdex/${herb.id}`} aria-label={herb.commonName} className="block h-12 w-12">
                  <PlantSprite herbId={herb.id} alt="" stage={entry.stage} fit className="w-full" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-violet-200">Your garden fills as you find plants.</p>
      )}
      <span aria-hidden="true" className="soil-line mt-0.5 block h-2" />
    </section>
  );
}
