# Shared Change Request: wire the native camera bridge into CameraCapturePanel

- From lane: coordinator      Task: iOS wrapper spike (`coord/ios-wrapper-spike`)
- Needs: other (scan-lane owned file)

## Why
The bridge `src/lib/native-wrapper/native-camera.ts` is built, tested and inert. Using the system camera inside the iOS wrapper needs a call from `src/components/scan/CameraCapturePanel.tsx`, which the scan lane owns.

## Exact proposal
In `CameraCapturePanel`, when `nativeCaptureEnabled()` is true: the "Open camera" action calls `const deps = await loadNativeCameraDeps(); const r = deps ? await captureWithNativeCamera(deps, 'collect') : null;` and on `r.kind === 'photo'` calls the existing `onCaptured(new File([r.frame.image.blob], ..., {type: r.frame.image.contentType}))` then `fireShutter()`. `cancelled` returns to the not-asked state; `denied` shows the existing denied copy (add "Settings > Plantdex > Camera"); `failed`/`unavailable` fall back to the existing web path and library picker. Web behaviour with the flag off is unchanged (the import is dead-code-eliminated; the identical-export test must stay green).

## Who else depends on it
`CameraCapturePanel`, `scan-capture-copy.ts` (denied wording). No server, receipt or reducer change.

## Risk and rollback
Flag off by default; revert the panel edit. A native frame carries the same declared tag as the web one; eligibility stays with the server capture session.

## Does this need the owner? (coordinator fills in)
UI wording for the denied state: yes (owner supervises capture UI).
