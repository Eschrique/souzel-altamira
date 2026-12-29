// Concorrentes e bolsa: valor das empresas, cotação, dividendos, expansão e compra. Sem gráficos.
import { LOTES } from './malha.js';

export const ACOES = 10000; // papéis de cada empresa
export const CORRETAGEM = 0.005;
// com `sede` disputam terreno e fregueses na cidade; as outras só existem na bolsa
export const EMPRESAS = {
  atlas: { nome: 'Atlas Atacado', sigla: 'ATLS', cor: 0x1f4e79, valor: 3400000, cresce: 0.0033, vol: 0.010, sede: [30, 45, 62, 77] },
  maresia: { nome: 'Mercados Maresia', sigla: 'MARE', cor: 0x2c6b5a, valor: 2100000, cresce: 0.0044, vol: 0.013, sede: [33, 58, 70] },
  farol: { nome: 'Farol Comercial', sigla: 'FARO', cor: 0xb07a1c, valor: 1200000, cresce: 0.0055, vol: 0.016, sede: [12, 49] },
  norte: { nome: 'Norte Cargas', sigla: 'NORT', cor: 0x4a4f55, valor: 640000, cresce: 0.0066, vol: 0.020, sede: [3, 24] },
  quitanda: { nome: 'Quitanda Real', sigla: 'QTRL', cor: 0x6b3f6e, valor: 260000, cresce: 0.0083, vol: 0.026, sede: [66] },
  litoral: { nome: 'Banco do Litoral', sigla: 'BLIT', cor: 0x33415c, valor: 5200000, cresce: 0.0022, vol: 0.006, sede: null },
  estaleiro: { nome: 'Estaleiro Pontal', sigla: 'ESTP', cor: 0x7a4a2b, valor: 1700000, cresce: 0.0039, vol: 0.022, sede: null },
  serrana: { nome: 'Energia Serrana', sigla: 'ESER', cor: 0x5a6b2c, valor: 2800000, cresce: 0.0028, vol: 0.009, sede: null },
};
export const EIDS = Object.keys(EMPRESAS);
const LUCRO = 0.012, DIVIDENDO = 0.4;
const NOTICIAS = [
  ['fecha contrato grande', 1], ['tem trimestre acima do esperado', 1], ['corta custos e agrada investidores', 1], ['anuncia rota nova', 1],
  ['perde um cliente importante', -1], ['enfrenta greve de funcionários', -1], ['é multada pela prefeitura', -1], ['adia plano de expansão', -1],
];

export const novaBolsa = () => ({
  noticias: [], custo: Object.fromEntries(EIDS.map(k => [k, 0])),
  emp: Object.fromEntries(EIDS.map(k => { const E = EMPRESAS[k], p = E.valor / ACOES; return [k, { valor: E.valor, preco: p, abre: p, hist: [p], acoes: 0, dono: false, lotes: Object.fromEntries((E.sede || []).map((l, i) => [l, { tipo: i % 2 ? 'armazem' : 'loja', nivel: E.valor > 1e6 ? 2 : 1 }])) }]; })),
});

export class Bolsa {
  constructor(jogo) { this.j = jogo; }
  get e() { return this.j.e.bolsa; }
  donoDe(lote) { return EIDS.find(k => this.e.emp[k].lotes[lote]) || null; }
  carteira() { return EIDS.reduce((a, k) => a + this.e.emp[k].acoes * this.e.emp[k].preco, 0); }
  aplicado() { return EIDS.reduce((a, k) => a + this.e.custo[k], 0); }
  // ordem grande mexe no preço: paga-se a média entre o antes e o depois
  cotaCompra(k, q) { const p = this.e.emp[k].preco; return p * q * (1 + q / ACOES / 2) * (1 + CORRETAGEM); }
  cotaVenda(k, q) { const p = this.e.emp[k].preco, d = 1 + q / ACOES; return p * q * (1 + 1 / d) / 2 * (1 - CORRETAGEM); }
  // comprar tudo: o que falta, com prêmio menor para quem já é sócio majoritário
  custoTotal(k) { const c = this.e.emp[k], f = ACOES - c.acoes; return Math.round(f * c.preco * (c.acoes > ACOES / 2 ? 1.08 : 1.3)); }

