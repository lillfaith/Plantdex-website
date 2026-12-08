# Expansion integration plan, cards #57-141 (plan only; nothing built, activated or assigned)

Revised 2026-12-08 for two owner decisions: (1) **modified Option B** is the long-term architecture; (2) **card releases are decoupled from Garden companion sprite completion**. Planning documents only: no app code, collection id, activation, sprite, deployment or production change. The original 45-card App Store launch remains the priority; nothing here is scheduled ahead of it, and every app change below ships behind a flag that is off.

Unchanged and binding: every printed statement (traits, compounds, parts, preparations, names, taste/aroma, encounter, stats, icons, art) is preserved; every evidence classification and safety flag in `profiles/` and `research/` is preserved and never upgraded; nothing is human-verified; **all 85 remain release-blocked until a qualified human botanical and medicinal-safety review signs each one off.**

## 0. Owner decisions recorded
| Decision | Status |
|---|---|
| Architecture: modified Option B (real-world discoverable collectibles with full discovered -> learned -> mastered progression, normal XP, knowledge check, companion growth) | DECIDED |
| Digital collection membership independent of physical deck availability | DECIDED |
| XP-unlocked Field Cards (#48-56) stay a separate category, unchanged | DECIDED |
| Companion sprites are NOT an activation prerequisite; placeholder "Companion coming soon" | DECIDED |
| Optional profile content does not block release; safety, identification, accuracy and human-review gates do | DECIDED |
| Collection id / name for #57-141 | OPEN (not assigned; written below as `<COLLECTION_02>`) |
| XP ladder extension values, collection-level achievements | OPEN (owner) |
| Taxonomy rulings #107, #116, #123, #124, #126; sprite-approval conflict #57-61; art approval for 54 cards | OPEN (owner) |

## 1. Target architecture (modified B)

### 1.1 Two orthogonal facts per card: KIND and PHYSICAL AVAILABILITY
Today one fact does two jobs: `PRINTED_CARDS` means both "progression-bearing collectible" and "exists in a printed deck", and `tracksMastery()` is `getPrintedCard()`. The plan splits them.
- **`kind`**: `collectible` (camera-discoverable; discovered -> learned -> mastered; pays XP; in knowledge-check pool, research supply, Garden) or `fieldCard` (XP-unlocked, the existing #48-56 behaviour, untouched: pays 0 XP, no learning/mastery, own locked state).
- **Collection**: each card declares one collection; `COLLECTIONS` gains `<COLLECTION_02>` as a *digital collectible collection*. Collection 01 and Field Cards keep their ids.
- **Physical availability** lives on the collection, not the card: `physical: { status: 'in-print' | 'not-printed' }` (no dates, prices, scarcity or preorder fields; CLAUDE.md commerce rules). Collection 01 = `in-print`; `<COLLECTION_02>` = `not-printed` until manufactured. Only `in-print` collections may show `DeckCta`/shop copy or "physical card" wording; a not-printed card page never claims a buyer holds the card.
- `tracksMastery(id)` becomes `kind === 'collectible' && isActive(id)`; every consumer of `PRINTED_CARDS` that means "progression" (XP, `masteryTotals`, `KNOWLEDGE_CHECK_POOL`, `RESEARCH_POOL`, garden, achievements) reads `COLLECTIBLE_CARDS`; anything that means "the physical deck" (shop, `/start` deck copy, `KNOWN_CARD_ISSUES` "your card is wrong" notes) reads the physical flag.
- CLAUDE.md rule "nothing may claim a second collection exists" is re-scoped at implementation to "nothing may claim a second **printed** deck exists"; `collection.test.ts` keeps `PRINTED_COLLECTIONS` at one and adds a test that a not-printed collection never renders shop/physical copy. (Rule edit requires the owner's sign-off in that PR.)

### 1.2 Data source
`build_deck.py` remains the only writer of card data. It gains a collection dimension (`DECK` rows carry `collection`), and the 85 rows are **generated from the staged records** (`records/batch-*.json`, already verified against the art) by a new pipeline step rather than hand-typed. `herbs.json` stays generated, never hand-edited. Supplemental layers (`FIELD_NOTES`, `SITE_CAUTIONS`, `CARD_SOURCES`, `TRAIT_EVIDENCE`, habitat assignments) are emitted only for content a reviewer has approved; unverified sources are never cited.

### 1.3 Incremental activation of individually approved species
- `src/data/active-expansion.json` (generated from a reviewed, owner-signed list) names activated ids. A card not on it is **absent from the built catalogue**: no route, not in totals, not in the matcher, not in Seed Shelf eligibility, not in research supply. So an unapproved card cannot leak partially.
- Activation is additive and per card (waves). A whole-feature flag (`NEXT_PUBLIC_EXPANSION`, default off) gates the lot; TEST first.
- Server: `npm run sync:edge-shared` carries the same list to `herbdex-action`; the function must be redeployed with each wave or server mastery/research recompute against the old set (`edge-shared.test.ts` catches drift, not a stale deploy).
- **SQL allow-lists:** `0013_leaderboard_integrity.sql` hard-codes card ids in `array[...]` predicates (lines ~26, 86, 110). An activated expansion species would be rejected or unscored there. Each wave therefore needs a TEST migration (and, after owner approval, production) that reads the active list or extends the arrays. Audit 0014/0016-0019 for the same pattern at implementation.

### 1.4 Camera-required discovery
Expansion collectibles are discoverable **only** through the capture-gated scan path (camera capture -> identify -> receipt -> `confirm_scan` -> discovery; 0016 enforcement). No `DiscoverPanel` two-tap path, no library-photo path (library stays identify-only), no reveal-to-discover. Reveal may still open reading only after review approves it, never discovery. Learning (printed facts only) and mastery (`SIGHTINGS_FOR_MASTERY`) are the same rules as Collection 01.

### 1.5 Progress: per collection and overall
- `profile-stats`/`ProgressHeader` gain per-collection completion and an overall figure; existing surfaces that show "collection %" keep meaning **Collection 01** by default so a returning player at 45/45 does not see their completion drop to 35% on activation day.
- XP: normal card XP (face value from the card, as Collection 01). The level ladder is **extended upward only**; existing thresholds and Field Card thresholds (600-14,000) are untouched (`progression.test.ts`). Field Cards will unlock earlier in a player's journey once more XP exists; documented, accepted unless the owner says otherwise.
- Achievements: existing predicates (e.g. "whole deck", `achievements.ts:109`) are pinned explicitly to Collection 01 so they mean the same thing tomorrow; collection-level achievements for `<COLLECTION_02>` are an owner decision, not invented here.

### 1.6 Backward compatibility with existing player data
Additive only. Stored state keys herb ids (scientific-name ids, distinct from all 54 existing ids); no field is renamed, so `STORAGE_VERSION` does not change. Recorded achievements, mastery and research completions are never revoked (they are recorded, not recomputed). Seed Shelf rows stay write-once; a shelved species that becomes an active card shows as "grown" once discovered by camera (existing derived rule; no migration). Server tables are keyed `(user_id, herb_id text)` with no deck foreign key; only the SQL allow-lists in 1.3 need changing. Account export/deletion unchanged.

### 1.7 Companion decoupling (owner, 2026-12-08)
- **Stage is already independent of art.** `stageForState()` derives the growth stage from mastery; nothing stores a sprite. So the player's earned stage exists whether or not a sprite does.
- **Fallback:** `PlantSprite` currently `return null`s with no sprite (`PlantSprite.tsx:89`). Add `companionAvailable(id)` = manifest entry exists in `sprites.json`. When false, Garden beds, `GrowthSprite`, `GardenPreview`, `RecentFinds`, `CardShowcase`/`SpeciesHero` render ONE shared, hand-authored pixel **planted-seed** placeholder (a marked mound in the existing sprite style), captioned "Companion coming soon", with the earned stage still printed in words (e.g. "Learned - companion coming soon"). A seed **packet** is deliberately not used: packets mean "Seed Shelf, no card" and the code keeps the two unconfusable.
- **Automatic swap:** when an approved sprite is built, its manifest entry appears and the same components render the real sprite at `stageForState()`; no rediscovery, no XP, no re-learning, no stored flag, no migration.
- Avatar/sidekick pickers list only species with sprites (`resolveProfile` falls back as today), so no badge ever shows a placeholder.
- `plant-sprites.test.ts` coverage assertion changes from "every card has a sprite" to "every card has a sprite OR is declared placeholder-pending", and Collection 01 stays fully covered.
- Placeholder: 1 small pixel asset, hand-authored through `build_sprites.py`, audited by `audit_sprites.py`; not generative.

## 2. Release gates: CARD track vs COMPANION track
**Card activation requires (per card):** (1) printed transcription verified against art [done for 83; #123/#124 unfinished under taxonomy hold]; (2) owner art approval + licence record [23 done, 54 pending among review-ready cards]; (3) taxonomy settled for scanner identity [5 on hold]; (4) >= 3 sourced identification features [84/85]; (5) for Priority-1 hazard cards, a reviewer-approved species-specific caution [2 P1 cards lack any proposed caution]; (6) qualified botanical + medicinal-safety review sign-off, including whether a P1 card needs a look-alike entry [24 P1 cards have none: reviewer decides]; (7) web derivatives built by existing scripts; (8) owner per-card activation.
**Does NOT block a card:** companion sprites, habitat prose (4 cards; ship unassigned in habitat filters until added), look-alikes on non-P1 cards, regional range sign-off (no regional claim shown until signed off), NOT_FOUND claim follow-up, unverified supplemental sources (stay uncited, supplemental text withheld until verified), glossary extensions, main cutouts, tall previews, card bases, pixel icons, decorative previews.
**Companion track (independent):** sprite module authored to the standards in section 5 -> built -> audited -> owner approval -> manifest entry -> auto-appears.

Current counts (from `expansion-readiness-85.csv`, columns `card_track`, `card_gates_open`, `companion_track`):
| Card track | Cards |
|---|---|
| CARD-REVIEW-READY (only universal gates open: review, owner approval, automated assets, architecture; 54 also need art approval) | 77 |
| CARD-NEEDS-REQUIRED-CONTENT (#62 and #135: P1 caution; #100: identification features) | 3 |
| CARD-HOLD-TAXONOMY (#107, #116, #123, #124, #126) | 5 |
| Companion track | |
| COMPANION-NOT-STARTED (placeholder at launch) | 80 |
| COMPANION-CONFLICT (#57-61 approval ruling) | 5 |

## 3. Revised sequence, effort and critical path
Categories: A automated; B Claude implementation; C asset creation; D research; E human approval. Working days, one lane, excluding review queue time. All B work starts **after the 45-card launch is stable** (or strictly behind an off flag on an isolated branch) and is TEST-only.

| Step | Work | Cat | Effort | On card critical path? |
|---|---|---|---|---|
| 1 | Owner: collection id/name, ladder-extension values, collection achievements yes/no | E | 0.5 d | yes |
| 2 | Qualified review, wave 1 first (the 23 review-ready cards with approved art), then the rest | E | reviewer-dependent, weeks | **yes (longest)** |
| 3 | Owner art approval + licence records for 54 cards; #57-61 sprite ruling | E | 1 d | yes for those cards |
| 4 | Taxonomy rulings, 5 cards | E | 0.5 d + reviewer | only those 5 |
| 5 | Required research: P1 cautions #62, #135; identification #100 | D | 0.5-1 d (+ reviewer) | only those 3 |
| 6 | Architecture: kind/collection/physical split, `COLLECTIBLE_CARDS`, `tracksMastery` | B | 3-4 d | yes (parallel with 2) |
| 7 | Activation list + flag + build-time filtering + edge sync | B | 1.5-2 d | yes (parallel with 2) |
| 8 | Camera-only discovery for collectibles + SQL allow-list migration on TEST | B | 1.5-2 d | yes (parallel with 2) |
| 9 | Per-collection/overall progress, ladder extension, Collection-01-pinned achievements | B | 2-3 d | yes (parallel with 2) |
| 10 | Companion placeholder + auto-swap + test change | B (+C 0.5 d placeholder) | 1-1.5 d | yes (parallel with 2) |
| 11 | Reusable pipeline: records -> `DECK` rows generator, `--collection`, readiness/inventory scripts parameterised | B | 2 d | yes (parallel with 2) |
| 12 | Count-pinned tests/copy, matcher coverage (4 shared-genus cases), shelf-flip test | B | 2-3 d | yes (parallel with 2) |
| 13 | Per wave: `build_deck.py --only`, `build_chips.py`, emit approved layers | A | 0.5 d per wave | yes |
| 14 | Per wave: flagged TEST rollout, browser/contrast/perf re-measure, edge redeploy + SQL on TEST, owner sign-off; production only with explicit approval | B + E | 1-2 d per wave | yes |
| 15 | Optional content: look-alikes (41), habitat prose (4), regional sign-off, source verification (372), NOT_FOUND follow-up | D/E | 3-5 d + verification, incremental | **no** |
| 16 | Companion sprites: 80 new + 5 conflict, in batches of ~10 to the section-5 standard | C then A | 15-25 d authoring | **no** |
| 17 | Decorative assets: 6 cutouts, 75 tall previews, 10 card bases, pixel icon approvals | C/E | 2-4 d | **no** |

**Critical path to wave 1:** max(step 2 for wave-1 cards, steps 6-12 = **13-17.5 d of B**) + steps 13-14 (~1.5-2.5 d) + step 1. Previously the Garden-complete path included 15-25 d of sprite authoring; that is now entirely off the path (step 16 runs in parallel and lands card by card). Realistically the qualified review, not engineering, sets the date.
**Totals by category (revised):** A ~0.5 d per wave (~1.5-2 d for all); B 13-17.5 d once + 1-2 d per wave; C 0.5 d placeholder on path, 17-29 d off path; D 0.5-1 d required, 3-5 d optional; E owner ~2.5 d + reviewer weeks.

## 4. Reusable import and asset-processing pipeline (for future collections)
Stages already exist as scripts in `scripts/content-prep/`; implementation parameterises them by `--collection` and card range rather than #57-141 literals:
1. `validate.py` (transcription records) -> 2. `validate_research.py` (research return) -> 3. import (unmodified copies under `research/`) -> 4. `build_profiles.py` (seven-layer profiles; no status upgrades) -> 5. `build_asset_inventory.py` -> 6. `build_readiness.py` (card track + companion track) -> 7. NEW records -> `DECK` rows generator -> 8. `build_deck.py --only` -> 9. `build_chips.py` -> 10. approved-layer emitter -> 11. activation list. Steps 1-6 never touch the app; 7-11 run only for owner-approved cards. Every stage is deterministic and re-runnable; no stage generates artwork.

## 5. Companion sprite production standard (reusable)
Each species: one `scripts/sprite_sources/<id>.py`, three stages (sprout, growing, flowering) plus idle sheet, built by `build_sprites.py`, passing `audit_sprites.py` with no arguments. Checklist, from CLAUDE.md "Animated plant portraits":
- A named trademark gesture from the plant's own botany; no two species share one; nothing implies a medicinal effect.
- Frame 0 is a complete, dignified resting pose and ONE connected piece (flood-fill audit).
- Face placement measured from the assembled art (`_face.py`), never inferred; blush at `mouth_dy - 1`; mouth at 4 on a 7-row face.
- `_flowerhead.py` for round organs only; disc-in-ring species stack two heads with `face_dy` offset; where an organ cannot carry a face, the face goes immediately below it.
- Shared `FACE_PALETTE` untouched; each species owns a hue (leaves >= 34 deg from own flower; midtone saturation capped); spread against the existing 54.
- Frame counts in `SUPPORTED_FRAME_COUNTS`; manifest records the frame-0 ink box; `FRAME_FILL` re-measured if any sprite is wider.
- No potted or cultivated framing for wild species; no detached parts at rest.
- Never run the audit beside the test suite; always run the plain build before committing (not `--preview`).
- Batch of ~10 species per review; owner approves each batch before its manifest entries ship. Draft sprites for #57-61 must be moved into this layout and pass the audit before approval.

## 6. Decisions still the owner's
Collection id and display name; ladder-extension thresholds; collection achievements; taxonomy rulings (5); art approval (54) and the #57-61 sprite ruling; wave composition and order; whether reviewer-approved supplemental cautions accompany printed wording on each card; production migrations for the SQL allow-lists.

## Appendix A. Surface-by-surface assessment (from the read-only audit at `845a35ec`)
Column "A: digital-only" is SUPERSEDED (owner chose modified B, 2026-12-08); kept because it records how the Field Card seam behaves, which stays unchanged.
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

