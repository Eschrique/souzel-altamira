// Concorrentes e bolsa: valor das empresas, cotação, dividendos, expansão e compra. Sem gráficos.
import { LOTES } from './malha.js';

export const ACOES = 10000; // papéis de cada empresa
export const CORRETAGEM = 0.005;
// Nomes de empresas reais numa economia inventada: valores, preços e notícias são simulados.
// nome, sigla, cor, valor em milhões, ramo na cidade e quantas lojas tem no começo; sem ramo só existe na bolsa
const L = {
  carrefour: ['Carrefour', 'CRFB', 0x1b4f9c, 9.6, 'mercado', 6], magalu: ['Magazine Luiza', 'MGLU', 0x1673c9, 7.4, 'magazine', 5], havan: ['Havan', 'HAVA', 0x1c4b8f, 6.8, 'magazine', 2],
  assai: ['Assaí Atacadista', 'ASAI', 0xc4561f, 6.2, 'mercado', 4], renner: ['Renner', 'LREN', 0xb3202a, 5.6, 'roupas', 5], raia: ['Drogasil', 'RADL', 0xb5252b, 5.2, 'farmacia', 6],
  mequi: ["McDonald's", 'MCDC', 0xa81e1a, 4.8, 'restaurante', 5], casasbahia: ['Casas Bahia', 'BHIA', 0x1f3f8f, 4.1, 'moveis', 4], leroy: ['Leroy Merlin', 'LRMN', 0x4c7f2a, 3.7, 'ferragens', 3],
  pao: ['Pão de Açúcar', 'PCAR', 0x1c6b43, 3.3, 'mercado', 4], smartfit: ['Smart Fit', 'SMFT', 0xc08a10, 2.9, 'academia', 4], boticario: ['O Boticário', 'BOTI', 0x1f5a45, 2.6, 'farmacia', 3],
  americanas: ['Americanas', 'AMER', 0xc01f2e, 2.2, 'magazine', 3], starbucks: ['Starbucks', 'SBUX', 0x17573f, 2.0, 'cafeteria', 4], riachuelo: ['Riachuelo', 'GUAR', 0x26282b, 1.8, 'roupas', 3],
  bk: ['Burger King', 'BKBR', 0xb5441d, 1.6, 'restaurante', 3], cinemark: ['Cinemark', 'CNMK', 0x8f1d2c, 1.4, 'cinema', 2], petz: ['Petz', 'PETZ', 0x20578f, 1.2, 'petshop', 3],
  paguemenos: ['Pague Menos', 'PGMN', 0x1f4fa0, 1.1, 'farmacia', 3], cobasi: ['Cobasi', 'COBA', 0x2f63a5, 0.9, 'petshop', 2], kalunga: ['Kalunga', 'KLGA', 0xb3271e, 0.8, 'livraria', 3],
  cacau: ['Cacau Show', 'CACA', 0x5a3423, 0.7, 'cafeteria', 4], habibs: ["Habib's", 'HABB', 0xb52a22, 0.55, 'restaurante', 3], leitura: ['Leitura', 'LEIT', 0x24508a, 0.4, 'livraria', 2],
  ibis: ['Ibis', 'IBIS', 0xa3262b, 2.4, 'hotel', 2],
  petrobras: ['Petrobras', 'PETR', 0x1f7a4a, 38], itau: ['Itaú Unibanco', 'ITUB', 0xc4661a, 34], vale: ['Vale', 'VALE', 0x0f7c78, 30], ambev: ['Ambev', 'ABEV', 0x24457f, 21],
  weg: ['WEG', 'WEGE', 0x1d5fa5, 18], bb: ['Banco do Brasil', 'BBAS', 0xb8971a, 16], embraer: ['Embraer', 'EMBR', 0x2b3f63, 11], gerdau: ['Gerdau', 'GGBR', 0x2a4f8c, 8.4], natura: ['Natura', 'NATU', 0xb8652a, 4.4], localiza: ['Localiza', 'RENT', 0x1f7a3c, 7.1],
};
export const EMPRESAS = Object.fromEntries(Object.entries(L).map(([k, [nome, sigla, cor, v, ramo = null, lojas = 0]]) => [k, { nome, sigla, cor, valor: v * 1e6, ramo, lojas, cresce: 0.0051 * v ** -0.36, vol: 0.0158 * v ** -0.372 }]));
export const EIDS = Object.keys(EMPRESAS);
export const RIVAIS = EIDS.filter(k => EMPRESAS[k].ramo);
const LUCRO = 0.012, DIVIDENDO = 0.4, LIVRES = 80; // terrenos que os concorrentes nunca ocupam
const NOTICIAS = [
  ['sobe com o setor em alta', 1], ['fecha entre as maiores altas do pregão', 1], ['vende acima da média na semana', 1], ['atrai novos investidores', 1],
  ['recua com o setor em baixa', -1], ['cai com realização de lucros', -1], ['vende abaixo da média na semana', -1], ['fecha entre as maiores baixas do pregão', -1],
];
// lojas do começo: espalhadas, sempre nas mesmas quadras, deixando livres os lotes perto da casa do jogador
function sedes() {
  let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, l = LOTES.filter(l => Math.hypot(l.x - 80, l.z + 170) > 70), saida = {};
  for (const k of RIVAIS) { const m = {}; for (let i = 0; i < EMPRESAS[k].lojas; i++) { const [q] = l.splice(Math.floor(r() * l.length), 1); m[q.id] = { tipo: i === 4 ? 'armazem' : EMPRESAS[k].ramo, nivel: EMPRESAS[k].valor > 5e6 ? 2 : 1 }; } saida[k] = m; }
  return saida;
}

