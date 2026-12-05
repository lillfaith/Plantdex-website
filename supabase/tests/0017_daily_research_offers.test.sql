-- Migration 0017: server-authoritative daily research offers and the per-day payout cap.
-- Run: bash scripts/test_migration.sh supabase/migrations/0017_daily_research_offers.sql \
--        supabase/tests/0017_daily_research_offers.test.sql
-- Parallel-session tests live in 0017_daily_research_offers.test.concurrency.sh (run by the runner).
\set ON_ERROR_STOP on

create or replace function t_raises(stmt text, label text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then perform t_pass(label); return; end;
  raise exception 'FAIL  % (statement succeeded)', label;
end $$;

create or replace function d(i int) returns text language sql as $$ select 'daily:find:herb-' || i $$;

-- A. board size, offers, idempotence
do $$
declare a uuid := t_user(); r jsonb;
begin
  perform t_assert_count(public.daily_board_size(), 3, 'board size is 3');
  r := public.record_daily_offers(a, array[d(1),d(2),d(3),d(4),d(5)], 8);
  perform t_assert_count(jsonb_array_length(r->'open'), 3, 'at most board size offered, whatever size the caller claims');
  r := public.record_daily_offers(a, array[d(6),d(7)], 3);
  perform t_assert_count((select count(*) from public.research_daily_offers where user_id = a), 3, 'second call the same day is a no-op');
  perform t_assert_eq((r->>'board_day')::date, (now() at time zone 'utc')::date, 'board day is the server UTC day');
  perform t_raises(format($q$insert into public.research_daily_offers (user_id, task_id, board_day) values (%L, 'weird', current_date)$q$, a), 'bad task id shape refused by CHECK');
end $$;

-- B. unoffered refused (function AND trigger), standing tasks unaffected
do $$
declare a uuid := t_user();
begin
  perform t_assert_eq(public.complete_daily_research(a, d(1), now()), 'not_offered', 'function refuses an unoffered id');
  perform t_raises(format($q$insert into public.research_completions (user_id, task_id) values (%L, %L)$q$, a, d(1)), 'trigger refuses an unoffered id, even for the table owner');
  insert into public.research_completions (user_id, task_id) values (a, 'backyard-collection');
  perform t_assert_count((select count(*) from public.research_completions where user_id = a), 1, 'standing task insert is unaffected');
end $$;

-- C. cap after board_size completions; replay; stamped server clock
do $$
declare a uuid := t_user();
begin
  perform public.record_daily_offers(a, array[d(1),d(2),d(3)], 3);
  perform t_assert_eq(public.complete_daily_research(a, d(1), now() - interval '9 days'), 'ok', 'offered id pays');
  perform t_assert_eq(public.complete_daily_research(a, d(1), now()), 'already', 'replay is idempotent');
  perform t_assert_eq((select completed_at::date from public.research_completions where user_id=a and task_id=d(1)), current_date, 'back-dated completed_at is overwritten by the server clock');
  perform public.complete_daily_research(a, d(2));
  perform public.complete_daily_research(a, d(3));
  perform t_assert_count(public.daily_completions_today(a), 3, 'three paid');
  -- Direct extra offers (superuser, as a stand-in for any other writer) cannot be paid past the cap.
  insert into public.research_daily_offers (user_id, task_id, board_day) values (a, d(4), current_date);
  perform t_assert_eq(public.complete_daily_research(a, d(4)), 'daily_cap_reached', 'cap reached after board-size completions');
  perform t_raises(format($q$insert into public.research_completions (user_id, task_id) values (%L, %L)$q$, a, d(4)), 'trigger enforces the cap too');
  perform t_assert_eq(public.record_daily_offers(a, array[d(9)], 3)->'open', to_jsonb(array[d(4)]), 'open list = unpaid offers');
  insert into public.research_completions (user_id, task_id) values (a, d(1)) on conflict do nothing;
  perform t_pass('duplicate with ON CONFLICT DO NOTHING is not refused at the cap');
end $$;

-- D. cross-account
do $$
declare a uuid := t_user(); b uuid := t_user();
begin
  perform public.record_daily_offers(a, array[d(1)], 3);
  perform t_assert_eq(public.complete_daily_research(b, d(1)), 'not_offered', 'B cannot claim A''s offer');
  perform t_assert_count((select count(*) from public.research_completions where user_id = b), 0, 'nothing written for B');
  perform t_assert_eq(public.complete_daily_research(a, d(1)), 'ok', 'A can');
end $$;

-- E. legacy rows survive, and a refill happens on a new day with room
do $$
declare a uuid := t_user();
begin
  alter table public.research_completions disable trigger research_daily_gate_trg;
  insert into public.research_completions (user_id, task_id, completed_at) values (a, d(7), now() - interval '40 days');
  alter table public.research_completions enable trigger research_daily_gate_trg;
  perform t_assert_count(public.daily_completions_today(a), 0, 'legacy completion is not counted today');
  insert into public.research_completions (user_id, task_id) values (a, d(7)) on conflict do nothing;
  perform t_pass('legacy id re-insert is a quiet no-op');
  -- yesterday's board, nothing paid: today no refill because open >= size
  insert into public.research_daily_offers (user_id, task_id, board_day)
    select a, d(i), current_date - 1 from generate_series(10, 12) i;
  perform t_assert_count(jsonb_array_length(public.record_daily_offers(a, array[d(20)], 3)->'open'), 3, 'full carried-over board is not topped up');
  perform t_assert_count((select count(*) from public.research_daily_offers where user_id = a), 3, 'no extra offer created');
  -- pay one of yesterday's: today room = 1, nothing offered today yet -> one refill
  perform public.complete_daily_research(a, d(10));
  perform public.record_daily_offers(a, array[d(20), d(21)], 3);
  perform t_assert_count((select count(*) from public.research_daily_offers where user_id = a and board_day = current_date), 1, 'refills exactly the free slot');
end $$;

-- F. client roles
do $$
declare a uuid := t_user(); b uuid := t_user();
begin
  perform public.record_daily_offers(a, array[d(1)], 3);
  insert into public.research_completions (user_id, task_id) values (b, 'backyard-collection');
  perform set_config('request.jwt.claim.sub', a::text, false);
  set role authenticated;
  perform t_assert_count((select count(*) from public.research_daily_offers), 1, 'client reads its own offer');
  perform set_config('request.jwt.claim.sub', b::text, false);
  perform t_assert_count((select count(*) from public.research_daily_offers), 0, 'and not another account''s');
  perform t_raises(format($q$insert into public.research_daily_offers (user_id, task_id, board_day) values (%L, %L, current_date)$q$, b, d(5)), 'client cannot insert offers');
  perform t_raises($q$update public.research_daily_offers set board_day = current_date$q$, 'client cannot update offers');
  perform t_raises($q$delete from public.research_daily_offers$q$, 'client cannot delete offers');
  perform t_raises(format($q$insert into public.research_completions (user_id, task_id) values (%L, %L)$q$, b, d(5)), 'client cannot insert completions');
  perform t_raises(format($q$select public.record_daily_offers(%L, array[%L], 3)$q$, b, d(5)), 'client cannot call record_daily_offers');
  perform t_raises(format($q$select public.complete_daily_research(%L, %L)$q$, b, d(5)), 'client cannot call complete_daily_research');
  reset role;
  set role anon;
  perform t_raises(format($q$select public.record_daily_offers(%L, array[%L], 3)$q$, b, d(5)), 'anon cannot call record_daily_offers');
  reset role;
  set role service_role;
  perform t_assert_eq(public.complete_daily_research(a, d(1)), 'ok', 'service role can');
  reset role;
end $$;
