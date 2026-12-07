# Plantdex expansion cards #57-141: botanical research brief

**For:** the researcher (ChatGPT). **From:** Plantdex content-prep. **Scope:** supplemental research for 85 species. You are NOT asked to write card text, change what a card prints, or decide anything is safe. Your output is returned as one JSON file per batch (section 9) and is reviewed by a human before anything is shown to players. Nothing here is published, counted or activated.

## 0. Ground rules (read first)

1. **Never invent.** If you cannot find it in a source you opened, return `NOT_FOUND` / leave the field out. A gap is a valid answer; a plausible guess is a defect.
2. **Cite only what you opened and read.** Three literature *search* links are not sources (the draft contains 234 of these). Each source needs a stable URL, the date you accessed it and `"opened": true`. Paywalled abstracts you could not read do not count for claims they do not state.
3. **The printed card is the transcription of record.** If you think the card is wrong, report it in `printedCardIssues`; do not supply a corrected version. Supplemental findings are cited separately (section 7).
4. **Healing traits are traditional-use statements printed on a card, not medical claims.** Classify support with the status vocabulary; never write advice, doses or "treats X". Never call a plant safe or edible.
5. **Safety and look-alikes matter most.** For each species, the one thing a reader must not get wrong outdoors (a toxic look-alike, a known hazard, a pregnancy/liver/kidney caution) is higher priority than any other field. Name the discriminating character, not just the confusing species.
6. **Species level only.** All 85 are binomials. Do not generalise from the genus to the species without saying so (`GENUS_OR_FAMILY_ONLY`).
7. **Keep the card's wording as keys.** Every printed healing trait, usable part, preparation and compound must come back as an `item`/`printed` string identical to what is listed below (the validator checks).

Required per species: `taxonomy`, `claims` (one per printed healing trait, usable part, preparation), `compoundsCheck` (one per printed compound), `fieldNotes.lookalikes` (or an explicit empty list plus an open question), `cautions`, `openQuestions`. Optional: `fieldNotes.identification` / `habitat` / `habitatClass`, `distribution`, `season`, `printedCardIssues`, `confidence`. Priority order if you must triage: cautions + look-alikes, taxonomy, claims, compounds, identification, habitat.

## 1. The current plant-data schema (exact)

Machine-readable: `schema/plant-record.schema.json`. Source of truth: `scripts/build_deck.py` (DECK table, validations, `USE_LABELS`, `XP_BY_RARITY`), `src/data/herbs.json`, `src/lib/types.ts`, and the tests `deck.test.ts`, `pixel-icons.test.ts`, `compounds.test.ts`.

| Field | Type | Allowed values / rule |
|---|---|---|
| `id` | string | slug of the **scientific** name (`taraxacum-officinale`); never the common name; unique |
| `cardNumber` | int | printed deck 1-45; 46 Icon Guide and 47 Disclaimer are non-herb; Field Cards 48-56; expansion 57-141 |
| `commonName` / `scientificName` | string | scientific name sentence case `Genus epithet` (cards print title case) |
| `rarity` + `xp` | enum + int | Common 100, Uncommon 175, Rare 300, Epic 500 (printed "Encounter Rate"). XP is the card's face value only |
| `season` | enum | spring, summer, autumn, winter (printed icon). The deck has exactly 1 winter card; research tasks are sized against that |
| `uses` | 2 enums | digestive, edible, wound, energy, tea, lungs, topical, calm, bone, heart, immune, urinary |
| `stats` | `{water, sun, temperature}` | ints 1-5 (pips counted on the front) |
| `back.healingTraits` | string[] | deck 4-6 items, verbatim as printed |
| `back.compounds` | string[] | 4 items on 44 of 45 deck cards; the 85 drafts have 3 |
| `back.taste`, `back.aromatic` | string[] | 3 each |
| `back.preparations`, `back.usableParts` | string[] | 3-4 each |
| `sources` | `{sourceId, detail?}[]` | printed cards: `plantdex-deck`, "Card #NN, front and back" |
| `warning` | string, optional | **only** a warning printed on the physical card (deck: card 33 alone). Never set for the 85 |
| `image`, `thumb`, `backImage`, `sprite` | path | generated web art; not part of research |

Validation rules the importer will apply: id equals slug of scientific name; no id/number collisions; rarity/xp pair as above; two valid use keys; stats 1-5; back lists non-empty, unique, strings; `deck.test.ts` also fails if any two cards share four or more of the six back fields, so research must not "harmonise" lists across species.

## 2. A complete existing record (card #1, from `src/data/herbs.json`)

```json
{
 "id": "taraxacum-officinale",
 "cardNumber": 1,
 "commonName": "Dandelion",
 "scientificName": "Taraxacum officinale",
 "rarity": "Common",
 "xp": 100,
 "season": "summer",
 "uses": [
  "tea",
  "digestive"
 ],
 "stats": {
  "water": 2,
  "sun": 3,
  "temperature": 5
 },
 "image": "/cards/taraxacum-officinale.webp",
 "thumb": "/cards/thumb/taraxacum-officinale.webp",
 "backImage": "/cards/back/taraxacum-officinale.webp",
 "sprite": "/cards/sprite/taraxacum-officinale.webp",
 "sources": [
  {
   "sourceId": "plantdex-deck",
   "detail": "Card #01, front and back"
  }
 ],
 "back": {
  "healingTraits": [
   "Anti-inflam.",
   "Liver support",
   "Digestive support",
   "Diuretic",
   "Astringent",
   "Antimicrob."
  ],
  "compounds": [
   "Kaempferol",
   "Taraxasterol",
   "Quercetin",
   "Inulin"
  ],
  "taste": [
   "Bitter",
   "Peppery",
   "Mildly sweet"
  ],
  "aromatic": [
   "Mild",
   "Earthy",
   "Green"
  ],
  "preparations": [
   "Tea",
   "Tincture",
   "Roasted roots",
   "Fresh greens"
  ],
  "usableParts": [
   "Root",
   "Leaf",
   "Flower"
  ]
 }
}
```

Its supplemental (non-printed) profile content lives in `src/lib/card-field-notes.ts` as a `FieldNotes` entry keyed by id. This is the shape your `fieldNotes` block maps to:

```ts
'taraxacum-officinale': {
  identification: [{ trait: 'Basal rosette', detail: 'Low rosette of deeply toothed or lobed leaves.' }, /* ... 5 rows */],
  habitat: 'Lawns, paths, roadsides, gardens, fields and other open sunny places on disturbed ground. ...',
  lookalikes: [{ commonName: "Cat's-ear and other yellow-flowered daisy-family plants",
                 distinguishBy: 'Dandelion flower stalks are single, unbranched and hollow, ...' }],
  sourceIds: ['wisc-dandelion', 'umn-dandelions'],      // verified ids in src/data/sources.json
},
```
`Lookalike` = `{commonName, scientificName?, distinguishBy, risk?}`; `risk` is set only when mistaking it matters and renders at hazard weight.

## 3. A complete prepared expansion record (batch-01, card #57; full file `drafts/batch-01.json`)

```json
{
 "record": {
  "id": "eupatorium-perfoliatum",
  "cardNumber": 57,
  "commonName": "Boneset",
  "scientificName": "Eupatorium perfoliatum",
  "rarity": "Common",
  "xp": 100,
  "season": "summer",
  "uses": [
   "immune",
   "tea"
  ],
  "stats": {
   "water": 5,
   "sun": 4,
   "temperature": 3
  },
  "back": {
   "healingTraits": [
    "Fever aid",
    "Sweat-inducing",
    "Cold support",
    "Digestive aid"
   ],
   "compounds": [
    "Sesquiterpenes",
    "Flavonoids",
    "Tannins"
   ],
   "taste": [
    "Bitter",
    "Sharp",
    "Harsh"
   ],
   "aromatic": [
    "Herbal",
    "Grassy",
    "Faint"
   ],
   "preparations": [
    "Dried Herb",
    "Infusion",
    "Tincture"
   ],
   "usableParts": [
    "Leaf",
    "Flower",
    "Stem"
   ]
  },
  "sources": [
   {
    "sourceId": "plantdex-expansion-draft",
    "detail": "Card #57, front and back (assembled art, draft branch)"
   }
  ]
 },
 "printed": {
  "scientificName": "Eupatorium Perfoliatum",
  "frontUseIcons": [
   "shield with cross",
   "cup"
  ],
  "seasonIcon": "wavy heat lines",
  "encounterRate": "Common",
  "pips": {
   "water": 5,
   "sun": 4,
   "temperature": 3
  },
  "warningPrintedOnArt": false,
  "conflicts": [
   "Nomenclature: one source heads this species Eutrochium perfoliatum; card prints Eupatorium (botanist question)"
  ],
  "missing": [
   "identification features",
   "look-alikes",
   "habitat",
   "citations"
  ]
 },
 "assets": {
  "sourceBranch": "origin/claude/plantdex-v0-3-supabase-verify-iic8pz",
  "sourceCommit": "26e9deaf",
  "front": "expansion/cards/057_eupatorium-perfoliatum/front.png",
  "back": "expansion/cards/057_eupatorium-perfoliatum/back.png",
  "pdf": "expansion/cards/057_eupatorium-perfoliatum/eupatorium-perfoliatum_57.pdf",
  "main": "expansion/assets/eupatorium-perfoliatum/main.png",
  "tall": "expansion/assets/eupatorium-perfoliatum/tall.png",
  "pixel": "expansion/assets/eupatorium-perfoliatum/pixel.png",
  "sprite": "expansion/sprites/_build/eupatorium-perfoliatum-sheet.png",
  "webpDerivatives": "NOT BUILT (800/400/112px)",
  "copiedIntoRepo": false
 },
 "contentPrepStatus": "COMPLETE",
 "releaseBlockers": [
  "final botanical/safety review pending (editorial caution is not printed on the card)",
  "citations need claim matching (3 direct references, none matched to claims)",
  "no look-alike, identification or habitat content",
  "compounds not in compounds.ts (render as plain names)",
  "collection id undeclared; source id unregistered",
  "web derivatives not built",
  "owner approval to publish"
 ]
}
```
`printed` is what the art literally shows; `record` is what would enter the herb schema. #57-61 were transcribed by eye from the PNGs and match the draft JSON exactly. The other 80 exist only as draft JSON (`drafts/draft-records-85.json`) pending the same transcription pass; the art is in `art/`.

## 4. Glossary and icon definitions

**Icons (verbatim from the Icon Cheat Sheet, card 46; `USE_LABELS` in `build_deck.py`).** Use icons (two per card, beside the scientific name): `digestive` = Digestive, `edible` = Edible, `wound` = Wound, `energy` = Energy, `tea` = Tea, `lungs` = Lungs, `topical` = Topical, `calm` = Calm, `bone` = Bone, `heart` = Heart, `immune` = Immune, `urinary` = Urinary. Seen on the fronts so far: immune = shield with cross, tea = cup, urinary = kidneys, topical = open hand, wound = bandage, digestive = stomach. Season icons: spring = flower, summer = wavy heat lines; the legend lists Spring, Summer, Autumn, Winter. Stat rows: droplets = water (1-5), suns = sun (1-5), thermometers = temperature (1-5). Encounter rate: Common / Uncommon / Rare / Epic, printed at the foot of the front.

**Printed disclaimer (card 47), shown on every herb page:** This deck is for educational purposes only and is not intended to diagnose, treat, cure, or prevent any disease. Always properly identify plants before use and consult a qualified healthcare professional before using any herbal remedies, especially if you are pregnant, nursing, taking medication, or have a medical condition. Some plants may cause allergic reactions or toxicity if misused.

