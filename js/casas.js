// Casas: térrea, moderna, mediterrânea e art déco, mais a vila de vidro e a mansão. Frente em +z, centro do terreno na origem.
// Cada desenho devolve o que barra a passagem: [x0, x1, z0, z1, altura]
import { Geo, M } from './geo.js';

const br = { c: 0xf0ece2, m: M.reboco }, conc = { c: 0xa9a59b, m: M.concreto }, laje = { c: 0xe9e5da, m: M.concreto }, mad = { c: 0x9a6a42, m: M.madeira }, preto = { c: 0x23272a, m: M.liso }, vidro = { c: 0x4d6468, m: M.vidro }, guarda = { c: 0xa9ccd0 }, sebe = { c: 0x4a6b30, m: M.folha }, grama = { c: 0x5f7a38, m: M.folha }, quente = { c: 0xffd9a0, m: M.luz }, agua = { c: 0x2fb3bd, m: M.piso }, deque = { c: 0xb08a62, m: M.madeira };
const pega = (l, r) => l[Math.floor(r() * l.length)], PASTEL = [0xf0d9c4, 0xcfe3dc, 0xf3e7c6, 0xd5e1ec, 0xefd3d4, 0xf0ece2, 0xe3ebcd, 0xf2c9a8];
// pano de vidro de chão a teto, em n folhas; a frente é +z, ou +x com lado = true
function pano(g, x, y, z, w, h, n = Math.max(1, Math.round(w / 1.6)), lado = 0) {
  const p = lado ? [[x, y, z + w / 2], [x, y, z - w / 2], [x, y + h, z - w / 2], [x, y + h, z + w / 2]] : [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]]; if (lado < 0) { const [a, b, c, d] = p; p.splice(0, 4, b, a, d, c); }
  g.quad(...p, vidro, n * 1.6, 3.4); const m = (a, l, b, k) => lado ? g.caixa(0.1, b, l, x, k, z + a, preto) : g.caixa(l, b, 0.1, x + a, k, z, preto); for (const s of [-1, 1]) m(s * w / 2, 0.09, h, y); m(0, w, 0.09, y); m(0, w + 0.09, 0.09, y + h - 0.05);
}
function janela(g, x, y, z, w, h, o = br) { pano(g, x, y, z + 0.03, w, h, Math.max(1, Math.round(w / 1.2))); g.caixa(w + 0.36, 0.1, 0.3, x, y - 0.12, z + 0.08, o); g.caixa(w + 0.36, 0.12, 0.22, x, y + h + 0.02, z + 0.06, o); }
const porta = (g, x, z, y = 0.2) => { g.caixa(1.15, 2.35, 0.14, x, y, z, mad); g.caixa(0.05, 0.9, 0.08, x + 0.42, y + 0.7, z + 0.1, { c: 0xc9cccb, m: M.metal }); g.caixa(0.14, 0.3, 0.12, x - 0.95, y + 1.75, z + 0.04, quente); };
const garagem = (g, x, z, w, o = { c: 0xd9d5ca, m: M.rolo }) => { g.caixa(w, 2.5, 0.12, x, 0.18, z, o); g.caixa(w + 0.3, 0.16, 0.2, x, 2.68, z, preto); };
// telhado de quatro águas, com beiral
function aguas(g, w, d, sobe, x, y, z, o, b = 0.6) {
  const X = w / 2 + b, Z = d / 2 + b, e = Math.max(0, X - Z), f = Math.max(0, Z - X), P = (a, h, c) => [x + a, y + h, z + c]; g.caixa(2 * X, 0.16, 2 * Z, x, y - 0.14, z, br);
  g.quad(P(-X, 0, Z), P(X, 0, Z), P(e, sobe, f), P(-e, sobe, f), o); g.quad(P(X, 0, -Z), P(-X, 0, -Z), P(-e, sobe, -f), P(e, sobe, -f), o); g.quad(P(X, 0, Z), P(X, 0, -Z), P(e + 0.001, sobe, -f - 0.001), P(e, sobe, f + 0.001), o); g.quad(P(-X, 0, -Z), P(-X, 0, Z), P(-e - 0.001, sobe, f + 0.001), P(-e, sobe, -f - 0.001), o);
}
// parede de arcos ao longo de x: n vãos de largura v entre pilares
function arcos(g, x, z, n, v, pilar, alto, topo, o, esp = 0.35) {
  const L = n * v + (n + 1) * pilar, x0 = x - L / 2, R = v / 2; for (let i = 0; i <= n; i++) { const a = x0 + pilar / 2 + i * (v + pilar); g.caixa(pilar, topo - 0.2, esp, a, 0.2, z, o); g.caixa(pilar + 0.14, 0.16, esp + 0.14, a, alto - 0.1, z, br); g.caixa(pilar + 0.14, 0.24, esp + 0.14, a, 0.2, z, br); }
  for (let i = 0; i < n; i++) { const c = x0 + pilar + R + i * (v + pilar), N = 14; for (let k = 0; k < N; k++) { const A = Math.PI * (1 - k / N), B = Math.PI * (1 - (k + 1) / N), a = [c + Math.cos(A) * R, alto + Math.sin(A) * R], b = [c + Math.cos(B) * R, alto + Math.sin(B) * R], f = z + esp / 2, t = z - esp / 2; g.quad([a[0], a[1], f], [b[0], b[1], f], [b[0], topo, f], [a[0], topo, f], o); g.quad([b[0], b[1], t], [a[0], a[1], t], [a[0], topo, t], [b[0], topo, t], o); g.quad([a[0], a[1], t], [b[0], b[1], t], [b[0], b[1], f], [a[0], a[1], f], o); } }
}
const vaso = (g, x, z, k = 1) => { g.cil(0.24 * k, 0.5 * k, x, 0.2, z, { c: 0xb5623c, m: M.liso }, 0.32 * k, 12); for (const [a, h, y, b] of [[0.2, 0.2, 0.66, 0.38], [0.38, 0.26, 0.86, 0.38], [0.38, 0.2, 1.12, 0.18]]) g.cil(a * k, h * k, x, y * k, z, sebe, b * k, 12); };
const piscina = (g, x, z, w, d) => { g.caixa(w + 2.4, 0.06, d + 2.4, x, 0.16, z, deque); g.caixa(w + 0.5, 0.1, d + 0.5, x, 0.16, z, br); g.caixa(w, 0.03, d, x, 0.245, z, agua); };
const cadeira = (g, x, z) => { g.caixa(0.7, 0.1, 1.9, x, 0.5, z, br); g.quad([x - 0.35, 0.6, z - 0.5], [x + 0.35, 0.6, z - 0.5], [x + 0.35, 1.15, z - 1.1], [x - 0.35, 1.15, z - 1.1], br); for (const a of [-0.28, 0.28]) for (const b of [-0.8, 0.8]) g.caixa(0.06, 0.32, 0.06, x + a, 0.2, z + b, mad); };
const LUZ = (g, x, z) => { g.cil(0.05, 0.6, x, 0.18, z, preto, 0.05, 6); g.cil(0.08, 0.12, x, 0.72, z, quente, 0.08, 8); };
// jardim da frente: sebe sobre mureta, caminho até a porta, entrada do carro e muros laterais
function terreno(g, L, P, c, px, carro) {
  const X = L / 2, Z = P / 2, m = { c, m: M.reboco, topo: conc }; g.caixa(L, 0.08, P, 0, 0.1, 0, grama); g.caixa(1.7, 0.05, Z, px, 0.16, Z / 2, { c: 0xc9c2b2, m: M.piso }); g.caixa(carro[1], 0.05, Z, carro[0], 0.16, Z / 2, laje);
  for (const s of [-1, 1]) { g.caixa(0.16, 1.7, P - 7, s * (X - 0.08), 0.14, -3.4, m); g.caixa(0.7, 1, 6.6, s * (X - 0.4), 0.16, Z - 3.6, sebe); } g.caixa(L, 1.7, 0.16, 0, 0.14, -Z + 0.1, m);
  const cortes = [[px - 0.9, px + 0.9], [carro[0] - carro[1] / 2, carro[0] + carro[1] / 2]].sort((a, b) => a[0] - b[0]), sol = []; let a = -X; for (const [u, v] of [...cortes, [X, X]]) { if (u - a > 0.5) { const w = u - a, x = (a + u) / 2; g.caixa(w, 0.6, 0.3, x, 0.14, Z - 0.25, m); g.caixa(w - 0.1, 0.55, 0.6, x, 0.7, Z - 0.3, sebe); sol.push([a, u, Z - 0.6, Z, 1.2]); } a = Math.max(a, v); }
  for (const x of [px - 1.1, px + 1.1]) LUZ(g, x, Z - 2.2); for (const s of [-1, 1]) sol.push([s > 0 ? X - 0.2 : -X, s > 0 ? X : 0.2 - X, -Z, Z, 1.7]); sol.push([-X, X, -Z, 0.2 - Z, 1.7]); return sol;
}

