-- 0029_coin_payouts_on.sql  (OWNER-APPROVED, 2026-12-15: "turn on coins and card of the day")
--
-- Turns the Card of the Day payout switch ON: from here a captured, server-verified Card of the Day pays 50 coins and 200 XP (0022, 0028). 0022 shipped the switch OFF and promised never to
-- turn it on itself; this is the separate, deliberate migration the owner asked for. Idempotent. It changes no table, policy or grant.
-- ROLLBACK (instant, no data change): select public.set_coin_payouts(false);  Awards already made stay (the ledger is append-only).
select public.set_coin_payouts(true);
