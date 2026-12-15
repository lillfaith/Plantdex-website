-- 0028_cotd_xp.sql  (ADDITIVE; TEST project first; never production without the owner)
--
-- WHY: earning the Card of the Day now pays 200 XP as well as the 50 coins. XP is DERIVED, never stored, so the award is a write-once
-- completion row the client already sums: public.research_completions, task_id 'cotd:<UTC day>'. The client's progression code prices
-- that id prefix at 200 XP (src/lib/progression.ts COTD_XP). A Card of the Day is not a Field Research task and has no registry entry.
--
-- WHO WRITES IT: only claim_discovery, in the same step and under the same conditions as the coin award (payout switch ON, a consumed
-- server-issued capture session, not flagged duplicate, no screen/print flag, the day's card). research_completions has no client insert
-- policy (0013), so a player cannot write one; (user_id, task_id) is the primary key, so a replay is a no-op.
--
-- WHAT: (1) cotd_xp() = 200. (2) card_of_the_day() also returns xp_reward. (3) claim_discovery() = 0023's body, plus the completion row
-- and xp_awarded in its answer. Nothing else in claim_discovery changes. Re-runnable.
-- ROLLBACK: re-apply 0023's claim_discovery and 0022's card_of_the_day, and drop function public.cotd_xp(). Existing 'cotd:' rows are
-- harmless to leave (the client stops pricing them once progression.ts is reverted) or delete with the service role.

create or replace function public.cotd_xp()
returns integer language sql immutable set search_path = '' as $$ select 200 $$;

create or replace function public.card_of_the_day(p_day date default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_today date := (pg_catalog.now() at time zone 'utc')::date;
  v_day date := coalesce(p_day, v_today);
  v_herb text;
  v_done boolean := false;
begin
  v_herb := public.cotd_pick(v_day);
  if v_herb is null then
    return pg_catalog.jsonb_build_object('day', v_day, 'herb_id', null);
  end if;
  if auth.uid() is not null then
    select exists (select 1 from public.coin_ledger l
                    where l.user_id = auth.uid() and l.reason = 'card_of_the_day' and l.ref = v_day::text)
      into v_done;
  end if;
  return pg_catalog.jsonb_build_object(
    'day', v_day,
    'herb_id', v_herb,
    'reward', public.cotd_reward(),
    'xp_reward', public.cotd_xp(),
    'completed', v_done,
    'resets_at', ((v_day + 1)::timestamp at time zone 'utc'),
    'payouts_enabled', coalesce((select w.enabled from public.coin_payout_switch w where w.singleton), false));
end $$;
revoke all on function public.card_of_the_day(date) from public, anon;
grant execute on function public.card_of_the_day(date) to authenticated;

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
  v_xp integer := 0;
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

  -- Card of the Day: coins AND XP, once per player per UTC day (the day the capture was issued), under the unchanged conditions.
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
    if v_n = 1 then
      v_coins := public.cotd_reward();
      insert into public.research_completions (user_id, task_id, completed_at)
        values (v_user, 'cotd:' || v_day::text, v_now)
        on conflict (user_id, task_id) do nothing;
      v_xp := public.cotd_xp();
    end if;
  end if;

  return pg_catalog.jsonb_build_object('ok', true,
    'status', case when v_already then 'already_claimed' when v_held then 'already_held' else 'claimed' end,
    'herb_id', r.herb_id, 'discovered_at', v_at,
    'coins_awarded', v_coins,
    'xp_awarded', v_xp,
    'coin_balance', (select coalesce(pg_catalog.sum(l.amount), 0)::bigint from public.coin_ledger l where l.user_id = v_user));
end $$;
revoke all on function public.claim_discovery(text) from public, anon;
grant execute on function public.claim_discovery(text) to authenticated;
