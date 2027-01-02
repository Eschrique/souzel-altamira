// O jogador na rua: anda, dirige, entra nas lojas. Também cuida dos pedestres, fregueses e funcionários à vista
import * as T from './vendor/three.module.min.js';
import { XS, ZS, MX, NX, NZ, LOTES, CENTRO, FORNECEDOR, CASA, CASAS, urbana } from './malha.js';
import { NIVEL, TABUA, pisavel, altura, terra, pier, pista, distCidade, distEstrada } from './mapa.js';
import { onda, passoJet, noPier, larga, JET } from './mar.js';
import { U } from './ceu.js';
import { CARROS, OBRAS } from './economia.js';
import { Gente, UNIFORME } from './pessoa.js';
import { Ator } from './ator.js';
import { PISO } from './predios.js';

const NC = NX - 1, NL = NZ - 1, RAIO = 0.36, TAU = Math.PI * 2, prende = (v, a, b) => Math.min(b, Math.max(a, v));
const volta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)); // menor giro de a até b
const LX = 32.4, LZ = 28.2, VOLTA = 4 * (LX + LZ); // laço da calçada em torno da quadra
const quadraDe = (x, z) => [prende(Math.floor((x + MX) / 80), 0, NC - 1), prende(Math.floor((-50 - z) / 80), 0, NL - 1)];
const porQuadra = {}; for (const l of LOTES) (porQuadra[l.c + ',' + l.r] ??= []).push(l);
// ponto do laço: [x, z, direção em x, direção em z]
const laco = s => { s = (s % VOLTA + VOLTA) % VOLTA; const a = 2 * LX, b = 2 * LZ; return s < a ? [-LX + s, LZ, 1, 0] : (s -= a) < b ? [LX, LZ - s, 0, -1] : (s -= b) < a ? [LX - s, -LZ, -1, 0] : [-LX, -LZ + s - a, 0, 1]; };

// caminho dentro da loja, numa grade de meio metro entre a calçada e o fundo
const GX = 59, GZ = 33, cel = (x, z) => prende(Math.round((x + 14.5) * 2), 0, GX - 1) + prende(Math.round((z + 1.5) * 2), 0, GZ - 1) * GX;
export function grade(sol) { const g = new Uint8Array(GX * GZ); for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) { const x = i / 2 - 14.5, z = j / 2 - 1.5; if (sol.some(([a, b, c, d]) => x > a - 0.32 && x < b + 0.32 && z > c - 0.32 && z < d + 0.32)) g[i + j * GX] = 1; } return g; }
export function caminho(g, de, para) {
  const ini = cel(...de), fim = cel(...para), vem = new Int32Array(GX * GZ).fill(-1), px = q => [q % GX / 2 - 14.5, Math.floor(q / GX) / 2 - 1.5]; let fila = [ini], perto = ini, pd = 1e9; vem[ini] = ini;
  while (fila.length) { const prox = []; for (const q of fila) { const [x, z] = px(q), d = Math.hypot(x - para[0], z - para[1]); if (d < pd) { pd = d; perto = q; } if (q === fim) { prox.length = 0; break; } const i = q % GX; for (const [n, ok] of [[q - 1, i > 0], [q + 1, i < GX - 1], [q - GX, q >= GX], [q + GX, q < GX * (GZ - 1)]]) if (ok && vem[n] < 0 && !g[n]) { vem[n] = q; prox.push(n); } } fila = prox; }
  const r = []; for (let q = perto; q !== ini; q = vem[q]) r.unshift(px(q));
  // tira os degraus: pula para o ponto mais longe em linha livre
  const livre = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 5); for (let i = 1; i < n; i++) if (g[cel(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)]) return false; return true; };
  const s = []; let a = de; while (r.length) { let k = r.length - 1; while (k > 0 && !livre(a, r[k])) k--; a = r[k]; s.push(a); r.splice(0, k + 1); } return s;
}

