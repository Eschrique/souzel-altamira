// Carros, caminhões, navios e pedestres, todos por instâncias
import * as T from './vendor/three.module.min.js';
import { U, gancho } from './ceu.js';
import { Geo, M, copias, pecas } from './geo.js';
import { dado, luzes, CORES_CONT } from './cidade.js';
import { BERCOS, MZ } from './malha.js';
import { NIVEL } from './agua.js';

const alma = (w, h, d, r = 0.05) => { const g = new T.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3(), k = (a, b) => Math.max(-a / 2 + r, Math.min(a / 2 - r, b)); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(k(w, v.x), k(h, v.y), k(d, v.z)); v.sub(c); if (v.lengthSq() > 1e-9) { v.normalize(); n.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); } } return g; };
const dec = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
// aM aqui: 0 peça comum, 0.5 lataria (recebe a cor da instância), 1 vidro, 2 farol, 3 lanterna
const PARTE = { fundo: [0x0b0b0c, 0], brilho: [0x08090a, 0], plastico: [0x16171a, 0], prata: [0xb4b7bb, 0], refletor: [0x7a0b08, 3], pneu: [0x121212, 0], disco: [0x77797c, 0], grade: [0x0a0b0c, 0], vidro: [0x0b1013, 1], pintura: [0xffffff, 0.5], drl: [0xdfe6ea, 2], farol: [0xc8d0d4, 2], lanterna: [0x6a0a08, 3] };
function carro(D) {
  const g = new Geo(), parte = (p, dx = 0, dy = 0, dz = 0, vira = 1) => {
    const [c, m] = PARTE[p.m] || PARTE.plastico, v = dec(p.p, Int16Array), n = dec(p.n, Int8Array), i = dec(p.i, Uint16Array), b = new T.BufferGeometry(), P = new Float32Array(v.length), N = new Float32Array(v.length);
    for (let k = 0; k < v.length; k++) { const s = k % 3 === 1 ? 1 : vira; P[k] = v[k] * 1e-4 * s; N[k] = n[k] / 127 * s; }
    b.setAttribute('position', new T.BufferAttribute(P, 3)); b.setAttribute('normal', new T.BufferAttribute(N, 3)); b.setIndex(new T.BufferAttribute(i, 1)); g.junta(b, dx, dy, dz, { c, m });
  };
  D.corpo.forEach(p => parte(p));
  for (let k = 0; k < 4; k++) for (const p of D.roda) parte(p, D.eixos[k < 2 ? 0 : 1], D.r, (k % 2 ? 1 : -1) * D.bitola, k % 2 ? 1 : -1);
  return g.fim();
}
// de longe um carro é isto: 100 triângulos em vez de 11 mil
function carroLonge(alto, longo) {
  const g = new Geo(), B = { c: 0xffffff, m: 0, inst: 1 }, V = { c: 0x0b1013, m: 1 }, pt = { c: 0x141516 }, L = 2.15, W = 0.88, a = 0.92, h = alto, [x0, x1, x2, x3] = longo ? [-2.1, -1.95, 0.75, 1.45] : [-1.75, -1.05, 0.35, 1.1];
  g.caixa(2 * L, 0.6, 2 * W, 0, 0.34, 0, B); g.caixa(2 * L - 0.1, 0.2, 2 * W - 0.1, 0, 0.18, 0, pt);
  const p = (x, y, z) => [x, y, z], z = W - 0.06, w = W - 0.2;
  g.quad(p(x3, a, z), p(x3, a, -z), p(x2, h, -w), p(x2, h, w), V); g.quad(p(x0, a, -z), p(x0, a, z), p(x1, h, w), p(x1, h, -w), V); g.quad(p(x0, a, z), p(x3, a, z), p(x2, h, w), p(x1, h, w), V); g.quad(p(x3, a, -z), p(x0, a, -z), p(x1, h, -w), p(x2, h, -w), V); g.quad(p(x1, h, w), p(x2, h, w), p(x2, h, -w), p(x1, h, -w), B);
  for (const s of [-1, 1]) { for (const x of [-1.35, 1.35]) g.caixa(0.62, 0.62, 0.2, x, 0, s * (W - 0.08), pt); g.caixa(0.05, 0.14, 0.42, L, 0.62, s * 0.6, { c: 0xdfe6ea, m: 2 }); g.caixa(0.05, 0.16, 0.36, -L, 0.66, s * 0.62, { c: 0x6a0a08, m: 3 }); }
  return g.fim();
}
let pint;
const lataria = () => pint ??= gancho(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }), 'lataria', sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aM;varying float vM;').replace('#include <color_vertex>', `vM=aM;vColor=color;
#ifdef USE_INSTANCING_COLOR
 if(abs(aM-.5)<.1)vColor*=instanceColor;
