# UI checkpoint 1 (ui/checkpoint-1, from baseline 7a81df42)

Three screens only, at 390x844 DPR2, fresh signed-out player, preview flags on (CAMERA_CAPTURE, SCAN_CONSENT, CONFIRM_SCAN_RPC). PNGs in this folder: `home|scan|collection-before|after.png`. Production, the baseline branch and `preview/release-candidate` untouched.

## 1. Welcome / routing reproduction (baseline build): NOT reproduced
Scripted, fresh context, Playwright Chromium. Evidence: `welcome-fresh-baseline.png` and results below.
- Fresh load of `/`: Home paints, welcome dialog opens ~after hydration (by design: `shouldShowWelcome`). Y, as designed.
- "Start collecting" only advances scene 1 to 2 (stays on `/`, dialog open). By design, not a route change.
- Last scene "Skip the tour and find my first plant" goes to `/scan/`; Home afterwards, and after reload: no dialog. Skip: dialog closes, stays closed after reload and on `/herbdex`.
- Fresh deep link to `/herbdex` shows the welcome once (pathname rule); `/scan` does not.
- Not reproduced: welcome persisting on Home after dismissal, wrong routing after Start collecting/Skip, blank dark frame. The video's "Home first, then welcome" is the designed order; the dark frame and repeat could not be tied to the app (the review itself says so, p.11). Nothing fixed. Open: iPhone with slow assets / Back / resume still untested here.

## 2. Mockups located (owner-supplied, not committed)
Design Review PDF (p.1-18 read; 19-23 not reviewed), inspo board SVG (= the "edited reference" artboards in the PDF, rasterised), 7-artboard export (current state). None existed in the repo.

| Page / artboard | Adopted | Skipped / why |
|---|---|---|
| p.1 verdict, "first change I'd ship" | First Find on entrance, camera in reach | Garden sprite appearing in its exact spot: needs progression/Garden flow, out of scope |
| p.2 Home | Lead with "Find my first plant" + badge + Amber Ring frame (existing `FirstQuestCard`, `first-find`, no XP) | Browse cards link kept as-is; moving the deck offer lower; larger sprites; "Help Dandelion grow" return state (new progression) |
| p.3 Scan | Camera tile before XP/daily panel; in-app-camera sentence visible | Pink recolour, plum label deepening, compact tutorial, one verified demo pair: scan lane/coordinator files; see `agents/requests/ui-scan-camera-in-reach.md` |
| p.4 Collection | Cards pulled up toward first viewport; header copy trimmed on phones | Expandable naturalist panel, stat-to-filter links, #03 badge: later checkpoint |
| p.5 My Collections covers | none | Themed covers need approved memberships; not in scope |
| p.6 Card | none | Not one of the three screens |
| p.7 Garden, p.8 Quests, p.9 Profile, p.15 Seasons | none | Out of scope; Seasons stays dark plum and gold (no #133) |
| p.10-16 recording notes | Welcome repro (above) | "Track this plant", target tracking, rotating-offer rework: owner questions |
| p.17-18 proposed sequence | none | Needs verified-claim reveal; coordinator lane |
Inspo/edited references: Home, Scan (candy pink), Collection (naturalist card) matched the PDF; only the card order/First Find parts were taken.

## 3. PR #132 pieces
#132 (preview/visual-132, one commit a87cfc4f) is two small hunks: Home eyebrow `max-sm:pt-10` (clears header marks below 640px) and hiding the fixed bottom nav while a text field has focus. Both reused (they fit: Home top, phone keyboard); nothing skipped. #133 lilac, #135 Passport, visual-all not used.

## 4. The three screens (before / after)
- Home: new players see "Make your first find / FIND MY FIRST PLANT" (-> /scan) with the First Find badge and Amber Ring frame directly under the characters, in the first viewport. It is the existing starter objective; it disappears after the first find; no XP or progression added. Caveat: it appears once the store is ready (a brief pop-in after hydration).
- Scan: "Take a photo" tile now at y=599 (was 805, behind the nav); the sentence "A photo from the in-app camera can unlock a card. A photo from your library only identifies a plant." is visible above it. Done by a phone-only CSS order rule (ui-owned `globals.css`); the real fix belongs to the scan lane (request filed). Library import and all receipt/consent rules unchanged.
- Collection: progress card, then My Collection, filters and the first card row (silhouettes for a new player, art for found cards; first 4 already `priority`) before Field Board / first-quest / recent / research blocks, which moved below the grid. Phone-only hides of three helper lines make about 150px room. First row is only partly above the nav at 844px: more compaction (the mockup's compact expandable panel) is the next step. `onload` screenshot shows the cards already painted (no lazy wait).

## 5. Tests
`npm run verify`: lint, typecheck, check:edge, 183 files (182 passed, 1 skipped), 2921 passed, 18 skipped, build OK. Added `src/components/herbdex/approved-catalog.test.ts`: catalogue is 45 printed + 9 field, no expansion id, no card number above 56. `plant-id-safety` (Identify link before the grid) forced the nav links to stay above the grid. Browser contrast suite not run separately; no colours added.

## 6. Owner questions
1. Browse-cards vs deck offer order on Home (p.2): move the physical deck offer below gameplay?
2. "Track this plant" / "Help Dandelion grow" imply a target state; not built (would be new progression or eligibility-adjacent).
3. Is the sprite-in-Garden reveal and "My Collections" covers wanted next?
4. Scan reorder needs scan lane or coordinator (request filed).
5. Design Review pages 19-23 not read; send if they change the plan.
