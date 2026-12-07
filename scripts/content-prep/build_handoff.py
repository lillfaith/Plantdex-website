#!/usr/bin/env python3
"""Builds research-handoff/{RESEARCH-BRIEF.md,inventory-85.csv}. Usage: build_handoff.py REPO SRC
SRC holds inventory.csv, gaps.csv, gbif.csv, hab.csv (from coord/expansion-gates audit). Read-only over inputs; invents no botany."""
import csv, json, sys, os
REPO, SRC = sys.argv[1:3]; HO = f'{REPO}/docs/expansion/content-prep/research-handoff'
rd = lambda n: {int(r['card_number']): r for r in csv.DictReader(open(f'{SRC}/{n}.csv'))}
inv, gaps, gbif, hab = rd('inventory'), rd('gaps'), rd('gbif'), rd('hab')
drafts = {c['herb']['cardNumber']: c for c in json.load(open(f'{HO}/drafts/draft-records-85.json'))['cards']}
import glob
b1 = {}
for _f in sorted(glob.glob(f'{REPO}/docs/expansion/content-prep/records/batch-*.json')):
    for _c in json.load(open(_f))['cards']: b1[_c['record']['cardNumber']] = _c
deck = json.load(open(f'{REPO}/src/data/herbs.json')); src = json.load(open(f'{REPO}/src/data/sources.json'))['sources']
gl = json.load(open(f'{REPO}/src/data/glossary.json'))['terms']
PILOT = {57: 'eupatorium-perfoliatum', 60: 'rudbeckia-hirta', 67: 'rumex-crispus', 68: 'plantago-lanceolata', 80: 'trifolium-repens'}
P, M, D = 'PRESENT', 'MISSING', 'DISPUTED'
rows = []
for n in range(57, 142):
    h, c, r, g, gp, hb = drafts[n]['herb'], drafts[n]['carried_from_the_record'], inv[n], gbif[n], gaps[n], hab[n]
    b = h['back']; s = h['stats']; generic = r['caution_is_generic'] == 'yes'
    nt = gp['compounds_not_in_table']
    f = {
     'taxonomy_gbif': (f"{g['accepted_name']} gbif:{g['gbif_id']}", P if g['t_pass'] == 'yes' else D),
     'rarity_xp': (f"{h['rarity']} {h['xp']}", P), 'season': (h['season'], P), 'uses': ('|'.join(h['uses']), P),
     'stats_w_s_t': (f"{s['water']}/{s['sun']}/{s['temperature']}", P),
     'healing_traits': ('; '.join(b['healingTraits']), P), 'compounds': ('; '.join(b['compounds']), P), 'taste': ('; '.join(b['taste']), P),
     'aromatic': ('; '.join(b['aromatic']), P), 'preparations': ('; '.join(b['preparations']), P), 'usable_parts': ('; '.join(b['usableParts']), P),
     'printed_warning_on_card': ('none seen on #57-61 art; others unchecked', M),
     'editorial_caution': (c.get('cardSafetyWarning', ''), M if generic else P),
     'guide_caution': (c.get('guideCaution', ''), P if c.get('guideCaution') else M),
     'direct_citations': (f"{r['real_citations_n']} direct; {r['search_links_n']} search links", P if int(r['real_citations_n'] or 0) else M),
     'compounds_in_glossary_table': (f"missing: {nt}" if nt else 'all resolve', M if nt else P),
     'identification': ('', M), 'lookalikes': ('', M), 'habitat_text': ('', M),
     'habitat_class': (hb['proposed_primary'] or '', P if hb['proposed_primary'] else M),
     'regions_provisional': (' '.join(c.get('regions', [])), D),
     'art_front_back': ('present', P), 'main_cutout': (r['main_image_status'], P if r['main_image_status'] != 'MISSING' else M),
     'tall_preview': (r['tall_preview_status'], P if r['tall_preview_status'] != 'MISSING' else M),
     'garden_sprite': (r['sprite_three_stages'] or 'no', P if r['sprite_three_stages'] == 'yes' else M),
    }
    row = dict(card=n, id=h['id'], common_name=h['commonName'], scientific_name=h['scientificName'], printed_transcription_verified='yes' if n in b1 else 'no (draft JSON only)', pilot_research_exists='yes' if n in PILOT else 'no')
    for k, (v, st) in f.items(): row[k] = v; row[k + '__status'] = st
    rows.append(row)
