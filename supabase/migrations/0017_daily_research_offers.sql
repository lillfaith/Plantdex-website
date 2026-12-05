-- 0017_daily_research_offers.sql        *** DRAFT. NOT APPLIED ANYWHERE. TEST PROJECT FIRST. ***
--
-- WHY: `herbdex-action` used to treat a client-supplied `dailyTaskIds` array as proof a daily
-- Field Research task had been "offered". A hostile client could submit already-satisfied ids,
-- 180 resolvable ids x 25 XP = 4,500 XP (level 5, four Field Card thresholds). Each id paid once
-- by primary key, but nothing proved it was ever offered, and nothing paced it.
--
-- WHAT THIS DOES (additive; no data rewrite; no backfill; nothing existing is touched):
--   1. `research_daily_offers`: the server's own record of which dailies an account was offered.
--      Clients may READ their own rows and nothing else (no insert/update/delete policy).
--   2. `record_daily_offers()`: the only writer of offers. service_role only. The board day is the
--      SERVER's UTC day, never a caller's. The board fills once per UTC day and never above its size.
--   3. `complete_daily_research()`: the only intended payer of a daily. service_role only. Requires a
--      recorded offer, and pays at most `daily_board_size()` dailies per UTC day (the cap).
--   4. A BEFORE INSERT trigger on `research_completions` repeats both rules for EVERY role, so no
--      other writer can bypass the functions. Standing (non-daily) tasks are not affected, and
--      existing rows (legacy dailies) are never re-checked.
--
-- Concurrency: every decision runs under one per-account advisory lock (transaction scoped,
-- re-entrant within a transaction), so parallel/retried/replayed requests serialise.

-- The board size, in ONE place. `research.test.ts`-adjacent `daily-offers-schema.test.ts` pins this
-- equal to DAILY_BOARD_SIZE in src/lib/research.ts.
create or replace function public.daily_board_size()
returns integer language sql immutable set search_path = '' as $$ select 3 $$;

create or replace function public.server_board_day()
returns date language sql stable set search_path = '' as $$
  select (pg_catalog.now() at time zone 'utc')::date
$$;

create table if not exists public.research_daily_offers (
  user_id uuid not null references auth.users (id) on delete cascade,
  task_id text not null check (task_id ~ '^daily:[a-z]+:[a-z0-9-]+$'),
  board_day date not null,
  offered_at timestamptz not null default now(),
  primary key (user_id, task_id)
);
create index if not exists research_daily_offers_user_day_idx
  on public.research_daily_offers (user_id, board_day);

alter table public.research_daily_offers enable row level security;
revoke all on table public.research_daily_offers from public, anon, authenticated;
grant select on table public.research_daily_offers to authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
      and tablename = 'research_daily_offers' and policyname = 'own research offers read') then
    create policy "own research offers read" on public.research_daily_offers
      for select using (auth.uid() = user_id);
  end if;
end $$;

create or replace function public.daily_research_lock(p_user uuid)
returns void language sql set search_path = '' as $$
  select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('daily_research:' || p_user::text, 0))
$$;

-- Offers not yet paid, oldest first.
create or replace function public.open_daily_offers(p_user uuid)
returns text[] language sql stable set search_path = '' as $$
  select coalesce(pg_catalog.array_agg(o.task_id order by o.offered_at, o.task_id), array[]::text[])
    from public.research_daily_offers o
   where o.user_id = p_user
     and not exists (select 1 from public.research_completions c
                      where c.user_id = o.user_id and c.task_id = o.task_id)
$$;

create or replace function public.daily_completions_today(p_user uuid)
returns integer language sql stable set search_path = '' as $$
  select count(*)::integer from public.research_completions c
   where c.user_id = p_user and c.task_id like 'daily:%'
     and (c.completed_at at time zone 'utc')::date = public.server_board_day()
$$;

