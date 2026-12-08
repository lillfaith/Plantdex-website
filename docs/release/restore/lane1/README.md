# Lane 1 (restore/v1) - corrections and restored screens

Screenshots: `<screen>-390.png` and `<screen>-320.png`, one per state (`-zero` = empty collection; otherwise 6 finds, 2 learned, Dandelion mastered).
Seeded identically through localStorage; the sequential celebration card is hidden for the capture only.

Corrections: names wrap instead of truncating at 320; Collection has a one-row shortcut strip (Leaderboard, Recent finds, Field Research) above
the grid, the XP-to-next-level / next-Field-Card line is visible under the bar, and the duplicate "Identify a plant" line is gone (Scan is the central
tab; the words remain at the foot of the page); returning-player Home condenses the crest, hides tagline and names so the objective and its key are in
the first view; new-player Home unchanged.

Restored from the live components: Player Profile (`ProfileHero` + Edit profile), Field Board (original layout over the modern logic; opt-in, points
are not XP, copy pinned by tests), Journal, Explore (original learn tiles and gold title; habitat art, Georgia counts and the Collection filter hand-off
kept). ONE next action on Profile, Journal and Explore (`NextActionButton`, same selectors as Home); Field Board keeps its own sign-in/join action.

Animated (all one-shot, all in the reduced-motion block): XP bar fill on Home (`path-fill`), gentle entrance (`rh-rise`) on Home panels and the next-action
block, pressed-key feedback on `rh-btn`; the Collection counter keeps its existing `CountUp`. Nothing loops.

Shared primitives (`globals.css`, scoped to `[data-restore]`): `rh-btn`, `rh-card`, `rc-*`, original `holo-border` / `holo-fill` / `learn-tile`, and the d2 `pd-*` names
mapped back to original panels, so other lanes can opt in with the attribute. Test decisions changed: `plant-id-safety` (Scan lives in the primary nav) and
`field-board-access` (Edit profile on the hero).

## Addendum: Explore habitats and sub-pages
- Explore now uses `HabitatExplorer` (reuses `habitatsViewModel` and the existing habitat art; no new regional data): five compact habitat chips with collected/total,
  the habitat band with a completion bar and a Complete mark, a 3-column grid (collected = companion; not found = mystery tile with a generic keyhole and its card number,
  never its name or silhouette), ONE next action per habitat (Find a ... plant, or See the cards once complete), and a bottom sheet per plant plus "About this data"
  (statewide records, regions, typical habitats, your sightings). Screens: `explore-habitat-grid*`, `explore-sheet-*`.
- Seed Shelf (wood identity and "packet is not a card" copy unchanged), Field Research, Plant library, Glossary, Preparations and Seasons share the restored ground: the
  Learn pages moved from the blue `learn` atmosphere to the same plum ground as Home. No lane-2 requests existed on origin/restore/v1-b (no requests.md).
