# Claude · Publicado: arreglos SEO de bayolcell.com (PR #419) y HTTPS forzado

- **Origen:** reel de SEO con Claude (instagram.com/reel/DgewYKvCTvY). El dueño pidió una revisión SEO de bayolcell.com y eligió: arreglos pequeños, que Claude active HTTPS y páginas por tienda (opción A).
- **HTTPS:** se activó «Enforce HTTPS» en GitHub Pages por la API, con la autorización del dueño. Verificado: `http://bayolcell.com` responde 301 y redirige a `https://`.
- **PR #419** fusionado (squash `ad534418`), con «Publícalo» del dueño. Detalle en `2026-12-03-1248-claude-seo-arreglos.md`.
  - Verificado en vivo: título nuevo de la portada, `sitemap.xml` con 6 URL y `assets/logo-512.png` (18,827 B).
  - La bicicleta en WebP mide lo mismo en pantalla que antes: 142×250 a 390 px y 244×429 a 1280 px, sin errores. Se probó con el navegador de la sesión.
- **Pendiente del dueño:**
  - Enlace de Google Maps de cada tienda, para las coordenadas.
  - 2 o 3 fotos de cada local.
  - Servicios de cada tienda, para las páginas /santiago, /moca y /navarrete.
  - Etiqueta `google-site-verification` para Search Console. Después, enviar el sitemap en Search Console.
  - Decidir si cambia la frase principal de la portada («Tu solución móvil completa») para que diga «reparación de celulares».
- **Sugerencia sin hacer:** `pantallas.html` es pública; conviene darle canonical y agregarla al sitemap.
