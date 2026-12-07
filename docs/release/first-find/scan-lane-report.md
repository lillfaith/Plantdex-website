# Scan lane report: first-find (`agent/scan/first-find`)

## Shipped (scan-owned files only; ScanPanel untouched)
- `lib/scan-first-find.ts`: counting rule sentence, `Daily limit: N of M scans left`, sign-in link (`/account?returnTo=%2Fscan[&target=...]`, open-redirect safe local stub of the coordinator `return-to`), `collectGate`, twelve outcome notices (only `confirmed-new` has `earned`), claim mapping (`already_claimed`/`already_held` -> repeat), refusal-over-success, reconcile-before-replay decision, single-flight guard, review actions.
- `ScanGoal`: one compact line; "Daily scan goal" and the duplicate XP explanation removed.
- `app/scan/page.tsx`: tutorial now an expandable `<details>` BELOW the panel; smaller scout.
- `ObservationPhotos`: camera on => one whole-plant shot first, optional angles behind "Add another angle" or after the first shot; distinct "Identify from library (identify only)" button (import source = lookup channel, never collect).
- `scan-consent` / `ProviderConsent`: names one provider when `NEXT_PUBLIC_IDENTIFICATION_PROVIDER` is set, else the neutral both-providers wording.
- `CollectFlow`: Dandelion only (see species.md).
- New components `ScanCollectGate`, `ScanReviewActions`, `ScanOutcomeNotice`; 24 tests in `lib/scan-first-find.test.tsx`.

## Gaps (need the SCR, `agents/requests/scan-first-find-scanpanel-mounts.md`)
- The new components are not mounted in `ScanPanel`; no candidate-side photo strip, distinguishing traits or reviewed look-alikes (no such data exists in repo; omitted, not invented); per-account persisted confirm state; ScanOutcomeNotice not wired to live states.
- Camera-visible-without-scrolling at 390x844 not measured in a browser; only structurally reduced (compact header, tutorial moved).

## Simulated vs real
All unit/static-markup tests. No provider calls, no browser run, no deploys, no migrations, receipts/server untouched.