**Glossary (`src/data/glossary.json`, 14 terms; general definitions of what words mean, never what a plant does):** astringent (on cards); infusion (on cards); decoction (on cards); tincture (on cards); poultice (on cards); salve (on cards); mucilage (on cards); maceration (general); menstruum (general); tannins (on cards); herbal-oil (general); expectorant (on cards); diuretic (on cards); demulcent (general). Full text in `reference/glossary.json`. If a printed term needs a glossary entry (e.g. Decoction is there; Sachet, Gargle, Seasoning are not), list it under `openQuestions`; do not write definitions that imply treatment.

Compounds: `src/lib/compounds.ts` is hand-curated per compound name. 96 of the 130 distinct draft compound names are absent from it. For each printed compound tell us (`compoundsCheck`) whether it is documented **in this species**, only in the genus/family, preclinical only, or not found.

## 5. Source registration and citation format

`src/data/sources.json` is a hand-maintained registry. **Only entries with `"verified": true` ever render**; a source is verified when a human opened it and confirmed it supports the claim attached. Entry shape (real example): `{"id": "pmc-11434673", "kind": "journal", "title": "Comprehensive review of Taraxaci Herba", "organization": "PubMed Central", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11434673/", "verified": true}`. The registry holds 154 entries. Cards cite sources via `src/lib/card-sources.ts` (three per printed card, each opened against what the card prints) and `FieldNotes.sourceIds` / `habitatSourceIds`. Citable sections: identification, habitat, facts, growing, traditionalUse, preparations, cautions.

For return: declare each source once in your file's `sources[]` using the same fields plus `accessed` and `opened: true` (the reviewer sets `verified`). Ids are kebab-case, short, unique, e.g. `fna-eupatorium`, `pmc-1234567`. Prefer floras (FNA, USDA PLANTS, Missouri/Illinois/Go Botany), university extension, botanical gardens, PubMed Central, monographs. Reference a claim to the specific source that states it; "a source about the genus" is not support for a species claim. Wikipedia is not a source (it may lead to one).

## 6. Look-alike and identification data: what exists today

* `FieldNotes.identification` (3-6 `{trait, detail}` rows, observable characters), `lookalikes`, `lookalikeNote`, `habitat`, with record-level `sourceIds` and separate `habitatSourceIds`.
* `SITE_CAUTIONS` (`src/lib/card-cautions.ts`): site-added "Beware: ..." text keyed by card number (exists for #3, #31, #32, #41). Rendered with the prefix "Not printed on the card." Wording rule: more specific, never less; never a reassurance ("other X are not implicated" was removed from #41 because it was false).
* `CARD_WARNINGS`: warnings the card itself prints (only #33). Never used for editorial text.
* Observed-taxon / eligibility (`src/lib/taxon-*.ts`, `docs/identification.md`): a card is not a taxon; `exact`, `genusCard`, `acceptedGroup`, `legacyGenus` record why an observation qualified. Accepted groups are curated explicitly with a `note` and `source`; nothing is inferred from genus. If you believe a species has taxonomic synonyms or a species complex that the identifier would conflate, report it in `taxonomy` (status, synonyms, note).
* Prior safety-gap findings: `reference/safety-gap-and-remediation.md`. Summary: all 85 cautions are unreviewed editorial "short card copy"; 25 are generic placeholders; flagged themes are pyrrolizidine alkaloids/liver (#57, #58), oxalate (#67), "seeds toxic" (#60, not found in its sources), thujone, pulegone, pregnancy; look-alike risk was stated for none.
* Pilot research (five species, `reference/prior-pilot/`) shows the depth and status vocabulary wanted. It is proposals, not rulings; redo or confirm it for those species.

**What we need per species:** (a) any documented hazard of this species relevant to someone handling or tasting it (toxicity, pregnancy, allergy, interactions, preparation-specific), as `cautions.siteCaution` proposal + `kinds` + sources, or `genericLineJustified: true` if you found none; (b) every plausible look-alike, `dangerous` yes/no/unknown, with the discriminating character; (c) 3-6 observable identification traits.

## 7. Printed card info vs supplemental digital info

* `KNOWN_CARD_ISSUES` (`build_deck.py`): an error ON THE CARD is transcribed faithfully and recorded (e.g. #2 "Stock"/"Stalk", #31 lists "Leaf" and "Shoot", #38 "Sallicin"). Removed only when the card is reprinted correctly. Report such issues in `printedCardIssues`; never offer a corrected transcription.
* Where a printed error is also a hazard (card #31), both a `KNOWN_CARD_ISSUES` note ("your card is wrong") and a `SITE_CAUTIONS` entry ("here is the risk") exist. If a printed usable part, preparation or trait of one of the 85 is hazardous, say so in `printedCardIssues` **and** `cautions`.
* Supplemental content (field notes, cautions, citations) is always labelled as not printed on the card and cited separately. It must never be merged into `back.*`.
* "Healing Traits" always render with non-claim framing; wording that reads as treatment advice ("Snakebite aid", "Kidney aid", "Fever aid") is a reviewer decision, so give status and sources, not reassurance.

## 8. Regional, habitat, seasonal and rarity rules

* **Habitat class** (`src/lib/habitat.ts`): exactly one primary of `woodland, meadow, wetland, wayside, garden` and an optional secondary; a classification of the habitat prose, not free text. Not printed on any card, so it is site-authored and must be sourced. Propose `habitatClass` plus a one-sentence `habitat` and `habitatSourceIds`. Do not balance classes artificially. The draft carries none; `reference/habitat-proposals.csv` has one unreviewed proposal (#57 wetland).
* **Regions** (`region-species.ts`, `docs/georgia-occurrence.md`): occurrence is **reviewed data, not a query result**. The Georgia rule: GBIF preserved specimens and human observations inside the GADM boundary; >=5 specimens or >=100 observations = `confirmed`. The draft's region codes (NE AP SE GC MW GP PC RM SW NF) are "Provisional ecology-based; confirm range before quest release". Return `distribution.regions` only with sources, and `native`/`introduced` status. Occurrence is not eligibility and not a medicinal claim.
* **Season:** the card prints one season icon. Do not change it. `season.findableSeasons` may record when the plant is observable (flowering/fruiting/leaf) with a source; recording-effort histograms are not phenology.
* **Rarity (encounter rate):** printed; reflects how commonly a plant is met in yards, roadsides and local habitats. Not for you to change; flag a clearly mismatched rarity in `openQuestions`.
* **GBIF taxonomy gate** (`reference/gbif-results.csv`): 83 of 85 names resolve EXACT/SPECIES/ACCEPTED. Two are synonyms: #123 *Balsamorhiza sagittata* (GBIF accepts *Wyethia sagittata*) and #124 *Chamerion angustifolium* (accepted *Chamaenerion angustifolium*). Confirm against POWO/WCVP (which our sandbox could not reach) and say which name a current flora uses.

## 9. Return format (imports without reformatting)

One file per batch, named `research-batch-NN.json`, matching `schema/research-record.schema.json` (see `schema/example-batch.json`, a format example containing no research). Structure: `{schemaVersion:1, batch, preparedBy, preparedOn, records:[...], sources:[...]}`; each record carries `cardNumber, id, scientificName` (copy from section 10) plus `taxonomy, printedCardIssues?, claims[], compoundsCheck[], fieldNotes, cautions, distribution?, season?, openQuestions[], confidence?`. Claim status vocabulary: `SUPPORTED`, `TRADITIONAL_USE_ONLY`, `PRECLINICAL`, `UNSUPPORTED`, `NOT_FOUND`, `CONFLICTING`. Batches of 5 cards in card order are ideal (17 files).

Validate before returning:

```
pip install jsonschema
python3 scripts/content-prep/validate_research.py research-batch-01.json
```
(from the repo root; the script reads `schema/`, `inventory-85.csv`, `drafts/` and `src/data/sources.json`). It checks the schema, that id / scientific name match the draft, that every source id is declared, no search-URL "sources", dangerous look-alikes carry a `risk`, and every printed trait/part/preparation/compound is covered. Exit status 0 = ready.

## 10. The 85 species

Legend: **printed** = on the card art (healing traits, compounds, taste, aromatic, preparations, usable parts are printed; transcription verified by eye for #57-61 only). **editorial** = site/owner-supplied draft text that is NOT printed on the card and is unreviewed. Art: `art/NNN_slug_front.jpg` / `_back.jpg` (downscaled to 600px wide JPEG from the 800px PNGs).

### #57 Boneset - *Eupatorium perfoliatum*
* id `eupatorium-perfoliatum`; printed name on card: "Eupatorium Perfoliatum"; rarity Common (100 XP); season summer; uses immune, tea; water/sun/temp 5/4/3
* **Printed:** healing traits: Fever aid; Sweat-inducing; Cold support; Digestive aid | compounds: Sesquiterpenes; Flavonoids; Tannins | taste: Bitter; Sharp; Harsh | aromatic: Herbal; Grassy; Faint | preparations: Dried Herb; Infusion; Tincture | usable parts: Leaf; Flower; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Possible liver toxins; avoid long-term use."; guide caution "Contains pyrrolizidine alkaloids; traditional herbal use only—not a culinary plant."; prep note "Pyrrolizidine-alkaloid status disputed; internal use not approved without review."
* **Citations on file:** https://pubmed.ncbi.nlm.nih.gov/22004891/; https://www.fs.usda.gov/nrs/pubs/rp/rp_ne138.pdf; https://pubmed.ncbi.nlm.nih.gov/21669270/ (3 direct references — claim matching still needed; claim matching still needed); prior pilot research: `reference/prior-pilot/eupatorium-perfoliatum.md`
* **Taxonomy gate:** ACCEPTED Eupatorium perfoliatum (gbif 5402874); PASS
* **Missing / disputed:** identification, look-alikes, habitat text; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Sesquiterpenes. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #58 Hollow Joe-Pye Weed - *Eutrochium fistulosum*
* id `eutrochium-fistulosum`; printed name on card: "Eutrochium Fistulosum"; rarity Common (100 XP); season summer; uses urinary, topical; water/sun/temp 5/4/3
* **Printed:** healing traits: Urinary support; Kidney aid; Liver aid; Diuretic | compounds: Flavonoids; Tannins; Terpenoids | taste: Pungent; Bitter; Strong | aromatic: Earthy; Herbaceous; Faint | preparations: Decoction; Poultice; Dye | usable parts: Root; Rhizome; Leaf; Flower
* **Safety, editorial (not printed, unreviewed):** card caution "Possible liver toxins; avoid internal use."; guide caution "Contains pyrrolizidine alkaloids; not for culinary consumption."; prep note "Potential pyrrolizidine alkaloids; do not interpret historical decoction as consumption guidance."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Eutrochium fistulosum (gbif 3138201); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Terpenoids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #59 New Jersey Tea - *Ceanothus americanus*
* id `ceanothus-americanus`; printed name on card: "Ceanothus Americanus"; rarity Common (100 XP); season spring; uses tea, topical; water/sun/temp 2/4/3
* **Printed:** healing traits: Astringent; Fever aid; Gum soothing; Expectorant; Sore throat aid | compounds: Ceanothine; Ceanothic acid; Catechins | taste: Mild; Gentle; Tea-like | aromatic: Mild; Leafy; Earthy | preparations: Tea; Gargle; Wash; Dye | usable parts: Leaf; Root Bark; Flower
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Ceanothus americanus (gbif 3039318); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Ceanothine; Ceanothic acid. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE MW GP, provisional).

### #60 Black-Eyed Susan - *Rudbeckia hirta*
* id `rudbeckia-hirta`; printed name on card: "Rudbeckia Hirta"; rarity Common (100 XP); season summer; uses wound, topical; water/sun/temp 2/5/3
* **Printed:** healing traits: Wound support; Skin soothing; Cold support; Fever aid; Immune aid; Snakebite aid | compounds: Flavonoids; Tannins; Phenolic acid | taste: Bitter; Green; Earthy | aromatic: Green; Grassy; Mild | preparations: Wash; Poultice; Dye | usable parts: Root; Flower; Leaf
* **Safety, editorial (not printed, unreviewed):** card caution "Seeds may be toxic; not a food plant."; guide caution "Seeds are toxic; not a culinary plant."; prep note "Seeds flagged toxic in guide; historical medicinal uses need confirmation."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed); prior pilot research: `reference/prior-pilot/rudbeckia-hirta.md`
* **Taxonomy gate:** ACCEPTED Rudbeckia hirta (gbif 3114225); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, direct citations; regions provisional; owner text edits: back.compounds,back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Phenolic acids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP RM, provisional).

### #61 Narrowleaf Mountain Mint - *Pycnanthemum tenuifolium*
* id `pycnanthemum-tenuifolium`; printed name on card: "Pycnanthemum Tenuifolium"; rarity Common (100 XP); season summer; uses digestive, tea; water/sun/temp 3/5/3
* **Printed:** healing traits: Digestive aid; Breath freshening; Decongestant; Insect repellent | compounds: Pulegone; Isomenthone; Cineole | taste: Minty; Pungent; Cooling | aromatic: Minty; Fresh; Pungent | preparations: Tea; Seasoning; Syrup; Sachet | usable parts: Leaf; Flower; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid in pregnancy; skip concentrated oil."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Pycnanthemum tenuifolium (gbif 2927347); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Pulegone; Isomenthone; Cineole. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #62 California Buckwheat - *Eriogonum fasciculatum*
* id `eriogonum-fasciculatum`; printed name on card: "Eriogonum Fasciculatum" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses tea, wound; water/sun/temp 1/5/5
* **Printed:** healing traits: Wound wash; Astringent; Glucose reg.; Dietary fiber; Energy source | compounds: Tannins; Flavonoids; Phenolics | taste: Earthy; Woody; Astringent | aromatic: Woody; Dry; Earthy | preparations: Tea; Flour; Decoction | usable parts: Flower; Leaf; Seed; Root
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Eriogonum fasciculatum (gbif 2889433); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: PC SW, provisional).

### #63 Wild Quinine - *Parthenium integrifolium*
* id `parthenium-integrifolium`; printed name on card: "Parthenium Integrifolium" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses wound, topical; water/sun/temp 2/5/3
* **Printed:** healing traits: Fever aid; Burn poultice; Bitter tonic; Digestive aid; Respiratory aid | compounds: Sesquiterpenes; Flavonoids; Tannins | taste: Bitter; Sharp; Strong | aromatic: Herbal; Grassy; Subtle | preparations: Decoction; Poultice; Wash | usable parts: Root; Leaf; Flower
* **Safety, editorial (not printed, unreviewed):** card caution "May irritate sensitive skin; very bitter."; guide caution "Very bitter; traditional medicinal and utility use only."; prep note "Traditional use only; clinical safety not established."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Parthenium integrifolium (gbif 3086802); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Sesquiterpenes. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE MW GP, provisional).

### #64 Sweet Everlasting - *Pseudognaphalium obtusifolium*
* id `pseudognaphalium-obtusifolium`; printed name on card: "Pseudognaphalium Obtusifolium" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season autumn; uses lungs, tea; water/sun/temp 2/5/3
* **Printed:** healing traits: Cough soothing; Pain relief; Cold support; Aromatic | compounds: Quercetin; Apigenin; Terpenoids | taste: Bitter; Herbal; Earthy | aromatic: Warm; Sweet; Herbal | preparations: Tea; Incense; Sachet; Dried Flowers | usable parts: Leaf; Flower
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Daisy-family allergy possible."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Pseudognaphalium obtusifolium (gbif 3101060); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits,back.taste
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Apigenin; Terpenoids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #65 American Lotus - *Nelumbo lutea*
* id `nelumbo-lutea`; printed name on card: "Nelumbo Lutea" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses edible, energy; water/sun/temp 5/5/4
* **Printed:** healing traits: Edible rhizome; Seed nutrition; Dietary fiber; Antioxidant | compounds: Nuciferine; Quercetin; Starch | taste: Sweet; Starchy; Bitter | aromatic: Fresh; Floral; Delicate | preparations: Boiled; Roasted; Flour; Tea | usable parts: Rhizome; Seed; Leaf; Flower
* **Safety, editorial (not printed, unreviewed):** card caution "Harvest only from clean water."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Nelumbo lutea (gbif 7503234); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Nuciferine; Starch. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE SE GC MW GP, provisional).

### #66 Annual Fleabane - *Erigeron annuus*
* id `erigeron-annuus`; printed name on card: "Erigeron Annuus" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses edible, topical; water/sun/temp 3/5/3
* **Printed:** healing traits: Skin soothing; Astringent; Insect repellent; Anti-inflam.; Anti-diabetic; Antioxidant | compounds: Flavonoids; Tannins; Terpenoids | taste: Peppery; Bitter; Resinous | aromatic: Herbal; Green; Faint | preparations: Cooked Greens; Tea; Poultice; Sachet | usable parts: Leaf; Flower; Stem
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Daisy-family allergy possible."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Erigeron annuus (gbif 3117449); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Terpenoids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP RM PC, provisional).

### #67 Curly Dock - *Rumex crispus*
* id `rumex-crispus`; printed name on card: "Rumex Crispus" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses digestive, edible; water/sun/temp 3/5/3
* **Printed:** healing traits: Anti-parasitic; Digestive aid; Iron source; Laxative; Antimicrob. | compounds: Emodin; Chrysophanol; Physcion | taste: Sour; Tart; Bitter | aromatic: Earthy; Grassy; Mild | preparations: Cooked Greens; Flour; Dye; Roasted Seed | usable parts: Leaf; Seed; Root; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "High oxalate; cook and eat in moderation."; guide caution "Contains oxalic acid; best cooked and eaten in moderation."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed); prior pilot research: `reference/prior-pilot/rumex-crispus.md`
* **Taxonomy gate:** ACCEPTED Rumex crispus (gbif 8195144); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Chrysophanol; Physcion. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP RM SW PC, provisional).

