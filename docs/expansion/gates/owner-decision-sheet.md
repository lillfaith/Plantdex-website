# Owner decision sheet: limited-profile tier (cards #57-141)

Status: PROPOSAL. Nothing here is implemented; the render mode waits on your approval of this tier. Companion files: `habitat-proposals.csv`, `scripts/expansion/gbif_gates.py`, `.github/workflows/expansion-gbif-gates.yml` (not dispatched).

## 1. Decision: approve a "limited profile" card tier?
A digital-only card that shows identity and place, and withholds everything that reads as plant-use advice. It pays 0 XP, has no mastery track or knowledge check, and is not a deck card (same precedent as Field Cards). Approve / reject / amend: ____

## 2. Fields that render (and only these)
Common name, scientific name (rank species), licensed artwork, one habitat class (existing five: woodland, meadow, wetland, wayside, garden), owner-confirmed regional distribution, rarity and season only if owner-confirmed, the SafetyNotice. A line states "Full profile pending review."

## 3. Fields disabled, not reworded
Healing traits, compounds and structures, preparations, usable parts, taste and aroma, identification features, lookalikes, card-back caution-as-advice, usage stats. Each shows "Not shown for this card" or is absent. A test must prove no disabled field can render.

## 4. Importer gate (card is imported only when ALL hold)
- T: GBIF `EXACT`, `SPECIES`, `ACCEPTED` for the printed binomial (run `expansion-gbif-gates`; a synonym fails: watch #98, #100, #101, #107, #122).
- A: main image present, sha256 equals `provenance.json` or `assets.json`, and an owner licence record exists (none exist today). #97-101 and #129 have no image and stay out.
- H: one owner-approved habitat class (none today; see CSV, 1 of 85 has a source-backed proposal).
- R: owner-confirmed ecoregions (all 85 are "provisional" today).
- Per-card gate record JSON is the evidence; the importer refuses ungated cards.
Quest use is separate: GBIF Georgia rule (>=5 specimens or >=100 observations); zero records means `insufficient`, never `unlikely`.

## 5. Owner inputs needed
Tier yes/no; licence statement per image batch; habitat class for each card (sign off or replace the proposals); range confirmation; rulings on the `W` names after the GBIF run. Expected ceiling: 79 minus T failures.
