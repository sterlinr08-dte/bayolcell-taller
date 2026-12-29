# Arqueo hacia Info Plus: segunda revisión antes de publicar

Completa la entrada `2026-12-28-2210-claude-arqueo-enviar-construido.md`. Sigue apagado y sin publicar.

**Comprobado con el código real, no con una consulta:** `totalesDelDia` y `armarArqueo` sobre 572 facturas, los cobros y 25 arqueos: 22 iguales campo por campo. AN116, AR1997 y AR1998 difieren por cambios hechos después del cierre. Fecha y tienda de la copia de ventas: iguales en las 572.

**Corregido**
- Si el primer conteo sobraba y el siguiente da menos, pide motivo aunque cuadre y le sale al dueño en «Cambios en días cerrados».
- `INFOPLUS_ARQUEO_ENVIO` acepta «4-dueno»: solo la cuenta del dueño, para la primera prueba.
- Después de enviar se vuelve a leer el arqueo y se compara con lo mandado; si algo no coincide, el administrador lo ve.
- El motivo pasa al conteo y no se pide dos veces.
- «El sistema esperaba» (pestaña Billetes y ticket) usa la misma cuenta que «Contar caja».

**Al publicar `infoplus-arqueo` cambia lo que está en vivo** aunque el envío siga apagado: «Contar caja» y «El sistema esperaba» sumarán los cobros en efectivo. Pedir ese OK aparte.
**Si Info Plus cambia el número que mandamos**, queda «Sin confirmar» y hay que resolverlo a mano.
**Rama para publicar:** `claude/arqueo-envio`, desde `main`, solo con el arqueo.
