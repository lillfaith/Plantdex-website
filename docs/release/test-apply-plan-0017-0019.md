# TEST apply plan: migrations 0017, 0018, 0019

Target: TEST `vgjehmwcpavflbfhbbrp` ONLY. Production `vygiamigomwlvnwkryyl` is not touched. Enforcement stays OFF. Owner approvals recorded 2026-12-07 in session.

## Dependencies (read from the SQL, not assumed)
| Migration | Needs | Objects it changes | Touches 0017's objects? |
|---|---|---|---|
| 0017 daily offers | none of 0018/0019 | `research_daily_offers`, `record_daily_offers`, `complete_daily_research`, trigger on `research_completions` | n/a |
| 0018 receipt floor | **0016** (alters `capture_receipts`, replaces `capture_config`, `issue_capture_receipts`, `claim_discovery`) | those only | no |
| 0019 journal zero | **0013** (replaces `leaderboard_standings`, same signature) | that only | no |

0018 and 0019 do not reference 0017, and 0017 does not reference either. They are independent; there is no 0017 -> 0018 -> 0019 chain.
0017 is NOT needed by 0018/0019, and it is the only one of the three that requires redeploying `herbdex-action` and `delete-account`, so it is out of scope for this apply.

## Known TEST state
0016 applied to TEST on 2026-11-27 (run-migration run 45938808488, `integration`, log: "Applying ...0016... to vgjehmwcpavflbfhbbrp", HTTP 201); 0013 precedes it. 0017 has never been run by the workflow. 0018 fails atomically (one request) if 0016 were absent, so a wrong assumption cannot half-apply.

## Order
1. `0018_receipt_confidence_floor.sql`
2. `0019_leaderboard_journal_zero.sql`
3. `docs/release/sql/0018_0019_verify.sql` (read-only; expected values in the comments). The checks are also partly visible from the workflow's own "Confirm the objects" step (`capture_receipts.score`).
4. Redeploy `identify-plant` only (its synced `_shared` receipt module changed). `npm run check:edge` first: green (exit 0).
5. Skipped: 0017, `herbdex-action`, `delete-account`.

Both migrations are idempotent (`if not exists` / `create or replace`); local PG applied each twice (`scripts/test_migration_0018.sh`).
Rollback: re-run 0016's `create or replace` bodies from the previous file for `capture_config`/`issue_capture_receipts`/`claim_discovery`, and 0013's `leaderboard_standings`; the `score` column is additive and can stay.

## Result (2026-12-07, TEST only)
- run-migration 47751654544: failed harmlessly, project was `COMING_UP` (HTTP 400, nothing executed). Retried once after it was `ACTIVE_HEALTHY`.
- 0018: run 47751879217, HTTP 201; confirm step lists `capture_receipts.score numeric`.
- 0019: run 47751983821, HTTP 201 (function-only, no table to list).
- identify-plant: deploy run 47752092478, "Deployed Functions on project vgjehmwcpavflbfhbbrp: identify-plant", CORS preflight 204.
- `check:edge`: exit 0 before deploy.
- Read-only verify SQL not executable by any existing workflow; `enforcing` remains unconfirmed remotely (owner to paste the file). 0017, herbdex-action, delete-account: not applied or deployed.
