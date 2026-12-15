// 15-dic-2026 · El refresco de 60 s rearma resúmenes (p. ej. «Mi trabajo»): un número igual no debe volver a animarse.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/numeros-sin-parpadeo.cjs
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname;
const W=+(process.env.W||1280);
(async () => { const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: 900 } });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3000);
  await p.evaluate(async () => {
    sessionUser = { id: 'u1', nombre: 'Admin', usuario: 'admin', rol: 'admin', _tipo: 'usuario' }; document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
    const T=window.__BD.tablas;
    T.clientes=[{id:'c1',nombre:'Ana Pérez',telefono:'8095550101'},{id:'c2',nombre:'Luis Gómez',telefono:'8095550102'}];
    T.equipos=[{id:'e1',cliente_id:'c1',marca:'Apple',modelo:'iPhone 13',imei:'356789012345678'},{id:'e2',cliente_id:'c2',marca:'Samsung',modelo:'A54',imei:'356789012345679'}];
    T.ordenes_reparacion=Array.from({length:8},(_, i)=>({id:'o'+i,numero_orden:100+i,cliente_id:i%2?'c2':'c1',equipo_id:i%2?'e2':'e1',estado:['recibido','en_proceso','espera_repuesto','finalizado'][i%4],falla_reportada:'Pantalla rota',creado_en:'2026-12-1'+(i%5)+'T10:00:00'}));
    await loadAll(); try{renderAll()}catch(e){}
  });
  const u = await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const cnt=()=>document.querySelectorAll('#tstNum .bca-d').length;
    const info={ba:!!window.BayolAnimaciones,src:[...document.scripts].map(x=>x.src).filter(x=>/animaciones/.test(x))};const d=document.createElement('div');d.id='tstNum';document.getElementById('app').prepend(d);
    d.innerHTML='<div class="kpi-box"><strong>5</strong></div>';await w(1200);
    d.innerHTML='<div class="kpi-box"><strong>5</strong></div>';await w(30);const igual=cnt();await w(1200);
    d.innerHTML='<div class="kpi-box"><strong>7</strong></div>';await w(30);const cambia=cnt();await w(1200);
    const s=document.querySelector('#tstNum strong');s.textContent='9';await w(30);const texto=cnt();
    return {info,igual,cambia,texto,html:d.innerHTML}});
  const ok=(n,c)=>{console.log((c?'OK   ':'FALLO')+' '+n);if(!c)process.exitCode=1};
  ok('mismo número al rearmar: no se anima', u.igual===0); ok('número distinto al rearmar: se anima', u.cambia>0); ok('cambio de texto: se anima', u.texto>0); ok('sin errores de JS', errs.length===0);
  await b.close();
})();
