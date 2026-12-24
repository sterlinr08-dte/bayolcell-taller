# 24-dic-2026 · Factura: respuestas del dueño y descuento por permiso (sin publicar)

**Respuestas del dueño:** «1- si · 2- no · 3- no, también puedo autorizar · 4- si».
1. Michelle también queda en «solo subir», igual que Yosmeiry.
2. En Prefactura se queda la opción «Por mayor».
3. El descuento no es solo de él: también para quien él autorice. Se entendió como un permiso en la ficha del empleado.
4. Yosmeiry puede agregar, quitar y cambiar cantidades de una prefactura jalada, sin bajar precios.

**Hecho en `claude/factura-pantalla` (`caja29`, `sube2`)**
- Permiso nuevo «Dar descuento al facturar» (`ventas_facturar_descuento`). Nadie lo tiene todavía; los administradores siempre pueden.
- Factura: campo «Descuento RD$» solo para quien puede. Tope: el de Configuración (`prefactura_desc_max_pct`, 10 % si no está); administrador, sin tope. Lo decide el servidor y queda anotado quién lo dio.
- Va a Info Plus en la cabecera, como en Prefactura: por ciento en `descuento` y pesos en `descuentototal`.
- Dar descuento no deja bajar precios. En Prefactura, el mismo permiso abre el descuento a quien solo sube.
- Descuento por artículo que ya venga en la prefactura: se manda a Info Plus Web.

**Pruebas simuladas:** Factura 299, cobradas 102, menú 52, Prefactura a Factura 51; precio mínimo 23; servidor 153, 76 y 87.

**No verificado:** una factura real con descuento.
