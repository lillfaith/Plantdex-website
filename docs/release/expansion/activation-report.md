# Expansion activation report (cards #57-141), branch expansion/a

Base `a4e335c1`. Approval: `OWNER-APPROVAL.md` (content/expansion-85 @ b9f12870). Labels: AUTOMATED, REAL-TEST-BACKEND. MOCKED-BROWSER and REAL-DEVICE: not run.

## Result: 80 ACTIVE, 5 HELD (not the same five as the taxonomy list)
The five taxonomy holds were #107, #116, #123, #124, #126. Resolved: **#107, #116, #126 are active**; **#123, #124 stay held**. Three other cards are held for missing required content, not taxonomy: **#62, #100, #135**.

| Card | Decision | Why |
|---|---|---|
| #107 Mahonia aquifolium | ACTIVE | printed name matches exactly; Kew synonym *Berberis aquifolium* (documented in TAXONOMY-NOTES) added, species scope only |
| #116 Prosopis glandulosa | ACTIVE | same; synonym *Neltuma glandulosa* |
| #126 Hibiscus moscheutos | ACTIVE | GBIF/FNA accept the printed name; synonym *Muenchhusia moscheutos* (Kew) |
| #123 Balsamorhiza sagittata | HELD | transcription unfinished; Kew/GBIF call it *Wyethia sagittata*, USDA keeps the printed name; no single documented name |
| #124 Chamerion angustifolium | HELD | transcription unfinished; Kew (*Epilobium*) and GBIF (*Chamaenerion*) disagree with each other |
| #62, #100 | HELD | Priority-1 hazard cards with no reviewer-approved species caution in the staged revision; approval cannot supply missing text |
| #135 | HELD | 0 sourced identification features (needs 3) |

Each held card is one id added to `src/data/expansion-approved.json` (plus the TEST eligible_cards row) away from active once its content exists. No genus-wide match, no forced ambiguous match, no evidence class upgraded.

## How it is gated
`NEXT_PUBLIC_EXPANSION` = `off` (default, public build unchanged) | `test` (all 85, draft banner on unapproved) | `active` (approved cards, no banner). Edge: `PLANTDEX_EXPANSION` secret, else `_shared/herbdex/expansion-mode.json` (committed `off`; a TEST deploy bakes `active` in the runner only, because the access token cannot write secrets).
**Public activation later:** after separate owner approval, build the site with `NEXT_PUBLIC_EXPANSION=active`, deploy the three functions with the baked mode (or set the secret), insert the approved ids into production `eligible_cards`. Artwork must be staged into the build (`npm run stage:expansion`).

## Open items for the owner
- Art approval/licence is NOT recorded for 62 cards; this build is TEST-only.
- Level ladder extended upward only, while expansion cards exist: L12 20,000, L13 26,000, L14 33,000 (PROPOSED, names too).
- Collection id/name still placeholder (`collection-02-draft`, shown as "Expansion").
- Habitat/region data absent for expansion: habitat surveys and "find" dailies exclude it; seasonal/rarity research and learn/revisit/master dailies include it.
- 80 cards use the "Companion coming soon" placeholder (no sprites).

