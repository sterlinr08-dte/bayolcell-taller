# Código de Info Plus obligatorio en la ficha del empleado (pedido)

- **Pedido del dueño:** «Cuando yo registre en el taller la cajera, tengo que elegir obligatoriamente el código del empleado, para que si la pongo como cajera sepa en qué caja tiene que salir la factura. El nombre de la caja tiene que salir en la factura».
- **Encontrado:** la ficha ya guarda el código (`tecnicos.infoplus_codempleado`), pero se escribe a mano y es opcional. No existe el tipo «Cajera» y la sucursal también es opcional.
- **Info Plus:** `POST Factura` no tiene un campo de caja (ayuda pública de la API). Lo que identifica a la caja es el cajero (`codempleado3`) y la tienda (`codlocalidad`).
- **Estado:** nada construido. Falta que el dueño elija la opción.
