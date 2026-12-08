# Feature recovery matrix - restore/v1, gate 1

Baseline (approved look): `checkpoint/original-live-ui` = e3a5d4ed (what plantdex.online serves).
Modern line (logic, native, security): `checkpoint/native-latest` = 9a41b9eb, which is where `restore/v1` starts.
Rule used throughout: **restore the original component and style, then adapt the modern behaviour to it.** Nothing is restyled
toward the d2 / Enchanted Herbarium tokens, and no new design system is introduced. The baseline renders are in `baseline/`
and were checked against the owner's iPhone Safari screenshots of the live site (same look).

What actually made the modern line look worse was not the components but five global moves, so those are reverted first
(they are shared, so they apply to every screen, but they are the original values and not new ones):

| Global | Original @ e3a5d4ed | Modern @ 9a41b9eb | Restore |
|---|---|---|---|
| `body` ground | four-layer plum radial wash on `--page-bg` | flat `--d2-plum-950` | original body background |
| `[data-page-theme]` + `.page-atmosphere` layer | nine named themes, striped top rule, lit upper/lower thirds | one flat colour | original theme table and layer |
| `--color-gold-500/400/300` | `#ffd54a / #ffe27a / #fff0b3` | muted `#e3bd62 / #ecd079 / #f3e1a6` | original gold |
| `nav-bar` | `--color-brand-nav` solid plum, violet line, line icons | flat `d2-plum-900`, pixel PNG glyphs | original bar + `PlantdexIcon` line icons |
| gold-to-pink primary key | `bg-gradient-to-r from-gold-500 to-pink-accent` pill | retired by an attribute selector (flat gold, square) | left retired app-wide; re-asserted only under `[data-restore]` on the three restored screens (other screens untouched) |

## Screens in scope

### Plant Profile (`/herbdex/[herbId]`)
| | Original (e3a5d4ed) | Current (restore/v1 start) | Keep from modern | Plan |
|---|---|---|---|---|
| Page shell | `herbdex/[herbId]/page.tsx`, `HerbDetail.tsx` `<main px-4 py-8>` | `pd-page` flat plum, `StickyAction` bar | `HerbDetail` branching (locked / Field Card / XP-unlocked / revealed / discovered), celebration dialog placement, knowledge check mount | restore original shell; remove the sticky bar (its job moves into the hero panel) |
| Card display | `game/SpeciesHero.tsx` + `herbdex/CardFlip.tsx` ("Show card back" pill) | `CardFlip size=hero`: compact card + Front/Back/Enlarge segmented control + zoom dialog | V1.2 centred card proportions, Front/Back + Enlarge, zoom `<dialog>`, no card shrinking for controls | keep modern `CardFlip`; restyle the three controls as small pills under the card; card gets the original drop shadow, no flat band |
| Character panel | `SpeciesHero`: plum `character-panel`, pixel confetti, gold-plate name, `RarityMeter`, companion on `PixelIsland`, gold `mastery-ribbon`, `uses-tiles`, "Explore full plant profile" CTA | ivory identity block (`pd-ident`) + ivory "Medicinal uses" list | companion placeholder when no sprite (`companionAvailable`), printed-warning children slot, Garden/Journal links, `traitLabel`/glossary | **restore the original panel**, add: 3-step mastery badges (gold when mastered), ONE next action (learn / find again / view companion), warnings slot above the uses, whole printed Healing Traits list in a disclosure, Safety link |
| Growth state | `GrowSpriteCta` | `GrowSpriteCta` + learned blurb | `growCtaLabel` | words in the identity line; the CTA becomes the single action button |
| Educational sections | `ProfileTabs` (ivory field guide in a wooden frame) | same, `eh-reading` tokens | printed statements, sources/evidence, review status, safety notice (`#safety`) | unchanged content; the framed ivory field guide is the original treatment and stays below the panel |
| Safety | `SafetyNotice` standard | + `id="safety"` anchor | anchor | kept; linked from the panel |
| Mystery / locked | `LockedHerb`, `LockedFieldCard` | `pd-pad` wrappers | all | unchanged logic |

