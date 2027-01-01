# 01-ene-2027 · Factura: «Cobrar» con la impresora y su animación (sin publicar)

- Pedido: «Vamos hacer lo mismo en factura lo de cobrar más el logo de la impresora».
- «Cobrar e imprimir» pasa a «Cobrar» con el icono de la impresora; el nombre completo queda como ayuda y para lectores de pantalla. Los dos botones miden igual. El naranja sigue siendo el que imprime; F9 y Ctrl+Enter no cambian.
- La hoja sale mientras dice «Enviando» o «Comprobando», al terminar en «Imprimir otra vez» y al reimprimir desde Cobradas. «Reducir movimiento» la apaga.
- No cambia nada del cobro ni de lo que se manda a Info Plus.
- Archivos: `taller-caja-factura.js`, `bc-movimientos.js`, `taller-prefactura.js`, `taller.html`.
- Pruebas con servidor simulado y datos inventados (360, 390, 1000 y 1280): `factura-cobrar-impresora` nueva 41, `facturar-pantalla`, `factura-tres-fallas` 106, `factura-imei` 100, `cancelar` 162, `auditoria-pantalla` 102, `facturar-menu` 52, `prefactura-a-facturar` 51, `prefactura-dos-botones` 80. No se hizo ninguna factura real.
- Pendiente: el sí del dueño para publicar.
