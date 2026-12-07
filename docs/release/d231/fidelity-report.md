# D2.3.1 fidelity report

## Agent 2 screens (real build, MOCKED network, Chromium; not a device). Shots in `shots-b/`.

| Screen | Verdict | Reason |
|---|---|---|
| Plant profile, discovered (60a/60b), 390 | MATCH | Dark band with compact card + aligned Front/Back/Enlarge, ivory field guide, serif identity, encounter/season/Safety notes, progression diamonds, Medicinal uses (full printed list, full trait names) immediately after identity, sticky action. Tabs below keep compounds, preparations, parts, taste, symbols, ID, habitat, look-alikes, sources. |
| Plant profile 320 | ACCEPTABLE DEVIATION | Companion sprite shrinks to 48px and title steps to 30px to avoid wrapping; otherwise as 390. |
| Printed warning (62a), site caution (62b) | MATCH | Warnings sit between progression and Medicinal uses, above everything else; hazard plants show the "Important safety information" block in full. |
| Undiscovered (63a) | ACCEPTABLE DEVIATION | Still the dark locked page, not ivory; undiscovered info rules unchanged. |
| Learning question / correct / wrong / fail / success (70a-c) | MATCH | Ivory full screen, small card preview, progress, serif question, lettered answers with non-colour state labels, feedback built from the card data, companion sprout to growing, See it in the Garden + Back to the card, retry works. Reduced motion exercised (no animation, final state). Success shows the real +50 XP (XP_FOR_LEARNING); the mockup's "no XP" line was wrong and is not shown. |
| Scan photo/card comparison (40a/40b) | MATCH | Real photo fixture and real card art side by side. The earlier placeholders were the fixture (the logo as the photo) plus the intentional locked tile; owner-approved real art kept (spoiler question flagged to owner). |
| Scan result hierarchy (40a-40f) | REQUIRES FIX | The "suggestion, not an identification" note and long intro still sit above the photo/card pair, and result cards stay rounded-boxed; approved order is photo, name, plain uncertainty, status, one action. Reordering touches safety-copy placement, so left for a reviewed pass. |
| Scan idle | ACCEPTABLE DEVIATION | Contrast fixed to AA; camera tile is the dominant action. |
| Reveal (d2-3) | REQUIRES FIX (unverified) | Now styled as a full-screen dark dialog (nav hides via data-reveal-open; code has ~250px card, companion beside name, recorded rewards, View in garden / Scan again, reduced-motion handling) but needs a signed-in in-app-camera confirm, so it was NOT screenshotted. Check on device. |
| Field Pass (20a) | ACCEPTABLE DEVIATION | Ivory passport on midnight, AA text; the fixture has no signature plant/companion/insignia selected, so the signature card and companion areas were not exercised. |
| Nav | MATCH | Approved 9x9 pixel glyphs, five tabs, gold Scan key, distinct selected state (ivory key + ring). |
