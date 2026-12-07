# Direction D2: Botanical Adventure, player-facing screens (mockups only)

Sample data throughout (player "Marigold", board names, habitat counts). No app code, no behaviour change. Every PNG carries "MOCKUP: design exploration, not the app". Rebuild: `python3 tools/build_scenes.py && python3 tools/build_mockups.py --render`.
Built on D-A's system: `dx-extra.css` imports `../d-hybrid/dx.css` and aliases its own role tokens onto `--dx-*` (token level only; I did not use `.dx-btn`/`.dx-nav`, see "Where the system constrained me").
Generated art is not used anywhere. Brief concepts were art direction only.

## Screens (`png/`, 390x844 DPR3; `-320` = 320x568 DPR3)
01 collection-2up (+ -320), collection-3up, collection-no-results | 02 detail-found (+ -320, + -full scroll), detail-locked (+ -320) | 03 garden-empty | 04 explore | 05a journal-empty, 05b journal-entry | 06 profile | 07 field-board | 08 learn | 09 navigation-proposal | 10 coherence-sheet | 11 artwork-needs. HTML in `src/`.

## Grounds and composition (each screen owns its structure)
- World (plum, scenery): Collection (cards on wooden shelves, uncontained), Garden (full-bleed layered environment), Explore (staggered illustrated destinations on a dashed trail), Profile (dusk sky, one ivory field pass), Field Board (podium scene).
- Paper (ivory, ink): Plant Detail (card on dusk over an ivory sheet with a stepped edge), Journal (ruled notebook, taped photo), Learn (illustrated objects, alternating sides). Utility (account/consent) is not redrawn here; `is-plain` from dx applies.

## Collection: 2-up vs 3-up (recommendation: 2-up)
At 390 wide, 2-up cards are 169x274; the first two (Dandelion, Broadleaf Dock) are fully readable with name and state above the fold, and the card's printed name, binomial and stats are legible. 3-up cards are 112x181: the artwork reads, the printed stats and binomial do not, and silhouette numbers shrink. 3-up halves the scroll (45 cards: ~3.5k px vs ~7.6k px). Recommend 2-up default; a 3-up density toggle would be a new feature (owner question 1). At 320, 2-up cards are 137px wide: still usable, binomial borderline.
State language: Found/Learned/Mastered = three diamonds beside a word (never colour alone); Mastered adds a gold edge (earned only); New = tilted + gold word; selected = lavender plate with ink text; undiscovered = real sprite as black silhouette on a card-shaped dark ground with the number and a lock; search no-results is a plain message with a way out.

## Critical review
Usability. Strengths: one primary action per screen, state words always accompany icons, cards are the largest objects on Collection/Detail/Profile. Weaknesses: Detail's gold CTA sits at the fold (viewport 844) and its helper sentence is cut; the 5 destinations hide Journal/Learn one tap deeper; the Explore trail is decoration with no meaning beyond adjacency.
Accessibility (computed WCAG contrast; key pairs): see table. Failures I fixed after measuring: white on grass for the Seed shelf link (3.52, now on a plum plate), ink names on the podium top step (3.49, now white). Remaining known: lilac text on the pink bottom band of the dusk sky is 3.04, so no text may sit there (Profile/Detail keep text off it; enforce in implementation). Min text 12px (mock label), body 15-17px. Targets: nav 72px tall, tabs on Collection ~28px high (too small, should be 44px).
Brand consistency. Plum, gold-for-action, ivory-for-reading hold on all screens; the nav and type pair are constant. Pixel scenery is placeholder and not as rich as the brief's concept art.
Emotional appeal. Garden and Explore have a place feeling; Collection feels like a shelf; Field Board is the weakest (flat podium, floating sprites).
Polish. Placeholder scenery has visible dither banding; glyph icons are crude 9px bitmaps (Collection icon reads as a target); sprite silhouettes look like blobs on some species.
390 vs 320. Collection 2-up and Detail hold at 320; the 7-label nav does not (labels touch at 320), the 5-label one does (see 09).

