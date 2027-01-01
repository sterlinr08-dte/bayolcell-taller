# Contabilidad y Punto de equilibrio: correcciones de cálculo (SIN PUBLICAR)

**Pedido del dueño (01-ene-2027):** optimizar el módulo de contabilidad y punto de equilibrio y ver si está correcto; «Sigue con contabilidad y punto de equilibrio».

## Punto de equilibrio (`conta-equilibrio.js`, pe38)
- **Comienzo de mes:** hasta tener 20 facturas, lo que mira hacia adelante (equilibrio, meta, venta por día) usa el margen del mes anterior y lo dice. Lo ya ganado sigue con el margen real. Antes el día 1 salía en blanco. El mes anterior también necesita 20 facturas para servir.
- **Estimado doble:** el mismo gasto con otro nombre (contador, publicidad, INFOTEP) ya no se estima encima del anotado ni cuenta como «sin monto».
- **Mes cerrado:** la cifra queda como se anotó (regla del dueño, 11-dic-2026). Ahora avisa cuánto suman, según el mes anterior, los renglones que quedaron en blanco y cómo quedaría el resultado.
- Nueva `BayolEquilibrio.gastosDelMes(mes, tienda)`: una sola fuente de gastos para los estados.

## Estados (`taller-app.js`, `taller.html`)
- **Estado Mensual y el de la contadora** leían solo `conta_movimientos`; ahora usan los gastos del Punto de equilibrio.
- Se quitó el segundo «punto de equilibrio» del Estado Mensual (daba otra cifra). Queda un enlace al módulo y la merma, solo para el dueño.
- **Navarrete** en las cuatro listas que no la tenían.
- Contadora y Celulares por modelo: leen todas las filas (de mil en mil) y restan las devoluciones (`CNCO`/`CNCR`). Misma regla que la base: toda serie `CN` resta.
- Los dos estados dan la misma utilidad: solo lo anotado. Las garantías y la tarjeta (estimadas) las resta el Punto de equilibrio y el Estado Mensual lo dice.
- Un mes cerrado con gastos por anotar sale como «Resultado provisional».
- Se quitó también la calculadora «ganancia deseada» del Estado Mensual: la meta ya vive en Punto de equilibrio.
- Un fallo de lectura dice «No se pudo cargar · Reintentar», nunca RD$ 0. El faltante de inventario no se calcula si no se leen las compras.
- El libro lee la referencia: la apertura no se reconocía.

## Pruebas (datos inventados)
- Nuevas: `equilibrio-cierre.cjs` (20) y `conta-estados.cjs` (PC, 390 y 360 px). Pasan también equilibrio-movimientos, -mejoras, -demora, meta-ganancia y gasto-renglon.
- `ventas-vendedor` y `vv-cruce-fechas` tienen fallos idénticos en lo publicado: están atadas a diciembre de 2026.

## Pendiente
- Navarrete tiene facturas con serie `CN` + número, con artículo y cliente: parecen ventas a crédito que hoy se restan. Falta que el dueño lo confirme; después, cambiar la base y el navegador a la vez (toca reportes de vendedoras y metas; necesita su OK).
- Préstamos: falta separar interés y capital.
