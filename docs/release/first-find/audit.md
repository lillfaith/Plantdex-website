# First Find audit (inspect + reproduce only; no feature code)

Base: `origin/ui/checkpoint-1` 5347c4a7 (worktree `/tmp/wt-ff`, branch `ui/first-find-audit`). `origin/preview/release-candidate` 7a81df42 untouched. No provider calls, no deploys, no migrations. Lane = `agents/ownership.json` owner.

## A. First Find: what exists, what counts, what is exposed
| Piece | Where | Notes |
|---|---|---|
| Quest card | `components/herbdex/FirstQuestCard.tsx` (ui); props `cta`, `browse`; mounted `app/page.tsx:221`, `app/herbdex/page.tsx:110` | Renders only `ready && discoveredCount===0`. Reads badge + frame from definitions. Copy already states rule: in-app camera, signed in, confirm; library only identifies. |
| Badge | `achievements.ts` `first-find` (coordinator): `discoveredCount>=1` | Pure predicate, retroactive. |
| Amber Ring | `field-frames.ts` `amber-ring` (lane-b): `achievement('first-find')` | Preview in card via `ProfileAvatar` (dandelion). |
| What counts | `scan-receipt.ts decideConfirm` + `scan-capture-session.claimDiscovery` | Counts only: channel `collect` (in-app camera) + signed in + receipt >= floor + claim ok -> ordinary `discover()`. Library = `LINE_LOOKUP`; signed out = `LINE_SIGNED_OUT`; no card species -> Seed Shelf (`ScanOutcome`). |
| After-award data | `ScanPanel.confirmed {herbId,xpAwarded,newAchievementIds,at,celebrated,journalled}` and `celebrating` -> `DiscoveryCelebration` | The celebration dialog already derives xpBefore/after, level before/after, `first-find` + the Amber Ring ("the frame that first find unlocks") and mounts `WhatsNextPanel`. `ScanOutcome` repeats +XP and badge chips if `!celebrated`. `lastResearch` (provider) carries research completions + achievement ids for `ScanResearchFeedback`. `justUnlocked` = Field Card crossings only. |
| Reuse | A per-find summary = existing `DiscoveryCelebration` fed by `celebrating.result` | **GAPS:** no single "find summary" object (quest before/after is implicit: `discoveredCount` 0->1); frame unlock is derived, never an event; level before/after not in `confirmed`. All derivable from state with no new store. |

## B. Earned Moments
Core `lib/earned-moments.ts` (+`-store.ts`, coordinator): kinds `level-up | mastery | research` only, derived from snapshot transitions. First snapshot per scope is the baseline (fires nothing); `announced` ledger dedupes; `markAnnounced` (used by `discover()` for the level-up the celebration already played); reset on account change. Mount `state/EarnedMomentMount.tsx` (in `layout.tsx`) -> `ui/EarnedMomentHost.tsx` (ui): one card, max 3 rows, not mounted while any `dialog[open]`, haptic once per card. **Positioning:** `.earned-host` and `.refusal-host` are BOTH `position:fixed; bottom:calc(5rem+safe-area); z-index:55` (globals.css ~3733, ~4695): they overlap if both are pending. **Cannot host a per-find summary:** no `first-find`/`discovery`/`frame` kind, and adding one is a coordinator change (`earned-moments*`). Recommendation: do NOT extend; reuse `DiscoveryCelebration` (modal, already in the scan flow). Gap: stacking rule between the two hosts.

## C. ScanScout and the species-pair issue
`ScanScout.tsx` (scan): states are `waiting` (class `scout-waiting`, plays) and default (frame 0, used for idle page and `ScanFailure`). Sheet `public/scan/scout.png` (human-owned) from `scripts/build_scan_scout.py` (ui). It is a deliberately species-less archetype; **no clover appears in it**. The supplied clover-scan/dandelion-card mismatch is not in this repo: the only species-bound demos are `WelcomeScenes.tsx` Discover (dandelion sprite + `Taraxacum officinale` suggestion, `GREETER`) and Collect (dandelion card) - internally consistent - and the Garden scene/walkthrough sample (`trifolium-pratense` at Learned). Likely source: the supplied clip, not the code. Defined at `WelcomeScenes.tsx:27` (`GREETER`).
Verified assets (`audit_sprites.py <id>` passes, features on face in all frames):
| Species | Card art 800/400/112 | Sprites (sprout, growing, flowering) | Still | Audit |
|---|---|---|---|---|
| **taraxacum-officinale (Dandelion, Common)** | yes | yes (+boss) | yes | pass |
| trifolium-pratense (Red Clover, Common) | yes | yes | yes | pass |
| plantago-major | yes | yes | yes | pass |
White clover (`trifolium-repens`) has NO card or sprite. **Recommend Dandelion end-to-end** (already the greeter/first-find avatar; zero new assets); Red Clover is the alternative if the clip must show a clover.

