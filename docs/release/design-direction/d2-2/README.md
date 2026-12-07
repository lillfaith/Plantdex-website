# PlantDex D2.2: final art-direction pass (MOCKUPS ONLY)

**Authoritative design branch: `design/d2-2-final`.** Every image in this folder is a static HTML mockup rendered in
headless Chrome and labelled "MOCKUP: design exploration, not the app". No app code, no build, no deploy, no merge to
app branches; production and frozen builds are untouched. D2.1 remains the approved foundation (nav architecture,
progression actions, state coverage, a11y intent); D2.2 is a targeted art-direction pass on top of it.

## Start here
| What | Where |
|---|---|
| Which images are FINAL / SUPERSEDED / REFERENCE | `INDEX.md` |
| Shared tokens + component definitions | `d22-system.css`, `d22-system.md` |
| Returning Home (6 states, priority rule) | `home/README.md`, `home/png/` |
| Collection, Field Pass, Plant Detail, ID results, Journal / Seed Shelf / Field Board | `b/` (agent B; measurements in `b/verify.md`) |
| Garden, Reveal + storyboard, Explore | `c/` (agent C) |
| Before / after vs D2 and D2.1 | `compare/png/` |
| Contact sheets, one per review area | `contact/` |
| Mobile clearance, reflow, states, focus (MOCKUP measurements) | `mobile-verification.md`, `mobile/png/` |
| Behaviour not tested on real hardware | `UNTESTED-ON-HARDWARE.md` |

Sizes: 390x844 (DPR 3, 34px simulated home-indicator inset) and 320x568 (DPR 3, no inset), individual full-res PNGs.

Rebuild (Python 3 + Playwright + Chrome): `tools/build_home.py`, `tools/verify_mobile.py`, `tools/build_compare.py`,
`tools/build_contact.py`, `tools/build_index.py`; B and C have their own `b/tools/`, `c/tools/` (see their READMEs).

## Review focus, where to look
| Brief § | Screen | FINAL images | Before / after |
|---|---|---|---|
| 3 | Returning Home, six states | `home/png/home-{1-new,2-first-find,3-learning,4-mastery,5-research,6-collector}-{390x844,320x568}.png` | `compare/png/compare-home-*.png` |
| 4 | Collection 390 + 320 | `b/png/10a..10d-*` | `compare-collection.png`, `compare-collection-320.png` |
| 5 | Garden empty / discovered / learned + sprite scale | `c/png/garden-*` | `compare-garden-*.png`, `c/png/garden-compare-d2-d21.png` |
| 6 | Reveal + storyboard | `c/png/reveal*` | `compare-reveal*.png`, `c/png/reveal-compare-d2-d21.png` |
| 7 | Field Pass | `b/png/20a..20b-*` | `compare-field-pass*.png` |
| 10 | Likely + ambiguous results (+ photo review fix) | `b/png/40a..40f-*`, `41a..41g` | `compare-id-*.png` |
| 9 | Explore | `c/png/explore*` | `compare-explore*.png`, `c/png/explore-compare-d21.png` |
| 8, 11 | Plant Detail polish; Journal / Seed Shelf / Field Board | `b/png/30*`, `b/png/5*` | `compare-plant-detail.png`, `compare-field-board.png` |
| 12 | Navigation + mobile | `mobile/png/*`, nav in every screen | `mobile-verification.md` |

## Decisions
### Retained from D2.1 (approved foundation, unchanged)
- Five destinations Home / Collection / Scan / Garden / Explore; Profile via the avatar; gold Scan key raised in the
  nav. Names and architecture not reopened.
- Progression actions and their real requirements: discover (camera) -> learn (card check on printed facts only, +50 XP)
  -> master (learned + a later saved sighting, +100 XP). Garden stage mirrors mastery 1:1; no timers.
- Full state coverage for identification (likely, ambiguous, weak, rejected, library-only, expired, failed, offline,
  refusal), consent, account and keyboard states. D2.1 consent/account screens stay REFERENCE (not redrawn).
- Type pair (Fraunces display, Outfit body), pixel sprites at integer scales, deep-purple foundation, ivory for
  botanical reading, lavender for trust decisions, full-width Explore plates, statewide (never "nearby") wording.

### Revised in D2.2
- **System** (`d22-system.*`): five surface tiers replace "one bordered plate"; borders mostly gone; weights lighter
  (700 only for the primary and selected tab); secondary button is an outline; destructive is a red semantic with a
  two-step confirmation (pink is decorative only); selected tab = ivory bar + tinted cell + bold underlined label +
  `aria-current`, so it reads even beside the always-gold Scan key; focus ring flips per ground; selection of an item is
  corner brackets, not a lavender rectangle; bottom clearance is a derived formula, not 140px.
- **Home**: bench-and-meadow hero removed. One framework, six centerpieces built from a real card, sprite, research
  objective or achievements; one primary directly under the centerpiece; "Also waiting" keeps every demoted state
  reachable; deterministic priority rule (new > pending first-find celebration > mastery > learning > research >
  collector) in `home/README.md`.
- **Collection** (B): cards visible from the first screen at 320; compact Cards / Seed Shelf / Journal switch; filters
  in a sheet instead of two permanent rows; stage by diamond shape + word + colour outside the art; undiscovered =
  numbered unrevealed object.
