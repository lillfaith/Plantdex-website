'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useHerbdex } from '@/state/HerbdexProvider';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { EXPANSION_CARDS } from '@/lib/expansion';
import { stateByCode } from '@/lib/species-regions';
import { noteworthyForState, NOTEWORTHY_ANCHOR } from '@/lib/regional-collection';
import { assetPath } from '@/lib/asset-path';
import { guidePhotos } from '@/lib/regional-photos';
import { StatePicker } from '@/components/quests/StatePicker';
import { UseMyLocation } from './UseMyLocation';

const COLLAPSED_COUNT = 6;
/** Whether the page was opened at the section's own anchor (the Garden's "See all" link), read without an effect. */
const subscribeHash = (notify: () => void) => {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
};
const atAnchor = () => window.location.hash === `#${NOTEWORTHY_ANCHOR}`;

/**
 * "NOTEWORTHY PLANTS IN [STATE]": every released expansion card recorded in the state the player chose (the existing picker, the existing saved state), with the player's own
 * discovery progress. A found plant opens its normal card page; one not yet found is a muted preview. State-level wording throughout: "recorded in" is the whole claim.
 * Read-only: it records nothing, and a find still goes through the ordinary scan and card-unlock path.
 */
export function NoteworthyPlants() {
  const { state, ready, isDiscovered } = useHerbdex();
  const { selection } = useRegionSelection(useRegionScope());
  const code = selection.state;
  const stateName = stateByCode(code)?.name ?? null;
  const plants = useMemo(() => noteworthyForState(code), [code]);
  const [showAll, setShowAll] = useState(false);
  const openedAtAnchor = useSyncExternalStore(subscribeHash, atAnchor, () => false);
  if (EXPANSION_CARDS.length === 0) return null;
  const expanded = showAll || openedAtAnchor || plants.length <= COLLAPSED_COUNT + 2;
  const shown = expanded ? plants : plants.slice(0, COLLAPSED_COUNT);

  const found = plants.filter((p) => ready && isDiscovered(p.herb.id)).length;
  void state;

  return (
    <section id={NOTEWORTHY_ANCHOR} aria-labelledby="noteworthy-heading" data-noteworthy="true" className="mt-4 scroll-mt-16 rounded-2xl border border-violet-500/35 bg-plum-900/50 p-3">
      <h2 id="noteworthy-heading" className="font-display text-lg leading-tight font-extrabold text-ivory-100">
        {stateName ? `Noteworthy Plants in ${stateName}` : 'Noteworthy Plants'}
      </h2>
      {!stateName ? (
        <div className="mt-2" data-noteworthy-choose="true">
          <p className="text-sm text-violet-300">Choose your state to see the plants recorded there.</p>
          <UseMyLocation className="mt-2" />
          <StatePicker className="mt-2" />
        </div>
      ) : plants.length === 0 ? (
        <p className="mt-1 text-sm text-violet-300">No released plants are recorded in {stateName} yet.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-violet-300 tabular-nums" data-noteworthy-count="true">
            {ready ? found : 0} of {plants.length} {plants.length === 1 ? 'plant' : 'plants'} found &middot; recorded in {stateName}
          </p>
          <ul className="mt-3 grid grid-cols-3 gap-2" aria-label={`Noteworthy plants in ${stateName}`}>
            {shown.map(({ herb }) => {
              const got = ready && isDiscovered(herb.id);
              // The SAME whole-plant file the Garden's guide uses, as a small badge on the tile (only where the library holds one for this species).
              const whole = guidePhotos(herb.id).find((photo) => photo.source === 'reference' && photo.role === 'whole_plant');
              const art = (
                <span className="relative block">
                <Image
                  src={assetPath(herb.thumb)}
                  alt=""
                  width={400}
                  height={648}
                  unoptimized
                  loading="lazy"
                  className={`h-auto w-full rounded-lg ${got ? 'card-frame' : 'opacity-60 grayscale-[0.6]'}`}
                />
                {whole && (
                  <Image
                    src={assetPath(whole.src)}
                    alt={whole.alt}
                    width={whole.width ?? 800}
                    height={whole.height ?? 600}
                    loading="lazy"
                    data-reference-photo={whole.src}
                    className="absolute right-1 bottom-1 h-9 w-9 rounded-full border-2 border-ivory-100 object-cover"
                  />
                )}
                </span>
              );
              return (
                <li key={herb.id} className="min-w-0" data-noteworthy-plant={herb.id} data-found={got ? 'true' : 'false'}>
                  {got ? (
                    <Link href={`/herbdex/${herb.id}`} className="block text-center" aria-label={`${herb.commonName}, found. Open its card.`}>
                      {art}
                      <span className="mt-1 block truncate text-[0.78rem] font-bold text-ivory-100">{herb.commonName}</span>
                    </Link>
                  ) : (
                    <div className="text-center" role="img" aria-label={`Card ${herb.cardNumber}, not found yet`}>
                      {art}
                      <span className="mt-1 block truncate text-[0.78rem] font-semibold text-violet-300">Not found yet</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {!expanded && (
            <button type="button" onClick={() => setShowAll(true)} aria-expanded={false} data-noteworthy-more="true" className="tap-44 mt-2 inline-flex w-full items-center justify-center rounded-full border border-violet-400/50 text-sm font-bold text-ivory-100">
              Show all {plants.length} plants
            </button>
          )}
        </>
      )}
    </section>
  );
}
