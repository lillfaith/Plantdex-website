-- PRODUCTION PROBE. SELECT-ONLY. Owner pastes this into the PRODUCTION SQL editor (vygiamigomwlvnwkryyl) and pastes the
-- results back into docs/release/v1-rc/PRODUCTION-DEPLOYMENT-PLAN.md section 1b. It writes nothing, creates nothing and
-- calls no function that 0011-0024 add, so it runs on a production that has none of them. Each block is one statement;
-- run them together (the editor shows the last result) or one at a time.

-- 1. Migration presence (0011-0024).
with probes(mig, ok) as (values
  ('0011 leaderboard',   to_regclass('public.leaderboard_participants') is not null),
  ('0012 boss_forms',    to_regclass('public.boss_forms') is not null),
  ('0013 integrity',     to_regprocedure('public.is_catalogue_herb(text)') is not null),
  ('0014 confirm_scan',  exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'confirm_scan')),
  ('0016 capture',       to_regclass('public.discovery_enforcement') is not null and to_regclass('public.capture_receipts') is not null),
  ('0017 daily offers',  to_regclass('public.research_daily_offers') is not null),
  ('0018 receipt floor', exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'capture_receipts' and column_name = 'score')),
  ('0019 journal zero',  coalesce((select pg_get_functiondef(p.oid) like '%* 0)::int as j_points%' from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                                   where n.nspname = 'public' and p.proname = 'leaderboard_standings' limit 1), false)),
  ('0020 eligible',      to_regclass('public.eligible_cards') is not null),
  ('0021 sighting date', exists (select 1 from pg_constraint where conname = 'sightings_date_not_future')),
  ('0022 coins',         to_regclass('public.coin_ledger') is not null),
  ('0023 suspicion',     exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'scans' and column_name = 'capture_suspicion')),
  ('0024 moderation',    to_regclass('public.board_name_reports') is not null)
)
select mig, ok as applied from probes order by mig;

-- 2. Row counts (no row contents).
select (select count(*) from auth.users) users, (select count(*) from public.discoveries) discoveries,
       (select count(*) from public.learned) learned, (select count(*) from public.sightings) sightings,
       (select count(*) from public.scans) scans, (select count(*) from public.profiles) profiles;

