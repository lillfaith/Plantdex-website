'use client';

import Link from 'next/link';
import { georgiaQuestPreviewEnabled } from '@/lib/region-quest';
import { TRAIL_PATH } from '@/lib/quest-entry';
import { ActiveQuestCard } from './ActiveQuestCard';
import { useActiveQuest } from './useActiveQuest';

/**
 * The Georgia Habitat Trail on the quest board, shown only while the preview gate is open. Active: the same card World -> Habitats shows.
 * Not started: a card that opens the trail, where the Start button is (choosing Georgia in the region picker above starts it too).
 */
export function TrailBoardCard() {
  const quest = useActiveQuest();
  if (!georgiaQuestPreviewEnabled()) return null;
  return (
    <section aria-labelledby="board-trail-heading" data-board-trail={quest ? 'active' : 'entry'}>
      {quest ? (
        <ActiveQuestCard quest={quest} headingId="board-trail-heading" />
      ) : (
        <Link href={TRAIL_PATH} className="flex min-h-14 items-center gap-3 rounded-2xl border border-violet-600/45 bg-violet-900/40 px-3 py-3">
          <span className="min-w-0 flex-1">
            <span id="board-trail-heading" className="block font-display text-lg font-extrabold text-[#FFE45C]">Georgia Habitat Trail</span>
            <span className="block text-sm text-violet-200">One plant from each kind of Georgia habitat. Preview.</span>
          </span>
          <span aria-hidden="true" className="text-xl text-violet-300">&rsaquo;</span>
        </Link>
      )}
    </section>
  );
}
