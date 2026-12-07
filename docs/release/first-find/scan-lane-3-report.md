# Scan lane report 3: first-find (`agent/scan/first-find-3`)

## Root cause: camera does not recover after Deny -> Allow
Not a native prompt problem. `scan-capture.ts` remembered a decline in localStorage (`plantdex.camera-capture.v1:<scope>`) and (a) `probe` landed straight in `denied`, (b) `request` was a hard no-op in `denied` ("never asked twice"). So after allowing the camera in Settings the app never called `getUserMedia` again and showed the blocked copy forever. The native iOS/Safari prompt is separate and was never the issue.

## Shipped
- Camera: `denied` is now left by the player's own "Try again" (re-asks `getUserMedia`); the stored decline is a hint only and is cleared on success or when the permission query says granted/prompt; `refresh()` re-reads `navigator.permissions` on visibilitychange, pageshow, focus; `watch()` uses the permission change event where fired. New `overconstrained` state (retries once with plain `video: true`). Distinct concise copy per failure (denied, no camera, busy, overconstrained, generic, insecure, unsupported), numbered recovery steps (Safari: aA > Website Settings, or Settings > Safari > Camera). Held photos live in `ObservationPhotos` state, so camera errors never clear them.
- `scan-stage.ts`: pure stage machine (capture, review, consent, identifying, results, confirm), closed control list per stage, mode rules (camera 1 / library 2 / standard 2, max 3) and all capture copy generated from `scans.ts` constants; "optional vs required" and "3 recommended" removed. `createIdentifyGate` is the consent gate.
- Library mode: one "Identify only" badge in `ObservationPhotos`, switching to library closes the camera panel, duplicate-photo warning with a "Remove the copy" action.
- Consent: `ScanStageConsent` (photo count, shipped provider via `consentBodyFor`, privacy link, Back), asked only for a READY set. Network-spy test: 0 requests before consent, 1 after.
- Results: `scan-results-view.ts` (bands likely / several / weak / none from provider thresholds, card status, collect status, one next action) and `ScanStageResults` (photo, common name, uncertainty, one collect line, compact alternatives, sticky None match / Try another angle, taxonomy in `<details>`, short safety line).
- Tests: `scan-camera-recovery.test.tsx` (mocked mediaDevices per error, Deny -> Allow incl. panel), `scan-stage.test.ts`, `scan-results-view.test.tsx`; older copy-pinning tests updated. `npm run verify` green.

## Not done / requests filed
- `agents/requests/scan-first-find-3-scanpanel-stages.md`: exact ScanPanel wiring (not applied; ScanPanel is not scan-owned). Until merged, stage components and `ScanStageResults` are built and tested but not mounted; ObservationPhotos changes (single Identify only badge, derived copy) are live. ScanPanel still prints LOOKUP_NOTICE.heading too (second indicator) until the request lands.
- Playwright reproduction in a real browser not run (no Chromium in this sandbox); reproduced by reading code and with jsdom + mocked `mediaDevices`/`permissions`.
- Results does not yet render candidate synonyms/taxonomy reconciliation beyond top-candidate basis; ui agent owns `ff-*` styling (none used).

## Only a real iPhone can verify
Safari fires no reliable permission change event and `permissions.query('camera')` may throw or be absent: confirm the blocked panel's steps match iOS menus, that returning from Settings shows the panel, that "Try again" re-prompts or succeeds after Allow, that the stream stops on backgrounding, and that the sticky bars clear the bottom nav and home indicator.
