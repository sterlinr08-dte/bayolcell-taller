# Lectura de la configuración de Info Plus

**Autorización del dueño:** «Si», a la lectura con una función temporal (ver 2026-12-23-1532).

## Qué se hizo
- Función temporal `infoplus-config-sondeo-20261223`, solo lectura y con rutas fijas. Leyó permisos del usuario de la API, empleados activos, localidades, tipos de NCF y prefacturas y facturas de Navarrete del 20 al 23 de diciembre.
- Los datos de clientes se taparon antes de salir de la función.
- Al terminar se retiró (responde 410) y se borraron la clave temporal y las respuestas.
- No se creó ni se cambió nada en Info Plus. No se leyeron arqueos ni devoluciones.

## Qué se aprendió
En `REGLAMENTOS.md`, «Lo leído en Info Plus con datos reales».

## Pendiente
- Decidir si el taller avisa o frena cuando un artículo no tiene existencia. Hoy no lo revisa. Los servicios no llevan existencia y no deben frenarse.
- Decidir quién factura en Navarrete hoy (permiso `ventas_facturar`).
- Secuencia y vencimiento del NCF: no salen por la API; se ven en la pantalla de Info Plus.
- Preguntas a Dagoberto sobre `Factura` y `FacturaPuntodeVenta`.

Rama `claude/facturar-pendientes`, sin publicar. El envío real sigue apagado.
