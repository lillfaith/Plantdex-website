# Shared Change Request (scan lane -> coordinator): mount the one-action-per-stage components in ScanPanel

- From lane: scan   Branch: agent/scan/first-find-3
- File not owned by scan: `src/components/scan/ScanPanel.tsx` is NOT in the scan globs here (coordinator wiring). The diff below was NOT applied or compiled by the scan lane; apply, run `npx tsc --noEmit` and `npm test`.
- Shipped and tested, waiting to be mounted: `src/lib/scan-stage.ts` (`stageFor`, `controlsFor`, `createIdentifyGate`), `ScanStageCapture`, `ScanStageConsent`, `ScanStageResults` + `src/lib/scan-results-view.ts` (`resultView`).

## 1. Imports (replace `import { ObservationPhotos } ...`)
```ts
import { ScanStageCapture } from './ScanStageCapture';
import { ScanStageConsent } from './ScanStageConsent';
import { stageFor } from '@/lib/scan-stage';
```

## 2. After `const canIdentify = ...` add
```ts
const [consentRequested, setConsentRequested] = useState(false);
const scanStage = stageFor({ photoCount: photos.length, minimum: photoMinimum, consentNeeded: consentPending,
  consentRequested, busy, hasResult: !!result, confirmed: !!confirmed });
const showCapture = scanStage === 'capture' || scanStage === 'review';
```
(`stage`/`setStage` already exist in ScanPanel for the busy sub-state, hence `scanStage`.)

## 3. In `<section aria-label="Identify a plant">`
- Replace `<ObservationPhotos .../>` with (keep it MOUNTED, only hidden, so held photos survive consent/results):
```tsx
<div hidden={!showCapture}>
  <ScanStageCapture key={cameraKey} stage={scanStage === 'review' ? 'review' : 'capture'} photoCount={photos.length}
    consentNeeded={consentPending} busy={busy} outOfScans={outOfScans} onPhotos={setPhotos}
    scope={user?.id ?? null} onCameraOpen={openSession}
    onContinue={() => setConsentRequested(true)} onIdentify={() => void run(photos)} />
  {/* capture-channel <p> and the "Fill the frame" <p> stay here, inside the hidden-able div */}
</div>
```
- In the `capture-channel` paragraph delete the `photos.length > 0 ? LOOKUP_NOTICE.heading` branch (render null there): `ObservationPhotos` now shows the single "Identify only" badge.
- Delete the old `{consent.required && consent.known && !consent.accepted && <ProviderConsent/>}` block, and the whole `data-scan-action-bar` div with the "Get Identification" button (the review stage owns the one primary button; `ScanStageCapture` renders it). Keep the out-of-scans sentence.
- Add, after the capture div:
```tsx
{scanStage === 'consent' && (
  <ScanStageConsent photoCount={photos.length} declined={consent.declined}
    onAccept={() => { consent.accept(); setConsentRequested(false); void run(photos); }}
    onDecline={consent.decline} onBack={() => setConsentRequested(false)} />
)}
```
`identifyPlant` still re-checks consent from storage (`consentScope`), so consent.accept()'s synchronous write is what lets `run` proceed; no bytes leave before it.

## 4. Results (optional second step)
Render `<ScanStageResults view={resultView({candidates: result.candidates, provider: result.provider, identifyOnly: sentChannel !== 'collect', signedIn: !!user, shelfEligible})} photoUrl={preview} onNext=... onNoneMatch=... onAnotherAngle={takeNewPhoto} />` in place of the candidate list header + repeated ineligibility notices; keep every existing confirm/receipt/refusal/retry path as is, and keep `<ScanCaution/>` unconditional above the answer.

## Tests to keep green / add on your side
`scan-panel-first-find.test.tsx` and `scan-photo-modes.test.ts` read ScanPanel source: update the `canIdentify`/`photoMinimum` regexes only if you rename them.
