# 14-dic-2026 12:00 (RD) · Claude · Revisión del cambio «Punto de equilibrio lee los pagos registrados» (sin publicar)

## Qué se revisó
- El dueño pegó en el chat el diff de otra sesión:
  - `conta-equilibrio.js` pe36 y `conta-captura.js` pc4;
  - la prueba `equilibrio-movimientos.cjs`;
  - la migración `20261214130719` y su vuelta atrás;
  - la bitácora `2026-12-14-1122-claude-equilibrio-lee-movimientos.md`.
- Revisión de lectura contra `main` (pe35) y la base del taller. Solo lectura; no se cambió nada.

## Comprobado
- **Base:** la migración `20261214130719` **sí está aplicada** en el taller.
  - Las 5 columnas existen y el candado de «día 1» también.
  - Las 3 categorías nuevas (préstamo, socio, traspaso) están.
  - `conta_movimientos` tiene **0 filas**.
  - `fecha` es `date`, así que no hay corrimiento de zona horaria a fin de mes.
  - Solo se lee con `app_puede_contabilidad()`.
- **El diff no está en ninguna rama** del repo, y la migración aplicada tampoco está en `main`: el repo quedó atrás de la base.
- Las funciones que usa existen y coinciden con `main`: `periodo()`, `CLAVE_TIENDA` (con `k` o `re`), `api()._estado()`.
- Las otras lecturas de `conta_movimientos` (606, Estado mensual, Estado de resultados) filtran `tipo='gasto'`. Los tipos nuevos no las confunden.
- Ninguna función del servidor suma los gastos de `conta_equilibrio`; `meta_vendedoras_hoy` solo lee metas. No hay cifras del servidor que queden distintas a la pantalla.

## Problemas encontrados

### 1. Riesgo de contar dos veces (importante)
- La única pantalla que hoy escribe en `conta_movimientos` es «Registrar gasto» (`taller-app.js` ~3739). **No llena `renglon_equilibrio`.**
- Con este cambio, desde diciembre cada gasto registrado ahí entra al equilibrio como «Pagos sin renglón»:
  - en gastos comunes, o en su tienda si se eligió una;
  - y se suma **además** de lo anotado a mano en el renglón de ese gasto.
- Ejemplo: alquiler de Santiago anotado a mano en 50,000 y el mismo pago registrado en «Registrar gasto». El equilibrio cuenta 100,000.
- La regla «un renglón, una sola fuente» solo funciona si cada pago trae su renglón, y hoy nada lo pone.
- La tabla está vacía, así que hoy no pasa. Pasaría con el primer gasto que se registre después de publicar.
- **Opciones:**
  - que «Registrar gasto» pida el renglón;
  - o que los pagos sin renglón no se sumen, solo se avisen;
  - o publicar con `MOV_DESDE` más adelante, hasta cargar los movimientos.

### 2. «Registrar gasto» no tiene Navarrete
- El selector de tienda solo trae General, Santiago y Moca.
- Un gasto de Navarrete registrado ahí cae en gastos comunes y se reparte entre las 3 tiendas.

### 3. Menores
- El comentario de la columna `renglon_equilibrio` en la base dice «Aún no lo lee ninguna pantalla». Con pe36 deja de ser cierto.
- Mientras un renglón sale de la tabla, sus notas y adjuntos de la captura guiada no se ven (la bitácora del cambio ya lo dice).
- La vuelta atrás borra lo escrito en las 5 columnas. Está avisado en el archivo.

## No verificado
- No se corrió `equilibrio-movimientos.cjs` (35 pruebas): el diff no está en el repo.
- No se probó el filtro `or(...)` contra el servidor real. Por la sintaxis de PostgREST debería funcionar con fechas sin comillas; queda por comprobarlo al publicar, como dice su bitácora.

## Recomendación
No publicar hasta resolver el punto 1. Antes de publicar: subir el diff a una rama, junto con la migración ya aplicada.
