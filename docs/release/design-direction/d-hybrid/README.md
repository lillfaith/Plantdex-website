# Direction D: Botanical Adventure (synthesis of A, B, C)

MOCKUPS ONLY. Static HTML rendered with Playwright. No app code, no behaviour change, nothing deployed. Every PNG carries "MOCKUP: design exploration, not the app". Photographs are reference stand-ins for the player's photo. Generated concept art from the owner brief was used as composition inspiration only; no generated image is used here.

## What is in this folder
| Path | What |
|---|---|
| `dx.css`, `dx-contract.md` | shared tokens and the small component set; contract says what is shared and what is free |
| `html/*.html` | one page per screen (link `../dx.css`) |
| `png/NN-*.png` | 1170x2532 (390x844 @3x). `-320x568` variants (960x1704) for 03, 08, 13 |
| `png/journey-strip.png` | the first-find path as a sequence (section "Journey review") |
| `png/one-product-sheet.png` | play / learn / trust screens side by side |
| `png/new-art-placement.png` | where the requested new artwork would go (A1..A6) |
| `tools/` | `scenes.py` (procedural pixel scenery), `build.py` (html + png), `sheets.py` |
| `assets/` | reused fonts, nav icons, C scenery, card art, sprite stills, reference photos; new generated scenes in `assets/scene/` |

Screens: 01 home new, 02 home returning, 03 scan capture, 04 camera blocked, 05 photo review, 06 consent, 07 identifying, 08 result likely, 09 result ambiguous, 10 result weak, 11 scan expired, 12a account gate, 12b create account, 13 reveal, 14 garden after award, 14b garden first find (one plant only).

## How the three sources were combined
- From C: the plum/dusk identity, pixel scenery, nav signposts, sprites as characters. The single repeated landscape is gone: only Home keeps C's meadow; returning home, identifying, reveal and garden each have their own scene, and the review/result/utility screens have none.
- From A: ivory editorial ground for anything the player reads or compares (review, results), Fraunces headings, photos as mounted prints, "cards" not "plates".
- From B: camera-first capture (viewfinder dominates, shutter as an object, library subordinate), card as the collectible, restrained progress language. Near-black industrial shell, uppercase micro labels and dim silhouettes are dropped.

Three grounds (see contract): world (plum, scenery) for play, paper (ivory) for learning, plain (light lavender, no scenery) for trust. Same type, nav, buttons and notch corner tie them together.

## Screen notes (what is deliberately different per screen)
- 01 Home new: text left and uncontained, a stack of a real Dandelion card in front of a dark silhouette card ("your next find"), the flowering sprite beside it. One gold action. Reward preview is generic ("its card and a garden seedling"), not an invented amount.
- 02 Home returning: the objective is a real state (Dandelion discovered, not learned): "Learn Dandelion". Scan and seasons are secondary. Dawn scene with a large sprout. No streaks, quests or numbers invented.
- 03 Scan: the camera is full-bleed; one short instruction; library is a small lavender key labelled "Identify only"; eligibility sentence sits above controls.
- 04 Blocked: plain ground, three numbered steps, retry primary, library tertiary with the identify-only line.
- 05 Review: collage of mounted prints (main photo, optional second angle, dashed "Add another angle"). Says the angle is optional and only helps the suggestion; it does not imply it proves presence.
- 06 Consent: one decision, the app's approved sentence, "Not now" equal weight to "Send photos", privacy link.
- 07 Identifying: night meadow, photo in corner marks, two-segment bar (prepared / identifying, the only two stages the code can observe). Motion (not in PNG, one-shot or slow, never infinite per the app Motion rules): the bar's second segment fills in steps; fireflies fade in over 1.2s once and stay; corner marks draw in once. Reduced motion shows this still frame.
- 08/09/10 Results: ivory. Likely = side-by-side "Your photo / Reference", name, italic binomial, pips plus words ("Likely, not certain"), the real card as a small tilted print, safety line contextual and pink-ruled. Ambiguous = two selectable rows (lavender = selected), "Neither of these" always offered. Weak = no card, three plain tips, explicit "Nothing was added".
- 11 Expired: plain, one warn note, "Take a new photo".
- 12a/12b Account: plain; the pending scan is shown so continuation is visible ("You will come straight back to this scan"); Start collecting leads to create account, which returns to the scan.
- 13 Reveal: no nav; the card is the largest, brightest object (up to 272px wide at 390), hard pixel shadow, 3-line unified summary (XP value marked `[actual value]`, card added, planted), "See Dandelion grow" visible without scroll at 320x568.
- 14 Garden: its own scene (path, fence, lantern, soil mounds), sprites at three depths (0.5x, 1x, 2x), a new sprout with a gold sparkle, selected-plant bar with its next real action ("learn its card"). 14b is the same world with one plant.

