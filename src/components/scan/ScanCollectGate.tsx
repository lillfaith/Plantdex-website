import { PENDING_CONFIRMATION_NOTE, usePendingConfirmation } from '@/lib/pending-confirmation';
import Link from 'next/link';
import { collectGate } from '@/lib/scan-first-find';

/**
 * The collect area for a player who may not collect yet. Signed out: a REAL sign-in link that
 * returns to /scan, an "Identify only" statement, and "Browse cards" which needs no account.
 * Renders nothing when signed in. It records nothing and replays no earlier result.
 */
export function ScanCollectGate({
  signedIn,
  target,
  compact = false,
}: {
  signedIn: boolean;
  target?: string | null;
  /** One short row for placing BESIDE the camera control; same links and wording. */
  compact?: boolean;
}) {
  const gate = collectGate({ signedIn, target });
  const pending = usePendingConfirmation();
  if (!gate.signInHref) return null;
  if (compact) {
    return (
      <section
        aria-label="Collecting"
        data-scan-collect-gate="signed-out"
        data-compact="true"
        className="mb-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center"
      >
        <Link
          href={gate.signInHref}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-gold-500 bg-gold-500/15 px-4 text-sm font-bold text-gold-300 hover:bg-gold-500/25"
        >
          {gate.primary}
        </Link>
        <span className="text-xs font-semibold text-violet-100">Identify only without an account</span>
        {pending && <p data-pending-confirmation className="w-full text-xs text-gold-300">{PENDING_CONFIRMATION_NOTE}</p>}
        <Link href={gate.browseHref} className="text-xs font-semibold text-gold-400 underline underline-offset-2">
          {gate.browseLabel}
        </Link>
      </section>
    );
  }
  return (
    <section aria-label="Collecting" data-scan-collect-gate="signed-out" className="panel space-y-2 p-4 text-center">
      <Link
        href={gate.signInHref}
        className="inline-flex min-h-11 items-center justify-center rounded-full border border-gold-500 bg-gold-500/15 px-5 text-sm font-bold text-gold-300 hover:bg-gold-500/25"
      >
        {gate.primary}
      </Link>
      {pending && <p data-pending-confirmation className="text-sm text-gold-300">{PENDING_CONFIRMATION_NOTE}</p>}
      <p className="text-sm font-semibold text-violet-100">Identify only</p>
      <p className="text-xs text-violet-300">Library photos can identify a plant but cannot collect a card.</p>
      <Link href={gate.browseHref} className="inline-block text-sm font-semibold text-gold-400 underline underline-offset-2">
        {gate.browseLabel}
      </Link>
    </section>
  );
}
