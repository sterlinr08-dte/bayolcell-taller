# «Facturar»: banco de cada transferencia o depósito, y PC en 3 columnas (rama, SIN PUBLICAR)

**Dueño (23-dic-2026):** los empleados la usarán más en PC; al cobrar por transferencia, elegir la cuenta de banco cuando esté confirmado; que el cuadre diga cuánto entró a cada banco, por transferencia o depósito.

- **Cobro:** «Transf.» y «Depósito» separados. Los dos piden banco, referencia y «Confirmado en el banco». Sin eso no se factura. Al cambiar de banco se quita la confirmación. En Info Plus los dos van con la forma 6; el tipo es del taller.
- **Cuadre** (`taller-arqueo.js` `arq8`, `infoplus-arqueo`): por banco, separa transferencia y depósito, con factura y referencia. Se guarda al cerrar. Usa el reparto que ya existía; no hay contabilidad paralela.
- **PC:** pendientes a la izquierda (siempre a la vista y con filtro), artículos al centro, cobro a la derecha.
- Migración `20261223160000` (columnas `tipo` y `confirmado`): **sin aplicar**. Va antes de actualizar las funciones.
- **Límite:** el cuadre solo se llena solo con lo facturado desde el taller. Con el envío apagado, el reparto se escribe a mano como hoy.
- **Pruebas simuladas:** servidor 58, facturar 101, cuadre 12. No probado con datos reales.
