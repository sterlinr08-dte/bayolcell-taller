# Pedido directo para Muse: arqueos y empleados de InfoPlus (solo lectura)

**OK del dueño:** «Sí, créalo y pruébalo», a crear en la base del taller el pedido directo que solo lee arqueos y empleados, y probarlo.

- **Base (en producción):** migración `20261228070000_muse_lectura.sql`: esquema privado `muse` con `pedidos`, `arqueos`, `empleados` y las funciones `pedir_arqueos`, `pedir_arqueo`, `pedir_empleados`, `ver_arqueos`.
- **Función de servidor nueva (en producción):** `muse-lectura`. Cada pedido lleva un boleto de un solo uso; no hay claves nuevas. `infoplus-arqueo` no se tocó.
- **Sin horario:** trabaja solo cuando se pide. Repetir en menos de 5 minutos usa la respuesta anterior; máximo 30 lecturas por hora.
- **Son dos pasos:** pedir y, unos segundos después, leer.

**Pruebas**
- Unos 5 segundos por pedido (4.7 a 5.0 s).
- AR1981 y AN96 (30-nov) iguales a los números que se habían revisado contra las fotos del dueño, incluido el sobrante de AN96.
- 26-dic: las tres tiendas. 27-dic: solo Navarrete tenía arqueo. 28-dic a las 6:46 a. m.: «Sin arqueo» en las tres, no RD$ 0.
- Número inexistente: «No se encontró». Empleados: 38.
- Sin boleto, con boleto falso y con la llave pública: rechazado.
- **No se comparó con la pantalla de arqueos** (pide sesión de un empleado) y no hay cuadres cerrados en el taller para comparar.
- Si el conector de Muse está en solo lectura, `pedir_*` falla; leer lo ya guardado sí se puede.

**Pendiente:** primer pedido de Muse; el dueño compara un día con la pantalla. Código en la rama de notas, sin unir a `main`.
**Vuelta atrás:** borrar el esquema `muse` y la función `muse-lectura`.
