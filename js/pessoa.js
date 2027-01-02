// Pessoas: modelos Microsoft Rocketbox (licença MIT, ver data/gente.LICENCA.txt) com movimento capturado.
// O esqueleto de cada quadro vai numa textura; a placa de vídeo dobra os corpos e desenha a multidão por instâncias
import * as T from './vendor/three.module.min.js';
import { gancho } from './ceu.js';
import { sobe, descarta, emFila } from './materiais.js';

export const UNIFORME = { restaurante: [15, 15, 7], cafeteria: [15, 0, 8], farmacia: [16, 17], clinica: [17, 16], petshop: [16, 14, 13], armazem: [18, 1], fabrica: [18, 4], autopecas: [18, 2], ferragens: [18, 0], academia: [12, 14], advocacia: [5, 11], hotel: [5, 11, 0], agencia: [3, 13, 5] };
const CIVIS = 15, PASSOS = ['anda', 'rapido', 'corre', 'pique'], CLIPES = ['para', ...PASSOS, 'atende', 'senta', 'conversa', 'pilota', 'nada', 'boia'];
const sorteio = (s, k) => { const v = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
export const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const OSSO = `attribute vec4 iF;attribute vec4 aSI,aSW;uniform sampler2D tO;uniform vec2 uO;
mat4 osso(float b,float l){float y=l/uO.y,x=b*3.;vec4 p=texture2D(tO,vec2((x+.5)/uO.x,y)),q=texture2D(tO,vec2((x+1.5)/uO.x,y)),r=texture2D(tO,vec2((x+2.5)/uO.x,y));return mat4(p.x,q.x,r.x,0.,p.y,q.y,r.y,0.,p.z,q.z,r.z,0.,p.w,q.w,r.w,1.);}
mat4 quadro(float l){return osso(aSI.x,l)*aSW.x+osso(aSI.y,l)*aSW.y+osso(aSI.z,l)*aSW.z+osso(aSI.w,l)*aSW.w;}
mat4 corpo(){mat4 a=iF.z<.995?quadro(iF.x):mat4(0.);if(iF.z>.005){mat4 b=quadro(iF.y);a=iF.z<.995?a*(1.-iF.z)+b*iF.z:b;}return a;}`;

// Poses que o estúdio não gravou, montadas osso a osso sobre a pessoa parada: +x é a esquerda dela, y para cima, z para a frente. u vai de 0 a 1 no ciclo
const TAU = Math.PI * 2, PEDAL = { L: 1, R: -1 };
export const ASSENTO = { quadril: [0, 0.66, -0.22], mao: [0.33, 0.88, 0.3], pe: [0.3, 0.2, 0.16] }; // no jet ski, a partir da linha d'água
const POSES = {
  pilota: { n: 2, fps: 1, raiz: ASSENTO.quadril, torce: { Spine: 0.34, Neck: -0.12 }, alvo: { UpperArm: ASSENTO.mao, Thigh: ASSENTO.pe }, polo: { UpperArm: [0.9, -0.5, -0.3], Thigh: [0.25, 0.7, 1] } },
  // de bruços o corpo gira para a frente: "para cima" vira a frente do nado e z vira o fundo
  nada: { n: 40, fps: 24, torce: { Neck: -0.75 }, dir: (o, s, u) => { const a = TAU * (u + (s > 0 ? 0 : 0.5)), c = Math.cos(a), d = Math.sin(a), f = Math.sin(TAU * u * 3 + (s > 0 ? 0 : Math.PI)); return { UpperArm: [s * (0.22 + 0.55 * Math.max(0, -d)), c, d * 0.95], Forearm: [s * (0.05 - 0.15 * Math.max(0, d)), c + 0.25 * Math.max(0, -d), d + 0.45], Thigh: [s * 0.07, -1, f * 0.2], Calf: [s * 0.04, -1, f * 0.22 - 0.16], Foot: [s * 0.05, -1, 0.1] }[o]; } },
  boia: { n: 60, fps: 24, dir: (o, s, u) => { const c = Math.sin(TAU * u), p = TAU * u * 2 + (s > 0 ? 0 : Math.PI); return { UpperArm: [s * (0.85 + 0.15 * c), -0.45 - 0.12 * c, 0.35 - 0.3 * c], Forearm: [s * (0.75 + 0.5 * c), -0.1 - 0.25 * c, 0.7 - 0.2 * c], Thigh: [s * 0.2, -1, 0.45 + 0.35 * Math.sin(p)], Calf: [s * 0.05, -1, -0.45 + 0.4 * Math.cos(p)] }[o]; } },
};
// braçada de peito, por quadros-chave [u, direção], para nadar por baixo: desliza, puxa a água para os lados e recolhe
const PEITO = { UpperArm: [[0, 0.1, 1, 0.1], [0.3, 0.12, 1, 0.1], [0.5, 1, 0.5, 0.1], [0.66, 0.9, -0.45, 0.2], [0.82, 0.45, -0.5, 0.6], [1, 0.1, 1, 0.1]], Forearm: [[0, 0, 1, 0.05], [0.3, 0.06, 1, 0.1], [0.5, 0.8, 0.45, 0.5], [0.66, 0.35, -0.5, 0.8], [0.82, -0.3, 0.75, 0.3], [1, 0, 1, 0.05]], Thigh: [[0, 0.08, -1, 0], [0.5, 0.08, -1, -0.05], [0.8, 0.6, -0.7, 0.6], [0.9, 0.6, -0.85, 0.2], [1, 0.08, -1, 0]], Calf: [[0, 0.04, -1, 0], [0.5, 0.04, -1, -0.05], [0.8, 0.2, -0.5, -0.9], [0.9, 0.75, -0.7, -0.2], [1, 0.04, -1, 0]], Foot: [[0, 0.05, -1, 0.1], [0.5, 0.05, -1, 0.1], [0.8, 0.9, -0.3, 0.2], [0.9, 0.6, -0.8, 0.2], [1, 0.05, -1, 0.1]] };
const chave = (K, s, u) => { u -= Math.floor(u); let i = 1; while (K[i][0] < u) i++; const a = K[i - 1], b = K[i], t = suave(a[0], b[0], u); return [s * (a[1] + (b[1] - a[1]) * t), a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]; };
// o nado do jogador: boia em pé (ub), crawl na superfície e peito no fundo (u), misturados por deita e fundo
export const nado = (ub, u, deita, fundo) => ({ dir: (o, s) => { const n = d => { const l = Math.hypot(...d); return d.map(v => v / l); }, a = n(POSES.boia.dir(o, s, ub) ?? [s * 0.1, -0.7, 0.5]), b = n(POSES.nada.dir(o, s, u)), /* no fundo os braços puxam juntos e as pernas batem alternadas */ c = /Thigh|Calf|Foot/.test(o) ? b : n(chave(PEITO[o], s, u)); return a.map((v, i) => v * (1 - deita) + (b[i] * (1 - fundo) + c[i] * fundo) * deita); } });
const FILHO = { UpperArm: 'Forearm', Forearm: 'Hand', Thigh: 'Calf', Calf: 'Foot', Foot: 'Toe0' };
// o = a × b, em matrizes de giro (9) e lugar (3), coluna a coluna
export const mul = (a, b, o) => { for (let i = 0; i < 3; i++) { const x = a[i], y = a[i + 3], z = a[i + 6]; for (let c = 0; c < 4; c++) o[c * 3 + i] = x * b[c * 3] + y * b[c * 3 + 1] + z * b[c * 3 + 2] + (c === 3 ? a[i + 9] : 0); } };
export function deQuat(x, y, z, w, l) { l[0] = 1 - 2 * (y * y + z * z); l[1] = 2 * (x * y + z * w); l[2] = 2 * (x * z - y * w); l[3] = 2 * (x * y - z * w); l[4] = 1 - 2 * (x * x + z * z); l[5] = 2 * (y * z + x * w); l[6] = 2 * (x * z + y * w); l[7] = 2 * (y * z - x * w); l[8] = 1 - 2 * (x * x + y * y); }
// gira o osso até a direção v do seu filho ficar igual a d
export function vira(M, v, d) {
  const w = [0, 1, 2].map(i => M[i] * v[0] + M[i + 3] * v[1] + M[i + 6] * v[2]), a = Math.hypot(...w), b = Math.hypot(...d), [x, y, z] = w.map(q => q / a), [p, q, r] = d.map(e => e / b), kx = y * r - z * q, ky = z * p - x * r, kz = x * q - y * p, c = x * p + y * q + z * r, k = 1 / Math.max(1 + c, 1e-4);
  for (let i = 0; i < 9; i += 3) { const [e, f, g] = [M[i], M[i + 1], M[i + 2]], j = kx * e + ky * f + kz * g; M[i] = c * e + ky * g - kz * f + kx * j * k; M[i + 1] = c * f + kz * e - kx * g + ky * j * k; M[i + 2] = c * g + kx * f - ky * e + kz * j * k; }
}
// dois ossos de tamanho a e b, de S até A, com a junta puxada para o polo: devolve as duas direções
export function dobra(S, A, a, b, polo) { const d = A.map((v, i) => v - S[i]), l = Math.hypot(...d), L = Math.min(l, (a + b) * 0.999), u = d.map(v => v / l), x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), e = polo.reduce((m, v, i) => m + v * u[i], 0), p = polo.map((v, i) => v - u[i] * e), n = Math.hypot(...p); return [u.map((v, i) => v * x + p[i] / n * h), u.map((v, i) => v * (L - x) - p[i] / n * h)]; }

