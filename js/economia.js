// Regras do jogo: dinheiro, estoque, gente, caminhões, navios. Sem gráficos: roda também no teste em Node.
import { LOTES, Malha, parada, BERCOS } from './malha.js';
import { Bolsa, novaBolsa, EIDS } from './bolsa.js';

export const DIA = 240; // segundos de um dia na velocidade 1
export const LIMITE = -20000; // cheque especial
export const PARCELA = 50000, JUROS = 0.01; // empréstimo: valor de cada operação e juros por dia
export const PRODUTOS = {
  arroz: { nome: 'Arroz', custo: 40, giro: 15, nivel: 1, cor: '#c9b98a' },
  cafe: { nome: 'Café', custo: 70, giro: 12, nivel: 1, cor: '#6f4326' },
  tecido: { nome: 'Tecidos', custo: 130, giro: 8, nivel: 2, cor: '#3f6fa3' },
  ferramenta: { nome: 'Ferramentas', custo: 240, giro: 5.4, nivel: 3, cor: '#a8462e' },
  movel: { nome: 'Móveis', custo: 420, giro: 3.6, nivel: 4, cor: '#8a6a45' },
  eletronico: { nome: 'Eletrônicos', custo: 900, giro: 2.2, nivel: 5, cor: '#4b5a63' },
};
export const IDS = Object.keys(PRODUTOS);
export const OBRAS = {
  armazem: { nome: 'Armazém', sigla: 'ARM', custo: 38000, dono: 'estoquista', cargo: 'Estoquistas', salario: 180, manut: 160, texto: 'Guarda a mercadoria comprada e serve de base para até 2 caminhões por nível' },
  loja: { nome: 'Loja', sigla: 'LOJ', custo: 32000, dono: 'vendedor', cargo: 'Vendedores', salario: 220, manut: 140, texto: 'Vende ao público das 7h às 22h, abastecida pelos seus caminhões' },
};
export const CAMINHAO = { custo: 26000, carga: 120, salario: 260 };
export const NAVIO = { custo: 160000, carga: 480, manut: 900, nivel: 3 };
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
const MARGEM = 1.6;
export const capacidade = p => (p.tipo === 'armazem' ? 500 : 90) * p.nivel; // armazém: total; loja: por produto
export const maxGente = p => 3 * p.nivel;
export const custoAmpliar = p => Math.round(OBRAS[p.tipo].custo * (0.7 + 0.5 * p.nivel) / 1000) * 1000;
const soma = o => Object.values(o).reduce((a, b) => a + b, 0);

export const OBJETIVOS = [
  { t: 'Construa um armazém', d: 'Toque em um terreno à venda, compre e escolha Armazém. Perto do cais é mais barato.', ok: j => j.predios('armazem').length > 0, p: 4000 },
  { t: 'Compre um caminhão e contrate motorista', d: 'Abra Frota.', ok: j => j.e.caminhoes.some(c => c.motorista), p: 3000 },
  { t: 'Encomende 60 caixas', d: 'Abra Mercado, escolha a quantidade e compre. Seu caminhão busca no distribuidor.', ok: j => j.e.total.comprado >= 60, p: 2000 },
  { t: 'Construa uma loja', d: 'Terrenos mais ao norte têm mais movimento.', ok: j => j.predios('loja').length > 0, p: 4000 },
  { t: 'Contrate um vendedor', d: 'Toque na loja. Sem vendedor ela não vende.', ok: j => j.predios('loja').some(p => p.gente > 0), p: 2000 },
  { t: 'Venda 200 caixas', d: 'Mantenha o armazém abastecido. A recompra automática fica no painel do armazém.', ok: j => j.e.total.vendido >= 200, p: 8000 },
  { t: 'Tenha 3 caminhões com motorista', d: 'Cada armazém abriga 2 por nível.', ok: j => j.e.caminhoes.filter(c => c.motorista).length >= 3, p: 10000 },
  { t: 'Abra a segunda loja', d: 'Lojas em quadras diferentes aproveitam melhor o movimento.', ok: j => j.predios('loja').length > 1, p: 12000 },
  { t: 'Compre um navio e exporte uma carga', d: 'Abra Porto. Libera no nível Distribuidora.', ok: j => j.e.total.viagens > 0, p: 40000 },
  { t: 'Compre 100 ações', d: 'Toque no prédio da corretora, no centro, ou abra Bolsa.', ok: j => EIDS.some(k => j.e.bolsa.emp[k].acoes >= 100), p: 20000 },
  { t: 'Passe dois concorrentes', d: 'Veja a posição em Ranking.', ok: j => j.bolsa.ranking().findIndex(r => !r.k) <= j.bolsa.ranking().length - 3, p: 60000 },
  { t: 'Compre um concorrente', d: 'Na Bolsa ou no Ranking. Os prédios dele passam para você.', ok: j => EIDS.some(k => j.e.bolsa.emp[k].dono), p: 150000 },
  { t: 'Chegue ao nível Império', d: 'Fature R$ 6 milhões somando todas as vendas.', ok: j => j.nivel >= 6, p: 0 },
];