export class Rua {
  constructor(cena, jogo, cidade, predios, veic, pessoas, q) {
    Object.assign(this, { jogo, cidade, predios, veic }); const e = jogo.e;
    e.eu ??= { x: CASA.x, z: CASA.porta - 1.6, g: Math.PI * 0.9 }; if (!this.anda(e.eu.x, e.eu.z)) Object.assign(e.eu, { x: CASA.x, z: CASA.porta - 1.6 }); e.carro ??= { m: 0 }; if (e.carro.x === undefined || !pisavel(e.carro.x, e.carro.z)) Object.assign(e.carro, { x: 90, z: -203, g: 0 });
    this.p = e.eu; this.dirige = this.pilota = false; this.nado = 0; this.queda = 0; this.gotas = []; this.sub = false; this.fundo = this.sobe_ = this.rumo = 0; this.ar = 1; if (e.jet?.x !== undefined) Object.assign(e.jet, { y: NIVEL, vy: 0, vx: 0, vz: 0, p: 0, r: 0, ar: 0 }); this.vel = 0; this.V = 0; this.frente = this.lado = 0; this.fase = 0; this.amp = 0; this.roda = 0;
    this.cam = { g: -1.25, i: 0.13, d: 3.9 }; this.mexeu = 9; this.sx = this.p.x; this.sz = this.p.z; this.dc = 3.9; this.y = pista(this.p.x, this.p.z) + 0.15; this.t = 0;
    this.povo = new Gente(cena, pessoas, 48); this.ator = new Ator(cena, this.povo); this.ator.modelo(e.eu.m ?? 1); this.om = this.ac = this.pressa = this.folego = this.dta = 0; this.fino = q.fino; e.eu.m ??= 1; this.gx = {};
    this.andam = Array.from({ length: q.gente }, (_, i) => ({ k: i + 5, v: 1.05 + (i * 0.37 % 1) * 0.5, sen: i % 2 ? 1 : -1, s: 0, c: -99, l: 0, f: i, loja: null })); this.r = Math.random;
  }
  solidos(x, z) { // tudo que barra perto do ponto
    const c = Math.floor((x + MX) / 80), l = Math.floor((-50 - z) / 80), k = [c, l, this.predios.versao].join(); if (this.sk === k) return this.sl;
    const s = []; for (let i = c - 1; i <= c + 1; i++) for (let j = l - 1; j <= l + 1; j++) { const n = i + ',' + j; s.push(...(this.cidade.sol[n] || [])); for (const o of porQuadra[n] || []) s.push(...this.predios.solidos(o.id)); }
    this.sk = k; return this.sl = s;
  }
  // empurra o círculo para fora do que ele toca; devolve se bateu
  afasta(o, r) {
    let bateu = false;
    for (const [a, b, c, d, , y = 0] of this.solidos(o.x, o.z)) {
      if (y || o.x < a - r || o.x > b + r || o.z < c - r || o.z > d + r) continue;
      const nx = prende(o.x, a, b), nz = prende(o.z, c, d); let dx = o.x - nx, dz = o.z - nz; const D = Math.hypot(dx, dz);
      if (D >= r) continue; bateu = true;
      if (D > 1e-4) { o.x = nx + dx / D * r; o.z = nz + dz / D * r; }
      else { const f = [o.x - a, b - o.x, o.z - c, d - o.z], m = f.indexOf(Math.min(...f)); if (m === 0) o.x = a - r; else if (m === 1) o.x = b + r; else if (m === 2) o.z = c - r; else o.z = d + r; }
    }
    return bateu;
  }
  // a pé também se entra na água; só o morro alto, o túnel e o mar distante barram
  anda(x, z) { return pisavel(x, z) || (terra(x, z) < 20 && Math.abs(x) < 1650 && z < 1400 && z > -1450); }
  // volta para onde estava se o passo cai onde não pode, deslizando pela margem
  seca(o, x, z, pode = pisavel) { if (pode(o.x, o.z)) return false; const a = o.x, b = o.z; if (pode(a, z)) o.z = z; else if (pode(x, b)) o.x = x; else { o.x = x; o.z = z; } return true; }
  rodas(c) { const a = Math.cos(c.g), b = -Math.sin(c.g); return [1.45, 0, -1.45].map(k => ({ x: c.x + a * k, z: c.z + b * k, k })); }
  chao(x, z) { if (pier(x, z)) return TABUA; if (distEstrada(x, z) < 12.4) { const y = pista(x, z); if (y < 1.5 || this.y > y - 1.4) return y + 0.03; } if (distCidade(x, z) > 0.5) return altura(x, z); if (z > -41) return 0.02; const [c, l] = quadraDe(x, z); if (!urbana(c, l)) return 0; if (Math.abs(x - XS[c] - 40) > 34 || Math.abs(z - ZS[l] + 40) > 31) return 0; const o = this.lote(x, z, 12.6); return o && this.predios.v[o.id]?.loja ? PISO : 0.15; }
  lote(x, z, frente = 16) { const [c, l] = quadraDe(x, z); return (porQuadra[c + ',' + l] || []).find(o => { const s = o.lz ? -1 : 1, d = (z - o.z) * s; return Math.abs(x - o.x) < 15.3 && d > -13 && d < frente; }); }