### #68 Narrowleaf Plantain - *Plantago lanceolata*
* id `plantago-lanceolata`; printed name on card: "Plantago Lanceolata" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses wound, edible; water/sun/temp 3/5/3
* **Printed:** healing traits: Wound support; Bite soothing; Respiratory aid; Anti-inflam. | compounds: Aucubin; Acteoside; Mucilage | taste: Mild; Grassy; Bitter | aromatic: Green; Grassy; Faint | preparations: Salad; Cooked Greens; Poultice; Seed Fiber | usable parts: Leaf; Flower; Seed
* **Safety, editorial (not printed, unreviewed):** card caution "Seeds swell; drink plenty of water."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed); prior pilot research: `reference/prior-pilot/plantago-lanceolata.md`
* **Taxonomy gate:** ACCEPTED Plantago lanceolata (gbif 8208358); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Acteoside. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP RM SW PC, provisional).

### #69 Common Mugwort - *Artemisia vulgaris*
* id `artemisia-vulgaris`; printed name on card: "Artemisia Vulgaris" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses digestive, tea; water/sun/temp 2/5/3
* **Printed:** healing traits: Bitter tonic; Appetite aid; Antioxidant; Menstrual aid | compounds: Thujone; Camphor; Rutin | taste: Bitter; Pungent; Sharp | aromatic: Herbal; Camphorous; Strong | preparations: Seasoning; Tea; Incense | usable parts: Leaf; Flower; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid in pregnancy; contains thujone."; guide caution "Contains thujone; avoid during pregnancy and use moderately."; prep note "Thujone exposure and pregnancy cautions."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Artemisia vulgaris (gbif 3120946); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Thujone; Camphor. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE MW GP RM PC, provisional).

### #70 Motherwort - *Leonurus cardiaca*
* id `leonurus-cardiaca`; printed name on card: "Leonurus Cardiaca" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses calm, heart; water/sun/temp 3/5/3
* **Printed:** healing traits: Calming; Tension relief; Heart health; Menstrual support | compounds: Stachydrine; Verbascoside; Rutin | taste: Bitter; Sharp; Persistent | aromatic: Herbal; Earthy; Pungent | preparations: Infusion; Tincture | usable parts: Leaf; Flower; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid in pregnancy; may interact with heart meds."; guide caution "Intensely bitter; traditional herbal use only."; prep note "Traditional medicinal use only; pregnancy and medication review required."
* **Citations on file:** https://pubmed.ncbi.nlm.nih.gov/23042598/; https://www.ema.europa.eu/en/medicines/herbal/leonuri-cardiacae-herba; https://pmc.ncbi.nlm.nih.gov/articles/PMC11085323/ (3 direct references — claim matching still needed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Leonurus cardiaca (gbif 5341389); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, sprite; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Stachydrine. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE MW GP RM PC, provisional).

### #71 New York Ironweed - *Vernonia noveboracensis*
* id `vernonia-noveboracensis`; printed name on card: "Vernonia Noveboracensis" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses digestive, topical; water/sun/temp 4/5/3
* **Printed:** healing traits: Stomach aid; Hormone support; Menstrual health | compounds: Flavonoids; Terpenoids; Tannins | taste: Bitter; Sharp; Strong | aromatic: Green; Herbal; Faint | preparations: Decoction; Wash; Dye | usable parts: Root; Leaf; Flower
* **Safety, editorial (not printed, unreviewed):** card caution "Very bitter; not a food plant."; guide caution "Bitter; traditional herbal use only—not culinary."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Vernonia noveboracensis (gbif 8271565); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Terpenoids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #72 Anise Hyssop - *Agastache foeniculum*
* id `agastache-foeniculum`; printed name on card: "Agastache Foeniculum" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses tea, edible; water/sun/temp 3/5/2
* **Printed:** healing traits: Wound healing; Throat soothing; Antioxidant; Antimicrob.; Breath freshening | compounds: Rosmarinic acid; Estragole; Quercetin | taste: Sweet; Anise-like; Licorice | aromatic: Anise; Sweet; Licorice | preparations: Tea; Seasoning; Syrup; Garnish | usable parts: Leaf; Flower; Seed
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Agastache foeniculum (gbif 2926406); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Estragole. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NF MW GP RM, provisional).

### #73 Virginia Spring Beauty - *Claytonia virginica*
* id `claytonia-virginica`; printed name on card: "Claytonia Virginica" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses edible, energy; water/sun/temp 3/3/2
* **Printed:** healing traits: Antispasmodic; Nutrient-rich; Starchy energy | compounds: Ascorbic acid; Carotenoids; Starch | taste: Mild; Earthy; Starchy | aromatic: Fresh; Green; Mild | preparations: Salad; Boiled; Roasted; Sautéed | usable parts: Corm; Leaf; Stem; Flower
* **Safety, editorial (not printed, unreviewed):** card caution "Harvest corms sparingly; slow to regrow."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Claytonia virginica (gbif 3084745); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Ascorbic acid; Starch. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE MW, provisional).

