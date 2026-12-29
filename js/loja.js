// Móveis, alimentos e embalagens das lojas: peças escaneadas e rótulos numa folha só; cada loja vira uma malha única
import * as T from './vendor/three.module.min.js';
import { gancho } from './ceu.js';

const ok = r => { if (!r.ok) throw new Error(r.url + ': ' + r.status); return r; }, L = 4096, A = 2560;
const px = (x, y) => [x / L, y / A], BRANCO = [1600 / L, 2380 / A]; // pano liso: recebe qualquer cor
const rot = k => [k % 12 * 128, 1536 + Math.floor(k / 12) * 256], fundo = k => px(rot(k)[0] + 5, rot(k)[1] + 6);
const face = (k, u, v) => { const [x, y] = rot(k); return px(x + 2 + u * 124, y + 2 + (1 - v) * 252); };

// formas de embalagem: o rótulo é um número de 0 a 47
class Forma {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(q, uv, c = 0xffffff) { const k = this.p.length / 3, [a, b, , d] = q, n = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new T.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize(), t = new T.Color(c); q.forEach((v, j) => { this.p.push(...v); this.n.push(n.x, n.y, n.z); this.u.push(...uv[j]); this.c.push(t.r, t.g, t.b); }); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  caixa(w, h, d, f, lado, topo, c, y = 0) { const X = w / 2, Z = d / 2, t = [topo, topo, topo, topo], R = (q, uv) => this.quad(q.map(v => [v[0], v[1] + y, v[2]]), uv, c); R([[-X, 0, Z], [X, 0, Z], [X, h, Z], [-X, h, Z]], f); R([[X, 0, -Z], [-X, 0, -Z], [-X, h, -Z], [X, h, -Z]], f); R([[X, 0, Z], [X, 0, -Z], [X, h, -Z], [X, h, Z]], lado); R([[-X, 0, -Z], [-X, 0, Z], [-X, h, Z], [-X, h, -Z]], lado); R([[-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z]], t); }
  // perfil: [raio, altura, v do rótulo ou null, cor]; o rótulo dá duas voltas
  torno(k, per, n = 8) { const F = fundo(k); for (let s = 1; s < per.length; s++) { const [r0, y0, v0, c0] = per[s - 1], [r1, y1, v1, c1] = per[s], b = this.p.length / 3, ny = (r0 - r1) / (Math.abs(y1 - y0) + 1e-4), t = new T.Color(c1 ?? 0xffffff); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), l = 1 / Math.hypot(1, ny), u = Math.abs((i / n * 2 + 0.5) % 1); for (const [r, y, v] of [[r0, y0, v0], [r1, y1, v1]]) { this.p.push(x * r, y, z * r); this.n.push(x * l, ny * l, z * l); this.u.push(...(c1 !== undefined ? BRANCO : v0 === null || v1 === null || v === undefined ? F : face(k, i % (n / 2) === 0 ? (i / (n / 2) % 1) : u, v))); this.c.push(t.r, t.g, t.b); } } for (let i = 0; i < n; i++) { const q = b + i * 2; this.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } } }
  fim() { const m = [9, 9, 9], M = [-9, -9, -9]; this.p.forEach((v, i) => { m[i % 3] = Math.min(m[i % 3], v); M[i % 3] = Math.max(M[i % 3], v); }); this.t = M.map((v, i) => v - m[i]); return this; }
}
const todo = k => [face(k, 0, 0), face(k, 1, 0), face(k, 1, 1), face(k, 0, 1)], tira = k => [face(k, 0, 0), face(k, 0.16, 0), face(k, 0.16, 1), face(k, 0, 1)], liso = Array(4).fill(BRANCO);
const FORMAS = {
  cx: (f, k, w = 0.15, h = 0.24, d = 0.07) => f.caixa(w, h, d, todo(k), tira(k), fundo(k)),
  rem: (f, k) => FORMAS.cx(f, k, 0.075, 0.12, 0.03),
  lt: (f, k, r = 0.04, h = 0.13) => f.torno(k, [[r * 0.9, 0, null], [r, 0.006, 0], [r, h - 0.01, 1], [r * 0.88, h, null, 0xb9bdc0], [0.001, h, null, 0xa4a8ab]]),
  bal: (f, k) => FORMAS.lt(f, k, 0.095, 0.21),
  pet: (f, k) => f.torno(k, [[0.045, 0, null], [0.05, 0.02, null], [0.05, 0.08, null], [0.05, 0.08, 0], [0.05, 0.2, 1], [0.05, 0.21, null], [0.018, 0.28, null], [0.018, 0.285, null], [0.02, 0.285, null, 0xe8e8e4], [0.02, 0.31, null, 0xe8e8e4], [0.001, 0.31, null, 0xe8e8e4]]),
  gf: (f, k) => f.torno(k, [[0.036, 0, null], [0.038, 0.05, null], [0.038, 0.05, 0], [0.038, 0.17, 1], [0.036, 0.2, null], [0.014, 0.25, null], [0.014, 0.3, null], [0.016, 0.3, null, 0xc9a24a], [0.016, 0.32, null, 0xc9a24a], [0.001, 0.32, null, 0xc9a24a]]),
  fr: (f, k) => { const w = 0.085, d = 0.05; f.caixa(w, 0.17, d, todo(k), Array(4).fill(fundo(k)), fundo(k)); f.torno(k, [[0.02, 0.17, null, 0xf0f0ec], [0.02, 0.205, null, 0xf0f0ec], [0.001, 0.205, null, 0xf0f0ec]], 8); },
  gl: (f, k) => { f.caixa(0.19, 0.24, 0.09, todo(k), Array(4).fill(fundo(k)), fundo(k)); f.torno(k, [[0.024, 0.24, null, 0xb3261e], [0.024, 0.275, null, 0xb3261e], [0.001, 0.275, null, 0xb3261e]], 8); },
  // saco estufado
  sc: (f, k, w = 0.18, h = 0.26, d = 0.085) => { const nx = 4, ny = 4; for (const s of [1, -1]) { const b = f.p.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, e = Math.pow(4 * u * (1 - u), 0.5) * Math.pow(Math.min(1, 1.25 * (1 - v) + 0.02) * Math.min(1, v * 6 + 0.55), 0.6); f.p.push((u - 0.5) * w * (0.92 + 0.08 * e) * s, v * h, s * e * d / 2); const N = new T.Vector3((u - 0.5) * 1.5 * s, (v - 0.4) * 0.5, s).normalize(); f.n.push(N.x, N.y, N.z); f.u.push(...face(k, u, v)); f.c.push(1, 1, 1); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = b + j * (nx + 1) + i; f.i.push(q, q + 1, q + nx + 2, q, q + nx + 2, q + nx + 1); } } },
  sac: (f, k) => FORMAS.sc(f, k, 0.42, 0.62, 0.17),
  lv: (f, k) => FORMAS.cx(f, k, 0.15, 0.22, 0.028),
  // livro em pé, de lombada
  lb: (f, k) => { const w = 0.03 + k % 3 * 0.008, h = 0.2 + k % 4 * 0.015; f.caixa(w, h, 0.15, tira(k), todo(k), BRANCO); },
  cartaz: (f, k) => f.caixa(0.95, 1.7, 0.02, todo(k), liso, BRANCO),
  tela: (f, k) => { const x = 2048 + k * 512, u = [px(x + 2, 2334), px(x + 510, 2334), px(x + 510, 2050), px(x + 2, 2050)]; f.quad([[-0.9, 0, 0], [0.9, 0, 0], [0.9, 1, 0], [-0.9, 1, 0]], u); },
  dobra: f => { f.caixa(0.27, 0.035, 0.32, liso, liso, BRANCO); },
  // roupa no cabide, vista de frente em +z
  camisa: f => roupa(f, [[-0.13, 0], [0.13, 0], [0.14, 0.4], [0.22, 0.26], [0.27, 0.32], [0.16, 0.6], [0.05, 0.66], [-0.05, 0.66], [-0.16, 0.6], [-0.27, 0.32], [-0.22, 0.26], [-0.14, 0.4]]),
  vestido: f => roupa(f, [[-0.24, -0.34], [0.24, -0.34], [0.12, 0.28], [0.15, 0.56], [0.09, 0.66], [0.05, 0.58], [-0.05, 0.58], [-0.09, 0.66], [-0.15, 0.56], [-0.12, 0.28]]),
  calca: f => roupa(f, [[-0.17, -0.3], [-0.05, -0.3], [0, 0.3], [0.05, -0.3], [0.17, -0.3], [0.15, 0.6], [-0.15, 0.6]]),
};
function roupa(f, p) { // contorno com volume no meio
  const tri = T.ShapeUtils.triangulateShape(p.map(q => new T.Vector2(...q)), []), e = 0.022;
  for (const s of [1, -1]) { const b = f.p.length / 3; for (const [x, y] of p) { f.p.push(x * s, y, s * e * (1 - Math.min(0.7, Math.abs(x) * 2.4))); const n = new T.Vector3(x * s * 1.8, 0.1, s).normalize(); f.n.push(n.x, n.y, n.z); f.u.push(BRANCO[0] + x * s * 0.05, BRANCO[1] + y * 0.05); f.c.push(1, 1, 1); } for (const [a, c, d] of tri) f.i.push(...(s > 0 === (p[c][0] - p[a][0]) * (p[d][1] - p[a][1]) > (p[c][1] - p[a][1]) * (p[d][0] - p[a][0]) ? [b + a, b + c, b + d] : [b + a, b + d, b + c])); }
}

