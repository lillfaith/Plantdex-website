# Expansion integration plan, cards #57-141 (assessment and proposed sequence; nothing built)

Read-only assessment of `src/` at `845a35ec`. No app code, gameplay, XP or progression was changed. All 85 cards remain release-blocked pending qualified human botanical and medicinal-safety review.

## 0. The decision everything else hangs on (owner, category E)
The app has exactly two seams for cards beyond the printed 45, and they behave very differently.
| Model | How cards arrive | Deck-wide effect | Notes |
|---|---|---|---|
| **A. Digital-only catalogue entries** (the Field Card seam, `DIGITAL_ONLY_ENTRIES` in `catalogue.ts`) | typed `Herb` entries beside `FIELD_CARDS`; `CATALOGUE` grows, `PRINTED_CARDS` does not | none on XP, level ladder, research, knowledge check, garden, `masteryTotals`, "whole deck" achievement | Cards would be readable and discoverable but structurally unable to be learned, mastered, or pay XP (`tracksMastery` = printed only). `collection.ts` needs a declared collection id or `collectionOf()` silently files them in Collection 01. Seed Shelf eligibility and scanner matching DO change (below) |
| **B. Printed-deck expansion** (`herbs.json` via `build_deck.py`) | 85 more rows in `DECK`/`BACKS` | everything that reads `PRINTED_CARDS` changes (table in section 2) | Contradicts the standing rule that `COLLECTIONS`/`PRINTED_COLLECTIONS` holds one entry until a second deck is really printed. Needs owner ruling on what the 85 are |
| C. Limited profile mode (`limited-profile-eligibility.md`) | a render gate | none | Shows taxonomy, art, habitat, range only. Healing traits, compounds, preparations, parts, taste disabled |
Nothing below is scheduled until the owner picks. Estimates are per model where they differ.

## 1. Integration assessment, by surface
Legend: AUTO = follows from data with no code change; EXPLICIT = needs a named change; DECISION = owner/product.