export class Jogo {
  constructor(salvo, rnd = Math.random) {
    this.rnd = rnd; this.eventos = [];
    this.malha = new Malha(rnd);
    this.e = salvo || {
      v: 1, tempo: DIA * 7 / 24, caixa: 160000, faturado: 0, divida: 0, lotes: {}, caminhoes: [], navios: [], pedidos: [], seq: 1, objetivo: 0,
      precos: Object.fromEntries(IDS.map(k => [k, { compra: 1, hist: [1], porto: Object.fromEntries(Object.keys(PORTOS).map(p => [p, 1])) }])),
      hoje: { venda: 0, exporta: 0, compra: 0, folha: 0, manut: 0, bolsa: 0 }, dias: [], total: { comprado: 0, vendido: 0, viagens: 0 }, bolsa: novaBolsa(),
    };
    this.bolsa = new Bolsa(this);
    for (const c of this.e.caminhoes) this.poeNaRua(c); // retoma a etapa em curso do início
    this.malha.enche(110);
  }

  // consultas
  get dia() { return Math.floor(this.e.tempo / DIA) + 1; }
  get hora() { return this.e.tempo % DIA / DIA * 24; }
  get nivel() { let n = 1; while (n < 6 && this.e.faturado >= NIVEIS[n].meta) n++; return n; }
  predios(t) { return Object.values(this.e.lotes).filter(p => p.tipo && (!t || p.tipo === t)); }
  codigo(p) { return OBRAS[p.tipo].sigla + ' ' + String(p.num).padStart(2, '0'); }
  precoCompra(k) { return Math.round(PRODUTOS[k].custo * this.e.precos[k].compra); }
  precoVenda(k, p) { return Math.round(PRODUTOS[k].custo * MARGEM * PRECOS[p.preco].f); }
  precoPorto(k, d) { return Math.round(PRODUTOS[k].custo * PORTOS[d].fator * this.e.precos[k].porto[d]); }
  liberado(k) { return PRODUTOS[k].nivel <= this.nivel; }
  // caixas compradas ou em trânsito para o prédio
  aCaminho(lote, k) {
    let n = 0;
    for (const o of this.e.pedidos) if (o.lote === lote && (!k || o.prod === k)) n += o.falta;
    for (const c of this.e.caminhoes) if (c.job && c.job.para === 'lote:' + lote) n += k ? c.job.carga[k] || 0 : soma(c.job.carga);
    return n;
  }
  espaco(p) { return capacidade(p) - soma(p.estoque) - this.aCaminho(p.lote); }
  vagasCaminhao() { return this.predios('armazem').filter(p => !p.obra).reduce((a, p) => a + 2 * p.nivel, 0); }
  folha() { return this.predios().reduce((a, p) => a + p.gente * OBRAS[p.tipo].salario, 0) + this.e.caminhoes.filter(c => c.motorista).length * CAMINHAO.salario; }
  manutencao() { return this.predios().reduce((a, p) => a + OBRAS[p.tipo].manut * p.nivel, 0) + this.e.navios.length * NAVIO.manut; }

