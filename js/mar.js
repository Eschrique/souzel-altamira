// O mar e o que anda nele: a mesma conta de ondas vale para o desenho (GLSL) e para a física. Sem gráficos: roda no teste em Node
import { NIVEL, suave, terra, pista, distEstrada, PIERES, PILARES } from './mapa.js';
import { CAIS } from './malha.js';

// [direção, comprimento em m, altura em m, 1 = marola que também entra na baía, 0 = ondulação do mar aberto]
const O = [[0.35, 47, 0.46, 0], [0.95, 31, 0.32, 0], [-0.2, 21, 0.2, 0], [1.5, 13, 0.15, 1], [-0.75, 8.3, 0.085, 1], [2.4, 5.2, 0.05, 1]].map(([a, L, h, m], i) => { const k = 2 * Math.PI / L; return { x: -Math.cos(a), z: -Math.sin(a), k, w: Math.sqrt(9.8 * k), a: h, m, L, f: i * 1.7 }; });
const MEIO = 0.466; // média de exp(sen - 1): a crista é fina e o vale é largo, como no mar
// força da ondulação e da marola a esta distância da margem
export const forca = fora => [suave(0, 14, fora) * (0.16 + 0.84 * suave(70, 380, fora)), suave(0, 9, fora) * (0.6 + 0.4 * suave(60, 300, fora))];
// altura da água no mundo
export function onda(x, z, t) {
  const [g, c] = forca(-terra(x, z)); let y = NIVEL; if (!c) return y;
  for (const o of O) y += (o.m ? c : g) * o.a * 2 * (Math.exp(Math.sin((o.x * x + o.z * z) * o.k - o.w * t + o.f) - 1) - MEIO);
  return y;
}
const n = v => v.toFixed(5);
// h.x altura, h.yz inclinação. `some(L)` diz quanto da onda de comprimento L ainda cabe no pixel ou na malha
export const ONDA_GLSL = `vec2 forcaMar(float f){return vec2(smoothstep(0.,14.,f)*(.16+.84*smoothstep(70.,380.,f)),smoothstep(0.,9.,f)*(.6+.4*smoothstep(60.,300.,f)));}
vec3 mar(vec2 p,float t,vec2 f,float px){vec3 h=vec3(0.);float a,e,k;${O.map(o => `k=${o.m ? 'f.y' : 'f.x'}*smoothstep(.5,.14,px/${n(o.L)});a=dot(p,vec2(${n(o.x)},${n(o.z)}))*${n(o.k)}-t*${n(o.w)}+${n(o.f)};e=exp(sin(a)-1.)*${n(o.a * 2)}*k;h+=vec3(e-${n(o.a * 2 * MEIO)}*k,vec2(${n(o.x)},${n(o.z)})*(e*cos(a)*${n(o.k)}));`).join('\n')}return h;}`;

const prende = (v, a, b) => Math.min(b, Math.max(a, v));
// onde o casco cabe: água com meio palmo de fundo, longe do cais e fora das pontes baixas
export function navega(x, z) {
  if (terra(x, z) > -2.5 || x < -1700 || x > 2000 || z > 1500 || z < -1500 || (z < 1.5 && x > CAIS[0] - 6 && x < CAIS[1] + 6)) return false;
  return distEstrada(x, z) > 13.5 || pista(x, z) > 1.9;
}
export const JET = { vmax: 27, preco: 38000, aluguel: 150, L: 3.37 };
// põe o jet ski na ponta do píer mais perto, virado para fora
export function noPier(x, z) { const p = PIERES.reduce((m, p) => { const d = Math.hypot(p.px - x, p.pz - z); return d < m[1] ? [p, d] : m; }, [null, 1e9]); return p; }
export const larga = p => { const c = Math.cos(p.g), s = -Math.sin(p.g); return { x: p.px - s * 3.2 + c * 1.5, z: p.pz + c * 3.2 + s * 1.5, g: p.g, y: NIVEL, vy: 0, vx: 0, vz: 0, p: 0, r: 0, ar: 0 }; };

/* Um passo do jet ski. J: posição, rumo g, velocidade no mundo, inclinação p (proa para cima) e r (para a direita).
   ez acelera ou dá ré, ex vira. cascos: [x, z, rumo, meio comprimento, meia largura]. Devolve a força da batida na água, ou 0 */