#endif`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vM;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=abs(vM-1.)<.2?.04:abs(vM-.5)<.1?.34:.6;')
    .replace('#include <emissivemap_fragment>', 'if(vM>1.6)totalEmissiveRadiance+=(vM>2.5?vec3(.9,.03,.01):vec3(1.,.9,.7)*4.)*(uNoite+.02);\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.70,.40)*uNoite*.09;');
});
function caminhao() {
  const g = new Geo(), p = (w, h, d, x, y, z, c, m = 0, r = 0.04) => g.junta(alma(w, h, d, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), x, y, z, { c, m }), B = 0x9c331b, pt = 0x17181a, al = 0x9a9da1, cl = 0xe4e2db;
  p(1.75, 1.05, 2.36, 3.36, 1.45, 0, B, 0, 0.14); { const h = alma(1.6, 1.22, 2.28, 0.16), q = h.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i) + 0.61; if (q.getX(i) > 0) q.setX(i, q.getX(i) - y * 0.17); } h.computeVertexNormals(); g.junta(h, 3.38, 2.36, 0, { c: B }); }
  p(0.1, 0.36, 2.42, 4.24, 0.7, 0, pt); p(0.08, 0.6, 1.7, 4.21, 1.42, 0, pt); for (let q = 0; q < 4; q++) p(0.03, 0.035, 1.6, 4.26, 1.22 + q * 0.13, 0, al); p(1.2, 0.35, 1.9, 3.2, 3.08, 0, B, 0, 0.14);
  g.quad([4.235, 1.98, 1], [4.235, 1.98, -1], [4.05, 2.82, -0.96], [4.05, 2.82, 0.96], { c: 0x0b1013, m: 1 }); for (const s of [-1, 1]) { const a = [2.85, 1.98, s * 1.175], b = [4, 1.98, s * 1.175], c = [3.86, 2.76, s * 1.15], d = [2.85, 2.76, s * 1.15]; s > 0 ? g.quad(a, b, c, d, { c: 0x0b1013, m: 1 }) : g.quad(b, a, d, c, { c: 0x0b1013, m: 1 }); p(0.14, 0.42, 0.1, 3.98, 2.3, s * 1.4, pt); p(0.1, 0.17, 0.4, 4.24, 1.08, s * 0.92, 0xe8ecee, 2); p(0.06, 0.32, 0.26, -4.36, 0.82, s * 0.95, 0x6a0a08, 3); p(7.6, 0.2, 0.16, -0.35, 0.92, s * 0.44, pt); p(1, 0.45, 0.42, 1, 0.72, s * 0.98, s > 0 ? al : pt, 0, 0.1); }
  p(6.35, 2.5, 2.46, -1.14, 2.34, 0, cl, 0, 0.05); p(6.4, 0.14, 2.5, -1.14, 1.1, 0, al); for (const s of [-1, 1]) { p(6.37, 0.5, 0.02, -1.14, 1.75, s * 1.232, B); for (let q = 0; q < 13; q++) p(0.05, 2.35, 0.02, -4.1 + q * 0.49, 2.34, s * 1.236, 0xcfccc4); }
  for (const [x, d] of [[2.95, 0], [-1.7, 1], [-2.85, 1]]) for (const s of [-1, 1]) { g.junta(new T.CylinderGeometry(0.5, 0.5, d ? 0.56 : 0.3, 20).rotateX(Math.PI / 2), x, 0.5, s * (d ? 0.9 : 1.02), { c: 0x121212 }); g.junta(new T.CylinderGeometry(0.27, 0.27, 0.02, 14).rotateX(Math.PI / 2), x, 0.5, s * 1.18, { c: 0x8a8d90 }); }
  return g.fim();
}
function navio() { // cargueiro de 118 m, proa em +x; casco lofteado por seções
  const g = new Geo(), n = 26, L = 118, casco = 0x1d2a33, fundo = 0x6d2418, sec = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = -L / 2 + L * t, b = 9.2 * Math.min(1, 0.72 + t * 3) * (1 - Math.max(0, (t - 0.72) / 0.28) ** 2.1), dk = 6.4 + 2.6 * Math.max(0, (t - 0.8) / 0.2) ** 1.6, a = x + Math.max(0, t - 0.8) * 26; sec.push([[x, -4, b * 0.72 * (t > 0.97 ? 0.4 : 1)], [x, 0.4, b * 0.94], [a, dk, Math.max(b, 0.25)]]); }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const v = (q, e) => [q[e][0], q[e][1], q[e][2] * s], [a, b, c, d] = [v(sec[i], k), v(sec[i + 1], k), v(sec[i + 1], k + 1), v(sec[i], k + 1)], o = { c: k ? casco : fundo, m: M.liso }; s > 0 ? g.quad(a, b, c, d, o) : g.quad(b, a, d, c, o); }
  for (let i = 0; i < n; i++) { const a = sec[i][2], b = sec[i + 1][2]; g.quad([a[0], a[1] - 0.8, a[2]], [b[0], b[1] - 0.8, b[2]], [b[0], b[1] - 0.8, -b[2]], [a[0], a[1] - 0.8, -a[2]], { c: 0x5a3a30, m: M.liso }); }
  { const q = sec[0]; g.quad([q[0][0], -4, -q[0][2]], [q[0][0], -4, q[0][2]], [q[2][0], q[2][1], q[2][2]], [q[2][0], q[2][1], -q[2][2]], { c: casco }); }
  const br = { c: 0xdedbd0, m: M.liso }; g.caixa(13, 11, 15, -46, 5.4, 0, { c: 0xdedbd0, m: M.janelas, topo: br }); g.caixa(9, 3.2, 18, -45, 16.4, 0, { c: 0xdedbd0, m: M.vidro, topo: br }); g.caixa(4, 6, 5, -50, 16.4, 0, { c: 0x9c331b }); g.cil(0.2, 9, -43, 19.6, 0, br, 0.1, 6); g.cil(0.25, 9, 54, 8, 0, br, 0.1, 6);
  for (const s of [-1, 1]) g.caixa(7, 1.6, 2, -45, 11, s * 8.6, { c: 0xc4561f });
  return g.fim();
}
const O = new T.Object3D(), poe = (m, i, x, y, z, g, s = 1) => { O.position.set(x, y, z); O.rotation.set(0, g, 0); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };

