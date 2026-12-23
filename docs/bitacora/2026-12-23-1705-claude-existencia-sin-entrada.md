# Artículos fuera del inventario: también se frenan

**Dueño:** «B» (ver 2026-12-23-1655).

- Un artículo que Info Plus no lleva en inventario no se puede facturar desde el taller. La línea dice «Fuera de inventario» y el aviso, «Info Plus no lleva en inventario …». Los que están en 0 siguen diciendo «Sin existencia».
- Prefactura ya los frenaba al agregarlos.
- Archivos: `_shared/factura-existencia.ts`, `_shared/factura-armar.ts`, `taller-caja-factura.js` (`caja13`), `REGLAMENTOS.md`.
- Pruebas: servidor 76, pantalla 105. Todas pasan.
- El atajo «Facturar» en Prefactura queda escondido hasta que se encienda el envío real (`ENCENDIDO` en `taller-caja-factura.js`): antes llevaría a un paso que no se puede terminar.
- Pregunta para Dagoberto: si darle entrada a 1357 y 1451 hace que aparezcan en `listaarticulos`. No está comprobado.
- Rama `claude/facturar-pendientes`, sin publicar. El envío real sigue apagado.
