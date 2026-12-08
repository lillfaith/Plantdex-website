# Missing and unapproved assets, cards #57-141

Generated from `assets-inventory-85.csv` (`scripts/content-prep/build_asset_inventory.py`, read-only, source tree `26e9deaf` of the draft branch plus `inventory-85.csv` approval flags). Nothing was generated, copied or processed. Status words: READY, EXISTS-NEEDS APPROVAL, EXISTS-NEEDS PROCESSING, MISSING, CONFLICT.

## What the app actually reads per card (from `card-art.ts`, `build_deck.py`, `build_chips.py`, `build_sprites.py`, `sprites.json`)
`/cards/{id}.webp` 800px front, `/cards/back/{id}.webp` 800px back, `/cards/thumb/{id}.webp` 400px (Collection grid thumbnail), `/cards/chip/{id}.webp` 112px, `/cards/sprite/{id}.webp` (pixel crop of the front), `/cards/animated/{id}.png` idle sheet + `still/{id}.png` (flowering) + `{id}-sprout`/`{id}-growing` sheets and stills, and an entry in `src/data/sprites.json`. The main cutout, pixel icon, tall preview and card base are production sources: no app code, build script or test reads them.

## Counts (85 cards)
| Asset | READY | NEEDS APPROVAL | NEEDS PROCESSING | MISSING | CONFLICT |
|---|---|---|---|---|---|
| Front + back PNG, print PDF (sources) | 23 | 62 | - | 0 | 0 |
| Main cutout | 5 | 46+ (see csv: 79 present, 18 approved) | - | 6 | 0 |
| Pixel icon (24x24) | 5 | 80 | - | 0 | 0 |
| Tall preview | 5 | 5 | - | 75 | 0 |
| Art-less card base | 75 | 0 | - | 10 | 0 |
| 800 front, 800 back, 400 thumb, 112 chip, sprite crop | - | - | 85 each | 0 | 0 |
| Idle sheet, sprout, growing, flowering still, authored module | 0 | 0 | - | 80 each | 5 each (#57-61) |
| `sprites.json` manifest entry | 0 | - | - | 85 | - |

(Main cutout exact split in the CSV: READY 18 per `inventory-85.csv` approval, `assets-inventory-85.csv` reports READY 18, EXISTS-NEEDS APPROVAL 61, MISSING 6; the table row above is a summary, the CSV is authoritative.)

## Specific gaps
- **Main cutout MISSING:** #97, #98, #99, #100, #101, #129 (fronts exist; the cutout cannot be reused). 25 cutouts are generated or AI-reconstructed; no photograph or generation licence record exists for any card.
- **Tall preview MISSING:** 75 (baked into the back art only). Not read by the app.
- **Art-less card base MISSING:** #57-61, #67-71. Not read by the app.
- **Garden sprites, 3 stages:** 80 cards have no authored `scripts/sprite_sources/<id>.py`, so none of idle/sprout/growing/flowering can be built. #57-61 have draft sprites in the draft branch but their `sprite-brief.json` still reads "BRIEF ONLY" while a commit records approval: CONFLICT until the owner rules. Draft sprites use an `expansion/sprites/src` layout, not `scripts/sprite_sources`, and have never been run through `build_sprites.py` or `audit_sprites.py`.
- **Approval not recorded:** 62 cards (all of #62-141 except the 18 on approved packages: see `inventory-85.csv` `art_status`).
- **`PlantDex_Usable_Parts_Guide_57-142.pdf` was not supplied** (also unavailable to the research return).
- **Print PDFs** exist for 85, but their page count (two pages: front, back) was not verified here; `build_deck.py` fails on a PDF it cannot render.

## Producible by existing scripts, with no generative work
- 800 front, 800 back, 400 thumb and sprite crop: `build_deck.py`, once the 85 rows exist in its `DECK`/`BACKS` tables (an explicit code edit, not done here) and approved PDFs are supplied; `--only` patches a subset.
- 112 chip: `build_chips.py`, automatic from the 800 fronts.
- Sprite sheets and `sprites.json`: `build_sprites.py` only AFTER a species module is authored. Authoring 80 modules is asset creation, not a script run.
- Estimated runtime image weight if added: about 14 to 15 MB across the five WebP sets and sprite sheets (current 54 entries: `public/cards` 10 MB).
