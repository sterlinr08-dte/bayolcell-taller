# HERRAMIENTAS.md — qué tenemos disponible y para qué

**Regla del dueño (08-oct-2026):** antes de empezar cualquier pedido, la IA lee este archivo y usa de una vez la herramienta que corresponda, sin esperar a que el dueño la nombre.

- Este archivo vale para los 3 negocios: NEXUS PRO, STUDIO y BAYOL CELL.
- Si se instala o conecta algo nuevo, se agrega aquí y se deja la entrada en la bitácora.

## Kit de catálogo y skills copiadas (13-oct-2026)
- **`herramientas/kit-catalogo/README.md`**: cómo hacer el catálogo de precios (plantilla HTML → páginas PNG + PDF), el flyer de pantallas, las recetas probadas (Buzzy para imágenes y música, reels cuadro a cuadro, subtítulos exactos, volumen −14 LUFS) y lo que falla.
- Se copiaron a `.claude/skills/` las skills de NEXUS PRO que faltaban aquí: diseño, marketing, anuncios, SEO, video (HyperFrames y Remotion), revisión de código y seguridad. Licencias en `.claude/skills/LICENCIAS-TERCEROS.md`.

## Reglas que siempre aplican

**Cuentas, claves y pagos**
- No conectar cuentas, iniciar sesión ni gastar en servicios de pago sin el OK del dueño.
- El dueño escribe sus claves él mismo en el panel. Nunca se pegan en el chat ni en el repo.

**Redes sociales y mensajes**
- **Publicar, comentar o mandar mensajes** (Instagram, Facebook, WhatsApp, anuncios) se hace solo si el dueño lo pide y aprueba cada publicación.
- Mirar, leer o analizar sí se puede hacer libremente.

**Videos con IA**
- Revisar cuadro por cuadro antes de entregar:
  - el iPhone tiene **un solo** módulo de cámara arriba a la izquierda;
  - las manos tienen 5 dedos;
  - no hay letreros con letras inventadas;
  - nada cambia de forma de un cuadro a otro.
- No usar la cara de personas reales famosas con fines comerciales.

**HyperFrames**
- Siempre con la telemetría apagada (`HYPERFRAMES_NO_TELEMETRY=1`, `DO_NOT_TRACK=1`).
- Nunca usar `npx hyperframes usage`.

## Por necesidad

### Videos, reels y anuncios en video
| Herramienta | Para qué | Estado |
|---|---|---|
| **HyperFrames** (skills `hyperframes`, `general-video`, `motion-graphics`, `product-launch-video`, `music-to-video`, `embedded-captions`, `talking-head-recut`, `slideshow`, `faceless-explainer`, `media-use`, `hyperframes-*`) | Armar el video final en esta máquina: textos animados, transiciones, logo, música y cierre. | Instalado (nexus-pro y, desde el 13-oct-2026, también en este repo). Gratis. |
| **Buzzy** (MCP) | Generar imágenes y clips de video con IA: escenas, manos reparando, productos. Modelos probados: MiniMax-H3 (video) y Nano Banana (imagen). Seedance falla con personas reales. | Conectado. Usa créditos; el dueño autorizó usarlos para los videos de BAYOL. |
| **Higgsfield** (MCP) | Otra opción de video e imagen con IA, avatares, anuncios y publicar en TikTok. | Conectado. Pedir OK antes de gastar créditos o publicar. |
| **Remotion** (skills `remotion-*`) | Videos hechos con código, como el de la web de BAYOL (`videos-remotion/`). | Instalado. |
| **ffmpeg / yt-dlp** | Cortar, unir, poner audio y revisar cuadros. Bajar videos públicos. | En la sesión (scratchpad). |

