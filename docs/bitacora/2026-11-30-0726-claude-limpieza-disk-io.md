# Claude: limpieza de Disk IO en Supabase (30-nov-2026)

## Pedido
Aviso de presupuesto de Disk IO.
- Muse midió el consumo y pasó un plan.
- El dueño eligió «Solo lo que baja el IO»: no se borran datos del negocio.

## Diagnóstico (pg_stat_statements)
- La limpieza automática de pg_net (`DELETE ... FROM net._http_response`) es el 99 % del IO:
  - 401,366 llamadas;
  - **565 GB leídos de disco**.
- Causas:
  - la tabla tenía 302 MB de espacio muerto con 756 filas;
  - autovacuum no la limpiaba desde el 5-ago-2026.
- `social_webhook_eventos` casi no gasta IO: 1.9 GB leídos en total, la mayor parte al insertar.

## Hecho (proyecto vkhwdvjtowrhkhqavnvk)
| Tabla | Antes | Después |
|---|---:|---:|
| net._http_response | 307 MB | 1 MB |
| cron.job_run_details | 312 MB (340,814 filas) | 16 MB (30,941 filas; se borraron 309,918 de más de 7 días) |
| social_webhook_eventos | 635 MB | 635 MB (sin tocar, decisión del dueño) |
| **Base completa** | **1,622 MB** | **1,020 MB** |

- Se crearon 2 trabajos semanales (domingo, UTC; registro en `supabase/migrations/20261130112500_limpieza_disk_io_semanal.sql`):
  - `limpieza-cron-historial-semanal` (8:13): borra las corridas de más de 7 días;
  - `limpieza-pgnet-vacuum-semanal` (8:23): VACUUM de `net._http_response`.
- Verificado después:
  - `campanas-activar-programadas` y `alarma-vigilar-cada-min` corrieron bien a las 11:25 UTC;
  - `infoplus_articulos` responde con 2,146 filas.
- No se tocaron `infoplus_*` ni los horarios de los trabajos que ya existían.

## Diferencias con el plan de Muse
- `net._http_response` tenía 756 filas, no 19: las estadísticas de la tabla estaban viejas.
- La columna de fecha de `social_webhook_eventos` es `procesado_en`, no `creado_en`.

## Pendiente
- Confirmar en unas horas que la consulta de pg_net ya casi no lee de disco (`pg_stat_statements`).
- No se verificaron el presupuesto de IO que queda ni la existencia de un respaldo.
