# Arqueo desde el taller hacia Info Plus: construido, apagado y sin publicar

**Dueño, 28-dic-2026:** «Sí, constrúyela así, motivo obligatorio y faltante por WhatsApp».

**Qué hace**
- Después de «Contar caja», el servidor calcula lo esperado leyendo en vivo facturas y cobros.
- Cuadra o sobra (motivo obligatorio) → «Enviar arqueo», con confirmación. Falta → no se envía: completar y contar de nuevo, o pedir autorización.
- Autoriza solo la cuenta del dueño. El arqueo sale a nombre de quien contó. El primer conteo del día queda guardado.
- «Cambios en días cerrados»: compara la foto de facturas enviada con la copia de ventas (cada hora). Solo sirve para arqueos hechos desde el taller; para los de Info Plus siguen las «atrasadas».

**Archivos (rama `claude/arqueo-enviar`)**
- Función nueva `infoplus-arqueo-enviar`, la única que crea arqueos. `_shared/arqueo-armar.ts` (cálculo) y `_shared/arqueo-leer.ts` (lecturas).
- `infoplus-arqueo`: sigue de solo lectura; dice qué tiendas están encendidas y corrige lo esperado.
- Migración `20261229010000_caja_arqueos.sql`: `caja_arqueos`, `caja_cambios_revisados` y `caja_cambios_dia_cerrado`. SIN APLICAR.
- `taller-arqueo.js` (arq13), plantilla `bayolcell_arqueo_faltante` en `whatsapp-plantilla-crear` (sin someter).

**Frenos**
- Interruptor por tienda `INFOPLUS_ARQUEO_ENVIO` («4» = Moca). Sin él, la pantalla queda igual y no hace llamadas nuevas.
- Una fila viva por tienda y día; mira la lista de Info Plus antes; recalcula al enviar y al autorizar; sin respuesta clara queda «Sin confirmar» y no se reenvía.
- No envía si ve algo no comprobado: tarjeta, cheque, otra moneda, crédito con pago o un cobro sin tienda.

**Comprobado con los 25 arqueos reales (solo lectura)**
- Billetes = contado + cobros − devoluciones − transferencias − promoción: 25 de 25. `total` = billetes + transferencias + promoción: 25 de 25.
- Info Plus repite cada recibo una vez por factura pagada: se cuenta por `RecordID`.
- **Error en «Contar caja» (en vivo):** comparaba con las ventas en efectivo y no sumaba los cobros en efectivo. Corregido en esta rama.
- **Hallazgo aparte, sin tocar:** «Comisión de vendedoras» suma `infoplus-ingresos` sin quitar esas repeticiones, así que infla los cobros.

**Pruebas:** `arqueo-enviar-servidor.mjs` (66), `arqueo-enviar-pantalla.cjs` (390 y 1280 px, con medidas), migración en Postgres local, y las anteriores de conteo, menú, cuadre y facturar. Sin fallos.

**No comprobado:** que Info Plus acepte estos campos (no hay base de prueba), tarjeta, cheque y desembolso. Un gasto pagado de la gaveta sale como faltante.

**Falta, cada cosa con OK del dueño:** aplicar la migración, publicar funciones y pantalla, someter la plantilla, poner su número para avisos (`reporte_admin_tel` está vacío), encender Moca y el primer envío real con aviso.
