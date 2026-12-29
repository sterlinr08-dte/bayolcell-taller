# Arqueo desde el taller: segunda tanda de respuestas de Dagoberto

Pegadas por el dueño, 28-dic-2026:
1. Los totales los escribe la cajera a mano en InfoPlus: **sí**.
2. Si se manda dos veces la misma tienda y día: **se crean dos arqueos diferentes**.
3. **Cierra** el día; una factura hecha después **queda en ese mismo día**.
4. `codarqueo` vacío: **no**; hay que mandar el número.
5. Anular o corregir: **sí, solo el administrador, dentro de InfoPlus**.
6. Base de prueba: **no hay**.

**Lo que obliga en el diseño**
- Un solo arqueo por tienda y día, con candado en la base. Si InfoPlus no contesta, primero buscar en la lista si se creó; nunca reenviar a ciegas.
- El número lo pone el taller: el siguiente de esa tienda (AR Santiago, MA Moca, AN Navarrete), leído justo antes de enviar. Falta saber qué pasa si ese número ya existe.
- Factura después del arqueo: avisar, porque el arqueo quedaría corto.
- La primera prueba será con un arqueo real; si sale mal, lo anula el dueño en InfoPlus.
- **Sin construir.** Sigue pendiente el OK para la comparación de 10 días (solo lectura).
