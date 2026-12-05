# Reglamento de microcopy aplicado a las pantallas de esta semana (05-dic-2026)

**Dueño:** «Recuerda la skill microcopy» (al preguntarle si se publicaba Cuentas por cobrar).

Reglamento: `DESIGN.md` «Reglamento de microcopy» y «Es un sistema, no un tutorial».
- Se quitaron las frases de ayuda en pantalla y pasaron a la ⓘ: `AYUDAS.cxc`, `etiquetaPrecio`, `hojaConteo` y `regaliaLote`.
- Avisos cortos y sin MAYÚSCULAS.

| Pantalla | Antes | Después |
|---|---|---|
| Cuentas por cobrar | «Lo que los clientes le deben según Info Plus, de mayor a menor. Toque un cliente…» | (en la ⓘ) |
| | «Datos de Info Plus · fecha · Solo lectura.» | «Info Plus · fecha» |
| | «TOTAL POR COBRAR» / «MÁS DE 90 DÍAS» (mayúsculas) | «Por cobrar» / «Más de 90 días» |
| | «30% del total» | «30%» |
| | «la más vieja: 126 días» | «126 días» |
| | «3 cliente(s) · RD$ … con este filtro» | «3 clientes · RD$ …» |
| | «Buscar cliente, código o teléfono» | «Cliente o teléfono» |
| | «No hay cuentas con este filtro.» | «Sin cuentas» |
| | «No se pudo cargar de Info Plus.» | «Info Plus no respondió.» |
| Etiquetas de precio | Botón «Etiquetas de precio (Info Plus)» | «Etiquetas de precio» |
| | Título «Etiquetas de precio · Info Plus» | «Etiquetas de precio» + ⓘ |
| | «Almacén: … Tamaño: …» | solo los dos selectores |
| | Nota «Precio normal de Info Plus. Para cambiar…» | (en la ⓘ) |
| | «Imprimir 1 de prueba» | «Prueba» |
| | «🖨️ N etiqueta(s) enviadas a la impresora.» | «N etiquetas enviadas» |
| | «Buscando los celulares en Info Plus…» | «Cargando…» |
| Hoja para contar (empleada) | «N artículo(s) con existencia. Elija la categoría e imprima…» | «N artículos» + ⓘ |
| | «Imprimir hoja para contar» | «Imprimir hoja» |
| Regalía | Título «Procesar regalía pascual 2026» | «Regalía pascual 2026» + ⓘ |
| | Párrafo «Solo salen los empleados activos…» | «N no aplica(n)» (detalle en la ⓘ) |
| | «Fecha de pago» | «Pago» |
| | «✅ Aplica a la regalía.» / «Marcado: NO aplica…» | «Aplica» / «No aplica» |
| | «Regalía pendiente (los que aplican)» | «Pendiente» |
| | Avisos largos de BHD y registro | «Archivo BHD descargado · N sin cuenta», «Regalía registrada: N» |
| Clave | «Mínimo 6 caracteres y al menos un número. Ej.: moca26. No use 123456…» | «6 o más caracteres, con un número» |
| | «A la contraseña le falta: …» / «Las contraseñas no coinciden.» | «Falta: …» / «No coinciden» |
| | «✅ Contraseña cambiada. Desde ahora entre con la nueva.» | «Contraseña cambiada» |

**Versiones:** `taller-app.min.js?v=20261205-micro1`, `bc-etiqueta-precio.js?v=20261205-ep2`, `bc-cxc.js?v=20261205-cxc2`.

**Pruebas:** todas pasan.
- cxc-infoplus 24
- etiqueta-precio 24
- hoja-conteo-imei 36
- regalia-aplica 24
- clave-nueva-reglas 22

Va en el mismo PR #435 que Cuentas por cobrar, sin publicar.
