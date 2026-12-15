'use client';

import type { ScanAllowance } from '@/lib/scan-allowance';
import { allowanceLine } from '@/lib/scan-first-find';

/**
 * The daily scan LIMIT with its real numbers (never a goal), as one muted line. The level and XP bar used to live here; XP now lives on Home and the
 * Profile only, so the Scan screen is just about taking a better photo. Nothing here awards anything or reads progress.
 */
export function ScanGoal({ allowance }: { allowance: ScanAllowance }) {
  return (
    <p className="text-center text-xs font-semibold text-violet-300 tabular-nums" data-scan-limit="true">
      {allowanceLine(allowance)}
      {allowance.left === 0 && ' Scans reset at midnight UTC.'}
    </p>
  );
}
