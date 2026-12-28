# While You Were Away: wording approval pack

**Decision recorded by the owner on 2026-12-28: 66 notes and 103 state windows approved; 2 held for rewording.** Approval is recorded in `docs/while-away/calendar-approvals.json`. It is NOT a deployment: the edge function and the app release are separate steps the owner times. The rest of this document is the pack as it was presented for the decision.

## What you are approving

- **66 calendar notes** (a note that says a plant's local season may be beginning), covering **56 cards**, with **103 state windows** across **26 states**.
- Each note's **headline and text** are the existing wording from the notification table (unchanged), with the **standard caption** below it.
- A note fires only for a player who **owns the card**, whose **chosen state** has a window for that plant, and only when that window **opens during their absence**. One note per opening, offered for up to 72 hours, ending sooner if the window itself ends.
- Where a record says a **recent sighting is required** (a combined flower/fruit season, or an ambiguous stage), the note also needs the player to have logged that stage in the last 14 days.

## Decision 1: the standard caption (once, for every note)

Under every calendar note the player reads one line built from the record. Month-level sources never read as an observation: it says the season **may be** beginning and, unless the source gives a day, that **no day is known**.

> **The local season may be beginning, though no day is known.** North Carolina reports April to August by month (Vascular Plants of North Carolina). *It reports more than this one stage.* (only for combined flower/fruit proxies)

If a sighting qualified the note, the caption ends with: *Confirmed by your sighting 5d ago.*

| How the source gives dates | Caption wording | State windows |
|---|---|---|
| `month` | reports … **by month** | 89 |
| `partial_month` | reports … **by part of a month** | 5 |
| `meteorological_season` | reports … **by season** | 4 |
| `month_start_event_end` | reports … **by month, ending with a local event rather than a date** | 2 |
| `reported_day_range` | reports … **as a day range** | 1 |
| `month_start_seasonal_end` | reports … **by month, ending with the season** | 1 |
| `season_convention` | reports … **by season** | 1 |

## Decision 2: the notes (headline and text, exactly as a player would read them)

Mark each as **approve / change (with your wording) / hold**. Per-state windows, sources and the exact caption for each are in the CSV (`wording-approval-pack.csv`, one row per state window).

| # | Card | Headline | Note text | States with a window | Sighting needed |
|---|---|---|---|---|---|
| 1 | Dandelion (*Taraxacum officinale*) | Yellow heads up | Dandelion has a long bloom season. Look for low, yellow flower heads when the local window begins. | CO, GA, IA, KY, MS, MT, ND, TN, UT, VA, WY | no |
| 2 | Broadleaf Dock (*Rumex obtusifolius*) | Green on the rise | Look for branching stalks of tiny greenish flowers as Broadleaf Dock comes into bloom. | NC | all |
| 4 | Ragweed (*Ambrosia artemisiifolia*) | The wind carries this one | Small Ragweed flowers can release their pollen to the wind during the local bloom season. | NC | all |
| 5 | Lamb's Quarters (*Chenopodium album*) | A season for flowers and seeds | Lamb’s Quarters may be moving through its flowering and seed-setting season. | NC | no |
| 7 | Garlic Mustard (*Alliaria petiolata*) | The second-year show | Garlic Mustard can show small white flowers in its second year. | NC | all |
| 8 | Stinging Nettle (*Urtica dioica*) | A closer look from afar | Stinging Nettle may be carrying small flower clusters. Look from a distance. | NC | no |
| 9 | Wood Sorrel (*Oxalis stricta*) | Yellow stars, green hearts | Look for tiny yellow blooms beside Wood Sorrel’s heart-shaped leaflets. | NC | no |
| 10 | Red Clover (*Trifolium pratense*) | One head, many flowers | That round Red Clover head is made up of many little pink flowers. | NC | all |
| 11 | Purple Dead Nettle (*Lamium purpureum*) | Purple at the tips | Purple Dead Nettle may be showing little flowers among the upper leaves. | SD | no |
| 12 | Wild Violet (*Viola sororia*) | Violet takes the stage | Wild Violet may be sending up its showy open flowers on slender stalks. | SD | all |
| 14 | Broad Leaf Plantain (*Plantago major*) | Follow the flower spike | Look along Broad Leaf Plantain’s upright spikes for flowers or developing seeds. | NC | no |
| 15 | Cleavers (*Galium aparine*) | Hide-and-seek flowers | Cleavers may have tiny flowers tucked along its climbing stems. | KS, NC, ND, NM, SC, WV | no |
| 16 | Ground Ivy (*Glechoma hederacea*) | Purple in the ground cover | Ground Ivy may be adding small purple flowers to its patches of creeping leaves. | CA, IL, KS, KY, NC, SC, TX, WV | no |
| 18 | Blackberry (*Rubus allegheniensis*) | White along the canes | Allegheny Blackberry may be opening small white flowers on its canes. | NC | all |
| 19 | Sheep's Sorrel (*Rumex acetosella*) | Arrows below, clusters above | Sheep’s Sorrel may be showing tiny flowers or fruits above its arrow-shaped leaves. | CA, GA, ID, KS, MT, NC, ND, OR, SC, TN, VA, WA | no |
| 21 | Chicory (*Cichorium intybus*) | Roadside blue season | Chicory may be adding flashes of blue along open ground this season. | MO, NC | some |
| 22 | Burdock (*Arctium lappa*) | Before the burrs | Burdock may be flowering. Keep an eye on its later stage for those hooked burrs. | NC, PA | some |
| 23 | Wild Mint (*Mentha canadensis*) | Follow the leaf joints | Wild Mint’s flowers may be appearing in clusters at the leaf joints. | NC | all |
| 24 | Catnip (*Nepeta cataria*) | Flowers at the top | Catnip may be growing flower clusters along the tops of its stems. | NC | all |
| 29 | Field Garlic (*Allium vineale*) | Stalks above the grass | Field Garlic may be raising its flower stalks above the grass. | NC | no |
| 30 | Wild Strawberry (*Fragaria virginiana*) | White blossoms down low | Wild Strawberry may have tiny white blossoms low among its leaves. | NC | no |
| 32 | St. John's Wort (*Hypericum perforatum*) | Little suns on the stem | St. John’s Wort may be showing its yellow flowers. | NC | all |
| 34 | Jewelweed (*Impatiens capensis*) | Spots of orange | Jewelweed’s spotted orange flowers may be hanging from their stalks. | NC | no |
| 35 | Lemon Balm (*Melissa officinalis*) | Look near the upper leaves | Lemon Balm may have small flowers tucked near its upper leaves. | NC | all |
| 38 | Willow (*Salix discolor*) | Catkins before leaves | Pussy Willow can show catkins before its leaves open. | NC | all |
| 40 | Honeysuckle (*Lonicera japonica*) | Little trumpets on the vine | Japanese Honeysuckle may be carrying tubular flowers on its vines. | NC | all |
| 42 | Mulberry (*Morus rubra*) | Summer on the Mulberry | Red Mulberry’s clustered fruits may be developing through summer. | NC | all |
| 43 | Passion Flower (*Passiflora incarnata*) | The flower with a fringe | In its local flowering window, look for Passion Flower’s fringed blooms. | NC | no |
| 44 | Prickly Lettuce (*Lactuca serriola*) | A flash of yellow | Prickly Lettuce may be sending up tiny yellow flower heads. | NC | all |
| 45 | Oak (*Quercus alba*) | Acorn season enters | White Oak may be entering its fall acorn season. | NC | all |
| 58 | Hollow Joe-Pye Weed (*Eutrochium fistulosum*) | Above the wetland | Hollow Joe-Pye Weed may have broad flower clusters above the surrounding wetland plants. | NC | no |
| 60 | Black-Eyed Susan (*Rudbeckia hirta*) | Golden rays, dark center | Black-Eyed Susan’s golden rays may be brightening up open ground. | NC | all |
| 64 | Sweet Everlasting (*Pseudognaphalium obtusifolium*) | Pale little clusters | Sweet Everlasting may be showing clusters of tiny pale flower heads. | NC | all |
| 66 | Annual Fleabane (*Erigeron annuus*) | Count the fine rays | Annual Fleabane may be showing daisy-like flowers with very fine rays. | NC | all |
| 68 | Narrowleaf Plantain (*Plantago lanceolata*) | A slender spike rises | Narrowleaf Plantain may be sending up slender flower spikes. | NC | all |
| 69 | Common Mugwort (*Artemisia vulgaris*) | Tiny fruits on branches | Common Mugwort may be setting tiny dry fruits in its branching clusters. | NC | all |
| 70 | Motherwort (*Leonurus cardiaca*) | Flowers around a square stem | Motherwort may be flowering in little whorls around its square stems. | NC, SD | some |
| 71 | New York Ironweed (*Vernonia noveboracensis*) | Late purple on the landscape | New York Ironweed’s purple clusters may be part of the late-season color. | NC | no |
| 75 | Partridgeberry (*Mitchella repens*) | Two flowers, one fruit | Partridgeberry can make a single fruit from two joined flowers. | GA | no |
| 76 | American Groundnut (*Apios americana*) | Flowers on the climb | American Groundnut may be showing flower clusters on its climbing vines. | NC | no |
| 77 | Wild Yam (*Dioscorea villosa*) | Capsules turning golden green | Wild Yam may be carrying capsules that ripen to a golden green. | NC | no |
| 80 | White Clover (*Trifolium repens*) | White globes in the grass | White Clover may be showing small globes of flowers near the ground. | NC | all |
| 82 | American Skullcap (*Scutellaria lateriflora*) | Small blooms along the stem | American Skullcap may be flowering in small clusters along its stems. | NC | no |
| 84 | Slippery Elm (*Ulmus rubra*) | Flowers before the leaves | Look for small green Slippery Elm flower clusters before its leaves open. | NC | no |
| 84 | Slippery Elm (*Ulmus rubra*) | Paper wings | Slippery Elm may be producing round, papery winged fruits. | NC | no |
| 86 | Black Walnut (*Juglans nigra*) | Catkins catch the breeze | Black Walnut may be hanging wind-pollinated catkins from its branches. | NC | no |
| 86 | Black Walnut (*Juglans nigra*) | A nut in a thick coat | Black Walnut may be carrying round nuts inside their thick husks. | NC | no |
| 88 | Pawpaw (*Asimina triloba*) | Pawpaw blooms on bare wood | Pawpaw flowers can appear on the branches before the leaves fill in. | NC | no |
| 88 | Pawpaw (*Asimina triloba*) | Pawpaw’s late-season fruit | Pawpaw may be entering its late-season fruiting window. | NC | no |
| 89 | American Persimmon (*Diospyros virginiana*) | Small flowers in new leaves | American Persimmon’s small flowers may be easy to miss among the new leaves. | NC | no |
| 89 | American Persimmon (*Diospyros virginiana*) | Persimmon’s autumn window | American Persimmon may be entering its fall fruiting window. | NC | no |
| 90 | Flowering Dogwood (*Cornus florida*) | Four bracts frame the show | Look for four large pale bracts around Flowering Dogwood’s tiny flowers. | GA | no |
| 90 | Flowering Dogwood (*Cornus florida*) | Dogwood’s little reds | Flowering Dogwood may have small red fruits as autumn gets underway. | GA | no |
| 91 | Eastern Redbud (*Cercis canadensis*) | Pink on bare branches | Eastern Redbud’s pink flowers may be appearing on bare branches. | GA | no |
| 92 | American Sweetgum (*Liquidambar styraciflua*) | The season of spiky spheres | American Sweetgum may be ripening those round, spiky fruit balls. | NC | no |
| 92 | American Sweetgum (*Liquidambar styraciflua*) | Spikes that stay | American Sweetgum can keep some of its spiky fruit balls after leaf fall. | NC | all |
| 94 | Sweetfern (*Comptonia peregrina*) | Catkins and tiny green flowers | Sweetfern may be showing brown catkins and small greenish flowers. | NC | no |
| 97 | Yaupon Holly (*Ilex vomitoria*) | Tiny spring blossoms | Yaupon Holly may be producing small, pale spring flowers. | NC | no |
| 97 | Yaupon Holly (*Ilex vomitoria*) | Bright berries through winter | Fruit-bearing Yaupon Holly may still be dotted with berries through winter. | NC | all |
| 98 | Southern Wax Myrtle (*Morella cerifera*) | A wax coat on the fruit | Southern Wax Myrtle may be forming its small, wax-coated fruits. | NC | no |
| 99 | Devil's Walkingstick (*Aralia spinosa*) | Flowers above the leaves | Devil’s Walkingstick may be lifting large clusters of small flowers above its leaves. | GA, NC | no |
| 99 | Devil's Walkingstick (*Aralia spinosa*) | What the flowers leave behind | Devil’s Walkingstick may be developing small fruits where the flowers were. | GA | no |
| 130 | American Licorice (*Glycyrrhiza lepidota*) | Licorice in flower | American Licorice may be opening clusters of small flowers. | WI | no |
| 130 | American Licorice (*Glycyrrhiza lepidota*) | Pods that hitch a ride | American Licorice may be forming hooked pods that hitch rides on passing animals. | WI | no |
| 141 | Lingonberry (*Vaccinium vitis-idaea*) | Little bells on evergreen stems | Lingonberry may be opening small bell-shaped flowers above its glossy leaves. | WI | no |
| 141 | Lingonberry (*Vaccinium vitis-idaea*) | Lingonberry’s fruit window | Lingonberry may be moving into fruiting season. | WI | no |

### Notes to reword before they can be approved

These notes name a place, and every window the research found for them is in a different state, so the app refuses to show them (a player in North Carolina would read about another state). Approve the proposed state-neutral wording, supply your own, or hold them.

| # | Card | Current headline / text | Names | Window state(s) | Proposed headline / text |
|---|---|---|---|---|---|
| 13 | Chickweed | **Florida’s cool-season blooms** Chickweed can bloom through the cooler months in Florida, with tiny white flowers low to the ground. | FL | NC | **Cool-season blooms** Chickweed can bloom through the cooler months, with tiny white flowers low to the ground. |
| 39 | Wild Geranium | **A spring woodland cameo** Wild Geranium may be blooming in North Georgia’s spring woods. | GA | NC | **A spring woodland cameo** Wild Geranium may be blooming in spring woods. |

## Decision 3: states

Windows are state-level and read in the state's own time zone. States with a window today: **CA, CO, GA, IA, ID, IL, KS, KY, MO, MS, MT, NC, ND, NM, OR, PA, SC, SD, TN, TX, UT, VA, WA, WI, WV, WY**. North Carolina carries most of the research (54 windows); most other states have 1 to 3. A plant with no window for a player's state shows no calendar note: there is no national default.

## Not requested now (research kept, nothing to approve)

- **25 records for named regions or localities** (for example DeKalb County, Blue Ridge, Great Plains). The app knows a player's state, not their county or ecoregion, and there is no reviewed mapping, so these never fire.
- **2 records with no distinct onset** (year-round bloom): never schedule an onset.
- **92 of the 158 calendar rules have no state-level window yet.** Their wording is not in this pack. They need more research (the legacy month clues in the old table are unverified for region and are not used).
- **28 rules use triggers that stay disabled** (11 trigger types). The measured weather history now exists, but each needs a threshold the research says must be validated per rule:

| Trigger | Rules | Why still disabled |
|---|---|---|
| `breeze_onset` | 1 | needs a validated wind threshold |
| `bright_morning` | 3 | needs a validated first-clear-hour definition |
| `drying_after_wet` | 2 | needs a validated rainless-hours and falling-humidity threshold |
| `field_stage_verified` | 6 | needs a verified field-stage source the app does not have |
| `late_afternoon` | 1 | needs a validated late-afternoon event definition |
| `photo_followup` | 4 | needs a photo follow-up flow the app does not have |
| `regional_wet_period` | 3 | needs a validated multi-day wetness definition |
| `solar_noon` | 1 | needs a validated solar-noon event definition |
| `warm_morning` | 1 | needs a locally validated warm-weather temperature filter |
| `warm_sunny_midmorning` | 1 | needs a regionally validated warm, clear-hour filter |
| `winter_window_start` | 5 | needs reviewed winter windows per region |

- The **14 weather and time-of-day notes already live** are unchanged by this work.

## Things to check before you approve

- **Combined flower/fruit seasons are proxies.** Where a source reports one season for both, the note needs a recent sighting, and the caption says it reports more than one stage. Mature seed, fruit and edibility are never inferred from flowering dates.
- **No note says anything about harvest, eating or medicine.** I scanned all note texts in this pack for edibility, harvest, safety and treatment language and found none. A calendar note is not permission to harvest, and conservation-sensitive plants should stay observation-only: please flag any card you want held for that reason.
- **Month-start dates are operational boundaries.** `04-01` means the source says April, not that anything happens on April 1. The note appears on the first of the month purely as the start of the reported season.
- **A month-level season can be wrong in a given year or place.** The caption is how the app says so; if you would rather not show any note without a sighting, say so and I will require one for every record.
- **State-level only.** A plant that is common in one corner of a large state shows the state's window for everyone in it.

## How an approval is recorded

Approvals are recorded by a developer in `docs/while-away/calendar-approvals.json` (`rules` for wording, `records` for state windows), then `python3 scripts/while-away/extract_calendar.py --write` copies exactly those into the app. Nothing is approved on your behalf, and the bundle is empty until you decide.

