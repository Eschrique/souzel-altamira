// O que dá vida à beira d'água: barracas, postos de salva-vidas, barcos e farol
import * as T from './vendor/three.module.min.js';
import { Geo, M, copias } from './geo.js';
import { gancho } from './ceu.js';
import { navega, onda } from './mar.js';
import { NIVEL, PIERES, terra, distEstrada } from './mapa.js';

const br = { c: 0xeae6da, m: M.liso }, pau = { c: 0x7a5a3a, m: M.madeira };
export const guardaSol = () => { const g = new Geo().cil(0.03, 2.2, 0, 0, 0, br, 0.03, 6).cil(1.35, 0.42, 0, 1.95, 0, { c: 0xffffff, inst: 1 }, 0.05, 10); g.caixa(0.75, 0.03, 1.8, 0.9, 0.02, 0.1, { c: 0xffffff, inst: 1 }); g.caixa(0.6, 0.3, 1.5, -0.9, 0.06, 0, br); return g.fim(); };
export function salvaVidas() {
  const g = new Geo(), c = { c: 0xffffff, inst: 1 }; for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) g.caixa(0.18, 2.1, 0.18, x, 0, z, pau);
  g.caixa(3.8, 0.14, 3.8, 0, 2, 0, pau); g.caixa(2.5, 2.1, 2.5, -0.3, 2.14, 0, c); g.caixa(0.06, 0.9, 1.7, 0.97, 3, 0, { c: 0x2a3438, m: M.vidro }); g.caixa(3.6, 0.16, 3.2, 0.1, 4.24, 0, br); g.barra([1.9, 2.05, 1.2], [3.7, 0, 1.2], 0.1, pau); g.barra([1.9, 2.05, 0.5], [3.7, 0, 0.5], 0.1, pau); for (let i = 1; i < 6; i++) g.caixa(0.22, 0.05, 0.8, 1.9 + i * 0.3, 2.05 - i * 0.34, 0.85, pau); for (const z of [-1.8, 1.8]) g.caixa(3.6, 0.07, 0.07, 0, 3, z, br);
  return g.fim();
}
export function farol() {
  const g = new Geo(), v = { c: 0xa63a2a, m: M.reboco }, b = { c: 0xe8e3d6, m: M.reboco }; g.cil(5, 1.4, 0, -0.6, 0, { c: 0x8c8a84, m: M.concreto }, 4.8, 20);
  for (let i = 0; i < 5; i++) g.cil(2.7 - i * 0.26, 4.4, 0, 0.8 + i * 4.4, 0, i % 2 ? b : v, 2.44 - i * 0.26, 20);
  g.cil(2.2, 0.3, 0, 22.8, 0, { c: 0x2b2f31, m: M.metal }, 2.2, 20); g.cil(1.05, 1.9, 0, 23.1, 0, { c: 0xffe3a8, m: M.luz }, 1.05, 14); g.cil(1.5, 1.2, 0, 25, 0, v, 0.1, 16); g.caixa(1.1, 2.1, 0.2, 0, 0.8, 2.6, pau); return g;
}
// barcos: proa em +x, linha d'água em y = 0.1, pintados com a lataria dos carros
const branco = { c: 0xe9e8e2 }, tinta = { c: 0xffffff, inst: 1 }, fume = { c: 0x0b1115, m: 1 }, inox = { c: 0xb4b9bc }, preto = { c: 0x17191b }, estofo = { c: 0xd8cfbd }, teca = [{ c: 0x9a6b40 }, { c: 0x8a5d36 }], fundo = { c: 0x5a1e18 }, LADOS = [1, -1];
// t vai da popa (0) à proa (1), s da quilha (0) à borda (1)
function casco(L, B, H, cala) {
  const meia = t => B / 2 * (t < 0.5 ? 1 - 0.14 * (1 - t * 2) ** 2 : 1 - ((t - 0.5) * 2) ** 2.6), borda = t => H * (1 + 0.32 * t ** 3), quilha = t => -cala * (1 - Math.max(0, (t - 0.62) / 0.38) ** 2.4), x = (t, s) => L * (t - 0.5) - L * 0.13 * (1 - s) * t ** 5, z = (t, s) => meia(t) * s ** (0.3 + 0.75 * Math.min(1, Math.max(0, (t - 0.45) / 0.55)));
  const p = (t, s) => { const y0 = quilha(t); return [x(t, s), y0 + (borda(t) - y0) * s, z(t, s)]; };
  return { borda, meia, p, x: t => x(t, 1), dentro: (t, y, folga) => Math.max(0, Math.min(meia(t) - folga, z(t, Math.max(0, y - quilha(t)) / (borda(t) - quilha(t))) - (y < borda(t) - 0.01 ? 0.05 : 0))) }; // `dentro`: meia largura que cabe no casco na altura y
}
// faixa do costado entre s0 e s1, dos dois lados
const faixa = (g, k, s0, s1, o, nv = 3, t0 = 0, t1 = 1, sai = 0) => LADOS.forEach(l => g.curva((u, v) => { const t = t0 + (t1 - t0) * (l > 0 ? u : 1 - u), q = k.p(t, s0 + (s1 - s0) * v); return [q[0], q[1], (q[2] + sai) * l]; }, 20, nv, o));
const popa = (g, k, o) => g.curva((u, v) => { const q = k.p(0, v); return [q[0], q[1], q[2] * (u * 2 - 1)]; }, 6, 6, o);
// piso de t0 a t1 em y = h(t), recuado da borda; `tabuas` alterna dois tons
const piso = (g, k, t0, t1, h, dentro, o, tabuas = 1) => { for (let i = 0; i < tabuas; i++) g.curva((u, v) => { const t = t0 + (t1 - t0) * u, z = k.dentro(t, h(t), dentro), a = 1 - 2 * (i + v) / tabuas; return [k.x(t), h(t) + (tabuas > 1 ? 0 : 0.05 * (1 - a * a)), z * a]; }, 14, tabuas > 1 ? 1 : 4, tabuas > 1 ? o[i % 2] : o); };
// borda larga e a parede de dentro, até o piso
const amurada = (g, k, t0, t1, larga, chao, o) => LADOS.forEach(l => { const t = u => t0 + (t1 - t0) * (l > 0 ? u : 1 - u); g.curva((u, v) => { const a = t(u); return [k.x(a), k.borda(a), (k.meia(a) - larga * v) * l]; }, 12, 1, o); g.curva((u, v) => { const a = t(u); return [k.x(a), k.borda(a) + (chao - k.borda(a)) * v, (k.meia(a) - larga + (k.dentro(a, chao, larga) - k.meia(a) + larga) * v) * l]; }, 12, 1, o); });
// parede entre o convés e o poço, virada para a popa
const anteparo = (g, k, t, y) => { const x = k.x(t), h = k.borda(t), a = k.dentro(t, y, 0.05), b = k.meia(t); g.quad([x, y, -a], [x, y, a], [x, h, b], [x, h, -b], branco); };
// volume de cantos redondos, inclinado na frente (fr) e atrás (tr); janela: [de, até] da altura, em vidro escuro
function cabine(g, x0, x1, w, y, h, fr, tr, o, janela, teto = o) {
  const e = (a, k) => Math.sign(a) * Math.abs(a) ** k, sup = (a, v, m = 1) => { const c = e(Math.cos(a), 0.45), s = e(Math.sin(a), 0.45), X = (x1 - x0) / 2; return [(x0 + x1) / 2 + c * X * m - (c > 0 ? fr : -tr) * v * Math.abs(c) * m, y + h * v, -s * w / 2 * m * (1 - 0.08 * v)]; }, volta = u => (u + 0.125) * Math.PI * 2;
  g.curva((u, v) => sup(volta(u), v), 32, 1, o); g.curva((u, v) => { const q = sup(volta(u), 1, v < 0.5 ? 1 - 0.16 * v : 0.92 * (2 - 2 * v)); q[1] += 0.06 * Math.min(1, v * 2); return q; }, 32, 2, teto);
  if (janela) g.curva((u, v) => sup(volta(u), janela[0] + (janela[1] - janela[0]) * v, 1.012), 32, 1, fume);
}
const tubo = (g, a, b, r, o) => { const [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], c = Math.hypot(x, z), h = c > 1e-6 ? [-z / c, 0, x / c] : [1, 0, 0], l = Math.hypot(c, y), n = [(h[1] * z - h[2] * y) / l, (h[2] * x - h[0] * z) / l, (h[0] * y - h[1] * x) / l]; g.curva((u, v) => { const k = u * Math.PI * 2, C = Math.cos(k) * r, S = Math.sin(k) * r; return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * v + h[i] * C - n[i] * S); }, 6, 1, o); };
// guarda-corpo que acompanha a borda
const guarda = (g, k, t0, t1, alto, n) => LADOS.forEach(l => { const q = (i, h) => { const t = t0 + (t1 - t0) * i / n; return [k.x(t) - 0.08, k.borda(t) + h, Math.max(0, k.meia(t) - 0.1) * l]; }; for (let i = 0; i <= n; i++) { tubo(g, q(i, 0), q(i, alto), 0.018, inox); if (i < n) { tubo(g, q(i, alto), q(i + 1, alto), 0.022, inox); tubo(g, q(i, alto / 2), q(i + 1, alto / 2), 0.012, inox); } } });
function veleiro() {
  const g = new Geo(), k = casco(11, 3.3, 1.15, 0.7), my = 14.4; faixa(g, k, 0, 0.46, fundo); faixa(g, k, 0.46, 0.84, branco, 4); faixa(g, k, 0.84, 0.92, tinta, 1); faixa(g, k, 0.92, 1, branco, 1); popa(g, k, branco);
  amurada(g, k, 0, 0.34, 0.5, 0.6, branco); piso(g, k, 0, 0.34, () => 0.6, 0.5, teca, 10); piso(g, k, 0.34, 1, k.borda, 0, teca, 14); anteparo(g, k, 0.34, 0.6);
  cabine(g, -1.8, 2.5, 1.95, 1.12, 0.62, 0.9, 0.05, branco, [0.35, 0.78]); cabine(g, -2.1, -0.9, 1.7, 1.7, 0.5, 0.5, 0, tinta, null);
  g.junta(new T.TorusGeometry(0.48, 0.03, 6, 20).rotateY(Math.PI / 2), -4.1, 1.35, 0, inox); tubo(g, [-4.05, 0.6, 0], [-4.05, 1.4, 0], 0.07, branco);
  tubo(g, [0.8, 1.6, 0], [0.8, my, 0], 0.085, inox); tubo(g, [0.75, 2.75, 0], [-4.3, 2.85, 0], 0.07, inox); for (const [a, b] of [[[0.8, my, 0], [k.x(1) - 0.15, 1.5, 0]], [[0.8, my, 0], [k.x(0), 1.15, 0]], [[0.8, my, 0], [0.6, 1.2, 1.5]], [[0.8, my, 0], [0.6, 1.2, -1.5]]]) tubo(g, a, b, 0.012, preto); tubo(g, [0.8, 8.6, -0.8], [0.8, 8.6, 0.8], 0.03, inox);
  // velas cheias de vento: a barriga some nas bordas e no topo
  for (const l of LADOS) { const w = u => (l > 0 ? u : 1 - u), bar = (u, v) => 0.75 * Math.sin(Math.PI * Math.min(1, u) ** 0.8) * (1 - v) ** 0.6 + 0.012 * l; g.curva((u, v) => { u = w(u); return [0.7 - (1 - u) * (4.9 * (1 - v) + 0.75 * Math.sin(Math.PI * v) + 0.12), 2.95 + 11.2 * v, bar(1 - u, v)]; }, 10, 16, tinta); g.curva((u, v) => { u = w(u); const f = [5.15 - 4.25 * v, 1.75 + 11.6 * v]; return [f[0] - (1 - u) * 4.6 * (1 - v) * (1 - 0.18 * v), f[1] + (1 - u) * 0.7 * (1 - v), bar(1 - u, v)]; }, 10, 14, branco); }
  guarda(g, k, 0.36, 0.98, 0.55, 8); return g.fim();
}
function iate() {
  const g = new Geo(), k = casco(24, 6, 2.5, 1.1); faixa(g, k, 0, 0.38, fundo); faixa(g, k, 0.38, 0.46, tinta, 1); faixa(g, k, 0.46, 1, branco, 5); popa(g, k, branco); faixa(g, k, 0.66, 0.82, fume, 1, 0.3, 0.72, 0.02);
  amurada(g, k, 0, 0.3, 0.3, 1.9, branco); piso(g, k, 0, 0.3, () => 1.9, 0.3, teca, 22); piso(g, k, 0.3, 1, k.borda, 0, branco); cabine(g, -13.4, -11.7, 4.6, 0.35, 0.16, 0, 0, branco, null, teca[0]);
  cabine(g, -6.6, 6.2, 4.7, 1.9, 2.75, 3.2, 0.1, branco, [0.42, 0.86]); cabine(g, -9.8, 3.2, 5.3, 4.62, 0.16, 0.6, 0.1, branco, null, teca[0]); cabine(g, -5, 2.4, 3.9, 4.78, 1.75, 2.1, 0.2, branco, [0.3, 0.8]); cabine(g, -7.4, 0.9, 4.3, 6.5, 0.18, 0.5, 0.2, tinta);
  for (const z of LADOS) { tubo(g, [-9, 1.9, z * 2.3], [-9, 4.65, z * 2.3], 0.07, inox); tubo(g, [-6.6, 4.75, z * 1.9], [-6.9, 6.55, z * 1.9], 0.06, inox); for (let i = 0; i < 4; i++) { tubo(g, [-9.6 + i * 1.4, 4.75, z * 2.5], [-9.6 + i * 1.4, 5.6, z * 2.5], 0.025, inox); } tubo(g, [-9.6, 5.6, z * 2.5], [-5.4, 5.6, z * 2.5], 0.03, inox); } tubo(g, [-9.6, 5.6, -2.5], [-9.6, 5.6, 2.5], 0.03, inox);
  cabine(g, -11, -10, 3.4, 1.9, 0.45, 0, 0, estofo); cabine(g, 6.4, 8.6, 2.4, 2.75, 0.3, 0.3, 0, estofo); cabine(g, -9.2, -8.2, 3, 4.75, 0.45, 0, 0, estofo);
  tubo(g, [-4.2, 6.6, 0], [-4.7, 8.4, 0], 0.1, branco); g.junta(new T.SphereGeometry(0.42, 14, 8), -4.2, 7.15, 1, branco); g.junta(new T.SphereGeometry(0.42, 14, 8), -4.2, 7.15, -1, branco); cabine(g, -5.1, -4.1, 1.7, 8.3, 0.14, 0, 0, branco); tubo(g, [-4.7, 8.4, 0.5], [-5.4, 10.6, 0.5], 0.02, branco);
  guarda(g, k, 0.34, 0.985, 0.85, 14); return g.fim();
}
// [perto, longe, lista] de cada barco, espalhados na baía e em volta das ilhas, fora do caminho dos navios. Veleiro e iate são desenhados aqui; os outros são modelos
export function barcos(r, modelos) {
  const g = [...Object.values(modelos).map(d => d.lods.map(l => l.translate(0, 0.1, 0))), [veleiro()], [iate()]], l = g.map(() => []), cor = [0xeae6da, 0xb9402c, 0x24506e, 0x2f7f78, 0xe0b04a, 0x14181c]; let n = 0;
  for (let i = 0; i < 1500 && n < 95; i++) { const x = 380 + r() * 900, z = -1050 + r() * 1850, t = terra(x, z), k = r() < 0.72 ? Math.floor(r() * 4) : r() < 0.6 ? 4 : 5; if (t > -11 - Math.max(0, k - 3) * 4 || t < -120 || distEstrada(x, z) < 32 || PIERES.some(p => Math.hypot(p.px - x, p.pz - z) < 45)) continue; n++; l[k].push([x, NIVEL - 0.1, z, r() * 6.283, cor[Math.floor(r() * 6)]]); }
  return g.map(([a, b = a], k) => [a, b, l[k]]);
}

