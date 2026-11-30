# Claude · Punto de equilibrio: comisiones, «Falta anotar», metas que cuadran y vista compacta (sin publicar)

## Pedido del dueño (30-nov-2026)
«Quiero hacer mejoras a la pantalla de punto de equilibrio en contabilidad.» Eligió mejorar las 4 partes: cómo se ve, gastos reales, metas de vendedores y cálculo.

## Decisiones del dueño (botones, 30-nov-2026)
| Parte | Decisión |
|---|---|
| Diseño | **A · Compactar**: 4 cifras clave arriba, el resto plegado |
| Gastos | **Traer la nómina** del módulo de Nómina **y** **lista de lo que falta** |
| Comisiones | **Se usa el monto anotado**; se quita el 1 % automático |
| Metas por vendedor | **A · Cuadran solas** a 100 % |

## Diagnóstico (datos reales, solo lectura)
- Noviembre: 7 de 34 gastos con monto. Nómina y TSS vacíos en las 3 tiendas → Santiago salía «441 % del equilibrio».
- **Comisiones contadas dos veces:** `comision_pct` = 1 % y además «COMISIONES 1ª QUINCENA» anotado como gasto fijo en las 3 tiendas (octubre: Moca y Navarrete también).
- **Moca nov:** la fila «Provisión de regalía» se reescribió «COMISIONES A LA PRIMERA QUINCENA» y conservó la clave `regalia`: «Calcular TSS y regalía» habría pisado los RD$ 603.
- **Santiago nov:** no hay fila de Alquiler y «Luz (Edenorte)» tiene RD$ 95,340, igual al alquiler de octubre. Posible monto en la fila equivocada. **No se tocó**: lo confirma el dueño.
- Metas de vendedores de Santiago guardadas en 92.1 + 39.5 + 0 = 131.6 %. «Código 877» no tiene empleado con ese código de Info Plus.
- Nómina: hay 2 periodos guardados (1ª jul y 2ª nov 2026). La 2ª de noviembre suma RD$ 155,500 de salario quincenal en 14 personas, y **ningún empleado tiene tienda** (`departamento` vacío). No alcanza todavía para llenar la nómina por tienda (octubre Santiago anotó RD$ 648,000).

## Qué se hizo (`conta-equilibrio.js` pe30, `conta-captura.js` pc3)
1. **Comisiones:** el % de comisión se quita de los gastos variables (lo guardado en `comision_pct` se ignora; no se borra). Se agrega «Comisiones de vendedores» a la lista de gastos de cada tienda. Clave nueva `comisiones`.
2. **Claves que siguen al texto:** si el concepto se reescribe con el nombre claro de OTRO gasto (nómina, TSS, regalía, préstamo, comisiones), la clave cambia. Arregla el caso de Moca.
3. **«Falta anotar»:** recuadro con Alquiler, Luz, Nómina, TSS y Comisiones vacíos o ausentes por tienda (en General, por tienda). Tocar uno lleva a la tienda y pone el cursor en el monto (si no existe, lo agrega). Mientras falte alguno, el % lleva la etiqueta **provisional** y el resultado dice «Resultado provisional».
4. **Metas por vendedor:** al cambiar una, las demás se ajustan en proporción para sumar 100 %. Si lo guardado no suma 100 %, aparece **«Cuadrar a 100 %»** (un toque; se deshace con «Repartir según el mes anterior»). Nada cambia en la base hasta «Guardar gastos del mes».
5. **Vista compacta:** arriba 4 cifras (Debe vender, Vendido, Falta, Resultado). Lo demás (ganancia necesaria, gastos fijos, aporte, margen de seguridad, préstamo, proyección, «Su semana», «Contra el mes pasado», «El cruce») va en **«Más cifras y gráficas»**, que se recuerda abierto/cerrado en el equipo. Gastos sin monto ocupan un solo renglón (estado, comprobante y nota aparecen al escribir el monto). Quién y cuándo pasó a la ayuda del estado. Tarjetas de periodo y cifras a 2 columnas en paneles angostos (antes se cortaban los números en PC).
   - Apagar en un equipo: `localStorage.bc_pe_compacto_off='1'`.

## Efecto en las cifras (datos reales)
Quitar el 1 % sube el resultado en ≈ 1 % de la venta sin ITBIS: noviembre ≈ RD$ 31 mil Santiago, RD$ 3 mil Moca y RD$ 11 mil Navarrete. Octubre de Santiago no cambia (ya estaba en 0 %); Moca ≈ RD$ 4.7 mil y Navarrete ≈ RD$ 13.6 mil. No se modificó ningún dato guardado.

## Altura de la pantalla (capturas con datos de noviembre)
| Pestaña | PC antes → ahora | Celular antes → ahora |
|---|---|---|
| General | 2600 → 2039 px | 4026 → 3483 px |
| Santiago | 3165 → 2536 px | 5761 → 4363 px |
| Moca | 2915 → 2260 px | 5198 → 3720 px |
| Navarrete | 2999 → 2344 px | 4267 → 3387 px |
| Gastos comunes | 2523 → 2050 px | 3753 → 2992 px |

## Pruebas
- `scripts/pruebas/equilibrio-mejoras.cjs` (datos inventados, 390 y 1280 px): **Todo bien**, 13 comprobaciones por ancho: 1 % ya no se resta (88.4 % esperado a mano), clave de Moca, «Falta anotar» y cursor, provisional, chips y «Cuadrar» de 44 px, metas a 100 %, 4 cifras + plegado, apagado, sin scroll horizontal, sin errores de JavaScript.
- Esta prueba sirve los archivos por ruta interna (no necesita servidor) y acepta `CHROMIUM=/ruta`.
- **No se corrió** `equilibrio-demora.cjs` (necesita el servidor local y el navegador de esta sesión no lo alcanza). Ese código no se tocó.
- No probado: iPhone real ni datos reales en vivo (las capturas usaron una copia leída de la base).

## Pendiente
- **Traer la nómina:** falta asignar la tienda a cada empleado en Nómina y confirmar si la nómina de Nómina incluye a todo el personal de cada tienda (la de noviembre suma mucho menos que lo anotado en octubre). Preguntado al dueño.
- Santiago noviembre: Alquiler ausente y Luz con RD$ 95,340 (¿alquiler en la fila de Luz?).
- «Código 877»: asignar ese código de Info Plus a su empleado en Empleados.

## Estado
Rama `claude/equilibrio-mejoras`. Sin publicar. Espera el «Publícalo» del dueño.
