-- 0023_scan_suspicion.sql  (ADDITIVE; TEST first; never production without the owner)
--
-- WHY: integrity/v1 added an on-device check for a screen / print / card (src/lib/screen-signal.ts). This records its
-- verdict on the scan row and makes the database use it, together with every other capture-eligibility check it already
-- holds, in the discovery claim and the Card of the Day payout.
--
-- THE FLAG IS ADVISORY AND CLIENT-WRITTEN. The server receives re-encoded JPEGs and cannot recompute it; a modified
-- client can write 'none' or omit it. It therefore only ever REDUCES what a capture earns and is never relied on alone.
-- What the server enforces by itself: a server-issued single-use capture session consumed by identify-plant (provenance),
-- the receipt (issued only for an eligible candidate), the confidence floor (0018), receipt expiry, the cross-account
-- duplicate-image flag (capture_sessions.suspect_duplicate), one payout per player per UTC day, and the payout switch.
--
-- SCHEMA: one nullable column with a CHECK, written in the same INSERT as the rest of the row. NO update policy is
-- added or needed (profile-schema.test.ts still allows exactly one). Existing rows stay null (= no flag).
-- ROLLBACK: alter table public.scans drop column capture_suspicion; then re-apply 0022's claim_discovery.

alter table public.scans add column if not exists capture_suspicion text
  check (capture_suspicion is null or capture_suspicion in ('none', 'ask-another', 'identification-only'));

create or replace function public.claim_discovery(p_receipt_id text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_now timestamptz := pg_catalog.now();
  v_min numeric := (public.capture_config() ->> 'receipt_min_score')::numeric;
  r public.capture_receipts%rowtype;
  v_already boolean;
  v_held boolean;
  v_at timestamptz;
  v_day date;
  v_suspect boolean;
  v_consumed boolean;
  v_flag text;
  v_n integer := 0;
  v_coins integer := 0;
begin
  if v_user is null then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  select * into r from public.capture_receipts where id = p_receipt_id and user_id = v_user for update;
  if not found then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'receipt_unknown');
  end if;
  if r.eligibility not in ('exact', 'synonym', 'acceptedGroup', 'curatedEquivalent', 'genusCard') then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'receipt_ineligible');
  end if;
  v_already := r.claimed_at is not null;
  -- The on-device reproduced-imagery flag, when the scan row carries one (0023). Advisory and client-written,
  -- so it can only ever REDUCE what a capture earns: an identification-only scan opens no new card.
  select s2.capture_suspicion into v_flag
    from public.scans s2
   where s2.user_id = v_user and s2.identification_observation_id::text = r.observation_id
   order by s2.created_at desc limit 1;
  if not v_already and v_flag = 'identification-only' then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'receipt_ineligible');
  end if;
  if not v_already and (r.score is null or r.score < v_min) then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'receipt_ineligible');
  end if;
  if not v_already and v_now > r.expires_at then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'receipt_expired');
  end if;
  select exists (select 1 from public.discoveries d where d.user_id = v_user and d.herb_id = r.herb_id)
    into v_held;
  begin
    if not v_already then
      update public.capture_receipts set claimed_at = v_now where id = r.id and claimed_at is null;
    end if;
    if not v_held then
      insert into public.discoveries (user_id, herb_id, discovered_at)
        values (v_user, r.herb_id, v_now)
        on conflict do nothing;
    end if;
  exception when check_violation then
    return pg_catalog.jsonb_build_object('ok', false, 'code', 'collection_limit_reached');
  end;
  select d.discovered_at into v_at from public.discoveries d
   where d.user_id = v_user and d.herb_id = r.herb_id;

  -- Card of the Day. The day is the UTC day the CAPTURE was issued, not the day it was claimed. A session
  -- the duplicate check flagged never pays. Keyed (user, reason, day): once per player per day, replay a no-op.
  v_day := (r.issued_at at time zone 'utc')::date;
  select coalesce(s.suspect_duplicate, true), (s.consumed_at is not null and s.user_id = v_user)
    into v_suspect, v_consumed
    from public.capture_sessions s where s.id = r.session_id;
  if coalesce((select w.enabled from public.coin_payout_switch w where w.singleton), false)
     and coalesce(v_consumed, false) and not coalesce(v_suspect, true)
     and coalesce(v_flag, 'none') = 'none' and public.cotd_pick(v_day) = r.herb_id then
    insert into public.coin_ledger (user_id, amount, reason, ref)
      values (v_user, public.cotd_reward(), 'card_of_the_day', v_day::text)
      on conflict (user_id, reason, ref) do nothing;
    get diagnostics v_n = row_count;
    if v_n = 1 then v_coins := public.cotd_reward(); end if;
  end if;

  return pg_catalog.jsonb_build_object('ok', true,
    'status', case when v_already then 'already_claimed' when v_held then 'already_held' else 'claimed' end,
    'herb_id', r.herb_id, 'discovered_at', v_at,
    'coins_awarded', v_coins,
    'coin_balance', (select coalesce(pg_catalog.sum(l.amount), 0)::bigint from public.coin_ledger l where l.user_id = v_user));
end $$;
revoke all on function public.claim_discovery(text) from public, anon;
grant execute on function public.claim_discovery(text) to authenticated;
