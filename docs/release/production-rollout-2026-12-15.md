# Production rollout, 2026-12-15 (update to `production-promotion-plan.md`)

Status: **PREPARED, NOT EXECUTED.** Nothing in this file has been run against production, and no agent may run a step marked OWNER. It updates `production-promotion-plan.md` (written when the branch was 37 commits behind) for what has been built since: the capture/receipt system, the Field Board, the weather function, research retirement, the reminders and location pages, email via Resend and the `plantdex://` links. Read that plan's gates (section 2) and read-only checks (section 3) first; they still apply unchanged.

## What production is, and what this release is
- Production web: the `claude/planning-session-61zwro` branch (`e3a5d4ed`). This checkout is ~2,300 files ahead of it. **Merging to that branch deploys plantdex.online**, so the web promotion is a separate owner decision from the iOS release.
- Submitted iOS build: **1.0.0 (1)**, untouched. This release is **1.1.0 (2)** (`release/version.env`). The iOS app is a static bundle talking straight to Supabase, so the backend must be ready **before** the build goes to TestFlight.
- The TEST ZIPs are not release candidates. A release candidate is built only by `scripts/release/build-ios-release-1-1.sh`.

## Tooling added (all guarded, none run against production)
| Piece | What it does |
|---|---|
| `release/flags.production.env` | The reviewed list of production flags, each with the backend prerequisite. Test-only flags (`WHILE_AWAY` fixtures, Georgia preview, Boss Forms, ID location hint) are absent = off. |
| `scripts/release/build-ios-release-1-1.sh` | Builds the iOS package from the environment's production URL + publishable key. Refuses: any other URL, the TEST ref anywhere, a secret/service key, a dirty tree, test flags in the environment. Runs `npm run verify`, builds, audits the bundle before and after `cap sync`, stamps 1.1.0 (2), zips. |
| `scripts/release/check_release_bundle.py` | Fails on the TEST ref, `service_role`, a JWT whose role is not anon, or a bundle that does not contain the production ref. Prints counts only. |
| `release/version.env` | Version and build number (the only place to change them). |
Verified with placeholder inputs only: each refusal triggers, and a full dry run with a dummy key builds, passes both bundle audits and stamps 1.1.0 (2). It has never been run with the real key, never opened in Xcode, never run on a device. The dry-run ZIP was deleted.

## Backend delta (what production lacks, from `git diff` against the production branch)
Migrations **not** on the production branch: 0014, 0016 to 0027. Production's applied state has no ledger, so probe it (plan section 3b) before trusting any line below.
| Migration | Needed by this build? | Note |
|---|---|---|
| 0011, 0013 (Field Board, integrity) | Yes, **if the Field Board ships** | Check whether already applied (plan section 1 says 0011 was not). |
| 0014 `confirm_scan` | Yes (`CONFIRM_SCAN_RPC=on`) | |
| 0016 capture enforcement | Yes (`CAMERA_CAPTURE=on`) | Adds the capture tables and triggers. **The enforcement switch defaults OFF and the migration never turns it on**; until `set_discovery_enforcement(true, ...)` is run (OWNER), old and new clients behave as today. Decide separately when to enforce (plan gate G5). |
| 0018 receipt confidence floor | Yes | 0.15, owner-reviewable (`receipt-confidence-decision.md`). |
| 0019 journal pays 0 on the Field Board | Yes | Closes the "lookup note scores points" gap. |
| 0021 sighting date not in the future | Yes | |
| 0022 coins / Card of the Day | Yes | `claim_discovery` returns coins, so the confirm flow expects it. |
| 0023 scan suspicion | Yes | Screen-signal flag stored with the scan. |
| 0024 Field Board moderation | Yes, if the Field Board ships | Display-name filter. |
| 0025, 0026 weather cache | Yes (`GARDEN_WEATHER=on`) | Additive; the function works without 0026. |
| 0027 research retired | Yes | A trigger that silently skips new `research_completions`. **It also applies to 1.0.0 players**: their new research completions stop being recorded. Earned ones are untouched. |
| 0017 daily research offers | **No** (research is retired and the server no longer records offers) | Confirm with `test-apply-plan-0017-0019.md` before skipping. |
| 0015, 0020 expansion | **Only if the expansion ships** (owner decision 1) | 0015's own header says never to production in its present form: use `supabase/release/prod-eligible-cards-expansion-80.sql` as written for production. |
Edge functions to deploy (OWNER, `deploy-function.yml`, project `vygiamigomwlvnwkryyl`): `identify-plant`, `herbdex-action`, `seed-packet`, `delete-account`, `redeem-deck-code`, and the new `weather-observations`. Not `challenge-submit`. `expansion_mode` stays `off` unless decision 1 says otherwise. Run `check-function-secrets.yml` first (`PLANTNET_API_KEY` or the plant.id pair, `SPECIES_ATTESTATION_SECRET`; `IDENTIFICATION_COMPARISON` and `IDENTIFY_LOCATION_HINT` must be unset).

