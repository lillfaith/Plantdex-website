'use client';

import Link from 'next/link';
import { useHerbdex } from '@/state/HerbdexProvider';
import { REFUSAL_COPY } from '@/lib/collection-refusal';

/**
 * A calm notice for the one moment a collection write is REFUSED: the card was not saved.
 *
 *
 * It is a status message, not a modal: no scrim, no focus trap, no animation. It sits above
 * the bottom nav like the earned-moment card and takes only the pointer events of its own
 * box, so it never covers a primary action. Wording: a card is unlocked by capturing the plant
 * in the app. Never "verified", never "found outdoors", and nothing about identification
 * accuracy or safety.
 */
export function CollectionRefusalNotice() {
  const { lastRefusal, dismissRefusal } = useHerbdex();
  if (!lastRefusal) return null;
  const body = REFUSAL_COPY[lastRefusal.kind] ?? REFUSAL_COPY.other;

  return (
    <div className="refusal-host">
      <section role="status" aria-live="polite" className="refusal-card">
        <div className="refusal-head">
          <p className="refusal-kicker">Card not saved</p>
          <button
            type="button"
            onClick={() => dismissRefusal()}
            className="refusal-dismiss min-h-11 min-w-11"
          >
            Dismiss
            <span className="sr-only"> this notice</span>
          </button>
        </div>
        <div className="refusal-body">
          <p className="refusal-text">{body}</p>
          <Link href="/scan" className="refusal-link min-h-11">
            Scan it
          </Link>
        </div>
      </section>
    </div>
  );
}
