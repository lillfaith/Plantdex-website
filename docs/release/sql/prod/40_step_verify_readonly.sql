-- 40_step_verify_readonly.sql          READ-ONLY. Production SQL editor. Run after EVERY plan step; paste the whole table.
-- One row per structural invariant of the plan. verdict: OK | WRONG | n/a (the migration that creates the object is not applied yet, which
-- is expected before its step). WRONG is an abort condition (plan section 2). It prints no account, card or person.
-- Set the two numbers below from the 10_baseline_counts_readonly.sql run taken BEFORE step 1:
with params as (
  select 35::int as baseline_discoveries   -- discoveries at the baseline run; the count may only go UP (a player can delete their own row, so a drop is a question, not proof of harm)
), anchor as (
  select (select min(g.recorded_at) from public.discovery_grandfathered g where g.source = 'migration_0016') as a
), fn(sig, role_name, want) as (
  values
  ('public.confirm_scan(text,text,text,numeric,text,text,text)',          'authenticated', true),
  ('public.confirm_scan(text,text,text,numeric,text,text,text)',          'anon',          false),
  ('public.open_capture_session()',                                       'authenticated', true),
  ('public.open_capture_session()',                                       'anon',          false),
  ('public.claim_discovery(text)',                                        'authenticated', true),
  ('public.claim_discovery(text)',                                        'anon',          false),
  ('public.discovery_rules()',                                            'authenticated', true),
  ('public.consume_capture_session(uuid,uuid,text,text,text[])',          'authenticated', false),
  ('public.consume_capture_session(uuid,uuid,text,text,text[])',          'service_role',  true),
  ('public.issue_capture_receipts(uuid,uuid,jsonb)',                      'authenticated', false),
  ('public.issue_capture_receipts(uuid,uuid,jsonb)',                      'service_role',  true),
  ('public.set_discovery_enforcement(boolean,timestamp with time zone,text)', 'authenticated', false),
  ('public.set_discovery_enforcement(boolean,timestamp with time zone,text)', 'anon',          false),
  ('public.set_discovery_enforcement(boolean,timestamp with time zone,text)', 'service_role',  true),
  ('public.record_daily_offers(uuid,text[],integer)',                     'authenticated', false),
  ('public.record_daily_offers(uuid,text[],integer)',                     'service_role',  true),
  ('public.complete_daily_research(uuid,text,timestamp with time zone)',  'authenticated', false),
  ('public.complete_daily_research(uuid,text,timestamp with time zone)',  'service_role',  true)
), fn_rows as (
  select 'privilege ' || f.sig || ' -> ' || f.role_name as check_name,
         case when to_regprocedure(f.sig) is null then 'n/a'
              when has_function_privilege(f.role_name, to_regprocedure(f.sig), 'execute') = f.want then 'OK' else 'WRONG' end as verdict,
         case when to_regprocedure(f.sig) is null then 'function absent'
              else 'can execute = ' || has_function_privilege(f.role_name, to_regprocedure(f.sig), 'execute') || ', want ' || f.want end as detail
    from fn f
), trig as (
  select c.relname as tbl, string_agg(t.tgname || case when t.tgenabled = 'D' then '(DISABLED)' else '' end, ', ' order by t.tgname) as names
    from pg_trigger t join pg_class c on c.oid = t.tgrelid
   where c.relnamespace = 'public'::regnamespace and c.relname in ('discoveries', 'learned', 'mastered', 'research_completions') and not t.tgisinternal
   group by c.relname
), trig_rows as (
  select 'triggers on ' || x.tbl as check_name,
         case when coalesce(t.names, '') = x.want then 'OK' when t.names is null and x.want = '' then 'OK' else 'WRONG' end as verdict,
         coalesce(t.names, '(none)') || '   [after the plan: ' || x.want_text || ']' as detail
    from (values ('discoveries',          'discoveries_capture_gate_trg, discoveries_enforce_limit', 'discoveries_capture_gate_trg, discoveries_enforce_limit'),
                 ('learned',              'learned_requires_discovery_trg', 'learned_requires_discovery_trg'),
                 ('mastered',             'mastered_requires_discovery_trg', 'mastered_requires_discovery_trg'),
                 ('research_completions', 'research_daily_gate_trg', 'research_daily_gate_trg')) as x(tbl, want, want_text)
    left join trig t on t.tbl = x.tbl
)
select check_name, verdict, detail from fn_rows
union all select check_name, case when verdict = 'WRONG' and (select a from anchor) is null then 'n/a' else verdict end, detail from trig_rows
union all select 'only profiles may have a client UPDATE policy',
       case when (select count(*) from pg_policies where schemaname='public' and cmd in ('UPDATE','ALL') and tablename <> 'profiles') = 0 then 'OK' else 'WRONG' end,
       coalesce((select string_agg(tablename || '.' || policyname, ', ') from pg_policies where schemaname='public' and cmd in ('UPDATE','ALL') and tablename <> 'profiles'), 'none besides profiles')
