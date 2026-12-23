# La factura sale a nombre de quien cobra

**Corrección del dueño:** «el nombre de la factura es a nombre de quien cobra. Yo pensé que tú habías entendido.» Ya lo había explicado; la IA lo puso por error como decisión pendiente.

- Antes `codempleado3` (cajero) iba vacío. Ahora lleva el código de Info Plus de quien inició sesión (`tecnicos.infoplus_codempleado`), el mismo que usa Prefactura. La cuenta del dueño usa el 6.
- Sale de la sesión en el servidor; la pantalla no lo puede cambiar. Sin código, no se factura y lo dice.
- La pantalla muestra «Cobra Yosmeiry» junto al total, y el ticket dice «Cobró».
- Archivos: `_shared/factura-cajero.ts` (nuevo), `_shared/factura-armar.ts`, `infoplus-factura-preparar`, `infoplus-factura-enviar`, `taller-caja-factura.js` (`caja15`).
- Pruebas: servidor 82, pantalla 107. Todas pasan.
- **No verificado:** que Info Plus respete ese campo cuando entra por la API.

Rama `claude/facturar-cajero`, sin publicar ni desplegar. El envío real sigue apagado.
