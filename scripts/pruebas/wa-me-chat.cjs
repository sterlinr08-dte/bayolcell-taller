// 07-dic-2026 · Enlaces https://wa.me/<número> dentro del chat del taller abren el chat del cliente en el CRM.
// Datos inventados (supabase-stub.js). Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/wa-me-chat.cjs [capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const SHOTS = process.argv[2] || '';
(async () => { const b = await chromium.launch(); let fallos = 0;
 const ok = (c, t, x) => { console.log((c ? 'PASS ' : 'FAIL ') + t + (c ? '' : ' · ' + JSON.stringify(x))); if (!c) fallos++; };
 for (const W of [390, 1280]) { const ctx = await b.newContext({ viewport: { width: W, height: W < 500 ? 844 : 900 } });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.addInitScript(() => { try { localStorage.setItem('bayol_subtab_crmlinea', 'mensajes'); } catch (e) {} });
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
  const r = await p.evaluate(async () => {
    const out = {}; const w = ms => new Promise(r => setTimeout(r, ms));
    sessionUser = { id: '11111111-1111-4111-8111-111111111111', nombre: 'Admin', usuario: 'admin', rol: 'admin', _tipo: 'usuario' }; document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; document.getElementById('appLoader').style.display = 'none';
    const t = (n) => new Date(Date.now() - n * 60000).toISOString();
    __BD.tablas.whatsapp_hilos = [
      { id: 'hAdm', linea_id: 'l1', telefono_e164: '18295893292', nombre_perfil: 'Administracion', ultimo_mensaje_at: t(1), no_leidos_count: 0 },
      { id: 'hMismo', linea_id: 'l1', telefono_e164: '18090000001', nombre_perfil: 'Cliente misma línea', ultimo_mensaje_at: t(5) },
      { id: 'hOtra', linea_id: 'l3', telefono_e164: '18090000002', nombre_perfil: 'Cliente Navarrete', ultimo_mensaje_at: t(9) },
      { id: 'hDosA', linea_id: 'l2', telefono_e164: '18090000003', nombre_perfil: 'Dos A', ultimo_mensaje_at: t(3) },
      { id: 'hDosB', linea_id: 'l3', telefono_e164: '18090000003', nombre_perfil: 'Dos B', ultimo_mensaje_at: t(20) },
      { id: 'hGiA', linea_id: 'l1', telefono_e164: '18090000004', nombre_perfil: 'Gisell Santiago', ultimo_mensaje_at: t(40) },
      { id: 'hGiB', linea_id: 'l3', telefono_e164: '18090000004', nombre_perfil: 'Gisell Navarrete', ultimo_mensaje_at: t(2) },
      { id: 'hOculta', linea_id: 'l9', telefono_e164: '18090000005', nombre_perfil: 'Línea no visible', ultimo_mensaje_at: t(2) },
    ];
    __BD.tablas.whatsapp_mensajes = [{ id: 'm1', hilo_id: 'hAdm', direccion: 'in', cuerpo: 'Caso para tu seguimiento\n👉 Escríbele al cliente aquí: https://wa.me/18090000001\nOtro: https://wa.me/18090000002\nDoble: https://wa.me/18090000003\nSin chat: https://wa.me/18099999999.\nGisell: https://wa.me/18090000004\nOculta: https://wa.me/18090000005', creado_en: t(1), tipo_contenido: 'texto' }];
    window.__abiertos = []; window.open = (u) => { __abiertos.push(u); return null; };
    nav('crmLinea'); await w(1200);
    _crmEstructura = [{ id: 'sSti', nombre: 'Santiago', lineas: [{ id: 'l1', nombre: 'Reparación', sucursal_id: 'sSti' }, { id: 'l2', nombre: 'Servicio al Cliente', sucursal_id: 'sSti' }] }, { id: 'sNav', nombre: 'Navarrete', lineas: [{ id: 'l3', nombre: 'Principal', sucursal_id: 'sNav' }] }];
    seleccionarLineaCRM('l1', 'Santiago', 'Reparación'); await w(1500);
    await abrirHiloWhatsapp('hAdm'); await w(600);
    const links = [...document.querySelectorAll('a.wa-me-int')];
    out.links = links.length; out.dataTel = links.map(a => a.dataset.tel);
    const clic = async (tel) => { const a = [...document.querySelectorAll('a.wa-me-int')].find(x => x.dataset.tel === tel); a.click(); await w(200); for (let i = 0; i < 80 && _waAbriendoInterno; i++) await w(100); await w(300); };
    await clic('18090000001'); out.mismo = { hilo: _waHiloId, linea: _crmLineaActualId };
    await abrirHiloWhatsapp('hAdm'); await w(500);
    await clic('18090000002'); out.otra = { hilo: _waHiloId, linea: _crmLineaActualId };
    seleccionarLineaCRM('l1', 'Santiago', 'Reparación'); await w(1200); await abrirHiloWhatsapp('hAdm'); await w(500);
    await clic('18090000003'); const menu = document.getElementById('waTelMenu');
    out.menu = menu ? [...menu.querySelectorAll('button')].map(b => b.textContent.trim()) : null;
    out.menuAlto = menu ? Math.min(...[...menu.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().height))) : 0;
    if (menu) { menu.querySelectorAll('button')[1].click(); await w(200); for (let i = 0; i < 80 && _waAbriendoInterno; i++) await w(100); await w(300); }
    out.dos = { hilo: _waHiloId, linea: _crmLineaActualId, menuCerrado: !document.getElementById('waTelMenu') };
    seleccionarLineaCRM('l1', 'Santiago', 'Reparación'); await w(1200); await abrirHiloWhatsapp('hAdm'); await w(500);
    await clic('18099999999'); out.sinChat = { abiertos: __abiertos.slice(), hilo: _waHiloId };
    await clic('18090000004'); const m2 = document.getElementById('waTelMenu'); out.gisell = m2 ? [...m2.querySelectorAll('button')].map(b => b.textContent.trim()) : null;
    if (m2) { m2.querySelectorAll('button')[1].click(); await w(200); for (let i = 0; i < 80 && _waAbriendoInterno; i++) await w(100); await w(300); }
    out.gisellAbre = { hilo: _waHiloId, linea: _crmLineaActualId };
    seleccionarLineaCRM('l1', 'Santiago', 'Reparación'); await w(1200); await abrirHiloWhatsapp('hAdm'); await w(500);
    await clic('18090000005'); out.oculta = { abiertos: __abiertos.slice(-1), hilo: _waHiloId, linea: _crmLineaActualId };
    return out;
  });
  ok(r.links === 6 && r.dataTel.join() === '18090000001,18090000002,18090000003,18099999999,18090000004,18090000005', `${W}: los 6 enlaces wa.me se marcan para abrir aquí (sin el punto final)`, r);
  ok(r.mismo.hilo === 'hMismo' && r.mismo.linea === 'l1', `${W}: número con chat en la misma línea → abre ese chat`, r.mismo);
  ok(r.otra.hilo === 'hOtra' && r.otra.linea === 'l3', `${W}: chat en otra sucursal (Navarrete) → cambia de línea y lo abre`, r.otra);
  ok(r.menu && r.menu.length === 3 && /Santiago · Servicio al Cliente/.test(r.menu[0]) && /Navarrete · Principal/.test(r.menu[1]) && r.menuAlto >= 44, `${W}: mismo número en 2 líneas → menú para elegir (botones ≥ 44 px)`, { m: r.menu, a: r.menuAlto });
  ok(r.dos.hilo === 'hDosB' && r.dos.linea === 'l3' && r.dos.menuCerrado, `${W}: al elegir Navarrete abre ese chat y cierra el menú`, r.dos);
  ok(r.sinChat.abiertos.length === 1 && r.sinChat.abiertos[0] === 'https://wa.me/18099999999' && r.sinChat.hilo === 'hAdm', `${W}: número sin chat → abre WhatsApp como antes`, r.sinChat);
  ok(r.gisell && r.gisell.length === 3 && /Santiago · Reparación \(esta línea\)/.test(r.gisell[0]) && /Navarrete · Principal/.test(r.gisell[1]), `${W}: chat en esta línea y en otra sucursal → pregunta, con «esta línea» primero`, r.gisell);
  ok(r.gisellAbre.hilo === 'hGiB' && r.gisellAbre.linea === 'l3', `${W}: al elegir Navarrete abre el chat de Navarrete`, r.gisellAbre);
  ok(r.oculta.abiertos[0] === 'https://wa.me/18090000005' && r.oculta.hilo === 'hAdm' && r.oculta.linea === 'l1', `${W}: chat solo en una línea que el usuario no ve → abre WhatsApp, no cambia de línea`, r.oculta);
  ok(!errs.length, `${W}: sin errores de JS`, errs);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/wa-me-${W}.png` });
  await ctx.close(); }
 await b.close(); console.log(fallos ? `\n${fallos} FAIL` : '\nTodo bien'); process.exit(fallos ? 1 : 0);
})();
