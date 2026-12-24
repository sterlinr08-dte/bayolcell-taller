# Facturar: la duda la resuelve el sistema solo (`caja26`, SIN PUBLICAR)

- **Regla del dueño (24-dic-2026):** «Pero eso de la duda la puedes resolver el sistema solo y no ponerla ahí». Ni la cajera ni él tienen que buscar la factura.
- **Rama:** `claude/duda-sola` (incluye el botón claro de `claude/hechas-boton`, que queda solo para el administrador). Nada desplegado.

## Cambios
- `infoplus-facturas-taller`, acción nueva `resolver`: busca las abiertas por la hora y el comentario enviados y las pasa a «enviada» con número y NCF. Solo con una única coincidencia y si el número no es de otra. **Nunca libera ni rechaza.** Una que se está enviando (menos de 2 minutos) no se toca.
- `lista`: la cajera ya no recibe las abiertas, solo cuántas hay; el administrador las ve como «Por revisar».
- Pantalla: sin respuesta clara dice «Comprobando…», pregunta 4 veces en unos 30 s y termina como una factura normal, con su ticket. Si no aparece: bloqueada, «Avise al administrador».
- Si se corta la conexión: antes el botón se volvía a encender; ahora también comprueba, y solo deja repetir si el servidor nunca la recibió.
- Al abrir Hechas se resuelven solas las que quedaran.

## Pruebas (Info Plus simulado)
Servidor 153 y 76; pantalla 169, 78 y 36. Todas pasan.

## Pendiente
- Su «Publícalo»: función `infoplus-facturas-taller` y pantalla. `infoplus-factura-enviar` no cambia.
- La 122424 se envió antes de guardar la hora: el sistema no puede reconocerla. Pide su sí para anotarla a mano como CO00101585 · R0200099479.
