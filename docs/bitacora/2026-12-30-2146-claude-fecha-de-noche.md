# La fecha de mañana que salía por la noche

- Dueño: «Si» a buscar las pantallas, corregirlas y enseñárselas antes de publicar. **Sin publicar.**
- Causa: después de las 8 p. m. se usaba la hora universal, que ya va por el día siguiente. El último día del mes, contabilidad abría el mes siguiente.
- Corregido (`taller-app.js`, `bc-compra-liquidar.js`): gastos, movimiento de efectivo, asientos, mes de contabilidad y 606, compras y lotes, manifiesto, aduana, cuentas por pagar, pagos de regalía y vacaciones, financiamientos, períodos de reportes, «Hoy» del Inicio y nombres de los Excel.
- `_fechaRDde()` nueva: el día de RD de un registro guardado (órdenes lo guarda sin zona).
- Los guardados que dejaban la fecha a la base ahora la mandan: recordatorios de financiamiento, foto de inventario y equipos o lotes nuevos. Guardar y buscar el recordatorio se cambió junto, para que no se le mande dos veces al cliente.
- No se tocaron los cálculos de principio y fin de mes: ya estaban bien.
- Pruebas: `fecha-de-noche.cjs` nueva, 42 bien (9:30 p. m. del 31 a 390 y 1280, y de día); la versión en vivo falla en esas pantallas. Las vecinas pasan. `reacond-costado-funciones` y `reacond-flujo-completo` fallan igual en vivo.
- La base acepta la fecha en esos guardados (revisado, solo lectura). No hay gastos, asientos ni equipos viejos con la fecha corrida.
- Falta: la base pone fecha universal si un guardado no la manda (10 tablas) y `infoplus-arqueo` calcula su rango igual. Requiere su OK aparte. No se corrigió ningún registro viejo.