### #74 Smooth Solomon's Seal - *Polygonatum biflorum*
* id `polygonatum-biflorum`; printed name on card: "Polygonatum Biflorum" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses edible, bone; water/sun/temp 3/2/2
* **Printed:** healing traits: Joint soothing; Tissue support; Glucose reg.; Metabolic | compounds: Saponins; Polysaccharides; Flavonoids | taste: Asparagus; Nutty; Verdant | aromatic: Green; Earthy; Mild | preparations: Cooked Shoot; Starch; Salve | usable parts: Shoot; Stem; Rhizome
* **Safety, editorial (not printed, unreviewed):** card caution "Berries toxic; eat young shoots only."; guide caution "Berries are toxic; do not consume."; prep note "Berries toxic; shoots and rhizomes need accurate ID and processing review."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Polygonatum biflorum (gbif 2770039); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Polysaccharides. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE MW, provisional).

### #75 Partridgeberry - *Mitchella repens*
* id `mitchella-repens`; printed name on card: "Mitchella Repens" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season autumn; uses tea, edible; water/sun/temp 4/2/2
* **Printed:** healing traits: Women's tonic; Menstrual support; Astringent; Urinary aid | compounds: Tannins; Flavonoids; Glycosides | taste: Bland; Sweet; Subtle | aromatic: Faint; Green; Delicate | preparations: Raw Fruit; Jam; Baking; Tea | usable parts: Berry; Leaf; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid medicinal use in pregnancy."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Mitchella repens (gbif 5338762); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: NF NE AP SE MW, provisional).

### #76 American Groundnut - *Apios americana*
* id `apios-americana`; printed name on card: "Apios Americana" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season autumn; uses edible, energy; water/sun/temp 5/4/3
* **Printed:** healing traits: Plant protein; Dietary fiber; Mineral source; Cardiovascular support; Anti-inflam.; Glucose reg. | compounds: Starch; Protein; Isoflavones | taste: Nutty; Earthy; Starchy | aromatic: Earthy; Nutty; Mild | preparations: Boiled; Roasted; Mashed; Stewed Seed | usable parts: Tuber; Seed
* **Safety, editorial (not printed, unreviewed):** card caution "Cook thoroughly; allergic reactions reported."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Apios americana (gbif 2966796); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Starch; Protein. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #77 Wild Yam - *Dioscorea villosa*
* id `dioscorea-villosa`; printed name on card: "Dioscorea Villosa" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses digestive, topical; water/sun/temp 4/3/3
* **Printed:** healing traits: Cramp relief; Muscle soothing; Expectorant; Women's health; Menopause support | compounds: Diosgenin; Dioscin; Saponins | taste: Bitter; Strong; Sharp | aromatic: Earthy; Woody; Faint | preparations: Decoction; Tincture; Cream | usable parts: Rhizome; Root
* **Safety, editorial (not printed, unreviewed):** card caution "Not an edible yam; avoid in pregnancy."; guide caution "Raw/unprocessed roots contain irritating saponins; traditional herbal use only."; prep note "Wild yam is not an edible culinary yam; raw roots irritating."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Dioscorea villosa (gbif 2754553); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Diosgenin; Dioscin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #78 Virginia Pepperweed - *Lepidium virginicum*
* id `lepidium-virginicum`; printed name on card: "Lepidium Virginicum" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses edible, energy; water/sun/temp 2/5/3
* **Printed:** healing traits: Vitamin-rich; Antiprotozoal; Digestive aid; Antidiabetic | compounds: Glucosinolates; Sinigrin; Vitamin C | taste: Peppery; Pungent; Sharp | aromatic: Peppery; Green; Pungent | preparations: Salad; Cooked Greens; Pickle; Seasoning | usable parts: Leaf; Pod; Seed
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before eating."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Lepidium virginicum (gbif 5376648); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP, provisional).

### #79 Common Cinquefoil - *Potentilla simplex*
* id `potentilla-simplex`; printed name on card: "Potentilla Simplex" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses tea, topical; water/sun/temp 3/4/3
* **Printed:** healing traits: Astringent; Gum soothing; Digestive aid; Antioxidant; Sore throat aid | compounds: Tannins; Flavonoids; Phenolic acid | taste: Astringent; Drying; Tart | aromatic: Green; Grassy; Subtle | preparations: Tea; Decoction; Gargle; Compress | usable parts: Root; Leaf
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Potentilla simplex (gbif 5368059); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.compounds,back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Phenolic acids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP SW, provisional).

### #80 White Clover - *Trifolium repens*
* id `trifolium-repens`; printed name on card: "Trifolium Repens" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses edible, tea; water/sun/temp 3/5/3
* **Printed:** healing traits: Mineral source; Antioxidant; Wound aid; Antitumor | compounds: Formononetin; Genistein; Coumestrol | taste: Mild; Sweet; Grassy | aromatic: Sweet; Floral; Grassy | preparations: Salad; Cooked Greens; Tea; Flour | usable parts: Flower; Leaf
* **Safety, editorial (not printed, unreviewed):** card caution "Some plants can release cyanide."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed); prior pilot research: `reference/prior-pilot/trifolium-repens.md`
* **Taxonomy gate:** ACCEPTED Trifolium repens (gbif 5358748); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Formononetin; Coumestrol. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE MW, provisional).

### #81 Queen Anne's Lace - *Daucus carota*
* id `daucus-carota`; printed name on card: "Daucus Carota" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses edible, digestive; water/sun/temp 2/5/3
* **Printed:** healing traits: Digestive aid; Carminative; Women's health; Antitumor; Antioxidant; Anti-inflam. | compounds: Carotenoids; Limonene; Pinene | taste: Carrot; Earthy; Sweet | aromatic: Earthy; Carrot; Herbal | preparations: Cooked Root; Fritter; Jelly; Seasoning | usable parts: Root; Flower; Seed
* **Safety, editorial (not printed, unreviewed):** card caution "Deadly hemlock lookalikes; avoid seeds in pregnancy."; guide caution "CRITICAL WARNING: Deadly lookalikes include Poison Hemlock and Water Hemlock. Positive identification is mandatory."; prep note "Deadly poison-hemlock and water-hemlock lookalikes; no food recommendation without expert ID."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Daucus carota (gbif 3034742); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP RM SW PC, provisional).

### #82 American Skullcap - *Scutellaria lateriflora*
* id `scutellaria-lateriflora`; printed name on card: "Scutellaria Lateriflora" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses calm, tea; water/sun/temp 5/3/3
* **Printed:** healing traits: Mood support; Sleep aid; Restlessness aid | compounds: Baicalin; Wogonoside; Scutellarin | taste: Bitter; Astringent; Drying | aromatic: Herbal; Grassy; Mild | preparations: Tea; Tincture; Dried Herb | usable parts: Leaf; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "May cause drowsiness."; guide caution "-"
* **Citations on file:** https://pubmed.ncbi.nlm.nih.gov/14692724/; https://pubmed.ncbi.nlm.nih.gov/18786819/; https://pubmed.ncbi.nlm.nih.gov/35915209/ (3 direct references — claim matching still needed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Scutellaria lateriflora (gbif 5341325); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Baicalin; Wogonoside; Scutellarin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #83 Mountain Monardella - *Monardella odoratissima*
* id `monardella-odoratissima`; printed name on card: "Monardella Odoratissima" (inferred from draft; title case assumed, not read); rarity Epic (500 XP); season summer; uses edible, tea; water/sun/temp 2/5/2
* **Printed:** healing traits: Digestive aid; Breath freshening; Carminative; Anti-inflam. | compounds: Terpenoids; Rosmarinic acid; Flavonoids | taste: Minty; Herbal; Pungent | aromatic: Minty; Aromatic; Pungent | preparations: Seasoning; Tea; Garnish | usable parts: Leaf; Flower
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Monardella odoratissima (gbif 2926546); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Terpenoids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: RM PC, provisional).

### #84 Slippery Elm - *Ulmus rubra*
* id `ulmus-rubra`; printed name on card: "Ulmus Rubra" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses lungs, topical; water/sun/temp 3/2/3
* **Printed:** healing traits: Throat coating; Cough aid; Gut soothing; Bladder aid | compounds: Mucilage; Rutin; Catechins | taste: Mild; Bland; Neutral | aromatic: Woody; Mild; Earthy | preparations: Gruel; Lozenge; Poultice; Flour | usable parts: Inner Bark; Fruit
* **Safety, editorial (not printed, unreviewed):** card caution "Take apart from medications."; guide caution "-"
* **Citations on file:** https://www.mskcc.org/cancer-care/integrative-medicine/herbs/slippery-elm; https://www.ncbi.nlm.nih.gov/books/NBK599741/; https://www.drugs.com/npp/slippery-elm.html (3 direct references — claim matching still needed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Ulmus rubra (gbif 5361867); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE MW, provisional).

### #85 Black Cherry - *Prunus serotina*
* id `prunus-serotina`; printed name on card: "Prunus Serotina" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses edible, lungs; water/sun/temp 3/3/3
* **Printed:** healing traits: Cough aid; Throat soothing; Mild astringent; Antioxidant; Vascular support | compounds: Prunasin; Amygdalin; Cyanogens | taste: Sweet; Tart; Fruity | aromatic: Almond; Fruity; Sweet | preparations: Jam; Jelly; Syrup; Bark Extract | usable parts: Fruit; Inner Bark
* **Safety, editorial (not printed, unreviewed):** card caution "Pits, leaves, and bark can release cyanide."; guide caution "Pits, leaves, and wilted twigs contain cyanogenic glycosides (cyanide precursors) and are toxic."; prep note "Cherry pits and leaves can release cyanide; inner-bark preparations warrant expert review."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Prunus serotina (gbif 3021850); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Prunasin; Amygdalin; Cyanogens. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NF NE AP SE GC MW, provisional).

### #86 Black Walnut - *Juglans nigra*
* id `juglans-nigra`; printed name on card: "Juglans Nigra" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season autumn; uses edible, topical; water/sun/temp 3/4/3
* **Printed:** healing traits: Astringent; Nutrient-rich; Cholesterol aid; Cytotoxic; Cardiovascular aid | compounds: Juglone; Ellagic acid; Linolenic acid | taste: Rich; Nutty; Bitter | aromatic: Nutty; Earthy; Woody | preparations: Roasted Nut; Nut Oil; Dye; Syrup | usable parts: Nut; Fruit; Sap
* **Safety, editorial (not printed, unreviewed):** card caution "Tree-nut allergen; hulls stain and irritate skin."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Juglans nigra (gbif 3054357); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Juglone; Linolenic acid. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP, provisional).

### #87 Eastern Red Cedar - *Juniperus virginiana*
* id `juniperus-virginiana`; printed name on card: "Juniperus Virginiana" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season autumn; uses lungs, edible; water/sun/temp 2/5/4
* **Printed:** healing traits: Cold aid; Cough support; Expectorant; Joint health; Moth repellent | compounds: Cedrol; Cedrene; Thujopsene | taste: Citrusy; Peppery; Sweet | aromatic: Woody; Cedar; Resinous | preparations: Seasoning; Cordage; Tinder; Woodcraft | usable parts: Cone; Bark; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid in pregnancy; oil not for internal use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Juniperus virginiana (gbif 2684391); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Cedrol; Cedrene; Thujopsene. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP, provisional).