- **Field Pass** (B): ivory passport inside an ornate dark frame, signature card + companion sprite + title + frame +
  avatar + concise level line.
- **Plant Detail** (B): encounter/rarity moved off the card art; stage copy says what remains; long-name case.
- **Identification** (B): photo review shows ONLY the player's photos (the D2/D2.1 "Reference" photo before
  identification is removed; the result shows the card art and labels it as card art). Capture / Identify / Collect
  terminology; previously-discovered, mastery-attempt and auth-pending-context states added.
- **Garden** (C): sprites +33% (the only integer-pixel option of the three compared), flat beds, empty vs occupied
  beds distinct, selection as a light pool + marker, title in the sky, "Master Dandelion" opens the real requirement
  sheet whose action is Open Scan.
- **Reveal** (C): D2's cinematic night shaft back, card 250px and central, companion outside the card, no mound, no
  reward box, no persistent nav, real committed rewards only, new storyboard + reduced-motion frame.
- **Explore** (C): richer full-bleed habitats, no progress bars, counts that say what they count.

### Deferred (needs the owner or a later pass)
- Home priority between mastery and learning (indoor-now vs closest-to-finished) and whether research should outrank
  them. Rename of the "Garden" habitat. Visible bed count in the Garden (capacity implication).
- Real-device verification of everything in `UNTESTED-ON-HARDWARE.md`; sticky action bar un-sticking below ~480 CSS px
  of height (proposed in `mobile-verification.md`, not mocked).
- Bespoke achievement iconography (Home and Field Pass show names on generic marks; no achievement art exists).
- D2.1 consent, account and sign-in screens restyled onto d22-system (kept as REFERENCE).
- World consolidation, customizable Garden, Seed Shelf planting: explicitly out of scope, not drawn.

## Honest self-critique (from the rendered images, not intentions)
Home (mine):
1. The light pool behind each centerpiece is four concentric hard-edged ellipses; at 390 it reads a little like a target
   and the edges are visibly banded. It works as "a place lit for this object", but a softer pixel-dithered falloff or
   one less ring would be calmer.
2. The grass-clover-grass tuft under every sprite is one stamp repeated; in the mastery state it appears twice side by
   side, which makes the pair look copy-pasted.
3. The mastery "next growth" is the real flowering sprite desaturated at 55% opacity. It is honest, but it can read as
   a withered plant rather than a future one.
4. Field Research is clearly more illustrated than D2.1's task table, but below the meadow banner it is still a
   three-row list; the meadow art is busy and its saturated greens compete with the card thumbnails.
5. Collector achievements are five identical gold diamonds with names under them. Without per-achievement art they
   are labels, not trophies; this is the weakest centerpiece.
6. The level appears twice (top line and progress section). At 320 the first-find state drops the scientific name and
   the explanation of the card check; the learning state keeps everything.
7. At 200% reflow the Home survives (no sideways scroll), but only by dropping the side cards and the second sprite;
   with a two-action bar the persistent controls take 57% of the height.

Other areas (reviewed from B's and C's renders):
8. B's likely result: the safety line ("A suggestion only. Never eat ...") is in the page but below the fold at 390,
   where D2 and D2.1 showed it above the action. It should sit above "Check traits to collect".
9. B's filter sheet gives every chip its own border, which reintroduces the boxed look D2.2 set out to remove; a
   tinted selected chip and unbordered others would match the system.
10. B's Field Pass "First Find" stamp is inked in `#7a1f17`, which is `--d2-danger-900`, the destructive token. The
    system reserves red for destruction; the stamp should take an orchid or ink colour instead.
11. B's fixture captions sit in the home-indicator area under the nav; useful for honesty, but in a real build that
    strip is empty, so screenshots slightly overstate bottom density.
12. C's Garden at true +33% scale finally makes plants the subject, but the scene art (fence, lamp, path) is still
    denser than the plants in the empty state; the reveal's star field is sparse enough at 390 and slightly busy at 320.
13. B's branch is merged at c16ac2d3 (visual-review fixes, `b/verify.md`, `b/contrast.txt`) but has no README of its
    own; B's decisions above are read from its renders, HTML and verify.md. Items 8-10 were re-checked after that
    merge and still apply. If B pushes again, re-merge and rerun the sheet and index scripts listed above.

## Mockup fixtures vs production data
- **Production data/assets used as-is**: card art and numbers, common/scientific names, rarity, xp values (100/300/500
  by rarity), learning 50 and mastery 100 XP, research XP (25/250/500), level names and thresholds, Field Card names and
  thresholds, achievement names and conditions, seasonal research step rules, sprites and their three stages, habitat
  and Georgia record counts (C, at a stated commit), deck size 45 (read from data, not hard-coded in the design).
- **Fixtures (marked on every image: dotted underline on Home, a caption line on B, a table in C)**: player names,
  level reached, XP totals, which cards a player holds and at what stage, step progress, signature card, Field Board
  standings and ties, field photos (stand-ins for camera photos), dates.
- Nothing here invents a mechanic, currency, reward, streak, timer, requirement or player statistic.
