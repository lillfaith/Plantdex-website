import Link from 'next/link';
import type { ActiveQuest } from '@/lib/quest-entry';

function Leaf() {
  return (
    <svg viewBox="0 0 10 10" width="12" height="12" aria-hidden="true" focusable="false" shapeRendering="crispEdges" fill="currentColor">
      <path d="M2 8h1V7h1V6h1V5h1V4h2V2H6V3H5v1H4v1H3v1H2z" />
      <path d="M1 9h1V8H1z" />
    </svg>
  );
}

/** The compact resume chip in the Ready to Master header. One tap to the trail; 44px target without adding height. */
export function QuestChip({ quest }: { quest: ActiveQuest }) {
  return (
    <Link
      href={quest.trailHref}
      aria-label={quest.ariaLabel}
      data-quest-chip
      className="relative inline-flex min-h-7 items-center gap-1.5 rounded-full border border-gold-400/55 bg-violet-800/55 px-2.5 text-xs font-extrabold whitespace-nowrap text-[#FFE45C] after:absolute after:-inset-x-1 after:-inset-y-2 after:content-['']"
    >
      <Leaf />
      <span aria-hidden="true">{quest.chipLabel}</span>
      <span aria-hidden="true" className="text-sm text-violet-300">&rsaquo;</span>
    </Link>
  );
}

/** The same entry as a compact row, for a Home that has no mastery card to hang the chip on. */
export function QuestResumeRow({ quest }: { quest: ActiveQuest }) {
  return (
    <Link
      href={quest.trailHref}
      aria-label={quest.ariaLabel}
      data-quest-row
      className="relative mt-2 flex min-h-9 items-center gap-2 rounded-xl border border-violet-600/40 bg-violet-900/40 px-3 text-sm after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']"
    >
      <span className="text-gold-300"><Leaf /></span>
      <span className="min-w-0 flex-1" aria-hidden="true">
        <b className="font-extrabold text-[#FFE45C]">{quest.chipLabel}</b>
        {quest.next ? <span className="ml-2 text-xs text-violet-200">{quest.next.action}</span> : null}
      </span>
      <span aria-hidden="true" className="text-base text-violet-300">&rsaquo;</span>
    </Link>
  );
}
