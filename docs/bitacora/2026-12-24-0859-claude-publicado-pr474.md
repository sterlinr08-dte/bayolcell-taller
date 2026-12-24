# Publicado el PR #474: Facturar busca el número solo (`caja24`)

- **OK del dueño:** «Si siempre estás autorizada», a la pregunta de hacer el ensayo de lectura y, si salía bien, publicar.
- **Commit en `main`:** `914a6a4`. Pruebas de GitHub: 3 de 3. En vivo: `caja24`, archivo igual al de `main`.
- **Funciones activas:** `infoplus-factura-enviar` v12 e `infoplus-facturas-taller` v3, iguales al repositorio; sin permiso contestan 403. Sondeo temporal apagado (410).
- **Sigue:** el dueño confirma la 122424 (CO00101585) en Hechas y después la anula en Info Plus, antes de cerrar la caja de Navarrete. Luego se liberan la 122422 y la 122423. Cuando la anule: marcar `caja_facturas.estado = 'anulada'`.
- **Sin verificar:** la búsqueda automática en una factura nueva; si una factura ya incluida en un arqueo se puede anular.