| Pair | Colours | Ratio | |
|---|---|---|---|
| Body text ivory: ink on ivory | #2a1450 on #fbf4e4 | 14.58 | pass AA |
| Secondary ink on ivory (labels) | #54417a on #fbf4e4 | 7.94 | pass AA |
| Heading cream on plum-950 | #fbf4ff on #170d2b | 17.26 | pass AA |
| Lilac secondary text on plum-950 | #e6d3fa on #170d2b | 13.34 | pass AA |
| Gold word on plum-950 (Mastered/New) | #ffd54a on #170d2b | 13.17 | pass AA |
| Ink on gold button | #2a1450 on #f2c75c | 9.97 | pass AA |
| Lilac nav label on plum-900 | #e6d3fa on #21113d | 12.43 | pass AA |
| Gold active nav on plum-900 | #ffd54a on #21113d | 12.27 | pass AA |
| Ink on lilac selection plate | #2a1450 on #c9a8ee | 7.85 | pass AA |
| Silhouette number lilac on silhouette card | #e6d3fa on #241447 | 11.90 | pass AA |
| White on garden grass (Seed shelf link) | #ffffff on #3f9a55 | 3.52 | FAIL AA text |
| Lilac intro text on garden dusk sky (top band) | #e6d3fa on #2a1450 | 11.46 | pass AA |
| Board names ink on top podium step | #2a1450 on #8a62c0 | 3.49 | FAIL AA text |
| Board white on podium step 3 | #ffffff on #4a3278 | 10.40 | pass AA |
| White on podium step 2 | #ffffff on #5a3e88 | 8.47 | pass AA |
| Ink-soft on ivory-200 note | #54417a on #efe3c8 | 6.83 | pass AA |
| Lilac text on dusk sky band bottom (#b85a98) | #e6d3fa on #b85a98 | 3.04 | FAIL AA text |
(The two 'FAIL' rows for white-on-grass and ink-on-podium are the pre-fix measurements; both were changed. The lilac-on-pink row remains a constraint.)

## Navigation (09, PROPOSAL needing approval)
Five tabs: Home, Collection, Scan, Garden, Explore. Mapping: Quests -> Explore; Journal, Seed shelf -> Collection top switch (Cards / Journal / Seed shelf); Learn, Seasons -> Explore switch; Field Research -> Collection; Field Board and Profile stay on Home (trophy) and the avatar. Nothing removed; Journal and Learn cost one extra tap. Seven labels at 320 touch ("Collection"/"Garden"); five do not.

## Whole-app review (10): where the experience breaks
1. Home is absent from this set, so entry-to-Garden continuity is untested. 2. Explore, Garden and Collection each use different scenery with no shared horizon, so moving between them can feel like three apps. 3. Profile is the only ivory-on-world pass; Detail is the only ivory sheet over a card: two ivory patterns. 4. Learn and Journal are calm and ivory but visually thin next to the worlds. 5. Gold appears on Collection counts and states as well as buttons, which dilutes "action/reward only" (the count "9 of 45" should be lilac).

## Where the system constrained me
dx's nav (60px icon with raised Scan) and `.dx-btn` were not used: my glyph nav is flatter and my buttons are smaller; unifying them is the next step. dx min text 14px: I used 12-13px captions on cards (conflict). dx `is-paper` ivory is lighter than my first ivory; I adopted it.

## Assets: reused / new
Reused: card art 400x648 (thumbs), 800x1295 (Dandelion front/back), sprites (cropped from 230x160 stills), reference photo 560x373, logo unused, Fraunces/Outfit.
Placeholder, generated by `tools/build_scenes.py` (130 art-px wide, 3x): garden-tall 130x236, hab-* 60x46 (x5), podium 130x72, sky-dusk 130x64, night-strip 130x36, shelf 130x20, bed 30x13, glyphs 9px, Learn objects 28x28.

## NEW artwork that would materially improve it (see png/11)
| Id | Purpose / screen | Size | Style | Priority |
|---|---|---|---|---|
| A | Garden bed art per growth stage, with planted soil and edging | 30x13 to 36x20 per stage | warm soil, hard-edged, 3 tones | must |
| B | Garden layered scenery (far/mid/near, tree, fence, path) hand-made | 130x236 in 3 layers | integer-scale, no banding | must |
| C | Wide Garden destination for Explore | 124x46 (full width at 3x) | same family as hab-* | strongly improves |
| D | Per-habitat illustrations hand-painted replacing placeholders | 60x46 x5 (+2x variants) | richer foliage, lighting | must |
| E | Field pass frame / paper texture, avatar frame art for the six frames | 114x96, 24x24 x6 | pixel border, ivory card | strongly improves |
| F | Podium scene with shared top step, decorative sprites | 130x72 | night stage | nice |
| G | Mystery silhouette art (authored, not a filter) per species | 45 x ~60x42 | clean outline blob + question detail | strongly improves |
| H | 11x11 polished nav glyphs (x5, on/off) | 11x11 | match sprite palette | strongly improves |

## Implementation implications
No data-model change for any screen. Collection 2-up needs a card-aspect-locked grid and a shelf background layer. Detail needs the ivory sheet over a card hero (existing flip logic). Explore needs five habitat posters and only existing copy ("Recorded in Georgia", "x of y collected"). Garden needs a scene layer per the existing growth mapping, no clock. Nav change is an IA change gated on approval (CLAUDE.md "seven labels is the ceiling" must be revisited).

## OWNER QUESTIONS (not in the mockups)
1. 3-up density toggle (new feature)? 2. Is a "Check what you have learned" gold CTA correct as the next step on Detail? Mockup uses "Learn this card" (existing). 3. Locked cards: show common name and season, or hide? Mockup shows them. 4. Concepts' "9/45 planted", Seed shelf progress and "Plant it" language: not shown (not existing). 5. Is Seed shelf allowed inside Collection? 6. Field Board avatars (concepts) not shown: only decorative sprites; keep? 7. Explore "interconnected with discovery goals": mockup shows only existing "x of y collected"; a next-goal prompt would be new. 8. Journal reachable from Collection switch acceptable?

## REMAINING AESTHETIC WEAKNESSES
- Scenery is generated, banded and sparse; it will not carry the "richly composed" bar without hand-drawn art. Habitat tiles look like clip art next to the cards.
- Nav icons are crude; Collection's looks like a target.
- Explore dashed trail crosses text and is arbitrary; the staggered layout wastes width.
- Field Board podium text is small and sprites float; it is the weakest screen.
- Collection tab row is below tap size; mastered gold edge is subtle on purple card art; the lilac selection plate is a box, against the no-box rule.
- Detail's top is crowded with sky pattern behind the card; the ivory notch edge looks like a glitch.
- Profile pass has dead space below it and is mostly text; frames are tiny.
- Typographic weight is uneven: Fraunces 32px titles on world screens feel generic.
- Garden empty state has only six beds and relies on a sign; it is pleasant but not yet a place I would return to daily.
