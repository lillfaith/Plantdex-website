'use client';

import { useAuth } from '@/state/AuthProvider';
import { ANONYMOUS_SCOPE } from '@/lib/unlocked-field-cards';
import { HINT_COPY, dismissHint, useHintDismissed, type HintId } from '@/lib/first-run-hints';

/**
 * A one-time line at the first use of a page, replacing a scene of the old mandatory tour.
 * Not a dialog and not a live region: it is ordinary page content, so it can never interrupt
 * a result announcement or a camera. Per-account; awards nothing.
 */
export function FirstUseHint({ id }: { id: HintId }) {
  const { user } = useAuth();
  const scope = user?.id ?? ANONYMOUS_SCOPE;
  const dismissed = useHintDismissed(scope, id);
  if (dismissed) return null;
  const copy = HINT_COPY[id];
  return (
    <aside
      aria-label={copy.title}
      className="mt-4 flex items-start gap-3 rounded border border-gold-500/60 bg-gold-500/10 px-3 py-2 text-left"
    >
      <p className="min-w-0 flex-1 text-sm leading-relaxed text-violet-100">
        <strong className="text-gold-300">{copy.title}.</strong> {copy.body}
      </p>
      <button
        type="button"
        onClick={() => dismissHint(scope, id)}
        className="tap-44 shrink-0 rounded px-2 text-xs font-bold tracking-[0.1em] text-gold-300 uppercase hover:text-gold-200"
      >
        Got it
      </button>
    </aside>
  );
}
