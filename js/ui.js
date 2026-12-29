// Interface: barra, painéis, avisos e etiquetas dos prédios
import { PRODUTOS, IDS, OBRAS, CAMINHAO, NAVIO, PORTOS, NIVEIS, PRECOS, PARCELA, OBJETIVOS, capacidade, maxGente, custoAmpliar, reais } from './economia.js';
import { EMPRESAS, EIDS, ACOES } from './bolsa.js';
import { LOTES } from './malha.js';

const $ = id => document.getElementById(id), num = v => Math.round(v).toLocaleString('pt-BR'), soma = o => Object.values(o).reduce((a, b) => a + b, 0);
const cota = v => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), hex = c => '#' + c.toString(16).padStart(6, '0');
const varia = (a, b) => { const p = (a / b - 1) * 100; return `<span class="${p < 0 ? 'ruim' : 'bom'}">${p < 0 ? '−' : '+'}${Math.abs(p).toFixed(1).replace('.', ',')}%</span>`; };
// linha do preço nas últimas horas; o valor de cada hora aparece ao passar o dedo
function grafico(h) {
  const W = 328, H = 128, a = Math.min(...h), b = Math.max(...h), f = b - a || 1, x = i => 4 + i / Math.max(1, h.length - 1) * 256, y = v => 12 + (1 - (v - a) / f) * 100, u = h.length - 1;
  return `<div class="graf" data-h="${h.join(' ')}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Preço nas últimas ${h.length} horas: mínimo ${cota(a)}, máximo ${cota(b)}, agora ${cota(h[u])}"><path d="M4 12H260M4 112H260" stroke="rgba(26,28,27,.12)"/><text x="268" y="16">${cota(b)}</text><text x="268" y="116">${b > a ? cota(a) : ''}</text><path d="M${h.map((v, i) => x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('L')}" stroke="#9c331b" stroke-width="2"/><path class="mira" stroke="#50544f"/><circle cx="${x(u)}" cy="${y(h[u])}" r="4" fill="#9c331b" stroke="#f6f6f4" stroke-width="2"/></svg></div>`;
}
const X = '<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
const cab = (t, cod = '') => `<div class="cab">${cod ? `<span class="cod">${cod}</span>` : ''}<h2>${t}</h2><button class="fecha" data-a="fecha" aria-label="Fechar painel">${X}</button></div>`;
const btn = (a, t, c = '', d = '') => `<button class="b ${c}" data-a="${a}" ${d}>${t}</button>`;
const passo = (menos, valor, mais, nome) => `<div class="passo"><button data-a="${menos}" aria-label="Diminuir ${nome}">−</button><span>${valor}</span><button data-a="${mais}" aria-label="Aumentar ${nome}">+</button></div>`;
const produto = k => `<i class="cor" style="background:${PRODUTOS[k].cor}"></i>${PRODUTOS[k].nome}`;

