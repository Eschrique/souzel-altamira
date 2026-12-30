// Regras do jogo: dinheiro, estoque, gente, caminhões, navios. Sem gráficos: roda também no teste em Node.
import { LOTES, Malha, parada, BERCOS, CASAS } from './malha.js';
import { Bolsa, novaBolsa, EIDS, RIVAIS, EMPRESAS } from './bolsa.js';
import { PRODUTOS, IDS, OBRAS, CORES } from './negocios.js';
import { JET } from './mar.js';
export { PRODUTOS, IDS, OBRAS, CORES };

export const DIA = 480; // segundos de um dia na velocidade 1
export const LIMITE = -20000; // cheque especial
export const PARCELA = 50000, JUROS = 0.01; // empréstimo: valor de cada operação e juros por dia
export const CAMINHAO = { custo: 26000, carga: 120, salario: 260 };
export const NAVIO = { custo: 160000, carga: 480, manut: 900, nivel: 3 };
export const TAXA = 1.15; // entrega do distribuidor direto na loja, sem armazém nem caminhão
// a ordem é a do jogo salvo: modelo novo entra no fim
export const CARROS = [{ nome: 'Sedã usado', custo: 18000, vmax: 26, tipo: 'seda' }, { nome: 'Picape', custo: 65000, vmax: 32, tipo: 'picape' }, { nome: 'Van', custo: 48000, vmax: 26, tipo: 'van' }, { nome: 'SUV de luxo', custo: 180000, vmax: 42, tipo: 'suv' }, { nome: 'Hatch esportivo', custo: 85000, vmax: 38, tipo: 'hatch' }, { nome: 'Perua', custo: 58000, vmax: 34, tipo: 'perua' }, { nome: 'Cupê grã-turismo', custo: 420000, vmax: 54, tipo: 'cupe' }];
export const PINTURAS = [['Vinho', 0x8d2a18], ['Preto', 0x101114], ['Branco', 0xe4e4e0], ['Prata', 0xb9bdc0], ['Azul', 0x173a6e], ['Amarelo', 0xd9a514], ['Turquesa', 0x2a9d96], ['Rosa', 0xd9778f]], PINTURA = 1500;
export const PORTOS = {
  santos: { nome: 'Santos', fator: 1.36, dias: 1 },
  roterda: { nome: 'Roterdã', fator: 1.62, dias: 2 },
  xangai: { nome: 'Xangai', fator: 1.85, dias: 3 },
};
export const NIVEIS = [
  { nome: 'Barraca', meta: 0 }, { nome: 'Comércio', meta: 50000 }, { nome: 'Distribuidora', meta: 220000 },
  { nome: 'Exportadora', meta: 700000 }, { nome: 'Companhia', meta: 2000000 }, { nome: 'Império', meta: 6000000 },
];
export const PRECOS = { baixo: { nome: 'Baixo', f: 0.88 }, normal: { nome: 'Normal', f: 1 }, alto: { nome: 'Alto', f: 1.2 } };
const classe = p => OBRAS[p.tipo].classe;
export const capacidade = p => ({ armazem: 500, fabrica: 300 }[classe(p)] || 90) * p.nivel; // armazém e fábrica: total; loja: por produto
export const maxGente = p => 3 * p.nivel;
export const custoAmpliar = p => Math.round(OBRAS[p.tipo].custo * (0.7 + 0.5 * p.nivel) / 1000) * 1000;
const soma = o => Object.values(o).reduce((a, b) => a + b, 0);

