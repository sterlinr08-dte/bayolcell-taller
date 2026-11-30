# 2026-11-30 18:00 — Botón «Facturar» (opción A): mapa de Info Plus, solo lectura

## Pedido
El dueño eligió la opción **A. «Cajera factura»**: la cajera factura desde el sistema las prefacturas pendientes. Antes de escribir código se revisó, solo leyendo, cómo están hechas las facturas reales en Info Plus.

## Cómo se hizo
- Sondeo temporal `infoplus-sondeo-temporal` (v12, v13 y v14) con el usuario móvil (`INFOPLUS_MOVIL_*`), llamado desde `net.http_post`. Tapaba nombre, cédula, RNC, teléfono y dirección.
- **No se creó, modificó ni cobró nada. No se gastó ningún NCF.**
- Al terminar quedó apagado: v15 responde 410.

## Hallazgos
| Tema | Resultado |
|---|---|
| Permisos del usuario | Confirmados en `Login?permisos=true`: Factura, FacturaPV, CobrarFactura, CambiarEmpleado, ModificarFactura, CambiarPrecios, NoRevisarPrecioMinimo, FacturarConExistenciaNegativa, Arqueo, CierreXZ. Es un administrador. |
| Serie NCF por tienda | Santiago (1) usa B02. Navarrete (7) usa R02. En el listado de 300 facturas, 209 son R02 y 91 son B02. Moca no apareció. |
| Empleado en la factura | En las 60 facturas leídas: `codempleado` vacío y `codempleado2` lleno (ej. «1192»). **No se sabe si el 2 es el vendedor o la cajera.** |
| Enlace con la prefactura | Ninguna de las 60 trae `codprefactura`. |
| Impuesto | `impuestoIncluido` = true e `impuesto` = 0 en las 60. |
| Formas de pago | Toda factura lleva las 6 formas (1, 2, 3, 6, 7, 11), con monto 0 en las que no usa. La 1 es efectivo (coincide con el campo `efectivo`): 49 de 60. La 6 y la 7 aparecen sin efectivo, 4 veces cada una. **No verificado qué son.** Ninguna ruta de catálogo respondió (`FormaPago` y otras dan 404). |
| Crédito | 7 de 60 facturas a crédito, sin forma de pago. |
| Artículos de regalo | Van con precio 0 en la factura. El costo sí va. |
| IMEI | Va en `seriales` (lista) y en la línea con `serial: true`. |
| Prefactura (`buscaruno`) | Trae `codempleado` (ej. «6»), `codlocalidad` y las líneas (artículo, precio, cantidad, unidad). **No trae costo ni IMEI.** |
| Listado de prefacturas | `ultimoCreado=true&listar=true` da solo las 10 últimas, sin empleado. No sirve como cola de pendientes. |

## Qué cambia en el plan
Construir la factura copiando la prefactura **no es suficiente**:
- falta saber dónde va el vendedor;
- el IMEI y el costo hay que buscarlos aparte;
- la pantalla de la cajera tiene que salir de nuestra tabla `recepcion_prefacturas`, no del listado de Info Plus.

## Preguntas para Dagoberto (bloquean la construcción)
1. ¿`codempleado` es el vendedor y `codempleado2` la cajera, o al revés? ¿Cuál cobra la comisión?
2. Una factura creada por la API, ¿en qué caja y arqueo cae? ¿Hace falta un usuario por cajera o por tienda?
3. ¿Cómo se marca que una prefactura ya se facturó? ¿Basta con mandar `codprefactura`?
4. ¿Qué son las formas de pago 2, 3, 6, 7 y 11? ¿Cuál es tarjeta y cuál transferencia?
5. ¿El NCF lo pone Info Plus solo según la tienda (B02 o R02), o hay que mandarlo?
6. ¿Cómo se anula una factura hecha mal: devolución o nota de crédito B04?
7. ¿Se usa `Factura` o `FacturaPuntodeVenta`? ¿Quién imprime la factura fiscal?

## Archivos
- `docs/MEMORIA.md`: una línea nueva.
- Esta entrada.
- **No hay cambios de código.**

## Siguiente paso
- Con las respuestas de Dagoberto: función del servidor con el envío apagado (modo vista previa) y candado único por prefactura.
- Después, una sola factura real que el dueño apruebe.