// ajusta um osso à pose P no ponto u do ciclo; k menor que 1 mistura com a posição em que ele já estava
export function posador(D, bind) {
  const nome = D.ossos.map(n => n.replace('Bip01_', '')), filho = b => { const [, s, o] = nome[b].match(/^([LR])_(\w+)$/) || []; return FILHO[o] ? [s, o, nome.indexOf(`${s}_${FILHO[o]}`)] : null; }, tam = b => Math.hypot(bind[b * 7], bind[b * 7 + 1], bind[b * 7 + 2]);
  return (M, P, b, u, feitas, k = 1) => {
    const g = P.torce?.[nome[b]]; if (g) { const c = Math.cos(g * k), s = Math.sin(g * k), m = M[b]; for (let i = 0; i < 9; i += 3) { const y = m[i + 1], z = m[i + 2]; m[i + 1] = c * y - s * z; m[i + 2] = s * y + c * z; } }
    const f = filho(b); if (!f) return; const [s, o, h] = f, v = [bind[h * 7], bind[h * 7 + 1], bind[h * 7 + 2]], L = PEDAL[s]; let d;
    if (P.alvo) { if (P.alvo[o]) { const lado = a => [a[0] * L, a[1], a[2]], q = filho(h)[2]; const r = dobra([M[b][9], M[b][10], M[b][11]], lado(P.alvo[o]), tam(h), tam(q), lado(P.polo[o])); d = r[0]; feitas[h] = r[1]; } else d = feitas[b] ?? (o === 'Foot' ? [L * 0.1, -0.25, 1] : null); } else d = P.dir(o, L, u);
    if (d && k < 1) { const a = [0, 1, 2].map(i => M[b][i] * v[0] + M[b][i + 3] * v[1] + M[b][i + 6] * v[2]), n = Math.hypot(...a), q = Math.hypot(...d); d = d.map((e, i) => e / q * k + a[i] / n * (1 - k)); }
    if (d) vira(M[b], v, d);
  };
}

