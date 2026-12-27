# Contar billetes en el arqueo: opción A y qué pide Info Plus

- **Dueño, 26-dic-2026:** «A» (lista). Preguntó si el arqueo se va a guardar en Info Plus.
- **Guía pública de la API móvil (leída hoy, sin entrar ni probar):** existe `POST api/Arqueo`. Recibe los billetes (`detallearqueo2`: denominación y cantidad), tienda, cajera, fecha y hora, y también los totales: `fcon`, `fcre`, `ingreso`, `dsv`, `desembolso`, `transferencia`, `tarjeta`, `caja`, `venta`, `total`.
- **De arqueo solo hay tres rutas:** lista, uno por código y crear. No hay ruta para corregir ni anular, ni para pedir los totales antes de crearlo.
- **Sin saber:** si Info Plus calcula los totales o guarda los que se le manden, qué pasa si ya hay un arqueo de esa tienda y día, y cómo se corrige uno malo. Preguntar a Dagoberto antes de construir el envío.
- **Pendiente del dueño:** si la cajera ve el efectivo esperado y si el motivo es obligatorio.
