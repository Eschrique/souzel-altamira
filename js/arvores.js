// Árvores geradas com o ez-tree (licença MIT, ver data/arvores.LICENCA.txt) e guardadas prontas em data/arvores.bin
import * as T from './vendor/three.module.min.js';
import { gancho } from './ceu.js';

export async function carregaArvores() {
  const [a, b] = await Promise.all(['json', 'bin'].map(e => fetch('data/arvores.' + e))); if (!a.ok || !b.ok) throw new Error('data/arvores: ' + a.status + ' ' + b.status);
  return { meta: await a.json(), bin: await b.arrayBuffer() };
}
const VENTO = '{float f=instanceMatrix[3].x*.3+instanceMatrix[3].z*.2;transformed.xz+=vec2(sin(uT*1.3+f+position.y),cos(uT*1.1+f+position.x))*.012*max(transformed.y-2.,0.);}';
// folha: normal de copa sem virar no verso, e um pouco do sol atravessa
const folha = (map, chave, vento) => gancho(new T.MeshStandardMaterial({ map, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.72, alphaToCoverage: true }), chave, sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;attribute float aL;varying float vL;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvL=aL;${vento ? VENTO : ''}`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vL*1.55;')
    .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.85,1.,.35)*directionalLights[0].color*.06*sombraNuvem(vMundo);');
});

export function bosque({ meta, bin }, tex) {
  const casca = gancho(new T.MeshStandardMaterial({ map: tex.casca, normalMap: tex.casca_n, roughness: 0.95 }), 'casca', sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;attribute float aL;varying float vL;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvL=aL;${VENTO}`); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vL;'); });
  const mF = folha(tex.ramo, 'ramo', true), mL = folha(tex.arvore_longe, 'arvoreL', false), at = (C, [o, n], k, norm) => new T.BufferAttribute(new C(bin, o, n), k, norm);
  const cheia = meta.map(m => ['L', 'B'].map(q => {
    const d = m[q], g = new T.BufferGeometry(), p = new Int16Array(bin, d.p[0], d.p[1]), uv = new Float32Array(bin, d.u[0], d.u[1]).slice();
    if (q === 'L') for (let i = 0; i < uv.length; i += 2) uv[i] = (uv[i] * 0.98 + 0.01 + m.folha) / 2; // metade do atlas por tipo de folha
    g.setAttribute('position', new T.BufferAttribute(Float32Array.from(p, v => v / 2000), 3)); g.setAttribute('normal', at(Int8Array, d.n, 3, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('aL', at(Uint8Array, d.l, 1, true)); g.setIndex(at(Uint16Array, d.i, 1));
    return [g, q === 'L' ? mF : casca];
  }));
  // três cartões por árvore: frente, lado e um deitado para a vista de cima
  const foto = meta.map((m, k) => {
    const p = [], n = [], u = [], l = [], ix = [], W = m.w, F = [[(a, b) => [a, b + W, 0]], [(a, b) => [0, b + W, -a]], [(a, b) => [a, m.m + 0.4, -b]]];
    F.forEach(([f], j) => { const b = p.length / 3; for (const [a, c] of [[-W, -W], [W, -W], [W, W], [-W, W]]) { const v = f(a, c), d = new T.Vector3(v[0], (v[1] - m.m) * 0.8 + W * 0.5, v[2] + (j ? 0 : W * 0.2)).normalize(); p.push(...v); n.push(d.x, d.y, d.z); u.push((k + (a / W + 1) / 2) / 3, (j + (c / W + 1) / 2) / 3); l.push(0.75); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    const g = new T.BufferGeometry(), s = (a, x, t) => g.setAttribute(a, new T.Float32BufferAttribute(x, t)); s('position', p, 3); s('normal', n, 3); s('uv', u, 2); s('aL', l, 1); g.setIndex(ix); return { geo: g, mat: mL };
  });
  return { cheia, foto };
}
