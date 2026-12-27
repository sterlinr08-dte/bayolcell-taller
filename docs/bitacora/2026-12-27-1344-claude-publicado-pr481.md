# Publicado: ventana «Buscar artículo» en Factura (PR #481)

- Unido a `main` (`45fd991`) con el «Crea la función de sugerencias y publica la ventana de Factura» del dueño. Pasaron unit, chromium y webkit.
- En vivo: los 8 archivos de bayolcell.com son iguales a `main`. La página de entrada abrió 6 de 6 veces sin errores de JavaScript.
- En 3 de esas 6 cargas no bajó algún archivo de `cdn.jsdelivr.net` (iconos o `qz-tray`, el de imprimir). No viene de este cambio y puede ser de la red de esta máquina; ya se había visto en el PR #480.
- No verificado: la ventana con sesión real de cajera ni en un iPhone.
