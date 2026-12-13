'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { PlantSprite } from '@/components/PlantSprite';
import { fieldQuestsView } from '@/lib/quest-entry';
import { useRegionScope } from '@/lib/region-scope';
import { useRegion } from '@/lib/region-store';
import { useHerbdex } from '@/state/HerbdexProvider';
import './field-quests.css';
import { RegionPicker } from './RegionPicker';
import { TrailCircles, TrailMap } from './TrailMap';

/**
 * The Field Quests page while the Georgia trail preview is open: header with the region control, the trail's heading and count, the
 * illustrated map, five habitat circles, the one action, and the plants recorded for the trail.
 *
 * It reads quest state and writes nothing but the region the player already chooses elsewhere. Starting the trail is choosing Georgia,
 * which is exactly what the region picker and the trail page's own Start button do. Browsing a stop is a link; it cannot move the
 * recommended stop, which is derived from discoveries.
 */
export function FieldQuestsTrail() {
  const { region, ready: regionReady, setRegion } = useRegion(useRegionScope());
  const { state, ready } = useHerbdex();
  const view = useMemo(() => fieldQuestsView({ regionId: region?.id, discoveries: state.discoveries }), [region?.id, state.discoveries]);
  const settled = regionReady && ready;

  return (
    <div data-field-quests data-state={settled ? view.state : 'loading'}>
      <div className="fq-ground" aria-hidden="true" />
      {/* The sitewide trophy and sign-in controls are fixed to the top right; the header starts below them so the region control never sits under one. */}
      <header className="flex min-h-11 items-center justify-between gap-3 pt-11">
        <h1 className="font-display text-3xl leading-tight font-extrabold text-gold-plate">Field Quests</h1>
        <RegionPicker variant="compact" />
      </header>

      <section className="mt-4" aria-labelledby="trail-heading">
        <h2 id="trail-heading" className="font-display text-xl leading-tight font-extrabold text-gold-plate">Georgia Habitat Trail</h2>
        <p className="mt-0.5 text-base text-violet-50 tabular-nums" data-trail-count>
          {settled ? `${view.done} of ${view.total} stops complete` : ' '}
        </p>
        <div className="mt-3">
          <TrailMap stops={view.stops} />
        </div>
        <TrailCircles stops={view.stops} />
        <div className="mt-3">
          {view.cta.href ? (
            <Link href={view.cta.href} className="rh-btn" data-quest-cta>{view.cta.label}</Link>
          ) : (
            <button type="button" className="rh-btn" data-quest-cta disabled={!settled} onClick={() => setRegion('us-ga')}>
              {view.cta.label}
            </button>
          )}
        </div>
      </section>

      {view.plants.length > 0 && (
        <section className="mt-6" aria-labelledby="recorded-heading" data-recorded-plants>
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="recorded-heading" className="font-display text-lg font-extrabold text-violet-50">Plants recorded in Georgia</h2>
            <Link href="/quests/habitats/" className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-300 underline underline-offset-2">View all</Link>
          </div>
          <ul className="mt-1 flex flex-col gap-2">
            {view.plants.map((plant) => (
              <li key={plant.herbId}>
                <Link
                  href={plant.cardHref}
                  className="flex min-h-14 items-center gap-3 fq-panel rounded-2xl px-3 py-1.5"
                >
                  <span className="block h-12 w-12 shrink-0" aria-hidden="true">
                    <PlantSprite herbId={plant.herbId} stage="flowering" frozen fit alt="" className="w-full" />
                  </span>
                  <span className="min-w-0 flex-1 text-base font-semibold text-violet-50">{plant.commonName}</span>
                  <span aria-hidden="true" className="text-xl text-violet-300">&rsaquo;</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
