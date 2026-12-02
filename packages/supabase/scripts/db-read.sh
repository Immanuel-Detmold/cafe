#!/usr/bin/env zsh
# Read-only SQL against the production DB via the Supabase Management API.
# Usage (from the repo root): zsh packages/supabase/scripts/db-read.sh "select ..."
# Only single SELECT/WITH/EXPLAIN/SHOW statements; runs inside a READ ONLY
# transaction, so writes fail even if the guard below is fooled.
# Prints the JSON result. For writes use a migration (see docs/SUPABASE.md).

set -e
REF=hmwxeqgcfhhumndveboe
ENV_FILE="$(dirname "$0")/../../frontend/.env.local"
TOKEN=$(grep '^SUPABASE_ACCESS_TOKEN=' "$ENV_FILE" | cut -d= -f2- | tr -d "\"'")
[[ -n "$TOKEN" ]] || { echo "SUPABASE_ACCESS_TOKEN fehlt in $ENV_FILE" >&2; exit 1; }

SQL="$1"
[[ -n "$SQL" ]] || { echo 'Usage: db-read.sh "select ..."' >&2; exit 2; }
SQL="${SQL%%[[:space:];]#}" # trailing whitespace/semicolons
if [[ ! "${SQL:l}" =~ '^[[:space:]]*(select|with|explain|show)[[:space:]]' ]]; then
  echo "Nur SELECT/WITH/EXPLAIN/SHOW erlaubt." >&2; exit 2
fi
if [[ "$SQL" == *";"* ]]; then
  echo "Nur ein Statement erlaubt (kein ';')." >&2; exit 2
fi

FULL="begin transaction read only; $SQL; commit;"
curl -s -X POST "https://api.supabase.com/v1/projects/$REF/database/query" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d "{\"query\":$(printf '%s' "$FULL" | /usr/bin/jq -Rs .)}"
echo
