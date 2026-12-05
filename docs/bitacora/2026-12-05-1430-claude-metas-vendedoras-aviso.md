# Metas por vendedora con aviso diario por WhatsApp, y devoluciones en la copia de ventas (05-dic-2026)

**Dueño:**
- Al preguntarle si publicaba «Ventas por vendedora» (PR #436) respondió: «Aquí podemos establecer las metas y visualizar y enviarle diario a cada vendedor como va en su meta por WhatsApp».
- Después eligió:
  - «Usar las que ya hay»;
  - hora: «El horario de las tiendas»;
  - Esther: «Yo lo pongo»;
  - plan: «Sí, hazlo así» (aviso al abrir la tienda, primero solo a su número);
  - devoluciones: «Sí, arréglala».

## Auditoría (lo que ya existía)
- **Metas:** Contabilidad → Punto de equilibrio (`conta-equilibrio.js`).
  - Meta del mes por tienda en `conta_equilibrio.variables.meta`.
  - Repartida por quincena según los días hábiles.
  - % de cada vendedora en `variables.vend_pct`; si no está, sale de lo vendido el mes anterior.
  - **No se crearon metas nuevas.**
- **Copia de ventas:** `infoplus_ventas` (Edge `infoplus-ventas-sync`, cada hora), con costo, vendedora y tienda. Es la que usan Punto de equilibrio y `ventas_diarias_vendedor`.
  - La pantalla nueva ahora lee esa misma copia.
- **Horario de cada tienda:** `whatsapp_ia_config.horario_json`.
- **Envío de plantilla a un número nuevo:** Zernio `POST /v1/inbox/conversations`, el mismo de `whatsapp-enviar`.
- **Hallazgo:** la copia casi nunca traía las devoluciones de `api/notacredito`.
  - Diciembre: 6 devoluciones por RD$ 9,700 y 0 en la copia.
  - Noviembre: 41 devoluciones fuera.
  - Los 4 «CN0000000x» de Navarrete que sí entraban vienen de `api/factura` y no se cruzan con esta lista (verificado con un sondeo, ya retirado).

## Qué se hizo
1. **Devoluciones (en producción):** `infoplus-ventas-sync` v23.
   - Copia también `api/notacredito`. Cada renglón se guarda con id `CN|<factura original>|<fecha>|n` y `factura_id` = «CN» + factura original, que ya es la convención que restan `estado_mensual_cat` y `ventas_diarias_vendedor`.
   - Fecha = día de la devolución; tienda = almacén de la nota; vendedora y categoría = las de la factura original; costo = MontoItem − MargeBrutoItem.
   - Si la lista de devoluciones falla, ese día no se limpia nada.
   - Corrida manual de 7 días: 12 devoluciones copiadas. La limpieza normal quitó 2 renglones anulados (RD$ 1,000), igual que siempre.
   - La corrida diaria de 40 días corrige desde ~26-oct. **Los meses anteriores no se tocaron.**
2. **RPC `meta_vendedoras_hoy(p_hoy)`:** solo service_role o administrador.
   - Usa la misma regla de Punto de equilibrio para calcular, por vendedora y tienda: meta de la quincena, lo que lleva hasta ayer, % de avance, lo vendido ayer, días que quedan y lo que necesita hoy.
   - Excluye los códigos 750, 249 y 6 (dueño, 07-nov).
   - Probada con el 20-nov: Santiago, Moca y Navarrete dan resultados.
3. **RPC `ventas_vendedora_detalle(p_ini, p_fin)`:** solo administrador, máximo 93 días. La pantalla dejó de usar la Edge `infoplus-ventas`, que quedó retirada (410).
4. **Plantilla `bayolcell_meta_vendedora`** (UTILITY):
   - Texto: «Buenos días, {{1}}. Meta de la quincena: {{2}}. Lleva {{3}} ({{4}}). Ayer vendió {{5}}. Hoy necesita {{6}} para ir al día.»
   - Se sometió a Meta en las 4 líneas que tienen cuenta y quedó **PENDING**. Las 2 líneas «Al por Mayor» dan 404 en Zernio.
   - La función `whatsapp-plantilla-crear` se encendió solo para eso y volvió al tapón 410. La llave temporal se borró.
5. **Edge `metas-vendedoras-aviso`** y tablas `metas_aviso_config` / `metas_aviso_envios`:
   - `cron`: solo si está `activo`, entre la apertura de la tienda y 2 h después. Se manda desde la línea de la tienda (el número de `sucursales.whatsapp`).
   - Un renglón por vendedora y día con clave única: se inserta antes de enviar y nunca se manda dos veces; si se corta, queda «dudoso» y no se reintenta.
   - Marca «sin_telefono» si la vendedora no tiene teléfono y «mismo_numero» si su teléfono es el de la línea.
   - `prueba` (administrador): manda todo al teléfono de prueba.
   - `ver` (administrador): muestra lo que se mandaría, sin enviar.
   - Cron `metas-vendedoras-aviso` a los minutos 2, 17, 32 y 47 de cada hora.
   - **Apagado** (`activo=false`).
6. **Pantalla** (`bc-ventas-vendedor.js?v=20261205-vv2`):
   - las devoluciones se filtran por tienda y categoría;
   - sección «Metas de la quincena», con vendedora, tienda, meta, lleva, avance, ayer, lo que necesita hoy y si tiene WhatsApp;
   - «Aviso diario», con el estado, el teléfono de prueba, «Enviar prueba» y «Activar» (este último pide confirmación con `confirmar`);
   - ⓘ `metasVend`.

## Pendiente del dueño
- Escribir **su número de prueba**. No está anotado: el 809-519-4877 es la línea de Seguros, así que no se usó.
- Enlazar a **Esther (697)** con su teléfono en su ficha de empleado.
- Poner el **celular personal de Michelle**: su ficha tiene 809-707-2493, que es la línea de Santiago.
- Poner las **metas de diciembre** en Punto de equilibrio (hoy no hay).
- **Santiago:** los % suman 131 % (Esther 92 + Michelle 39). Usar «Cuadrar a 100 %».
- Esperar la aprobación de Meta, mandar la prueba y, con su OK, «Activar».

## Pruebas
- `scripts/pruebas/ventas-vendedor.cjs`: **46 PASS** a 1280 y a 390 px. Cubre las cuentas, la devolución por categoría, las metas, guardar el teléfono, la prueba, activar, «Sin metas» y el fallo sin RD$ 0.
- cxc 24 PASS y etiqueta 24 PASS.
- Edge del aviso: sin sesión, `cron` responde «apagado» y `ver`/`prueba` responden 403.
- Captura: `docs/bitacora/img/ventas-vendedora-metas-pc.png`.
- **No verificado:** un envío real (falta la aprobación de Meta y su número).