export class UI {
  constructor(jogo, fn) {
    this.j = jogo; this.fn = fn; this.lote = null; this.aba = null; this.q = 120; this.arm = null; this.emp = 'quitanda'; this.qa = 100; this.exp = { prod: 'arroz', dest: 'santos' }; this.html = ''; this.vel = 1; this.tags = {};
    document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => this.velocidade(+b.dataset.v));
    document.querySelectorAll('[data-aba]').forEach(b => b.onclick = () => this.abre(this.aba === b.dataset.aba ? null : b.dataset.aba));
    $('objetivo').onclick = () => $('objetivo').setAttribute('aria-expanded', $('objetivo').getAttribute('aria-expanded') !== 'true');
    $('corpo').onclick = e => { const b = e.target.closest('[data-a]'); if (b) this.acao(b.dataset.a); };
    $('corpo').onchange = e => { const [k, c] = e.target.dataset.s.split('.'); if (c) this[k][c] = e.target.value; else this[k] = e.target.value; this.pinta(true); };
    $('corpo').onpointermove = e => {
      const g = e.target.closest('.graf'), v = g?.dataset.h.split(' ').map(Number); if (!g) return;
      const r = g.getBoundingClientRect(), i = Math.round(Math.min(1, Math.max(0, ((e.clientX - r.left) / r.width * 328 - 4) / 256)) * (v.length - 1)), x = 4 + i / Math.max(1, v.length - 1) * 256;
      g.querySelector('.mira').setAttribute('d', `M${x} 12V112`); const d = g.querySelector('.dica') || g.appendChild(document.createElement('div')); d.className = 'dica'; d.textContent = `${cota(v[i])}, ${v.length - 1 - i ? `há ${v.length - 1 - i} h` : 'agora'}`; d.style.left = `${Math.min(r.width - 70, Math.max(70, x / 328 * r.width))}px`; this.segura = true;
    };
    $('corpo').onpointerleave = () => { this.segura = false; document.querySelectorAll('.dica').forEach(d => d.remove()); };
    // não troca o painel no meio de um toque, senão o clique se perde
    $('painel').addEventListener('pointerdown', () => this.segura = true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => this.segura = false));
    if (innerWidth < 760) $('objetivo').setAttribute('aria-expanded', 'false');
    this.velocidade(1);
  }
  velocidade(v) { this.vel = v; document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v)); }
  abre(aba, lote = null) {
    this.aba = aba; this.lote = lote; this.confirma = null;
    document.querySelectorAll('[data-aba]').forEach(b => b.setAttribute('aria-pressed', b.dataset.aba === aba));
    this.fn.seleciona(lote); this.pinta(true);
  }
  aviso(texto, tipo = 'info') { const d = document.createElement('div'); d.className = tipo; d.textContent = texto; $('avisos').append(d); while ($('avisos').children.length > 3) $('avisos').firstChild.remove(); setTimeout(() => d.remove(), 4500); }

  acao(a) {
    const [c, x, y] = a.split(':'), j = this.j, l = this.lote; let r;
    if (c === 'fecha') return this.abre(null);
    if (c === 'comprar') r = j.compraLote(l);
    else if (c === 'obra') r = j.constroi(l, x);
    else if (c === 'ampliar') r = j.amplia(l);
    else if (c === 'gente') r = j.contrata(l, +x);
    else if (c === 'preco') j.e.lotes[l].preco = x;
    else if (c === 'auto') { const p = j.e.lotes[l]; p.auto[x] = Math.min(capacidade(p), Math.max(0, (p.auto[x] || 0) + +y)); }
    else if (c === 'q') this.q = +x;
    else if (c === 'encomendar') { const ar = this.armazem(); r = ar ? j.encomenda(ar.lote, x, this.q) : 'Construa um armazém primeiro'; if (!r) this.aviso(`${this.q} caixas de ${PRODUTOS[x].nome.toLowerCase()} encomendadas`); }
    else if (c === 'caminhao') r = j.compraCaminhao();
    else if (c === 'motorista') j.motorista(+x, y === '1');
    else if (c === 'vcam') r = j.vendeCaminhao(+x);
    else if (c === 'navio') r = j.compraNavio();
    else if (c === 'exportar') r = j.exporta(+x, this.exp.prod, this.exp.dest);
    else if (c === 'zarpar') r = j.zarpa(+x);
    else if (c === 'emp') { this.emp = x; this.lote = null; this.confirma = null; if (this.aba !== 'bolsa') return this.abre('bolsa'); $('painel').scrollTop = 0; }
    else if (c === 'qa') this.qa = +x;
    else if (c === 'acao+') r = j.bolsa.compra(this.emp, this.qa);
    else if (c === 'acao-') r = j.bolsa.vende(this.emp, Math.min(this.qa, j.e.bolsa.emp[this.emp].acoes));
    else if (c === 'pegar') r = j.pegaEmprestimo();
    else if (c === 'pagar') r = j.pagaEmprestimo();
    else if (c === 'controle') { if (this.confirma !== c) { this.confirma = c; return this.pinta(true); } r = j.bolsa.compraEmpresa(this.emp); }
    else if (c === 'qualidade') return this.fn.qualidade(x);
    else if (c === 'vender' || c === 'novo') {
      if (this.confirma !== c) { this.confirma = c; return this.pinta(true); }
      this.confirma = null; if (c === 'novo') return this.fn.novo();
      r = j.vendePredio(l); if (!r) this.abre(null);
    }
    if (c !== 'vender') this.confirma = null;
    if (r) this.aviso(r, 'ruim');
    this.fn.mudou(); this.pinta(true);
  }
  armazem() { const l = this.j.predios('armazem').filter(p => !p.obra); return l.find(p => p.lote === +this.arm) || l[0]; }

  painel() {
    const j = this.j, e = j.e;
    if (this.lote !== null) {
      const l = LOTES[this.lote], p = e.lotes[this.lote], mov = `<div class="lin"><span>Movimento de fregueses</span><span class="val">${Math.round(l.mov * 100)}%</span></div>`;
      const dono = j.bolsa.donoDe(this.lote);
      if (dono) { const E = EMPRESAS[dono], q = e.bolsa.emp[dono].lotes[this.lote]; return cab(E.nome) + `<p>${OBRAS[q.tipo].nome} de tamanho ${q.nivel} de um concorrente.${q.tipo === 'loja' ? ' Lojas na mesma quadra dividem os fregueses.' : ''}</p>${mov}<div class="lin"><span>Valor da empresa</span><span class="val">${reais(e.bolsa.emp[dono].valor)}</span></div>` + btn('emp:' + dono, 'Ver ações e comprar', 'p l'); }
      if (!p) return cab('Terreno à venda') + `<p>30 por 27 metros, de frente para a avenida.</p>${mov}` + btn('comprar', `Comprar por ${reais(l.preco)}`, 'p l');
      if (!p.tipo) return cab('Seu terreno') + `<p>Escolha o que construir.</p>` + Object.entries(OBRAS).map(([k, o]) => `<button class="op" data-a="obra:${k}"><span>${o.nome}<span>${reais(o.custo)}</span></span><small>${o.texto}</small></button>`).join('') + mov + this.venda('terreno');
      const o = OBRAS[p.tipo], c = capacidade(p); let h = cab(`${o.nome}, tamanho ${p.nivel}`, j.codigo(p));
      if (p.obra) h += `<p>Em obra. Falta ${Math.ceil(p.obra / 240 * 24)} h.</p>`;
      const equipe = `<div class="lin"><span>${o.cargo}<small>${reais(o.salario)} por dia cada</small></span>${passo('gente:-1', `${p.gente}/${maxGente(p)}`, 'gente:1', o.cargo)}</div>`;
      if (p.tipo === 'armazem') {
        const t = soma(p.estoque);
        h += `<div class="lin" style="border:0"><span>Ocupação</span><span class="val">${num(t)} de ${num(c)} caixas</span></div><div class="barra"><i style="transform:scaleX(${t / c})"></i></div>${equipe}<h3>Estoque e recompra automática</h3>`
          + IDS.filter(k => j.liberado(k)).map(k => { const v = j.aCaminho(p.lote, k); return `<div class="lin"><span><b>${produto(k)}</b><small>${num(p.estoque[k] || 0)} em estoque${v ? `, ${num(v)} a caminho` : ''}</small></span>${passo(`auto:${k}:-60`, p.auto[k] || 0, `auto:${k}:60`, 'estoque desejado')}</div>`; }).join('') + '<p style="margin-top:8px">O número é quanto manter em estoque. Zero desliga a recompra.</p>';
      } else {
        h += `<div class="lin" style="border:0"><span>Vendas de hoje</span><span class="val"><b>${reais(p.vendas)}</b></span></div>${equipe}${mov}<h3>Preço ao público</h3><div class="seg" role="group">${Object.entries(PRECOS).map(([k, v]) => `<button data-a="preco:${k}" aria-pressed="${p.preco === k}">${v.nome}</button>`).join('')}</div>`
          + IDS.filter(k => j.liberado(k)).map(k => `<div class="lin"><span><b>${produto(k)}</b><small>${reais(j.precoVenda(k, p))} a caixa</small></span><span class="val ${p.estoque[k] ? '' : 'ruim'}">${num(p.estoque[k] || 0)} de ${c}</span></div>`).join('');
      }
      if (p.nivel < 3) h += btn('ampliar', `Ampliar por ${reais(custoAmpliar(p))}`, 'p l', j.nivel <= p.nivel ? 'aria-disabled="true"' : '') + (j.nivel <= p.nivel ? `<p style="margin:8px 0 0">Ampliação libera no nível ${NIVEIS[p.nivel].nome}</p>` : '');
      return h + this.venda('prédio');
    }
    if (this.aba === 'mercado') {
      const arm = this.armazem(), l = j.predios('armazem').filter(p => !p.obra);
      return cab('Mercado') + (arm ? (l.length > 1 ? `<select data-s="arm" id="arm" aria-label="Armazém de destino">${l.map(p => `<option value="${p.lote}" ${p === arm ? 'selected' : ''}>Entregar em ${j.codigo(p)}</option>`).join('')}</select>` : '') + `<p>Cabem mais ${num(Math.max(0, j.espaco(arm)))} caixas em ${j.codigo(arm)}. Seus caminhões buscam no distribuidor.</p>` : '<p>Construa um armazém para receber mercadoria.</p>')
        + `<div class="seg" role="group" aria-label="Quantidade">${[60, 120, 240, 480].map(q => `<button data-a="q:${q}" aria-pressed="${this.q === q}">${q}</button>`).join('')}</div>`
        + IDS.map(k => { if (!j.liberado(k)) return `<div class="lin bloq"><span>${produto(k)}</span><span class="val">Nível ${NIVEIS[PRODUTOS[k].nivel - 1].nome}</span></div>`; const f = Math.round((e.precos[k].compra - 1) * 100); return `<div class="lin"><span><b>${produto(k)}</b><small>${reais(j.precoCompra(k))} a caixa, <span class="${f <= 0 ? 'bom' : 'ruim'}">${f === 0 ? 'na média' : `${Math.abs(f)}% ${f < 0 ? 'abaixo' : 'acima'} da média`}</span></small></span>${btn('encomendar:' + k, reais(j.precoCompra(k) * this.q), '', `aria-label="Comprar ${this.q} caixas de ${PRODUTOS[k].nome}"`)}</div>`; }).join('');
    }
    if (this.aba === 'frota') return cab('Frota') + `<p>Cada caminhão leva ${CAMINHAO.carga} caixas e atende sozinho: primeiro o navio, depois as lojas, depois as compras.</p>` + e.caminhoes.map((c, i) => `<div class="lin"><span><b>Caminhão ${i + 1}</b><small>${this.faz(c)}</small></span>${btn(`motorista:${c.id}:${c.motorista ? 0 : 1}`, c.motorista ? 'Dispensar' : 'Contratar')}${c.motorista ? '' : btn('vcam:' + c.id, 'Vender')}</div>`).join('')
      + `<div class="lin"><span>Vagas nos armazéns</span><span class="val">${e.caminhoes.length} de ${j.vagasCaminhao()}</span></div>` + btn('caminhao', `Comprar com motorista por ${reais(CAMINHAO.custo)}`, 'p l') + `<p style="margin:8px 0 0">Motorista: ${reais(CAMINHAO.salario)} por dia</p>`;
    if (this.aba === 'porto') {
      let h = cab('Porto');
      if (j.nivel < NAVIO.nivel) return h + `<p>O porto abre no nível ${NIVEIS[2].nome}, com ${reais(NIVEIS[2].meta)} em vendas. Você já vendeu ${reais(e.faturado)}.</p>`;
      for (const [i, n] of e.navios.entries()) {
        h += `<h3>Navio ${i + 1}</h3>`;
        if (n.fase === 'livre') { const x = this.exp, v = j.precoPorto(x.prod, x.dest), t = j.predios('armazem').reduce((a, p) => a + (p.estoque[x.prod] || 0), 0);
          h += `<select data-s="exp.prod" id="ep${n.id}" aria-label="Produto">${IDS.filter(k => j.liberado(k)).map(k => `<option value="${k}" ${k === x.prod ? 'selected' : ''}>${PRODUTOS[k].nome}</option>`).join('')}</select><select data-s="exp.dest" id="ed${n.id}" aria-label="Destino">${Object.entries(PORTOS).map(([k, p]) => `<option value="${k}" ${k === x.dest ? 'selected' : ''}>${p.nome}, ${p.dias} ${p.dias > 1 ? 'dias' : 'dia'}, ${reais(j.precoPorto(x.prod, k))} a caixa</option>`).join('')}</select><p>Carga cheia rende ${reais(v * NAVIO.carga)}. Há ${num(t)} caixas nos armazéns.</p>${btn('exportar:' + n.id, 'Começar a carregar', 'p l')}`;
        } else if (n.fase === 'carga') h += `<div class="lin" style="border:0"><span>Carregando ${PRODUTOS[n.prod].nome.toLowerCase()} para ${PORTOS[n.dest].nome}</span><span class="val">${n.carga} de ${NAVIO.carga}</span></div><div class="barra"><i style="transform:scaleX(${n.carga / NAVIO.carga})"></i></div>${btn('zarpar:' + n.id, n.carga ? 'Partir com o que tem' : 'Cancelar carga', 'l')}`;
        else h += `<p>${n.fase === 'ida' ? `A caminho de ${PORTOS[n.dest].nome}` : 'Voltando vazio'}, chega em ${Math.ceil(n.t / 240 * 24)} h</p>`;
      }
      return h + (e.navios.length < 3 ? btn('navio', `Comprar navio por ${reais(NAVIO.custo)}`, e.navios.length ? 'l' : 'p l') + `<p style="margin:8px 0 0">Leva ${NAVIO.carga} caixas. Custa ${reais(NAVIO.manut)} por dia.</p>` : '');
    }
    if (this.aba === 'bolsa') {
      const B = j.bolsa, k = this.emp, c = e.bolsa.emp[k], E = EMPRESAS[k], ca = B.carteira(), ap = B.aplicado(), tot = B.custoTotal(k);
      let h = cab(E.nome, E.sigla);
      if (c.dono) h += `<p>A empresa é sua. Ela rende cerca de ${reais(c.valor * 0.012)} por dia.</p>`;
      else h += `<div class="lin" style="border:0;padding-top:0"><span><strong style="font-size:24px">${cota(c.preco)}</strong><small>por ação, ${varia(c.preco, c.abre)} hoje</small></span><span class="val"><b>${num(c.acoes)} suas</b><small>${(c.acoes / ACOES * 100).toFixed(1).replace('.', ',')}% da empresa</small></span></div>${grafico(c.hist)}`
        + `<div class="seg" role="group" aria-label="Quantidade de ações">${[10, 100, 500, 1000].map(q => `<button data-a="qa:${q}" aria-pressed="${this.qa === q}">${num(q)}</button>`).join('')}</div><div class="duo">${btn('acao+', `Comprar ${reais(B.cotaCompra(k, this.qa))}`, 'p')}${btn('acao-', c.acoes ? `Vender ${reais(B.cotaVenda(k, Math.min(this.qa, c.acoes)))}` : 'Vender', '', c.acoes ? '' : 'aria-disabled="true"')}</div>`
        + `<p style="margin:8px 0 0">Corretagem de 0,5%. Paga dividendos toda noite. Ordem grande mexe no preço.</p>` + btn('controle', this.confirma === 'controle' ? `Confirmar compra por ${reais(tot)}` : `Comprar a empresa por ${reais(tot)}`, 'l') + `<p style="margin:8px 0 0">${E.sede ? `Leva junto ${Object.keys(c.lotes).length === 1 ? 'um prédio' : Object.keys(c.lotes).length + ' prédios'} na cidade e todo o lucro.` : 'Leva todo o lucro da empresa.'}${c.acoes > ACOES / 2 ? '' : ' Com mais da metade das ações, o ágio cai de 30% para 8%.'}</p>`;
      h += `<h3>Sua carteira</h3><div class="lin"><span>Valor em ações<small>Aplicado: ${reais(ap)}</small></span><span class="val"><b>${reais(ca)}</b>${ap > 1 ? `<small>${varia(ca, ap)}</small>` : ''}</span></div><h3>Empresas</h3>`
        + EIDS.map(i => { const q = e.bolsa.emp[i]; return `<button class="lin" data-a="emp:${i}"><span><b><i class="cor" style="background:${hex(EMPRESAS[i].cor)}"></i>${EMPRESAS[i].nome}</b><small>${EMPRESAS[i].sigla}${q.dono ? '' : q.acoes ? `, ${num(q.acoes)} suas` : ''}</small></span><span class="val">${q.dono ? 'Sua empresa' : `${cota(q.preco)}<small>${varia(q.preco, q.abre)}</small>`}</span></button>`; }).join('');
      if (e.bolsa.noticias.length) h += '<h3>Notícias</h3>' + e.bolsa.noticias.map(n => `<div class="lin"><span>${EMPRESAS[n.k].nome} ${n.t}<small>Dia ${n.dia}</small></span></div>`).join('');
      return h;
    }
    if (this.aba === 'ranking') return cab('Ranking') + '<p>Patrimônio das empresas de comércio da cidade: dinheiro, prédios, frota, estoque e ações, menos dívidas.</p>' + j.bolsa.ranking().map((r, i) => `<div class="lin ${r.k ? '' : 'eu'}"><span class="pos">${i + 1}</span><span style="flex:1"><b><i class="cor" style="background:${r.k ? hex(EMPRESAS[r.k].cor) : '#9c331b'}"></i>${r.nome}</b><small>${reais(r.v)}, ${r.predios} ${r.predios === 1 ? 'prédio' : 'prédios'}</small></span>${r.k ? btn('emp:' + r.k, 'Ações') : ''}</div>`).join('');
    if (this.aba === 'contas') {
      const o = e.dias.at(-1), L = [['Lojas', 'venda', 1], ['Exportação', 'exporta', 1], ['Mercadoria', 'compra', -1], ['Salários', 'folha', -1], ['Custos e juros', 'manut', -1], ['Bolsa', 'bolsa', -1]], tot = d => L.reduce((a, [, k, s]) => a + s * d[k], 0);
      const c = (d, k, s) => d ? reais(s * d[k]) : '–', sin = v => `<b class="${v < 0 ? 'ruim' : 'bom'}">${reais(v)}</b>`;
      return cab('Contas') + `<div class="lin" style="border:0"><span></span><span class="val rot" style="width:104px">Ontem</span><span class="val rot" style="width:104px">Hoje</span></div>` + L.map(([n, k, s]) => `<div class="lin"><span>${n}</span><span class="val" style="width:104px">${c(o, k, s)}</span><span class="val" style="width:104px">${c(e.hoje, k, s)}</span></div>`).join('')
        + `<div class="lin"><span><b>Resultado</b></span><span class="val" style="width:104px">${o ? sin(tot(o)) : '–'}</span><span class="val" style="width:104px">${sin(tot(e.hoje))}</span></div><p style="margin:16px 0 0">À meia-noite saem ${reais(j.folha() + j.manutencao())} de salários e manutenção. Caixa negativo paga 2% de juros por dia.</p><h3>Empréstimo</h3><div class="lin"><span>Você deve</span><span class="val"><b>${reais(e.divida)}</b></span></div><div class="lin"><span>O banco ainda empresta</span><span class="val">${reais(j.credito())}</span></div><div class="duo">${btn('pegar', `Pegar ${reais(PARCELA)}`)}${btn('pagar', `Pagar ${reais(Math.min(PARCELA, e.divida) || PARCELA)}`)}</div><p style="margin:8px 0 0">Juros de 1% ao dia.</p>`;
    }
    if (this.aba === 'ajustes') return cab('Ajustes') + `<h3 style="margin-top:0">Qualidade da imagem</h3><div class="seg" role="group">${[['alta', 'Alta'], ['media', 'Média'], ['baixa', 'Baixa']].map(([k, n]) => `<button data-a="qualidade:${k}" aria-pressed="${this.fn.q === k}">${n}</button>`).join('')}</div><p>Trocar recarrega a cidade. O jogo fica salvo.</p><h3>Câmera</h3><p>Arraste para mover. Role ou aproxime os dedos para o zoom. Botão direito ou dois dedos giram. No teclado: setas ou WASD movem, Q e E giram, R e F inclinam, espaço pausa.</p><h3>Partida</h3><p>Salva sozinha neste aparelho.</p>${btn('novo', this.confirma === 'novo' ? 'Apagar tudo e recomeçar' : 'Recomeçar do zero', 'l')}`;
    return '';
  }
  venda(o) { return btn('vender', this.confirma === 'vender' ? 'Confirmar venda' : `Vender ${o}`, 'l'); }
  faz(c) {
    if (!c.motorista && !c.job) return 'Sem motorista'; if (!c.job) return 'Parado no armazém, sem serviço'; const j = c.job, n = l => l === 'forn' ? 'distribuidor' : l.startsWith('porto') ? 'cais' : this.j.e.lotes[l.slice(5)] ? this.j.codigo(this.j.e.lotes[l.slice(5)]) : '';
    if (j.etapa === 'volta') return `Voltando para ${n(j.para)}`; const q = `${soma(j.carga)} caixas`; return j.etapa === 'busca' ? `Buscando ${q} em ${n(j.de)}` : `Levando ${q} para ${n(j.para)}`;
  }

  pinta(ja) {
    const j = this.j, e = j.e, h = j.hora, n = j.nivel, t = (id, v) => { const el = $(id); if (el.textContent !== v) el.textContent = v; };
    t('caixa', reais(e.caixa)); $('caixa').classList.toggle('neg', e.caixa < 0); t('dia', `Dia ${j.dia}`); t('relogio', `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 6) * 10).padStart(2, '0')}`);
    t('nivel', NIVEIS[n - 1].nome); t('nivelT', n < 6 ? `Faltam ${reais(NIVEIS[n].meta - e.faturado)}` : 'Nível máximo'); $('nivelB').style.transform = `scaleX(${n < 6 ? (e.faturado - NIVEIS[n - 1].meta) / (NIVEIS[n].meta - NIVEIS[n - 1].meta) : 1})`;
    const o = OBJETIVOS[e.objetivo], oh = o ? `<span class="rot">Objetivo ${e.objetivo + 1} de ${OBJETIVOS.length}</span><b>${o.t}</b><p>${o.d}${o.p ? ` Prêmio: ${reais(o.p)}.` : ''}</p>` : '<b>Império formado</b><p>Todos os objetivos cumpridos. Siga jogando.</p>';
    if (this.oh !== oh) $('objetivo').innerHTML = this.oh = oh;
    for (const v of j.eventos.splice(0)) this.aviso(v.texto, v.tipo);
    if (this.segura && !ja) return;
    if (document.activeElement?.tagName === 'SELECT' && !ja) return;
    const p = this.painel(); $('painel').hidden = !p;
    if (p !== this.html) { const a = document.activeElement, k = $('corpo').contains(a) && (a.dataset.a || a.id), r = $('painel').scrollTop; $('corpo').innerHTML = this.html = p; $('painel').scrollTop = r; if (k) $('corpo').querySelector(`[data-a="${k}"],[id="${k}"]`)?.focus({ preventScroll: true }); }
  }
  etiquetas(projeta) {
    const vivos = new Set();
    for (const p of this.j.predios()) {
      const s = projeta(LOTES[p.lote]); if (!s) continue; vivos.add(String(p.lote));
      const el = this.tags[p.lote] ??= $('etiquetas').appendChild(document.createElement('span'));
      const falta = !p.obra && (!p.gente && p.tipo === 'loja' ? 'sem vendedor' : p.tipo === 'loja' && !soma(p.estoque) ? 'sem mercadoria' : ''), tx = this.j.codigo(p) + (p.obra ? ', em obra' : falta ? ', ' + falta : '');
      if (el.textContent !== tx) { el.textContent = tx; el.className = falta ? 'alerta' : ''; } el.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,-100%)`;
    }
    const c = projeta({ x: 0, z: -330 }, 26), id = 'bolsa';
    if (c) { vivos.add(id); const el = this.tags[id] ??= $('etiquetas').appendChild(Object.assign(document.createElement('span'), { textContent: 'Bolsa e corretora', className: 'lugar' })); el.style.transform = `translate(${c[0].toFixed(1)}px,${c[1].toFixed(1)}px) translate(-50%,-100%)`; }
    for (const k in this.tags) if (!vivos.has(k)) { this.tags[k].remove(); delete this.tags[k]; }
  }
}
