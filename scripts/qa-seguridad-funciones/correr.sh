#!/bin/bash
# Prueba local (no toca producción): base -> migración -> matriz -> deshacer -> vuelve igual que antes.
set -e
D=$(cd "$(dirname "$0")" && pwd); Q=/var/lib/postgresql/qa/seg; mkdir -p $Q
cp "$D"/00_base.sql "$D"/20_pruebas.sql "$D"/deshacer.sql "$D"/../../supabase/migrations/20261218090000_seguridad_funciones_anon.sql $Q/; chown -R postgres $Q
P="su postgres -c"; PS="psql -h /var/lib/postgresql/nxtest -p 55432 -X -q -v ON_ERROR_STOP=1"
$P "$PS -c 'drop database if exists qaseg' -c 'create database qaseg'"
$P "$PS -d qaseg -f $Q/00_base.sql"
$P "$PS -d qaseg -At -c \"select string_agg(proname||':'||coalesce((select string_agg(coalesce(nullif(a.grantee,0)::regrole::text,'PUBLIC'),',' order by coalesce(nullif(a.grantee,0)::regrole::text,'PUBLIC')) from aclexplode(proacl) a),'')||':'||coalesce(array_to_string(proconfig,','),''),'|' order by proname) from pg_proc where pronamespace='public'::regnamespace\"" > $Q/antes.txt
$P "$PS -d qaseg -f $Q/20261218090000_seguridad_funciones_anon.sql"
$P "$PS -d qaseg -f $Q/20_pruebas.sql"
$P "$PS -d qaseg -f $Q/deshacer.sql"
$P "$PS -d qaseg -At -c \"select string_agg(proname||':'||coalesce((select string_agg(coalesce(nullif(a.grantee,0)::regrole::text,'PUBLIC'),',' order by coalesce(nullif(a.grantee,0)::regrole::text,'PUBLIC')) from aclexplode(proacl) a),'')||':'||coalesce(array_to_string(proconfig,','),''),'|' order by proname) from pg_proc where pronamespace='public'::regnamespace\"" > $Q/despues_deshacer.txt
if cmp -s $Q/antes.txt $Q/despues_deshacer.txt; then echo "OK: deshacer deja los permisos exactamente como antes"; else echo "FALLA: deshacer no restaura igual"; diff <(tr '|' '\n' < $Q/antes.txt) <(tr '|' '\n' < $Q/despues_deshacer.txt) | head; fi
