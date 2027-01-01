# MEMORIA ESENCIAL — Bayol Cell (se recarga completa al iniciar y al compactar)

Resumen corto de `docs/MEMORIA.md`. Si una regla cambia, se cambia aquí Y en MEMORIA.md. Ante la duda, leer el código o la base; nunca suponer.

## 1. Reglas de trabajo del dueño (Sterling / Esterlin)
- No es programador: español sencillo, sin jerga, trato de «usted». Terminar con «Para probarlo:».
- Al empezar un pedido, decir en una línea si conviene el modelo normal o el más capaz (dinero o difícil de deshacer → el más capaz).
- Cambio no trivial: primero 2–3 opciones con ventajas y desventajas (maqueta si se puede), el dueño decide; después informe de qué cambió y qué pruebas pasaron (skill `puntos-de-control`).
- Publicar a `main` = producción: solo con «publícalo» (o equivalente) y solo para esa entrega. Al terminar, preguntar con botones «Publícalo» / «Todavía no». Sin eso, rama `claude/*`.
- Bitácora nueva por cada cambio, decisión o publicación: `docs/bitacora/AAAA-MM-DD-HHMM-claude-tema.md`. Nunca editar ni borrar una vieja; corregir con otra que la cite.
- Nunca suponer: verificar en código, base, Info Plus o bitácora. Si algo choca, manda lo más nuevo.
- Secretos nunca en repo, chat, bitácora ni logs (`INFOPLUS_CLAVE`, service_role, Zernio, Anthropic, Hexnode). Solo `Deno.env` en Edge; en el cliente solo la clave publicable + RLS.
- No poner IDs de modelo en commits ni mensajes.
- Tamaños: todo lo que se toca ≥ 44×44 px; campos 48 px de alto con letra 16 px; botón principal 54 px; letra mínima de controles 13 px. Medir con Playwright a 390 y 1280 px y mirarlo en captura real (con íconos Tabler cargados).
- Diseño: leer `DESIGN.md` y `docs/REFERENCIAS-DISENO.md` antes de cualquier pantalla (acento naranja `#e4572e`). Una sola entrada por función. Sin FOUC. Números con `tabular-nums`.
- **Cinco directrices visuales (dueño, 31-dic-2026, `DESIGN.md`):** espacios en múltiplos de 8; radio de adentro = el de afuera menos el espacio; una sola familia de íconos sin emojis; un solo protagonista por pantalla (un número importante sale grande una sola vez); un solo color de acento para la acción principal, verde, ámbar y rojo solo para estados.
- Avisos cortos, profesionales, de 1–2 frases, sin redundancia (`REGLAMENTOS.md` §4). Etiquetas sin MAYÚSCULAS. **Excepción (dueño, 01-ene-2027): los artículos van siempre en MAYÚSCULA,** nombre corrido a lo ancho y el detalle de Info Plus debajo en letra fina.
- «Es un sistema, no un tutorial»: nada de texto explicativo en pantalla; la ayuda va detrás de la ⓘ.
- Todo «smart»: piensa por el usuario, elegante, igual en iPhone y PC; nunca salta candados de precio, permiso o inventario.
- Usar las skills instaladas sin que las nombren (`HERRAMIENTAS.md`).
- Agente de IA de WhatsApp: `.claude/rules/agente-atencion-supervisado.md`.

## 2. Dinero, Info Plus y prefactura
- Datos de Bayol salen solo de su Info Plus (copia `infoplus_articulos` y funciones `infoplus-*`). STUDIO es solo modelo de diseño.
- Escribir en Info Plus (precios, ajustes, despachos, prefacturas de prueba, facturas) exige autorización expresa del dueño. Leer en vivo antes de escribir.
- No contar dos veces el mismo dinero. No tocar datos históricos ni hacer reparaciones masivas sin OK.
- Equilibrio: desde el 30-nov las comisiones cuentan solo por el monto anotado; el 1 % `comision_pct` se ignora (PR #375).
- Factura real desde el sistema: la primera gasta un NCF real y necesita OK expreso. «Facturar» y «Arqueo» están en vivo, pero en modo prueba.
- Prefactura e IMEI (`REGLAMENTOS.md` §1–3):
  - Lleva IMEI si Info Plus tiene series de ese código, no por el nombre. Sin IMEI no se prefactura ni se factura un artículo con serie.
  - Un IMEI escrito a mano debe existir en Info Plus, en ese almacén y ser de ese artículo. Nunca mostrar IMEI de otro almacén.
  - Los IMEI se ajustan con la ventana − / + (estilo Info Plus), nunca escribiéndolos en una caja.
  - Vendedor = `tecnicos.infoplus_codempleado` de quien entra; vendedor y almacén bloqueados (solo el admin los cambia).
  - Descuento % por línea con tope (10 % si no se configura) + RD$ global; todo va a la cabecera como un solo %. Al modificar una prefactura enviada, Info Plus no cambia cabecera: anular y crear nueva.
  - Comentario fijo «bayolcell.com:» en `contrato` y `comentario` a la vez (nunca dejar `contrato` vacío).
  - Enviar por WhatsApp solo con el botón, nunca automático (plantilla `bayolcell_prefactura` fuera de 24 h).

## 3. Errores a no repetir
- **Notas, bitácoras, pruebas y commits: nunca datos de clientes ni empleados** (cédula, teléfono, referencias). Siempre inventados.
- Encadenar el `push` con `&&` tras el chequeo de sintaxis y parsear el archivo publicado (un `//` rompió `taller-prefactura.js`, 22-oct).
- El clasificador de seguridad bloquea: Edge pública con la clave de Info Plus, que Claude la llame por su cuenta, llamadas silenciosas con la sesión del admin. No reintentar; usar función autenticada desde la pantalla real.
- MCP de Supabase: SQL largo se cuelga ~60 s → sentencias pequeñas; `UPDATE` siempre con `WHERE`. Guardar igual la migración en el repo.
- `infoplus_articulos` puede estar viejo: leer en vivo antes de escribir precios. Hay códigos reutilizados: filtrar IMEI también por nombre.
- `\n` en `basedatos` o clave rompió despacho y sync: siempre `.trim()`.
- `POST /compra` con `codpedido` reemplaza, no agrega.
- No duplicar botones. No ocultar con `[hidden]` si otra regla pone `display:flex`.
- Al medir animaciones, esperar a que termine la entrada.
- No sobrescribir un archivo sin leerlo (pasó con `DESIGN.md`).
- Mirar cada entrega visual en captura real: un ícono inexistente (`ti-sim`) pasa invisible.
- Regla CSS con `:has()` seguido de descendiente → va en `bc-form-espaciado-has.css`.
- Producción carga `taller-app.min.js` (lo genera `scripts/minificar.sh`); la lógica se edita en `taller-app.js`.
- Antes de decir «sin publicar», comprobar en `main`: muchas notas viejas quedaron atrasadas (corregido 02-dic-2026).

## 4. Dónde leer más
- `docs/MEMORIA.md`: §2 reglas, §3 qué funciona, §6 pendientes, §7 errores, §8 dónde buscar.
- `REGLAMENTOS.md`: reglas de prefactura, IMEI, descuentos y avisos.
- `CLAUDE.md`: mapa completo, Info Plus y su API, historial por fechas.
- `docs/MEMORIA-TECNICA.md`: detalle técnico (IA de WhatsApp y otras piezas).
- `docs/bitacora/` (las más recientes) y `git log --oneline origin/main -30`.