## D. What's Next
`ui/WhatsNextPanel.tsx` + `lib/first-quest-next.ts` (ui); mounted only in `DiscoveryCelebration` (`:722`), never on Scan. `first` derived from discovery count; <=3 actions; loop Discover/Learn/Explore. Duplicate explanations on Scan (all present together after a first find): `ScanGoal` (level/XP/"every plant earns XP" + daily goal), celebration (XP, level bar, badge, frame, What's Next), `ScanOutcome` (+XP and badge chips, onward link), `ScanResearchFeedback`, footer "N identifications left today", `FirstQuestCard` copy. Remove/merge: ScanOutcome chips when celebrated (already gated), ScanGoal XP sentence, footer allowance line (duplicates ScanGoal).

## E. Auth return paths
`lib/auth-redirect.ts` (coordinator) builds absolute `/account/reset/` and `/account/` (signup confirm) URLs; `AuthProvider.tsx`/`AuthForms.tsx`/`app/account` (coordinator) have NO `next`/`returnTo`; no `useSearchParams` anywhere in `src`. The signed-out confirm block (`LINE_SIGNED_OUT`) is plain text with NO sign-in link; the only scan->/account link is on the rate-limit panel. **Missing:** intended-target preservation. Supported subset: a sanitized same-origin relative `next` (allow-list `/scan/`, `/herbdex/`), carried in the redirect URL query, scoped by being read once on return and never stored per device (per-account isolation by construction); a tracked species passed only as a post-return UI hint, never sent to the identifier (no bias). Needs coordinator SCR (auth files + provider).

## F. Haptics
`lib/haptics.ts` (ui): `haptic('tap'|'success')`, native Capacitor light impact only (`NEXT_PUBLIC_NATIVE_WRAPPER=on`), web/iOS Safari no-op, silent under reduced motion, never throws. Callers: `EarnedMomentHost` (per card, keyed on first kind) and `DiscoveryCelebration` (`:293 tap`, `:302 success`). Fire-once-on-reveal = already the celebration's reveal beat; nothing on errors/refusals. Gap: none for the first-find path.

## G. Scan screen
Consent: `lib/scan-consent.ts` (scan) "sends your selected photo(s) to Pl@ntNet or Plant.id (by Kindwise)". Shipped provider: `identify-plant/index.ts:66` `PLANT_IDENTIFICATION_PROVIDER ?? 'plantnet'` (default PlantNet; matches the text only as an either/or - no screen names the provider actually used; privacy page does the same). Limits: `ANON_DAILY_LIMIT 5`, `USER_DAILY_LIMIT 10`, global 450 (edge) mirrored by `scan-allowance.ts` 5/10 - consistent. **Gap:** the UI labels the quota "Daily scan goal ... N of 10 left" (`ScanGoal`) - it is a rate limit, not a goal; footer says "identifications left today" (correct). Optional angles: `ObservationPhotos` labels slots "Optional/Required" with "More angles are optional" (progressive-disclosure OK; floor via `minPhotosFor`). Library identify-only path: `LINE_LOOKUP`. Duplicate progress copy: see D.

## H. Review/candidates
`ScanPanel` list (coordinator): uploaded photo above the list (not beside each match); `IdentifyTraitsPanel` (scan) shows habitat and look-alikes with `distinguishBy` from `card-field-notes` (human-owned; only cards with notes); receipt eligibility via `observation-capture-receipt` (`top`/`listed`, floor `meetsReceiptFloor`). Single-candidate confirm button; "Not sure" heading was removed. **Gaps:** no "None of these"/"Try another angle" action (only a Retry on failures); look-alike data absent for Seed Shelf species. No edible/safe wording found; `ScanCaution` states suggestions are not identifications.

## I. Outcome matrix
| Case | Handled in | User sees | Gap |
|---|---|---|---|
| Pending | `stage` preparing/identifying + `ScanScout waiting` | two-stage status | no upload stage (by design) |
| Rejected/low | `decideConfirm` LINE_LOW_CONFIDENCE, CLAIM_BLOCK | specific lines + "Nothing was unlocked" | - |
| Offline/network | `claimDiscovery`->`network`; `ScanFailure` Retry | "Could not reach the server ... try again" | no offline queue; receipt expires (`receipt_expired`) |
| Timeout | `scans.ts` error kind | `ScanFailure` message | no explicit timeout copy verified |
| Library | `LINE_LOOKUP` | identification only | - |
| Signed out | `LINE_SIGNED_OUT` | text only | **no sign-in link / return target** |
| Weak/ambiguous | `outcomeFor` uncertain/relatedOnly | cautious headings | no "none match" |
| Unsupported | `ScanOutcome` packet branch -> Seed Shelf | packet + one link | - |
| Repeat/owned | `wasHeld` -> `held`; `awarded:false` | "Already in your collection", no celebration | - |
| Simultaneous milestones | `markAnnounced` level-up; celebration rows | one reward moment | mastery/research moments queue separately |
| Refusal notice | `CollectionRefusalNotice` (ui, layout) | "Card not saved" + Scan it | overlaps Earned host position |
| Retry reconcile | `claim` statuses `claimed/already_claimed/already_held` all `ok`; session spent via `spendCaptureSession` | silent success | `already_claimed` not distinguished in copy; durability of capture session across reload not exposed |

## J. First launch (reproduced: `npm run build`, static `out/`, Chrome 390x844 DPR2, video on, fresh storage)
`plantdex.welcome.v1:*` (per scope; `device` signed out) in localStorage; `WelcomeIntro` (shell, `layout.tsx`) is a `<dialog>` opened in an effect after `HerbdexProvider.ready`, gated by `shouldShowWelcome` on routes `/` and `/herbdex` only; SSR value is `seen=true` so static HTML never shows it.
| Symptom | Measured | Cause class |
|---|---|---|
| Home before welcome | `/` main painted at 127 ms, dialog `open` at 336 ms (~210 ms of light Home, then dark dialog; video lum 208->61). Throttled (4x CPU, 200 KB/s, 300 ms RTT): Home at 6.9 s, dialog at 10.9 s (4 s of Home). Video frames 0-1 are white (blank doc before CSS). | **Onboarding state / hydration order** (gate resolves after first paint) + blank first frame |
| Brief Collection interruption | fresh `goto /herbdex/`: dialog opens; the welcome is also a route gate on `/herbdex` | **Routing** (WELCOME_ROUTES includes `/herbdex`) |
| Returning welcome | Without Skip/Finish, every `goto` of `/` or `/herbdex/` re-opens it (true,true,false,true,true); after Skip or Escape it never returns (both write the flag). | **Recording method** (page.goto + never dismissing/fresh context) |
| Dark gap 0:09-0:15 | No dark/blank span in app navigation: goto and nav-link clicks both kept content (-M within 40-180 ms); only dark region is the welcome dialog itself (lum ~61 vs ~210 pages). | Recording method / dialog dwell; not an app defect |
Nav-link click vs `page.goto`: clicks never re-run the gate (client route); `goto` is a full load and re-runs onboarding checks.
**Proposal:** (1) inline pre-hydration `<head>` script setting `data-welcome="pending|seen"` on `<html>` from localStorage + dusk `background` on `html` so first frame is violet, never white or Home; (2) render the welcome as an SSR-present overlay when unseen, no 210 ms Home. (3) One welcome: violet dusk, gold frame, meadow, expressive sprites, two buttons "Find my first plant" -> `/scan/` and "Explore the deck" -> `/herbdex/`; remaining tips deferred to first use of each page; tour replayable from profile (`welcome-tour.ts`); skip/resume stores seen; repeat launches land on Collection/Home with no overlay; do not gate `/herbdex` reloads. Owners: `first-run.ts`, `WelcomeIntro`, `WelcomeScenes`, `walkthrough.ts`, `globals.css`, `app/page.tsx` = ui; **`layout.tsx` (head script) = coordinator SCR**.

## K. Ownership, split, order, tests
| Change | Lane | SCR? |
|---|---|---|
| Welcome one-screen, first-frame, tips on first use | ui | layout.tsx head script: coordinator SCR |
| First Find summary reuse (`DiscoveryCelebration`, WhatsNext trim, FirstQuestCard copy), host stacking CSS, haptics | ui | no |
| Scan duplicates, quota label, consent/provider wording, "None match/another angle", ScanScout | scan (`components/scan/**`, `scan-*`) | `ScanPanel.tsx`, `scan-receipt.ts` are coordinator exact paths: SCR |
| Sign-in link + return target | coordinator (auth-redirect, AuthForms, account, AuthProvider) + scan | SCR |
| New earned-moment kind | coordinator | recommend none |
**Branch split:** `agent/scan/first-find-scan` (ScanOutcome, ScanGoal, consent/allowance copy, candidate options, sign-in link, tests) and `ui/first-find-welcome` (welcome, FirstQuestCard, celebration/What's Next, host CSS). No shared files except via the SCR PR (ScanPanel mount points, layout head). Order: SCR (coordinator) -> ui welcome -> scan -> integrate -> preview.
**Tests to add:** gate resolves before first paint (no Home flash; no white first frame); `/herbdex` reload never re-opens after dismiss or Escape; two-button routing; first-find summary shows XP delta, badge, Amber Ring once and nothing on repeat; refusal+earned hosts never overlap; quota not labelled "goal"; consent text vs default provider; sanitized `next` (open-redirect, per-account); signed-out collect shows link; haptic fires once on reveal and never under reduced motion.
