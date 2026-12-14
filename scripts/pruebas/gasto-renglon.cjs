// 14-dic-2026 · «Registrar gasto» pide a qué renglón del Punto de equilibrio va el pago (dueño, opción A), para que el
// equilibrio (conta-equilibrio.js pe36) use el pago en lugar de lo anotado a mano y no lo cuente dos veces. Datos inventados.
// Correr: node scripts/pruebas/gasto-renglon.cjs [carpeta-capturas]
// (sirve los archivos del repo por ruta interna; no necesita servidor ni Internet). CHROMIUM=/ruta para otro navegador.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = __dirname, RAIZ = path.resolve(B, '..', '..'), SHOTS = process.argv[2] || '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
// Renglones inventados del equilibrio: Santiago tiene diciembre; Moca solo noviembre; Navarrete y comunes no tienen nada.
const EQ = [
  { mes: '2026-12-01', codlocalidad: 1, gastos: [{ concepto: 'Alquiler', monto: 50000 }, { concepto: 'Luz (Edenorte)', monto: '' }, { concepto: 'Nómina de la tienda (sueldos)', monto: 80000, clave: 'nomina' }, { concepto: ' Alquiler ', monto: '' }] },
  { mes: '2026-11-01', codlocalidad: 4, gastos: [{ concepto: 'Alquiler Moca', monto: 30000 }, { concepto: 'Fumigación', monto: 1200 }] }
];
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}); let fallos = 0;
  for (const [W, H] of [[390, 844], [1280, 900]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H } });
    await ctx.addInitScript(() => { try { localStorage.setItem('bc_sin_off', '1'); } catch (e) {} });
    await ctx.route(/^http:\/\/bc\.local\//, r => { const f = path.join(RAIZ, decodeURIComponent(new URL(r.request().url()).pathname)); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await ctx.route(/^https?:\/\/(?!bc\.local)/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); if (/supabase\.co/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
    await p.goto('http://bc.local/taller.html', { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
    await p.evaluate(({ EQ }) => { const w = ms => new Promise(r => setTimeout(r, ms)); window.w = w;
      sessionUser = { id: 'a1', nombre: 'Admin', usuario: 'admin', rol: 'admin', _tipo: 'usuario' }; isAdminUser = () => true;
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; document.getElementById('appLoader').style.display = 'none';
      window.__ins = []; window.__eqFalla = false; window.__eqPedidos = [];
      const mk = (fn, tb) => { const a = []; const q = new Proxy(function () {}, { get: (t, k) => k === 'then' ? (res, rej) => setTimeout(() => { try { res(fn(a)); } catch (e) { rej(e); } }, 10) : (...x) => { a.push([k, x]); if (k === 'insert') window.__ins.push({ tb, filas: JSON.parse(JSON.stringify(x[0])) }); return q; } }); return q; };
      supabaseClient.from = tb => mk(a => {
        if (tb === 'conta_categorias') return { data: [{ nombre: 'Servicios', tipo: 'gasto' }, { nombre: 'Alquiler', tipo: 'gasto' }, { nombre: 'Capital de préstamos', tipo: 'prestamo' }], error: null };
        if (tb === 'conta_equilibrio') {
          window.__eqPedidos.push(a);
          if (window.__eqFalla) return { data: null, error: { message: 'fallo simulado' } };
          const cod = (a.find(x => x[0] === 'eq' && x[1][0] === 'codlocalidad') || [0, [0, -1]])[1][1];
          const meses = (a.find(x => x[0] === 'in' && x[1][0] === 'mes') || [0, [0, []]])[1][1];
          return { data: EQ.filter(f => f.codlocalidad === cod && meses.includes(f.mes)), error: null };
        }
        return { data: [], error: null };
      }, tb);
      if (typeof cache === 'object') cache.contaCategorias = null;
      window.renderEstadoMensual = () => {};
    }, { EQ });
    const c = (n, ok, d) => { console.log((ok ? 'OK   ' : 'FALLO') + ` [${W}] ${n}` + (d !== undefined && !ok ? ' · ' + JSON.stringify(d) : '')); if (!ok) fallos++; };
    const ev = (fn, arg) => p.evaluate(fn, arg);
    const opciones = () => ev(() => [...document.querySelectorAll('#gs_renglon option')].map(o => o.textContent));
    // Abre la ventana en Santiago, diciembre de 2026.
    const abrir = async (suc, fecha) => ev(async ({ suc, fecha }) => { await abrirGastoSimple(); document.getElementById('gs_fecha').value = fecha; document.getElementById('gs_sucursal').value = suc; await _gsCargarRenglones(); await w(60); }, { suc, fecha });

    await abrir('Santiago', '2026-12-10');
    let r = await opciones();
    c('Santiago dic: renglones del equilibrio de ese mes, sin repetir «Alquiler», con «Elija» primero y «Otro» al final',
      r.join('|') === 'Elija el renglón…|Alquiler|Luz (Edenorte)|Nómina de la tienda (sueldos)|Otro (escribir el nombre)', r);
    c('la tienda Navarrete está en la lista', (await ev(() => [...document.querySelectorAll('#gs_sucursal option')].map(o => o.value))).includes('Navarrete'));
    c('pide los dos meses (dic y nov) de esa tienda', await ev(() => { const a = window.__eqPedidos.at(-1); const i = a.find(x => x[0] === 'in'); return JSON.stringify(i[1][1]) === '["2026-12-01","2026-11-01"]'; }));

    // Moca en diciembre: no tiene diciembre → usa los renglones de noviembre.
    await abrir('Moca', '2026-12-05'); r = await opciones();
    c('Moca dic sin renglones de dic: usa los de noviembre', r.join('|') === 'Elija el renglón…|Alquiler Moca|Fumigación|Otro (escribir el nombre)', r);
    // Navarrete sin nada guardado → lista básica de tienda; comunes → lista básica de comunes.
    await abrir('Navarrete', '2026-12-05'); r = await opciones();
    c('Navarrete sin equilibrio: lista básica de tienda', r.includes('Alquiler') && r.includes('TSS patronal') && r.at(-1) === 'Otro (escribir el nombre)', r);
    await abrir('General', '2026-12-05'); r = await opciones();
    c('General sin equilibrio: lista básica de comunes', r.includes('Contadora') && r.includes('Info Plus') && !r.includes('Alquiler'), r);
    // Si no se puede leer el equilibrio: lista básica, sin error en pantalla.
    await ev(() => { window.__eqFalla = true; }); await abrir('Santiago', '2026-12-05'); r = await opciones(); const avisoFallo = await ev(() => getComputedStyle(document.getElementById('gs_renglon_aviso')).display !== 'none'); await ev(() => { window.__eqFalla = false; });
    c('si falla la lectura: lista básica de tienda', r.includes('Luz (Edenorte)') && r.includes('Comisiones de vendedores'), r);
    c('si falla la lectura: se ve el aviso de lista básica', avisoFallo, avisoFallo);
    await abrir('Santiago', '2026-12-10');
    c('con la lectura bien: el aviso no se ve', await ev(() => getComputedStyle(document.getElementById('gs_renglon_aviso')).display === 'none'));

    // Guardar sin renglón: no guarda y avisa.
    await abrir('Santiago', '2026-12-10');
    r = await ev(async () => { window.__ins.length = 0; document.getElementById('gs_monto').value = '9500'; document.getElementById('gs_renglon').value = ''; await guardarGastoSimple(document.querySelector('#modalGastoSimple .btn-primary, #modalGastoSimple button[onclick*=guardarGastoSimple]')); await w(50); return { ins: window.__ins.length, abierta: document.getElementById('modalGastoSimple').classList.contains('active') }; });
    c('sin renglón no guarda y la ventana sigue abierta', r.ins === 0 && r.abierta, r);
    // «Otro» sin nombre: no guarda. «Otro» muestra el campo.
    r = await ev(async () => { const s = document.getElementById('gs_renglon'); s.value = '__otro'; s.dispatchEvent(new Event('change')); await w(30); const vis = getComputedStyle(document.getElementById('gs_renglon_otro')).display !== 'none'; await guardarGastoSimple(null); await w(30); return { vis, ins: window.__ins.length }; });
    c('«Otro» muestra el campo del nombre y sin nombre no guarda', r.vis && r.ins === 0, r);
    // Con renglón elegido: se guarda con renglon_equilibrio.
    r = await ev(async () => { const s = document.getElementById('gs_renglon'); s.value = 'Luz (Edenorte)'; s.dispatchEvent(new Event('change')); await guardarGastoSimple(null); await w(60); return window.__ins.at(-1); });
    c('con renglón: guarda tipo gasto, Santiago, 9,500 y renglon_equilibrio «Luz (Edenorte)»',
      r && r.tb === 'conta_movimientos' && r.filas[0].renglon_equilibrio === 'Luz (Edenorte)' && r.filas[0].sucursal === 'Santiago' && r.filas[0].monto === 9500 && r.filas[0].tipo === 'gasto', r);
    c('con renglón: entra confirmado y con quién lo anotó (si no, la base lo deja «por confirmar» y no suma)', r && r.filas[0].estado === 'confirmado' && r.filas[0].anotado_por === 'Admin', r);
    // Con «Otro» y nombre escrito.
    await abrir('Navarrete', '2026-12-10');
    r = await ev(async () => { document.getElementById('gs_monto').value = '1200'; const s = document.getElementById('gs_renglon'); s.value = '__otro'; s.dispatchEvent(new Event('change')); document.getElementById('gs_renglon_otro').value = '  Fumigación  '; await guardarGastoSimple(null); await w(60); return window.__ins.at(-1); });
    c('con «Otro»: guarda el nombre escrito (sin espacios de más) y la tienda Navarrete', r && r.filas[0].renglon_equilibrio === 'Fumigación' && r.filas[0].sucursal === 'Navarrete', r);
    // Al volver a abrir, el campo «Otro» queda escondido y vacío.
    await abrir('Santiago', '2026-12-10');
    r = await ev(() => ({ vis: getComputedStyle(document.getElementById('gs_renglon_otro')).display, val: document.getElementById('gs_renglon_otro').value }));
    c('al abrir de nuevo, «Otro» vuelve escondido y vacío', r.vis === 'none' && r.val === '', r);
    // Medidas: el selector y el campo del renglón con al menos 44 px de alto y letra de 13 px o más.
    r = await ev(() => { const s = document.getElementById('gs_renglon'); const cs = getComputedStyle(s); return { alto: Math.round(s.getBoundingClientRect().height), letra: parseFloat(cs.fontSize), ancho: Math.round(s.getBoundingClientRect().width), caja: Math.round(document.querySelector('#modalGastoSimple .modal-box').getBoundingClientRect().width) }; });
    c('selector del renglón: alto ≥ 44 px, letra ≥ 13 px y dentro de la ventana', r.alto >= 44 && r.letra >= 13 && r.ancho <= r.caja, r);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `gasto-renglon-${W}.png`) }); }
    c('sin errores de página', !errs.length, errs);
    await ctx.close();
  }
  await b.close();
  console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTodo bien');
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
