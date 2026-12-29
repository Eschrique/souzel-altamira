// O que dá vida à beira d'água: barracas, postos de salva-vidas, barcos e farol
import { Geo, M } from './geo.js';
import { NIVEL, terra, distEstrada } from './mapa.js';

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
// casco afilado na proa, em +x
function casco(g, L, B, H, o) { const p = [[-L / 2, B / 2], [L * 0.12, B / 2], [L * 0.38, B * 0.28], [L / 2, 0], [L * 0.38, -B * 0.28], [L * 0.12, -B / 2], [-L / 2, -B / 2]], n = p.length; for (let i = 0; i < n; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % n], k = 0.72; g.quad([a * 0.95, -0.4, b * k], [c * 0.95, -0.4, d * k], [c, H, d], [a, H, b], o); } g.quad([-L / 2, H - 0.05, B / 2], [L * 0.12, H - 0.05, B / 2], [L * 0.12, H - 0.05, -B / 2], [-L / 2, H - 0.05, -B / 2], pau); g.quad([L * 0.12, H - 0.05, B / 2], [L * 0.38, H - 0.05, B * 0.28], [L * 0.38, H - 0.05, -B * 0.28], [L * 0.12, H - 0.05, -B / 2], pau); }
function lancha() { const g = new Geo(); casco(g, 8, 2.6, 0.9, { c: 0xffffff, inst: 1 }); g.caixa(2.4, 0.8, 1.9, 0.2, 0.85, 0, br); g.caixa(0.1, 0.6, 1.8, 1.45, 1.4, 0, { c: 0x26343a, m: M.vidro }); g.caixa(0.6, 0.9, 0.5, -4.1, 0.3, 0, { c: 0x202325 }); return g.fim(); }
function veleiro() { const g = new Geo(); casco(g, 11, 3.2, 1.2, br); g.caixa(4, 0.7, 2, -0.3, 1.15, 0, br); g.cil(0.09, 14, 0.8, 1, 0, br, 0.05, 6); g.barra([0.8, 2.6, 0], [-4.4, 2.6, 0], 0.12, br); for (const s of [0.02, -0.02]) { const a = [0.7, 2.9, s], b = [-4.2, 2.9, s], c = [0.7, 14.4, s], d = [0.69, 14.4, s], e = [5.2, 1.7, s], f = [0.95, 13, s], h = [1, 2.4, s], q = { c: 0xffffff, inst: 1 }; if (s > 0) { g.quad(b, a, c, d, q); g.quad(h, e, f, f, q); } else { g.quad(a, b, d, c, q); g.quad(e, h, f, f, q); } } return g.fim(); }
function iate() { const g = new Geo(); casco(g, 24, 6, 2.4, br); g.caixa(13, 2.2, 4.8, -2.5, 2.3, 0, br); g.caixa(12.6, 0.9, 4.86, -2.4, 3, 0, { c: 0x1f2a30, m: M.vidro }); g.caixa(8, 1.9, 4, -3, 4.5, 0, br); g.caixa(7.6, 0.8, 4.06, -2.9, 5, 0, { c: 0x1f2a30, m: M.vidro }); g.caixa(9, 0.14, 4.6, -3, 6.4, 0, { c: 0xffffff, inst: 1 }); g.cil(0.06, 3, -3, 6.5, 0, br, 0.03, 6); return g.fim(); }
// [geometria, lista] de cada barco, espalhados na baía e em volta das ilhas, fora do caminho dos navios
export function barcos(r) {
  const l = [[], [], []], cor = [0xeae6da, 0xb9402c, 0x24506e, 0x2f7f78, 0xe0b04a, 0xd6d3c8];
  for (let i = 0; i < 1500 && l[0].length + l[1].length + l[2].length < 95; i++) { const x = 380 + r() * 900, z = -1050 + r() * 1850, t = terra(x, z), k = r() < 0.5 ? 0 : r() < 0.7 ? 1 : 2; if (t > -11 - k * 4 || t < -120 || distEstrada(x, z) < 32) continue; l[k].push([x, NIVEL - 0.1, z, r() * 6.283, cor[Math.floor(r() * 6)]]); }
  return [[lancha(), l[0]], [veleiro(), l[1]], [iate(), l[2]]];
}