export async function carregaLoja(leve) {
  const [D, bin] = await Promise.all([fetch('data/loja.json').then(ok).then(r => r.json()), fetch('data/loja.bin').then(ok).then(r => r.arrayBuffer())]);
  const [map, normalMap, arm] = await Promise.all(['loja', 'loja_n', 'loja_arm'].map(async n => { const b = await fetch(`tex/${n}.webp`).then(ok).then(r => r.blob()), i = await createImageBitmap(b, leve ? { resizeWidth: n === 'loja' ? 2048 : 1024, resizeQuality: 'high' } : {}), t = new T.Texture(i); t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; return t; })); map.colorSpace = T.SRGBColorSpace;
  // a luz do teto da loja soma um pouco à que entra pela frente, como nas paredes
  const mat = gancho(new T.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, metalnessMap: arm, metalness: 0.5, roughness: 1, vertexColors: true, side: T.DoubleSide }), 'loja', sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.82)*(.36+.04*uNoite);'); });
  const m = {}; for (const n in D) { const d = D[n]; m[n] = { p: new Float32Array(bin, ...d.p), n: Float32Array.from(new Int8Array(bin, ...d.n), v => v / 127), u: Float32Array.from(new Uint16Array(bin, ...d.u), v => v / 65535), i: new Uint16Array(bin, ...d.i), t: d.t }; }
  return { m, mat };
}

