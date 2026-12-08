# Taxonomy notes, cards #57-141

No collection id is assigned. Printed names and ids are kept. Scanner eligibility, `acceptedGroup`, `pendingCuration` and discoveries are untouched; nothing here is a ruling.
GBIF (supplied `gbif-results.csv`): 83 EXACT/SPECIES/ACCEPTED, 2 SYNONYM (#123, #124). Research (Kew POWO/WCVP and others) adds three more disagreements, so five cards differ between printed name and at least one authority.

| # | Printed (kept) | Kew POWO/WCVP | GBIF (supplied) | Others | Authority difference |
|---|---|---|---|---|---|
| 107 | Mahonia aquifolium | Berberis aquifolium Pursh (synonym) | accepted as Mahonia | - | Kew merges Mahonia into Berberis; GBIF keeps Mahonia |
| 116 | Prosopis glandulosa | Neltuma glandulosa (Torr.) Britton & Rose (synonym) | accepted as Prosopis | - | Kew accepts the Neltuma split; GBIF does not |
| 123 | Balsamorhiza sagittata | Wyethia sagittata (synonym) | synonym -> Wyethia sagittata | USDA NRCS and USFS retain Balsamorhiza | Kew and GBIF agree; USDA differs |
| 124 | Chamerion angustifolium | Epilobium angustifolium L. (synonym) | synonym -> Chamaenerion angustifolium | Native Plant Trust (GoBotany) retains Chamerion | Kew and GBIF map to DIFFERENT names; the two do not agree with each other |
| 126 | Hibiscus moscheutos | Muenchhusia moscheutos (synonym) | accepted | FNA 2015 and regional floras accept the printed name | Kew alone differs; no automatic scanner mapping |

Related, not a synonym case: #57 Eupatorium perfoliatum is ACCEPTED by Kew and GBIF (one secondary source heads it Eutrochium perfoliatum; research says do not add that as a synonym). #81 Daucus carota research largely concerns subsp. carota; no scanner inference.
Authority strings: research records carry an accepted name with author for most cards (e.g. Chilopsis linearis (Cav.) Sweet) while cards print a bare binomial; this is normalisation, not a conflict. 14 records (cards in the #92-106 lane) say their name is "as used in the opened botanical authority; current POWO status not independently checked": a verification gap, not a conflict.
Decisions needed from the owner (all pending): whether any of the five stays printed-name-only in the scanner; which authority is canonical; `observedTaxon`/`acceptedGroup` handling. Nothing is done here.
