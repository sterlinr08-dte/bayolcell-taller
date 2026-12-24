# Publicadas las cinco correcciones de Facturar y Arqueo (PR #470)

**Dueño:** «Sí, publícalo», con el aviso de facturas atrasadas solo para administradores. Sigue a `2026-12-24-0030-claude-auditoria-cinco-correcciones.md`.

| Qué | Resultado |
|---|---|
| PR | #470, commit `28d27580` en `main`; CI: 3 pruebas en verde |
| Migraciones | `20261201030000` y `20261224010000` aplicadas en 3 partes (`caja_reabrir_cuadre_tabla`, `caja_reabrir_cuadre_funcion`, `caja_auditoria`) |
| Permisos | `anon` y `authenticated` sin ejecutar las dos funciones ni leer o escribir el historial (catálogo) |
| Funciones | `infoplus-arqueo` v7, `infoplus-facturas-taller` v1 (nueva), `infoplus-factura-enviar` v8; iguales al repo; 403 sin permiso |
| Página | `arq10` y `caja21` en vivo; archivos iguales a `main` |

**Diferencia con lo aprobado.** `infoplus-factura-preparar` e `infoplus-prefacturas-pendientes` no se volvieron a publicar: el cambio de `factura-armar.ts` (el comentario) no altera lo que responden. Quedan con la copia anterior de ese archivo; se igualan la próxima vez que se toquen.

**Facturas atrasadas en Navarrete (15 al 24-dic).** Cuatro: CO00101495, CO00101531, CO00101574 y CO00101417 (RD$ 230.00, hecha cerca del 21). La cuarta no estaba en las revisiones anteriores.

**Sin verificar.** Ninguna pantalla con sesión real; que Info Plus guarde el comentario y `codempleado3`; una factura «en duda» real. No se envió ninguna factura ni se tocó ningún secreto: `caja_facturas`, `caja_cuadres` y el historial siguen en 0.

**Siguiente.** Una factura de prueba del dueño, con comentario; mandar el número antes de anularla.
