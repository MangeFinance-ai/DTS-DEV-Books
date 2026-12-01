#!/usr/bin/env bash
# Runs every tests/db/*.sql against a FRESH scratch database on a LOCAL Postgres, then drops it.
#   export DATABASE_URL=postgresql://postgres:postgres@localhost:54329/postgres
#   bash scripts/db-test.sh
# Order: database/fixtures/stub-supabase.sql -> supabase/migrations/*.sql (sorted) -> database/fixtures/*-fixture.sql -> tests/db/*.sql
# Guards: refuses any host that is not local; only ever creates/drops a database named dts_test_<random>.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DATABASE_URL:?set DATABASE_URL to a LOCAL Postgres admin connection, e.g. postgresql://postgres:postgres@localhost:54329/postgres}"
host="$(printf '%s' "$DATABASE_URL" | sed -E 's#^[a-z]+://([^@/]*@)?(\[[^]]*\]|[^:/?]*).*#\2#')"
case "$host" in localhost|127.0.0.1|'[::1]'|'') ;; *) echo "REFUSED: host '$host' is not local. This script creates and drops databases." >&2; exit 2;; esac
base="${DATABASE_URL%%\?*}"; admin="${base%/*}/postgres"
db="dts_test_$(date +%s)_$RANDOM"
scratch="${base%/*}/$db"
psql "$admin" -v ON_ERROR_STOP=1 -qc "create database \"$db\"" >/dev/null
trap 'psql "$admin" -qc "drop database if exists \"$db\" with (force)" >/dev/null 2>&1 || true' EXIT
run() { psql "$scratch" -v ON_ERROR_STOP=1 -q -X "$@"; }
run -f database/fixtures/stub-supabase.sql >/dev/null
shopt -s nullglob
for f in supabase/migrations/*.sql; do echo "migrate  $f"; run --single-transaction -f "$f" >/dev/null; done
for f in database/fixtures/*-fixture.sql; do echo "fixture  $f"; run -f "$f" >/dev/null; done
pass=0; fail=0
for f in tests/db/*.sql; do
  if out="$(run -f "$f" 2>&1)"; then echo "PASS     $f"; pass=$((pass+1)); else echo "FAIL     $f"; echo "$out" | sed 's/^/         /'; fail=$((fail+1)); fi
done
echo "tests: $pass passed, $fail failed"
[ "$fail" -eq 0 ] && [ "$pass" -gt 0 ]
