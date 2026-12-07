# Production migration plan: local test results

Recorded 2026-12-07, local throwaway Postgres 16 only; production untouched. Commands: `scripts/test_production_plan_local.sh`, `BASELINE=with1113 scripts/test_production_plan_local.sh`, `scripts/prod-plan/test_audit_sql.sh`.

Full-suite note: `npx vitest run` = 2896 passed, 1 failed. The failure (`ownership.test.ts` coverage: `src/lib/receipt-floor-ambiguity.test.ts` has no owner in `agents/ownership.json`) is pre-existing on `coord/launch-b2` and not caused by this branch.

## minimal baseline (production has 0001-0009 only)
```
== baseline=minimal: stub + 0001..0009 + 0011 (0010 and 0012 deliberately NOT applied: the plan says they are not needed)
== S0: legacy snapshot (copy of every row of every progress table, taken before any plan step)
   discoveries=35 learned=14 mastered=6 research_completions=5 unlocked_achievements=3 sightings=20 profiles=6 leaderboard_participants=5 
ok    35 legacy discoveries seeded (35)
   XP0 {"alice@example.invalid":{"xp":2975,"level":5,"discoveries":14},"bob@example.invalid":{"xp":1975,"level":4,"discoveries":9},"carol@example.invalid":{"xp":1125,"level":3,"discoveries":6},"dave@example.invalid":{"xp":1125,"level":3,"discoveries":5},"erin@example.invalid":{"xp":0,"level":1,"discoveries":1},"frank@example.invalid":{"xp":0,"level":1,"discoveries":0}}
ok    after 0013: row counts unchanged
ok    after 0013: every legacy row in all 8 tables is still present and byte-identical
ok    after 0014: row counts unchanged
ok    after 0014: every legacy row in all 8 tables is still present and byte-identical
ok    after 0016: row counts unchanged
ok    after 0016: every legacy row in all 8 tables is still present and byte-identical
ok    0016 left the switch OFF (f)
ok    0016 grandfathered every one of the 35 legacy rows (35)
ok    after 0017: row counts unchanged
ok    after 0017: every legacy row in all 8 tables is still present and byte-identical
ok    after 0018: row counts unchanged
ok    after 0018: every legacy row in all 8 tables is still present and byte-identical
ok    re-running 0014/0016/0017/0018 leaves counts unchanged (discoveries=35 learned=14 mastered=6 research_completions=5 unlocked_achievements=3 sightings=20 profiles=6 leaderboard_participants=5 )
ok    re-run did not change the grandfather set (35)
== Board BEFORE 0019 (0013 body: journal entries pay 15)
ok    50_board_journal_impact lists exactly the three players who will lose points (Alice Fern|1020|120|900 Bob Moss|610|60|550 Carol Reed|315|15|300 )
ok    after 0019: row counts unchanged
ok    after 0019: every legacy row in all 8 tables is still present and byte-identical
ok    0019 re-run leaves the board identical (f311b2106fbf77bf1ce0046a4cfd7708  -)
== XP after all five migrations, enforcement OFF
ok    XP per player identical after migrations (shared reducer) (3356de0ff8d063d530626a382199d6c0  -)
== SHADOW (enforcement OFF): an unreceipted direct insert still works and is stamped with the server clock
   (db) ok    OFF: unreceipted insert accepted; recorded_at is the server clock even though discovered_at was back-dated to 2020
ok    legacy rows still identical after a shadow insert (0)
ok    discoveries now 36 (35 legacy + 1 shadow) (36)
== ENFORCEMENT ON, cutoff = now()
ok    refuses ON without the phrase (1)
ok    refuses a future cutoff (1)
ok    authenticated cannot flip the switch (1)
   {"enforcing": true, "newly_grandfathered": 1}
ok    switch is ON (t)
ok    grandfather set = 35 legacy + 1 shadow-period row (36)
ok    ...of which source=enable_cutoff (1)
ok    row counts of the 7 other tables unchanged by ON (14 6 5 3 20 6 5 )
ok    after enforcement ON: every legacy row in all 8 tables is still present and byte-identical
ok    XP after ON: every player equals their pre-migration XP; only alice moved, by exactly the shadow card's printed XP (300)
== ENFORCEMENT ON: behaviour
   (db) ok    ON: new unreceipted insert refused (42501 discovery_requires_capture_receipt)
   (db) ok    ON: a grandfathered legacy discovery can still be re-inserted (probe rolled back)
   (db) ok    ON: the shadow-period row (cutoff = now) can be re-inserted too
   (db) ok    ON: an invalid legacy id stays in place but cannot be re-inserted (0013 CHECK, 23514)
   (db) ok    ON: learned for an undiscovered card refused (discovery_required_first)
   (db) ok    ON: learned for an already-discovered legacy card is still allowed
   (db) ok    ON: a receipted capture claims a NEW card for bob (status=claimed)
   (db) ok    ON: a service-role unreceipted insert is refused as well
   (db) ok    0017: re-inserting an existing legacy daily does not error (rows are never re-checked)
   (db) ok    0017: a daily that was never offered is refused (daily_research_not_offered)
   (db) ok    0017: standing (non-daily) tasks are unaffected
ok    after the ON behaviour probes: every legacy row in all 8 tables is still present and byte-identical
ok    discoveries = 37 (35 legacy + 1 shadow + 1 receipted claim) (37)
ok    final: XP differs from the legacy XP only by the two NEW cards (alice +300, bob +300); nobody lost XP
== Board: what 0019 changes (journal points -> 0; discovery and challenge points untouched)
   player         journal n  before  after  change   disc  chal  rank before->after
   Alice Fern             8    1020    900    -120    700   200              1 -> 1
   Bob Moss               4     610    550     -60    450   100              2 -> 2
   Carol Reed             1     315    300     -15    300     0              3 -> 3
   Erin Sedge             0       0      0       0      0     0              4 -> 4
   Frank Lichen           0       0      0       0      0     0              4 -> 4
ok    0019 changed only journal_points; 3 listed player(s) lose points; Dave (not a participant) is not on the board at all
== SHADOW METRIC SQL (read-only files in docs/release/sql/prod) run against the state above
ok    10_baseline_counts_readonly.sql executes in a READ ONLY transaction (1 row(s))
ok    20_shadow_daily_readonly.sql executes in a READ ONLY transaction (1 row(s))
ok    30_enforcement_readiness_readonly.sql executes in a READ ONLY transaction (14 row(s))
ok    40_step_verify_readonly.sql executes in a READ ONLY transaction (31 row(s))
ok    10: discoveries=37 users=6 enforcing=t (6|37|true)
ok    20: sessions opened/consumed, receipts issued/claimed, new, unreceipted (today's row) (1|1|1|1|2|1|1)
   readiness table:
     G1|window: calendar days since 0016 was applied|0.0|>= 7|NOT YET
     G2|claimed receipts since 0016|1|>= 20|NOT YET
     G3|distinct accounts that completed a claim|1|>= 3|NOT YET
     G4|capture sessions consumed (identify calls on the capture path)|1|>= 20|NOT YET
     G5|unreceipted inserts, last 72h, by accounts that HAVE claimed a receipt (new client writing around the flow)|0|= 0|PASS
     G6|receipts issued with no score or below the floor (0018 must make this impossible)|0|= 0|PASS
     G7|receipts claimed before issue or after expiry|0|= 0|PASS
     G8|server-side failure rate, last 7d: scan_refunds / scans|no scans|<= 0.05 (needs >= 20 scans)|NOT YET
     G9|precondition: the switch is still OFF|true|= false|FAIL
     I1|INFO unreceipted inserts, last 7d (old cached clients / direct API calls; enforcement will refuse these)|1|owner judgement|INFO
     I2|INFO distinct accounts behind I1|1|owner judgement: warn them first if > 0|INFO
     I3|INFO capture sessions opened / consumed / expired unused|1 / 1 / 0|unused share <= 0.50|INFO
     I4|INFO claimed receipts whose discovery row no longer exists (a player may delete their own discovery)|0|explain each|INFO
     READY?|every gate G1..G9 is PASS|3 PASS / 5 NOT YET / 1 FAIL|all PASS|NOT READY: a gate FAILED
ok    40: no WRONG verdict in the structural verify after the full plan (0)
ok    30: G5 (new-client unreceipted) PASS (PASS)
ok    30: G6 (below-floor receipts) PASS (PASS)
ok    30: G9 (switch must be OFF) FAIL because the test turned it ON (FAIL)
ok    30: I1/I2 see the one old-path insert (alice, shadow period) (1 1 )
ok    30: overall is NOT READY (window and sample are tiny) (NOT READY: a gate FAILED)
== ROLLBACKS (each undoes only what the plan says; no player row is ever deleted)
ok    committed 0018/0019 rollback files equal their generator output
ok    prod/0016_rollback.sql is byte-identical to docs/discoveries/sql/0016_rollback.sql
ok    set_discovery_enforcement(false) -> switch OFF (f)
ok    OFF kept every grandfather row (36) and the claimed receipt (1) (36/1)
ok    OFF changed no player row count (discoveries=37 learned=14 mastered=6 research_completions=5 unlocked_achievements=3 sightings=20 profiles=6 leaderboard_participants=5 )
ok    OFF: unreceipted insert accepted again (probe rolled back)
ok    0019_rollback body == the 0013 body (fad7dbf203d3a6a4be6e85b9e8fa82cf)
ok    after 0019 rollback Alice's journal points are back (120) (120)
ok    0018_rollback bodies == the 0016 bodies (efa32c074bfdd2f58d41a230b2a31f9d)
ok    after 0018 rollback the floor is gone from capture_config (f)
ok    0018 re-applied: floor back (0.15)
ok    0017 rollback: trigger gone (0)
ok    0017 rollback: research rows and offers untouched (discoveries=37 learned=14 mastered=6 research_completions=5 unlocked_achievements=3 sightings=20 profiles=6 leaderboard_participants=5 )
ok    0016 rollback: gate trigger gone (0)
ok    0016 rollback: capture tables and every discovery survive (37 grandfathered: step (c) re-ran 0016 with the switch OFF, which grandfathers the bob claim) (1/37/37)
ok    0016 rollback: recorded_at column remains (additive) (1)
ok    0014 rollback: confirm_scan gone, scans untouched (true)
ok    after all rollbacks: every legacy row in all 8 tables is still present and byte-identical

ALL PRODUCTION-PLAN CHECKS PASSED (baseline=minimal)
```

