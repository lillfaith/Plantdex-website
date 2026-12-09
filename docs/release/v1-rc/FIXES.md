# V1 RC fixes (release/v1-fixes) — TEST only, production untouched

| # | Item | Commit(s) | Evidence |
|---|---|---|---|
| 1 | Field Board UGC (guideline 1.2): name filter (client + `is_safe_display_name` CHECK), Report name → `board_name_reports` (insert via `report_board_name`, select-none, 1/reporter/target/day), local Block, support mailto, `MODERATION.md` | 6b958fba | 0024 applied on TEST (run 48219471086, ref vgjehmwcpavflbfhbbrp); REAL-TEST probe `supabase/seeds/check-moderation-0024.sql` **30/30** (run 48219848111, rolls back by design) |
| 1e | Export + deletion include the player's reports | 6b958fba | `export_my_board_reports`, `delete-account` USER_TABLES, account-security.test |
| 2 | Agreement v2 (coins virtual, no monetary value, not purchasable/transferable, may change) + /terms /privacy | efa9e0b9 | `shots/agreement.png` |
| 3 | @capacitor/push-notifications removed (package, lock, Package.swift); local notifications kept | 82cd3a47 | RC ZIP: no push reference |
| 4 | Daily limits (450 global / per-user): specific message, retry tomorrow, never consume | 616119f8 | tests |
| 5 | Discovery enforcement stays OFF | 616119f8, 9d9a14e2 | scan-discovery-enforcement-off.test |
| A | Support email bboymont@gmail.com: .env.example + rc-test build; not in deploy.yml | 6b958fba | leaderboard-moderation.test |
| B | Notification onboarding after first celebration | 71e55186, b30ab9af | onboarding.test |
| C | `OWNER-ACTIONS.md`, SELECT-only `prod-probe.sql`, production state **UNKNOWN** in the plan (+ M13 = 0024) | see log | owner runs the probe |

Verification at b30ab9af: `npm run verify` green (226 files, 3391 tests); `audit_sprites.py` clean.
RC ZIP: `/tmp/PlantDex-ios-xcode-RC2-TEST-b30ab9af.zip` (1.0.0 (2), RELEASE_TARGET=rc-test; guards passed; production ref absent from app code; TEST ref present).
Screenshots: `shots/board-report-block.png` (mocked TEST responses, demo names), `shots/agreement.png`.
Open: production state unknown until the owner pastes `prod-probe.sql`; 0024 not applied to production.