union all select 'row level security is ON for every public table',
       case when (select count(*) from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r' and not c.relrowsecurity) = 0 then 'OK' else 'WRONG' end,
       coalesce((select string_agg(c.relname, ', ') from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r' and not c.relrowsecurity), 'every table has RLS')
union all select 'no client write policy on the derived/capture tables',
       case when (select count(*) from pg_policies where schemaname='public' and cmd in ('INSERT','UPDATE','DELETE','ALL')
                    and tablename in ('mastered','research_completions','capture_sessions','capture_receipts','capture_image_digests','discovery_grandfathered','discovery_enforcement','research_daily_offers','scan_refunds')
                    and not (cmd = 'DELETE' and tablename in ('mastered','research_completions'))) = 0 then 'OK' else 'WRONG' end,
       coalesce((select string_agg(tablename || ':' || cmd || ':' || policyname, ', ') from pg_policies where schemaname='public' and cmd in ('INSERT','UPDATE','DELETE','ALL')
                    and tablename in ('mastered','research_completions','capture_sessions','capture_receipts','capture_image_digests','discovery_grandfathered','discovery_enforcement','research_daily_offers','scan_refunds')
                    and not (cmd = 'DELETE' and tablename in ('mastered','research_completions'))), 'none (a player may still delete their OWN mastered/research rows: RLS delete policies from 0001)')
union all select 'enforcement switch',
       case when to_regclass('public.discovery_enforcement') is null then 'n/a' else 'OK' end,
       case when to_regclass('public.discovery_enforcement') is null then '0016 absent'
            else 'enforce = ' || ((xpath('/row/e/text()', query_to_xml('select enforce::text as e from public.discovery_enforcement where singleton', false, true, '')))[1])::text
                 || ' (OFF = false through the shadow period; true only after step 10)' end
union all select 'every discovery recorded up to the 0016 anchor is grandfathered',
       case when (select a from anchor) is null then 'n/a'
            when (select count(*) from public.discoveries d where d.recorded_at <= (select a from anchor) and not exists (select 1 from public.discovery_grandfathered g where g.user_id = d.user_id and g.herb_id = d.herb_id)) = 0 then 'OK' else 'WRONG' end,
       case when (select a from anchor) is null then '0016 absent' else 'ungrandfathered legacy rows = ' || (select count(*) from public.discoveries d where d.recorded_at <= (select a from anchor) and not exists (select 1 from public.discovery_grandfathered g where g.user_id = d.user_id and g.herb_id = d.herb_id)) end
union all select 'discoveries count has not fallen below the baseline',
       case when (select count(*) from public.discoveries) >= (select baseline_discoveries from params) then 'OK' else 'WRONG' end,
       (select count(*) from public.discoveries) || ' now vs baseline ' || (select baseline_discoveries from params)
union all select 'confidence floor (0018)',
       case when to_regprocedure('public.capture_config()') is null then 'n/a'
            when (public.capture_config() ->> 'receipt_min_score') is null then 'n/a' when (public.capture_config() ->> 'receipt_min_score')::numeric = 0.15 then 'OK' else 'WRONG' end,
       coalesce('receipt_min_score = ' || (public.capture_config() ->> 'receipt_min_score'), 'absent (0018 not applied)')
union all select 'board journal points per entry (15 before 0019, 0 after)',
       case when to_regprocedure('public.leaderboard_standings(text,integer)') is null then 'n/a' else 'OK' end,
       case when to_regprocedure('public.leaderboard_standings(text,integer)') is null then '0011 absent'
            when pg_get_functiondef(to_regprocedure('public.leaderboard_standings(text,integer)')) like '%* 0)::int as j_points%' then 'journal pays 0 (0019 applied)'
            when pg_get_functiondef(to_regprocedure('public.leaderboard_standings(text,integer)')) like '%* 15)::int as j_points%' then 'journal pays 15 (0013 body)'
            else '0011 body (no integrity checks)' end
union all select 'photo bucket limits (0013 sets 8 MiB and jpeg/png/webp)',
       case when not exists (select 1 from storage.buckets where id='sighting-photos') then 'n/a' else 'OK' end,
       coalesce((select 'size limit ' || coalesce(file_size_limit::text, 'none') || ', mime ' || coalesce(array_to_string(allowed_mime_types, ','), 'any') from storage.buckets where id='sighting-photos'), 'no bucket')
order by 1;