// junta as peças de uma loja em duas malhas: `perto` completa e `longe` com as embalagens reduzidas a frente e tampa.
// `n` é uma peça escaneada ou "forma:rótulo"; `leve` marca o que se repete às centenas
const lista = () => ({ p: [], n: [], u: [], c: [], i: [] });
export class Estoque {
  constructor(loja) { this.m = loja.m; this.perto = lista(); this.longe = lista(); }
  peca(n, leve) { if (leve && this.m[n + '_']) n += '_'; return this.m[n] ??= (() => { const [f, k] = n.split(':'), g = new Forma(); FORMAS[f](g, +k || 0); return g.fim(); })(); }
  plana(n) {
    return this.m[n + '|'] ??= (() => { const m = this.peca(n), k = n.split(':')[1], [w, h, d] = m.t, g = new Forma(), M = m.u.length / 2, c = k ? fundo(k) : m.c ? BRANCO : [0, 1].map(j => { let s = 0; for (let i = j; i < m.u.length; i += 2) s += m.u[i]; return s / M; }), t = Array(4).fill(c); g.quad([[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2]], k ? todo(k) : t); g.quad([[-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2]], t); return g; })();
  }
  poe(n, x, y, z, giro = 0, e = 1, cor, leve) { this.junta(this.perto, this.peca(n, leve), x, y, z, giro, e, cor); this.junta(this.longe, leve ? this.plana(n) : this.peca(n), x, y, z, giro, e, cor); }
  junta(d, m, x, y, z, giro, e, cor) {
    const s = Math.sin(giro), c = Math.cos(giro), b = d.p.length / 3, t = cor === undefined ? null : new T.Color(cor), P = m.p, N = m.n;
    for (let i = 0; i < P.length; i += 3) { d.p.push(x + (P[i] * c + P[i + 2] * s) * e, y + P[i + 1] * e, z + (P[i + 2] * c - P[i] * s) * e); d.n.push(N[i] * c + N[i + 2] * s, N[i + 1], N[i + 2] * c - N[i] * s); if (t) d.c.push(t.r, t.g, t.b); else if (m.c) d.c.push(m.c[i], m.c[i + 1], m.c[i + 2]); else d.c.push(1, 1, 1); }
    for (const v of m.u) d.u.push(v); for (const v of m.i) d.i.push(v + b);
  }
  fim(d) { const g = new T.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)); f('position', d.p, 3); f('normal', d.n, 3); f('uv', d.u, 2); f('color', d.c, 3); g.setIndex(d.i); return g; }
}