## Journey review (png/journey-strip.png)
Sequence: Home, Camera, Review, Consent, Identifying, Result, Account, Reveal, Garden.
- Emotion: curiosity (dusk Home) to anticipation (camera, identifying night scene) to payoff (reveal) to attachment (garden) works. The reveal and garden are the strongest pair: same sprite, same night/green palette family, card then plant.
- Rhythm breaks: the ground flips world, world, paper, plain, world, paper, plain, world, world. Six switches in nine steps. It is defensible by job, but a player experiences it as a stutter in the middle of the flow, exactly where nervousness about consent and accounts already lives. Consent and Account being plain is right for trust but they feel like a different app next to the scenic ends.
- Where the visual language breaks: (1) Review and Result are paper with real photos, but nothing pixel appears until Reveal, so the middle third has no game identity apart from the nav and the gold button. (2) Identifying (night) to Result (ivory) is the harshest jump: dark to bright in one tap, at the moment of highest tension. A short dusk-to-dawn transition or an ivory result sheet rising over the dark scene is needed. (3) Account interrupts between result and reveal; the reveal is correct but the player has just filled in a form, so momentum is lowest right before the biggest reward.
- Scale mismatch: scenery is authored at 3x, sprites at 1x/2x. The garden hero sprout reads chunkier than the surrounding world. Real art should be authored at one pixel density.

