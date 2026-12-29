// Desenho dos prédios: casco das lojas em que se entra, torres, casas e o que vai no telhado
import { M } from './geo.js';

const conc = { c: 0x8d8b85, m: M.concreto }, teto = { c: 0x7b7973, m: M.concreto };
const REBOCO = [0xc9bda3, 0xb7b1a4, 0xd3ccbc, 0xa9b0aa, 0xc2a48c, 0xb9a27f, 0x9aa5a8, 0xd9d2c0], TIJOLO = [0x8c4a36, 0x7a4334, 0x9a5a40, 0x6f4a3c];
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
  const m = ESTILOS[est], h = est === 3 ? 3.4 : 3.3, alt = n * h, fx = { c: est === 1 ? 0xb9b1a0 : est === 3 ? 0x3b4245 : c, m: est === 3 ? M.metal : M.reboco }, lados = fundo ? [1, -1] : [1];
  g.caixa(w, alt, d, x, y, z, { c: est === 3 ? 0x4b585e : c, m, topo: teto });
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

// torre da cidade; devolve o contorno do térreo para a colisão
export function torre(g, x, z, r, fator, giro = 1) {
  const w = 21 + r() * 7, d = 18 + r() * 6, est = Math.floor(r() * 5), n = 4 + Math.floor(r() * (est === 3 ? 24 : est === 4 ? 18 : 12) * fator), c = est === 1 ? pega(TIJOLO, r) : pega(REBOCO, r), y = 4.7;
  g.caixa(30.6, 0.1, 27.6, x, 0.13, z, conc);
  // térreo de lojas com marquise e pilares
  g.caixa(w + 2.4, 4.2, d + 2.4, x, 0.2, z, { c: 0x4a4d4c, m: M.vitrine, topo: teto });
  for (const s of [-1, 1]) { for (let k = 0; k <= 4; k++) { const cx = x - w / 2 - 0.9 + k * (w + 1.8) / 4; g.caixa(0.7, 4.3, 0.7, cx, 0.2, z + s * (d / 2 + 1.1), { c: est === 1 ? 0xa79f8e : 0x6d6c67, m: M.reboco }); } }
  g.caixa(w + 3, 0.75, d + 3, x, 3.95, z, { c: pega([0x2a2d2e, 0x5b5a55, 0x7a3a28, 0x34506a, 0x8c8779], r), m: M.reboco, topo: teto }); g.caixa(w + 4.6, 0.14, d + 4.6, x, 3.82, z, { c: 0x55585a, m: M.metal });
  let alt = 0, W = w, D = d;
  if (est === 4) { // recuos sucessivos, à moda dos anos 30
    for (const f of [1, 0.8, 0.58]) { const k = Math.max(2, Math.round(n / 3)); W = w * f; D = d * f; alt += andares(g, k, W, D, x, y + alt, z, r, 1, c); g.caixa(W + 0.7, 0.5, D + 0.7, x, y + alt - 0.3, z, { c: 0xbdb5a3, m: M.reboco, topo: teto }); }
    g.cil(0.5, 9, x, y + alt + 3, z, { c: 0x9da2a3, m: M.metal }, 0.08, 8);
  } else {
    alt = andares(g, n, w, d, x, y, z, r, est, c);
    if (est === 3 && n > 9) { W = w * 0.66; D = d * 0.66; alt += andares(g, 3, W, D, x, y + alt, z, r, 3, c); } else if (est !== 3) { g.caixa(w + 0.8, 0.42, d + 0.8, x, y + alt - 0.1, z, { c: est === 1 ? 0xbab2a1 : c, m: M.reboco, topo: teto }); if (est === 0) g.caixa(3.6, alt + 3.4, d * 0.42, x + w / 2 - 1, y, z, { c: pega(REBOCO, r), m: M.reboco, topo: teto }); }
  }
  cobertura(g, W, D, x, y + alt + 0.2, z, r, est === 3 ? 0x6d7477 : c);
  return [x - w / 2 - 1.5, x + w / 2 + 1.5, z - d / 2 - 1.5, z + d / 2 + 1.5];
}

