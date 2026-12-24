# REGLAMENTOS — BAYOL CELL (taller)

Reglas del dueño que el sistema debe cumplir siempre. Se agregan al final; nunca se borra una regla sin su OK.
La bitácora dice cuándo y por qué se escribió cada una.

## 1. Prefactura e IMEI (dueño, 22-oct-2026)

1. **Quién decide si un artículo lleva IMEI es Info Plus, no el nombre.** Un artículo pide IMEI si Info Plus tiene
   alguna serie registrada de ese código (en las compras sincronizadas o en la lista de series de cualquier almacén).
   La palabra «celular» en el nombre no basta. Solo si Info Plus no responde se decide por el nombre, como antes.
2. **Sin IMEI no se factura ni se prefactura un artículo con serie.** La cantidad de la línea es la cantidad de IMEI.
3. **Un IMEI escrito a mano tiene que existir en Info Plus**, estar en el almacén de la prefactura y ser de ese
   artículo. Si no, no entra y el sistema dice por qué (no existe, está en otro almacén, es de otro artículo).
   Los IMEI elegidos de la lista o encontrados por el buscador ya vienen comprobados.
4. **Con el IMEI completo se encuentra el artículo** (buscador «Buscar o escanear»): al agregarlo, el IMEI queda en su línea.
5. **Nunca se muestra un IMEI de otro almacén** en la lista «IMEI en <almacén>»; si Info Plus no cuadra con la
   existencia, la lista sale vacía y se escanea o escribe.

6. **Vendedor y almacén fijos por empleada.** El Vendedor de la prefactura es el código de empleado de Info Plus de
   quien está conectada (`tecnicos.infoplus_codempleado`: Michelle 748, Kenifer 1020, Yosmeiry 1192, Loribel 249) y
   queda bloqueado; el Almacén es el de su sucursal, también bloqueado. Solo el administrador puede cambiarlos.
   Una empleada sin código ve un aviso «usuario no enlazado» y el administrador le asigna el código en su ficha.

7. **Enviar la prefactura por WhatsApp** (dueño, 22-oct-2026): botón «Enviar por WhatsApp», nunca automático. Sale por la
   línea de la sucursal del almacén: Santiago → Reparación, Navarrete → Principal, Moca → Reparación; cliente mayorista →
   «Al por Mayor» donde exista. Si el cliente escribió en las últimas 24 h, va el texto con el PDF; si no, va la plantilla
   aprobada por Meta «bayolcell_prefactura». El mensaje queda en el chat del CRM de esa línea.
8. **El cliente se guarda por su número de WhatsApp** (tabla `clientes`), sin importar la sucursal, y cada prefactura queda
   ligada a él (`cliente_id`). Su historial de compras se ve en la ficha del cliente, pestaña «Compras».
9. La lista «Prefacturas realizadas» no va en la pantalla de Prefactura (dueño, 22-oct). Para reabrir una, la píldora
   «Prefacturas» o la ficha del cliente.

## 2. Descuentos en la prefactura (dueño, 22-oct-2026)

1. El descuento **por línea es en por ciento** y tiene un **tope** que se pone en Configuración → Datos del taller
   («Descuento máximo en la prefactura (%)»). Si no se pone, es **10 %**.
2. Hay además un **descuento en pesos (RD$) sobre toda la prefactura**. Va a Info Plus en la cabecera: `descuento`
   es un **por ciento** sobre el subtotal (comprobado con la prefactura 118930: 500 se tomó como 500 %). Info Plus
   **tampoco aplica el % de cada línea** (2.ª prueba, 22-oct). Por eso TODO el descuento (líneas + pesos) se manda a la
   cabecera como un solo % y las líneas van con porcentaje 0; `descuentototal` lleva los pesos totales. En Info Plus
   sale como «Descuento %». El % por línea y los RD$ son solo la forma de escribirlo en el taller.
3. Líneas + pesos **no pueden pasar del tope** (% del subtotal). El sistema recorta y avisa cuánto queda disponible.
4. **Al modificar una prefactura ya enviada, Info Plus no cambia la cabecera**: ni el descuento ni el comentario
   (comprobado con la 118931 y la 118932, 22-oct). Si hay que cambiar descuento o comentario, se anula en Info Plus y se
   crea una nueva, hasta que Dagoberto lo arregle.

## 3. Comentario de la prefactura (22-oct-2026)

- El comentario se guarda en el taller, sale al imprimir y se manda a Info Plus **en los dos campos, `contrato` y
  `comentario`**, con el mismo texto (23-oct-2026: al quitar `contrato` dejó de salir en la Factura; el dueño confirmó el
  24-oct que con los dos vuelve a salir). No volver a dejar `contrato` vacío.
