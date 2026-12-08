-- TEST ONLY, READ-ONLY. Aggregate counts and catalogue facts; no row contents, no personal data.
-- Run with run-migration.yml (directory=seeds, project_ref=vgjehmwcpavflbfhbbrp); the workflow prints this result.
-- Used as the BEFORE checkpoint, and again AFTER each apply, to prove what changed.
select jsonb_build_object(
  'note', 'read-only state probe',
  'row_counts', (
    select coalesce(jsonb_object_agg(t.table_name,
      ((xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I', t.table_name), false, true, '')))[1])::text::bigint
    ), '{}'::jsonb)
    from information_schema.tables t
    where t.table_schema = 'public' and t.table_type = 'BASE TABLE'
  ),
  'auth_users', (select count(*) from auth.users),
  'markers', jsonb_build_object(
    'eligible_cards_table',            to_regclass('public.eligible_cards') is not null,
    'confirm_scan_0014',               exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'confirm_scan'),
    'capture_receipts_0016',           to_regclass('public.capture_receipts') is not null,
    'daily_offers_0017',               to_regclass('public.research_daily_offers') is not null,
    'receipt_floor_0018',              exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('receipt_confidence_floor','capture_config')),
    'sighting_date_constraint_0021',   exists (select 1 from pg_constraint c where c.conname = 'sightings_date_not_future')
  ),
  'enforcing', case when to_regclass('public.discovery_enforcement') is not null
                    then ((xpath('/row/e/text()', query_to_xml('select enforce as e from public.discovery_enforcement where singleton', false, true, '')))[1])::text end,
  'is_catalogue_herb', jsonb_build_object(
    'definition', (select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'is_catalogue_herb' limit 1),
    'volatility', (select p.provolatile::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'is_catalogue_herb' limit 1),
    'security_definer', (select p.prosecdef from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'is_catalogue_herb' limit 1),
    'exec_authenticated', has_function_privilege('authenticated', 'public.is_catalogue_herb(text)', 'execute'),
    'exec_anon', has_function_privilege('anon', 'public.is_catalogue_herb(text)', 'execute'),
    'exec_service_role', has_function_privilege('service_role', 'public.is_catalogue_herb(text)', 'execute')
  ),
  'eligible_cards', case when to_regclass('public.eligible_cards') is not null then jsonb_build_object(
    'count', ((xpath('/row/c/text()', query_to_xml('select count(*) as c from public.eligible_cards', false, true, '')))[1])::text::bigint,
    'collection_02_count', ((xpath('/row/c/text()', query_to_xml('select count(*) as c from public.eligible_cards where collection_id = ''collection-02-draft''', false, true, '')))[1])::text::bigint,
    'collection_01_count', ((xpath('/row/c/text()', query_to_xml('select count(*) as c from public.eligible_cards where collection_id = ''collection-01''', false, true, '')))[1])::text::bigint,
    'field_cards_count', ((xpath('/row/c/text()', query_to_xml('select count(*) as c from public.eligible_cards where collection_id = ''field-cards''', false, true, '')))[1])::text::bigint
  ) end,
  'probe_is_catalogue_herb', jsonb_build_object(
    'taraxacum-officinale', public.is_catalogue_herb('taraxacum-officinale'),
    'cornus-florida', public.is_catalogue_herb('cornus-florida'),
    'eriogonum-fasciculatum', public.is_catalogue_herb('eriogonum-fasciculatum'),
    'artemisia-frigida', public.is_catalogue_herb('artemisia-frigida')
  ),
  'constraints_on_cards', (
    select coalesce(jsonb_agg(jsonb_build_object('table', cl.relname, 'name', c.conname, 'validated', c.convalidated) order by cl.relname, c.conname), '[]'::jsonb)
    from pg_constraint c join pg_class cl on cl.oid = c.conrelid join pg_namespace n on n.oid = cl.relnamespace
    where n.nspname = 'public' and pg_get_constraintdef(c.oid) ilike '%is_catalogue_herb%'
  )
) as state;
