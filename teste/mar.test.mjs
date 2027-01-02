import test from 'node:test';
import assert from 'node:assert/strict';
import { onda, navega, passoJet, larga, noPier, JET } from '../js/mar.js';
import { NIVEL, PIERES, pier, terra, altura, pista, distEstrada } from '../js/mapa.js';
import { CASAS, ESTRADAS } from '../js/malha.js';
import { Jogo, CARROS, PINTURA, DIA } from '../js/economia.js';

test('onda: calma na margem, maior no mar aberto, nunca acima do cais', () => {
  let baia = 0, mar = 0; for (let t = 0; t < 90; t += 0.2) { baia = Math.max(baia, Math.abs(onda(520, -300, t) - NIVEL)); mar = Math.max(mar, Math.abs(onda(1600, -300, t) - NIVEL)); assert.equal(onda(100, -300, t), NIVEL); }
  assert.ok(baia > 0.05 && baia < 0.5 && mar > 0.6 && mar < 1.5, `${baia} ${mar}`);
});
test('pontes: dá para passar de jet ski embaixo de todo o trecho sobre a água', () => {
  let n = 0; for (const e of ESTRADAS) for (const [x, z] of e.fina) if (terra(x, z) < -2.5) { n++; assert.ok(navega(x, z), `${e.nome} ${x | 0},${z | 0}`); }
  assert.ok(n > 40, `${n}`);
});
test('píer: começa em terra, termina onde o jet ski flutua, e dá para sair dele', () => {
  for (const p of PIERES) {
    assert.ok(terra(p.x, p.z) > 0 && altura(p.x, p.z) > NIVEL, p.nome); assert.ok(pier(p.px, p.pz), p.nome); assert.equal(noPier(p.px, p.pz)[0], p);
    const J = larga(p); assert.ok(navega(J.x, J.z), p.nome); let longe = 0; for (let i = 0; i < 600; i++) { passoJet(J, 1 / 60, 0, 1, i / 60); longe = Math.max(longe, Math.hypot(J.x - p.px, J.z - p.pz)); } assert.ok(longe > 25, `${p.nome}: ${longe}`);
  }
});
test('jet ski: corre, vira, salta nas ondas, para sozinho e nunca sobe na areia', () => {
  const J = larga(PIERES[0]); let ar = 0; for (let i = 0; i < 1500; i++) { passoJet(J, 1 / 60, 0, 1, i / 60); ar = Math.max(ar, J.ar); } assert.ok(J.vel > 20 && J.vel <= JET.vmax && ar > 0.15, `${J.vel} ${ar}`);
  const g = J.g; for (let i = 0; i < 60; i++) passoJet(J, 1 / 60, 1, 1, i / 60); assert.ok(J.g < g - 0.4, 'direita gira para a direita');
  for (let i = 0; i < 1200; i++) passoJet(J, 1 / 60, 0, 0, i / 60); assert.ok(Math.abs(J.vel) < 1);
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const p of PIERES) { const K = larga(p); let ex = 0; for (let i = 0; i < 4000; i++) { if (i % 90 === 0) ex = r() * 2 - 1; passoJet(K, 1 / 40, ex, 1, i / 40); assert.ok(terra(K.x, K.z) < -2 && [K.x, K.y, K.z, K.p, K.r].every(Number.isFinite), p.nome); } }
});
test('jet ski não atravessa barco', () => {
  const J = { ...larga(PIERES[0]), x: 1300, z: -300, g: 0 }, b = [[1330, -300, Math.PI / 2, 8, 2]]; for (let i = 0; i < 400; i++) { passoJet(J, 1 / 60, 0, 1, 0, b); assert.ok(J.x < 1330 - 2); }
});
test('há passagem por baixo de cada ponte, e a pista encontra a rua no nível dela', () => {
  for (const [a, b, z] of [[400, 640, -190], [400, 480, -530], [560, 640, -530], [400, 640, -790]]) assert.ok(Array.from({ length: b - a }, (_, i) => navega(a + i, z)).some(Boolean), `${a} ${z}`);
  for (const [x, z] of [[362, -211], [362, -530], [678, -530], [678, -769]]) assert.ok(pista(x, z) < 0.05);
});
test('casas: comprar, dormir, vender e jogo salvo antigo', () => {
  const j = new Jogo(null, Math.random, 5); assert.deepEqual(j.casas, [0]); assert.ok(j.vendeCasa(0)); assert.ok(j.compraCasa(6)); assert.ok(j.compraCasa(99));
  j.e.caixa = 1e6; const p = j.patrimonio(); assert.equal(j.compraCasa(4), undefined); assert.equal(j.e.caixa, 1e6 - CASAS[4].preco); assert.ok(j.compraCasa(4)); assert.ok(Math.abs(p - j.patrimonio() - CASAS[4].preco * 0.1) < 1);
  j.dorme(4); assert.equal(j.e.energia, 140); assert.equal(Math.round(j.hora), 7); const c = j.e.caixa; assert.equal(j.vendeCasa(4), undefined); assert.equal(j.e.caixa, c + CASAS[4].preco * 0.9); assert.deepEqual(j.casas, [0]);
  const e = JSON.parse(j.salva()); delete e.casas; assert.deepEqual(new Jogo(e, Math.random, 5).casas, [0]);
});
test('toda casa à venda tem a porta em lugar seco e alcançável', () => { for (const c of CASAS) assert.ok(terra(...c.porta) > 3 && altura(...c.porta) > -1.35 || distEstrada(...c.porta) < 12, c.nome); });
test('jet ski e pintura do carro cobram uma vez só', () => {
  const j = new Jogo(null, Math.random, 5); j.e.carro = { m: 0 }; j.e.caixa = 1000; assert.ok(j.compraJet()); assert.ok(j.pintaCarro(2)); assert.equal(j.alugaJet(), undefined); assert.equal(j.e.caixa, 1000 - JET.aluguel);
  j.e.caixa = 50000; assert.equal(j.pintaCarro(2), undefined); assert.equal(j.e.caixa, 50000 - PINTURA); assert.ok(j.pintaCarro(2)); assert.equal(j.compraJet(), undefined); assert.ok(j.compraJet()); assert.equal(j.e.caixa, 50000 - PINTURA - JET.preco); assert.ok(CARROS.length > 4 && DIA);
});
