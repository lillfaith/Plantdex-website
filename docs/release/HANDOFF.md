# PlantDex coordinator handoff (living document; update on every integration step)

Last updated: 2026-12-07. TEST release candidate built: `preview/release-candidate` (see `docs/release/test-release-candidate.md`; one known test failure, ownership.json orphan). TEST has 0016/0018/0019 applied, 0017 not. Nothing below is merged to `integration` or deployed. Production untouched. TEST enforcement OFF (baseline).

## Standing rules
TEST project only (`vgjehmwcpavflbfhbbrp`); never production (`vygiamigomwlvnwkryyl`) without explicit owner approval; no migrations/function deploys/enforcement changes without an approved plan; no paid provider calls for visual work; lanes per `agents/ownership.json`; agent-guard per branch; one concise report. Deferred (do not start): Tamagotchi progression, customizable Garden, Garden+Quests World, 85-card expansion, expanded profiles, multiplayer.

## Owner decisions on record
- All NEW card unlocks come from in-app camera + server receipt, signed in or out. No manual unlock anywhere. Library photos identify only. Signed-out cannot collect.
- Local self-declared progress never imports as trusted. Existing server rows grandfathered at enforcement cutoff, no revocation.
- Podium: ORIGINAL large pedestals, solid colours (gold/violet/pink), no gradients/shadows, ties correct (1/1/3 shows two firsts + third). Branch `agent/discoveries/board-podium`.
- Earned moments: approved visuals + direction. Retry stays conservative on spent sessions.
- Daily Research: implement server-authoritative offers (B) + per-account cap (A); NOT deployed/applied until a plan is approved.
- Pick & Eat: needs formal safety review; not built.

## Branches (all pushed, none merged; PR numbers only where one exists)
| Area | Branch | State |
|---|---|---|
| Security: camera-only collect | `agent/scan/camera-only-collect` | done, own suite green |
| Security: card page -> Scan, refusal notice | `ui/scan-route-no-manual` | done; notice NOT mounted yet (integrator adds to shell) |
| Security: refused-write rollback | `coord/discovery-rollback` | done; Field Card unlock ratchet not rolled back (low risk, open) |
| Security: untrusted local import | `agent/discoveries/import-untrusted` | done; dialog copy to wire (coordinator) |
| Security: research board per account | `agent/quests/research-board-scope` | done incl. `setServerBoard`; provider wiring pending |
| Security: daily offers (A+B) | `coord/daily-offers` | IN PROGRESS (agent resumed); migration 0017 + edge fn + provider, local PG tests |
| Security plan + prod posture SQL | `coord/security-fix-plan` | done (docs) |
| Earned moments | `coord/earned-moments-core`, `ui/ambient-sprites`, `ui/earned-moments-ui`, `agent/scan/shutter-waiting`, `coord/earned-moments-mount`; combined preview `preview/earned-moments` | done, verified; Safari rehearsal pending (owner) |
| Podium | `agent/discoveries/board-podium` | done |
| Visual PRs | #132 ui/game-ui-pass, #133 seasons, #134 board, #135 account passport | open, awaiting owner approval |

## Merge order (after owner approval + checks; each merge needs branch update)
1 core security client: `coord/discovery-rollback` -> `agent/scan/camera-only-collect` -> `ui/scan-route-no-manual` -> `agent/discoveries/import-untrusted`
2 research: `agent/quests/research-board-scope` -> `coord/daily-offers`
3 motion: `coord/earned-moments-core` -> `ui/ambient-sprites` -> `ui/earned-moments-ui` -> `agent/scan/shutter-waiting` -> `coord/earned-moments-mount`
4 podium; then visual PRs #132-#135.
Integration wiring needed at merge: mount `CollectionRefusalNotice` and `EarnedMomentMount` in shell; swap UI-local types for shared ones; HerbdexProvider scope wiring; `/start` copy; ImportLocalProgressDialog copy; `earned-moments` x rollback provider conflicts.

## Open blockers before enforcement can go live
B1 production posture unconfirmed (run `docs/release/production-security-posture-check.sql` read-only). B2 receipt minimum-confidence decision. B3 grandfather cutoff + import policy approval. B4 journal points (pays only with a held server card; no change made). B5 deploy new client first (flags on). B6 TEST enforcement-ON matrix (needs approval to flip TEST). B7 iPhone rehearsal. B8 daily-offers deployment approval (migration 0017 + function). B9 Safari reload/session fix.

## Integration status (2026-12-05)
`preview/security` (pushed) = integration + rollback + camera-only + scan-route + untrusted-import + research-board-scope + earned moments (all 5) + refusal-notice and earned-moment mounts. tsc clean; full vitest 2832 passed. NOT yet merged: `coord/daily-offers` (agent running), `ui/whats-next` (agent running, based on preview/security), podium. Provider scope wiring comes with daily-offers.

## Milestone 'finish and validate security' (2026-12-06)
`preview/security` @ `30169735` (pushed) = previous combined + `coord/security-gaps` (Field Card unlock rollback, /start + import-dialog copy) + `ui/start-copy-test` + `agent/scan/session-resilience` (Safari: pageshow/visibility/online revalidation, cap message, 15s open timeout) + `coord/security-e2e` (TEST matrix suite + runbook, NOT run). Full `npm run verify` on the pre-e2e merge: exit 0, 2890 passed / 15 skipped (check:edge included). TEST-only ZIP: /tmp/PlantDexTest-security.zip (TEST ref only; no prod ref, no service key). Decisions + ordered plan: `docs/release/security-decisions-and-test-plan.md`. STOPPED for owner approval before: TEST read-only preflight, 0017 apply, function deploy, enforcement-ON window, production read-only check, migration for D6 (evict oldest unused capture session).
Open minor: refusal notice and earned-moment card share the same fixed position (stack if both show); 'From this device' note for local-only progress suggested for /account; guard CLI needs `--base <ref>` (positional ref ignored).

## Next (this cycle)
1 finish `coord/daily-offers`; 2 build `preview/security` = integration + all security branches + earned moments, resolve conflicts, full `npm run verify`; 3 first-player "WHAT'S NEXT" component (UI lane, separate branch, after security integration is stable); 4 iPhone rehearsal ZIP from the combined preview.

## Launch track B (branch `coord/launch-b`, base `preview/security` @ 30169735 + `coord/security-fix-plan` docs)
Nothing applied to any remote DB, nothing deployed, no enforcement change.
- Merge order check: `coord/daily-offers` (24c50972), `agent/discoveries/board-podium`, `ui/whats-next` were already ancestors of `preview/security`; nothing missing. Daily-offers provider wiring (scope, `setServerBoard`) and both shell mounts were already present.
- Wiring done: `CollectionRefusalNotice` now uses shared `REFUSAL_COPY` / `CollectionRefusal` types (UI-local copies removed); it sits above the earned-moment card when both show (`body:has(.earned-card)` rule). `/start` and import-dialog copy were already in via `coord/security-gaps`.
- B2 receipt floor: `RECEIPT_MIN_SCORE = 0.15`, migration `0018_receipt_confidence_floor.sql`, edge + client; decision record `docs/release/receipt-confidence-decision.md`. Local PG: `scripts/test_migration_0018.sh`.
- B4 journal points: migration `0019_leaderboard_journal_zero.sql` (same signature, journal pays 0), `leaderboard.ts` mirror, copy, tests.
- Needs redeploy of `identify-plant` (synced `_shared` changed) and apply of 0018/0019 to TEST only after owner approval.
- verify: lint/tsc/check:edge/build green; vitest 2889 passed, 17 skipped; 3 files cannot load only because `jsdom` is not installed in this sandbox.
