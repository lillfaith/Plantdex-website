# Master prompt: what is done, what is not, and what needs your decision

Branches (all private TEST, no PR, no deploy): `coord/while-away-test` (Home panel), `ui/garden-foliage-test` (foliage, source notes, reward screen; cut from the first, so it contains both).

## Done and reviewed (flag-gated, off by default)
| Master prompt item | State |
|---|---|
| While You Were Away, Home pilot (Section 9 spec) | Built with the 5 allowlisted pilot rules, local solar times, snapshot store, rotation, fixtures for weather/field stage. Live mode `on` deliberately renders nothing: there is no live weather or field-stage source yet. |
| Citations "in detail" | Field note sources block on the plant page (flag-gated). |
| Garden foliage pass | Done, subtle, both references, empty and planted beds checked. |
| Reward → next action | Built, then removed: with current logic it duplicated "Learn my new card". Final reward screen redesigned instead. |

## Already existed before this session (found by inventory, not built by me)
- Quest/region work from earlier lanes: `/quests` ("Plants near you", region picker, quest board), `/quests/habitats` Georgia Habitat Trail behind `NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW`, Georgia occurrence research (31 confirmed / 4 likely / 1 insufficient of 36 binomials), habitats view-model.
- Nav today: Home, Collection, Scan, Garden, Explore (Quests and Journal live under Explore; Seed Shelf and Seasons under Garden). The master prompt's proposed World/Quests tabs are NOT in the shipped nav.

## Not done, on purpose: needs your approval first (master prompt Sections 8-10)
The prompt says to stop for design approval before navigation, quest-hub or regional changes. These are the open decisions:
1. Final tab layout: Home / Collection / Scan / World / Quests vs keeping Garden as a tab with a Quests hub on Home or Explore. Earlier lane work built 6- and 7-tab alternatives for comparison; a click-path comparison is the missing piece.
2. What World opens by default (Garden, habitats, or a compact hub).
3. How quests, mastery, journal and Field Research relate (no new XP or reward rules without review).
4. Whether the Georgia Habitat Trail leaves preview and what counts as qualifying progress.
5. How Seed Shelf and Garden rewards appear after a discovery.
6. First-sprint scope and QA gates.

## Not verifiable here (needs your iPhone)
- Force-quit recovery of the While You Were Away snapshot.
- A true signed-in, camera-verified Scan-to-reward run (I mounted the real reward component in Scan's own dialog instead).
- Real-device look of foliage, reward glow and the compacted Home card.

## Owner-review items
- `agents/ownership.json` was edited to put `src/components/while-away/**` and `src/lib/while-away/**` under the coordinator rule.
- `#FFE45C` headline yellow is not a palette token (nearest `gold-500` #ffd54a).
- Reward screen: the final stage dropped the "Level N, Seedling" recap line, the "a new seedling in your Garden" wording and the "read its card" sentence.
- Footer clearance: last footer line sits 4 px behind the nav on base too.

## Proposed next step (pick one)
A. Navigation comparison deliverable: current vs proposed maps, click paths for 6 core journeys, 390 px mockups of Home/World/Quests, then your approval.
B. Take Georgia Habitat Trail out of preview behind a TEST flag, with the region and eligibility rules audited.
C. Targeted refinements already queued: Profile focal point, Scan indicator, Home spacing.
