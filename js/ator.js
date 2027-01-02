// O corpo do jogador, montado osso a osso a cada quadro: mistura os movimentos gravados, prende o pé no chão enquanto pisa,
// dá passinhos para girar e parar, acompanha degrau e olha para onde a câmera aponta
import * as T from './vendor/three.module.min.js';
import { mul, deQuat, vira, dobra, suave, posador, nado } from './pessoa.js';

const TAU = Math.PI * 2, PASSOS = ['ginga', 'rapido', 'trote', 'corre', 'pique'], GESTOS = ['olha', 'solta'], prende = (v, a, b) => Math.min(b, Math.max(a, v)), volta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Ator {
  constructor(cena, povo) { Object.assign(this, { cena, povo, m: {}, t: 0, quieto: 0, gesto: null, wg: 0, olho: 0, pende: 0, torce: 0, baixo: 0, uNivel: { value: new T.Vector2() }, A: new T.Matrix4(), V: new T.Vector3(), o: new T.Object3D() }); this.pes = [0, 1].map(() => ({ x: 0, z: 0, g: 0, ox: 0, oz: 0, og: 0, oy: 0, preso: false, s: -1 })); }
  // a malha deste modelo, com uma textura de ossos só dela, de uma linha
  modelo(i) {
    if (this.i === i) return this.m[i]; for (const k in this.m) this.m[k].malha.visible = this.m[k].agua.visible = false; this.i = i; for (const p of this.pes) Object.assign(p, { preso: false, s: -1, ox: 0, oz: 0, og: 0 });
    return this.m[i] ??= (() => {
      const { D, bin, m } = this.povo.dados[i], M = this.povo.mods[i], K = D[m.g], nb = D.pais.length, pega = (A, [o, n]) => new A(bin, o, n), bind = pega(Float32Array, m.bind), s = bind[1] / K.base, nome = D.ossos.map(n => n.replace('Bip01_', '')), clipe = {};
      for (const c of ['para', ...PASSOS, ...GESTOS]) clipe[c] = { n: K[c].n, fps: K[c].fps, q: pega(Int16Array, K[c].q), h: pega(Float32Array, K[c].h) };
      const f = new Float32Array(nb * 12), tO = new T.DataTexture(f, nb * 3, 1, T.RGBAFormat, T.FloatType), mat = M.cria({ tO: { value: tO }, uO: { value: new T.Vector2(nb * 3, 1) } }), g = new T.BufferGeometry(), de = M.lod[0].o.geometry;
      for (const k in de.attributes) if (k !== 'iF') g.setAttribute(k, de.attributes[k]); g.setIndex(de.index); g.setAttribute('iF', new T.InstancedBufferAttribute(new Float32Array([0.5, 0.5, 0, 0]), 4));
      const malha = new T.InstancedMesh(g, mat.cor, 1); malha.customDepthMaterial = mat.som; malha.frustumCulled = false; malha.castShadow = malha.receiveShadow = true; malha.setColorAt(0, new T.Color(1, 1, 1)); this.cena.add(malha);
      // o que está embaixo d'água aparece através dela: a mesma malha, só onde algo (a água) a cobre, tingida pela profundidade
      const ma = M.cria({ tO: { value: tO }, uO: { value: new T.Vector2(nb * 3, 1) } }).cor, antes = ma.onBeforeCompile; ma.transparent = true; ma.side = T.FrontSide; ma.depthFunc = T.GreaterDepth; ma.depthWrite = false;
      ma.onBeforeCompile = sh => { antes(sh); sh.uniforms.uNivel = this.uNivel; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uNivel;').replace('#include <fog_fragment>', '#include <fog_fragment>\n{float f=uNivel.x-vMundo.y;if(f<0.)discard;gl_FragColor.rgb*=exp(-f*vec3(1.5,.45,.3));gl_FragColor.a=uNivel.y*.85*exp(-f*.95);}'); }; ma.customProgramCacheKey = () => 'molhado';
      const agua = new T.InstancedMesh(g, ma, 1); agua.instanceMatrix = malha.instanceMatrix; agua.instanceColor = malha.instanceColor; agua.frustumCulled = agua.visible = false; agua.renderOrder = 3; this.cena.add(agua);
      const ix = n => nome.indexOf(n), r = { malha, agua, mat: mat.cor, tO, f, clipe, nb, pais: D.pais, bind, inv: pega(Float32Array, m.inv), s, L: Array.from({ length: nb }, () => new Float64Array(12)), M: Array.from({ length: nb }, () => new Float64Array(12)), Q: new Float64Array(nb * 4), h: [0, 0, 0], ix,
        pernas: ['L', 'R'].map(l => ['Thigh', 'Calf', 'Foot', 'Toe0'].map(o => ix(`${l}_${o}`))), pose: posador(D, bind), passos: PASSOS.map(c => { const { n, fps, passo } = K[c], e = s; return { c, v: passo * fps / n * e, L: passo * e }; }) };
      r.Q.fill(0); this.soma(r, 'para', 0, 1); this.ergue(r, {}); r.chao = r.pernas.map(p => [r.M[p[2]][10], r.M[p[3]][10]]); return r;
    })();
  }
  cadencia(v, i) { return v < 0.02 ? 0 : v / this.povo.mistura(this.modelo(i), v)[3]; }
  // soma o quadro f do movimento c, com peso w, na pose que está sendo montada
  soma(r, c, f, w) {
    if (w < 0.001) return; const { n, q, h } = r.clipe[c], a = ((f % n) + n) % n, i = Math.floor(a), j = (i + 1) % n, t = a - i, Q = r.Q;
    for (let b = 0; b < r.nb; b++) {
      const k = b * 4, A = (i * r.nb + b) * 4, B = (j * r.nb + b) * 4, d = q[A] * q[B] + q[A + 1] * q[B + 1] + q[A + 2] * q[B + 2] + q[A + 3] * q[B + 3] < 0 ? -t : t; let x = q[A] * (1 - t) + q[B] * d, y = q[A + 1] * (1 - t) + q[B + 1] * d, z = q[A + 2] * (1 - t) + q[B + 2] * d, u = q[A + 3] * (1 - t) + q[B + 3] * d;
      const l = w / Math.hypot(x, y, z, u) * (x * Q[k] + y * Q[k + 1] + z * Q[k + 2] + u * Q[k + 3] < 0 ? -1 : 1); Q[k] += x * l; Q[k + 1] += y * l; Q[k + 2] += z * l; Q[k + 3] += u * l;
    }
    for (let e = 0; e < 3; e++) r.h[e] += (h[i * 3 + e] * (1 - t) + h[j * 3 + e] * t) * r.s * w;
  }
  // da raiz às pontas; `extra` acrescenta [frente, giro, tombo] a alguns ossos
  ergue(r, extra, P, k) {
    for (let b = 0; b < r.nb; b++) {
      const k = b * 4, Q = r.Q, n = 1 / Math.hypot(Q[k], Q[k + 1], Q[k + 2], Q[k + 3]), l = r.L[b], m = r.M[b]; deQuat(Q[k] * n, Q[k + 1] * n, Q[k + 2] * n, Q[k + 3] * n, l);
      if (!b) { l[9] = r.h[0]; l[10] = r.h[1]; l[11] = r.h[2]; m.set(l); continue; } l[9] = r.bind[b * 7]; l[10] = r.bind[b * 7 + 1]; l[11] = r.bind[b * 7 + 2]; mul(r.M[r.pais[b]], l, m); const e = extra[b]; if (e) gira(m, e[0], e[1], e[2]); if (P) r.pose(r.M, P, b, 0, {}, k);
    }
    r.Q.fill(0); r.h.fill(0);
  }
  molhado(k, y) { const r = this.m[this.i]; if (!r) return; r.agua.visible = k > 0.02 && r.malha.visible; this.uNivel.value.set(y ?? 0, k); if (r.agua.material.map !== r.mat.map) { r.agua.material.map = r.mat.map; r.agua.material.normalMap = r.mat.normalMap; } }
  esconde() { if (this.i !== undefined) this.m[this.i].malha.visible = false; for (const p of this.pes) p.preso = false; }
  // agua, quando nada: {k: quanto já nada, deita, fundo, a: inclinação do corpo, y: altura do meio do corpo}
  // p: {x, z, g}; y é o chão sob o corpo; olhar e mira: giro e inclinação do olhar; chao(x, z): altura do piso
  poe(dt, i, p, y, v, fase, frente, lado, om, olhar, mira, folego, chao, agua) {
    const r = this.modelo(i), base = this.povo.mods[i].mat, k = (n, q) => Math.min(1, dt * n) * q; if (r.mat.map !== base.map) { r.mat.map = base.map; r.mat.normalMap = base.normalMap; } this.t += dt; r.malha.visible = true;
    // parado há um tempo, olha em volta ou solta os braços
    const para = v < 0.06; this.quieto = para ? this.quieto + dt : 0; if (!this.gesto && this.quieto > (this.espera ??= 6 + Math.random() * 8)) { this.gesto = { c: GESTOS[Math.random() * 2 | 0], t: 0 }; this.espera = undefined; this.quieto = 0; }
    if (this.gesto) { const G = this.gesto, q = r.clipe[G.c], dura = q.n / q.fps; G.t += dt; const alvo = para && G.t < dura - 0.45; this.wg += prende((alvo ? 1 : 0) - this.wg, -dt * (para ? 2.2 : 6), dt * 2.2); if (!alvo && this.wg <= 0.001) { this.gesto = null; this.wg = 0; } }
    const [a, b, w] = v < 0.02 ? [null, null, 0] : this.povo.mistura(r, v), anda = a ? 1 : w, calmo = (1 - anda) * (1 - this.wg), passo = (c, e) => this.soma(r, c, fase * r.clipe[c].n, e);
    this.soma(r, 'para', this.t * r.clipe.para.fps, calmo); if (this.gesto) this.soma(r, this.gesto.c, Math.min(this.gesto.t * r.clipe[this.gesto.c].fps, r.clipe[this.gesto.c].n - 1.01), (1 - anda) * this.wg); if (a) { passo(a, 1 - w); passo(b, w); } else if (b) passo(b, w);
    // cabeça e peito vão na frente do corpo: primeiro se olha, depois se vira
    const o = Math.abs(olhar) > 2.1 ? 0 : prende(olhar, -1.15, 1.15) * (1 - this.wg); this.olho += k(4.5, o + prende(om * 0.05, -0.2, 0.2) - this.olho); this.pende += k(4.5, prende(mira, -0.35, 0.3) - this.pende); this.torce += k(7, prende(om * 0.045, -0.2, 0.2) - this.torce);
    const ar = Math.sin(this.t * 7.5) * 0.02 * folego, n = r.ix, e = {}; e[n('Spine')] = [-frente * 0.35 + 0.05 * folego, this.torce * 0.4, 0]; e[n('Spine2')] = [ar, this.torce * 0.6 + this.olho * 0.16, lado * 0.35]; e[n('Neck')] = [this.pende * 0.3 - ar, this.olho * 0.3, lado * 0.3]; e[n('Head')] = [this.pende * 0.5 - frente * 0.5, this.olho * 0.42, lado * 0.3];
    if (agua) {
      const q = suave(0, 1, agua.k), g = TAU * fase, rola = Math.sin(g) * 0.3 * agua.deita * (1 - agua.fundo) * q, ca = Math.cos(agua.a), sa = Math.sin(agua.a), O = this.o; for (const b in e) e[b] = e[b].map(v => v * (1 - q)); // o tronco rola com a braçada e o rosto sai para respirar
      e[n('Spine')] = [e[n('Spine')][0], rola, 0]; e[n('Spine2')][1] += rola; e[n('Neck')] = [-0.35 * agua.deita * q, this.olho * 0.3 * (1 - agua.deita) - rola * 0.7, 0]; e[n('Head')] = [-0.45 * agua.deita * q, this.olho * 0.4 * (1 - agua.deita) + Math.max(0, -Math.sin(g)) * 0.7 * agua.deita * (1 - agua.fundo) * q, 0];
      this.ergue(r, e, nado(this.t / 2.5, fase, agua.deita, agua.fundo), q); for (const f of this.pes) Object.assign(f, { preso: false, s: -1, ox: 0, oz: 0, og: 0, oy: 0, ux: undefined, uz: undefined });
      const c = Math.cos(p.g), s = -Math.sin(p.g); O.position.set(p.x - c * sa * 0.95 * q, y + (agua.y - ca * 0.95 - y) * q, p.z - s * sa * 0.95 * q); O.rotation.set(agua.a * q + frente * (1 - q), p.g + Math.PI / 2, -lado, 'YXZ'); O.updateMatrix(); this.mostra(r); return;
    }
    this.ergue(r, e);
    // o quadril desce para o pé mais baixo alcançar o degrau
    this.baixo += k(12, Math.min(0, this.pes[0].oy, this.pes[1].oy) - this.baixo); const O = this.o; O.position.set(p.x, y + this.baixo, p.z); O.rotation.set(frente, p.g + Math.PI / 2, -lado, 'YXZ'); O.updateMatrix(); this.A.copy(O.matrix).invert();
    const V = this.V; this.pes.forEach((f, j) => {
      const [cx, ca, pe, de] = r.pernas[j], P = r.M[pe], outro = this.pes[1 - j], alto = Math.min(P[10] - r.chao[j][0], r.M[de][10] - r.chao[j][1]); V.set(P[9], P[10], P[11]).applyMatrix4(O.matrix); const X = V.x, Z = V.z; let sobe = 0;
      if (Math.hypot(X + f.ox - (f.ux ?? X), Z + f.oz - (f.uz ?? Z)) > 1.5) Object.assign(f, { preso: false, s: -1, ox: 0, oz: 0, og: 0 }); // veio de longe: recomeça
      if (f.s >= 0) { f.s = Math.min(1, f.s + dt / (para ? 0.3 : 0.16)); const u = 1 - suave(0, 1, f.s); f.ox = f.dx * u; f.oz = f.dz * u; f.og = f.dg * u; sobe = Math.sin(Math.PI * f.s) * Math.min(0.09, 0.025 + Math.hypot(f.dx, f.dz) * 0.2 + Math.abs(f.dg) * 0.03); if (f.s >= 1) { f.s = -1; f.preso = false; } }
      else if (para || alto < (f.preso ? 0.055 : 0.03)) {
        if (!f.preso) { f.preso = true; f.x = X + f.ox; f.z = Z + f.oz; f.g = p.g + f.og; } f.ox = f.x - X; f.oz = f.z - Z; f.og = volta(p.g, f.g); const d = Math.hypot(f.ox, f.oz), q = Math.abs(f.og);
        if (para ? (d > 0.07 || q > 0.4) && outro.s < 0 || d > 0.3 : d > 0.2 || q > 0.7) { if (para) Object.assign(f, { s: 0, dx: f.ox, dz: f.oz, dg: f.og }); f.preso = false; }
      } else { f.preso = false; const c = Math.exp(-dt * 11); f.ox *= c; f.oz *= c; f.og *= c; }
      f.ux = X + f.ox; f.uz = Z + f.oz; f.oy += k(16, prende(chao(f.ux, f.uz) - y, -0.34, 0.34) - f.oy);
      // dobra a perna até o pé chegar lá, mantendo o joelho para o lado em que já estava
      V.set(f.ux, y + P[10] + f.oy + sobe, f.uz).applyMatrix4(this.A); const H = r.M[cx], J = r.M[ca], q = [H[9], H[10], H[11]], tam = c => Math.hypot(r.bind[c * 7], r.bind[c * 7 + 1], r.bind[c * 7 + 2]), filho = c => [r.bind[c * 7], r.bind[c * 7 + 1], r.bind[c * 7 + 2]], giro = P.slice(0, 9);
      const [d1, d2] = dobra(q, [V.x, V.y, V.z], tam(ca), tam(pe), [J[9] - H[9] - (P[9] - H[9]) / 2, J[10] - H[10] - (P[10] - H[10]) / 2, J[11] - H[11] - (P[11] - H[11]) / 2 + 0.04]);
      vira(H, filho(ca), d1); mul(H, r.L[ca], J); vira(J, filho(pe), d2); mul(J, r.L[pe], P); P.set(giro); gira(P, 0, f.og, 0); mul(P, r.L[de], r.M[de]);
    });
    this.mostra(r);
  }
  mostra(r) {
    for (let b = 0; b < r.nb; b++) { const o = b * 12, g = r.M[b], q = r.inv; for (let l = 0; l < 3; l++) for (let c = 0; c < 4; c++) r.f[o + l * 4 + c] = g[l] * q[o + c * 3] + g[l + 3] * q[o + c * 3 + 1] + g[l + 6] * q[o + c * 3 + 2] + (c === 3 ? g[l + 9] : 0); }
    r.tO.needsUpdate = true; r.malha.setMatrixAt(0, this.o.matrix); r.malha.instanceMatrix.needsUpdate = true;
  }
}
// gira um osso em volta dos eixos da pessoa: x para a frente, y para a esquerda, z tomba para a direita
function gira(m, x, y, z) {
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  for (let i = 0; i < 9; i += 3) { let a = m[i], b = m[i + 1], c = m[i + 2], t; t = cx * b - sx * c; c = sx * b + cx * c; b = t; t = cy * a + sy * c; c = cy * c - sy * a; a = t; t = cz * a + sz * b; b = cz * b - sz * a; m[i] = t; m[i + 1] = b; m[i + 2] = c; }
}
