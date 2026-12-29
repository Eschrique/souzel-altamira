// O jogador na rua: anda, dirige, entra nas lojas. Também cuida dos pedestres, fregueses e funcionários à vista
import * as T from './vendor/three.module.min.js';
import { XS, ZS, MX, NX, NZ, LOTES, CENTRO, FORNECEDOR, CASA, urbana } from './malha.js';
import { pisavel, altura, distCidade, distEstrada } from './mapa.js';
import { CARROS, OBRAS } from './economia.js';
import { Gente, UNIFORME } from './pessoa.js';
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
    e.eu ??= { x: CASA.x, z: CASA.porta - 1.6, g: Math.PI * 0.9 }; if (!pisavel(e.eu.x, e.eu.z)) Object.assign(e.eu, { x: CASA.x, z: CASA.porta - 1.6 }); e.carro ??= { m: 0 }; if (e.carro.x === undefined || !pisavel(e.carro.x, e.carro.z)) Object.assign(e.carro, { x: 90, z: -203, g: 0 });
    this.p = e.eu; this.dirige = false; this.vel = 0; this.V = 0; this.frente = this.lado = 0; this.fase = 0; this.amp = 0; this.roda = 0;
    this.cam = { g: -1.25, i: 0.16, d: 4.6 }; this.mexeu = 9; this.sx = this.p.x; this.sz = this.p.z; this.dc = 4.6; this.y = 0.15; this.t = 0;
    this.povo = new Gente(cena, pessoas, 48); this.fino = q.fino; e.eu.m ??= 1; this.gx = {};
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
  // volta para onde estava se o passo cai na água ou no morro, deslizando pela margem
  seca(o, x, z) { if (pisavel(o.x, o.z)) return false; const a = o.x, b = o.z; if (pisavel(a, z)) o.z = z; else if (pisavel(x, b)) o.x = x; else { o.x = x; o.z = z; } return true; }
  rodas(c) { const a = Math.cos(c.g), b = -Math.sin(c.g); return [1.45, 0, -1.45].map(k => ({ x: c.x + a * k, z: c.z + b * k, k })); }
  chao(x, z) { if (distEstrada(x, z) < 12.4) return 0.03; if (distCidade(x, z) > 0.5) return altura(x, z); if (z > -41) return 0.02; const [c, l] = quadraDe(x, z); if (!urbana(c, l)) return 0; if (Math.abs(x - XS[c] - 40) > 34 || Math.abs(z - ZS[l] + 40) > 31) return 0; const o = this.lote(x, z, 12.6); return o && this.predios.v[o.id]?.loja ? PISO : 0.15; }
  lote(x, z, frente = 16) { const [c, l] = quadraDe(x, z); return (porQuadra[c + ',' + l] || []).find(o => { const s = o.lz ? -1 : 1, d = (z - o.z) * s; return Math.abs(x - o.x) < 15.3 && d > -13 && d < frente; }); }

  // o que a tecla de ação faz agora: [texto, tipo, valor]
  acao() {
    if (this.dirige) return Math.abs(this.vel) < 4 ? ['Sair do carro', 'sai'] : null;
    const { x, z } = this.p, c = this.jogo.e.carro; if (Math.hypot(x - c.x, z - c.z) < 3.1) return [`Dirigir ${CARROS[c.m].nome}`, 'carro'];
    if (Math.hypot(x - CASA.x, z - CASA.porta) < 4) return ['Dormir até as 7 h', 'dorme'];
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
  // ex, ez: comando de -1 a 1 (lado, frente); corre: Shift ou manche no fim
  passo(dt, ex, ez, corre, devagar) {
    this.t += dt; this.mexeu += dt; const e = this.jogo.e, p = this.p, cansado = e.energia <= 0, C = e.carro, vs = this.jogo.malha.vs;
    if (this.dirige) {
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
      // anda, trota ou corre. O corpo vira primeiro e o passo segue o corpo: nada de deslizar de lado
      const m = Math.min(1, Math.hypot(ex, ez)), quer = m < 0.08 ? 0 : cansado ? 1.15 : corre ? 5.6 : devagar || m < 0.6 || this.y > 0.24 && this.lote(p.x, p.z, 12.4) ? 1.45 : 3, V0 = this.V; let gira = 0;
      if (quer) {
        const alvo = Math.atan2(ex * Math.sin(this.cam.g) + ez * Math.cos(this.cam.g), ex * Math.cos(this.cam.g) - ez * Math.sin(this.cam.g)), d = volta(p.g, alvo), teto = V0 < 0.4 ? 13 : 10.5 - V0 * 0.9; gira = prende(d * 9, -teto, teto); if (Math.abs(gira * dt) > Math.abs(d)) gira = d / dt; p.g += gira * dt;
        const v = quer * Math.max(0.12, Math.cos(Math.min(1.5, Math.abs(d)))); this.V += prende(v - this.V, -10 * dt, (V0 < 1.5 ? 6.5 : 4.5) * dt);
      } else this.V = Math.max(0, this.V - 9 * dt);
      const x = p.x, z = p.z; p.x += Math.cos(p.g) * this.V * dt; p.z -= Math.sin(p.g) * this.V * dt; this.afasta(p, RAIO);
      for (const w of this.rodas(C)) { const dx = p.x - w.x, dz = p.z - w.z, D = Math.hypot(dx, dz) || 1; if (D < 1.25) { p.x = w.x + dx / D * 1.25; p.z = w.z + dz / D * 1.25; } }
      this.seca(p, x, z);
      // o que andou de fato é o que move as pernas: contra a parede ele para
      const real = Math.min(this.V, Math.hypot(p.x - x, p.z - z) / dt), k = Math.min(1, dt * 12); this.V = Math.min(this.V, real + 1.2); this.amp += (real - this.amp) * k; if (this.amp < 0.04) this.fase = 0.2; this.fase += this.povo.cadencia(this.amp, 2, p.m) * dt;
      const e = Math.min(1, dt * 7); this.lado += (prende(gira * this.V * 0.011, -0.17, 0.17) - this.lado) * e; this.frente += (prende((this.V - V0) / dt * 0.014, -0.09, 0.09) + Math.max(0, this.V - 3.2) * 0.022 - this.frente) * e;
      // sem ninguém mexer nela, a câmera volta devagar para trás de quem anda
      if (this.mexeu > 1.1 && this.V > 0.8) this.cam.g += Math.sin(volta(this.cam.g, Math.atan2(-Math.cos(p.g), Math.sin(p.g)))) * dt * (0.5 + this.V * 0.16);
    }
    this.y += (this.chao(p.x, p.z) - this.y) * Math.min(1, dt * 12);
    this.jogo.malha.obst = [{ x: p.x, z: p.z, r: this.dirige ? 1.5 : 0.4 }]; if (!this.dirige && Math.hypot(C.x - p.x, C.z - p.z) < 400) this.jogo.malha.obst.push({ x: C.x, z: C.z, r: 0.9 });
    const l = !this.dirige && this.lote(p.x, p.z, 12.4), meu = l && e.lotes[l.id]?.tipo ? l.id : null; if (meu !== this.jogo.dentro) this.jogo.dentro = meu;
  }
  // câmera atrás do ombro, que encosta nas paredes em vez de atravessar
  camera(cam, dt, salto) {
    const { p, cam: c } = this, sk = salto || this.dirige || Math.hypot(p.x - this.sx, p.z - this.sz) > 4 ? 1 : 1 - Math.exp(-dt * 11); this.sx += (p.x - this.sx) * sk; this.sz += (p.z - this.sz) * sk; c.i = prende(c.i, -0.22, 1.2); c.d = prende(c.d, 2, 14); const D = this.dirige ? c.d + 4.2 : c.d, ay = this.y + (this.dirige ? 1.9 : 1.62 + Math.sin(this.fase * 4 * Math.PI) * 0.012 * Math.min(3, this.amp)), ci = Math.cos(c.i), d = [Math.sin(c.g) * ci, Math.sin(c.i), Math.cos(c.g) * ci]; let m = D;
    const lado = this.dirige ? 0 : 0.38 * Math.min(1, D / 3), ox = this.sx + Math.cos(c.g) * lado, oz = this.sz - Math.sin(c.g) * lado, F = 0.22;
    for (const [a, b, u, v, h, y = 0] of this.solidos(p.x, p.z)) {
      if (!y && h < 1.7) continue; let t0 = 0, t1 = m;
      for (const [o, e, q, w] of [[ox, d[0], a - F, b + F], [ay, d[1], y - F, h + F], [oz, d[2], u - F, v + F]]) { if (Math.abs(e) < 1e-6) { if (o < q || o > w) t1 = -1; continue; } const g = (q - o) / e, j = (w - o) / e; t0 = Math.max(t0, Math.min(g, j)); t1 = Math.min(t1, Math.max(g, j)); }
      if (t1 > t0 && t0 > 0) m = Math.min(m, t0);
    }
    if (d[1] < 0) m = Math.min(m, (ay - this.y - 0.25) / -d[1]); m = Math.max(0.5, m); this.dc = salto || m < this.dc ? m : this.dc + (m - this.dc) * Math.min(1, dt * 4);
    cam.position.set(ox + d[0] * this.dc, ay + d[1] * this.dc, oz + d[2] * this.dc); cam.lookAt(ox - d[0] * 20, ay - d[1] * 20, oz - d[2] * 20); cam.updateMatrixWorld();
  }

  // gente à vista: jogador, pedestres, fregueses e equipes
  gente(dt, foco, cam, naRua) {
    const { predios, jogo } = this, h = jogo.hora, G = this.povo; G.comeca(dt, cam.position);
    if (this.fino) G.capricha(this.p.m);
    if (naRua && !this.dirige && this.dc > 0.9) G.poe(this.p.x, this.y, this.p.z, this.p.g, 2, this.fase, this.amp, 'para', this.p.m, this.frente, this.lado);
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
