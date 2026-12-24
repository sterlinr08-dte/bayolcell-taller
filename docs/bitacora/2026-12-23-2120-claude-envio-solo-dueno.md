# Facturar: envío real solo para la cuenta del dueño (SIN PUBLICAR)

**Pedido del dueño:** «Actívalo solo para mí para ir haciendo pruebas y luego anular».

**Cambio**
- Interruptor aparte en el servidor, `INFOPLUS_FACTURA_PRUEBA_DUENO`. Solo abre para la cuenta del dueño. El general `INFOPLUS_FACTURA_ENVIO` no se toca y sigue apagado.
- La nota al pie dice «Factura real · Gasta un NCF» cuando el envío está abierto.
- Antes de crear pregunta «¿Crear una factura real de RD$ …?».
- Arreglo: la ventana de confirmar salía detrás de Facturar (también la de referencia repetida). Escape cierra solo la pregunta.

**Archivos:** `_shared/factura-cajero.ts`, `infoplus-factura-enviar`, `infoplus-factura-preparar`, `taller-caja-factura.js` (`caja19`), `taller.html`, pruebas.

**Pruebas:** servidor 118, pantalla 145 (390 y 1280). Cajera, otro administrador y sin identidad: 423, sin registro y sin tocar Info Plus.

**Después de anular en Info Plus**
- El taller no se entera solo. Hay que marcar `caja_facturas.estado = 'anulada'` y devolver la prefactura del taller, si existe, a su estado anterior.
- El cuadre por banco solo cuenta «enviada» y «dudosa»; una «anulada» no entra.

**No comprobado:** que Info Plus acepte la factura por la API; si el NCF anulado se puede volver a usar.
**Regla:** una sola prueba, revisar, y luego la siguiente. Si sale «dudosa», no repetir.