## Auth on production (OWNER, Supabase dashboard)
- **Confirm email ON** (check with `check-auth-config.yml`).
- **Custom SMTP via Resend**, same settings as TEST (`docs/auth-email-upgrade.md` section 2): verified sending domain, a sending-only API key entered only in the dashboard, "Rate limit for sending emails" set, minimum interval 60 s. Use the PRODUCTION sender name (`PlantDex`), not the TEST one.
- **Redirect allow-list**: `https://plantdex.online/**` (existing), `capacitor://localhost/**`, and **`plantdex://**`** (new, required by `NEXT_PUBLIC_EMAIL_LINK_SCHEME=on`).
- Name Resend as an email processor in the privacy page and App Store privacy answers.

## Owner decisions
**Decided 2026-12-15 (in chat):**
0. **Capture enforcement (0016) ON at launch**, approved by the owner. The migration installs it OFF; turning it ON is one owner command, `select public.set_discovery_enforcement(true, <grandfather cutoff>, 'ENFORCE NEW DISCOVERIES')`, run only after 1.1.0 and the new web build are live and a real camera capture has been claimed on production. **Consequence to plan for:** from that moment 1.0.0 players and the current website cannot collect a NEW card (no receipt), so the website must ship the camera flags in the same window (`deploy.yml` currently sets none) or stop offering its two-tap "found it".
1. **Ship the 80-card expansion.** `NEXT_PUBLIC_EXPANSION=active` in `release/flags.production.env`. Production needs: migration **0020** (not 0015), then `supabase/release/prod-eligible-cards-expansion-80.sql` pasted into the production SQL editor by the owner (it refuses to run unless 0020 is applied and exactly the 54 base cards exist; idempotent; rollback file beside it), and the functions deployed with `expansion_mode=active`. **Open: confirm the artwork rights/licences are held** (`docs/release/expansion/OWNER-APPROVAL.md`, last section).
2. **Ship the Field Board** (so 0011, 0013, 0019, 0024 are required; probe which are already applied).
3. **Garden weather ON at launch** (needs `weather-observations` deployed and 0025 + 0026).
4. **Confirm email is ON and the redirect list is set** (owner reports both done on production; re-check with `check-auth-config.yml`).
5. **Sign in with Apple / Google: not in this release.**

**Still open:**
- While You Were Away stays off (fixture mode must not ship; real weather mode is a later decision). Georgia trail stays off.
- Leftover "Field Researcher" wording and `/terms`; Journal keeps one photo per entry; the 90-place town list.

## Capture enforcement (migration 0016), in plain words
Today a signed-in player's phone writes "I found this plant" straight to the database, and the database accepts it. Anyone who knows the (public) Supabase address can therefore add any card by calling that API directly, and XP, levels, Field Cards, the Garden and Field Board points all pay for it. **Enforcement** is a switch inside the database that, once ON, refuses a NEW card unless it comes with a one-time receipt the server issues only when the in-app camera captured the plant and `identify-plant` accepted it. Cards a player already holds are grandfathered, never revoked. The migration installs everything but leaves the switch OFF: nothing changes for anyone until the owner runs `set_discovery_enforcement(true, <cutoff>)`. Why wait: while it is OFF, 1.0.0 players and the website still collect the old way; once ON, they cannot collect a new card at all (the website's two-tap "found it" and 1.0.0 have no receipts). So: ship 1.1.0, let players update, watch the receipt numbers, then turn it ON with a cutoff.