// monta a textura de ossos de um modelo: uma linha por quadro, três colunas por osso
function ossos(D, bin, m, flutua, R) {
  const nb = D.pais.length, K = D[m.g], pega = (A, [o, n]) => new A(bin, o, n), bind = pega(Float32Array, m.bind), inv = pega(Float32Array, m.inv), clipe = {}; let H = 0; for (const c of CLIPES) { const { n, fps } = POSES[c] || K[c]; clipe[c] = { l: H, n, fps }; H += n + 1; }
  const W = nb * 3, f = new Float32Array(W * H * 4), M = Array.from({ length: nb }, () => new Float64Array(12)), s = bind[1] / K.base, l = new Float64Array(12);
  const ajeita = posador(D, bind);
  for (const c of CLIPES) {
    const P = POSES[c], k0 = K[P ? 'para' : c], Q = pega(Int16Array, k0.q), R = pega(Float32Array, k0.h), dobras = {};
    for (let k = 0; k <= clipe[c].n; k++) { const q = P ? 0 : k % k0.n; for (let b = 0; b < nb; b++) {
      const i = (q * nb + b) * 4; let x = Q[i], y = Q[i + 1], z = Q[i + 2], w = Q[i + 3]; const n = 1 / Math.hypot(x, y, z, w); x *= n; y *= n; z *= n; w *= n;
      deQuat(x, y, z, w, l);
      if (b) { l[9] = bind[b * 7]; l[10] = bind[b * 7 + 1]; l[11] = bind[b * 7 + 2]; mul(M[D.pais[b]], l, M[b]); if (P) ajeita(M, P, b, k / clipe[c].n, dobras); } else { l[9] = R[q * 3] * s; l[10] = R[q * 3 + 1] * s; l[11] = R[q * 3 + 2] * s; M[0].set(l); if (P?.raiz) { M[0][9] = P.raiz[0]; M[0][10] = P.raiz[1]; M[0][11] = P.raiz[2]; } }
      const o = inv.subarray(b * 12, b * 12 + 12), g = M[b], t = ((clipe[c].l + k) * W + b * 3) * 4;
      for (let r = 0; r < 3; r++) { for (let e = 0; e < 4; e++) f[t + r * 4 + e] = g[r] * o[e * 3] + g[r + 3] * o[e * 3 + 1] + g[r + 6] * o[e * 3 + 2] + (e === 3 ? g[r + 9] : 0); }
    } }
  }
  const t = new T.DataTexture(flutua ? f : Uint16Array.from(f, v => T.DataUtils.toHalfFloat(v)), W, H, T.RGBAFormat, flutua ? T.FloatType : T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return [sobe(R, t), clipe, new T.Vector2(W, H)];
}

export async function carregaGente(R, meia) {
  const ok = r => { if (!r.ok) throw new Error(r.url + ': ' + r.status); return r; }, D = await fetch('data/gente.json').then(ok).then(r => r.json()), bin = await fetch('data/gente.bin').then(ok).then(r => r.arrayBuffer());
  const flutua = R.extensions.has('OES_texture_float_linear'), tex = async (n, cor) => { const b = await fetch(`tex/${n}.webp`).then(ok).then(r => r.blob()), w = cor ? 1536 : 768; return emFila(async () => { const i = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(meia ? { resizeWidth: w / 2, resizeHeight: w / 3, resizeQuality: 'high' } : {}) }), t = new T.Texture(i); t.flipY = false; t.anisotropy = 4; if (cor) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return sobe(R, t); }); };
  return Promise.all(D.mods.map(async (m, i) => { const [cor, nor] = await Promise.all([tex('gente' + i, true), tex(`gente${i}_n`)]); return { D, bin, m, cor, nor, osso: ossos(D, bin, m, flutua, R) }; }));
}

