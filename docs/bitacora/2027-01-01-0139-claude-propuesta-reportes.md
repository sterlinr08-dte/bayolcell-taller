# 01-ene-2027 · Propuesta: Reportes con las cinco directrices

- El dueño pidió ver la propuesta antes de cambiar nada. Se le envió antes y después, en celular y PC, con datos inventados. **Sin código todavía.**
- Diagnóstico en `taller-app.js`:
  - El período está debajo de los resultados y solo mueve Cobros, terminadas y «Lo más común». `calcularTiemposReparacion` y `calcularMetricasTecnico` toman todo el historial.
  - `srv_derivadas` busca `tecnico_anterior_id` dentro de las órdenes que el técnico todavía tiene, pero `derivarOrden` las pasa al técnico nuevo: no las cuenta. Solo entran las enviadas a un taller externo.
- Propuesta: período arriba para todo, cobrado como protagonista, una tabla por área en vez de ocho recuadros, sin la gráfica que repite esos números, trabajos en lista y «Ver los N».
- Pendiente: el sí del dueño para construirla.
