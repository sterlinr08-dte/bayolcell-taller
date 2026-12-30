# Publicado: ventana nueva del técnico y sus dos arreglos

- Autorización del dueño: «SI», a la pregunta de publicar en el taller la ventana nueva del técnico junto con el botón «Enviar a revisión» y la casilla que se desmarca al cancelar.
- PR #492, commit `75c3c75`. Las tres revisiones pasaron.
- Comprobado: los archivos de bayolcell.com son iguales a `main`. No se probó con cuenta real ni en iPhone.
- Apagar: `localStorage.bc_panel_tecnico_off='1'` (un equipo) o `window.BC_PTEC=false` en `taller.html` (todos).
- Pendiente: actualizar `reacond-flujo-completo.cjs` (se cuelga en la ventana del eSIM).
