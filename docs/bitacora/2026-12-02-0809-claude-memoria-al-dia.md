# 02-dic-2026 08:09 — Memoria al día: recarga que no se corta y notas atrasadas corregidas

**Pedido del dueño:** arreglar la documentación que había quedado atrasada. Solo documentos y el hook de la memoria; no se tocó código del sistema (.js, .html, .css, .sql).

**Rama:** `claude/memoria-al-dia` (sin PR, sin publicar).

## 1. La memoria se cortaba al compactar
- El hook `.claude/hooks/memoria.sh` mostraba solo los primeros 9,600 bytes de `docs/MEMORIA.md` (que ya pesa unos 70 KB), porque el sistema corta lo que muestra un hook a unos 10 mil caracteres. Después de compactar, la IA perdía la mayoría de las reglas y toda la sección «Errores a no repetir».
- **Arreglo:** archivo nuevo `docs/MEMORIA-ESENCIAL.md` (5,880 bytes; tope 8,500) con, en este orden: reglas de trabajo del dueño, reglas de dinero, Info Plus y prefactura, todos los errores a no repetir y dónde leer más.
- El hook ahora muestra ese archivo completo, la lista de secciones de `MEMORIA.md` y la frase «El detalle completo está en docs/MEMORIA.md: leer la sección que toque el trabajo». Sigue señalando la MEMORIA de nexus-pro y studio-rd.
- Salida total del hook: 6,514 caracteres. Prueba: `CLAUDE_PROJECT_DIR=$PWD bash .claude/hooks/memoria.sh | wc -c`; debe quedar por debajo de 9,500.
- `MEMORIA.md` §1 y `CLAUDE.md` (arriba) ahora dicen que se recarga MEMORIA-ESENCIAL y que hay que actualizarla cuando cambie una regla.
- No se borró ninguna regla del dueño.

## 2. Notas atrasadas corregidas
Cada corrección quedó en su lugar con la nota «(corregido 02-dic-2026: …)». Antes de corregir, cada punto se comprobó contra el código de `main`, el `git log` y el estado del PR en GitHub.

**CLAUDE.md**
- La escritura de IMEI en Info Plus ya no está bloqueada: funciona desde el 25-nov. El código manda `seriales`.
- Compra, ajuste y despacho a Info Plus ya no están pendientes.
- El precio se edita con `infoplus-precio-actualizar`.
- La prefactura usa 3 niveles de precio.
- El vendedor sale de `tecnicos.infoplus_codempleado`; `PREF_VENDEDORES` queda solo como respaldo.
- Producción carga `taller-app.min.js`, que genera `scripts/minificar.sh`; la lógica se edita en `taller-app.js`.
- Navarrete figura como tienda.
- 7 secciones marcadas «en rama, sin publicar» ya están en `main`: AI BOARD, mejoras de referencias, Reacondicionados smart, rapidez, Instagram 24 h, tarjetas FleetTrack y colores de iPhone.

**docs/MEMORIA.md**
- **Comisión del 1 %:** la nota «se deja como está / cuentan doble» ya no aplica. Desde el PR #375 se ignora `comision_pct`.
- **Ya están en `main`:**
  - Prefactura por WhatsApp: la rama no tiene nada aparte.
  - Rama `claude/imei-busca-articulo`.
  - Facturar y Arqueo (PR #401 y #403).
  - Diagnósticos Excel (PR #139 y #141).
  - Clip del chat (PR #118).
  - Solicitudes (PR #119).
  - Capa de Inventario.
  - «COPIA» en la prefactura impresa.
  - Código de la IA de WhatsApp.
- **Etiquetas `?v=`:** se quitaron las viejas o se cambiaron por las vigentes (caja5, arq5, pe31, e3).
- **Ruta de la maqueta del arqueo:** corregida.
- **Migración de ortografía:** ya no dice «sin aplicar».
- **Pendiente nuevo:** las funciones `infoplus-prefactura-crear`, `-ajuste-crear`, `-despacho-crear`, `-compra-crear` e `infoplus-movil-login` se usan, pero su código no está en `supabase/functions/`.
- **Loribel (249):** marcada como «pendiente de confirmar con el dueño». `REGLAMENTOS.md` la bloquea como empleada y MEMORIA la pone como administradora libre. No se resolvió.

**HERRAMIENTAS.md**
- Se documentaron los hooks `memoria.sh` y `minificar.sh`.
- Se agregaron las skills que faltaban: `the-architect`, `design-taste-frontend`, `nexus-*`, `i-have-adhd`, `figma`, `pr-to-video` y `remotion-to-hyperframes`.
- `.claude/skills/seo` y `seo-geo` no tienen `SKILL.md`. Quedó anotado, sin arreglar.

## 3. Lo que el informe decía y no era cierto
- «No existe `sin-internet.cjs`»: sí existe, en `scripts/pruebas/sin-internet.cjs`. No se cambió nada.

## 4. Sin verificar
- No se pudo comprobar desde el repo si las funciones de escritura de Info Plus exigen los permisos de F04, porque su código no está en el repo.
- No se comprobó si `whatsapp-ia-responder` del repo es igual a la versión desplegada.
- No se comprobó si Meta aprobó la plantilla `bayolcell_prefactura`.
- No se comprobó si se aplicó la migración `20261010000000` (AI BOARD).
- No se comprobó si la tabla `infoplus_diagnostico` existe en la base; ninguna migración la crea.
- No se revisó la base de datos en vivo: solo el repo y GitHub.

## Siguiente paso recomendado
1. Bajar de Supabase el código de las funciones `infoplus-*` que faltan y guardarlo en el repo, sin cambiarlo.
2. Preguntar al dueño qué pasa con Loribel (249).

## Verificado en la base (02-dic-2026, solo lectura, proyecto vkhwdvjtowrhkhqavnvk)
- Hay **122 Edge Functions desplegadas** y solo **39 tienen carpeta** en `supabase/functions`. De las 83 restantes, 46 son de Info Plus: varios sondeos, pruebas y funciones «una vez».
- **26 funciones no piden sesión.** Las 9 de Info Plus entre ellas (`*-probe`, `*-test`, `prefactura-read`, `factura-read`) se revisaron por dentro: **todas están desactivadas** (responden 403 y no llaman a Info Plus). Sin riesgo.
- La tabla `infoplus_diagnostico` **existe** en la base, aunque no tiene migración en el repositorio.
- La migración AI BOARD `20261010000000` no figura en el historial de migraciones. No se comprobó si sus objetos existen.
- Pendiente con OK del dueño: borrar los sondeos y las pruebas desactivados, y guardar en el repositorio el código de las funciones de escritura en Info Plus (`*-crear`) para poder revisar sus permisos.
