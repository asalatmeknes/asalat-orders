#!/bin/sh
# local check of supabase/*.sql + permissions (needs a local PostgreSQL on port 5499)
P="psql -h /tmp/pg -p 5499 -U postgres"
D="$(dirname $0)"
for T in rls_test follow_test push_test irep_test chat_test pushgate_test istep_test voice_test steps_order_test draft_test purge_test accounts_test approve_test client_link_test creq_test att_test deal_test visit_test reach_test cvisit_test zpush_test ann_test wx_test srv_test due_test break_test cheque_test wa_test; do
$P -q -c "drop database if exists t" -c "create database t" 2>/dev/null
$P -d t -q -f "$D/mock_supabase.sql" >/dev/null 2>&1
for S in schema followups push push_lang ireports chat pushgate isteps steps_order drafts purge accounts approve_notify cids attendance reach visits deals client_link client_visit client_requests deals client_push due voice announce weather services breaks wa wa_visit; do
$P -d t -q -v ON_ERROR_STOP=1 -f "$D/../../supabase/$S.sql" >/tmp/fu.log 2>&1 || { echo "$S failed"; cat /tmp/fu.log; exit 1; }
done
$P -d t -q -t -A -F' | ' -f "$D/$T.sql" 2>&1 | grep -E "[TFPRQGSDUABLOHVWXYZENKL][0-9]+|ERROR" | sed 's/^psql:[^ ]* NOTICE:  //'
done