## Per card
| # | Card | Scientific name | Status | Readiness track | Companion | Notes |
|---|---|---|---|---|---|---|
| 57 | Boneset | *Eupatorium perfoliatum* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 58 | Hollow Joe-Pye Weed | *Eutrochium fistulosum* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 59 | New Jersey Tea | *Ceanothus americanus* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 60 | Black-Eyed Susan | *Rudbeckia hirta* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 61 | Narrowleaf Mountain Mint | *Pycnanthemum tenuifolium* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 62 | California Buckwheat | *Eriogonum fasciculatum* | HELD | NEEDS-REQUIRED-CONTENT | Companion coming soon | #62: Priority-1 hazard card with no reviewer-approved species-specific caution in the staged revision (siteCaution MISSING).; art approval not recorded |
| 63 | Wild Quinine | *Parthenium integrifolium* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 64 | Sweet Everlasting | *Pseudognaphalium obtusifolium* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 65 | American Lotus | *Nelumbo lutea* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 66 | Annual Fleabane | *Erigeron annuus* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 67 | Curly Dock | *Rumex crispus* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 68 | Narrowleaf Plantain | *Plantago lanceolata* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 69 | Common Mugwort | *Artemisia vulgaris* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 70 | Motherwort | *Leonurus cardiaca* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 71 | New York Ironweed | *Vernonia noveboracensis* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 72 | Anise Hyssop | *Agastache foeniculum* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 73 | Virginia Spring Beauty | *Claytonia virginica* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 74 | Smooth Solomon's Seal | *Polygonatum biflorum* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 75 | Partridgeberry | *Mitchella repens* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 76 | American Groundnut | *Apios americana* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 77 | Wild Yam | *Dioscorea villosa* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 78 | Virginia Pepperweed | *Lepidium virginicum* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 79 | Common Cinquefoil | *Potentilla simplex* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 80 | White Clover | *Trifolium repens* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 81 | Queen Anne's Lace | *Daucus carota* | ACTIVE | REVIEW-READY | Companion coming soon |  |
| 82 | American Skullcap | *Scutellaria lateriflora* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 83 | Mountain Monardella | *Monardella odoratissima* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 84 | Slippery Elm | *Ulmus rubra* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 85 | Black Cherry | *Prunus serotina* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 86 | Black Walnut | *Juglans nigra* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 87 | Eastern Red Cedar | *Juniperus virginiana* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 88 | Pawpaw | *Asimina triloba* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 89 | American Persimmon | *Diospyros virginiana* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 90 | Flowering Dogwood | *Cornus florida* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 91 | Eastern Redbud | *Cercis canadensis* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 92 | American Sweetgum | *Liquidambar styraciflua* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 93 | American Sycamore | *Platanus occidentalis* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 94 | Sweetfern | *Comptonia peregrina* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 95 | American Beech | *Fagus grandifolia* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 96 | American Basswood | *Tilia americana* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 97 | Yaupon Holly | *Ilex vomitoria* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 98 | Southern Wax Myrtle | *Morella cerifera* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 99 | Devil's Walkingstick | *Aralia spinosa* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 100 | Canadian Serviceberry | *Amelanchier canadensis* | HELD | NEEDS-REQUIRED-CONTENT | Companion coming soon | #100: Priority-1 hazard card with no reviewer-approved species-specific caution in the staged revision (siteCaution MISSING).; art approval not recorded |
| 101 | Muscadine Grape | *Vitis rotundifolia* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 102 | California Poppy | *Eschscholzia californica* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 103 | California Yerba Santa | *Eriodictyon californicum* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 104 | California Spikenard | *Aralia californica* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 105 | California Mugwort | *Artemisia douglasiana* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 106 | California Bay Laurel | *Umbellularia californica* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 107 | Oregon Grape | *Mahonia aquifolium* | ACTIVE | HOLD-TAXONOMY | Companion coming soon | matcher also resolves Kew synonym "Berberis aquifolium" (species scope only); art approval not recorded |
| 108 | Cascara | *Frangula purshiana* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 109 | Salal | *Gaultheria shallon* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 110 | California Figwort | *Scrophularia californica* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 111 | Red-Flowering Currant | *Ribes sanguineum* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 112 | Desert Lavender | *Condea emoryi* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 113 | Desert Globemallow | *Sphaeralcea ambigua* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 114 | Jojoba | *Simmondsia chinensis* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 115 | Engelmann Prickly Pear | *Opuntia engelmannii* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 116 | Honey Mesquite | *Prosopis glandulosa* | ACTIVE | HOLD-TAXONOMY | Companion coming soon | matcher also resolves Kew synonym "Neltuma glandulosa" (species scope only); art approval not recorded |
| 117 | Desert Willow | *Chilopsis linearis* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 118 | Yerba Mansa | *Anemopsis californica* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 119 | Desert Chia | *Salvia columbariae* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 120 | Brittlebush | *Encelia farinosa* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 121 | Mormon Tea | *Ephedra trifurca* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 122 | Rocky Mountain Beeplant | *Cleomella serrulata* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 123 | Arrowleaf Balsamroot | *Balsamorhiza sagittata* | HELD | HOLD-TAXONOMY | Companion coming soon | #123: printed transcription unfinished; Kew and GBIF treat the printed name as a synonym of Wyethia sagittata while USDA retains it; no single documented name to match.; art approval not recorded |
| 124 | Fireweed | *Chamerion angustifolium* | HELD | HOLD-TAXONOMY | Companion coming soon | #124: printed transcription unfinished; Kew (Epilobium angustifolium) and GBIF (Chamaenerion angustifolium) map to different names; no single documented name to match.; art approval not recorded |
| 125 | Kinnikinnick | *Arctostaphylos uva-ursi* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 126 | Swamp Rose Mallow | *Hibiscus moscheutos* | ACTIVE | HOLD-TAXONOMY | Companion coming soon | matcher also resolves Kew synonym "Muenchhusia moscheutos" (species scope only); art approval not recorded |
| 127 | Quaking Aspen | *Populus tremuloides* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 128 | Big Sagebrush | *Artemisia tridentata* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 129 | Canada Buffaloberry | *Shepherdia canadensis* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 130 | American Licorice | *Glycyrrhiza lepidota* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 131 | Curlycup Gumweed | *Grindelia squarrosa* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 132 | Leadplant | *Amorpha canescens* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 133 | Purple Prairie Clover | *Dalea purpurea* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 134 | Narrowleaf Purple Coneflower | *Echinacea angustifolia* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 135 | Fringed Sagewort | *Artemisia frigida* | HELD | NEEDS-REQUIRED-CONTENT | Companion coming soon | #135: fewer than 3 sourced identification features (0) in the staged revision.; art approval not recorded |
| 136 | Saw Palmetto | *Serenoa repens* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 137 | Spanish Needles | *Bidens alba* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 138 | Water Hyssop (Brahmi) | *Bacopa monnieri* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 139 | Saw Greenbrier | *Smilax bona-nox* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 140 | Bog Labrador Tea | *Rhododendron groenlandicum* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |
| 141 | Lingonberry | *Vaccinium vitis-idaea* | ACTIVE | REVIEW-READY | Companion coming soon | art approval not recorded |