// hotel da avenida da praia: baixo, em cor clara, com faixas, quina de vidro, torre central e néon. A frente olha para o mar, em +x
const NEON = [0xff5f7e, 0x4fd6e0, 0xffb347, 0x9a7bff, 0x63e39a], CLARAS = [0xe9b9a6, 0xa9d0c6, 0xefe0b6, 0xb9cfe4, 0xe7c3cf, 0xf0ebdd, 0xcfe0b8];
export function hotel(g, x, z, r) {
  const d = 17.5, w = 38 + r() * 8, n = 3 + Math.floor(r() * 5), h = 3.3, X = x + 31 - w / 2 - 4, c = pega(CLARAS, r), alt = 4.4 + n * h, f = X + w / 2, br = { c: 0xf1ede2, m: M.reboco }, ne = { c: pega(NEON, r), m: M.luz }, p = { c, m: M.reboco, topo: teto };
  g.caixa(62, 0.1, 20, x, 0.13, z, conc); g.caixa(w - 0.6, 4.2, d - 0.6, X, 0.2, z, { c: 0x4a4d4c, m: M.vitrine, topo: teto }); g.caixa(w, n * h, d, X, 4.4, z, { c, m: M.janelas, topo: teto });
  for (let k = 0; k <= n; k++) { g.caixa(w + 1.1, 0.22, d + 0.5, X, 4.3 + k * h, z, br); if (k < n) for (const s of [-1, 1]) g.caixa(1.3, 0.12, d * 0.36, f + 0.6, 4.4 + k * h + 2.6, z + s * d * 0.29, br); }
  g.caixa(1.5, alt + 2.6, 3.4, f + 0.35, 0.2, z, p); for (const s of [-0.9, 0, 0.9]) g.caixa(0.5, alt + 3.8 - Math.abs(s) * 1.2, 0.35, f + 1.1, 0.2, z + s, br);
  for (const s of [-1.45, 1.45]) g.caixa(0.1, alt - 2.4, 0.1, f + 1.15, 4.6, z + s, ne); g.caixa(0.1, 0.1, d + 0.3, f + 0.62, 4.62, z, ne); g.caixa(0.1, 0.1, d + 0.3, f + 0.62, alt + 0.02, z, ne);
  g.caixa(4.2, 0.3, d * 0.8, f + 2.1, 3.7, z, br); for (const s of [-1, 1]) for (const k of [0.16, 0.38]) g.cil(0.16, 3.5, f + 3.9, 0.2, z + s * d * k, br, 0.16, 10);
  cobertura(g, w, d, X, alt + 0.1, z, r, c);
  return [X - w / 2, f + 1.2, z - d / 2, z + d / 2];
}

