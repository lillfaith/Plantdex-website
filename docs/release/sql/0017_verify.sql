-- READ-ONLY verification of 0017 on TEST (vgjehmwcpavflbfhbbrp). Paste into the TEST SQL editor. Changes nothing.
select
  (select count(*) from information_schema.tables where table_schema='public' and table_name='research_daily_offers') as offers_table,      -- expect 1
  (select relrowsecurity from pg_class where oid='public.research_daily_offers'::regclass)                          as rls_on,            -- expect true
  (select count(*) from pg_policies where schemaname='public' and tablename='research_daily_offers')                as offer_policies,    -- expect 1 (select only)
  (select string_agg(cmd, ',') from pg_policies where schemaname='public' and tablename='research_daily_offers')   as policy_cmds,       -- expect SELECT
  public.daily_board_size()                                                                                         as board_size,        -- expect 3
  (select count(*) from pg_trigger where tgrelid='public.research_completions'::regclass and tgname='research_daily_gate_trg' and not tgisinternal) as gate_trigger, -- expect 1
  has_function_privilege('anon','public.record_daily_offers(uuid,text[],integer)','execute')           as anon_can_record,    -- expect false
  has_function_privilege('authenticated','public.complete_daily_research(uuid,text,timestamptz)','execute') as authed_can_complete, -- expect false
  has_function_privilege('service_role','public.complete_daily_research(uuid,text,timestamptz)','execute') as service_can_complete, -- expect true
  has_table_privilege('authenticated','public.research_daily_offers','insert')                         as authed_can_insert,  -- expect false
  public.discovery_rules() ->> 'enforcing'                                                              as enforcing;          -- expect false (untouched)
