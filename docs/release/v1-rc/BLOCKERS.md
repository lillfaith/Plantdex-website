# PlantDex V1 release candidate: blockers audit

Branch `release/v1-rc` at `1f88a4c8` (= `engage/final` = `checkpoint/v1-frozen-1f88a4c8`), plus release-config files only. Audit date 2026-12-09.
**Production (`vygiamigomwlvnwkryyl`) was not read, written or dispatched against.** Every "production state" row below is therefore UNKNOWN
until the owner runs the read-only probes in `PRODUCTION-DEPLOYMENT-PLAN.md` section 1. TEST (`vgjehmwcpavflbfhbbrp`) facts come from the
repo's own records (`docs/release/engage/final.md`), not from a fresh probe.

Status: **READY** = nothing more to do, evidence cited. **NEEDS OWNER** = a decision or a dashboard/credential action only the owner can take.
**BLOCKED** = cannot ship until something is done or learned first.

## Summary: what stops a production release today

| # | Blocker | Status |
|---|---|---|
| B1 | Production migration state is unknown, and the build needs 0011-0014 and 0016-0023 there (0020-0023 certainly are not) | BLOCKED (run probes) |
| B2 | Expansion art/licence approval is unrecorded for 62 of the 80 active cards | NEEDS OWNER |
| B3 | First-scan agreement still says "PlantDex has no virtual currency today" while coins ship | NEEDS OWNER (legal copy) |
| B4 | Legal review of agreement + privacy copy not done | NEEDS OWNER |
| B5 | Discovery-enforcement switch: owner has not said whether V1 turns it on (it changes the web client's behaviour) | NEEDS OWNER |
| B6 | Supabase redirect allow-list and function secrets are dashboard-only | NEEDS OWNER |
| B7 | Real-device run of the Release build has never happened (Linux builds only) | BLOCKED (Mac + iPhone) |
| B8 | Field Board shows opt-in display names with no filter or report path (guideline 1.2) | NEEDS OWNER |
| B9 | Apple Developer account, App Store Connect record, support URL, screenshots | NEEDS OWNER |

Fixed in this branch (release config only): **`PrivacyInfo.xcprivacy` was missing** (added, in the target's Resources phase);
**no release build recipe existed** (`scripts/release/build-ios-release.sh`). No feature, UI or gameplay file changed.

## 1. Database

| Item | Status | Evidence / note |
|---|---|---|
| Production migration state | **BLOCKED** | No ledger exists (`run-migration.yml` does not write `schema_migrations`). Documented: 0001-0009 applied; 0011 NOT applied; 0010, 0012, 0013 no evidence (`docs/release/production-promotion-plan.md` section 0). Probe SQL: plan section 1. |
| Set production needs for this build | READY (plan) | **0011, 0012, 0013, 0014, 0016, 0017, 0018, 0019, 0020, 0021, 0022, 0023** in that order. Reasons below. |
| 0010 botanical catalogue | READY (do not apply) | No client or function reads `catalog_*` / `collectible_cards`. |
| 0012 boss forms | **NEEDS the tables, not the feature** | `delete-account` `USER_TABLES` lists `challenge_completions` and `boss_forms`, and `export-account-data.ts` reads them. Only `capture_receipts`, `discovery_grandfathered`, `research_daily_offers` are tolerated when missing (`delete-account/index.ts` line 219). Without 0012 (and 0011 `leaderboard_participants`, 0008 `entitlements`, 0006 `identification_comparisons`) **account deletion returns 500**, an App Review rejection (5.1.1(v)). Boss Forms stay OFF; `challenge-submit` is not deployed. This reverses the older plan's "0012 not required". |
| 0014 `confirm_scan` | READY | Required because the release build sets `NEXT_PUBLIC_CONFIRM_SCAN_RPC=on` (`src/lib/scans.ts` line 553). Independent of 0016. Atomic confirm only; F-04 in `docs/release/v1-qa-report.md` (it is not a trust boundary for "a scan happened") is addressed by 0016's receipts, not by 0014. |
| **0015 expansion ids** | READY (never) | Not in this branch (`ls supabase/migrations`). Its header says delete ids before real players. Superseded by 0020 + a seed. Must never go to production. |
| 0016 capture enforcement | READY | Additive. Switch `discovery_enforcement.enforce` defaults **false** and the migration never turns it on. With it off the only live change is that `discoveries.recorded_at` is stamped by the server clock. Depends on 0013. |
| 0017 daily offers | READY | Server-recorded offers; the function ignores a client's `dailyTaskIds` (`herbdex-action/index.ts` line 120). `herbdex-action` needs it. |
| 0018 receipt floor, 0019 journal zero, 0021 sighting date | READY | 0018 depends on 0016. 0019 depends on 0013 and changes board points (journal entries score 0). 0021 is `NOT VALID`: no row is re-checked. |
| 0020 eligible_cards | READY | Seeds exactly the 54 ids (45 printed + 9 Field Cards; verified against `src/data/herbs.json`; one id, `hypericum-perforatum`, is listed twice in the VALUES list and `on conflict do nothing` makes that harmless). RLS on, no policy, client privileges revoked; `is_catalogue_herb` is definer, `search_path=''`, revoked from `public, anon`. Needs 0013. |
| 0022 coins + Card of the Day | READY | `coin_ledger`: select-only policy `own coins read`, no insert/update/delete policy, `revoke all ... from public, anon, authenticated`; writes only via definer functions. Payout switch defaults **OFF**. Pinned by `src/lib/coins-schema.test.ts`. |
| 0023 scan suspicion | READY | Adds `scans.capture_suspicion` and `claim_discovery` v3. **The client writes this column** when the camera flag is on, so 0023 must exist before any build that sets it ships. Depends on 0016/0018/0022. |
| Seeds (`supabase/seeds/*`) | READY (TEST-only) | `run-migration.yml` refuses `directory=seeds` for any project but TEST. So the production expansion seed cannot go through that workflow. New file `supabase/release/prod-eligible-cards-expansion-80.sql` (not applied; SQL editor, owner). |
| RLS: no update policy on write-once tables | READY (repo) | grep of every `create policy` in 0016-0023: only `select` policies (`own receipts read`, `own coins read`, `own research offers read`, `own grandfathered read`). `profiles` stays the one UPDATE exception (`profile-schema.test.ts`). Production confirmation: plan section 1, query C3. |
| `coin_ledger` client insert refused | READY (repo) / verify live | `coins-schema.test.ts`; live: `supabase/seeds/check-coins-0022.sql` passed 22/22 on TEST (`docs/release/engage/final.md`). Production check: plan section 1, query C5. |
| SECURITY DEFINER hygiene | READY | Scripted check of all 32 definer functions across migrations: every one has `set search_path`. |
| Discovery enforcement ON | **NEEDS OWNER (B5)** | See section 2. |

## 2. Server functions and secrets

| Function | Deploy for V1 | Needs | Status |
|---|---|---|---|
| `identify-plant` | yes | Secrets: `PLANTNET_API_KEY` (or `PLANT_ID_API_KEY` + `PLANT_IDENTIFICATION_PROVIDER=plantid`), `SPECIES_ATTESTATION_SECRET`, optional `SCAN_QUOTA_SALT`, `PLANTDEX_EXPANSION=active`. `IDENTIFICATION_COMPARISON` must be unset. Calls 0009, 0016, 0018 RPCs. | NEEDS OWNER (secrets) |
| `herbdex-action` | yes | 0017 RPCs; `PLANTDEX_EXPANSION=active` | READY after migrations |
| `seed-packet` | yes | `SPECIES_ATTESTATION_SECRET` (unset = fails closed, no new species mint) | NEEDS OWNER (secret) |
| `delete-account` | yes | Tables from 0006, 0008, 0011, 0012, 0022 (see section 1). `coin_ledger` is not in the tolerated-missing set | READY after migrations |
| `redeem-deck-code` | yes | `REDEEM_DAILY_LIMIT` optional | READY |
| `challenge-submit` | **no** | Boss Forms only; not in `deploy-function.yml`'s single-function list | READY (do not deploy) |
| Coin / Card of the Day function | none exists | Coins are SQL RPCs (`card_of_the_day`, `coin_balance`, inside `claim_discovery`). No edge function. | READY |

* **Expansion mode on production cannot use the workflow's `expansion_mode=active`**: `deploy-function.yml` bakes it only for the TEST ref and the
  step comment says the project token cannot write function secrets (HTTP 403). So production needs the owner to set the function secret
  `PLANTDEX_EXPANSION=active` in the Supabase dashboard, then (re)deploy. Without it the deployed functions run mode `off` and **reject all 80 expansion
  cards while the database accepts them**. Status: NEEDS OWNER.
* The mode in the functions and the mode in the app must match (`src/lib/expansion.ts`, `_shared/herbdex/expansion.ts`).
* Provider quota and cost: `identify-plant` allows 5 anonymous / 10 signed-in scans per day and 450 per day globally (`index.ts` lines 188-190). A public launch
  hits 450 within a few dozen active players. The provider's plan limit is an owner/provider decision. Status: NEEDS OWNER.
* Production function bodies may be older than this checkout (`docs/leaderboard-production-checklist.md` recorded a 30-scan limit deployed against 10 in the repo).
  `function-identity.yml` answers it. Status: BLOCKED until read.

## 3. Camera recognition and integrity

| Item | Status | Note |
|---|---|---|
| Providers and keys | NEEDS OWNER | Names only above. PlantNet or Plant.id (Kindwise) per `PLANT_IDENTIFICATION_PROVIDER`; unset = PlantNet. |
| Consent before photos leave the device | READY (flag) | `NEXT_PUBLIC_SCAN_CONSENT=on` is set by the release script; wording v2 owner-approved. Legal review pending (B4). |
| Integrity limits | READY, stated | Server: single-use 10-minute capture session, image-digest single use across accounts, confidence floor 0.15, receipt expiry, UTC-day match. Client screen/print/card detection is **advisory and tamperable** (`docs/release/engage/final.md`); thresholds came from synthetic fixtures. Never claim "verified outdoors". |
| Real camera behaviour (screen, print, card, outdoor plant) | BLOCKED (B7) | NOT RUN on a device. `docs/release/first-find/iphone-acceptance-checklist.md` is the pass to run on the RC-TEST build. |
| Enforcement switch | **NEEDS OWNER (B5)** | ON means a new card needs an in-app capture receipt. The web client on plantdex.online (camera flag off, deploys from `claude/planning-session-61zwro`, unchanged by this plan) still inserts discoveries directly and would be refused. Options: leave OFF for launch (native collects via receipts, web unchanged, competitive integrity not enforced) or switch ON after the web flags are decided. Switching ON is one service-role call with a cutoff; see the plan. |

## 4. Coins and notifications

| Item | Status | Note |
|---|---|---|
| Payout switch | READY, last step | Default OFF. `select public.set_coin_payouts(true)` in the production SQL editor, only after everything else is verified. Off = UI says "Coin rewards are coming soon". |
| Coin wording | **NEEDS OWNER (B3)** | `src/lib/scan-agreement.ts` clause "Virtual currency": "PlantDex has no virtual currency today. If one is ever added, separate rules will apply and you will be asked again." Coins are live in this build, so the clause is false the day payouts switch on. It lives in legal text (`docs/release/legal/REVIEW-NEEDED.md` says it must be replaced and `AGREEMENT_VERSION` bumped). Not edited here: owner/legal copy. Apple 3.1.1: coins must stay un-purchasable and without monetary value; `/privacy` already describes the ledger. |
| Notifications | READY | Local only (`src/lib/native-wrapper/native-notifications.ts`), optional, off by default. **`@capacitor/push-notifications` is still in `package.json` and linked by `CapApp-SPM/Package.swift` although nothing imports it.** There is no `aps-environment` entitlement and no APNs key. Expect at most an App Store Connect warning about push APIs without the entitlement. Recommendation (owner): remove the dependency before the first submission (`npm uninstall @capacitor/push-notifications && npx cap sync ios`); the release script fails if an `aps-environment` key appears. Not changed here: it alters `package.json`/lockfile. |
| APNs | READY (not needed) | Not required while push stays off. |

## 5. Auth and deep links

| Item | Status | Note |
|---|---|---|
| Redirect allow-list | NEEDS OWNER (dashboard) | Add `capacitor://localhost/**` and keep `https://plantdex.online/**`. Wildcards are required for `returnTo` query strings (`src/lib/auth-redirect.ts`). `check-auth-config.yml` (read-only) reads it back. |
| Email links in the app | READY, known limit | A confirmation or reset link opens in Safari, not the app (origin is `capacitor://localhost`). Password sign-in works in-app. The reviewer account must be pre-confirmed. |
| Universal links | READY (not configured, not needed) | No `associated-domains` entitlement, no `apple-app-site-association`, no `.well-known` in `public/`. V1 does not depend on it. |
| Sign in with Apple | READY (not required) | Email + password only; no third-party login (guideline 4.8 not triggered). |
| Account deletion | READY | `/profile` -> `AccountDataSection`; `delete-account` removes photos, rows (`USER_TABLES` incl. `coin_ledger`, `capture_receipts`, `research_daily_offers`, `discovery_grandfathered`), then the auth user. Export reads the same tables (`export-account-data.ts`); `account-security.test.ts` holds both lists equal. Notification preferences and unlock records are device-local and are cleared by the `plantdex.` prefix sweep. |

## 6. Expansion

| Item | Status | Note |
|---|---|---|
| 80 active / 5 held | READY | `src/data/expansion-approved.json`: 80 ids, held = #62 `eriogonum-fasciculatum`, #100 `amelanchier-canadensis`, #123 `balsamorhiza-sagittata`, #124 `chamerion-angustifolium`, #135 `artemisia-frigida`. The seed file contains none of the five (checked by script). |
| Content approval | READY (recorded) | `docs/release/expansion/OWNER-APPROVAL.md`: botanical and medicinal safety approval of `content/expansion-85@b9f12870`, recorded 2026-12-08. It states it authorises TEST only and **public activation needs a separate approval**. |
| Art and licence | **NEEDS OWNER (B2)** | "Art approval/licence is NOT recorded for 62 cards" (`activation-report.md`). The release script refuses a prod build without `I_CONFIRM_EXPANSION_ART_APPROVED=yes`, which is the owner's statement. The draft art is staged from `expansion-assets/cards` into the build only and removed afterwards (never committed under `public/`). |
| Public activation approval | **NEEDS OWNER** | Separate written approval required by `OWNER-APPROVAL.md`. |
| Web impact | READY, stated | The web site (plantdex.online) does not rebuild from this branch. Its flags default off in `next.config.ts` and `deploy.yml` sets none of them, so expansion/coins/camera stay invisible there until someone deploys a new web build with them. The shared backend will accept expansion ids from any client once seeded. |

## 7. The iOS project

| Item | Status | Evidence |
|---|---|---|
| Bundle id / version / build | READY | `online.plantdex.app` (both configs), `MARKETING_VERSION 1.0`, `CURRENT_PROJECT_VERSION 1`; the release script sets them and verifies both configurations. The id must be registered in the Developer portal and cannot change after first submission (`capacitor.config.ts`: "Apple activation pending"). NEEDS OWNER (account). |
| Privacy manifest | READY (added) | `ios/App/App/PrivacyInfo.xcprivacy`; contents justified in `APP-STORE-PRIVACY.md`. Capacitor core ships its own manifest (`node_modules/@capacitor/ios/Capacitor/Capacitor/PrivacyInfo.xcprivacy`); the camera, haptics and local-notifications plugins use no required-reason API (grep). |
| Permission strings | READY | `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription` present. No location, microphone, tracking or user-notification keys (iOS needs none for local notifications). Suggestion: the camera string could also say the photo is sent to an identification service when the player agrees (the consent screen already says so). |
| Encryption export | READY | `ITSAppUsesNonExemptEncryption = false` (standard HTTPS only). |
| App icon | READY (confirm) | 1024x1024 RGB, no alpha, real PlantDex art. Owner to confirm it is the final icon. |
| Launch screen | READY (confirm) | `LaunchScreen.storyboard` with the PlantDex mark on plum `#170d2b`. |
| Orientation / devices | READY | iPhone only (`TARGETED_DEVICE_FAMILY = 1`), portrait, iOS 15+, dark UI. |
| Age rating | NEEDS OWNER | Questionnaire answers recommended in `REVIEWER-NOTES.md`. |
| Debug and flags | READY | Release flags in `scripts/release/build-ios-release.sh`; Boss Forms off; `CAPACITOR_DEBUG` only in `debug.xcconfig` (Debug configuration); no `server.url`. |
| TEST fixtures, QA routes | READY | Release export of this branch checked: no TEST ref, no `supabase.test`/fixture markers, no draft Boss Form text, `/quests/habitats-preview` is a 404 stub. `src/app` has no other QA route. The script repeats these checks on every build and fails if one appears. |
| Discord URL | READY | `NEXT_PUBLIC_DISCORD_INVITE_URL`; the script sets the invite recorded in `docs/release/engage/coins-cotd.md` unless `DISCORD_INVITE_URL` overrides it. Web deploys leave it unset by owner decision. |
| Commerce in the binary | READY | Script unsets the Stripe link and price so the in-app shop shows its honest "not on sale yet" state (physical goods via external link is allowed in principle; keeping it out removes a review question). Owner may revisit. |
| Analytics in the binary | READY | Script unsets the Plausible script id: the app sends no analytics, which keeps the privacy label to account and content data. |
| Field Board and display names | **NEEDS OWNER (B8)** | Opt-in display names appear to other players (`/leaderboard`). Only reserved words are blocked (`RESERVED_NAME_WORDS`); there is no profanity filter, report or block. Guideline 1.2 expects those for user-generated content. Either confirm the board is acceptable as is, add a filter and a contact route in a separate change, or leave 0011 (and the page) out of V1. |
| Support URL and contact email | NEEDS OWNER | App Store Connect needs both; not verified where the site currently publishes one. |
| Legal review | NEEDS OWNER (B4) | `docs/release/legal/REVIEW-NEEDED.md`. |
| Real-device verification | BLOCKED (B7) | Run `RC-TEST` ZIP through `docs/release/first-find/iphone-acceptance-checklist.md` and `docs/release/engage/final.md` "Device checklist". |

## 8. What was verified by what (labels)

* AUTOMATED: `npm run verify` on this branch (result in the final report of this task).
* SCRIPTED GREP on migrations and sources: definer search_path, policy kinds, `USER_TABLES` vs export, seed ids vs `expansion-approved.json` and `herbs.json`.
* BUILD: one full Release-flag pass of the script (RC-TEST target, Linux, `SKIP_CAP_SYNC` not set: export, guards, `cap sync ios`, all green); negative cases refused (wrong URL, secret key, missing art confirmation).
* NOT RUN: any production read, any Xcode build or archive, any real device, any migration or deploy.
