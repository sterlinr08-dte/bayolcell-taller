// 23-dic-2026 · Ficha del empleado: código de Info Plus elegido de la lista, sin repetir, y «Cobra en caja». Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/codigo-vendedor.cjs [carpeta-capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const SHOTS = process.argv[2] || '';
(async () => { const b = await chromium.launch(); let fallos = 0;
 for (const W of [390, 1280]) { const ctx = await b.newContext({ viewport: { width: W, height: W < 500 ? 844 : 900 } });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
  await p.evaluate(() => {
    window.__g = []; window.__t = []; window.__modo = 'bien'; window.toast = (m) => __t.push(m);
    _rolesCache = [{ id: 'r1', nombre: 'SERVICIO', activo: true, permisos: { recepcion_ver: true } }, { id: 'r2', nombre: 'CAJA', activo: true, permisos: { ventas_facturar: true } }];
    window.__tec = [{ id: 'a', nombre: 'MICHELLE PRUEBA', tipo_empleado: 'servicio', rol: 'tecnico', infoplus_codempleado: '748', activo: true, permisos_extra: { exportar_excel: true, ventas_facturar: true }, sucursal_id: 's1', rol_id: 'r1' },
      { id: 'b', nombre: 'YVES PRUEBA', tipo_empleado: 'admin', rol: 'admin', infoplus_codempleado: null, activo: true, permisos_extra: {} },
      { id: 'c', nombre: 'TECNICO PRUEBA', tipo_empleado: 'tecnico', rol: 'tecnico', infoplus_codempleado: null, activo: true, permisos_extra: {} },
      { id: 'd', nombre: 'SALIO PRUEBA', tipo_empleado: 'servicio', rol: 'tecnico', infoplus_codempleado: '1208', activo: false, permisos_extra: {} }];
    cache.tecnicos = __tec.slice(); cache.sucursalesEmp = [{ id: 's1', nombre: 'Santiago' }, { id: 's7', nombre: 'Navarrete' }]; window.loadAll = async () => {}; window.logError = () => {};
    const real = supabaseClient.from.bind(supabaseClient);
    supabaseClient.from = (t) => { if (t !== 'tecnicos') return real(t); let f = __tec.concat(window.__otra || []); const q = { select: () => q, single: () => Promise.resolve({ data: { id: 'n' }, error: null }), insert: (v) => { __g.push(['nuevo', v[0]]); return q; }, update: (v) => { __g.push(['cambia', v]); return q; }, eq: (k, v) => { f = f.filter((x) => String(x[k]) === String(v)); return q; }, limit: () => q, then: (r) => r({ data: f, error: null }) }; return q; };
    supabaseClient.functions = { invoke: async (n) => { if (n !== 'infoplus-empleados') return { data: null }; await new Promise((r) => setTimeout(r, 150)); return __modo === 'mal' ? { error: new Error('x') } : { data: { ok: true, empleados: [{ codigo: '6', nombre: 'ESTERLIN ESPINAL' }, { codigo: '748', nombre: 'MICHELLE FELIPE' }, { codigo: '1208', nombre: 'OMIR' }, { codigo: '1300', nombre: 'MARÍA PÉREZ <b>' }, { codigo: '877', nombre: 'YEILIN QUEZADA' }] } }; } };
  });
  const ok = (n, c, d) => { console.log((c ? 'PASS ' : 'FALLA ') + W + ' ' + n + (c ? '' : ' ' + JSON.stringify(d))); if (!c) fallos++; };
  const abrir = (id) => p.evaluate((id) => { __g.length = 0; __t.length = 0; id ? editarTecnico(id) : abrirModalTecnico(); }, id).then(() => p.waitForTimeout(350));
  const guardar = () => p.evaluate(async () => { await guardarTecnico(); return { g: __g.slice(), t: __t.slice() }; });
  const ve = (s) => p.locator(s).isVisible(); let r;
  const foto = async (n) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/empleado-${n}-${W}.png` }); };

  await abrir(''); ok('técnico: no pide código ni caja', !(await ve('#mod_tec_ip_fila')) && !(await ve('#mod_tec_caja_fila')));
  await p.fill('#mod_tec_nombre', 'NUEVO TEC'); r = await guardar(); ok('técnico se guarda sin código', r.g.length === 1 && r.g[0][1].infoplus_codempleado === null, r);

  await abrir(''); await p.selectOption('#mod_tec_tipo', 'servicio'); await p.fill('#mod_tec_nombre', 'MARIA'); await p.waitForTimeout(300);
  r = await guardar(); ok('sin código no guarda', !r.g.length && /Elija el código/.test(r.t[0]), r);
  await p.fill('#mod_tec_ip_busca', '748'); ok('código de otro empleado sale apagado', await p.locator('.o[data-c="748"]').isDisabled() && /Ya lo tiene Michelle/.test(await p.innerText('.o[data-c="748"]')));
  await p.fill('#mod_tec_ip_busca', 'esterlin'); ok('el código del dueño está reservado', await p.locator('.o[data-c="6"]').isDisabled());
  await p.fill('#mod_tec_ip_busca', '1208'); ok('el de un empleado inactivo se puede usar', await p.locator('.o[data-c="1208"]').isEnabled());
  await p.fill('#mod_tec_ip_busca', 'zzz'); ok('sin resultados', /Sin resultados/.test(await p.innerText('#mod_tec_ip_res')));
  await p.fill('#mod_tec_ip_busca', 'e'); await p.locator('#mod_tec_ip').scrollIntoViewIfNeeded(); await foto('lista');
  const h = await p.evaluate(() => ({ b: document.getElementById('mod_tec_ip_busca').offsetHeight, o: document.querySelector('.o').offsetHeight, c: document.querySelector('#mod_tec_caja_fila label').offsetHeight, f: parseFloat(getComputedStyle(document.getElementById('mod_tec_ip_busca')).fontSize), l: Math.min(...[...document.querySelectorAll('#mod_tec_ip *')].map((x) => parseFloat(getComputedStyle(x).fontSize))), x: document.documentElement.scrollWidth <= innerWidth }));
  ok('medidas: campo 48/16, botones 44, letra 13', h.b >= 48 && h.f >= 16 && h.o >= 44 && h.c >= 44 && h.l >= 13 && h.x, h);
  await p.fill('#mod_tec_ip_busca', 'maria perez'); ok('busca sin acento y sin ejecutar HTML', await p.locator('.o').count() === 1 && await p.locator('#mod_tec_ip b').count() === 0);
  await p.click('.o'); ok('elegida: código y nombre', /1300[\s\S]*María/.test(await p.innerText('#mod_tec_ip'))); ok('botón Cambiar de 44', (await p.locator('#mod_tec_ip .x').boundingBox()).height >= 44);
  await p.check('#mod_tec_caja'); ok('sucursal pasa a obligatoria', /\*/.test(await p.innerText('#mod_tec_suc_label')));
  r = await guardar(); ok('caja sin sucursal no guarda', !r.g.length && /sucursal/.test(r.t[r.t.length - 1]), r);
  await p.selectOption('#mod_tec_sucursal', 's7'); await p.locator('#mod_tec_caja_fila').scrollIntoViewIfNeeded(); await foto('cajera');
  r = await p.evaluate(async () => { __g.length = 0; await Promise.all([guardarTecnico(), guardarTecnico()]); return __g.slice(); });
  ok('cajera nueva: código, sucursal y permiso, una sola vez', r.length === 1 && r[0][1].infoplus_codempleado === '1300' && r[0][1].sucursal_id === 's7' && JSON.stringify(r[0][1].permisos_extra) === '{"ventas_facturar":true}', r);

  await abrir('a'); ok('quien ya cobra sale marcada', await p.isChecked('#mod_tec_caja') && /748[\s\S]*Michelle/.test(await p.innerText('#mod_tec_ip')));
  r = await guardar(); ok('guardar sin tocar no cambia permisos', r.g.length === 1 && !('permisos_extra' in r.g[0][1]) && r.g[0][1].infoplus_codempleado === '748', r);
  await abrir('a'); await p.uncheck('#mod_tec_caja'); r = await guardar(); ok('quitar la caja conserva los demás permisos', JSON.stringify(r.g[0][1].permisos_extra) === '{"exportar_excel":true}', r);
  await abrir('a'); await p.selectOption('#mod_tec_rol_id', 'r2'); await p.uncheck('#mod_tec_caja'); r = await guardar(); ok('si el rol cobra, se le quita a la persona', r.g[0][1].permisos_extra.ventas_facturar === false, r);
  await abrir('a'); await p.waitForTimeout(450); await p.uncheck('#mod_tec_caja'); ok('el interruptor cambia la lista de permisos', !/Facturar prefacturas/.test(await p.innerText('#bcplEmpRes')), await p.innerText('#bcplEmpRes'));
  await p.check('#mod_tec_caja'); ok('y al ponerlo vuelve', /Facturar prefacturas/.test(await p.innerText('#bcplEmpRes')));
  await p.locator('#bcplEmp .bcpl-p[data-k="a"] .bcpl-it[data-id="ventas_facturar"]').click(); await p.click('#bcplEmp .bcpl-fl[data-dir="d"]'); ok('la lista cambia el interruptor', !(await p.isChecked('#mod_tec_caja')));
  r = await guardar(); ok('se guarda una vez, sin perder lo demás', r.g.length === 1 && JSON.stringify(r.g[0][1].permisos_extra) === '{"exportar_excel":true}', r);
  await abrir('a'); await p.waitForTimeout(450); await p.locator('#bcplEmp .bcpl-p[data-k="a"] .bcpl-it[data-id="exportar_excel"]').click(); await p.click('#bcplEmp .bcpl-fl[data-dir="d"]'); await p.click('#mod_tec_ip .x'); r = await guardar(); ok('si la ficha no pasa, los permisos tampoco se guardan', !r.g.length && /Elija el código/.test(r.t[0]), r);
  await abrir('b'); ok('administrador: pide código, sin caja', await ve('#mod_tec_ip_fila') && !(await ve('#mod_tec_caja_fila'))); r = await guardar(); ok('administrador sin código no guarda', !r.g.length, r);
  await p.locator('#mod_tec_activo').uncheck(); r = await guardar(); ok('desactivar no exige código', r.g.length === 1, r);
  await p.evaluate(() => { window.__otra = [{ id: 'z', nombre: 'OTRA PC', activo: true, infoplus_codempleado: '877' }]; });
  await abrir('b'); await p.fill('#mod_tec_ip_busca', '877'); await p.click('.o'); r = await guardar(); ok('repetido puesto desde otra computadora: no guarda', !r.g.length && /ya lo tiene Otra Pc/.test(r.t[0]), r);

  await p.evaluate(() => { __modo = 'mal'; const n = Date.now; Date.now = () => n() + 700000; }); await abrir('b'); ok('si Info Plus falla lo dice', /No se pudo cargar/.test(await p.innerText('#mod_tec_ip')));
  await p.fill('#mod_tec_ip_busca', '13x01'); await foto('sin-lista'); r = await guardar(); ok('y se puede escribir el código', r.g.length === 1 && r.g[0][1].infoplus_codempleado === '1301', r);
  await abrir('b'); await p.evaluate(() => { __modo = 'bien'; }); await p.click('#mod_tec_ip .x'); await p.waitForTimeout(350); await p.fill('#mod_tec_ip_busca', 'omir'); ok('Reintentar trae la lista', await p.locator('.o').count() === 1);
  await p.evaluate(() => { cerrarModalTecnico(); const d = document.createElement('div'); d.id = 'tmpLista'; const l = document.getElementById('tecnicosLista'); renderTecnicos(); window.__h = l.innerText; });
  const lt = await p.evaluate(() => document.getElementById('tecnicosLista').textContent.replace(/\s+/g, ' ')); ok('la lista marca Caja y Sin código', /MICHELLE PRUEBA.{0,120}Caja/.test(lt) && /YVES PRUEBA.{0,120}Sin código de Info Plus/.test(lt) && !/TECNICO PRUEBA.{0,60}Sin código/.test(lt), lt.slice(0, 500));
  ok('sin errores de la página', !errs.length, errs);
  await ctx.close(); }
 await b.close(); console.log(fallos ? `${fallos} fallos` : 'TODO BIEN'); process.exit(fallos ? 1 : 0); })();
