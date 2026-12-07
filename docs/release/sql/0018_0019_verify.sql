-- READ-ONLY verification of 0018 + 0019 on TEST (vgjehmwcpavflbfhbbrp). Paste into the TEST SQL editor. Changes nothing.
select
  (select column_name from information_schema.columns where table_schema='public' and table_name='capture_receipts' and column_name='score') as score_column,
  (public.capture_config() ->> 'receipt_min_score')::numeric                                   as receipt_min_score,   -- expect 0.15
  public.discovery_rules() ->> 'enforcing'                                                      as enforcing,           -- expect false
  pg_get_functiondef('public.claim_discovery(text)'::regprocedure) like '%receipt_ineligible%'   as claim_has_floor,     -- expect true
  pg_get_functiondef('public.issue_capture_receipts(uuid,uuid,jsonb)'::regprocedure) like '%receipt_min_score%' as issue_has_floor, -- expect true
  (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='leaderboard_standings') as standings_fns; -- expect 1
