-- 00_migration_audit_readonly.sql      READ-ONLY. For the OWNER to paste into the PRODUCTION SQL editor (vygiamigomwlvnwkryyl).
--
-- One statement, one result table. It creates, alters and deletes nothing, reads no player's row (only catalogue metadata and, for the
-- ledger, migration version strings), and prints no secret. It is also safe on TEST (vgjehmwcpavflbfhbbrp) and was run locally against
-- throwaway Postgres in every state described in docs/release/production-migration-plan.md section 1.
--
-- OUTPUT: one row per migration 0001..0019 -> status present | partial | absent, how many of its probed objects exist, and the
-- NAMES of the ones that are missing. Two extra rows at the end: the migration ledger (if the platform keeps one) and the enforcement
-- switch. Paste the whole table back, do not paraphrase.
--
-- HOW A MIGRATION IS JUDGED. present = every probed object exists; absent = none exist; partial = some. A "partial" is never
-- normal: STOP and report. 0015 is not a file in this repository's supabase/migrations (the number is a gap); it is probed only
-- because an earlier plan named `is_permitted_herb`, and is INFORMATIONAL: its absence is expected and its presence is not wanted.
-- Probes for 0001 deliberately skip the two policies 0013 drops ("own mastered insert", "own research completions insert"), and 0013
-- probes their ABSENCE, so a correctly migrated project reads present for both.