- **Toda prefactura del taller lleva el comentario fijo «bayolcell.com:»** seguido de lo que se escriba (dueño, 22-oct),
  para identificar en Info Plus que se hizo desde el taller.
- Cliente de contado (cód. 1): el nombre va como «CONTADO <nombre>». La API solo toma `nombre`; cédula y teléfono
  no llegan (probado 22-oct). Pedir a Dagoberto los campos si se necesitan.

## 4. Redacción de avisos y textos (dueño, 22-oct-2026)

- Avisos **cortos, profesionales y que informen**, sin redundancias ni instrucciones de más. Una o dos frases.
  Ejemplo aprobado: «Esta prefactura no se modificará en Info Plus. Los cambios quedan solo en este sistema.»

- **Orden de formularios y ventanas (24-oct-2026):** etiquetas en minúscula normal (nunca MAYÚSCULAS), textos formales y
  cortos en usted sin paréntesis explicativos, casillas en fila con su texto dentro de una tarjeta de 48 px, campos 48/16 px,
  botón principal 54 px. Detalle en `DESIGN.md §4b` (igual en los 3 proyectos). Se aplica a toda ventana nueva y a las
  existentes cuando se toquen.

## 5. Reglas generales que ya regían

- Datos de Bayol salen solo de su Info Plus; escribir en Info Plus exige autorización expresa del dueño.
- Publicar a `main` solo con «publícalo» (vale para esa entrega). Secretos nunca en el repo, el chat ni la bitácora.
- Todo lo que se toca mide ≥44 px; campos 48 px con letra 16 px; se mide con Playwright a 390 y 1280 px.

## Accesos al facturar (dueño, 23-dic-2026)

| Quién | Qué hace | Qué no hace |
|---|---|---|
| **Empleados** | Hacen la prefactura | No facturan |
| **Cajera** (entra una nueva en 2027; será la única que factura prefacturas) | Busca la prefactura, la jala, ve el monto, pone la forma de pago, guarda e imprime | No modifica nada: ni precio, ni artículos, ni nivel |
| **Administrativos** | Facturan directo, agregan artículos y modifican lo que sea | — |

1. En el taller: cajera = `ventas_facturar`; cambiar = `ventas_facturar_precio` o administrador. El servidor lo revisa, no solo la pantalla.
2. Factura **directa** (sin prefactura): hoy los administrativos la hacen en Info Plus; la pantalla del taller no la tiene.
3. Permisos de Info Plus vistos en el usuario del dueño: Factura, FacturaPV, CobrarFactura, Prefactura, CambiarEmpleado, CambiarPrecios, ModificarFactura, NoRevisarPrecioMinimo, FacturarConExistenciaNegativa, Arqueo, CierreXZ, CierreFactura. **Los de los demás usuarios no se han leído.** Propuesta para la cajera, por confirmar con Dagoberto: cobrar, sin CambiarPrecios, ModificarFactura, NoRevisarPrecioMinimo ni FacturarConExistenciaNegativa.

### A nombre de quién sale la factura (dueño, 23-dic-2026)

> «El nombre de la factura es a nombre de quien cobra.»

- El cajero es quien inició sesión y cobra. Yosmeiry sale con su código 1192; el dueño, con el 6. No se elige en la pantalla.
- El vendedor es otro dato y viene de la prefactura.
- Quien no tenga código de Info Plus en su ficha no puede facturar. Hoy le falta a Yves.
- En Info Plus va en `codempleado3`. No está comprobado que la API lo respete, porque entra con el usuario del dueño: se verá con la primera factura real.

### Quién comisiona (dueño, 23-dic-2026)

> «Quien cobra es cajera, pero quienes comisionan son los vendedores.»

- La comisión por ventas va siempre al vendedor de la prefactura (`codempleado2`), nunca a quien cobra (`codempleado3`).
- Los reportes del taller ya usan el vendedor: ventas con `infoplus_ventas.codempleado` e ingresos con `CodigoVendedor`. Ninguno lee `codempleado3`.
- Una prefactura sin vendedor no se factura.
- Si alguien vende y también cobra, sale en los dos datos y comisiona como vendedor.
- Con la primera factura real hay que comprobar que la API de consulta devuelva al vendedor en `codempleado`: al crearla va vacío, igual que en las facturas leídas por la API móvil.

### Código de Info Plus en la ficha del empleado (dueño, 23-dic-2026)

> «Cuando yo registre en el taller la cajera, tengo que elegir obligatoriamente el código del empleado.»

