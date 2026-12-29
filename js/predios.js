// Prédios do jogador: armazém e loja em três tamanhos, placas, obra e destaque do lote
import * as T from './vendor/three.module.min.js';
import { Geo, M, pecas } from './geo.js';
import { LOTES } from './malha.js';
import { CORES_CONT } from './cidade.js';
import { EMPRESAS } from './bolsa.js';

const conc = { c: 0x93918a, m: M.concreto };
function armazem(n, MARCA) {
  const g = new Geo(), d = 14 + n * 2.6, w = 27, h = 5.6 + n * 1.3, z = -13 + d / 2, f = z + d / 2;
  g.caixa(30, 0.12, 27, 0, 0, 0, conc); g.caixa(w + 0.3, 1, d + 0.3, 0, 0.1, z, { c: 0x8f8c84, m: M.concreto });
  g.galpao(w, h, d, 2.4 + n * 0.3, 0, 0.1, z, { c: 0xbfc0ba, m: M.metal }, { c: 0x868d8f, m: M.metal }); g.caixa(w + 0.16, 1.1, d + 0.16, 0, h - 1, z, { c: MARCA, m: M.metal });
  for (const x of [-9, -3, 3, 9]) { g.caixa(3.5, 3.7, 0.16, x, 1, f + 0.02, { c: 0x6a7072, m: M.metal }); g.caixa(4.3, 0.95, 1, x, 0.1, f + 0.5, { c: 0x232425 }); g.caixa(4.4, 0.18, 1.9, x, 5, f + 0.9, { c: MARCA, m: M.metal }); g.caixa(0.5, 0.16, 0.3, x, 4.8, f + 1.6, { c: 0xffe2b8, m: M.luz }); }
  for (let i = -1; i <= 1; i++) { g.cil(0.75, 1.1, i * 8, h + 1.9 + n * 0.3, z - 3, { c: 0xa9adad, m: M.metal }, 0.6, 12); g.caixa(4, 0.12, 1.8, i * 8, h + 1.65 + n * 0.12, z + d * 0.26, { c: 0x7e9aa6, m: M.liso }); }
  // paletes e caixas no pátio
  for (let i = 0; i < 5 + n * 3; i++) { const x = -13 + (i * 5.7) % 26, q = f + 4 + (i % 3) * 1.7; if (q > 12.4) continue; g.caixa(1.2, 0.14, 1, x, 0.12, q, { c: 0x9b7748, m: M.madeira }); g.caixa(1.1, 0.7 + (i % 4) * 0.35, 0.92, x, 0.26, q, { c: [0xb08a58, 0xa98352, 0xc6c1b4, 0x5e7a8c][i % 4], m: M.liso }); }
  if (n > 1) g.caixa(7, 6.2, 5.4, -10.8, 0.12, f + 2.8, { c: 0xb5b0a4, m: M.janelas, topo: conc });
  if (n > 2) for (const y of [0, 2.6]) g.caixa(2.44, 2.59, 12.19 * 0.6, 13, 0.12 + y, f - 1 + y * 0.2, { c: CORES_CONT[y ? 1 : 3], m: M.container });
  return [g, [0, h - 0.95, f + 0.12, 9, 1]];
}
function loja(n, MARCA) {
  const g = new Geo(), w = 24, d = 16, z = -4.5, f = z + d / 2, alt = 4.6 + (n - 1) * 3.6;
  g.caixa(30, 0.12, 27, 0, 0, 0, conc); g.caixa(w, 4.6, d, 0, 0.12, z, { c: 0xb9a78c, m: M.reboco, topo: conc }); g.caixa(w - 2.4, 3.3, 0.12, 0, 0.35, f + 0.02, { c: 0x444444, m: M.vitrine });
  for (const s of [-1, 1]) g.caixa(0.12, 3.3, 9, s * (w / 2 + 0.02), 0.35, f - 5, { c: 0x444444, m: M.vitrine });
  if (n > 1) g.caixa(w, alt - 4.6, d, 0, 4.72, z, { c: 0xb9a78c, m: n > 2 ? M.vidro : M.janelas, topo: conc });
  g.caixa(w + 0.8, 0.9, d + 0.8, 0, alt + 0.1, z, { c: 0xd8d2c4, m: M.reboco, topo: conc }); g.caixa(w + 0.3, 1.25, 0.3, 0, 3.85, f + 0.12, { c: MARCA, m: M.liso });
  // toldo, duas águas de lona listrada
  for (let i = 0; i < 12; i++) { const x = -11 + i * 2; g.quad([x - 1, 3.1, f + 2.5], [x + 1, 3.1, f + 2.5], [x + 1, 3.85, f + 0.2], [x - 1, 3.85, f + 0.2], { c: i % 2 ? 0xd9d2c2 : MARCA }); g.quad([x + 1, 3.08, f + 2.5], [x - 1, 3.08, f + 2.5], [x - 1, 3.83, f + 0.2], [x + 1, 3.83, f + 0.2], { c: i % 2 ? 0x8f897b : MARCA }); }
  for (const x of [-8, 0, 8]) g.caixa(0.6, 0.12, 0.4, x, 3.55, f + 1.2, { c: 0xffe0b0, m: M.luz });
  for (let i = 0; i < 6; i++) { const x = -10 + i * 4; g.caixa(1.5, 0.75, 1, x, 0.12, f + 1.7, { c: 0x8a6440, m: M.madeira }); for (let k = 0; k < 6; k++) g.junta(new T.SphereGeometry(0.2, 7, 5), x - 0.5 + (k % 3) * 0.5, 0.98, f + 1.45 + Math.floor(k / 3) * 0.45, { c: [0xb5421c, 0xc89a2a, 0x567a2c][i % 3] }); }
  for (let i = 0; i < 6; i++) { g.caixa(0.1, 0.02, 4.4, -12 + i * 2.8, 0.13, 10.2, { c: 0xd8d6cf }); }
  g.caixa(3, 1.4, 2.4, -6, alt + 1, z - 3, { c: 0x9fa3a2, m: M.metal }); g.caixa(2, 1.1, 2, 5, alt + 1, z - 2, { c: 0x9fa3a2, m: M.metal });
  return [g, [0, 3.88, f + 0.3, 9, 1.15]];
}
function placa(texto, w, h, fundo = '#9c331b', tinta = '#f6f3ea') {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d'); x.fillStyle = fundo; x.fillRect(0, 0, c.width, c.height); x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${c.height * 0.74}px Sofia, sans-serif`; x.fillText(texto, 256, c.height * 0.54);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12 }));
}
const OXIDO = 0x9c331b, cache = {}, geo = (t, n, c) => cache[t + n + c] ??= (([g, s]) => [g.fim(), s])((t === 'armazem' ? armazem : loja)(n, c));

