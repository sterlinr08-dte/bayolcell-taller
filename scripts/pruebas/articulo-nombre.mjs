// Nombre + detalle: el servidor (Factura) y la pantalla (Prefactura) tienen que armar lo mismo.
// node --experimental-strip-types --no-warnings scripts/pruebas/articulo-nombre.mjs
import { readFileSync } from 'node:fs';
import { nombreCompleto } from '../../supabase/functions/_shared/articulo-nombre.ts';
const src = readFileSync(new URL('../../taller-app.js', import.meta.url), 'utf8'), i = src.indexOf('function _ipDescCompleta(a)');
const pantalla = new Function(src.slice(i, src.indexOf('\n}', i) + 2) + '; return _ipDescCompleta;')();
let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
const CASOS = [['CELULAR IPHONE 14 PRO MAX', '256GB', 'CELULAR IPHONE 14 PRO MAX · 256GB'], ['CELULAR IPHONE 14 128GB', 'AVISO', 'CELULAR IPHONE 14 128GB · Con aviso'], ['HOUSING 8G PLUS BLANCO COMPLETO', 'HOUSING 8G  PLUS ', 'HOUSING 8G PLUS BLANCO COMPLETO'],
  ['COVER  XR ', '', 'COVER XR'], ['COVER', null, 'COVER'], ['COVER', ' - ', 'COVER'], ['X'.repeat(95), '256GB', ('X'.repeat(95) + ' · 256GB').slice(0, 100)]];
for (const [d, r, esp] of CASOS) { const a = { descripcion: d, referencia: r }, s = nombreCompleto(a); ok(`«${String(d).slice(0, 30)}» + «${r}»`, s === esp && pantalla(a) === esp, [s, pantalla(a)]); }
ok('sin artículo no se cae', nombreCompleto(null) === '' && nombreCompleto(undefined) === '');
console.log(mal ? `\n${mal} fallo(s)` : '\nTodo bien'); process.exit(mal ? 1 : 0);