with open(f'{HO}/inventory-85.csv', 'w', newline='') as fh:
    w = csv.DictWriter(fh, list(rows[0])); w.writeheader(); w.writerows(rows)

def cl(x): return '; '.join(x)
S = []; A = S.append
A('''# Plantdex expansion cards #57-141: botanical research brief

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
''' + json.dumps(deck['herbs'][0], indent=1, ensure_ascii=False) + '''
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
''' + json.dumps({k: b1[57][k] for k in ('record', 'printed', 'assets', 'contentPrepStatus', 'releaseBlockers')}, indent=1, ensure_ascii=False) + '''
```
`printed` is what the art literally shows; `record` is what would enter the herb schema. #57-61 were transcribed by eye from the PNGs and match the draft JSON exactly. #62-141 (batches 02-17, `drafts/batch-NN.json`) were verified by comparing the draft values against the art by eye, with pip counts machine-checked; 83 of 85 are COMPLETE, #123 and #124 are UNFINISHED because their printed scientific names conflict with the GBIF backbone (transcribed as printed). `drafts/draft-records-85.json` is the unverified draft source.

## 4. Glossary and icon definitions

**Icons (verbatim from the Icon Cheat Sheet, card 46; `USE_LABELS` in `build_deck.py`).** Use icons (two per card, beside the scientific name): ''' + ', '.join(f"`{k}` = {v}" for k, v in deck['useLabels'].items()) + '''. Seen on the fronts so far: immune = shield with cross, tea = cup, urinary = kidneys, topical = open hand, wound = bandage, digestive = stomach. Season icons: spring = flower, summer = wavy heat lines; the legend lists ''' + ', '.join(deck['seasonLabels'].values()) + '''. Stat rows: droplets = water (1-5), suns = sun (1-5), thermometers = temperature (1-5). Encounter rate: Common / Uncommon / Rare / Epic, printed at the foot of the front.

**Printed disclaimer (card 47), shown on every herb page:** ''' + deck['disclaimer']['main'] + '''

**Glossary (`src/data/glossary.json`, 14 terms; general definitions of what words mean, never what a plant does):** ''' + '; '.join(f"{t['id']} ({'on cards' if t.get('appearsOnCards') else 'general'})" for t in gl) + '''. Full text in `reference/glossary.json`. If a printed term needs a glossary entry (e.g. Decoction is there; Sachet, Gargle, Seasoning are not), list it under `openQuestions`; do not write definitions that imply treatment.

Compounds: `src/lib/compounds.ts` is hand-curated per compound name. 96 of the 130 distinct draft compound names are absent from it. For each printed compound tell us (`compoundsCheck`) whether it is documented **in this species**, only in the genus/family, preclinical only, or not found.

## 5. Source registration and citation format

`src/data/sources.json` is a hand-maintained registry. **Only entries with `"verified": true` ever render**; a source is verified when a human opened it and confirmed it supports the claim attached. Entry shape (real example): `{"id": "pmc-11434673", "kind": "journal", "title": "Comprehensive review of Taraxaci Herba", "organization": "PubMed Central", "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11434673/", "verified": true}`. The registry holds ''' + str(len(src)) + ''' entries. Cards cite sources via `src/lib/card-sources.ts` (three per printed card, each opened against what the card prints) and `FieldNotes.sourceIds` / `habitatSourceIds`. Citable sections: identification, habitat, facts, growing, traditionalUse, preparations, cautions.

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

Legend: **printed** = on the card art (healing traits, compounds, taste, aromatic, preparations, usable parts are printed; transcription compared with the art by eye for all 85). **editorial** = site/owner-supplied draft text that is NOT printed on the card and is unreviewed. Art: `art/NNN_slug_front.jpg` / `_back.jpg` (downscaled to 600px wide JPEG from the 800px PNGs).
''')
for n in range(57, 142):
    h, c, r, g, gp, hb = drafts[n]['herb'], drafts[n]['carried_from_the_record'], inv[n], gbif[n], gaps[n], hab[n]; b = h['back']
    links = r['citation_urls'].split() if r['citation_urls'] else []
    miss = [k for k, v in (('identification', 1), ('look-alikes', 1), ('habitat text', 1), ('habitat class', not hb['proposed_primary']), ('tall preview', r['tall_preview_status'] == 'MISSING'), ('sprite', r['sprite_three_stages'] != 'yes'), ('direct citations', not int(r['real_citations_n'] or 0))) if v]
    qs = ['Taxonomy: confirm accepted name/status (GBIF: %s%s).' % (g['status'], '' if g['t_pass'] == 'yes' else ' -> ' + g['t_reason'])]
    qs.append('Look-alikes: which species could this be mistaken for, which are toxic, and what discriminating character separates them?')
    qs.append('Hazards: documented species-specific toxicity, pregnancy, allergy, interaction or preparation cautions?' + (' (draft caution is a generic placeholder)' if r['caution_is_generic'] == 'yes' else ' Verify or refute the editorial caution below.'))
    qs.append('For each printed healing trait, usable part and preparation: SUPPORTED / TRADITIONAL_USE_ONLY / PRECLINICAL / UNSUPPORTED / NOT_FOUND, with the source that says it.')
    if gp['compounds_not_in_table']: qs.append('Compounds not in compounds.ts: %s. Documented in this species?' % gp['compounds_not_in_table'])
    qs.append('Habitat class (one of five) with a source; native/introduced; regions (draft: %s, provisional).' % ' '.join(c.get('regions', [])))
    pil = f"; prior pilot research: `reference/prior-pilot/{PILOT[n]}.md`" if n in PILOT else ''
    A(f"""### #{n} {h['commonName']} - *{h['scientificName']}*
* id `{h['id']}`; printed name on card: "{h['scientificName'].title()}"{' (card art compared by eye)' if n in b1 else ''}; rarity {h['rarity']} ({h['xp']} XP); season {h['season']}; uses {', '.join(h['uses'])}; water/sun/temp {h['stats']['water']}/{h['stats']['sun']}/{h['stats']['temperature']}
* **Printed:** healing traits: {cl(b['healingTraits'])} | compounds: {cl(b['compounds'])} | taste: {cl(b['taste'])} | aromatic: {cl(b['aromatic'])} | preparations: {cl(b['preparations'])} | usable parts: {cl(b['usableParts'])}
* **Safety, editorial (not printed, unreviewed{', generic placeholder' if r['caution_is_generic'] == 'yes' else ''}):** card caution "{c.get('cardSafetyWarning', '')}"; guide caution "{c.get('guideCaution') or '-'}"{('; prep note "' + r['prep_safety_review'] + '"') if r['prep_safety_review'] else ''}
* **Citations on file:** {'; '.join(links) if links else 'none'} ({r['research_links_verification']}; claim matching still needed){pil}
* **Taxonomy gate:** {g['status']} {g['accepted_name']} (gbif {g['gbif_id']}); {'PASS' if g['t_pass'] == 'yes' else 'FAIL: ' + g['t_reason']}
* **Missing / disputed:** {', '.join(miss)}; regions provisional{('; owner text edits: ' + r['owner_text_edits']) if r['owner_text_edits'] else ''}
* **Research questions:** {' '.join(f'({i+1}) {q}' for i, q in enumerate(qs))}
""")
open(f'{HO}/RESEARCH-BRIEF.md', 'w').write('\n'.join(S))
print(len(rows), os.path.getsize(f'{HO}/RESEARCH-BRIEF.md'))
