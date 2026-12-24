# Publicada la corrección del envío a Info Plus (PR #472)

**Dueño:** «Sí, publícalo». Sigue a la bitácora `*-claude-primera-factura-rechazada.md`.

- PR #472, `38175ae` en `main`; CI: 3 pruebas en verde. Página `caja23`.
- Función `infoplus-factura-enviar` v10, igual al repo; 403 sin permiso.
- `infoplus-factura-preparar`, `infoplus-prefacturas-pendientes` e `infoplus-facturas-taller` conservan la copia anterior de `factura-armar.ts`: el cambio solo afecta a lo que se envía.
- No se tocó ningún secreto. La 122422 sigue «dudosa» y bloqueada; no dejó factura en Info Plus.

**Sin confirmar:** la causa del rechazo. Se sabrá con el próximo intento del dueño (prefactura nueva, con comentario). Si vuelve a fallar, pasarle a Dagoberto la hora y el error.
