-- PRODUCTION READ-ONLY PROBE (2026-12-15). Paste into the PRODUCTION project's SQL editor (vygiamigomwlvnwkryyl) and run each query on its own.
-- Every statement is a SELECT: nothing is created, changed or deleted. It lives outside supabase/migrations/ and supabase/seeds/ on purpose, so no workflow can run it.
-- Copy the full result of each query back to me exactly as shown; do not summarise it.

-- ============================== QUERY 1: which migrations are applied (one row per migration) ==============================
with fn(name) as (select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'),
col(tbl, c) as (select table_name, column_name from information_schema.columns where table_schema = 'public'),
probes(mig, ok) as (values
  ('0001 accounts',        to_regclass('public.discoveries') is not null and to_regclass('public.sightings') is not null),
  ('0002 scans',           to_regclass('public.scans') is not null and to_regclass('public.scan_quota') is not null),
  ('0003 profiles',        to_regclass('public.profiles') is not null),
  ('0004 seed_shelf',      to_regclass('public.seed_shelf') is not null),
  ('0005 species_packets', to_regclass('public.species_packets') is not null),
  ('0006 identification',  exists (select 1 from col where tbl = 'sightings' and c = 'observed_taxon_provider_name')),
  ('0007 unlock_bases',    exists (select 1 from pg_constraint where conname = 'sightings_eligibility_check' and pg_get_constraintdef(oid) like '%synonym%')),
  ('0008 entitlements',    to_regclass('public.entitlements') is not null and to_regclass('public.app_settings') is not null),
  ('0009 atomic_quota',    exists (select 1 from fn where name = 'claim_scan_pair')),
  ('0010 catalogue',       to_regclass('public.catalog_species') is not null),
  ('0011 leaderboard',     to_regclass('public.leaderboard_participants') is not null and exists (select 1 from fn where name = 'leaderboard_standings')),
  ('0012 boss_forms',      to_regclass('public.boss_forms') is not null),
  ('0013 integrity',       exists (select 1 from fn where name = 'is_catalogue_herb') and exists (select 1 from pg_trigger where tgname = 'sightings_server_clock')),
  ('0014 confirm_scan',    exists (select 1 from fn where name = 'confirm_scan')),
  ('0015 expansion ids',   exists (select 1 from fn where name = 'is_permitted_herb')),
  ('0016 capture enforcement', to_regclass('public.discovery_enforcement') is not null and to_regclass('public.capture_sessions') is not null and to_regclass('public.capture_receipts') is not null),
  ('0017 daily offers',    to_regclass('public.research_daily_offers') is not null),
  ('0018 receipt floor',   exists (select 1 from fn where name = 'capture_config') and exists (select 1 from col where tbl = 'capture_receipts' and c = 'score')),
  ('0019 journal pays 0',  exists (select 1 from fn where name = 'leaderboard_standings') and (select pg_get_functiondef(p.oid) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'leaderboard_standings' order by p.oid desc limit 1) ilike '%journal%'),
  ('0020 eligible cards',  to_regclass('public.eligible_cards') is not null),
  ('0021 sighting date',   exists (select 1 from pg_constraint where conrelid = 'public.sightings'::regclass and pg_get_constraintdef(oid) ilike '%now()%')),
  ('0022 coins / card of the day', to_regclass('public.coin_ledger') is not null and to_regclass('public.card_of_the_day_picks') is not null),
  ('0023 scan suspicion',  exists (select 1 from col where tbl = 'scans' and c = 'capture_suspicion')),
  ('0024 board moderation', to_regclass('public.board_name_reports') is not null and exists (select 1 from fn where name = 'is_safe_display_name')),
  ('0025 weather cache',   to_regclass('public.weather_obs_cache') is not null),
  ('0026 weather point cache', to_regclass('public.weather_obs_point_cache') is not null),
  ('0027 research retired', exists (select 1 from pg_trigger where tgname = 'research_00_retired_trg'))
)
select mig, ok as applied from probes order by mig;

-- ============================== QUERY 2: the state the plan needs, as ONE result cell ==============================
select jsonb_pretty(jsonb_build_object(
  'users',           (select count(*) from auth.users),
  'discoveries',     (select count(*) from public.discoveries),
  'sightings',       (select count(*) from public.sightings),
  'profiles',        (select count(*) from public.profiles),
  'seed_shelf',      (select count(*) from public.seed_shelf),
  'tables_without_rls', (select coalesce(jsonb_agg(c.relname order by c.relname), '[]'::jsonb) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  'update_or_all_policies', (select coalesce(jsonb_agg(tablename || '.' || policyname order by tablename), '[]'::jsonb) from pg_policies where schemaname = 'public' and cmd in ('UPDATE', 'ALL')),
  'security_definer_callable_by_anon', (select coalesce(jsonb_agg(p.proname order by p.proname), '[]'::jsonb) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prosecdef and has_function_privilege('anon', p.oid, 'execute')),
  'security_definer_callable_by_signed_in', (select coalesce(jsonb_agg(p.proname order by p.proname), '[]'::jsonb) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute')),
  'app_settings',    (select to_jsonb(a) from public.app_settings a limit 1),
  'photo_bucket',    (select to_jsonb(b) from (select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'sighting-photos') b)
)) as production_state;
