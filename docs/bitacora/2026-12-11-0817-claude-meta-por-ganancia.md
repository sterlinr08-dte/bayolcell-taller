# Meta por vendedora «por ganancia» y gastos estimados (pe35, sin publicar) (Claude)

## Pedido del dueño
Encargo pasado desde otra sesión de Claude (el dueño eligió esta sesión, 11-dic). Confirmado aquí con «Sí, empieza así»:
1. Gastos comunes repartidos según lo vendido, como hoy.
2. Cada vendedora carga una parte de los gastos de su tienda según su ganancia (venta − costo − gastos variables) de los
   **últimos 3 meses**; su meta = su parte ÷ su margen después de variables.
3. Mostrar el margen mínimo de cada vendedora y de cada tienda.
4. Se recalcula solo; el dueño aprueba con un botón y queda fijo.
5. Gasto en blanco = monto del mes anterior, marcado «estimado».

## Fuente de verdad y hallazgos
- Diciembre: todos los renglones de gastos en blanco (por eso hoy no calculaba). Noviembre: 40 de 51 con monto.
- `itbis_pct` = 0 → venta neta = venta bruta (la meta y lo vendido están en la misma base).
- El ejemplo de la otra sesión (Esther 34.75 %, Michelle 25.08 %) era **solo noviembre** con 2.5 % de variables. Con los 3 meses
  (sep–nov) da Esther 35.17 % / Michelle 29.57 % y reparto 66.1 % / 33.9 %.
- Nadie más lee `vend_pct` aparte de la pantalla y la RPC del aviso de metas (`20261205140000_meta_vendedoras_hoy.sql`); se guarda
  igual que siempre (meta + vend_pct), así el aviso de WhatsApp toma las metas aprobadas sin cambios.

## Cambios
- RPC nueva `contribucion_vendedor(p_ini, p_fin)` (solo lectura, `app_puede_contabilidad()`, CN en negativo en venta y costo).
  Migración `20261211120000_contribucion_vendedor.sql`, aplicada. **Pendiente para el SQL Editor** (el conector retiene `revoke`):
  `revoke all on function public.contribucion_vendedor(date, date) from public, anon;` (hoy anon recibe «Sin permiso» del candado).
- `conta-equilibrio.js` (pe35):
  - `totalFijos` usa el monto del mes anterior (mismo concepto) en los renglones en blanco; nunca lo escribe en el gasto, así al
    guardar sigue en blanco. El renglón muestra «≈ X (mes anterior)» y el panel avisa cuánto es estimado.
  - Sección «Meta por ganancia» en cada tienda: su margen, margen mínimo (verde si ya lo tiene), parte de los gastos, meta del mes;
    fila de la tienda. Base = fijos propios + parte de comunes + capital del préstamo si lo hay.
  - Solo cuentan quienes vendieron el mes anterior; margen ≤ 0 → sin meta con motivo; 750/249/6 nunca llevan meta.
  - «Aprobar metas del mes» (54 px): confirma, pone meta de la tienda = suma si no tenía, guarda `vend_pct` y
    `vend_metodo {tipo:'ganancia', fecha, metas}` con el guardado de siempre. Después, si el cálculo del día cambia, se muestra
    «Aprobada X» junto a la nueva cifra (no se sobrescribe sola).
  - `cubreGastos`: con metas por ganancia, cubren si Σ(meta × margen de cada una) ≥ gastos.
  - Las dos lecturas nuevas van en paralelo (la carga no se alarga).
- `taller.html`: `conta-equilibrio.js?v=20261211-pe35`.

## Pruebas
- `scripts/pruebas/meta-ganancia.cjs` (nueva): 30 OK a 1280 y 390 px (base con estimados, variables 2.5 %, reparto 66.1/33.9,
  metas, margen negativo, inactiva, Loribel fuera, placeholder «≈ 300,000 (mes anterior)», botón 54 px, tabla con nombres,
  aprobar guarda meta + vend_pct, los estimados no se guardan, sin «les faltan» tras aprobar).
- `equilibrio-mejoras`, `equilibrio-demora` y `vv-cruce-fechas` (64/64): bien.
- Estimado con datos reales (dic con gastos de nov): Santiago gastos ≈ RD$ 698 mil → Esther ≈ RD$ 1.31 M, Michelle ≈ RD$ 0.80 M.

## Riesgos / pendientes
- Noviembre tiene renglones en blanco: el estimado de diciembre hereda esos huecos, y la cuota de préstamos (RD$ 395,825) sigue
  «por confirmar».
- El `revoke` de arriba.
