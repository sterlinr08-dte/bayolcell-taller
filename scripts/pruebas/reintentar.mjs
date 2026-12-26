// Correr: node --experimental-strip-types scripts/pruebas/reintentar.mjs
import { leerConReintentos as L } from '../../supabase/functions/_shared/reintentar.ts';
let mal = 0; const ok = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) mal++; }; let v = 0; const f = (k) => async () => { if (++v < k) throw new Error('x'); return 3; };
ok('a la primera', await L(f(1), 50, [0, 5]) === 3 && v === 1); v = 0; ok('a la segunda', await L(f(2), 50, [0, 5]) === 3 && v === 2); v = 0; ok('nunca: 0 y solo 2 intentos', await L(f(9), 50, [0, 5]) === 0 && v === 2);
v = 0; ok('contestó sin nivel: -1 y no repite', await L(async () => { v++; throw new Error('sin nivel'); }, 50, [0, 5]) === -1 && v === 1);
v = 0; ok('colgada: corta y sigue', await L(() => { v++; return v < 2 ? new Promise(() => {}) : Promise.resolve(2); }, 30, [0, 5, 5]) === 2 && v === 2); process.exit(mal ? 1 : 0);