function terrea(g, r) {
  const c = pega(PASTEL, r), t = { c: pega([0xb0603f, 0x8d8a84, 0x6f7a80, 0xa45338], r), m: M.telha }, p = { c, m: M.reboco }, sol = terreno(g, 15.2, 26.6, c, -2, [4.6, 3.2]);
  g.caixa(8.6, 3.1, 9, -2.6, 0.18, -1.5, p); aguas(g, 8.6, 9, 2, -2.6, 3.4, -1.5, t); g.caixa(5, 2.9, 6.6, 4.4, 0.18, -2, p); aguas(g, 5, 6.6, 1.5, 4.4, 3.15, -2, t); garagem(g, 4.6, 1.36, 3); g.caixa(8.7, 0.45, 9.1, -2.6, 0.18, -1.5, { c: 0xb8ab97, m: M.piso });
  g.caixa(6, 0.1, 2.6, -2.4, 0.18, 4.2, { c: 0xc9b99f, m: M.piso }); for (const x of [-5.2, -2.4 - 1.1, 0.4]) { g.cil(0.14, 2.7, x, 0.2, 5.2, br, 0.13, 12); g.caixa(0.4, 0.12, 0.4, x, 2.86, 5.2, br); } g.quad([-5.6, 2.95, 5.7], [0.8, 2.95, 5.7], [0.8, 3.7, 2.7], [-5.6, 3.7, 2.7], t); g.caixa(6.4, 0.1, 3, -2.4, 2.84, 4.2, br);
  porta(g, -2, 3.02); janela(g, -4.6, 1, 3, 1.9, 1.5); janela(g, 0.3, 1, 3, 1.5, 1.5); for (const x of [-5.2, -1]) { g.quad([x + 0.9, 1, -6.04], [x - 0.9, 1, -6.04], [x - 0.9, 2.5, -6.04], [x + 0.9, 2.5, -6.04], vidro, 1.6, 3.4); } vaso(g, -5.6, 5.9); vaso(g, 0.9, 5.9); vaso(g, 2.5, 2);
  return [...sol, [-6.9, 1.7, -6, 3, 5.4], [1.7, 6.9, -5.3, 1.3, 4.6]];
}
function moderna(g, r) {
  const b = pega([{ c: 0xf4f2ec, m: M.reboco }, { c: 0xe6e1d6, m: M.reboco }, { c: 0x55595b, m: M.concreto }], r), p2 = pega([mad, { c: 0x6b4a34, m: M.madeira }, { c: 0x8f8a80, m: M.tijolo }], r), sol = terreno(g, 15.2, 26.6, 0xf0ece2, -1.2, [4.3, 3.6]);
  // térreo: sala de vidro, painel de madeira e garagem recuada
  g.caixa(7.4, 3, 8, -3, 0.18, -2, b); pano(g, -4.4, 0.2, 2.06, 4.4, 2.8); g.caixa(2.2, 3, 0.2, -1.1, 0.18, 2, p2); porta(g, -1.2, 2.16); g.caixa(5.6, 2.9, 7, 3.9, 0.18, -2.6, { c: 0x4a4e50, m: M.concreto }); garagem(g, 4.3, 0.96, 3.4, { c: 0x5a4433, m: M.madeira });
  // andar de cima: moldura em balanço, com varanda e guarda-corpo de vidro
  const y = 3.18, x0 = -6.4, x1 = 5.2, z0 = -6, z1 = 3.8, w = x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = z1 - z0; g.caixa(w, 0.35, d, cx, y, cz, b); g.caixa(w, 0.4, d, cx, y + 3.1, cz, b); for (const x of [x0 + 0.17, x1 - 0.17]) g.caixa(0.34, 2.8, d, x, y + 0.33, cz, b); g.caixa(w - 0.6, 2.8, d - 2.2, cx, y + 0.33, cz - 1, b);
  pano(g, -3, y + 0.36, z1 - 2.06, 5.6, 2.7); g.caixa(3.6, 2.78, 0.16, 2.6, y + 0.34, z1 - 2.04, p2); g.caixa(0.8, 1.9, 0.2, 2.6, y + 0.8, z1 - 2, vidro); g.caixa(w - 0.7, 0.95, 0.05, cx, y + 0.35, z1 - 0.12, guarda); g.caixa(w - 0.7, 0.05, 0.09, cx, y + 1.3, z1 - 0.12, preto);
  g.caixa(w - 1.4, 0.06, 0.06, cx, y - 0.05, z1 - 0.4, quente); g.caixa(2.4, 1, 3, -2.5, y + 3.5, -2.6, b); for (let i = 0; i < 3; i++) g.caixa(1.5, 0.08, 2.4, 1 + i * 1.7, y + 3.6, -3, { c: 0x1d2b40, m: M.vidro }); piscina(g, -2.4, -9.8, 6, 3); cadeira(g, 3, -9.4); cadeira(g, 4.3, -9.4); vaso(g, 0.7, 2.6, 1.2); vaso(g, -6.2, 5, 1.2);
  return [...sol, [-6.7, 1.1, -6, 2.1, 6.8], [1.1, 6.7, -6, 1, 6.8]];
}
function mediterranea(g, r) {
  const c = pega([0xf3e6cf, 0xf0d2b0, 0xf4ddd0, 0xefe9dc], r), p = { c, m: M.reboco }, t = { c: 0xb8623c, m: M.telha }, sol = terreno(g, 15.2, 26.6, c, -1.5, [4.8, 3.2]);
  g.caixa(9, 6.3, 8.4, -1.9, 0.18, -2, p); aguas(g, 9, 8.4, 2, -1.9, 6.62, -2, t, 0.75); g.caixa(4.6, 3.2, 6.4, 4.8, 0.18, -2.6, p); aguas(g, 4.6, 6.4, 1.3, 4.8, 3.5, -2.6, t); garagem(g, 4.8, 0.66, 3, mad);
  arcos(g, -1.9, 4.8, 3, 2.3, 0.42, 1.85, 3.45, p); g.caixa(9, 0.12, 2.9, -1.9, 0.18, 3.5, { c: 0xc08a5e, m: M.piso }); g.caixa(9.1, 0.26, 3, -1.9, 3.36, 3.5, br); for (const x of [-6.22, 2.42]) arcosLado(g, x, 3.5, p);
  for (let i = 0; i <= 26; i++) g.caixa(0.035, 0.9, 0.035, -6.2 + i * 0.331, 3.62, 4.85, preto); g.caixa(8.7, 0.06, 0.07, -1.9, 4.5, 4.85, preto); for (const x of [-6.25, 2.45]) { g.caixa(0.06, 0.06, 2.6, x, 4.5, 3.5, preto); for (let i = 0; i < 8; i++) g.caixa(0.035, 0.9, 0.035, x, 3.62, 2.4 + i * 0.33, preto); }
  porta(g, -1.5, 2.26); janela(g, -4.4, 0.9, 2.2, 1.5, 1.8); janela(g, 1, 0.9, 2.2, 1.3, 1.8); for (const x of [-4.7, -1.9, 0.9]) { pano(g, x, 3.65, 2.26, 1.4, 2.2, 1); for (const s of [-1, 1]) g.caixa(0.62, 2.2, 0.07, x + s * 1.06, 3.65, 2.27, { c: 0x4f7a78, m: M.madeira }); }
  g.caixa(1, 1.6, 1, -4.6, 7.4, -4, p); g.caixa(1.25, 0.14, 1.25, -4.6, 9, -4, t); piscina(g, -1.5, -10, 6.4, 3); vaso(g, -6.6, 5.6, 1.3); vaso(g, 2.8, 5.6, 1.3); vaso(g, 2.7, 1.6);
  return [...sol, [-6.5, 2.6, -6.2, 2.2, 8], [2.6, 7.1, -5.8, 0.7, 4.6], ...[-6.2, -3.4, -0.7, 2.1].map(x => [x - 0.05, x + 0.35, 4.6, 5, 3.4])];
}
const arcosLado = (g, x, z, p) => { g.caixa(0.35, 0.9, 2.4, x, 2.5, z, p); };
function deco(g, r) {
  const [c, f] = pega([[0xf3c9bd, 0x59a7a5], [0xbfe0d6, 0xe58f7b], [0xf3e4b3, 0x4f9aa8], [0xc9d9ef, 0xe3a05c], [0xf4f0e6, 0xd97f8c]], r), p = { c, m: M.reboco }, q = { c: f, m: M.reboco }, sol = terreno(g, 15.2, 26.6, c, 0.4, [4.9, 3]), R = 2.4;
  // caixa com a quina da esquerda redonda e abas contínuas em cada andar
  const faixa = (y, h, sai, o) => { g.caixa(9.6 - R + sai, h, 8.6 + sai * 2, -2.2 + R / 2 + sai / 2, y, -1.9, o); g.caixa(R + 0.02, h, 8.6 - R + sai, -7 + R / 2, y, -1.9 - R / 2 - sai / 2, o); if (sai) g.caixa(sai, h, 8.6 - R, -7 - sai / 2, y, -1.9 - R / 2, o); g.cil(R + sai, h, -7 + R, y, 2.4 - R, o, R + sai, 36); };
  faixa(0.18, 6.6, 0, p); faixa(0.18, 0.5, 0.05, q); for (const y of [2.95, 6.15]) faixa(y, 0.16, 0.7, br); faixa(6.78, 0.5, 0.08, p); faixa(7.25, 0.1, 0.16, br); for (const y of [3.35, 3.6]) faixa(y, 0.09, 0.06, q);
  // vidro curvo na quina
  for (const y of [0.95, 4.1]) { g.curva((u, v) => { const a = Math.PI * (1 - u * 0.5); return [-7 + R + Math.cos(a) * (R + 0.04), y + v * 1.75, 2.4 - R + Math.sin(a) * (R + 0.04)]; }, 14, 1, { ...vidro }); for (let i = 0; i <= 4; i++) { const a = Math.PI * (1 - i / 8); g.caixa(0.08, 1.75, 0.08, -7 + R + Math.cos(a) * (R + 0.05), y, 2.4 - R + Math.sin(a) * (R + 0.05), br); } }
  janela(g, -2.7, 0.95, 2.4, 2.4, 1.75); janela(g, -2.7, 4.1, 2.4, 2.4, 1.75); g.caixa(2.3, 8.4, 0.7, 0.5, 0.18, 2.5, p); for (const x of [-0.3, 0.5, 1.3]) g.caixa(0.22, 8.9 - Math.abs(x - 0.5), 0.2, x, 0.18, 2.92, q); porta(g, 0.4, 3.06); g.caixa(2.8, 0.16, 1.5, 0.4, 2.75, 3.4, br); for (const y of [4.3, 5.5]) g.junta(new Geo().cil(0.42, 0.1, 0, 0, 0, vidro, 0.42, 20).fim(), 1.95, y, 2.42, vidro, 'z');
  g.caixa(4.8, 3.1, 6.6, 4.9, 0.18, -2.4, p); g.caixa(5, 0.16, 7.2, 4.9, 3.28, -2.2, br); garagem(g, 4.9, 0.96, 3, { c: f, m: M.rolo }); g.caixa(0.07, 7.6, 0.07, 1.78, 0.6, 2.9, { c: 0xff2f66, m: M.luz }); g.caixa(0.07, 7.6, 0.07, -0.78, 0.6, 2.9, { c: 0xff2f66, m: M.luz }); piscina(g, -2, -9.9, 6, 3); vaso(g, 2.4, 2.2); vaso(g, -1.2, 3.4);
  return [...sol, [-7, 2.6, -6.2, 2.6, 7.4], [2.5, 7.3, -5.7, 0.9, 3.4]];
}
// terreno de 30 por 36 m: três volumes em balanço, vidro inteiro, deque e piscina de borda na frente
function vila(g) {
  const b = { c: 0xf5f3ee, m: M.reboco }, sol = terreno(g, 28, 36, 0xf0ece2, -3, [9.6, 5]); g.caixa(16, 3.4, 10, -3.6, 0.18, -6, b); pano(g, -5, 0.22, -0.94, 12, 3.2); g.caixa(2.8, 3.4, 0.3, 2.9, 0.18, -1, mad); porta(g, 2.9, -0.8); pano(g, -11.64, 0.22, -6, 8, 3.2, 5, -1); g.caixa(7.4, 3.1, 9, 8.1, 0.18, -7, { c: 0x5a5d5e, m: M.concreto }); garagem(g, 9.6, -2.44, 4.6, { c: 0x5a4433, m: M.madeira });
  const y = 3.6; g.caixa(21, 0.42, 13, -1.2, y, -5.2, b); g.caixa(21, 0.46, 13, -1.2, y + 3.5, -5.2, b); for (const x of [-11.5, 9.1]) g.caixa(0.4, 3.1, 13, x, y + 0.42, -5.2, b); g.caixa(19.8, 3.1, 9.6, -1.2, y + 0.42, -6.8, b); pano(g, -4.6, y + 0.45, -1.94, 12.4, 3); g.caixa(5.4, 3.08, 0.18, 5.4, y + 0.43, -1.92, mad); g.caixa(20.2, 1, 0.06, -1.2, y + 0.42, 1.16, guarda); g.caixa(20.2, 0.06, 0.1, -1.2, y + 1.42, 1.16, preto); g.caixa(19, 0.06, 0.08, -1.2, y - 0.05, 0.8, quente);
  g.caixa(9, 2.9, 7, 2.6, y + 3.96, -7.4, { c: 0x5a5d5e, m: M.concreto }); pano(g, 2.6, y + 4, -3.86, 8.4, 2.6); g.caixa(10, 0.24, 8.4, 2.6, y + 6.86, -7, b); for (const x of [-9.8, -5, 0]) g.cil(0.14, 3.45, x, 0.18, 0.9, preto, 0.14, 10);
  piscina(g, -7.6, 6.6, 10, 4.4); for (let i = 0; i < 4; i++) cadeira(g, -11.4 + i * 2.2, 11.6); g.caixa(3.4, 0.12, 3.4, 1, 2.7, 7.4, br); for (const a of [-1.5, 1.5]) for (const b2 of [-1.5, 1.5]) g.caixa(0.12, 2.6, 0.12, 1 + a, 0.18, 7.4 + b2, br); g.caixa(2.2, 0.45, 0.9, 1, 0.18, 6.4, laje); vaso(g, 5, 0.2, 1.6); vaso(g, 5, 14, 1.6); piscina(g, -2, -14.4, 8, 2.6);
  return [...sol, [-11.7, 4.6, -11, -0.8, 7.6], [4.6, 11.9, -11.5, -2.4, 7.6], [-12.6, -2.6, 4.4, 8.8, 0.3]];
}
// mansão: corpo de dois andares com pórtico, duas alas de arcos, telha, fonte e piscina
function mansao(g) {
  const p = { c: 0xf4e7d2, m: M.reboco }, t = { c: 0xb8623c, m: M.telha }, sol = terreno(g, 36, 34, 0xf4e7d2, 0, [11, 4.4]); g.caixa(15, 7.6, 10, 0, 0.18, -5, p); aguas(g, 15, 10, 2.8, 0, 7.96, -5, t, 0.9); g.caixa(15.2, 0.3, 10.2, 0, 3.9, -5, br);
  for (const s of [-1, 1]) { g.caixa(8, 4.2, 9, s * 11.4, 0.18, -5.6, p); aguas(g, 8, 9, 1.9, s * 11.4, 4.56, -5.6, t, 0.8); arcos(g, s * 11.4, 0.7, 2, 2.6, 0.5, 2, 4.1, p); g.caixa(7.6, 0.24, 2.2, s * 11.4, 4.06, -0.2, br); g.caixa(7.6, 0.12, 2.2, s * 11.4, 0.18, -0.2, { c: 0xc08a5e, m: M.piso }); }
  pano(g, -13, 0.4, -1.04, 1.9, 2.6); pano(g, -9.8, 0.4, -1.04, 1.9, 2.6); garagem(g, 11.4, -1.04, 5.6, mad);
  for (const x of [-3.6, -1.6, 1.6, 3.6]) { g.cil(0.36, 0.3, x, 0.18, 2.3, br, 0.36, 16); g.cil(0.27, 6.7, x, 0.4, 2.3, br, 0.22, 16); g.caixa(0.7, 0.24, 0.7, x, 7.1, 2.3, br); } g.caixa(9, 0.6, 3.6, 0, 7.3, 1.2, br); g.quad([-4.7, 7.9, 3.05], [4.7, 7.9, 3.05], [0.01, 9.7, 3.05], [-0.01, 9.7, 3.05], p); g.quad([4.8, 7.88, 3.2], [4.8, 7.88, -2], [0, 9.8, -2], [0, 9.8, 3.2], t); g.quad([-4.8, 7.88, -2], [-4.8, 7.88, 3.2], [0, 9.8, 3.2], [0, 9.8, -2], t); for (let i = 0; i < 3; i++) g.caixa(9 - i * 0.5, 0.12, 4.4 - i * 0.6, 0, 0.18 + i * 0.1, 1.8, laje);
  for (const s of [-0.62, 0.62]) porta(g, s, 0.08, 0.45); pano(g, 0, 4.4, 0.06, 2.6, 2.6, 2); g.caixa(3.4, 0.2, 1.4, 0, 4.2, 0.7, br); for (let i = 0; i <= 10; i++) g.caixa(0.04, 0.95, 0.04, -1.6 + i * 0.32, 4.4, 1.32, preto); g.caixa(3.3, 0.07, 0.07, 0, 5.35, 1.32, preto); for (const x of [-5.7, 5.7]) { janela(g, x, 1, 0, 1.7, 2.3); janela(g, x, 4.7, 0, 1.7, 2.1); } for (const x of [-3, 3]) janela(g, x, 4.7, 0, 1.2, 2.1);
  g.cil(2.4, 0.5, 0, 0.18, 9, laje, 2.4, 32); g.cil(2.15, 0.05, 0, 0.66, 9, agua, 2.15, 32); g.cil(0.3, 1.5, 0, 0.6, 9, laje, 0.2, 14); g.cil(0.25, 0.25, 0, 2, 9, laje, 1, 24); g.cil(0.14, 0.8, 0, 2.2, 9, laje, 0.1, 10); g.cil(4.2, 0.05, 0, 0.155, 9, { c: 0xc9c2b2, m: M.piso }, 4.2, 32);
  piscina(g, 0, -13.2, 13, 3); for (const x of [-9, 9, 11.2]) cadeira(g, x, -13); for (const x of [-5, 5, -7.6, 7.6]) vaso(g, x, 3.6, 1.5); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.cil(0.75, 1.5, s * 5 + s * i * 0.01, 0.18, 7 + i * 3.4, sebe, 0.15, 12);
  return [...sol, [-7.6, 7.6, -10, 0.1, 10], [-15.6, -7.4, -10.2, -1, 6], [7.4, 15.6, -10.2, -1, 6], [-2.4, 2.4, 6.6, 11.4, 1.6], ...[-3.6, -1.6, 1.6, 3.6].map(x => [x - 0.3, x + 0.3, 2, 2.6, 7])];
}
export const TIPOS = { terrea, moderna, mediterranea, deco, vila, mansao }, COMUNS = ['terrea', 'moderna', 'mediterranea', 'deco'];
// põe uma casa em g, girada em quartos de volta (0 = frente para +z, 1 = +x, 2 = -z, 3 = -x), e devolve os contornos no mundo
export function poeCasa(g, tipo, x, z, quarto, r) {
  const m = new Geo(), a = quarto * Math.PI / 2, s = Math.round(Math.sin(a)), c = Math.round(Math.cos(a)), sol = TIPOS[tipo](m, r); g.soma(m, x, z, a, 0.02);
  return sol.map(([x0, x1, z0, z1, h]) => { const u = [x0 * c + z0 * s, x1 * c + z1 * s], v = [z0 * c - x0 * s, z1 * c - x1 * s]; return [x + Math.min(...u), x + Math.max(...u), z + Math.min(...v), z + Math.max(...v), h]; });
}
