# Factura: el IMEI se elige en cada equipo, como en Prefactura (SIN PUBLICAR)

- Dueño (foto de Factura con dos celulares): «Para seleccionar los IMEI ese método no me gusta, no funciona bien. Vamos a hacerlo parecido a InfoPlus o como está en Prefactura». Rama `claude/imei-factura`.
- Antes: una sola casilla para todos los equipos. Fallas encontradas: el servidor devuelve los IMEI por código de menor a mayor y la hoja y el recibo los repartían por renglón, así que con dos modelos podían salir cambiados; el rechazado se quedaba puesto; al quitar un equipo su IMEI seguía; escanear arriba el IMEI de un equipo ya puesto agregaba otro.
- Ahora: botón en cada equipo (`Elegir IMEI` → `IMEI ···1234`, o `IMEI 1 de 2`). Abre la lista de Navarrete (`infoplus-imei-almacen`, la misma de Prefactura) y se abre sola al poner el equipo. Se toca, se escanea o se escriben los últimos 4. Al completar pasa al otro equipo que falte y se cierra.
- La cantidad manda (en Prefactura la cantidad sale de los IMEI): así no se cambia sola una prefactura jalada. Con cantidad 1, elegir otro lo cambia.
- Si Info Plus no confirma la lista, se escanea y el servidor lo comprueba como siempre.
- Solo pantalla: `taller-caja-factura.js` (`caja46`). No se tocó ninguna función del servidor ni la base. Al servidor le llega lo mismo que antes.
- Pruebas: nueva `factura-imei.cjs` (72, a 390 y 1280, con medidas), `facturar-pantalla` 327, `factura-buscador`, `factura-tres-fallas`, `facturar-menu`, `nivel-del-cliente`, `auditoria-pantalla` y `prefactura-a-facturar` pasan. Todo simulado: no se leyó Info Plus ni se hizo factura real. Sin probar en iPhone ni con lector real.
