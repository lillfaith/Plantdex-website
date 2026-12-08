# V1.1 Lane A: native report

Evidence labels: AUTOMATED, MOCKED-BROWSER (Chromium, not WKWebView). Nothing here is REAL-DEVICE; the owner's recording is the only device evidence.

## M1 Scan
- "Camera preview (test)" was a shipped string in `ScanPanel` shown whenever `NEXT_PUBLIC_CAMERA_CAPTURE=on`, not a fixture camera. The native plugin path (`@capacitor/camera` via `captureWithNativeCamera`, gated by `NEXT_PUBLIC_NATIVE_WRAPPER=on` and `Capacitor.isNativePlatform()`) was already wired. The line now comes from `captureChannelNote()` in `src/lib/scan-flow.ts` (no test wording; unit-tested). Lane B restyles it, never re-words it.
- A native capture failure no longer falls back to the web `getUserMedia` preview (empty on a device); it shows "could not take a photo, Try again".
- Denied: Settings recovery copy as before, and the panel re-checks the native permission on focus/visibility so returning from Settings clears the block.
- Haptics: `haptic('capture')` on the shutter, `haptic('match')` on a matched scan, existing discovery haptics unchanged. All are one light impact, no-op on web and under reduced motion; never fired on a refusal (pinned by `haptics.test.ts`).
- Unchanged: camera-only eligibility, library identify-only, receipts, duplicate protection.

## M2 Layout root cause (from the owner's recording + build)
- Status bar: nothing padded the top (`contentInset: never`; only one dialog used `safe-area-inset-top`). `body` now owns top/left/right insets; header marks add the top inset; full-screen dialogs too.
- Sideways pan and clipped nav ("Explor"): `overflow-x: clip` alone does not stop WKWebView widening its layout viewport, which drags every `fixed inset-x-0` bar with it. Root is now width-locked, `overflow-x: hidden`, `touch-action: pan-y pinch-zoom`, `overscroll-behavior-x: none`. Home card fan also clipped (it was 28px wide at 320px with the root clip removed).
- Home indicator: nav already pads `env(safe-area-inset-bottom)`; the sideways shift likely caused the clipped labels. Not reproducible in Chromium. REAL-DEVICE check required.
- Keyboard: no Capacitor Keyboard plugin installed; the nav and sticky bars already hide while an input is focused.
- Audit: `node scripts/qa/v11-layout.mjs out <port> [--shots dir]`, all exported routes at 390x844 and 320x568, root clip removed during measurement: 0 failures. 200% root text is advisory (many routes still wider at 320px; WARN list in the script output, not fixed here).
