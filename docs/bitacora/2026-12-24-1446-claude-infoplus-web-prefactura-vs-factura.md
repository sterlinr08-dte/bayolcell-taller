# 24-dic-2026 · Info Plus Web: Prefactura y Factura, comparadas con el taller

**Origen:** resumen que otra sesión hizo mirando Info Plus Web (usuario «Asistente», sin guardar nada), pasado por el dueño con «Pásalo». No lo comprobé yo. Sin cambios de código; no autoriza publicar ni facturar.

| Info Plus Web | Taller (`claude/factura-pantalla`) |
|---|---|
| Factura directa y lupita de Prefactura | Igual. La lista del taller además trae monto |
| Jalar llena cliente, vendedor, líneas y precios; el cajero es quien entró | Igual |
| Al jalar no arrastra el nivel: sale Cliente Final | El taller conserva el de la prefactura |
| En una jalada se cambian líneas, cantidad y precio | Igual, con la regla «solo subir» |
| «Contado» no viene marcado | Coincide con lo visto en las facturas del taller |
| Vendedor, Localidad y Tipo NCF se escogen | Fijos: quien entró, Navarrete, consumidor final |
| Efectivo: la fila queda con lo recibido (antes de guardar) | Se manda el monto de la venta y `montodevuelto` 0. Sin cambiar: no se sabe qué guarda la web |
| Transferencia: un banco, sin campo de referencia | Un banco; la referencia va en autorización y comentario |
| Anular se apaga si la factura ya está en un arqueo; va por Devoluciones S/V | «Anular» del taller no lo sabe: abre Info Plus igual |

**Queda pendiente:** avisar en «Anular» cuando la factura ya está arqueada. **Sin comprobar:** qué exige Info Plus al guardar, y si la API acepta una sin prefactura.
