'use client';

import Link from 'next/link';
import { QUEST_BOARD_PATH } from '@/lib/quest-entry';
import { georgiaQuestPreviewEnabled } from '@/lib/region-quest';
import { ActiveQuestCard } from './ActiveQuestCard';
import { useActiveQuest } from './useActiveQuest';

/**
 * ONE quest entry, above the habitat browse area. Present only while the trail is available (`georgiaQuestPreviewEnabled`, the same check the
 * quest board, the Home chip, the map, the plant note and the Scan return link use), so with the flag off this screen is the plain habitats list.
 *
 * Before a trail starts: "Browse quests", a compact row to the quest board, where the trail has its own Start button. Choosing a state never starts
 * a trail. Active: the trail's name, "3 of 5 trail stops complete", five stamps from the habitat art, and the quest's own next step as the one
 * gradient key. No mastery or Field Research action lives on this screen. Reads only; writes nothing.
 */
export function ExploreQuestSection() {
  const quest = useActiveQuest();
  if (!georgiaQuestPreviewEnabled()) return null;
  return (
    <section id="quests" aria-labelledby="explore-quests-heading" data-explore-quest={quest ? 'active' : 'entry'} className="mx-4">
      {quest ? (
        <ActiveQuestCard quest={quest} headingId="explore-quests-heading" />
      ) : (
        <Link
          href={QUEST_BOARD_PATH}
          data-quest-board-entry
          className="flex min-h-14 items-center gap-3 rounded-2xl border border-violet-600/45 bg-violet-900/40 px-3 py-2"
        >
          <span className="min-w-0 flex-1">
            <span id="explore-quests-heading" className="block font-display text-lg font-extrabold text-violet-50">Browse quests</span>
            <span className="block text-xs text-violet-200">Find a trail near you.</span>
          </span>
          <span aria-hidden="true" className="text-xl text-violet-300">&rsaquo;</span>
        </Link>
      )}
    </section>
  );
}