export function passoJet(J, dt, ex, ez, t, cascos = []) {
  const c = Math.cos(J.g), s = -Math.sin(J.g); let f = J.vx * c + J.vz * s, l = -J.vx * s + J.vz * c; const seco = J.ar > 0.12;
  if (!seco) f += (ez > 0 ? ez * 9.5 * Math.max(0, 1 - (f / JET.vmax) ** 2) : f > 0.5 ? ez * 8 : ez * 3 * Math.max(0, 1 + f / 4)) * dt;
  // o casco segura de lado aos poucos: na curva fechada ele derrapa
  f *= Math.exp(-dt * (seco ? 0.03 : ez > 0 ? 0.04 : 0.42)); l *= Math.exp(-dt * (seco ? 0.03 : 1.9));
  // o jato é que vira: sem acelerar, quase não obedece
  J.g -= ex * (seco ? 0.25 : ez > 0 ? 1.75 : 0.75) * prende(f / 5, -0.6, 1) / (1 + Math.max(0, f - 8) / 26) * dt;
  J.vx = c * f - s * l; J.vz = s * f + c * l; const x0 = J.x, z0 = J.z; J.x += J.vx * dt; J.z += J.vz * dt;
  let bate = !navega(J.x, J.z); if (bate) { if (navega(x0, J.z)) { J.x = x0; J.vx *= -0.2; } else if (navega(J.x, z0)) { J.z = z0; J.vz *= -0.2; } else { J.x = x0; J.z = z0; J.vx *= -0.3; J.vz *= -0.3; } }
  for (const [a, b, g, m, w] of cascos) { const u = Math.cos(g), v = -Math.sin(g), dx = J.x - a, dz = J.z - b, k = prende(dx * u + dz * v, -m, m), ex = dx - u * k, ez = dz - v * k, d = Math.hypot(ex, ez), R = w + 0.75; if (d < R) { const nx = d > 1e-3 ? ex / d : -v, nz = d > 1e-3 ? ez / d : u, i = J.vx * nx + J.vz * nz; J.x += nx * (R - d); J.z += nz * (R - d); if (i < 0) { J.vx -= nx * i * 1.3; J.vz -= nz * i * 1.3; } bate = true; } }
  for (const [a, b] of PILARES) { const dx = J.x - a, dz = J.z - b, d = Math.hypot(dx, dz) || 1; if (d < 1.6) { const i = (J.vx * dx + J.vz * dz) / d; J.x += dx / d * (1.6 - d); J.z += dz / d * (1.6 - d); if (i < 0) { J.vx -= dx / d * i * 1.3; J.vz -= dz / d * i * 1.3; } bate = true; } }
  // boia nas quatro pontas do casco
  const C = Math.cos(J.g), S = -Math.sin(J.g), hf = onda(J.x + C * 1.2, J.z + S * 1.2, t), ht = onda(J.x - C * 1.2, J.z - S * 1.2, t), hd = onda(J.x - S * 0.5, J.z + C * 0.5, t), he = onda(J.x + S * 0.5, J.z - C * 0.5, t), v = Math.min(1, Math.max(0, f) / JET.vmax), alvo = (hf + ht + hd + he) / 4 + 0.07 * v; let tapa = 0;
  if (J.y > alvo + 0.05 + 0.1 * v) { J.vy -= 9.8 * dt; J.ar += dt; } // a onda fugiu por baixo: está no ar
  else { if (J.ar > 0.12 && J.vy < -1.2) tapa = -J.vy; J.ar = 0; J.vy += ((alvo - J.y) * 75 - J.vy * (J.vy < 0 ? 13 : 7)) * dt; }
  J.y = Math.max(J.y + J.vy * dt, alvo - 0.45); const k = Math.min(1, dt * (seco ? 1.6 : 7));
  J.p += ((seco ? prende(J.vy * 0.05, -0.35, 0.3) : Math.atan2(hf - ht, 2.4) + Math.max(0, ez) * 0.13 * (1 - v * 0.55)) - J.p) * k; J.r += ((seco ? J.r : Math.atan2(he - hd, 1) * 0.6 + ex * 0.42 * Math.min(1, Math.max(0, f) / 11)) - J.r) * k;
  J.vel = f; return tapa;
}
