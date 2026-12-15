'use client';

import Link from 'next/link';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { HABITAT_BLURB } from '@/lib/habitat';
import { HABITAT_VIEW_COPY } from '@/lib/habitat-view-model';
import { OCCURRENCE_SOURCES, RECORDED_COPY } from '@/lib/regional-nearby';
import { TRAIL_COPY, trailProgress } from '@/lib/region-quest';
import {
  emitCompletions, parseCompletions, QUEST_COMPLETION_KEY, readCompletions,
  recordCompletion, subscribeCompletions, writeCompletions,
} from '@/lib/region-quest-store';
import { questScanHref, stepAnchor, trailName } from '@/lib/quest-entry';
import { useRegionSelection } from '@/lib/region-selection-store';
import { trailForState } from '@/lib/state-selection';
import { useRegionScope } from '@/lib/region-scope';
import { useTrailStart } from '@/lib/trail-start-store';
import { useHerbdex } from '@/state/HerbdexProvider';

/**
 * PREVIEW FOR OWNER REVIEW. Built from existing tokens and components; layout, hierarchy and
 * wording are NOT final and the UI session owns every visual decision. Marked
 * `data-ui-placeholder` accordingly.
 *
 * Functional wiring only: it reads the player's discoveries and the Georgia survey, shows the
 * objective and the habitat groups, and records WHEN the trail was first seen complete. It
 * writes no discovery and pays nothing; a find is made on the card page or the scanner, the
 * ordinary paths, and this screen only links to them.
 */

function readRaw(scope: string): string {
  try {
    return window.localStorage.getItem(`${QUEST_COMPLETION_KEY}:${scope}`) ?? '';
  } catch {
    return '';
  }
}

