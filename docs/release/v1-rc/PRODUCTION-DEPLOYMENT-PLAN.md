# PlantDex V1: production deployment plan

**PRODUCTION STATE: UNKNOWN.** The repo's Supabase token cannot see production (probes returned 403 / "not visible"). Until the owner pastes the
output of `docs/release/v1-rc/prod-probe.sql` (SELECT-only, production SQL editor) into section 1b, every assumption below about what production
holds is unverified. Owner click-paths: `OWNER-ACTIONS.md`.

**STATUS: PLAN ONLY. EVERY STEP BELOW IS NOT EXECUTED.** Written 2026-12-09 on `release/v1-rc` (`1f88a4c8` + release config). No production read, no
migration, no deploy, no secret, no variable, no workflow dispatch, no Pages deploy and no push to `claude/planning-session-61zwro` or `integration`
happened. Every command is an instruction for the owner, who runs it and approves it. Production = `vygiamigomwlvnwkryyl`; TEST = `vgjehmwcpavflbfhbbrp`.

Builds on `docs/release/production-promotion-plan.md` (gates G1-G6, probe SQL 3b/3c, workflow names) and corrects it where this build differs:
0012 is now required (account deletion reads its tables), and 0014-0023 are in scope. Reasons: `BLOCKERS.md` section 1.

## 0. Decisions needed before step 1 (owner)

| ID | Decision | Recommendation |
|---|---|---|
| D1 | Public activation of the 80 expansion cards, and art/licence for the 62 cards whose approval is unrecorded | Decide per card; ship fewer ids if any art is unapproved (edit the seed list and `src/data/expansion-approved.json` together) |
| D2 | Field Board in V1 (0011/0013/0019 and the `/leaderboard` page; display names are user content) | Ship with the board only if a name filter and report contact are accepted; otherwise leave 0011 out and accept that `delete-account` needs `leaderboard_participants`, so apply 0011 anyway and leave nobody listed |
| D3 | Discovery enforcement ON at launch | Leave OFF at deploy; decide after TestFlight (step 13) |
| D4 | First-scan agreement wording about virtual currency (B3) | Replace before step 14 |
| D5 | Push plugin removal | Remove before the first archive |
| D6 | Provider plan and quota (global cap 450/day) | Confirm with the provider before launch |
| D7 | Backup posture (G3): PITR or a manual dump | Required before step 3 |

## 1. Pre-flight (read-only). NOT EXECUTED

Gate: **no step after this starts until the output of every item is pasted back and matches "expected".**

### 1a. Workflows (read-only; dispatch from the default branch UI or `gh workflow run <name> -f project_ref=vygiamigomwlvnwkryyl`)

| Workflow | Expected |
|---|---|
| `Release checkpoint (read-only)` (`release-checkpoint.yml`) | Function list, backups/PITR posture, row counts recorded as the BEFORE. Save the output. |
| `Check Supabase auth config` | Confirm email ON; redirect list printed (step 8 adds to it) |
| `Check the function secrets` | Names present/absent only. Record which of the step-6 names are missing |
| `Edge function identity (read-only)` | Which deployed bodies already match this checkout |
| `Check the Supabase token` | Token valid and scoped to production |
| `Check the live site` | Bundle points at production, not TEST |

Do NOT dispatch `run-migration.yml`, `deploy-function.yml`, `deploy.yml`, `live-*`, `comparison-account.yml`, `ingest-species.yml` in this step.

### 1b. SQL (Supabase SQL editor, production, paste whole result back)

1. `docs/release/production-promotion-plan.md` section 3b (0001-0015 presence) and 3c (policies, definer functions, RLS, paywall, bucket, counts).
2. `docs/release/production-security-posture-check.sql` (0016 piece by piece, enforcement flag, triggers, grants).
3. `docs/release/v1-rc/prod-probe.sql` (adds 0024, data-compatibility counts and constraints), or this shorter probe (read-only):

