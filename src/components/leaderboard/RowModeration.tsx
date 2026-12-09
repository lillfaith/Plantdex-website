'use client';

import { useState } from 'react';
import { REPORT_OUTCOME_MESSAGE, REPORT_REASONS, type ReportReason } from '@/lib/leaderboard-moderation';
import type { ReportOutcome } from '@/lib/remote-leaderboard';

/**
 * "Report name" and "Block" for one OTHER player's row (App Store guideline 1.2). Never rendered for the viewer's own
 * row or for a row with no handle. Reporting sends the opaque handle and one reason; blocking is local to this device.
 */
export function RowModeration({
  handle,
  onReport,
  onBlock,
}: {
  handle: string;
  onReport: (handle: string, reason: ReportReason) => Promise<ReportOutcome>;
  onBlock: (handle: string) => void;
}) {
  const [reason, setReason] = useState<ReportReason>('offensive');
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const send = async () => {
    setSending(true);
    try {
      setNote(REPORT_OUTCOME_MESSAGE[await onReport(handle, reason)]);
    } catch {
      setNote(REPORT_OUTCOME_MESSAGE.error);
    } finally {
      setSending(false);
    }
  };

  return (
    <details className="mt-1 text-xs text-violet-200" data-board-moderation>
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-violet-200 underline underline-offset-2">
        Report or block
      </summary>
      <div className="mt-1 space-y-2 rounded-lg bg-plum-800 p-2">
        <label className="block">
          <span className="block font-semibold text-violet-100">Report this name because it is</span>
          <select
            value={reason}
            onChange={(event) => setReason(event.target.value as ReportReason)}
            className="mt-1 h-11 w-full rounded-lg border border-violet-600 bg-plum-900 px-2 text-sm text-violet-100"
          >
            {REPORT_REASONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={sending}
            onClick={() => void send()}
            className="min-h-11 rounded-full border border-violet-400/70 px-4 text-sm font-semibold text-violet-100 hover:bg-plum-700 disabled:opacity-50"
          >
            Report name
          </button>
          <button
            type="button"
            onClick={() => onBlock(handle)}
            className="min-h-11 rounded-full border border-violet-400/70 px-4 text-sm font-semibold text-violet-100 hover:bg-plum-700"
          >
            Block player
          </button>
        </div>
        <p className="text-violet-300">Blocking hides this player on this device only. They are not told, and it does not report them.</p>
        <p role="status" aria-live="polite" className="font-semibold text-violet-100">
          {note}
        </p>
      </div>
    </details>
  );
}