### Collection (`/herbdex`)
| | Original | Current | Keep from modern | Plan |
|---|---|---|---|---|
| Header | `CollectionHeader` (avatar, name, Lv pill, gradient XP bar with diamond, 3 pixel stats, "Found -> learned...") | same component but wrapped in `panel`, folded behind "Your progress" | `progressionSubtext`, `XpMilestones`, `resolveProfile` avatar | unfold, original markup (no panel box) |
| Status control | gradient segmented pills All / Found / Learned / Mastered with counts | text tabs + hairline segbar | stage filters | restore the pills; add two gameplay stages the data supports: **Not learned yet** (found, not learned) and **Ready to master** (learned, not mastered) in the filter sheet |
| Sub-tabs | none | Cards / Seed Shelf / Journal | all three | restyled as pills in the original voice |
| Search + filters | rounded search + `<details>` filters | search + Filter sheet + 2/3 column toggle | sheet (stage, encounter rate, season, habitat), session-restored view, 2/3 toggle | original round search + pill tools; "Showing: ..." line with a Reset button |
| Card tile | `HerbCard`: `RarityAura`, gilt `card-frame`, foil, number + stage chips drawn ON the art | flat `d2-card`, pips | foil, aura, stage as word + diamonds | original tile; number and stage move to the footer (OUTSIDE the printed art); mastered footer is gold |
| Mystery card | `MysteryCard` with the species' own silhouette | `UndiscoveredBack` | **no identity leak** | original pink gradient mystery face with a generic keyhole (new `anonymous` prop; no sprite) |
| Collections bar | n/a | `ExpansionJumpBar` / `ExpansionSection` (Collection 01, Expansion draft gating, overall) | all gating | untouched (TEST); sits under the "Identify a plant" line |
| Field Cards | band under the grid | same | separate band, XP-gated copy | untouched |
| Recent finds / research / board | below header | below grid | all | below the grid (keeps the header compact) |

### Home (`/`)
| | Original | Current | Keep from modern | Plan |
|---|---|---|---|---|
| Header | crest, "45 illustrated species", tagline, sprout divider, four named companions, buy key, loop line, two buttons, card fan | crest shrunk, dusk pixel scene replaces it for new/returning players | `HomeFirstTimeGate` (new / returning split), `firstQuestActions` copy (sign-in note), `COLLECT_REQUIREMENTS`, `homeStateFor` / `homeCandidates` / `homeWaiting` | original header for everyone; the gate swaps only what sits under it |
| New player | (same page for everyone) | `FirstTimeHome` dusk scene | first-find badge goal, "What counts as a find?" | ONE gradient "Find my first plant" key, a one-line explanation, a 3-stage growth example (Dandelion sprite), starter goal |
| Returning | (same page) | `ReturningHome` dusk scene | selectors above, `fieldCardProgress`, `progressForTask`, `recentFinds` | level + compact gradient XP bar, ONE contextual objective with its card and companion on the island, companions row, one milestone, Field Research link |

### Navigation (all screens)
Original six tabs with line icons -> modern five pixel-PNG tabs. Restored: the original bar and `PlantdexIcon` line icons, five
destinations (Home, Collection, Scan, Garden, Explore; Explore = compass), a distinct raised round Scan key. Kept: `--d2-nav-total`
publishing (native safe area, StickyAction and footer clearance), `also` routes lighting Garden and Explore, 320px fit.

## Modern functionality that must survive (checked per screen)
Native safe areas (status scrim, Home-indicator padding, no sideways pan); camera provenance and scanner eligibility (Scan untouched);
consent and local-progress notices; sequential celebration (`EarnedMomentHost`, discovery dialog stays mounted in `HerbDetail`);
collections bar and expansion draft gating; Field Cards (XP unlock is not discovery); progress per collection; knowledge-check
logic (`tracksMastery`); companion placeholders; duplicate protection (idempotent reducers). None of those modules is edited.

## Other screens (not restored at gate 1; rows only)
| Screen | Files changed since baseline | Plan after gate 1 |
|---|---|---|
| Profile `/profile` | `components/profile` 10 files (+238/-71), Field Pass | forward-port the original hero onto Field Pass; separate gate |
| Garden `/garden` | `components/garden` 2 files (+226/-153) | original scene styles, keep moment gating |
| Explore `/learn` | `app/learn` 3, `components/learn` 3 | original Learn menu, keep Quests/Journal entries |
| Scan `/scan` | `components/scan` 17 files (+1794) | restyle only; logic is the native-camera work, do not touch |
| Journal | 1 file | trivial |
| Leaderboard | `components/leaderboard` (+128/-116) | original podium, keep opt-in |
| Quests / Seasons / Seed Shelf | 6 / 1 / 1 files | restyle only |
| Account / Auth | 5 + 2 files | restyle only; consent flows unchanged |
| Field Research | 1 file | trivial |
