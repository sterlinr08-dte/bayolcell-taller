// 06-dic-2026 · Probador de teléfonos propio (dueño: «haz una copia y hazlo tú», en vez de mobile-agent-testers).
// Recorre TODAS las pantallas del taller como administrador, con datos de prueba (supabase-stub.js, nunca la base real),
// en varios teléfonos y en PC, y revisa en cada una:
//   · que nada se salga del ancho (desplazamiento de lado de la página);
//   · toques de menos de 44 × 44 px (botones, enlaces-botón, casillas);
//   · letra de controles de menos de 13 px;
//   · campos con letra de menos de 16 px (el iPhone hace zoom al tocarlos);
//   · errores de JavaScript al abrir la pantalla.
// Sale un informe (Markdown + JSON) y una foto por pantalla y equipo. No gasta nada: usa los navegadores de esta máquina.
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/probador-movil.cjs <carpeta-salida> [solo=v-xxx,v-yyy]
const { chromium, webkit, devices } = require('playwright'); const fs = require('fs'); const path = require('path'); const B = __dirname;
const OUT = process.argv[2] || path.join(B, 'salida-probador');
const SOLO = (process.argv[3] || '').replace(/^solo=/, '').split(',').filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });
const EQUIPOS = [
  { k: 'iphone-se', n: 'iPhone SE (pantalla chica)', motor: null, d: devices['iPhone SE'] },
  { k: 'iphone-grande', n: 'iPhone 15 Pro Max', motor: null, d: devices['iPhone 15 Pro Max'] || devices['iPhone 14 Pro Max'] },
  { k: 'android', n: 'Android (Pixel 7)', motor: chromium, d: devices['Pixel 7'] },
  { k: 'pc', n: 'PC 1280 × 900', motor: chromium, d: { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 } },
];

async function revisarPantalla(p) {
  return p.evaluate(() => {
    const vista = document.querySelector('.view.active') || document.body;
    const vw = innerWidth, visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05; };
    const nombre = (el) => (el.getAttribute('aria-label') || el.title || el.innerText || el.value || el.placeholder || el.id || el.className || el.tagName).toString().replace(/\s+/g, ' ').trim().slice(0, 50);
    // dentro de una caja que se desliza de lado (tabla ancha a propósito): no cuenta como desborde de la página
    const enCajaDeslizable = (el) => { for (let x = el.parentElement; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if ((o === 'auto' || o === 'scroll' || o === 'hidden') && x.scrollWidth > x.clientWidth + 1) return true; } return false; };
    const desborde = document.documentElement.scrollWidth > vw + 1;
    const salen = [...vista.querySelectorAll('*')].filter((el) => { if (!visible(el)) return false; const r = el.getBoundingClientRect(); return r.right > vw + 2 && r.left < vw && !enCajaDeslizable(el); })
      .filter((el, i, a) => !a.some((p) => p !== el && p.contains(el))).slice(0, 6).map((el) => ({ que: nombre(el), ancho: Math.round(el.getBoundingClientRect().right) }));
    const toques = [...vista.querySelectorAll('button, a.btn, [role="button"], [role="tab"], input[type="checkbox"], input[type="radio"], select, summary')]
      .filter(visible).filter((el) => { const r = el.getBoundingClientRect(); let lab = el.closest('label'); const rl = lab ? lab.getBoundingClientRect() : r; return Math.max(r.height, rl.height) < 43.5 || Math.max(r.width, rl.width) < 43.5; })
      .map((el) => { const r = el.getBoundingClientRect(); return { que: nombre(el), w: Math.round(r.width), h: Math.round(r.height) }; });
    const letraChica = [...vista.querySelectorAll('button, [role="button"], [role="tab"], select, label, input, a.btn')].filter(visible)
      .filter((el) => (el.innerText || el.value || '').trim() && parseFloat(getComputedStyle(el).fontSize) < 12.95)
      .map((el) => ({ que: nombre(el), px: parseFloat(getComputedStyle(el).fontSize) }));
    const zoom = [...vista.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=hidden]), select, textarea')].filter(visible)
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 15.95).map((el) => ({ que: nombre(el), px: parseFloat(getComputedStyle(el).fontSize) }));
    const vacia = !(vista.innerText || '').trim();
    return { desborde, anchoPagina: document.documentElement.scrollWidth, vw, salen, toques, letraChica, zoom, vacia };
  });
}

