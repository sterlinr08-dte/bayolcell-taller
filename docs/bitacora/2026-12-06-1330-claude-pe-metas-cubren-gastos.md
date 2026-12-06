# Metas de vendedoras: ya no tienen que sumar 100 %; entre todas deben cubrir los gastos

## Pedido del dueño (06-dic-2026)
> «Yo lo que necesito que dices el 100% de Santiago es que todas contribuyan con los gastos.»

Se le dieron 3 opciones (A: él pone las metas y el sistema revisa los gastos; B: según lo vendido; C: partes iguales). Eligió **A**.

## Diagnóstico
- Santiago, noviembre: meta de la tienda RD$3.8M; metas guardadas Esther RD$3.5M (92.1 %) y Michelle RD$1.5M (39.5 %) → suma 131.6 %.
  El sistema pedía «Cuadrar a 100 %» y, al cambiar una meta, movía las demás para que sumaran 100 %.
- El cálculo que lee la pantalla de Vendedoras (`meta_vendedoras_hoy`) usa el % guardado de cada una sin dividir entre la suma: ya acepta más de 100 %. **Sin cambios en la base.**

## Cambio (`conta-equilibrio.js`, `?v=20261206-pe34`)
- Nueva función `cubreGastos(x, lista)`: suma de las metas del mes de las vendedoras contra el punto de equilibrio de la tienda (`x.pe`, «Debe vender»).
- Ranking «Meta por vendedor»: si entre todas no cubren, aviso «Entre todas no cubren los gastos: faltan RD$… al mes.» (antes: «Las metas suman X % · Cuadrar a 100 %»).
- Hoja «Metas de …»: «Meta de la tienda · Entre todas: RD$… · Cubren los gastos (RD$…)» o «Faltan RD$… para los gastos».
- Cambiar una meta ya no mueve las demás, y se permite más de 100 % por vendedora.
- Quitados: `cuadrarVend`, `cuadrarTodos`, `_vk` y el CSS `.pe-cuadrar`. «Repartir según el mes anterior» sigue igual.
- Vale para las 3 tiendas.

## Pruebas
- `equilibrio-mejoras.cjs` (sección 4 reescrita): a 390 y 1280 px, **Todo bien**: sin «Cuadrar», 300 % + 300 % aceptado, cambiar una no mueve las demás, metas altas → «Cubren», 5 % + 5 % → aviso y «Faltan».
- `equilibrio-demora.cjs`: Todo bien.
- No hay botones nuevos (tamaños sin cambio).

## Riesgos / pendiente
- Las metas de diciembre siguen sin ponerse (el dueño).
- Yeilin (877, cajera) sigue en la lista con 0 %; no cuenta.

## Adición tras el asesor (misma entrega, antes de unir)
- **Texto corregido:** el monto entre paréntesis no son los gastos (en la hoja salen RD$310K de gastos fijos), es lo que la tienda **debe vender** para pagarlos.
  Ahora: «Cubren los gastos: la tienda debe vender RD$…» / «Faltan RD$…: la tienda debe vender RD$… para pagar los gastos».
  Ranking: «Para pagar los gastos la tienda debe vender RD$…. Entre todas les faltan RD$… al mes.»
- **Misma base que la meta sugerida:** si hay préstamo se usa `peCaja` (gastos + cuota completa); si no, `pe`.
- **Sin equilibrio calculable** (sin ventas o sin margen): «Aún no se puede saber si las metas cubren los gastos», nunca verde.
- **Los pesos de cada vendedora no cambian si cambia la meta de la tienda** (escribir otra, vaciarla o «Usar sugerida»): `ponerMeta()` reescala los % guardados.
- Vale para las 3 tiendas. Con el reparto automático (suma 100 %), el aviso sale solo si la meta de la tienda queda por debajo de lo que debe vender.
- Pruebas: `equilibrio-mejoras.cjs` con 3 casos más (pesos fijos 1M → 2M → vacía → 1M; sin equilibrio; con préstamo). **Todo bien** a 390 y 1280 px. Capturas revisadas en los dos anchos.
- La cifra real de Santiago contra su punto de equilibrio no se verificó aquí: se ve en la pantalla.
