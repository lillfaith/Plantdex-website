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

## 2. What was added (integrity/v1, step 3)

`src/lib/screen-signal.ts` (pure) + `screen-signal-browser.ts` (decode to a 512px canvas, read pixels, discard).
Runs only on photographs from the live in-app camera, after the photograph is already held, off the hot path.
Any failure answers "not suspicious". It reads no EXIF or location and stores or sends nothing.

Signals evaluated, with the decision on each:

| Signal | Used | Why |
|---|---|---|
| Periodic spectral peak (FFT of a 256px centre crop; screen sub-pixel grid, moire, print halftone) | yes | Separates every screen and print fixture from the genuine photographs |
| Bezel: dark even frame on all four sides around a much brighter interior | yes, as corroboration | Laptop screens only; phones fill the frame |
| Glare: compact clipped-white patch | yes, as corroboration | Fired on 0 of 8 synthetic screens (the overlay was too soft), so it currently adds nothing; kept as a hook, not relied on |
| Plantdex card: vivid-violet region, card-like aspect, violet mass reaching all four edges | yes | Deck-specific; flowers fail the fill and four-edge test |
| Provider hints | no | Neither provider returns anything about the medium photographed |

Rules (`THRESHOLDS`): card; or peak >= 7 with bezel; or peak >= 7 with glare; or peak >= 20 alone.

Policy (`integrityVerdict`): never a denial. One suspicious photo asks for one more in-app angle (the Scan button
waits for it, with a status note). A clean second angle clears the first. A second suspicious photo makes the
observation identification-only: the channel becomes `lookup`, so no receipt is issued and nothing collects, no
mastery, no leaderboard points, no future coins. Normal single-photo discovery is unchanged.

### Measured error rates (honest)

- False positives: 1 of 48 genuine framings (24 field photographs from `field/`, whole and 70% centre crop). The one
  is a leaf crop with fine regular texture (peak 17.8-20). Product cost of a false positive: one extra photo.
- Detection on SYNTHETIC fixtures (`scripts/build_screen_fixtures.py`, not real photographs): screens 8/8, prints
  8/8, cards 8/8. These are an idealised upper bound. Real screens photographed by a phone camera at an angle will
  show weaker grids; expect a materially lower real recall, especially for phone screens at close range, matte
  laptop screens, and prints on textured paper. The real-device checklist is how that number gets measured.
- Sample size is small (24 genuine, 8 per class). Do not read 0/24 or 8/8 as a rate.
- Owner's case, a laptop screen via the native camera: with the live-camera flag on, the frame goes through this
  check; with the flag off, the OS camera hand-off cannot be distinguished from a library file and nothing here runs.

### Limits (say these out loud)

- Not proof of outdoor presence, in either direction. A real plant behind a window or a bright screen near a plant can
  trip it; a good print, an e-ink display or a cropped screen can pass it.
- Client-side and spoofable. The server receives re-encoded JPEGs and cannot recompute it. The advisory is
  effective only for honest or lazy users; a determined one bypasses it with a modified client.
- Server record: `docs/release/sql/0023_scan_suspicion.proposed.sql` (a nullable `scans.capture_suspicion`), written
  and NOT applied. The client does not send the flag today.
- Thresholds are first guesses from synthetic data and must be re-measured on real devices before being relied on.
- No coin economy is activated or referenced beyond the agreement's placeholder clause.

### Tests

`screen-signal.test.ts`: genuine vs screen/print/card fixtures, FP pin, purity, policy table.
`scan-agreement.test.ts`: shown once, version bump re-prompts, never blocks browsing, legal flag.

### Real-device checklist (owner)

Record peak, and whether the app asked for a second angle, for each. Use the in-app camera with the live-camera
flag on, test project only.

| # | Subject | Expected | Observed | Notes |
|---|---|---|---|---|
| 1 | Dandelion on a laptop screen (the original case) | asks for another angle; second screen photo gives identification-only | | |
| 2 | Same plant on a phone screen, close | as above | | |
| 3 | Printed photograph of a plant | as above | | |
| 4 | A Plantdex card | asks for another angle | | |
| 5 | Real plant, outdoors, sun | no prompt | | |
| 6 | Real plant, outdoors, shade or leaf litter | no prompt | | |
| 7 | Real plant near a window or a screen | no prompt, or a single extra angle only | | |

Any false positive on 5 to 7 is a defect in the thresholds, not in the plant.