### Redes sociales e Instagram
| Herramienta | Para qué | Estado |
|---|---|---|
| **`ver-video-redes`** (skill) | Pasar un enlace de Instagram, TikTok, Facebook o YouTube: baja el video, saca los cuadros y el audio, y compara canciones. | Instalada (nexus-pro). Funciona con publicaciones públicas. |
| **`analizar-instagram`** (skill, BAYOL) | Leer el perfil completo, ver qué publicación funcionó mejor, sacar los precios de los flyers y guardar la guía de marca. | Creada en bayolcell-taller. Para el perfil completo hace falta Supermetrics autorizado. |
| **`replica-*`** (11 skills, Jakeschincariol/replica-skill, MIT) | Copiar las FUNCIONES de una app o página (no su código ni su marca): `/replica-recon` (estudiarla) → architect → design → build → backend → test → diff → entrepreneur → brand → launch → deploy. | Instaladas el 10-oct-2026 en `.claude/skills/` de bayolcell-taller, nexus-pro y studio-rd. Solo las instrucciones: los programitas de Python del autor NO se copiaron (la seguridad de la sesión bloquea código de terceros); esos pasos se hacen a mano. |
| **Supermetrics** (MCP) | Datos de Instagram y Facebook: publicaciones, likes, vistas, alcance, mejores Reels, seguidores y **perfiles públicos de la competencia** (`IGPD2`, vía oficial de Meta). | **Conectado (09-oct-2026)** con la cuenta bayolcellsrl@gmail.com, «Team bayolcellsrl», Facebook «Bayol Cell RD». Prueba gratis hasta ~21-oct. |
| **`ig-*`** (13 skills, Jakeschincariol/instagram-agent-skill, MIT) | `ig-reel` (guion con 3 ganchos, texto en pantalla y tiempos), `ig-viral` (qué funciona en el nicho), `ig-carousel`, `ig-story`, `ig-caption`, `ig-plan`, `ig-profile`, `ig-audit`, `ig-reply`, `ig-comment`, `ig-dm`, `ig-repurpose` y `ig-human` (quita el tono de IA). | Instaladas el 17-oct-2026 en `.claude/skills/` de bayolcell-taller, **con sus programitas de Python** (revisados: solo procesan texto en la computadora, no se conectan a internet). Nada se publica solo: el dueño sube lo que salga. |
| **`video-understand`** (skill, OpenMontage, AGPL-3.0) | Entender un video local: saca los cuadros clave (por escena, cuadros clave o cada X segundos) con ffmpeg y lo transcribe con Whisper, todo sin claves ni internet. Complementa a `ver-video-redes` (que baja el video del enlace). | Instalada el 17-oct-2026 en `.claude/skills/` de bayolcell-taller, con su licencia. Whisper se instala solo si hace falta transcribir. |
| **`precios-competencia`** (skill, BAYOL) | «Mira el perfil de X y mándame los precios»: lee Instagram por Supermetrics (respaldo: TikTok público) y compara con el catálogo y los flyers de BAYOL. | Creada en bayolcell-taller. |
| **Windsor.ai** (MCP) | Datos de redes y anuncios. También puede publicar imágenes en Instagram o responder comentarios, solo con aprobación. | Conectado. Requiere conectar cada cuenta. |
| **Meta Ads** (MCP) | Biblioteca de anuncios (ver qué anuncios corre la competencia en RD), campañas, públicos y promocionar publicaciones. | Conectado. Crear o pausar anuncios solo con orden del dueño. |
| **Zernio** | Bandeja de mensajes de WhatsApp, Instagram y Messenger de los CRM (BAYOL, STUDIO). | En uso por los CRM. |
| **Firecrawl** (MCP) | Buscar en la web y leer páginas: competencia, tendencias, precios públicos. | Conectado. |

### Diseño de pantallas y páginas
`apple-design`, `frontend-design`, `ui-ux-pro-max`, `web-design-guidelines`, `emil-design-eng`, `review-animations`, `animation-vocabulary`, `canvas-design`.

En bayolcell-taller y studio-rd también está `impeccable`. **Figma** (MCP) está conectado para diseños.

### Referencias de diseño que mandó el dueño
La lista completa (con la regla y cómo se usan) está en **`docs/REFERENCIAS-DISENO.md`**, el mismo archivo en los 3 proyectos. Leerla antes de cualquier pedido de diseño, y agregar ahí (en los 3) cada referencia nueva que mande el dueño.

