import Link from 'next/link';
import type { ActiveQuest } from '@/lib/quest-entry';
import { trailStopsLabel } from '@/lib/explore-browse';
import { TrailStamps } from './TrailStamps';

/** The active quest as a card: name, stops complete, the five stamps and the quest\'s own next step as the one gradient key. */
export function ActiveQuestCard({ quest, headingId }: { quest: ActiveQuest; headingId: string }) {
  return (
        <div className="rounded-2xl border border-violet-600/45 bg-violet-900/40 p-3">
          <p className="text-xs font-bold tracking-[0.14em] text-violet-300 uppercase">Active quest</p>
          <h2 id={headingId} className="mt-0.5">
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
  );
}
