-- 30_enforcement_readiness_readonly.sql   READ-ONLY. Production SQL editor. One table: check -> value -> threshold -> verdict.
-- Verdicts: PASS | FAIL | NOT YET (sample too small / window too short; not a failure, keep observing) | INFO (a number for the owner's judgement, never gating).
-- The LAST row is the overall answer: READY only if every GATE row is PASS. READY is a precondition for the owner deciding, never the decision:
-- switching enforcement ON stays an owner action (plan section 2, step 10).
-- Counts only. No account, card, photograph or timestamp of a person is printed.
--
-- G6 is only meaningful if 0018 was applied BEFORE identify-plant was redeployed (the plan's order guarantees no receipt exists without a score).
-- THRESHOLDS ARE EDITED HERE and nowhere else; the plan quotes these defaults. min_days / min_claims / min_accounts are floors, not goals:
-- with a player base this small (35 discoveries on the day of the audit) they are a smoke test for breakage, not a statistical proof (plan section 6).
with params as (
  select 7::int       as min_days,            -- observation window, calendar days since 0016 was applied
         20::int      as min_claims,          -- claimed receipts (completed capture -> claim round trips)
         3::int       as min_accounts,        -- distinct accounts that completed at least one claim
         20::int      as min_sessions,        -- consumed capture sessions (identify calls that took the capture path)
         72::int      as quiet_hours,         -- window for "new-client accounts wrote around the flow"
         20::int      as min_scans_for_rate,  -- below this the refund rate is NOT YET, not PASS
         0.05::numeric as max_refund_rate,    -- scan_refunds / scans: server-side failures after the quota was spent
         0.50::numeric as max_unused_session_rate -- INFO only
), anchor as (
  select coalesce((select min(g.recorded_at) from public.discovery_grandfathered g where g.source = 'migration_0016'), now()) as a
), enf as (
  select coalesce((select e.enforce from public.discovery_enforcement e where e.singleton), false) as on_
), has_score as (
  select exists (select 1 from information_schema.columns where table_schema='public' and table_name='capture_receipts' and column_name='score') as yes
), m as (
  select
    extract(epoch from (now() - (select a from anchor))) / 86400.0                                             as days_elapsed,
    (select count(*) from public.capture_receipts where claimed_at is not null and claimed_at >= (select a from anchor)) as claims,
    (select count(distinct user_id) from public.capture_receipts where claimed_at is not null and claimed_at >= (select a from anchor)) as claim_accounts,
    (select count(*) from public.capture_sessions where consumed_at is not null and issued_at >= (select a from anchor)) as sessions_used,
    (select count(*) from public.capture_sessions where issued_at >= (select a from anchor))                    as sessions_opened,
    (select count(*) from public.capture_sessions where consumed_at is null and expires_at < now() and issued_at >= (select a from anchor)) as sessions_unused,
    -- unreceipted inserts by accounts that HAVE completed a claim = the new client's own users writing around the flow. Must be 0.
    (select count(*) from public.discoveries d
      where d.recorded_at >= now() - make_interval(hours => (select quiet_hours from params))
        and d.recorded_at >= (select a from anchor)
        and not exists (select 1 from public.capture_receipts r where r.user_id = d.user_id and r.herb_id = d.herb_id and r.claimed_at is not null)
        and exists (select 1 from public.capture_receipts r2 where r2.user_id = d.user_id and r2.claimed_at is not null))                                    as new_client_unreceipted,
    -- everything unreceipted in 7 days, with the accounts behind it: old cached clients and direct API calls. Owner judgement.
    (select count(*) from public.discoveries d
      where d.recorded_at >= greatest(now() - interval '7 days', (select a from anchor))
        and not exists (select 1 from public.capture_receipts r where r.user_id = d.user_id and r.herb_id = d.herb_id and r.claimed_at is not null))       as unreceipted_7d,
    (select count(distinct d.user_id) from public.discoveries d
      where d.recorded_at >= greatest(now() - interval '7 days', (select a from anchor))
        and not exists (select 1 from public.capture_receipts r where r.user_id = d.user_id and r.herb_id = d.herb_id and r.claimed_at is not null))       as unreceipted_accounts_7d,
    (select count(*) from public.capture_receipts where claimed_at is not null and (claimed_at < issued_at or claimed_at > expires_at))                       as claim_time_violations,
    (select count(*) from public.capture_receipts r where r.claimed_at is not null
        and not exists (select 1 from public.discoveries d where d.user_id = r.user_id and d.herb_id = r.herb_id))                                           as claimed_without_discovery,
    case when (select yes from has_score)
         then ((xpath('/row/c/text()', query_to_xml('select count(*) as c from public.capture_receipts where (score is null or score < (public.capture_config() ->> ''receipt_min_score'')::numeric)', false, true, '')))[1])::text::int
    end as below_floor_receipts,
    (select count(*) from public.scan_refunds where refunded_at >= now() - interval '7 days')                    as refunds_7d,
    (select count(*) from public.scans where created_at >= now() - interval '7 days')                            as scans_7d
), gates(ord, id, what, val, threshold, verdict) as (
  select 1, 'G1', 'window: calendar days since 0016 was applied', round(m.days_elapsed::numeric, 1)::text, '>= ' || p.min_days,
         case when m.days_elapsed >= p.min_days then 'PASS' else 'NOT YET' end from m, params p
  union all select 2, 'G2', 'claimed receipts since 0016', m.claims::text, '>= ' || p.min_claims,
         case when m.claims >= p.min_claims then 'PASS' else 'NOT YET' end from m, params p
  union all select 3, 'G3', 'distinct accounts that completed a claim', m.claim_accounts::text, '>= ' || p.min_accounts,
         case when m.claim_accounts >= p.min_accounts then 'PASS' else 'NOT YET' end from m, params p
  union all select 4, 'G4', 'capture sessions consumed (identify calls on the capture path)', m.sessions_used::text, '>= ' || p.min_sessions,
         case when m.sessions_used >= p.min_sessions then 'PASS' else 'NOT YET' end from m, params p
  union all select 5, 'G5', 'unreceipted inserts, last ' || p.quiet_hours || 'h, by accounts that HAVE claimed a receipt (new client writing around the flow)', m.new_client_unreceipted::text, '= 0',
         case when m.new_client_unreceipted = 0 then 'PASS' else 'FAIL' end from m, params p
  union all select 6, 'G6', 'receipts issued with no score or below the floor (0018 must make this impossible)',
         coalesce(m.below_floor_receipts::text, 'n/a (0018 absent)'), '= 0',
         case when m.below_floor_receipts is null then 'FAIL' when m.below_floor_receipts = 0 then 'PASS' else 'FAIL' end from m
  union all select 7, 'G7', 'receipts claimed before issue or after expiry', m.claim_time_violations::text, '= 0',
         case when m.claim_time_violations = 0 then 'PASS' else 'FAIL' end from m
  union all select 8, 'G8', 'server-side failure rate, last 7d: scan_refunds / scans', 
         case when m.scans_7d = 0 then 'no scans' else round(m.refunds_7d::numeric / m.scans_7d, 3)::text end, '<= ' || p.max_refund_rate || ' (needs >= ' || p.min_scans_for_rate || ' scans)',
         case when m.scans_7d < p.min_scans_for_rate then 'NOT YET'
              when m.refunds_7d::numeric / m.scans_7d <= p.max_refund_rate then 'PASS' else 'FAIL' end from m, params p
  union all select 9, 'G9', 'precondition: the switch is still OFF', (select on_::text from enf), '= false',
         case when (select on_ from enf) then 'FAIL' else 'PASS' end
  union all select 20, 'I1', 'INFO unreceipted inserts, last 7d (old cached clients / direct API calls; enforcement will refuse these)', m.unreceipted_7d::text, 'owner judgement', 'INFO' from m
  union all select 21, 'I2', 'INFO distinct accounts behind I1', m.unreceipted_accounts_7d::text, 'owner judgement: warn them first if > 0', 'INFO' from m
  union all select 22, 'I3', 'INFO capture sessions opened / consumed / expired unused', m.sessions_opened || ' / ' || m.sessions_used || ' / ' || m.sessions_unused,
         'unused share <= ' || p.max_unused_session_rate, 'INFO' from m, params p
  union all select 23, 'I4', 'INFO claimed receipts whose discovery row no longer exists (a player may delete their own discovery)', m.claimed_without_discovery::text, 'explain each', 'INFO' from m
)
select id, what, val as value, threshold, verdict from gates
union all
select 'READY?', 'every gate G1..G9 is PASS',
       (select count(*) filter (where verdict = 'PASS') || ' PASS / ' || count(*) filter (where verdict = 'NOT YET') || ' NOT YET / ' || count(*) filter (where verdict = 'FAIL') || ' FAIL' from gates where id like 'G%'),
       'all PASS',
       case when (select count(*) from gates where id like 'G%' and verdict <> 'PASS') = 0 then 'READY (owner decides)'
            when (select count(*) from gates where id like 'G%' and verdict = 'FAIL') > 0 then 'NOT READY: a gate FAILED'
            else 'NOT READY: keep observing' end
order by 1;
