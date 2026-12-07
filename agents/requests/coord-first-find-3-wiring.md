# Shared Change Request: first-find-3 wiring (auth modes, ScanPanel stages, Home sign-in return)

- From lane: coordinator      Task: `coord/first-find-3`
- Needs: contract

## Why
1. Auth return: the account page showed sign-in and create-account as two stacked panels, the Home First Find card linked to bare `/account/`, and skipping the one-time import offer left a player stranded on /account instead of carrying on to the returnTo.
2. Scan lane request `scan-first-find-3-scanpanel-stages.md`: mount the one-stage-at-a-time components in `ScanPanel.tsx` (coordinator exact path).

## Exact proposal
- `AuthForms.tsx`: new `AuthEntry` (two clearly named modes, "New here" default with primary "Start collecting" when a returnTo exists, "I have an account" otherwise; mode kept in `?mode=`; focus moves into the form on a switch; errors are `role="alert"`; the confirm-email notice says only what can be carried and differs for the native app).
- `account/page.tsx`: renders `AuthEntry`; `ImportLocalProgressDialog` gets `onSkipped` so a skip carries on to the returnTo. `return-to.ts` gains `returnLabel`; `useReturnTo.ts` gains `useTarget` and `useAuthModeParam`.
- `ScanPanel.tsx`: scan lane's hunks 1-3 applied (capture/review hidden-not-unmounted, consent stage, the single primary button lives in `ScanStageCapture`). Receipt, consent, camera, single-flight and outcome rules untouched.
- Ui-owned `first-quest-copy.ts` Home sign-in link: filed to the ui lane; applied at integration only if still missing.

## Risk and rollback
Navigation, presentation and wiring only. No receipt, reducer, server, migration or credential change. Revert the commits.

## Does this need the owner? (coordinator fills in)
No.

## Decision
approved: requested by owner in session 2026-12-07 (first-find redesign pass)