```sql
with probes(mig, ok) as (values
  ('0011 leaderboard',  to_regclass('public.leaderboard_participants') is not null and to_regprocedure('public.leaderboard_standings(text,integer)') is not null),
  ('0012 boss_forms',   to_regclass('public.boss_forms') is not null and to_regclass('public.challenge_completions') is not null),
  ('0013 integrity',    to_regprocedure('public.is_catalogue_herb(text)') is not null and to_regprocedure('public.sighting_photo_exists(uuid,text)') is not null),
  ('0014 confirm_scan', to_regprocedure('public.confirm_scan(text,text,text,numeric,text,text,text)') is not null),
  ('0016 capture',      to_regclass('public.discovery_enforcement') is not null and to_regclass('public.capture_receipts') is not null
                        and to_regprocedure('public.claim_discovery(text)') is not null and to_regprocedure('public.open_capture_session()') is not null),
  ('0017 daily offers', to_regclass('public.research_daily_offers') is not null and to_regprocedure('public.record_daily_offers(uuid,text[],integer)') is not null),
  ('0018 receipt floor',exists (select 1 from information_schema.columns where table_schema='public' and table_name='capture_receipts' and column_name='score')),
  ('0019 journal zero', coalesce((select pg_get_functiondef(p.oid) like '%* 0)::int as j_points%' from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                                   where n.nspname='public' and p.proname='leaderboard_standings' limit 1), false)),
  ('0020 eligible',     to_regclass('public.eligible_cards') is not null),
  ('0021 sighting date',exists (select 1 from pg_constraint where conname='sightings_date_not_future')),
  ('0022 coins',        to_regclass('public.coin_ledger') is not null and to_regclass('public.coin_payout_switch') is not null and to_regprocedure('public.card_of_the_day(date)') is not null),
  ('0023 suspicion',    exists (select 1 from information_schema.columns where table_schema='public' and table_name='scans' and column_name='capture_suspicion'))
)
select mig, ok as applied from probes order by mig;

-- Facts that change what is safe (counts only, no rows):
select (select count(*) from auth.users) users,
       (select count(*) from public.discoveries) discoveries,
       (select count(*) from public.sightings) sightings,
       (select count(*) from public.scans) scans,
       (select count(*) from public.leaderboard_participants) board_participants;   -- run only if 0011 shows applied
```

Expected on a never-promoted production: 0011-0023 all `false` (some of 0011-0013 possibly `true`). **Stop** if 0016 is `true` while 0013 is `false`, if
0011 is `true` and 0013 `false`, or if `board_participants > 0` while 0019 is `false`: 0019 re-scores journal entries to 0 for players already listed, which
conflicts with "no retroactive rescoring" in `CLAUDE.md`; bring that to the owner first.

### 1c. Restore point (G3). OWNER

Check `GET /v1/projects/vygiamigomwlvnwkryyl/database/backups` (printed by the checkpoint). No PITR: take a manual dump or accept in writing that every step is
additive and fix-forward. Record row counts (1a, 1b) as the "before".

## 2. Branch and approvals. OWNER

`release/v1-rc` is the ref every dispatch below uses (`--ref release/v1-rc`), so the SQL and function code run are exactly the reviewed tree. Nothing is merged
to `integration` or the production branch by this plan.

## 3. Migrations. NOT EXECUTED

For each file in the list that step 1b showed missing, in this order, one per run, re-running the probe after each:

```bash
gh workflow run "Run a Supabase migration" --ref release/v1-rc \
  -f project_ref=vygiamigomwlvnwkryyl -f migration=<FILE> -f directory=migrations
```

| # | `<FILE>` | Depends on | Verify (expect `true`) | Rollback |
|---|---|---|---|---|
| M1 | `0011_leaderboard.sql` | 0001-0010 core | probe `0011 leaderboard` | additive: `drop` the new objects only if no one joined; else leave |
| M2 | `0012_boss_forms.sql` | 0001 | probe `0012 boss_forms` | tables empty (feature off); `drop table` if unused |
| M3 | `0013_leaderboard_integrity.sql` (**immediately after M1**; note the gap) | 0011 | probe `0013 integrity`; query 3c-8 | constraints are `NOT VALID`: `alter table ... drop constraint`; dropped insert policies re-creatable from 0001 |
| M4 | `0014_confirm_scan.sql` | 0002 | probe `0014 confirm_scan` | `drop function public.confirm_scan(...)`; the app flag then must not be on |
| M5 | `0016_discovery_capture_enforcement.sql` | 0013 | probe `0016 capture`; `select enforce from public.discovery_enforcement` = `false` | `docs/discoveries/sql/0016_rollback.sql` (never deletes player records) |
| M6 | `0017_daily_research_offers.sql` | 0016 helpers not required; 0001 | probe `0017 daily offers` | additive; drop the function set if abandoned |
| M7 | `0018_receipt_confidence_floor.sql` | 0016 | probe `0018 receipt floor`; `select public.capture_config()->>'receipt_min_score'` = `0.15` | re-apply 0016's `claim_discovery` body |
| M8 | `0019_leaderboard_journal_zero.sql` | 0013 | probe `0019 journal zero` | re-apply 0013's function body |
| M9 | `0020_eligible_cards.sql` | 0013 | probe `0020 eligible`; `select count(*) from public.eligible_cards` = `54` | `drop table public.eligible_cards` after restoring 0013's `is_catalogue_herb` array body |
| M10 | `0021_sighting_date_not_future.sql` | 0001 | probe `0021 sighting date` | `alter table public.sightings drop constraint sightings_date_not_future` |
| M11 | `0022_coins_card_of_the_day.sql` | 0016, 0018 | probe `0022 coins`; `select enabled from public.coin_payout_switch` = `false` | `docs/release/engage/coins-cotd.md` rollback (payout off first) |
| M12 | `0023_scan_suspicion.sql` | 0016, 0018, 0022 | probe `0023 suspicion` | `alter table public.scans drop column capture_suspicion;` then re-apply 0022's `claim_discovery` |
| M13 | `0024_field_board_moderation.sql` (after M12) | 0011, 0013 | probe `0024 moderation` | `drop table public.board_name_reports`; re-apply 0013's `is_safe_display_name` |

