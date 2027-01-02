// O mapa: radar que gira com a câmera, mapa de tela cheia com zoom e o caminho até o destino marcado
import { LOTES, XS, ZS, NOS, TUNEL, ESTRADAS, CENTRO, FORNECEDOR, CASAS, BERCOS, quadra, urbana, gps } from './malha.js';
import { PIERES, terra, altura, suave, fbm, bairro, BAIRROS, FAROL, distEstrada } from './mapa.js';
import { EMPRESAS } from './bolsa.js';
import { OBRAS } from './economia.js';

const $ = id => document.getElementById(id), hex = c => typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c, TAU = Math.PI * 2;
const X0 = -1560, Z0 = -1620, LARG = 2900, ALT = 2480; // região por onde o mapa anda, em metros
const FORA = [-2700, -2900, 5200, 5000]; // o que se vê em volta dela, desenhado mais grosso: nenhum zoom passa daqui
const mis = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// fundo com relevo sombreado: margem e altura numa grade de CEL metros, um ponto de cor a cada TOM metros
function pintaFundo(X0, Z0, LARG, ALT, CEL, TOM) {
  const nx = LARG / CEL + 1, nz = ALT / CEL + 1, T = new Float32Array(nx * nz), A = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X0 + i * CEL, z = Z0 + j * CEL, k = j * nx + i; T[k] = terra(x, z); A[k] = T[k] > 0 && z < -940 ? altura(x, z) : 0; }
  const W = LARG / TOM, H = ALT / TOM, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = Math.min(nx - 1.001, x * TOM / CEL), v = Math.min(nz - 1.001, y * TOM / CEL), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * nx + i, l = F => (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + nx] * (1 - a) + F[k + nx + 1] * a) * b;
    const t = l(T), h = l(A), wx = X0 + x * TOM, wz = Z0 + y * TOM, gr = fbm(wx * 0.055 + 86, wz * 0.055 + 89); let p;
    if (t < 0) { // mar em faixas: cada profundidade tem um azul, com a borda recortada
      const f = t + (fbm(wx * 0.004 + 9, wz * 0.004 + 3) - 0.5) * 190 * suave(-30, -140, t) + (gr - 0.5) * 9, b = (a, c) => suave(a, a - 3 - 260 / 60, f) * (c ?? 1); p = mis([112, 190, 212], [80, 173, 204], b(-7)); p = mis(p, [58, 154, 190], b(-34)); p = mis(p, [46, 138, 172], b(-110)); p = mis(p, mis([92, 150, 158], [66, 124, 138], b(-10)), suave(-740, -840, wx) * suave(-1900, -1300, wx) * suave(60, -160, wz));
    } else {
      const praia = 9 + 71 * suave(1030, 1085, wx) * suave(40, -70, wz), so = (A[k + 1] - A[k] + A[k + nx] - A[k]) * 4.5 / CEL; p = mis([103, 156, 124], [88, 138, 104], suave(0.35, 0.65, fbm(wx * 0.006, wz * 0.006 + 7)));
      p = mis(p, [70, 118, 84], suave(4, 120, h)); p = mis([208, 189, 139], p, suave(praia * 0.8, praia * 1.05, t)); const L = Math.max(-58, Math.min(46, so * 6 + (gr - 0.5) * 7 + (h > 1 ? 0 : (fbm(wx * 0.018 + 1.2, wz * 0.018) - fbm(wx * 0.018, wz * 0.018 + 1.2)) * 34))); p = p.map(v => v - L * 0.8);
    }
    const o = (y * W + x) * 4; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