  // o que a tecla de ação faz agora: [texto, tipo, valor]
  acao() {
    if (this.pilota) return Math.abs(this.vel) < 5 ? ['Descer do jet ski', 'desce'] : null;
    if (this.dirige) return Math.abs(this.vel) < 4 ? ['Sair do carro', 'sai'] : null; if (this.sub) return ['Subir para respirar', 'emerge'];
    const { x, z } = this.p, c = this.jogo.e.carro, J = this.jogo.e.jet; if (J?.x !== undefined && Math.hypot(x - J.x, z - J.z) < 3.6) return ['Subir no jet ski', 'jet'];
    { const q = pier(x, z); if (q && q[0] > q[2].L - 16) return [J?.meu ? 'Trazer seu jet ski' : `Alugar jet ski por R$ ${JET.aluguel}`, 'aluga']; } if (Math.hypot(x - c.x, z - c.z) < 3.1) return [`Dirigir ${CARROS[c.m].nome}`, 'carro'];
    if (this.nado > 0.5) return this.ar > 0.25 ? ['Mergulhar', 'mergulha'] : null;
    { const i = CASAS.findIndex(c => Math.hypot(x - c.porta[0], z - c.porta[1]) < 4); if (i >= 0) return this.jogo.casas.includes(i) ? ['Dormir até as 7 h', 'dorme', i] : [`Ver ${CASAS[i].nome}`, 'aba', 'casas']; }
    if (Math.abs(x - CENTRO.x) < 34 && z > CENTRO.z - 8 && z < CENTRO.z + 34) return ['Entrar na corretora', 'aba', 'bolsa'];
    if (Math.abs(x - FORNECEDOR.x) < 34 && Math.abs(z - FORNECEDOR.z) < 16) return ['Falar com o distribuidor', 'aba', 'mercado'];
    const l = this.lote(x, z); if (l) { const d = this.jogo.bolsa.donoDe(l.id), p = this.jogo.e.lotes[l.id], f = this.predios.v[l.id]?.f; return [d ? `Ver ${f.nome}` : !p ? 'Ver ponto para alugar' : !p.tipo ? 'Montar negócio aqui' : `Administrar ${p.nome}`, 'lote', l.id]; }
    return z > -40 && Math.abs(x) < 380 ? ['Ver o porto', 'aba', 'porto'] : null;
  }
  entra() { this.dirige = true; this.vel = 0; const c = this.jogo.e.carro; this.p.x = c.x; this.p.z = c.z; this.cam.g = Math.atan2(-Math.cos(c.g), Math.sin(c.g)); this.mexeu = 9; }
  sai() { // pela esquerda; se não couber, pela direita
    const c = this.jogo.e.carro; this.dirige = false; this.vel = 0;
    for (const s of [1, -1]) { const o = { x: c.x - Math.sin(c.g) * 1.7 * s, z: c.z - Math.cos(c.g) * 1.7 * s }, a = o.x, b = o.z; this.afasta(o, RAIO); Object.assign(this.p, o); if (Math.hypot(o.x - a, o.z - b) < 0.3) break; }
  }
  // sobe no que está na água; vindo do píer, ele aparece ao lado da ponta
  sobe(traz) { const J = this.jogo.e.jet ??= {}; if (traz) Object.assign(J, larga(noPier(this.p.x, this.p.z)[0])); this.pilota = true; this.sub = false; this.nado = this.fundo = this.rumo = 0; this.vel = 0; this.p.x = J.x; this.p.z = J.z; this.cam.g = Math.atan2(-Math.cos(J.g), Math.sin(J.g)); this.cam.i = 0.14; this.mexeu = 9; }
  desce() { const J = this.jogo.e.jet, c = Math.cos(J.g), s = -Math.sin(J.g); this.pilota = false; this.vel = this.V = 0; const o = [1, -1].map(l => ({ x: J.x - s * 2 * l, z: J.z + c * 2 * l })); Object.assign(this.p, o.find(q => pier(q.x, q.z)) || o[0]); this.y = J.y; }
  // ex, ez: comando de -1 a 1 (lado, frente); corre: Shift ou manche no fim
  passo(dt, ex, ez, corre, devagar, vert = 0) {
    this.t += dt; this.dta += dt; this.mexeu += dt; const e = this.jogo.e, p = this.p, cansado = e.energia <= 0, C = e.carro, vs = this.jogo.malha.vs, t = U.uT.value; let agua = 0;
    if (this.pilota) {
      const J = e.jet, c = Math.cos(J.g), s = -Math.sin(J.g), perto = this.cidade.cascos.filter(b => Math.abs(b[0] - J.x) < 24 && Math.abs(b[1] - J.z) < 24).concat(this.veic.cascos), n = Math.ceil(dt / 0.017); let tapa = 0; for (let i = 0; i < n; i++) tapa = Math.max(tapa, passoJet(J, dt / n, ex, ez, t + dt * i / n, perto));
      this.vel = J.vel; p.x = J.x; p.z = J.z; p.g = J.g; this.y = J.y; const v = Math.abs(J.vel), k = v / JET.vmax, gota = (...a) => this.gotas.push(a);
      if (J.ar < 0.1) { // jato atrás, leque dos dois lados da proa e mais água do lado de dentro da curva
        gota(J.x - c * 1.5, J.y + 0.1, J.z - s * 1.5, J.vx * 0.45 - c * 2, 1.2 + 4.2 * k * Math.max(0.2, ez), J.vz * 0.45 - s * 2, dt * (25 + 420 * k), 0.5 + k);
        for (const l of [-1, 1]) gota(J.x + c * 0.5 - s * 0.5 * l, J.y + 0.05, J.z + s * 0.5 + c * 0.5 * l, J.vx * 0.6 - s * l * 4.4 * k, 0.6 + 2 * k, J.vz * 0.6 + c * l * 4.4 * k, dt * 260 * k * k * (1 + Math.max(0, ex * l) * 2.2), 0.5);
      }
      if (tapa) for (const l of [-1, 1]) gota(J.x + c * 0.6, J.y, J.z + s * 0.6, J.vx * 0.5 - s * l * 3, 1.4 + tapa * 0.5, J.vz * 0.5 + c * l * 3, 30 + tapa * 26, 1.6);
      if (this.mexeu > 1.2 && v > 1.5) this.cam.g += volta(this.cam.g, Math.atan2(-Math.cos(J.g), Math.sin(J.g))) * Math.min(1, dt * 2.4);
    } else if (this.dirige) {
      const vm = CARROS[C.m].vmax * (cansado ? 0.6 : 1), v = this.vel; let a = ez * v < 0 ? ez * 16 : ez * (ez > 0 ? 6.5 : 4) * Math.max(0, 1 - Math.abs(v) / (ez > 0 ? vm : 7)); if (!ez) a = -Math.sign(v) * Math.min(Math.abs(v) / dt, 2.2);
      this.vel += a * dt; this.roda += (ex * (0.62 / (1 + (v / 13) ** 2)) - this.roda) * Math.min(1, dt * 7); const X0 = C.x, Z0 = C.z; C.g -= this.vel / 2.75 * Math.tan(this.roda) * dt; C.x += Math.cos(C.g) * this.vel * dt; C.z -= Math.sin(C.g) * this.vel * dt;
      for (const w of this.rodas(C)) {
        const x = w.x, z = w.z; let b = this.afasta(w, 0.95);
        for (const o of vs) if (o.px !== undefined && Math.abs(o.px - w.x) < 9 && Math.abs(o.pz - w.z) < 9) for (const u of this.rodas({ x: o.px, z: o.pz, g: o.g })) { const f = o.dono ? 2.2 : 1, dx = w.x - (o.px + (u.x - o.px) * f), dz = w.z - (o.pz + (u.z - o.pz) * f), D = Math.hypot(dx, dz) || 1; if (D < 1.95) { w.x += dx / D * (1.95 - D); w.z += dz / D * (1.95 - D); b = true; } }
        if (b) { const mx = w.x - x, mz = w.z - z; C.x += mx; C.z += mz; const m = Math.hypot(mx, mz), fr = m ? Math.abs(mx * Math.cos(C.g) - mz * Math.sin(C.g)) / m : 0; this.vel *= 1 - Math.min(1, dt * (3 + 40 * fr)); if (w.k) C.g += (mx * -Math.sin(C.g) - mz * Math.cos(C.g)) / w.k * 0.4; }
      }
      if (this.seca(C, X0, Z0)) this.vel *= 1 - Math.min(1, dt * 9);
      p.x = C.x; p.z = C.z; p.g = C.g; if (this.mexeu > 1.2 && Math.abs(this.vel) > 1) this.cam.g += volta(this.cam.g, Math.atan2(-Math.cos(C.g), Math.sin(C.g))) * Math.min(1, dt * 2.6);
    } else {
      // anda por padrão; correndo, sai num trote e só depois dispara. O corpo tem peso: o giro e a arrancada sobem e descem aos poucos
      const m = Math.min(1, Math.hypot(ex, ez)), nadando = this.nado > 0.5; this.pressa = corre && m > 0.5 && this.V > 2.6 ? this.pressa + dt : 0;
      const quer = m < 0.08 ? 0 : cansado ? 1.1 : nadando ? (this.sub ? corre ? 3 : 1.9 : corre ? 2.5 : 1.5) : corre ? (this.pressa > 1.3 ? 6 : 3.5) : devagar || m < 0.6 ? 1 : 1.55, V0 = this.V; let v = 0;
      if (quer) {
        const alvo = Math.atan2(ex * Math.sin(this.cam.g) + ez * Math.cos(this.cam.g), ex * Math.cos(this.cam.g) - ez * Math.sin(this.cam.g)), d = volta(p.g, alvo), w = prende(11 - V0 * 0.8, 6.5, 11), q = (this.om - w * d) * dt, s = Math.exp(-w * dt); // mola sem balanço até o rumo pedido
        this.om = prende((this.om - w * q) * s, -7, 7); p.g = Math.abs(this.om) < 7 ? alvo + (q - d) * s : p.g + this.om * dt; v = quer * Math.max(0.1, Math.cos(Math.min(1.5, Math.abs(d) * 0.9))); // meia-volta freia, vira e sai de novo
      } else { this.om *= Math.exp(-dt * 10); p.g += this.om * dt; }
      this.ac += (prende((v - V0) * 6, -9, V0 < 1.6 ? 4.5 : 3.4) - this.ac) * Math.min(1, dt * 16); this.V = Math.max(0, V0 + this.ac * dt); if (!quer && this.V < 0.04) this.V = this.ac = 0;
      const x = p.x, z = p.z; const plano = this.sub ? Math.cos(this.rumo) : 1; p.x += Math.cos(p.g) * this.V * plano * dt; p.z -= Math.sin(p.g) * this.V * plano * dt; this.afasta(p, RAIO);
      for (const w of this.rodas(C)) { const dx = p.x - w.x, dz = p.z - w.z, D = Math.hypot(dx, dz) || 1; if (D < 1.25) { p.x = w.x + dx / D * 1.25; p.z = w.z + dz / D * 1.25; } }
      this.seca(p, x, z, this.anda);
      // da canela em diante a água segura o passo; quando não dá mais pé, nada
      if (terra(p.x, p.z) < 12 && !pier(p.x, p.z)) { const ch = this.chao(p.x, p.z), h = onda(p.x, p.z, t); agua = h - ch; if (ch > NIVEL + 1) agua = 0; if (agua > 0.25 && this.nado < 0.5) { const f = Math.max(0.32, 1 - agua * 0.62), c = 1 - f; p.x -= (p.x - x) * c; p.z -= (p.z - z) * c; } }
      const nada = agua > (this.nado > 0.5 ? 1 : 1.18); this.nado += ((nada ? 1 : 0) - this.nado) * Math.min(1, dt * 5);
      this.mergulho(dt, nada, agua, ez, corre, vert);
      if (agua > 0.1 && this.fundo < 0.5 && this.amp > 0.5 && (this.passada = (this.passada || 0) + dt * this.amp) > (nada ? 0.55 : 0.5)) { this.passada = 0; const c = Math.cos(p.g), s = -Math.sin(p.g), l = this.fase % 1 < 0.5 ? 1 : -1; this.gotas.push([p.x + c * 0.5 - s * 0.3 * l, onda(p.x, p.z, t) + 0.05, p.z + s * 0.5 + c * 0.3 * l, c * this.amp * 0.6, 1 + this.amp * 0.3, s * this.amp * 0.6, nada ? 16 : 8 + this.amp * 7, 0.6]); }
      // o que andou de fato é o que move as pernas: contra a parede ele para
      const real = Math.min(this.V, Math.hypot(p.x - x, p.z - z) / dt / Math.max(0.2, plano)), k = Math.min(1, dt * 12); this.V = Math.min(this.V, real + 1.2); this.amp += (real - this.amp) * k; if (this.amp < 0.04 && !nada) this.fase = 0.2; this.fase += (nada ? this.sub ? 0.18 + this.amp * 0.17 : 0.3 + this.amp * 0.3 : this.ator.cadencia(this.amp, p.m)) * dt;
      const e = Math.min(1, dt * 7); this.lado += (prende(this.om * this.V * 0.06, -0.2, 0.2) - this.lado) * e; this.frente += (prende(this.ac * 0.03, -0.12, 0.11) + Math.max(0, this.V - 3.6) * 0.02 - this.frente) * e; this.folego = prende(this.folego + (this.V > 4.5 ? 0.12 : -0.14) * dt, 0, 1);
      // sem ninguém mexer nela, a câmera volta devagar para trás de quem anda
      if (this.mexeu > 1.1 && this.V > 0.8) this.cam.g += Math.sin(volta(this.cam.g, Math.atan2(-Math.cos(p.g), Math.sin(p.g)))) * dt * (0.5 + this.V * 0.16);
    }
    // degrau e ladeira se acompanham; do cais, da ponte ou do píer se cai de verdade
    if (!this.pilota) { const h = onda(p.x, p.z, t), y = this.nado > 0.02 && agua > 0.9 ? h - 1.42 - this.fundo : this.chao(p.x, p.z); if (y < this.y - 0.5 && !this.dirige) { this.queda += 9.8 * dt; this.y -= this.queda * dt; if (this.y <= y || (y < NIVEL - 0.2 && this.y < h - 1.42)) { if (y < NIVEL - 0.2) this.gotas.push([p.x, h, p.z, 0, 1.5 + this.queda * 0.5, 0, 30 + this.queda * 18, 1.4]); if (y < NIVEL - 1.5) { this.nado = 1; this.fundo = Math.min(1.6, this.queda * 0.2); } this.y = Math.max(this.y, y); this.queda = 0; } } else { this.queda = 0; this.y += (y - this.y) * Math.min(1, dt * 12); } }
    this.jogo.malha.obst = this.pilota || this.nado > 0.5 ? [] : [{ x: p.x, z: p.z, r: this.dirige ? 1.5 : 0.4 }]; if (!this.dirige && Math.hypot(C.x - p.x, C.z - p.z) < 400) this.jogo.malha.obst.push({ x: C.x, z: C.z, r: 0.9 });
    const l = !this.dirige && !this.pilota && this.lote(p.x, p.z, 12.4), meu = l && e.lotes[l.id]?.tipo ? l.id : null; if (meu !== this.jogo.dentro) this.jogo.dentro = meu;
  }
  // por baixo d'água se vai para onde a câmera aponta; C desce, espaço sobe. Sem fôlego o corpo sobe sozinho
  mergulho(dt, nada, agua, ez, corre, vert) {
    const h = this.nivel = onda(this.p.x, this.p.z, U.uT.value), max = Math.max(0, agua - 1); if (nada && !this.sub && vert < 0 && this.ar > 0.25 && max > 0.6) this.mergulha();
    if (!nada) { this.sub = false; this.fundo = Math.max(0, this.fundo - dt * 3); this.rumo *= Math.exp(-dt * 6); this.ar = Math.min(1, this.ar + dt / 5); return; }
    let vy = -1.5; if (this.sub) { const olha = Math.sin(prende(this.cam.i - 0.13, -1.1, 1.1)); vy = olha * ez * this.V - vert * 1.5 + (this.fundo < 1.3 && this.desce_ > 0 ? 1.7 : 0); this.desce_ -= dt; this.ar -= dt / (corre ? 34 : 45); if (this.ar <= 0) { this.ar = 0; this.sub = false; this.jogo.avisa('Sem fôlego: subindo para respirar', 'ruim'); } } else if (this.fundo < 0.3) this.ar = Math.min(1, this.ar + dt / 5);
    this.sobe_ += (vy - this.sobe_) * Math.min(1, dt * 4); const f = prende(this.fundo + this.sobe_ * dt, 0, max); if (f === this.fundo) this.sobe_ = 0; this.fundo = f; if (this.sub && f < 0.25 && this.desce_ < 0) this.sub = false;
    for (const [x, y, z, r] of this.pedras || []) { const p = this.p, a = p.x - x, b = h - 0.12 - this.fundo - y, c = p.z - z, d = Math.hypot(a, b, c), k = r + 0.35 - d; if (k > 0 && d > 0.01) { p.x += a / d * k; p.z += c / d * k; this.fundo = prende(this.fundo - b / d * k, 0, max); } } // não atravessa o recife
    this.rumo += (prende(-this.sobe_ / Math.max(1, this.V), -1.2, 1.2) * (this.fundo > 0.2 ? 1 : 0) - this.rumo) * Math.min(1, dt * 5);
    if (this.fundo > 0.6 && (this.sopro = (this.sopro || 0) - dt) < 0) { this.sopro = 0.12 + Math.random() * (Math.random() < 0.3 ? 1.6 : 0.15); const c = Math.cos(this.p.g), s = -Math.sin(this.p.g); this.gotas.push([this.p.x + c * 0.8, h - this.fundo + 0.1, this.p.z + s * 0.8, 0, 0.9, 0, 2, 0.25, true]); }
  }
  mergulha() { this.sub = true; this.desce_ = 1.2; const { x, z } = this.p; this.gotas.push([x, this.nivel, z, 0, 2, 0, 26, 0.9]); }
  // quem mexe na água em volta: [chave, x, z, raio, empurrão, espuma]
  corpos() {
    const l = [], e = this.jogo.e, J = e.jet; if (J?.x !== undefined && J.ar < 0.1) { const k = Math.min(1, Math.abs(J.vel || 0) / 14), c = Math.cos(J.g), s = -Math.sin(J.g); l.push(['jet', J.x + c * 0.4, J.z + s * 0.4, 0.8, 0.012 + 0.05 * k, 0.02 * k], ['jato', J.x - c * 1.5, J.z - s * 1.5, 0.42 + 0.25 * k, 0.03 * k, 0.04 + 0.3 * k]); }
    if (!this.pilota && !this.dirige && this.fundo < 0.6 && terra(this.p.x, this.p.z) < 3 && this.y < NIVEL + 0.2) { const k = Math.min(1, this.amp / 2), c = Math.cos(this.p.g), s = -Math.sin(this.p.g); l.push(['eu', this.p.x, this.p.z, 0.34, 0.002 + 0.007 * k, 0.05 * k]); if (this.nado > 0.5) l.push(['pes', this.p.x - c * 0.9, this.p.z - s * 0.9, 0.26, 0.008 * k, 0.11 * k]); }
    return l;
  }
  // câmera atrás do ombro, que encosta nas paredes em vez de atravessar
  camera(cam, dt, salto) {
    const { p, cam: c } = this, V = this.dirige || this.pilota, sk = salto || V || Math.hypot(p.x - this.sx, p.z - this.sz) > 4 ? 1 : 1 - Math.exp(-dt * 9); this.sx += (p.x - this.sx) * sk; this.sz += (p.z - this.sz) * sk; c.i = prende(c.i, -0.22 - 0.85 * Math.min(1, this.fundo), 1.2); c.d = prende(c.d, 2, 14); const D = this.pilota ? c.d + 1.6 : this.dirige ? c.d + 4.9 : c.d + (this.puxa = (this.puxa || 0) + (Math.max(0, this.amp - 3) * 0.2 - (this.puxa || 0)) * Math.min(1, dt * 2.5)), ay = (this.pilota ? this.yc = (this.yc ?? this.y) + (this.y - (this.yc ?? this.y)) * (salto ? 1 : Math.min(1, dt * 5)) : this.y + 0.25 * this.nado - 0.35 * Math.min(1, this.fundo)) + (this.pilota ? 1.35 : V ? 1.9 : 1.62 + Math.sin(this.fase * 4 * Math.PI) * 0.009 * Math.min(4, this.amp)), ci = Math.cos(c.i), d = [Math.sin(c.g) * ci, Math.sin(c.i), Math.cos(c.g) * ci]; let m = D;
    const lado = V ? 0 : 0.44 * Math.min(1, D / 3), ox = this.sx + Math.cos(c.g) * lado, oz = this.sz - Math.sin(c.g) * lado, F = 0.22;
    for (const [a, b, u, v, h, y = 0] of this.solidos(p.x, p.z)) {
      if (!y && h < 1.7) continue; let t0 = 0, t1 = m;
      for (const [o, e, q, w] of [[ox, d[0], a - F, b + F], [ay, d[1], y - F, h + F], [oz, d[2], u - F, v + F]]) { if (Math.abs(e) < 1e-6) { if (o < q || o > w) t1 = -1; continue; } const g = (q - o) / e, j = (w - o) / e; t0 = Math.max(t0, Math.min(g, j)); t1 = Math.min(t1, Math.max(g, j)); }
      if (t1 > t0 && t0 > 0) m = Math.min(m, t0);
    }
    const xc = ox + d[0] * m, zc = oz + d[2] * m, ag = terra(xc, zc) < 4 ? onda(xc, zc, U.uT.value) + 0.35 : -99, baixo = !V && this.fundo > 0.9, base = baixo ? altura(xc, zc) + 0.4 : Math.max(this.nado > 0.3 || this.pilota ? -99 : this.y + 0.25, ag); if (baixo) for (const [x, y, z, r] of this.pedras || []) { const a = x - ox, b = y - ay, c = z - oz, t = a * d[0] + b * d[1] + c * d[2], q = a * a + b * b + c * c - t * t, R = r + 0.3; if (t > 0 && q < R * R) { const e = t - Math.sqrt(R * R - q); if (e > 0) m = Math.min(m, e); } } if (baixo && d[1] > 0) m = Math.min(m, Math.max(0.6, this.nivel - 0.4 - ay) / d[1]); if (d[1] < 0) m = Math.min(m, Math.max(0.5, ay - base) / -d[1]); m = Math.max(0.5, m); this.dc = salto || m < this.dc ? m : this.dc + (m - this.dc) * Math.min(1, dt * 4);
    // a lente fica de um lado ou do outro da linha d'água
    cam.position.set(ox + d[0] * this.dc, ay + d[1] * this.dc, oz + d[2] * this.dc); { const q = cam.position; if (terra(q.x, q.z) < 2) { const w = onda(q.x, q.z, U.uT.value); q.y = baixo ? Math.min(q.y, w - 0.35) : Math.max(q.y, w + 0.3); } }
    cam.lookAt(ox - d[0] * 20, ay - d[1] * 20, oz - d[2] * 20); cam.updateMatrixWorld(); U.uEu.value.set(p.x, this.y + 1.1, p.z);
  }