- Es obligatorio para todos menos los técnicos. Se elige de la lista de Info Plus.
- Un código no puede estar en dos empleados activos. El 6 es del dueño.
- Quien cobra lleva «Cobra en caja» y una sucursal. Es el mismo permiso «Facturar prefacturas». No es un tipo aparte, porque Yosmeiry vende y cobra.
- Una cajera solo cobra prefacturas de su sucursal. Un administrador puede en cualquiera.
- La pantalla y el ticket dicen «Caja Navarrete · Yosmeiry». En Info Plus no hay campo de caja: queda el código de quien cobra y la tienda.
- Un empleado ya registrado sin código sigue entrando. Se le pide la próxima vez que se guarde su ficha, salvo que sea para desactivarlo.

### Descuento al facturar

- En Info Plus, `descuento` es un por ciento y `descuentototal` son los pesos. Las líneas van a precio completo y el total ya viene rebajado.
- El taller comprueba que líneas menos descuento den el total. Si el por ciento y los pesos no coinciden, no factura.
- Una prefactura con descuento no se puede cambiar de precio aquí.
- Comprobado al crear prefacturas (118930, 22-oct-2026). No está comprobado que una **factura** hecha por la API lo tome igual: hay que verlo con la primera real que lleve descuento.

### Existencia al facturar (dueño, 23-dic-2026: «1-B»)

- Sin existencia en la tienda no se factura. No hay excepción para el administrador.
- Los regalos y los artículos agregados también cuentan.
- Agregar un artículo en RD$ 0 al facturar es solo de administrador (provisional, falta que el dueño lo decida). Los regalos que ya trae la prefactura pasan.
- No se revisan servicio técnico (1121 y los que empiezan con SERVICIO), envío (1161), recarga (1186) ni activación (1187): no llevan inventario.
- Los equipos con IMEI se comprueban con su serie en la tienda, no con la cantidad.
- **Existencia sin confirmar (dueño, 23-dic-2026, reemplaza la «B»):** si Info Plus no devuelve la existencia de un artículo, la cajera confirma que lo tiene en la mano, uno por uno. Un 0 no se puede confirmar. Si Info Plus no contesta, tampoco.
  - Pasa con las pegas 1357 y 1451: sí llevan inventario (71 y 96 en la ficha de Info Plus Web; no se vio si es el total o de una tienda), pero la API devuelve la lista vacía. No se sabe por qué.
- Si Info Plus no contesta, no se toma como 0: pide intentar de nuevo.
- **Yosmeiry sigue facturando en Navarrete** hasta que entre la cajera (dueño: «2- Si»). El permiso de Michelle sigue sin decidir.

### Cómo factura Info Plus (respuestas del dueño, 23-dic-2026)

1. **En la prefactura no se cobra.** Se jala a la factura y se cobra en la factura.
2. Al facturar, la prefactura sale de pendientes y queda bloqueada; el NCF se pone solo; el IMEI se descuenta solo.
3. El vendedor viene de la prefactura. El cajero es quien entra a caja con su usuario y le da a cobrar.
4. Una factura guardada se puede modificar y conserva número y NCF. **Si ya está arqueada, Info Plus avisa «ya está arqueada».** Modificarla cambia también el arqueo: si varía el monto, queda un sobrante o un faltante; si el monto sigue igual, el arqueo sigue igual. («Anular» sí se vio apagado en las arqueadas.) El cuadre cerrado del taller es una foto: no cambia, y avisa si Info Plus cambió después.
5. Una devolución genera una nota de crédito. No son lo mismo.
6. Todo esto es de Info Plus en pantalla. **Falta que Dagoberto confirme que por la API pasa igual.**

**Lo que dice la guía pública de la API** (leída el 23-dic-2026; dice qué campos existen, no cómo se comportan):

- Hay dos rutas para crear una factura: `Factura` y `FacturaPuntodeVenta`, con los mismos campos. El taller usa `Factura`. Falta saber cuál entra a caja y al arqueo.
- `FacturaPuntodeVenta?actualizarpago=` sugiere que el pago de una factura guardada se puede corregir. Sin confirmar.
- Cada forma de pago lleva solo código y monto. Banco, cuenta y autorización van una sola vez por factura: con dos transferencias a bancos distintos, solo la primera cabe en esos campos. El detalle completo por banco queda en el taller.
- Las notas de crédito se aplican a la factura con su código y monto (`notasaplicadas`).
- Los IMEI van en una lista aparte de los artículos (`seriales`).
- Al entrar, el modelo de usuario trae tienda, nivel, nivel de precio, si puede dar descuento y las pantallas bloqueadas. Sirve de referencia; los permisos del taller los ponemos nosotros.
- El arqueo tiene campos separados para tarjeta, transferencia, cheques, devoluciones y permuta (equipos).

**Lo leído en Info Plus con datos reales** (23-dic-2026, solo lectura, muestra de 3 prefacturas y 4 facturas de Navarrete):

