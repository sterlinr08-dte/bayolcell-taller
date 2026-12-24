# Auditoría de Facturar y Arqueo: cinco correcciones (SIN PUBLICAR)

**Autorización:** «Pásalas todas» (dueño, en el otro chat). Solo prepararlas: ni «Publícalo», ni migraciones, ni factura de prueba.

| # | Qué cambia |
|---|---|
| 1 | Cada empleado ve y cierra solo el arqueo de su sucursal (servidor: lista, detalle, cierre). Administradores, todas. Sin sucursal, ninguna |
| 2 | Reabrir un cuadre: solo administrador, con motivo; el cierre anterior queda en `caja_cuadres_historial` |
| 3 | Aviso «posibles facturas atrasadas» en la lista y en el arqueo: número, monto, día aproximado y cómo cuadraría sin ellas |
| 4 | Facturar → «Hechas» (15 días): reimprimir copia y resolver las que quedan en duda |
| 5 | El comentario de la prefactura pasa a la factura, después de «Facturado desde el taller» y las referencias (máx. 250) |

**Regla del punto 3.** Info Plus no da la hora de creación. Numera seguido entre tiendas: si el día del medio de las 20 facturas vecinas es posterior y hay al menos 6 con número menor y fecha posterior, es atrasada. Sobre los datos reales (solo lectura) da CO00101495 → 22-dic, CO00101531 y CO00101574 → 23-dic, RD$ 14,850.00. Usa la copia de ventas, que se actualiza cada hora. Solo contado (CO).

**Regla del punto 4.** Buscar no cambia nada. Se confirma solo un número que el servidor encontró (misma tienda, día, artículos, cantidades y total) y que nadie más usa. Liberar para facturar de nuevo: solo administrador, con motivo, y solo si Info Plus contestó y no aparece.

**Archivos:** migración `20261224010000_caja_auditoria.sql` (nueva); `infoplus-arqueo`, `infoplus-facturas-taller` (nueva), `infoplus-factura-enviar`, `_shared/factura-armar.ts`, `_shared/factura-buscar.ts` (nuevo); `taller-arqueo.js` (`arq10`), `taller-caja-factura.js` (`caja21`), `taller.html`.

**Orden al publicar**
1. Migraciones `20261201030000` y `20261224010000`, en sentencias pequeñas. Tienen `revoke`, que el conector puede retener: comprobar en el catálogo que `anon` y `authenticated` no pueden ejecutar `caja_reabrir_cuadre` ni `caja_facturas_atrasadas` antes de seguir.
2. Funciones `infoplus-arqueo` (ahora lleva `_shared/factura-cajero.ts`), `infoplus-facturas-taller`, `infoplus-factura-enviar`, `infoplus-factura-preparar` y `infoplus-prefacturas-pendientes` (llevan `factura-armar.ts`).
3. La página.
Si la función de enviar va antes que la migración, no guarda y no envía.

**Pruebas:** servidor nuevo 55, pantalla nueva 67 (390, 1280 y 1600), Facturar servidor 118 y pantalla 145, cuadre 12, menús 36 y 51. Migraciones corridas dos veces en una base local desechable.

**No comprobado**
- Si la API devuelve hoy en AN116 el contado de 134,850.00 (como Info Plus Web) o el anterior. El aviso sirve para los dos casos y, si no puede saberlo, no lo dice.
- Que Info Plus guarde el comentario en la factura, y que `contrato` venga al leer una prefactura.
- La búsqueda, contra ventas reales de diciembre (solo lectura): 30 de 44 prefacturas del taller tienen una factura idéntica; las líneas en RD$ 0 sí vienen. Una factura sin foto del ticket nunca se libera.
- Resolver una factura en duda real: todavía no hay ninguna.
- La copia no lleva lo recibido ni la devuelta: no se guardan.

**Ajuste antes de publicar (dueño: «Sí, publícalo», dejando el aviso de atrasadas solo para administradores).** El servidor ya no consulta ni devuelve las atrasadas a quien no es administrador, ni en la lista ni en el arqueo. Pruebas: servidor 56, pantalla 69 (390, 1280 y 1600), Facturar servidor 118, cuadre 12. El dueño confirmó con fotos de Info Plus Web que AN116 muestra Factura Contado RD$ 134,850.00.