| Surface | A: digital-only | B: printed | Evidence / note |
|---|---|---|---|
| Collection grid, filters (rarity, season, habitat, status) | EXPLICIT: grid reads printed deck; heading copy "45 cards, Collection 01" in `HerbGrid.tsx` | AUTO for filters; EXPLICIT for heading and any collection claim | Filters read `herb.*` fields; habitat filter needs `HABITAT_ASSIGNMENTS` rows |
| Plant profile page | AUTO route (`generateStaticParams` reads `CATALOGUE`); EXPLICIT data: `FIELD_NOTES`, `SITE_CAUTIONS`, `CARD_SOURCES`, `TRAIT_EVIDENCE`, compounds | same | Staged in `profiles/profiles-85.json`; every source `verified:false`, so nothing cites until a human verifies |
| Healing traits / SafetyNotice | unchanged components | same | Traits render only under existing non-claim framing. Caution layer is `SITE_CAUTIONS`, never `herb.warning` |
| Knowledge check | AUTO excluded (pool = `PRINTED_CARDS`) | AUTO: pool 45 -> 130; `knowledge-check.test.ts` asserts across all cards; asks printed facts only | Needs the 85 transcriptions to stay accurate: they are verified against art |
| Garden / companions | not shown (garden reads printed) | EXPLICIT: needs 3 sprite stages each (`plant-sprites.test.ts` asserts coverage); `PlantSprite` renders nothing when no sprite | 80 sprites missing. Garden copy "the 45 species" in `GardenView.tsx` |
| Scanner / matching (`plant-match.ts`, `card-coverage.ts`) | AUTO: matcher indexes `CATALOGUE`; a confirmable species resolves to its card | AUTO | New cards share a genus with existing ones in 4 cases: Rumex crispus (cards Rumex obtusifolius, acetosella), Plantago lanceolata (P. major), Trifolium repens (T. pratense), Echinacea angustifolia (Field Card E. purpurea). Species-scope is the default so they stay distinct; `card-coverage` tests must confirm. No new genus-wide (`spp.`) overlap. 5 synonym cases need a ruling BEFORE enabling (see `TAXONOMY-NOTES.md`). Do not touch `acceptedGroup`/`pendingCuration` (Goldenrod stays the single `pendingCuration`) |
| Seed Shelf | EXPLICIT/BEHAVIOUR: `isShelfEligible` indexes the whole catalogue, so a scan of any of these 85 species stops offering a packet and offers a card; existing saved packets stay (write-once rows) and derive "grown" once the card is discovered | same | Intended. No migration. A species a player already shelved would show as plantable the first time its card ships |
| Regions / habitats / quest board | EXPLICIT: `HABITAT_ASSIGNMENTS` (hand table keyed by id) needs 85 rows; `region-species.ts` has a hand-curated Georgia list; quest board reads printed deck | EXPLICIT | Draft ranges are "provisional ecology-based"; habitat proposals need owner sign-off (`habitat-proposals.csv`); Georgia rule needs the occurrence run (see `limited-profile-eligibility.md`) |
| Seasonal Field Research | none | AUTO sized by supply (`RESEARCH_POOL = PRINTED_CARDS`); winter supply goes 1 -> 2 (Pine, Yaupon #97), still tiny; `research.test.ts` completability proof must pass | Season mix of the 85: summer 45, spring 23, autumn 16, winter 1 |
| Achievements | unchanged | EXPLICIT/DECISION: `achievements.ts:109` "whole deck" compares to `PRINTED_DECK_SIZE`; stored unlocks persist but new players need 130; habitat/rarity achievements shift | `profile-stats` completion % and `masteryTotals` denominators move |
| XP / level ladder | none (digital-only pays 0) | DECISION: deck XP 8,750 -> 22,975 face value (+14,225); `MAX_COLLECTION_XP` 15,500 -> about 42,475 versus a ladder topping at 15,000 and Field Card thresholds to 14,000 | Rule: extend the ladder upward, never re-tune existing thresholds. Owner/coordinator-owned; not touched |
| Field Cards (XP unlock) | none | DECISION: nine thresholds (600-14,000) would all unlock far earlier relative to collection | |
| Field Pass | no module named "Field Pass" exists in `src/` or `docs/` at this commit | n/a | Not assessable; flagging rather than guessing |
| Totals / progress | hardcoded counts are copy only (SeedShelfView, GardenView, comments); logic derives from `PRINTED_DECK_SIZE` / `CATALOGUE_SIZE` | derived | Grep found no logic literal 45; about 20 test files pin 45/54 and will need deliberate updates |
| Edge-shared sync | AUTO-safe: `herbdex-action` imports only reconcile functions | EXPLICIT: `npm run sync:edge-shared` copies `herbs.json` and `deck.ts`, `research.ts`, `mastery.ts`... into the function; the function must be REDEPLOYED or server mastery/research recomputes against 45 cards | `edge-shared.test.ts` fails on drift |
| Leaderboard | unchanged (species-set scoring) | species count pool grows; SQL mirror unaffected | |
| Performance / images / storage | `public/cards`: 10 MB, 54 entries; 85 more adds about 14-15 MB; `herbs.json` 64 KB -> about 185 KB and `sprites.json` 84 KB -> about 215 KB, both statically imported into client JS | same | Prefer chips for strips (existing rule); grid uses 400px thumbs; no lazy-loading change needed; re-measure with the existing method, do not assume |
| Collection structure | EXPLICIT: declare a digital collection like `FIELD_CARDS_COLLECTION`; copy may not claim a second printed deck | DECISION | `COLLECTIONS` rule in CLAUDE.md; `collection.test.ts` |

## 2. What auto-supports vs what needs an explicit change (summary)
AUTO (data-driven once a card exists): static routes, matcher indexing, shelf-eligibility flip, knowledge-check pool (B), research pools (B), filters (given habitat rows), XP derivation (B).
EXPLICIT: card rows (`build_deck.py` for B; typed entries for A), `HABITAT_ASSIGNMENTS`, profile layer files (`FIELD_NOTES`, `SITE_CAUTIONS`, `CARD_SOURCES`, evidence), sprites and `sprites.json`, derivative images, collection declaration, copy that says 45/54, tests that pin counts, edge sync + redeploy (B), source registry entries with `verified:true`.
DECISION: model A/B/C; collection id; ladder extension; achievements; scanner enablement for the 5 synonym cases; whether `Healing Traits` go live on any card before review.

## 3. Proposed sequence
Categories: A = automated (script run, no judgement); B = Claude implementation (code, tests); C = asset creation (human or generative); D = research gaps; E = human approval. Estimates are working days for one lane, excluding review queue time.

| Step | Work | Cat | Effort |
|---|---|---|---|
| 1 | Owner picks model A, B or C and a collection declaration | E | 0.5 d (decision) |
| 2 | Qualified botanical + medicinal-safety review of the 85 (P1 hazards first: 57 cards; then P2, P3) | E | reviewer-dependent; weeks |
| 3 | Taxonomy rulings: 5 synonym cases, 14 unchecked-POWO names; decide scanner stance | E | 0.5 d + reviewer |
| 4 | Fill research gaps: 25 missing cautions, 41 missing look-alikes, 4 habitats, 1 identification, 82 cards with NOT_FOUND items, Usable Parts Guide PDF, unverified sources | D | 3-5 d research + human verification of 372 sources |
| 5 | Approve art: 62 cards' approval not recorded; licence records; ruling on #57-61 sprite approval conflict | E | 1 d owner |
| 6 | Create missing art: 6 main cutouts, 10 card bases and 75 tall previews if wanted (not read by app) | C | 2-4 d |
| 7 | Author 85 sprite modules (80 new + 5 reviewed), each 3 stages with named gesture, then `build_sprites.py`, `audit_sprites.py` | C then A | 15-25 d authoring; 0.5 d build |
| 8 | `build_deck.py` rows (B) or typed entries (A), run `--source`/`--only`, `build_chips.py` | B then A | 2 d (B) / 1 d (A) |
| 9 | Habitat assignments, region lists, source registry, `FIELD_NOTES`/`SITE_CAUTIONS`/`TRAIT_EVIDENCE` from `profiles/` (only the reviewer-approved subset) | B | 3-4 d |
| 10 | Update count-pinned tests/copy; matcher/coverage tests for the 4 shared-genus cases; shelf-flip test | B | 2-3 d |
| 11 | (Model B only) ladder extension, achievements, research sizing, edge sync + redeploy | B + E | 3-4 d + owner |
| 12 | Feature-flagged rollout: old and new rules coexist, flag off until owner sign-off; browser/contrast/perf re-measure | B | 2 d |
Critical path: steps 1 -> 2 -> 4/5 -> 9. Step 7 is the longest and independent of review. Shipping a subset (per-card flag) is possible: the review queue is per card.
