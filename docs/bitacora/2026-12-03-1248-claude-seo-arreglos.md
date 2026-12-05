# 2026-12-03 12:48 — Arreglos pequeños de SEO en la página pública (sin publicar)

## Pedido
El dueño aprobó arreglos pequeños de SEO en bayolcell.com, en una rama aparte. No publicar a `main`, no unir, no abrir PR. Sin tocar el taller (`taller.html`, `taller-app.js`), Supabase ni datos del negocio.

## Qué cambió, por archivo
- **`sitemap.xml`**: se agregaron `catalogo.html` y `tienda.html` (son páginas públicas, sin `noindex`). Todas las fechas `lastmod` quedan en 2026-12-03.
- **`catalogo.html`**:
  - Título nuevo: «Catálogo de celulares en Santiago, Moca y Navarrete | Bayol Cell» (64 letras).
  - Se agregó `<link rel="canonical" href="https://bayolcell.com/catalogo.html">`, igual a su `og:url`.
- **`tienda.html`**:
  - Título nuevo: «Celulares y pantallas en Santiago, Moca y Navarrete | Bayol Cell» (64).
  - Se agregó el canonical `https://bayolcell.com/tienda.html`.
- **`index.html`**:
  - Título: «Reparación y venta de celulares: Santiago, Moca y Navarrete | Bayol Cell» (72; se cambió «en» por «:» para acortarlo).
  - Descripción (140 letras): «Venta, reparación y financiamiento de celulares en Santiago, Moca y Navarrete. Precios al día, taller con garantía y plan canje. Bayol Cell.». La página sí ofrece financiamiento.
  - `og:title` y `twitter:title` quedan en «Reparación y venta de celulares en Santiago, Moca y Navarrete». `og:description` y `twitter:description` usan el mismo texto que la descripción.
  - Datos para Google (JSON-LD): el `logo` de la organización y el de las 3 tiendas apunta ahora a `assets/logo-512.png` (512×512).
  - Bicicleta: la foto va dentro de un `<picture style="display:contents">` que sirve `bicicleta.webp` y deja `bicicleta.jpg` de respaldo. `display:contents` hace que las reglas de `.pieza img` sigan igual.
  - El H1 visible no se tocó.
- **`robots.txt`**: se quitaron los `Disallow` de `taller.html`, `prueba.html` y `autoeval.html`. Las tres páginas ya llevan `noindex`, y Google necesita poder abrirlas para ver ese `noindex`.
- **Imágenes nuevas** (los archivos originales se quedan donde estaban):
  - `assets/logo-512.png`: 18.8 KB. El `logo.png` original pesa 226 KB y lo siguen usando el catálogo, la tienda y los `image` del JSON-LD.
  - `assets/bicicleta.webp`: 114.5 KB, frente a 193.3 KB del `bicicleta.jpg`.

## Qué no se hizo y por qué
- **Coordenadas (`geo`)**: no hay latitud ni longitud exactas en el repo. Los `hasMap` son enlaces cortos `share.google/…`, sin coordenadas. **Falta: las coordenadas exactas de cada tienda. El dueño debe mandar el enlace de Google Maps con el pin de cada una.**
- **`ElectronicsStore` / servicio de reparación**: las 3 tiendas ya tienen un `hasOfferCatalog` con «Reparación de celulares con garantía», «Cambio de pantalla» y otros servicios. Eso ya es la forma válida y simple de schema.org, así que no se agregó un segundo tipo.
- **Video de la portada**: ya tenía `preload="none"` y `poster`. No había nada que cambiar.
- **`pantallas.html`**: es una página pública de venta (precios de pantallas), no una herramienta interna, así que no se le puso `noindex`. Sugerencia: darle canonical y meterla en el sitemap si el dueño quiere que Google la muestre.
- **H1 en `solicitud.html`**: no se agregó. Los títulos de la página usan estilos de `h2`, y cambiarlos cambia el diseño. Además la página lleva `noindex`, así que un H1 no ayuda al SEO.
- **Sugerencia para el H1 de la portada**: hoy dice «Tu solución móvil completa.», sin las palabras que la gente busca. Se podría añadir, sin cambiar el diseño, un texto oculto para lectores de pantalla o una línea pequeña tipo «Reparación y venta de celulares en Santiago, Moca y Navarrete». Queda a decisión del dueño.

## Pruebas
- Las etiquetas HTML de `index.html`, `catalogo.html` y `tienda.html` quedan bien cerradas: 0 errores, igual que antes del cambio (revisado con `html.parser` de Python).
- El JSON-LD de `index.html` pasa `JSON.parse` en node: Organization, WebSite y 3 MobilePhoneStore, con el logo nuevo.
- `sitemap.xml` se lee bien como XML (6 URL).
- Se miraron `logo-512.png` y `bicicleta.webp`: se ven bien.
- No se midió la portada en el navegador porque Playwright no está instalado en esta máquina. Antes de publicar, mirar la tarjeta de la bicicleta a 390 y a 1280 px.

## Estado
**Sin publicar.** Rama `claude/seo-arreglos`, subida a GitHub. No hay PR.

## Siguiente paso
1. El dueño revisa los cambios y manda los enlaces de Google Maps con el pin de cada tienda.
2. Con su «publícalo», se une a `main`.
3. Después se pide a Google Search Console que vuelva a leer el sitemap.
