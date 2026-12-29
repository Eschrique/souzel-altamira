// npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { Jogo, le, herda, DIA, IDS, OBRAS, TAXA, NAVIO, LIMITE } from '../js/economia.js';
import { EIDS, RIVAIS, EMPRESAS, ACOES } from '../js/bolsa.js';
import { LOTES, NOS, Malha, parada, rota } from '../js/malha.js';

const dado = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const soma = o => Object.values(o).reduce((a, b) => a + b, 0);
const perto = mov => LOTES.reduce((a, l) => Math.abs(l.mov - mov) < Math.abs(a.mov - mov) ? l : a).id;
const novo = (n = 1) => new Jogo(null, dado(n), 20);
// joga sozinho com uma estratégia simples: começa alugando e entregando direto, depois monta armazém e frota
function robo(dias, semente = 7) {
  const j = new Jogo(null, dado(semente), 20), livre = m => LOTES.filter(l => !j.e.lotes[l.id] && !j.bolsa.donoDe(l.id)).sort((a, b) => Math.abs(a.mov - m) - Math.abs(b.mov - m))[0].id;
  const abre = (t, m) => { const l = livre(m); assert.equal(j.alugaLote(l), undefined); assert.equal(j.constroi(l, t), undefined); return l; };
  const um = abre('mercado', 1.2); j.tick(DIA * 0.04); j.contrata(um, 1); j.contrata(um, 1); j.e.lotes[um].repor = true;
  const plano = ['cafeteria', 'armazem', 'salao', 'farmacia', 'livraria', 'restaurante', 'armazem', 'roupas', 'advocacia', 'fabrica', 'autopecas', 'cinema', 'moveis', 'hotel', 'eletronicos', 'apartamentos'];
  for (let i = 0; i < dias * 24; i++) {
    j.tick(DIA / 24);
    assert.ok(Number.isFinite(j.e.caixa) && j.e.caixa >= LIMITE * 1.1);
    for (const p of j.predios()) { for (const k in p.estoque) assert.ok(p.estoque[k] >= 0 && Number.isInteger(p.estoque[k]), 'estoque inteiro e não negativo'); if (p.gente < 3 && OBRAS[p.tipo].salario && !p.obra) j.contrata(p.lote, 1); if ('repor' in p) p.repor = true; }
    const ks = IDS.filter(k => j.liberado(k) && j.predios('loja').some(p => j.vende(p).includes(k)));
    for (const p of j.predios('armazem')) for (const k of ks) p.auto[k] = Math.floor(400 * p.nivel / ks.length);
    if (j.e.caixa > 60000 && j.e.caminhoes.length < j.vagasCaminhao()) j.compraCaminhao();
    else if (j.nivel >= 3 && !j.e.navios.length && j.e.caixa > NAVIO.custo + 60000) j.compraNavio();
    else if (plano.length && j.nivel >= OBRAS[plano[0]].nivel && j.e.caixa > OBRAS[plano[0]].custo + 40000) abre(plano.shift(), 1.2);
    if (j.e.caixa < 15000) j.pegaEmprestimo(); else if (j.e.divida && j.e.caixa > 220000) j.pagaEmprestimo();
    for (const n of j.e.navios) if (n.fase === 'carga' && i % 48 === 0) j.zarpa(n.id); else if (n.fase === 'livre') j.exporta(n.id, ks.at(-1), 'roterda');
  }
  return j;
}