### #88 Pawpaw - *Asimina triloba*
* id `asimina-triloba`; printed name on card: "Asimina Triloba" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season autumn; uses edible, energy; water/sun/temp 3/2/3
* **Printed:** healing traits: Energy source; Vitamin-rich; Anti-lice; Anticancer; Dietary fiber | compounds: Acetogenins; Asimicin; Annonacin | taste: Sweet; Custardy; Fruity | aromatic: Fruity; Tropical; Sweet | preparations: Fresh Pulp; Ice Cream; Baking; Cordage | usable parts: Fruit; Inner Bark
* **Safety, editorial (not printed, unreviewed):** card caution "Eat ripe pulp only; seeds and skin toxic."; guide caution "Skin and large dark seeds contain neurotoxic acetogenins and cause severe stomach upset; eat only the ripe pulp."; prep note "Pawpaw skin and seeds are hazardous; pulp only."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Asimina triloba (gbif 3158040); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Acetogenins; Asimicin; Annonacin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #89 American Persimmon - *Diospyros virginiana*
* id `diospyros-virginiana`; printed name on card: "Diospyros Virginiana" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season autumn; uses edible, tea; water/sun/temp 2/5/4
* **Printed:** healing traits: Digestive aid; Antioxidant-rich; Nutritive fruit; Energy source | compounds: Gallic acid; Catechin; Lycopene | taste: Sweet; Honeyed; Astringent | aromatic: Fruity; Sweet; Mild | preparations: Fresh Fruit; Dried Fruit; Tea; Roasted Seed | usable parts: Fruit; Leaf; Seed
* **Safety, editorial (not printed, unreviewed):** card caution "Eat only when fully soft."; guide caution "Unripe fruit is intensely astringent due to high tannins; eat only when fully soft and wrinkled."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Diospyros virginiana (gbif 3032986); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits,back.taste
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Catechin; Lycopene. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP, provisional).

### #90 Flowering Dogwood - *Cornus florida*
* id `cornus-florida`; printed name on card: "Cornus Florida" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses topical, wound; water/sun/temp 3/3/3
* **Printed:** healing traits: Fever aid; Bitter tonic; Mouth cleaning; Astringent | compounds: Cornin; Tannins; Gallic acid | taste: Bitter; Astringent; Sharp | aromatic: Floral; Green; Mild | preparations: Topical Wash; Dye; Chew Stick; Woodcraft | usable parts: Inner Bark; Twig; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Berries not edible."; guide caution "Red berries are toxic to humans; traditional external/utility use only."; prep note "Dogwood fruit not food; historical preparations not proven safe."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Cornus florida (gbif 3082240); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Cornin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #91 Eastern Redbud - *Cercis canadensis*
* id `cercis-canadensis`; printed name on card: "Cercis Canadensis" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses edible, energy; water/sun/temp 3/3/3
* **Printed:** healing traits: Nutritive flower; Astringent; Antiseptic; Cold support | compounds: Cyanidin; Quercetin; Kaempferol | taste: Mild; Tangy; Fresh | aromatic: Floral; Light; Sweet | preparations: Salad; Pickle; Sautéed Pod; Baking | usable parts: Flower; Pod
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before eating."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Cercis canadensis (gbif 5353583); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits,back.taste
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Cyanidin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #92 American Sweetgum - *Liquidambar styraciflua*
* id `liquidambar-styraciflua`; printed name on card: "Liquidambar Styraciflua" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season autumn; uses topical, wound; water/sun/temp 4/5/4
* **Printed:** healing traits: Antioxidant; Anti-inflam.; Antifungal; Antiviral; Antibacterial | compounds: Cinnamic acid; Shikimic acid; Terpenoids | taste: Bitter; Resinous; Pungent | aromatic: Resinous; Balsamic; Sweet | preparations: Chewing Gum; Incense; Salve; Chew Stick | usable parts: Resin; Sap; Twig
* **Safety, editorial (not printed, unreviewed):** card caution "Resin may irritate sensitive skin."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Liquidambar styraciflua (gbif 3152824); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Cinnamic acid; Shikimic acid; Terpenoids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #93 American Sycamore - *Platanus occidentalis*
* id `platanus-occidentalis`; printed name on card: "Platanus Occidentalis" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses lungs, topical; water/sun/temp 5/5/3
* **Printed:** healing traits: Cough soothing; Anti-rheumatic; Mild astringent | compounds: Tannins; Flavonoids; Phenolics | taste: Mild; Sweet; Woody | aromatic: Woody; Earthy; Faint | preparations: Syrup; Topical Wash; Infusion | usable parts: Sap; Inner Bark
* **Safety, editorial (not printed, unreviewed):** card caution "Leaf and seed fuzz irritates airways."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Platanus occidentalis (gbif 3152820); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW GP, provisional).

### #94 Sweetfern - *Comptonia peregrina*
* id `comptonia-peregrina`; printed name on card: "Comptonia Peregrina" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses edible, tea; water/sun/temp 2/5/2
* **Printed:** healing traits: Digestive tea; Headache aid; Insect repellent | compounds: Myricetin; Quercetin; Tannins | taste: Resinous; Warm; Citrusy | aromatic: Sweet; Resinous; Spicy | preparations: Tea; Seasoning; Raw Nut; Repellent | usable parts: Leaf; Nut
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Comptonia peregrina (gbif 5414197); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Myricetin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NF NE AP MW, provisional).

### #95 American Beech - *Fagus grandifolia*
* id `fagus-grandifolia`; printed name on card: "Fagus Grandifolia" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season autumn; uses edible, energy; water/sun/temp 3/2/2
* **Printed:** healing traits: Healthy fats; Skin support; Anti-inflam.; Astringent; Plant protein | compounds: Oleic acid; Linoleic acid; Catechin | taste: Mild; Nutty; Earthy | aromatic: Woody; Nutty; Mild | preparations: Roasted Nut; Nut Flour; Nut Oil; Salad | usable parts: Nut; Leaf
* **Safety, editorial (not printed, unreviewed):** card caution "Roast nuts; large raw amounts upset stomach."; guide caution "Beechnuts contain mild tannins/fagin; roasting neutralizes mild stomach upset from eating large raw amounts."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Fagus grandifolia (gbif 2882274); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Oleic acid; Linoleic acid; Catechin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NF NE AP MW, provisional).

### #96 American Basswood - *Tilia americana*
* id `tilia-americana`; printed name on card: "Tilia Americana" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses calm, tea; water/sun/temp 3/3/3
* **Printed:** healing traits: Calming; Cough soothing; Burn aid; Respiratory aid; Skincare; Digestive aid | compounds: Mucilage; Quercetin; Rutin | taste: Mild; Sweet; Delicate | aromatic: Sweet; Floral; Honeyed | preparations: Salad; Tea; Cordage; Syrup | usable parts: Leaf; Flower; Inner Bark; Sap
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Tilia americana (gbif 3152042); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: NF NE AP SE MW, provisional).

### #97 Yaupon Holly - *Ilex vomitoria*
* id `ilex-vomitoria`; printed name on card: "Ilex Vomitoria" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season winter; uses energy, tea; water/sun/temp 4/4/4
* **Printed:** healing traits: Alertness; Mental focus; Mild stimulant; Antioxidant; Caffeine source | compounds: Caffeine; Theobromine; Chlorogenic acid | taste: Bitter; Earthy; Roasted | aromatic: Toasty; Herbal; Earthy | preparations: Roasted Tea; Dried Tea | usable parts: Leaf; Twig
* **Safety, editorial (not printed, unreviewed):** card caution "Contains caffeine; berries toxic."; guide caution "Red berries are toxic; use only the leaves and twigs."; prep note "Yaupon berries toxic; prepared leaf and twig only."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Ilex vomitoria (gbif 5414250); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Caffeine; Theobromine. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SE GC, provisional).

### #98 Southern Wax Myrtle - *Morella cerifera*
* id `morella-cerifera`; printed name on card: "Morella Cerifera" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season autumn; uses edible, topical; water/sun/temp 4/5/4
* **Printed:** healing traits: Breath freshening; Insect repellent; Fever aid; Dysentery aid; Antibacterial; Antimicrob. | compounds: Myricetin; Quercetin; Terpenes | taste: Bay Leaf; Pungent; Spicy | aromatic: Spicy; Bay; Resinous | preparations: Seasoning; Candle Wax; Soap | usable parts: Leaf; Berry
* **Safety, editorial (not printed, unreviewed):** card caution "Use leaves sparingly; berries not food."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Morella cerifera (gbif 3168995); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Myricetin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SE GC, provisional).

### #99 Devil's Walkingstick - *Aralia spinosa*
* id `aralia-spinosa`; printed name on card: "Aralia Spinosa" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season spring; uses edible, topical; water/sun/temp 4/3/4
* **Printed:** healing traits: Toothache aid; Anti-rheumatic; Respiratory aid; Astringent | compounds: Saponins; Terpenoids; Phenolics | taste: Celery; Bitter; Asparagus | aromatic: Green; Herbal; Faint | preparations: Cooked Shoot; Infusion; Poultice | usable parts: Shoot; Stem; Leaf; Bark
* **Safety, editorial (not printed, unreviewed):** card caution "Sharp spines; berries toxic."; guide caution "Purple-black berries are toxic to humans; eat only very young spring shoots."; prep note "Berries toxic; culinary shoot preparation requires verification."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Aralia spinosa (gbif 3036972); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Terpenoids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: AP SE GC, provisional).

### #100 Canadian Serviceberry - *Amelanchier canadensis*
* id `amelanchier-canadensis`; printed name on card: "Amelanchier Canadensis" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses edible, energy; water/sun/temp 3/4/2
* **Printed:** healing traits: Deworming; Antioxidant; Digestive aid; Dietary fiber; Energy source | compounds: Castalagin; Vescalagin; Hyperoside | taste: Sweet; Fruity; Tart | aromatic: Fruity; Mild; Sweet | preparations: Fresh Fruit; Jam; Dried Fruit; Woodcraft | usable parts: Berry; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Seeds contain cyanide compounds."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Amelanchier canadensis (gbif 3023833); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Castalagin; Vescalagin; Hyperoside. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE GC, provisional).

### #101 Muscadine Grape - *Vitis rotundifolia*
* id `vitis-rotundifolia`; printed name on card: "Vitis Rotundifolia" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season autumn; uses edible, energy; water/sun/temp 3/5/4
* **Printed:** healing traits: Metabolic health; Anti-cancer; Glucose reg.; Hydration; Antioxidant-rich | compounds: Resveratrol; Ellagic acid; Cyanidin | taste: Sweet; Tart; Fruity | aromatic: Fruity; Musky; Sweet | preparations: Fresh Fruit; Juice; Jam; Stuffed Leaf | usable parts: Fruit; Leaf; Shoot; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Toxic moonseed lookalike."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Vitis rotundifolia (gbif 5372394); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Cyanidin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SE GC, provisional).

### #102 California Poppy - *Eschscholzia californica*
* id `eschscholzia-californica`; printed name on card: "Eschscholzia Californica" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses calm, tea; water/sun/temp 2/5/4
* **Printed:** healing traits: Calming; Sleep support; Anti-anxiety; Tension relief | compounds: Californidine; Protopine; Eschscholzine | taste: Bitter; Herbal; Latex | aromatic: Green; Herbal; Faint | preparations: Infusion; Tincture | usable parts: Leaf; Flower; Root
* **Safety, editorial (not printed, unreviewed):** card caution "Sedating; avoid with sedatives or in pregnancy."; guide caution "Contains mild isoquinoline alkaloids; traditional herbal use only—not a culinary plant."; prep note "California poppy contains alkaloids; herbal ingestion safety review."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Eschscholzia californica (gbif 2888380); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Californidine; Protopine; Eschscholzine. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: PC SW, provisional).

