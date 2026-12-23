# Punto de equilibrio: 0 % de tarjeta para los meses nuevos (rama, SIN PUBLICAR)

**Dueño (23-dic-2026):** no recibe pagos con tarjeta desde septiembre; «Sí, pon en 0% la comisión de tarjeta» y «Sí, deja fijo el 0% para los meses nuevos».

- **Datos (ya aplicado):** `tarjeta_pct` de 3 a 0 en noviembre y diciembre de 2026, tiendas 1, 4 y 7. Para volver: poner 3.
- **Código (rama `claude/equilibrio-tarjeta-cero`):** `TARJETA_DEF.tarjeta_pct` de 3 a 0 en `conta-equilibrio.js` (`pe38`). La casilla sigue en pantalla por si vuelve a aceptar tarjeta.
- Todos los meses guardados tienen su valor escrito: no se mueven. Octubre conserva el suyo.
- **Pruebas:** `equilibrio-tarjeta-cero.mjs` (nueva) 6, `equilibrio-movimientos` 44, `equilibrio-mejoras` 40, `meta-ganancia` 31: bien. `tests/conta-captura/calculo.mjs` falla igual en la versión publicada (compara con un código viejo).
- **Siguiente:** publicar con el «Publícalo» del dueño.
