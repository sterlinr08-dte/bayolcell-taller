# Metas: sin envío por WhatsApp desde el sistema, porque lo hace Muse (05-dic-2026)

Corrige el punto 5 de la bitácora 2026-12-05-1430.

**Dueño:** «No hagas plantillas, Muse se encarga de enviar.» Antes había dado su número de prueba, que quedó guardado en `metas_aviso_config.telefono_prueba` y no se usó.

## Qué se hizo
- Se quitó el cron `metas-vendedoras-aviso` (comprobado: 0 tareas con ese nombre).
- La Edge `metas-vendedoras-aviso` quedó retirada (410).
- **No se envió ningún mensaje**: `metas_aviso_envios` tiene 0 renglones.
- En la pantalla se quitaron el panel «Aviso diario» y la columna «WhatsApp». Las metas de la quincena se siguen viendo.
- Versión: `bc-ventas-vendedor.js?v=20261205-vv3`.
- Las tablas `metas_aviso_config` y `metas_aviso_envios` quedan sin uso. Se pueden borrar si el dueño quiere.
- La plantilla `bayolcell_meta_vendedora` ya se había sometido a Meta antes de la orden y está PENDING en 4 líneas. Falta preguntar si se borra.
- Regla nueva anotada en MEMORIA §2: el WhatsApp lo manda Muse; el sistema no crea plantillas ni envíos automáticos nuevos.

## Sigue igual
- La copia de ventas con devoluciones (`infoplus-ventas-sync` v23) sigue en producción.
- Las RPC `meta_vendedoras_hoy` y `ventas_vendedora_detalle` siguen.

## Pruebas
- `ventas-vendedor.cjs`: 42 PASS.