  compra(k, q) {
    const c = this.e.emp[k];
    if (c.dono) return 'Essa empresa já é sua';
    if (!(q > 0) || !Number.isInteger(q)) return 'Escolha a quantidade';
    if (c.acoes + q >= ACOES) return 'Para ter todas as ações, compre a empresa';
    const v = this.cotaCompra(k, q);
    if (!this.j.gasta(v, 'bolsa')) return 'Falta dinheiro para essas ações';
    this.e.custo[k] += v; c.acoes += q; c.preco *= 1 + q / ACOES;
  }
  vende(k, q) {
    const c = this.e.emp[k];
    if (c.dono || !(q > 0) || !Number.isInteger(q) || q > c.acoes) return 'Você não tem essa quantidade de ações';
    const v = this.cotaVenda(k, q);
    this.j.e.caixa += v; this.j.e.hoje.bolsa -= v; this.e.custo[k] *= 1 - q / c.acoes; c.acoes -= q; c.preco /= 1 + q / ACOES;
  }
  compraEmpresa(k) {
    const c = this.e.emp[k];
    if (c.dono) return 'Essa empresa já é sua';
    if (!this.j.gasta(this.custoTotal(k), 'bolsa')) return `Falta dinheiro: custa ${Math.round(this.custoTotal(k)).toLocaleString('pt-BR')}`;
    c.dono = true; c.acoes = ACOES; this.e.custo[k] = 0;
    // os prédios passam para o jogador, prontos e com um funcionário
    for (const [l, p] of Object.entries(c.lotes)) this.j.recebePredio(+l, p.tipo, p.nivel);
    c.lotes = {};
    this.j.avisa(`${EMPRESAS[k].nome} agora é sua`, 'bom');
  }

  hora() {
    const r = this.j.rnd;
    for (const k of EIDS) { const c = this.e.emp[k]; if (c.dono) continue; c.preco *= 1 + (c.valor / ACOES / c.preco - 1) * 0.03 + (r() + r() + r() - 1.5) * EMPRESAS[k].vol; c.preco = Math.max(1, c.preco); c.hist.push(+c.preco.toFixed(2)); if (c.hist.length > 120) c.hist.shift(); }
  }
  dia() {
    const r = this.j.rnd, abertas = EIDS.filter(k => !this.e.emp[k].dono);
    let renda = 0;
    for (const k of EIDS) {
      const c = this.e.emp[k], E = EMPRESAS[k];
      // lojas do jogador na mesma quadra tiram crescimento do concorrente
      let briga = 0; for (const l in c.lotes) briga += this.j.predios('loja').filter(p => p.gente && LOTES[p.lote].c === LOTES[l].c && LOTES[p.lote].r === LOTES[l].r).length;
      c.valor *= 1 + E.cresce * 3e6 / (3e6 + c.valor) - briga * 0.002 + (r() - 0.5) * E.vol;
      renda += c.valor * LUCRO * (c.dono ? 1 : DIVIDENDO * c.acoes / ACOES); c.abre = c.preco;
    }
    if (renda) { this.j.e.caixa += renda; this.j.e.hoje.bolsa -= renda; }
    if (abertas.length && r() < 0.6) {
      const k = abertas[Math.floor(r() * abertas.length)], [t, s] = NOTICIAS[Math.floor(r() * NOTICIAS.length)], f = 1 + s * (0.04 + r() * 0.09);
      this.e.emp[k].valor *= f; this.e.emp[k].preco *= 1 + (f - 1) * 0.6; this.e.noticias.unshift({ dia: this.j.dia, k, t, s }); this.e.noticias.length = Math.min(this.e.noticias.length, 6);
    }
    // concorrente abre prédio novo, mas nunca toma os últimos 24 terrenos
    const livres = LOTES.filter(l => !this.j.e.lotes[l.id] && !this.donoDe(l.id));
    for (const k of abertas) {
      const c = this.e.emp[k], n = Object.keys(c.lotes).length;
      if (!EMPRESAS[k].sede || r() > 0.12) continue;
      if (n < 9 && livres.length > 24 && c.valor > n * 260000) { const l = livres.splice(Math.floor(r() * livres.length), 1)[0]; c.lotes[l.id] = { tipo: n % 3 === 2 ? 'armazem' : 'loja', nivel: 1 }; this.j.avisa(`${EMPRESAS[k].nome} abriu ${n % 3 === 2 ? 'um armazém' : 'uma loja'} na cidade`); }
      else if (n) { const p = Object.values(c.lotes)[Math.floor(r() * n)]; if (c.valor > p.nivel * 900000) p.nivel = Math.min(3, p.nivel + 1); }
    }
  }
  ranking() { // concorrentes da cidade e o jogador, por patrimônio
    const l = EIDS.filter(k => EMPRESAS[k].sede && !this.e.emp[k].dono).map(k => ({ k, nome: EMPRESAS[k].nome, v: this.e.emp[k].valor, predios: Object.keys(this.e.emp[k].lotes).length }));
    l.push({ k: null, nome: 'Sua empresa', v: this.j.patrimonio(), predios: this.j.predios().length });
    return l.sort((a, b) => b.v - a.v);
  }
}