export class Predios {
  constructor(cena, cidade) {
    this.g = new T.Group(); this.cidade = cidade; this.v = {}; cena.add(this.g);
    const v = new Geo(); v.caixa(0.12, 1.9, 0.12, -0.9, 0, 0, { c: 0x6b5338, m: M.madeira }); v.caixa(0.12, 1.9, 0.12, 0.9, 0, 0, { c: 0x6b5338, m: M.madeira }); const vg = v.fim();
    this.vendas = LOTES.map(l => { const o = new T.Group(), p = placa('À VENDA', 2.6, 0.95, '#efece2', '#1c1e1d'); p.position.set(0, 1.55, 0.09); p.material.side = T.DoubleSide; const m = new T.Mesh(vg, pecas()); m.castShadow = true; o.add(p, m); o.position.set(l.x, 0.15, l.z + (l.lz ? -11 : 11)); o.rotation.y = l.frente; this.g.add(o); return o; });
    const b = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new T.Color(3, 2.6, 2) } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vUv;uniform vec3 uC;void main(){vec2 q=abs(vUv-.5)*vec2(32.,29.);float b=max(q.x-15.35,q.y-13.85);float a=smoothstep(-.3,-.1,b)*.9+.10;gl_FragColor=vec4(uC,a);}' }));
    b.scale.set(32, 1, 29); b.visible = false; b.renderOrder = 7; this.g.add(b); this.marca = b; this.zero = new T.Matrix4().makeScale(0, 0, 0);
  }
  destaca(id) { this.marca.visible = id !== null && id !== undefined; if (this.marca.visible) this.marca.position.set(LOTES[id].x, 0.36, LOTES[id].z); }
  atualiza(jogo) {
    for (const l of LOTES) {
      const dono = jogo.bolsa.donoDe(l.id), E = dono && EMPRESAS[dono], p = dono ? jogo.e.bolsa.emp[dono].lotes[l.id] : jogo.e.lotes[l.id], chave = dono ? dono + p.tipo + p.nivel : p ? (p.tipo ? p.tipo + p.nivel + p.num : 'vago') : '', a = this.v[l.id];
      if ((a?.chave ?? '') !== chave) {
        if (a) { this.g.remove(a.o); for (const m of a.o.children) if (m.material.map) { m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); } delete this.v[l.id]; }
        this.vendas[l.id].visible = !p;
        const o = new T.Group(); o.position.set(l.x, 0.15, l.z); o.rotation.y = l.frente;
        if (p?.tipo) { const [ge, [x, y, z, w, h]] = geo(p.tipo, p.nivel, E ? E.cor : OXIDO), m = new T.Mesh(ge, pecas()), s = E ? placa(E.nome, w, h, '#' + E.cor.toString(16).padStart(6, '0')) : placa(jogo.codigo(p), w, h); m.castShadow = m.receiveShadow = true; s.position.set(x, y + h / 2, z + 0.06); o.add(m, s); }
        else if (p) { const m = new Geo().caixa(30, 0.1, 27, 0, 0, 0, { c: 0x8f7a5e, m: M.concreto }).malha(); o.add(m); }
        if (p) { this.v[l.id] = { chave, o }; this.g.add(o); for (const i of this.cidade.doLote[l.id]) for (const c of [this.cidade.copas, this.cidade.troncos]) { c.setMatrixAt(i, this.zero); c.instanceMatrix.needsUpdate = true; } }
      }
      const v = this.v[l.id]; if (v && p?.tipo) v.o.scale.y = p.obra ? 0.06 + 0.94 * (1 - p.obra / p.obraT) ** 0.8 : 1;
    }
  }
}
