// 03-dic-2026 (04-dic: regla simple 6+ con un número, RPC app_cambiar_mi_clave) · Cambiar contraseña: si Supabase rechaza la clave, el taller lo dice y NO la da por cambiada
// (la empleada de Moca quedaba con la clave vieja y luego le salía «clave incorrecta»). Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/clave-nueva-reglas.cjs [carpeta de capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const OUT = process.argv[2] || '';
let pass = 0, fail = 0; const ok = (c, t) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
const RECHAZO = "Password should contain at least one character of each: abcdefghijklmnopqrstuvwxyz, ABCDEFGHIJKLMNOPQRSTUVWXYZ, 0123456789, !@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~. Password is known to be weak and easy to guess, please choose a different one.";
(async () => { const b = await chromium.launch();
 for (const [nombre, w, h] of [['movil', 390, 844], ['pc', 1280, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); return r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
  await p.evaluate((RECHAZO) => {
    sessionUser = { id: 't1', nombre: 'Empleada Moca', rol: 'tecnico', _tipo: 'tecnico', debe_cambiar_clave: true, _permisos: {} };
    window.__upd = []; window.__rpc = []; window.__rechazar = true;
    supabaseClient.rpc = async (n, a) => { window.__rpc.push(n); if (n === 'app_cambiar_mi_clave') { window.__upd.push(a.p_clave); return window.__rechazar ? { data: null, error: { message: 'Esa contraseña es muy fácil de adivinar; invente otra.' } } : { data: true, error: null }; } return { data: true, error: null }; };
    abrirModalCambiarClave(true);
  }, RECHAZO);
  const llenar = async (a, c) => { await p.fill('#cc_nueva', a); await p.fill('#cc_confirmar', c); await p.evaluate(() => guardarNuevaClave()); await p.waitForTimeout(150);
    return p.evaluate(() => ({ err: document.getElementById('cc_error').textContent, vis: getComputedStyle(document.getElementById('cc_error')).display !== 'none', abierto: document.getElementById('modalCambiarClave').classList.contains('active'), upd: window.__upd.length, rpc: window.__rpc.slice() })); };
  let r = await llenar('abcd', 'abcd');
  ok(r.vis && /le falta/.test(r.err) && /6 caracteres/.test(r.err) && /un número/.test(r.err) && !/mayúscula/.test(r.err) && r.upd === 0 && r.abierto, `${nombre}: corta y sin número se avisa antes de enviar → ${r.err}`);
  r = await llenar('kenifer', 'kenifer');
  ok(/un número/.test(r.err) && !/6 caracteres/.test(r.err) && r.upd === 0, `${nombre}: 7 letras sin número → pide un número`);
  r = await llenar('moca26', 'moca27');
  ok(/no coinciden/.test(r.err) && r.upd === 0, `${nombre}: si no coinciden lo dice`);
  r = await llenar('111111', '111111');
  ok(r.upd === 1 && r.vis && /muy fácil/.test(r.err), `${nombre}: rechazo del sistema sale en español → ${r.err}`);
  ok(r.abierto, `${nombre}: con rechazo NO se cierra`);
  ok(await p.evaluate(() => !/actualizada|cambiada/.test(document.getElementById('toast')?.textContent || '')), `${nombre}: no sale «✅ cambiada» falso`);
  if (OUT) await p.locator('#modalCambiarClave .modal-box').screenshot({ path: `${OUT}/clave-nueva-error-${nombre}.png` }).catch(() => {});
  const m = await p.evaluate(() => { const g = id => document.getElementById(id).getBoundingClientRect();
    const btns = [...document.querySelectorAll('#modalCambiarClave .modal-footer button')].filter(x => x.offsetParent).map(x => x.getBoundingClientRect().height);
    return { inH: [g('cc_nueva').height, g('cc_confirmar').height], fs: parseFloat(getComputedStyle(document.getElementById('cc_nueva')).fontSize), errFs: parseFloat(getComputedStyle(document.getElementById('cc_error')).fontSize), btns, sw: document.documentElement.scrollWidth, vw: innerWidth }; });
  ok(m.inH.every(x => x >= 48) && m.fs >= 16, `${nombre}: campos ${m.inH.map(Math.round)} px, letra ${m.fs} px`);
  ok(m.errFs >= 13 && m.sw <= m.vw + 1, `${nombre}: aviso ≥ 13 px y sin desborde`);
  console.log(`  (${nombre}: botones visibles ${m.btns.map(Math.round).join(', ')} px)`);
  await p.evaluate(() => { window.__rechazar = false; });
  r = await llenar('moca26', 'moca26');
  ok(!r.abierto && r.rpc.filter(x => x === 'app_cambiar_mi_clave').length === 2, `${nombre}: «moca26» se acepta → guarda con la RPC y cierra`);
  ok(await p.evaluate(() => sessionUser.debe_cambiar_clave === false), `${nombre}: la sesión queda sin «debe cambiar»`);
  ok(errs.length === 0, `${nombre}: sin errores de JS ${errs.slice(0, 2).join(' | ')}`);
  await ctx.close();
 }
 await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0);
})();
