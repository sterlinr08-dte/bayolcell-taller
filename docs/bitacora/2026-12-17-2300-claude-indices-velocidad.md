# Velocidad: 5 índices (opción A) — preparado, SIN aplicar (17-dic-2026, ~11:00 p. m. RD)

- **Pedido:** «Dale con velocidad» y, entre las opciones A, B y C, el dueño eligió «A».
- **Diagnóstico (solo lectura en producción):**
  - Los promedios lentos de `pg_stat_statements` vienen acumulados desde el 21-may. Medido hoy como empleado no administrador: contar leads 8 ms, chats abiertos 10 ms, lista de chats de una línea más su conteo 110 ms.
  - Lo que más pesa: `social_webhook_eventos` (780 MB, casi nunca se lee) y la pantalla de chats, que pide los 20,671 chats abiertos. Las dos cosas quedaron fuera de esta entrega (opciones B y C).
- **Cambio** (`supabase/migrations/20261218100000_indices_velocidad.sql`), 5 índices:
  - `whatsapp_hilos(linea_id, ultimo_mensaje_at desc nulls last, id desc)`
  - `whatsapp_hilos(cliente_id)` (parcial)
  - `leads(linea_id, etapa)`
  - `ordenes_reparacion(cliente_id)`
  - `equipos(cliente_id)`
  - Para deshacerlo: `scripts/deshacer-indices-velocidad.sql`.
- **Prueba local** (Postgres 16, 23 mil chats sintéticos):
  - La página de 50 chats de una línea usa el índice nuevo y pasa de 3.4 ms a 0.05 ms.
  - Crear los 5 índices tardó menos de 0.1 s y deshacerlos funciona.
  - En producción la mejora esperada es de unos 20 a 80 ms por consulta. El conteo total de la línea sigue leyendo los ~6 mil chats.
- **No incluido:** borrar índices sin uso o respaldos viejos (solo se informó), unir las políticas duplicadas, y las opciones B y C.
- **Estado:** rama `claude/indices-velocidad-taller`. No aplicado. Espera el «Publícalo» del dueño.

## Aplicado (17-dic-2026, ~11:10 p. m. RD, con el «Publícalo» del dueño)
- Aplicado en producción con `apply_migration` (`indices_velocidad`), una sola llamada. Los 5 índices quedaron creados.
- **Verificación como empleado no administrador:** la página de 50 chats de una línea ya usa `whatsapp_hilos_linea_ultimo_idx` (Index Scan, sin ordenar en memoria).
  - Antes: Bitmap Heap Scan + ordenar unos 6,400 chats, unos 10 ms.
  - Ahora: menos de 0.1 ms.
  - El resto de los ~19 ms de la medición es la subconsulta de la propia prueba que elige la línea.