create or replace function public.record_daily_offers(p_user uuid, p_task_ids text[], p_board_size integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_day date := public.server_board_day();
  v_open integer;
  v_room integer;
begin
  perform public.daily_research_lock(p_user);
  v_open := pg_catalog.cardinality(public.open_daily_offers(p_user));
  -- Never above the server's own size, whatever the caller says.
  v_room := least(coalesce(p_board_size, 0), public.daily_board_size()) - v_open;
  if v_room > 0
     and not exists (select 1 from public.research_daily_offers o
                      where o.user_id = p_user and o.board_day = v_day) then
    insert into public.research_daily_offers (user_id, task_id, board_day)
      select p_user, t.id, v_day
        from (select distinct u.id from pg_catalog.unnest(coalesce(p_task_ids, array[]::text[])) as u(id)
               where u.id ~ '^daily:[a-z]+:[a-z0-9-]+$'
                 and not exists (select 1 from public.research_completions c
                                  where c.user_id = p_user and c.task_id = u.id)
               order by u.id limit v_room) t
      on conflict do nothing;
  end if;
  return pg_catalog.jsonb_build_object('board_day', v_day, 'open', public.open_daily_offers(p_user));
end $$;

create or replace function public.complete_daily_research(p_user uuid, p_task_id text, p_completed_at timestamptz default null)
returns text language plpgsql security definer set search_path = '' as $$
begin
  perform public.daily_research_lock(p_user);
  if exists (select 1 from public.research_completions c where c.user_id = p_user and c.task_id = p_task_id) then
    return 'already';
  end if;
  if not exists (select 1 from public.research_daily_offers o where o.user_id = p_user and o.task_id = p_task_id) then
    return 'not_offered';
  end if;
  if public.daily_completions_today(p_user) >= public.daily_board_size() then
    return 'daily_cap_reached';
  end if;
  -- p_completed_at is accepted for call compatibility and ignored: the trigger stamps the server clock.
  insert into public.research_completions (user_id, task_id) values (p_user, p_task_id)
    on conflict do nothing;
  return 'ok';
end $$;

-- Gate on every writer. Daily ids only; standing tasks and existing rows pass untouched.
create or replace function public.research_daily_gate()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.task_id not like 'daily:%' then return new; end if;
  perform public.daily_research_lock(new.user_id);
  -- A duplicate is a no-op under ON CONFLICT DO NOTHING; refusing it would be refusing nothing.
  if exists (select 1 from public.research_completions c
              where c.user_id = new.user_id and c.task_id = new.task_id) then
    return new;
  end if;
  if not exists (select 1 from public.research_daily_offers o
                  where o.user_id = new.user_id and o.task_id = new.task_id) then
    raise exception 'daily_research_not_offered' using errcode = '42501';
  end if;
  if public.daily_completions_today(new.user_id) >= public.daily_board_size() then
    raise exception 'daily_research_cap_reached' using errcode = '42501';
  end if;
  new.completed_at := pg_catalog.now();   -- server clock: a back-dated row would dodge the cap
  return new;
end $$;

drop trigger if exists research_daily_gate_trg on public.research_completions;
create trigger research_daily_gate_trg
  before insert on public.research_completions
  for each row execute function public.research_daily_gate();

revoke all on function public.record_daily_offers(uuid, text[], integer) from public, anon, authenticated;
revoke all on function public.complete_daily_research(uuid, text, timestamptz) from public, anon, authenticated;
revoke all on function public.research_daily_gate() from public, anon, authenticated;
revoke all on function public.daily_research_lock(uuid) from public, anon, authenticated;
revoke all on function public.open_daily_offers(uuid) from public, anon, authenticated;
revoke all on function public.daily_completions_today(uuid) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.record_daily_offers(uuid, text[], integer) to service_role;
    grant execute on function public.complete_daily_research(uuid, text, timestamptz) to service_role;
    grant execute on function public.open_daily_offers(uuid) to service_role;
  end if;
end $$;
