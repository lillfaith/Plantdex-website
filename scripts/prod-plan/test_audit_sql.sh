#!/usr/bin/env bash
# LOCAL ONLY. Runs docs/release/sql/prod/00_migration_audit_readonly.sql against throwaway Postgres in four states and checks the verdicts.
set -euo pipefail
cd "$(dirname "$0")/../.."
PORT="${PGTESTPORT:-5438}"; DATA="/tmp/plantdex-audit-$$"
PGBIN="$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)"; export PATH="$PGBIN:$PATH"
AS=""; if [ "$(id -u)" = 0 ]; then id postgres >/dev/null 2>&1 || useradd -r postgres; AS=postgres; fi
run() { if [ -n "$AS" ]; then su "$AS" -s /bin/bash -c "PATH=$PATH $1"; else bash -c "$1"; fi; }
cleanup() { run "pg_ctl -D $DATA -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT
rm -rf "$DATA"; mkdir -p "$DATA"; [ -n "$AS" ] && chown "$AS" "$DATA"; chmod 700 "$DATA"
run "initdb -D $DATA -A trust -U postgres" >/dev/null
run "pg_ctl -D $DATA -o '-p $PORT -k /tmp -c fsync=off' -l $DATA/log start" >/dev/null
for _ in $(seq 1 30); do psql -h /tmp -p "$PORT" -U postgres -tAc 'select 1' >/dev/null 2>&1 && break; sleep 0.5; done
fail=0
newdb() { psql -h /tmp -p "$PORT" -U postgres -q -c "drop database if exists $1" -c "create database $1"; P=(psql -h /tmp -p "$PORT" -U postgres -d "$1" -q -v ON_ERROR_STOP=1); "${P[@]}" -f docs/discoveries/sql/local-supabase-stub.sql >/dev/null; }
mig() { "${P[@]}" -f "supabase/migrations/$1_"*.sql >/dev/null 2>&1 || { echo "migration $1 failed"; exit 1; }; }
audit() { PGOPTIONS="-c default_transaction_read_only=on" "${P[@]}" -At -F '|' -f docs/release/sql/prod/00_migration_audit_readonly.sql; }
expect() { # $1 label, $2 output, then "item|status" pairs
  local out="$2" lab="$1"; shift 2
  for pair in "$@"; do
    if echo "$out" | grep -qF "|${pair%%|*}|${pair##*|}|"; then :; else echo "FAIL  [$lab] expected '${pair%%|*}' = ${pair##*|}"; fail=1; fi
  done; echo "ok    [$lab] ${#} verdicts as expected"
}
newdb a; for m in 0001 0002 0003 0004 0005 0006 0007 0008 0009; do mig $m; done
OUT=$(audit); echo "--- state A: production as documented (0001-0009 only), ledger absent ---"; echo "$OUT" | cut -c1-150
expect A "$OUT" "migration 0001|PRESENT" "migration 0009|PRESENT" "migration 0010|ABSENT" "migration 0011|ABSENT" "migration 0013|ABSENT" "migration 0014|ABSENT" "migration 0015|ABSENT" "migration 0016|ABSENT" "migration 0019|ABSENT" "discovery enforcement switch (public.discovery_enforcement.enforce)|n/a (0016 absent)" "ledger supabase_migrations.schema_migrations|ABSENT"
V=$(PGOPTIONS="-c default_transaction_read_only=on" "${P[@]}" -At -F '|' -f docs/release/sql/prod/40_step_verify_readonly.sql | grep '|WRONG|' | grep -v 'discoveries count has not fallen' || true)
if [ -n "$V" ]; then echo "FAIL  [A] 40_step_verify says WRONG on a pre-0016 project:"; echo "$V"; fail=1; else echo "ok    [A] 40_step_verify has no WRONG on a project with only 0001-0009"; fi
newdb b; for m in 0001 0002 0003 0004 0005 0006 0007 0008 0009 0011 0013; do mig $m; done
OUT=$(audit); expect B "$OUT" "migration 0011|PRESENT" "migration 0013|PRESENT" "migration 0010|ABSENT" "migration 0012|ABSENT" "migration 0016|ABSENT" "migration 0019|ABSENT"
newdb c; for m in 0001 0002 0003 0004 0005 0006 0007 0008 0009 0011 0013 0014 0016 0017 0018 0019; do mig $m; done
"${P[@]}" -c "create schema supabase_migrations; create table supabase_migrations.schema_migrations (version text primary key, name text); insert into supabase_migrations.schema_migrations values ('20260101000000','accounts'),('20260102000000','scans')"
OUT=$(audit); echo "--- state C: everything applied, ledger present ---"; echo "$OUT" | grep -E "ledger|enforcement|0016|0018|0019" | cut -c1-160
expect C "$OUT" "migration 0014|PRESENT" "migration 0016|PRESENT" "migration 0017|PRESENT" "migration 0018|PRESENT" "migration 0019|PRESENT" "ledger supabase_migrations.schema_migrations|PRESENT" "discovery enforcement switch (public.discovery_enforcement.enforce)|false"
newdb d; for m in 0001 0002 0003 0004 0005 0006 0007 0008 0009 0011 0013 0016; do mig $m; done
"${P[@]}" -c "drop function public.release_capture_session(uuid,uuid)"
OUT=$(audit); echo "--- state D: 0016 applied then one function dropped; 0018/0019 not applied ---"; echo "$OUT" | grep -E "0016|0018|0019" | cut -c1-200
expect D "$OUT" "migration 0016|PARTIAL" "migration 0018|ABSENT" "migration 0019|ABSENT"
newdb e; for m in 0001 0002 0003 0004 0005 0006 0007 0008 0009 0011 0013 0016 0018; do mig $m; done
OUT=$(audit); expect E "$OUT" "migration 0018|PRESENT" "migration 0019|ABSENT" "migration 0017|ABSENT"
[ $fail = 0 ] && echo "AUDIT SQL: all states judged as expected" || { echo "AUDIT SQL: FAILURES"; exit 1; }
