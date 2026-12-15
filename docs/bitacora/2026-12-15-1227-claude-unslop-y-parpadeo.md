# 2026-12-15 — Taller: parpadeo del refresco (B) y skill «unslop» + revisión del Dashboard (A). SIN publicar

El dueño pidió «A y B» para mejorar el taller.

## B · Parpadeo
- **Medición:** banco local (`servidor.cjs` + `supabase-stub.js`), 1280 px, con la app visible. Se llamó `loadAll()`, que es lo mismo que hace el refresco de 60 s y el tiempo real, en Dashboard, Órdenes, Reacondicionados, Recepción, Inventario y Mi trabajo.
- El taller ya tenía `_pintarSiCambio` (solo redibuja lo que cambió), así que casi no parpadea.
- **Única falla encontrada:** en «Mi trabajo», el resumen (`#miTrabajoResumen`) se rearma con innerHTML. Sus números (8, 0, 0, 0) volvían a hacer la animación de dígitos `bcaSube` cada 60 s, aunque fueran los mismos.
- **Arreglo** en `taller-animaciones.js`: se recuerda el último valor por lugar (id del bloque + posición). Si el número no cambió, no se anima; si cambió, sí.
- Versión: `taller-animaciones.js?v=20261215a` en `crm-marketing-consent.js`, y este a `?v=20261215-c3` en `taller.html`.
- **Prueba nueva** `scripts/pruebas/numeros-sin-parpadeo.cjs`: 4 OK. Con la versión vieja, «mismo número» se animaba (1); ahora no (0).
- Después del arreglo, ninguna de las 6 pantallas dispara animaciones de números al refrescar.
- Las tarjetas de estado (`evPulse` / `evTapHint`, en bucle) reinician su pulso al rearmarse. Es mínimo y no se tocó.

## A · Skill «unslop»
- Instalada: la misma copia revisada en nexus-pro (CC BY 4.0, heydamir), con nota de instalación adaptada al taller. Agregada en `LICENCIAS-TERCEROS.md` y `HERRAMIENTAS.md`.
- Revisión del **Dashboard** (banco local, 1280 y 390 px; los iconos no cargan en el banco porque vienen de un CDN): ver el chat. No se cambió código del Dashboard. Espera la decisión del dueño.

## Estado
Rama `claude/unslop-y-parpadeo`, sin PR y sin publicar.