export const OBJETIVOS = [
  { t: 'Alugue ou compre um ponto', d: 'Ande até um prédio com a placa Aluga-se e aperte E, ou escolha pelo mapa.', ok: j => Object.keys(j.e.lotes).length > 0, p: 2000 },
  { t: 'Abra seu primeiro negócio', d: 'Dentro do ponto, escolha o ramo. Dê um nome e uma cor para a fachada.', ok: j => j.predios().some(p => !p.obra), p: 4000 },
  { t: 'Abasteça e atenda no caixa', d: 'Peça mercadoria no painel da loja e fique dentro dela: você mesmo atende. Salão não precisa de estoque.', ok: j => j.e.faturado > 0, p: 2000 },
  { t: 'Contrate um funcionário', d: 'Com equipe a loja vende sem você por perto.', ok: j => j.predios().some(p => p.gente > 0), p: 2000 },
  { t: 'Fature R$ 20 mil', d: 'Ligue a reposição automática no painel da loja.', ok: j => j.e.faturado >= 20000, p: 8000 },
  { t: 'Abra um segundo ramo', d: 'Negócios diferentes não disputam os mesmos fregueses.', ok: j => new Set(j.predios().map(p => p.tipo)).size > 1, p: 10000 },
  { t: 'Monte um armazém com caminhão', d: 'Compra no atacado sem a taxa de entrega e abastece todas as lojas.', ok: j => j.predios('armazem').length > 0 && j.e.caminhoes.some(c => c.motorista), p: 12000 },
  { t: 'Compre 100 ações', d: 'Entre na corretora, no centro, ou abra Bolsa.', ok: j => EIDS.some(k => j.e.bolsa.emp[k].acoes >= 100), p: 15000 },
  { t: 'Tenha 5 negócios', d: 'A aba Negócios mostra quanto cada um vende.', ok: j => j.predios().length >= 5, p: 30000 },
  { t: 'Compre um navio e exporte uma carga', d: 'Abra Porto. Libera no nível Distribuidora.', ok: j => j.e.total.viagens > 0, p: 40000 },
  { t: 'Passe dois concorrentes', d: 'Veja a posição em Ranking.', ok: j => j.bolsa.ranking().findIndex(r => !r.k) <= j.bolsa.ranking().length - 3, p: 60000 },
  { t: 'Compre um concorrente', d: 'Na Bolsa ou no Ranking. Os prédios dele passam para você.', ok: j => RIVAIS.some(k => j.e.bolsa.emp[k].dono), p: 150000 },
  { t: 'Chegue ao nível Império', d: 'Fature R$ 6 milhões somando todas as vendas.', ok: j => j.nivel >= 6, p: 0 },
  { t: 'Seja a maior empresa da cidade', d: 'Primeiro lugar no Ranking.', ok: j => !j.bolsa.ranking()[0].k, p: 0 },
  { t: 'Compre uma casa nova', d: 'A aba Casas mostra as que estão à venda e onde ficam.', ok: j => j.casas.length > 1, p: 25000 },
];

export class Jogo {
  constructor(salvo, rnd = Math.random, carros = 190) {
    this.rnd = rnd; this.eventos = []; this.dentro = null; // lote em que o jogador está
    this.malha = new Malha(rnd);
    this.e = salvo || {
      v: 2, nome: 'Minha Empresa', tempo: DIA * 8 / 24, caixa: 120000, energia: 100, carro: null, eu: null, entregas: [], faturado: 0, divida: 0, lotes: {}, caminhoes: [], navios: [], pedidos: [], seq: 1, objetivo: 0,
      precos: Object.fromEntries(IDS.map(k => [k, { compra: 1, hist: [1], porto: Object.fromEntries(Object.keys(PORTOS).map(p => [p, 1])) }])),
      hoje: { venda: 0, exporta: 0, compra: 0, folha: 0, manut: 0, bolsa: 0 }, dias: [], total: { comprado: 0, vendido: 0, viagens: 0 }, bolsa: novaBolsa(),
    };
    this.bolsa = new Bolsa(this);
    for (const c of this.e.caminhoes) this.poeNaRua(c); // retoma a etapa em curso do início
    this.malha.enche(carros); this.vizinhanca();
  }

  // consultas
  get dia() { return Math.floor(this.e.tempo / DIA) + 1; }
  get hora() { return this.e.tempo % DIA / DIA * 24; }
  get nivel() { let n = 1; while (n < 6 && this.e.faturado >= NIVEIS[n].meta) n++; return n; }
  predios(t) { return Object.values(this.e.lotes).filter(p => p.tipo && (!t || p.tipo === t || classe(p) === t)); }
  codigo(p) { return p.nome; }
  // o jogador conta como um funcionário na loja em que está
  equipe(p) { return p.gente + (this.dentro === p.lote && this.e.energia > 0 ? 1 : 0); }
  vende(p) { return IDS.filter(k => OBRAS[p.tipo].prods?.[k] && this.liberado(k)); }
  aberto(p) { const [a, b] = OBRAS[p.tipo].hora || [7, 22]; return this.hora >= a && this.hora < b; }
  // concorrência por perto, no mesmo ramo; muda pouco, então só é refeita quando alguém abre ou a cada hora
  vizinhanca() {
    const todos = [...this.predios().map(p => [p.lote, p.tipo]), ...RIVAIS.flatMap(k => Object.entries(this.e.bolsa.emp[k].lotes).map(([l, q]) => [+l, q.tipo]))];
    for (const p of this.predios()) p.conc = todos.filter(([l, t]) => l !== p.lote && t === p.tipo && Math.hypot(LOTES[l].x - LOTES[p.lote].x, LOTES[l].z - LOTES[p.lote].z) < 130).length;
  }
  precoCompra(k) { return Math.round(PRODUTOS[k].custo * this.e.precos[k].compra); }
  precoVenda(k, p) { return Math.round(PRODUTOS[k].custo * OBRAS[p.tipo].margem * PRECOS[p.preco].f); }
  precoPorto(k, d) { return Math.round(PRODUTOS[k].custo * PORTOS[d].fator * this.e.precos[k].porto[d]); }
  liberado(k) { return PRODUTOS[k].nivel <= this.nivel; }
  // caixas compradas ou em trânsito para o prédio
  aCaminho(lote, k) {
    let n = 0;
    for (const o of this.e.entregas) if (o.lote === lote && (!k || o.prod === k)) n += o.q;
    for (const o of this.e.pedidos) if (o.lote === lote && (!k || o.prod === k)) n += o.falta;
    for (const c of this.e.caminhoes) if (c.job && c.job.para === 'lote:' + lote) n += k ? c.job.carga[k] || 0 : soma(c.job.carga);
    return n;
  }
  espaco(p) { return capacidade(p) - soma(p.estoque) - this.aCaminho(p.lote); }
  vagasCaminhao() { return this.predios('armazem').filter(p => !p.obra).reduce((a, p) => a + 2 * p.nivel, 0); }
  folha() { return this.predios().reduce((a, p) => a + p.gente * (OBRAS[p.tipo].salario || 0), 0) + this.e.caminhoes.filter(c => c.motorista).length * CAMINHAO.salario; }
  aluguel() { return Object.values(this.e.lotes).reduce((a, p) => a + (p.alugado ? LOTES[p.lote].aluguel : 0), 0); }
  manutencao() { return this.aluguel() + this.predios().reduce((a, p) => a + OBRAS[p.tipo].manut * p.nivel, 0) + this.e.navios.length * NAVIO.manut; }