### #103 California Yerba Santa - *Eriodictyon californicum*
* id `eriodictyon-californicum`; printed name on card: "Eriodictyon Californicum" (inferred from draft; title case assumed, not read); rarity Rare (300 XP); season summer; uses lungs, tea; water/sun/temp 1/5/4
* **Printed:** healing traits: Salivary aid; Expectorant; Skin soothing; Respiratory aid | compounds: Sterubin; Eriodictyol; Homoeriodictyol | taste: Bitter; Resinous; Pungent | aromatic: Resinous; Balsamic; Pungent | preparations: Tea; Chewed Leaf; Smoking Blend | usable parts: Leaf
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Eriodictyon californicum (gbif 7629056); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Sterubin; Eriodictyol; Homoeriodictyol. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: PC, provisional).

### #104 California Spikenard - *Aralia californica*
* id `aralia-californica`; printed name on card: "Aralia Californica" (inferred from draft; title case assumed, not read); rarity Epic (500 XP); season spring; uses lungs, edible; water/sun/temp 4/3/3
* **Printed:** healing traits: Skin soothing; Respiratory aid; Breath freshening; Metabolic; Brain health; Calming | compounds: Saponins; Terpenoids; Phenolics | taste: Ginseng; Spicy; Anise | aromatic: Spicy; Musky; Herbal | preparations: Decoction; Poultice; Cooked Shoot | usable parts: Root; Shoot; Stem
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Aralia californica (gbif 3037060); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Terpenoids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: PC, provisional).

### #105 California Mugwort - *Artemisia douglasiana*
* id `artemisia-douglasiana`; printed name on card: "Artemisia Douglasiana" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses topical, wound; water/sun/temp 2/5/4
* **Printed:** healing traits: Itch relief; Skin soothing; Joint health; Anticancer; Menstrual support | compounds: Thujone; Cineole; Camphor | taste: Bitter; Aromatic; Pungent | aromatic: Herbal; Sage; Pungent | preparations: Skin Wash; Poultice; Incense | usable parts: Leaf
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid in pregnancy; may irritate skin."; guide caution "Contains thujone; avoid during pregnancy."; prep note "Thujone and pregnancy concerns; topical use can cause sensitivity."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Artemisia douglasiana (gbif 3121695); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Thujone; Cineole; Camphor. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: PC, provisional).

### #106 California Bay Laurel - *Umbellularia californica*
* id `umbellularia-californica`; printed name on card: "Umbellularia Californica" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season spring; uses edible, topical; water/sun/temp 3/3/3
* **Printed:** healing traits: Headache aid; Joint poultice; Pest repellent | compounds: Umbellulone; Cineole; Sabinene | taste: Pungent; Peppery; Sharp | aromatic: Spicy; Camphorous; Pungent | preparations: Seasoning; Roasted Nut; Ground Nut | usable parts: Leaf; Seed
* **Safety, editorial (not printed, unreviewed):** card caution "Scent may trigger headaches; use sparingly."; guide caution "Leaves contain volatile umbellulone; use sparingly as a spice (much stronger than Mediterranean bay)."; prep note "Umbellulone can irritate; culinary leaves used sparingly."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Umbellularia californica (gbif 5371727); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Umbellulone; Cineole; Sabinene. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: PC, provisional).

### #107 Oregon Grape - *Mahonia aquifolium*
* id `mahonia-aquifolium`; printed name on card: "Mahonia Aquifolium" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season autumn; uses digestive, topical; water/sun/temp 3/2/2
* **Printed:** healing traits: Skin soothing; Antimicrob.; Digestive aid | compounds: Berberine; Oxyacanthine; Jatrorrhizine | taste: Bitter; Astringent; Strong | aromatic: Earthy; Rooty; Bitter | preparations: Jam; Jelly; Dye; Bark Extract | usable parts: Berry; Root; Inner Bark
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid in pregnancy and breastfeeding."; guide caution "-"; prep note "Berberine-containing root/bark not an everyday food; interaction risks."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Mahonia aquifolium (gbif 3033865); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Berberine; Oxyacanthine; Jatrorrhizine. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: PC RM, provisional).

### #108 Cascara - *Frangula purshiana*
* id `frangula-purshiana`; printed name on card: "Frangula Purshiana" (inferred from draft; title case assumed, not read); rarity Rare (300 XP); season summer; uses digestive, tea; water/sun/temp 4/3/2
* **Printed:** healing traits: Laxative; Constipation aid; Bitter tonic; Digestive aid | compounds: Cascarosides; Emodin; Aloe-emodin | taste: Bitter; Sharp; Persistent | aromatic: Woody; Earthy; Subtle | preparations: Decoction | usable parts: Bark
* **Safety, editorial (not printed, unreviewed):** card caution "Strong laxative; fresh bark causes severe cramping."; guide caution "SAFETY REVIEW FLAG: Fresh bark causes severe vomiting and cramping. Bark MUST be aged/cured for at least 1 year (or"; prep note "DO NOT PUBLISH AS A HOME RECIPE. FDA does not recognize cascara sagrada as safe/effective OTC laxative."
* **Citations on file:** https://webprod.hc-sc.gc.ca/nhpid-bdipsn/dbImages/mono_cascara-sagrada_english.pdf; https://www.govinfo.gov/content/pkg/FR-2002-05-09/html/02-11510.htm; https://mpns.science.kew.org/mpns-portal/drugDetail?drugName=cascara+bark (3 direct references — claim matching still needed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Frangula purshiana (gbif 8286637); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Cascarosides; Aloe-emodin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: PC RM, provisional).

### #109 Salal - *Gaultheria shallon*
* id `gaultheria-shallon`; printed name on card: "Gaultheria Shallon" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses edible, wound; water/sun/temp 4/2/2
* **Printed:** healing traits: Burn soothing; Anti-inflam.; Diarrhea aid; Cough soothing | compounds: Catechin; Anthocyanins; Tannins | taste: Sweet; Earthy; Fruity | aromatic: Fruity; Sweet; Mild | preparations: Fresh Fruit; Fruit Leather; Jam; Poultice | usable parts: Berry; Leaf
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before eating."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Gaultheria shallon (gbif 2882758); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits,layout.centre_odd_healing
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Catechin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: PC, provisional).

### #110 California Figwort - *Scrophularia californica*
* id `scrophularia-californica`; printed name on card: "Scrophularia Californica" (inferred from draft; title case assumed, not read); rarity Epic (500 XP); season spring; uses topical, wound; water/sun/temp 3/3/3
* **Printed:** healing traits: Urine inducing; Skin soothing; Lymphatic aid; Digestive aid | compounds: Iridoids; Flavonoids; Phenolics | taste: Bitter; Herbal; Pungent | aromatic: Green; Herbal; Faint | preparations: Poultice; Skin Wash; Infused Oil | usable parts: Leaf; Root
* **Safety, editorial (not printed, unreviewed):** card caution "External use only."; guide caution "SAFETY REVIEW FLAG: Traditional external use only; not for internal culinary consumption."; prep note "External applications only in the supplied guide; safety unresolved."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Scrophularia californica (gbif 3170868); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: PC, provisional).

### #111 Red-Flowering Currant - *Ribes sanguineum*
* id `ribes-sanguineum`; printed name on card: "Ribes Sanguineum" (inferred from draft; title case assumed, not read); rarity Rare (300 XP); season summer; uses edible, tea; water/sun/temp 3/4/3
* **Printed:** healing traits: Antioxidant-rich; Antibacterial; Antiviral; Calming | compounds: Anthocyanins; Flavonoids; Vitamin C | taste: Tart; Sweet; Fruity | aromatic: Floral; Fruity; Subtle | preparations: Jam; Jelly; Syrup; Flower Vinegar | usable parts: Berry; Flower; Leaf
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before eating."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Ribes sanguineum (gbif 2986130); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits,layout.centre_odd_healing
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: PC, provisional).

### #112 Desert Lavender - *Condea emoryi*
* id `condea-emoryi`; printed name on card: "Condea Emoryi" (inferred from draft; title case assumed, not read); rarity Epic (500 XP); season spring; uses tea, digestive; water/sun/temp 1/5/5
* **Printed:** healing traits: Aromatic; Digestive tea; Calming aroma; Sleep aid; Cough support | compounds: Terpenoids; Flavonoids; Phenolics | taste: Earthy; Herbal; Minty | aromatic: Minty; Floral; Aromatic | preparations: Herbal Tea; Seasoning; Incense | usable parts: Leaf; Flower; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid concentrated oil."; guide caution "SAFETY REVIEW FLAG: Avoid concentrated essential oil or high-dose medicinal extracts; use lightly as an aromatic herb."; prep note "Avoid concentrated extract or essential oil; limited safety evidence."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Condea emoryi (gbif 7542255); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Terpenoids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SW, provisional).

### #113 Desert Globemallow - *Sphaeralcea ambigua*
* id `sphaeralcea-ambigua`; printed name on card: "Sphaeralcea Ambigua" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season spring; uses lungs, topical; water/sun/temp 1/5/5
* **Printed:** healing traits: Throat coating; Cough soothing; Digestive aid; Skin soothing | compounds: Mucilage; Polysaccharides; Flavonoids | taste: Bitter; Sweet; Herbal | aromatic: Green; Herbal; Subtle | preparations: Garnish; Decoction; Poultice | usable parts: Flower; Root; Leaf
* **Safety, editorial (not printed, unreviewed):** card caution "Fine hairs irritate skin and eyes."; guide caution "Stems and leaves are covered in tiny star-shaped hairs that can irritate skin and eyes; rinse or strain well."; prep note "Plant hairs can irritate skin and eyes."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Sphaeralcea ambigua (gbif 3152473); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Polysaccharides. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SW, provisional).

### #114 Jojoba - *Simmondsia chinensis*
* id `simmondsia-chinensis`; printed name on card: "Simmondsia Chinensis" (inferred from draft; title case assumed, not read); rarity Rare (300 XP); season autumn; uses topical, wound; water/sun/temp 1/5/5
* **Printed:** healing traits: Moisturizing; Conditioner; Barrier support; Emollient | compounds: Simmondsin; Wax esters; Tocopherols | taste: Waxy; Bitter; Nutty | aromatic: Nutty; Waxy; Mild | preparations: Pressed Oil; Salve; Hair Oil | usable parts: Seed
* **Safety, editorial (not printed, unreviewed):** card caution "Seeds toxic; external use only."; guide caution "Seeds contain simmondsin, which suppresses appetite and causes digestive toxicity if eaten; external/utility use only."; prep note "Jojoba seed is not edible; simmondsin toxicity."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Simmondsia chinensis (gbif 5361949); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Simmondsin; Wax esters; Tocopherols. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SW, provisional).

### #115 Engelmann Prickly Pear - *Opuntia engelmannii*
* id `opuntia-engelmannii`; printed name on card: "Opuntia Engelmannii" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses edible, energy; water/sun/temp 1/5/5
* **Printed:** healing traits: Dietary fiber; Glucose reg.; Hydration; Digestive aid | compounds: Betanin; Indicaxanthin; Pectin | taste: Mild; Sweet; Fruity | aromatic: Fruity; Fresh; Mild | preparations: Grilled Pad; Sautéed Pad; Fresh Fruit; Jelly | usable parts: Stem; Fruit; Flower
* **Safety, editorial (not printed, unreviewed):** card caution "Remove spines and glochids first."; guide caution "Carefully remove all large spines and tiny hair-like glochids before handling or eating."; prep note "Spines and glochids must be removed; species identification required."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Opuntia engelmannii (gbif 8014872); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Betanin; Indicaxanthin; Pectin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SW, provisional).

