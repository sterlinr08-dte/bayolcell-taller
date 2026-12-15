// 15-dic-2026 · Reporte del despacho: botón «Pasar a Muse» y números guardados en config_taller (datos inventados).
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/despacho-muse.cjs [carpeta-capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const OUT = process.argv[2] || '';
(async () => { const b = await chromium.launch(); let fallos = 0;
  const c = (n, ok, d) => { console.log((ok ? 'OK   ' : 'FALLO') + ' ' + n + (d !== undefined ? ' · ' + JSON.stringify(d).slice(0, 300) : '')); if (!ok) fallos++; };
  for (const W of [1280, 390]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 900 } });
    await ctx.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
    await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3000);
    const r = await p.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      sessionUser = { id: 'u1', nombre: 'Admin', usuario: 'admin', rol: 'admin', _tipo: 'usuario' };
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
      try { localStorage.clear(); } catch (e) {}
      window.__BD.tablas.config_taller = [{ id: 1, nombre: 'BayolCell' }];
      cache.configTaller = window.__BD.tablas.config_taller[0];
      cache.tecnicos = [{ id: 't1', nombre: 'alejandro espaillat', telefono: '8293968711' }, { id: 't2', nombre: 'YOSMEIRY', telefono: '8299210483' }];
      const abiertos = []; window.open = (u) => { abiertos.push(u); return null; };
      let respuestas = ['8095551234', '8295550000']; window.pedirTexto = async () => respuestas.shift();
      _despReporteAbrir({ numero: '77', origen: 'taller', destino: 'oficina', fecha: '2026-12-15T16:40:00Z', usuario: 'Admin', equipos: [
        { modelo: 'iPhone 13 128GB', imei: '356789012345678', color: 'Azul', costo: 18500, lote: 'L-22' },
        { modelo: 'Samsung A54', imei: '356789012345679', color: 'Negro', costo: 9800, lote: 'L-22' }] }, null);
      await w(300);
      out.museSinNum = document.getElementById('drMuseTel').textContent;
      const bt = [...document.querySelectorAll('#modalDespRep .dr-muse button')].map(x => { const r = x.getBoundingClientRect(); return [x.textContent.trim(), Math.round(r.height)]; });
      out.botones = bt;
      document.querySelector('#modalDespRep .dr-muse .dr-btn.wa').click(); await w(400);
      out.museTel = document.getElementById('drMuseTel').textContent; out.museGuardado = cache.configTaller.muse_tel; out.museBD = window.__BD.tablas.config_taller[0].muse_tel;
      out.url1 = abiertos[0] || '';
      out.texto1 = decodeURIComponent((abiertos[0] || '').split('text=')[1] || '');
      await _despRepCambiarAdmin(); await w(300);
      out.adminTel = document.getElementById('drAdminTel').textContent; out.adminBD = window.__BD.tablas.config_taller[0].reporte_admin_tel;
      document.querySelector('#modalDespRep .dr-muse .dr-btn.wa').click(); await w(300);
      out.texto2 = decodeURIComponent((abiertos[abiertos.length - 1] || '').split('text=')[1] || '');
      try { localStorage.clear(); } catch (e) {}
      out.otraCompu = _despMuseTel() + ' / ' + _despAdminTel();
      out.ancho = document.documentElement.scrollWidth <= innerWidth;
      return out;
    });
    const t = `${W}px:`;
    c(`${t} Muse empieza «sin número»`, r.museSinNum === 'sin número', r.museSinNum);
    c(`${t} botones de Muse ≥ 44 px`, r.botones.length === 2 && r.botones.every(x => x[1] >= 44), r.botones);
    c(`${t} pide el número y lo guarda en config_taller`, r.museTel === '18095551234' && r.museGuardado === '18095551234' && r.museBD === '18095551234', [r.museTel, r.museGuardado]);
    c(`${t} abre WhatsApp de Muse`, r.url1.startsWith('https://wa.me/' + r.museGuardado + '?text='), r.url1.slice(0, 40));
    c(`${t} mensaje a Muse trae a quién va y el reporte sin costos`, /Para Muse/.test(r.texto1) && /alejandro espaillat \(18293968711\)/.test(r.texto1) && /IMEI 356789012345678/.test(r.texto1) && !/Costo/.test(r.texto1));
    c(`${t} sin número del dueño, no va el administrativo`, !/administrativo/.test(r.texto1));
    c(`${t} número del dueño guardado en config_taller`, r.adminTel === '18295550000' && r.adminBD === '18295550000', [r.adminTel, r.adminBD]);
    c(`${t} con número del dueño va el administrativo con costos y lote`, /Reporte administrativo/.test(r.texto2) && /Costo total/.test(r.texto2) && /Lote L-22/.test(r.texto2));
    c(`${t} otra computadora (sin memoria local) ve los dos números`, r.otraCompu === r.museGuardado + ' / ' + r.adminBD, r.otraCompu);
    c(`${t} sin desplazamiento horizontal`, r.ancho);
    c(`${t} sin errores de JS`, errs.length === 0, errs);
    if (OUT) { await p.evaluate(() => { document.querySelectorAll('#modalDespRep details').forEach(d => d.open = false); }); await p.locator('#modalDespRep .modal-box').screenshot({ path: OUT + '/despacho-muse-' + W + '.png' }); }
    await ctx.close();
  }
  await b.close(); console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTodo OK'); process.exit(fallos ? 1 : 0);
})();
