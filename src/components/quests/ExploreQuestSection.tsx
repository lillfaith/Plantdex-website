'use client';

import Link from 'next/link';
import { NextActionButton } from '@/components/ui/NextActionButton';
import { QUEST_BOARD_PATH } from '@/lib/quest-entry';
import { useActiveQuest } from './useActiveQuest';

/**
 * Quests at the top of Explore's Atlas, above the habitats.
 *
 * Before a quest is started: one compact entry to the existing quest board. Active: the quest's name and progress with its one
 * next action as the screen's gradient key, and the mastery action drops to a quiet link so there is exactly one gradient CTA.
 * Reads the player's region and discoveries; writes nothing.
 */
export function ExploreQuestSection() {
  const quest = useActiveQuest();
  return (
    <>
      <section id="quests" aria-labelledby="explore-quests-heading" data-explore-quest={quest ? 'active' : 'entry'} className="mx-4 mt-4">
        {quest ? (
          <div className="rounded-2xl border border-violet-600/45 bg-violet-900/40 p-3">
            <p className="text-xs font-bold tracking-[0.14em] text-violet-300 uppercase">Active quest</p>
            <h2 id="explore-quests-heading" className="mt-0.5">
              <Link href={quest.trailHref} className="font-display text-lg font-extrabold text-[#FFE45C] underline-offset-2 hover:underline">
                {quest.name}
              </Link>
            </h2>
            <p className="mt-0.5 text-sm text-violet-200 tabular-nums">{quest.done} of {quest.total} habitats</p>
            <div className="rh-xp mt-2" role="progressbar" aria-label={`${quest.name} progress`} aria-valuemin={0} aria-valuemax={quest.total} aria-valuenow={quest.done}>
              <i className="path-fill" style={{ '--fill': `${Math.max(3, Math.round((quest.done / quest.total) * 100))}%` } as React.CSSProperties} />
            </div>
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
              <span id="explore-quests-heading" className="block font-display text-lg font-extrabold text-violet-50">Quests</span>
              <span className="block text-xs text-violet-200">Plants recorded near you, and where to start.</span>
            </span>
            <span aria-hidden="true" className="text-xl text-violet-300">&rsaquo;</span>
          </Link>
        )}
      </section>
      <NextActionButton className="mx-4 mt-4" variant={quest ? 'link' : 'primary'} />
    </>
  );
}
