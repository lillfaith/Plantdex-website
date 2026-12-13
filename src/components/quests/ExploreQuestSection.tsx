'use client';

import Link from 'next/link';
import { QUEST_BOARD_PATH } from '@/lib/quest-entry';
import { georgiaQuestPreviewEnabled } from '@/lib/region-quest';
import { trailStopsLabel } from '@/lib/explore-browse';
import { TrailStamps } from './TrailStamps';
import { useActiveQuest } from './useActiveQuest';

/**
 * ONE quest entry, above the habitat browse area.
 *
 * Before a trail starts: "Browse quests", a compact row to the existing quest board. With the preview gate open it also says how the
 * trail starts, because choosing Georgia on the quest board IS what starts it (the board's region picker and the trail's Start button
 * write the same choice). Active: the trail's name, "3 of 5 trail stops complete", five stamps from the habitat art, and the quest's
 * own next step as the one gradient key. No mastery or Field Research action lives on this screen. Reads only; writes nothing.
 */
export function ExploreQuestSection() {
  const quest = useActiveQuest();
  const gate = georgiaQuestPreviewEnabled();
  return (
    <section id="quests" aria-labelledby="explore-quests-heading" data-explore-quest={quest ? 'active' : 'entry'} className="mx-4 mt-4">
      {quest ? (
        <div className="rounded-2xl border border-violet-600/45 bg-violet-900/40 p-3">
          <p className="text-xs font-bold tracking-[0.14em] text-violet-300 uppercase">Active quest</p>
          <h2 id="explore-quests-heading" className="mt-0.5">
            <Link href={quest.trailHref} className="font-display text-lg font-extrabold text-[#FFE45C] underline-offset-2 hover:underline">
              {quest.name}
            </Link>
          </h2>
          <p className="mt-0.5 text-sm text-violet-200 tabular-nums" data-trail-stops>{trailStopsLabel(quest.done, quest.total)}</p>
          <TrailStamps quest={quest} />
          {quest.next ? (
            <Link href={quest.next.scanHref} className="rh-btn mt-3" data-quest-cta>
              {quest.next.action}
            </Link>
          ) : (
            <Link href={quest.trailHref} className="rh-btn mt-3" data-quest-cta>Open the trail</Link>
          )}
        </div>
      ) : (
        <Link
          href={QUEST_BOARD_PATH}
          data-quest-board-entry
          className="flex min-h-14 items-center gap-3 rounded-2xl border border-violet-600/45 bg-violet-900/40 px-3 py-2"
        >
          <span className="min-w-0 flex-1">
            <span id="explore-quests-heading" className="block font-display text-lg font-extrabold text-violet-50">Browse quests</span>
            <span className="block text-xs text-violet-200">
              {gate ? 'Choose Georgia on the quest board to start its habitat trail.' : 'Plants recorded near you, and where to start.'}
            </span>
          </span>
          <span aria-hidden="true" className="text-xl text-violet-300">&rsaquo;</span>
        </Link>
      )}
    </section>
  );
}
