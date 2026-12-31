# Factura: la ventana de IMEI funciona igual que la de Prefactura (SIN PUBLICAR)

- Dueño, con foto de la ventana de Prefactura: «Ponlo así como en prefactura». Rama `claude/imei-como-prefactura`. Cambia lo decidido en `2026-12-31-1428-claude-factura-imei-por-equipo.md` y `…-1438-…`.
- Los elegidos salen arriba con su ×, la lista «IMEI en Navarrete» abajo con el +, botones «Volver» y «Listo». Ya no se cierra sola.
- **La cantidad se ajusta sola:** cada IMEI de más la sube y la × la baja. Si se escribió 20, primero se completan los 20.
- Si el servidor rechaza un IMEI, o es de otro equipo, la cantidad que subió con él vuelve atrás.
- «Listo» con el equipo completo sigue con el otro que no tenga IMEI. «Volver» cierra.
- Se queda de lo anterior: últimos 4, contador «12 de 20» y «Poner los 8».
- Solo `taller-caja-factura.js` (`caja47`). Pruebas simuladas: `factura-imei` 96, `facturar-pantalla` 327 y las vecinas.
