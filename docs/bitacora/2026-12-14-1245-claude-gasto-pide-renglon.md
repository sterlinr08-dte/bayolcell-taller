# 14-dic-2026 12:45 (RD) · Claude · «Registrar gasto» pide el renglón del Punto de equilibrio (opción A, sin publicar)

## Pedido del dueño
- Revisé el cambio «el equilibrio lee los pagos registrados» (bitácora `2026-12-14-1200-claude-revision-equilibrio-movimientos.md`).
- Encontré el riesgo de contar dos veces: «Registrar gasto» no dice a qué renglón va el pago.
- El dueño eligió **«A»**: que «Registrar gasto» pida el renglón.

## Rama `claude/equilibrio-movimientos` (desde `main` dedcf2e), sin publicar

### 1. El cambio de la otra sesión, tal cual (`4a96ff3`)
- El diff que el dueño pegó no estaba en ninguna rama. Se aplicó bloque por bloque sobre `main` (pe35), comprobando que cada bloque aparece una sola vez:
  - `conta-equilibrio.js` pe36 y `conta-captura.js` pc4;
  - la prueba `equilibrio-movimientos.cjs` y su bitácora `2026-12-14-1122`.
- **35 de 35** pruebas bien, igual que dijo la otra sesión.
- También se agregaron la migración `20261214130719` y su vuelta atrás. La migración **ya estaba aplicada** en la base y faltaba en el repo.

### 2. Opción A
- **Tienda:** el selector agrega **Navarrete** («General» ahora dice «todas las tiendas»).
- **Campo nuevo obligatorio «¿A qué renglón del punto de equilibrio va?»** (`taller.html`, `taller-app.js`: `_gsCargarRenglones`, `_gsRenglonCambio`):
  - la lista sale de `conta_equilibrio` de esa tienda, del mes de la fecha del pago; si ese mes no tiene renglones, del mes anterior;
  - sin repetidos y con «Otro (escribir el nombre)» al final;
  - si no se puede leer, sale una lista básica (de tienda o de comunes);
  - se recarga al cambiar la tienda o la fecha.
- **Guardar:** sin renglón no guarda y avisa. El renglón va en `conta_movimientos.renglon_equilibrio`.
- **Cómo evita contar dos veces:** con el renglón, pe36 pone la suma de los pagos en ese renglón y lo anotado a mano queda solo de referencia. Un nombre escrito en «Otro» que no esté en la lista sale como renglón aparte.
- **Versiones:** `taller-app.min.js` regenerado con `scripts/minificar.sh`, `?v=20261214-ge1`.

## Pruebas (copia local, datos inventados)
- `gasto-renglon.cjs` (nueva): 14 comprobaciones × 2 anchos (390 y 1280 px). **Todo bien.**
  - Encontró un error que se corrigió: al volver a abrir la ventana quedaba elegido «Otro» de la vez anterior.
- `equilibrio-movimientos.cjs`: 35 de 35 bien.
- `equilibrio-mejoras.cjs` (con navegador; la otra sesión no la pudo correr): todo bien con la rama completa.
- Captura a 390 px: el campo cabe, mide 44 px o más y tiene letra de 13 px o más.

## Lo que no se hizo / pendiente
- **No se publicó.** Espera el «Publícalo».
- No se cargaron movimientos (la tabla sigue en 0).
- El filtro `or(...)` de pe36 no se probó contra el servidor real: comprobarlo al publicar.
- **No se pide el mes al que corresponde** (`mes_corresponde`): un gasto pagado en enero que es de diciembre cuenta en enero. Se puede agregar después si el dueño lo quiere.
- El comentario de la columna `renglon_equilibrio` en la base dice «Aún no lo lee ninguna pantalla». Corregirlo es una escritura en la base: queda para cuando se publique.
- Error viejo que no se tocó: en «Registrar gasto», si el NCF o el ITBIS no son válidos, el botón queda en «Guardando…» porque el aviso sale después de desactivarlo.
