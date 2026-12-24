# El precio sale del nivel del cliente en Info Plus (`caja32`, `nivel1`), SIN PUBLICAR

- **Dueño, 24-dic-2026:** «el cliente creado infoplus ya trae su es cliente al por mayor / O final o extremo» y «Sí, te autorizo a leer el nivel de precio».
- **Lectura de prueba (solo GET):** 10 clientes. API móvil `Cliente?filtro=<código>&ultimoCreado=` (vacío) devuelve la ficha con `codnivelprecio`; con `true`, `false` o `0` no devuelve nada. Salieron niveles 2 y 3; ningún cliente «final» con código entre los leídos.
- **Info Plus tiene 4 niveles:** 1 Cliente Final, 2 Por Mayor, 3 Extremo y 5 RUTA - POR MAYOR. Los artículos no traen precio del 5: se cobra como Por mayor hasta que el dueño diga otra cosa.
- **Función temporal:** se usó `infoplus-cv-probe` (ya existía apagada) y quedó otra vez apagada: contesta 403.
- **Corrige la entrada «nivel-de-precio-del-cliente»:** el código solo basta para encontrarlo.
- **Rama:** `claude/nivel-del-cliente`, encima de `claude/factura-tres-fallas`.
- **Factura:** el servidor toma el nivel de la ficha; si no lo puede leer, no sigue. En la pantalla el cliente cambia cuando ya se sabe su nivel. En venta directa se puede escoger otro nivel, como estaba, y queda anotado.
- **Prefactura:** pone «Por mayor» mientras lee y lo corrige al llegar; guardar espera esa lectura. Si no se lee, avisa y queda en «Por mayor», como hoy.
- **`infoplus-clientes`:** contesta también el nivel de un cliente (`nivel_de`).
- **Pruebas simuladas en verde:** nivel-del-cliente 38 (nueva), factura-carro 124, factura-tres-fallas 71, facturar-pantalla 301, auditoria-pantalla 102, facturar-menu 52, prefactura-a-facturar 51, prefactura-precio-minimo, -confiable, -compacta e -instantanea, facturar-servidor 153, auditoria-servidor 76.
- **Al publicar, en orden:** funciones `infoplus-clientes`, `infoplus-factura-preparar`, `infoplus-factura-enviar`, `infoplus-facturas-taller`; después la pantalla.