  patrimonio() {
    const e = this.e; let v = e.caixa + e.caminhoes.length * CAMINHAO.custo * 0.6 + e.navios.length * NAVIO.custo * 0.6 + this.bolsa.carteira() - e.divida + (e.carro ? CARROS[e.carro.m].custo * 0.6 : 0) + (e.jet?.meu ? JET.preco * 0.6 : 0) + this.casas.reduce((a, i) => a + CASAS[i].preco * 0.9, 0);
    for (const k of EIDS) if (e.bolsa.emp[k].dono) v += e.bolsa.emp[k].valor - e.bolsa.emp[k].acoes * e.bolsa.emp[k].preco;
    for (const p of Object.values(e.lotes)) { if (!p.alugado) v += LOTES[p.lote].preco; if (p.tipo) { v += OBRAS[p.tipo].custo * p.nivel; for (const k in p.estoque) v += p.estoque[k] * PRODUTOS[k].custo; } }
    return v;
  }
  avisa(texto, tipo = 'info') { this.eventos.push({ texto, tipo }); }
  gasta(v, conta) { if (this.e.caixa < v) return false; this.e.caixa -= v; if (conta) this.e.hoje[conta] += v; return true; }
  recebe(v, conta) { const n = this.nivel; this.e.caixa += v; this.e.faturado += v; this.e.hoje[conta] += v; if (this.nivel > n) this.avisa(`Nível ${this.nivel}: ${NIVEIS[this.nivel - 1].nome}`, 'bom'); }

