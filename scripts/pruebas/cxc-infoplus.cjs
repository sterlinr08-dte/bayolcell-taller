// 05-dic-2026 · Cuentas por cobrar desde Info Plus (capa bc-cxc.js). Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/cxc-infoplus.cjs [capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const OUT = process.argv[2] || '';
let pass = 0, fail = 0; const ok = (c, t) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
(async () => { const b = await chromium.launch();
 for (const [nombre, w, h] of [['movil', 390, 844], ['pc', 1280, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); return r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
  await p.evaluate(() => {
    document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
    sessionUser = { id: 'a1', nombre: 'Admin', rol: 'admin', _tipo: 'admin', _permisos: {} }; try { isAdminUser = () => true; } catch (e) {}
    window.__inv = 0;
    supabaseClient.functions = { invoke: async (fn) => { window.__inv++; window.__fn = fn; return { data: { ok: true, generado: '2026-12-05T13:00:00Z', docs: [
      { cliente: '101', nombre: 'TALLER JUAN', telefono: '8095551111', vendedor: 'ESTERLIN', fecha: '2026-11-20', dias: 15, monto: 10000, balance: 8000 },
      { cliente: '101', nombre: 'TALLER JUAN', telefono: '8095551111', vendedor: 'ESTERLIN', fecha: '2026-08-01', dias: 126, monto: 5000, balance: 5000 },
      { cliente: '202', nombre: 'MARIA CELL', telefono: '', vendedor: 'ROBERTO', fecha: '2026-10-20', dias: 46, monto: 3000, balance: 3000 },
      { cliente: '303', nombre: 'PEDRO', telefono: '8295552222', vendedor: 'ROBERTO', fecha: '2026-11-30', dias: 5, monto: 900, balance: 900 } ] }, error: null }; } };
  });
  await p.waitForTimeout(2200);
  const mb = await p.evaluate(() => { const b = document.getElementById('menu-cxc'); return b && getComputedStyle(b).display !== 'none' && !!document.getElementById('v-cxc'); });
  ok(mb, `${nombre}: menú «Cuentas por cobrar» y pantalla montados para el admin`);
  await p.evaluate(() => { const b = document.getElementById('menu-cxc'); b.click(); }); await p.waitForTimeout(400);
  const v = await p.evaluate(() => { const c = document.getElementById('bcCxcCont'); return { t: c.innerText, act: document.getElementById('v-cxc').classList.contains('active'), fn: window.__fn,
    clientes: [...c.querySelectorAll('[data-cli]')].map(x => x.innerText.replace(/\s+/g, ' ')), hs: [...c.querySelectorAll('[data-cli],[data-tramo],[data-a]')].map(x => x.getBoundingClientRect().height), bq: c.querySelector('#bcCxcBusq').getBoundingClientRect().height, sw: document.documentElement.scrollWidth, vw: innerWidth }; });
  ok(v.act && v.fn === 'infoplus-cxc', `${nombre}: abre la pantalla y pide infoplus-cxc`);
  ok(/16,900\.00/.test(v.t) && /más de 90 días/i.test(v.t) && /5,000\.00/.test(v.t), `${nombre}: total 16,900 y más de 90 días 5,000`);
  ok(v.clientes.length === 3 && /TALLER JUAN/.test(v.clientes[0]) && /13,000/.test(v.clientes[0]) && /126 días/.test(v.clientes[0]), `${nombre}: clientes ordenados por deuda, con la factura más vieja`);
  ok(v.hs.every(x => x >= 44) && v.bq >= 48 && v.sw <= v.vw + 1, `${nombre}: toques ≥ 44 px, buscador 48 px, sin desborde`);
  if (OUT) await p.locator('#v-cxc').screenshot({ path: `${OUT}/cxc-${nombre}.png` }).catch(() => {});
  await p.click('[data-tramo="t4"]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => { const c = [...document.querySelectorAll('#bcCxcCont [data-cli]')]; return c.length === 1 && /5,000/.test(c[0].innerText); }), `${nombre}: filtro «Más de 90» deja 1 cliente con 5,000`);
  await p.click('[data-tramo="todos"]'); await p.waitForTimeout(150);
  await p.selectOption('#bcCxcVend', 'ROBERTO'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => document.querySelectorAll('#bcCxcCont [data-cli]').length === 2), `${nombre}: filtro por vendedor`);
  await p.selectOption('#bcCxcVend', ''); await p.fill('#bcCxcBusq', '8295552222'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => { const c = [...document.querySelectorAll('#bcCxcCont [data-cli]')]; return c.length === 1 && /PEDRO/.test(c[0].innerText); }), `${nombre}: buscar por teléfono`);
  await p.fill('#bcCxcBusq', ''); await p.waitForTimeout(100);
  await p.click('[data-cli="101"]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => /20\/11\/2026/.test(document.getElementById('bcCxcCont').innerText) && /de RD\$ ?10,000/.test(document.getElementById('bcCxcCont').innerText)), `${nombre}: al tocar el cliente salen sus facturas`);
  await p.evaluate(() => { window.__w = null; window.open = () => { const win = { document: { _h: '', write(x) { this._h += x; }, close() {} } }; window.__w = win; return win; }; document.querySelector('#bcCxcCont [data-a="imprimir"]').click(); });
  ok(await p.evaluate(() => /Cuentas por cobrar/.test(window.__w.document._h) && /TALLER JUAN/.test(window.__w.document._h) && /16,900/.test(window.__w.document._h)), `${nombre}: imprimir la lista`);
  await p.evaluate(() => { isAdminUser = () => false; }); await p.waitForTimeout(2300);
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('menu-cxc')).display === 'none'), `${nombre}: sin admin el menú se oculta`);
  ok(errs.length === 0, `${nombre}: sin errores de JS ${errs.slice(0, 2).join(' | ')}`);
  await ctx.close();
 }
 await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0);
})();
