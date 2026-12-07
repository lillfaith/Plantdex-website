-- 10_baseline_counts_readonly.sql      READ-ONLY. Run in the PRODUCTION SQL editor BEFORE step 1 and again after EVERY step.
-- Aggregate counts only (no user id, no herb id, no timestamp of any person). Paste the output; the plan's per-step "expected" column
-- is written against it. A count of a player-owned table that FALLS between two runs is an abort condition (plan section 2).
-- Columns that need a migration which is not applied yet read NULL instead of failing.
select
  (select count(*) from auth.users)                                                     as users,
  (select count(*) from public.discoveries)                                             as discoveries,
  (select count(*) from public.learned)                                                 as learned,
  (select count(*) from public.mastered)                                                as mastered,
  (select count(*) from public.research_completions)                                    as research_completions,
  (select count(*) from public.unlocked_achievements)                                   as unlocked_achievements,
  (select count(*) from public.sightings)                                               as sightings,
  (select count(*) from public.profiles)                                                as profiles,
  (select count(*) from public.scans)                                                   as scans,
  (select count(*) from public.seed_shelf)                                              as seed_shelf,
  case when to_regclass('public.leaderboard_participants') is null then null
       else ((xpath('/row/c/text()', query_to_xml('select count(*) as c from public.leaderboard_participants', false, true, '')))[1])::text::int end as leaderboard_participants,
  case when to_regclass('public.discovery_grandfathered') is null then null
       else ((xpath('/row/c/text()', query_to_xml('select count(*) as c from public.discovery_grandfathered', false, true, '')))[1])::text::int end as grandfathered,
  case when to_regclass('public.capture_receipts') is null then null
       else ((xpath('/row/c/text()', query_to_xml('select count(*) as c from public.capture_receipts', false, true, '')))[1])::text::int end as receipts,
  case when to_regclass('public.discovery_enforcement') is null then null
       else ((xpath('/row/e/text()', query_to_xml('select enforce::text as e from public.discovery_enforcement where singleton', false, true, '')))[1])::text end as enforcing,
  -- the number every step must leave alone: a stable fingerprint of WHICH (user, card) pairs exist, with no id disclosed
  (select md5(coalesce(string_agg(user_id::text || '/' || herb_id, ',' order by user_id, herb_id), '')) from public.discoveries)   as discoveries_fingerprint,
  (select md5(coalesce(string_agg(user_id::text || '/' || herb_id, ',' order by user_id, herb_id), '')) from public.learned)       as learned_fingerprint,
  (select md5(coalesce(string_agg(user_id::text || '/' || herb_id, ',' order by user_id, herb_id), '')) from public.mastered)      as mastered_fingerprint,
  (select md5(coalesce(string_agg(user_id::text || '/' || task_id, ',' order by user_id, task_id), '')) from public.research_completions) as research_fingerprint,
  (select count(*) from public.discoveries d where not exists (select 1 from public.learned l where l.user_id = d.user_id and l.herb_id = d.herb_id)) as discovered_not_learned;
