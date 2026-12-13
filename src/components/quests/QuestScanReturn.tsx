'use client';

import Link from 'next/link';
import { backToTrailHref } from '@/lib/quest-entry';
import { useQuestOrigin } from './useActiveQuest';

/**
 * "Back to the trail", for a Scan that was opened from the trail. Quiet on purpose: a text link, never a button, so it cannot
 * compete with the result's own action. Shown for every kind of result, qualifying or not, and nothing at all for a normal Scan.
 */
export function QuestScanReturn() {
  const origin = useQuestOrigin();
  if (!origin) return null;
  return (
    <p className="mt-4 text-center" data-quest-back>
      <Link href={backToTrailHref(origin)} className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-violet-200 underline underline-offset-4 hover:text-violet-50">
        Back to the trail
      </Link>
    </p>
  );
}
