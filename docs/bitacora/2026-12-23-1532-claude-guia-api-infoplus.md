# Guía de la API de Info Plus y prueba de cxp

**Pedido del dueño:** «Puedes entrar e ir viendo cómo es la logística de infoplus».

## Qué se hizo
- Se leyó la guía pública de la API móvil (`/Help`), sin usuario ni clave y sin consultar datos de las tiendas.
- Lo aprendido está en `REGLAMENTOS.md`, «Cómo factura Info Plus».

## Preguntas nuevas para Dagoberto
1. ¿La factura de mostrador se crea con `Factura` o con `FacturaPuntodeVenta`? ¿Cuál entra a caja y al arqueo?
2. ¿Qué hace `actualizarpago`? ¿Corrige el pago de una factura guardada?
3. Con dos transferencias a bancos distintos en una factura, ¿dónde va el segundo banco?

## Prueba de cxp (con el sí del dueño, solo lectura)
- Después del cambio de Dagoberto, `cxp` falla con «Input string was not in a correct format.» en todo rango con datos; un rango vacío responde bien.
- Ninguna pantalla del taller la usa.
- La función temporal `infoplus-cxp-sondeo-20261223` quedó retirada (responde 410).

## Estado
Rama `claude/facturar-pendientes`, sin publicar. Nada creado ni cambiado en Info Plus. El envío real sigue apagado.

## Falta
- Las respuestas de Dagoberto y volver a probar `cxp`, avisando antes.
- Leer con datos reales permisos, empleados, tiendas y secuencias de NCF: pide aviso y el sí del dueño.
