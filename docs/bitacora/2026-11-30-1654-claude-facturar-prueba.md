# Claude: «Prueba si podemos facturar» (30-nov-2026)

## Qué se revisó
- La API de Dagoberto (`apicliente`) **no tiene ruta para crear facturas**. Solo escribe Ajuste, Artículo, Despacho, Prefactura y Compra (bitácora del 25-nov, 20:52).
- La que **sí** factura es la API móvil, `api.infoplusplatinum.com` (`POST Factura`, `FacturaPuntodeVenta`, `Devolucion`; `FacturaModel` con seriales, NCF y formas de pago; bitácora del 25-nov, 21:00).
  - Pide `POST api/Login` con un usuario de Info Plus.
- Prueba hecha con `infoplus-sondeo-temporal` v4:
  - **no existen** los secretos `INFOPLUS_MOVIL_USUARIO` ni `INFOPLUS_MOVIL_CLAVE`;
  - no se intentó el Login y no se envió nada a Info Plus.
  - La función volvió a quedar apagada (v5, 410) y se borró la respuesta de `net._http_response`.

## Falta (lo hace el dueño o Muse con su OK)
1. Crear en Info Plus el nivel «SISTEMA TALLER» (Factura, Factura Tablet, Prefactura) y el usuario `sistema@<dominio>` con localidad TALLER BAYOL. Ver la bitácora del 25-nov, 22:00.
2. Guardar `INFOPLUS_MOVIL_USUARIO` y `INFOPLUS_MOVIL_CLAVE` en los Secrets de Supabase. Nunca por el chat.
3. Con eso: probar solo el Login y una lectura.
4. Facturar de prueba requiere el OK expreso del dueño, por el NCF/e-CF real: una factura mínima que él apruebe, o el ambiente de prueba si Dagoberto lo tiene.