export function GeorgiaHabitatQuest() {
  const scope = useRegionScope();
  const { started, ready: regionReady, start } = useTrailStart(scope);
  const { state, ready } = useHerbdex();
  const { selection, ready: selectionReady } = useRegionSelection(scope);

  // WHICH TRAIL THIS PAGE SHOWS. The browsed state's own trail when it has one (so a Start button can be offered); otherwise the trail the
  // player most recently started; otherwise Georgia, which is how this page always behaved. Browsing never starts anything.
  const browsed = trailForState(selection.state)?.trailId ?? null;
  const trailId = browsed ?? started[started.length - 1] ?? 'us-ga';
  const name = trailName(trailId) ?? TRAIL_COPY.title;
  const questId = `region-quest:${trailId}:habitat-trail`;
  const isGeorgia = trailId === 'us-ga';
  const regionName = name.replace(/ Habitat Trail$/, '');

  // The raw string is the snapshot: a parsed object would be a new reference on every read.
  const raw = useSyncExternalStore(subscribeCompletions, () => readRaw(scope), () => '');
  const completions = useMemo(() => {
    try {
      return raw === '' ? readCompletions(scope, null) : parseCompletions(JSON.parse(raw));
    } catch {
      return readCompletions(scope, null);
    }
  }, [raw, scope]);

  const chosen = started.includes(trailId);
  const progress = useMemo(
    () => (chosen && ready ? trailProgress(state.discoveries, trailId) : null),
    [chosen, ready, state.discoveries, trailId],
  );

  // A way back from Scan lands on `#step-<habitat>`. The sections render after hydration, so the browser's own hash scroll has nothing
  // to find yet; scroll once, when the trail first has its sections.
  const hasTrail = Boolean(progress);
  useEffect(() => {
    if (!hasTrail) return;
    const id = window.location.hash.slice(1);
    if (!id.startsWith('step-')) return;
    document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, [hasTrail]);

  const complete = progress?.complete ?? false;
  useEffect(() => {
    if (!complete) return;
    const current = readCompletions(scope);
    const next = recordCompletion(current, questId, true, new Date().toISOString());
    if (next === current) return;
    writeCompletions(scope, next);
    emitCompletions();
  }, [complete, scope, questId]);

  if (!regionReady || !ready || !selectionReady) {
    return (
      <div className="panel p-5" aria-busy="true" data-ui-placeholder>
        <p className="text-sm text-violet-300">Loading your trail&hellip;</p>
      </div>
    );
  }

  if (!chosen || !progress) {
    return (
      <section className="panel p-5" data-ui-placeholder data-testid="trail-start" aria-labelledby="trail-title">
        <h2 id="trail-title" className="text-sm font-bold tracking-wide text-gold-400 uppercase">
          {name}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-violet-200">Start the trail to begin collecting its stamps. Your progress comes from plants you have already found.</p>
        <button
          type="button"
          onClick={() => start(trailId)}
          className="mt-4 min-h-11 rounded-lg border border-gold-400/60 px-4 text-sm font-bold text-gold-300 hover:border-gold-400"
        >
          Start {name}
        </button>
        <p className="mt-3 text-xs leading-relaxed text-violet-400">Choosing a state only changes what you browse. A trail starts only when you press Start, and that is remembered on this device only.</p>
      </section>
    );
  }

  const recordedAt = completions[questId];
  const note = isGeorgia ? RECORDED_COPY.sourceNote('us-ga') : null;
  const source = isGeorgia ? OCCURRENCE_SOURCES['us-ga'] : null;

  return (
    <div className="space-y-6" data-ui-placeholder data-testid="trail">
      <section className="panel p-5" aria-labelledby="trail-title">
        <h2 id="trail-title" className="text-sm font-bold tracking-wide text-gold-400 uppercase">
          {name}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-violet-200" data-testid="trail-objective">
          {isGeorgia ? TRAIL_COPY.objective(progress.total) : `Collect at least one plant from each of ${regionName}\u2019s ${progress.total} habitat groups.`}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-violet-400">{TRAIL_COPY.howItCounts}</p>
        <p className="mt-3 text-xs tabular-nums text-violet-300" data-testid="trail-overall">
          {TRAIL_COPY.overall(progress.done, progress.total)}
        </p>
        <div
          role="progressbar"
          aria-valuenow={progress.done}
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-label={TRAIL_COPY.overall(progress.done, progress.total)}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-plum-800"
        >
          <div
            aria-hidden
            className="path-fill h-full rounded-full bg-gold-400"
            style={{ width: `${(progress.done / progress.total) * 100}%` }}
          />
        </div>
        {progress.complete && (
          <div data-testid="trail-complete">
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-gold-400/60 px-3 py-1 text-xs font-bold text-gold-300">
              <span aria-hidden>&#9733;</span>
              {isGeorgia ? TRAIL_COPY.complete : `${name} complete`}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-violet-400">{TRAIL_COPY.completeNote}</p>
            {recordedAt && (
              <p className="mt-1 text-xs text-violet-300" data-testid="trail-recorded">
                {TRAIL_COPY.completedOn(recordedAt.slice(0, 10))}
              </p>
            )}
          </div>
        )}
        <p className="mt-4">
          <Link
            href={questScanHref(null, trailId)}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-300 underline underline-offset-2 hover:text-gold-400"
          >
            {TRAIL_COPY.scan}
          </Link>
        </p>
      </section>

      {progress.steps.map((step) => (
        <section
          key={step.habitat}
          id={stepAnchor(step.habitat)}
          className="panel scroll-mt-4 p-5"
          aria-labelledby={`trail-${step.habitat}`}
          data-testid={`trail-step-${step.habitat}`}
          data-done={step.done}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 id={`trail-${step.habitat}`} className="text-sm font-bold text-violet-100">
              {step.label}
            </h3>
            <p className="text-xs tabular-nums text-violet-300">
              {step.done ? TRAIL_COPY.stepDone : TRAIL_COPY.stepOpen}
              {' · '}
              {TRAIL_COPY.stepProgress(step.collected, step.tiles.length)}
            </p>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-violet-400">{HABITAT_BLURB[step.habitat]}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {step.tiles.map((tile) => (
              <li key={tile.herbId}>
                <Link
                  href={tile.cardHref}
                  className="inline-flex min-h-11 items-center rounded-full border border-violet-800/60 px-3 text-xs text-violet-100 hover:border-gold-400/60"
                >
                  {tile.commonName}
                  <span className="ml-1 text-violet-300">
                    &middot; {tile.collected ? HABITAT_VIEW_COPY.collected : HABITAT_VIEW_COPY.notFound}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3">
            <Link
              href={questScanHref(step.habitat, trailId)}
              data-trail-step-scan={step.habitat}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-gold-300 underline underline-offset-2 hover:text-gold-400"
            >
              Scan for a {step.label} plant
            </Link>
          </p>
        </section>
      ))}

      {note && source && (
        <p className="text-xs leading-relaxed text-violet-400">{note}</p>
      )}
      <p className="text-xs leading-relaxed text-violet-400">{TRAIL_COPY.safety}</p>
      <p className="text-xs leading-relaxed text-violet-400" data-testid="trail-preview-note">
        {TRAIL_COPY.preview}
      </p>
    </div>
  );
}
