'use client';

import Link from 'next/link';
import { collectLine, type ResultView } from '@/lib/scan-results-view';
import type { ScanCandidate } from '@/lib/plant-match';

const NEXT_LABEL: Record<ResultView['next'], string> = {
  confirm: 'This is my plant',
  'another-angle': 'Try another angle',
  'sign-in': 'Sign in to collect',
  camera: 'Take a camera photo',
  shelf: 'Save to Seed Shelf',
  'none-match': 'None of these match',
};

const CARD_LINE: Record<ResultView['card'], string> = {
  card: 'Plantdex has a card for this species.',
  related: 'Plantdex has a card for a related species, not this one.',
  none: 'Plantdex has no card for this species.',
};

/**
 * THE ANSWER, PRESENTATIONAL ONLY. Rules, receipts and rewards stay where they are; this draws a
 * `ResultView`. Centred on the player's own photograph and the plant's common name, in plain words
 * about how sure the identifier was, with ONE next action. "None match" and "Try another angle"
 * live in a bar that sticks above the nav, so neither needs a scroll to reach. Taxonomy sits
 * behind a disclosure. The one line about collecting is observation-level and appears once.
 */
export function ScanStageResults({
  view,
  photoUrl,
  cardThumb = null,
  onNext,
  onNoneMatch,
  onAnotherAngle,
  onPickAlternative,
}: {
  view: ResultView;
  photoUrl: string | null;
  /** The matched card's art (already resolved through assetPath), when a card is shown beside the photo. */
  cardThumb?: string | null;
  onNext: () => void;
  onNoneMatch: () => void;
  onAnotherAngle: () => void;
  onPickAlternative?: (candidate: ScanCandidate) => void;
}) {
  const primaryIsAngle = view.next === 'another-angle';
  const primaryIsNone = view.next === 'none-match';
  return (
    <section aria-label="Identification result" data-scan-stage="results" data-result-band={view.band} className="env-play panel space-y-4 p-4">
      {(photoUrl || cardThumb) && (
        <div className="flex items-end justify-center gap-4">
          {photoUrl && (
            <figure className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl} alt="Your photo" className="mx-auto max-h-56 w-auto rounded-xl object-cover" />
              <figcaption className="mt-1 text-xs font-semibold text-violet-300">Your photo</figcaption>
            </figure>
          )}
          {cardThumb && (
            <figure className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cardThumb} alt="The matching Plantdex card" className="mx-auto max-h-56 w-auto rounded-lg object-cover" />
              <figcaption className="mt-1 text-xs font-semibold text-violet-300">The card</figcaption>
            </figure>
          )}
        </div>
      )}
      <div className="space-y-1 text-center">
        <h2 className="font-display text-2xl font-bold text-gold-plate [overflow-wrap:anywhere]">{view.headline}</h2>
        {view.band === 'likely' && view.scientificName && view.name !== view.scientificName && (
          <p className="text-sm text-violet-200 italic">{view.scientificName}</p>
        )}
        <p className="text-sm leading-relaxed text-violet-100" data-uncertainty="true">{view.uncertainty}</p>
      </div>

      <p className="text-sm leading-relaxed text-violet-200" data-collect-line="true">
        {view.band !== 'none' && `${CARD_LINE[view.card]} `}
        {collectLine(view)}
      </p>

      {view.alternatives.length > 0 && onPickAlternative && (
        <ul aria-label="Other possible plants" className="space-y-2">
          {view.alternatives.map((candidate) => (
            <li key={candidate.scientificName}>
              <button
                type="button"
                onClick={() => onPickAlternative(candidate)}
                className="min-h-11 w-full rounded-xl border border-violet-500 px-4 py-2 text-left text-sm text-violet-100 hover:bg-violet-600/30"
              >
                <span className="font-semibold">{candidate.commonName ?? candidate.scientificName}</span>
                {candidate.commonName && <span className="block text-xs text-violet-300 italic">{candidate.scientificName}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* SHORT, NEAR THE DECISION, never "safe". The full text is /safety. */}
      <p className="text-xs leading-relaxed text-violet-300" data-safety-short="true">
        A photo cannot confirm a plant is harmless to eat, drink or handle.{' '}
        <Link href="/safety" className="underline underline-offset-2">Full safety guidance</Link>
      </p>

      {view.details.length > 0 && (
        <details className="text-xs text-violet-300">
          <summary className="min-h-11 cursor-pointer py-3 font-semibold">Technical details</summary>
          <ul className="space-y-1 pb-2">
            {view.details.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </details>
      )}

      <div data-result-actions="true" className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 -mx-1 space-y-2 rounded-3xl bg-plum-950/85 p-1">
        <button
          type="button"
          onClick={onNext}
          data-stage-primary={view.next}
          className="arcade-key inline-flex min-h-14 w-full items-center justify-center rounded-full holo-fill px-6 text-base font-extrabold text-plum-900"
        >
          {NEXT_LABEL[view.next]}
        </button>
        <div className="flex gap-2">
          {!primaryIsNone && (
            <button type="button" onClick={onNoneMatch} className="min-h-11 flex-1 rounded-full border border-violet-500 px-3 text-sm font-bold text-violet-100">
              None match
            </button>
          )}
          {!primaryIsAngle && (
            <button type="button" onClick={onAnotherAngle} className="min-h-11 flex-1 rounded-full border border-violet-500 px-3 text-sm font-bold text-violet-100">
              Try another angle
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
