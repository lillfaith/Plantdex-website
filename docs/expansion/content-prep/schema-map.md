# Schema map: 45-card `herbs.json` shape vs the expansion draft

Content preparation only. Nothing here touches `src/data`, `herbs.json`, `scripts/build_deck.py` DECK, `CATALOGUE` or any denominator. All 85 will render through the shared D2.3 Plant Profile component (no per-card pages), so this map only concerns the data record.

Reuses (not redone): `docs/expansion/audit/field-matrix.csv` and `profile-structure.md` (coord/expansion-gates), `safety-gap-and-remediation.md`, `limited-profile-eligibility.md`, `gates/gbif-results.csv`, `gates/habitat-proposals.csv`.

## Field mapping

| Printed deck (`herbs.json`, from `build_deck.py` DECK) | Expansion draft (`profile-draft.json` -> `herb`) | Match | Note |
|---|---|---|---|
| `id` (slug of scientific name) | `id` | same | 85/85 equal the derived slug; 0 collisions with the 54 live ids |
| `cardNumber` | `cardNumber` 57-141 | same | Contiguous; #46/#47 non-herb, #48-56 Field Cards |
| `commonName`, `scientificName` | same | same | Cards print title-cased binomials ("Eupatorium Perfoliatum"); deck JSON stores sentence case. Normalisation, not an error; the printed form is kept in `printed.scientificName` |
| `rarity` + `xp` (encounter rate) | same | same | Pairs Common 100 / Uncommon 175 / Rare 300 / Epic 500 match the deck. XP is face value only; a digital card pays 0 |
| `season` | same | same | Printed as a season icon (card 46 legend) |
| `uses` (2 keys of 12) | same | same | Read from the two front icons |
| `stats.water/sun/temperature` 1-5 | same | same | Pips counted from art. Deck pipeline re-counts pips and refuses mismatch; expansion has no such check |
| `back.*` six lists | same six lists | same | Healing traits 3-6 (deck 4-6), compounds 3 (deck 4 on 44 of 45) |
| `image`, `thumb`, `backImage`, `sprite` (webp paths) | none | GAP | Draft holds PNG fronts/backs (800x1293) and `expansion/assets/<id>/{main,tall,pixel}.png`. 800px/400px/112px webp derivatives not built |
| `sources` ([{sourceId:'plantdex-deck', detail}]) | `sources` ([{sourceId:'plantdex-expansion-draft'}]) | CONFLICT | `plantdex-expansion-draft` is not a registered source in `sources.ts`; a registry entry is needed before promotion |
| `warning` (printed on the card) | `carried_from_the_record.cardSafetyWarning` | CONFLICT | Draft calls it "card safety warning" but **no warning is printed on the #57-61 art**. It is editorial copy; mapping it to `warning` would claim a printed warning that does not exist. Route via `SITE_CAUTIONS` after review |
| `collectionId` / `cardNumberInCollection` | absent | GAP | `collectionOf()` would silently fall back to Collection 01 (the printed deck). A digital collection id must be declared; owner decision |
| icon labels (card 46 -> `useLabels`, `seasonLabels`) | keys only | same | All 85 use only the 12 allowed use keys and 4 seasons |
| glossary links (compounds -> `compounds.ts`) | none | GAP | Of the five batch-01 cards, only "Flavonoids" and "Phenolic acid" appear in `compounds.ts`; Ceanothine, Ceanothic acid, Catechins, Tannins, Terpenoids, Sesquiterpenes, Pulegone, Isomenthone, Cineole do not. Unknown names render as plain text (not a failure). Across 85, 96 of 130 distinct names are unresolved (audit) |
| healing-trait glyphs (`TRAIT_GLYPH_RULES`) | none | GAP | 79 of 126 distinct draft traits match no glyph rule; UI falls back to the leaf glyph. UI-owned, not changed here |
| `habitat`, `identification`, field notes (`card-field-notes.ts`) | none | GAP | Not printed on any card; MISSING for all 85. Never invented |
| `knownCardIssues` | none | GAP | No card-error register for the 85 yet |
| Regions (`regions`, quest board) | `carried_from_the_record.regions` | OUT OF SCOPE | Provisional ecology-based; explicitly not processed here |
| `stats` third key | draft calls it `temperature` | same | (the audit notes `supplied.stats` calls it "heat") |

## Conflicts (need an owner or reviewer ruling)

1. **Printed vs editorial safety copy** (above). All 85 `cardSafetyWarning` values are editorial; 25 are generic placeholders.
2. **Unregistered source id** `plantdex-expansion-draft`.
3. **No collection declaration**: silent fallback to the printed Collection 01.
4. **Owner text-overrides** (`expansion/text-overrides.json`, healing traits on 32 cards) differ from `expansion-cards.json`; the card art is the printed truth. Batch-01 art and draft agree on all five.
5. **#57 nomenclature**: one source heads the species "Eutrochium perfoliatum (syn. Eupatorium perfoliatum)"; the card prints Eupatorium. Botanist question, no change made.
6. **Sprite approval text overwritten**: `sprite-brief.json` for #57-61 reads "BRIEF ONLY" though a commit recorded approval and sprites exist in `expansion/sprites/_build`.

## Gaps

No look-alikes, identification, habitat, citations (59 cards), tall preview (73), art-less base (10), garden sprites (80), web derivatives (85). `PlantDex_Usable_Parts_Guide_57-142.pdf` not located.

## Staging format (this prep)

`records/batch-01.json` holds per card: `record` (exactly the herbs.json Herb shape minus asset webp paths and minus `warning`), `printed` (what the art literally shows), `assets` (source-branch paths, nothing copied), `learning` (knowledge-check preview), `status` and `reasons`. Validated by `scripts/content-prep/validate.py`.