Never dispatch: `0010` (not needed), `0015` (not in this tree; never for production), anything with `directory=seeds` (the workflow refuses production, correctly).
0006-0009 are documented applied; if probe 3b shows any missing, apply it first in numeric order.

After M13, re-run 1b: all 13 `true`, `enforce = false`, payout switch `false`, row counts equal to the BEFORE. **Go/no-go G-DB.**

## 4. Expansion eligibility seed. NOT EXECUTED. OWNER (D1)

File: `supabase/release/prod-eligible-cards-expansion-80.sql` (new, not applied, TEST-seed unrelated). Paste it into the **production SQL editor** (it is outside `seeds/` and
`migrations/` so no workflow runs it). It asserts 0020 exists with exactly 54 base rows, inserts the 80 approved ids, then fails the transaction unless there are
exactly 80 expansion rows, none of the five held ids, and 134 in total. Tested on a local Postgres 16 with 0020: 134 / 80, idempotent on a second run, rollback returns 54.

Verify: `select count(*) from public.eligible_cards;` = `134`; `select public.is_catalogue_herb('cornus-florida'), public.is_catalogue_herb('artemisia-frigida');` = `t, f`.
Rollback: `supabase/release/prod-eligible-cards-expansion-80.rollback.sql` (only while no player holds expansion progress; otherwise turn the function mode off instead).

## 5. Function secrets (names only; values entered by the owner in the dashboard). NOT EXECUTED

| Secret | Value rule |
|---|---|
| `PLANTNET_API_KEY` | provider key (or `PLANT_ID_API_KEY` and `PLANT_IDENTIFICATION_PROVIDER=plantid`) |
| `SPECIES_ATTESTATION_SECRET` | random, dedicated, never the service-role key; unset means no new species mint |
| `SCAN_QUOTA_SALT` | optional random string; unset falls back to a key-derived salt |
| `PLANTDEX_EXPANSION` | `active` (the workflow cannot bake it for production; the project token cannot write secrets) |
| `IDENTIFICATION_COMPARISON` | must NOT be set to `on` |

Verify with `Check the function secrets`. Rollback: unset or change the secret; redeploy is not needed for the mode secret (read at start; redeploy to be sure).

## 6. Edge functions. NOT EXECUTED

Only after **G-DB** and step 4/5. Individually, never `all` (that would include `challenge-submit`):

```bash
for f in delete-account herbdex-action seed-packet identify-plant redeem-deck-code; do
  gh workflow run "Deploy Supabase edge function" --ref release/v1-rc \
    -f project_ref=vygiamigomwlvnwkryyl -f function=$f -f expansion_mode=off
done
```

(`expansion_mode=active` is refused for production by design; `off` deploys the committed mode and the secret from step 5 selects `active`.)
Run `Edge function identity (read-only)` afterwards: every one matches this checkout. Rollback per function: dispatch the same workflow with `--ref <previous commit>`;
functions are stateless. The existing web client (flags off) stays compatible: the capture ask in `identify-plant` is optional, and `herbdex-action` ignores
`dailyTaskIds` and records offers itself; confirm with the web smoke test in step 9.
**Go/no-go G-FN:** `delete-account` deployed only now, because it needs the 0006/0008/0011/0012/0022 tables.

## 7. Auth. OWNER (dashboard). NOT EXECUTED

Authentication > URL Configuration > Redirect URLs: **add** `capacitor://localhost/**`; keep `https://plantdex.online/**` (wildcard needed for `returnTo`). Site URL unchanged.
Confirm email stays ON. Read back with `Check Supabase auth config`. Rollback: remove the added entry.

