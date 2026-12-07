# Limited collectible profile: eligibility of cards #57-141

Read-only analysis. No code, deploy, TEST or production change. Source: `docs/expansion/audit/inventory.csv` and `draft-85-gaps.csv` (audit of `origin/claude/plantdex-v0-3-supabase-verify-iic8pz`, head 26e9dea). A **limited profile** shows taxonomy, licensed artwork, habitat and regional distribution. Healing traits, compounds, preparations, usable parts, taste and cautions-as-advice are **disabled, not reworded**; the SafetyNotice stays. Nothing here bypasses the review: every card is `NEEDS REVIEW` and `BLOCKED` in the audit.

## Gates (all four required)
- **T Taxonomy:** binomial resolves to an ACCEPTED species in the GBIF backbone (`/v1/species/match`, matchType EXACT, rank SPECIES, status ACCEPTED). Synonym, fuzzy, higher-rank or unmatched fails.
- **A Art + licence:** a main image on disk, its sha256 matches `provenance.json` (or `assets.json` for #57-61), AND an owner licence record (own work, generated, or a photo licence) exists. `Y*` = file and hash ok, licence record absent.
- **H Habitat:** one owner-approved habitat class from the existing five (`habitat.ts`). The draft carries none (`habitat_status` MISSING 85/85).
- **R Regional distribution:** draft ecoregions owner-confirmed. All 85 say "Provisional ecology-based; confirm range before quest release". Separately, **GA** (quest use only, not a profile gate): GBIF Georgia rule from `scripts/ga_occurrence.py`, 5 or more specimens or 100 or more observations. Column `GA` = draft ecoregions include SE, AP or GC (`c` = candidate pre-screen only, NOT the rule).

## Measured limits
- **GBIF is unreachable from this sandbox** (`CONNECT tunnel failed, 403`, same as `ga_occurrence.py` documents). So T is `?` for all 85, not pass or fail. `W` = my offline reading that the name is a likely synonym or a contested name (Morella cerifera, Amelanchier canadensis, Vitis rotundifolia, Mahonia aquifolium, Cleomella serrulata); unverified, owner or GBIF rules.
- **Method to finish:** extend `ga_occurrence.py` with `--ids` over the 85 (it already calls `/species/match` and counts specimens and observations by `gadmGid`), run in the existing GitHub Actions workflow, about 340 requests, a few minutes. Same `confirmed` rule, `insufficient` is never `unlikely`.
- **Art:** 79 of 85 have a main image with verified hashes (63 with 4 files, others fewer; 5 via assets.json). 6 have none (#97-101, #129). 10 cards (#57-61 approved, #67-71 present) carry `assets/main.png` but no assembled card base; 75 have an assembled base. 25 images are generated or AI-reconstructed (`main_generated_cutout`, `main_ai_reconstruction`). Photograph licence manifests are not in the repo for any batch, so no licence record exists for any card.

## Counts
| Scenario | Eligible |
|---|---|
| Now | **0** (no licence record, no habitat, ranges provisional, taxonomy unrun) |
| Owner adds licence and hash records only | **0**: art passes for 79, but H and R still fail for all 85 |
| Plus GBIF taxonomy run (mechanical) | still 0 until H and R are owner-approved; T-clean ceiling about 74 to 79 pending the 5 `W` rulings |
| All four gates done | ceiling **79 minus T failures** (the 6 imageless cards stay out) |

**Georgia quest coverage.** Before: 31 confirmed of 36 binomial deck species, 12-species launch board (`docs/georgia-occurrence.md`). After: not computable without GBIF. Upper bound from the pre-screen: **47** of 85 have a draft SE/AP/GC range, **42** with an image (candidates only; the draft's ranges are ecology guesses and the 5 `W` and #97-101 imageless cards drop out). Habitat-class split is impossible: no draft habitat exists. Nothing enters the quest board before the GBIF rule is run and the owner confirms.

## Engineering estimate (about 5 to 6 days, one lane, plus owner inputs)
- Limited render mode (`profile-sections.ts` gate plus `ProfileTabs`, "not shown for this card" placeholders, SafetyNotice kept, tests that disabled fields never render): 1.5 to 2 days.
- Importer gate (per-card gate record JSON: licence, hash, taxon, habitat, range; importer refuses ungated cards; catalogue and DB id list, edge sync): 2 days.
- GBIF script extension and workflow run: 0.5 day.
- Tests, contrast and E2E, scanner and shelf impact: 1 day.
Owner inputs not estimable: licence statements, habitat class for each card, range confirmation, rulings on the 5 `W` names.

## Per-card table
T taxonomy (`?` unrun, `W` watch), A art+licence, H habitat, GA pre-screen, E eligible.

| # | Card | T | A | H | GA | E | First missing gate |
|---|---|---|---|---|---|---|---|
| 57 | Boneset | ? | Y* | N | c | N | art licence |
| 58 | Hollow Joe-Pye Weed | ? | Y* | N | c | N | art licence |
| 59 | New Jersey Tea | ? | Y* | N | c | N | art licence |
| 60 | Black-Eyed Susan | ? | Y* | N | c | N | art licence |
| 61 | Narrowleaf Mountain Mint | ? | Y* | N | c | N | art licence |
| 62 | California Buckwheat | ? | Y* | N | - | N | art licence |
| 63 | Wild Quinine | ? | Y* | N | c | N | art licence |
| 64 | Sweet Everlasting | ? | Y* | N | c | N | art licence |
| 65 | American Lotus | ? | Y* | N | c | N | art licence |
| 66 | Annual Fleabane | ? | Y* | N | c | N | art licence |
| 67 | Curly Dock | ? | Y* | N | c | N | art licence |
| 68 | Narrowleaf Plantain | ? | Y* | N | c | N | art licence |
| 69 | Common Mugwort | ? | Y* | N | c | N | art licence |
| 70 | Motherwort | ? | Y* | N | c | N | art licence |
| 71 | New York Ironweed | ? | Y* | N | c | N | art licence |
| 72 | Anise Hyssop | ? | Y* | N | - | N | art licence |
| 73 | Virginia Spring Beauty | ? | Y* | N | c | N | art licence |
| 74 | Smooth Solomon's Seal | ? | Y* | N | c | N | art licence |
| 75 | Partridgeberry | ? | Y* | N | c | N | art licence |
| 76 | American Groundnut | ? | Y* | N | c | N | art licence |
| 77 | Wild Yam | ? | Y* | N | c | N | art licence |
| 78 | Virginia Pepperweed | ? | Y* | N | c | N | art licence |
| 79 | Common Cinquefoil | ? | Y* | N | c | N | art licence |
| 80 | White Clover | ? | Y* | N | c | N | art licence |
| 81 | Queen Anne's Lace | ? | Y* | N | c | N | art licence |
| 82 | American Skullcap | ? | Y* | N | c | N | art licence |
| 83 | Mountain Monardella | ? | Y* | N | - | N | art licence |
| 84 | Slippery Elm | ? | Y* | N | c | N | art licence |
| 85 | Black Cherry | ? | Y* | N | c | N | art licence |
| 86 | Black Walnut | ? | Y* | N | c | N | art licence |
| 87 | Eastern Red Cedar | ? | Y* | N | c | N | art licence |
| 88 | Pawpaw | ? | Y* | N | c | N | art licence |
| 89 | American Persimmon | ? | Y* | N | c | N | art licence |
| 90 | Flowering Dogwood | ? | Y* | N | c | N | art licence |
| 91 | Eastern Redbud | ? | Y* | N | c | N | art licence |
| 92 | American Sweetgum | ? | Y* | N | c | N | art licence |
| 93 | American Sycamore | ? | Y* | N | c | N | art licence |
| 94 | Sweetfern | ? | Y* | N | c | N | art licence |
| 95 | American Beech | ? | Y* | N | c | N | art licence |
| 96 | American Basswood | ? | Y* | N | c | N | art licence |
| 97 | Yaupon Holly | ? | N | N | c | N | art (no image) |
| 98 | Southern Wax Myrtle | W | N | N | c | N | art (no image) |
| 99 | Devil's Walkingstick | ? | N | N | c | N | art (no image) |
| 100 | Canadian Serviceberry | W | N | N | c | N | art (no image) |
| 101 | Muscadine Grape | W | N | N | c | N | art (no image) |
| 102 | California Poppy | ? | Y* | N | - | N | art licence |
| 103 | California Yerba Santa | ? | Y* | N | - | N | art licence |
| 104 | California Spikenard | ? | Y* | N | - | N | art licence |
| 105 | California Mugwort | ? | Y* | N | - | N | art licence |
| 106 | California Bay Laurel | ? | Y* | N | - | N | art licence |
| 107 | Oregon Grape | W | Y* | N | - | N | art licence |
| 108 | Cascara | ? | Y* | N | - | N | art licence |
| 109 | Salal | ? | Y* | N | - | N | art licence |
| 110 | California Figwort | ? | Y* | N | - | N | art licence |
| 111 | Red-Flowering Currant | ? | Y* | N | - | N | art licence |
| 112 | Desert Lavender | ? | Y* | N | - | N | art licence |
| 113 | Desert Globemallow | ? | Y* | N | - | N | art licence |
| 114 | Jojoba | ? | Y* | N | - | N | art licence |
| 115 | Engelmann Prickly Pear | ? | Y* | N | - | N | art licence |
| 116 | Honey Mesquite | ? | Y* | N | - | N | art licence |
| 117 | Desert Willow | ? | Y* | N | - | N | art licence |
| 118 | Yerba Mansa | ? | Y* | N | - | N | art licence |
| 119 | Desert Chia | ? | Y* | N | - | N | art licence |
| 120 | Brittlebush | ? | Y* | N | - | N | art licence |
| 121 | Mormon Tea | ? | Y* | N | - | N | art licence |
| 122 | Rocky Mountain Beeplant | W | Y* | N | - | N | art licence |
| 123 | Arrowleaf Balsamroot | ? | Y* | N | - | N | art licence |
| 124 | Fireweed | ? | Y* | N | - | N | art licence |
| 125 | Kinnikinnick | ? | Y* | N | - | N | art licence |
| 126 | Swamp Rose Mallow | ? | Y* | N | c | N | art licence |
| 127 | Quaking Aspen | ? | Y* | N | - | N | art licence |
| 128 | Big Sagebrush | ? | Y* | N | - | N | art licence |
| 129 | Canada Buffaloberry | ? | N | N | - | N | art (no image) |
| 130 | American Licorice | ? | Y* | N | - | N | art licence |
| 131 | Curlycup Gumweed | ? | Y* | N | - | N | art licence |
| 132 | Leadplant | ? | Y* | N | - | N | art licence |
| 133 | Purple Prairie Clover | ? | Y* | N | - | N | art licence |
| 134 | Narrowleaf Purple Coneflower | ? | Y* | N | - | N | art licence |
| 135 | Fringed Sagewort | ? | Y* | N | - | N | art licence |
| 136 | Saw Palmetto | ? | Y* | N | c | N | art licence |
| 137 | Spanish Needles | ? | Y* | N | c | N | art licence |
| 138 | Water Hyssop (Brahmi) | ? | Y* | N | c | N | art licence |
| 139 | Saw Greenbrier | ? | Y* | N | c | N | art licence |
| 140 | Bog Labrador Tea | ? | Y* | N | - | N | art licence |
| 141 | Lingonberry | ? | Y* | N | - | N | art licence |