## Production probe result (owner ran Queries 1 and 2, 2026-12-15)
- **Already applied on production:** 0001-0009, 0011-0014, 0016-0024. **Missing:** 0025, 0026, 0027, and 0010 / 0015 (neither is needed: 0010 is unused, 0015 is superseded by 0020).
- So production already holds the capture tables, the Field Board, coins, scan suspicion and board moderation. **Not yet known:** whether capture enforcement (0016's switch) is already ON, how many cards `eligible_cards` holds, and the coin payout switch. Query 3 (below) answers it; nothing proceeds until we know.
- Scale: 17 users, 38 discoveries, 10 sightings, 3 profiles, 17 seed-shelf rows. Security posture looks right: every public table has RLS, `profiles` is the only table with a client UPDATE policy, no security-definer function is callable by `anon`, the photo bucket is private with the 8 MiB and jpeg/png/webp limits.
- **Query 3 result (owner, 2026-12-15):** enforcement `enforce = false` (switch changed 2026-12-09, never on, no cutoff); 35 grandfathered rows; 3 capture receipts and 5 capture sessions exist; coin payouts **disabled**; `eligible_cards` = **134** = 45 `collection-01` + 9 `field-cards` + **80 `collection-02-draft`**; 13 research completions, 3 daily offers.
- **So the expansion seed is ALREADY applied on production** (the 80 are in `eligible_cards`). That step is dropped. What stays open for the expansion: confirm the functions are deployed with `expansion_mode=active` (release checkpoint / function identity will say) and the artwork rights statement.
- Capture enforcement is installed and OFF, exactly as planned: turning it ON at launch is the single owner command in decision 0. Coin payouts stay off (not part of this release).
- **Workflow results (owner ran all seven, all green; read by an agent from the run logs):**
  - **Functions on production:** `delete-account` v20, `herbdex-action` v23, `identify-plant` v21, `seed-packet` v18, `redeem-deck-code` v3, all ACTIVE, `verify_jwt` on. All four code-bearing ones were last deployed 2026-12-09 (from `release/v1-fixes`), so **every one needs redeploying with the current code**, and `weather-observations` does not exist yet. `challenge-submit` is absent, as intended.
  - **Secrets:** `PLANTNET_API_KEY`, `SPECIES_ATTESTATION_SECRET`, `SCAN_QUOTA_SALT` set; provider is plantnet; `IDENTIFICATION_COMPARISON` not on. (`PLANT_ID_API_KEY` unset: only matters for comparison mode.)
  - **Auth:** Confirm email ON; Site URL `https://plantdex.online`; redirect list has `https://plantdex.online/account/`, `https://plantdex.online/account/reset/`, `capacitor://localhost/**` and the GitHub Pages URL. **Missing: `plantdex://**`** (required for the app's email links) and a wildcard such as `https://plantdex.online/**` (an exact-path entry cannot match a `?returnTo=` link, so Supabase would fall back to the Site URL).
  - **SMTP:** not configured on production (owner). With Confirm email ON this means Supabase's built-in sender (2/hour, team addresses only): **real players cannot reliably receive a sign-up email today.** Resend must be set up on production before launch.
  - **Backups:** production has no platform backups (`pitr_enabled: False`, none listed). The owner made a manual dump from a terminal and holds it locally; that is the restore point for gate G3 (see "Restore point" below).
  - **Live site, entitlements, token checks:** all PASS; the deployed web bundle points at production.
- **SMTP fixed (owner, 2026-12-15):** production now sends through Resend. The first attempt failed with `550 This API key is not authorized to send emails from mail.plantdex.online`: Resend had verified `plantdex.online` (the root), so the sender had to be `no-reply@plantdex.online`, not the unverified `mail.` subdomain. After changing the sender the password-reset email arrived. Production SMTP and the two redirect entries are done; the production email path is verified for password reset only (sign-up confirmation and the app's `plantdex://` links are verified on a phone later).
- **Restore point (G3):** a manual dump is acceptable if it contains the `public` AND `auth` data (without `auth.users` a restore loses every login), and the owner can read it back. It does not contain the photos in Storage (`sighting-photos`); those are not touched by this release. Keep the file private (it holds emails). Confirm what it contains before the first production change.

- **Migration batch for production (after the gates, one `run-migration.yml` run each):** `0025_weather_obs_cache.sql`, `0026_weather_obs_point_cache.sql`, `0027_research_retired.sql`. **0027 has never been applied or tested on TEST** (only 0025 and 0026 were): apply it on TEST first. The expansion seed is already on production. Then the six functions, with `expansion_mode=active` (verify what is deployed first).

## Ordered steps (each OWNER step needs your written go; I can run the workflow dispatches once you say so)
1. Gates G1 to G6 and the read-only probes (plan sections 2 and 3). Paste the output.
2. Restore point (plan G3).
3. Migrations, in numeric order, one `run-migration.yml` run each, reading each result before the next.
4. Function secrets check, then deploy the functions.
5. Auth settings above; send one email to a real inbox of yours from production.
6. Privacy page review and App Store privacy answers (`docs/privacy-app-store-checklist.md`), App Review notes (a working test account), new screenshots (`scripts/ios-appstore-screenshots.mjs`).
7. Build: `PROD_SUPABASE_URL=https://vygiamigomwlvnwkryyl.supabase.co PROD_SUPABASE_ANON_KEY=<publishable key> scripts/release/build-ios-release-1-1.sh`. In Xcode: Product > Archive, upload to TestFlight.
8. **Run the whole phone checklist on the TestFlight build against production with a fresh account** (fresh install, welcome, location allow/deny, reminders, sign up by email, relaunch, sign out/in, reset, scan reward, planting, Learn, Save to Field notes, delete account).
9. Only then submit 1.1.0 (2) for review. The web promotion (merging to the production branch) is independent and can follow.

## Rollback
Migrations: each has a rollback file where one exists (0016 has `0016_rollback.sql`); nothing here deletes player rows. Functions: redeploy the previous revision. iOS: 1.0.0 stays live until 1.1.0 is released; keep 1.1.0 on phased release.

## What I could not do
No production credentials, dashboard or DNS access, no Resend access, no Xcode device run. Everything above is therefore unexecuted and unverified against production.
