# D2.3 final refinement (design mockups only)

Branch `design/d2-3-final`, built on D2.2 final. No app code, no deploy, production untouched. Mockups do not prove the app works.
Contact sheets: `png/contact-sheet-390.png`, `png/contact-sheet-320.png` (Home A/B/D/F, reveal, profile, learning, collection stages). Rebuild: `python3 tools/build_insignia.py`, `python3 tools/build_home23.py`. Spec: `d23-system.md` + `d23-system.css`.

## What changed and why
| Item | Change | Why |
|---|---|---|
| Achievement insignia | 16 original 20x20-art-px medallions (x3), earned + locked, one border/palette; ids and names read from `src/lib/achievements.ts` (`png/insignia-sheet.png`) | Identical gold diamonds said nothing; each achievement now has its own identity, reusable on Home, Field Pass, reveal, detail |
| System delta | Scan selected state differs from resting; one active indicator; four environments; card stage tokens (undiscovered has no gold, learned lavender, mastered gold); no provenance chrome inside frames | Scan looked selected on every page; gold on locked cards competed with mastery |
| Home A first-time | Real Dandelion card + companion standing in the existing dusk scenery, tagged "Example: what you could find"; "Find a plant. Collect its card."; one medicinal hint; Scan action | Brings back the adventure feel without implying ownership; concentric ovals removed |
| Home B first discovery | Same card/companion on scenery; teaser lists the first three healing traits from the card's own data with "Traditional use, not medical advice"; dev copy replaced by "read the card and answer a few questions to learn it"; no XP restated | Educational pull from real data; honest wording |
| Home D ready to master | Future Flowering state is no longer faded out: dashed gold outline, gold caption; requirement reads "confirm the sighting" | Contrast of the next state |
| Home F collector | Signature card + companion on scenery, 5 individual insignia with names, two locked "closest next" insignia with real conditions, one compact progress line | Showcase rather than dashboard; fewer counters |
| Reveal | "if first" removed; the first-find state lists First Find outright; 390 + 320 re-rendered | No conditional text on the simulated surface |
Education screens (merged from `design/d2-3-edu`, built by the other lane): `edu/README.md`, `edu/plant-data-inventory.md`, `edu/png/` (profiles across densities and stages, learning, collection stages). Previews: `png/home-{1-new,2-first-find,4-mastery,6-collector}-{390x844,320x568}.png` (DPR 2), `png/reveal-390x844.png`, `png/reveal-320-320x568.png`. Home C and E are unchanged from D2.2 (`../d2-2/home/png`). Sample player values (names, XP, levels) are mockup values; rules, card art, traits and achievement text are real.

## Classification
- **A complete/keep:** Home C, E; Garden, Explore, Scan layouts from D2.2; reveal sequence and timings (locked).
- **B pure UI/copy/a11y:** everything in the table above; nav Scan selected state; insignia; stage tokens.
- **C functional discrepancy (needs separate approval):** nav Scan selected state and shared shell/sticky bar need component work; home state priority (new vs returning-with-nothing) needs a rule using real state; an insignia asset map keyed by achievement id; "confirm the sighting" wording must match the real mastery flow.
- **D deferred:** P2 items Garden polish, Seed Shelf, Journal, Field Pass ornament, Field Board; all brief-listed deferred features.

## Coverage matrix (M = mockup rendered; U = not rendered this pass)
| Screen / state | 390x844 | 320x568 |
|---|---|---|
| Home A first-time | M | M |
| Home B first discovery | M | M |
| Home C learning, E research | D2.2 | D2.2 |
| Home D ready to master | M | M |
| Home F collector | M | M |
| Reveal first-find final | M | M |
| Edu: profile (rich, sparse, warnings, undiscovered, mastered), learning, collection stages | M | M (representative; see `edu/README.md`) |
| Insignia (16 x earned/locked) | sheet | n/a |
| Returning-with-nothing, signed-out, error variants of Home | U | U |
| 200% text, desktop/tablet, 375/430 | U | U |
All renders are desktop Chrome with mobile emulation, not real iPhone Safari: safe areas, touch targets, text scaling, pixel crispness and nav behaviour are untested on hardware.

## Implementation and verification sequence
1. Owner approves visuals (gate below). 2. TEST branch (not the production branch). 3. Land shared pieces first: tokens, nav Scan state, insignia asset map. 4. Home states, then reveal. 5. Full `npm run verify` (lint, typecheck, edge check, tests, build) plus contrast and 320/390 browser checks. 6. Real iPhone walkthrough of every changed screen at default and larger text. 7. Owner reviews the TEST build before any production decision.

## OWNER VISUAL-APPROVAL GATE
Nothing here is approved for implementation until the owner has reviewed the contact sheets and previews and said so. Specifically needs a yes/no: the insignia family, Home A/B/D/F compositions, the Scan selected state, and the reveal copy.