### #116 Honey Mesquite - *Prosopis glandulosa*
* id `prosopis-glandulosa`; printed name on card: "Prosopis Glandulosa" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses edible, energy; water/sun/temp 1/5/5
* **Printed:** healing traits: Sore throat aid; Energy source; Plant protein; Antimicrob.; Digestive aid; Toothache aid | compounds: Galactomannan; Quercetin; Catechin | taste: Sweet; Malty; Earthy | aromatic: Sweet; Toasty; Malty | preparations: Pod Flour; Sap Candy; Adhesive; Smoking | usable parts: Pod; Sap; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Discard moldy pods."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Prosopis glandulosa (gbif 5358457); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Galactomannan; Catechin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: GP SW, provisional).

### #117 Desert Willow - *Chilopsis linearis*
* id `chilopsis-linearis`; printed name on card: "Chilopsis Linearis" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses edible, topical; water/sun/temp 2/5/5
* **Printed:** healing traits: Skin wash; Respiratory aid; Antifungal; Cough relief | compounds: Flavonoids; Iridoids; Phenolics | taste: Bitter; Sweet; Green | aromatic: Floral; Delicate; Sweet | preparations: Garnish; Flower Tea; Skin Wash; Basketry | usable parts: Flower; Pod; Leaf; Branch
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Chilopsis linearis (gbif 5415072); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: SW, provisional).

### #118 Yerba Mansa - *Anemopsis californica*
* id `anemopsis-californica`; printed name on card: "Anemopsis Californica" (inferred from draft; title case assumed, not read); rarity Rare (300 XP); season summer; uses lungs, topical; water/sun/temp 5/4/4
* **Printed:** healing traits: Anti-catarrhal; Skin soothing; Muscle health; Expectorant; Respiratory aid | compounds: Methyleugenol; Elemicin; Thymol | taste: Peppery; Pungent; Sharp | aromatic: Spicy; Peppery; Strong | preparations: Decoction; Tincture; Foot Soak; Poultice | usable parts: Root; Rhizome; Leaf
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid long-term internal use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Anemopsis californica (gbif 3086504); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Methyleugenol; Elemicin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: PC SW, provisional).

### #119 Desert Chia - *Salvia columbariae*
* id `salvia-columbariae`; printed name on card: "Salvia Columbariae" (inferred from draft; title case assumed, not read); rarity Rare (300 XP); season spring; uses edible, energy; water/sun/temp 1/5/4
* **Printed:** healing traits: Hydration; Energy source; Eye care; Wound aid; Dietary fiber | compounds: Linolenic acid; Mucilage; Quercetin | taste: Mild; Nutty; Earthy | aromatic: Nutty; Earthy; Faint | preparations: Soaked Seed; Seed Drink; Pinole Flour | usable parts: Seed
* **Safety, editorial (not printed, unreviewed):** card caution "Soak seeds; drink plenty of water."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Salvia columbariae (gbif 2927060); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Linolenic acid. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SW PC, provisional).

### #120 Brittlebush - *Encelia farinosa*
* id `encelia-farinosa`; printed name on card: "Encelia Farinosa" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season spring; uses topical, wound; water/sun/temp 1/5/5
* **Printed:** healing traits: Skin soothing; Bloating aid; Joint health; Congestion aid | compounds: Resins; Terpenoids; Flavonoids | taste: Bitter; Resinous; Astringent | aromatic: Resinous; Balsamic; Strong | preparations: Chewing Resin; Incense; Adhesive; Salve | usable parts: Resin; Sap
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Daisy-family allergy possible."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Encelia farinosa (gbif 3118746); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Resins; Terpenoids. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SW, provisional).

### #121 Mormon Tea - *Ephedra trifurca*
* id `ephedra-trifurca`; printed name on card: "Ephedra Trifurca" (inferred from draft; title case assumed, not read); rarity Rare (300 XP); season spring; uses urinary, tea; water/sun/temp 1/5/4
* **Printed:** healing traits: Cold support; Fever aid; Respiratory aid; Focus support | compounds: Tannins; Flavonoids; Alkaloids | taste: Bitter; Herbal; Earthy | aromatic: Herbal; Woody; Faint | preparations: Infusion | usable parts: Stem; Twig
* **Safety, editorial (not printed, unreviewed):** card caution "May raise heart rate; avoid with heart conditions."; guide caution "SAFETY REVIEW FLAG: North American Ephedra species have low/trace ephedrine compared to Asian species, but carry"; prep note "DO NOT PUBLISH AS A HOME RECIPE. Ephedra genus has cardiovascular safety concerns; species-specific alkaloid level uncertain."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Ephedra trifurca (gbif 2653248); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: SW, provisional).

### #122 Rocky Mountain Beeplant - *Cleomella serrulata*
* id `cleomella-serrulata`; printed name on card: "Cleomella Serrulata" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses edible, energy; water/sun/temp 2/5/4
* **Printed:** healing traits: Seed protein; Fever aid; Digestive aid; Odor aid | compounds: Glucosinolates; Flavonoids; Protein | taste: Bitter; Strong; Pungent | aromatic: Herbal; Green; Pungent | preparations: Cooked Greens; Seed Flour; Pottery Paint | usable parts: Leaf; Shoot; Seed; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Boil greens well before eating."; guide caution "Leaves contain bitter mustard-oil glycosides; boil thoroughly before eating."; prep note "Requires thorough cooking according to guide; safety review."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Cleomella serrulata (gbif 8145885); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Protein. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: GP RM SW, provisional).

### #123 Arrowleaf Balsamroot - *Balsamorhiza sagittata*
* id `balsamorhiza-sagittata`; printed name on card: "Balsamorhiza Sagittata" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses edible, lungs; water/sun/temp 2/5/2
* **Printed:** healing traits: Respiratory aid; Expectorant; Seed energy; Immune aid | compounds: Sesquiterpenes; Inulin; Quercetin | taste: Bitter; Resinous; Earthy | aromatic: Resinous; Rooty; Earthy | preparations: Roasted Root; Cooked Shoot; Seed Flour; Nut Butter | usable parts: Root; Shoot; Stem; Seed
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Daisy-family allergy possible."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** SYNONYM Wyethia sagittata (gbif 3137220); FAIL: status SYNONYM (accepted: Wyethia sagittata)
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.compounds,back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: SYNONYM -> status SYNONYM (accepted: Wyethia sagittata)). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Sesquiterpenes. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: GP RM, provisional).

### #124 Fireweed - *Chamerion angustifolium*
* id `chamerion-angustifolium`; printed name on card: "Chamerion Angustifolium" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses edible, tea; water/sun/temp 4/5/2
* **Printed:** healing traits: Digestive aid; Urinary aid; Anti-inflam.; Ulcer aid; Prostate health | compounds: Oenothein B; Quercetin; Kaempferol; Mucilage | taste: Mild; Sweet; Grassy | aromatic: Floral; Honeyed; Fresh | preparations: Cooked Shoot; Tea; Flower Jelly; Raw Pith | usable parts: Stem; Leaf; Flower; Pith
* **Safety, editorial (not printed, unreviewed):** card caution "Large amounts may loosen stools."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** SYNONYM Chamaenerion angustifolium (gbif 3188783); FAIL: status SYNONYM (accepted: Chamaenerion angustifolium)
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.compounds,back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: SYNONYM -> status SYNONYM (accepted: Chamaenerion angustifolium)). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Oenothein B. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NF MW RM PC, provisional).

### #125 Kinnikinnick - *Arctostaphylos uva-ursi*
* id `arctostaphylos-uva-ursi`; printed name on card: "Arctostaphylos Uva-Ursi" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season autumn; uses urinary, tea; water/sun/temp 2/4/2
* **Printed:** healing traits: Mild astringent; Bladder tonic; Antiseptic; Urinary aid | compounds: Arbutin; Tannins; Gallic acid | taste: Astringent; Bland; Drying | aromatic: Earthy; Woody; Mild | preparations: Cooked Berry; Sauce; Pemmican; Infusion | usable parts: Leaf; Berry
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid in pregnancy or kidney disease; short-term only."; guide caution "Leaves are high in hydroquinone/arbutin; traditional short-term herbal use only (not for daily long-term consumption)."; prep note "Arbutin/hydroquinone risks; leaf tea not for routine use."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Arctostaphylos uva-ursi (gbif 2882580); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Arbutin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NF NE RM PC, provisional).

### #126 Swamp Rose Mallow - *Hibiscus moscheutos*
* id `hibiscus-moscheutos`; printed name on card: "Hibiscus Moscheutos" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses edible, lungs; water/sun/temp 5/5/4
* **Printed:** healing traits: Throat coating; Demulcent; Gut soothing; Emollient; Respiratory aid; Anti-inflam. | compounds: Mucilage; Cyanidin; Quercetin | taste: Mild; Bland; Earthy | aromatic: Floral; Light; Soft | preparations: Salad; Cooked Greens; Flower Tea; Infusion | usable parts: Flower; Leaf; Root
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Hibiscus moscheutos (gbif 3152596); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Cyanidin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NE AP SE GC MW, provisional).

### #127 Quaking Aspen - *Populus tremuloides*
* id `populus-tremuloides`; printed name on card: "Populus Tremuloides" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses topical, tea; water/sun/temp 3/5/1
* **Printed:** healing traits: Pain relief; Digestive aid; Fever aid; Anti-inflam.; Headache aid | compounds: Salicin; Populin; Salicortin | taste: Bitter; Astringent; Sharp | aromatic: Woody; Green; Faint | preparations: Bark Flour; Infusion; Skin Powder | usable parts: Inner Bark; Bark
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid if allergic to aspirin."; guide caution "Contains salicin (aspirin precursor); avoid if allergic to salicylates."; prep note "Salicylate sensitivity and medications require review."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Populus tremuloides (gbif 3040215); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Populin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NF MW GP RM PC, provisional).

### #128 Big Sagebrush - *Artemisia tridentata*
* id `artemisia-tridentata`; printed name on card: "Artemisia Tridentata" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses lungs, topical; water/sun/temp 1/5/3
* **Printed:** healing traits: Congestion aid; Insect repellent; Antimicrob.; Antifungal; Respiratory aid | compounds: Camphor; Thujone; Cineole | taste: Bitter; Resinous; Pungent | aromatic: Sage; Camphorous; Strong | preparations: Incense; Repellent; Cordage; Tinder | usable parts: Leaf; Bark
* **Safety, editorial (not printed, unreviewed):** card caution "External use only; contains thujone."; guide caution "Contains camphor and thujone; not a culinary sage—use only in small traditional infusions or externally."; prep note "Thujone/camphor; internal use not approved."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Artemisia tridentata (gbif 9396703); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Camphor; Thujone; Cineole. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: GP RM SW, provisional).

### #129 Canada Buffaloberry - *Shepherdia canadensis*
* id `shepherdia-canadensis`; printed name on card: "Shepherdia Canadensis" (inferred from draft; title case assumed, not read); rarity Rare (300 XP); season summer; uses edible, energy; water/sun/temp 2/4/2
* **Printed:** healing traits: Wound care; Antioxidant-rich; Cathartic; Digestive aid; Blood pressure aid | compounds: Saponins; Flavonoids; Phenolics | taste: Tart; Bitter; Sharp | aromatic: Fruity; Tart; Mild | preparations: Berry Dessert; Jelly; Sauce | usable parts: Berry; Stem; Leaf; Bark
* **Safety, editorial (not printed, unreviewed):** card caution "Eat in moderation; may upset stomach."; guide caution "Berries contain saponins that create foam when whipped; eat in moderate amounts as excess saponins irritate the stomach."; prep note "Saponins may cause GI upset."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Shepherdia canadensis (gbif 5372427); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits,back.usableParts
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: NF MW GP RM, provisional).

