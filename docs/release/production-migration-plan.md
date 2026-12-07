# Production migration plan: 0014, 0016, 0017, 0018, 0019 and the discovery-enforcement rollout

**STATUS: PLAN ONLY. NOT EXECUTED AGAINST PRODUCTION.** Written 2026-12-07 on `coord/production-plan` (from `coord/launch-b2` @ `b42a94b6`).
Nothing here touched project `vygiamigomwlvnwkryyl`: no workflow dispatched, nothing deployed, no credential used or seen. Everything that was
*run* ran against throwaway local Postgres (`scripts/test_production_plan_local.sh`, `scripts/prod-plan/test_audit_sql.sh`). Every step marked
**OWNER** is an instruction to the owner; an agent does not approve its own promotion. Companions: `production-promotion-plan.md` (broader V1
promotion), `import-and-grandfathering-policy.md`, `receipt-confidence-decision.md`, `docs/discoveries/discovery-receipt-contract.md`.

Known from the owner's posture run: **0014 and 0016 absent; `discoveries` has 35 rows; the only trigger on `discoveries` is
`discoveries_enforce_limit`** (that is 0008, so 0001-0008 are present; 0016's gate trigger is not).

SQL files (all under `docs/release/sql/prod/`; every `*_readonly.sql` is a single SELECT, and the test runs each inside a `READ ONLY` transaction):

| File | Purpose |
|---|---|
| `00_migration_audit_readonly.sql` | **Step 0.** One table: migration 0001..0019 -> PRESENT / PARTIAL / ABSENT, missing objects named, ledger and switch rows |
| `10_baseline_counts_readonly.sql` | Aggregate row counts + fingerprints. Run before step 1 and after every step |
| `20_shadow_daily_readonly.sql` | Per-UTC-day shadow metrics (section 6) |
| `30_enforcement_readiness_readonly.sql` | Gates G1-G9 + READY? row (section 6) |
| `40_step_verify_readonly.sql` | Structural invariants (privileges, triggers, policies, RLS, floor, switch). Run after every step |
| `50_board_journal_impact_readonly.sql` | Who loses board points when 0019 lands (run after 0013, before 0019) |
| `0014/0016/0017/0018/0019_rollback.sql` | Section 3. `0018`/`0019` are generated from the migrations that defined the previous bodies |

---

## 1. What must already be on production (from the repo, not from production)

### 1.1 Dependencies, read from the SQL

| Migration | Hard prerequisites (it fails, or is wrong, without them) | NOT needed |
|---|---|---|
| **0014** `confirm_scan` | 0002 (`scans`), **0006** (`confirmed_*` columns it writes) | everything else |
| **0016** capture enforcement | 0001 (`discoveries/learned/mastered`), 0002 (`scan_quota`, read by `refund_scan_claim`), **0013** (`is_catalogue_herb` is used in a CHECK on `capture_receipts`: the whole file fails without it). 0008 is not required, but `claim_discovery` maps 0008's limit trigger to `collection_limit_reached` | 0014, 0015 (stated in 0016's own header; confirmed by the local run) |
| **0017** daily offers | 0001 (`research_completions`) only | 0013 is not referenced, but without it a client can still insert dailies directly, so 0017 is only meaningful after 0013 |
| **0018** confidence floor | **0016** (alters `capture_receipts`, replaces three 0016 functions) | 0017, 0019 |
| **0019** journal zero | **0013** (replaces its `leaderboard_standings`, uses `is_scoring_task`, `is_safe_display_name`, `sighting_photo_exists`) | 0017, 0018 |
| **0013** integrity (a prerequisite of 0016 and 0019) | **0011** (`leaderboard_participants`, `leaderboard_standings`), 0003 (`profiles`), 0001 | 0010, 0012 |
| 0011 board | 0003 | 0010, 0012 |

**0010 (catalogue), 0012 (boss forms) and 0015 (expansion ids; the number is a gap in this repo) are not needed and must not be applied "to be
safe".** The local test deliberately omits 0010 and 0012 and every step still applies and verifies.

Two independence facts that shape the order: **0017 has no database dependency on 0016/0018/0019**, but it is *code-coupled* to the
`herbdex-action` function (section 2, step 5); and **0018 and 0019 do not depend on each other**.

### 1.2 What the audit changes in the plan (decision table)

Run `00_migration_audit_readonly.sql` first. Judge by the table; any **PARTIAL** row (other than 0015) means STOP and report: do not apply anything over a half-state.