### Seguridad
- `security-audit`, de Cloudflare. La auditoría completa se hace solo si se pide.
- `penetration-testing-with-strix`, `fix-security-vulnerabilities-with-strix`, `ci-security-scanning-with-strix`, `managed-pentesting-with-strix`, `gstack-cso`.

### Código, revisión y base de datos
- **Revisión y depuración:** `gstack-review`, `gstack-investigate`, `gstack-plan-eng-review`, `gstack-spec`, `gstack-health`.
- **Simplificar y arquitectura:** `ponytail*` (simplificar), `senior-architect`.
- **Pruebas:** `webapp-testing`.
- **Seguridad al editar:** `gstack-careful`, `gstack-guard`, `gstack-freeze`.
- **Base de datos:** **Supabase** (MCP), para consultar, migraciones y Edge Functions de los 3 proyectos, siempre con cuidado en producción. En bayolcell-taller también `supabase` y `supabase-postgres-best-practices`.
- **Plataformas:** **Cloudflare** (MCP), **Sentry** (MCP, errores), **GitHub**.

### Negocio, correo y documentos
- `lead-research-assistant` (buscar clientes o empresas), `invoice-organizer` (facturas), `gstack-plan-ceo-review`, `gstack-retro`.
- **Gmail** (MCP): leer y redactar. Enviar solo con OK.
- **GoDaddy** (MCP): dominios.
- **WhatsApp Business Tools** (MCP): números y plantillas de Meta. Nada se envía sin OK.
- **Docs y páginas:** documentos y páginas para compartir.

### Herramientas propias tomadas de la comunidad (23-oct-2026)
- **Candado de secretos** (`.claude/hooks/secretos.sh`, hook PreToolUse·Bash): antes de cada `git commit` o `git push` de Claude revisa lo que se va a confirmar o subir; si encuentra algo que parece una clave (Info Plus `clave=`, JWT service_role, Anthropic, Stripe, AWS, GitHub, Slack, llaves privadas, `token=…`) lo bloquea y dice la línea. Idea de *Agent Guard* (MIT), hecha en casa sin descargas. Falso positivo seguro: `SECRETOS_OFF=1` delante del comando.
- **Recarga de la memoria** (`.claude/hooks/memoria.sh`, hook SessionStart: al iniciar, reanudar y compactar). Muestra completa `docs/MEMORIA-ESENCIAL.md` y la lista de secciones de `docs/MEMORIA.md`, y señala la MEMORIA de los otros 2 proyectos. Solo lee; nunca falla. La salida de un hook se corta a ~10 mil caracteres: mantenerla por debajo de 9,500 (`CLAUDE_PROJECT_DIR=$PWD bash .claude/hooks/memoria.sh | wc -c`). Documentado el 02-dic-2026.
- **Candado de minificación** (`.claude/hooks/minificar.sh`, hook PreToolUse·Bash, 23-oct-2026): antes de un `git push` de Claude, si `taller-app.js` cambió y `taller-app.min.js` no corresponde, corre `scripts/minificar.sh` y **bloquea el push** hasta confirmar el `.min.js` nuevo. Apagar para un push: `MINIFICAR_OFF=1`. Producción carga `taller-app.min.js`. Documentado el 02-dic-2026.
- **`redaccion-clara`** (`.claude/skills/redaccion-clara`): revisa o reescribe textos en español para pantallas, WhatsApp y la IA según la regla del dueño (cortos, profesionales, sin redundancia). Adaptación en español de las categorías de *avoid-ai-writing* (MIT), que solo existe en inglés. Usarla antes de dejar un texto nuevo.
- **`launch-check`** (`.claude/skills/launch-check`, de la colección Antigravity/AAS; MIT, solo biblioteca estándar de Python, no manda nada a terceros): revisión pasiva de un sitio en vivo: claves expuestas en el frontend, tablas abiertas de Supabase (solo con `--owner-check`), cabeceras de seguridad, diseño a 375 px, SEO y velocidad. Usar antes de publicar algo grande. Primera corrida 23-oct: bayolcell.com 54/100 y nexusprord.com 58/100, sin claves expuestas; faltan cabeceras HSTS, CSP y X-Frame-Options (van en Cloudflare).
- **Revisadas y NO instaladas** de esa colección: `production-audit` (manda el repo a api.commit.show), `verify-document` y `extract-document-data` (suben los documentos a stipple.sh). Van contra la regla de no mandar datos a servicios externos.

