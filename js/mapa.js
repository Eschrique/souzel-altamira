// A geografia: onde é terra, onde é água e a que altura fica o chão. Sem gráficos: roda também no teste em Node.
import { XS, ZS, MX, MZ, NX, NZ, CAIS, ESTRADAS, urbana } from './malha.js';

export const NIVEL = -1.7;
export const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const H = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const val = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (H(X, Y) * (1 - u) + H(X + 1, Y) * u) * (1 - v) + (H(X, Y + 1) * (1 - u) + H(X + 1, Y + 1) * u) * v; };
export const fbm = (x, y) => val(x, y) * 0.5 + val(x * 2.1 + 7, y * 2.1) * 0.26 + val(x * 4.3, y * 4.3 + 3) * 0.14 + val(x * 8.7, y * 8.7) * 0.07;

// ilhas: [x, z, raio em x, raio em z, casas]
export const ILHAS = [[520, -530, 64, 124], [500, -345, 30, 44], [532, -965, 48, 74], [1034, 226, 74, 92], [955, 432, 88, 72], [672, 588, 122, 84], [1190, 400, 46, 62], [815, 715, 56, 42], [1165, 640, 62, 44]];
export const FAROL = [596, 588];
export const BAIRROS = [['Porto', -200, -20], ['Centro', 0, -370], ['Mercado', 270, -130], ['Vila Oeste', -560, -330], ['Bela Vista', -420, -700], ['Zona Norte', 120, -770], ['Praia Sul', 850, -200], ['Praia do Meio', 850, -500], ['Praia Norte', 850, -740], ['Ilha das Garças', 520, -530], ['Ilha das Conchas', 1034, 226], ['Ilha do Meio', 955, 432], ['Ilha do Farol', 672, 588], ['Pantanal', -1040, -330], ['Serra do Cais', -250, -1250]];
export const bairro = (x, z) => BAIRROS.reduce((m, b) => { const d = Math.hypot(b[1] - x, b[2] - z); return d < m[1] ? [b[0], d] : m; }, ['', 1e9])[0];

const onda = (t, k) => 13 * Math.sin(t * 0.0113 + k) + 7 * Math.sin(t * 0.027 + k * 2.3) + 3 * Math.sin(t * 0.061 + k);
// metros até a margem: positivo em terra, negativo na água
export function terra(x, z) {
  const fora = Math.max(CAIS[0] - x, x - CAIS[1], 0), sul = suave(0, 150, fora) * (onda(x, 2) * 1.6 - 30);
  let d = Math.min(424 + onda(z, 1) * 0.8 - x + suave(-950, -1500, z) * 160, sul - z, x + 1480 + onda(z, 4) * 5);
  if (x < -790) d = Math.min(d, (fbm(x * 0.0085 + 3, z * 0.0085) - 0.44) * 300 + Math.max(0, x + 860) * 1.2 + suave(-780, -1000, z) * 260 + Math.max(0, 60 - distEstrada(x, z)) * 1.5); // lagoas
  const qx = Math.max(0, Math.abs(x - 900) - 45), qz = Math.max(0, Math.abs(z + 470) - 380); d = Math.max(d, 230 - Math.hypot(qx, qz) + onda(z * 1.3 + x * 0.4, 5) * 0.45); // a ilha da praia
  for (const [a, b, u, v] of ILHAS) if (Math.abs(x - a) < 480 && Math.abs(z - b) < 480) { const k = Math.hypot((x - a) / u, (z - b) / v); d = Math.max(d, (1 - k) * Math.min(u, v) + onda((x - z) * 2.2, a) * 0.25); }
  return d;
}

const caixas = ESTRADAS.map(e => [Math.min(...e.p.map(p => p[0])), Math.max(...e.p.map(p => p[0])), Math.min(...e.p.map(p => p[1])), Math.max(...e.p.map(p => p[1]))]);
// estrada mais perto: [metros até o eixo, altura da pista ali]; longe de todas a distância é 99
function estrada(x, z) {
  let m = 99, y = 0; ESTRADAS.forEach(({ fina: p, y: h }, k) => { const c = caixas[k]; if (x < c[0] - m || x > c[1] + m || z < c[2] - m || z > c[3] + m) return; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], u = p[i][0] - a, v = p[i][1] - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))), d = Math.hypot(x - a - u * t, z - b - v * t); if (d < m) { m = d; if (h) y = h[i - 1] + (h[i] - h[i - 1]) * t; } } }); return [m, y];
}
export const distEstrada = (x, z) => estrada(x, z)[0];
// altura da pista das pontes; zero no resto da cidade
export const pista = (x, z) => { const [d, y] = estrada(x, z); return d < 13.6 ? y : 0; };
// cada vão sobre a água sobe numa rampa de 56 m, que começa em terra, e segue alto até a outra margem: dá para passar embaixo em qualquer ponto
for (const e of ESTRADAS) {
  const n = e.fina.length, agua = e.fina.map(([x, z]) => terra(x, z) < -2), mol = agua.map((_, i) => i > 1 && i < n - 2 && agua.slice(Math.max(0, i - 5), i + 6).some(Boolean)), y = new Array(n).fill(0);
  for (let i = 0; i < n; i++) if (mol[i]) { let j = i; while (j < n && mol[j]) j++; for (let k = i; k < j; k++) y[k] = 4.6 * suave(0, 7, Math.min(k - i + 1, j - k)); i = j; } e.y = y;
}
// colunas das pontes: [x, z]
export const PILARES = ESTRADAS.flatMap(({ fina: p }) => p.flatMap(([x, z], i) => { if (i % 3 || !i || i === p.length - 1 || terra(x, z) > 4) return []; const [a, b] = p[i - 1], [c, d] = p[i + 1], L = Math.hypot(c - a, d - b); return [-8, 8].map(s => [x - (d - b) / L * s, z + (c - a) / L * s]); }));