-- 3. Data compatibility. Every count should be 0; a non-zero count is a conversation before the matching migration.
with known(id) as (values ('acer-spp'), ('achillea-millefolium'), ('agastache-foeniculum'), ('alliaria-petiolata'), ('allium-vineale'), ('ambrosia-artemisiifolia'), ('amorpha-canescens'), ('anemopsis-californica'), ('apios-americana'), ('aralia-californica'), ('aralia-spinosa'), ('arctium-lappa'), ('arctostaphylos-uva-ursi'), ('artemisia-douglasiana'), ('artemisia-tridentata'), ('artemisia-vulgaris'), ('asimina-triloba'), ('bacopa-monnieri'), ('bidens-alba'), ('callicarpa-americana'), ('capsella-bursa-pastoris'), ('ceanothus-americanus'), ('cercis-canadensis'), ('chenopodium-album'), ('chilopsis-linearis'), ('cichorium-intybus'), ('claytonia-virginica'), ('cleomella-serrulata'), ('comptonia-peregrina'), ('condea-emoryi'), ('cornus-florida'), ('dalea-purpurea'), ('daucus-carota'), ('dioscorea-villosa'), ('diospyros-virginiana'), ('echinacea-angustifolia'), ('echinacea-purpurea'), ('encelia-farinosa'), ('ephedra-trifurca'), ('equisetum-arvense'), ('erigeron-annuus'), ('eriodictyon-californicum'), ('eschscholzia-californica'), ('eupatorium-perfoliatum'), ('eutrochium-fistulosum'), ('fagus-grandifolia'), ('fragaria-virginiana'), ('frangula-purshiana'), ('galium-aparine'), ('gaultheria-shallon'), ('geranium-maculatum'), ('glechoma-hederacea'), ('glycyrrhiza-lepidota'), ('grindelia-squarrosa'), ('hamamelis-virginiana'), ('hibiscus-moscheutos'), ('hypericum-perforatum'), ('ilex-vomitoria'), ('impatiens-capensis'), ('juglans-nigra'), ('juniperus-virginiana'), ('lactuca-serriola'), ('lamium-purpureum'), ('leonurus-cardiaca'), ('lepidium-virginicum'), ('lindera-benzoin'), ('liquidambar-styraciflua'), ('lonicera-japonica'), ('mahonia-aquifolium'), ('malva-neglecta'), ('melissa-officinalis'), ('mentha-canadensis'), ('mitchella-repens'), ('monarda-fistulosa'), ('monardella-odoratissima'), ('morella-cerifera'), ('morus-spp'), ('nelumbo-lutea'), ('nepeta-cataria'), ('oenothera-biennis'), ('opuntia-engelmannii'), ('oxalis-stricta'), ('parthenium-integrifolium'), ('passiflora-incarnata'), ('pinus-spp'), ('plantago-lanceolata'), ('plantago-major'), ('platanus-occidentalis'), ('polygonatum-biflorum'), ('populus-tremuloides'), ('portulaca-oleracea'), ('potentilla-simplex'), ('prosopis-glandulosa'), ('prunella-vulgaris'), ('prunus-serotina'), ('pseudognaphalium-obtusifolium'), ('pycnanthemum-tenuifolium'), ('quercus-spp'), ('rhododendron-groenlandicum'), ('rhus-spp'), ('ribes-sanguineum'), ('rosa-spp'), ('rubus-spp'), ('rudbeckia-hirta'), ('rumex-acetosella'), ('rumex-crispus'), ('rumex-obtusifolius'), ('salix-spp'), ('salvia-columbariae'), ('sambucus-spp'), ('scrophularia-californica'), ('scutellaria-lateriflora'), ('serenoa-repens'), ('shepherdia-canadensis'), ('silybum-marianum'), ('simmondsia-chinensis'), ('smilax-bona-nox'), ('solidago-canadensis'), ('sphaeralcea-ambigua'), ('stellaria-media'), ('taraxacum-officinale'), ('tilia-americana'), ('trifolium-pratense'), ('trifolium-repens'), ('typha-latifolia'), ('ulmus-rubra'), ('umbellularia-californica'), ('urtica-dioica'), ('vaccinium-vitis-idaea'), ('verbascum-thapsus'), ('verbena-hastata'), ('vernonia-noveboracensis'), ('viola-sororia'), ('vitis-rotundifolia'))
select
  -- discoveries / learned on an id outside the 54 base + 80 expansion list (0013/0020 would refuse new ones; existing rows stay)
  (select count(*) from public.discoveries d where d.herb_id not in (select id from known)) discoveries_unknown_id,
  (select count(*) from public.learned l where l.herb_id not in (select id from known)) learned_unknown_id,
  (select count(distinct d.herb_id) from public.discoveries d where d.herb_id not in (select id from known)) distinct_unknown_ids,
  -- 0021 adds sightings_date_not_future NOT VALID; existing future-dated rows are kept but should be known
  (select count(*) from public.sightings s where s.date > (now() at time zone 'utc')::date + 1) future_dated_sightings,
  -- 0024 adds a display-name CHECK NOT VALID: names an edit would be refused on (inline copy of is_safe_display_name)
  (select count(*) from public.profiles p where p.display_name is not null and not (
      char_length(p.display_name) between 1 and 24
      and p.display_name ~ '^[[:alnum:] ._''’-]+$'
      and lower(p.display_name) !~ '(plantdex|admin|moderator|official|support|staff)'
      and char_length(regexp_replace(p.display_name, '[^0-9]', '', 'g')) <= 6
      and lower(p.display_name) !~ '(://|www\.|\.(com|net|org|io|co|me|app|ly|gg|tv|xyz|info|biz|us|uk|link|site|dev|ca|au)(\y|$))'
      and regexp_replace(translate(lower(p.display_name), '013457@$!', 'oieastasi'), '[^a-z]', '', 'g') !~ '(fuck|shit|bitch|cunt|nigg|faggot|whore|slut|rapist|nazi|hitler|retard|penis|vagina|porn|pussy|asshole|bastard|pedophil|paedophil|jizz|wanker|tranny|dickhead|cocksuck|motherf)'
      and translate(lower(p.display_name), '013457@$!', 'oieastasi') !~ '\y(spic|kike|chink|coon|fag|paki|ass|arse|cum|cock|dick|piss|tit|tits|twat|wop|gook|dyke|anal|sex|sexy|nude)\y'
  )) display_names_failing_filter;

-- 4. Existing constraints and policies on the tables later migrations touch (names only).
select c.conrelid::regclass as tbl, c.conname, c.contype, c.convalidated
  from pg_constraint c
 where c.connamespace = 'public'::regnamespace
   and c.conrelid::regclass::text in ('public.discoveries','public.learned','public.mastered','public.sightings','public.scans','public.profiles')
 order by 1, 2;
select tablename, policyname, cmd from pg_policies where schemaname = 'public' order by 1, 2;
