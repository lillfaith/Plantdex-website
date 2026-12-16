'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ScanCandidate } from '@/lib/plant-match';
import { getCatalogueEntry } from '@/lib/catalogue';
import { DiscoveryCelebration } from '../herbdex/DiscoveryCelebration';
import { guestPreviewPlan, guestPreviewUsed, markGuestPreviewUsed, subscribeGuestPreview } from '@/lib/guest-preview';
import { signInHref } from '@/lib/scan-first-find';

const NO_CHANGE = {
  awarded: false,
  xpAwarded: 0,
  newAchievementIds: [] as string[],
};

/**
 * "Possible match" for a signed-out player, with one reveal per device. It records nothing: the celebration runs in
 * preview mode with a zero result, so collection, XP, coins and mastery cannot change. Renders nothing once used,
 * and the ordinary signed-out result below it is untouched.
 */
export function GuestPreview({
  candidates,
  provider,
  onAnotherAngle,
  collectable = false,
}: {
  /** The player can collect this one for real (free guest card): the preview would only get in the way. */
  collectable?: boolean;
  candidates: readonly ScanCandidate[];
  provider: string | undefined;
  onAnotherAngle: () => void;
}) {
  const used = useSyncExternalStore(subscribeGuestPreview, guestPreviewUsed, () => true);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const plan = guestPreviewPlan(candidates, provider);
  const herb = plan.kind === 'retry' ? undefined : getCatalogueEntry(plan.herbId);

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  if (plan.kind !== 'retry' && !herb) return null;
  if (collectable && candidates[0]?.match.confirmable) return null;

  return (
    <section aria-label="Plant ID preview" data-guest-preview={plan.kind} className="panel space-y-2 p-4 text-center">
      {plan.kind === 'retry' ? (
        <>
          <p className="text-sm font-bold text-violet-100">Hard to read that one</p>
          <button
            type="button"
            onClick={onAnotherAngle}
            className="min-h-11 rounded-full border border-gold-500 bg-gold-500/15 px-5 text-sm font-bold text-gold-300"
          >
            {plan.cta}
          </button>
        </>
      ) : (
        <>
          <p className="text-xs font-bold tracking-[0.2em] text-violet-300 uppercase">Possible match</p>
          <p className="font-display text-xl font-bold text-gold-plate">{plan.name}</p>
          {plan.clue && <p className="text-sm text-violet-200">{plan.clue}</p>}
          {plan.kind === 'sample' && <p className="text-xs text-violet-300">No Plantdex card for this one yet. Peek at a sample.</p>}
          {used ? (
            <p className="text-sm text-violet-200" data-guest-preview-used="true">
              Sign in to collect cards on your next finds.{' '}
              <Link href={signInHref()} className="font-bold text-gold-300 underline underline-offset-2">
                Start my collection
              </Link>
            </p>
          ) : (
            <button
              type="button"
              data-guest-reveal="true"
              onClick={() => {
                markGuestPreviewUsed();
                setOpen(true);
              }}
              className="min-h-11 rounded-full border border-gold-500 bg-gold-500/15 px-5 text-sm font-bold text-gold-300 hover:bg-gold-500/25"
            >
              {plan.cta}
            </button>
          )}
        </>
      )}
      <dialog
        ref={dialog}
        aria-label="Card preview"
        className="pd-cel-dialog"
        onClose={() => {
          setOpen(false);
        }}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
      >
        {open && herb && (
          <DiscoveryCelebration
            herb={herb}
            result={NO_CHANGE}
            xpAfter={0}
            onClose={() => dialog.current?.close()}
            preview={{
              startHref: signInHref(),
              startLabel: 'Start my collection',
              exploreLabel: 'Keep exploring',
              line: 'Sign in to collect cards on your next finds.',
            }}
          />
        )}
      </dialog>
    </section>
  );
}
