-- Taller · 04-dic-2026 (dueño): marcar por empleado si aplica a la regalía pascual. Al «Procesar regalía» solo salen los que sí.
-- Solo agrega una columna (todos quedan en true). Vuelta atrás: supabase/vuelta-atras/20261204190000_nomina_aplica_regalia.sql
alter table public.nomina_empleados add column if not exists aplica_regalia boolean not null default true;
comment on column public.nomina_empleados.aplica_regalia is 'Dueño 04-dic-2026: si el empleado entra al procesar la regalía pascual (RRHH → Acumulados → Procesar regalía).';
