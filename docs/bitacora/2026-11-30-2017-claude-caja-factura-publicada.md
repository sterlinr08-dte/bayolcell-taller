# 2026-11-30 20:17 — Pantalla «Facturar» (prueba) PUBLICADA

## Pedido
El dueño tocó **«Publícalo»** para la pantalla «Facturar», versión de prueba con el estilo Hoja de vidrio.
Sobre el permiso eligió que **él crea un rol «Cajera»** en Configuración → Roles, con «Facturar prefacturas en Info Plus (cajera)», y se lo asigna a Yosmeiry.

## Publicación
- PR #401, unido a `main` (squash `39e3f46`).
- Revisiones automáticas en verde: unit, chromium y webkit.
- **Verificado en vivo** en bayolcell.com:
  - `taller.html` carga `taller-app.min.js?v=20261201-fac1` y `taller-caja-factura.js?v=20261201-caja2`;
  - los dos archivos traen `ventas_facturar`.
- Edge `infoplus-factura-preparar` v3 (sin POST a `Factura`).

## Qué falta
- **No verificado con una sesión real.** La primera vez que un administrador o la cajera abra «Facturar» será la primera ejecución real de la función con permiso.
- El dueño crea el rol «Cajera».
- La factura real sigue apagada. Antes de activarla:
  - usuario de Info Plus de la cajera;
  - candado único por prefactura;
  - saber si la prefactura ya se facturó;
  - R02;
  - la primera factura aprobada por el dueño.
