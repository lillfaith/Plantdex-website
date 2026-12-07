# TEST apply log (project vgjehmwcpavflbfhbbrp ONLY; production untouched; enforcement untouched)

2026-12-07, branch coord/launch-b2 (origin/preview/release-candidate does not exist).

Order check: 0016, 0018, 0019 already on TEST; 0017 independent of all three (no shared objects), so applied last.

| What | Run id | Result |
|---|---|---|
| run-migration 0017_daily_research_offers.sql | 47752707408 | HTTP 201; status ACTIVE_HEALTHY; confirm step lists research_daily_offers (user_id, task_id, board_day, offered_at) |
| `npm run check:edge` | local | exit 0, all 6 entrypoints |
| deploy herbdex-action | 47752863064 | success; workflow CORS preflight step passed |
| deploy delete-account | 47752987281 | success |
| seed-packet | not deployed | only a comment changed in synced seed-shelf.ts |

Read-only behavioural check (no provider call): OPTIONS from an arbitrary origin returns 204 with allow-methods POST, OPTIONS and the expected allow-headers on both functions; unauthenticated POST returns 401 on both.

Verify SQL (read-only, owner to paste in the TEST SQL editor): `docs/release/sql/0017_verify.sql`; earlier `docs/release/sql/0018_0019_verify.sql`. Not executable by any existing workflow, so the 0017 object-level results are unconfirmed beyond the workflow's confirm step.
