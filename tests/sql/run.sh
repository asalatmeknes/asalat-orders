#!/bin/sh
# local check of supabase/schema.sql + permissions (needs a local PostgreSQL on port 5499)
P="psql -h /tmp/pg -p 5499 -U postgres"
$P -q -c "drop database if exists t" -c "create database t" 2>/dev/null
$P -d t -q -f "$(dirname $0)/mock_supabase.sql" >/dev/null 2>&1
$P -d t -q -v ON_ERROR_STOP=1 -f "$(dirname $0)/../../supabase/schema.sql" >/dev/null 2>&1 || { echo "schema failed"; exit 1; }
$P -d t -q -t -A -F' | ' -f "$(dirname $0)/rls_test.sql" 2>&1 | grep -E "T[0-9]+|ERROR" | sed 's/^psql:[^ ]* NOTICE:  //'
