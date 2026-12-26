# Contar caja en el taller (`arq11`), SIN PUBLICAR

- **Dueño, 26-dic-2026:** opción A (lista) y «En el taller no necesito que se guarde en Infoplus». Por eso no se construye el envío y no hace falta preguntarle a Duet ni a Dagoberto.
- **Rama:** `claude/arqueo-contar`. Imagen: `docs/bitacora/img/2026-12-26-arqueo-contar.png`.
- **Pantalla (Arqueo):** botón «Contar caja»; billetes y monedas con − número +; total siempre a la vista. Si falla al guardar, lo contado no se pierde y repetir no duplica.
- **Guardar:** solo en la tabla nueva `caja_conteos`. Contar otra vez deja los dos conteos y vale el último. La tienda sale de la ficha del empleado; el administrador la escoge.
- **Comparar:** el efectivo esperado, el fondo y el depósito salen del arqueo de Info Plus de esa tienda y día. Si todavía no existe, dice «Falta el arqueo de Info Plus» y el conteo queda guardado. El esperado solo se ve después de guardar.
- **Motivo:** se pide si sobra o falta; se escribe una vez y no se cambia.
- **Decidido por Claude, por confirmar con el dueño:** la cajera ve el esperado después de guardar, y el motivo se pide pero no impide guardar el conteo.
- **Pruebas simuladas:** `conteo-servidor.mjs` y `conteo-pantalla.cjs` (390, 1280 y 1600) nuevas, `arqueo-menu.cjs` y `auditoria-servidor.mjs`: pasan. Sin probar en Safari ni con sesión real.
- **Al publicar, en orden:** migración `20261226190000_caja_conteos.sql`, función `infoplus-arqueo`, pantalla. Cada paso necesita el OK del dueño.
