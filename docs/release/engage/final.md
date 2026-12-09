# Engage final (engage/final, TEST only)

Production (vygiamigomwlvnwkryyl) is untouched and absent from app code. Every remote operation used the repo workflows against TEST (vgjehmwcpavflbfhbbrp), project ref verified in each run.

## Live on TEST
- 0022 coins ledger + Card of the Day RPC + payout switch (switch is ON on TEST; `test-coin-payouts-off.sql` turns it off).
- 0023 `scans.capture_suspicion` (additive, nullable, CHECK-constrained, written in the same insert; no update policy added) and `claim_discovery` v3.
- delete-account redeployed (coin_ledger in deletion). Account export includes `coin_ledger`.
- Not deployed anywhere: the app builds. The Xcode ZIP carries the new UI.

## What the server enforces (discovery claim and Card of the Day payout)
Session provenance (a server-issued single-use capture session consumed by identify-plant; a receipt exists only for an eligible candidate of such a session, owned by the claimant), confidence floor (0018), receipt expiry, cross-account duplicate-image flag (`suspect_duplicate`), UTC-day match between the receipt and the day's pick, one payout per player per day (unique key), the payout switch, and the scan suspicion flag when present (identification-only opens no new card and pays nothing; ask-another pays nothing).

**Client-side screen/print/card detection is NOT tamper-proof.** It runs on the device, the server receives re-encoded JPEGs and cannot recompute it, and a modified client can write `none` or omit the flag. It is friction against casual reproduction, never proof of presence in either direction. Coins therefore remain a low-value, non-cash currency; do not attach real value to them without server-verifiable capture evidence.

## Checks by label
- AUTOMATED: `npm run verify` exit 0 (lint, typecheck, check:edge, 3321 tests, build); flag-off export test re-run after build passes; `audit_sprites.py` exit 0 (run after verify, sequentially, no file diff).
- REAL-TEST-BACKEND (rolled-back probes via run-migration.yml): `check-coins-0022.sql` 22/22; `check-scan-journeys-0023.sql` 10/10: legit new discovery pays once; duplicate claim no-op; repeat sighting of an owned card pays once and not twice the same day; ask-another flag pays nothing; identification-only opens no card and pays nothing; capture issued before UTC midnight of today's card pays nothing, after midnight pays again for the new day; each day completes separately.
- MOCKED-BROWSER: Chrome with all Supabase and identifier calls intercepted (shots in `docs/release/engage/shots`): Card of the Day, completed state, Discord, profile coins and reminders, permission ask, full scan (camera, consent, result, celebration, coin count-up), suspicious capture asks for another angle then identification-only. jsdom journey test `src/components/coins/scan-journey.test.tsx`. The iOS Capacitor bridge was stubbed to show the permission ask.
- NOT RUN: any real device, real camera screen/print/card behaviour, real local notifications, Xcode build.

## Notifications
Card of the Day reminder: optional (off by default), built from the server pick only for a signed-in subscribed player, fire time must lie inside the server day (before the 00:00 UTC reset), none when completed (pending one is cancelled by the plan diff, and re-planned when coins are awarded), replaced on each app open. Deep link `/#card-of-the-day` is on the route allow-list. The permission is asked once, only on Home or the idle scanner after a find and never while a dialog (the celebration) or a scan outcome is open; any answer spends it.

## Device checklist (REAL-DEVICE)
1. Install the ZIP over the existing app (same Team and bundle id). Home shows Card of the Day and the Discord card; Discord opens outside the app.
2. After a find and celebration, return to Home: the reminder ask appears once; "Not now" never returns; Settings in the profile still turns reminders on.
3. Subscribe to Card of the Day, background the app, check the notification arrives at the chosen time, opens Home at the card, and does not arrive after completing the day.
4. Camera tests, TEST project only: a laptop screen, a phone screen, a print and a Plantdex card (expect a request for one more angle, then identification-only with no coins); a real plant outdoors (no prompt). Record false positives and misses.
5. Photograph the Card of the Day species: +50 coins and count-up once; again the same day: nothing. Balance on the profile.
6. Airplane mode: no coin or card is invented offline.

## Remaining release blockers
- Production migrations 0022 and 0023, function deploy and payout switch are not authorised and not applied.
- Client detection thresholds come from synthetic fixtures; real-device measurement outstanding.
- Remote push (APNs) not built; reminders are local only.
- `NEXT_PUBLIC_DISCORD_INVITE_URL` must be set for deployed web builds (kept out of deploy.yml by owner decision).
- Legal review of the agreement and privacy copy (docs/release/legal/REVIEW-NEEDED.md).
- The reminder deep link opens Home; there is no separate Card of the Day screen.
