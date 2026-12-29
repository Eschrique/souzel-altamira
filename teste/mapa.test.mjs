import test from 'node:test';
import assert from 'node:assert/strict';
import { LOTES, NOS, ESTRADAS, CASA, BERCOS, TUNEL, Malha, gps, rota, parada } from '../js/malha.js';
import { terra, altura, pisavel, distCidade, ILHAS } from '../js/mapa.js';

test('lotes guardam o número de antes da baía', () => { assert.equal(LOTES.length, 276); assert.deepEqual([LOTES[0].c, LOTES.at(-1).r], [1, 8]); });
test('toda quadra e estrada fica em terra ou sobre ponte, e a baía é água', () => {
  for (const l of LOTES) { assert.ok(terra(l.x, l.z) > 25, `lote ${l.id} na água`); assert.ok(pisavel(l.x, l.z)); }
  for (const e of ESTRADAS) for (const [x, z] of e.fina) assert.ok(pisavel(x, z));
  assert.ok(terra(450, -400) < 0 && !pisavel(450, -400)); assert.ok(terra(1140, -400) > 0 && pisavel(1140, -400), 'praia'); assert.ok(!pisavel(1230, -400), 'mar');
  for (const [x, z] of ILHAS) assert.ok(terra(x, z) > 20); for (const x of BERCOS) assert.equal(altura(x, 5), -9);
});
test('todas as ruas se ligam, e o caminho do mapa chega às ilhas', () => {
  const vis = new Set([TUNEL]), f = [TUNEL]; while (f.length) for (const v of NOS[f.pop()].viz) if (!vis.has(v)) { vis.add(v); f.push(v); } assert.ok(NOS.every((n, i) => !n.viz.length || vis.has(i)));
  const r = gps(CASA.x, CASA.porta, 672, 588); assert.ok(Math.hypot(r.at(-1)[0] - 672, r.at(-1)[1] - 588) < 30); for (let i = 2; i < r.length; i++) assert.ok(Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]) < 81);
  for (const l of LOTES) { const p = parada('lote:' + l.id), q = parada('porto:0'); assert.ok(rota(q.a, q.b, p)); }
});
test('trânsito passa pelas curvas e pontes sem sair da pista nem travar', () => {
  let s = 7; const m = new Malha(() => (s = s * 16807 % 2147483647) / 2147483647); m.enche(150); const n = m.vs.length, ini = m.vs.map(v => m.pose(v)), andou = new Set(); assert.ok(n > 90);
  for (let i = 0; i < 2400; i++) { m.passo(0.1); if (i % 20 === 0) m.vs.forEach((v, k) => { const [x, z] = m.pose(v); assert.ok(Number.isFinite(x) && (pisavel(x, z) || Math.abs(x - 40) < 22), `carro na água em ${x},${z}`); if (Math.hypot(x - ini[k][0], z - ini[k][1]) > 60) andou.add(k); }); }
  assert.ok(andou.size > n * 0.95, `${andou.size} de ${n}`);
});
