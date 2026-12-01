# 2026-12-01 00:30 — Pantalla «Facturar»: estilo A y permiso solo para cajeras (sin publicar)

Sigue a la entrada 2026-11-30-1935.

## Pedido
- El dueño vio la primera versión y dijo: «Esa pantalla se ve muy simple».
- Se le mostraron 3 maquetas: A Hoja de vidrio, B Ticket, C Por pasos (`img/2026-12-01-caja-factura-opciones.png`).
- Eligió **A · Hoja de vidrio** y que el botón lo vean **solo las cajeras**.

## Cambios
- **`taller-caja-factura.js`, rehecho con el estilo A** (DESIGN.md):
  - hoja de vidrio que sube desde abajo en el celular y ventana centrada en la PC;
  - barra de título con píldora «Prueba» y ✕ de 44 px;
  - campo de prefactura con lupa;
  - tarjeta del vendedor con iniciales y píldora «Cliente final» o «Por mayor»;
  - lista de artículos con ícono por tipo; el celular lleva la píldora «IMEI ···1234» en verde o «Falta IMEI»; lo de RD$0 dice «Regalo»;
  - recuadro del IMEI: naranja mientras falta, verde cuando está listo;
  - formas de pago en un control segmentado;
  - aviso corto con ⓘ;
  - pie fijo con «Total a cobrar» y el botón naranja «Facturar», de 54 px.
- **Permiso nuevo `ventas_facturar`**, «Facturar prefacturas en Info Plus (cajera)», en el grupo «Comunicación y Ventas» de Roles (`taller-app.js` y su `.min.js` regenerado).
  - El botón y la función del servidor usan este permiso, no «Cobrar pagos».
- **Edge `infoplus-factura-preparar` v3:** pide `ventas_facturar` o administrador. El resto queda igual que la v2.
- **`taller.html`:** `taller-app.min.js?v=20261201-fac1` y `taller-caja-factura.js?v=20261201-caja2`.

## Pruebas (Playwright, 390 y 1280 px, datos de ejemplo inventados)
- Ningún botón mide menos de 44 px.
- El campo mide 54 px, con letra de 16–17 px.
- El botón principal mide 54 px.
- No hay desplazamiento de lado.
- Capturas: `img/2026-12-01-caja-factura-390-imei.png`, `img/2026-11-30-caja-factura-390.png` y `img/2026-11-30-caja-factura-1280.png`.

## Pendiente
- Activar el permiso a la cajera.
  - El rol «Servicio al cliente» lo comparten vendedores y cajeras. Para que lo tenga solo Yosmeiry hay dos caminos: un rol «Cajera» o `permisos_extra` de ella (no se puede editar desde la pantalla).
  - Por ahora solo lo ven los administradores.
- Lo mismo de la entrada anterior para la factura real.