export class Gente {
  constructor(cena, dados, max) {
    this.dados = dados; this.t = 0; this.o = new T.Object3D(); this.k = new T.Color(); this.perto2 = 15 ** 2; this.cam = new T.Vector3();
    this.mods = dados.map(({ D, bin, m, cor, nor, osso: [tO, clipe, uO] }) => {
      const A = (C, [o, n], k, norm) => new T.BufferAttribute(new C(bin, o, n), k, norm);
      const cria = u => { const liga = sh => Object.assign(sh.uniforms, u);
      const mat = gancho(new T.MeshStandardMaterial({ map: cor, normalMap: nor, roughness: 0.78, alphaTest: 0.45, side: T.DoubleSide }), 'gente', sh => {
        liga(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${OSSO}`).replace('#include <beginnormal_vertex>', 'mat4 cp=corpo();vec3 objectNormal=mat3(cp)*normal;').replace('#include <begin_vertex>', 'vec3 transformed=(cp*vec4(position*3.2767,1.)).xyz;');
        // a pele deixa passar um pouco de luz: aquece a borda da sombra
        sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat pele=smoothstep(.06,.22,diffuseColor.r-diffuseColor.b)*step(.5,vMapUv.x*1.5)*smoothstep(.12,.3,diffuseColor.r);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.10,.035,.02)*pele*(1.-.8*uNoite)+diffuseColor.rgb*vec3(1.,.72,.42)*uNoite*.11;');
      });
      const som = gancho(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), 'genteS', sh => { liga(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${OSSO}`).replace('#include <begin_vertex>', 'vec3 transformed=(corpo()*vec4(position*3.2767,1.)).xyz;'); });
      return { cor: mat, som }; }, { cor: mat, som } = cria({ tO: { value: tO }, uO: { value: uO } });
      const base = { position: A(Int16Array, m.pos, 3, true), normal: A(Int8Array, m.nor, 3, true), uv: A(Uint16Array, m.uv, 2, true), aSI: A(Uint8Array, m.si, 4), aSW: A(Uint8Array, m.sw, 4, true) };
      const lod = [m.idx, m.longe].map(ix => { const g = new T.BufferGeometry(); for (const k in base) g.setAttribute(k, base[k]); g.setIndex(A(Uint16Array, ix, 1)); const f = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); f.setUsage(T.DynamicDrawUsage); g.setAttribute('iF', f); const o = new T.InstancedMesh(g, mat, max); o.customDepthMaterial = som; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.count = 0; o.setColorAt(0, this.k.set(0xffffff)); cena.add(o); return { o, f, n: 0 }; });
      // velocidade e passada de cada movimento gravado, na altura deste modelo
      const e = new Float32Array(bin, m.bind[0], 2)[1] / D[m.g].base, passos = PASSOS.map(c => { const { n, fps, passo } = D[m.g][c]; return { c, v: passo * fps / n * e, L: passo * e }; });
      return { lod, clipe, max, mat, passos, cria };
    });
    this.malhas = this.mods.flatMap(m => m.lod.map(l => l.o));
  }
  qual(semente, modelo) { return this.mods[modelo ?? Math.floor(sorteio(semente, 1) * CIVIS)]; }
  // mistura para a velocidade v: [movimento de baixo, de cima, peso do de cima, metros por ciclo]. "null" é parado
  mistura(M, v) {
    const P = M.passos, a = P[0], w = v / (a.v * 0.8); if (w < 1) return [null, a.c, w, w * a.L];
    let i = 0; while (i < P.length - 1 && P[i + 1].v < v) i++; const p = P[i], q = P[i + 1]; if (!q || v <= p.v) return [p.c, p.c, 0, p.L]; const t = (v - p.v) / (q.v - p.v); return [p.c, q.c, t, p.L + (q.L - p.L) * t];
  }
  // ciclos por segundo que mantêm o pé parado no chão nesta velocidade
  cadencia(v, semente, modelo = null) { return v < 0.02 ? 0 : v / this.mistura(this.qual(semente, modelo), v)[3]; }
  // o modelo do jogador ganha a textura em resolução cheia, baixada só quando é escolhido
  async capricha(i) {
    if (this.fina === i) return; this.fina = i; const mat = this.mods[i].mat, L = new T.TextureLoader();
    try { const [c, n] = await Promise.all([L.loadAsync(`tex/gente${i}_g.webp`), L.loadAsync(`tex/gente${i}_ng.webp`)]); for (const t of [c, n]) { t.flipY = false; t.anisotropy = 8; descarta(t); } c.colorSpace = T.SRGBColorSpace; mat.map.dispose(); mat.normalMap.dispose(); mat.map = c; mat.normalMap = n; } catch { /* fica com a textura comum */ }
  }
  comeca(dt, cam) { this.t += dt; this.cam.copy(cam); for (const m of this.mods) for (const l of m.lod) l.n = 0; }
  // semente escolhe o modelo, a altura e o ponto da animação; v em m/s escolhe o movimento; fase em ciclos; frente e lado inclinam o corpo
  poe(x, y, z, giro, semente, fase = 0, v = 0, clipe = 'para', modelo = null, frente = 0, lado = 0) {
    const h = k => sorteio(semente, k), M = this.qual(semente, modelo), l = M.lod[(x - this.cam.x) ** 2 + (y - this.cam.y) ** 2 + (z - this.cam.z) ** 2 < this.perto2 ? 0 : 1]; if (l.n >= M.max) return;
    const lin = c => { const q = M.clipe[c], p = PASSOS.includes(c) || c === 'nada' ? fase * q.n : (this.t * (0.9 + 0.2 * h(4)) + h(3) * 20) * q.fps; return q.l + 0.5 + (p % q.n + q.n) % q.n; }, i = l.n++, [a, b, w] = v < 0.02 ? [null, null, 0] : this.mistura(M, v);
    l.f.setXYZW(i, lin(a ?? clipe), lin(b ?? clipe), w, 0);
    this.o.position.set(x, y, z); this.o.rotation.set(frente, giro + Math.PI / 2, -lado, 'YXZ'); this.o.scale.setScalar(modelo === null ? 0.95 + h(9) * 0.08 : 1); this.o.updateMatrix(); l.o.setMatrixAt(i, this.o.matrix); l.o.setColorAt(i, this.k.setScalar(modelo === null ? 0.78 + h(5) * 0.3 : 1));
  }
  termina() { for (const m of this.mods) for (const l of m.lod) { l.o.count = l.n; if (l.n) l.o.instanceMatrix.needsUpdate = l.o.instanceColor.needsUpdate = l.f.needsUpdate = true; } }
}
