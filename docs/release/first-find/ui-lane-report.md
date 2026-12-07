# UI lane report: ui/first-find

## Done
1. **First launch.** One welcome (`FirstWelcome`): "Find my first plant" -> /scan, "Explore the deck" -> /herbdex, plus Skip. Welcome route is Home only; `/herbdex` is never gated. Every exit (skip, Escape, either action) writes the per-account flag; repeat launch and reload-after-dismiss never re-show. The six-scene tour is kept for "Take the tour"/profile replay. Tips moved to once-only `FirstUseHint`s (Collection, Garden; per-account keys under `plantdex.hint.v1:`). First-frame: `welcomeHeadScript()` + `.welcome-cover` (violet dusk, no white/Home flash) with a 4s CSS safety net; **needs the layout SCR** (`agents/requests/ui-first-find-layout-head-script.md`), inert until then.
2. **Earn before effort.** `FirstQuestCard`: "Collect your first card and watch it take root.", badge + Amber Ring preview, requirements (in-app camera, signed-in account, confirmed match), signed-out "Sign in to collect" / "Identify only". No XP promised.
3. **Payoff** in `DiscoveryCelebration` (only mounted after `outcome.awarded`): beats 0-180/180-550/550-900/900-1200 (`card-reveal-beats.ts`); half-turn 370ms; sprite pops into a mini Garden patch with counter; one haptic (success on level-up, else tap); Skip and reduced motion land directly on the identical result; single `role="status"`.
4. **Destination.** "See <Plant> grow" -> `/garden#plant-<id>` (Garden scrolls/rings only planted tiles), "Scan another" always, "Wear Amber Ring" link (no auto-equip), first-quest 0 of 1 -> 1 of 1. Refusal host now stacks above the earned host (approved diff applied; earned card bounded to 10.5rem).
5. Species: Dandelion (`species.md`).

## Gaps
- Head script needs coordinator SCR. Two scan-owned tests edited (SCR `ui-first-find-scan-tests.md`; guard lists them).
- Tracked research quest before/after not shown in the summary (no per-task before snapshot exposed; `ScanResearchFeedback` still shows completions). Frame unlock is derived, not an event.
- Scan-page hint (`FirstUseHint id="scan"`) and sign-in link/return target belong to scan/coordinator.
- Retired the grey-sprite intro (dead `Intro` type remains).
- `npm run verify`: lint and 2939 tests pass; typecheck/build fail only on missing `@capacitor/*` modules in this worktree's node_modules (pre-existing, untouched files).
