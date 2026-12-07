#!/usr/bin/env bash
# Local-only: throwaway PG, stub + migrations 0001..0018 in order, then the 0018 test (applied twice). Never remote.
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${PGTESTPORT:-5434}"; DATA="/tmp/plantdex-pg18-$$"; DB=t18
PGBIN="$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)"; export PATH="$PGBIN:$PATH"
AS=""; if [ "$(id -u)" = 0 ]; then id postgres >/dev/null 2>&1 || useradd -r postgres; AS=postgres; fi
run() { if [ -n "$AS" ]; then su "$AS" -s /bin/bash -c "PATH=$PATH $1"; else bash -c "$1"; fi; }
cleanup() { run "pg_ctl -D $DATA -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$DATA"; }
trap cleanup EXIT
rm -rf "$DATA"; mkdir -p "$DATA"; [ -n "$AS" ] && chown "$AS" "$DATA"; chmod 700 "$DATA"
run "initdb -D $DATA -A trust -U postgres" >/dev/null
run "pg_ctl -D $DATA -o '-p $PORT -k /tmp -c fsync=off' -l $DATA/log start" >/dev/null
for _ in $(seq 1 20); do psql -h /tmp -p "$PORT" -U postgres -tAc 'select 1' >/dev/null 2>&1 && break; sleep 0.5; done
P=(psql -h /tmp -p "$PORT" -U postgres -q -v ON_ERROR_STOP=1)
"${P[@]}" -c "create database $DB"; P+=(-d "$DB")
"${P[@]}" -f docs/discoveries/sql/local-supabase-stub.sql >/dev/null
for f in supabase/migrations/*.sql; do "${P[@]}" -f "$f" >/dev/null 2>&1 || { echo "migration FAILED: $f"; exit 1; }; done
"${P[@]}" -f supabase/migrations/0018_receipt_confidence_floor.sql >/dev/null 2>&1 || { echo "0018 second application FAILED"; exit 1; }
"${P[@]}" -f supabase/tests/0018_receipt_confidence_floor.test.sql 2>&1 | sed -e 's/^psql.*NOTICE:  //'
"${P[@]}" -f supabase/tests/0018_receipt_floor_ambiguous.test.sql 2>&1 | sed -e 's/^psql.*NOTICE:  //'
"${P[@]}" -f supabase/migrations/0019_leaderboard_journal_zero.sql >/dev/null 2>&1 || { echo "0019 second application FAILED"; exit 1; }
"${P[@]}" -f supabase/tests/0019_leaderboard_journal_zero.test.sql 2>&1 | sed -e 's/^psql.*NOTICE:  //'
echo "0018 + 0019 local tests passed."