(async () => {
  const resultados = [];
  // Safari (WebKit) si está instalado; si no, se simula el iPhone con Chrome (mismo tamaño, toque y escala) y se avisa.
  let hayWebkit = true; try { const w = await webkit.launch(); await w.close(); } catch (e) { hayWebkit = false; }
  for (const eq of EQUIPOS) {
    if (!eq.motor) { eq.motor = hayWebkit ? webkit : chromium; if (!hayWebkit) eq.n += ' (simulado en Chrome)'; }
    const opc = { ...eq.d }; if (eq.motor === chromium && opc.defaultBrowserType === 'webkit') delete opc.defaultBrowserType;
    const nav = await eq.motor.launch();
    const ctx = await nav.newContext(opc);
    await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, (r) => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); return r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
    const p = await ctx.newPage(); let errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 140)));
    await p.goto('http://127.0.0.1:8788/taller.html?probador=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
    await p.evaluate(() => {
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
      sessionUser = { id: 'a1', nombre: 'Prueba', rol: 'admin', _tipo: 'admin', _permisos: {} }; try { isAdminUser = () => true; } catch (e) {}
      try { if (typeof applyAccessControls === 'function') applyAccessControls(); } catch (e) {}
    });
    await p.waitForTimeout(2500);   // las capas agregan sus pantallas (cuentas por cobrar, etc.)
    let vistas = await p.evaluate(() => [...document.querySelectorAll('.view[id^="v-"]')].map((v) => v.id));
    if (SOLO.length) vistas = vistas.filter((v) => SOLO.includes(v));
    errs = [];
    for (const v of vistas) {
      const antes = errs.length;
      await p.evaluate((id) => { const k = id.slice(2); try { nav(k, document.getElementById('menu-' + k)); } catch (e) { document.querySelectorAll('.view').forEach((x) => x.classList.remove('active')); document.getElementById(id).classList.add('active'); } window.scrollTo(0, 0); }, v);
      await p.waitForTimeout(1300);
      let r; try { r = await revisarPantalla(p); } catch (e) { r = { fallo: String(e.message).slice(0, 120) }; }
      r.errores = errs.slice(antes);
      const foto = `${eq.k}__${v}.png`;
      await p.screenshot({ path: path.join(OUT, foto) }).catch(() => {});
      resultados.push({ equipo: eq.k, equipoNombre: eq.n, vista: v, foto, ...r });
    }
    await nav.close();
  }
  fs.writeFileSync(path.join(OUT, 'informe.json'), JSON.stringify(resultados, null, 1));
  // ---- informe en español ----
  const porVista = {}; resultados.forEach((r) => { (porVista[r.vista] = porVista[r.vista] || []).push(r); });
  const prob = (r) => (r.desborde ? 1 : 0) + (r.toques || []).length + (r.zoom || []).length + (r.letraChica || []).length + (r.errores || []).length;
  let md = `# Informe del probador de teléfonos\n\n${new Date().toLocaleString('es-DO')} · ${EQUIPOS.map((e) => e.n).join(' · ')} · ${Object.keys(porVista).length} pantallas · datos de prueba\n\n`;
  md += '| Pantalla | ' + EQUIPOS.map((e) => e.k).join(' | ') + ' |\n|---|' + EQUIPOS.map(() => '---').join('|') + '|\n';
  Object.keys(porVista).sort().forEach((v) => { md += `| ${v} | ` + EQUIPOS.map((e) => { const r = porVista[v].find((x) => x.equipo === e.k); if (!r) return '—'; const n = prob(r); return n ? (r.desborde ? '↔ ' : '') + n : '✓'; }).join(' | ') + ' |\n'; });
  md += '\n↔ = la página se sale del ancho. El número = problemas encontrados.\n\n## Detalle\n';
  Object.keys(porVista).sort().forEach((v) => {
    const rs = porVista[v].filter((r) => prob(r)); if (!rs.length) return;
    md += `\n### ${v}\n`;
    rs.forEach((r) => {
      md += `- **${r.equipoNombre}** (foto \`${r.foto}\`)\n`;
      if (r.desborde) md += `  - Se sale del ancho: página de ${r.anchoPagina} px en pantalla de ${r.vw} px. ${(r.salen || []).map((s) => `«${s.que}» llega a ${s.ancho} px`).join('; ')}\n`;
      if ((r.toques || []).length) md += `  - Toques chicos (${r.toques.length}): ${r.toques.slice(0, 8).map((t) => `«${t.que}» ${t.w}×${t.h}`).join('; ')}${r.toques.length > 8 ? '…' : ''}\n`;
      if ((r.zoom || []).length) md += `  - Campos que hacen zoom en iPhone (${r.zoom.length}): ${r.zoom.slice(0, 6).map((t) => `«${t.que}» ${t.px}px`).join('; ')}\n`;
      if ((r.letraChica || []).length) md += `  - Letra chica en controles (${r.letraChica.length}): ${r.letraChica.slice(0, 6).map((t) => `«${t.que}» ${t.px}px`).join('; ')}\n`;
      if ((r.errores || []).length) md += `  - Errores de JavaScript: ${r.errores.slice(0, 3).join(' | ')}\n`;
    });
  });
  fs.writeFileSync(path.join(OUT, 'informe.md'), md);
  const total = resultados.reduce((s, r) => s + prob(r), 0);
  console.log(`${resultados.length} revisiones · ${total} problemas · informe en ${path.join(OUT, 'informe.md')}`);
})();
