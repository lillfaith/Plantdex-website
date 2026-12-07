'use client';

import type { Progress } from '@/lib/progression';
import type { ScanAllowance } from '@/lib/scan-allowance';
import { allowanceLine } from '@/lib/scan-first-find';

/**
 * One compact line above the capture area: the level and XP, and the daily scan LIMIT (a limit
 * with its real numbers, never a goal). The long XP explanation lives in the celebration. Both are reads of existing numbers. The XP figures come from
 * `progress` (this file holds no threshold) and the scan count from the allowance mirror of the
 * server's daily limit. Nothing here awards anything.
 */
export function ScanGoal({
  progress,
  ready,
  allowance,
}: {
  progress: Progress;
  ready: boolean;
  allowance: ScanAllowance;
}) {
    return (
    <section
      aria-label="Your progress"
      className="holo-border flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-2xl px-3 py-2"
    >
      <p className="text-sm font-bold text-violet-50">
        Level {progress.level} <span className="font-semibold text-gold-300">{progress.levelName}</span>
        <span className="ml-2 text-xs font-semibold text-violet-300 tabular-nums">
          {ready ? progress.xp.toLocaleString() : 0}
          {progress.nextLevelXp !== null && ` / ${progress.nextLevelXp.toLocaleString()}`} XP
        </span>
      </p>
      <p className="text-xs font-semibold text-violet-200 tabular-nums" data-scan-limit="true">
        {allowanceLine(allowance)}
      </p>
      {allowance.left === 0 && (
        <p className="w-full text-xs text-violet-300">
          That is today&rsquo;s limit. Scans reset at midnight UTC.
        </p>
      )}
    </section>
  );
}