const icone = { venda: 'M-6 0 0-6 6 0M-4-1V6H4V-1M0 0V4M-2 2H2', jet: 'M-7 1H5L7-2H1L-1-5H-3M-7 1-5 4H4L6 0M-5 7Q-3 5-1 7T3 7', casa: 'M-6 0 0-6 6 0M-4-1V6H4V-1', bolsa: 'M-6 6H6M-4 3V-1M0 3V-5M4 3V-3', atacado: 'M-6-3 0-6 6-3V4L0 7-6 4ZM-6-3 0 0 6-3M0 0V7', porto: 'M0-4V6M-3-1H3M-6 2Q-5 6 0 6Q5 6 6 2M0-4m-1.6-1.6a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0', carro: 'M-6 3V0L-4-4H4L6 0V3ZM-6 0H6M-4 3V5M4 3V5', loja: 'M-6-5H6L7-1H-7ZM-5-1V6H5V-1M-1 6V2H2V6', farol: 'M-2-4H2L3 6H-3ZM-4-6 0-8 4-6' };
const P2 = {}; const p2 = k => P2[k] ??= new Path2D(icone[k]);

export class Atlas {
  constructor(jogo, rua, fn) {
    Object.assign(this, { jogo, rua, fn, v: { x: 0, z: -400, e: 0.6 }, destino: null, rota: null, tr: 0, aberto: false }); this.c = $('atlas').querySelector('canvas'); this.m = $('mini').querySelector('canvas');
    $('atlasB').onclick = e => { const m = e.target.dataset.m; if (m === 'fecha') this.fecha(); else if (m === 'aqui') { Object.assign(this.v, { x: rua.p.x, z: rua.p.z, e: Math.max(this.v.e, 1.1) }); this.pinta(); } else if (m === 'aerea') { this.fecha(); fn.aerea(); } };
    $('atlasF').onclick = e => { const a = e.target.dataset.f; if (a === 'limpa') { this.marca(null); this.pinta(); } else if (a === 'ficha') { this.fecha(); fn.ficha(this.destino.lote); } else if (a === 'ir') this.fecha(); };
    const c = this.c, d = new Map(); let andou = 0, bel = 0;
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); d.set(e.pointerId, [e.clientX, e.clientY]); andou = d.size > 1 ? 99 : 0; bel = 0; };
    c.onpointermove = e => {
      const p = d.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; andou += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY; if (andou < 6) return;
      this.v.x -= dx / this.v.e / d.size; this.v.z -= dy / this.v.e / d.size; if (d.size === 2) { const [a, b] = [...d.values()], D = Math.hypot(a[0] - b[0], a[1] - b[1]); if (bel) this.zoom(D / bel, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); bel = D; } this.pinta();
    };
    c.onpointerup = c.onpointercancel = e => { if (!d.delete(e.pointerId)) return; bel = 0; if (e.type === 'pointerup' && andou < 6 && !d.size) this.toca(e.clientX, e.clientY); };
    c.onwheel = e => { e.preventDefault(); this.zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0018), e.clientX, e.clientY); this.pinta(); };
    addEventListener('resize', () => this.aberto && this.pinta());
  }
  menor() { return Math.max(0.2, innerWidth / 4600, innerHeight / 4400); }
  zoom(k, x, y) { const v = this.v, a = v.e, dx = x - innerWidth / 2, dy = y - innerHeight / 2; v.e = Math.min(5, Math.max(this.menor(), a * k)); v.x += dx / a - dx / v.e; v.z += dy / a - dy / v.e; }
  abre() { this.aberto = true; $('atlas').hidden = false; document.body.classList.add('com-atlas'); const { x, z } = this.rua.p; Object.assign(this.v, { x, z, e: Math.max(this.menor(), Math.min(innerWidth, innerHeight) / 1150) }); this.ficha(); this.pinta(); this.c.focus({ preventScroll: true }); }
  fecha() { this.aberto = false; $('atlas').hidden = true; document.body.classList.remove('com-atlas'); }
  lugares() {
    const { jogo: j, rua } = this, l = [...CASAS.map((c, i) => [j.casas.includes(i) ? 'casa' : 'venda', ...c.porta, j.casas.includes(i) ? c.nome : `${c.nome}, à venda`]), ...PIERES.map(p => ['jet', p.px, p.pz, `Jet ski: ${p.nome}`]), ['bolsa', CENTRO.x, CENTRO.z + 24, 'Bolsa e corretora'], ['atacado', FORNECEDOR.x, FORNECEDOR.z, 'Distribuidor'], ['porto', BERCOS[1], -20, 'Porto'], ['farol', FAROL[0], FAROL[1] - 24, 'Farol']];
    if (!rua.dirige) l.push(['carro', j.e.carro.x, j.e.carro.z, 'Seu carro']); for (const id in j.e.lotes) if (j.e.lotes[id].tipo) { const o = LOTES[id]; l.push(['loja', o.x, o.z, j.e.lotes[id].nome, id]); } return l;
  }
  // toque no mapa: marca o lugar conhecido mais perto, o ponto comercial ou o chão
  toca(x, y) {
    const v = this.v, X = v.x + (x - innerWidth / 2) / v.e, Z = v.z + (y - innerHeight / 2) / v.e, r = 20 / v.e;
    const p = this.lugares().map(q => [Math.hypot(q[1] - X, q[2] - Z), q]).filter(q => q[0] < r).sort((a, b) => a[0] - b[0])[0]?.[1]; if (p) this.marca({ x: p[1], z: p[2], nome: p[3], lote: p[4] });
    else { const l = LOTES.find(o => Math.abs(o.x - X) < 15.5 && Math.abs(o.z - Z) < 14); if (l) { const d = this.jogo.bolsa.donoDe(l.id), f = this.rua.predios.v[l.id]?.f, q = this.jogo.e.lotes[l.id]; this.marca({ x: l.x, z: l.z, nome: d ? f?.nome || EMPRESAS[d].nome : q ? 'Seu ponto vazio' : 'Ponto para alugar', lote: l.id }); } else if (terra(X, Z) > 0 || distEstrada(X, Z) < 14) this.marca({ x: X, z: Z, nome: bairro(X, Z) }); else this.marca(null); }
    this.pinta();
  }
  marca(d) { this.destino = d; this.rota = null; this.tr = 0; this.traca(); this.ficha(); }
  traca() { const { destino: d, rua: { p } } = this; if (!d) { this.rota = null; return; } this.rota = [...gps(p.x, p.z, d.x, d.z), [d.x, d.z]]; this.falta = this.rota.reduce((s, q, i, r) => i ? s + Math.hypot(q[0] - r[i - 1][0], q[1] - r[i - 1][1]) : 0, 0); }
  ficha() {
    const d = this.destino, f = $('atlasF'); f.hidden = !d; if (!d) return; f.textContent = ''; const el = (t, x, k) => { const e = f.appendChild(document.createElement(t)); e.textContent = x; if (k) e.dataset.f = k; return e; }; const m = this.falta;
    el('strong', d.nome); const b = bairro(d.x, d.z); el('span', `${b === d.nome ? '' : b + ', '}${m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km'} pelas ruas`); const g = f.appendChild(document.createElement('div')); g.className = 'duo';
    for (const [k, t, c] of [['ir', 'Seguir caminho', 'b p'], ...(d.lote !== undefined ? [['ficha', 'Ver ponto', 'b']] : []), ['limpa', 'Limpar', 'b']]) { const e = g.appendChild(document.createElement('button')); e.textContent = t; e.dataset.f = k; e.className = c; }
  }
  // tudo que não muda, em linhas: nítido em qualquer zoom
  vias() {
    if (this.pv) return this.pv; const ave = new Path2D(), ruas = new Path2D(), est = new Path2D(), qua = new Path2D(), ver = new Path2D(), via0 = new Path2D();
    NOS.forEach((n, a) => { for (const b of n.viz) { if (b < a || a >= TUNEL || b > TUNEL) continue; const o = NOS[b]; if (Math.abs(n.x - o.x) > 80 && b !== TUNEL) continue; const p = n.z === o.z ? ave : ruas; p.moveTo(n.x, n.z); p.lineTo(o.x, o.z); } });
    for (const { fina: p } of ESTRADAS) p.forEach(([x, z], i) => i ? est.lineTo(x, z) : est.moveTo(x, z));
    for (let c = 0; c < XS.length - 1; c++) for (let r = 0; r < ZS.length - 1; r++) if (urbana(c, r)) { const t = quadra(c, r), X = XS[c] + 40, Z = ZS[r] - 40; (t === 'praca' ? ver : qua).rect(X - 34, Z - 31, 68, 62); via0.rect(X - 46, Z - 49, 92, 98); }
    return this.pv = { ave, ruas, est, qua, ver, via0 };
  }
  // contorno de cada prédio de verdade: [x0, x1, z0, z1, altura, ponto comercial ou -1], de norte a sul
  casario() {
    if (this.cs) return this.cs; const vistos = new Set(), l = []; for (const q of Object.values(this.rua.cidade.sol)) for (const [a, b, c, d, h, y = 0] of q) { const k = [a, c].map(Math.round).join(); if (y || h < 3 || b - a < 3 || d - c < 3 || vistos.has(k)) continue; vistos.add(k); l.push([a, b, c, d, h, -1]); }
    for (const o of LOTES) { const t = o.lz ? -1 : 1, z = o.z + t * 1.7; l.push([o.x - 13, o.x + 13, z - 10, z + 10, 7 + o.id % 3 * 3, o.id]); } return this.cs = l.sort((a, b) => a[3] - b[3]);
  }
  // desenha em g, com o centro da tela em v, e escala em pixels por metro
  desenha(g, W, H, v, giro, perto, dpr) {
    this.fundo ??= [pintaFundo(...FORA, 20, 8), pintaFundo(X0, Z0, LARG, ALT, 5, 2)]; const j = this.jogo, p = this.rua.p, { ave, ruas, est, qua, ver, via0 } = this.vias(), E = v.e * dpr, s = 1 / v.e, base = () => { g.setTransform(1, 0, 0, 1, W / 2, H / 2); g.rotate(giro); g.scale(E, E); g.translate(-v.x, -v.z); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#2e8aac'; g.fillRect(0, 0, W, H); base(); g.imageSmoothingEnabled = true; if (!perto) g.drawImage(this.fundo[0], ...FORA); g.drawImage(this.fundo[1], X0, Z0, LARG, ALT); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#b3b4bd'; g.fillRect(-786, -41, 1172, 41); g.fillStyle = '#a3a5b0'; g.fill(via0); g.fillStyle = '#b1b3bd'; g.fill(qua); g.fillStyle = '#6fa282'; g.fill(ver);
    const via = (q, l, c) => { g.lineWidth = l; g.strokeStyle = c; g.stroke(q); }, min = perto ? 0 : 2.2 * s; via(est, Math.max(25, min * 2.1), '#a9a78f'); via(ruas, Math.max(12, min), '#e6e5ea'); via(ave, Math.max(18, min * 1.5), '#e6e5ea'); via(est, Math.max(20, min * 1.6), '#ece4c2'); if (v.e > 0.35) { via(est, 7.5, '#cbbf92'); via(est, 5.7, '#ece4c2'); via(est, 0.9, '#cbbf92'); }
    // prédios com volume, de norte a sul: sombra no chão, paredes do lado de cá e telhado erguido conforme a altura real
    if (v.e > 0.24) { const R = Math.hypot(W, H) / E / 2 + 40, fino = v.e > 1.1; g.lineWidth = Math.max(0.35, 0.6 * s); for (const [a, b, c, d, h, lote] of this.casario()) {
      if (Math.abs((a + b) / 2 - v.x) > R || Math.abs((c + d) / 2 - v.z) > R) continue; const k = Math.min(h, 90), x = k * 0.05, z = -k * 0.13, sb = Math.min(13, 1 + k * 0.17), q = lote >= 0 && j.e.lotes[lote], m = lote >= 0 && j.bolsa.donoDe(lote);
      g.fillStyle = 'rgba(44,50,74,.26)'; g.beginPath(); g.moveTo(b, c); g.lineTo(b + sb, c + sb * 0.7); g.lineTo(b + sb, d + sb * 0.7); g.lineTo(a + sb, d + sb * 0.7); g.lineTo(a, d); g.lineTo(b, d); g.closePath(); g.fill();
      g.fillStyle = q ? '#7d2a18' : '#7782a0'; g.beginPath(); g.moveTo(a, d); g.lineTo(b, d); g.lineTo(b + x, d + z); g.lineTo(a + x, d + z); g.closePath(); g.fill(); g.fillStyle = q ? '#93341f' : '#8c97b3'; g.beginPath(); g.moveTo(a, c); g.lineTo(a, d); g.lineTo(a + x, d + z); g.lineTo(a + x, c + z); g.closePath(); g.fill();
      g.fillStyle = q ? '#c04a30' : lote >= 0 && !m ? '#e3e7f0' : k > 40 ? '#c3cce0' : '#aeb9d1'; g.fillRect(a + x, c + z, b - a, d - c);
      if (m) { g.fillStyle = hex(EMPRESAS[m].cor); g.fillRect(a + x + 2.5, c + z + 2.5, b - a - 5, d - c - 5); }
      if (fino) { g.strokeStyle = 'rgba(70,80,108,.5)'; g.strokeRect(a + x + 1, c + z + 1, b - a - 2, d - c - 2); if (k > 9 && lote < 0) { const w = b - a, l = d - c, r = (a * 7 + c * 13) % 5 / 5; g.fillStyle = '#7e89a6'; g.fillRect(a + x + w * (0.25 + r * 0.3) + 0.7, c + z + l * 0.3 + 0.7, w * 0.22, l * 0.24); g.fillStyle = '#d5dcea'; g.fillRect(a + x + w * (0.25 + r * 0.3), c + z + l * 0.3, w * 0.22, l * 0.24); } }
    } }
    if (this.rota) { g.beginPath(); this.rota.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.lineWidth = Math.max(9, 7 * s); g.strokeStyle = '#ffffff'; g.stroke(); g.lineWidth = Math.max(6, 4.5 * s); g.strokeStyle = '#d1387f'; g.stroke(); }
    // daqui em diante, tamanho fixo na tela e sempre de pé
    const na = (x, z) => { const a = (x - v.x) * E, b = (z - v.z) * E, c = Math.cos(giro), n = Math.sin(giro); return [W / 2 + a * c - b * n, H / 2 + a * n + b * c]; }, borda = (q, m) => { if (!perto) return q; const dx = q[0] - W / 2, dy = q[1] - H / 2, k = Math.max(Math.abs(dx) / (W / 2 - m), Math.abs(dy) / (H / 2 - m)); return k > 1 ? [W / 2 + dx / k, H / 2 + dy / k] : q; };
    const texto = (t, x, y, tam, cor) => { g.font = `600 ${tam * dpr}px Sofia`; g.textAlign = 'center'; g.lineWidth = 3.5 * dpr; g.strokeStyle = 'rgba(30,42,54,.72)'; g.strokeText(t, x, y); g.fillStyle = cor; g.fillText(t, x, y); }; g.setTransform(1, 0, 0, 1, 0, 0);
    // onde os marcadores se encostam, o mais importante fica com o símbolo e os outros viram pontos
    const COR = { loja: '#9c331b', carro: '#1f5fae', jet: '#17707c', venda: '#6a6455' }, ORDEM = ['casa', 'carro', 'loja', 'bolsa', 'atacado', 'porto', 'farol', 'jet', 'venda'], pinos = [];
    for (const [k, x, z] of this.lugares().sort((a, b) => ORDEM.indexOf(a[0]) - ORDEM.indexOf(b[0]))) {
      const q = na(x, z), [a, b] = k === 'casa' || k === 'carro' ? borda(q, 24) : q; if (a < 0 || b < 0 || a > W || b > H) continue; const perdido = d => pinos.some(p => Math.hypot(p[1] - a, p[2] - b) < (p[4] ? d : 10) * dpr);
      if (!perdido(15)) pinos.push([k, a, b, COR[k] || '#1a1c1b', !(perdido(28) || v.e < 0.75 && (k === 'jet' || k === 'venda'))]);
    }
    if (!perto) { for (const [n, x, z] of BAIRROS) if (v.e < 1.6) { const [a, b] = na(x, z), t = v.e > 0.35 ? 17 : 14, l = n.length * t * 0.28 + 15, livre = y => !pinos.some(q => Math.abs(q[1] - a) < l * dpr && Math.abs(q[2] - y + 5 * dpr) < (q[4] ? 21 : 12) * dpr); texto(n, a, [0, -16, 20, -26, 32, -44, 50].map(d => b + d * dpr).find(livre) ?? b, t, '#ffffff'); } if (v.e >= 1.6) for (const l of LOTES) { const [x, y] = na(l.x, l.z); if (x < -60 || y < -20 || x > W + 60 || y > H + 20) continue; const d = j.bolsa.donoDe(l.id), n = d ? this.rua.predios.v[l.id]?.f?.nome : j.e.lotes[l.id] ? '' : 'Aluga-se'; if (n) texto(n, x, y + 4 * dpr, 12, '#ffffff'); } }
    for (const [k, a, b, cor, cheio] of pinos.reverse()) { g.setTransform(dpr, 0, 0, dpr, a, b); g.beginPath(); g.arc(0, 0, cheio ? 12 : 4.5, 0, TAU); g.fillStyle = cor; g.fill(); g.lineWidth = cheio ? 2 : 1.5; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 1.5; if (cheio) g.stroke(p2(k)); } g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.destino) { const [a, b] = borda(na(this.destino.x, this.destino.z), 20); g.beginPath(); g.arc(a, b, 8 * dpr, 0, TAU); g.fillStyle = '#d1387f'; g.fill(); g.lineWidth = 3 * dpr; g.strokeStyle = '#fff'; g.stroke(); }
    const [a, b] = na(p.x, p.z); g.setTransform(dpr, 0, 0, dpr, a, b); g.rotate(giro - p.g); g.beginPath(); g.moveTo(12, 0); g.lineTo(-8, 8.5); g.lineTo(-4, 0); g.lineTo(-8, -8.5); g.closePath(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#1a1c1b'; g.fill();
    if (perto) { const n = [W / 2 - Math.sin(-giro) * 1e4, H / 2 - Math.cos(giro) * 1e4], [nx, ny] = borda(n, 15 * dpr); g.setTransform(dpr, 0, 0, dpr, nx, ny); g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fillStyle = '#f6f6f4'; g.fill(); g.fillStyle = '#1a1c1b'; g.font = '600 12px Sofia'; g.textAlign = 'center'; g.fillText('N', 0, 4); }
  }
  pinta() { const k = Math.min(2, devicePixelRatio), W = Math.round(innerWidth * k), H = Math.round(innerHeight * k); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } const v = this.v, prende = (c, o, t, l) => { const m = l / v.e / 2; return m * 2 > t ? o + t / 2 : Math.min(o + t - m, Math.max(o + m, c)); }; v.e = Math.max(this.menor(), v.e); v.x = prende(v.x, X0, LARG, innerWidth); v.z = prende(v.z, Z0, ALT, innerHeight); this.desenha(this.c.getContext('2d'), W, H, v, 0, false, k); }
  // canto da tela; quem dirige vê mais longe
  radar(liga, dt) {
    const el = $('mini'); if (el.hidden === liga) el.hidden = !liga; if (!liga || this.aberto) return;
    const { p, cam, dirige, vel } = this.rua; if ((this.tr -= dt) < 0) { this.tr = 0.8; if (this.destino) { if (Math.hypot(p.x - this.destino.x, p.z - this.destino.z) < 24) { this.jogo.avisa(`Você chegou: ${this.destino.nome}`, 'bom'); this.marca(null); } else this.traca(); } const b = bairro(p.x, p.z); if ($('bairro').textContent !== b) $('bairro').textContent = b; }
    if (innerWidth < 760) return; const e = dirige ? 0.75 - Math.min(0.3, Math.abs(vel) * 0.014) : 0.95; this.er = (this.er ?? e) + (e - (this.er ?? e)) * Math.min(1, dt * 2); this.desenha(this.m.getContext('2d'), 400, 400, { x: p.x, z: p.z, e: this.er }, cam.g, true, 2);
  }
}
