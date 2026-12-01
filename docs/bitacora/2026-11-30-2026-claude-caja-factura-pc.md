# 2026-11-30 20:26 — Pantalla «Facturar»: versión de PC en dos columnas (sin publicar)

Sigue a 2026-11-30-2017.

## Pedido
«Enfócate más en versión de PC, que es la más importante.»

## Cambios en `taller-caja-factura.js` (`?v=20261201-caja3`)
- **En la PC (1024 px o más):** ventana ancha, de hasta 1100 px por 780 px, con dos columnas.
  - **Izquierda:** número de prefactura, tarjeta del vendedor y **tabla** de artículos (Artículo · Cant. · Precio · Importe) con ícono por tipo. Debajo, un resumen: «5 artículos · 1 equipo con IMEI · prefactura del …».
  - **Derecha, panel «Cobro»:** IMEI, forma de pago y avisos. Total y botón «Facturar» fijos abajo.
  - Sin prefactura, el panel muestra los 4 pasos y los atajos.
- **Teclado:**
  - F2: volver al número de prefactura;
  - Enter: buscar o agregar el IMEI (sirve con la pistola);
  - Alt+1/2/3: forma de pago;
  - Ctrl+Enter: Facturar;
  - Esc: cerrar.
  - Cuando todo está listo, el foco queda en «Facturar».
- **Celular:** igual que antes, con dos arreglos:
  - el pie con el total y el botón queda fijo y entero;
  - el texto del campo IMEI se acortó a «Escanee el IMEI».

## Pruebas (Playwright, con datos de ejemplo inventados)
- A 1280, 1440 y 390 px: ningún botón mide menos de 44 px y no hay desplazamiento de lado.
- Recorrido de prueba: escribir la prefactura, Enter, escanear el IMEI, Enter, Alt+2 para tarjeta. El foco termina en «Facturar».
- Capturas: `img/2026-11-30-caja-pc-1280-vacia.png`, `img/2026-11-30-caja-pc-1280-lista.png`, `img/2026-11-30-caja-pc-1440-imei.png` y `img/2026-11-30-caja-390-imei-v2.png`.
- **No probado** con una sesión real.

## Estado
Rama `claude/facturar-pc`, sin publicar. No cambia la Edge.