export const novaBolsa = (S = sedes()) => ({
  noticias: [], custo: Object.fromEntries(EIDS.map(k => [k, 0])),
  emp: Object.fromEntries(EIDS.map(k => { const E = EMPRESAS[k], p = E.valor / ACOES; return [k, { valor: E.valor, preco: p, abre: p, hist: [p], acoes: 0, dono: false, lotes: S[k] || {} }]; })),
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
    for (const [l, p] of Object.entries(c.lotes)) this.j.recebePredio(+l, p.tipo, p.nivel, k);
    c.lotes = {}; this.j.vizinhanca();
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
      let briga = 0; for (const l in c.lotes) briga += this.j.predios().filter(p => p.gente && p.tipo === E.ramo && Math.hypot(LOTES[p.lote].x - LOTES[l].x, LOTES[p.lote].z - LOTES[l].z) < 130).length;
      c.valor *= 1 + E.cresce * 3e6 / (3e6 + c.valor) - briga * 0.002 + (r() - 0.5) * E.vol;
      renda += c.valor * LUCRO * (c.dono ? 1 : DIVIDENDO * c.acoes / ACOES); c.abre = c.preco;
    }
    if (renda) { this.j.e.caixa += renda; this.j.e.hoje.bolsa -= renda; }
    if (abertas.length && r() < 0.6) {
      const k = abertas[Math.floor(r() * abertas.length)], [t, s] = NOTICIAS[Math.floor(r() * NOTICIAS.length)], f = 1 + s * (0.04 + r() * 0.09);
      this.e.emp[k].valor *= f; this.e.emp[k].preco *= 1 + (f - 1) * 0.6; this.e.noticias.unshift({ dia: this.j.dia, k, t, s }); this.e.noticias.length = Math.min(this.e.noticias.length, 6);
    }
    // no máximo um concorrente por dia abre ou amplia loja
    const livres = LOTES.filter(l => !this.j.e.lotes[l.id] && !this.donoDe(l.id)), rivais = RIVAIS.filter(k => !this.e.emp[k].dono);
    if (!rivais.length || r() > 0.45) return;
    const k = rivais[Math.floor(r() * rivais.length)], c = this.e.emp[k], n = Object.keys(c.lotes).length;
    if (n < 12 && livres.length > LIVRES && c.valor > n * 200000) { const l = livres[Math.floor(r() * livres.length)]; c.lotes[l.id] = { tipo: EMPRESAS[k].ramo, nivel: 1 }; this.j.avisa(`${EMPRESAS[k].nome} abriu mais uma loja na cidade`); this.j.vizinhanca(); }
    else if (n) { const p = Object.values(c.lotes)[Math.floor(r() * n)]; if (c.valor > p.nivel * 900000) p.nivel = Math.min(3, p.nivel + 1); }
  }
  ranking() { // concorrentes da cidade e o jogador, por patrimônio
    const l = RIVAIS.filter(k => !this.e.emp[k].dono).map(k => ({ k, nome: EMPRESAS[k].nome, v: this.e.emp[k].valor, predios: Object.keys(this.e.emp[k].lotes).length }));
    l.push({ k: null, nome: this.j.e.nome, v: this.j.patrimonio(), predios: this.j.predios().length });
    return l.sort((a, b) => b.v - a.v);
  }
}
