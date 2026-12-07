# Plant data inventory (D2.3 edu)

Source of truth: `src/data/herbs.json` (generated from `scripts/build_deck.py`; 45 printed cards, uniform schema), `glossary.json`, `sources.json`, `src/lib/{compounds,card-cautions,card-issues,knowledge-check,trait-icons}.ts`. Counts below were measured, not assumed.

| Data | Meaning | Shown today? | Proposed presentation (D2.3) |
|---|---|---|---|
| `commonName`, `scientificName`, `cardNumber` | Identity as printed | Yes | Serif name, italic binomial, "Card NN" eyebrow, directly under card art |
| `rarity` (Encounter rate) | Printed Common/Uncommon/Rare/Epic | Yes | Meta line under the name |
| `season` | Best season printed on front | Yes | Meta line + "Where and when" row |
| `uses[]` (2 per card, 12 labels: Digestive, Edible, Wound, Energy, Tea, Lungs, Topical, Calm, Bone, Heart, Immune, Urinary) | Card-front use icons, labels from card 46 | Partly (icons on card art only; no standalone pixel icon set exists in the app) | Listed under Medicinal uses as "Card use icons: ...". Standalone medicinal pixel icons do not exist: needs original art (blocker) |
| `back.healingTraits[]` (4-6 per card; 60 distinct) | Deck heading "Healing Traits", traditional use | Yes, inside card-back section | **Promoted** to "Medicinal uses", directly after name and stage strip, always with non-claim framing |
| `back.compounds[]` (4; card 44 has 3) | Signature compounds, as printed | Yes (plates, drawn where `compounds.ts` has a structure) | Named list; drawn plates stay the existing `SignatureCompounds` component (not re-mocked) |
| `back.taste[]`, `back.aromatic[]` | Printed sensory words | Yes | Plain rows, "Taste, aroma and parts" |
| `back.preparations[]` (3-4) | Printed preparation names | Yes | Row; terms that exist in the glossary are explained |
| `back.usableParts[]` (1-4; Horsetail 1, Sumac/Willow/St John's Wort 2) | Printed parts list | Yes | Row; sparse lists render as-is, no filler |
| `stats.water/sun/temperature` (1-5) | Icon counts re-measured from artwork | Yes | Pip rows "n of 5". The "of 5" is the deck-wide maximum; confirm against card 46 |
| `warning` (only #33 Yarrow) | Warning printed on the card | Yes, above CTA | Outlined notice "Printed on the card", above Medicinal uses |
| `SITE_CAUTIONS` (#3, #31, #32, #41) | Site-added hazard, not on card | Yes (`SiteCaution`, also on locked page) | Same notice labelled "Not printed on the card"; shown on the undiscovered page too (never behind progression) |
| `knownCardIssues` (#2, #31, #38) | Error on the physical card, transcribed as printed | Yes | Left-bar note "A note about your card"; card #31 pairs it with its site caution (two different questions) |
| `glossary.json` (14 terms, 10 `appearsOnCards`) | Definitions of words, not claims about plants | Glossary page + inline links | Only terms that literally appear among a card's traits/preparations/compounds are explained on the profile (Dandelion: Diuretic, Astringent, Tincture). Other traits get no invented gloss |
| `sources` per herb (all: `plantdex-deck`, "Card #NN, front and back") + `sources.json` verified citations | Provenance | Yes | Sources section states what is card-transcribed and that no independent citations attach to traits/compounds (same "say what is NOT sourced" rule) |
| `compounds.ts` (kind, subtitle, structure, note) | Drawn skeletal formula + one honest sentence | Yes | Unchanged. Not mocked here |
| `trait-icons.ts` | Plant-part icon for identification traits (Scan) | Scan only | Not used on profiles (those traits are not on card backs) |
| Knowledge check (`buildKnowledgeCheck`) | 4 questions: season, encounter rate, one usable part, one compound; distractors from other real cards | Yes | Previews 70a-c; each answer explained from the card's own printed lists |
| Card 46 icon definitions / card 47 disclaimer | Icon labels, disclaimer | Labels in `useLabels`; disclaimer on /safety | Labels reused; full disclaimer stays on /safety, linked |
| Habitat, description / "About this plant" | **Not in the data** | n/a | No intro paragraph is shown: nothing may be invented. Future content item |

## Medicinal-property browsing/search
Not supported. No collection or Explore code filters or searches by `healingTraits`, `uses` or `compounds` (only the glossary is searchable). The data would support it (60 distinct trait strings, 12 use labels, all printed) but the strings are abbreviated ("Anti-inflam.", "Antimicrob.") and mean "traditional use", so a browse needs a reviewed display vocabulary first. **Documented as future.** Also, browsing must not reveal undiscovered cards' traits.

## Audit notes
- Knowledge check never asks about healing traits, safety or ID: correct per its rules. Weakness: distractors can be near-duplicates ("Lactones" next to "Sesquiterpene lactones" on Dandelion).
- Every card has the same field set, so "sparse" differs only in list lengths; there is no card with missing sections.
