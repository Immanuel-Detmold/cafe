#!/usr/bin/env zsh
# Applies ONE migration file to the production DB via the Supabase Management API.
# This WRITES to production: run it only after Ronny approved that migration.
# Usage (from the repo root): zsh packages/supabase/scripts/db-apply.sh migration_xyz.sql

set -e
REF=hmwxeqgcfhhumndveboe
DIR="$(dirname "$0")"
ENV_FILE="$DIR/../../frontend/.env.local"
TOKEN=$(grep '^SUPABASE_ACCESS_TOKEN=' "$ENV_FILE" | cut -d= -f2- | tr -d "\"'")
[[ -n "$TOKEN" ]] || { echo "SUPABASE_ACCESS_TOKEN fehlt in $ENV_FILE" >&2; exit 1; }

FILE="$DIR/../migrations/${1:t}"
[[ -f "$FILE" ]] || { echo "Migration nicht gefunden: $FILE" >&2; exit 2; }

echo "Wende an: ${FILE:t}"
curl -s -X POST "https://api.supabase.com/v1/projects/$REF/database/query" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d "{\"query\":$(/usr/bin/jq -Rs . < "$FILE")}"
echo
