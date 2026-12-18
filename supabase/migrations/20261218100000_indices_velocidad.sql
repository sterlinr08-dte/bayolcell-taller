-- Velocidad (opción A del dueño, 17-dic-2026). Bitácora: 2026-12-17-2300-claude-indices-velocidad.md
-- 5 índices nuevos. No borra ni cambia datos. Todas las tablas son chicas (la mayor tiene 23 mil filas), así que crearlos tarda menos de un segundo.

-- Lista de chats de una línea, ordenada por el último mensaje. Hoy tarda unos 110 ms.
create index if not exists whatsapp_hilos_linea_ultimo_idx
  on public.whatsapp_hilos (linea_id, ultimo_mensaje_at desc nulls last, id desc);

-- Chats de un cliente: ficha del cliente y ligado de WhatsApp.
create index if not exists whatsapp_hilos_cliente_idx
  on public.whatsapp_hilos (cliente_id) where cliente_id is not null;

-- Contadores del CRM por línea y etapa.
create index if not exists leads_linea_etapa_idx
  on public.leads (linea_id, etapa);

-- Órdenes y equipos de un cliente.
create index if not exists ordenes_reparacion_cliente_idx
  on public.ordenes_reparacion (cliente_id);
create index if not exists equipos_cliente_idx
  on public.equipos (cliente_id);
