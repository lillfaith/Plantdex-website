'use client';

import Link from 'next/link';
import { assetPath } from '@/lib/asset-path';
import { useHerbdex } from '@/state/HerbdexProvider';

export type AtlasBand = {
  habitat: string;
  label: string;
  blurb: string;
  total: number;
  /** Ids of this habitat's printed cards that Georgia's records cover. */
  recordedIds: string[];
  /** Pixel panorama crop (px at the 390 reference) and the approved flora standing in it. */
  crop: number;
  flora: { name: string; width: number; left: number }[];
};

/**
 * The Atlas: five full-width habitat bands (approved d2 environment art), each with the real Georgia
 * record count and how many of those the player has actually discovered. Statewide records, never
 * "what grows near you". Reads discoveries only; writes nothing and awards nothing.
 */
export function ExploreAtlas({ bands, recordedTotal, deckSize }: { bands: AtlasBand[]; recordedTotal: number; deckSize: number }) {
  const { ready, isDiscovered } = useHerbdex();
  const mine = (ids: string[]) => (ready ? ids.filter((id) => isDiscovered(id)).length : 0);
  const allRecorded = bands.flatMap((b) => b.recordedIds);
  const collected = mine(Array.from(new Set(allRecorded)));

  return (
    <section id="atlas" aria-labelledby="atlas-heading" className="d2-atlas">
      <div className="d2-atlas__scope">
        <h2 id="atlas-heading" className="font-display text-xl leading-tight font-extrabold text-violet-50">
          {recordedTotal} of {deckSize} deck plants recorded in Georgia
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-violet-200">
          Statewide records, not what grows near you.
          {ready && (
            <>
              {' '}You have collected <b className="font-bold text-violet-50">{collected}</b> of these {recordedTotal}.
            </>
          )}
        </p>
      </div>
      <ul className="d2-atlas__list">
        {bands.map((band) => (
          <li key={band.habitat}>
            <Link
              href="/herbdex"
              className="d2-band"
              aria-labelledby={`atlas-${band.habitat}`}
              onClick={() => {
                // Open the Collection already filtered to this habitat (same session key the grid restores from).
                try {
                  sessionStorage.setItem('plantdex.collection.view', JSON.stringify({ habitat: band.habitat }));
                } catch {
                  /* storage unavailable: the Collection simply opens unfiltered */
                }
              }}
            >
              <span className="d2-band__art" style={{ ['--crop' as string]: band.crop }} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export, pixel art, sized by CSS */}
                <img className="d2-band__pano" src={assetPath(`/env/habitats/habitat-${band.habitat}.png`)} alt="" />
                {band.flora.map((f) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={f.name} className="d2-band__flora" src={assetPath(`/env/habitats/flora-${f.name}.png`)} alt="" style={{ width: `${(f.width / 390) * 100}%`, left: `${(f.left / 390) * 100}%` }} />
                ))}
                <span className="d2-band__fade" />
                <span className="d2-band__name font-display text-3xl font-extrabold text-gold-plate" id={`atlas-${band.habitat}`}>{band.label}</span>
              </span>
              <span className="d2-band__txt">
                <span className="d2-band__count">
                  <b>{band.recordedIds.length} of {band.total}</b> {band.label} cards are recorded in Georgia
                </span>
                <span className="d2-band__note">
                  {band.blurb}
                  {ready && (
                    <span className="d2-band__mine"> You have collected {mine(band.recordedIds)} of them</span>
                  )}
                </span>
                <span className="d2-band__mine mt-1 block font-bold">See {band.label} cards in your Collection &rsaquo;</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