  patrimonio() {
    const e = this.e; let v = e.caixa + e.caminhoes.length * CAMINHAO.custo * 0.6 + e.navios.length * NAVIO.custo * 0.6 + this.bolsa.carteira() - e.divida;
    for (const k of EIDS) if (e.bolsa.emp[k].dono) v += e.bolsa.emp[k].valor - e.bolsa.emp[k].acoes * e.bolsa.emp[k].preco;
    for (const p of Object.values(e.lotes)) { v += LOTES[p.lote].preco; if (p.tipo) { v += OBRAS[p.tipo].custo * p.nivel; for (const k in p.estoque) v += p.estoque[k] * PRODUTOS[k].custo; } }
    return v;
  }
  avisa(texto, tipo = 'info') { this.eventos.push({ texto, tipo }); }
  gasta(v, conta) { if (this.e.caixa < v) return false; this.e.caixa -= v; if (conta) this.e.hoje[conta] += v; return true; }
  recebe(v, conta) { const n = this.nivel; this.e.caixa += v; this.e.faturado += v; this.e.hoje[conta] += v; if (this.nivel > n) this.avisa(`Nível ${this.nivel}: ${NIVEIS[this.nivel - 1].nome}`, 'bom'); }

  // ações: devolvem o motivo da recusa, ou nada se deu certo
  compraLote(id) {
    if (this.e.lotes[id]) return 'Esse terreno já é seu';
    if (this.bolsa.donoDe(id)) return 'Esse terreno é de um concorrente';
    if (!this.gasta(LOTES[id].preco)) return 'Falta dinheiro para o terreno';
    this.e.lotes[id] = { lote: id, tipo: null };
  }
  constroi(id, tipo) {
    const p = this.e.lotes[id];
    if (!p || p.tipo) return 'Terreno indisponível';
    if (!this.gasta(OBRAS[tipo].custo)) return 'Falta dinheiro para a obra';
    Object.assign(p, { tipo, num: this.e.seq++, nivel: 1, gente: 0, estoque: {}, obra: DIA * 0.06, obraT: DIA * 0.06 });
    if (tipo === 'loja') Object.assign(p, { preco: 'normal', frac: {}, vendas: 0 }); else p.auto = {};
  }
  // o banco empresta até 40% do patrimônio
  credito() { return Math.max(0, Math.floor((this.patrimonio() * 0.4 - this.e.divida) / PARCELA)) * PARCELA; }
  pegaEmprestimo() { if (this.credito() < PARCELA) return 'O banco não empresta mais: aumente o patrimônio'; this.e.divida += PARCELA; this.e.caixa += PARCELA; }
  pagaEmprestimo() { const v = Math.min(PARCELA, this.e.divida); if (!v) return 'Você não deve nada'; if (this.e.caixa < v) return 'Falta dinheiro para pagar'; this.e.caixa -= v; this.e.divida -= v; }
  recebePredio(id, tipo, nivel) { // vem junto com a empresa comprada
    this.e.lotes[id] = { lote: id, tipo, num: this.e.seq++, nivel, gente: 1, estoque: {}, obra: 0, obraT: 1, ...(tipo === 'loja' ? { preco: 'normal', frac: {}, vendas: 0 } : { auto: {} }) };
  }
  amplia(id) {
    const p = this.e.lotes[id];
    if (p.nivel >= 3) return 'Já está no tamanho máximo';
    if (this.nivel < p.nivel + 1) return `Libera no nível ${NIVEIS[p.nivel].nome}`;
    if (!this.gasta(custoAmpliar(p))) return 'Falta dinheiro para ampliar';
    p.nivel++; p.obra = p.obraT = DIA * 0.08;
  }
  vendePredio(id) {
    const p = this.e.lotes[id];
    if (p.tipo) {
      const l = 'lote:' + id;
      if (this.e.pedidos.some(o => o.lote === id) || this.e.caminhoes.some(c => c.job && (c.job.de === l || c.job.para === l))) return 'Há caminhão a serviço deste prédio';
      if (p.tipo === 'armazem' && this.e.caminhoes.length > this.vagasCaminhao() - (p.obra ? 0 : 2 * p.nivel)) return 'Seus caminhões precisam deste armazém';
    }
    this.e.caixa += Math.round((LOTES[id].preco + (p.tipo ? OBRAS[p.tipo].custo * p.nivel : 0)) * 0.6 + (p.tipo ? Object.entries(p.estoque).reduce((a, [k, q]) => a + q * PRODUTOS[k].custo * 0.7, 0) : 0));
    delete this.e.lotes[id];
  }
  contrata(id, d) {
    const p = this.e.lotes[id];
    if (d > 0 && p.gente >= maxGente(p)) return 'Equipe completa para este tamanho';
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
    const cheio = CAMINHAO.carga, arms = this.predios('armazem').filter(p => !p.obra);
    // 1. navio esperando carga
    for (const n of this.e.navios) if (n.fase === 'carga') {
      const falta = NAVIO.carga - n.carga - n.vindo, a = arms.filter(p => p.estoque[n.prod] > 0).sort((x, y) => y.estoque[n.prod] - x.estoque[n.prod])[0];
      if (falta > 0 && a) { const q = Math.min(cheio, falta, a.estoque[n.prod]); a.estoque[n.prod] -= q; n.vindo += q; return { de: 'lote:' + a.lote, para: 'porto:' + n.berco, carga: { [n.prod]: q } }; }
    }
    // 2. loja com prateleira abaixo de 60%, a mais vazia primeiro
    const lojas = this.predios('loja').filter(p => !p.obra).map(p => {
      const falta = {}; let f = 0;
      for (const k of IDS) if (this.liberado(k)) { const tem = (p.estoque[k] || 0) + this.aCaminho(p.lote, k), cap = capacidade(p); if (tem < cap * 0.6) { falta[k] = cap - tem; f += falta[k]; } }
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
    // 3. compras para buscar, juntando pedidos do mesmo armazém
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
      if (p.tipo === 'loja' && p.gente && h >= 7 && h < 22) {
        const quadra = l => LOTES[l].c === LOTES[p.lote].c && LOTES[l].r === LOTES[p.lote].r;
        const vizinhas = this.predios('loja').filter(o => o !== p && quadra(o.lote)).length + EIDS.reduce((a, k) => a + Object.entries(e.bolsa.emp[k].lotes).filter(([l, q]) => q.tipo === 'loja' && quadra(l)).length, 0);
        const ritmo = LOTES[p.lote].mov * (0.55 + 0.25 * p.gente) * (0.7 + 0.6 * Math.exp(-(((h - 12) / 2.2) ** 2)) + 0.7 * Math.exp(-(((h - 18) / 2) ** 2))) / (1 + 0.35 * vizinhas) * PRECOS[p.preco].f ** -2.6;
        for (const k of IDS) if (p.estoque[k] > 0 && this.liberado(k)) {
          p.frac[k] = (p.frac[k] || 0) + PRODUTOS[k].giro * ritmo * dt * 24 / DIA;
          const q = Math.min(p.estoque[k], Math.floor(p.frac[k]));
          if (q > 0) { p.frac[k] -= q; p.estoque[k] -= q; e.total.vendido += q; const v = q * this.precoVenda(k, p); p.vendas += v; this.recebe(v, 'venda'); }
        }
      }
    }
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
    this.bolsa.dia();
    e.dias.push(e.hoje); if (e.dias.length > 14) e.dias.shift();
    e.hoje = { venda: 0, exporta: 0, compra: 0, folha: 0, manut: 0, bolsa: 0 };
    for (const p of this.predios('loja')) p.vendas = 0;
  }
  salva() { return JSON.stringify(this.e); }
}
export const reais = v => (v < 0 ? '−' : '') + 'R$ ' + Math.abs(Math.round(v)).toLocaleString('pt-BR');
// lê a gravação; qualquer coisa estranha vira jogo novo
export function le(txt) {
  try { const e = JSON.parse(txt); if (e?.v !== 1 || !Number.isFinite(e.caixa) || !Array.isArray(e.caminhoes) || !e.lotes || !e.bolsa) return null; for (const c of e.caminhoes) if (c.em === 'rua') c.em = 'lote:' + c.base; return e; } catch { return null; }
}