export class Veiculos {
  constructor(cena, modelos, cidade, q) {
    this.cidade = cidade; const r = this.r = dado(9), PT = [0xb9bdc0, 0xe4e4e0, 0x101114, 0x7d1013, 0x173a6e, 0x4b5055, 0x3a4a3c, 0x8a8478];
    this.tipos = modelos.map(D => { const m = copias(carro(D), [], lataria(), 90); m.setColorAt(0, new T.Color()); m.frustumCulled = false; cena.add(m); return m; });
    this.cam = copias(caminhao(), [], lataria(), 60); this.cam.frustumCulled = false; cena.add(this.cam);
    this.farol = luzes([], [1, 0.86, 0.6], 0.4, 200); cena.add(this.farol);
    this.nv = copias(navio(), [], pecas(), 4); this.nv.frustumCulled = false; this.cg = copias(cidade.contGeo, [], pecas(), 1200); this.cg.frustumCulled = false; for (let i = 0; i < 1200; i++) this.cg.setColorAt(i, new T.Color(CORES_CONT[Math.floor(r() * 9)])); cena.add(this.nv, this.cg);
    this.longe = [[1.42], [1.68, 1], [1.72], [1.95, 1]].map(([a, l]) => { const m = copias(carroLonge(a, l), [], lataria(), 260); m.frustumCulled = false; m.castShadow = false; m.setColorAt(0, new T.Color()); cena.add(m); return m; });
    this.cores = PT.map(c => new T.Color(c)); this.parados = cidade.estacionados.map(e => [...e, this.cores[Math.floor(r() * 8)]]); // junto à calçada
    // o do jogador, um de cada modelo, só o dele visível
    this.meu = this.tipos.map(t => { const o = copias(t.geometry, [[0, 0, 0, 0, 0x8d2a18]], lataria()); o.frustumCulled = false; o.visible = false; cena.add(o); return o; });
    this.vagas = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) for (let z = -3; z <= 3; z++) this.vagas.push([-31 + x * 12.8 + (x > 4 ? -0.2 : 0), 5.7 + y * 2.6, z * 2.5]);
  }
  meuCarro(c, tipo) { this.meu.forEach((o, i) => { o.visible = !!c && i === tipo; if (o.visible) { poe(o, 0, c.x, 0.02, c.z, c.g); o.instanceMatrix.needsUpdate = true; } }); }
  atualiza(jogo, t, dt, foco, alcance, meu, cam) {
    const n = this.tipos.map(() => 0), nl = [0, 0, 0, 0], F = cam.position; let c = 0, f = 0;
    const carro = (k, x, z, g, cor) => { const d = Math.hypot(x - F.x, F.y, z - F.z), [m, i] = d < 62 && n[k] < 90 ? [this.tipos[k], n[k]++] : nl[k] < 260 ? [this.longe[k], nl[k]++] : []; if (m) { poe(m, i, x, 0.02, z, g); m.setColorAt(i, cor); } };
    for (const [x, , z, g, k, cor] of this.parados) if (Math.hypot(x - foco.x, z - foco.z) < alcance) carro(k, x, z, g, cor);
    for (const v of jogo.malha.vs) {
      const [x, z, g] = jogo.malha.pose(v); v.g = v.g === undefined ? g : v.g + Math.atan2(Math.sin(g - v.g), Math.cos(g - v.g)) * Math.min(1, dt * 9);
      v.px = x; v.pz = z; if (z < MZ - 144 || Math.hypot(x - foco.x, z - foco.z) > alcance) continue;
      if (v.dono) { if (c < 60) poe(this.cam, c++, x, 0.02, z, v.g); } else { v.tipo ??= Math.floor(this.r() * this.tipos.length); v.cor ??= this.cores[Math.floor(this.r() * 8)]; carro(v.tipo, x, z, v.g, v.cor); }
      if (!v.parado && f < 200) { const d = v.dono ? 13 : 9.5; O.position.set(x + Math.cos(v.g) * d, 0.17, z - Math.sin(v.g) * d); O.rotation.set(0, v.g, 0); O.scale.set(8.5, 1, 3.4); O.updateMatrix(); this.farol.setMatrixAt(f++, O.matrix); }
    }
    if (meu) { O.position.set(meu.x + Math.cos(meu.g) * 9.5, 0.17, meu.z - Math.sin(meu.g) * 9.5); O.rotation.set(0, meu.g, 0); O.scale.set(8.5, 1, 3.4); O.updateMatrix(); this.farol.setMatrixAt(f++, O.matrix); }
    for (const [l, q] of [[this.tipos, n], [this.longe, nl]]) l.forEach((m, i) => { m.count = q[i]; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }); this.cam.count = c; this.cam.instanceMatrix.needsUpdate = true; this.farol.count = f; this.farol.instanceMatrix.needsUpdate = true;
    this.navios(jogo, t);
  }
  navios(jogo, t) {
    let k = 0, q = 0;
    const barco = (x, z, g, carga) => { const y = NIVEL + 0.4 + Math.sin(t * 0.7 + x) * 0.09 - carga * 0.7; poe(this.nv, k++, x, y, z, g); const s = Math.sin(g), c = Math.cos(g), n = Math.round(carga * this.vagas.length); for (let i = 0; i < n && q < 1200; i++) { const [a, b, d] = this.vagas[i]; poe(this.cg, q++, x + a * c + d * s, y + b, z - a * s + d * c, g); } };
    for (const n of jogo.e.navios) {
      const bx = BERCOS[n.berco] + 4; let u = 0; // u: 0 atracado, 1 sumiu no horizonte
      if (n.fase === 'ida') u = Math.min(1, (n.T - n.t) / 55); else if (n.fase === 'volta') u = Math.min(1, n.t / 55);
      if (u >= 1) continue;
      const e = u * u * (3 - 2 * u) * (0.4 + 0.6 * u), sai = Math.min(1, u * 3.2), dz = 42 * sai * sai * (3 - 2 * sai);
      barco(bx - e * 1500, 11.5 + dz + e * 1150, n.fase === 'volta' ? 0.65 * Math.min(1, u * 4) : Math.PI + 0.65 * Math.min(1, u * 4), // sai para sudoeste, longe das ilhas
        (n.carga || 0) / 480);
    }
    barco(((t * 3.2) % 3200) - 1600, 1050, 0, 0.8); // cargueiro de passagem
    this.nv.count = k; this.cg.count = q; this.nv.instanceMatrix.needsUpdate = this.cg.instanceMatrix.needsUpdate = true;
    this.cidade.guindastes.forEach((x, i) => { const n = jogo.e.navios.find(n => n.berco === Math.floor(i / 2)), on = n?.fase === 'carga'; poe(this.cidade.carrinhos, i, x, 27, on ? 4 + Math.sin(t * 0.35 + i) * 11 : -6, 0); }); this.cidade.carrinhos.instanceMatrix.needsUpdate = true;
  }
}
