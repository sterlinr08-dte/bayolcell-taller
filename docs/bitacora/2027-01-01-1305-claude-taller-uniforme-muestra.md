# 01-ene-2027 · Taller uniforme: muestra con tres pantallas y las ventanas (sin publicar)

- **Pedido del dueño:** «Los arreglos q le hicimos a factura y prefactura en la parte gráfica hazla al Sistema del taller Completo para que se vea uniforme».
- **Diagnóstico:** 31 pantallas retratadas a 390 y 1280. Se repite lo mismo: tarjetas con degradado, varios botones naranja o verdes juntos, pestañas de distinto color, cabeceras de ventana con unos 20 degradados distintos y letra menor de 13 px.
- **Hecho:** capa común `taller-uniforme.css`, que solo toca las pantallas con la clase `uni` en `taller.html` (hoy Inicio, Mi trabajo y Contabilidad) y la cabecera y los botones de las ventanas `.modal-box`. Mi trabajo usa la ficha de Atención: `taller-ui-atencion.css` ahora abarca las dos.
- **Para sumar otra pantalla:** ponerle la clase `uni`, decidir cuál es su único botón naranja y anotar sus pestañas en la regla de pestaña oscura.
- **Apagar:** `localStorage.bc_uni_off='1'` (la ficha de Mi trabajo va con `bc_uiord_off`).
- **No cambia:** datos, permisos, chat de WhatsApp, Factura, Prefactura.
- **Pruebas:** lo visible comparado contra `main` como dueño y como empleado, igual en las tres pantallas; `atencion-limpia`, `costos-ficha-devolucion`, `botones-que-responden`, `prefactura-dos-botones` y `factura-tres-fallas` pasan; con y sin modo ligero, sin errores.
- **Falta:** visto bueno del dueño, las demás pantallas por grupos, y verlo en un iPhone real. Las ventanas se cambiaron todas, pero solo se miró «Registrar gasto».
