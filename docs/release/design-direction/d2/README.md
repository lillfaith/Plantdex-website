# D2.1 screens-1: consolidated system, Home states, Garden, Explore, Reveal (MOCKUPS ONLY)

Every PNG is labelled "MOCKUP: design exploration, not the app" and rendered from static HTML in `src/` (390x844 and `-320` = 320x568, DPR3). No app code, no build, no production. Build: `tools/build_*.py` (`d2lib.py` shared), measurements: `tools/verify.py`, `tools/contrast.py`.

Start with `png/contact-sheet.png`. **Authoritative system: `system/d21-system.css` + `d21-system.md`** (S2 adopts it by swapping one href; class names unchanged). Demo `png/d21-system-sheet.png`; mapping `png/destination-mapping.png`.

## What changed in this pass
1. **System consolidated** (Play / Learn / Trust / Collection environments of one product; one container, one border, no gradients or glows; deprecated list in the md).
2. **Home is six individually designed states**: `home-new` (the only marketing hero), `home-first-find` (Next: learn Dandelion), `home-learning`, `home-mastery`, `home-research`, `home-collector`. Returning states are a hub: E's hero scene as a window with the player's plant at its real growth stage, one "next step" plate, existing progress rows, and the primary action in the sticky bar changes per state (Learn / Master / Continue Field Research / Find a plant). Data used: found/learned/mastered counts, level/XP, Field Research tasks, Field Card XP. All values `[actual value]`. No streaks, rewards or stats the app lacks. 320 shows fewer rows (documented).
3. **Garden** (rebuilt on E's S-curve template, six slots, kit beds re-laid over E's sample sprouts, `assets/e-garden-scurve-base.png`): found and fixed a real scale bug: sprites were drawn at 4.45 CSS px per art px (1.5x too big). They now sit on the shared grid (5 file px = 1 art px = 3 CSS px, `spr_px()`), with one flat shadow, standing in E's kit bed, selected bed in a lavender outline. Primary action follows the plant: **Learn Dandelion** (found), **Master Dandelion** (learned), **Find a plant** only when empty. Future hooks (customisation, Seed Shelf planting) are NOT drawn; the architecture hook is the unused beds themselves (notes only).
4. **Explore**: both layouts rendered with E's rebuilt D2.1 habitats (production-candidate at card size, used at card size only). **Decision: full-width plates** (`explore-full`). Reasons: legibility (the art is 130 art px wide; two-column crops it to 44% or less and halves text width, so "[actual value] of [actual value]" wraps to 3 lines at 320), progress bar gets a full-width track (accessibility: 3px-thick bar vs 12px ratio), exploration appeal (whole scene visible). Two-column wins only on density (5 habitats in about 1.3 screens vs 3.5), which is not worth it for five items. "Garden habitat" has a lavender border and the line "Real yards and beds. Not your Garden tab." "Recorded in Georgia: statewide records, not what is near you." kept; nothing implies nearby sightings.
5. **Reveal**: rebuilt on E's backdrop, mound and particles (layered pixel elements, no CSS glow). Companion sprite stands beside the card and never overlaps it. At 320 the rewards plate sits above the sticky bar with 0 text hidden; buttons go side by side. 7-frame storyboard (0/180/350/550/700/900/1200 ms) and reduced-motion alternative (single 150 ms cross-fade to the identical final state; Escape or Skip jump to it) regenerated.
6. **Verification** (`verification.md`, from Playwright mobile+touch emulation): at 390 nav is 64 + 34 inset = 98; bar sits flush on nav (gap 0) on every screen at both widths; keyboard-open: bar flush on the keyboard, nav hidden; tab targets min 78x61 (390) / 64x61 (320); no control under 44px; no text under the sticky bar (it caught two real defects, now fixed: Home learning/mastery rows hidden at 390, research row hidden at 320); no horizontal scroll; selected tab reported per screen. Scrolling pages (Explore) have no bar; their last plate needs 140px bottom padding.

## Provenance
| Item | Kind |
|---|---|
| All PNGs here | rendered from static HTML mockups; NOT from a working build |
| Card art, real sprites, fonts, logo | production assets from the repo |
| Hero, garden kit, scenery layers, habitats, reveal backdrop/mound/particles | E's generated art (`environment/`), see ASSET-STATUS |
| `assets/e-garden-scurve-base.png` | composed here from E's S-curve empty scene with kit beds re-laid over E's sample sprouts (`tools/patch_garden.py`); `e-garden-base.png` is the superseded straight layout |
| 9px nav glyphs | from d-botanical-adventure (usable, not final) |
| `assets/ph-*.png` | superseded placeholders, no longer referenced by the screens |
| Sample data | `[actual value]` placeholders; plant "Dandelion" is real deck data |

## Contrast (computed)
| Pair | Ratio |
|---|---|
| Nav lilac on plum-900 / active gold | 12.43 / 12.27 |
| Primary ink on gold / secondary ink on lavender | 9.97 / 11.46 |
| Disabled #d9ccf0 on plum-700 | 7.79 |
| Destructive ink on pink | 6.48 |
| Caption lilac on plum-800 plate | 10.87 |
| Body cream on plum-950 plate | 16.14 |
| Ink-2 on ivory (habitat counts) | 7.94 |
Text on scenery, per pixel (`contrast-over-scenery.md`): Home headline/eyebrow/paragraph over E's sky: 99th percentile 14.63, but isolated star pixels reach 1.01 behind single glyph pixels (not band-level; still a risk to note). Reveal name over backdrop: 17.26. Garden, Home states, Reveal rewards put all copy on solid plates.

## Remaining weaknesses (honest)
1. Habitats are now richer and read well at card size, but E rates them production-candidate for card size ONLY: at the full-width plate size seams show (stamped repeats, dither haze on far trees, flat water/road). They are cropped to the central 150px band, so skies are lost.
2. At true sprite scale the sprites fill roughly 60% of a bed's width (sprout and growing stages are smaller than flowering); plants read as inhabitants, but the stages differ a lot in presence. The Garden screenshots show slot 0 only; the other five beds are empty by design.
3. Home band's bench is empty in returning states; the card shelf is only used in `home-new`.
4. Reveal: sun-burst dither is busy behind the card; the mound is a flat brown ellipse; particles are generic.
5. Header over scenery (logo, avatar) sits directly on pixel art with no plate; fine on the dark sky, weaker over the meadow bands in Home states.
6. Star pixels can sit under text in `home-new` (see above).
7. 320 drops copy (Home states show 1 row, Garden hides the helper line, Home-new drops the paragraph and seedling line).
8. Six Home states are not yet tested against real data combinations (e.g. new + research active); priority order is an owner/product call.
9. Keyboard state is a grey rectangle, not a real iOS/Android keyboard; Explore full-width scroll depth not shown.
10. Nav glyphs are still 9px upscaled; a bespoke 11px set would be sharper.

## Owner questions
1. Home priority order when several states apply (suggest: just-found > research active > learning > mastery > collector)?
2. Rename the real-world habitat "Garden" to "Yards and gardens"?
3. Is "Master Dandelion" acceptable wording for the mastery action (mastery needs more than one tap in the real rules)?
4. Keep six visible beds in the Garden (implies capacity) or show one?
5. Approve full-width Explore plates over the denser two-column?
