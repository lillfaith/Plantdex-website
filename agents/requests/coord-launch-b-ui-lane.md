# Shared Change Request: refusal notice wiring and stacking (2 design-surface files, NOT applied here)

- From lane: coordinator (launch track B)      Task: wire refusal notice to shared copy
- Needs: UI design (tier 3, human-directed; `ownership.test.ts` forbids any non-`ui` role writing the design surface)
- **Owner-approved 2026-12-07 in session** to be applied by a `ui/*` session. This branch does NOT contain the change: both files are reverted to the base.

## Why
`CollectionRefusalNotice` still carries a local copy of the refusal wording and casts the store. The shared `REFUSAL_COPY` (`src/lib/collection-refusal.ts`) exists. Also the refusal and the earned-moment card share one anchor and overlap.

## Exact proposal
The exact diff is `agents/requests/coord-launch-b-ui-lane.diff.txt` (globals.css: +9 lines of `.refusal-host` offset when `.earned-card` shows; CollectionRefusalNotice.tsx: import `REFUSAL_COPY`, drop the local types/copy and the cast). Companion test change: `src/lib/scan-route-no-manual.test.ts` expects `REFUSAL_COPY` in the notice once it lands (also in the diff file).

## Who else depends on it
`src/lib/scan-route-no-manual.test.ts` (must change in the same ui PR), `HerbdexProvider` (`lastRefusal`).

## Risk and rollback
Visual only. Revert both files.

## Does this need the owner? (coordinator fills in)
Yes (UI). Approved in session 2026-12-07; a ui session applies it.
