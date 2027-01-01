# 01-ene-2027 · Prefactura: dos botones con letrero y el vendedor se conserva (sin publicar)

- Pedido: «quita las dos [impresoras], y agregar un botón guardar y otro botón guardar e imprimir».
- Botones: Cancelar · Guardar · Guardar e imprimir, en una fila en el celular. En Navarrete, con permiso de facturar, «Facturar» va debajo (antes escondía «Guardar e imprimir»).
- «Guardar e imprimir» en una guardada sin cambios solo imprime: así no se vuelve a mandar a Info Plus ni por WhatsApp al cliente. En una facturada dice «Imprimir».
- Vendedor: la lista del administrador no trae a todas las empleadas; al abrir la prefactura de otra quedaba «Sin vendedor» y al guardar salía con el código 6. Ahora se agrega y se conserva (`_rpPonerVendedor`), también al cancelar y deshacer.
- El aviso al abrir ya no nombra un botón que no existe: «Prefactura N abierta».
- Archivos: `taller-prefactura.js/.css`, `bc-prefactura-pro.css`, `bc-movimientos.js`, `taller-app.js`.
- Pruebas (datos inventados, 360, 390 y 1280): `prefactura-dos-botones` nueva 62, `cancelar` 162, `prefactura-a-medias` 60, `prefactura-a-facturar` 51, `prefactura-compacta` 49, `prefactura-existencia-cero` 28, `prefactura-linea-referencia` 22.
- Pendiente: el sí del dueño para publicar. Revisado en el historial (solo lectura): de noviembre en adelante ninguna prefactura hecha por una empleada quedó con el código 6; hay 4 anteriores, sin causa comprobada.
