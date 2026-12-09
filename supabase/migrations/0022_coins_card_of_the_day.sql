-- 0022_coins_card_of_the_day.sql  (ADDITIVE; TEST project first; never production without the owner)
--
-- WHY: Plantdex gets a second, SEPARATE currency (Coins) and a daily featured card. Coins have no
-- real-world value, are not XP, and change no level, Field Card, achievement or leaderboard figure.
--
-- WHAT:
--   1. public.coin_ledger          append-only; one row per award; the balance is DERIVED (a sum),
--                                   never stored. Clients can READ their own rows and nothing else:
--                                   no insert / update / delete privilege or policy exists for any client role.
--   2. unique (user_id, reason, ref) is the idempotency key: a replay inserts nothing.
--   3. public.card_of_the_day_picks write-once snapshot of each UTC day's pick, so the pick can never
--                                   change under players mid-day if the eligible set changes.
--   4. public.card_of_the_day(day)  the shared daily pick, deterministic from the UTC date and the
--                                   eligible catalogue (public.eligible_cards, Field Cards excluded).
--   5. public.coin_balance()        the caller's derived balance.
--   5b. public.coin_payout_switch  server-side switch, OFF. While off, nothing is ever awarded.
--   6. public.claim_discovery()     (0018's body, unchanged in every existing outcome) additionally awards
--                                   +50 coins when the claimed receipt is an in-app camera capture of the day's
--                                   card, taken on that UTC day, from a session NOT flagged suspect_duplicate.
--                                   A receipt only exists for an eligible in-app capture; imports never have one.
-- Rollback: docs/release/engage/coins-cotd.md. Re-runnable.

-- ─── 1. Ledger ───────────────────────────────────────────────────────────────
create table if not exists public.coin_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  amount integer not null check (amount <> 0 and amount between -100000 and 100000),
  reason text not null check (reason in ('card_of_the_day')),
  ref text not null check (pg_catalog.length(ref) between 1 and 80),
  created_at timestamptz not null default now(),
  constraint coin_ledger_idempotent unique (user_id, reason, ref)
);
create index if not exists coin_ledger_user_idx on public.coin_ledger (user_id, created_at desc);
alter table public.coin_ledger enable row level security;
revoke all on table public.coin_ledger from public, anon, authenticated;
grant select on table public.coin_ledger to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
      and tablename = 'coin_ledger' and policyname = 'own coins read') then
    create policy "own coins read" on public.coin_ledger
      for select using (auth.uid() = user_id);
  end if;
end $$;
-- Deliberately NO insert, update or delete policy. Only SECURITY DEFINER functions below write.

-- ─── 1b. The payout switch. DEFAULTS OFF; this migration never turns it on. ───────────────────────────
-- Owner decision 2026-12-09: coins do not pay until discovery integrity (screen / print / card signal)
-- is integrated and the owner says so. One row, no client privilege, changed only by the service role.
create table if not exists public.coin_payout_switch (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  changed_at timestamptz not null default now()
);
insert into public.coin_payout_switch (singleton, enabled) values (true, false) on conflict do nothing;
alter table public.coin_payout_switch enable row level security;
revoke all on table public.coin_payout_switch from public, anon, authenticated;

create or replace function public.set_coin_payouts(p_on boolean)
returns void language sql security definer set search_path = '' as $$
  update public.coin_payout_switch set enabled = p_on, changed_at = pg_catalog.now() where singleton
$$;
revoke all on function public.set_coin_payouts(boolean) from public, anon, authenticated;
grant execute on function public.set_coin_payouts(boolean) to service_role;

-- ─── 2. Daily pick snapshots ─────────────────────────────────────────────────
create table if not exists public.card_of_the_day_picks (
  day date primary key,
  herb_id text not null check (public.is_catalogue_herb(herb_id)),
  picked_at timestamptz not null default now()
);
alter table public.card_of_the_day_picks enable row level security;
revoke all on table public.card_of_the_day_picks from public, anon, authenticated;

create or replace function public.cotd_reward()
returns integer language sql immutable set search_path = '' as $$ select 50 $$;

-- Internal: the pick for a day. Returns the stored snapshot; creates it only for a day that is not in the future.
create or replace function public.cotd_pick(p_day date)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_herb text;
  v_n integer;
begin
  select herb_id into v_herb from public.card_of_the_day_picks where day = p_day;
  if found then return v_herb; end if;
  if p_day > (pg_catalog.now() at time zone 'utc')::date then return null; end if;
  select pg_catalog.count(*) into v_n from public.eligible_cards where collection_id <> 'field-cards';
  if v_n = 0 then return null; end if;
  -- md5 of the date text: stable across Postgres versions (hashtext is not promised to be).
  select e.card_id into v_herb
    from (select card_id, pg_catalog.row_number() over (order by card_id) - 1 as rn
            from public.eligible_cards where collection_id <> 'field-cards') e
   where e.rn = (('x' || pg_catalog.substr(pg_catalog.md5(p_day::text), 1, 7))::bit(28)::integer) % v_n;
  insert into public.card_of_the_day_picks (day, herb_id) values (p_day, v_herb) on conflict (day) do nothing;
  select herb_id into v_herb from public.card_of_the_day_picks where day = p_day;
  return v_herb;
end $$;
revoke all on function public.cotd_pick(date) from public, anon, authenticated;

-- ─── 3. Public RPCs ──────────────────────────────────────────────────────────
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
    'completed', v_done,
    'resets_at', ((v_day + 1)::timestamp at time zone 'utc'),
    'payouts_enabled', coalesce((select w.enabled from public.coin_payout_switch w where w.singleton), false));
end $$;
revoke all on function public.card_of_the_day(date) from public;
grant execute on function public.card_of_the_day(date) to anon, authenticated;

create or replace function public.coin_balance()
returns bigint language sql stable security invoker set search_path = '' as $$
  select coalesce(pg_catalog.sum(amount), 0)::bigint from public.coin_ledger where user_id = auth.uid()
$$;
revoke all on function public.coin_balance() from public, anon;
grant execute on function public.coin_balance() to authenticated;

-- ─── 4. claim_discovery: 0018's body, plus the Card of the Day award ─────────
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
  select coalesce(s.suspect_duplicate, true) into v_suspect
    from public.capture_sessions s where s.id = r.session_id;
  if coalesce((select w.enabled from public.coin_payout_switch w where w.singleton), false)
     and not coalesce(v_suspect, true) and public.cotd_pick(v_day) = r.herb_id then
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
