# Caja: paso 2 (envío real, APAGADO) y paso 3 (cuadre diario con reparto por banco) — Claude

**Pedido del dueño:** «Ok, empieza el paso 2 y 3». Eligió:
- **«A · Todo listo, envío apagado»**: el envío real se construye, pero queda apagado hasta tener las respuestas de Dagoberto y la primera factura de prueba aprobada.
- **«A · Reparto al cerrar»**: al cerrar el cuadre, la cajera reparte el total de transferencias de Info Plus entre los bancos, como en la pestaña «Depósito» de Info Plus.

Se recomendó usar el modelo más capaz (dinero).

## Fase 0: lo que ya había
- `infoplus_ventas`: copia de las ventas de Info Plus (71 mil líneas), sin forma de pago ni banco.
- `recepcion_prefacturas`: prefacturas creadas en el taller.
- No había registro de facturas del taller, ni bloqueo de duplicados, ni cuadre guardado.
- Permisos: `app_actor_tiene_permiso` busca la clave en `roles_taller.permisos` y en `permisos_extra`, así que `ventas_facturar` funciona sin lista fija. `app_actor_identity()` devuelve `actor_type` y `actor_ref_id` (de ahí sale el nombre en `tecnicos`).
- La API de arqueo no trae la lista de facturas (`detallearqueo` vacío), ni `horainicial`/`horafinal`.

## Base de datos (migración `20261201020000_caja_registro_cuadre.sql`, aplicada)
- `caja_facturas`: una fila por envío. Estados: enviando, enviada, dudosa, rechazada, anulada.
  - **Bloqueo:** índice único parcial por prefactura mientras el estado sea enviando, enviada o dudosa.
  - Probado en una transacción que se deshizo:
    - un segundo envío vivo queda bloqueado;
    - tras un rechazo se puede reintentar;
    - una factura «dudosa» sigue bloqueada.
- `caja_factura_pagos`: forma, código de Info Plus, monto, últimos 4 dígitos de la cuenta, banco, referencia y detalle.
  - La pareja cuenta + referencia **no** es única a propósito, porque una transferencia puede pagar dos prefacturas. El envío avisa y pide confirmar.
- `caja_cuadres`: foto del cuadre con los nombres de Info Plus:
  - efectivo y efectivo del sistema;
  - transferencia, tarjeta, cheques, fondo, promoción y total;
  - Factura Contado, Factura Crédito, Cobros, Total DSV y Desembolsos;
  - Total Ing. General, Total Venta General y Sobrante (negativo = Faltante);
  - efectivo a depositar;
  - `banco_reparto`, la copia del arqueo, la nota, y quién cerró y cuándo.
- RLS encendido y sin políticas: solo el servidor lee y escribe. Los avisos de Supabase («RLS sin políticas») son esperados.

## Funciones del servidor
- **`_shared/factura-armar.ts`** (nuevo): el mismo armado de la factura para la vista previa y para el envío, así no pueden decir cosas distintas.
  - Probado con una copia temporal contra la prefactura real 120993: efectivo listo, 600 + 400 Popular listo, transferencia sin referencia con su error, y Santiago rechazada. La copia ya está desactivada (410).
- **`infoplus-factura-preparar` v6**: usa el armado compartido. Sigue sin ningún POST a Factura.
- **`infoplus-factura-enviar` v1** (nueva): **APAGADA**. Solo envía si el secreto `INFOPLUS_FACTURA_ENVIO` vale «encendido». **Ese secreto no se creó.** Apagada, contesta 423 y no escribe nada.
  - Cuando se encienda:
    - rearma todo en el servidor;
    - toma a la cajera de la sesión;
    - pone el bloqueo y guarda los pagos;
    - hace el POST a `Factura` con 25 s de espera.
  - Si Info Plus rechaza claro (4xx), queda «rechazada» y se libera el bloqueo.
  - Si no contesta a tiempo, da 5xx o una respuesta ilegible, queda «dudosa» y bloqueada hasta revisarla a mano, porque la API no anula.
- **`infoplus-arqueo` v3**:
  - Permisos: ver = admin, «Cierre de caja» o cajera; **cerrar = solo admin o «Cierre de caja»**.
  - `accion:'cerrar'` valida que el reparto sume igual a las transferencias de Info Plus, que no haya montos negativos y que cada banco exista en Info Plus.
  - No se puede cerrar dos veces.
  - Al ver un arqueo cerrado, avisa si Info Plus cambió algún número después del cierre.
  - Devuelve las transferencias cobradas desde el taller por banco (vacío mientras el envío esté apagado). Si suman más que Info Plus, la pantalla lo avisa.
- Prueba sin sesión: las tres funciones arrancan y contestan 403. **No probado con una sesión real de cajera ni de administrador.**

## Pantallas
- **Arqueo** (`taller-arqueo.js` v arq6):
  - Nueva pestaña **«Depósito y cierre»**: efectivo a depositar, una casilla RD$ por banco (48 px, letra de 16 px), «Falta repartir / Se pasó / Suma igual», nota opcional y botón **«Cerrar cuadre»** (54 px). El botón solo se enciende si el reparto suma igual.
  - Ya cerrado: el reparto y «Cerrado por … · fecha».
  - Arriba, pastilla «Cerrado» y aviso rojo si Info Plus cambió algo después del cierre.
  - En celular, las 4 pestañas van en 2 × 2.
  - El ticket imprime el reparto por banco y quién cerró.
- **Facturar** (`taller-caja-factura.js` v caja6):
  - El botón llama al envío real.
  - Mientras esté apagado, muestra «El envío real a Info Plus todavía está apagado… Facture esta prefactura en Info Plus.»
  - Si el resultado es «dudosa», el botón queda bloqueado.
  - Si la referencia se repite, pide confirmar.

## Pruebas
- Playwright a **1280 y 390 px** con datos de ejemplo: el reparto 1,500 + 700 = 2,200 enciende el botón; con un faltante de 700 queda apagado. El cierre muestra el reparto y quién cerró.
- Ningún control mide menos de 44 px. Las casillas miden 48 px con letra de 16 px. No hay desplazamiento horizontal.
- Se corrigió un choque: el botón «Cerrar cuadre» tenía el mismo id que la ✕ de la ventana.
- Capturas: `img/2026-12-01-cuadre-cierre.png` y `img/2026-12-01-cuadre-cerrado-390.png`.

## Pendiente
- Que el dueño diga «Publícalo».
- Probarlo con una sesión real.
- Dagoberto:
  - cómo marca Info Plus la prefactura facturada;
  - si pone el NCF solo;
  - en qué campo va la cajera;
  - si la factura de la API entra al arqueo;
  - formato exacto del POST `Factura` y de su respuesta (`codfactura`, `ncf`).
- Después, la **primera factura de prueba con el OK expreso del dueño**. Solo entonces se crea el secreto `INFOPLUS_FACTURA_ENVIO=encendido`.

Rama `claude/caja-registro-cuadre`. Sin publicar.