## Contrast (computed, WCAG 2.x)
| Pair | Ratio |
|---|---|
| Body #f6ebfd on plum #170d2b | 16.1 |
| Soft #e3d3f3 on plum | 13.2 |
| Eyebrow lavender #dd9ef6 on plum | 9.1 |
| Ink #2a1450 on gold #f2c75c (primary) | 10.0 |
| Ink on lavender #e6d3fa (secondary) | 11.5 |
| Gold #ffd54a on plum (reward text) | 13.2 |
| Ink on ivory #fbf4e4 | 14.6 |
| Soft ink #54417a on ivory (meta) | 7.9 |
| Soft ink on plain lavender #efe8f8 | 7.3 |
| Pink #b3417c numerals on plain lavender (36px, large text) | 4.4 (needs 3.0) |
| Ink on warn pink #fbe3ee | 13.2 |
| Disabled #cdbfe6 on plum-700 | 6.9 |
| Nav label on plum-900 | 12.3 |
Text over scenery was sampled from the render with text hidden: Home body on the dusk sky p95 7.4:1 (a few star pixels exceed the text luminance; sky text is not guaranteed on those pixels), Garden title now sits on a stepped plum band (first draft measured 1.8:1 on the pink sky and was fixed), Identifying status text p95 4.0:1 before moving the scene down. Not re-measured after the fix; treat Identifying and Home body as "check in the real build".
Other a11y notes: all tap targets are 44px or more; one primary button per screen; confidence is words plus pips, never colour alone; the scan shutter has an accessible name in the markup but the mock has no real focus order; photographs have empty alt in the mock (real build needs descriptive alt for the player's photo).

## Critical review
Usability
- Strong: one dominant action everywhere; library visibly subordinate and labelled "Identify only"; "Not now" and "Neither of these" always available; expired and weak states say nothing was added.
- Weak: 08 at 320x568 only fits because the thumbnail card shrinks to 60px and the comparison strip to 88px; the comparison, which is the educational point of the screen, is smallest where space is tightest. The long safety line on 08 competes with "Collect Dandelion" for attention (intended, but at 320 they nearly touch).
- "See Dandelion grow" is the owner's requested label but it suggests growth over time. The app has no timers (growth follows learning), so the label can read as a promise of idle growth. Recommended alternative: "View in garden" (the brief's own wording for automatic planting). Left as requested; decision needed.
- 02 offers three options; the primary (learn the card) is clear, but the seasonal link is quiet text on a busy foreground. 
Accessibility: see contrast. The raised signpost scan tab collides visually with content that sits just above the nav (fixed with a 14px offset; still tight at 320, see 03). Pixel icons carry labels. Motion is described, one-shot, reduced-motion safe.
Brand consistency: logo is small and appears only on Home. Purple identity holds through the nav, buttons and type, but paper and plain screens are mostly ivory and lavender, so "plum" is carried by two bars only.
Emotional appeal: Reveal and Garden are the best. Home is competent but its meadow is C's existing art and the card stack is a drop-in over a bright sky band.
Polish: pixel scenery was generated procedurally in this pass; it is clean but generic compared with hand-authored art (see weaknesses).
Cohesion: nav, button set and type scale are consistent. Spacing is mostly 4px multiples but several offsets in the HTML are hand-set (a real build should place them with the token scale).
320 vs 390: Scan holds. Reveal holds (card 150px vs 272px). Result likely is the compromised one (above). Scenery is centre-cropped at 320 so scene composition shifts: the Home card stack, garden path and fence are cropped left/right.

## REMAINING AESTHETIC WEAKNESSES
1. Generated scenery is not hand-quality. Hills, pines and meadow noise are readable but repetitive; there is no focal landmark (a tree, a stone wall, a gate) that a player would remember. The garden is a green rectangle with a path.
2. Two pixel densities. Scenery is 3x, sprites 1x/2x, nav icons 2x, UI notch 3px. In the garden the large 2x sprout beside 3x terrain looks pasted on. This is the most visible craft flaw.
3. Green sprites on a green garden still lose separation; the darker teal ground helped but the sprite outlines do the work. No contact shadows or soil under sprites except the front one.
4. The Home hero is a card stack sitting on top of the old C sky; the card, its dark twin and the sprite are not lit by the scene. The "?" silhouette card is placeholder-looking.
5. Review, Result and utility screens are tidy but plain: no pixel art at all in the middle of the journey. Paper screens risk feeling like a generic form with nice type.
6. Ivory-to-night transitions (Identifying to Result) are abrupt; not solved here.
7. Reveal rays are barely visible; the stage is dark purple on dark purple. The card is great, the surrounding "moment" is quiet. Particles are static dots; true reward feel depends on animation not shown.
8. The scan signpost nav icon is cute but its raised post keeps colliding with content above the bar; the five-tab model also hides Journal, Learn, Quests and Field Board under "You" with no design for that destination.
9. Gold appears on the primary button, reward line and nav active state; on Home it competes with the pink/orange sky band. The gold-only-for-reward rule is bent by the nav.
10. Typography: Fraunces italic eyebrows are lovely but all screens use the same eyebrow, title, body stack; per-screen scale does vary (Reveal, Home, Result) but it is still one voice.
11. Young-adult tone is carried by restraint and serif type, but the sprites are cute, the nav is cute, and nothing in the set is genuinely moody or beautiful yet.
12. Not designed: Collection, Profile, Journal, Quests, Learn, Field Board (D-B and later work).