  // ações: devolvem o motivo da recusa, ou nada se deu certo
  compraLote(id) {
    const p = this.e.lotes[id];
    if (p && !p.alugado) return 'Esse ponto já é seu';
    if (this.bolsa.donoDe(id)) return 'Esse ponto é de um concorrente';
    if (!this.gasta(LOTES[id].preco)) return 'Falta dinheiro para o ponto';
    if (p) p.alugado = false; else this.e.lotes[id] = { lote: id, tipo: null };
  }
  alugaLote(id) { // caução de três dias, que não volta
    if (this.e.lotes[id] || this.bolsa.donoDe(id)) return 'Esse ponto não está para alugar';
    if (!this.gasta(LOTES[id].aluguel * 3)) return 'Falta dinheiro para a caução';
    this.e.lotes[id] = { lote: id, tipo: null, alugado: true };
  }
  novo(p, tipo, nivel) { // o que todo negócio tem, e o que é de cada classe
    Object.assign(p, { tipo, nivel, num: this.e.seq++, gente: 0, estoque: {}, vendas: 0, ontem: 0, conc: 0 });
    const c = OBRAS[tipo].classe, n = this.predios(tipo).length;
    p.nome = OBRAS[tipo].nome + (n > 1 ? ' ' + n : ''); p.cor = CORES[p.num % (CORES.length - 1)];
    if (c === 'loja' || c === 'servico') Object.assign(p, { preco: 'normal', frac: {} });
    if (c === 'loja') p.repor = false;
    if (c === 'armazem') p.auto = {};
    if (c === 'fabrica') Object.assign(p, { prod: 'arroz', frac: 0 });
    this.vizinhanca();
  }
  constroi(id, tipo) {
    const p = this.e.lotes[id], o = OBRAS[tipo];
    if (!p || p.tipo) return 'Ponto indisponível';
    if (!o) return 'Ramo desconhecido';
    if (this.nivel < o.nivel) return `Libera no nível ${NIVEIS[o.nivel - 1].nome}`;
    if (!this.gasta(o.custo)) return 'Falta dinheiro para a reforma';
    this.novo(p, tipo, 1); p.obra = p.obraT = DIA * 0.03;
  }
  batiza(id, nome) { nome = String(nome).replace(/\s+/g, ' ').trim().slice(0, 24); if (!nome) return 'Escreva um nome'; if (id === null) this.e.nome = nome; else this.e.lotes[id].nome = nome; }
  // o banco empresta até metade do patrimônio
  credito() { return Math.max(0, Math.floor((this.patrimonio() * 0.5 - this.e.divida) / PARCELA)) * PARCELA; }
  pegaEmprestimo() { if (this.credito() < PARCELA) return 'O banco não empresta mais: aumente o patrimônio'; this.e.divida += PARCELA; this.e.caixa += PARCELA; }
  pagaEmprestimo() { const v = Math.min(PARCELA, this.e.divida); if (!v) return 'Você não deve nada'; if (this.e.caixa < v) return 'Falta dinheiro para pagar'; this.e.caixa -= v; this.e.divida -= v; }
  recebePredio(id, tipo, nivel, marca) { // vem junto com a empresa comprada, com nome e cor dela
    const p = this.e.lotes[id] = { lote: id }; this.novo(p, tipo, nivel);
    p.nome = EMPRESAS[marca].nome; p.cor = '#' + EMPRESAS[marca].cor.toString(16).padStart(6, '0'); p.obra = 0; p.obraT = 1; if (OBRAS[tipo].salario) p.gente = 1; if (OBRAS[tipo].classe === 'loja') p.repor = true;
  }
  amplia(id) {
    const p = this.e.lotes[id];
    if (p.nivel >= 3) return 'Já está no tamanho máximo';
    if (this.nivel < p.nivel + 1) return `Libera no nível ${NIVEIS[p.nivel].nome}`;
    if (!this.gasta(custoAmpliar(p))) return 'Falta dinheiro para ampliar';
    p.nivel++; p.obra = p.obraT = DIA * 0.04;
  }
  vendePredio(id) {
    const p = this.e.lotes[id];
    if (p.tipo) {
      const l = 'lote:' + id;
      if (this.e.pedidos.some(o => o.lote === id) || this.e.caminhoes.some(c => c.job && (c.job.de === l || c.job.para === l))) return 'Há caminhão a serviço deste prédio';
      if (p.tipo === 'armazem' && this.e.caminhoes.length > this.vagasCaminhao() - (p.obra ? 0 : 2 * p.nivel)) return 'Seus caminhões precisam deste armazém';
    }
    this.e.caixa += Math.round(((p.alugado ? 0 : LOTES[id].preco) + (p.tipo ? OBRAS[p.tipo].custo * p.nivel : 0)) * 0.6 + (p.tipo ? Object.entries(p.estoque).reduce((a, [k, q]) => a + q * PRODUTOS[k].custo * 0.7, 0) : 0));
    this.e.entregas = this.e.entregas.filter(o => o.lote !== id); delete this.e.lotes[id]; this.vizinhanca();
  }
  contrata(id, d) {
    const p = this.e.lotes[id];
    if (d > 0 && p.gente >= maxGente(p)) return 'Equipe completa para este tamanho';
    if (!OBRAS[p.tipo].salario) return 'Este prédio não precisa de equipe';
    p.gente = Math.max(0, p.gente + d);
  }
  compraCaminhao() {
    if (this.e.caminhoes.length >= this.vagasCaminhao()) return 'Sem vaga: construa ou amplie um armazém';
    if (!this.gasta(CAMINHAO.custo)) return 'Falta dinheiro para o caminhão';
    const base = this.predios('armazem').filter(p => !p.obra).sort((a, b) => this.naBase(a.lote) / a.nivel - this.naBase(b.lote) / b.nivel)[0];
    const c = { id: this.e.seq++, base: base.lote, motorista: true, job: null, em: 'lote:' + base.lote };
    this.e.caminhoes.push(c); this.poeNaRua(c);
  }
  naBase(l) { return this.e.caminhoes.filter(c => c.base === l).length; }
  motorista(id, tem) { this.e.caminhoes.find(c => c.id === id).motorista = tem; }
  vendeCaminhao(id) {
    const c = this.e.caminhoes.find(c => c.id === id);
    if (c.job) return 'O caminhão está em serviço';
    this.e.caixa += CAMINHAO.custo * 0.6; this.malha.tira(this.veic(c)); this.e.caminhoes = this.e.caminhoes.filter(o => o !== c);
  }
  encomenda(lote, prod, q) {
    const p = this.e.lotes[lote];
    if (!p || p.tipo !== 'armazem' || p.obra) return 'Escolha um armazém pronto';
    if (!this.liberado(prod)) return 'Produto ainda bloqueado';
    if (!(q > 0)) return 'Escolha a quantidade';
    if (this.espaco(p) < q) return 'Não cabe no armazém';
    const v = this.precoCompra(prod) * q;
    if (!this.gasta(v, 'compra')) return 'Falta dinheiro para a compra';
    this.e.pedidos.push({ lote, prod, falta: q }); this.e.total.comprado += q;
  }
  // o distribuidor entrega na loja em duas horas, cobrando a taxa
  entrega(lote, prod, q) {
    const p = this.e.lotes[lote];
    if (!p?.tipo || p.obra || classe(p) !== 'loja' || !this.vende(p).includes(prod)) return 'Essa loja não vende isso';
    if (!Number.isInteger(q) || q <= 0) return 'Escolha a quantidade';
    if ((p.estoque[prod] || 0) + this.aCaminho(lote, prod) + q > capacidade(p)) return 'Não cabe na loja';
    if (!this.gasta(this.precoCompra(prod) * TAXA * q, 'compra')) return 'Falta dinheiro para a mercadoria';
    this.e.entregas.push({ lote, prod, q, t: DIA / 12 }); this.e.total.comprado += q;
  }
  compraCarro(m) { if (this.e.carro?.m === m) return 'Você já tem esse carro'; const v = CARROS[m].custo - (this.e.carro ? CARROS[this.e.carro.m].custo * 0.6 : 0); if (this.e.caixa < v) return 'Falta dinheiro para o carro'; this.e.caixa -= v; this.e.carro = { ...this.e.carro, m }; }
  alugaJet() { if (!this.gasta(JET.aluguel, 'manut')) return 'Falta dinheiro para o aluguel'; }
  compraJet() { if (this.e.jet?.meu) return 'Você já tem um jet ski'; if (this.e.caixa < JET.preco) return 'Falta dinheiro para o jet ski'; this.e.caixa -= JET.preco; this.e.jet = { ...this.e.jet, meu: true }; }
  come(preco, e) { if (this.e.energia > 95) return 'Você está sem fome'; if (!this.gasta(preco, 'manut')) return 'Falta dinheiro'; this.e.energia = Math.min(100, this.e.energia + e); }
  pintaCarro(c) { if (!this.e.carro || (this.e.carro.cor ?? 0) === c) return 'O carro já é dessa cor'; if (this.e.caixa < PINTURA) return 'Falta dinheiro para a pintura'; this.e.caixa -= PINTURA; this.e.carro.cor = c; }
  // casas: o jogo salvo antigo não tem a lista e começa com o apartamento
  get casas() { return this.e.casas ??= [0]; }
  compraCasa(i) { if (!CASAS[i]) return 'Essa casa não existe'; if (this.casas.includes(i)) return 'Essa casa já é sua'; if (this.e.caixa < CASAS[i].preco) return 'Falta dinheiro para a casa'; this.e.caixa -= CASAS[i].preco; this.casas.push(i); }
  vendeCasa(i) { if (!this.casas.includes(i)) return 'Essa casa não é sua'; if (this.casas.length < 2) return 'Você precisa de um lugar para morar'; this.casas.splice(this.casas.indexOf(i), 1); this.e.caixa += Math.round(CASAS[i].preco * 0.9); }
  dorme(i = 0) { const d = this.hora < 7 ? 7 - this.hora : 31 - this.hora; this.dentro = null; this.tick(d * DIA / 24); this.e.energia = CASAS[i].descanso; }
  compraNavio() {
    if (this.nivel < NAVIO.nivel) return `Libera no nível ${NIVEIS[NAVIO.nivel - 1].nome}`;
    if (this.e.navios.length >= BERCOS.length) return 'Os três berços já estão ocupados';
    if (!this.gasta(NAVIO.custo)) return 'Falta dinheiro para o navio';
    this.e.navios.push({ id: this.e.seq++, berco: this.e.navios.length, fase: 'livre' });
  }
  exporta(id, prod, dest) {
    const n = this.e.navios.find(n => n.id === id);
    if (n.fase !== 'livre') return 'O navio está ocupado';
    if (!this.liberado(prod)) return 'Produto ainda bloqueado';
    Object.assign(n, { fase: 'carga', prod, dest, carga: 0, vindo: 0 });
  }
  zarpa(id) {
    const n = this.e.navios.find(n => n.id === id);
    if (n.fase !== 'carga' || n.vindo) return 'Ainda há caminhão a caminho do navio';
    if (!n.carga) { n.fase = 'livre'; return; }
    n.valor = this.precoPorto(n.prod, n.dest); n.fase = 'ida'; n.t = n.T = PORTOS[n.dest].dias * DIA / 2;
  }