export function casa(g, x, z, r, giro) {
  const w = 10 + r() * 3, d = 9 + r() * 3, dois = r() > 0.55, h = dois ? 6.4 : 3.3, c = pega([0xd2c3a3, 0xb9c1b3, 0xc9a48a, 0xd8d3c6, 0x9fb0b5, 0xc0966a, 0xa8b59a], r), telha = { c: pega([0xa8553a, 0x8f4a35, 0x9c5f45], r), m: M.telha }, f = z + giro * d / 2;
  g.galpao(w, h, d, 2, x, 0.16, z, { c, m: M.janelas }, telha);
  // varanda na frente, porta, degrau, muro, portão e caixa d'água
  g.caixa(w * 0.62, 0.16, 2.6, x - w * 0.14, 0.16, f + giro * 1.3, { c: 0x9a8f80, m: M.piso }); for (const k of [-1, 1]) g.caixa(0.24, 2.7, 0.24, x - w * 0.14 + k * w * 0.29, 0.3, f + giro * 2.4, { c: 0xe0dccf, m: M.reboco });
  { const a = x - w * 0.47, b = x + w * 0.19, y0 = 2.9, y1 = 3.6, z0 = f + giro * 2.9, z1 = f - giro * 0.05, q = [[a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1]]; if (giro > 0) { g.quad(...q, telha); g.quad(q[1], q[0], q[3], q[2], telha); } else { g.quad(q[1], q[0], q[3], q[2], telha); g.quad(...q, telha); } }
  g.caixa(1.1, 2.2, 0.14, x - w * 0.14, 0.3, f + giro * 0.05, { c: 0x4a2f20, m: M.madeira });
  if (dois) { g.caixa(w * 0.5, 0.16, 1.3, x + w * 0.2, 3.45, f + giro * 0.65, conc); g.caixa(w * 0.5, 0.9, 0.08, x + w * 0.2, 3.6, f + giro * 1.28, { c: 0x3a3f41, m: M.metal }); }
  g.cil(0.6, 0.9, x + w * 0.25, h + 1.2, z - giro * 1.5, { c: 0x2f6c9c }, 0.66, 12);
  for (const s of [-1, 1]) g.caixa(0.16, 1.7, 26, x + s * 7.55, 0.16, z, { c: 0xb5ad9b, m: M.reboco }); const mf = z + giro * 13.2;
  g.caixa(8.6, 1.7, 0.18, x - 3.2, 0.16, mf, { c, m: M.reboco }); g.caixa(3, 1.75, 0.08, x + 2.7, 0.16, mf, { c: 0x3b4043, m: M.metal }); g.caixa(3.1, 1.7, 0.18, x + 5.9, 0.16, mf, { c, m: M.reboco });
  return [[x - w / 2, x + w / 2, z - d / 2, z + d / 2, 6], [x - 7.6, x + 7.6, mf - 0.1, mf + 0.1, 1.7]];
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
  for (const x of [-14.45, -7.4, 7.4, 14.45]) g.caixa(0.7, 4.5, 0.6, x, 0.12, f - 0.1, est === 1 ? { c, m: M.tijolo } : p);
  g.caixa(29.8, 1.25, 0.35, 0, 3.62, f + 0.1, { c: cor, m: M.liso }); g.caixa(30, 0.16, 0.6, 0, 4.86, f + 0.15, { c: 0xc9c4b6, m: M.reboco }); g.caixa(29.4, 0.3, 0.3, 0, 3.34, f - 0.1, { c: 0x8f9494, m: M.metal });
  for (const x of [-11, -5.5, 5.5, 11]) { g.barra([x, 4.95, f + 0.3], [x, 5.1, f + 1], 0.05, e); g.caixa(0.5, 0.1, 0.22, x, 5.04, f + 1, { c: 0xffe6c0, m: M.luz }); }
  if (aberto) {
    g.caixa(29, 0.03, 12.9, 0, 0.12, 5, I(0xb9b3a5, M.piso));
    g.quad([-14.5, 0.12, -1.38], [14.5, 0.12, -1.38], [14.5, PE + 0.12, -1.38], [-14.5, PE + 0.12, -1.38], I(0xd9d4c7)); // parede do fundo
    g.quad([-14.48, 0.12, f - 0.4], [-14.48, 0.12, -1.38], [-14.48, PE + 0.12, -1.38], [-14.48, PE + 0.12, f - 0.4], I(0xcfcabd)); g.quad([14.48, 0.12, -1.38], [14.48, 0.12, f - 0.4], [14.48, PE + 0.12, f - 0.4], [14.48, PE + 0.12, -1.38], I(0xcfcabd));
    g.quad([-14.6, PE + 0.11, -1.4], [14.6, PE + 0.11, -1.4], [14.6, PE + 0.11, f], [-14.6, PE + 0.11, f], I(0xd6d3ca));
    for (let i = -2; i <= 2; i++) for (const z of [1.5, 6.5]) g.quad([i * 5.6 - 1.2, PE + 0.07, z - 0.3], [i * 5.6 + 1.2, PE + 0.07, z - 0.3], [i * 5.6 + 1.2, PE + 0.07, z + 0.3], [i * 5.6 - 1.2, PE + 0.07, z + 0.3], { c: 0xfff3dc, m: M.luz, int: 1 });
    // vidros dos dois lados e vão livre de 5 m no meio
    for (const k of [-1, 1]) { g.caixa(11.6, 0.4, 0.28, k * 8.5, 0.12, f, { c: 0x5c5a55, m: M.concreto }); for (const x of [2.6, 5, 9.9, 12.2]) g.caixa(0.09, 2.85, 0.12, k * x, 0.5, f, e); g.caixa(11.8, 0.09, 0.14, k * 8.5, 3.28, f, e); g.caixa(11.8, 0.05, 0.12, k * 8.5, 2.5, f, e); vidro.caixa(11.7, 2.8, 0.02, k * 8.5, 0.5, f, { c: 0xffffff }); }
  } else {
    for (const x of [-11, -3.7, 3.7, 11]) { g.caixa(6.5, 3.5, 0.12, x, 0.12, f - 0.05, { c: pega([0x8d9192, 0x7a8486, 0x9a948a], r), m: M.rolo }); g.caixa(6.5, 0.14, 0.16, x, 0.12, f, e); }
  }
  if (listra) for (let i = 0; i < 28; i++) { const x = -13.8 + i * 1.022, k = i % 2 ? 0xdcd6c6 : cor; g.quad([x - 0.511, 2.75, f + 1.9], [x + 0.511, 2.75, f + 1.9], [x + 0.511, 3.6, f + 0.25], [x - 0.511, 3.6, f + 0.25], { c: k }); g.quad([x + 0.511, 2.74, f + 1.9], [x - 0.511, 2.74, f + 1.9], [x - 0.511, 3.59, f + 0.25], [x + 0.511, 3.59, f + 0.25], { c: k }); g.quad([x - 0.511, 2.5, f + 1.9], [x + 0.511, 2.5, f + 1.9], [x + 0.511, 2.75, f + 1.9], [x - 0.511, 2.75, f + 1.9], { c: k }); }
  let y = 4.9; if (n) y += andares(g, n, 29.4, 19.4, 0, y, zc, r, est, c);
  if (n && est !== 3) g.caixa(30.1, 0.4, 20.1, 0, y - 0.1, zc, { c: est === 1 ? 0xbab2a1 : c, m: M.reboco, topo: teto });
  cobertura(g, 29.6, 19.5, 0, y + (n && est !== 3 ? 0.3 : 0), zc, r, c); g.cil(0.07, y, -14.95, 0.1, -3, { c: 0x8f9290 }, 0.07, 6); g.cil(0.07, y, 14.95, 0.1, 6, { c: 0x8f9290 }, 0.07, 6);
  return y;
}
