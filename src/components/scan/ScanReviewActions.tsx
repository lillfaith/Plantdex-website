import { FIND_COUNTS_RULE, REVIEW_ACTIONS, SUGGESTION_LINE, type ScanOutcomeKind, outcomeNotice } from '@/lib/scan-first-find';

/**
 * Actions under the possible matches. None of them pressures a guess and none records anything:
 * the parent decides what each does. A tracked target is display-only and is not an input here.
 */
export function ScanReviewActions({
  onNoneMatch,
  onAnotherAngle,
  onRetry,
}: {
  onNoneMatch: () => void;
  onAnotherAngle: () => void;
  onRetry?: () => void;
}) {
  const handlers = { 'none-match': onNoneMatch, 'another-angle': onAnotherAngle, retry: onRetry } as const;
  return (
    <div data-scan-review-actions="true" className="space-y-2">
      <p className="text-xs text-violet-300">{SUGGESTION_LINE}</p>
      <div className="flex flex-wrap gap-2">
        {REVIEW_ACTIONS.map((a) => {
          const fn = handlers[a.id];
          if (!fn) return null;
          return (
            <button
              key={a.id}
              type="button"
              onClick={fn}
              className="min-h-11 rounded-full border border-violet-500 px-4 text-sm font-bold text-violet-100 hover:bg-violet-600/30"
            >
              {a.label}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-violet-300">{FIND_COUNTS_RULE}</p>
    </div>
  );
}

/** One distinct, truthful notice per outcome. `earned` styling only for an authoritative award. */
export function ScanOutcomeNotice({
  kind,
  shelfEligible,
  onNext,
}: {
  kind: ScanOutcomeKind;
  shelfEligible?: boolean;
  onNext?: () => void;
}) {
  const n = outcomeNotice(kind, { shelfEligible });
  return (
    <section
      data-scan-outcome={n.kind}
      data-earned={n.earned ? 'true' : 'false'}
      aria-live="polite"
      aria-busy={n.kind === 'pending' ? true : undefined}
      className="panel space-y-2 p-4"
    >
      <h3 className="font-display text-lg font-bold text-gold-plate">{n.heading}</h3>
      {n.body && <p className="text-sm leading-relaxed text-violet-200">{n.body}</p>}
      {n.nextLabel && onNext && (
        <button type="button" onClick={onNext} className="min-h-11 rounded-full border border-gold-500 bg-gold-500/15 px-5 text-sm font-bold text-gold-300">
          {n.nextLabel}
        </button>
      )}
    </section>
  );
}
