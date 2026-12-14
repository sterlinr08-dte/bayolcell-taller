# 14-dic-2026 17:30 (RD) · Claude · Publicado: el equilibrio lee los pagos confirmados y «Registrar gasto» pide el renglón

## Orden
El dueño escribió **«Publícalo»** en el chat (14-dic, 20:54 UTC) como respuesta a «¿Publico la rama del equilibrio…?». La orden cubre solo esta rama.

## Publicación
- **PR #455** (`claude/equilibrio-movimientos` → `main`), unido como squash: **`4d73792`**.
- **Pruebas automáticas del PR:** unit ✅, browser chromium ✅, browser webkit ✅.
  - La primera vez, webkit se canceló a los 15 minutos mientras instalaba el navegador en GitHub (descarga lenta de paquetes; no tenía que ver con el código).
  - Se relanzó una vez y pasó.
- **Antes de unir:**
  - permiso de inserción en `renglon_equilibrio`, `estado` y `anotado_por` para `authenticated` (lectura del catálogo): **sí**;
  - los 30 bloques de script de `taller.html`: sin errores;
  - la rama estaba al día con `main`.

## Comprobado en vivo (bayolcell.com)
- `taller.html` sirve `conta-equilibrio.js?v=20261214-pe37`, `conta-captura.js?v=20261214-pc4` y `taller-app.min.js?v=20261214-ge2`.
- El `conta-equilibrio.js` servido trae `movOk` y `movPend`.
- `taller-app.min.js` (servido y en `main`) lleva la firma sha1 `46f46990799f`, la misma de `taller-app.js` en `main`.
- `conta_movimientos` sigue con **0 filas**: no se registró ningún gasto de prueba.

## Pendiente
- **El dueño decide** qué categorías de gasto no van al equilibrio: préstamo a empleados, componentes de teléfonos, ITBIS del mes, intereses, cargos bancarios.
- **Dos comentarios de columna en la base quedaron viejos.** Corregirlos es una escritura en la base que esta orden no cubre.
  - `renglon_equilibrio`: «Aún no lo lee ninguna pantalla».
  - `estado`: «Todo entra como por_confirmar», pero «Registrar gasto» guarda confirmado.
- **La otra sesión no debe subir su propia copia** del cambio: ya está en `main`.
- Sigue sin pantalla para confirmar pagos ni para subir la foto del comprobante.
