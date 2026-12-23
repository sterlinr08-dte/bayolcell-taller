# Artículos fuera del inventario: también se frenan

**Dueño:** «B» (ver 2026-12-23-1655).

- Un artículo que Info Plus no lleva en inventario no se puede facturar desde el taller. La línea dice «Sin entrada» y el aviso, «Falta darle entrada en Info Plus a …». Los que están en 0 siguen diciendo «Sin existencia».
- Prefactura ya los frenaba al agregarlos.
- Archivos: `_shared/factura-existencia.ts`, `_shared/factura-armar.ts`, `taller-caja-factura.js` (`caja13`), `REGLAMENTOS.md`.
- Pruebas: servidor 76, pantalla 105. Todas pasan.
- Rama `claude/facturar-pendientes`, sin publicar. El envío real sigue apagado.
