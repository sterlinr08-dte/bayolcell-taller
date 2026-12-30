// 29-dic-2026 · Tres fallos que encontraron los usuarios simulados: la prefactura a medias se borraba al cambiar de pantalla,
// después de las 8 p. m. salía con la fecha de mañana, y dos toques en «Guardar ticket» registraban dos incentivos.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/prefactura-a-medias.cjs   (datos inventados, sin red)
const { chromium } = require('playwright'), fs = require('fs'); const PUERTO = process.env.PUERTO || 8788; let mal = 0;
const ok = (n, c, x) => { console.log((c ? 'OK   ' : 'FALLO') + ' ' + n + (c ? '' : ' · ' + JSON.stringify(x))); if (!c) mal++; };
(async () => { const b = await chromium.launch();
 await Promise.all([[390, 844, 'America/Santo_Domingo'], [1280, 850, 'America/Santo_Domingo'], [1280, 850, 'America/New_York']].map(async ([W, H, zona]) => {
  const t = `[${W}${/York/.test(zona) ? ' PC con hora de Nueva York' : ''}]`, ctx = await b.newContext({ viewport: { width: W, height: H }, timezoneId: zona, locale: 'es-DO' });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://127.0.0.1')) return r.continue(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(), E = []; p.on('pageerror', e => E.push(e.message.slice(0, 150))); p.on('dialog', d => d.accept());
  await p.clock.install({ time: new Date('2026-07-16T02:30:15Z') });   // 15-jul, 10:30:15 p. m. en RD (con horario de verano en Nueva York)
  await p.goto(`http://127.0.0.1:${PUERTO}/taller.html`, { waitUntil: 'load', timeout: 60000 }); await p.clock.runFor(3000); await p.waitForTimeout(700);
  const w = async ms => { await p.clock.runFor(ms); await p.waitForTimeout(60); };
  await p.evaluate(() => { const T = window.__BD.tablas; T.tecnicos = [{ id: 'p1', nombre: 'PRUEBA', activo: true, infoplus_codempleado: '901', tipo_empleado: 'servicio' }]; T.taller_incentivos = []; T.recepcion_prefacturas = [{ id: 'r1', codprefactura: '777', nombre_visible: 'Guardada', items: [{ cod: '9', desc: 'CABLE', cant: 1, precio: 100 }], total: 100, infoplus_codcliente: '1', creado_en: '2026-07-10T12:00:00Z' }]; T.clientes = []; T.equipos = []; T.ordenes_reparacion = [];
    sessionUser = { id: 'p1', nombre: 'PRUEBA', rol: 'admin', _tipo: 'tecnico' }; isAdminUser = () => true; window.confirm = () => true; window.confirmar = confirmar = async () => true; window.ENV = []; window.NUM = 500;
    supabaseClient.functions.invoke = async (f, o) => { ENV.push([f, JSON.parse(JSON.stringify((o || {}).body || {}))]); if (f === 'infoplus-prefactura-crear') return { data: { ok: true, data: { message: 'Se ha creado correctamente', data: [{ codprefactura: o.body.codprefactura || String(++NUM) }] } } }; if (f === 'infoplus-existencia-art') return { data: { ok: true, existencias: { 1: 9 } } }; return { data: { ok: true, serial: false } }; };
    document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none'; });
  await p.evaluate(() => loadAll()); await w(500);
  const ir = async v => { await p.evaluate(v => nav(v), v); await w(700); }, est = () => p.evaluate(() => ({ n: _rpState.items.length, cant: (_rpState.items[0] || {}).cant, cod: _rpState.codprefactura, cli: _rpState.codcliente, nom: document.getElementById('c_nombre').value, est: _rpState.estado, pantalla: /MICA PRUEBA/.test(document.getElementById('v-recepcion').textContent) }));
  const poner = () => p.evaluate(async () => { cache.infoplusArticulos = [{ codigo: '1602', descripcion: 'MICA PRUEBA', precio: 200, niveles: { 1: 200 }, existencias: { 1: 9 } }]; document.getElementById('rxAlmacen').value = '1'; _rpAgregarArticulo(cache.infoplusArticulos[0]); });
  // 1 · Prefactura a medias
  await ir('recepcion'); await poner(); await w(400); await p.evaluate(() => { document.getElementById('c_nombre').value = 'Yudelka'; _rpState.codcliente = '20'; _rpState.items[0].cant = 3; _rpRenderCart(); _rpRenderResumen(); });
  await ir('ordenes'); await ir('recepcion'); let e = await est(); ok(`${t} a medias: vuelve con artículo, cantidad, cliente y nombre`, e.n === 1 && e.cant === 3 && e.cli === '20' && e.nom === 'Yudelka' && e.pantalla, e);
  await ir('ordenes'); await ir('recepcion'); e = await est(); ok(`${t} ir y volver otra vez no repite el artículo`, e.n === 1 && e.cant === 3, e);
  // 2 · Fecha a las 10:30 p. m.
  await p.evaluate(() => { _rpState.codcliente = '1'; _rpState.soloPrefactura = true; _rpGuardar(false); }); await w(3000);
  const env = await p.evaluate(() => ENV.filter(x => x[0] === 'infoplus-prefactura-crear').map(x => [x[1].fecha, x[1].hora])); ok(`${t} a las 10:30 p. m. sale con la fecha de hoy y la hora de aquí`, env.length === 1 && env[0][0] === '2026-07-15' && /^22:3\d/.test(env[0][1]), env);
  await ir('ordenes'); await ir('recepcion'); e = await est(); ok(`${t} ya guardada: al volver empieza en blanco`, e.n === 0 && !e.cod, e);
  // 3 · Cargar una guardada: manda sobre lo que haya a medias; con cambios sin guardar se conserva el mismo número
  await poner(); await w(400); await ir('ordenes'); await p.evaluate(() => _rpCargarDesdeLista('r1')); await w(700); e = await est(); ok(`${t} cargar una guardada reemplaza lo anterior`, e.n === 1 && e.cod === '777' && e.nom === 'Guardada', e);
  await p.evaluate(() => { _rpState.items[0].cant = 5; _rpMarcarCambio(); _rpRenderCart(); }); await ir('ordenes'); await ir('recepcion'); e = await est(); ok(`${t} guardada con cambios: conserva los cambios y el número`, e.cod === '777' && e.cant === 5 && e.est === 'cambios', e);
  await p.evaluate(() => { limpiarRecepcion(); _rpInit(); }); e = await est(); ok(`${t} «Nueva» sigue dejando todo en blanco`, e.n === 0 && !e.cod && !e.nom, e);
  // 4 · Con equipo: al guardar la orden, la próxima empieza en blanco
  await poner(); await w(400); await p.evaluate(() => { const s = (i, v) => { document.getElementById(i).value = v; }; s('c_nombre', 'Marta'); s('c_whatsapp', '8095557788'); s('e_marca', 'Apple'); s('e_modelo', 'iPhone 13'); s('o_falla', 'No carga'); guardarRecepcion(false); }); await w(2500);
  const ords = await p.evaluate(() => __BD.tablas.ordenes_reparacion.length); await ir('recepcion'); e = await est(); ok(`${t} orden guardada: la próxima empieza en blanco`, ords === 1 && e.n === 0 && !e.nom, [ords, e]);
  // 5 · Ticket de incentivo
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'PR'; document.body.appendChild(d); return renderMisIncentivos('PR'); }); await w(200);
  ok(`${t} ticket: la fecha que viene puesta es la de hoy`, await p.evaluate(() => document.getElementById('miFecha').value) === '2026-07-15');
  await p.evaluate(() => { const f = supabaseClient.from.bind(supabaseClient); window.FALLA = false; window.F0 = f; supabaseClient.from = t => { const b = f(t); if (t === 'taller_incentivos') { const i = b.insert; b.insert = x => FALLA ? Promise.resolve({ error: { message: 'x' } }) : new Promise(r => setTimeout(r, 400)).then(() => i(x)); } return b; }; });
  const tk = (n, veces) => p.evaluate(([n, v]) => { document.getElementById('miTicket').value = n; document.getElementById('miMontoFactura').value = '500'; for (let i = 0; i < v; i++) guardarMiIncentivo(); }, [n, veces]), cuantos = n => p.evaluate(n => __BD.tablas.taller_incentivos.filter(x => x.ticket === n).length, n);
  await tk('T1', 2); await w(900); ok(`${t} dos toques en «Guardar ticket» guardan uno`, await cuantos('T1') === 1, await cuantos('T1'));
  await p.evaluate(() => { FALLA = true; }); await tk('T2', 1); await w(300); await p.evaluate(() => { FALLA = false; }); await tk('T2', 1); await w(900); ok(`${t} si falla, deja intentar otra vez`, await cuantos('T2') === 1, await cuantos('T2'));
  await tk('T3', 1); await w(900); ok(`${t} el siguiente ticket entra normal`, await cuantos('T3') === 1);
  await p.evaluate(() => { document.getElementById('PR').remove(); const d = document.createElement('div'); d.innerHTML = '<select id="incTecnico"><option value="p1" selected>PRUEBA</option></select><input id="incMontoFactura" value="500"><input id="incTicket" value="T4"><input id="incFecha" value="">'; document.body.appendChild(d); _srvLeer = () => [{ tipo: 'reparacion', incentivo: 50 }]; guardarIncentivo(); guardarIncentivo(); }); await w(900);
  const adm = await p.evaluate(() => __BD.tablas.taller_incentivos.filter(x => x.ticket === 'T4').map(x => x.fecha)); ok(`${t} administrador: dos toques guardan uno, con la fecha de hoy`, adm.length === 1 && adm[0] === '2026-07-15', adm);
  ok(`${t} sin errores de JS`, !E.length, E); await ctx.close(); }));
 await b.close(); console.log(mal ? `\n${mal} FALLO(S)` : '\nTodo OK'); process.exit(mal ? 1 : 0); })();
