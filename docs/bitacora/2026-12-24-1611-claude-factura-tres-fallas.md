# Factura: tres fallas corregidas (`caja31`), SIN PUBLICAR

- **Pedido del dueño** (mandado desde otra sesión, con su OK para enviarlo): corregir tres fallas del PR #476, sin publicar. Rama `claude/factura-tres-fallas`.
- **Las tres se reprodujeron antes de cambiar nada.**

1. **Cabecera del celular:** «Cobradas» y «Nueva» se encogían más que su texto a 430 y 500 px. Ahora no se encogen, el título va en su fila y los tres botones caben en una (360, 390, 430 y 500 px, con y sin prefactura).
2. **Venta que se perdía a los 10 s:** si se rechaza, pide confirmar la referencia o nunca llegó, espera arriba con su motivo y «Abrir». Vuelve con artículos, cliente, pagos y la misma clave. La que esté a medias toma su lugar arriba. La que queda en duda nunca vuelve: no se puede cobrar otra vez. Si el primer envío había llegado tarde, al cobrarla otra vez el servidor la frena y la pantalla muestra esa factura. El tope de 10 s sigue igual. Vive en memoria: al recargar la página se pierde, como la devuelta.
3. **Precio al quitar y agregar:** decide `aplicarCarro`. Por artículo, compara las unidades más caras de ahora con las que traía la prefactura; llevar menos sí se puede. Cubre dos líneas con precios distintos, subir la cantidad de la línea barata, el servicio y el delivery. La pantalla devuelve lo quitado a su línea con su precio. También se cerró el mismo hueco con «Cambiar precio al facturar» cuando el artículo no tiene mínimo guardado; con mínimo, y para el administrador, todo sigue igual.

- **Caso que ahora se frena:** quitar un servicio de RD$ 500 de la prefactura y agregar otro más barato. Lo hace el administrador.
- **Archivos:** `taller-caja-factura.js`, `taller.html`, `supabase/functions/_shared/factura-carro.ts` y pruebas (`factura-tres-fallas.cjs` nueva).
- **Sin tocar:** `main`, funciones en vivo, base de datos, permisos e Info Plus. Ninguna factura real.
- **Sin comprobar:** Safari (WebKit no está en este equipo y las pruebas de GitHub no incluyen Factura) y una factura real.
- **Al publicar:** volver a subir `infoplus-factura-preparar`, `infoplus-factura-enviar` e `infoplus-facturas-taller` (las tres llevan `factura-carro.ts`), y después la pantalla.
- **Pruebas simuladas en verde:** factura-tres-fallas 71, facturar-pantalla 301, auditoria-pantalla 102, facturar-menu 52, prefactura-a-facturar 51, factura-carro 109, facturar-servidor 153, auditoria-servidor 76 y prefactura-precio-minimo. «lento: el segundo precio no se pierde» falla a veces con el equipo cargado, también en la versión publicada.