## Atajos: «quiero…» → herramienta

| El dueño dice | Se usa |
|---|---|
| «Hazme un video o reel» | `hyperframes` + Buzzy para escenas + revisión cuadro por cuadro |
| «Mira este video de Instagram/TikTok» | `ver-video-redes` |
| «Qué está funcionando en mi Instagram» | `analizar-instagram` + Supermetrics |
| «Qué hace la competencia» | Biblioteca de anuncios de Meta + Firecrawl + Supermetrics (perfiles públicos) |
| «Mejora esta pantalla» | `apple-design` / `impeccable` / `ui-ux-pro-max` |
| «Quiero un efecto, una animación o algo más bonito» | Primero las **Referencias de diseño** (Kitchen, Originkit, GetLayers) + `apple-design` |
| «Revisa la seguridad» | `security-audit` |
| «Algo falla» | `gstack-investigate` + Sentry + Supabase logs |
| «Haz una campaña» | Meta Ads (con aprobación) + video con HyperFrames |
| «¿Hay una skill para esto?» (buscar en skills.sh) | `/find-skills` (**solo busca**; instalar exige revisión y OK del dueño; MIT, 22-dic-2026) |
| «Antes de empezar, pregúntame hasta que el plan quede claro» | `/grill-me` (usa `grilling`; instalada 18-oct-2026, MIT) |
| «No entendí, explícamelo más sencillo» | `/wait-what` (adaptada a español sencillo) |
| «Vamos a seguir en otro chat» | `/handoff` (deja el resumen como entrada de `docs/bitacora/`) |
| «Critica esta idea de negocio sin rodeos» | `/abogado-del-diablo` (8 ángulos y veredicto; solo lectura) |
| «Se nota hecho con IA» / «quítale lo genérico» | `unslop` (heydamir, CC BY 4.0, 15-dic-2026): revisión de huellas de IA + dirección que el dueño aprueba antes de tocar |

- **`puntos-de-control`** (23-oct-2026): forma de trabajar del dueño, inspirada en el plugin VibeWise (MIT; no instalado, solo la idea). Antes de código no trivial: 2–3 opciones con ventajas y desventajas, él decide; después, informe de qué cambió y qué pruebas pasaron. Se usa sola.

## Obsidian (notas) — 27-oct-2026
Paquete oficial **kepano/obsidian-skills** (MIT, revisado): `obsidian-markdown` (notas con enlaces y avisos), `obsidian-bases` (vistas tabla/tarjetas), `json-canvas` (lienzos y mapas mentales), `obsidian-cli` (solo con Obsidian abierto en la PC del dueño), `defuddle` y `knap` (piden instalar un programa con npm: solo con el OK del dueño).

## Skills en `.claude/skills/` que faltaban en esta lista (02-dic-2026)
- **`the-architect`**: entrevista y plano completo antes de un proyecto o función grande.
- **`design-taste-frontend`** (Taste Skill): dirección de arte para páginas públicas nuevas; pesada, no para el taller.
- **`nexus-convenciones`**, **`nexus-investigar`**, **`nexus-nuevo-cliente`**, **`nexus-publicar`**: convenciones del ecosistema NEXUS, investigar una página o competidor, levantar un cliente nuevo y la revisión antes de publicar a `main`.
- **`i-have-adhd`**: respuestas con la siguiente acción primero y pasos numerados.
- **`figma`** (importar de Figma a HyperFrames), **`pr-to-video`** (video que explica un PR), **`remotion-to-hyperframes`** (pasar un video de Remotion a HyperFrames).
- Las de anuncios (`ads*`), SEO (`seo-*`) y marketing están cubiertas en general por la nota del 13-oct de arriba.
- **Ojo:** `.claude/skills/seo/` y `.claude/skills/seo-geo/` solo tienen `references/` y **no tienen `SKILL.md`**, así que no cargan. No se arreglaron (pendiente si el dueño las quiere).