  // caminhões
  veic(c) { return this.malha.vs.find(v => v.dono === c.id); }
  poeNaRua(c) { const v = this.malha.cria(parada(c.em, c.id), 8.8, 15); v.dono = c.id; v.lat = 7; v.parado = true; if (c.job) c.job.ido = false; }
  servico(c) {
    const cheio = CAMINHAO.carga, arms = [...this.predios('armazem'), ...this.predios('fabrica')].filter(p => !p.obra);
    // 1. navio esperando carga
    for (const n of this.e.navios) if (n.fase === 'carga') {
      const falta = NAVIO.carga - n.carga - n.vindo, a = arms.filter(p => p.estoque[n.prod] > 0).sort((x, y) => y.estoque[n.prod] - x.estoque[n.prod])[0];
      if (falta > 0 && a) { const q = Math.min(cheio, falta, a.estoque[n.prod]); a.estoque[n.prod] -= q; n.vindo += q; return { de: 'lote:' + a.lote, para: 'porto:' + n.berco, carga: { [n.prod]: q } }; }
    }
    // 2. loja com prateleira abaixo de 60%, a mais vazia primeiro
    const lojas = this.predios('loja').filter(p => !p.obra).map(p => {
      const falta = {}; let f = 0;
      for (const k of this.vende(p)) { const tem = (p.estoque[k] || 0) + this.aCaminho(p.lote, k), cap = capacidade(p); if (tem < cap * 0.6) { falta[k] = cap - tem; f += falta[k]; } }
      return { p, falta, f };
    }).filter(l => l.f > 0).sort((a, b) => b.f / b.p.nivel - a.f / a.p.nivel);
    for (const { p, falta } of lojas) {
      let melhor = null, mq = 0;
      for (const a of arms) { const q = Object.keys(falta).reduce((s, k) => s + Math.min(falta[k], a.estoque[k] || 0), 0); if (q > mq) { mq = q; melhor = a; } }
      if (!melhor) continue;
      const carga = {}; let cabe = cheio; const ks = Object.keys(falta).filter(k => melhor.estoque[k] > 0);
      ks.forEach((k, i) => { const q = Math.min(falta[k], melhor.estoque[k], Math.ceil(cabe / (ks.length - i))); if (q > 0) { carga[k] = q; cabe -= q; melhor.estoque[k] -= q; } });
      return { de: 'lote:' + melhor.lote, para: 'lote:' + p.lote, carga };
    }
    // 3. fábrica cheia pela metade manda a produção para o armazém
    for (const f of this.predios('fabrica')) { const q = Math.min(cheio, f.estoque[f.prod] || 0), a = q >= Math.min(cheio, capacidade(f) / 2) && this.predios('armazem').find(p => !p.obra && this.espaco(p) >= q); if (a) { f.estoque[f.prod] -= q; return { de: 'lote:' + f.lote, para: 'lote:' + a.lote, carga: { [f.prod]: q } }; } }
    // 4. compras para buscar, juntando pedidos do mesmo armazém
    if (this.e.pedidos.length) {
      const lote = this.e.pedidos[0].lote, carga = {}; let cabe = cheio;
      for (const o of this.e.pedidos) if (o.lote === lote && cabe > 0) { const q = Math.min(cabe, o.falta); o.falta -= q; cabe -= q; carga[o.prod] = (carga[o.prod] || 0) + q; }
      this.e.pedidos = this.e.pedidos.filter(o => o.falta > 0);
      return { de: 'forn', para: 'lote:' + lote, carga };
    }
    return null;
  }
  tempoCarga(local) { // estoquista acelera a carga e a descarga
    const p = local.startsWith('lote:') && this.e.lotes[local.slice(5)];
    return p && p.tipo === 'armazem' ? 14 / (1 + 0.6 * p.gente) : 6;
  }
  rodaCaminhao(c, dt) {
    const v = this.veic(c);
    if (!c.job) {
      if (c.motorista) { const s = this.servico(c); if (s) c.job = { ...s, etapa: 'busca', ido: false }; }
      if (!c.job && c.em !== 'lote:' + c.base && c.motorista) c.job = { para: 'lote:' + c.base, carga: {}, etapa: 'volta', ido: false };
      if (!c.job) return;
    }
    const j = c.job, alvo = j.etapa === 'busca' ? j.de : j.para;
    if (!j.ido) { j.ido = true; if (c.em !== alvo) { this.malha.vai(v, parada(alvo, c.id)); c.em = 'rua'; j.origem = alvo; } j.t = this.tempoCarga(alvo); return; }
    if (!v.parado) return;
    c.em = alvo;
    if (j.etapa === 'volta') { c.job = null; return; }
    if ((j.t -= dt) > 0) return;
    if (j.etapa === 'busca') { j.etapa = 'leva'; j.ido = false; return; }
    if (j.para.startsWith('porto:')) {
      const n = this.e.navios[+j.para.slice(6)], q = soma(j.carga); n.vindo -= q; n.carga += q;
      if (n.carga >= NAVIO.carga) { this.zarpa(n.id); this.avisa(`Navio cheio, partindo para ${PORTOS[n.dest].nome}`); }
    } else { const p = this.e.lotes[j.para.slice(5)]; for (const k in j.carga) p.estoque[k] = (p.estoque[k] || 0) + j.carga[k]; }
    c.job = null;
  }

