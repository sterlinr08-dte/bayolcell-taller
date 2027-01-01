# 01-ene-2027 · Construida: Reportes con las cinco directrices (sin publicar)

- Pedido: el dueño contestó «Si» a construirla así, con los dos arreglos y sin la gráfica, para verla funcionando antes de publicar.
- Rama `claude/reportes-limpio`. Archivos: `taller.html`, `taller-app.js` (y su versión compacta), `taller-ui-reportes.css` (nuevo), `taller-ui-global.js/.css`.

## Qué cuenta cada número
| Número | Fecha que manda |
|---|---|
| Cobrado y entregadas | Entrega (igual que antes) |
| Terminadas | Fin del trabajo (igual que antes en el total; nuevo por técnico) |
| Tiempos | Fin de la medida: finalizado, entregado o despachado |
| Asignadas | Día en que se le asignó |
| En proceso | **Lo que tiene ahora**, sin importar el período: así una orden vieja no se esconde |
| Derivadas | Día de la derivación |

- «Todo» da el historial completo, el mismo número de antes. Otros períodos dan menos porque antes no se filtraban.
- **Derivadas:** se buscan en todas las órdenes, no solo en las que el técnico conserva. Límite: la orden guarda solo el último técnico anterior; si pasa por tres, el primero no cuenta.
- Cambiar el período ya no cambia el técnico elegido.
- Se quitó la gráfica «Comparativa»: repetía los números de la tabla. Ya no hay que esperar esa librería.
- Las explicaciones van en la ⓘ. El aviso de órdenes sin precio sigue a la vista.

## Pruebas
- `reportes-limpio.cjs` (nueva, 360, 390, 820 y 1280 px): 104 de 104. «Todo» se calcula aparte y coincide.
- `ui-global`, `atencion-limpia` (119) y `tecnico-panel` (135): pasan.
- Contra la versión en vivo, 390 y 1280 px: Estadísticas, Mi trabajo, Inicio y Configuración, idénticas.

## Pendiente
- El sí del dueño para publicar, y su revisión en iPhone.
- **Visto, sin tocar:** «Hoy» empieza a contar desde ayer. Lo comparten Reportes, Mi trabajo y Atención; se le pregunta aparte.
