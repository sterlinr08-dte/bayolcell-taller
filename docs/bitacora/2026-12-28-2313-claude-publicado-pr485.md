# Publicado: arqueo hacia Info Plus (apagado) y corrección de «Contar caja»

**Dueño:** «Publícalo». PR #485, commit `68a7c65`.

- **Base:** migración `caja_arqueos` aplicada. Tablas y función sin acceso para `anon` ni `authenticated` (comprobado).
- **Funciones:** `infoplus-arqueo-enviar` (nueva, v1) e `infoplus-arqueo` (v12). Sin sesión contestan 403. `infoplus-arqueo` lleva de `arqueo-armar.ts` solo `tiendasConEnvio`.
- **Interruptor `INFOPLUS_ARQUEO_ENVIO`: sin poner.** Apagado en las tres tiendas. No se creó ningún arqueo.
- **Plantilla `bayolcell_arqueo_faltante`:** sometida; PENDING en 4 líneas (principales de las tres tiendas y Servicio al Cliente). Las dos de «Al por Mayor» contestaron 404 y no se sometió. La función volvió al tapón y la llave se borró.
- **Antes de encender Santiago o Navarrete:** `avisar` toma la primera línea activa de la sucursal; debe elegir la principal (`sucursales.whatsapp`), porque «Al por Mayor» no tiene la plantilla. Moca solo tiene una línea.
- **Falta:** número del dueño en `config_taller.reporte_admin_tel`, aprobación de Meta y primer arqueo real en Moca con «4-dueno», con aviso y su sí. Después, borrar `tmp_arqueo`.
