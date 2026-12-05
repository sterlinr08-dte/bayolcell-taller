# Verificación de los datos de ventas y la pestaña «Vendedoras» en Punto de equilibrio (05-dic-2026)

**Dueño:**
- «Que me confirmes que esos datos estén correctos, todos estén correctos; automatiza el punto de equilibrio con el de vendedora y mueve el módulo para punto de equilibrio.»
- Al aclarar: «La meta es fija y sugerida por ti y yo la pongo manual»; la pestaña la ven «Los mismos de Contabilidad».

## 1. Verificación (sondeo temporal de solo lectura, ya retirado con 410)
Se comparó la copia `infoplus_ventas` contra Info Plus (`api/factura` y `api/notacredito`) por vendedora: facturas, venta, costo y devoluciones. La vendedora de cada devolución se buscó en Info Plus por la fecha de la factura original.

- **Primera pasada:** las facturas cuadraban, salvo unas de hoy que faltaban porque la copia se actualiza cada hora. Las devoluciones de noviembre no estaban: RD$ 260,240 en Info Plus contra RD$ 28,650 en la copia.
- **Arreglo:** corrida manual de `infoplus-ventas-sync` del 06-oct al 05-dic, con 86 devoluciones, 0 renglones quitados y sin freno. Se eligió esa fecha porque el máximo es de 62 días. **Esto también agregó devoluciones del 6 al 25 de octubre.** Antes del 6-oct no se tocó nada.
- **Segunda pasada:** TODO OK al centavo.

| Período | Facturas por vendedora | Venta y costo | Devoluciones (IP = copia) |
|---|---|---|---|
| 1 al 30 de noviembre | iguales | iguales | RD$ 260,240 |
| 1 al 5 de diciembre | iguales | iguales | RD$ 51,400 |

- En diciembre hay una devolución de RD$ 41,000 de una factura de Loribel (código 750). Ese código no lleva meta.

## 2. Pestaña «Vendedoras» dentro de Punto de equilibrio
- `conta-equilibrio.js` (`pe33`): la pestaña nueva «Vendedoras» va entre «Ventas» y «Gastos comunes».
  - Crea `<div id="bcVvCont">` y llama a `bcVentasVend.abrir()`.
  - Esa pestaña no muestra el pie de guardar gastos ni el recuadro «Gastos del mes».
- `bc-ventas-vendedor.js` (`vv6`):
  - ya no crea su botón en el menú de Administración ni su vista propia;
  - expone `abrir()`;
  - el permiso es `BayolConta.puede()` (admin, dueño o `contabilidad_ver`).
- RPC `ventas_vendedora_detalle` y `meta_vendedoras_hoy`: pasaron de `app_is_admin()` a `app_puede_contabilidad()` (migración `20261205180000`). Comprobado en el catálogo.

## 3. «Automatizar»
Por decisión del dueño, la meta queda **fija y la pone él a mano**. El sistema solo sugiere, con el botón «Usar sugerida» de Punto de equilibrio, que ya existía, así que no se cambió. Las metas de la pestaña salen de esa misma meta.

## Pruebas
- `ventas-vendedor.cjs`: **48 PASS** a 1280 y a 390 px. Ahora entra por Contabilidad → Punto de equilibrio → Vendedoras, comprueba que ya no está en el menú y que la ve quien tiene permiso de Contabilidad sin ser administrador.
- `equilibrio-mejoras` y `equilibrio-demora`: «Todo bien».
- Captura: `docs/bitacora/img/pe-pestana-vendedoras.png`.

## Agregado (dueño: «Agrégalo y publícalo»)
- En «Metas de la quincena» van los botones **Poner metas · Santiago · Moca · Navarrete**. Cada uno lleva a la pestaña de esa tienda y pone el cursor en el campo «Meta de venta del mes». La meta se guarda con «Guardar gastos del mes».
- Versión: `bc-ventas-vendedor.js?v=20261205-vv7`.
- `ventas-vendedor.cjs`: 50 PASS.
- La única prueba que falló en GitHub (webkit, tablero de IA, subir carpeta de fotos) pasó al repetirla. Este PR no toca ese módulo.
