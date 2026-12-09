-- TEST ONLY. Turns Card of the Day coin payouts ON (0022 ships them OFF). Rollback: test-coin-payouts-off.sql.
select public.set_coin_payouts(true);
