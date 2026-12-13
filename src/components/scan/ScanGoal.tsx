'use client';

import type { Progress } from '@/lib/progression';
import type { ScanAllowance } from '@/lib/scan-allowance';
import { ScanAccent } from './ScanAccents';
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
  attached = false,
}: {
  progress: Progress;
  ready: boolean;
  allowance: ScanAllowance;
  /** Tucked directly under the camera panel, as its footer. */
  attached?: boolean;
}) {
  const pct = Math.round(progress.fraction * 100);
  return (
    <section aria-label="Your progress" className={`holo-border space-y-2 px-3 py-2.5 ${attached ? 'scan-xp--attached' : 'rounded-2xl'}`}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-bold text-violet-50">
          Level {progress.level} <span className="font-semibold text-gold-300">{progress.levelName}</span>
        </p>
        <p className="text-xs font-semibold text-violet-200 tabular-nums">
          {ready ? progress.xp.toLocaleString() : 0}
          {progress.nextLevelXp !== null && ` / ${progress.nextLevelXp.toLocaleString()}`} XP
        </p>
      </div>
      <div className="scan-xp__track h-2.5 overflow-hidden rounded-full bg-plum-950/80 ring-2 ring-violet-400/50" aria-hidden="true">
        <div
          className="scan-xp__fill h-full rounded-full bg-gradient-to-r from-gold-500 to-pink-accent"
          style={{ width: `${Math.max(pct, progress.xp > 0 ? 3 : 0)}%` }}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-violet-500/30 pt-2">
        <p className="text-xs font-semibold text-violet-100 tabular-nums" data-scan-limit="true">
          {allowanceLine(allowance)}
        </p>
        <ul aria-hidden="true" className="grid flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${allowance.limit}, minmax(0, 1fr))`, minWidth: '6rem', maxWidth: '10rem' }}>
          {Array.from({ length: allowance.limit }, (_, index) => (
            <li key={index} className={`h-2 rounded-[2px] ${index < allowance.used ? 'bg-gold-400' : 'bg-plum-950/80 ring-1 ring-violet-400/40'}`} />
          ))}
        </ul>
      </div>
      {attached && (
        <>
          <ScanAccent name="tuft" scale={3} className="scan-accent--foot-l" />
          <ScanAccent name="bloomLilac" scale={3} className="scan-accent--foot-r" />
        </>
      )}
      {allowance.left === 0 && (
        <p className="text-xs text-violet-300">That is today&rsquo;s limit. Scans reset at midnight UTC.</p>
      )}
    </section>
  );
}
