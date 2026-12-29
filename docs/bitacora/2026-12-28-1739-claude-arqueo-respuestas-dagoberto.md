# Arqueo desde el taller: respuestas de Dagoberto y primera comprobación

**Dagoberto (pegado por el dueño, 28-dic-2026):**
1. «solamente calcula el faltante o sobrante, lo demas hay que enviarlo.»
2. «no hay retorno de esos totales, hay que calcularlos leyendo los totales de factura al contado e ingresos.»
3. «esa parte se coloca manualmente» (no queda claro a qué parte se refiere).
4. «solamente se puede crear por api»: no se anula ni se corrige por la API.

**Comprobado (solo lectura, 6 arqueos ya guardados en `muse.arqueos` contra `infoplus_ventas`):**
- Contado + crédito del arqueo = ventas de la copia. En 4 da exacto; en los otros 2 la diferencia es igual a la permuta.
- Efectivo esperado = contado + cobros − devoluciones − transferencias − tarjeta − cheques − promoción: coincide en los 6.
- **Falta comprobar** que esos totales por forma de pago se puedan sacar de las facturas y los ingresos.

**Riesgo:** un arqueo mal creado no se deshace por la API. Hay que validar varios días antes de enviar el primero.
**Sin respuesta todavía:** si cierra el día, qué pasa si se manda dos veces, campos obligatorios y base de prueba.
**Siguiente paso propuesto:** función temporal de solo lectura que calcule los totales de días pasados y los compare con los arqueos reales. Espera el OK del dueño.