## Assets: reused vs new
Reused: Fraunces 600 normal/italic, Outfit 400-800 (as shipped in the app/earlier directions); C scenery (sky 130x160, hills-far 130x46, hills-mid 130x44, meadow 130x80, foreground 130x26) and nav icons (30x22, scan 30x40); real card `taraxacum-officinale.webp` 800x1295 and thumb; sprite stills 230x160 (Dandelion x3 stages, red clover, plantain, yarrow, selfheal); six reference photographs; the logo 640x683.
New (generated here, `assets/scene/`, 130px wide, 3x): `dawn-bed` 130x160, `night-meadow` 130x190, `reveal-stage` 130x290, `garden-world` and `garden-first` 130x300. These are placeholders for art direction, not final.

## New artwork that would materially improve the design (placement in png/new-art-placement.png)
| # | Artwork | Screen | Size (logical px) | Style notes | Priority |
|---|---|---|---|---|---|
| A4 | Garden world authored at sprite density: terrain, soil beds in 3 states (empty mound, planted, lush), path, fence, lantern, selected-plant marker, 3-depth parallax layers | 14 | 195 wide x 420 (2x) as layers; bed tile 48x20 x3; marker 16x24 | one light source (dusk, warm from left), outlines match sprite outline colour, ground colour distinct from sprite greens | must |
| A1 | Home hero tableau: meadow with a landmark (gate, stone, old tree), card plinth/ledge, dusk light that falls on the card | 01 | 130x110 per layer, 4 layers | C's palette; landmark is the memory hook | strongly improves |
| A2 | Card ledge / cloth / shelf tile with cast pixel shadow, reused under cards on Home, Reveal, Collection | 01, 13 | 130x24 | wood or stone, hard shadow, no glow | strongly improves |
| A3 | Reveal stage: light cone, 12-frame seed/petal particle sheet, pedestal | 13 | stage 130x290, particles 12 frames of 16x16 | gold and lavender only, one-shot | strongly improves |
| A6 | Dawn foreground for returning home: bed, fence, plant spot sized for a 2x sprite | 02 | 130x160 | warm, lighter than home-new | strongly improves |
| A5 | Small spot vignettes: camera-off, expired scan, account gate | 04, 11, 12a | 48x48 each, 2 variants | pixel, 3 colours, no glow | nice |
| - | Identifying vignette: loupe, fireflies | 07 | loupe 40x40, firefly 8x8 x6 frames | slow, one-shot | nice |
| - | "Explore" nav icon (if the five-tab model needs it) | nav | 30x22 + on state | match existing set | nice |
| - | Licensed reference photographs for look-alike comparisons (content, not art) | 08, 09 | 800x600 | consistent crop | must for production |

## Implementation implications (if approved; not done here)
- New shared components: surface wrapper (world/paper/plain), button set (existing `ff-btn` variants map almost 1:1), note, pips, reward line, photo print (paper mount with hard shadow), card ledge.
- Changes: Home (new hero, card stack), Scan stage (full-bleed camera, library as subordinate key), review and results (side-by-side comparison component, selectable rows), consent and account (plain surface), `DiscoveryCelebration` (card-first layout, unified summary), Garden (scene layers + bed tiles; sprites unchanged), nav (signpost offset, optional Explore).
- Constraints that would stay untouched: reducers, XP derivation, collection eligibility, consent logic. Any new surface class replaces `ff-ground`/`ff-paper`/`ff-reveal` usage, so the `ff-*` design contract would be superseded.
- Gated behind owner visual approval; nothing here is wired.

## Flags for the owner
1. "See Dandelion grow" vs "View in garden" (above). 2. Confidence pips + words: the mock shows 3 of 4; the app's real confidence bands must drive this. 3. Photos in the mock are reference images, not a player's capture. 4. Garden 14 shows other plants as a returning player; 14b is the first-find state. 5. XP appears only as `[actual value]`.