with probe(mig, what, ok) as (
  values
  -- 0001 accounts
  ('0001', 'table discoveries',            to_regclass('public.discoveries') is not null),
  ('0001', 'table learned',                to_regclass('public.learned') is not null),
  ('0001', 'table mastered',               to_regclass('public.mastered') is not null),
  ('0001', 'table research_completions',   to_regclass('public.research_completions') is not null),
  ('0001', 'table unlocked_achievements',  to_regclass('public.unlocked_achievements') is not null),
  ('0001', 'table sightings',              to_regclass('public.sightings') is not null),
  ('0001', 'bucket sighting-photos',       exists (select 1 from storage.buckets where id = 'sighting-photos')),
  ('0001', 'policy own discoveries insert',exists (select 1 from pg_policies where schemaname='public' and tablename='discoveries' and policyname='own discoveries insert')),
  ('0001', 'policy own sightings insert',  exists (select 1 from pg_policies where schemaname='public' and tablename='sightings' and policyname='own sightings insert')),
  -- 0002 scans
  ('0002', 'table scans',                  to_regclass('public.scans') is not null),
  ('0002', 'table scan_quota',             to_regclass('public.scan_quota') is not null),
  ('0002', 'function claim_scan',          to_regprocedure('public.claim_scan(text,date,integer)') is not null),
  ('0002', 'policy own scans insert',      exists (select 1 from pg_policies where schemaname='public' and tablename='scans' and policyname='own scans insert')),
  -- 0003 profiles
  ('0003', 'table profiles',               to_regclass('public.profiles') is not null),
  ('0003', 'policy own profile update',    exists (select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='own profile update')),
  -- 0004 seed shelf, 0005 registry
  ('0004', 'table seed_shelf',             to_regclass('public.seed_shelf') is not null),
  ('0005', 'table species_packets',        to_regclass('public.species_packets') is not null),
  -- 0006 identification columns
  ('0006', 'sightings.observed_taxon_provider_name', exists (select 1 from information_schema.columns where table_schema='public' and table_name='sightings' and column_name='observed_taxon_provider_name')),
  ('0006', 'sightings.observed_taxon_name',          exists (select 1 from information_schema.columns where table_schema='public' and table_name='sightings' and column_name='observed_taxon_name')),
  ('0006', 'sightings.observed_taxon_key',           exists (select 1 from information_schema.columns where table_schema='public' and table_name='sightings' and column_name='observed_taxon_key')),
  ('0006', 'sightings.eligibility',                  exists (select 1 from information_schema.columns where table_schema='public' and table_name='sightings' and column_name='eligibility')),
  ('0006', 'sightings.observed_taxon_rank',          exists (select 1 from information_schema.columns where table_schema='public' and table_name='sightings' and column_name='observed_taxon_rank')),
  ('0006', 'sightings.species_confidence',           exists (select 1 from information_schema.columns where table_schema='public' and table_name='sightings' and column_name='species_confidence')),
  ('0006', 'scans.identification_observation_id',    exists (select 1 from information_schema.columns where table_schema='public' and table_name='scans' and column_name='identification_observation_id')),
  ('0006', 'scans.confirmed_scientific_name',        exists (select 1 from information_schema.columns where table_schema='public' and table_name='scans' and column_name='confirmed_scientific_name')),
  ('0006', 'scans.confirmed_species_confidence',     exists (select 1 from information_schema.columns where table_schema='public' and table_name='scans' and column_name='confirmed_species_confidence')),
  ('0006', 'table identification_comparisons',      to_regclass('public.identification_comparisons') is not null),
  -- 0007 unlock bases
  ('0007', 'constraint sightings_eligibility_check allows synonym',
            exists (select 1 from pg_constraint where conname='sightings_eligibility_check' and pg_get_constraintdef(oid) like '%synonym%')),
  -- 0008 entitlements
  ('0008', 'table app_settings',           to_regclass('public.app_settings') is not null),
  ('0008', 'table deck_claims',            to_regclass('public.deck_claims') is not null),
  ('0008', 'table entitlements',           to_regclass('public.entitlements') is not null),
  ('0008', 'function enforce_discovery_limit', to_regprocedure('public.enforce_discovery_limit()') is not null),
  ('0008', 'trigger discoveries_enforce_limit',
            exists (select 1 from pg_trigger where tgrelid = to_regclass('public.discoveries') and tgname='discoveries_enforce_limit' and not tgisinternal)),
  ('0008', 'function redeem_deck_code',   to_regprocedure('public.redeem_deck_code(uuid,text)') is not null),
  -- 0009 atomic quota
  ('0009', 'function claim_scan_pair',    to_regprocedure('public.claim_scan_pair(text,date,integer,integer,text)') is not null),
  -- 0010 botanical catalogue (NOT required by anything in the plan)
  ('0010', 'table catalog_sources',        to_regclass('public.catalog_sources') is not null),
  ('0010', 'table catalog_species',        to_regclass('public.catalog_species') is not null),
  ('0010', 'table collectible_cards',      to_regclass('public.collectible_cards') is not null),
  ('0010', 'table medicinal_claims',       to_regclass('public.medicinal_claims') is not null),
  ('0010', 'trigger collectible_cards_require_eligibility',
            exists (select 1 from pg_trigger where tgrelid = to_regclass('public.collectible_cards') and tgname='collectible_cards_require_eligibility')),
  -- 0011 leaderboard
  ('0011', 'table leaderboard_participants', to_regclass('public.leaderboard_participants') is not null),
  ('0011', 'function leaderboard_standings', to_regprocedure('public.leaderboard_standings(text,integer)') is not null),
  ('0011', 'policy own leaderboard listing insert',
            exists (select 1 from pg_policies where schemaname='public' and tablename='leaderboard_participants' and policyname='own leaderboard listing insert')),
  -- 0012 boss forms (NOT required by anything in the plan)
  ('0012', 'table challenge_completions',  to_regclass('public.challenge_completions') is not null),
  ('0012', 'table boss_forms',             to_regclass('public.boss_forms') is not null),
  ('0012', 'function award_challenge',     exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='award_challenge')),
  -- 0013 leaderboard integrity
  ('0013', 'function is_catalogue_herb',   to_regprocedure('public.is_catalogue_herb(text)') is not null),
  ('0013', 'function is_scoring_task',     to_regprocedure('public.is_scoring_task(text)') is not null),
  ('0013', 'function is_research_task',    to_regprocedure('public.is_research_task(text)') is not null),
  ('0013', 'function is_achievement',      to_regprocedure('public.is_achievement(text)') is not null),
  ('0013', 'function is_safe_display_name',to_regprocedure('public.is_safe_display_name(text)') is not null),
  ('0013', 'function sighting_photo_exists', to_regprocedure('public.sighting_photo_exists(uuid,text)') is not null),
  ('0013', 'constraint discoveries_valid_herb',  exists (select 1 from pg_constraint where conname='discoveries_valid_herb')),
  ('0013', 'constraint learned_valid_herb',      exists (select 1 from pg_constraint where conname='learned_valid_herb')),
  ('0013', 'constraint mastered_valid_herb',     exists (select 1 from pg_constraint where conname='mastered_valid_herb')),
  ('0013', 'constraint sightings_valid_herb',    exists (select 1 from pg_constraint where conname='sightings_valid_herb')),
  ('0013', 'constraint research_valid_task',     exists (select 1 from pg_constraint where conname='research_valid_task')),
  ('0013', 'constraint achievements_valid_id',   exists (select 1 from pg_constraint where conname='achievements_valid_id')),
  ('0013', 'constraint profiles_safe_display_name', exists (select 1 from pg_constraint where conname='profiles_safe_display_name')),
  ('0013', 'constraint sightings_own_photo_path',   exists (select 1 from pg_constraint where conname='sightings_own_photo_path')),
  ('0013', 'trigger sightings_server_clock',
            exists (select 1 from pg_trigger where tgrelid = to_regclass('public.sightings') and tgname='sightings_server_clock')),
  ('0013', 'policy "own mastered insert" is GONE',
            not exists (select 1 from pg_policies where schemaname='public' and tablename='mastered' and policyname='own mastered insert')),
  ('0013', 'policy "own research completions insert" is GONE',
            not exists (select 1 from pg_policies where schemaname='public' and tablename='research_completions' and policyname='own research completions insert')),
  ('0013', 'standings function is the 0013+ body (checks photo files)',
            coalesce(pg_get_functiondef(to_regprocedure('public.leaderboard_standings(text,integer)')) like '%sighting_photo_exists%', false)),
  -- 0014 confirm_scan
  ('0014', 'function confirm_scan',        to_regprocedure('public.confirm_scan(text,text,text,numeric,text,text,text)') is not null),
  ('0014', 'confirm_scan executable by authenticated',
            coalesce(has_function_privilege('authenticated', to_regprocedure('public.confirm_scan(text,text,text,numeric,text,text,text)'), 'execute'), false)),
  ('0014', 'confirm_scan NOT executable by anon',
            to_regprocedure('public.confirm_scan(text,text,text,numeric,text,text,text)') is not null
            and not has_function_privilege('anon', to_regprocedure('public.confirm_scan(text,text,text,numeric,text,text,text)'), 'execute')),
  -- 0015 (no file in this repository; informational) -- absence is EXPECTED
  ('0015', 'function is_permitted_herb exists (NOT expected)', to_regprocedure('public.is_permitted_herb(text)') is not null),
  -- 0016 discovery capture enforcement
  ('0016', 'table discovery_enforcement',  to_regclass('public.discovery_enforcement') is not null),
  ('0016', 'table discovery_grandfathered',to_regclass('public.discovery_grandfathered') is not null),
  ('0016', 'table capture_sessions',       to_regclass('public.capture_sessions') is not null),
  ('0016', 'table capture_image_digests',  to_regclass('public.capture_image_digests') is not null),
  ('0016', 'table capture_receipts',       to_regclass('public.capture_receipts') is not null),
  ('0016', 'table scan_refunds',           to_regclass('public.scan_refunds') is not null),
  ('0016', 'column discoveries.recorded_at',
            exists (select 1 from information_schema.columns where table_schema='public' and table_name='discoveries' and column_name='recorded_at')),
  ('0016', 'function capture_config',      to_regprocedure('public.capture_config()') is not null),
  ('0016', 'function open_capture_session',to_regprocedure('public.open_capture_session()') is not null),
  ('0016', 'function consume_capture_session', to_regprocedure('public.consume_capture_session(uuid,uuid,text,text,text[])') is not null),
  ('0016', 'function issue_capture_receipts',   to_regprocedure('public.issue_capture_receipts(uuid,uuid,jsonb)') is not null),
  ('0016', 'function release_capture_session',  to_regprocedure('public.release_capture_session(uuid,uuid)') is not null),
  ('0016', 'function refund_scan_claim',        to_regprocedure('public.refund_scan_claim(text,date,text)') is not null),
  ('0016', 'function claim_discovery',          to_regprocedure('public.claim_discovery(text)') is not null),
  ('0016', 'function discovery_rules',          to_regprocedure('public.discovery_rules()') is not null),
  ('0016', 'function prune_capture_artifacts',  to_regprocedure('public.prune_capture_artifacts()') is not null),
  ('0016', 'function set_discovery_enforcement',to_regprocedure('public.set_discovery_enforcement(boolean,timestamp with time zone,text)') is not null),
  ('0016', 'trigger discoveries_capture_gate_trg',
            exists (select 1 from pg_trigger where tgrelid = to_regclass('public.discoveries') and tgname='discoveries_capture_gate_trg')),
  ('0016', 'trigger learned_requires_discovery_trg',
            exists (select 1 from pg_trigger where tgrelid = to_regclass('public.learned') and tgname='learned_requires_discovery_trg')),
  ('0016', 'trigger mastered_requires_discovery_trg',
            exists (select 1 from pg_trigger where tgrelid = to_regclass('public.mastered') and tgname='mastered_requires_discovery_trg')),
  ('0016', 'set_discovery_enforcement NOT executable by authenticated',
            to_regprocedure('public.set_discovery_enforcement(boolean,timestamp with time zone,text)') is not null
            and not has_function_privilege('authenticated', to_regprocedure('public.set_discovery_enforcement(boolean,timestamp with time zone,text)'), 'execute')),
  -- 0017 daily offers
  ('0017', 'table research_daily_offers', to_regclass('public.research_daily_offers') is not null),
  ('0017', 'function record_daily_offers',   to_regprocedure('public.record_daily_offers(uuid,text[],integer)') is not null),
  ('0017', 'function complete_daily_research', to_regprocedure('public.complete_daily_research(uuid,text,timestamp with time zone)') is not null),
  ('0017', 'function daily_board_size',      to_regprocedure('public.daily_board_size()') is not null),
  ('0017', 'function server_board_day',      to_regprocedure('public.server_board_day()') is not null),
  ('0017', 'trigger research_daily_gate_trg',
            exists (select 1 from pg_trigger where tgrelid = to_regclass('public.research_completions') and tgname='research_daily_gate_trg')),
  -- 0018 receipt confidence floor
  ('0018', 'column capture_receipts.score',
            exists (select 1 from information_schema.columns where table_schema='public' and table_name='capture_receipts' and column_name='score')),
  ('0018', 'constraint capture_receipts_score_range', exists (select 1 from pg_constraint where conname='capture_receipts_score_range')),
  ('0018', 'capture_config carries receipt_min_score',
            coalesce(pg_get_functiondef(to_regprocedure('public.capture_config()')) like '%receipt_min_score%', false)),
  ('0018', 'issue_capture_receipts applies the floor',
            coalesce(pg_get_functiondef(to_regprocedure('public.issue_capture_receipts(uuid,uuid,jsonb)')) like '%receipt_min_score%', false)),
  ('0018', 'claim_discovery applies the floor',
            coalesce(pg_get_functiondef(to_regprocedure('public.claim_discovery(text)')) like '%receipt_min_score%', false)),
  -- 0019 journal zero
  ('0019', 'standings pays journal entries 0 points',
            coalesce(pg_get_functiondef(to_regprocedure('public.leaderboard_standings(text,integer)')) like '%* 0)::int as j_points%', false))
),
per_mig as (
  select mig,
         count(*) as expected,
         count(*) filter (where ok) as found,
         coalesce(string_agg(what, '; ' order by what) filter (where not ok), '') as missing
    from probe group by mig
),
ledger as (
  select to_regclass('supabase_migrations.schema_migrations') is not null as has_ledger
),
ledger_text as (
  select case when l.has_ledger
              then ((xpath('/row/s/text()',
                     query_to_xml('select coalesce(string_agg(version::text, '', '' order by version::text), ''(empty)'') as s from supabase_migrations.schema_migrations', false, true, '')))[1])::text
              else null end as versions
    from ledger l
),
enforcement as (
  select case when to_regclass('public.discovery_enforcement') is null then 'n/a (0016 absent)'
              else ((xpath('/row/e/text()',
                     query_to_xml('select enforce::text as e from public.discovery_enforcement where singleton', false, true, '')))[1])::text
         end as enforce
)
select * from (
  select 1 as ord,
         'migration ' || p.mig as item,
         case when p.found = p.expected then 'PRESENT'
              when p.found = 0 then 'ABSENT'
              else 'PARTIAL' end as status,
         p.found || ' / ' || p.expected as probes_found,
         case when p.mig = '0015' then 'informational: no 0015 file exists in this repository; ABSENT here is the expected state' else p.missing end as detail
    from per_mig p
  union all
  select 2, 'ledger supabase_migrations.schema_migrations',
         case when l.has_ledger then 'PRESENT' else 'ABSENT' end, '',
         coalesce(t.versions, 'no ledger table (run-migration.yml posts SQL through the Management API; it does not write one)')
    from ledger l, ledger_text t
  union all
  select 3, 'discovery enforcement switch (public.discovery_enforcement.enforce)', e.enforce, '',
         'expected before the plan starts: n/a (0016 absent). Expected through the shadow period: false.'
    from enforcement e
) r
order by ord, item;
