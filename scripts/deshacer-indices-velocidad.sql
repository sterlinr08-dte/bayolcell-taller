-- DESHACER 20261218100000 (solo si hiciera falta). Quita los 5 índices; no toca datos.
drop index if exists public.whatsapp_hilos_linea_ultimo_idx;
drop index if exists public.whatsapp_hilos_cliente_idx;
drop index if exists public.leads_linea_etapa_idx;
drop index if exists public.ordenes_reparacion_cliente_idx;
drop index if exists public.equipos_cliente_idx;