## 8. Web (plantdex.online) and the shared backend

The web deploys only on a push to `claude/planning-session-61zwro` (`deploy.yml`), **which this plan never touches**. That build sets no expansion, camera, consent, native or coin
flag (`next.config.ts` defaults them to `off`; `deploy.yml` sets only Supabase, Plausible, Stripe, price, donate and `BOSS_FORMS=off`). So after steps 3-7 the website looks and
behaves as today, on a backend that now also accepts the expansion ids and holds the coin tables. Consequences to accept knowingly:

1. Expansion ids are valid for any authenticated client of this backend, not only the app (the database and functions are shared).
2. Coins are earned only through the in-app camera claim (`claim_discovery`), which the flag-off web build never calls: the web cannot earn them.
3. If enforcement is switched ON (step 13) the flag-off web client's direct `discoveries` inserts for new cards are refused: that is a web behaviour change and needs D3.
4. A later web promotion (a separate approval) is where the expansion, camera and coin UI would become visible on plantdex.online. Recommended order then: web flags on only after
   the app has shipped and payouts have been on for a day without anomalies.

Recommended overall order: **database -> seed -> secrets -> functions -> auth -> app build -> TestFlight -> payout switch (last)**; the web is not part of it.

## 9. Post-deploy checks, production, before any build. NOT EXECUTED

* `Check the live site`: still points at production.
* Web smoke on plantdex.online with a throwaway account (created and deleted through `/profile`): sign in, discover a card on a card page, reload (progress persists), delete the account (this exercises
  `delete-account` against every table).
* `Release checkpoint (read-only)` again; row counts equal the BEFORE plus only the throwaway's rows (then removed).
* `docs/release/production-security-posture-check.sql` and 3c queries 1-3: no new `INSERT/UPDATE` policy on a write-once table; `coin_ledger` has only a select policy.

Stop conditions: a row count that fell, a 3c result that differs from expected, a function error rate above baseline. Stop; do not fix forward blindly.

## 10. Production iOS build. NOT EXECUTED (and impossible before step 6)

On the Mac, in a checkout of `release/v1-rc` (the script reads credentials from the environment only; nothing is committed):

```bash
npm ci
export PROD_SUPABASE_URL="https://vygiamigomwlvnwkryyl.supabase.co"
export PROD_SUPABASE_ANON_KEY="<production publishable/anon key from the dashboard>"
APP_VERSION=1.0.0 BUILD_NUMBER=1 I_CONFIRM_EXPANSION_ART_APPROVED=yes \
  RELEASE_TARGET=prod bash scripts/release/build-ios-release.sh
```

It fails if the TEST ref, `supabase.test`, fixture markers or draft Boss Form text are in the export, if the key is a secret key, or if a push entitlement exists. Then Xcode: Team, Archive,
Validate, upload to TestFlight (script's closing text). Commit the version bump with the tag. Rollback: do not release the build; nothing server-side depends on a binary existing.

## 11. TestFlight verification, production backend. NOT EXECUTED

`docs/release/first-find/iphone-acceptance-checklist.md` and the device checklist in `docs/release/engage/final.md`, against production with the **reviewer account** (REVIEWER-NOTES.md). Payouts are still OFF: expect "Coin rewards are coming soon".

## 12. Reviewer account. OWNER

Create in the production dashboard (Authentication > Add user, auto-confirm), not through the app; credentials go only into App Store Connect "Sign-in information". Details in `REVIEWER-NOTES.md`.

## 13. Optional, separate approval: discovery enforcement (D3). NOT EXECUTED

Only after step 11 and the web decision in step 8. In the production SQL editor (service role / owner):
`select public.set_discovery_enforcement(true, now() - interval '1 minute', 'ENFORCE NEW DISCOVERIES');`
Everything recorded up to the cutoff is grandfathered, nothing is revoked. Rollback: `select public.set_discovery_enforcement(false, null, '');` (receipts and grandfather rows stay).

## 14. Coin payout switch. LAST. NOT EXECUTED. OWNER

Preconditions: D4 done (agreement wording), steps 9 and 11 passed, App Review approved or release day. In the production SQL editor:
`select public.set_coin_payouts(true);` Verify: `select enabled from public.coin_payout_switch;` = `true`; one capture of the day's card pays +50 once for the throwaway/reviewer account.
Rollback (immediate, stops all awards, loses nothing): `select public.set_coin_payouts(false);`

## 15. Declaration

Nothing above was run. The SQL in 1b and the seed were checked against the repository's migration files and (seed only) a local throwaway Postgres 16; none ran against Supabase.
