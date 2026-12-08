# D2.3.1 fidelity report (real build vs approved references)

Method: the TEST export (flags camera/consent/confirm-RPC on, TEST Supabase ref only) served locally and driven by Chromium at 390x844 and 320x568 with the network MOCKED. These are browser checks of the real build, not a phone and not the real backend. References: `origin/design/d2-3-final` (home, reveal, profiles, learning, collection 80a) and `origin/design/d2-2-final` (collection, garden, explore, field pass, scan). Shots: `shots/` (every screen, `_390` and `_320`), contact sheets `contact-sheet-390.png` / `contact-sheet-320.png`. Root cause: `root-cause.md`.

## Integrator screens

| Screen | Verdict | Reason |
|---|---|---|
| Global surfaces and contrast (P0) | MATCH | The lavender-ground regime (and the dark-ink remaps it and `[data-shade]` applied) is gone; one flat midnight ground; computed-colour sweep of 11 routes x 2 states finds no text under AA except the transparent gold-gradient headings (false positives) and Scan capture micro-labels, which are Agent 2's and were re-checked visually. |
| Home first-time (home-1) | MATCH | Dark, labelled "Example: what you could find" card and companion in the approved dusk scene, serif headline, flat gold key visible at 390 and 320 without scrolling. "How PlantDex works" row is the existing "What counts as a find?" disclosure. |
| Home first find / learning / mastery (home-2/4) | ACCEPTABLE DEVIATION | Same dusk hero with the player's own card and companion, tag, serif headline, gold action, Also waiting list. The mock's traditional-traits box, progression dots and name/scientific block are not drawn (returning logic unchanged). |
| Home collector / research (home-6) | ACCEPTABLE DEVIATION | Dark, serif, real insignia and progress; the deck CTA beneath keeps its legacy treatment. |
| Collection 390/320 (80a, 10a-d) | MATCH | Tabs, count with segmented bar, single-row Search / Filter / one columns toggle (no clipped labels at 320), numbered dark patterned undiscovered backs, lavender learned ring, gold mastered ring with tabs, caption outside the art, 2 and 3 columns, filter sheet, restore on return unchanged. Counts and logic untouched. |
| Collection "Saved on this device" notice | REQUIRES FIX (minor) | `LocalProgressNotice` is still a tall rounded panel at the top for signed-out players with progress; it pushes the cards down. Not in the reference; left because it is a data-loss warning (wording owned by the account lane). |
| Garden empty / populated / mastered (garden-*) | MATCH | The whole approved 130x206 scene is the page (root cause was a 96px-tall sky strip behind an empty box). Companions stand in beds at the approved scale, #-stakes, selection arrow, one detail sheet with Found/Learned/Mastered track, hint, Open card and a sticky gold action. Tap targets are buttons with names; "All your plants" is the accessible list. More than six plants page through "Earlier / More plants". Beds that the three art variants do not draw tilled are tilled in CSS. |
| Explore (explore-full-scroll) | MATCH | Serif title, Atlas / Research / Learn tabs, five full-width habitat bands with the approved art and flora, real counts ("11 of 19 ... recorded in Georgia", "You have collected N of them") and the statewide, not-near-you wording. `/quests/habitats*` routes untouched (flag-gated). Learn tiles are flat plum. |
| Primitives (`ff-*`, `pd-*`, `holo-*`, `photo-slot`, gradient buttons) | ACCEPTABLE DEVIATION | One central restyle to flat plum surfaces, square corners, flat gold bevelled primary; the old gold-to-pink gradient pattern is retired by one attribute rule. Some deep screens (consent dialog, leaderboard internals, journal, seed shelf) are dark and legible but not individually redrawn. Journal, Learn glossary and Research are dark, not ivory as D2.3 specifies. |

## Agent 2 screens (real build, MOCKED network, Chromium; not a device). Shots in `shots-b/`.

