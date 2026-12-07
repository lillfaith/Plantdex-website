# Asset inventory

Machine-readable twin: `docs/release/design-direction/asset-index.json` (same ids). Base: `preview/first-find-3`. All card/sprite files are generated from scripts; do not hand-edit (`herbs.json`, `sprites.json`, sprite PNGs).

## Exists
| Asset | Path | Size / count | Good for |
|---|---|---|---|
| Card fronts | `public/cards/{herbId}.webp` | 800x1295, 54 (45 deck + 9 field) | Hero object (reveal, detail) |
| Card thumb | `public/cards/thumb/` | 400x648, 54 | Collection grid |
| Card chip | `public/cards/chip/` | 112x181, 54 | Tiny strips |
| Card back | `public/cards/back/` | 800x1295, 54 | Flip side |
| Portrait sprite | `public/cards/sprite/` | 276x276, 54 | Static portrait, colour sampling for per-species tint |
| Animated sheets | `public/cards/animated/{id}[-sprout\|-growing].png` | 2380x140 strips, 170x140 frames, 162 + Scout | Characters; stages = garden growth |
| Stills | `public/cards/animated/still/` | 170x140, 163 | Static sprite, pixelated |
| Sprite manifest | `src/data/sprites.json` | frames, fps, personality, ink box | Sizing/centering |
| Scout mascot | `public/scan/scout.png` | 2380x140 | Scan |
| Logo badge | `public/plantdex-logo.png` | 640x683 | Home/reveal stamp |
| Product photos | `public/product/*.webp` | 6 | Shop only |
| Boss-form photos | `public/boss-form/*.webp` | 10 | Challenges (flag off) |
| `pixelForest()` | `src/lib/pixel-art.ts` | 48x14 tile | Foreground strip only |
| `pixelIsland()/pixelLeaf()/pixelObject()` | same | 44x22 / 9x8 / book, magnifier, mortar, emblem | Vignettes, icons |
| `BotanicalStage` | `src/components/challenges/BotanicalStage.tsx` | SVG pines, seeds, light | Scene scaffold (contained) |
| Seed packets + shelf decor | `src/lib/seed-packet.ts`, `src/components/seedshelf/` | procedural | Collectible object, only existing diegetic wall |
| Avatar frames | `src/lib/field-frames.ts` | 6 CSS frames | Profile |
| Icons | `src/components/icons/` | code | Chrome |
| Fonts | `src/app/layout.tsx` | Outfit + Fraunces | Type pairing |
| Tokens | `src/app/globals.css` | plum, violet, gold, pink-accent, wood, brand-plum | Palette |

No Learn-page illustrations exist as image files (Learn uses text, glossary and generated chemistry SVG in `src/components/chemistry/`).

## Usable as full-width backgrounds or environments
Honestly few: only the `pixelForest` strip (as a foreground band), the `BotanicalStage` scaffold, the Seed Shelf wood wall and flat `PageAtmosphere` gradients. Card art and sprites are objects/characters, not grounds. **The app has no authored environment art**, which is the main reason it reads as a recoloured website.

## New original assets genuinely required (keep to this list)
| # | Asset | Purpose | Authored size | Placement |
|---|---|---|---|---|
| N1 | Dusk meadow parallax, 3 tileable strips | Home, Garden, Reveal, Board ground | far 195x140, mid 195x100, near 195x48 (shown x2-x3, pixelated) | Full width behind content; near strip overlaps HUD |
| N2 | Paper ground tile | Direction A ground | 128x128 seamless | body background |
| N3 | Plate caption slip + corner marks | A: labels, plate numbers | 9-slice 24x24; corners 12x12 | Around cards, journal entries |
| N4 | Pocket device shell + nav keys | B: bezel and button-row nav | 9-slice 48x48; 7 keys 24x24 x2 states | Outer frame, bottom |
| N5 | Viewfinder brackets + shutter ring | Scan (all directions) | 16x16 x4; 48x48 x3 states | Over camera |
| N6 | Pixel nav icons | Replace line icons | 24x24, idle+active | Bottom nav |
| N7 | Empty plot + silhouette seed | Empty Garden (PDF p7) | 64x48 | Garden |
| N8 | Reveal burst (optional, can be CSS) | Card reveal | 8 x 128x128 | Behind card |

Minimal first pass: N1, N5, N6. A needs N2+N3 additionally, B needs N4, C needs only N1+N6 (+N7). Species art, sprites and cards need nothing new.
