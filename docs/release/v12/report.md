# V1.2 Enchanted Herbarium — implementation report (TEST only)
Branch v12/integration (merge of v12/a + v12/b). Built from 7ea783e5. Production untouched; no migrations applied; bundle id online.plantdex.app unchanged.

## Screen by screen
- **Native layout**: root cause of the status-bar overlap was `body` top padding that scrolls away with the page; now a fixed status-bar scrim in the ground colour plus inset-aware dialogs, dark status-bar style (Info.plist). `body overflow-x: hidden` had made body a scroll container so no sticky bar ever stuck; now `clip`. Layout audit (simulated 47/34 insets) asserts nothing renders in the top inset while scrolled: passes on all routes (MOCKED-BROWSER).
- **Take photo**: opens the native camera directly (CameraSource.Camera); cancel returns cleanly. Identify from library is a separate action (Photos), identify-only; a mixed camera+library set cannot collect (AUTOMATED test).
- **Review**: focused "Your discovery" stage, one large photo with pixel corner brackets, two optional slots, retake/remove, Identify reachable without scrolling at 390x844 and 320x568.
- **Consent**: compact dark sheet, gold "Send photo(s)", "Not now", "Back to photos", real provider names, accurate count, privacy link. Logic unchanged.
- **Result**: "Looks like Dandelion?" with match % ("a suggestion until you say yes"), Your photo vs Card artwork side by side, one safety notice, alternatives listed honestly.
- **Celebration**: full-screen sequence, nav hidden, dots, Skip, Close. First-ever find: card -> meet your companion -> what you earned -> continue ("Learn my new card", Visit my Garden, Keep scanning). Later finds: compact card+rewards -> continue. Field Card / duplicate / Seed Shelf use distinct states. Built from what the store recorded; back/skip/close/reopen never re-award (AUTOMATED).
- **Tokens**: Enchanted Herbarium palette (plum, lavender, dusty rose, sage, ivory, antique gold #e3bd62), pill buttons, lighter borders, smaller headings, stepped 8-bit edges and pixel ornaments.
- **Plant profile**: card centred ~70% width with gold hairline frame + pixel corners, compact Front/Back + Enlarge, tap to enlarge; dark plum page with localized ivory reading panels; medicinal uses as a compact list with full names + glossary short definitions; "traditional use, not proven treatment" said once; safety distinct.
- **Learning**: plum dialog with ivory question card; sprout -> growing, real XP, next actions (unchanged logic).
- **Home, Garden, Collection, Explore, Field Pass**: new look via shared tokens only; no structural change this pass (V1.1 structure kept).

## Known weaknesses (honest)
- Scan landing still stacks two safety panels and the sign-in choice twice before the camera.
- The "Meet your companion" stage shows the sprite small on its ground patch; it should be larger.
- Celebration screenshots come from a QA harness with fixture rewards (numbers are illustrative of layout, not a real account).
- Home/Garden/Explore structural game-feel asks were not done.
- 200% text: celebration passes; other pages partly checked.

## Verification
AUTOMATED: `npm run verify` exit 0 (3155 passed, 18 skipped); `audit_sprites.py` exit 0.
MOCKED-BROWSER: scan-stage and celebration screenshots at 390x844 and 320x568 (+200% for celebration) in `final/`; journey sheet `journey-contact-sheet-390.png`.
REAL-TEST-BACKEND: not run. REAL-DEVICE: not run.