### #130 American Licorice - *Glycyrrhiza lepidota*
* id `glycyrrhiza-lepidota`; printed name on card: "Glycyrrhiza Lepidota" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses lungs, digestive; water/sun/temp 3/5/3
* **Printed:** healing traits: Throat soothing; Cough aid; Digestive aid; Oral health | compounds: Glycyrrhizin; Liquiritin; Isoliquiritin | taste: Sweet; Licorice; Lingering | aromatic: Sweet; Rooty; Earthy | preparations: Chewed Root; Roasted Root; Infusion | usable parts: Root; Rhizome
* **Safety, editorial (not printed, unreviewed):** card caution "May raise blood pressure; avoid long-term use."; guide caution "Contains glycyrrhizin; excessive long-term intake can raise blood pressure and lower potassium."; prep note "Glycyrrhizin can affect blood pressure and potassium."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Glycyrrhiza lepidota (gbif 2965778); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Glycyrrhizin; Liquiritin; Isoliquiritin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: MW GP RM SW, provisional).

### #131 Curlycup Gumweed - *Grindelia squarrosa*
* id `grindelia-squarrosa`; printed name on card: "Grindelia Squarrosa" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses lungs, topical; water/sun/temp 2/5/3
* **Printed:** healing traits: Cough aid; Poison ivy care; Skin soothing; Respiratory soothing | compounds: Grindelic acid; Quercetin; Resins | taste: Bitter; Resinous; Sharp | aromatic: Resinous; Balsamic; Herbal | preparations: Infusion; Tincture; Skin Wash | usable parts: Flower; Leaf; Sap
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Daisy-family allergy possible."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Grindelia squarrosa (gbif 3146219); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits,back.usableParts
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Grindelic acid; Resins. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: GP RM SW, provisional).

### #132 Leadplant - *Amorpha canescens*
* id `amorpha-canescens`; printed name on card: "Amorpha Canescens" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses topical, wound; water/sun/temp 2/5/3
* **Printed:** healing traits: Eczema aid; Wound aid; Anti-parasitic; Anti-rheumatic | compounds: Flavonoids; Tannins; Phenolics | taste: Sweet; Earthy; Floral | aromatic: Floral; Honeyed; Mild | preparations: Tea; Root Decoction; Wash | usable parts: Leaf; Root
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Amorpha canescens (gbif 5357388); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: GP, provisional).

### #133 Purple Prairie Clover - *Dalea purpurea*
* id `dalea-purpurea`; printed name on card: "Dalea Purpurea" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses digestive, tea; water/sun/temp 2/5/3
* **Printed:** healing traits: Digestive aid; Heart health; Circulatory support; Respiratory aid | compounds: Flavonoids; Tannins; Phenolics | taste: Mild; Floral; Sweet | aromatic: Floral; Sweet; Mild | preparations: Tea; Chewed Root; Decoction | usable parts: Leaf; Flower; Root
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before use."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Dalea purpurea (gbif 5353342); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Habitat class (one of five) with a source; native/introduced; regions (draft: GP, provisional).

### #134 Narrowleaf Purple Coneflower - *Echinacea angustifolia*
* id `echinacea-angustifolia`; printed name on card: "Echinacea Angustifolia" (inferred from draft; title case assumed, not read); rarity Rare (300 XP); season summer; uses immune, lungs; water/sun/temp 2/5/3
* **Printed:** healing traits: Oral numbing; Immune aid; Cold support; Pain relief; Salivary aid | compounds: Echinacoside; Cichoric acid; Alkamides | taste: Bitter; Tingling; Pungent | aromatic: Earthy; Rooty; Pungent | preparations: Root Tincture; Root Decoction; Leaf Tea | usable parts: Root; Leaf; Flower
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Daisy-family allergy possible."; guide caution "-"
* **Citations on file:** https://pubmed.ncbi.nlm.nih.gov/11428661/; https://pubmed.ncbi.nlm.nih.gov/40591880/; https://pubmed.ncbi.nlm.nih.gov/12484708/ (3 direct references — claim matching still needed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Echinacea angustifolia (gbif 3150933); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Echinacoside; Cichoric acid; Alkamides. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: GP RM, provisional).

### #135 Fringed Sagewort - *Artemisia frigida*
* id `artemisia-frigida`; printed name on card: "Artemisia Frigida" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season summer; uses digestive, tea; water/sun/temp 2/5/2
* **Printed:** healing traits: Digestive aid; Cold support; Bitter tonic; Fever aid; Menstrual support | compounds: Terpenoids; Flavonoids; Thujone | taste: Bitter; Aromatic; Herbal | aromatic: Sage; Herbal; Aromatic | preparations: Seasoning; Incense; Infusion | usable parts: Leaf; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "Avoid in pregnancy; contains thujone."; guide caution "Contains thujone; use only sparingly for culinary seasoning and avoid during pregnancy."; prep note "Thujone and pregnancy precautions."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Artemisia frigida (gbif 3121436); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Terpenoids; Thujone. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: GP RM, provisional).

### #136 Saw Palmetto - *Serenoa repens*
* id `serenoa-repens`; printed name on card: "Serenoa Repens" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season autumn; uses urinary, edible; water/sun/temp 3/5/5
* **Printed:** healing traits: Urinary aid; Hair health; Anti-inflam. | compounds: Lauric acid; Oleic acid; Beta-sitosterol | taste: Soapy; Rancid; Peppery | aromatic: Earthy; Nutty; Musky | preparations: Berry Extract; Dried Berry; Palm Heart; Basketry | usable parts: Berry; Shoot; Leaf
* **Safety, editorial (not printed, unreviewed):** card caution "Cutting the bud kills the stem."; guide caution "-"; prep note "Harvesting terminal bud kills that stem; ecological caution."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Serenoa repens (gbif 2735055); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Lauric acid; Oleic acid; Beta-sitosterol. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SE GC, provisional).

### #137 Spanish Needles - *Bidens alba*
* id `bidens-alba`; printed name on card: "Bidens Alba" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season summer; uses edible, tea; water/sun/temp 3/5/5
* **Printed:** healing traits: Wound aid; Oral health; Antimicrob.; Antibacterial | compounds: Okanin; Luteolin; Quercetin | taste: Mild; Bitter; Grassy | aromatic: Green; Grassy; Mild | preparations: Salad; Cooked Greens; Flower Tea; Garnish | usable parts: Leaf; Shoot; Stem; Flower
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Daisy-family allergy possible."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Bidens alba (gbif 5391861); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Okanin; Luteolin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SE GC, provisional).

### #138 Water Hyssop (Brahmi) - *Bacopa monnieri*
* id `bacopa-monnieri`; printed name on card: "Bacopa Monnieri" (inferred from draft; title case assumed, not read); rarity Epic (500 XP); season summer; uses calm, tea; water/sun/temp 5/5/5
* **Printed:** healing traits: Memory aid; Focus support; Cognitive aid; Calming; Digestive aid | compounds: Bacoside A; Bacopasides; Jujubogenin | taste: Bitter; Sharp; Strong | aromatic: Green; Herbal; Faint | preparations: Cooked Greens; Herbal Tonic; Tincture | usable parts: Leaf; Stem
* **Safety, editorial (not printed, unreviewed):** card caution "May upset stomach; check medication interactions."; guide caution "SAFETY REVIEW FLAG: Concentrated extracts are used medicinally; consult a professional before high-dose use."; prep note "Concentrated Bacopa preparations require interaction/safety review."
* **Citations on file:** https://pubmed.ncbi.nlm.nih.gov/22747190/; https://pubmed.ncbi.nlm.nih.gov/18611150/; https://pubmed.ncbi.nlm.nih.gov/24252493/ (3 direct references — claim matching still needed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Bacopa monnieri (gbif 3171169); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Bacoside A; Bacopasides; Jujubogenin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: GC, provisional).

### #139 Saw Greenbrier - *Smilax bona-nox*
* id `smilax-bona-nox`; printed name on card: "Smilax Bona-Nox" (inferred from draft; title case assumed, not read); rarity Common (100 XP); season spring; uses edible, energy; water/sun/temp 4/3/4
* **Printed:** healing traits: Antioxidant; Urinary aid; Mineral source; Metabolic health | compounds: Diosgenin; Saponins; Starch | taste: Mild; Earthy; Grassy | aromatic: Green; Earthy; Subtle | preparations: Raw Shoot; Cooked Shoot; Root Flour; Thickener | usable parts: Shoot; Stem; Leaf; Rhizome
* **Safety, editorial (not printed, unreviewed):** card caution "Sharp thorns; identify positively."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Smilax bona-nox (gbif 5295574); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Diosgenin; Starch. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: SE GC, provisional).

### #140 Bog Labrador Tea - *Rhododendron groenlandicum*
* id `rhododendron-groenlandicum`; printed name on card: "Rhododendron Groenlandicum" (inferred from draft; title case assumed, not read); rarity Rare (300 XP); season summer; uses lungs, tea; water/sun/temp 5/3/1
* **Printed:** healing traits: Cough soothing; Antioxidant; Respiratory aid; Kidney health | compounds: Sabinene; Germacrene D; Ledol | taste: Bitter; Herbal; Resinous | aromatic: Resinous; Herbal; Pungent | preparations: Infusion; Flower Tea; Twig Tea | usable parts: Leaf; Flower; Twig
* **Safety, editorial (not printed, unreviewed):** card caution "Toxic if strong; brief steep only."; guide caution "SAFETY REVIEW FLAG: Leaves contain toxic ledol. Steep briefly in hot water rather than boiling long, and consume only in"; prep note "Labrador tea can contain toxic compounds; do not present tea as unqualified safe."
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Rhododendron groenlandicum (gbif 2882984); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? Verify or refute the editorial caution below. (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Sabinene; Germacrene D; Ledol. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NF NE MW, provisional).

### #141 Lingonberry - *Vaccinium vitis-idaea*
* id `vaccinium-vitis-idaea`; printed name on card: "Vaccinium Vitis-Idaea" (inferred from draft; title case assumed, not read); rarity Uncommon (175 XP); season autumn; uses urinary, edible; water/sun/temp 3/3/1
* **Printed:** healing traits: Oral health; Urinary aid; Antioxidant; Glucose reg.; Metabolic health; Prebiotic | compounds: Arbutin; Procyanidins; Cyanidin | taste: Tart; Bitter; Sharp | aromatic: Fruity; Tart; Subtle | preparations: Jam; Sauce; Juice; Infusion | usable parts: Berry; Leaf
* **Safety, editorial (not printed, unreviewed, generic placeholder):** card caution "Identify positively before eating."; guide caution "-"
* **Citations on file:** none (3 research search link(s) — direct medicinal sources not yet confirmed; claim matching still needed)
* **Taxonomy gate:** ACCEPTED Vaccinium vitis-idaea (gbif 2882835); PASS
* **Missing / disputed:** identification, look-alikes, habitat text, habitat class, tall preview, sprite, direct citations; regions provisional; owner text edits: back.healingTraits
* **Research questions:** (1) Taxonomy: confirm accepted name/status (GBIF: ACCEPTED). (2) Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them? (3) Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions? (draft caution is a generic placeholder) (4) For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it. (5) Compounds not in compounds.ts: Arbutin; Procyanidins; Cyanidin. Documented in this species? (6) Habitat class (one of five) with a source; native/introduced; regions (draft: NF NE MW, provisional).