  // gente à vista: jogador, pedestres, fregueses e equipes
  gente(dt, foco, cam, naRua) {
    const { predios, jogo } = this, h = jogo.hora, G = this.povo; G.comeca(dt, cam.position);
    if (this.fino) G.capricha(this.p.m);
    let eu = false;
    if (naRua && this.pilota) { const J = jogo.e.jet; G.poe(J.x, J.y, J.z, J.g, 2, 0, 0, 'pilota', this.p.m, -J.p, -J.r); }
    else if (naRua && !this.dirige && this.dc > 0.9) {
      eu = true; const { p, cam: c } = this, dt = this.dta; let agua;
      if (this.nado > 0.01) { const m = Math.min(1, dt * 3.5); this.deita = (this.deita || 0) + (Math.min(1, this.amp / 1.1) * (this.sub ? 0.7 : 1) + (this.sub ? 0.3 : 0) - (this.deita || 0)) * m; this.peito = (this.peito || 0) + ((this.fundo > 0.5 ? 1 : 0) - (this.peito || 0)) * m; const a = 0.12 + 1.38 * this.deita - this.rumo * this.deita; agua = { k: this.nado, deita: this.deita, fundo: this.peito, a, y: this.nivel - 0.47 + 0.35 * this.deita - this.fundo }; } else this.deita = this.peito = 0;
      this.ator.poe(dt, p.m, p, this.y, this.amp, this.fase, this.frente, this.lado, this.om, volta(p.g, Math.atan2(Math.cos(c.g), -Math.sin(c.g))), c.i - 0.13, this.folego, (x, z) => this.chao(x, z), agua);
    }
    if (!eu) this.ator.esconde(); this.dta = 0;
    const [fc, fl] = quadraDe(foco.x, foco.z), rua = h < 6 ? 0.2 : h > 22 ? 0.4 : 1, cheias = {};
    for (const a of this.andam) if (a.loja !== null) cheias[a.loja] = (cheias[a.loja] || 0) + 1;
    const vaga = id => { const v = predios.v[id]; return v?.in && v.f.gente && (cheias[id] || 0) < 3 + v.f.nivel * 2 && this.abre(v.f.tipo, h) ? v : null; };
    for (const [i, a] of this.andam.entries()) {
      if (a.loja !== null) {
        const v = predios.v[a.loja], l = LOTES[a.loja]; if (!v?.in || !v.in.visible || Math.hypot(l.x - foco.x, l.z - foco.z) > 130) { a.loja = null; a.c = -99; }
        else { this.freguesia(a, v, l, dt); continue; }
      }
      if (Math.abs(a.c - fc) > 2 || Math.abs(a.l - fl) > 2) { a.c = prende(fc + Math.floor(this.r() * 5) - 2, 0, NC - 1); a.l = prende(fl + Math.floor(this.r() * 5) - 2, 0, NL - 1); a.s = this.r() * VOLTA; if (!urbana(a.c, a.l)) a.c = -99; }
      if (a.c < 0) continue;
      if (i > this.andam.length * rua) continue;
      const x0 = laco(a.s)[0]; a.s += a.v * a.sen * dt; a.f += G.cadencia(a.v, a.k) * dt; const [x, z, dx, dz] = laco(a.s), X = XS[a.c] + 40 + x, Z = ZS[a.l] - 40 + z;
      if (dx) for (const l of porQuadra[a.c + ',' + a.l] || []) if ((l.lz ? -1 : 1) === dx && (XS[a.c] + 40 + x0 - l.x) * (X - l.x) <= 0 && x0 !== x && this.r() < 0.5) { const v = vaga(l.id); if (v) { a.loja = l.id; cheias[l.id] = (cheias[l.id] || 0) + 1; a.lx = 0; a.lz = 14.2; a.n = 2 + Math.floor(this.r() * 3); a.via = []; a.para = 0; } }
      const gi = Math.atan2(-dz * a.sen, dx * a.sen); a.g = Math.abs(volta(a.g ?? gi, gi)) > 2 ? gi : (a.g ?? gi) + volta(a.g ?? gi, gi) * Math.min(1, dt * 5); if (a.loja === null) G.poe(X, 0.15, Z, a.g, a.k, a.f, a.v);
    }
    if (h > 7 && h < 18.5) for (const [i, [x, y, z, g]] of this.cidade.banhistas.entries()) if (Math.abs(x - foco.x) < 90 && Math.abs(z - foco.z) < 90) G.poe(x, y, z, g, i + 40, 0, 0, i % 3 ? 'conversa' : 'para');
    for (const id in predios.v) { // equipe no posto e quem usa os aparelhos
      const v = predios.v[id]; if (!v.in?.visible) continue; const l = LOTES[id], s = l.lz ? -1 : 1, g = l.frente, at = this.abre(v.f.tipo, h);
      if (at) v.q.postos.slice(0, v.f.gente).forEach(([x, z, r, m, se], i) => G.poe(l.x + x * s, PISO, l.z + z * s, r + g, +id * 7 + i, 0, 0, se ? 'senta' : m && i % 3 < 2 ? 'atende' : 'conversa', (UNIFORME[v.f.tipo] || [0, 5, 7, 11, 8])[(+id + i) % (UNIFORME[v.f.tipo]?.length || 5)]));
      if (at && v.f.gente) v.q.pontos.forEach((q, i) => { if (q.length > 2 && i % 2) G.poe(l.x + q[0] * s, PISO + 0.2, l.z + q[1] * s, q[2] + g, +id + i * 3, this.povo.t * 1.3 + i * 0.3, 3.05); });
    }
    G.termina();
  }
  abre(tipo, h) { const [a, b] = OBRAS[tipo].hora || [7, 22]; return h >= a && h < b; }
  // entra pela porta, para em alguns pontos, passa no caixa e volta para a calçada
  freguesia(a, v, l, dt) {
    const s = l.lz ? -1 : 1, livres = v.q.pontos.filter(q => q.length < 3); let anda = 0;
    if (a.para > 0) a.para -= dt;
    else if (!a.via.length) {
      if (a.n < 0) { a.loja = null; const X = l.x - XS[l.c] - 40; a.c = l.c; a.l = l.r; a.s = s > 0 ? X + LX : 2 * LX + 2 * LZ + LX - X; return; }
      const g = this.gx[v.dk] ??= grade([...v.sol, ...v.q.sol]), al = a.n === 0 || !livres.length ? [0, 14.2] : livres[Math.floor(this.r() * livres.length)]; a.via = caminho(g, [a.lx, a.lz], [al[0] + (a.n ? (this.r() - 0.5) * 0.8 : 0), al[1]]); a.n--; if (!a.via.length) a.para = 2; a.chega = true;
    }
    if (a.para <= 0 && a.via.length) { const [x, z] = a.via[0], dx = x - a.lx, dz = z - a.lz, D = Math.hypot(dx, dz), m = a.v * 0.85 * dt; a.g = Math.atan2(-dz, dx); if (D <= m) { a.lx = x; a.lz = z; a.via.shift(); if (!a.via.length && a.n >= 0) a.para = 3 + this.r() * 9; } else { a.lx += dx / D * m; a.lz += dz / D * m; } a.f += this.povo.cadencia(a.v * 0.85, a.k) * dt; anda = a.v * 0.85; }
    this.povo.poe(l.x + a.lx * s, a.lz < 12.6 ? PISO : 0.15, l.z + a.lz * s, (a.g || 0) + l.frente, a.k, a.f, anda, a.k % 3 ? 'para' : 'conversa');
  }
}