## with1113 baseline (production already has 0011 + 0013)
```
== baseline=with1113: stub + 0001..0009 + 0011 (0010 and 0012 deliberately NOT applied: the plan says they are not needed)
== S0: legacy snapshot (copy of every row of every progress table, taken before any plan step)
   discoveries=35 learned=14 mastered=6 research_completions=5 unlocked_achievements=3 sightings=20 profiles=6 leaderboard_participants=5 
== ENFORCEMENT ON: behaviour
   (db) ok    ON: new unreceipted insert refused (42501 discovery_requires_capture_receipt)
   (db) ok    ON: a grandfathered legacy discovery can still be re-inserted (probe rolled back)
   (db) ok    ON: the shadow-period row (cutoff = now) can be re-inserted too
   (db) ok    ON: an invalid legacy id stays in place but cannot be re-inserted (0013 CHECK, 23514)
   (db) ok    ON: learned for an undiscovered card refused (discovery_required_first)
   (db) ok    ON: learned for an already-discovered legacy card is still allowed
   (db) ok    ON: a receipted capture claims a NEW card for bob (status=claimed)
   (db) ok    ON: a service-role unreceipted insert is refused as well
   (db) ok    0017: re-inserting an existing legacy daily does not error (rows are never re-checked)
   (db) ok    0017: a daily that was never offered is refused (daily_research_not_offered)
   (db) ok    0017: standing (non-daily) tasks are unaffected
ok    after the ON behaviour probes: every legacy row in all 8 tables is still present and byte-identical
ok    discoveries = 37 (35 legacy + 1 shadow + 1 receipted claim) (37)
ok    final: XP differs from the legacy XP only by the two NEW cards (alice +300, bob +300); nobody lost XP
== Board: what 0019 changes (journal points -> 0; discovery and challenge points untouched)
   player         journal n  before  after  change   disc  chal  rank before->after
   Alice Fern             8    1020    900    -120    700   200              1 -> 1
   Bob Moss               4     610    550     -60    450   100              2 -> 2
   Carol Reed             1     315    300     -15    300     0              3 -> 3
   Erin Sedge             0       0      0       0      0     0              4 -> 4
   Frank Lichen           0       0      0       0      0     0              4 -> 4
ok    0019 changed only journal_points; 3 listed player(s) lose points; Dave (not a participant) is not on the board at all
== SHADOW METRIC SQL (read-only files in docs/release/sql/prod) run against the state above
ok    10_baseline_counts_readonly.sql executes in a READ ONLY transaction (1 row(s))
ok    20_shadow_daily_readonly.sql executes in a READ ONLY transaction (1 row(s))
ok    30_enforcement_readiness_readonly.sql executes in a READ ONLY transaction (14 row(s))
ok    40_step_verify_readonly.sql executes in a READ ONLY transaction (31 row(s))
ok    10: discoveries=37 users=6 enforcing=t (6|37|true)
ok    20: sessions opened/consumed, receipts issued/claimed, new, unreceipted (today's row) (1|1|1|1|2|1|1)
   readiness table:
     G1|window: calendar days since 0016 was applied|0.0|>= 7|NOT YET
     G2|claimed receipts since 0016|1|>= 20|NOT YET
     G3|distinct accounts that completed a claim|1|>= 3|NOT YET
     G4|capture sessions consumed (identify calls on the capture path)|1|>= 20|NOT YET
     G5|unreceipted inserts, last 72h, by accounts that HAVE claimed a receipt (new client writing around the flow)|0|= 0|PASS
     G6|receipts issued with no score or below the floor (0018 must make this impossible)|0|= 0|PASS
     G7|receipts claimed before issue or after expiry|0|= 0|PASS
     G8|server-side failure rate, last 7d: scan_refunds / scans|no scans|<= 0.05 (needs >= 20 scans)|NOT YET
     G9|precondition: the switch is still OFF|true|= false|FAIL
     I1|INFO unreceipted inserts, last 7d (old cached clients / direct API calls; enforcement will refuse these)|1|owner judgement|INFO
     I2|INFO distinct accounts behind I1|1|owner judgement: warn them first if > 0|INFO
     I3|INFO capture sessions opened / consumed / expired unused|1 / 1 / 0|unused share <= 0.50|INFO
     I4|INFO claimed receipts whose discovery row no longer exists (a player may delete their own discovery)|0|explain each|INFO
     READY?|every gate G1..G9 is PASS|3 PASS / 5 NOT YET / 1 FAIL|all PASS|NOT READY: a gate FAILED
ok    40: no WRONG verdict in the structural verify after the full plan (0)
ok    30: G5 (new-client unreceipted) PASS (PASS)
ok    30: G6 (below-floor receipts) PASS (PASS)
ok    30: G9 (switch must be OFF) FAIL because the test turned it ON (FAIL)
ok    30: I1/I2 see the one old-path insert (alice, shadow period) (1 1 )
ok    30: overall is NOT READY (window and sample are tiny) (NOT READY: a gate FAILED)
== ROLLBACKS (each undoes only what the plan says; no player row is ever deleted)
ok    committed 0018/0019 rollback files equal their generator output
ok    prod/0016_rollback.sql is byte-identical to docs/discoveries/sql/0016_rollback.sql
ok    set_discovery_enforcement(false) -> switch OFF (f)
ok    OFF kept every grandfather row (36) and the claimed receipt (1) (36/1)
ok    OFF changed no player row count (discoveries=37 learned=14 mastered=6 research_completions=5 unlocked_achievements=3 sightings=20 profiles=6 leaderboard_participants=5 )
ok    OFF: unreceipted insert accepted again (probe rolled back)
ok    0019_rollback body == the 0013 body (fad7dbf203d3a6a4be6e85b9e8fa82cf)
ok    after 0019 rollback Alice's journal points are back (120) (120)
ok    0018_rollback bodies == the 0016 bodies (efa32c074bfdd2f58d41a230b2a31f9d)
ok    after 0018 rollback the floor is gone from capture_config (f)
ok    0018 re-applied: floor back (0.15)
ok    0017 rollback: trigger gone (0)
ok    0017 rollback: research rows and offers untouched (discoveries=37 learned=14 mastered=6 research_completions=5 unlocked_achievements=3 sightings=20 profiles=6 leaderboard_participants=5 )
ok    0016 rollback: gate trigger gone (0)
ok    0016 rollback: capture tables and every discovery survive (37 grandfathered: step (c) re-ran 0016 with the switch OFF, which grandfathers the bob claim) (1/37/37)
ok    0016 rollback: recorded_at column remains (additive) (1)
ok    0014 rollback: confirm_scan gone, scans untouched (true)
ok    after all rollbacks: every legacy row in all 8 tables is still present and byte-identical

ALL PRODUCTION-PLAN CHECKS PASSED (baseline=with1113)
```

## audit SQL
```
ok    [A] 11 verdicts as expected
ok    [A] 40_step_verify has no WRONG on a project with only 0001-0009
ok    [B] 6 verdicts as expected
ok    [C] 7 verdicts as expected
ok    [D] 3 verdicts as expected
ok    [E] 3 verdicts as expected
AUDIT SQL: all states judged as expected
```
