// 23-dic-2026 · Un mes nuevo empieza con 0 % de tarjeta; los meses guardados no se mueven. Datos inventados, sin internet.
// node scripts/pruebas/equilibrio-tarjeta-cero.mjs   (compara con la versión anterior al cambio)
import fs from 'node:fs'; import vm from 'node:vm'; import cp from 'node:child_process';
const ANTES = cp.execFileSync('git', ['show', '7272a9d:conta-equilibrio.js'], { encoding: 'utf8', maxBuffer: 1e7 });
const crear = (code) => { const c = vm.createContext({ console, Date, Set, setTimeout, clearTimeout, localStorage: { getItem() { return null; } }, document: { readyState: 'loading', addEventListener() {} } }); c.window = c; for (const f of ['conta-base.js', 'conta-captura.js']) vm.runInContext(fs.readFileSync(f, 'utf8'), c); vm.runInContext(code, c); return c.BayolEquilibrio; };
let mal = 0; const ok = (n, v, x) => { console.log((v ? 'PASS ' : 'FAIL ') + n, v ? '' : JSON.stringify(x)); if (!v) mal++; };
const poner = (E, mes, vars) => { const st = E._estado(); st.mes = mes; st.filas = {}; st.ventas = {}; st.ventasAnt = {}; st.filasAnt = {}; for (const t of [1, 4, 7]) { st.ventas[t] = { venta: 1000000, costo: 700000 }; st.ventasAnt[t] = { venta: 1000000, costo: 700000 }; if (vars) st.filas[t] = { mes: mes + '-01', codlocalidad: t, gastos: [{ concepto: 'Alquiler', monto: 100000 }], variables: { ...vars }, reparto: 'venta', reparto_pct: {}, dias_habiles: 26 }; } return E.calcular(); };
const N = crear(fs.readFileSync('conta-equilibrio.js', 'utf8')), V = crear(ANTES);
const mc = (r) => r.tiendas.map((x) => Math.round(x.mc * 1e6) / 1e6).join();
ok('mes nuevo: 0 % de tarjeta (solo 1 % de garantías)', mc(poner(N, '2027-01')) === '0.29,0.29,0.29', mc(poner(N, '2027-01')));
ok('antes del cambio descontaba 1.5 % más', mc(poner(V, '2027-01')) === '0.275,0.275,0.275');
for (const [n, m, v] of [['octubre (1.5 % guardado, sin «parte»)', '2026-10', { tarjeta_pct: 1.5, garantias_pct: 1 }], ['octubre Santiago (0 y 0)', '2026-10', { tarjeta_pct: 0, tarjeta_parte: 0, garantias_pct: 1 }], ['noviembre (0 %)', '2026-11', { tarjeta_pct: 0, tarjeta_parte: 50, garantias_pct: 1 }], ['un mes con 3 % escrito', '2027-02', { tarjeta_pct: 3, tarjeta_parte: 50, garantias_pct: 1 }]]) ok('no se mueve: ' + n, JSON.stringify(poner(N, m, v)) === JSON.stringify(poner(V, m, v)));
console.log(mal ? mal + ' FALLOS' : 'TODO BIEN'); process.exit(mal ? 1 : 0);
