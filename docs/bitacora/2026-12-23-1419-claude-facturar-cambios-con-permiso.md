# «Facturar»: cambiar precio, nivel y artículos con permiso (rama, SIN PUBLICAR)

**Dueño (23-dic-2026):** «la cajera no modifica precio, solo con permisos» y «quiero que te enfoques en que la pantalla de factura quede funcionando al 100%». Sigue a `2026-12-23-1408-claude-facturar-pendientes.md`.

- **Permiso nuevo** `ventas_facturar_precio` («Cambiar precio al facturar») o administrador. Sin él no sale «Cambiar» y el servidor rechaza la petición (403).
- `_shared/factura-cambios.ts` (nuevo, función pura): precio, nivel, artículo agregado y regalo en 0. Bajo el mínimo guardado del nivel, solo administrador. **Sin mínimo guardado se permite y se avisa** (decisión de Claude, por confirmar).
- El total se vuelve a sumar en el servidor y el pago tiene que cuadrar. Una prefactura con descuento no se puede cambiar aquí.
- Tabla `caja_factura_cambios` (migración `20261223150000`, **sin aplicar**): antes, después y quién. Si no se puede anotar, no se envía.
- **Pruebas simuladas:** servidor 46, pantalla 88 (390 y 1280 px), migración en Postgres local. **No probado** con datos reales, iPhone ni sesión de cajera.

## Para llegar al 100 %
1. OK del dueño para aplicar la migración, actualizar `infoplus-factura-preparar` e `infoplus-factura-enviar` (apagada) y crear `infoplus-prefacturas-pendientes`; luego publicar la pantalla.
2. Probar con prefacturas reales de Navarrete, sin enviar.
3. Usuario de Info Plus de la cajera: hoy la API entra con el del dueño y él saldría de cajero.
4. Primera factura real, elegida y aprobada por el dueño: confirma número, NCF, arqueo y si la prefactura sale de pendientes.
5. No verificado: si la API acepta precio, nivel o artículos distintos a los de la prefactura.
