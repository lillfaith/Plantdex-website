# D2 Screens-2: Collection, Plant Detail, Field Pass, Scan, Consent/Account, Field Board

MOCKUPS ONLY, not the app. Every PNG is labelled "MOCKUP: design exploration, not the app". Sample data throughout (player "Mara", 14 of 45 found); real values come from the player's records. `html/` is committed, `png/` are 390x844 DPR3 (and `-320x568` where marked), rebuild with `python3 tools/build.py && python3 tools/sheet.py`.
Overview: `contact-sheet.png`; 2-col vs 3-col: `collection-compare.png`.

## Dependency note (important)
`origin/design/d2-screens-1` (S1's `d2-system.css`) and `origin/design/d2-environment` (E's assets) had NOT been pushed when this was built. I built on D's `dx.css` tokens and buttons plus a small `s2.css` (nav, chips, locked tile, meter). The 5-item nav (Home, Collection, Scan, Garden, Explore) with the avatar top-right for Profile is drawn here from D's nav icons plus an Explore compass I drew. Both should be swapped for S1's system and E's assets when they land; nothing here should be treated as the final component CSS.

## What changed vs D, and why
1. Collection: shelf dividers removed; one consistent tile (authentic card art, hard pixel shadow, same aspect 400:648). Mastery is a 3-pip marker plus the word (colour never alone); mastered also gets a small gold diamond-star on the card corner. Undiscovered: a dark card-shaped frame with the plant's own ghosted sprite silhouette, a large card number and a lock plus "Not found yet" (in 2-col also "Find it outdoors"). Progress is one line ("14 of 45 found", bar, "8 learned, 3 mastered") with filter chips and search. Recommendation: 2-col default (card text is readable), 3-col as a compact toggle (card text is not readable at ~108px, so captions carry number and stage only).
2. Plant detail: back button labelled "Collection"; card sits on a purple glow and a stepped (pixel) edge leads into the ivory sheet instead of a hard cut; the Front/Back toggle straddles that edge as a hinge, with a flip icon, so the flip is visible and has text. Found / Learned / Mastered track uses only the app's real definitions (mastery.ts blurbs). Rarity gem sits on the card art only. Scrolled state shows a compact sticky header ("Dandelion", "Show card") and an action bar above the nav (no overlap). Back-of-card view and locked variant included (locked: back disabled with lock, "Read this card without finding it" kept as the app's reveal path, XP left as `[actual XP]`).
3. Field Pass: a framed pass with a gold double border, pixel leaf corner ornaments, a faint ghosted sprite (existing art) and the earned frame (Laurel) around the signature plant; name and title, then Level, XP bar and sidekick. Frames page lists all six with real conditions from `field-frames.ts` and titles from `field-titles.ts`; locked ones show a lock, "To unlock:" and true progress only where derivable (Bloom 3 of 10 mastered; Starlight 14 of 45). Privacy line: profile is private to the player; the Field Board shows only the opt-in display name, region and counts.
4. Scan: aligned side-by-side photos (equal squares, centre guides, same crop) on every result. Confidence and rarity are visibly separate: confidence = magnifier + four rectangular segments + words, located in the match block; rarity = a plum gem plate that lives only on the card thumbnail. A one-line key explains it. States: likely, ambiguous (nothing preselected, button disabled until chosen), weak, no match, library "Identify only" (cannot collect, camera only). Every state keeps "A suggestion only. Never eat or use a plant because an app named it."
5. Consent and account: plain lavender, no scenery; labels exactly "Create account", "Sign in", "Continue without collecting"; consent says what is sent and that it can be declined.
6. Field Board: pedestal podium with sprites, then a plain readable list. Provisional/self-reported line first. Two players tie for 1st and the next is shown 3rd; points rule shown in words. Join sheet states what is and is not published. Competition is on the Explore tab, not the primary game flow.

## Accessibility: computed contrast (`contrast.txt`, WCAG)
Ink on ivory 14.6:1; ink-soft on ivory 7.9:1; world text on plum-950 16.1:1 (soft 13.2:1); button ink on gold 10.0:1; chip ink on lav-200 11.5:1; nav label 12.3:1; gold active nav 12.3:1; locked caption 12.4:1; disabled button label 5.8:1; ink-soft on plain ground 7.3:1. All at or above 4.5:1. Minimum text 14px except the MOCKUP label. Tap targets 44-52px.

## 320px
Collection 3-col: chip row is cut at the edge (intended scroll hint), caption 14px fits. Plant detail and scan fit. Field Pass at 320 is compressed (smaller frame, XP line hidden) and everything below the pass is behind the nav; it needs scrolling in the real app. Nav labels are 13px; "Collection" is tight at 320. Not rendered at 320: board, consent forms (single column, expected fine, unverified).

## Artwork status
Production (existing, unchanged): card fronts/backs, sprites, photos, nav icons from D. Placeholder: locked silhouettes (a CSS filter on the sprite stills, an artist should draw real mystery silhouettes), podium plinths (CSS blocks; E's assets not available), pass corner leaves, Explore compass, lock/gem/star pixel icons (hand-coded SVG). Needs an artist: Field Pass frame and ornament set, six frame rings (here CSS approximations of the app's styles), podium scene, Explore icon.

## Remaining weaknesses
Collection viewport shows only ~1.5 rows in 2-col (inherent). The Field Pass is better but ornament is still modest. The step edge on detail is a CSS clip, not authored art. Rarity gem is one shape for every tier (tiers undifferentiated here). Podium sprites are the 7 available D sprites, not the winners' real plants.

## Owner questions
1. The app says "Discovered"; this brief says "Found". Which word? (I used Found.)
2. Should undiscovered tiles show the plant's name or only the number? (Only number shown.)
3. "Continue without collecting": confirm what it does. The app currently works fully signed-out on-device; I wrote "identify plants, but nothing is saved to a collection".
4. After a tie for 1st, is the next rank 3rd or 2nd in the app? (Shown 3rd; unverified.)
5. Should journal notes show on the board at all (points are 0)? Shown as "0".
6. Should the avatar replace the Field Pass entry elsewhere (e.g. Home)?