| Audit result | Meaning | Plan change |
|---|---|---|
| 0001-0009 PRESENT, 0011 + 0013 **ABSENT** (most likely; `docs/leaderboard-production-checklist.md` says 0011 was not applied) | worst case in this plan; the local test's `minimal` baseline | Insert **step 1a (0011) then 1b (0013)** before 0014. Both are additive. **0011 makes the Field Board functional** (opt-in, starts empty); **0013 drops the client INSERT policies on `mastered` and `research_completions`** (only `herbdex-action` writes them), so confirm with `function-identity.yml` that the deployed `herbdex-action` is the version that writes them *before* 0013, otherwise a stale client path loses mastery writes. See decision D2 |
| 0011 PRESENT, 0013 ABSENT | **dangerous interim state**: any signed-in client can mint scoring rows for invented ids (0011 alone pays them) | apply 0013 **immediately** (step 1b); no other step first |
| 0011 + 0013 PRESENT | skip step 1. Local `with1113` baseline | none |
| 0006 ABSENT (columns missing) | 0014 would fail, and the sighting writes of the current client already fail | apply 0006, then 0007, 0008, 0009 in order first; re-audit |
| 0007 / 0008 / 0009 ABSENT | outside this plan's scope but required by V1 (`production-promotion-plan.md` section 1) | apply in numeric order first; re-audit |
| 0010 or 0012 PRESENT | harmless to this plan | leave; do not remove anything |
| 0014 PRESENT already | skip step 2 | verify with `40_`; the client constraint is satisfied |
| **0016 PARTIAL** | a half-applied enforcement layer | **STOP.** Paste output. Never enable anything. `0016_rollback.sql` is the structural undo (it drops functions/triggers only) |
| 0016 PRESENT, `enforcing = true` | someone already switched it on | STOP: nothing in this plan expected it; paste `discovery_rules()` and `10_`; decide with the owner before any step |
| `supabase_migrations.schema_migrations` PRESENT | a ledger exists | record its versions; it is **not** a substitute for the object probes (the repo's `run-migration.yml` posts SQL through the Management API and does not write one) |

Local validation of the audit: `scripts/prod-plan/test_audit_sql.sh` runs it on throwaway Postgres in five states (documented production, 0011+0013+0014,
everything + a fake ledger, a deliberately **half-applied** 0016, 0016+0018 without 0017/0019) and fails if any verdict is wrong.

---

## 2. Ordered deployment sequence

**Mechanics.** Migrations: GitHub Actions -> "Run a Supabase migration" (`run-migration.yml`): inputs `project_ref` = `vygiamigomwlvnwkryyl` (choice list; the default is TEST, so
**check the dropdown**) and `migration` = the file name only (e.g. `0014_confirm_scan.sql`; a path is refused; the file must be committed). There is **no `ref` input**:
the SQL is read from whatever ref is chosen under "Use workflow from", so dispatch it from the owner-approved release ref that contains these files (decision D5). One file per run.
Functions: "Deploy Supabase edge function" (`deploy-function.yml`): inputs `project_ref`, `function` (choose a single function, **never `all`**: `all` also deploys `challenge-submit`).
Client: `deploy.yml` runs on **push to `claude/planning-session-61zwro`**: merging IS deploying. Switching enforcement is **not a workflow**: it is one SQL statement the owner pastes in the production SQL editor.

**Gates (all must hold before the step they guard).**
G-A *Backup*: a restore point exists (`release-checkpoint.yml` prints backups/PITR; `docs/leaderboard-production-checklist.md` once recorded none). If none, take a manual dump or accept in writing that every step is additive and fix-forward only.
G-B *Evidence*: the previous step's `40_` output is pasted and has no `WRONG`, `10_` counts are unchanged or higher, and for migrations the audit row reads PRESENT.
G-C *Owner approval* in writing per step. G-D `npm run verify` green on the exact commit being dispatched.

**Global abort criteria (any step, any time):** a `10_` count of a player-owned table (`discoveries, learned, mastered, research_completions, unlocked_achievements, sightings, profiles, leaderboard_participants`)
that is **lower** than the previous run without the owner knowing why; a fingerprint change on a table the step is not supposed to touch; any `WRONG` in `40_`; an audit row that is PARTIAL; `enforcing` not equal to what the step expects; a function error rate above the pre-release baseline
(Logs Explorer, section 6.4). On abort: stop, do not fix forward blindly, paste outputs, use the step's rollback (section 3).

| # | Step | Actor / workflow inputs | Verify (read-only SQL) | Expected output | Abort if | Approval gate |
|---|---|---|---|---|---|---|
| **0** | Evidence | **OWNER.** Run `release-checkpoint.yml`, `function-identity.yml`, `check-function-secrets.yml`, `check-auth-config.yml` with `project_ref=vygiamigomwlvnwkryyl`; then paste `00_`, `10_`, `40_` | `00_`, `10_`, `40_` | `0001-0009 PRESENT`; `0014, 0016, 0017, 0018, 0019 ABSENT`; `0011/0013` per 1.2; `enforcing n/a`; `discoveries = 35`; no `PARTIAL` | any PARTIAL; `enforcing` not n/a | none (read-only) |
| **D0** | Choose the variant from the 1.2 table; decide D1-D6 (section 7) | **OWNER** | | | | **OWNER, written** |
| **1a** | `0011_leaderboard.sql` (only if absent) | **OWNER.** `run-migration.yml`: `project_ref=vygiamigomwlvnwkryyl`, `migration=0011_leaderboard.sql` | `00_` (0011 row), `10_` | 0011 PRESENT 3/3; **all counts identical** to step 0; `leaderboard_participants = 0` | counts differ | G-A, G-C, G-D, D2 |
| **1b** | `0013_leaderboard_integrity.sql` (only if absent), **immediately after 1a** | same, `migration=0013_leaderboard_integrity.sql` | `00_`, `10_`, `40_`; `select count(*) from public.discoveries where not public.is_catalogue_herb(herb_id)` (info: rows that stop scoring) | 0013 PRESENT 18/18 (policies `own mastered insert` and `own research completions insert` gone); counts and fingerprints identical; photo bucket limit 8 MiB + jpeg/png/webp | counts or fingerprints differ | G-A, G-C, `herbdex-action` identity checked |
| **2** | `0014_confirm_scan.sql` | `run-migration.yml`, `migration=0014_confirm_scan.sql` | `00_` (0014 row: 3/3), `40_` (confirm_scan: authenticated true, anon false) | 0014 PRESENT; nothing else changes; counts identical | anon can execute; counts differ | G-C. **Must complete before step 8 (client)** |
| **3** | `0016_discovery_capture_enforcement.sql` (switch stays OFF) | `run-migration.yml`, `migration=0016_discovery_capture_enforcement.sql`. **Dispatch it once.** (A re-run while OFF re-grandfathers everything inserted since; harmless but widens the legacy set) | `00_`, `40_`, `10_`, plus `docs/discoveries/sql/0016_verify.sql` (the existing structural verifier) | 0016 PRESENT 21/21; `enforce = false`; `grandfathered = discoveries` (35 if unchanged); `ungrandfathered legacy rows = 0`; counts + fingerprints identical; triggers on `discoveries` = `discoveries_capture_gate_trg, discoveries_enforce_limit` | `enforce = true`; grandfathered != discoveries; any count change | G-A, G-C |
| **4** | `0018_receipt_confidence_floor.sql`, **right after 3, before any function is deployed** | `run-migration.yml`, `migration=0018_receipt_confidence_floor.sql` | `00_` (0018 row 5/5), `40_` (`receipt_min_score = 0.15`) | PRESENT; `capture_receipts.score` exists; no receipt rows yet (`select count(*) from public.capture_receipts` = 0) | floor absent | G-C |
| **5** | `0017_daily_research_offers.sql` **then, in the same sitting (target < 15 min), deploy `herbdex-action`**, then `delete-account` | `run-migration.yml` `migration=0017_daily_research_offers.sql`; then `deploy-function.yml`: `project_ref=vygiamigomwlvnwkryyl`, `function=herbdex-action`; then `function=delete-account` | `00_` (0017 row 6/6), `40_` (trigger `research_daily_gate_trg` on `research_completions`), `function-identity.yml`. Smoke test: throwaway account, complete a daily | 0017 PRESENT; `herbdex-action` and `delete-account` redeployed; reconcile succeeds; a daily completes only after being offered | the smoke daily fails; reconcile errors in logs | G-C. **Why coupled:** the *current* `herbdex-action` writes dailies directly and is refused by the new trigger (`daily_research_not_offered`); the *new* one calls `record_daily_offers`, which does not exist before 0017 |
| **6** | Deploy `identify-plant` | `deploy-function.yml`, `function=identify-plant`. First `check-function-secrets.yml` (names only; `IDENTIFICATION_COMPARISON` must not be `on`) | `function-identity.yml`; CORS preflight 204; one scan with an **old-path** call returns as before | deployed body == checkout; the capture branch is inert unless a request carries `purpose=collect` | scans fail for old clients | G-C (needs 0016 + 0018 PRESENT) |
| **7** | `0019_leaderboard_journal_zero.sql` (visible change: journal entries pay 0) | `run-migration.yml`, `migration=0019_leaderboard_journal_zero.sql`. **Run `50_` first and keep its output** (who loses what) | `50_` before; `40_` after (`journal pays 0 (0019 applied)`); `10_` | 0019 PRESENT; counts identical; `50_` now returns no rows; only `journal_points` moved | any other standings column differs | G-C, **D3 (announce)** |
| **8a** | **Client, flags OFF.** Promotion PR `integration -> claude/planning-session-61zwro` (see `production-promotion-plan.md` step 5) | **OWNER merges.** `deploy.yml` runs on push. In the code read for this plan, the capture and claim RPCs are reached only on the camera path, which `NEXT_PUBLIC_CAMERA_CAPTURE` (default off) gates, and `confirm_scan` only under `NEXT_PUBLIC_CONFIRM_SCAN_RPC` | `check-live-site.yml` (bundle points at the production ref); 390px walkthrough with a throwaway account | site loads; **no behaviour change for existing players**; `10_` counts identical | any console/network error on /herbdex, /scan | G-A..G-D. **HARD CONSTRAINT: steps 2, 3, 4, 5, 6 verified PRESENT on production in `00_` before this merge** |
| **8b** | **Start the shadow period:** build with `NEXT_PUBLIC_CAMERA_CAPTURE=on` (and `NEXT_PUBLIC_CONFIRM_SCAN_RPC=on`, now safe because 0014 is present) | **OWNER.** Requires a `deploy.yml` change (decision D1: it currently passes neither flag, so a production build is always OFF) merged to the production branch | `20_` daily; one capture end to end on a real phone | a capture opens a session, identify returns receipts, the claim writes the discovery; `20_` shows `sessions_opened >= 1` | claim fails for the owner's own account | G-C, D1 |
| **9** | **Shadow period**, enforcement OFF | **OWNER** runs `20_` daily and `30_` | section 6 | | any G5/G6/G7 FAIL | none |
| **10** | **Enforcement ON** (cutoff = now) | **OWNER, SQL editor, not a workflow:** `select public.set_discovery_enforcement(true, now(), 'ENFORCE NEW DISCOVERIES');` after `30_` reads `READY (owner decides)`, `10_` and `40_` re-pasted, and G-A | `10_`, `40_`, `30_`; then a throwaway account: direct insert refused, claim works | `enforce = true`; `grandfathered` = the `discoveries` count at that moment (the call returns `newly_grandfathered`: the rows added during shadow); counts identical; refused insert returns `42501 discovery_requires_capture_receipt` | counts differ; the claim path fails for the throwaway account | G-A, G-C, D4, D6. **Switch OFF immediately on any abort** |

Notes on the table. (i) Steps 3 and 4 are adjacent so no receipt can ever exist without a score. (ii) Step 7 is deliberately separated: it is the only step with a *player-visible* change. (iii) Step 8a/8b are split because flags are baked in at build
time; the extra deploy is minutes and keeps 8a inert and trivially revertable. Combining them is allowed only by an explicit owner decision. (iv) **If step 6 (or 8) is skipped, nothing breaks:** a database with 0016 OFF and no capture-path client behaves exactly as before.

---

## 3. Rollback, per step: what it undoes and what it does not

Nothing below deletes or rewrites a player record. "Does not undo" is as important as "undoes".

| Step | Rollback | Undoes | Does NOT undo |
|---|---|---|---|
| **10 Enforcement ON** | SQL editor: `select public.set_discovery_enforcement(false, null, 'x');` then `select enforce from public.discovery_enforcement where singleton;` must read `false`. **Instant; first resort for anything after step 10** | Refusals stop immediately; `discoveries`/`learned`/`mastered` inserts accepted again | The `discovery_grandfathered` rows written at ON stay (harmless, additive); receipts and sessions stay; a refused write was never stored, so nothing to restore. Proven locally: switch OFF kept every grandfather row and the claimed receipt |
| **9 / 8b Shadow period / capture flag** | Redeploy the client with `NEXT_PUBLIC_CAMERA_CAPTURE` off (revert the 8b commit on the production branch, ~minutes) | The in-app capture entry | Receipts and sessions already issued (inert while OFF; a claimed receipt keeps its discovery) |
| **8a Client** | Revert the promotion merge commit on `claude/planning-session-61zwro` (a push; redeploys the previous site) | The new bundle | Database state. Persisted-state hazard is covered by QA F-02 (an older build keeps a save it cannot read) |
| **7 (0019)** | `docs/release/sql/prod/0019_rollback.sql` (extracted from 0013's function; equality verified) | Journal entries pay 15 again | It re-raises scores: **announce it**; do not flip-flop. No table touched |
| **6 identify-plant** | Re-dispatch `deploy-function.yml` (`function=identify-plant`) **from the previous release ref** (there is no `ref` input) | The capture branch | Sessions/digests already written (no player records) |
| **5 (0017 + herbdex-action)** | **Order matters.** (1) redeploy the previous `herbdex-action` from the old ref; (2) `0017_rollback.sql` (drops the gate and its functions; keeps every `research_completions` and `research_daily_offers` row). Doing (2) first breaks the *new* function's reconcile | Offer/cap gate | `research_daily_offers` rows; any daily already paid |
| **4 (0018)** | `0018_rollback.sql` (restores 0016's `capture_config`, `issue_capture_receipts`, `claim_discovery`; equality verified) | The confidence floor | `capture_receipts.score` column and its range constraint (additive, ignored); any receipt already issued or claimed (a receipt claimed stays claimed: no revocation) |
| **3 (0016)** | First `set_discovery_enforcement(false, null, 'x')` (if ever ON), then `0016_rollback.sql` (= `docs/discoveries/sql/0016_rollback.sql`, byte-identical copy checked) | The three gate triggers and all 0016 functions | **Tables stay** (`discovery_enforcement`, `discovery_grandfathered`, `capture_*`, `scan_refunds`) and so does `discoveries.recorded_at`. Proven locally: all receipts, grandfather rows and 37 discoveries survived |
| **2 (0014)** | `0014_rollback.sql` (`drop function confirm_scan`) | The RPC | Nothing else. Safe while the client flag is off; even with it on the client falls back on PGRST202/42883 |
| **1b (0013)** | There is **no clean rollback** and none is wanted: all CHECKs are `NOT VALID` (new rows only), the two dropped INSERT policies are restored by re-creating them from 0001 only if a client genuinely needs them (it should not: `herbdex-action` writes those rows). `alter table ... drop constraint` removes a CHECK | n/a | Fix-forward (production runbook: do not roll back widening constraints) |
| **1a (0011)** | Leave in place (an empty table and a function). `drop function leaderboard_standings; drop table leaderboard_participants` only while it is empty | n/a | |

Rollback of the plan's data-bearing steps is "switch OFF, redeploy the previous code", never "remove tables", because the tables hold what the owner promised not to lose.

---

## 4. Acceptance criteria

A step is **accepted** only when every item holds and the pasted output is attached to the release record.

| Step | Accepted when |
|---|---|
| 0 | `00_` has no PARTIAL; `10_` baseline recorded (discoveries 35); backup gate answered; variant chosen |
| 1a / 1b | audit row PRESENT; every `10_` count and fingerprint identical; `40_` has no WRONG; (1b) the 8 MiB / jpeg-png-webp bucket limits read as expected |
| 2 | 0014 PRESENT 3/3; `anon` cannot execute `confirm_scan`; counts identical |
| 3 | 0016 PRESENT 21/21; `enforce=false`; `ungrandfathered legacy rows = 0`; `grandfathered = discoveries`; `0016_verify.sql` all green; counts and fingerprints identical |
| 4 | 0018 PRESENT 5/5; floor 0.15; zero receipts exist |
| 5 | 0017 PRESENT 6/6; `herbdex-action` and `delete-account` match the checkout (`function-identity`); a throwaway account completes an offered daily and reconcile succeeds; no `daily_research_not_offered` in the logs |
| 6 | `identify-plant` identity matches; secrets present; an old-path scan works; no `IDENTIFICATION_COMPARISON=on` |
| 7 | `50_` output saved then empty; board shows `journal pays 0`; only journal points changed (compare the saved `50_` with the page) |
| 8a | `check-live-site` passes (points at the production ref); no behaviour change for an existing player; `10_` identical; **0014/0016/0017/0018 PRESENT beforehand** |
| 8b | one real-phone capture: session -> receipts -> claim; `20_` row for today non-zero |
| 9 | section 6 gates G1-G9 PASS and owner reviewed I1/I2 |
| 10 | `enforce=true`; counts and fingerprints identical to the pre-ON `10_`; throwaway direct insert refused with `42501`; throwaway capture claim works; 72 h of quiet logs (no spike of `discovery_requires_capture_receipt` from accounts that claim normally) |

---

## 5. Existing users keep their collections and XP (tested locally)

**What was run.** `scripts/test_production_plan_local.sh` (throwaway Postgres 16; the Supabase stub in `docs/discoveries/sql/local-supabase-stub.sql`; never a Supabase project).
It builds a production-shaped legacy dataset with `scripts/prod-plan/gen_seed.py` from `src/data/herbs.json`, applies **0013 (minimal baseline only), 0014, 0016, 0017, 0018, 0019 in the planned order**
(0010 and 0012 are never applied), runs with enforcement OFF then ON (`cutoff = now()`), and asserts. Run twice: `minimal` (production has 0001-0009 only; 0011 applied as part of the baseline because
board opt-ins cannot exist without it) and `BASELINE=with1113`.

**Seed (all legacy rows are unreceipted, because no capture flow existed):** 6 accounts. **35 discoveries**: alice 14, bob 9, carol 6, dave 5, erin 1 (**an invalid id `phantom-plant`**, to show what a legacy non-catalogue row does), frank 0.
learned 14, mastered 6, research completions 5 (standing and daily), achievements 3, sightings 20 (some photo-backed, one photo path with no file), profiles 6, leaderboard participants 5 (dave never joined).

**Assertions and results (both baselines: 0 failures; 65 / 63 shell assertions plus 12 in-database assertions; full logs in `production-migration-plan-test-results.md`):**

| Claim | Evidence |
|---|---|
| Row counts unchanged after every migration, and re-running 0014/0016/0017/0018/0019 is also count-neutral | after each of 0013, 0014, 0016, 0017, 0018, 0019, and again after a second application: `discoveries=35 learned=14 mastered=6 research_completions=5 unlocked_achievements=3 sightings=20 profiles=6 leaderboard_participants=5` |
| **No row deleted or modified** | a snapshot copy of all 8 tables is taken before step 1; after every step, `snapshot EXCEPT current` is empty on every column of every table, including after ON and after all rollbacks |
| 0016 leaves the switch OFF and grandfathers exactly the legacy rows | `enforce = f`, `discovery_grandfathered(source=migration_0016) = 35` |
| **XP via the shared reducer is identical before/after** | `src/lib/progression.ts` `progressFromState()` (the module `herbdex-action` imports), bundled with esbuild and fed each player's rows from the database: alice 2975 XP (L5), bob 1975 (L4), carol 1125 (L3), dave 1125 (L3), erin 0, frank 0, **byte-identical after the migrations and after ON**. The invalid-id row scores 0 XP both before and after |
| An unreceipted insert is **accepted while OFF** (and stamped with the server clock even when `discovered_at` is back-dated to 2020) and **refused after ON** | OFF: alice +1 card accepted. ON: `42501 discovery_requires_capture_receipt`; a service-role direct insert is refused as well |
| Grandfathered rows can still be re-inserted after ON | delete + re-insert of a legacy row, and of the shadow-period row (grandfathered by the cutoff), both succeed (probes rolled back) |
| The legal path works under ON | session -> `consume_capture_session` and `issue_capture_receipts` (service role) -> `claim_discovery` -> `status = claimed`. Final XP differs from the legacy XP only by the **two new cards** (alice +300, bob +300); nobody lost XP |
| `learned`/`mastered` need a discovery after ON | for an undiscovered card: refused (`discovery_required_first`); for an already-discovered legacy card: allowed |
| 0017 does not re-check history | re-inserting an existing legacy daily with `on conflict do nothing` is silent; a never-offered daily is refused (`daily_research_not_offered`); standing tasks unaffected |
| Switch OFF is a true rollback | after OFF: 36 grandfather rows and the claimed receipt survive; counts unchanged; unreceipted insert accepted again |
| The rollback files do what section 3 says | `0018_rollback` bodies == the 0016 bodies; `0019_rollback` body == the 0013 body (both compared by `pg_get_functiondef` after re-running the original migration); `0017`/`0016`/`0014` rollbacks keep all rows |

**Board points (0019 changes only `journal_points`).** For the seeded data (the `50_` file prints the equivalent on production):

| Player | journal entries paid | points before | after | change | discovery / challenge pts | rank |
|---|---|---|---|---|---|---|
| Alice Fern | 8 (10 qualifying; the daily cap pays 4 per day) | 1020 | 900 | **-120** | 700 / 200 | 1 -> 1 |
| Bob Moss | 4 | 610 | 550 | **-60** | 450 / 100 | 2 -> 2 |
| Carol Reed | 1 | 315 | 300 | **-15** | 300 / 0 | 3 -> 3 |
| Erin Sedge, Frank Lichen | 0 | 0 | 0 | 0 | 0 / 0 | 4 -> 4 |
| Dave Clover | not on the board (never opted in) | | | none | | |

The rule that generalises: each listed player loses **15 x (their paid journal entries)**; discovery (50) and challenge (100) points, counts and the XP ladder do not move; only opted-in players appear at all.
Production's actual numbers come from `50_board_journal_impact_readonly.sql` run after 0013 and before 0019.

**Things the test found that the plan acts on.**
1. **An invalid legacy id stays but can never be re-inserted** (0013's CHECK refuses it, 23514) and never scores or pays XP. It is not deleted. This is right and worth knowing before anyone asks why a row is "stuck".
2. **Re-running 0016 while the switch is OFF re-grandfathers everything inserted since** (the test saw 36 -> 37 grandfather rows). Harmless, but dispatch 0016 once; that is why step 3 says so.
3. **`cutoff = now()` also grandfathers rows written during the shadow period without a receipt** (old cached clients, direct API calls). That follows the owner's recorded policy ("the moment enforcement is switched on", `import-and-grandfathering-policy.md`). An earlier cutoff (the 8b deploy time) would leave those rows un-grandfathered: still kept, but not re-insertable if deleted (decision D4).
4. **What the test cannot show:** it drives SQL as `authenticated`/`service_role` with a stub; it does not run the browser client, PostgREST, or the edge functions. Those are covered by TEST-project live suites (`e2e/`, `live-capture-flow.yml`) and by section 4's smoke tests on production.
5. Local-only device state (a player's signed-out progress) is never imported as discoveries (`import-and-grandfathering-policy.md`, option A); nothing in this plan changes that, and ON does not strand it.

Re-run: `scripts/test_production_plan_local.sh` and `BASELINE=with1113 scripts/test_production_plan_local.sh` (needs `postgresql-16` and `npm ci`; ~1 min each); `scripts/prod-plan/test_audit_sql.sh`.

---

## 6. Shortest safe shadow mode

**What shadow mode is.** After 8b the capture path is live and enforcement is OFF, so the new client and the receipt flow run with nothing refused. Its purpose is not statistics; it is to prove that
(a) the capture -> receipt -> claim path works on real phones against the production database, and (b) nothing the *shipped* client does would be refused once the switch is ON.

### 6.1 Metrics, and exactly what the database can and cannot tell you

| Metric | Where | Query |
|---|---|---|
| Receipts issued / claimed / expired unclaimed | database | `20_` columns `receipts_issued`, `receipts_claimed`, `receipts_expired_unclaimed` |
| Capture sessions opened / consumed / expired unused; suspect duplicates | database | `20_` `sessions_*`, `suspect_duplicate` |
| **Unreceipted inserts per day** (+ distinct accounts) | database | `20_` `unreceipted_inserts`, `unreceipted_accounts`; `30_` G5 (new-client users) and I1/I2 (old clients / direct API) |
| Confidence-floor rejections | **proxy** (items below the floor are skipped, not stored) | `20_` `scans_below_floor` = scans whose leading candidate scored < 0.15 (no receipt was possible); `30_` G6 = receipts that should never exist (no score or below floor) must be 0 |
| Identify errors | **proxy** | `20_` `scan_refunds` / `30_` G8: quota units handed back after a server-side failure. HTTP status mix: Logs Explorer 6.4 |
| **Claim failures by code** (`receipt_expired`, `receipt_ineligible`, `receipt_unknown`, `collection_limit_reached`) | **NOT recorded anywhere.** `claim_discovery` answers `200` with `{ok:false, code}` and logs nothing | Only proxies: `receipts_expired_unclaimed`, and `claimed / sessions_consumed`. See D6 |
| **Refused client writes** | OFF: none by definition. ON: not stored (the insert aborts) | Shadow equivalent = unreceipted inserts (the would-be refusals). After ON: Logs Explorer 6.4 for `discovery_requires_capture_receipt` |

### 6.2 Minimum window, sample and thresholds (editable at the top of `30_`)

| Gate | Check | Threshold |
|---|---|---|
| G1 | calendar days since 0016 | **>= 7** (covers a weekend and the cached-bundle tail after the 8b deploy) |
| G2 | claimed receipts | **>= 20** |
| G3 | distinct accounts that completed a claim | **>= 3** |
| G4 | capture sessions consumed | **>= 20** |
| G5 | unreceipted inserts, last 72 h, by accounts that **have** claimed a receipt (the new client writing around the flow) | **= 0** |
| G6 | receipts with no score or score < 0.15 | **= 0** |
| G7 | receipts claimed before issue or after expiry | **= 0** |
| G8 | scan_refunds / scans, last 7 d (needs >= 20 scans, else NOT YET) | **<= 5%** |
| G9 | switch still OFF | `false` |
| I1-I4 | unreceipted inserts / accounts (7 d), session funnel, claimed-without-discovery | **owner judgement, never gating.** I2 > 0 means named players will be refused on their next old-path find: warn them first |

`30_` ends with `READY (owner decides)` only if every G row is PASS. READY is a *precondition*, never the decision (step 10 stays an owner action).

### 6.3 Honest duration

* **Calendar floor: 7 days.** That is a property of the design (weekend + stale-client tail), not of the traffic.
* **The sample floor is the binding constraint, and it cannot be predicted from the data on hand.** Production has **35 discoveries in total** across its whole life. Claims are only for *new* cards (a re-scan of a held card is `already_held`), so organic claims
  will be a fraction of an already small trickle. At that scale, **20 claims from 3 accounts organically could take weeks to months; there is no honest number**, and anyone quoting one is guessing.
* **Shortest realistic path: 7-10 days, by owner-run tester accounts.** Three or more throwaway accounts on real phones (iOS Safari and Android Chrome are the two that matter) capture 7+ different real plants each: >= 20 claims, >= 3 accounts, >= 20 sessions in a few days, all inside the 7-day floor.
  Mark those accounts and **exclude them from "organic" reporting**; they prove the mechanism, not the demand. Delete them through `/profile` afterwards.
* **What a clean sample proves, and what it does not.** n clean events bound the unseen failure rate at about 3/n with 95% confidence (rule of three): 20 clean claims -> failure rate below ~15%; 30 -> below ~10%. That is a smoke test for *breakage*, not an estimate of a rate. The invariants (G5, G6, G7) are zero-tolerance because one violation is a bug regardless of volume.
* If the floors are not met by day 14: the owner chooses between extending, or enforcing on the evidence of the TEST live suites plus the tester accounts (documented risk acceptance). The plan does not choose for them.

### 6.4 Metrics the database does not keep: Logs Explorer queries (NOT executed; syntax unverified, adjust to the explorer's schema)

```sql
-- Supabase Dashboard > Logs > Edge Functions explorer: HTTP status mix for identify-plant over 7 days (identify errors)
select response.status_code as status, count(*) as n
from function_edge_logs
cross join unnest(metadata) as m
cross join unnest(m.response) as response
where timestamp > timestamp_sub(current_timestamp(), interval 7 day)
group by status order by n desc;

-- Logs > Postgres: refused client writes after ON
select count(*) as refused
from postgres_logs
where event_message like '%discovery_requires_capture_receipt%'
  and timestamp > timestamp_sub(current_timestamp(), interval 1 day);
```

---

## 7. Open owner decisions

| # | Decision | Why it is open | Recommendation |
|---|---|---|---|
| **D1** | **`deploy.yml` passes neither `NEXT_PUBLIC_CAMERA_CAPTURE` nor `NEXT_PUBLIC_CONFIRM_SCAN_RPC`** (it pins only `BOSS_FORMS`). A production build is therefore always capture-OFF; shadow mode would measure nothing and ON would lock players out of new cards | `.github/workflows` is outside this task's remit; flags are baked at build time | Shared Change Request: add `${{ vars.NEXT_PUBLIC_CAMERA_CAPTURE }}`-style lines (default off), flipped by a repo variable plus a deploy. **Never switch enforcement ON while the capture flag is OFF in the deployed build** |
| **D2** | Applying 0011 turns the **Field Board on** (opt-in, empty) and 0013 removes two client INSERT policies | G5 of `production-promotion-plan.md` | Accept: 0013+0016 close the invented-id hole the board's provisional label warned about; the board stays opt-in |
| **D3** | 0019 lowers three (in the seed) players' board points | visible change | Announce before step 7; keep the `50_` output |
| **D4** | Cutoff at ON: `now()` (policy default) vs the 8b deploy time | grandfathers (or not) unreceipted rows written during shadow | `now()` per `import-and-grandfathering-policy.md`; low impact either way |
| **D5** | Which ref the migration/function workflows are dispatched from (there is no `ref` input) | rollback of a function needs the old ref's workflow file | Dispatch only from the reviewed release ref; record its SHA per step; keep the pre-release SHA for function rollback |
| **D6** | Claim-failure codes and refused writes are not observable in production | no telemetry table | Optional, **not required for the minimum shadow**: a tiny insert-only `capture_claim_attempts` log written by `claim_discovery` (a new migration; code change; out of this task's scope). Without it the shadow rests on proxies |
| **D7** | Shadow duration policy: floors in section 6.2, tester accounts, and the day-14 fallback | the player base is too small for organic evidence | Approve the floors and the tester-account method |
| **D8** | Backup/PITR for production | none recorded | Answer G-A before step 1 |

---

## 8. Declaration

NOT EXECUTED against production. The local tests are the only things run: `scripts/test_production_plan_local.sh` (both baselines), `scripts/prod-plan/test_audit_sql.sh`.
Pass/fail output is recorded in `docs/release/production-migration-plan-test-results.md`.
