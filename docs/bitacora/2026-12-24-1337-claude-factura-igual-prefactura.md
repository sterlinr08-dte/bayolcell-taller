# 24-dic-2026 · Factura igual que Prefactura, y permisos de precio

Rama `claude/facturar-micro-a`. Sin publicar. Solo maqueta y reglas; ningún código de cobro cambió en esta entrada.

**Pedido del dueño**
- La pantalla Factura debe ser la misma de Prefactura, como en Info Plus, con un botón para jalar la prefactura pendiente. Se descarta «Factura directa» como campo aparte.
- Nombres cortos, no su frase larga copiada. Queda como regla 10 del microcopy en `DESIGN.md`.
- Yosmeiry solo puede subir el precio, nunca bajarlo, y debe regir igual en el taller.

**Nombres ya cambiados en la rama (`caja27`):** pestañas «Por cobrar» y «Cobradas»; vacío «Nada por cobrar»; aviso «Factura CO… lista».

**Permisos de Info Plus (solo ayuda pública, sin entrar ni leer datos)**
- Existe `GET api/Login?permisos=true`, que devuelve `NivelAccesoModel`. No pide el nombre de otro usuario, así que parece dar solo los permisos de quien entró. No verificado.
- El modelo de usuario trae `pantallasBloqueadas` y `PermitirDescuentoGeneral`. Probarlo requiere aviso y OK.

**Regla de precio de hoy en el taller**
- Prefactura: un empleado baja hasta el mínimo guardado del nivel; sin mínimo guardado, solo sube.
- Al facturar: sin el permiso `ventas_facturar_precio` no se cambia nada; con él, la misma regla.
- Descuento: hasta el tope general (`prefactura_desc_max_pct`). «Solo subir» debe cerrarlo también, o el precio baja por ahí.

**Propuesto:** en Empleados, «Precio: Solo subir / Hasta el mínimo / Libre», revisado en el servidor y válido en Prefactura y Factura.

**Pendiente:** OK de la maqueta; una factura real de prueba sin prefactura para saber si Info Plus la acepta.