- Info Plus separa «Factura» y «FacturaPV» (punto de venta) también en los permisos.
- El usuario de la API es el del dueño y puede casi todo: cambiar precios, **no revisar el precio mínimo** y **facturar con existencia negativa**. No se puede contar con que Info Plus frene eso: los frenos tienen que estar en el taller. El precio mínimo y la existencia ya lo están (23-dic-2026).
- En las 4 facturas de la muestra, quien vendió y quien cobró es el mismo código de empleado, y no es el del dueño.
- La factura real guarda el efectivo en `efectivo` y en `formasPago`, con las seis formas en el orden 1, 2, 3, 11, 6, 7. Coincide con lo que arma el taller. `codprefactura` llega vacío.
- El nivel de precio puede cambiar entre la prefactura y la factura.
- Localidades: 1 Santiago, 3 Garantía, 4 Moca, 5 Almacén 2do nivel, 6 Taller, 7 Navarrete.
- La API da los tipos de NCF, no la secuencia ni su vencimiento. Tampoco da los permisos de cada empleado.

**Cómo cuenta el arqueo** (leído el 23-dic-2026: arqueos y 107 facturas de Navarrete, del 16 al 22 de diciembre):

- Las facturas de contado entran al arqueo de su día aunque digan `cobrada: false`. Todas las reales lo dicen, igual que las que arma el taller. En 5 de 6 días cuadró al peso, también el efectivo y las transferencias por separado.
- **El arqueo es una foto.** El 21 contó RD$ 4,350 menos que las ventas de ese día: es la suma exacta de dos facturas con fecha del 21 pero con número muy posterior, así que parecen hechas después de cerrar el arqueo. Una factura con fecha atrasada no entra al arqueo ya hecho. **(24-dic-2026: no siempre. Las fotos del dueño de Info Plus Web muestran AN116 con contado de RD$ 134,850.00, que sí incluye las tres atrasadas. No verificado: qué devuelve la API. El aviso de atrasadas lo ven solo los administradores.)**
- El 19 hubo una devolución de una factura anterior y el arqueo no la muestra ni la resta.
- El arqueo separa efectivo y transferencia. No hubo pagos con equipo en esos días: falta ver dónde sale.
- Que una factura enviada por la API entre igual solo se sabrá con la primera real.

**Lo que dice el manual general de Info Plus** (versión 5.2.723, junio de 2011, programa de escritorio; está público en Scribd y solo se lee hasta la página 50 de más de 127. Es viejo: sirve de guía, no prueba cómo funciona hoy):

- **Niveles de acceso:** cada clave tiene un nivel. Los ejemplos del manual coinciden con la regla del dueño: «Caja y vendedores» hace factura, punto de venta, cotización, desembolso e ingreso; «Encargado de caja» además modifica artículos en la factura, facturas e ingresos.
- **Cambio de usuario:** antes de entrar con otro usuario hay que cerrar el punto de venta; si no, la factura abierta puede salir a nombre del cajero anterior. En el taller no se comparten sesiones para cobrar.
- **«Login en factura»:** opción por computadora que pide la clave en cada factura.
- **Arqueo:** hay opciones que cambian el resultado: incluir facturas no cobradas, no descontar devoluciones, descontar devoluciones de facturas anteriores y ver la forma de pago. Falta saber cómo están puestas.
- **Existencia:** «Presentar mensaje existencia» solo informa. El freno del taller es nuestro.
- **NCF:** se puede unificar la secuencia entre localidades o separarla entre crédito y contado, y hay una opción para que pregunte por el NCF en cada factura.
- **Anular** elimina el proceso. «Imprimir Log» guarda quién creó, modificó, borró o imprimió, desde qué computadora y a qué hora.

### Info Plus Web, visto el 23-dic-2026 (solo lectura, por la sesión del proyecto)

- **Arqueo:** incluye las facturas no cobradas y pide forma de pago. No descuenta devoluciones de facturas de días anteriores. Que sí descuente las del mismo día es deducido, no comprobado.
- **Bancos:** la pantalla de la factura trae una sola línea de transferencia y un solo banco, sin campo de referencia. **Un solo banco por factura** también en el taller (dueño, 23-dic-2026). Dos pagos al mismo banco van sumados, con las dos referencias.
- **Rutas:** en el menú web no hay «Punto de Venta»; hay Factura, Factura Rápida y Factura Tablet. No se vio cuál usa Navarrete.
- **Las dos facturas del 21 (RD$ 4,350.00):** CO00101495 se creó el 22 a las 4:31 p. m. y CO00101531 el 23 a las 9:43 a. m., con fecha del 21. Por eso el arqueo del 21 no las trae.
- **Niveles:** el de Yosmeiry y Kenifer permite cambiar precios en Info Plus. El de cajera de Santiago no, pero no revisa los mínimos 1 y 2. La regla del taller no cambia: la cajera no cambia precios.
