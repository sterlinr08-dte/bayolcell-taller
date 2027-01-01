# Punto de equilibrio: gastos fijos solos y pagos del asistente «Por confirmar» (sin publicar)

**Dueño (01-ene-2027):** «Automatiza y q duet lo vaya completando». De tres opciones eligió la **B**: el asistente anota, los fijos aparecen solos y él confirma.

Rama `claude/gastos-por-confirmar`, encima de `claude/contabilidad-revision` (que va primero).

**Pantalla** (`conta-equilibrio.js` pe39, `conta-captura.js` pc5)
- Tarjeta «Por confirmar» en General, cada tienda y Gastos comunes: un toque por gasto o todos juntos; «Deshacer» 10 segundos.
- Fijos: alquiler, contadora, internet, Info Plus, Hexnode, Zernio, Supabase, seguros y alarma. Toman el último monto de los 3 meses anteriores (diciembre quedó con alquileres en blanco). Cualquier otro se marca con el botón de repetir de su renglón.
- Nómina, TSS, regalía, comisiones y préstamos nunca son fijos: salen de su módulo o cambian cada mes.
- El fijo confirmado se escribe en su renglón del mes. Si llega el pago real manda el pago, regla que ya existía: no se cuenta dos veces.
- Dos pagos iguales dicen «Hay otro igual» y no entran en «Confirmar todos». «Quitar» no borra: queda «descartado».
- Un pago con otro nombre del mismo gasto («Pago al contador» y «Contadora») reemplaza lo anotado; antes se sumaba encima.
- El reporte 606 solo toma pagos confirmados; la lista del Estado Mensual no enseña los quitados.
- El mes en curso y el recién cerrado, desde enero de 2027. Sin tareas programadas: se calcula al abrir. Apagar: `localStorage.bc_pe_fijos_off='1'`.

**Base: escrita, SIN APLICAR** (`20270101160000_gastos_anotar_asistente.sql`, con vuelta atrás)
- `muse.anotar_gasto`, `muse.renglones` y `muse.ver_gastos`, en el esquema privado. Solo agrega y siempre «por_confirmar». Rechaza la referencia repetida, la tienda o el renglón que no existen, 2026, y nómina, TSS y préstamos.
- Estado nuevo «descartado» e índice único de la referencia.
- Orden: primero la base y después la pantalla; «Quitar» necesita el estado nuevo.

**Pruebas:** `equilibrio-confirmar.cjs` (360, 390 y 1280), `gastos-asistente-sql.cjs` (base local PGlite), `equilibrio-movimientos`, `equilibrio-cierre`, `equilibrio-mejoras`, `equilibrio-demora`, `gasto-renglon`. Datos inventados.

**Falta:** el OK del dueño para la base y para publicar; saber si el asistente puede usar la función; verlo en un iPhone. El asistente todavía no puede adjuntar la foto: escribe la referencia.
