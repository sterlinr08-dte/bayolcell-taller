# `codempleado` de la factura: el empleado asignado al cliente no llega por la API

**Encargo (por Duet, con el sí del dueño a esa pregunta: «Sí, pásaselo»):** preparar, sin publicar, que `codempleado` lleve el empleado asignado en la ficha del cliente; si no tiene, el vendedor. Si la API no lo trae, decirlo y dejarlo como está.

- **Dagoberto (pegado por el dueño en el chat de Duet):** `codempleado` = empleado asignado en mantenimiento de cliente; `codempleado2` = a quien se le calcula la comisión; `codempleado3` = quien digitó.
- **Resultado:** la guía pública de la API móvil no tiene ese dato: `ClienteModel` trae 19 campos y ninguno es de empleado. La consulta de clientes, según lo leído el 19-oct, manda solo código, nombre, cédula, RNC, teléfono, fecha y dirección.
- **No se cambió código.** `codempleado` sigue llevando al vendedor. `codempleado2` y `codempleado3` ya van como dice Dagoberto.
- **No verificado:** si la respuesta real trae un campo que la guía no muestra. Requiere una lectura con función temporal y el OK del dueño.
- **Pendiente:** preguntarle a Dagoberto en qué ruta y campo sale.
