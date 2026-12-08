# Acceptance matrix, restore/final

Levels: AUTOMATED (vitest, tsc, lint, build, edge sync), MOCKED-BROWSER (Chromium, mocked network, simulated insets), REAL-TEST-BACKEND (TEST Supabase, owner phone), REAL-DEVICE (iPhone, WKWebView). "Done" = what was run here; "Owner" = still to do.

| Journey | AUTOMATED | MOCKED-BROWSER | REAL-TEST-BACKEND | REAL-DEVICE |
|---|---|---|---|---|
| **A. New player**: welcome intro, Home (new), Scan capture/review/consent/processing/result, first celebration (card, companion, rewards, continue), card check, sprout-to-growing, Garden, Home (returning) objective, mastery moment, Explore habitat | Done: `npm run verify` (3160 tests, build, edge check), reveal beats, knowledge-check, earned-moment, ownership tests | Done: every stage shot at 390 and 320 (celebration also 200%); `v12-celebration-shots` footer and top-inset asserts pass; `camera-recovery` and `auth-return` pass | Owner: sign in on the TEST project, confirm a find with the in-app camera | Owner |
| **B. Returning player**: Home objective, Collection populated, Profile discovered/learned/mastered, Player Profile, Field Board | Done | Done (shots) | Owner: progress sync after sign-in | Owner |
| **C. Routine discovery**: later-find quick celebration, heavy rewards, XP bar, level up, Field Card unlock | Done: reducer idempotency, no re-award, haptic code paths intact (`capture`, `match`, discovery turn, mastery) | Done: later, heavy and field presets | Owner | Owner: haptics |
| **D. Non-collectible**: identify-only library photo, uncertain result, Seed Shelf outcome | Done: consent, camera-only eligibility, mixed-set tests | Done: library path result; Seed Shelf page | Owner: real species with no card | Owner |
| **E. Failures**: camera denied then allowed, offline/unconfigured identifier, consent declined, auth return | Done | Done: `camera-recovery`, `auth-return`, failure state wording | Owner | Owner: native permission sheet |
| **F. Expansion (draft)**: collections bar, draft profile banner, Collection n/45 and n/85 | Done: expansion compat tests | Done: Collections bar and `eupatorium-perfoliatum` draft profile; banner now clears the header marks | Owner | Owner |
