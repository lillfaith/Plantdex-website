# Restore gate 1 - Plant Profile, Collection, Home

Owner verdict (2026-12-08): the live site at e3a5d4ed is the approved look; the d2 / Enchanted Herbarium line looks worse. This gate
restores the original presentation of three screens over the modern logic. It is not a redesign and adds no features.

Images (revision 2, re-rendered): `compare-*.png` = live baseline (left) vs restored (right), 390x844 @2x, with the IDENTICAL seeded
localStorage on both sides by the same script: ZERO = empty; SIX = 6 finds, 2 learned, 1 mastered (Dandelion; one sighting). The
profile is Dandelion mastered. (`../baseline/` is the first-pass set with the older 3-learned state; kept for the record.) `restored-320-*.png` = restored at 320.
Seeded through localStorage; the sequential celebration card is hidden for the screenshots only. No horizontal overflow at 320 or 390
(measured, `scrollWidth == innerWidth`) on all three screens.

## Restored, and from where (all @ e3a5d4ed unless noted)
- **Global ground**: `body` plum radial wash, `[data-page-theme]` table, the `page-atmosphere` lit layer, original gold tokens
  (`#ffd54a` family), original solid `nav-bar` (`globals.css`).
- **Navigation** (`SiteNav.tsx`): original bar and `PlantdexIcon` line icons; five destinations Home, Collection, Scan, Garden, Explore
  (Explore = the original compass icon); Scan is a raised round gold-ringed key in the centre, inverting to solid gold when current.
- **Home** (`app/page.tsx`): original crest, "45 illustrated species", tagline, sprout divider and four named companions for everyone
  (`HomeFirstTimeGate` now swaps only what sits under them). `FirstTimeHome` / `ReturningHome` rewritten in the original voice.
- **Collection** (`app/herbdex/page.tsx`, `CollectionHeader`, `HerbGrid`, `HerbCard`, `MysteryCard`): a card album first. The original
  player header is kept (gradient XP bar with diamond, three pixel-icon counts) but COMPACT: avatar/name/Lv in one row, bar, a tight
  counts row; the XP sentence and the "found -> learned" line are screen-reader only. The first cards start at about y=370 CSS px, so
  they show in the first 390x844 viewport, and the tabs/filter row sits above y=390 at 320 (inside 568 minus the bar), gradient segmented status pills, round search, original tile (rarity aura, gilt frame, foil).
- **Plant Profile** (`game/SpeciesHero.tsx`, `HerbDetail.tsx`): original plum `character-panel` with confetti, gold-plate name,
  companion on its floating island, gold mastery ribbon (now on the panel's top edge, in the first view), `uses-tiles`, "Explore full plant profile". Original flat-bar-free page.

## Modern behaviour kept on top
- Profile: V1.2 centred card with the small Front/Back + Enlarge controls (card never shrinks for them); three mastery badges
  (gold when mastered); ONE next action (learn / find it again / view companion) inside the panel; printed warnings directly under the
  identity and above the uses; the whole printed Healing Traits list one tap away, framed once as tradition; Safety link to `#safety`;
  Garden and Journal links; companion placeholder when no sprite. Printed statements, sources, evidence and review status are
  unchanged (`ProfileTabs`, `SafetyNotice`).
- Collection: sub-tabs (Cards, Seed Shelf, Journal); compact filter sheet (stage, encounter rate, season, habitat), 2/3 column toggle,
  session-restored view, a visible "Showing: ..." line with Reset; two new gameplay stages **Not learned yet** and **Ready to master**,
  both derived from `learned`/`mastered`, so no new data; collections bar and expansion-draft gating (`ExpansionJumpBar`,
  `ExpansionSection`, untouched, TEST); Field Cards stay a separate band; stage word, three diamonds and the card number now sit in the
  footer OUTSIDE the printed art, and a mastered footer is gold; face-down cards use the original pink gradient with a generic
  keyhole (new `MysteryCard anonymous`), so a tile no longer shows the species' silhouette.
- Home: new player gets ONE gradient "Find my first plant", the sign-in/identify note from `firstQuestActions`, a three-stage Dandelion
  growth example, the First Find goal and "What counts as a find?". Returning gets level + compact gradient XP bar, ONE objective
  chosen by `homeStateFor` with its card and companion on the island, companions row, one Field Card milestone, Field Research link.
- Untouched: reducers, XP, knowledge check, celebration host, scanner, consent/notice components, native safe-area handling (the nav
  still publishes `--d2-nav-total`, padding uses `env(safe-area-inset-bottom)`), `agents/ownership.json` areas.

## Tests
`npx vitest run`: 200 files / 3158 tests pass; `tsc` and ESLint clean. Four tests pinned the flat design and were rewritten to the
restored decisions (`page-themes`, `field-cards` stage marker, `locked-card-art`, `collection-first-paint`). No full `verify` at this gate.

## Deviations, and why
1. Nav labels: the original had six tabs; five by the owner's instruction. Journal and Learn live under Explore (the `also` routes).
2. The gradient primary key is re-asserted only under `[data-restore]` (the three screens). Elsewhere the d2 rule that flattens it still
   applies, so other screens are unchanged except for the global ground, gold tokens and nav.
3. The Collection header is the original made compact (see above); the Leaderboard pill, recent finds and Field Research row moved
   below the grid. The baseline's first-quest box for an empty collection also sits below the grid now.
4. Plant Profile keeps the framed ivory field-guide tabs below the panel (the original treatment, not a full ivory page).
5. Home for returning players has no original equivalent (the live page was identical for everyone); it is built from original parts.
6. Not done at this gate: Profile (`/profile`), Garden, Explore, Scan, Journal and Leaderboard are still the modern styling.
