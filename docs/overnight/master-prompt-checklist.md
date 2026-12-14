# Master prompt checklist (gap audit, private TEST)

Sources: the master prompt file (`PlantDex-Master-Prompt.md`, Dec 10 brief, sections 1-11) and the owner's follow-up
prompts in the session transcript (line numbers are 0-based JSONL lines). Status: DONE / PARTIAL / MISSING / EXCLUDED
(another lane owns it) / OWNER (needs a decision). "Verified" = I rendered or read the code in this lane; items marked
"per reconciliation" were taken from `docs/overnight/MASTER-PROMPT-RECONCILIATION.md` and not re-rendered here.

| # | Requirement (owner's words, shortened) | Source | Status |
|---|---|---|---|
| 1 | "the bottom of the page still has lots of empty space ... i asked you to fix this" | line 41963 | DONE in this lane (see below) |
| 2 | "Check that the nav never covers a control at the bottom of the scroll" | 33146 | DONE for the footer line on all pages (last footer line now 30px above the bar at 320/390/430 wide); controls inside pages not re-tested at 150% text |
| 3 | "Remove the large blank space currently visible after Learn wraps" (World/Explore controls) | 33445 | DONE (bottom band removed globally); the controls row itself not re-measured |
| 4 | "At 390 x 844 ... the full featured Home button should fit above the nav"; "Allow natural scrolling at enlarged text" | 33445, 35450 | per reconciliation: present; not re-rendered |
| 5 | Nav Home / Collection / Scan / World / Explore; World opens Garden with Garden, Seed Shelf, Habitats | 33584, 35450 | DONE (SiteNav LINKS verified in code) |
| 6 | Home: Master {plant} CTA, Field Research off Home, collapsed While You Were Away | 33445, 35450 | per reconciliation: present |
| 7 | Habitats tiles, quest entry, state picker, trail map, quest Scan return | 33445, 34356-35205 | per reconciliation: present |
| 8 | Scan three-step indicator; Identify renovation, 4:5 slots, consent sheet, palette | 35450, 37855, 38094 | per reconciliation: present |
| 9 | Seed Shelf / Garden seedling outcomes distinct from a collectible unlock | 35450 | per reconciliation: present |
| 10 | Learn tile order and pixel icons | 36523 | per reconciliation/launch-loop-nav-layout test: present |
| 11 | While You Were Away: fixture label, only 5 allowlisted rules, no diagnostics for players | master s9, 38954 | per reconciliation: present; live data BLOCKED (no weather/field-stage source) |
| 12 | Profile restoration / Settings; plant Herbalism tab polish; header 2x icons; welcome flow; Field Journal restyle | 41572, 41907 | EXCLUDED (other lanes) |
| 13 | Georgia trail out of preview; new XP/reward rules; live notification rules | master s10 | OWNER (decision, not built) |

## Item 1: root cause and fix
Every page's `<main>` carried its own `pb-[calc(6.5rem+env(safe-area-inset-bottom))]` (or `--d2-clear-b`), the footer then
added `mt-16`, and `.site-footer` ALSO carries the real nav clearance below its links. The first two were a second copy of
the nav clearance placed ABOVE the footer: 202px of empty background on a notched iPhone (330px on a plant page, 335px on
the Field Board where an extra `pb-28` stacked on top). Fix: phone-only `#main { padding-bottom: 24px }`, footer
`mt-6`/`pt-6` on phones, plant profile `.pd-rest`, Garden inline padding, Plant Library `pb-24` and the leaderboard `pb-28`
reduced; the footer keeps the only nav clearance and gets a CSS floor (`65px + scan rise + 16px + env(safe-area-inset-bottom)`)
under the measured `--d2-nav-total`, so the last footer line can no longer slide behind the bar if the measurement reads short.
Desktop (>=640px) is unchanged.
