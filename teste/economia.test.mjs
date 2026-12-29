// npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { Jogo, le, DIA, IDS, PRODUTOS, NAVIO, CAMINHAO, LIMITE } from '../js/economia.js';
import { EIDS, EMPRESAS, ACOES } from '../js/bolsa.js';
import { LOTES, NOS, Malha, parada, rota } from '../js/malha.js';

const dado = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const soma = o => Object.values(o).reduce((a, b) => a + b, 0);
// joga sozinho com uma estratégia simples
function robo(dias, semente = 7) {
  const j = new Jogo(null, dado(semente));
  assert.equal(j.compraLote(0), undefined); assert.equal(j.constroi(0, 'armazem'), undefined);
  assert.equal(j.compraLote(38), undefined); assert.equal(j.constroi(38, 'loja'), undefined);
  j.tick(DIA * 0.07);
  assert.equal(j.compraCaminhao(), undefined);
  j.contrata(0, 1); j.contrata(38, 1); j.contrata(38, 1);
  j.e.lotes[0].auto = { arroz: 120, cafe: 120 };
  const lotes = [60, 10, 74, 5, 41, 16, 53];
  for (let i = 0; i < dias * 24; i++) {
    j.tick(DIA / 24);
    assert.ok(Number.isFinite(j.e.caixa) && j.e.caixa >= LIMITE * 1.1);
    for (const p of j.predios()) for (const k in p.estoque) assert.ok(p.estoque[k] >= 0 && Number.isInteger(p.estoque[k]), 'estoque inteiro e não negativo');
    for (const p of j.predios('armazem')) { const junta = j.nivel >= 3 && !j.e.navios.length; for (const k of IDS) if (j.liberado(k)) p.auto[k] = Math.floor((junta ? 0.4 : 1) * 480 * p.nivel / IDS.filter(k => j.liberado(k)).length); if (p.gente < 2) j.contrata(p.lote, 1); }
    for (const p of j.predios('loja')) if (p.gente < 3) j.contrata(p.lote, 1);
    if (j.e.caixa > 60000 && j.e.caminhoes.length < j.vagasCaminhao()) j.compraCaminhao();
    else if (j.nivel >= 3 && !j.e.navios.length && j.e.caixa > NAVIO.custo + 40000) j.compraNavio();
    else if ((j.nivel < 3 || j.e.navios.length) && j.e.caixa > 110000 && lotes.length) { const l = lotes.shift(); if (!j.compraLote(l)) j.constroi(l, lotes.length % 3 === 0 ? 'armazem' : 'loja'); }
    if (j.e.caixa < 15000) j.pegaEmprestimo(); else if (j.e.divida && j.e.caixa > 220000) j.pagaEmprestimo();
    for (const n of j.e.navios) if (n.fase === 'carga' && i % 48 === 0) j.zarpa(n.id); else if (n.fase === 'livre') j.exporta(n.id, IDS.filter(k => j.liberado(k)).at(-1), 'roterda');
  }
  return j;
}