| Screen | Verdict | Reason |
|---|---|---|
| Plant profile, discovered (60a/60b), 390 | MATCH | Dark band with compact card + aligned Front/Back/Enlarge, ivory field guide, serif identity, encounter/season/Safety notes, progression diamonds, Medicinal uses (full printed list, full trait names) immediately after identity, sticky action. Tabs below keep compounds, preparations, parts, taste, symbols, ID, habitat, look-alikes, sources. |
| Plant profile 320 | ACCEPTABLE DEVIATION | Companion sprite shrinks to 48px and title steps to 30px to avoid wrapping; otherwise as 390. |
| Printed warning (62a), site caution (62b) | MATCH | Warnings sit between progression and Medicinal uses, above everything else; hazard plants show the "Important safety information" block in full. |
| Undiscovered (63a) | ACCEPTABLE DEVIATION | Still the dark locked page, not ivory; undiscovered info rules unchanged. |
| Learning question / correct / wrong / fail / success (70a-c) | MATCH | Ivory full screen, small card preview, progress, serif question, lettered answers with non-colour state labels, feedback built from the card data, companion sprout to growing, See it in the Garden + Back to the card, retry works. Reduced motion exercised (no animation, final state). Success shows the real +50 XP (XP_FOR_LEARNING); the mockup's "no XP" line was wrong and is not shown. |
| Scan photo/card comparison (40a/40b) | MATCH | Real photo fixture and real card art side by side. The earlier placeholders were the fixture (the logo as the photo) plus the intentional locked tile; owner-approved real art kept (spoiler question flagged to owner). |
| Scan result hierarchy (40a-40f) | ACCEPTABLE DEVIATION | Integration reordered it: your photo + the card pair first, then headline and plain uncertainty, then the unchanged `ScanCaution` directly above the best-match actions (same component, same words, never gated on a score; every non-list state keeps it at the top). The result block is still one rounded panel (approved art is unboxed). See `scan-result_390/320.png`. |
| Scan idle | ACCEPTABLE DEVIATION | Contrast fixed to AA; camera tile is the dominant action. |
| Reveal (d2-3) | MATCH | Captured on the TEST-flag build with the confirm path mocked at the network (Playwright route mocks for auth, open_capture_session, claim_discovery; red SIMULATED banner in the shots). Full-screen dark dialog, bottom nav `display:none` while open, 250px card, companion beside the name, +100 XP, View in garden and Scan again reachable at 390 and 320 (`reveal_390/320.png`). Real device still needs the signed-in in-app camera confirm. |
| Field Pass (20a) | ACCEPTABLE DEVIATION | Ivory passport on midnight, AA text; the fixture has no signature plant/companion/insignia selected, so the signature card and companion areas were not exercised. |
| Nav | MATCH | Approved 9x9 pixel glyphs, five tabs, gold Scan key, distinct selected state (ivory key + ring). |

## Learning XP (source of truth)
`XP_FOR_LEARNING = 50` in `src/lib/progression.ts` is the rule; live shows +50 XP. The mock-up line saying no XP was a mock-up error and is not shown. Logic unchanged.

## Scan comparison placeholders
The earlier placeholders were fixture content (logo as photo) plus the intentional locked tile. The captured shots use a real-looking fixture photo and the real card art (owner-approved).

## Fixed vs remaining
Fixed: lavender regime, dark-on-dark text, Collection, Garden scene, Explore bands, Home states, primitives, scan result order, reveal capture, 3-col captions at 320, tests updated only where they pinned superseded markup (page-themes, boss Garden markup, field-card tile strings, locked grid tile, tailwind candidate path).
Remaining: saved-on-device notice (above); Journal/Learn/Research ivory; nav glyph polish on device; Scan capture micro-labels `cf-hint` contrast; `audit_sprites.py` reports `taraxacum-officinale-boss frame 0: 2 disconnected pieces` (pre-existing, sprites untouched in this pass); real-device camera, backend and email flows.

## Verification
`npm run verify` passed once on the integrated branch (lint, typecheck, check:edge, 3108 tests, build). `scripts/qa/camera-recovery.mjs` and `scripts/qa/auth-return.mjs` ALL PASSED against the TEST export. Mocked-network browser checks are separate from real device/backend checks (`iphone-checklist.md`).
