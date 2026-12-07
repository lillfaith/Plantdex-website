-- 20_shadow_daily_readonly.sql         READ-ONLY. Production SQL editor. One row per UTC day since 0016 was applied (the anchor).
-- Counts only; no account or card is named. Needs 0016 (the floor falls back to 0.15 before 0018).
--
--   sessions_opened / consumed / expired_unused   capture sessions started, spent on an identify call, or that timed out untouched
--   suspect_duplicate                             sessions whose photographs were already seen under ANOTHER account (flag only, never refused)
--   receipts_issued / claimed / expired_unclaimed receipts written by identify-plant; claimed by claim_discovery; past expires_at unclaimed
--   new_discoveries                               discoveries rows created that day (recorded_at is the SERVER clock, never the player's)
--   unreceipted_inserts                           ...of which have NO claimed receipt for that (account, card): the old client path or a direct API call
--   unreceipted_accounts                          distinct accounts behind unreceipted_inserts
--   scans / scans_below_floor                     scan rows written, and those whose leading candidate scored under the floor (no receipt was possible)
--   scan_refunds                                  quota units handed back after a SERVER-SIDE failure (provider error, timeout): the identify-error proxy
-- Claim FAILURE CODES (receipt_expired, receipt_ineligible, ...) and refused client writes are NOT stored by the database; see plan section 6.
with anchor as (
  select coalesce((select min(g.recorded_at) from public.discovery_grandfathered g where g.source = 'migration_0016'), now()) as a
), floor_ as (
  select coalesce((public.capture_config() ->> 'receipt_min_score')::numeric, 0.15) as f
), days as (
  select d::date as day
    from generate_series((select (a at time zone 'utc')::date from anchor), (now() at time zone 'utc')::date, interval '1 day') d
), s_open as (select (issued_at at time zone 'utc')::date as day, count(*) n, count(*) filter (where suspect_duplicate) dup,
                     count(*) filter (where consumed_at is null and expires_at < now()) unused
                from public.capture_sessions group by 1),
   s_used as (select (consumed_at at time zone 'utc')::date as day, count(*) n from public.capture_sessions where consumed_at is not null group by 1),
   r_iss  as (select (issued_at at time zone 'utc')::date as day, count(*) n,
                     count(*) filter (where claimed_at is null and expires_at < now()) expired from public.capture_receipts group by 1),
   r_clm  as (select (claimed_at at time zone 'utc')::date as day, count(*) n from public.capture_receipts where claimed_at is not null group by 1),
   d_new  as (select (d.recorded_at at time zone 'utc')::date as day, count(*) n,
                     count(*) filter (where not exists (select 1 from public.capture_receipts r where r.user_id = d.user_id and r.herb_id = d.herb_id and r.claimed_at is not null)) unrec,
                     count(distinct d.user_id) filter (where not exists (select 1 from public.capture_receipts r where r.user_id = d.user_id and r.herb_id = d.herb_id and r.claimed_at is not null)) unrec_accts
                from public.discoveries d where d.recorded_at >= (select a from anchor) group by 1),
   sc     as (select (created_at at time zone 'utc')::date as day, count(*) n, count(*) filter (where confidence is not null and confidence < (select f from floor_)) low
                from public.scans group by 1),
   rf     as (select (refunded_at at time zone 'utc')::date as day, count(*) n from public.scan_refunds group by 1)
select d.day,
       coalesce(so.n, 0)   as sessions_opened,
       coalesce(su.n, 0)   as sessions_consumed,
       coalesce(so.unused, 0) as sessions_expired_unused,
       coalesce(so.dup, 0) as suspect_duplicate,
       coalesce(ri.n, 0)   as receipts_issued,
       coalesce(rc.n, 0)   as receipts_claimed,
       coalesce(ri.expired, 0) as receipts_expired_unclaimed,
       coalesce(dn.n, 0)   as new_discoveries,
       coalesce(dn.unrec, 0) as unreceipted_inserts,
       coalesce(dn.unrec_accts, 0) as unreceipted_accounts,
       coalesce(sc.n, 0)   as scans,
       coalesce(sc.low, 0) as scans_below_floor,
       coalesce(rf.n, 0)   as scan_refunds
  from days d
  left join s_open so on so.day = d.day left join s_used su on su.day = d.day
  left join r_iss ri on ri.day = d.day left join r_clm rc on rc.day = d.day
  left join d_new dn on dn.day = d.day left join sc on sc.day = d.day left join rf on rf.day = d.day
 order by d.day;
