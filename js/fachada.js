// Desenho dos prédios: casco das lojas em que se entra, torres, hotéis, letreiros e o que vai no telhado
import * as T from './vendor/three.module.min.js';
import { gancho } from './ceu.js';
import { descarta } from './materiais.js';
import { M, copias } from './geo.js';

const conc = { c: 0x8d8b85, m: M.concreto }, teto = { c: 0x7b7973, m: M.concreto };
const REBOCO = [0xc9bda3, 0xb7b1a4, 0xd3ccbc, 0xa9b0aa, 0xc2a48c, 0xb9a27f, 0x9aa5a8, 0xd9d2c0, 0xf0e9da, 0xe8d3bd, 0xd5e0da, 0xefe6d2, 0xe3c3ae, 0xc5d6d8], TIJOLO = [0x9a6a52, 0x8a5a46, 0xb58a6e, 0xc4a88c];
const pega = (l, r) => l[Math.floor(r() * l.length)];

// mureta, caixa d'água, ar-condicionado, antena
export function cobertura(g, w, d, x, y, z, r, c) {
  const p = { c, m: M.reboco, topo: conc };
  for (const s of [-1, 1]) { g.caixa(w + 0.1, 0.95, 0.22, x, y, z + s * (d / 2 - 0.08), p); g.caixa(0.22, 0.95, d - 0.3, x + s * (w / 2 - 0.08), y, z, p); g.caixa(w + 0.34, 0.14, 0.44, x, y + 0.95, z + s * (d / 2 - 0.08), conc); g.caixa(0.44, 0.14, d + 0.34, x + s * (w / 2 - 0.08), y + 0.95, z, conc); }
  const cx = x + (r() - 0.5) * w * 0.4, cz = z + (r() - 0.5) * d * 0.3; g.caixa(4.2, 2.7, 3.4, cx, y, cz, { c, m: M.reboco, topo: teto }); g.caixa(0.9, 2, 0.08, cx, y, cz + 1.72, { c: 0x4d5356, m: M.metal });
  if (r() < 0.6) for (const k of [-0.95, 0.95]) { g.cil(0.75, 1.25, cx + k, y + 2.7, cz, { c: 0x2f6c9c, m: M.liso }, 0.85, 14); g.cil(0.87, 0.16, cx + k, y + 3.95, cz, { c: 0x2a5f8a, m: M.liso }, 0.5, 14); } else g.cil(0.06, 6, cx, y + 2.7, cz, { c: 0x6a6d6e }, 0.02, 5);
  for (let i = 0; i < 4; i++) { const ax = x + (r() - 0.5) * (w - 4), az = z + (r() - 0.5) * (d - 4); if (Math.abs(ax - cx) < 3.4 && Math.abs(az - cz) < 3) continue; g.caixa(1.7, 1.15, 1.2, ax, y + 0.15, az, { c: 0xa9adac, m: M.metal }); g.cil(0.42, 0.08, ax, y + 1.3, az, { c: 0x2b2e30 }, 0.42, 12); }
}

