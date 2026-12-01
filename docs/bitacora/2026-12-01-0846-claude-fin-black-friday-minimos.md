# Fin del Black Friday: mínimo de nivel 1 devuelto en Info Plus — Claude

Cierra las bitácoras `2026-11-10-2056` (baterías), `2026-11-11-2200` (pantallas), `2026-11-11-2212` (glass), `2026-11-11-2223` (tapas) y `2026-11-11-1105` (tapas faltantes).

**Origen:** recordatorio del dueño (`trig_01AWT6WUr8RB5aSsinVTX1w1`, 01-dic-2026). Se le preguntó si la promoción se extendía y respondió **«Devolver los mínimos»**.

## Qué se hizo (235 artículos, nivel 1, `POST /api/articulo`, contado = crédito = precio + mínimo, juntos)
| Grupo | Artículos | Mínimo nuevo |
|---|---:|---|
| Baterías de iPhone | 66 | = precio |
| Pantallas de iPhone | 46 | = precio |
| Tapas traseras de iPhone | 101 | = precio |
| Glass (mica cristal) | 19 | = precio |
| Glass compartidos | 3 | 2775 (XR/11, precio 1,990) → 1,500 · 2776 (12/12 Pro, 3,490) → 2,990 · 2778 (13/13 Pro, 4,490) → 3,490 |

- **El precio no cambió en ninguno.** Antes de escribir se leyó el precio vivo de Info Plus (`listaarticulos`): coincidía con la copia del taller en los 235, y ese precio vivo fue el que se mandó como contado y crédito.
- La lista salió por regla fija en el servidor: artículos con `niveles_min["1"]` cuya descripción empieza por BATERIA, PANTALLA, TAPA o MICA CRISTAL.
- Función de un solo uso `infoplus-precios-glass-unavez` v23: primero solo el plan (sin escribir), luego un artículo de prueba (1003), luego 6 lotes. **235 de 235 aceptados, 0 fallos.** Desactivada al terminar (v24: 410, `verify_jwt=true`); token borrado.
- Comprobado en `infoplus_articulos`: 66 + 46 + 101 + 19 con mínimo = precio, y los 3 compartidos con su mínimo acordado. Niveles 2 y 3 sin tocar.

## Diferencias con el recordatorio
- **Tapas: 101, no 102.** El recordatorio contaba 92 + 2602 + 9 = 102. En la base hay 101 tapas con mínimo de nivel 1 y las 101 quedaron en mínimo = precio (incluidas 2602, 2148 y las 9 «faltantes»). No se pudo identificar cuál era la número 102: la lista original no quedó escrita.
- **2090 «LENTES PROTECTORES DE CAMARAS IPHONE VARIADOS»** tiene precio 250 y mínimo 200. No estaba en el recordatorio ni en las bitácoras del Black Friday, así que **no se tocó**. Decide el dueño.
- Varios precios cambiaron desde el 11-nov (12 Pro 2,000 → 2,100; XS negra 1,000 → 1,500; 2602 2,500 → 3,000). Se respetó el precio actual.

## Límite
Info Plus no deja **leer** el mínimo: la comprobación es que Info Plus aceptó cada envío (status 200) y la copia local. No se verificó en la pantalla de Info Plus.
