# D2 screens-2 (reconciled): Collection, Plant Detail, Field Pass, Scan outcomes, Consent/Account, Field Board

MOCKUPS ONLY. Static HTML mockups rendered with Playwright (Chrome, DPR3); nothing here runs from a working app build. Every PNG says "MOCKUP: design exploration, not the app". No merge, deploy, production data or frozen build touched. Sample player "Mara" (14 of 45 discovered, 4 learned, 3 mastered; level and XP are shown as `[n]` / `[actual XP]` because they are derived in the app).

Files: `png/` (49 full-res renders; `-320x568` suffix for 320), `html/`, `contact-sheet-390.png`, `contact-sheet-320.png`, `collection-compare.png`, `verify.md` (measurements), `contrast.txt`, `tools/` (`build.py`, `verify.py`, `sheet.py`, `contrast.py`). Rebuild: `python3 tools/build.py && python3 tools/verify.py && python3 tools/sheet.py`.

## What changed since the first pass
- **One nav, one system.** All screens now link `../../system/d2-system.css` (S1) and use its `d2-nav` (gold square Scan key, flat pixel icons, 12px labels, 34px safe-area inset), `d2-header` with the Profile avatar, `d2-actions` sticky bar and `d2-btn` buttons. My local `s2.css` and the signpost nav are deleted. The only extra CSS is a small block inside `tools/build.py` (chips, tiles, meter, toggle), flagged below. Segmented control (`d2-seg`) and progress bars (`d2-bar`) now come from the system; chips, tiles, meter and toggle are still local and should be folded in.
- **E's art.** Field Pass base uses E's garden objects (lavender, rudbeckia, blossom shrub, phlox) at integer 2x; the Field Board podium sits on E's sky/hills/treeline layers with E's pine and shrub. No E podium or ornament asset exists, so the podium plinths are still CSS.
- **Demo data matches the app.** Region is Georgia everywhere. The stage is called "Discovered" (the app's term; owner may change). Board arithmetic follows the rule (50 per species, 100 per challenge, journal 0): 16x50=800; 14x50+1x100=800 (a real tie, shown "Tied 1st", next is 3rd); the Field Pass counts agree with the board.
- **Collection**: 2-col default plus a visible Large/Compact toggle (active option shows its word); states distinguishable without colour (shape + label + frame): undiscovered = dashed frame + lock glyph + "Undiscovered" + ghost silhouette; discovered = sprout glyph; learned = book glyph + solid lavender frame; mastered = star glyph + double gold frame + corner star. Filters wrap instead of clipping (fixed at 320). Access to Cards, Seed shelf and Journal is the segmented control inside Collection (per S1's mapping). Added: 45-card scrolled view with position chip and scroll rail, empty state, Seed shelf and Journal screens, long names ("Broad Leaf Plantain").
- **Field Pass**: rebuilt as a compact pass so it fits 320 without compression (the earlier version cut the XP line and overlapped the sidekick). Signature plant in earned Laurel frame, title, level bar, sidekick, flora border, counts; Customize screen lists the seven settings from `player-profile.ts`; frames and titles list uses `field-frames.ts` / `field-titles.ts` conditions verbatim.
- **Scan outcomes**: every screen carries a three-step tracker (Photographed, Suggested, Collected) so scanning, suggesting and collecting are visibly different; only the Likely/Ambiguous screens offer a Collect action, library photos are identify-only. States: photo review, likely, ambiguous, weak, rejected (not a plant), library, expired, failed, offline, refusal. Confidence = magnifier + rectangular segments + words, rarity = gem plate on the card only.
- **Consent/Account/Board** on the system, labels exactly "Create account", "Sign in", "Continue without collecting"; sign-in keyboard-open state; Join-the-board sheet.

## Verification (see `verify.md` for every number)
49 renders at 390x844 and 320x568: no horizontal overflow on any; sticky action bar sits flush on the nav (gap 0, nav 98px = 64 + 34 safe area); selected tab correct on all (profile-owned and utility screens correctly select none); all buttons, chips and toggles at least 44px; no text under 12.5px outside the mock label. Keyboard-open (300px keyboard): nav hidden, bar docks to the keyboard; at 320 only the focused Password field fits above the bar (Email scrolls off, as it would). Three 320 screens still run body text under the sticky bar (locked detail, likely, join board): the content scrolls under the bar's fade; the app needs bottom padding equal to the bar height. This is a layout simulation, not real iOS keyboard or notch behaviour.

## Contrast (computed, WCAG; `contrast.txt`)
Ink on ivory 14.6:1, caption ink-2 on ivory 7.9:1 and on lavender 7.3:1, world text 16.1:1, lav-200 caption 13:1, search placeholder on plum-800 7.5:1, glyph colours on plum-950 (sprout 8.9, book 9.2, star 12.9), gold button ink 10.0:1, disabled label 4.6:1, nav 12.3:1. Non-text: locked frame 5.2:1 and dashed stage nodes 5.1:1 (both raised from ~2.3-2.7 in this pass, which failed 3:1).

## PROVENANCE
| item | kind | source |
|---|---|---|
| All 49 screens | static HTML mockup, rendered by Playwright; not from a working build | `tools/build.py` |
| Card fronts and backs, 45 thumbs | production art, unmodified | `public/cards/*` (copied to `assets/cards`) |
| Silhouettes on locked tiles | placeholder: CSS filter on the plant's own sprite still | needs an artist |
| Plant sprites (avatar, sidekick, podium) | production sprites | `d-botanical-adventure/assets/spr` (only 7 species exist there) |
| Nav and header glyphs | S1's flat pixel icons | `d-botanical-adventure/assets/scene/g-*` |
| Pass flora, podium backdrop and trees | E's art, production candidates per E's ASSET-STATUS | `d2/environment` |
| Podium plinths, 1st/3rd blocks | placeholder CSS | needs an artist |
| Frame rings (6) | approximations of the app's CSS frame styles | needs real frame art |
| Lock, sprout, book, star, gem, grid, check glyphs | hand-coded pixel SVG placeholders | fold into S1's icon set |
| Seed packets (shelf) | placeholder boxes with a sprout; real packets are generated | `seed-packet.ts` |
| Photos | existing D photo set | `d-hybrid/assets/photo` |
| Copy/rules | app terms (`mastery.ts`, `field-frames.ts`, `field-titles.ts`, leaderboard rules) | read from repo |

## Honest self-critique
- The Field Pass is more collectible than before but the "frame" is still a CSS double border; a distinctive PlantDex frame needs authored art, and E's flora is generic.
- The pass shows the same flora regardless of the player; no personalisation of ornament.
- 320 collection first view is mostly controls (two rows of chips); a real app should collapse filters into one sheet or let them scroll away, which the scrolled state demonstrates but a static frame cannot.
- Locked silhouettes are blobby sprite stills; they are intriguing but not good.
- Mastered vs learned in the 3-col view relies on the small frame, caption word and glyph; at 108px the double frame is subtle.
- Eleven scan screens share one template, which is consistent but repetitive; none has a bespoke illustration.
- The mock label overlaps header content at 320 (S1's system behaviour, not changed here).
- Rank-after-tie ("3rd") and board counts are assumptions; keyboard and safe-area are simulated only.

## Owner questions
1. "Discovered" (app) or "Found" (brief) for stage one? Default here: Discovered.
2. Should undiscovered tiles show the name or only the number? (Number only.)
3. "Continue without collecting": confirm meaning, since the app works fully signed-out on-device.
4. After a tie for 1st, is the next rank 3rd or 2nd in the app?
5. Does the avatar show the signature plant (here) or the sidekick (S1's system description)?
6. Is Seed shelf as a Collection segment acceptable (S1's mapping) given it is not a card collection?