const ESTILOS = [M.janelas, M.tijanela, M.fita, M.vidro];
// andares de cima com faixas, pilastras, sacadas e aparelhos de ar; frente em +z
export function andares(g, n, w, d, x, y, z, r, est, c, fundo = true) {
  if (est === 5) return condominio(g, n, w, d, x, y, z);
  const m = ESTILOS[est], h = est === 3 ? 3.4 : 3.3, alt = n * h, fx = { c: est === 1 ? 0xb9b1a0 : est === 3 ? 0x3b4245 : c, m: est === 3 ? M.metal : M.reboco }, lados = fundo ? [1, -1] : [1];
  g.caixa(w, alt, d, x, y, z, { c: est === 3 ? pega([0x4b585e, 0x506673, 0x6b8290, 0x7f929e, 0x8a7a66], r) : c, m, topo: teto });
  for (let k = est === 3 ? 2 : 1; k < n; k += est === 3 ? 3 : 1) g.caixa(w + 0.24, est === 2 ? 0.34 : 0.2, d + 0.24, x, y + k * h - 0.12, z, fx);
  if (est < 2) { const v = Math.max(1, Math.floor(w / 3.1)); for (const s of lados) for (let k = 0; k <= v; k += est ? 1 : 2) g.caixa(0.42, alt, 0.16, x - s * w / 2 + s * Math.min(w, k * 3.1), y, z + s * (d / 2 + 0.05), fx); }
  if (est === 0) { // sacadas
    const v = Math.floor(w / 3.1), qs = []; for (let k = 0; k < v; k++) if (r() < 0.45) qs.push(k);
    for (const s of lados) for (const q of qs) for (let k = 0; k < n; k++) { const cx = x - s * w / 2 + s * (q + 0.5) * 3.1, cz = z + s * (d / 2 + 0.62), by = y + k * h + 0.05; g.caixa(2.8, 0.16, 1.2, cx, by, cz, conc); g.caixa(2.8, 0.07, 0.07, cx, by + 1.08, cz + s * 0.56, { c: 0x2b2f31 }); for (let i = -4; i <= 4; i++) g.caixa(0.035, 0.94, 0.035, cx + i * 0.33, by + 0.16, cz + s * 0.56, { c: 0x2b2f31 }); for (const e of [-1, 1]) g.caixa(0.05, 1.0, 1.1, cx + e * 1.38, by + 0.12, cz, { c: 0x2b2f31 }); }
  } else if (est === 1) { for (const s of lados) for (let k = 0; k < n; k++) for (let i = 0; i < w / 3.1 - 1; i++) if (r() < 0.16) { const cx = x - s * w / 2 + s * (i + 0.5) * 3.1; g.caixa(0.85, 0.55, 0.5, cx, y + k * h + 0.24, z + s * (d / 2 + 0.3), { c: 0xc3c4bf, m: M.metal }); } }
  else if (est === 2) for (const s of lados) for (let k = 0; k < n; k++) { g.caixa(w + 0.3, 0.1, 0.85, x, y + k * h + 2.86, z + s * (d / 2 + 0.42), { c: 0xa7a49b, m: M.concreto }); }
  else for (const s of lados) for (let k = 0; k <= w / 4.8; k++) g.caixa(0.12, alt + 0.6, 0.34, x - w / 2 + Math.min(w, k * 4.8), y, z + s * (d / 2 + 0.16), { c: 0xa4a9ab, m: M.metal });
  return alt;
}

