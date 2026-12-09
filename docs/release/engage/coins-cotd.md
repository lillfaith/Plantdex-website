# Coins and Card of the Day (engage/a, TEST only)

## What it is
- `coin_ledger` (0022): append-only, one row per award, balance = sum. Clients may only SELECT their own rows; there is no insert/update/delete policy or grant for any client role. `unique (user_id, reason, ref)` makes every award idempotent.
- `card_of_the_day(day)`: one pick per UTC day, derived from `eligible_cards` (Field Cards excluded) by an md5 of the date, and snapshotted write-once in `card_of_the_day_picks` so it cannot change mid-day. Reset is 00:00 UTC (`resets_at` in the answer drives the countdown). Future days have no pick.
- Payout: inside `claim_discovery` (0018's body unchanged otherwise). A claimed in-app camera receipt of the day's card, issued on that UTC day, from a session not flagged `suspect_duplicate`, pays +50 once per player per day (new discovery or valid repeat of a held card). The client now also claims a receipt for an already-held card, only to collect this (`shouldClaimRepeat`).
- Payout switch: `coin_payout_switch.enabled`, default OFF, changed only by `set_coin_payouts()` (service role). When off the UI says "Coin rewards are coming soon".
- Integrity: identification-only observations (screen / print / card signal twice, imports, no agreement) are channel `lookup`, so no capture session or receipt is claimed and nothing pays. This gate is client-side and spoofable (see docs/release/integrity/report.md); the server-side part is the duplicate flag. Not proof of presence.
- UI: Card of the Day on Home (card art, animated companion once, "+50 coins", countdown, Completed), coin balance with a pixel coin on /profile, coin count-up on the scan result when coins were actually awarded. XP, levels, Field Cards and the leaderboard are untouched.
- Account export and deletion include `coin_ledger`; /privacy discloses it.

## Verified on TEST (vgjehmwcpavflbfhbbrp)
`supabase/seeds/check-coins-0022.sql` (rolls back; run via run-migration.yml, directory=seeds): pick shared and deterministic, no Field Card in 200 days, switch off pays nothing, payout once, replay no-op, second same-day sighting no second payout, other card / suspect session / below-floor receipt / no receipt / foreign receipt pay nothing, client insert/update/delete/switch/pick refused, select-own only. 22/22 passed.

## Operate
- Turn payouts on (TEST): run `test-coin-payouts-on.sql`; off: `test-coin-payouts-off.sql` (seeds directory, TEST only).

## Rollback
1. Payouts off (above): stops all awards immediately.
2. Remove the UI: revert the engage/a merge; nothing else depends on it.
3. Database (only if abandoning): `drop table public.coin_ledger, public.card_of_the_day_picks, public.coin_payout_switch; drop function public.card_of_the_day(date), public.coin_balance(), public.cotd_pick(date), public.cotd_reward(), public.set_coin_payouts(boolean);` then re-apply 0018's `claim_discovery`. No other table references these.

## Owner actions
- Production is untouched; nothing here is authorised for it.
- Ownership entry: agents/requests/coord-engage-a-ownership.md (ownership test fails until added).
- Set `NEXT_PUBLIC_DISCORD_INVITE_URL` (documented, https://discord.gg/WyTgVDgRH) for the Discord button; build with `NEXT_PUBLIC_CAMERA_CAPTURE=on` on TEST to see payouts end to end on a device.
