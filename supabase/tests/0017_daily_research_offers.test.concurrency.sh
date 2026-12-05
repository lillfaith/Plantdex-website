#!/usr/bin/env bash
# Sourced by scripts/test_migration.sh after the SQL suite. Expects PORT and DB; genuinely parallel sessions.
P() { psql -h /tmp -p "$PORT" -U postgres -d "$DB" -tA "$@"; }
fail() { echo "FAIL  $1"; exit 1; }
echo "── 0017 concurrency ──"

# 1. Eight parallel record_daily_offers calls with different ids: at most 3 offers exist.
A=$(P -c "select t_user();" | tr -d ' ')
for i in 1 2 3 4 5 6 7 8; do
  ( P -c "begin; select pg_sleep(0.2);
          select public.record_daily_offers('$A', array['daily:find:r$i-a','daily:find:r$i-b','daily:find:r$i-c'], 3);
          select pg_sleep(0.3); commit;" >/dev/null 2>&1 ) &
done
wait
N=$(P -c "select count(*) from public.research_daily_offers where user_id='$A'" | tr -d ' ')
[ "$N" = "3" ] && echo "PASS  8 parallel offer calls leave exactly 3 offers" || fail "parallel offers left $N, expected 3"

# 2. Six parallel claims of ONE offer: exactly one row.
B=$(P -c "select t_user();" | tr -d ' ')
P -c "select public.record_daily_offers('$B', array['daily:find:one'], 3)" >/dev/null
for i in 1 2 3 4 5 6; do
  ( P -c "begin; select pg_sleep(0.2); select public.complete_daily_research('$B','daily:find:one');
          select pg_sleep(0.3); commit;" >/dev/null 2>&1 ) &
done
wait
N=$(P -c "select count(*) from public.research_completions where user_id='$B'" | tr -d ' ')
[ "$N" = "1" ] && echo "PASS  6 parallel claims of one offer pay exactly once" || fail "parallel claims wrote $N rows"

# 3. Five offers exist (inserted directly), five parallel claims: the cap holds at 3.
C=$(P -c "select t_user();" | tr -d ' ')
P -c "insert into public.research_daily_offers (user_id, task_id, board_day)
      select '$C', 'daily:find:c'||i, current_date from generate_series(1,5) i" >/dev/null
for i in 1 2 3 4 5; do
  ( P -c "begin; select pg_sleep(0.2); select public.complete_daily_research('$C','daily:find:c$i');
          select pg_sleep(0.3); commit;" >/dev/null 2>&1 ) &
done
wait
N=$(P -c "select count(*) from public.research_completions where user_id='$C'" | tr -d ' ')
[ "$N" = "3" ] && echo "PASS  5 parallel claims against 5 offers pay exactly 3 (the cap)" || fail "cap race wrote $N rows, expected 3"

# 4. Same race through the TRIGGER path (direct inserts, no function).
D=$(P -c "select t_user();" | tr -d ' ')
P -c "insert into public.research_daily_offers (user_id, task_id, board_day)
      select '$D', 'daily:find:d'||i, current_date from generate_series(1,5) i" >/dev/null
for i in 1 2 3 4 5; do
  ( P -c "begin; select pg_sleep(0.2); insert into public.research_completions (user_id, task_id) values ('$D','daily:find:d$i');
          select pg_sleep(0.3); commit;" >/dev/null 2>&1 ) &
done
wait
N=$(P -c "select count(*) from public.research_completions where user_id='$D'" | tr -d ' ')
[ "$N" = "3" ] && echo "PASS  trigger path under parallel direct inserts also stops at 3" || fail "trigger race wrote $N rows, expected 3"
