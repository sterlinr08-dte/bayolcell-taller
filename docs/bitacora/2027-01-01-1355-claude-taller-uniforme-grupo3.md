# 01-ene-2027 · Taller uniforme, grupo 3: las pantallas de dinero

- **Pedido del dueño:** que todo el taller se vea como Factura y Prefactura. Va por grupos; los grupos 1 y 2 ya están publicados (PR #516 y #517).
- **Pantallas:** Contabilidad (sus ocho pestañas), Cuentas por pagar, Cuentas por cobrar, Financiamientos (sus diez pestañas y el detalle) y Recursos humanos (Nómina).
- **Qué cambia (solo el aspecto):**
  - pestañas y filtros blancos, con el elegido oscuro; en el celular la pestaña elegida queda a la vista;
  - un solo botón naranja por pantalla; «Ver solicitud», «Ficha», «Gestionar» y el abono de cada fila van blancos; «Cobrar» sigue naranja;
  - tarjetas de Financiamientos sin rayas ni manchas de color; encabezado de la quincena blanco;
  - Estados financieros y Cuentas por pagar: los filtros en una o dos filas en PC (antes, uno por renglón);
  - en el celular, los botones de Asientos, Estado mensual y MDM van de dos en dos.
- **Archivos:** `taller-uniforme.css`, `taller.html` (clase `uni` y versiones), `bc-cxc.js` (clase), `taller-app.js` (`_tabALaVista`, solo desliza la fila de pestañas) y su `.min.js`.
- **No cambia:** cálculos, datos, permisos ni base de datos. Las reglas solo alcanzan a estas cinco pantallas.
- **Pruebas:** 27 vistas en 1280, 390 y 360, comparadas con lo publicado: mismos botones y mismos montos (dueño y empleado con permisos), sin desbordes ni errores; 18 capturas del grupo 1 idénticas; modo normal y ligero. Pasan `equilibrio-demora`, `equilibrio-mejoras`, `equilibrio-movimientos`, `gasto-renglon`, `nomina-aviso-salir`, `nomina-dias-desc` y `flow-financiamiento`.
- **Sin comprobar:** un iPhone real.
- **Apagar en un equipo:** `localStorage.bc_uni_off='1'`.
- **Sigue:** grupo 4 (Configuración, etiquetas, incentivos y lo demás).
