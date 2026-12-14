# Punto de equilibrio: leer los pagos registrados (sin publicar) (Claude)

## Pedido del dueño
14-dic: eligió «1» (usar `conta_movimientos` como registro único de los movimientos bancarios y que el Punto de equilibrio lea
de ahí) y después «Prepararlo» (dejar el cambio listo para revisar, **sin publicar y sin cargar movimientos**).

## Base (ya aplicado, solo agrega)
`20261214130719_conta_movimientos_registro_bancario.sql`: 5 columnas nuevas en `conta_movimientos` (`cuenta_origen`,
`cuenta_destino`, `referencia`, `mes_corresponde` con candado de día 1, `renglon_equilibrio`) y 3 categorías con tipo propio
(préstamo, socio, traspaso). Vuelta atrás en `supabase/vuelta-atras/`. La tabla sigue en 0 filas; `conta_equilibrio` sin tocar.

## Cambio (`conta-equilibrio.js` pe36, `conta-captura.js` pc4)
- Corte: noviembre 2026 y anteriores quedan como están anotados. Diciembre 2026 en adelante lee también los pagos registrados
  (`MOV_DESDE`).
- Solo `tipo = 'gasto'`. Mes del gasto = `mes_corresponde`; si está vacío, el mes de la fecha de pago.
- Tienda por `sucursal` (General o vacío = comunes). Renglón por `renglon_equilibrio`: mismo nombre, o misma clave
  (nómina, TSS, comisiones…). Si no coincide con ninguno, sale como renglón aparte para que no se pierda.
- **Un renglón, una sola fuente:** si tiene pagos registrados manda la suma de la tabla; lo escrito a mano queda de referencia
  («a mano decía…») y nunca se sobrescribe. Sin pagos, todo sigue como hoy (monto a mano o estimado del mes anterior).
- Dos renglones del mismo gasto (mismo nombre o misma clave) con pagos registrados: la suma va al primero y los demás quedan
  en 0 con el letrero «Ya está contado…» y su monto a mano de referencia. Un pago con el nombre exacto de un renglón solo toca ese.
- Si la lectura falla: aviso en pantalla y cifras con lo anotado a mano, provisional. Nunca 0 en silencio.
- Apagador por equipo: `localStorage.bc_pe_mov_off='1'`.
- Reporte, Excel y captura guiada usan la misma lista.

## Pruebas
- `equilibrio-movimientos.cjs`: 35 de 35 bien (datos inventados, sin navegador).
- Comparación de la versión publicada contra la nueva sin pagos registrados: 234 comparaciones con datos inventados y 468
  con una copia de los renglones reales de oct, nov y dic 2026: 0 diferencias (cifras, pantallas por tienda y captura).
- **No se corrió** la prueba con navegador (`equilibrio-mejoras.cjs`): en ese equipo no estaba el navegador de pruebas.
- **No se probó contra el servidor real** el filtro `or(...)` de la lectura (la red de ese equipo no lo permitía). Si el
  servidor lo rechazara, la pantalla muestra el aviso y sigue con lo anotado a mano. Comprobarlo al publicar.

## Límites conocidos
- El capital de préstamos del equilibrio sigue saliendo de la lista de préstamos, no de la tabla.
- Si se cargan pagos de intereses como gasto con ese renglón, la tabla manda sobre el cálculo de la lista de préstamos.
- Mientras un renglón sale de la tabla, sus notas y adjuntos de la captura guiada no se muestran (siguen guardados).
- Reporte 606, Estado mensual y Estado de resultados leen por fecha de pago, no por mes al que corresponde.

## Pendiente
Publicar solo con el sí del dueño. Cargar movimientos: todavía no, lo pidió así.
