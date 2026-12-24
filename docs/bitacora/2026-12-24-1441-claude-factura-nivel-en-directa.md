# 24-dic-2026 · Factura: «Por mayor» en la venta directa y permiso de descuento aparte (sin publicar)

- El dueño dijo que «Por mayor» se queda en Prefactura. Para que las dos pantallas hagan lo mismo, en una venta directa también se escoge el nivel. El piso es el precio de lista de ese nivel. En una jalada, quien solo sube no cambia el nivel. (`caja30`)
- Ya existía «Aplicar descuentos» (`ventas_descuentos`). No lo revisa ninguna pantalla ni función, y lo tienen marcado Yosmeiry, Michelle, Yves, Loribel y dos más. No se reutilizó: quedarían autorizadas sin que el dueño lo dijera. El que manda es «Dar descuento al facturar».
- Regla de nombres cortos llevada a `nexus-pro` y `studio-rd`.

**Pruebas simuladas:** pantalla 301, menú 52, Prefactura a Factura 51, servidor 153, 76 y 89. Sin cobertura para el cambio de precio en Prefactura: `raspa-y-gana` y `prefactura-boton-precio`, que ya fallaban en `main`.

**Se publica solo `claude/factura-pantalla`;** incluye todo lo de `claude/facturar-micro-a`.