// lanchas que dão voltas pela baía e deixam esteira. Cada uma ocupa um lugar em `cascos`, e o jet ski bate nela
const PASSOS = 26;
export function lanchas(cena, r, geo, mat, cascos) {
  const l = []; for (let i = 0; i < 900 && l.length < 8; i++) { const v = { x: 420 + r() * 900, z: -980 + r() * 1700, a: 45 + r() * 130, b: 30 + r() * 90, g: r() * 3, v: 9 + r() * 6, f: r() * 6, c: [0, 0, 0, 3, 1.2] }; v.w = v.v / Math.max(v.a, v.b); v.em = f => { const q = Math.cos(f) * v.a, s = Math.sin(f) * v.b, C = Math.cos(v.g), S = Math.sin(v.g); return [v.x + q * C - s * S, v.z + q * S + s * C]; }; let ok = true; for (let k = 0; k < 60 && ok; k++) ok = navega(...v.em(k / 60 * Math.PI * 2)); if (ok) { l.push(v); cascos.push(v.c); } }
  if (!l.length) return () => {};
  const o = copias(geo, l.map((_, i) => [0, 0, 0, 0, [0xeae6da, 0x24506e, 0xb9402c, 0x14181c][i % 4]]), mat); o.frustumCulled = false; cena.add(o);
  const n = l.length * (PASSOS + 1) * 2, P = new Float32Array(n * 3), U = new Float32Array(n * 2), I = []; l.forEach((_, j) => { for (let i = 0; i <= PASSOS; i++) { const k = (j * (PASSOS + 1) + i) * 2; U.set([0, i / PASSOS, 1, i / PASSOS], k * 2); if (i < PASSOS) I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I);
  const m = new T.MeshStandardMaterial({ color: 0xe6ecec, roughness: 0.9, transparent: true, depthWrite: false, side: T.DoubleSide }); m.defines = { USE_UV: '' };
  gancho(m, 'esteira', sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uRuido;').replace('#include <color_fragment>', `{float s=abs(vUv.x*2.-1.),a=vUv.y,n=texture2D(uRuido,vMundo.xz*.09).r*.6+texture2D(uRuido,vMundo.xz*.31).g*.4;float borda=smoothstep(.55,.85,s)*smoothstep(1.,.9,s),meio=smoothstep(.45,.1,s);diffuseColor.a=clamp((borda*1.2+meio*(1.5-a))*smoothstep(.25+a*.22,.50+a*.2,n+.25*(1.-a)),0.,1.)*pow(1.-a,.8)*smoothstep(0.,.02,a);}`); });
  const e = new T.Mesh(g, m); e.frustumCulled = false; cena.add(e); const O = new T.Object3D(); O.rotation.order = 'YZX';
  return t => {
    l.forEach((v, j) => {
      const f = v.f + t * v.w, [x, z] = v.em(f), [x2, z2] = v.em(f + 0.01), [x0, z0] = v.em(f - 0.05), G = Math.atan2(-(z2 - z), x2 - x), y = onda(x, z, t), giro = Math.sin(Math.atan2(z2 - z, x2 - x) - Math.atan2(z - z0, x - x0));
      O.position.set(x, y + 0.05, z); O.rotation.set(-giro * 2, G, 0.07 + 0.02 * Math.sin(t * 1.7 + j)); O.updateMatrix(); o.setMatrixAt(j, O.matrix); v.c[0] = x; v.c[1] = z; v.c[2] = G;
      for (let i = 0; i <= PASSOS; i++) { const u = i / PASSOS, q = f - v.w * (0.1 + 5.5 * u), [a, b] = v.em(q), [a2, b2] = v.em(q + 0.01), d = Math.hypot(a2 - a, b2 - b) || 1, w = 0.9 + 7.5 * u ** 0.8; for (const s of [0, 1]) { const k = ((j * (PASSOS + 1) + i) * 2 + s) * 3, h = s * 2 - 1, X = a - (b2 - b) / d * w * h, Z = b + (a2 - a) / d * w * h; P[k] = X; P[k + 1] = onda(X, Z, t) + 0.14; P[k + 2] = Z; } }
    });
    o.instanceMatrix.needsUpdate = g.attributes.position.needsUpdate = true;
  };
}
