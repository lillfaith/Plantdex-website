# Direction C: Dusk Meadow World (mockups only)

Static HTML/CSS mockups, rendered at 390x844 @2x (reveal also 320x568) with headless Chrome (Playwright was not installed). Every PNG carries "MOCKUP: design exploration, not the app". No app code, no behaviour. Regenerate: `python3 tools/build_scenery.py && python3 tools/build_mockups.py --render`. The reference-board branch did not exist when I started; assets were inspected directly. The owner's SVG/PDF were not consulted (time), so palette and tone come from the repo's welcome scene.

Files: 01-home-new, 02-home-returning, 03-scan-capture, 04-scan-review, 05/06/07 result (likely / ambiguous / no match), 08-collection (new, found, learned, mastered, undiscovered), 09-garden-empty, 10-garden-dandelion, 11-reveal-390, 12-reveal-320, 13-nav-concept.

## The idea
The app is one small illustrated world at dusk. The welcome scene's violet sky, gold and pixel meadow stop being an intro and become the stage every screen stands on. Text and HUD sit directly on the sky (no panels); the plant character stands in the meadow; cards are objects held up in it; the Garden is the meadow plot itself; the nav is five stones and a lantern post in the foreground grass. Variation by place: Home and Garden are dusk (horizon visible), Scan capture is the camera full-bleed, results/review/collection/nav are the same sky pushed to night so text is calm, Reveal is the dusk with the card planted in the meadow.

Focal points: Home = the one gold button under a ghost of the plant to find; Scan = the plant in the frame; Review = three pegged photographs; Result = your photo against the reference (card hung across the seam is the variant for a card-owner); Collection = the cards standing on grass rows; Garden = Dandelion in its bed; Reveal = the card.

## Palette roles
Plum `#170d2b` / violet bands `#3d0a63 -> #7016b4`: the sky (deep plum kept). Lavender `#dd9ef6`/`#ddd0ef`: secondary text, undiscovered, inactive stones (selective). Gold `#f2c75c`/`#ffd54a`: the single key action per screen, earned moments, mastered frame, active stone. Pink `#f280b4`: ambiguity and "just found". Greens `#3f9a55 / #2f7a45 / #1d4a2d`: meadow, never text ground except white 13px+ lines on the darkest rows. Card violet stays inside the card art only (semantic).

## Type
Outfit 800 for headlines (34-42px), Outfit 500/700 body 15-17px (floor 12-13px for captions), Fraunces italic 600 as the "storyteller" eyebrow ("Tonight's adventure"). Both already in the app. No uppercase badge labels.

## Reused vs new assets
Reused (copied into assets/): `public/cards/animated/still/*` sprites (230x160 frames, ink boxes from sprites.json), `cards/thumb` 400x648, `cards/*.webp` 800x1295, `reference/dandelion/*` photos (560x373, 640x480), `plantdex-logo.png` 640x683.
New, generated for the exploration (tools/build_scenery.py), 130 art-px wide shown at 3x: sky 130x160, hills-far 130x46, hills-mid 130x44, meadow 130x80 (two variants), foreground blades 130x26, soil plot 34x20, nav stones 30x22 (x5, on/off), lantern 30x40 (on/off). Final needs: hand-pixelled versions of these, plus sky/meadow variants per season, a wide 130x(160+) dawn and night sky, plot art per growth stage, 11x11 glyphs polished, a pixel peg and pixel polaroid, a pixel ghost for undiscovered plants.

## Implementation implications
- A persistent `<World>` layer set in the shell (sky, hills, meadow, foreground) with per-route horizon and night-tint parameters; pages become text on top of it. Scenery is images, cheap, and cacheable; non-integer widths (320) need an integer-scale or `image-rendering: pixelated` check.
- Existing `PageAtmosphere` (fixed gradient) is replaced by this for hero routes; other routes (Research, Learn, Shop, legal) would keep calm dark grounds to avoid a whole-app reskin.
- Nav rewrite: five targets instead of seven, with Research/Journal/Seed Shelf/Field Board moved under You. That is a product/IA change and conflicts with the "seven labels" ceiling decision; owner call. Stone hit areas are ~60x44 at 2x, acceptable but labels are 12px.
- Contrast: text sits on sky bands only after the night tint; every combination needs the browser contrast measurement the repo already runs. Gold buttons on the meadow pass; lavender on pink bands does not (hence night tint).
- Capture screen drops the nav (camera-first); library photo is explicitly identify-only.
- Reduced motion: all mockups are frame-0 poses, so nothing here requires animation.
- Garden stays derived from mastery; no clocks implied (plots, tag, no timers).

## Safety/rules language kept (brief, contextual)
Home: "Look, don't taste..."; Capture: camera-only collecting, library = identify only; Review: location data removed; Result: "a suggestion from a photo, not a confirmed identification", scientific names/synonyms behind a disclosure row; nothing implies edible or safe.

## Critical self-assessment
- The sky bands with dithered seams read as retro-striped and a bit loud behind headlines; at night tint it is calmer, at dusk it fights the lavender body text. Needs a smoother, hand-made sky.
- The ghost plant on Home-new is a blob; a real "mystery silhouette" needs authored art, not a CSS filter.
- The hills/meadow take 50 percent of Result screens for little information; on content-heavy screens the world is mostly wallpaper, which is the direction's main risk: it decorates rather than organises.
- Result screen's card-overlap variant was not shown (the reference panel is the whole card); the photo/reference comparison is clear but the right panel is busy.
- Collection: cards on grass rows is charming but eats vertical space (9 cards per screen); 45 cards means a lot of scrolling; undiscovered placeholders are plain.
- Nav concept is bold but five targets plus a lantern needs a clear home for the demoted routes; labels are small and the lantern overlaps content zones (I had to move CTAs up).
- Stars/flowers produce pixel noise behind small text; needs a calmer text-safe zone.
- Not tested on device; 320 width uses non-integer pixel scale.

## Scores (1-5)
Visual originality 5. Nostalgic appeal 5. Brand consistency 4 (it is the welcome scene extended). Artwork integration 4 (sprites, cards, photos all used; scenery new). Intuitive navigation 3 (stones are cute, fewer targets, hidden routes). Emotional engagement 5. Composition 4. Mobile readability 3. App Store screenshot appeal 4. Expandability 3 (every new screen needs a place in the world; seasons and collections need new scenery).

## Five-screenshot App Store test
1 Reveal (card planted in the meadow, +100 XP): strongest. 2 Garden with Dandelion: tells "collect plants and grow a meadow". 3 Home-new "Find your first plant" with the lantern nav: explains the loop. 4 Collection with mastered gold frame and silhouettes: shows depth. 5 Scan result with photo against the reference: shows the real function. Verdict: passes; screens 1, 2, 3 would sell without captions, 4 and 5 need captions.