// metros até a quadra mais perto, contando a rua em volta dela; 0 dentro da cidade
const beira = []; for (let c = 0; c < NX - 1; c++) for (let r = 0; r < NZ - 1; r++) if (urbana(c, r) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !urbana(c + a, r + b))) beira.push([XS[c] + 40, ZS[r] - 40]);
export function distCidade(x, z) {
  if (urbana(Math.floor((x + MX) / 80), Math.floor((-50 - z) / 80))) return 0;
  let m = 1e9; for (const [a, b] of beira) { const dx = Math.max(0, Math.abs(x - a) - 49), dz = Math.max(0, Math.abs(z - b) - 52); m = Math.min(m, dx * dx + dz * dz); } return Math.sqrt(m);
}
const noCais = (x, z) => x > CAIS[0] && x < CAIS[1] && z > -45;

export function altura(x, z) {
  if (noCais(x, z)) return z > 0 ? -9 : 0;
  const t = terra(x, z); if (t < 0) return Math.max(-26, NIVEL + t * 0.09 - Math.max(0, -60 - t) * 0.06 + Math.sin(x * 0.11) * Math.cos(z * 0.09) * suave(-12, -50, t) * 0.5);
  const larg = 24 + 52 * suave(1010, 1080, x) * suave(20, -60, z), base = Math.min(0, NIVEL * (1 - t / larg)), D = MZ - 12 - z;
  if (D <= 0) return base;
  // a serra ao norte, com um corte para a estrada do túnel
  let h = suave(8, 420, D) * (fbm(x * 0.0042, z * 0.0042) * 190 - 22) + suave(500, 2400, D) * fbm(x * 0.0011 + 4, z * 0.0011) * 560 + suave(4, 60, D) * fbm(x * 0.03, z * 0.03) * 5;
  h *= suave(10, 190 + Math.max(0, D - 300) * 0.45, t) * suave(620, 420, x) * (1 - 0.92 * suave(30, 8, Math.abs(x - 40)) * suave(MZ - 135, MZ - 115, z));
  return base + Math.max(0, h);
}
// onde dá para pisar ou dirigir: tudo que é chão, menos água funda, morro alto e a boca do túnel
export function pisavel(x, z) {
  if (noCais(x, z) && z < -1.5) return true;
  if (Math.abs(x - 40) < 22 && z < MZ - 128) return false;
  if (distCidade(x, z) < 1 || distEstrada(x, z) < 11.5) return true;
  const h = altura(x, z); return h > -1.35 && h < 26;
}

// píeres de jet ski: saem da margem no rumo g. x, z é a base e px, pz a ponta
export const TABUA = -0.72;
export const PIERES = [['Praia Sul', 1150, -150, 0], ['Praia Norte', 1150, -640, 0], ['Baía do Centro', 390, -300, 0], ['Outra margem', 640, -300, Math.PI], ['Ilha das Conchas', 1000, 200, Math.PI], ['Ilha do Farol', 640, 600, -Math.PI / 2]].map(([nome, x, z, g]) => {
  const c = Math.cos(g), s = -Math.sin(g); let d = 0; while (d < 120 && terra(x + c * d, z + s * d) > 0) d++; x += c * (d - 9); z += s * (d - 9); return { nome, x, z, g, L: 34, px: x + c * 34, pz: z + s * 34 };
});
// [metros da base, metros do eixo] no píer sob este ponto, ou nada
export function pier(x, z) { for (const p of PIERES) { const c = Math.cos(p.g), s = -Math.sin(p.g), a = (x - p.x) * c + (z - p.z) * s, b = -(x - p.x) * s + (z - p.z) * c; if (a > -0.3 && a < p.L + 0.2 && Math.abs(b) < 1.5) return [a, b, p]; } }
