// Carros e barcos de verdade (créditos no README): posição, normal, cor e tipo de peça por vértice, em duas versões, de perto e de longe
import * as T from './vendor/three.module.min.js';
import { solta } from './geo.js';

export async function carregaModelos(nome) {
  const ok = r => { if (!r.ok) throw new Error(r.url + ': ' + r.status); return r; }, [D, bin] = await Promise.all([fetch(`data/${nome}.json`).then(ok).then(r => r.json()), fetch(`data/${nome}.bin`).then(ok).then(r => r.arrayBuffer())]);
  for (const d of Object.values(D)) d.lods = d.lods.map(({ m, p, n, c, i }) => {
    const g = new T.BufferGeometry(), P = Float32Array.from(new Int16Array(bin, ...p), v => v / 32767 * m), k = new Uint8Array(bin, ...c), N = P.length / 3, C = new Float32Array(N * 3), M = new Float32Array(N), R = new Float32Array(N * 2);
    // o quarto byte traz o tipo da peça e, nas rodas, o bit 16; aR guarda o eixo em volta do qual ela gira
    for (let j = 0; j < N; j++) { for (let e = 0; e < 3; e++) C[j * 3 + e] = (k[j * 4 + e] / 255) ** 2; M[j] = (k[j * 4 + 3] & 15) / 2; if (k[j * 4 + 3] & 16) R.set(d.eixos[P[j * 3] > 0 ? 0 : 1], j * 2); }
    const poe = (n, a, t, norm) => g.setAttribute(n, new T.BufferAttribute(a, t, norm)); poe('position', P, 3); poe('normal', new Int8Array(bin, ...n), 3, true); poe('color', C, 3); poe('aM', M, 1); if (d.eixos) poe('aR', R, 2); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, ...i), 1)); return solta(g);
  });
  return D;
}