// parede curva entre duas alturas em volta de um contorno arredondado, com normal suave; `topo` e `baixo` fecham as pontas
const LADOS = 30;
function anel(g, a, b, x, z, y, h, o, topo, baixo) {
  const c = new T.Color(o.c), I = g.p.length / 3, P = []; let u = 0, px, pz;
  for (let i = 0; i <= LADOS; i++) { const t = i / LADOS * Math.PI * 2, C = Math.cos(t), S = Math.sin(t), e = 0.62, X = Math.sign(C) * Math.abs(C) ** e * a, Z = Math.sign(S) * Math.abs(S) ** e * b, nx = Math.sign(C) * Math.abs(C) ** (2 - e) / a, nz = Math.sign(S) * Math.abs(S) ** (2 - e) / b, l = Math.hypot(nx, nz); if (i) u += Math.hypot(X - px, Z - pz); px = X; pz = Z; P.push([x + X, z + Z]); for (const v of [0, h]) { g.p.push(x + X, y + v, z + Z); g.n.push(nx / l, 0, nz / l); g.c.push(c.r, c.g, c.b); g.u.push(-u, v); g.m.push(o.m ?? 0); } }
  for (let i = 0; i < LADOS; i++) { const k = I + i * 2; g.i.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  for (const [v, n, q] of [[h, 1, topo], [0, -1, baixo]]) { if (!q) continue; const K = g.p.length / 3, f = new T.Color(q.c); for (const [X, Z] of [[x, z], ...P]) { g.p.push(X, y + v, Z); g.n.push(0, n, 0); g.c.push(f.r, f.g, f.b); g.u.push(X, Z); g.m.push(q.m ?? 0); } for (let i = 1; i <= LADOS; i++) n > 0 ? g.i.push(K, K + i + 1, K + i) : g.i.push(K, K + i, K + i + 1); }
}
// torres de moradia da beira da baía: a de curvas, com peitoris claros que ondulam de andar em andar, e a de grade, com sacadas entre pilares
function condominio(g, n, w, d, x, y, z, raio = 12.9) {
  const s = Math.abs(Math.sin(x * 0.37 + z * 0.71)) * 9.7 % 1, h = 3.4, alt = n * h, vi = { c: s < 0.3 ? 0x4c5a60 : 0x586a74, m: M.vidro };
  if (s < 0.55) {
    const br = { c: s < 0.28 ? 0xd9d3c7 : 0xefebe2, m: M.reboco }, A = Math.min(w / 2, raio), B = d / 2 + 0.4, f = s * 20, on = (k, q) => 1 + 0.055 * Math.sin(k * 0.21 + f + q) + 0.03 * Math.sin(k * 0.47 + f * 2 + q);
    for (let k = 0; k <= n; k++) { const e = k > n - 4 ? 1 - (k - n + 4) * 0.045 : 1, a = A * on(k, 0) * e, b = B * on(k, 1.9) * e; if (k < n) anel(g, a - 1.5, b - 1.5, x, z, y + k * h, h, vi); anel(g, a, b, x, z, y + k * h - 0.2, k === n ? 1.5 : 1.15, br, k === n ? teto : br, br); }
    return alt;
  }
  const br = { c: [0xf1ede3, 0xe3ddd0, 0xe9e4dc][Math.floor(s * 97) % 3], m: M.reboco }, gu = { c: 0x93aab2, m: M.liso }, W = w - 1.6, D = d - 1.6, nx = Math.round(W / 5.4), nz = Math.round(D / 5.4);
  g.caixa(W, alt, D, x, y, z, { ...vi, topo: teto });
  for (let k = 0; k <= n; k++) { g.caixa(W + 2.6, 0.3, D + 2.6, x, y + k * h - 0.15, z, br); if (k < n) for (const t of [-1, 1]) { g.caixa(W + 2.5, 0.95, 0.06, x, y + k * h + 0.15, z + t * (D / 2 + 1.24), gu); g.caixa(0.06, 0.95, D + 2.5, x + t * (W / 2 + 1.24), y + k * h + 0.15, z, gu); } }
  for (const t of [-1, 1]) { for (let i = 0; i <= nx; i++) g.caixa(i % nx ? 0.34 : 1.5, alt + (i % nx ? 0 : 2.6), 1.5, x - W / 2 + i * W / nx, y, z + t * (D / 2 + 0.62), br); for (let i = 1; i < nz; i++) g.caixa(1.5, alt, 0.34, x + t * (W / 2 + 0.62), y, z - D / 2 + i * D / nz, br); }
  g.caixa(W * 0.34, alt + 4.2, D + 1.9, x, y, z, { c: br.c, m: M.fita, topo: teto }); // miolo fechado que corta a grade
  return alt;
}
// torre curva da beira d'água, com base larga, jardim e piscina no terraço
export function torreBaia(g, x, z, n) {
  const br = { c: 0xe6dfd0, m: M.reboco }, mato = { c: 0x4c6a34, m: 16 }; anel(g, 18.4, 26.4, x, z, 0, 5.4, { c: 0x4c5a60, m: M.vidro }); for (const y of [-2.6, -1.7, -0.8, 2.5, 5.2]) anel(g, 19.4, 27.4, x, z, y, 0.9, br, br, br);
  for (const s of [-1, 1]) { g.caixa(7.5, 0.12, 4.2, x + 3, 6.1, z + s * 22.4, { c: 0x2fb3c6, m: M.liso }); g.caixa(3, 1.3, 7, x - 10 * s, 6, z + s * 18, mato); }
  const alt = condominio(g, n, 31, 38, x, 6, z, 15.5); cobertura(g, 15, 17, x, 6.2 + alt, z, () => 0.5, 0xe9e5da); return [x - 19.4, x + 19.4, z - 27.4, z + 27.4, alt];
}
// torre da cidade; devolve o contorno do térreo para a colisão
export function torre(g, x, z, r, fator, giro = 1) {
  const w = 21 + r() * 7, d = 18 + r() * 6, e0 = fator > 1 && r() < 0.5 ? (r() < 0.42 ? 3 : 5) : Math.floor(r() * 6), est = e0 === 1 && fator > 1 ? 5 : e0, n = 4 + Math.floor((fator > 1 ? 0.25 + 0.75 * r() : r()) * (est === 3 ? 36 : est === 5 ? 30 : est === 4 ? 18 : 12) * fator), c = est === 1 ? pega(TIJOLO, r) : pega(REBOCO, r), y = 4.7;
  g.caixa(30.6, 0.1, 27.6, x, 0.13, z, conc);
  // térreo de lojas com marquise e pilares
  g.caixa(w + 2.4, 4.2, d + 2.4, x, 0.2, z, { c: 0x4a4d4c, m: M.vitrine, topo: teto });
  for (const s of [-1, 1]) { for (let k = 0; k <= 4; k++) { const cx = x - w / 2 - 0.9 + k * (w + 1.8) / 4; g.caixa(0.7, 4.3, 0.7, cx, 0.2, z + s * (d / 2 + 1.1), { c: est === 1 ? 0xa79f8e : 0x6d6c67, m: M.reboco }); } }
  g.caixa(w + 3, 0.75, d + 3, x, 3.95, z, { c: pega([0x2a2d2e, 0x5b5a55, 0x7a3a28, 0x34506a, 0x8c8779], r), m: M.reboco, topo: teto }); g.caixa(w + 4.6, 0.14, d + 4.6, x, 3.82, z, { c: 0x55585a, m: M.metal });
  for (const s of [-1, 1]) for (const k of [-1, 1]) letreiro(LOJAS, r, x + k * w * 0.26, 4.33, z + s * (d / 2 + 1.53), s > 0 ? 0 : Math.PI, 5.2, 0.62); // nomes das lojas do térreo
  if (est === 5) for (const s of [-1, 1]) { g.caixa(w + 2, 1.1, 0.9, x, 4.7, z + s * (d / 2 + 0.95), { c: 0x4c6a34, m: 16 }); g.caixa(0.9, 1.1, d, x + s * (w / 2 + 0.95), 4.7, z, { c: 0x4c6a34, m: 16 }); } // jardineira sobre as lojas
  let alt = 0, W = w, D = d;
  if (est === 4) { // recuos sucessivos, à moda dos anos 30
    for (const f of [1, 0.8, 0.58]) { const k = Math.max(2, Math.round(n / 3)); W = w * f; D = d * f; alt += andares(g, k, W, D, x, y + alt, z, r, 1, c); g.caixa(W + 0.7, 0.5, D + 0.7, x, y + alt - 0.3, z, { c: 0xbdb5a3, m: M.reboco, topo: teto }); }
    g.cil(0.5, 9, x, y + alt + 3, z, { c: 0x9da2a3, m: M.metal }, 0.08, 8);
  } else {
    alt = andares(g, n, w, d, x, y, z, r, est, c);
    if (est === 3 && n > 9) { W = w * 0.66; D = d * 0.66; alt += andares(g, 3, W, D, x, y + alt, z, r, 3, c); } else if (est !== 3) { g.caixa(w + 0.8, 0.42, d + 0.8, x, y + alt - 0.1, z, { c: est === 1 ? 0xbab2a1 : c, m: M.reboco, topo: teto }); if (est === 0) g.caixa(3.6, alt + 3.4, d * 0.42, x + w / 2 - 1, y, z, { c: pega(REBOCO, r), m: M.reboco, topo: teto }); }
  }
  if (est > 2 && est !== 4 && n > 14) { const ne = { c: pega(NEON, r), m: M.luz }, t = y + alt + 0.5; for (const s of [-1, 1]) { g.caixa(W + 0.4, 0.14, 0.14, x, t, z + s * (D / 2 + 0.15), ne); g.caixa(0.14, 0.14, D + 0.4, x + s * (W / 2 + 0.15), t, z, ne); } } // coroa acesa à noite
  cobertura(g, W, D, x, y + alt + 0.2, z, r, est === 3 ? 0x6d7477 : est === 5 ? 0xe9e5da : c);
  return [x - w / 2 - 1.5, x + w / 2 + 1.5, z - d / 2 - 1.5, z + d / 2 + 1.5, y + alt];
}

// hotel da avenida da praia: baixo, em cor clara, com faixas, quina de vidro, torre central e néon. A frente olha para o mar, em +x
// nomes inventados. A lista é preenchida enquanto a cidade é montada e desenhada de uma vez em letreiros()
const HOTEIS = ['Hotel Coral', 'Marlim', 'Hotel Atlântida', 'Brisa Sul', 'Hotel Flamingo', 'Maresia', 'Hotel Alvorada', 'Copa Palace'], LOJAS = ['Padaria Aurora', 'Ótica Central', 'Banca do Porto', 'Livros & Cia', 'Tecidos Rainha', 'Café Mirante', 'Relojoaria Sol', 'Discos Maré', 'Sapataria Veloz', 'Casa das Tintas', 'Bazar Oriente', 'Farol Turismo', 'Barbearia Norte', 'Doces da Vovó', 'Foto Relâmpago', 'Chaveiro 24 h', 'Lavanderia Neve', 'Flora Jardim', 'Papelaria Lápis', 'Som & Imagem', 'Pastelaria Cais', 'Moda Litoral', 'Empório Serra', 'Bicicletas Ladeira'], NOMES = [...HOTEIS, ...LOJAS];
const LETREIROS = [], letreiro = (l, r, x, y, z, giro, w, h, c) => LETREIROS.push([x, y, z, giro, w, h, NOMES.indexOf(pega(l, r)), c]);
// um desenho só: cada placa mostra um pedaço da mesma folha de nomes. Hotéis são letras soltas de néon; lojas têm fundo
export function letreiros() {
  const c = document.createElement('canvas'), W = 1024, H = 128; c.width = W * 2; c.height = H * 16; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  NOMES.forEach((n, i) => { const X = (i >> 4) * W, Y = (i & 15) * H, hot = i < HOTEIS.length; if (!hot) { x.fillStyle = ['#17303a', '#5a1f1c', '#efe9da', '#1f3d2c', '#23242a', '#c9923a'][i % 6]; x.fillRect(X, Y, W, H); } let t = 104; do x.font = `${hot ? 'italic 700' : '650'} ${t -= 4}px Sofia, sans-serif`; while (x.measureText(n).width > W * 0.92); x.fillStyle = hot ? '#fff' : i % 6 === 2 || i % 6 === 5 ? '#1c1e1d' : '#f6f0e0'; x.fillText(n, X + W / 2, Y + H * 0.54); });
  const map = descarta(new T.CanvasTexture(c)); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const m = new T.MeshStandardMaterial({ map, roughness: 0.5, alphaTest: 0.4, side: T.DoubleSide });
  gancho(m, 'letreiros', sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aL;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vMapUv*vec2(.5,.0625)+aL;'); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(.05+1.6*uNoite);'); });
  const l = LETREIROS.splice(0), o = copias(new T.PlaneGeometry(1, 1), l.map(([x, y, z, g, w, h, , c]) => [x, y, z, g, c ?? 0xffffff, [w, h, 1]]), m); o.geometry.setAttribute('aL', new T.InstancedBufferAttribute(Float32Array.from(l.flatMap(q => [(q[6] >> 4) * 0.5, 1 - ((q[6] & 15) + 1) / 16])), 2)); o.castShadow = false; o.frustumCulled = false; return o;
}
const FORTES = [0xe58f7b, 0x4f9aa8, 0xd97f8c, 0xe3a05c, 0x5fae9a, 0x8a7fc0], NEON = [0xff2f66, 0x18c8e0, 0xff9a1f, 0x7a4dff, 0x22e07a], CLARAS = [0xe9b9a6, 0xa9d0c6, 0xefe0b6, 0xb9cfe4, 0xe7c3cf, 0xf0ebdd, 0xcfe0b8];
export function hotel(g, x, z, r) {
  const d = 17.5, w = 38 + r() * 8, n = 3 + Math.floor(r() * 5), h = 3.3, X = x + 31 - w / 2 - 4, c = pega(CLARAS, r), alt = 4.4 + n * h, f = X + w / 2, br = { c: 0xf6f2e8, m: M.reboco }, cn = pega(NEON, r), ne = { c: cn, m: M.luz }, p = { c, m: M.reboco, topo: teto }, q = { c: pega(FORTES, r), m: M.reboco }, vi = { c: 0x4d6468, m: M.vidro }, gu = { c: 0xa9ccd0 }, R = 3.2;
  g.caixa(62, 0.1, 20, x, 0.13, z, conc); g.caixa(w - 0.6, 4.2, d - 0.6, X, 0.2, z, { c: 0x4a4d4c, m: M.vitrine, topo: teto }); g.caixa(w, n * h, d, X, 4.4, z, { c, m: M.janelas, topo: teto });
  // varandas de quina redonda dos dois lados da torre central, com porta de vidro
  for (let k = 0; k <= n; k++) {
    const y = 4.3 + k * h; g.caixa(w + 0.5, 0.22, d + 0.5, X, y, z, br); if (k < n) g.caixa(w + 0.12, 0.3, d + 0.12, X, y + 0.24, z, q);
    for (const s of [-1, 1]) { const zz = z + s * (d / 2 - R + 0.4), L = d / 2 - R - 1.6, zm = z + s * (1.9 + L / 2); g.cil(R, 0.22, f - 1.1, y, zz, br, R, 30); g.caixa(R - 1.1, 0.22, L, f + (R - 1.1) / 2, y, zm, br); if (k === n) continue; g.junta(new T.CylinderGeometry(R - 0.1, R - 0.1, 0.95, 22, 1, true, s > 0 ? 0 : Math.PI / 2, Math.PI / 2), f - 1.1, y + 0.7, zz, gu); g.caixa(0.05, 0.95, L + 0.3, f + R - 1.2, y + 0.22, zm, gu); g.caixa(0.09, 0.06, L + 0.3, f + R - 1.2, y + 1.17, zm, { c: 0xdfe3e2, m: M.metal }); g.quad([f + 0.04, y + 0.24, zm + L / 2], [f + 0.04, y + 0.24, zm - L / 2], [f + 0.04, y + 2.9, zm - L / 2], [f + 0.04, y + 2.9, zm + L / 2], vi, Math.round(L / 1.6) * 1.6, 3.4); }
  }
  g.caixa(1.9, alt + 2.6, 3.4, f + 0.5, 0.2, z, p); for (const s of [-1.1, 0, 1.1]) g.caixa(0.5, alt + 4.4 - Math.abs(s) * 1.4, 0.4, f + 1.5, 0.2, z + s, s ? br : q);
  for (const s of [-1.75, 1.75]) g.caixa(0.1, alt - 1.4, 0.1, f + 1.5, 4.6, z + s, ne); for (const y of [4.62, alt + 0.02]) g.caixa(0.1, 0.1, d + 0.3, f + 0.36, y, z, ne);
  // térreo: marquise sobre colunas e toldos
  g.caixa(4.2, 0.3, d * 0.86, f + 2.1, 3.7, z, br); g.caixa(0.08, 0.12, d * 0.86, f + 4.2, 3.8, z, ne); for (const s of [-1, 1]) for (const k of [0.16, 0.38]) g.cil(0.2, 3.5, f + 3.9, 0.2, z + s * d * k, br, 0.17, 14);
  letreiro(HOTEIS, r, f - 1.2, alt + 1.5, z, Math.PI / 2, 11, 1.7, cn);
  cobertura(g, w, d, X, alt + 0.1, z, r, c);
  return [X - w / 2, f + 1.6, z - d / 2, z + d / 2];
}

