# Navarrete faltaba en «Despachar teléfonos»

**Dueño (foto, 28-dic-2026):** «No sale el almacén de Navarrete».

- **Causa:** la lista `ALMACENES_IP` de `taller-app.js` no tenía el 7. El 19-oct se agregó a otras dos listas y esta quedó atrás.
- **Cambio:** se agrega «Localidad Navarrete» (7). El Kardex la sumaba aparte; se quitó esa suma para que no salga repetida.
- **También la muestran ahora**, porque usan la misma lista: despacho de almacén, despacho rápido, registrar compra, ajuste rápido, cambio de IMEI y descontar pieza.
- **Servidor e historial de IMEI:** ya aceptaban el 7; no se tocaron.
- **Pruebas:** `despacho-navarrete.cjs`, 21 OK a 1280 y 390; `despacho-vendedores.cjs` OK. No se hizo ningún despacho real.
- **Estado:** rama `claude/despacho-navarrete`, **sin publicar**; falta el OK del dueño.
