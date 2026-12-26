# El cliente de Info Plus ya trae su nivel de precio

- **Dueño, 24-dic-2026:** «Algo importante el cliente creado infoplus ya trae su es cliente al por mayor / O final o extremo».
- **Hoy:** Factura (`factura-armar.ts` y la pantalla) y Prefactura ponen «Por mayor» a todo cliente con código. Un cliente «final» o «extremo» sale con el precio que no es.
- **Causa:** la consulta `apicliente…/api/cliente` no manda el nivel (comprobado el 19-oct-2026).
- **Dónde está (guía pública, no probado con datos):** API móvil, `GET api/Cliente?filtro=…&ultimoCreado=…` → `ClienteModel.codnivelprecio`. Falta ver qué valores acepta `ultimoCreado` y si llega lleno.
- **Falta su sí:** una lectura de prueba en Info Plus. No crea ni cambia nada, pero necesita una función temporal en el servidor.
- **Después:** el servidor decide el nivel del cliente, en Factura y Prefactura; si no lo puede leer, no adivina. La elección manual del nivel en venta directa se queda como él la aprobó.
