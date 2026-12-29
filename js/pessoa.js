// Pessoas: modelos Microsoft Rocketbox (licença MIT, ver data/gente.LICENCA.txt) com movimento capturado.
// O esqueleto de cada quadro vai numa textura; a placa de vídeo dobra os corpos e desenha a multidão por instâncias
import * as T from './vendor/three.module.min.js';
import { gancho } from './ceu.js';

export const UNIFORME = { restaurante: [15, 15, 7], cafeteria: [15, 0, 8], farmacia: [16, 17], clinica: [17, 16], petshop: [16, 14, 13], armazem: [18, 1], fabrica: [18, 4], autopecas: [18, 2], ferragens: [18, 0], academia: [12, 14], advocacia: [5, 11], hotel: [5, 11, 0], agencia: [3, 13, 5] };
const CIVIS = 15, PASSOS = ['anda', 'rapido', 'corre', 'pique'], CLIPES = ['para', ...PASSOS, 'atende', 'senta', 'conversa'];
const sorteio = (s, k) => { const v = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
export const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const OSSO = `attribute vec4 iF;attribute vec4 aSI,aSW;uniform sampler2D tO;uniform vec2 uO;
mat4 osso(float b,float l){float y=l/uO.y,x=b*3.;vec4 p=texture2D(tO,vec2((x+.5)/uO.x,y)),q=texture2D(tO,vec2((x+1.5)/uO.x,y)),r=texture2D(tO,vec2((x+2.5)/uO.x,y));return mat4(p.x,q.x,r.x,0.,p.y,q.y,r.y,0.,p.z,q.z,r.z,0.,p.w,q.w,r.w,1.);}
mat4 quadro(float l){return osso(aSI.x,l)*aSW.x+osso(aSI.y,l)*aSW.y+osso(aSI.z,l)*aSW.z+osso(aSI.w,l)*aSW.w;}
mat4 corpo(){mat4 a=iF.z<.995?quadro(iF.x):mat4(0.);if(iF.z>.005){mat4 b=quadro(iF.y);a=iF.z<.995?a*(1.-iF.z)+b*iF.z:b;}return a;}`;

// monta a textura de ossos de um modelo: uma linha por quadro, três colunas por osso
function ossos(D, bin, m, flutua) {
  const nb = D.pais.length, K = D[m.g], pega = (A, [o, n]) => new A(bin, o, n), bind = pega(Float32Array, m.bind), inv = pega(Float32Array, m.inv), clipe = {}; let H = 0; for (const c of CLIPES) { clipe[c] = { l: H, n: K[c].n, fps: K[c].fps }; H += K[c].n + 1; }
  const W = nb * 3, f = new Float32Array(W * H * 4), M = Array.from({ length: nb }, () => new Float64Array(12)), s = bind[1] / K.base, l = new Float64Array(12);
  const mul = (a, b, o) => { for (let i = 0; i < 3; i++) { const x = a[i], y = a[i + 3], z = a[i + 6]; for (let c = 0; c < 4; c++) o[c * 3 + i] = x * b[c * 3] + y * b[c * 3 + 1] + z * b[c * 3 + 2] + (c === 3 ? a[i + 9] : 0); } };
  for (const c of CLIPES) {
    const Q = pega(Int16Array, K[c].q), R = pega(Float32Array, K[c].h);
    for (let k = 0; k <= K[c].n; k++) { const q = k % K[c].n; for (let b = 0; b < nb; b++) {
      const i = (q * nb + b) * 4; let x = Q[i], y = Q[i + 1], z = Q[i + 2], w = Q[i + 3]; const n = 1 / Math.hypot(x, y, z, w); x *= n; y *= n; z *= n; w *= n;
      l[0] = 1 - 2 * (y * y + z * z); l[1] = 2 * (x * y + z * w); l[2] = 2 * (x * z - y * w); l[3] = 2 * (x * y - z * w); l[4] = 1 - 2 * (x * x + z * z); l[5] = 2 * (y * z + x * w); l[6] = 2 * (x * z + y * w); l[7] = 2 * (y * z - x * w); l[8] = 1 - 2 * (x * x + y * y);
      if (b) { l[9] = bind[b * 7]; l[10] = bind[b * 7 + 1]; l[11] = bind[b * 7 + 2]; mul(M[D.pais[b]], l, M[b]); } else { l[9] = R[q * 3] * s; l[10] = R[q * 3 + 1] * s; l[11] = R[q * 3 + 2] * s; M[0].set(l); }
      const o = inv.subarray(b * 12, b * 12 + 12), g = M[b], t = ((clipe[c].l + k) * W + b * 3) * 4;
      for (let r = 0; r < 3; r++) { for (let e = 0; e < 4; e++) f[t + r * 4 + e] = g[r] * o[e * 3] + g[r + 3] * o[e * 3 + 1] + g[r + 6] * o[e * 3 + 2] + (e === 3 ? g[r + 9] : 0); }
    } }
  }
  const t = new T.DataTexture(flutua ? f : Uint16Array.from(f, v => T.DataUtils.toHalfFloat(v)), W, H, T.RGBAFormat, flutua ? T.FloatType : T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return [t, clipe, new T.Vector2(W, H)];
}

export async function carregaGente(R, meia) {
  const ok = r => { if (!r.ok) throw new Error(r.url + ': ' + r.status); return r; }, D = await fetch('data/gente.json').then(ok).then(r => r.json()), bin = await fetch('data/gente.bin').then(ok).then(r => r.arrayBuffer());
  const flutua = R.extensions.has('OES_texture_float_linear'), tex = async (n, cor) => { const b = await fetch(`tex/${n}.webp`).then(ok).then(r => r.blob()), w = cor ? 1536 : 768, i = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(meia ? { resizeWidth: w / 2, resizeHeight: w / 3, resizeQuality: 'high' } : {}) }), t = new T.Texture(i); t.flipY = false; t.anisotropy = 4; if (cor) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
  return Promise.all(D.mods.map(async (m, i) => { const [cor, nor] = await Promise.all([tex('gente' + i, true), tex(`gente${i}_n`)]); return { D, bin, m, cor, nor, osso: ossos(D, bin, m, flutua) }; }));
}

export class Gente {
  constructor(cena, dados, max) {
    this.t = 0; this.o = new T.Object3D(); this.k = new T.Color(); this.perto2 = 15 ** 2; this.cam = new T.Vector3();
    this.mods = dados.map(({ D, bin, m, cor, nor, osso: [tO, clipe, uO] }) => {
      const A = (C, [o, n], k, norm) => new T.BufferAttribute(new C(bin, o, n), k, norm), u = { tO: { value: tO }, uO: { value: uO } }, liga = sh => Object.assign(sh.uniforms, u);
      const mat = gancho(new T.MeshStandardMaterial({ map: cor, normalMap: nor, roughness: 0.78, alphaTest: 0.45, side: T.DoubleSide }), 'gente', sh => {
        liga(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${OSSO}`).replace('#include <beginnormal_vertex>', 'mat4 cp=corpo();vec3 objectNormal=mat3(cp)*normal;').replace('#include <begin_vertex>', 'vec3 transformed=(cp*vec4(position*3.2767,1.)).xyz;');
        // a pele deixa passar um pouco de luz: aquece a borda da sombra
        sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat pele=smoothstep(.06,.22,diffuseColor.r-diffuseColor.b)*step(.5,vMapUv.x*1.5)*smoothstep(.12,.3,diffuseColor.r);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.10,.035,.02)*pele*(1.-.8*uNoite)+diffuseColor.rgb*vec3(1.,.72,.42)*uNoite*.11;');
      });
      const som = gancho(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), 'genteS', sh => { liga(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${OSSO}`).replace('#include <begin_vertex>', 'vec3 transformed=(corpo()*vec4(position*3.2767,1.)).xyz;'); });
      const base = { position: A(Int16Array, m.pos, 3, true), normal: A(Int8Array, m.nor, 3, true), uv: A(Uint16Array, m.uv, 2, true), aSI: A(Uint8Array, m.si, 4), aSW: A(Uint8Array, m.sw, 4, true) };
      const lod = [m.idx, m.longe].map(ix => { const g = new T.BufferGeometry(); for (const k in base) g.setAttribute(k, base[k]); g.setIndex(A(Uint16Array, ix, 1)); const f = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); f.setUsage(T.DynamicDrawUsage); g.setAttribute('iF', f); const o = new T.InstancedMesh(g, mat, max); o.customDepthMaterial = som; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.count = 0; o.setColorAt(0, this.k.set(0xffffff)); cena.add(o); return { o, f, n: 0 }; });
      // velocidade e passada de cada movimento gravado, na altura deste modelo
      const e = new Float32Array(bin, m.bind[0], 2)[1] / D[m.g].base, passos = PASSOS.map(c => { const { n, fps, passo } = D[m.g][c]; return { c, v: passo * fps / n * e, L: passo * e }; });
      return { lod, clipe, max, mat, passos };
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
    try { const [c, n] = await Promise.all([L.loadAsync(`tex/gente${i}_g.webp`), L.loadAsync(`tex/gente${i}_ng.webp`)]); for (const t of [c, n]) { t.flipY = false; t.anisotropy = 8; } c.colorSpace = T.SRGBColorSpace; mat.map.dispose(); mat.normalMap.dispose(); mat.map = c; mat.normalMap = n; } catch { /* fica com a textura comum */ }
  }
  comeca(dt, cam) { this.t += dt; this.cam.copy(cam); for (const m of this.mods) for (const l of m.lod) l.n = 0; }
  // semente escolhe o modelo, a altura e o ponto da animação; v em m/s escolhe o movimento; fase em ciclos; frente e lado inclinam o corpo
  poe(x, y, z, giro, semente, fase = 0, v = 0, clipe = 'para', modelo = null, frente = 0, lado = 0) {
    const h = k => sorteio(semente, k), M = this.qual(semente, modelo), l = M.lod[(x - this.cam.x) ** 2 + (y - this.cam.y) ** 2 + (z - this.cam.z) ** 2 < this.perto2 ? 0 : 1]; if (l.n >= M.max) return;
    const lin = c => { const q = M.clipe[c], p = PASSOS.includes(c) ? fase * q.n : (this.t * (0.9 + 0.2 * h(4)) + h(3) * 20) * q.fps; return q.l + 0.5 + (p % q.n + q.n) % q.n; }, i = l.n++, [a, b, w] = v < 0.02 ? [null, null, 0] : this.mistura(M, v);
    l.f.setXYZW(i, lin(a ?? clipe), lin(b ?? clipe), w, 0);
    this.o.position.set(x, y, z); this.o.rotation.set(frente, giro + Math.PI / 2, -lado, 'YXZ'); this.o.scale.setScalar(modelo === null ? 0.95 + h(9) * 0.08 : 1); this.o.updateMatrix(); l.o.setMatrixAt(i, this.o.matrix); l.o.setColorAt(i, this.k.setScalar(modelo === null ? 0.78 + h(5) * 0.3 : 1));
  }
  termina() { for (const m of this.mods) for (const l of m.lod) { l.o.count = l.n; if (l.n) l.o.instanceMatrix.needsUpdate = l.o.instanceColor.needsUpdate = l.f.needsUpdate = true; } }
}
