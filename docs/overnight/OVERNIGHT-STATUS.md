# OVERNIGHT-STATUS

Branch: `coord/while-away-test` (private TEST; cut from `fix/native-welcome-launch` @ `db789688`). No PR, no merge, no deploy, production untouched.

## Milestone 1 + 2: While You Were Away on Returning Home (done; flag `NEXT_PUBLIC_WHILE_AWAY`, default off)
What it is: a feed of up to three notification rows, placed **directly under the XP/collection row and above "Ready to Master"**. Collapsed by default to the single highest-ranked row; a small header control ("See all 3" / "See both" / "Show less") expands the rest inline. Expanding is display state only: it never reads, writes or recomputes the snapshot. A separate quiet refresh icon rotates unseen events in. A single update shows no expand control.

Row design (latest spec): one shared violet-tinted feed, 6 px between rows, 8 px vertical padding, no row shadow, no chevron, 32 px card pixel icon, small weather/time glyph by trigger, headline 16 px bold `#FFE45C`, plant name 12 px muted lavender, preview 13 px ivory, 3 px between lines. Whole row is one link to `/herbdex/<id>`. No Source line on Home.

Home previews are the exact supplied text, resolved by RULE ID at display time (`homePreviewForRule`), so snapshots saved before a wording change show the new wording without being rewritten. Full field notes, citations and links stay in the rule data and in each saved event (`note`, `sourceTitle`, `sourceUrl`). Dandelion flower and mature-seed variants stay separate.

### Verified
- Rules: all 201 records validated by script (`scripts/while-away/extract_pilot_rules.py`, `rules.test.ts`): 201 records, 125 cards, 0 structural errors, all `draft_review`, every card id exists in the catalogue, none on a held card. One taxon disagreement recorded, inactive: `25-local_stage_start-flower_or_fruit`. Only the 5 pilot rows are bundled.
- Unit tests: 56 while-away tests (engine, store, rules/source guards, glyph/previews). Cover ranking, 3-row cap, rotation with four species, reuse with <=3, sparse/empty, wrong stage, unowned, genus-only, pre-ownership events, missing/unsupported region, stale weather, TTL/sunrise/solar-noon expiry, 72 h lookback, both DST changes, reload, force-quit recovery at store level, short background not overwriting, refresh not consuming the interval, overlapping refresh (compare-and-set), ownership re-check.
- Browser (Chromium, 390 px, built bundle, 40+ checks, all pass): collapsed default; expand/collapse without any snapshot change (same rev, time, rows, interval, timestamp); reload returns the same rows and timestamp; background/reopen untouched; refresh rotates through a four-species fixture and saves a new snapshot each time without consuming the interval; tap opens the owned card; all five previews checked (evening, mature-seed and morning scenarios), one or two lines each; a snapshot saved with OLD preview text displays the new wording and is not rewritten; empty/sparse/no-interval hide or omit correctly; flag off renders nothing and never writes a snapshot; no horizontal overflow at 150% text.
- Flag-off pixel diff against the base commit: identical on welcome, Home, Collection, Scan, Garden and the seeded Returning Home.
- Full suite, tsc, eslint (0 errors) green; `screen-signal.test.ts` fails intermittently only when run alongside a build (passes alone, 11/11, and on the base).