  tick(dt) { while (dt > 0) { const d = Math.min(dt, 0.1); this.passo(d); dt -= d; } }
  passo(dt) {
    const e = this.e, h0 = Math.floor(this.hora), d0 = this.dia;
    e.tempo += dt;
    this.malha.passo(dt);
    const h = this.hora;
    for (const p of this.predios()) {
      if (p.obra) { p.obra = Math.max(0, p.obra - dt); if (!p.obra) this.avisa(`${this.codigo(p)} pronto`, 'bom'); continue; }
      const o = OBRAS[p.tipo], eq = this.equipe(p);
      if (!eq) continue;
      if (o.classe === 'fabrica') { // compra a matéria-prima enquanto produz
        const cabe = capacidade(p) - soma(p.estoque), un = PRODUTOS[p.prod].custo * 0.55;
        p.frac = Math.min(p.frac + eq * p.nivel ** 0.3 * 2600 / PRODUTOS[p.prod].custo * dt / DIA, Math.max(1, cabe)); const q = Math.min(Math.floor(p.frac), cabe);
        if (q > 0 && this.gasta(un * q, 'compra')) { p.frac -= q; p.estoque[p.prod] = (p.estoque[p.prod] || 0) + q; e.total.comprado += q; }
        continue;
      }
      if ((o.classe !== 'loja' && o.classe !== 'servico') || !this.aberto(p)) continue;
      const pico = 0.7 + 0.6 * Math.exp(-(((h - 12) / 2.2) ** 2)) + 0.7 * Math.exp(-(((h - 18) / 2) ** 2));
      const ritmo = LOTES[p.lote].mov * (0.55 + 0.25 * eq) * pico / (1 + 0.35 * p.conc) * PRECOS[p.preco].f ** -2.6 * dt * 24 / DIA;
      if (o.classe === 'servico') { // cada funcionário atende no máximo o dobro do fluxo normal
        p.frac.s = (p.frac.s || 0) + o.fluxo * ritmo * (0.3 + 0.35 * eq); const q = Math.floor(p.frac.s);
        if (q > 0) { p.frac.s -= q; const v = q * Math.round(o.cliente * PRECOS[p.preco].f); p.vendas += v; this.recebe(v, 'venda'); }
        continue;
      }
      for (const k of this.vende(p)) if (p.estoque[k] > 0) {
        p.frac[k] = (p.frac[k] || 0) + PRODUTOS[k].giro * o.prods[k] * ritmo;
        const q = Math.min(p.estoque[k], Math.floor(p.frac[k]));
        if (q > 0) { p.frac[k] -= q; p.estoque[k] -= q; e.total.vendido += q; const v = q * this.precoVenda(k, p); p.vendas += v; this.recebe(v, 'venda'); }
      }
    }
    if (e.entregas.length) e.entregas = e.entregas.filter(o => { if ((o.t -= dt) > 0) return true; const p = e.lotes[o.lote]; p.estoque[o.prod] = (p.estoque[o.prod] || 0) + o.q; return false; });
    const en = e.energia; e.energia = Math.max(0, en - dt * 24 / DIA * 4.2); if (en > 0 && !e.energia) this.avisa('Você está exausto: coma algo ou durma em casa', 'ruim'); else if (en > 25 && e.energia <= 25) this.avisa('Sua energia está baixa. Coma algo ou durma');
    for (const c of e.caminhoes) this.rodaCaminhao(c, dt);
    for (const n of e.navios) if (n.fase === 'ida' || n.fase === 'volta') {
      if ((n.t -= dt) > 0) continue;
      if (n.fase === 'ida') { const v = n.carga * n.valor; this.recebe(v, 'exporta'); e.total.viagens++; this.avisa(`${PORTOS[n.dest].nome} pagou ${reais(v)}`, 'bom'); n.fase = 'volta'; n.carga = 0; n.t = n.T; }
      else { n.fase = 'livre'; this.avisa('Navio de volta ao cais'); }
    }
    if (Math.floor(h) !== h0) this.horaCheia(Math.floor(h));
    if (this.dia !== d0) this.fechaDia();
    const o = OBJETIVOS[e.objetivo];
    if (o && o.ok(this)) { e.caixa += o.p; e.objetivo++; this.avisa(o.p ? `Feito: ${o.t}. Prêmio de ${reais(o.p)}` : `Feito: ${o.t}`, 'bom'); }
  }
  horaCheia(h) {
    this.bolsa.hora();
    for (const p of this.predios('loja')) if (p.repor && !p.obra) for (const k of this.vende(p)) {
      const cap = capacidade(p), tem = (p.estoque[k] || 0) + this.aCaminho(p.lote, k);
      // guarda um dia de folha; com armazém servindo este produto, espera o caminhão
      if (tem < cap * 0.4 && !(this.e.caminhoes.some(c => c.motorista) && this.predios('armazem').some(a => a.estoque[k] > 0))) { const q = Math.min(cap - tem, Math.floor((this.e.caixa - this.folha() - this.manutencao()) / (this.precoCompra(k) * TAXA))); if (q >= 5) this.entrega(p.lote, k, q); }
    }
    if (h % 3 === 0) for (const k of IDS) {
      const p = this.e.precos[k], anda = (v, f) => Math.min(1.4, Math.max(0.7, v + (1 - v) * 0.12 + (this.rnd() - 0.5) * f));
      p.compra = anda(p.compra, 0.16); p.hist.push(+p.compra.toFixed(3)); if (p.hist.length > 40) p.hist.shift();
      for (const d in p.porto) p.porto[d] = anda(p.porto[d], 0.2);
    }
    for (const p of this.predios('armazem')) if (!p.obra) for (const k in p.auto) {
      if (!p.auto[k] || !this.liberado(k)) continue;
      const falta = p.auto[k] - (p.estoque[k] || 0) - this.aCaminho(p.lote, k);
      // guarda dois dias de folha antes de gastar em mercadoria
      const sobra = Math.floor((this.e.caixa - 2 * (this.folha() + this.manutencao())) / this.precoCompra(k)), q = Math.min(falta, this.espaco(p), sobra);
      if (falta >= 30 && q >= 10) this.encomenda(p.lote, k, q);
    }
  }
  fechaDia() {
    const e = this.e, f = this.folha(), m = this.manutencao();
    e.caixa -= f + m; e.hoje.folha += f; e.hoje.manut += m;
    if (e.caixa < 0) { const j = Math.round(-e.caixa * 0.02); e.caixa -= j; e.hoje.manut += j; }
    if (e.divida) { const j = Math.round(e.divida * JUROS); e.caixa -= j; e.hoje.manut += j; }
    if (e.caixa < LIMITE) { // sem crédito, ninguém trabalha de graça
      for (const p of this.predios()) p.gente = Math.min(p.gente, 1);
      e.caixa = LIMITE; this.avisa('Caixa no limite: a equipe foi reduzida. Pegue um empréstimo em Contas ou venda um prédio', 'ruim');
    }
    for (const p of this.predios('renda')) if (!p.obra) { const v = Math.round(OBRAS[p.tipo].renda * p.nivel * (0.5 + 0.5 * LOTES[p.lote].mov)); p.vendas += v; this.recebe(v, 'venda'); }
    this.bolsa.dia();
    e.dias.push(e.hoje); if (e.dias.length > 14) e.dias.shift();
    e.hoje = { venda: 0, exporta: 0, compra: 0, folha: 0, manut: 0, bolsa: 0 };
    for (const p of this.predios()) { p.ontem = p.vendas; p.vendas = 0; }
  }
  salva() { return JSON.stringify(this.e); }
}
export const reais = v => (v < 0 ? '−' : '') + 'R$ ' + Math.abs(Math.round(v)).toLocaleString('pt-BR');
// lê a gravação; qualquer coisa estranha vira jogo novo
export function le(txt) {
  try { const e = JSON.parse(txt); if (e?.v !== 2 || !Number.isFinite(e.caixa) || !Array.isArray(e.caminhoes) || !e.lotes || !e.bolsa || !Object.keys(e.lotes).every(l => LOTES[l])) return null; for (const c of e.caminhoes) if (c.em === 'rua') c.em = 'lote:' + c.base; return e; } catch { return null; }
}
// a cidade antiga tinha outras ruas: quem jogava recebe em dinheiro o que havia construído
export function herda(txt) {
  try { const e = JSON.parse(txt), v = e.caixa - e.divida + e.caminhoes.length * 26000 + e.navios.length * 160000 + Object.values(e.lotes).reduce((a, p) => a + 20000 + (p.tipo ? 35000 * p.nivel : 0), 0) + Object.values(e.bolsa.custo).reduce((a, b) => a + b, 0); return Number.isFinite(v) ? Math.max(0, Math.round(v) - 160000) : 0; } catch { return 0; }
}
