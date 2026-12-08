# Discovery integrity report (integrity/v1)

Status: investigation (step 1). Implementation sections are appended as each step lands.

## 1. What the camera-only rule checks today

Provenance only, never content.

- Client: a frame from `getUserMedia` (`scan-capture-camera.ts`) is tagged `source: 'live-camera'`; a file from the
  picker or library is tagged `import`, which is identification-only (`ObservationPhotos.tsx`). With the live camera
  flag off, the input uses `capture="environment"`, which hands off to the OS camera app, and the page cannot tell
  that file from a library file. The tag is a declaration by the caller.
- Server (`0016_discovery_capture_enforcement.sql`, `identify-plant/capture.ts`): a server-issued single-use
  10-minute capture session, a nonce hash, a minimum elapsed time (`capture_too_fast`), SHA-256 digests of the
  re-encoded images (single use across accounts), 2 or 3 images, and a matcher-confirmable taxon. Every rule is about
  who asked, when, and whether the bytes were seen before.
- Nothing decodes or inspects pixels. A laptop screen, a phone screen, a printed photograph or a Plantdex card shown to
  the in-app camera is a valid capture. This matches CLAUDE.md "Progression is self-declared": the app never claimed
  to verify presence, and the receipt means "captured in the app", not "outdoors".
- CLAUDE.md "Detecting the card from the image was considered and rejected" because a false positive DENIES A REAL
  FIND. This work keeps that concern as the governing constraint: a signal never denies. It only asks for one more
  in-app angle, and if still suspicious the result is identification-only.
- Client signals are spoofable (a modified client skips the check and the server cannot recompute it from re-encoded
  JPEGs it does not decode). The flag is therefore advisory friction against casual reproduction, not security.
