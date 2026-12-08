# V1 lane A, M1 visual defects (real build, MOCKED network, Chromium; not a device)

Shots: `shots-m1/after-390.png`, `after-320.png` (home mastery, collection, profile, locked card).

| Item | Result |
|---|---|
| a Home featured art | FIXED. The headline used the newest card still to learn while the art used the card ready to master; both now use the same plant (`ReturningHome.tsx`). |
| b Name wrapping | FIXED for grid captions, library, seasons, garden preview, recent finds, quest board, research teaser, profile signature plant: names wrap/hyphenate instead of `...`. Visual check at 320 of long names not repeated. |
| c Medicinal uses | FIXED. Identity block tightened (about 50px higher; heading at y=595 of 844 at 390, readable text above the sticky action); content reachable at 320 and 195px (200%) with scroll clearance. |
| d Undiscovered art | DEFERRED, listed for the owner: the locked card page still uses the pink MysteryCard; grid and scan use the dark back. `UndiscoveredBack` is a shared component ready to adopt. |
| e Sticky/nav clearance | CHECKED. Last content (footer, safety note) clears the sticky action and nav at 390/320 on profile, locked, collection, scan, garden, home (screenshots reviewed). No change needed. |
| f Saved-on-device notice | FIXED. Compact inline notice, same warning and actions. |
| g Scan micro-labels | CHECKED. Computed-contrast sweep of /scan (idle and explainer open, 390 and 320) finds no text under AA. |
| h Dandelion boss sprite frame 0 | FIXED (M5). Crown wisp lines skipped pixels and left a 2px piece; `_line` now steps twice per pixel; audit_sprites exit 0, only that sheet changed. |
| Scan comparison labels | FIXED. Captions "Your photo" / "Card artwork" plus a note that card artwork is an illustration, not a photograph, and does not confirm the plant (`ScanPanel.tsx`, pinned in `scan-result-ui.test.ts`; `shots-m1/scan-compare-*.png`, mocked network). |
