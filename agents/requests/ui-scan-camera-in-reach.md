# Shared Change Request (scan lane / coordinator): put the in-app camera entry in reach on /scan

- From lane: ui   Branch: ui/checkpoint-1   Mockup: PlantDex Design Review p.3 and p.13; owner feedback on checkpoint 1.
- Problem: at 390x844 the "Take a photo" tile started at y=805, behind the bottom nav, under the scout, tagline, the four-step tutorial and the XP/daily panel.
- Done by the ui lane in `globals.css` ONLY (phone, preview): flex + `order` so it LOOKS like the list below. CSS `order` changes visual order only; tab order and screen-reader order still follow the old DOM, which is a WCAG 2.4.3 / 1.3.2 mismatch. It must not ship; it exists so the owner can judge the layout.
- PERMANENT CHANGE FOR THE SCAN LANE (delete the two CSS blocks marked SCAN in globals.css once done). New DOM order in `src/app/scan/page.tsx` / `ScanPanel.tsx`:
  1. `<ScanScout/>` + `<h1>Identify a Plant</h1>` (scout stays)
  2. tagline paragraph
  3. capture section (`section[aria-label="Identify a plant"]`: "Take a photo" tile, optional slots, the in-app-camera / library-identifies note)
  4. `CollectFlow` tutorial (ideally collapsed in a `<details>` after first use) and "The answer is a suggestion to check, not a verdict."
  5. `ScanGoal` (XP / daily goal)
  6. results region (`answerRef`), `ScanCaution`
  7. `SafetyNotice` + `ContaminationNote` (unchanged, still last)
  The capture section must stay inside `ScanPanel` (state shared with consent/receipt code), so either lift `ScanGoal` out of its top position inside `ScanPanel` or render the tutorial from inside it. No change to consent, receipts, identify-only rule or camera-only collecting.
- Test to add (scan lane, e.g. `src/lib/scan-page-order.test.ts`): render `ScanPage`, collect document-order positions with `compareDocumentPosition` for `h1`, the capture section's "Take a photo" button, the tutorial section (`[aria-label="How collecting works"]`) and the XP panel, and assert h1 < Take a photo < tutorial < XP panel; also assert no `order:` rule for `main[data-shade='scan']` exists in `globals.css`. A browser check at 390x844 that "Take a photo" has `getBoundingClientRect().bottom < innerHeight - navHeight` is a good second assertion.
- Other asks (unchanged): compact first-use tutorial with optional replay; the demo scans a red clover and reveals a dandelion, use one verified pair.
- Also (coordinator, shop): `DeckCta` label on Home reads "See the deck" while the shop is off and "Buy the Plantdex" when live; the owner asked for "See the physical deck". `src/components/shop/DeckCta.tsx` is coordinator-owned; suggested home label when off: "See the physical deck". It already links /shop, which resolves its own honest not-on-sale state.
