# Shared Change Request: receipt confidence floor reaches the scan lane's client (4 files)

- From lane: coordinator (launch track B, `coord/launch-b2`)      Task: docs/release/receipt-confidence-decision.md
- Needs: contract (files owned by `scan`, tier 2)
- **Owner-approved 2026-12-07 in session.** TEST project only; the floor (0.15) stays provisional; enforcement stays off.

## Why
Migration 0018 refuses a receipt below the floor. Without the client mirror a player taps confirm and is refused by the server; the client should skip the claim and say why.

## Exact proposal (minimal diff, already on the branch)
- `src/lib/scan-receipt.ts`: `score?` on `ConfirmInput`; `shouldClaim` and the confirm path return false / `blocked(LINE_LOW_CONFIDENCE)` when `score` is given and `!meetsReceiptFloor(score)`; one wording line for `receipt_ineligible`.
- `src/lib/scan-receipt.test.ts`: cases for below / at / above the floor.
- `src/components/scan/ScanPanel.tsx`: pass the chosen candidate's provider score into the gate (2 lines).
- `src/lib/scan-edge-harness.ts`: optional `score` on the harness candidate type (3 lines).

## Who else depends on it
`observation-capture-receipt.ts` (`meetsReceiptFloor`, coordinator-owned, mirrored to `_shared`). No new network call, no dependency.

## Risk and rollback
Client-only and conservative (skips a claim the server would refuse). Revert the four files.

## Does this need the owner? (coordinator fills in)
Approved by the owner 2026-12-07 in session. Landed via an exact-path rule in `agents/ownership.json` (precedent #84); no globs.


Addendum (2026-12-07, owner-approved in session): src/lib/receipt-floor-ambiguity.test.ts, the 0.15 floor ambiguity tests, added as a ninth exact path.
