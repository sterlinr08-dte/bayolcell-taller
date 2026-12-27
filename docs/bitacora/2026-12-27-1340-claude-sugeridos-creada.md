# Función `factura_sugeridos` creada y ventana de Factura a publicar

**Autorización del dueño (27-dic-2026):** «Crea la función de sugerencias y publica la ventana de Factura».

- Migración `20261227170000_factura_sugeridos.sql` aplicada en la base del taller. Solo lee `infoplus_ventas` y devuelve códigos.
- Comprobado: sin sesión responde 401; la puede llamar `authenticated` y no `anon`; exige el permiso `ventas_facturar`.
- Se publica la ventana «Buscar artículo» en Factura, las sugerencias y el bloqueo de existencia 0. Ninguna Edge Function cambia.
- No verificado: Safari real ni una sesión real de cajera en la pantalla.
