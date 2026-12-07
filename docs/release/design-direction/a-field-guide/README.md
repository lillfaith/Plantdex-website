# Direction A: Field Guide Plate

MOCKUP: design exploration, not the app. Static HTML in `html/`, rendered by `src/render.js` (Playwright, 390x844 at DPR 2) to `png/`. `src/build.py` + `src/mock.css` generate the pages. No app code, no behaviour.

## The idea
Plantdex as a field-naturalist's plate book that happens to be a collectible game. Every screen is a **plate**: warm paper ground, deep-plum ink, hairline rules instead of boxes, numbered captions (`Fig. A`, `Plate 01`), asymmetric type set straight onto the paper. Plum appears as **bands** (hero scenery, nav strip, the Garden's night plot, the Reveal) so the paper never goes beige-flat. The nav is a plum binding strip with paper index tabs that stay attached to the page above them, and Scan is a gold seal.

One focal point each: Home = next adventure (a blank Plate 01 / the sprout that needs learning); Scan = the plant filling the viewfinder; Review = three pressed photographs; Result = player photo against botanical reference; Collection = the card plates on ruled shelves; Garden = the scene and its inhabitants; Reveal = the card on its paper plate.

## Palette roles
| Role | Value | Used for |
|---|---|---|
| Paper | `#f2e8d2` / `#e8dabb` | page ground, blank plates (new neutral; not in the app token set) |
| Ink | `#2b1a35`, secondary `#5b4568` | text, hairlines (derived from plum-800) |
| Plum bands | plum-950/900/800/700 (existing tokens) | hero, nav, Garden, Reveal, scenery |
| Lavender | violet-300 `#ddd0ef` | text on plum only, selective |
| Gold | gold-500 `#ffd54a` | the single key action, the Scan seal, earned XP |
| Pink | `#f180b4`; on paper `#a3275f` | active tab underline, kickers, NEW ribbon, step numerals |
| Card colours | card violet/yellow as printed | untouched, they are the saturated moment on paper |

Hard 4px offset shadows only; no blur, glow or gradients.

## Type
Fraunces (display, italic captions and Latin names) and Outfit (UI), both already shipped in `layout.tsx`. Floor 12.5px; body 15-16px.

## Reused vs new
Reused from the repo, copied to `assets/`: card thumbs (`public/cards/thumb`, 400x648), Dandelion/Dock/Goldenrod/Ragweed sprite stills and stage stills (230x160 and 170x140, cropped with `sprites.json` content boxes), logo (640x683), `boss-form/d-flower-open|seed-head|rosette-alt.webp` as stand-in player photos, `reference/dandelion/*` and `hypochaeris-branched-stalks.webp` as botanical references, Fraunces/Outfit.

New or approximated here (needed for real):
- **Pixel treeline and sun** (SVG in the generator): stand-in for `pixelForest()`; wanted as a 390x150 @1x full-bleed strip in three plum layers plus a 48x48 sun block.
- **Paper ground**: flat colour here; a 390x844 tileable grain at 2x is optional.
- **Blank plate frame** (dashed): CSS; a 400x648 "empty plate" webp would let it match card proportions exactly.
- **Garden ledge and grass line**: CSS; wants a 390x120 soil/turf pixel strip and a raised back ledge 120x34.
- **Scan seal icon, roman-numeral tab glyphs**: SVG/text, no raster.
- **Reference photos per species** at 560x373 minimum for Fig. B (only Dandelion and cat's-ear exist). Cat's-ear has no card in the deck, so B2 is a Seed Shelf case.
- Rendered "ghost sprout" for empty garden spots reads as a blob; needs a drawn 110x70 seed-mound sprite.

## Implementation implications
Page shell and `SiteNav` (bookmark strip, seal, five slots, Journal/Quests/Learn folded into Notes); `PageAtmosphere` (paper vs plum bands per route); Home/`start` (blank plate, next-adventure block); `ScanPanel` (camera-first immersive layout, review sheet, result comparison, `ScanOutcome`); `HerbCard` grid cells and state captions; Garden tiles become a scene plus plot map; discovery celebration dialog in `HerbDetail`; `SafetyNotice` becomes a one-line contextual caption. Contrast tokens need paper-side ramps (ink, goldink, pinkink) and the contrast suite must test them. Reduced nav from seven to five changes `Quests`, `Journal`, `Learn` discoverability and needs an owner decision.

## Critical self-assessment
- Paper plus plum is a real departure but moves the app's lit-violet identity toward "museum"; a young player may find it quiet. The card art is the only saturation, which helps but depends on cards being present (empty states are austere).
- The Garden is the weakest screen: a flat strip with three overlapping sprites, not a pressed-specimen map; the plot ruler is thin. Treeline looks like a city skyline.
- The empty-plot ghost sprout is a grey blob. Silhouette cards were dropped for dashed blanks, which read as "missing" rather than "mystery".
- Scan capture borrows generic camera UI; the plate language is nearly absent there.
- Result variants carry a lot of text on small screens; disclosure content (scientific names) is shown closed only.
- Fig. B in Likely and the Dandelion reference are field photos, not plates; true botanical reference illustrations would lift it substantially.
- The seal overlaps content near the bottom on several screens; content must be inset ~30px there.
- Accessibility not measured: ink on paper is high contrast, but `goldink`/`pinkink` and lavender-on-plum-dim captions need the suite.

## Scores (1-5)
Visual originality 4; nostalgic appeal 5; brand consistency 3 (keeps plum, gold, pink, fonts, card art; loses the violet ground); artwork integration 4; intuitive navigation 4 (five slots, seal) but folding Notes costs 3 destinations; emotional engagement 3 (strong at Reveal, weaker in Garden); composition 4; mobile readability 4; App Store screenshot appeal 3; expandability 4 (plates and numbering scale to new collections).

## Five-screenshot App Store test
Reveal, Collection, Result (likely), Garden, Scan capture. A stranger would see a collectible card game about plants with a field-guide flavour (Reveal and Collection are unmistakable), and the Scan screen explains the hook. The Garden does not yet show "game"; the Result screen risks reading as a utility. Verdict: yes for collectible, partially for game.

## Files
`png/01-home-new`, `02-home-return`, `03-scan-capture`, `04-scan-review`, `05a-id-likely`, `05b-id-ambiguous`, `05c-id-nomatch`, `06-collection` (new/found/learned/mastered/not found), `08-garden-empty`, `09-garden-dandelion`, `10a-reveal-390`, `10b-reveal-320` (320x568), `11-nav-concept` (864x844). The Dandelion XP (100) is the card's printed value; Level 4 numbers mirror the owner's reference screenshots.
