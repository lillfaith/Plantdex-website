'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { PlantSprite } from '@/components/PlantSprite';
import { fieldQuestsView } from '@/lib/field-quests-view';
import { useRegionScope } from '@/lib/region-scope';
import { useRegionSelection } from '@/lib/region-selection-store';
import { useTrailStart } from '@/lib/trail-start-store';
import { useHerbdex } from '@/state/HerbdexProvider';
import './field-quests.css';
import { StatePicker } from './StatePicker';
import { TrailCircles, TrailMap } from './TrailMap';

/**
 * The Field Quests page while the Georgia trail preview is open: header with the region control, the trail's heading and count, the
 * illustrated map, five habitat circles, the one action, and the plants recorded for the trail.
 *
 * Choosing a state only changes what is shown. A trail starts only from its Start button, which writes the start record and nothing else.
 * Browsing a stop is a link; it cannot move the recommended stop, which is derived from discoveries.
 */
export function FieldQuestsTrail() {
  const scope = useRegionScope();
  const { selection, ready: selectionReady } = useRegionSelection(scope);
  const { started, ready: startReady, start } = useTrailStart(scope);
  const { state, ready } = useHerbdex();
  const view = useMemo(
    () => fieldQuestsView({ stateCode: selection.state, started, discoveries: state.discoveries }),
    [selection.state, started, state.discoveries],
  );
  const settled = selectionReady && startReady && ready;
  const { trail } = view;

  return (
    <div data-field-quests data-state={!settled ? 'loading' : trail ? trail.state : 'no-trail'}>
      <div className="fq-ground" aria-hidden="true" />
      {/* The sitewide trophy and sign-in controls are fixed to the top right; the header starts below them so the state control never sits under one. */}
      <header className="flex min-h-11 items-center justify-between gap-3 pt-11">
        <h1 className="font-display text-3xl leading-tight font-extrabold text-gold-plate">Field Quests</h1>
        <StatePicker />
      </header>

      {trail ? (
        <section className="mt-4" aria-labelledby="trail-heading">
          <h2 id="trail-heading" className="font-display text-xl leading-tight font-extrabold text-gold-plate">{trail.name}</h2>
          <p className="mt-0.5 text-base text-violet-50 tabular-nums" data-trail-count>
            {settled ? `${trail.done} of ${trail.total} stops complete` : '\u00a0'}
          </p>
          <div className="mt-3">
            <TrailMap stops={trail.stops} />
          </div>
          <TrailCircles stops={trail.stops} />
          <div className="mt-3">
            {trail.cta.href ? (
              <Link href={trail.cta.href} className="rh-btn" data-quest-cta>{trail.cta.label}</Link>
            ) : (
              <button type="button" className="rh-btn" data-quest-cta disabled={!settled} onClick={() => start(trail.trailId)}>
                {trail.cta.label}
              </button>
            )}
          </div>
        </section>
      ) : (
        settled && (
          <section className="mt-5" data-no-trail>
            <p className="text-base text-violet-50">
              {view.stateName ? `${view.stateName} doesn\u2019t have a habitat trail yet.` : 'Choose a state to see its plants and any habitat trail.'}
            </p>
            {view.resume && (
              <Link href={view.resume.resumeHref} className="fq-panel mt-3 flex min-h-14 items-center justify-between gap-3 rounded-2xl px-3 py-2" data-resume-trail>
                <span className="min-w-0">
                  <span className="block text-sm text-violet-200">Your trail in progress</span>
                  <span className="block text-base font-semibold text-violet-50">{view.resume.name} &middot; {view.resume.done} of {view.resume.total}</span>
                </span>
                <span aria-hidden="true" className="text-xl text-violet-300">&rsaquo;</span>
              </Link>
            )}
          </section>
        )
      )}

      {view.stateName && view.plants.length > 0 && (
        <section className="mt-6" aria-labelledby="recorded-heading" data-recorded-plants>
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="recorded-heading" className="font-display text-lg font-extrabold text-violet-50">Plants recorded in {view.stateName}</h2>
            <Link href="/habitats/" className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-gold-300 underline underline-offset-2">View all</Link>
          </div>
          <ul className="mt-1 flex flex-col gap-2">
            {view.plants.map((plant) => (
              <li key={plant.herbId}>
                <Link
                  href={plant.cardHref}
                  className="fq-panel flex min-h-14 items-center gap-3 rounded-2xl px-3 py-1.5"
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
