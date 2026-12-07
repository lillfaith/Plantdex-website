# D2.2 branch B: Collection, Field Pass, Plant Detail, Identification, Journal / Seed Shelf / Field Board

MOCKUPS ONLY: static HTML on `../d22-system.css`, rendered with Playwright/Chrome at 390x844 and 320x568, DPR3. Every image
says "MOCKUP: design exploration, not the app"; the line in the home-indicator strip names the fixture. No app code.
Rebuild: `python3 tools/build.py && python3 tools/verify.py` (then `../tools/build_compare.py`, `build_contact.py`, `build_index.py`).

## What changed vs D2.1 and why
- **Collection**: Cards / Seed Shelf / Journal moved INTO the header row (page h1 kept for screen readers), one-line summary
  with a stacked stage bar, one control row (search, Filter sheet, view toggle). At 320x568 the first full card row incl.
  captions ends at 425px vs a 456px ceiling (nav top minus raised Scan key); D2.1 showed no full card. Stage marks are all
  OUTSIDE the art: 1/2/3 diamonds + word + colour; learned = lavender ring, mastered = gold double ring with diamond finials.
  Undiscovered = a sealed card (lattice, number plate, crest), number only, no name or silhouette. Filter sheet = tier-5
  lavender with stage (counts), encounter rate, season, primary habitat (the app's real filters). Totals come from
  herbs.json; `10d` shows the real grouping (Collection 01 + digital Field Cards, 3 of 9 by XP) plus a clearly labelled
  hypothetical larger group (no second collection claimed).
- **Field Pass**: ornate dark-purple frame around an ivory passport: avatar in earned Laurel frame, name, earned title plate,
  signature card on a mount, companion sprite on a ground mound, concise level line, pinned achievements as ink stamps,
  Customize entry. Only real frames/titles/achievements (`field-frames.ts`, `field-titles.ts`, `achievements.ts`).
- **Plant Detail**: rarity/encounter/season/stage moved under the card; the muddy gradient replaced by deckle edge + gold
  hairline; stage track uses `MASTERY_STAGE_BLURB`; an incomplete Mastered says what REMAINS (`nextStepFor('learned')`)
  with the "Log a sighting" action inside that step instead of a sticky bar over the hero; DeckCta "See the deck" (the
  commerce-off label) sits above the standard SafetyNotice. Long-name (Broad Leaf Plantain) and scrolled variants.
- **Identification**: photo review shows ONLY the player's photos (slots Whole plant / Leaf + stem / Detail). Likely and
  ambiguous put the player's photo large; the only reference image is the card art, labelled "The card"/"Your card";
  a species with no card shows "No approved reference image". Safety line sits above the action. New: already-discovered
  and mastery-attempt (scan cannot master; the card's "Log a sighting" does), and sign-in with a context strip.
  Weak / rejected / library / expired / failed / offline / refusal restyled (lighter pass, 390 only).
- **Journal** notebook on ivory; note editing with a simulated keyboard and the bar docked above it.
  **Seed Shelf** packets drawn by the REAL generator (`seed-packet.ts`, run via vite-node; local preview recipes, not
  registry rows). **Field Board** podium per `board-view.ts`: tie at 1st then 3rd (SQL `rank()`), long names, a
  two-player partial board with two steps, points 50/15/100.

## The "Reference" photo (investigation)
D2.1 `04a` labelled `dandelion-flower-stalk.webp` "Reference" before anything was identified. Both of its photos come from
`public/reference/dandelion/`, the app's draft reference set (`reference-photos.ts`, all `reviewed: false`, shown to
nobody in production). So it showed a candidate image before a candidate existed, from an unapproved source, and its
"Your photo" was itself a third-party CC photo. Fixed: review shows player photos only; after identification the card
art is the only reference. The same CC photos still stand in for camera photos here and are marked as fixtures.

## Fixtures
Player "Mara": discovered 1,2,3,7,8,9,10,12,13,14,16,19,21,33; learned 1,2,9,14; mastered 2,9,14; one daily research
(XP 2,275 = derived by the app's rules; Level 5; 3 Field Cards). Scan screens state their own collection assumption.
Dates, journal text, board names/standings are fixtures. Photos are stand-ins.

## a11y (`contrast.txt`, `verify.md`)
All key text pairs 5.97-16.1:1; non-text outlines raised to #8f74c4 (4.84:1). No overflow on any render, no tap target
under 44px, no text under 12.5px except the system's 12px nav labels (owned by d22-system). Keyboard is a simulated
rectangle, not Safari evidence.

## Honest self-critique
- Sealed cards are still CSS; a real card-back illustration would carry more anticipation.
- Laurel frame and pass ornaments are approximations; authored frame art is needed.
- Field Pass at 320 needs a scroll to reach progression and stamps.
- Lighter-pass outcome states share one template; no bespoke illustration.
- Fixture captions in the home-indicator strip slightly overstate bottom density.
- "Found/Not found" (app filter labels) vs "Discovered/Undiscovered" (stage labels) still needs an owner decision.
