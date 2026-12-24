# Primera factura real creada desde el taller (prefactura 122424)

- **Dueño:** «Publícalo» (coordenadas) y foto del tercer intento, 24-dic-2026, 8:30 a. m.
- **PR #473 unido** a `main` (3dcce3a). La función `infoplus-factura-enviar` v11 ya estaba activa. El PR no disparó pruebas de GitHub (solo toca funciones, pruebas y documentos); las del servidor se corrieron a mano: todas pasan.
- **Resultado:** Info Plus contestó `Status 200 · "Se ha creado correctamente" · Data: null`. Aceptó la factura, pero **no dice el número**. El taller la dejó «dudosa» porque exigía el número.
- **No verificado todavía:** el número, el NCF, el comentario, el vendedor, la cajera y si la prefactura quedó facturada.
- **Sigue:** el dueño la busca en Facturar → Hechas → Buscar en Info Plus. No anularla hasta revisarla.
- **Propuesto, sin hacer:** con «creado correctamente», buscar el número solo; con `Status 400` dentro de un 200 (122422, 122423), marcar «rechazada» en vez de «dudosa».
