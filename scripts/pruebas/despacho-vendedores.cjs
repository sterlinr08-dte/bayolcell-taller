// 16-dic-2026 · Reporte del despacho: solo vendedores, mensaje abierto y número del dueño en config_taller (datos inventados).
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/despacho-vendedores.cjs [carpeta-capturas]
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
      cache.tecnicos = [{ id: 't1', nombre: 'vendedor prueba', telefono: '8095550101', tipo_empleado: 'servicio' }, { id: 't2', nombre: 'VENDEDORA PRUEBA', telefono: '8095550102', tipo_empleado: 'servicio' }, { id: 't3', nombre: 'Técnico Uno', telefono: '8095550303', tipo_empleado: 'tecnico' }, { id: 't4', nombre: 'Vendedora Inactiva', telefono: '8095550404', tipo_empleado: 'servicio', activo: false }];
      const abiertos = []; window.open = (u) => { abiertos.push(u); return null; };
      let respuestas = ['8295550000']; window.pedirTexto = async () => respuestas.shift();
      _despReporteAbrir({ numero: '77', origen: 'taller', destino: 'oficina', fecha: '2026-12-15T16:40:00Z', usuario: 'Admin', equipos: [
        { modelo: 'iPhone 13 128GB', imei: '356789012345678', color: 'Azul', costo: 18500, lote: 'L-22' },
        { modelo: 'Samsung A54', imei: '356789012345679', color: 'Negro', costo: 9800, lote: 'L-22' }] }, null);
      await w(300);
      out.muse = !!document.querySelector('#modalDespRep .dr-muse') || /Pasar a Muse/.test(document.getElementById('modalDespRep').textContent);
      out.nombres = [...document.querySelectorAll('#drContactos .dr-n b')].map(x => x.textContent);
      out.abierto = document.querySelector('#modalDespRep .dr-sec:not(.dr-admin) details.dr-prev').open;
      out.textoVend = document.querySelector('#modalDespRep .dr-sec:not(.dr-admin) details.dr-prev pre').textContent;
      out.botones = [...document.querySelectorAll('#drContactos button')].map(x => Math.round(x.getBoundingClientRect().height));
      out.adminSin = document.getElementById('drAdminTel').textContent;
      await _despRepCambiarAdmin(); await w(300);
      out.adminTel = document.getElementById('drAdminTel').textContent; out.adminBD = window.__BD.tablas.config_taller[0].reporte_admin_tel;
      try { localStorage.clear(); } catch (e) {}
      out.otraCompu = _despAdminTel();
      document.querySelector('#drContactos .dr-btn.wa').click(); await w(200); out.url = abiertos[0] || '';
      out.ancho = document.documentElement.scrollWidth <= innerWidth;
      return out;
    });
    const t = `${W}px:`;
    c(`${t} ya no hay botón de Muse`, !r.muse);
    c(`${t} solo vendedores activos con teléfono`, JSON.stringify(r.nombres) === '["vendedor prueba","VENDEDORA PRUEBA"]', r.nombres);
    c(`${t} mensaje de vendedores abierto y sin costos`, r.abierto && /IMEI 356789012345678/.test(r.textoVend) && !/Costo/.test(r.textoVend));
    c(`${t} botones Enviar ≥ 44 px`, r.botones.length >= 2 && r.botones.every(h => h >= 44), r.botones);
    c(`${t} dueño empieza «sin número»`, r.adminSin === 'sin número', r.adminSin);
    c(`${t} número del dueño guardado en config_taller`, r.adminTel === '18295550000' && r.adminBD === '18295550000', [r.adminTel, r.adminBD]);
    c(`${t} otra computadora (sin memoria local) lo ve`, r.otraCompu === '18295550000', r.otraCompu);
    c(`${t} Enviar abre WhatsApp del vendedor`, r.url.startsWith('https://wa.me/18095550101?text='), r.url.slice(0, 40));
    c(`${t} sin desplazamiento horizontal`, r.ancho);
    c(`${t} sin errores de JS`, errs.length === 0, errs);
    if (OUT) { await p.evaluate(() => { document.querySelectorAll('#modalDespRep .dr-admin details').forEach(d => d.open = false); }); await p.locator('#modalDespRep .modal-box').screenshot({ path: OUT + '/despacho-vend-' + W + '.png' }); }
    await ctx.close();
  }
  await b.close(); console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTodo OK'); process.exit(fallos ? 1 : 0);
})();