### Findings you should look at
1. **Placement vs the primary button.** With the panel above "Ready to Master", the "Find it again" button spans y 800-848 at 390x844 and the bottom nav starts at y 779, so the button is not fully visible in the first screen (before the panel it was around y 677). The update and the "Ready to master" card both are visible. Options if you want the button back above the nav: drop the timestamp line when collapsed, shorten the objective card art, or move the panel below the card.
2. The headline colour is the specified `#FFE45C`, not a palette token (nearest token: `gold-500` `#ffd54a`). Easy to swap if you prefer a token.
3. Solar times are real and local. **Weather and field stage are TEST fixtures** (`fixtures.ts`, labelled "TEST fixture data" in the UI). Live mode (`NEXT_PUBLIC_WHILE_AWAY=on`) renders nothing because no live weather or field-stage source exists.
4. `stageForState` is only the mastery-to-drawing mapping; used for Garden display data and the grown-first tie-break, never as evidence.
5. "Verified owned card": the client cannot tell a camera-verified discovery from a self-declared one, so `discoveries` is the proxy.
6. The rotation scenario clones rain rules with neutral "TEST" wording (the real pilot's sunset and morning windows can never overlap).

### Ownership manifest (coordinator change, flagged for review)
`agents/ownership.json`: added `src/components/while-away/**`, `src/lib/while-away/**` and the already-merged-on-base `src/lib/pending-confirmation(.test).ts` to the coordinator rule so `ownership.test.ts` passes (it was failing on the base branch for the pending-confirmation files).

## Housekeeping
Disk allowance ran out mid-run; removed only regenerable `.next` caches and stale `out` folders in `/tmp/wt-*`. Nothing else deleted.

## Still to do (in order)
1. Citations reachable from the plant detail page: needs a flag-gated "field note sources" block on the plant page, which `ui` owns, so it goes on a `ui/` branch with the Garden pass. The data is preserved.
2. Garden foliage (flag `NEXT_PUBLIC_GARDEN_FOLIAGE`) on `ui/garden-foliage-test`, both references, empty and planted beds.
3. Next-action link on the discovery reward (flag-gated).

## Pending on a physical iPhone
- Force-quit then reopen: same rows and timestamp. (Store-level and browser reload tests pass; iOS delivering `visibilitychange` before termination is unverified.)
- The panel at default and enlarged text on the device; the "See all" control and the primary button position relative to the real safe area.

## Update: Home compaction (flag-gated)
- With the flag on, the Ready-to-Master card is tightened (card 306px, was 408) so "Find it again" clears the nav by 29px in the first 390x844 viewport at default text; shorter description; card art and sprite stay visible.
- At 150%/200% text and with the feed expanded Home scrolls naturally; button clears nav + 34px inset; header controls wrap to a second line.
- Flag off: markup restored to the original branch, seeded Returning Home pixel-identical to base (also welcome, home, collection, scan, garden).
- Pre-existing, unmodified on base: last footer line sits 4px behind the nav (footer pb-24 vs 99px nav). Not fixed here.
- Checks: ui-check, cta-check pass in Chromium (fixture data); 149 focused tests pass; tsc clean; eslint 0 errors.
- Next: Garden foliage on ui/garden-foliage-test.

## Update: Garden foliage (branch ui/garden-foliage-test, flag NEXT_PUBLIC_GARDEN_FOLIAGE=on, default off)
- `scripts/sprite_sources/garden_foliage.py` (seeded, reproducible, `--check`) -> `src/lib/pixel-garden-foliage.ts` (13 clusters, ~105 px, <0.4% of scene): low tufts, wheat/blossom stems, only on interior grass, outside beds, plant zones, stakes and sky.
- `src/components/ui/GardenFoliage.tsx`: aria-hidden, pointer-events none, z-index 1; one gated mount line in GardenView. Test: `pixel-garden-foliage.test.ts`.
- Verified in Chromium at 390: flag off pixel-identical to base on garden/home/collection/scan/welcome; flag on with empty and with planted beds (plants, stakes, tap targets unobstructed). Shots in scratchpad `garden/shots/`.
- Not verified: physical iPhone rendering.
- Next: flag-gated "field note sources" on plant detail; next-action link on discovery reward.

## Update: Field note sources on plant detail (ui/garden-foliage-test, While You Were Away flag)
- `src/components/ui/FieldNoteSources.tsx`, mounted once under Sources in the Herbal knowledge tab (`ProfileTabs.tsx`). Shows the full note wording and a linked source for each pilot rule of that card; states the notes are unreviewed drafts. Nothing renders with the flag off or for cards with no pilot rule. Links are https only, `noopener noreferrer`.
- Verified in Chromium at 390: Dandelion shows 2 notes with links with the flag on; absent with flag off; absent on Plantain. Unit tests added; tsc, eslint, ownership and tailwind tests pass.
- Next: next-action link on discovery reward (flag-gated).

## Update: next-action link on the discovery reward (flag NEXT_PUBLIC_REWARD_NEXT_ACTION=on, default off)
- `src/components/ui/RewardNextAction.tsx`: one quiet "Next: <step>" link on the last stage of the celebration, chosen by the existing `whatsNext()` and skipping whatever the primary button already offers (so a fresh find shows the step after "Learn my new card"). Read-only: no XP, no record, no timer. One mount line in `DiscoveryCelebration.tsx`.
- Verified by a jsdom integration test through the real provider and celebration (flag on shows exactly one link that differs from the primary; flag off renders nothing) plus unit tests. NOT verified in a browser: discovery now happens only via Scan, which needs the live identifier, so the on-screen look is unchecked.
- Needs iPhone/TEST-scan check: the link's appearance under the primary button at 390 px.

## Update: review fixes
- Field note sources: notes now carry distinct labels from part + trigger ("Flowers in rain", "Seed heads in rain", "Leaves after sunset", "Flowers in the morning", "Flowers under clouds"). Checked in the browser on Dandelion.
- Discovery reward next-action: rendered and reviewed at 390 px. On a fresh find the extra link crowded "Learn my new card", so it is now omitted whenever the card still has to be learned. It also only offers Field Research, since explore/scan repeat "Keep looking around" and garden repeats "Visit my Garden". Result: with current logic it will almost never show; recommend dropping the feature unless Field Research should be surfaced there.

## Update: final discovery reward screen (ui/garden-foliage-test)
- Fresh find: "<Name> is yours", the earned card art as the focal point, the Garden seedling on its small island beside it (only when awarded), one progress line from real data ("+100 XP · 1 of 125 cards found"), one filled button ("Learn my new card"), "Visit my Garden" / "Keep scanning" as quiet text links.
- Field Card: "<Name> recorded", visible Field Card label, smaller card, "Recorded as a find · pays no XP" (plus a Field Research line only if the provider recorded a completion), one filled "Keep exploring"; no duplicate secondary.
- Removed the "Next" link component and its flag (REWARD_NEXT_ACTION).
- Space: the real Scan reward is a full-screen modal <dialog class="pd-cel-dialog"> that hides the nav and sits above the page footer; measured at 390x844 no footer/blank band shows. Bottom padding is now 20px above the safe area. Earlier footer in my preview was an inline preview artifact, not the Scan path.
- Verification limits: reward captured by mounting the real DiscoveryCelebration in the same dialog container with Scan's own `next` props, inside the real app shell. A true Scan-to-reward run needs a signed-in account + a live camera capture session; I did not fake either.
- Left a coordinator-owned test untouched: `celebration-data-source.test.tsx` still passes because the sr-only "Collection N of M" text is kept.

## Update: reward spacing pass
- Final stage is one centred group (headline, art, result line, primary action) with ~28px between the result line and the button at 390x844 default text; the action row is sticky so it pins to the bottom only when the body must scroll (a backing appears only then, via a ResizeObserver check).
- Field Card result line is "Field sighting logged."; Field Research line only when `lastResearch` recorded a completion after the celebration opened. Subtle gold/pink glow behind both cards.
- Screen readers: the visible "N of M cards found" is aria-hidden and the sr-only "Collection N of M" is the only count in the accessible text; pinned by `DiscoveryCelebration.a11y.test.tsx` (also asserts the Field Card says no count).
- Same verification limit as before: reward mounted in Scan's own dialog container, not a signed-in camera Scan run.

## Update: quest entry (branch coord/quest-entry-test, cut from ui/garden-foliage-test)
- Home: "Georgia trail · 3/5" chip in the Ready to Master header (aria "Resume Georgia Habitat Trail, 3 of 5 habitats"); a 36px resume row when there is no mastery card. Explore: Quests above the habitats (board entry before a quest, active card with one gradient CTA after; mastery action becomes a quiet link). Scan: `?quest=georgia-trail&from=<habitat>` carries the trail location; results show "Back to the trail" (also for non-qualifying results); reward shows trail progress only when it advanced and swaps "Keep scanning" for "Back to the trail".
- Active quest = preview gate on + Georgia chosen + trail not complete. Georgia trail and every new surface stay behind `NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW`, except the Explore board entry, which shows with the gate off too.
- Origin is display-only: never read by ScanPanel logic, scans.ts or the identify request (pinned by test).
- Verified in Chromium (fixture data, mocked identifier): start -> resume -> habitat -> Scan -> result -> back to the same section; reward and non-qualifying reward; normal Scan; gate-off checks. Not verified: signed-in camera collect (reward mounted in Scan's dialog container), physical iPhone.
- Ownership: `agents/ownership.json` gained an exact-path coordinator rule for the cross-lane files.

## Update: Home and Explore revision (coord/quest-entry-test)
- Home: Field Research removed from every state (Explore -> Research keeps it). Header shortened (level text moves from y 232 to 150 at 390). Main action: Ready to Master + "Find it again" with the small trail chip; else "Continue Georgia Trail" (next stop section) when a trail is active; else "Find a plant" -> Scan. First-find card unchanged.
- Explore: tab renamed Habitats (Research, Learn kept); compact "Region Georgia" control (long names and data note in its sheet); one quest entry above the browse area ("Browse quests" / active card with "N of 5 trail stops complete", five habitat stamps and the quest's next step); five illustrated habitat tiles with "N of M plants found" and a "Current trail stop" marker on the recommended habitat; tapping a tile opens the existing plant list (percentages, methodology, About this data live there). No mastery or Field Research link on Explore.
- FINDING: choosing Georgia on the quest board (or the trail's Start button) starts the trail; choosing Georgia in Explore's region picker does not. They are two separate stores. Copy now says so ("Choose Georgia on the quest board to start its habitat trail"). No quest state logic changed.
- Ownership: exact-path coordinator rule extended (HabitatExplorer, RegionSelectorSheet, returning-home.css, explore-browse). globals.css stays UI-owned; Home header CSS lives in returning-home.css.

## Update: World pass (coord/quest-entry-test)
- Fifth tab renamed World (route /learn, icon, selected-state logic and deep links unchanged; SiteNav change carried via ui/world-nav-label because SiteNav is UI-owned). Landing heading World; controls 8px apart, 16px above the quest entry, wrapped rows 8px; blank band after Learn removed (pixel floor instead of a rem floor).
- Home: mastery card is titled with the plant ("Wood Sorrel") and its button is "Master Wood Sorrel" (still /scan); a card to learn with no mastery target shows the learning card with "Learn {plant}"; trail-only and neither states as specified; the trail chip is a secondary link whenever a card action is featured.
- World: "Browse quests / Find a trail near you." row; active card unchanged; region control reads "Georgia ›" (aria "Change habitat region"); habitat tiles 80px min, 12px padding, 8px gaps, scenery on the right with a plum fade, "Current trail stop" under the count on the recommended habitat only.

## Update: World replaces Garden in slot four (correction)
- Nav: Home · Collection · Scan · World · Explore. World opens /garden; its header (Garden · Seed Shelf · Habitats) sits under the World title on all three views, each an existing route (/garden, /seed-shelf, new /habitats). World stays lit on all three, on /seasons and on the Georgia trail pages; Explore keeps Research, Learn, Quests and Journal.
- Explore's Habitats tab links to /habitats/ (same page, same progress); the habitat browse and quest entry moved there from Explore. "Visit my Garden" still goes to /garden#plant-<id>; the Garden's "Explore habitats" action and the earned-moment habitat link now open /habitats/.
- No earlier World branch existed with extra tabs (D2.3 "world" meant Garden + Explore); Seasons stays reachable from Explore's Learn grid and keeps World lit.
- SiteNav (UI-owned) change carried via ui/world-nav-label.

## Plant-profile related goal + quest-board trail card (coord/quest-entry-test)
- Plant page shows "Georgia Habitat Trail — Counts toward …" row only when the preview gate is on and the plant is on the trail (`trailStopsForPlant`, pure, derived from discoveries).
- `/quests` board: trail card replaces the text link (active card or "open the trail" entry), gate-off renders nothing.
- `ActiveQuestCard` shared by Explore section and board. Ownership exact-path list extended (owner review).
- Verified: tsc, eslint, full vitest (only known flaky screen-signal timing test failed). Not browser-captured yet.
- Browser-verified on rebuilt `qe` bundle: plant page note (discovered plant, "Counts toward Wayside (done), Garden (done)"), `/quests` trail card (entry state); journey4 ALL PASSED, extra4 0 FAIL. Note shows only on the discovered view, not on a locked page (deliberate: locked page's job is the discovery loop).
- Remaining master-prompt items are the owner-decision list in MASTER-PROMPT-STATUS.md (tab layout done per owner; trail leaving preview, quest/mastery/journal relations, reward-after-discovery placement, sprint scope) plus queued refinements C (Profile focal point, Scan indicator, Home spacing), which I have not started because they are unrequested visual redesigns.

## Field Quests page redesign (coord/quest-entry-test, preview gate on only)
- `/quests` with `NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW=on`: header (Field Quests + compact Georgia region control = the existing RegionPicker `variant="compact"`), trail heading + "N of 5 stops complete" from quest state, 192x144 pixel map (`scripts/sprite_sources/trail_map.py` -> `public/quests/georgia-trail-map.png`, Garden palette, `src/lib/trail-map-art.ts` landmark boxes), five circles cropped from the same map, one CTA, up to two Georgia plant rows. Gate off: the old page, unchanged.
- States: before start (Start Georgia Habitat Trail, 0 of 5), active (Find a Woodland plant), complete (View completed trail). Circle/marker tap opens `/quests/habitats/#step-<habitat>`; recommended stop unchanged by browsing; CTA opens quest-origin Scan; Back to the trail verified from the Scan result and from the reward.
- Removed: `TrailBoardCard` (added earlier today, replaced by this page). Verified: tsc, eslint, full vitest (only the known flaky screen-signal test), 30 browser checks at 390x844 incl. 150% text.

## Field Quests polish pass (page background, map art, map markers)
- Ground: `.fq-ground` fixed layer (#24132F -> #160D24) mounted only by the Field Quests page, above the sitewide hills/stars; plant rows use #2F1B42 (`field-quests.css`). No other page changed.
- Map: redrawn as five connected scenes in deep moss/sage (`trail_map.py`), outlines/stepped shadows/pink+cream accents from the Garden. Per-scene silhouette outline layers (`georgia-trail-outline-<habitat>.png`, measured from the art) replace the rectangle; the current stop's outline is an overlay, not part of the base image.
- Markers: name labels with tick / gold dot / quiet violet ring, separate transparent hit areas, circles cropped from the same scenes (crop centres and label anchors generated into `trail-map-art.ts`); markers and circles both read `fieldQuestsView`.
- Verified: tsc, eslint, full vitest (only the known flaky screen-signal test), 30 browser checks incl. 150% text, Scan return and reward Back to the trail.

## One shared state selection; explicit trail start
- Field Quests and World -> Habitats share one picker (`StatePicker`, "Choose a state", chip "Georgia ›") over the existing selection store; ecological regions are stored with the state but never shown. Replaces the Habitats region sheet.
- Trails start only from the Start button (`trail-start.ts`, key `plantdex.trail-start.v1:<scope>`); the legacy `us-ga` region choice still counts as started, so existing progress is kept. `activeQuest` consumers (Home chip, Explore, Scan return) read this, not the selection.
- Trail section appears only for states with a trail (Georgia); other states show their own "Plants recorded in {state}" from state records and a way back to a trail in progress. Habitats' "Current trail stop" tag shows only while browsing Georgia.
- Not changed: Profile's multi-region chooser still exposes ecological regions (outside this scope); gate-off pages keep the legacy RegionPicker/board.

## Trail map idle animation (Field Quests, private TEST)
- Three transparent map-sized layers set (generator `trail_map.py` -> `georgia-trail-life-*.png`): two pond ripples (5s, alternating, 2.5s apart), three taller meadow stems that lean one source pixel (3.2s/3.7s/3.95s, independent), a warm lantern halo (5s, 0.72-0.95). Motion CSS is inside `prefers-reduced-motion: no-preference`; the resting values are the static frame. Loops pause offscreen (IntersectionObserver -> `data-paused`).
- Verified in browser: only pond, meadow-clearing and lantern pixels change across a 5.6s sample; outline, base, labels, ticks, hit areas and circles have no animation; reduced motion shows all details still; tap behaviour unchanged. Recording: `scratchpad/anim/trail-idle-390.mp4` (+ map zoom).

## Five tiny scenery plants drawn into the trail map
- Drawn into `trail_map.py` (no reference to the species sprites; the later instruction asked for new 8-bit drawings): woodland violet under the canopy by the path entrance, wetland jewelweed on the north pond bank, two meadow black-eyed-Susan blooms near the front of the clearing, a wayside dandelion beside the first fence post, lemon-balm leaves in the garden's right bed. In the base artwork only: no icons, labels or hit areas; circles, marks, outline, animations unchanged. "One to look for" skipped as asked.

## Trail audit, iPhone checklist, owner review pack
- Audit: existing flag `NEXT_PUBLIC_GEORGIA_QUEST_PREVIEW` reused (no new flag). Habitats quest row now follows it; state phrase no longer names ecological regions. Flag-off 7/7 and flag-on find checks 5/5 in a browser; `trail-availability.test.ts` pins one availability check.
- iPhone check: https://claude.ai/artifact/Kb6YKyC6cMqy3gWRSZsj3x. Owner review pack: https://claude.ai/artifact/SoMBKvb3P7Pf6oJUyWX9zr (both private).
