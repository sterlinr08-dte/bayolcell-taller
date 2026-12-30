// Nómina (30-dic-2026): si hay cambios sin guardar, el navegador pregunta antes de recargar. Datos inventados.
// Uso: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/nomina-aviso-salir.cjs
const { chromium } = require('playwright'), fs = require('fs'); let mal = 0;
const ok = (n, v, d) => { if (!v) mal++; console.log((v ? 'PASS ' : 'FALLA ') + n + (v || d === undefined ? '' : ' → ' + JSON.stringify(d))); };
(async () => { const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://127.0.0.1')) return r.continue(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); let av = 0, salir = false; p.on('dialog', async d => { if (d.type() === 'beforeunload') { av++; salir ? await d.accept() : await d.dismiss(); } else await d.dismiss(); });
  const abrir = async () => { await p.goto('http://127.0.0.1:8788/taller.html'); await p.waitForTimeout(2500); await p.evaluate(() => {
    document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; document.getElementById('appLoader').style.display = 'none';
    sessionUser = { id: 'a', nombre: 'Admin', rol: 'admin', _tipo: 'admin' }; isAdminUser = () => true; esDueno = () => true;
    document.querySelectorAll('.view').forEach(x => x.classList.remove('active')); document.getElementById('v-nomina').classList.add('active');
    cache.nominaEmpleados = [{ id: 'e1', nombre: 'ANA PRUEBA', puesto: 'TECNICO', salario_mensual: 23830, activo: true }]; cache.nominaPeriodos = []; window.confirmar = async () => true; _loadNomina = async () => {};
    const de = supabaseClient.from.bind(supabaseClient); supabaseClient.from = t => t === 'nomina_periodos' ? { insert: () => ({ select: () => ({ single: async () => ({ data: { id: 'P' }, error: null }) }) }) } : t === 'nomina_lineas' ? { insert: async () => ({ error: null }) } : de(t);
    _nominaGen = null; nominaTab('generar'); window.__viva = 1; }); await p.waitForTimeout(300); };
  // true = la página siguió abierta con lo escrito
  const recarga = async () => { av = 0; p.evaluate(() => { setTimeout(() => location.reload(), 0); }).catch(() => {}); await p.waitForTimeout(2500); return p.evaluate(() => window.__viva === 1).catch(() => false); };
  const dd = () => p.locator('#nominaContent .nq-dd').first();
  await abrir(); await p.locator('#nominaContent').click({ position: { x: 5, y: 5 } }); ok('sin cambios: recarga sin preguntar', !(await recarga()) && av === 0, av);
  await abrir(); await dd().fill('2'); ok('con cambios: pregunta y, si se queda, nada se pierde', await recarga() && av === 1 && await dd().inputValue() === '2', av);
  await p.evaluate(() => _nominaGuardarPeriodo()); ok('después de guardar: no pregunta', !(await recarga()) && av === 0, av);
  await abrir(); await dd().fill('2'); await p.evaluate(() => _nominaSalirDescartar()); ok('«Salir sin guardar»: no pregunta otra vez', !(await recarga()) && av === 0, av);
  await abrir(); await dd().fill('2'); salir = true; ok('si elige salir, sale', !(await recarga()) && av === 1, av);
  salir = false; const vivo = () => p.evaluate(() => window.__viva === 1).catch(() => false);
  await abrir(); await dd().fill('2'); av = 0; await p.evaluate(() => { document.querySelector('[onclick="salirSesion()"]').click(); }); await p.waitForTimeout(400);
  ok('botón Salir: pregunta antes de cerrar la sesión', await vivo() && await p.locator('#nomSalirModal').isVisible());
  await p.evaluate(() => _nominaSalirCancelar()); ok('se queda con lo escrito', await vivo() && await dd().inputValue() === '2' && await p.evaluate(() => _nominaGen._dirty === true));
  await p.evaluate(() => { salirSesion(); }); await p.evaluate(() => { setTimeout(_nominaSalirDescartar, 0); }); await p.waitForTimeout(2000); ok('«Salir sin guardar»: sale sin otra pregunta', !(await vivo()) && av === 0, av);
  await abrir(); await dd().fill('2'); av = 0; await p.evaluate(() => { setTimeout(logout, 0); }); await p.waitForTimeout(2000); ok('sesión cerrada desde otro equipo: no se frena', !(await vivo()) && av === 0, av);
  await b.close(); console.log(mal ? mal + ' FALLAS' : 'TODO BIEN'); process.exit(mal ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