// Casco de loja: 29,6 por 19,5 m, frente aberta em z=11,5; aberto=false fecha com portas de enrolar
export const FRENTE = 11.5, PE = 4.35;
export function casco(g, vidro, { est = 0, n = 0, semente = 1, aberto = true, cor = 0x333333, listra = false, parede = null }) {
  let s = semente * 7919 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r(); r();
  const c = est === 1 ? pega(TIJOLO, r) : parede ?? pega(REBOCO, r), p = { c, m: M.reboco }, f = FRENTE, X = 14.8, zc = 1.75, e = { c: 0x24282a, m: M.liso }, I = (cor, m = M.liso) => ({ c: cor, m, int: 1 });
  g.caixa(30.4, 0.12, 27, 0, 0, 0, conc); g.caixa(29.6, 0.03, 1.9, 0, 0.12, 12.4, { c: 0x9d978a, m: M.piso });
  g.caixa(29.6, 4.7, 6.6, 0, 0.12, -4.7, p); g.caixa(1.2, 2.2, 0.1, 9, 0.12, -8.02, { c: 0x4d5356, m: M.metal }); // depósito nos fundos
  for (const k of [-1, 1]) g.caixa(0.3, 4.7, 12.9, k * (X - 0.15), 0.12, 5.05, p);
  g.caixa(29.6, 0.4, 13, 0, PE + 0.12, 5, { c, m: M.reboco, topo: teto });
  // quatro revestimentos: ripas de madeira, azulejo, tijolo aparente e chapa escura
  const jeito = aberto ? semente % 4 : 3, base = { c: [0x3a3835, 0x8f8a80, 0x55504a, 0x2b2e30][jeito], m: M.concreto }, pele = [{ c: 0x9a6b42, m: M.madeira }, { c: pega([0x2f6f6a, 0x34506a, 0xa9563a, 0xd9d2bf], r), m: M.piso }, { c: 0x9a5a40, m: M.tijolo }, { c: 0x3a3f42, m: M.liso }][jeito], friso = { c: jeito === 3 ? 0x8f9494 : 0xd9d4c6, m: jeito === 3 ? M.metal : M.reboco };
  for (const x of [-14.45, -7.4, 7.4, 14.45]) { g.caixa(0.7, 4.5, 0.6, x, 0.12, f - 0.1, est === 1 && jeito === 2 ? { c, m: M.tijolo } : p); if (!aberto) continue; if (jeito === 0) for (let i = 0; i < 6; i++) g.caixa(0.085, 3.1, 0.06, x - 0.3 + i * 0.12, 0.5, f + 0.23, pele); else g.caixa(0.74, 3.1, 0.08, x, 0.5, f + 0.22, pele); g.caixa(0.86, 0.42, 0.24, x, 0.12, f + 0.22, base); g.caixa(0.86, 0.12, 0.2, x, 3.42, f + 0.22, friso); }
  // caixa do letreiro com moldura, luz por baixo e cornija
  g.caixa(29.8, 1.25, 0.34, 0, 3.62, f + 0.1, { c: cor, m: M.liso }); g.caixa(29.9, 0.09, 0.44, 0, 3.56, f + 0.12, friso); g.caixa(29.9, 0.09, 0.44, 0, 4.82, f + 0.12, friso); g.caixa(30, 0.2, 0.66, 0, 4.91, f + 0.15, { c: 0xc9c4b6, m: M.reboco, topo: teto }); g.caixa(30.2, 0.1, 0.9, 0, 5.11, f + 0.15, { c: 0xb5b0a2, m: M.reboco, topo: teto }); g.caixa(29.4, 0.3, 0.3, 0, 3.34, f - 0.1, { c: 0x2b2e30, m: M.liso });
  if (aberto) { g.caixa(29, 0.03, 0.05, 0, 3.52, f + 0.2, { c: 0xffe2b0, m: M.luz }); for (const x of [-13.6, 13.6]) { g.barra([x, 3.3, f + 0.2], [x, 3.3, f + 1.5], 0.05, e); g.caixa(0.14, 0.86, 0.86, x, 2.3, f + 0.98, { c: cor, m: M.liso }); g.caixa(0.16, 0.5, 0.5, x, 2.48, f + 0.98, { c: 0xf6efdc, m: M.luz }); g.caixa(0.18, 0.07, 0.94, x, 3.16, f + 0.98, e); } }
  for (const x of [-11, -5.5, 0, 5.5, 11]) { g.barra([x, 5, f + 0.4], [x, 5.35, f + 0.8], 0.045, e); g.barra([x, 5.35, f + 0.8], [x, 5.1, f + 1.15], 0.045, e); g.cil(0.17, 0.16, x, 4.96, f + 1.18, e, 0.05, 12); g.cil(0.12, 0.02, x, 4.94, f + 1.18, { c: 0xffe6c0, m: M.luz }, 0.12, 10); }
  if (aberto) {
    g.caixa(29, 0.03, 12.9, 0, 0.12, 5, I(0xb9b3a5, M.piso));
    g.quad([-14.5, 0.12, -1.38], [14.5, 0.12, -1.38], [14.5, PE + 0.12, -1.38], [-14.5, PE + 0.12, -1.38], I(0xd9d4c7)); // parede do fundo
    g.quad([-14.48, 0.12, f - 0.4], [-14.48, 0.12, -1.38], [-14.48, PE + 0.12, -1.38], [-14.48, PE + 0.12, f - 0.4], I(0xcfcabd)); g.quad([14.48, 0.12, -1.38], [14.48, 0.12, f - 0.4], [14.48, PE + 0.12, f - 0.4], [14.48, PE + 0.12, -1.38], I(0xcfcabd));
    g.quad([-14.6, PE + 0.11, -1.4], [14.6, PE + 0.11, -1.4], [14.6, PE + 0.11, f], [-14.6, PE + 0.11, f], I(0xd6d3ca));
    for (let i = -2; i <= 2; i++) for (const z of [1.5, 6.5]) g.quad([i * 5.6 - 1.2, PE + 0.07, z - 0.3], [i * 5.6 + 1.2, PE + 0.07, z - 0.3], [i * 5.6 + 1.2, PE + 0.07, z + 0.3], [i * 5.6 - 1.2, PE + 0.07, z + 0.3], { c: 0xfff3dc, m: M.luz, int: 1 });
    // vidros dos dois lados e vão livre de 5 m no meio
    for (const k of [-1, 1]) { g.caixa(11.6, 0.38, 0.28, k * 8.5, 0.12, f, base); g.caixa(11.7, 0.05, 0.4, k * 8.5, 0.5, f + 0.03, friso); for (const x of [2.6, 4.7, 9.6, 12]) g.caixa(0.07, 2.8, 0.12, k * x, 0.55, f, e); g.caixa(11.8, 0.1, 0.16, k * 8.5, 3.26, f, e); vidro.caixa(11.7, 2.74, 0.02, k * 8.5, 0.54, f, { c: 0xffffff });
      // folha da porta aberta para dentro, com puxador
      const x = k * 2.5, z = f - 1.05; for (const q of [f - 0.1, f - 2]) g.caixa(0.05, 2.62, 0.07, x, 0.14, q, e); for (const y of [0.14, 2.7]) g.caixa(0.05, y > 1 ? 0.07 : 0.16, 1.95, x, y, z, e); vidro.caixa(0.02, 2.45, 1.85, x, 0.28, z, { c: 0xffffff }); g.cil(0.022, 0.9, x - k * 0.09, 0.85, f - 1.85, { c: 0xc9cccb, m: M.metal }, 0.022, 8); }
    g.caixa(5.2, 0.1, 0.16, 0, 2.86, f, e); vidro.caixa(5.1, 0.36, 0.02, 0, 2.94, f, { c: 0xffffff }); g.caixa(2.6, 0.02, 1.5, 0, 0.15, f + 0.95, { c: 0x2e2c2a, m: M.liso }); // bandeira e capacho
  } else {
    for (const x of [-11, -3.7, 3.7, 11]) { g.caixa(6.5, 3.5, 0.12, x, 0.12, f - 0.05, { c: pega([0x8d9192, 0x7a8486, 0x9a948a], r), m: M.rolo }); g.caixa(6.5, 0.14, 0.16, x, 0.12, f, e); }
  }
  // toldo de lona lisa sobre as vitrines, em parte das lojas
  if (aberto && !listra && semente % 3 === 0) for (const k of [-1, 1]) { const a = k * 8.5 - 5.7, b = k * 8.5 + 5.7, y0 = 2.72, y1 = 3.5, z0 = f + 1.7, z1 = f + 0.24, q = { c: cor }; g.quad([a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1], q); g.quad([b, y0 - 0.01, z0], [a, y0 - 0.01, z0], [a, y1 - 0.01, z1], [b, y1 - 0.01, z1], q); g.quad([a, y0 - 0.26, z0], [b, y0 - 0.26, z0], [b, y0, z0], [a, y0, z0], q); g.quad([b, y0 - 0.26, z0 - 0.01], [a, y0 - 0.26, z0 - 0.01], [a, y0, z0 - 0.01], [b, y0, z0 - 0.01], q); g.caixa(11.4, 0.04, 0.04, k * 8.5, y0 - 0.03, z0 - 0.03, e); for (const x of [a + 0.1, b - 0.1]) g.barra([x, 2.5, z1], [x, y0, z0 - 0.05], 0.035, e); }
  if (listra) for (let i = 0; i < 28; i++) { const x = -13.8 + i * 1.022, k = i % 2 ? 0xdcd6c6 : cor; g.quad([x - 0.511, 2.75, f + 1.9], [x + 0.511, 2.75, f + 1.9], [x + 0.511, 3.6, f + 0.25], [x - 0.511, 3.6, f + 0.25], { c: k }); g.quad([x + 0.511, 2.74, f + 1.9], [x - 0.511, 2.74, f + 1.9], [x - 0.511, 3.59, f + 0.25], [x + 0.511, 3.59, f + 0.25], { c: k }); g.quad([x - 0.511, 2.5, f + 1.9], [x + 0.511, 2.5, f + 1.9], [x + 0.511, 2.75, f + 1.9], [x - 0.511, 2.75, f + 1.9], { c: k }); }
  let y = 4.9; if (n) y += andares(g, n, 29.4, 19.4, 0, y, zc, r, est, c);
  if (n && est !== 3) g.caixa(30.1, 0.4, 20.1, 0, y - 0.1, zc, { c: est === 1 ? 0xbab2a1 : c, m: M.reboco, topo: teto });
  cobertura(g, 29.6, 19.5, 0, y + (n && est !== 3 ? 0.3 : 0), zc, r, c); g.cil(0.07, y, -14.95, 0.1, -3, { c: 0x8f9290 }, 0.07, 6); g.cil(0.07, y, 14.95, 0.1, 6, { c: 0x8f9290 }, 0.07, 6);
  return y;
}
