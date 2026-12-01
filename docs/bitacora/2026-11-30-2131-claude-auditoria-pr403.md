# Auditoría del PR #403 (Facturar PC + transferencias por banco + arqueo) — Claude

**Pedido del dueño:** «Excelente audítala y verifícala bien» (antes de publicar el PR #403). Después mandó 4 capturas del Arqueo de Caja de Info Plus (Navarrete: pestañas Datos Generales, Dinero, Detalle y Depósito).

## 1. Pruebas con datos reales de Info Plus (copia temporal de prueba, solo lectura; ya desactivada, 410)
**Arqueo AR1981 contra la foto del dueño:** efectivo 73,650 · transferencias 28,950 · promoción 7,500 · total 110,100 · contado 105,200 · crédito 6,950 · cobros 24,900 · devoluciones 20,000 · billetes 73,650 · cajera Yeilin: todo igual.
AN96 (Navarrete) marca 10 de diferencia; MA1271 (Moca) cuadra; números de arqueo falsos o con «; DROP» se rechazan.

**Facturar, 14 casos sobre la prefactura 120993 (Navarrete, RD$1,000):**
- Listos: todo en efectivo; 600 efectivo + 400 Popular; 500 efectivo + 500 equipo.
- Bloqueados con su mensaje: transferencia sin banco, sin referencia o con banco falso; falta o sobra dinero; equipo sin descripción; 3 transferencias; monto negativo; forma no permitida.
- Rechazadas: Santiago (otra tienda) y una prefactura que no existe.

Al navegador solo llegan los últimos 4 dígitos de las cuentas. Nada se envió a Info Plus y no se gastó ningún NCF. CI en verde.

## 2. Correcciones por las capturas de Info Plus (arqueo)
- En la pestaña **Detalle** de AN96, Info Plus muestra «Total Ing. General 47,690 · **Sobrante 10.00**».
- En la pestaña **Depósito**, «**Disp. Depositado 45,500**»: solo el efectivo contado, porque las transferencias ya están en el banco.
- Por eso:
  - **Efectivo** = lo contado en billetes (AN96: 45,500). El campo `venta` (45,490) es lo que esperaba el sistema y ahora va como `efectivo_sistema`.
  - **«Para depositar» pasa a «Efectivo a depositar»** = efectivo − fondo de caja. Antes era total − promoción e incluía las transferencias, lo cual estaba mal. AR1981 queda en 73,650, no en 102,600.
  - «Diferencia» pasa a **«Sobrante» / «Faltante»**, como en Info Plus. Aparece en la pantalla y en el ticket.
  - Las transferencias llevan la nota «(ya en el banco)». El conteo de billetes dice «El sistema esperaba X» cuando no coincide.
- **No verificado:** si el fondo de caja va incluido en los billetes contados (en los 3 arqueos revisados el fondo es 0).

## 3. Correcciones de la revisión de código (agente revisor independiente)
1. Una consulta que llega mientras otra está en camino ya no se pierde: se repite al volver con lo último que tocó la cajera.
2. Una respuesta vieja (otra prefactura o la ventana cerrada) ya no se pinta.
3. Los pagos se quedan como los escribió la cajera; del servidor solo se toman la primera vez. Antes se podía borrar la referencia o una fila entera.
4. Cualquier cambio (banco, forma, monto, referencia, equipo, quitar o dividir) apaga «Facturar» hasta que el servidor vuelva a revisar.
5. Tocar dos veces la papelera ya no borra el pago equivocado.
6. Teclado:
   - Esc dentro de un campo solo sale del campo; con el campo cerrado cierra la ventana.
   - Alt+1–4 ya no funciona dentro de un campo, así no rompe los códigos Alt como Alt+0241 (ñ).
   - Ahora usa la tecla física, así que también funciona en Mac.
7. Los campos de monto, referencia y equipo miden 48 px, según la regla del dueño (antes 46 px).
8. Arqueo: tocar rápido A y luego B ya no deja en pantalla el detalle de A.
9. Arqueo en iPhone: respeta la barra de inicio (safe area).
10. Si dos cuentas de banco terminan en los mismos 4 dígitos, llevan un número extra y no se confunden.

## Archivos y despliegues
- `taller-caja-factura.js` (v caja5), `taller-arqueo.js` (v arq2), `taller.html`.
- Funciones Edge: `infoplus-arqueo` v2 e `infoplus-factura-preparar` v5, ya desplegadas. Siguen siendo solo de lectura y vista previa.
- Sondeo `infoplus-sondeo-temporal` desactivado (v34, responde 410).
- Prueba de pantalla: Playwright a 1440 y 390 px. Ningún botón mide menos de 44 px y no hay desplazamiento horizontal. Captura: `img/2026-11-30-arqueo-sobrante.png` (datos de ejemplo del caso AN96).
- Rama `claude/facturar-pc`, PR #403. **No publicado.**

## Pendiente
- Que el dueño diga «Publícalo».
- Dagoberto:
  - si el fondo de caja va dentro de los billetes;
  - qué es «permuta» (¿intercambio de equipos?);
  - cómo saber si una prefactura ya se facturó;
  - cómo guarda Info Plus el banco y la referencia al crear la factura.
- La pestaña Depósito de Info Plus permite repartir el depósito por cuenta (Cuenta/Tipo/Monto). Sirve de modelo para el paso 3, el cuadre diario por banco.