test('todo lote é alcançável a partir do distribuidor e do porto', () => {
  const f = parada('forn');
  for (const l of LOTES) for (const o of [f, parada('porto:1')]) { const p = parada('lote:' + l.id); assert.ok(rota(o.a, o.b, p) && rota(p.a, p.b, o)); }
});
test('trânsito não trava nem se sobrepõe na mesma faixa', () => {
  const m = new Malha(dado(3)); m.enche(60); const ini = m.vs.map(() => 0);
  for (let i = 0; i < 6000; i++) { m.passo(0.1); m.vs.forEach((v, n) => ini[n] += v.vel * 0.1); }
  assert.ok(Math.min(...ini) > 600, 'todo carro andou em 10 minutos: ' + Math.min(...ini));
  let bate = 0;
  for (const a of m.vs) for (const b of m.vs) if (a !== b && !a.curva && !b.curva && a.a === b.a && a.b === b.b && Math.abs(a.s - b.s) < 3.5) bate++;
  assert.equal(bate, 0); assert.ok(NOS.every(n => n.fila.length < 25));
});
test('empresa cresce, exporta e conclui objetivos', () => {
  const j = robo(70);
  console.log('dia', j.dia, 'caixa', Math.round(j.e.caixa), 'faturado', Math.round(j.e.faturado), 'nível', j.nivel, 'objetivo', j.e.objetivo, 'caminhões', j.e.caminhoes.length, JSON.stringify(j.e.dias.at(-1)));
  assert.ok(j.nivel >= 3); assert.ok(j.e.total.viagens > 0);
});
test('nenhuma caixa some: comprado = vendido + estoque + em trânsito', () => {
  const j = robo(12, 11), e = j.e;
  const tem = j.predios().reduce((a, p) => a + soma(p.estoque), 0) + e.pedidos.reduce((a, o) => a + o.falta, 0) + e.caminhoes.reduce((a, c) => a + (c.job ? soma(c.job.carga) : 0), 0);
  assert.equal(e.total.viagens, 0); assert.equal(e.total.comprado, e.total.vendido + tem);
});
test('gravar e abrir no meio de uma entrega preserva a carga', () => {
  const j = robo(6), t = j.salva(), k = new Jogo(le(t), dado(1));
  assert.equal(k.e.caixa, j.e.caixa); k.tick(DIA); assert.ok(k.e.total.vendido > j.e.total.vendido);
  assert.equal(le('{"v":1}'), null); assert.equal(le('lixo'), null); assert.equal(le(null), null);
});
test('recusas', () => {
  const j = new Jogo(null, dado(1));
  assert.ok(j.compraCaminhao()); assert.ok(j.compraNavio()); assert.ok(j.encomenda(0, 'arroz', 10));
  j.compraLote(0); assert.ok(j.compraLote(0)); j.constroi(0, 'armazem'); j.tick(DIA * 0.07);
  assert.ok(j.encomenda(0, 'arroz', 501)); assert.ok(j.encomenda(0, 'eletronico', 1)); assert.ok(j.encomenda(0, 'arroz', -5)); assert.ok(j.amplia(0));
  j.e.caixa = 10; assert.ok(j.encomenda(0, 'arroz', 60)); assert.equal(j.e.caixa, 10);
});
test('bolsa: sem lucro em comprar e vender na hora, e o dinheiro fecha', () => {
  const j = new Jogo(null, dado(5)); j.e.caixa = 1e7;
  for (const q of [1, 100, 4000]) { const antes = j.e.caixa; assert.equal(j.bolsa.compra('farol', q), undefined); assert.equal(j.bolsa.vende('farol', q), undefined); assert.ok(j.e.caixa < antes); }
  assert.ok(Math.abs(j.e.bolsa.custo.farol) < 1e-6); assert.ok(j.bolsa.vende('farol', 1)); assert.ok(j.bolsa.compra('farol', -5)); assert.ok(j.bolsa.compra('farol', 1.5)); assert.ok(j.bolsa.compra('farol', ACOES));
  j.e.caixa = 10; assert.ok(j.bolsa.compra('farol', 100)); assert.ok(j.bolsa.compraEmpresa('farol')); assert.equal(j.e.caixa, 10);
});
test('comprar concorrente entrega os prédios e tira do ranking', () => {
  const j = new Jogo(null, dado(5)); j.e.caixa = 1e7; const n = Object.keys(j.e.bolsa.emp.atlas.lotes).length;
  assert.ok(j.compraLote(30)); assert.equal(j.bolsa.ranking().length, 6);
  assert.equal(j.bolsa.compraEmpresa('atlas'), undefined); assert.equal(j.predios().length, n); assert.equal(j.bolsa.ranking().length, 5); assert.equal(j.bolsa.donoDe(30), null);
  const c = j.e.caixa; j.tick(DIA); assert.ok(j.e.hoje.bolsa <= 0 && j.e.caixa > c - 1e4); assert.ok(j.bolsa.compra('atlas', 10));
});
test('bolsa em 200 dias: preços ficam sãos, rivais não tomam a cidade', () => {
  const j = new Jogo(null, dado(9)); for (let d = 0; d < 200; d++) { for (let h = 0; h < 24; h++) j.bolsa.hora(); j.bolsa.dia(); }
  console.log('# cotas', EIDS.map(k => `${k} ${Math.round(EMPRESAS[k].valor / 1e4)}→${Math.round(j.e.bolsa.emp[k].preco)} (${Object.keys(j.e.bolsa.emp[k].lotes).length})`).join(', '));
  for (const k of EIDS) { const c = j.e.bolsa.emp[k], r = c.preco / (EMPRESAS[k].valor / ACOES); assert.ok(r > 0.15 && r < 15, k + r); }
  assert.ok(LOTES.filter(l => !j.bolsa.donoDe(l.id)).length >= 24); assert.equal(new Set(EIDS.flatMap(k => Object.keys(j.e.bolsa.emp[k].lotes))).size, EIDS.flatMap(k => Object.keys(j.e.bolsa.emp[k].lotes)).length);
});
test('empréstimo tem limite, juros e não muda o patrimônio na hora', () => {
  const j = new Jogo(null, dado(2)), p = j.patrimonio(); assert.equal(j.pegaEmprestimo(), undefined); assert.equal(j.patrimonio(), p);
  assert.ok(j.pegaEmprestimo()); assert.equal(j.e.divida, 50000); const c = j.e.caixa; j.fechaDia(); assert.equal(j.e.caixa, c - 500);
  assert.equal(j.pagaEmprestimo(), undefined); assert.equal(j.e.divida, 0); assert.ok(j.pagaEmprestimo());
});
