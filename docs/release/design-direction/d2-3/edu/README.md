# D2.3 edu: plant profiles, learning, collection stages (mockups only)

No app code, no deploy. Built on D2.2 (`../../d2-2/`), merged `design/d2-2-b` into the base first. Rebuild: `python3 tools/build_edu.py` (reads `src/data`, `card-cautions.ts`; `tools/kc.json` is real `buildKnowledgeCheck` output for cards 1 and 28). Renders are DPR2 in `png/`.

## Files (provenance lives here, not in the frames)
- `60a/60b/60c` Dandelion, Learned (rich): top, scrolled, lower; 390x844 and 320x568 for 60a/60b
- `61a` Horsetail, Discovered (sparse: 1 usable part)
- `62a` Yarrow (printed warning), `62b` Elderberry (site caution + card issue note)
- `63a` Pine, undiscovered (site caution still visible), `63b` Plantain, Mastered
- `70a` correct feedback (Dandelion, compound), `70b` incorrect feedback (Horsetail, usable part), `70c` success with companion Sprout to Growing
- `80a` collection stage treatments (390 and 320)
- `plant-data-inventory.md`. Player stages are illustrative; all plant text is from the data.

## What changed and why
- Medicinal uses now follow name, meta and a compact Discovered/Learned/Mastered strip; detailed progression, companion and sightings moved lower. Card art is smaller with Front/Back beside it so the heading is on the first screen.
- Ivory field-guide treatment: serif headings, diamond-ornament lists instead of pills and accordions; only sections with data render.
- Only glossary-defined words are explained. Traditional-use framing sits under the heading.
- Printed warning, site caution and card-issue note sit above Medicinal uses; a "Safety notes" link is in the meta line; full safety footer always present. Undiscovered page keeps the caution.
- One contextual action: Open Scan / Learn this card / Find it again outdoors / View companion.
- Learning: each feedback quotes the card's own printed list and its location; success shows the companion Sprout to Growing and says no XP is awarded. No new formats.
- Collection: undiscovered backs lose all gold (lavender-grey emblem); learned is a single thin lavender ring; mastered keeps gold border and diamonds; every state also has a word.

## Honest weaknesses
- At 320x568 the first screen shows the name and stage but not the traits; the user must scroll.
- No standalone medicinal pixel icons exist, so uses are text. Original art needed.
- "n of 5" for water/sun/temperature infers the scale from the deck maximum.
- "Open the glossary", "Back/flip" and links are static; Back-of-card view not mocked.
- Learning feedback copy is mine, built only from card lists; needs owner wording review. Near-duplicate distractors remain a generator issue.
- Collection render shows 6 tiles; text states not colour alone, but contrast not re-measured for the new lavender ring/seal.

## Blockers / owner decisions
Medicinal icon art; whether a reviewed trait vocabulary may enable browsing; "About this plant" has no source data; wording sign-off on safety/learning copy.
