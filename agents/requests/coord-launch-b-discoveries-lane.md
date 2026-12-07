# Shared Change Request: journal entries pay 0 board points (4 files)

- From lane: coordinator (launch track B, `coord/launch-b2`)      Task: migration 0019
- Needs: contract (files owned by `discoveries`, tier 2)
- **Owner-approved 2026-12-07 in session.** TEST project only.

## Why
Migration 0019 makes `leaderboard_standings()` pay 0 for journal entries (competitive points follow in-app capture; nothing links a sighting to a receipt). `leaderboard.ts` mirrors the SQL and `leaderboard-schema.test.ts` (coordinator-owned) compares them, so the mirror has to move with it.

## Exact proposal (minimal diff, already on the branch)
- `src/lib/leaderboard.ts`: `journalEntry: 0`; `awardFor` returns `{awarded:false, reason:'journal-unscored'}`; rule text says journal notes earn no board points.
- `src/lib/leaderboard.test.ts`: expectations follow.
- `src/app/leaderboard/page.tsx`: description string (1 line).
- `src/components/leaderboard/BoardScreen.tsx`: `worth={... || undefined}` so a 0 is not printed (1 line).

## Who else depends on it
`leaderboard-schema.test.ts`, `e2e/leaderboard.e2e.test.ts` (requires server = `scoreFromRecords`).

## Risk and rollback
Existing scores change only once 0019 is applied (TEST only now). Revert the four files and the migration.

## Does this need the owner? (coordinator fills in)
Approved 2026-12-07 in session (scoring change). Exact-path rule in `agents/ownership.json`.
