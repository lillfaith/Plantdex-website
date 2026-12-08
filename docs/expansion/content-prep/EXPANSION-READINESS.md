# Expansion readiness, cards #57-141 (85 cards)

Status: **all 85 are release-blocked pending qualified human botanical and medicinal-safety review.** Research validation passing is not review. Nothing here is activated, assigned to a collection, counted in any total, or human-verified. Branch `content/expansion-85`; staging only, no app code changed.

## What was done
1. **Research imported** under `research/`: 17 batches, notes, tracker, safety review, status, `VALIDATION-RESULTS.md`. `validate_research.py` passes 17/17 (85 records, 0 errors); #57-141 all present, no duplicates, no identity conflicts against staged records, inventory and tracker (number, id, printed scientific and common name). 372 source candidates, 903 claim and 256 compound assessments. Files are unmodified copies.
2. **Printed layer untouched.** No printed trait, compound, part, preparation, name, taste, aroma, encounter rate, stats, icon or art was edited. Editorial cautions are not printed on any of the 85 and are never mapped to `herb.warning`.
3. **Profiles staged** (`profiles/`): seven strict layers per card (printed, supplemental research, traditional use, evidence classification, editorial caution, taxonomy, unresolved). Mapping and rules in `profiles/PROFILE-MAPPING.md`. Nothing upgraded: only TRADITIONAL_USE_ONLY maps to `traditional` and PRECLINICAL to `laboratory`; every other status maps to no standing; `clinical` is never produced; no evidence band assigned.
4. **Assets inventoried** (`assets-inventory-85.csv`, `MISSING-ASSETS.md`); nothing generated.
5. **Integration assessed** (`EXPANSION-INTEGRATION-PLAN.md`) and **taxonomy documented** (`TAXONOMY-NOTES.md`; #57, #123, #124 preserved as instructed; five synonym cases).

## Readiness by class (per-card detail in `expansion-readiness-85.csv`)
| Class | Meaning | Cards |
|---|---|---|
| TAXONOMY-HOLD | printed name differs from at least one authority; owner ruling needed | 5 (#107, #116, #123, #124, #126) |
| CONTENT-GAPS | profile staged but lacks a species-specific caution, look-alikes, identification or habitat | 46 |
| CONTENT-STAGED | profile staged with no structural content gap; still needs review | 34 |
| Releasable | none | 0 |

Other axes: printed completeness COMPLETE 81, COMPLETE with conflicts 2, UNFINISHED 2 (#123, #124, taxonomy). Assets: 5 CONFLICT (sprite approval, #57-61), 80 INCOMPLETE (every one lacks garden sprites; 6 also lack a main cutout); 62 cards' art approval is not recorded. Safety review queue: Priority 1 (material hazards or misleading printed claims) 57 cards, Priority 2 51, Priority 3 41 (overlapping). GBIF: 83 accepted, 2 synonyms.

## Top release blockers
1. Qualified botanical and clinical review of all 85 (57 are Priority 1: pyrrolizidine alkaloids, cyanogenic parts, hemlock look-alikes, pregnancy contraindications, oxalate and others), including rulings on printed healing traits that read as health claims.
2. Owner decision on how the cards enter the app (digital-only, printed-deck expansion, or limited profile), and a declared collection id; the XP ladder and achievements are affected under the printed-deck model.
3. 80 garden sprites unauthored; 5 more in conflict. Derived images (800/400/112, sprite crop) unbuilt for all 85.
4. 372 source candidates, none verified; 365 claims NOT_FOUND (not proof of absence, not clearance); 25 cards with no species-specific caution; 41 with no sourced look-alike.
5. Taxonomy rulings (5 synonym cases; 14 names whose POWO status was not independently checked) and habitat/region sign-off (ranges are provisional).
6. Missing inputs: Usable Parts Guide PDF, art licence records, 6 main cutouts.

## Decisions that are the owner's, not made here
Model A/B/C; collection id; scanner behaviour for the five synonym cases; whether research cautions replace or accompany any printed wording; XP/ladder treatment; release order.
