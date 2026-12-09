# SCR: ownership for Discord invite, Coins and Card of the Day (engage/a)
Requested by the owner in session, 2026-12-09 (Discord button, Card of the Day, Coin ledger). NOT YET APPROVED: the coordinator must add the entry to agents/ownership.json; `src/lib/ownership.test.ts` fails until then.
Proposed rule (owner: coordinator, tier 1), new files only:
src/components/coins/**, src/components/community/**, src/lib/coins.ts, src/lib/coins-schema.test.ts, src/lib/community.ts.
Also edited (existing, owned elsewhere): src/lib/v1-security-audit.test.ts (the authenticated-grant list gains card_of_the_day and coin_balance), supabase/functions/delete-account/index.ts and src/lib/export-account-data.ts (USER_TABLES / export gain coin_ledger), src/app/privacy/page.tsx (Coins disclosure), src/components/scan/ScanPanel.tsx and src/lib/scan-receipt.ts / scan-capture-session.ts (coin result + repeat claim), src/app/page.tsx and ProfileView.tsx (placements).

## Addendum: fun facts (owner task, 2026-12-09)
New paths, all covered by the existing rules (ownership.test passes, no rule change needed): scripts/build_fun_facts.py, src/data/fun-facts.json (generated, never hand-edited), src/lib/notifications/fun-facts.ts, src/lib/notifications/fun-facts.test.ts. Edited: src/lib/notifications/content.ts and schedule.ts, src/components/coins/CardOfTheDay.tsx.
