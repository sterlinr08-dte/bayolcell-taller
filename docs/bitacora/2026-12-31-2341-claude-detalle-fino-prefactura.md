# Detalle fino de los artículos, todo en MAYÚSCULA y Prefactura con el diseño nuevo

**Pedidos del dueño:** «los artículos no están saliendo las fina descripciones», «Si» (construir el detalle y el diseño, enseñar antes de publicar), «ponerla todos los artículos en mayúscula» y «las letras queden horizontales».

**Causa:** Info Plus guarda el detalle («256GB», «Con aviso», «20W 2 puertos») en `referencia`, y Factura no lo leía. Dos artículos distintos podían salir con el mismo nombre.

**Qué cambió (rama `claude/detalle-fino`, SIN PUBLICAR):**
- Factura: nombre en negrita y detalle debajo en letra fina; también en la búsqueda directa, la ventana de IMEI y el ticket. Una prefactura hecha en Info Plus sin detalle lo completa del catálogo.
- Prefactura: el detalle va aparte, en letra fina. Lo guardado y lo impreso no cambian.
- Artículos siempre en mayúscula (antes solo la primera letra). Los nombres de personas siguen igual.
- El nombre usa todo el ancho: en celular el importe baja al lado del detalle; en PC el IMEI va debajo del nombre.
- Prefactura con las cinco directrices: fondos neutros, un solo naranja (Guardar), espacios de 8/16/32. En tableta el nombre ya no se aplasta.
- Servidor: `_shared/articulo-nombre.ts` (misma regla que `_ipDescCompleta`), usado por `factura-carro.ts` y `factura-cambios.ts`; `factura-armar.ts` lee `referencia`. Delivery, servicio, activación y recarga no llevan detalle.

**Falta para publicar (con su OK):** unir la rama y actualizar las Edge Functions `infoplus-factura-preparar` e `infoplus-factura-enviar`. Hasta entonces a Info Plus va el nombre sin detalle.

**Pruebas:** nueva `articulo-nombre.mjs`; ampliadas `factura-carro`, `factura-buscador` y `prefactura-linea-referencia`; ajustadas a mayúsculas `facturar-pantalla` y `prefactura-compacta`. Pasan las de Factura, Prefactura y buscador, menos `prefactura-boton-precio` y `prefactura-stock-otras`, viejas y pendientes de poner al día. Solo en Chromium; Safari se prueba en el PR. Capturas a 360, 390, 768, 1024, 1280 y 1440, con importes de millones, IMEI, descuento y prefactura guardada. Info Plus simulado: no se creó ninguna factura.