test('todo lote é alcançável a partir do distribuidor e do porto', () => {
  const f = parada('forn');
  for (const l of LOTES) for (const o of [f, parada('porto:1')]) { const p = parada('lote:' + l.id); assert.ok(rota(o.a, o.b, p) && rota(p.a, p.b, o)); }
});
test('dar a volta na quadra para um ponto que ficou para trás', () => {
  const p = parada('forn'), r = rota(p.a, p.b, p); assert.ok(r && r.length >= 4 && r.at(-1) === p.b && r.at(-2) === p.a);
});
test('trânsito não trava nem se sobrepõe na mesma faixa', () => {
  const m = new Malha(dado(3)); m.enche(130); const ini = m.vs.map(() => 0);
  for (let i = 0; i < 6000; i++) { m.passo(0.1); m.vs.forEach((v, n) => ini[n] += v.vel * 0.1); }
  assert.ok(Math.min(...ini) > 600, 'todo carro andou em 10 minutos: ' + Math.min(...ini));
  let bate = 0;
  for (const a of m.vs) for (const b of m.vs) if (a !== b && !a.curva && !b.curva && a.a === b.a && a.b === b.b && Math.abs(a.s - b.s) < 3.5) bate++;
  assert.equal(bate, 0); assert.ok(NOS.every(n => n.fila.length < 25));
});
test('empresa cresce, exporta e conclui objetivos', () => {
  const j = robo(45);
  console.log('dia', j.dia, 'caixa', Math.round(j.e.caixa), 'faturado', Math.round(j.e.faturado), 'nível', j.nivel, 'objetivo', j.e.objetivo, 'caminhões', j.e.caminhoes.length, JSON.stringify(j.e.dias.at(-1)));
  assert.ok(j.nivel >= 3); assert.ok(j.e.total.viagens > 0);
});
test('nenhuma caixa some: comprado = vendido + estoque + em trânsito', () => {
  const j = robo(12, 11), e = j.e;
  const tem = j.predios().reduce((a, p) => a + soma(p.estoque), 0) + e.pedidos.reduce((a, o) => a + o.falta, 0) + e.entregas.reduce((a, o) => a + o.q, 0) + e.caminhoes.reduce((a, c) => a + (c.job ? soma(c.job.carga) : 0), 0);
  assert.equal(e.total.viagens, 0); assert.equal(e.total.comprado, e.total.vendido + tem);
});
test('gravar e abrir no meio de uma entrega preserva a carga', () => {
  const j = robo(6), t = j.salva(), k = new Jogo(le(t), dado(1), 20);
  assert.equal(k.e.caixa, j.e.caixa); k.tick(DIA); assert.ok(k.e.total.vendido > j.e.total.vendido);
  assert.equal(le('{"v":2}'), null); assert.equal(herda('lixo'), 0); assert.equal(le('lixo'), null); assert.equal(le(null), null);
});
test('recusas', () => {
  const j = novo(), a = perto(1), rival = +Object.keys(j.e.bolsa.emp.carrefour.lotes)[0];
  assert.ok(j.compraCaminhao()); assert.ok(j.compraNavio()); assert.ok(j.encomenda(a, 'arroz', 10)); assert.ok(j.alugaLote(rival)); assert.ok(j.compraLote(rival));
  const l = LOTES.find(l => !j.bolsa.donoDe(l.id)).id;
  assert.equal(j.compraLote(l), undefined); assert.ok(j.compraLote(l)); assert.ok(j.constroi(l, 'hotel')); assert.equal(j.constroi(l, 'armazem'), undefined); j.tick(DIA * 0.04);
  assert.ok(j.encomenda(l, 'arroz', 501)); assert.ok(j.encomenda(l, 'eletronico', 1)); assert.ok(j.encomenda(l, 'arroz', -5)); assert.ok(j.amplia(l)); assert.ok(j.entrega(l, 'arroz', 10));
  j.e.caixa = 10; assert.ok(j.encomenda(l, 'arroz', 60)); assert.equal(j.e.caixa, 10);
});
test('alugar, abrir, batizar, receber entrega e atender pessoalmente', () => {
  const j = novo(4), l = LOTES.find(l => !j.bolsa.donoDe(l.id)).id, c = j.e.caixa;
  assert.equal(j.alugaLote(l), undefined); assert.equal(j.e.caixa, c - LOTES[l].aluguel * 3); assert.equal(j.constroi(l, 'mercado'), undefined); j.tick(DIA * 0.04);
  assert.equal(j.batiza(l, '  Mercearia   do Zé '), undefined); assert.equal(j.e.lotes[l].nome, 'Mercearia do Zé'); assert.ok(j.batiza(l, '   ')); j.batiza(null, 'Grupo Teste'); assert.ok(j.bolsa.ranking().some(r => r.nome === 'Grupo Teste'));
  assert.ok(j.entrega(l, 'remedio', 10)); assert.ok(j.entrega(l, 'arroz', 91)); const a = j.e.caixa; assert.equal(j.entrega(l, 'arroz', 60), undefined); assert.ok(Math.abs(a - j.e.caixa - j.precoCompra('arroz') * TAXA * 60) < 1e-6);
  j.tick(DIA / 11); assert.equal(j.e.lotes[l].estoque.arroz, 60); assert.equal(j.e.total.vendido, 0, 'sem ninguém não vende');
  j.dentro = l; j.tick(DIA / 8); assert.ok(j.e.total.vendido > 0); j.e.energia = 0; const v = j.e.total.vendido; j.tick(DIA / 12); assert.equal(j.e.total.vendido, v, 'exausto não atende');
  j.dorme(); assert.equal(j.e.energia, 100); assert.ok(Math.abs(j.hora - 7) < 0.1);
  assert.equal(j.compraLote(l), undefined); assert.equal(j.aluguel(), 0);
});
test('todo ramo funciona e dá lucro com equipe completa num ponto médio', () => {
  for (const t of Object.keys(OBRAS)) {
    if (t === 'armazem') continue;
    const j = novo(3), l = LOTES.filter(l => !j.bolsa.donoDe(l.id) && Math.abs(l.mov - 1.15) < 0.06)[0].id; j.e.caixa = 3e6; j.e.faturado = 6e6; j.alugaLote(l); assert.equal(j.constroi(l, t), undefined); j.tick(DIA * 0.04); for (let i = 0; i < 3; i++) j.contrata(l, 1); if ('repor' in j.e.lotes[l]) j.e.lotes[l].repor = true;
    j.tick(DIA); const p0 = j.patrimonio(); j.tick(DIA * 5); const g = (j.patrimonio() - p0) / 5; console.log('#', t, Math.round(g), 'por dia, paga-se em', Math.round(OBRAS[t].custo / g), 'dias'); if (t === 'fabrica') assert.equal(soma(j.e.lotes[l].estoque), 300); else assert.ok(g > 0, t);
  }
});
test('bolsa: sem lucro em comprar e vender na hora, e o dinheiro fecha', () => {
  const j = novo(5); j.e.caixa = 1e7;
  for (const q of [1, 100, 4000]) { const antes = j.e.caixa; assert.equal(j.bolsa.compra('petz', q), undefined); assert.equal(j.bolsa.vende('petz', q), undefined); assert.ok(j.e.caixa < antes); }
  assert.ok(Math.abs(j.e.bolsa.custo.petz) < 1e-6); assert.ok(j.bolsa.vende('petz', 1)); assert.ok(j.bolsa.compra('petz', -5)); assert.ok(j.bolsa.compra('petz', 1.5)); assert.ok(j.bolsa.compra('petz', ACOES));
  j.e.caixa = 10; assert.ok(j.bolsa.compra('petz', 100)); assert.ok(j.bolsa.compraEmpresa('petz')); assert.equal(j.e.caixa, 10);
});
test('comprar concorrente entrega os prédios e tira do ranking', () => {
  const j = novo(5); j.e.caixa = 1e7; const n = Object.keys(j.e.bolsa.emp.havan.lotes).length;
  const l0 = +Object.keys(j.e.bolsa.emp.havan.lotes)[0]; assert.equal(j.bolsa.ranking().length, RIVAIS.length + 1);
  assert.equal(j.bolsa.compraEmpresa('havan'), undefined); assert.equal(j.predios().length, n); assert.equal(j.bolsa.ranking().length, RIVAIS.length); assert.equal(j.bolsa.donoDe(l0), null); assert.equal(j.e.lotes[l0].nome, 'Havan');
  const c = j.e.caixa; j.tick(DIA); assert.ok(j.e.hoje.bolsa <= 0 && j.e.caixa > c - 1e4); assert.ok(j.bolsa.compra('havan', 10));
});
test('bolsa em 200 dias: preços ficam sãos, rivais não tomam a cidade', () => {
  const j = novo(9); for (let d = 0; d < 200; d++) { for (let h = 0; h < 24; h++) j.bolsa.hora(); j.bolsa.dia(); }
  console.log('# cotas', EIDS.map(k => `${k} ${Math.round(EMPRESAS[k].valor / 1e4)}→${Math.round(j.e.bolsa.emp[k].preco)} (${Object.keys(j.e.bolsa.emp[k].lotes).length})`).join(', '));
  for (const k of EIDS) { const c = j.e.bolsa.emp[k], r = c.preco / (EMPRESAS[k].valor / ACOES); assert.ok(r > 0.15 && r < 15, k + r); }
  assert.ok(LOTES.filter(l => !j.bolsa.donoDe(l.id)).length >= 80); assert.equal(new Set(EIDS.flatMap(k => Object.keys(j.e.bolsa.emp[k].lotes))).size, EIDS.flatMap(k => Object.keys(j.e.bolsa.emp[k].lotes)).length);
});
test('empréstimo tem limite, juros e não muda o patrimônio na hora', () => {
  const j = novo(2), p = j.patrimonio(); assert.equal(j.pegaEmprestimo(), undefined); assert.equal(j.patrimonio(), p);
  assert.equal(j.e.divida, 50000); j.pagaEmprestimo(); j.pegaEmprestimo(); const c = j.e.caixa; j.fechaDia(); assert.equal(j.e.caixa, c - 500);
  assert.equal(j.pagaEmprestimo(), undefined); assert.equal(j.e.divida, 0); assert.ok(j.pagaEmprestimo());
});
