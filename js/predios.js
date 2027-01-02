// Os pontos comerciais: vazios, do jogador e dos concorrentes, com loja por dentro
import * as T from './vendor/three.module.min.js';
import { Geo, M, pecas, copias } from './geo.js';
import { casco, andares, cobertura, torre, FRENTE } from './fachada.js';
import { mobilia } from './interior.js';
import { Estoque } from './loja.js';
import { gancho } from './ceu.js';
import { descarta } from './materiais.js';
import { LOTES } from './malha.js';
import { CORES_CONT, dado } from './cidade.js';
import { EMPRESAS } from './bolsa.js';
import { OBRAS } from './negocios.js';

export const PISO = 0.3; // altura do chão das lojas
const conc = { c: 0x93918a, m: M.concreto }, hex = c => typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c;
function armazem(n, MARCA) {
  const g = new Geo(), d = 14 + n * 2, w = 28.6, h = 6 + n * 1.3, z = -8 + d / 2, f = z + d / 2;
  g.caixa(30.4, 0.12, 27, 0, 0, 0, conc); g.caixa(w + 0.3, 1, d + 0.3, 0, 0.1, z, { c: 0x8f8c84, m: M.concreto });
  g.galpao(w, h, d, 2.4 + n * 0.3, 0, 0.1, z, { c: 0xbfc0ba, m: M.metal }, { c: 0x868d8f, m: M.metal }); g.caixa(w + 0.16, 1.1, d + 0.16, 0, h - 1, z, { c: MARCA, m: M.metal });
  for (let i = -4; i <= 4; i++) g.caixa(0.35, h, 0.3, i * 3.5, 0.1, f + 0.08, { c: 0x9aa0a0, m: M.metal });
  for (const x of [-9, -3, 3, 9]) { g.caixa(3.5, 3.7, 0.16, x, 1, f + 0.12, { c: 0x6a7072, m: M.rolo }); g.caixa(4.1, 0.95, 1, x, 0.1, f + 0.5, { c: 0x232425 }); g.caixa(4.4, 0.18, 1.9, x, 5, f + 0.9, { c: MARCA, m: M.metal }); g.caixa(0.5, 0.16, 0.3, x, 4.8, f + 1.6, { c: 0xffe2b8, m: M.luz }); }
  for (let i = -1; i <= 1; i++) { g.cil(0.75, 1.1, i * 8, h + 1.9 + n * 0.3, z - 3, { c: 0xa9adad, m: M.metal }, 0.6, 12); g.caixa(4, 0.12, 1.8, i * 8, h + 1.65 + n * 0.12, z + d * 0.26, { c: 0x7e9aa6, m: M.liso }); }
  for (let i = 0; i < 5 + n * 3; i++) { const x = -13 + (i * 5.7) % 26, q = f + 2.6 + (i % 2) * 1.4; if (q > 12.6) continue; g.caixa(1.2, 0.14, 1, x, 0.12, q, { c: 0x9b7748, m: M.madeira }); g.caixa(1.1, 0.7 + (i % 4) * 0.35, 0.92, x, 0.26, q, { c: [0xb08a58, 0xa98352, 0xc6c1b4, 0x5e7a8c][i % 4], m: M.liso }); }
  return { g, placa: [0, h - 0.95, f + 0.3, 11, 1], sol: [[-14.4, 14.4, -8.2, f + 1, 10]] };
}
function fabrica(n, MARCA) { // telhado em dente de serra, chaminés e silos
  const g = new Geo(), w = 28.8, d = 17, z = 0.5, h = 7, f = z + d / 2, p = { c: 0x8c5240, m: M.tijanela, topo: conc }; g.caixa(30.4, 0.12, 27, 0, 0, 0, conc); g.caixa(w, h, d, 0, 0.12, z, p); g.caixa(w + 0.3, 1.2, d + 0.3, 0, h - 1.3, z, { c: MARCA, m: M.metal });
  for (let i = 0; i < 6; i++) { const x = -w / 2 + i * 4.8, a = [x, h + 0.1, f], b = [x + 4.8, h + 0.1, f], t = [x, h + 2.6, f], k = z - d / 2; g.quad([x, h + 0.1, k], [x, h + 0.1, f], [x, h + 2.6, f], [x, h + 2.6, k], { c: 0x59646a, m: M.vidro }); g.quad(b, [b[0], b[1], k], [x, h + 2.6, k], t, { c: 0x7f8788, m: M.metal }); g.quad(a, b, t, t, { c: 0x8c5240, m: M.tijolo }); g.quad([b[0], b[1], k], [a[0], a[1], k], [x, h + 2.6, k], [x, h + 2.6, k], { c: 0x8c5240, m: M.tijolo }); }
  for (let i = 0; i < n; i++) { g.cil(1.1, 19, -10 + i * 6, h, z - 5.5, { c: 0x9a5a40, m: M.tijolo }, 0.8, 16); g.cil(0.9, 0.7, -10 + i * 6, h + 19, z - 5.5, { c: 0xc9c4b6 }, 0.95, 16); }
  for (let i = 0; i < 2 + n; i++) g.cil(1.2, 7.5, 13 - i * 2.7, 0.12, -9.6, { c: 0xb4b9b9, m: M.metal }, 1.2, 16); for (const x of [-9, 0, 9]) { g.caixa(4.6, 4.4, 0.16, x, 0.12, f + 0.02, { c: 0x4f5c60, m: M.rolo }); g.caixa(5, 0.2, 1.4, x, 4.7, f + 0.7, { c: MARCA, m: M.metal }); g.caixa(0.5, 0.14, 0.3, x, 4.56, f + 1.1, { c: 0xffe2b8, m: M.luz }); }
  for (let i = 0; i < 6; i++) g.caixa(1.1, 0.9 + (i % 3) * 0.3, 1, -12 + i * 1.6, 0.12, 11.8, { c: 0xa98352 });
  return { g, placa: [0, h - 1.2, f + 0.2, 12, 1], sol: [[-14.4, 14.4, -10.8, f + 0.1, 10]] };
}
const ALTOS = { hotel: [5, 2, 3], advocacia: [3, 1, 3], agencia: [3, 1, 2], clinica: [2, 1, 2], cinema: [1, 1, 1], magazine: [1, 1, 2], mercado: [0, 1, 0], ferragens: [0, 1, 0], autopecas: [0, 1, 1], academia: [1, 1, 2] };
// tudo de um negócio: casco, vidro, contornos e lugar da placa
function monta(tipo, nivel, cor, id, aberto = true) {
  if (tipo === 'armazem') return armazem(nivel, cor);
  if (tipo === 'fabrica') return fabrica(nivel, cor);
  if (tipo === 'apartamentos') { const g = new Geo(), n = 5 + nivel * 3, r = dado(id * 31 + 7), c = 0xcfc7b6; g.caixa(30.4, 0.12, 27, 0, 0, 0, conc); g.caixa(24, 4.4, 18, 0, 0.12, 0, { c: 0x4a4d4c, m: M.vitrine, topo: conc }); g.caixa(25, 0.7, 19, 0, 3.9, 0, { c: cor, m: M.liso, topo: conc }); const a = andares(g, n, 24, 17.4, 0, 4.6, 0, r, 0, c); g.caixa(24.8, 0.4, 18.2, 0, 4.5 + a, 0, { c, m: M.reboco, topo: conc }); cobertura(g, 24, 17.4, 0, 4.9 + a, 0, r, c); return { g, placa: [0, 3.95, 9.56, 9, 0.62], sol: [[-12.2, 12.2, -9.2, 9.2, 30]] }; }
  const g = new Geo(), v = new Geo(), A = ALTOS[tipo], est = A ? A[2] : (id * 7) % 4 === 3 ? 0 : (id * 7) % 4, n = A ? A[0] + A[1] * (nivel - 1) : id % 3 + nivel - 1;
  casco(g, v, { est, n, semente: id + 3, aberto, cor, listra: ['mercado', 'cafeteria', 'restaurante'].includes(tipo) && aberto });
  if (tipo === 'cinema') { g.caixa(22, 1, 3, 0, 5.3, FRENTE + 1.4, { c: 0xe9e2d0 }); for (const y of [5.32, 6.2]) g.caixa(22.1, 0.08, 3.1, 0, y, FRENTE + 1.4, { c: 0xffdf9e, m: M.luz }); g.caixa(22.3, 0.35, 3.3, 0, 6.3, FRENTE + 1.4, { c: cor }); g.caixa(22.3, 0.3, 3.3, 0, 5, FRENTE + 1.4, { c: cor }); }
  const sol = aberto ? [[-15, 15, -8.2, -1.4, 10], [-15, -14.4, -1.4, 11.8, 10], [14.4, 15, -1.4, 11.8, 10], [-14.9, -2.5, 11.3, 11.7, 1], [2.5, 14.9, 11.3, 11.7, 1]] : [[-15, 15, -8.2, 11.7, 10]];
  return { g, v, placa: [0, 3.68, FRENTE + 0.29, 13, 1.1], sol, loja: aberto };
}

