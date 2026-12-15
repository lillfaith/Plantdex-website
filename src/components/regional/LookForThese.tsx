'use client';

import { useMemo } from 'react';
import './look-for.css';
import Image from 'next/image';
import Link from 'next/link';
import { useHerbdex } from '@/state/HerbdexProvider';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { EXPANSION_CARDS } from '@/lib/expansion';
import { stateByCode } from '@/lib/species-regions';
import { habitatClue, noteworthyForState, NOTEWORTHY_HREF, weeklyPicks, type RegionalPick } from '@/lib/regional-collection';
import { guidePhotos } from '@/lib/regional-photos';
import { assetPath } from '@/lib/asset-path';
import { StatePicker } from '@/components/quests/StatePicker';
import { PlantdexIcon } from '@/components/icons/PlantdexIcon';

/**
 * "LOOK FOR THESE IN [STATE]": up to three plants from the state's noteworthy list that the player has not found, picked for the week (see `regional-collection.ts`; the picks
 * are a pure function of player, state and week, so they survive a reload with nothing stored). Reading only: the one action is the ordinary Scan link, so a find unlocks its
 * card through the existing flow and counts toward any regional quest from here exactly as it does from the Scan tab.
 *
 * REFERENCE PHOTOGRAPHS ARE ONLY THE REVIEWED ONES (`photosFor`). Most expansion cards have none yet, and the row then shows no photograph rather than a substitute.
 */
export function LookForThese() {
  const { ready, isDiscovered } = useHerbdex();
  const scope = useRegionScope();
  const { selection } = useRegionSelection(scope);
  const code = selection.state;
  const stateName = stateByCode(code)?.name ?? null;
  const plants = useMemo(() => noteworthyForState(code), [code]);
  const picks = useMemo<RegionalPick[]>(
    () => (code && ready ? weeklyPicks({ plants, isDiscovered, scope, stateCode: code, now: new Date() }) : []),
    [code, ready, plants, isDiscovered, scope],
  );
  if (EXPANSION_CARDS.length === 0 || !ready) return null;

  return (
    <section aria-labelledby="look-for-heading" data-look-for="true" className="lf-guide mt-4">
      <h2 id="look-for-heading" className="font-display lf-title">
        <PlantdexIcon name="sprout" className="lf-sprout" aria-hidden="true" />
        <span>{stateName ? `Look for These in ${stateName}` : 'Look for These'}</span>
      </h2>
      {!stateName ? (
        <div className="lf-choose mt-2" data-look-for-choose="true">
          <p>Choose your state to see plants to look for.</p>
          <StatePicker className="mt-2" />
        </div>
      ) : picks.length === 0 ? (
        <p className="lf-clue mt-1">
          {plants.length === 0 ? `No released plants are recorded in ${stateName} yet.` : `You have found every noteworthy plant recorded in ${stateName}.`}
        </p>
      ) : (
        <ul className="mt-2">
          {picks.map((pick) => {
            const { herb } = pick.plant;
            const clue = habitatClue(pick.plant);
            const photos = guidePhotos(herb.id);
            return (
              <li key={herb.id} data-look-for-plant={herb.id} className="lf-entry">
                <div className="lf-row" data-count={photos.length} data-photo-source={photos[0]?.source}>
                  {photos.map((photo, i) => (
                    <figure key={photo.src} className={`lf-photo ${i === 0 ? 'lf-photo--main' : 'lf-photo--close'} ${photo.source === 'card-art' ? 'lf-photo--cardart' : ''}`} data-look-for-photo={i === 0 ? 'whole' : 'close-up'}>
                      <Image src={assetPath(photo.src)} alt={photo.alt} width={photo.source === 'card-art' ? 800 : 320} height={photo.source === 'card-art' ? 1293 : 240} sizes="(min-width: 520px) 320px, 60vw" loading="lazy" />
                      {i === 0 && (
                        <figcaption className="lf-name">
                          <h3>{herb.commonName}</h3>
                        </figcaption>
                      )}
                    </figure>
                  ))}
                  <span className="lf-card-tile" aria-hidden="true">
                    <Image src={assetPath(herb.thumb)} alt="" width={400} height={648} loading="lazy" />
                  </span>
                </div>
                <div className="lf-sub">
                  <Link href="/scan/" className="lf-id tap-44" aria-label={`Identify ${herb.commonName}: open the camera`}>
                    Identify <span aria-hidden="true">&#8599;</span>
                  </Link>
                  {clue && <p className="lf-clue" data-look-for-clue="true">{clue}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {stateName && plants.length > 0 && (
        <p className="lf-more-row">
          <Link href={NOTEWORTHY_HREF} data-look-for-all="true" className="lf-more">
            See all {stateName} plants &rarr;
          </Link>
        </p>
      )}
    </section>
  );
}
