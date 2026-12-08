#!/bin/sh
# local check of supabase/schema.sql + followups.sql + permissions (needs a local PostgreSQL on port 5499)
P="psql -h /tmp/pg -p 5499 -U postgres"
D="$(dirname $0)"
for T in rls_test follow_test; do
$P -q -c "drop database if exists t" -c "create database t" 2>/dev/null
$P -d t -q -f "$D/mock_supabase.sql" >/dev/null 2>&1
$P -d t -q -v ON_ERROR_STOP=1 -f "$D/../../supabase/schema.sql" >/dev/null 2>&1 || { echo "schema failed"; exit 1; }
$P -d t -q -v ON_ERROR_STOP=1 -f "$D/../../supabase/followups.sql" >/tmp/fu.log 2>&1 || { echo "followups failed"; cat /tmp/fu.log; exit 1; }
$P -d t -q -t -A -F' | ' -f "$D/$T.sql" 2>&1 | grep -E "[TF][0-9]+|ERROR" | sed 's/^psql:[^ ]* NOTICE:  //'
done