let largura = 2048; // das placas, em pontos
const texto = {}; // a mesma placa serve a todas as lojas da marca
function placa(tx, w, h, fundo = '#9c331b', tinta) {
  const k = [tx, w, h, fundo].join('|');
  if (!texto[k]) {
    // letras com volume; a folha de brilho acende só o que a lâmpada de trás ilumina
    const L = largura, n = parseInt(fundo.slice(1), 16), nova = () => { const c = document.createElement('canvas'); c.width = L; c.height = Math.round(L * h / w); return c; }, c = nova(), b = nova(), x = c.getContext('2d'), y = b.getContext('2d'), H = c.height, u = H / 100; tinta ??= (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 > 150 ? '#1c1e1d' : '#f6f3ea';
    x.fillStyle = fundo; x.fillRect(0, 0, L, H); y.fillStyle = '#000'; y.fillRect(0, 0, L, H); y.fillStyle = fundo; y.globalAlpha = 0.05; y.fillRect(0, 0, L, H); y.globalAlpha = 1; for (let i = 1; i < 6; i++) { x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(L * i / 6, 0, 3, H); } x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(0, 0, L, 3 * u); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, H - 4 * u, L, 4 * u);
    for (const q of [x, y]) { q.textAlign = 'center'; q.textBaseline = 'middle'; } let t = H * 0.74; do x.font = `650 ${t -= 3}px Sofia, sans-serif`; while (x.measureText(tx).width > L * 0.94); y.font = x.font;
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillText(tx, L / 2 + 3 * u, H * 0.54 + 4 * u); x.fillStyle = '#6d6a63'; for (let i = 4; i > 0; i--) x.fillText(tx, L / 2 + i * 0.5 * u, H * 0.54 + i * 0.6 * u); x.fillStyle = tinta; x.fillText(tx, L / 2, H * 0.54);
    y.shadowColor = tinta; y.shadowBlur = 9 * u; y.fillStyle = tinta === '#1c1e1d' ? '#fff3d8' : tinta; if (tinta === '#1c1e1d') { y.shadowColor = '#fff3d8'; y.fillRect(0, 0, L, H); y.shadowBlur = 0; y.fillStyle = tinta; } y.fillText(tx, L / 2, H * 0.54);
    const tex = q => { const m = descarta(new T.CanvasTexture(q)); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8; return m; };
    texto[k] = gancho(new T.MeshStandardMaterial({ map: tex(c), roughness: 0.42, emissive: 0xffffff, emissiveMap: tex(b) }), 'placa', sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=.06+.5*uNoite;'); });
  }
  return new T.Mesh(new T.PlaneGeometry(w, h), texto[k]);
}

export class Predios {
  constructor(cena, cidade, q) {
    largura = q.placa || 2048;
    this.g = new T.Group(); this.cidade = cidade; this.v = {}; this.versao = 0; cena.add(this.g); this.dentro = {};
    this.zero = new T.Matrix4().makeScale(0, 0, 0); this.vidro = new T.MeshStandardMaterial({ color: 0x9fb4b4, transparent: true, opacity: 0.16, roughness: 0.03, metalness: 0.1, depthWrite: false, envMapIntensity: 2 });
    // pontos vazios: seis fachadas fechadas, repetidas pela cidade
    this.vagos = Array.from({ length: 6 }, (_, k) => { const g = new Geo(); casco(g, null, { est: k % 4 === 3 ? 1 : k % 4, n: [1, 2, 3, 0, 2, 1][k], semente: 40 + k * 3, aberto: false, cor: [0x5b5a55, 0x34506a, 0x6b4a34, 0x3f5a48, 0x4a4d4c, 0x7a6a50][k] }); const l = LOTES.filter(l => l.id % 6 === k), m = copias(g.fim(), l.map(l => [l.x, 0.15, l.z, l.frente])); m.frustumCulled = false; this.g.add(m); return m; });
    const pl = placa('ALUGA-SE', 4.6, 0.95, '#efece2', '#1c1e1d'); this.anuncio = copias(pl.geometry, LOTES.map(l => [l.x, 3.95, l.z + (l.lz ? -1 : 1) * (FRENTE + 0.31), l.frente]), pl.material); this.anuncio.frustumCulled = false; this.anuncio.castShadow = false; this.g.add(this.anuncio); this.base = LOTES.map(l => { const m = new T.Matrix4(), n = new T.Matrix4(); this.vagos[l.id % 6].getMatrixAt(Math.floor(l.id / 6), m); this.anuncio.getMatrixAt(l.id, n); return [m, n]; });
    for (const [t, x, y, z, w, h, gi, c] of [['Sua casa', 80, 3.25, -197.86, 3, 0.55, Math.PI, '#1c1e1d'], ['Distribuidor', 320, 7.75, -164.8, 26, 1.5, 0, '#34566e'], ['Bolsa e corretora', 0, 13.3, -327.62, 26, 1.1, 0, '#6a6455']]) { const p = placa(t, w, h, c); p.position.set(x, y + h / 2, z); p.rotation.y = gi; this.g.add(p); }
    const b = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new T.Color(3, 2.6, 2) } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vUv;uniform vec3 uC;void main(){vec2 q=abs(vUv-.5)*vec2(33.,30.);float b=max(q.x-15.7,q.y-14.2);float a=smoothstep(-.5,-.2,b)*.9+.06;gl_FragColor=vec4(uC,a);}' }));
    b.scale.set(33, 1, 30); b.visible = false; b.renderOrder = 7; this.g.add(b); this.marca = b;
  }
  destaca(id) { this.marca.visible = id !== null && id !== undefined; if (this.marca.visible) this.marca.position.set(LOTES[id].x, 0.4, LOTES[id].z); }
  // aparência do ponto: do jogador, de um concorrente ou vazio
  ficha(jogo, id) {
    const d = jogo.bolsa.donoDe(id); if (d) { const q = jogo.e.bolsa.emp[d].lotes[id]; return { tipo: q.tipo, nivel: q.nivel, cor: EMPRESAS[d].cor, nome: EMPRESAS[d].nome, cheio: true, rival: d, gente: 2 + q.nivel }; }
    const p = jogo.e.lotes[id]; if (!p?.tipo) return null;
    return { tipo: p.tipo, nivel: p.nivel, cor: new T.Color(p.cor).getHex(), nome: p.obra ? 'Em reforma' : p.nome, cheio: OBRAS[p.tipo].classe !== 'loja' || Object.values(p.estoque).some(q => q > 0), obra: p.obra > 0, gente: p.gente };
  }
  atualiza(jogo) {
    for (const l of LOTES) {
      const f = this.ficha(jogo, l.id), meu = jogo.e.lotes[l.id], a = this.v[l.id], chave = f ? [f.tipo, f.nivel, f.cor, f.nome, f.obra].join('|') : meu ? 'vago' : '';
      if ((a?.chave ?? '') !== chave) {
        if (a) { this.g.remove(a.o); a.o.traverse(m => m.geometry?.dispose()); delete this.v[l.id]; }
        const vz = this.vagos[l.id % 6], [m0, m1] = this.base[l.id]; vz.setMatrixAt(Math.floor(l.id / 6), f ? this.zero : m0); vz.instanceMatrix.needsUpdate = true; this.anuncio.setMatrixAt(l.id, chave ? this.zero : m1); this.anuncio.instanceMatrix.needsUpdate = true; this.versao++;
        if (chave) {
          const o = new T.Group(), v = this.v[l.id] = { chave, o, f, sol: [[-15, 15, -8.2, 11.7, 10]] }; o.position.set(l.x, 0.15, l.z); o.rotation.y = l.frente; this.g.add(o);
          if (f) { const q = monta(f.tipo, f.nivel, f.cor, l.id, !f.obra), m = q.g.malha(), [x, y, z, w, h] = q.placa, s = placa(f.nome, w, h, hex(f.cor)); s.position.set(x, y + h / 2, z); o.add(m, s); if (q.v?.p.length) { const vi = new T.Mesh(q.v.fim(), this.vidro); vi.renderOrder = 6; o.add(vi); } v.sol = q.sol; v.loja = q.loja; }
        }
      } else if (a) a.f = f;
    }
  }
  // por dentro só existe o que está perto; um interior novo por quadro
  perto(cam) {
    let fez = false;
    for (const id in this.v) {
      const v = this.v[id]; if (!v.loja) continue; const l = LOTES[id], d = Math.hypot(cam.position.x - l.x, cam.position.y, cam.position.z - l.z), k = v.f.tipo + v.f.cheio + v.f.cor;
      if (v.dk !== k && d < 85 && !fez) { const q = this.dentro[k] ??= (() => { const g = new Geo(), e = new Estoque(this.cidade.loja), i = mobilia(g, e, v.f.tipo, v.f.cheio, v.f.cor); return { geo: g.fim(), est: [e.fim(e.perto), e.fim(e.longe)], ...i }; })(); if (v.in) v.o.remove(v.in); else v.sol = v.sol.concat(q.sol); v.in = new T.Mesh(q.geo.clone(), pecas()); v.in.castShadow = v.in.receiveShadow = true; v.est = q.est.map((g, i) => { const e = new T.Mesh(g, this.cidade.loja.mat); e.castShadow = !i; e.receiveShadow = true; v.in.add(e); return e; }); for (const n of new Set(q.objetos.map(o => o[0]))) { const o = copias(this.cidade.objetos.geo[n], q.objetos.filter(o => o[0] === n).map(o => o.slice(1)), this.cidade.objetos.mat); o.computeBoundingSphere(); v.in.add(o); } v.o.add(v.in); v.dk = k; v.q = q; fez = true; this.versao++; }
      if (v.in) { v.in.visible = d < 95; v.est[0].visible = d < 32; v.est[1].visible = d >= 32; }
    }
  }
  // contornos no mundo; o giro dos lotes é 0 ou meia-volta. O teto e os vidros da loja só servem para a câmera
  solidos(id) { const l = LOTES[id], s = l.lz ? -1 : 1, v = this.v[id], c = v?.sol || [[-15, 15, -8.2, 11.7, 10]]; return (v?.loja ? [...c, [-15, 15, -1.4, 11.9, 30, PISO + 4], [-14.9, -2.5, 11.4, 11.6, 30, 1.1], [2.5, 14.9, 11.4, 11.6, 30, 1.1]] : c).map(([a, b, c, d, h, y = 0]) => s > 0 ? [l.x + a, l.x + b, l.z + c, l.z + d, h, y] : [l.x - b, l.x - a, l.z - d, l.z - c, h, y]); }
}
