# 09-dic-2026 07:56 · Compra con presupuesto y Liquidar lo parado (Claude)

## Pedido del dueño
De la lista de procesos combinados eligió **D. Compra con presupuesto** y **F. Liquidar lo parado**.
Decisiones (AskUserQuestion): prioridad = **lo que más se vende**; cobertura **30 días**; piso de la oferta = **el costo exacto**;
**sin piezas de reparación** en liquidar.

## Diagnóstico (fuente de verdad)
- Ya existían en Estadísticas `stats_reposicion` (ventas de TODAS las tiendas contra la existencia de UNA; sin Navarrete) y
  `stats_sin_rotacion` (suma todos los almacenes, incluso Taller y Garantía). No se tocaron.
- Datos 30 d: 106 pares producto-tienda agotados donde se venden; en 36 hay en otra tienda.
- Devoluciones (`CN…`) en `infoplus_ventas` tienen `producto_id` nulo: no afectan el cálculo por producto.
- 80 artículos sin costo; 7 con precio ≤ costo. La copia de ventas empieza el 02-ene-2025 («Sin ventas desde ene-2025»).
- No hay fecha de entrada de mercancía en la copia: lo recién llegado puede salir como parado (aviso en la tarjeta).
- El catálogo público y pantallas leen `infoplus_articulos.niveles['1']`, que `infoplus-precio-actualizar` actualiza al guardar.

## Cambios
- Migración `supabase/migrations/20261209150000_compra_presupuesto_y_liquidar.sql` (aplicada con MCP, dos funciones nuevas,
  solo lectura, candado del dueño con `is distinct from`: sin sesión = `no_autorizado`, verificado).
- `bc-compra-liquidar.js` (nuevo): reparto del presupuesto en la pantalla (función pura `repartir`), tablas, Excel,
  «Poner oferta» = editor de precios de siempre (`abrirEditarPreciosArticulo`) con precio y mínimo escritos (mínimo nunca bajo
  el costo); no hay camino nuevo para escribir precios.
- `taller-app.js`: dos contenedores en Estadísticas y llamada a `BcCompraLiquidar.pintar()`; `taller-app.min.js` regenerado.
- `taller.html`: carga `bc-compra-liquidar.js?v=20261209-cl1`; `taller-app.min.js?v=20261209-cl1`.

## Pruebas
`scripts/pruebas/compra-liquidar.cjs`: 23/23 (presupuesto 0, menor que la unidad más barata, nunca se pasa, sin costo aparte,
sobrante no se reparte dos veces, caso pantalla iPhone 11 55 pasar + 25 comprar, prioridad, sigue con lo que cabe, editor
prellenado). Medidas: botones ≥ 44 × 44 y campo 48 px / 16 px a 1280 y 390 px; tablas con `data-label` en el celular.
Prueba con datos reales (SQL con sesión del dueño): 157 líneas por comprar, 63 con sobrante en otra tienda; 301 parados,
RD$ 939,810 a costo.

## Estado
Rama `claude/compras-presupuesto`, sin publicar. Siguiente: «Publícalo» del dueño.

## Adición (misma entrega, antes de unir) — revisión del asesor
- Prueba recontada con `grep -c ^PASS`: **23 PASS, 0 fallas** (incluye la nueva: después de guardar una oferta, la fila dice
  «Oferta puesta el …» y no sugiere otra rebaja sobre el precio ya rebajado; marca en `localStorage.bc_ofertas_puestas` del equipo).
- Existencias negativas: 0 en todos los almacenes (verificado); no hace falta recortarlas.
- Costo de la copia = costo de las ventas (ej. 1085: 782.48 en ambos). El precio de lista coincide con lo facturado (2,000 / 350).
  **No se pudo verificar** si el precio incluye ITBIS: si lo incluye, vender «al costo» deja una pérdida del ITBIS (se le avisa al dueño).
- Montaje real: `renderEstadisticas()` en el stub como dueño monta las dos tarjetas dentro de `#app`; en 390 px las celdas pasan a
  tarjetas (`display:flex`) con su nombre. Al repintar Estadísticas, el presupuesto guardado se recalcula solo (no se pierde).
- Permisos: `anon` puede ejecutar las dos funciones (los `stats_*` viejos no), pero reciben `no_autorizado`. Pendiente para
  pegar en el SQL Editor (el MCP retiene `revoke`): `revoke execute on function public.stats_compra_presupuesto(integer, integer),
  public.stats_liquidar_parado(integer, integer) from public, anon;`
- Supuesto a confirmar con el dueño: el **2do Nivel (almacén 5)** se usa como bodega para pasar mercancía a las tiendas.
- `bc-compra-liquidar.js?v=20261209-cl2`.
