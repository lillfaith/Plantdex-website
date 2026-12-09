-- PROPOSED, NOT APPLIED. TEST PROJECT ONLY, after owner review.
-- Record the advisory on-device reproduced-imagery flag on the scan row. A CLIENT SIGNAL: spoofable, so it is
-- telemetry for tuning thresholds and never an input to XP, mastery, receipts or the leaderboard.
-- No update policy is needed: it is written in the same insert as the rest of the row.
alter table public.scans add column if not exists capture_suspicion text
  check (capture_suspicion is null or capture_suspicion in ('none', 'ask-another', 'identification-only'));
-- Follow-ups when applied: add to the scans insert in src/lib/scans.ts, to the account export, and to the
-- schema test that pins the scans column list. Deletion already removes the row.
