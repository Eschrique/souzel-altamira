// Materiais e objetos escaneados do Poly Haven (domínio público, CC0)
import * as T from './vendor/three.module.min.js';
import { U, gancho } from './ceu.js';

export const CAMADAS = 11; // 0 reboco, 1 tijolo, 2 concreto, 3 telha, 4 contêiner, 5 porta de enrolar, 6 madeira, 7 calçada, 8 asfalto, 9 tijolo misto, 10 reboco grosso
const ok = r => { if (!r.ok) throw new Error(r.url + ': ' + r.status); return r; };

// a foto aberta no navegador ocupa tanto quanto a da placa de vídeo: sai assim que a cópia chega lá
export function descarta(t) { t.onUpdate = () => { const i = t.image; i?.close?.(); if (i?.getContext) i.width = i.height = 0; t.source.data = null; t.onUpdate = null; }; return t; }
export const sobe = (R, t) => { R.initTexture(descarta(t)); return t; };
// uma foto aberta por vez: todas juntas somam centenas de MB por um instante
let vez = Promise.resolve();
export const emFila = f => { const r = vez.then(f); vez = r.catch(() => {}); return r; };
// todas as camadas numa textura só, para o material único dos prédios continuar num desenho só
export async function carregaMateriais(R, lado) {
  const c = document.createElement('canvas'); c.width = c.height = lado; const x = c.getContext('2d', { willReadFrequently: true });
  const pilha = async (suf, cor) => {
    const d = new Uint8Array(lado * lado * 4 * CAMADAS);
    await Promise.all(Array.from({ length: CAMADAS }, async (_, i) => { const b = await fetch(`tex/mat${i}${suf}.webp`).then(ok).then(r => r.blob()); return emFila(async () => { const f = await createImageBitmap(b, { colorSpaceConversion: 'none' }); x.drawImage(f, 0, 0, lado, lado); d.set(x.getImageData(0, 0, lado, lado).data, i * lado * lado * 4); f.close(); }); }));
    const t = new T.DataArrayTexture(d, lado, lado, CAMADAS); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); if (cor) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return sobe(R, t);
  };
  U.uMc.value = await pilha('', true); U.uMn.value = await pilha('_n', false);
}
// cor vem em torno de 1; relevo em xy e rugosidade em z. `uv` em metros divididos pelo tamanho real da foto
export const MATERIAL = `uniform highp sampler2DArray uMc,uMn;vec2 gM;
vec3 foto(vec2 uv,float k,float forca,inout float rug){vec3 c=texture(uMc,vec3(uv,k)).rgb*4.,n=texture(uMn,vec3(uv,k)).xyz;gM=(n.xy*2.-1.)*forca;rug=n.z;return c;}
vec3 dobra(vec3 N,vec3 vp,vec2 uv,vec2 m){if(dot(m,m)<1e-6)return N;vec3 q0=dFdx(vp),q1=dFdy(vp);vec2 a=dFdx(uv),b=dFdy(uv);vec3 p=cross(q1,N),q=cross(N,q0),t=p*a.x+q*b.x,s=p*a.y+q*b.y;float d=max(dot(t,t),dot(s,s));if(d<1e-12)return N;return normalize(t*m.x/sqrt(d)+s*m.y/sqrt(d)+N);}`;

// uma folha de fotos do tamanho original ou com a largura pedida
export async function folha(R, n, largura) {
  const b = await fetch(`tex/${n}.webp`).then(ok).then(r => r.blob());
  return emFila(async () => { const t = new T.Texture(await createImageBitmap(b, largura ? { resizeWidth: largura, resizeQuality: 'high' } : {})); t.flipY = false; t.anisotropy = 4; if (!/_(n|arm)$/.test(n)) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return sobe(R, t); });
}
export async function carregaObjetos(R, leve) {
  const [D, bin] = await Promise.all([fetch('data/objetos.json').then(ok).then(r => r.json()), fetch('data/objetos.bin').then(ok).then(r => r.arrayBuffer())]);
  const [map, normalMap, arm] = await Promise.all(['obj', 'obj_n', 'obj_arm'].map(n => folha(R, n, leve && 1024)));
  const mat = gancho(new T.MeshStandardMaterial({ map, normalMap, roughnessMap: arm, metalnessMap: arm, metalness: 0.6, roughness: 1, alphaTest: 0.5, side: T.DoubleSide }), 'objetos', () => {}), geo = {}, A = (C, [o, n], k, norm) => new T.BufferAttribute(new C(bin, o, n), k, norm);
  for (const n in D) { const d = D[n], g = geo[n] = new T.BufferGeometry(); g.setAttribute('position', A(Float32Array, d.p, 3)); g.setAttribute('normal', A(Int8Array, d.n, 3, true)); g.setAttribute('uv', A(Uint16Array, d.u, 2, true)); g.setIndex(A(Uint16Array, d.i, 1)); }
  return { geo, mat };
}
