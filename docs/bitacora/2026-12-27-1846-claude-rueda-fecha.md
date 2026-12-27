# Rueda de fecha en el celular

**Dueño (27-dic-2026):** reel `Dg2ygzhi3j-`, «la opción 3»; entre las opciones de dónde ponerla, «C» (taller y también NEXUS PRO).
**Estado:** rama `claude/rueda-fecha` en los dos repos, **sin publicar**. Solo pantalla.

- Un solo archivo, idéntico: `bc-rueda-fecha.js` (taller) y `parches-rueda-fecha.js` (NEXUS PRO). Un cambio va en los dos.
- En pantallas táctiles, tocar una fecha abre día, mes y año girando. En la PC se sigue escribiendo.
- No cambian los «Desde / Hasta» de los reportes ni los campos apagados. Para dejar fuera otro: `data-sin-rueda`.
- Respeta mínimo y máximo, meses con sus días reales, «Hoy», y «Quitar» si el campo no es obligatorio. Un nacimiento vacío abre en 1990 con «Listo» apagado hasta que se gire o se toque algo, para no guardar una fecha que nadie escogió. Sin mínimo llega 60 años atrás.
- El campo es el mismo: recibe el valor y avisa con `input` y `change`. Va aislada (shadow DOM) y toma tema claro u oscuro según el campo.
- Apagar en un equipo: `localStorage.rueda_fecha_off='1'`.

**Pruebas:** taller `rueda-fecha.cjs`, 105 comprobaciones a 390, 820 y 1280; NEXUS PRO `qa-rueda-fecha.mjs`, 22 a 390 y 1280 (administrador y agente). Botones de 44 px o más, «Listo» 54.
**No verificado:** iPhone y Android reales, en especial que el teléfono no abra además su propio calendario.
