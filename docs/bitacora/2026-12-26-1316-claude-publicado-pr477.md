# Publicado: tres arreglos de Factura y precio según el cliente (PR #477)

- **Autorización:** el dueño, 26-dic-2026: «Sí, publícalo… Sí a las tres cosas».
- **Página:** PR #477, `main` = `7e8fb5c`. `taller-caja-factura.js` `caja32`, `taller-prefactura.js` `nivel1`.
- **Funciones:** `infoplus-factura-preparar` v16, `infoplus-factura-enviar` v14, `infoplus-facturas-taller` v6. Se subieron antes que la página; la página anterior era compatible.
- **Qué cambia:** ver `2026-12-24-*-claude-factura-tres-fallas.md`, `nivel-del-cliente-hecho.md` y `ruta-por-mayor.md`.
- **Comprobado en vivo:**
  - los archivos de las tres funciones son iguales a los del commit aprobado `103cc24`;
  - sin sesión de empleado, las tres contestan 403;
  - `taller.html` y los dos archivos de pantalla son iguales a `main`;
  - la página de entrada abre a 390 y 1280 px sin errores ni desborde (sin iniciar sesión).
- **Revisiones del PR:** las 3 pasaron. No incluyen las pruebas de Factura; esas se corrieron aparte, simuladas, y pasaron.
- **La web tardó unos 8 minutos** en publicarse: la construcción de GitHub estuvo parada en «Checkout» y terminó sola.
- **Sin comprobar:** factura real, sesión real de un empleado y Safari.
- **Sin cambios:** base de datos, permisos, interruptores de cobro e Info Plus. El cobro sigue cerrado para las cajeras.
- **Siguiente paso:** las facturas de prueba con la cuenta del dueño, cada una con aviso y su sí.
