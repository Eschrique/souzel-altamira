// O fundo do mar perto de quem mergulha: algas, corais, pedras e cardumes. Só existe enquanto a câmera está embaixo d'água
import * as T from './vendor/three.module.min.js';
import { gancho, U } from './ceu.js';
import { NIVEL, altura, terra, fbm } from './mapa.js';

const H = (x, y, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); }, TAU = Math.PI * 2, CEL = 1.6, RAIO = 34;
// junta as formas numa só; pontos iguais viram um, para a luz ficar lisa
const junta = l => { const P = [], N = [], C = [], I = []; for (const [g, cor, mexe = (x => x)] of l) { const p = g.attributes.position, onde = new Map(), id = []; for (let i = 0; i < p.count; i++) { const v = mexe([p.getX(i), p.getY(i), p.getZ(i)]), k = v.map(q => q.toFixed(4)).join(); if (!onde.has(k)) { onde.set(k, P.length / 3); P.push(...v); C.push(...(typeof cor === 'function' ? cor(v) : cor)); } id.push(onde.get(k)); } I.push(...(g.index ? Array.from(g.index.array, i => id[i]) : id)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
const topo = (a, b, h) => v => a.map((q, i) => q + (b[i] - q) * Math.min(1, Math.max(0, v[1] / h)));

// fitas que nascem do mesmo pé
function alga(n, alt, larg, a, b) { return junta(Array.from({ length: n }, (_, k) => { const g = new T.PlaneGeometry(larg, 1, 1, 7), an = k * 2.4, h = alt * (0.6 + 0.4 * H(k, 1, 1)), r = 0.1 + 0.05 * k / n; return [g, topo(a, b, alt), ([x, y, z]) => { const t = y + 0.5, w = x * (1 - t ** 3 * 0.85), c = Math.cos(an), s = Math.sin(an), f = t * t * 0.3 * alt + Math.sin(t * 9 + k) * 0.02; return [c * (r + f) - s * w, t * h, s * (r + f) + c * w]; }]; })); }
// galhos que se dividem
function ramo(a, b) { const l = []; const cresce = (o, d, e, r, n) => { const f = o.clone().addScaledVector(d, e), g = new T.CylinderGeometry(r * 0.72, r, e, 6, 1), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d); g.translate(0, e / 2, 0).applyQuaternion(q).translate(o.x, o.y, o.z); l.push([g, topo(a, b, 0.75)]); if (n) for (let i = 0; i < 3; i++) { const an = i * 2.1 + n * 1.3 + l.length, k = new T.Vector3(Math.cos(an), 0, Math.sin(an)).multiplyScalar(0.62); cresce(f, d.clone().add(k).normalize(), e * 0.78, r * 0.72, n - 1); } else { const s = new T.IcosahedronGeometry(r * 0.85, 1); s.translate(f.x, f.y, f.z); l.push([s, b]); } }; for (let i = 0; i < 4; i++) { const an = i * 1.6; cresce(new T.Vector3(Math.cos(an) * 0.05, 0, Math.sin(an) * 0.05), new T.Vector3(Math.cos(an) * 0.5, 1, Math.sin(an) * 0.5).normalize(), 0.24, 0.045, 2); } return junta(l); }
const bolota = (det, f, cor) => junta([[new T.IcosahedronGeometry(1, det), cor, v => { const l = f(v); return v.map(q => q * l); }]]);
const cerebro = (a, b) => bolota(9, ([x, y, z]) => { const s = Math.sin(x * 15 + Math.sin(z * 9) * 2.2 + Math.sin(y * 7) * 2); return 0.5 * (1 + 0.035 * s) * (y < 0 ? 0.9 : 1); }, v => { const [x, y, z] = v.map(q => q * 2), s = 0.5 + 0.5 * Math.sin(x * 15 + Math.sin(z * 9) * 2.2 + Math.sin(y * 7) * 2); return a.map((q, i) => q + (b[i] - q) * s); });
const pedra = k => { const g = bolota(4, ([x, y, z]) => 0.55 + 0.5 * fbm(x * 1.4 + k * 9 + z, y * 1.5 + z * 1.2 + 20) + 0.08 * fbm(x * 7 + z * 5, y * 7 - z * 4 + 9), v => { const q = 0.10 + 0.13 * fbm(v[0] * 6 + k, v[2] * 6 + v[1] * 3), m = Math.max(0, v[1]) * 0.1; return [q + 0.02, q + 0.01 + m, q - 0.02]; }); return g; };
const tubos = (a, b) => junta(Array.from({ length: 6 }, (_, k) => { const h = 0.35 + 0.5 * H(k, 3, 2), g = new T.CylinderGeometry(0.1, 0.06, h, 10, 3, true), an = k * 1.9, r = k ? 0.17 : 0; g.translate(Math.cos(an) * r, h / 2, Math.sin(an) * r); return [g, topo(a, b, 0.8), ([x, y, z]) => [x * (1 + y * 0.25), y, z * (1 + y * 0.25)]]; }));
const leque = (a, b) => junta(Array.from({ length: 11 }, (_, k) => { const an = (k / 10 - 0.5) * 2.1, L = 0.75 - Math.abs(an) * 0.13, g = new T.CylinderGeometry(0.006, 0.014, L, 5, 5); return [g, topo(a, b, 0.7), ([x, y, z]) => { const t = (y + L / 2); return [Math.sin(an * (0.55 + 0.45 * t / L)) * t + x, Math.cos(an) * t, z]; }]; }).concat(Array.from({ length: 6 }, (_, k) => [new T.TorusGeometry(0.2 + k * 0.09, 0.006, 4, 22, 2.1), topo(a, b, 0.7), ([x, y, z]) => { const c = Math.cos(0.52), s = Math.sin(0.52); return [x * c - y * s, x * s + y * c, z]; }])));
// peixe virado para +x, de 1 m: corpo de seção oval, cauda e barbatanas
function peixe(alto, listra) { const S = [[-0.5, 0.05], [-0.38, 0.1], [-0.2, 0.28], [0.02, 0.42], [0.22, 0.4], [0.38, 0.27], [0.47, 0.13], [0.5, 0.02]], N = 10, P = [], I = []; S.forEach(([x, r], i) => { for (let j = 0; j < N; j++) { const a = j / N * TAU; P.push(x, Math.sin(a) * r * alto, Math.cos(a) * r * 0.34); if (i) { const p = (i - 1) * N + j, q = (i - 1) * N + (j + 1) % N; I.push(p, p + N, q, q, p + N, q + N); } } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const cor = ([x, y]) => { const l = listra && Math.sin(x * 21) > 0.35 ? 0.12 : 1, q = (y > 0 ? 0.62 : 1) * l; return [q, q, q]; }, lam = p => { const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return f; };
  return junta([[g, cor], [lam([-0.44, 0, 0, -0.78, 0.27 * alto, 0, -0.64, 0, 0, -0.44, 0, 0, -0.64, 0, 0, -0.78, -0.27 * alto, 0, 0.16, 0.37 * alto, 0, -0.1, 0.62 * alto, 0, -0.3, 0.17 * alto, 0, 0.0, -0.38 * alto, 0, -0.16, -0.55 * alto, 0, -0.26, -0.2 * alto, 0, 0.2, 0, 0.12, 0.0, -0.1, 0.24, 0.06, -0.14, 0.13]), [0.8, 0.8, 0.8]], [new T.SphereGeometry(0.022, 6, 5).translate(0.38, 0.07 * alto, 0.085), [0.01, 0.01, 0.01]], [new T.SphereGeometry(0.022, 6, 5).translate(0.38, 0.07 * alto, -0.085), [0.01, 0.01, 0.01]]]); }

const balanca = (chave, conta, o) => gancho(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide, ...o }), chave, sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${conta}`); });
// [forma, máximo, balança?]
const ESPECIES = () => [
  [alga(9, 0.55, 0.035, [0.03, 0.07, 0.02], [0.16, 0.30, 0.06]), 900, 1], [alga(6, 2.4, 0.13, [0.05, 0.06, 0.015], [0.30, 0.25, 0.05]), 260, 1],
  [ramo([0.45, 0.16, 0.10], [0.95, 0.62, 0.42]), 90], [ramo([0.25, 0.10, 0.38], [0.72, 0.52, 0.95]), 70], [cerebro([0.16, 0.22, 0.07], [0.62, 0.60, 0.22]), 50], [tubos([0.55, 0.25, 0.03], [0.95, 0.65, 0.12]), 60], [leque([0.40, 0.04, 0.16], [0.85, 0.16, 0.38]), 70, 1], [pedra(1), 110], [pedra(2), 110],
];

export class Fundo {
  constructor(cena, q) {
    this.g = new T.Group(); this.g.visible = false; cena.add(this.g); this.o = new T.Object3D(); this.cor = new T.Color(); this.cx = this.cz = 1e9;
    const mole = balanca('alga', 'float q=position.y*position.y*.06+position.y*.05;vec2 f=instanceMatrix[3].xz;transformed.x+=q*(sin(uT*1.1+f.x*.35+position.y*1.3)+.5*sin(uT*2.3+f.y));transformed.z+=q*sin(uT*.9+f.y*.4+position.y);'), duro = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide });
    const novo = (g, m, n) => { const o = new T.InstancedMesh(g, m, n); o.frustumCulled = false; o.receiveShadow = true; o.count = 0; this.g.add(o); return o; }, k = q.fino ? 1 : 0.5;
    this.esp = ESPECIES().map(([g, n, b]) => novo(g, b ? mole : duro, Math.ceil(n * k)));
    const nada = f => balanca('peixe' + f, 'transformed.z+=sin(uT*9.+instanceMatrix[3].x*3.+position.x*5.)*.07*smoothstep(.45,-.7,position.x);', { roughness: 0.35, metalness: 0.25 });
    this.px = [[peixe(0.55, 0), 0.2], [peixe(1, 1), 0.24], [peixe(0.72, 0), 0.42]].map(([g, t]) => ({ o: novo(g, nada(0), Math.ceil(130 * k)), t })); for (const { o } of this.px) for (let i = 0; i < o.instanceMatrix.count; i++) o.setColorAt(i, this.cor.set(0xffffff));
    // partículas que dão a sensação de profundidade: ficam numa caixa que acompanha a câmera
    const n = q.fino ? 900 : 300, p = new T.BufferGeometry(); p.setAttribute('position', new T.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, () => Math.random() * 16), 3));
    const m = new T.Points(p, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U }, vertexShader: 'uniform float uT;varying float vA;void main(){vec3 p=position+vec3(sin(uT*.3+position.z),uT*.07,cos(uT*.25+position.x))*.5;p=mod(p-cameraPosition,16.)-8.;vec4 q=viewMatrix*vec4(p+cameraPosition,1.);vA=smoothstep(8.,3.,length(p))*smoothstep(.4,1.2,length(p));gl_PointSize=clamp(13./-q.z,1.,5.);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying float vA;uniform vec3 uLuzSol;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.5,.7,.68)*(uLuzSol*.12+.03),vA*smoothstep(1.,.2,r)*.5);}' })); m.frustumCulled = false; m.renderOrder = 7; this.g.add(m);
  }
  // povoa o chão em volta: a mesma conta sempre dá o mesmo jardim no mesmo lugar
  planta(X, Z) {
    const n = this.esp.map(() => 0), O = this.o, a = Math.round(X / CEL), b = Math.round(Z / CEL), R = Math.ceil(RAIO / CEL); this.cx = X; this.cz = Z;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      if (i * i + j * j > R * R) continue; const u = a + i, v = b + j, h = k => H(u, v, k), x = (u + h(1)) * CEL, z = (v + h(2)) * CEL, t = terra(x, z); if (t > -14) continue;
      const mata = fbm(x * 0.045 + 5, z * 0.045), recife = fbm(x * 0.06 + 40, z * 0.06 + 9), s = h(3), poe = (k, e, y = 0) => { const o = this.esp[k]; if (n[k] >= o.instanceMatrix.count) return; O.position.set(x, altura(x, z) + y, z); O.rotation.set(0, h(4) * TAU, 0); O.scale.set(e * (0.85 + 0.3 * h(6)), e * (0.8 + 0.4 * h(7)), e * (0.85 + 0.3 * h(8))); O.updateMatrix(); o.setMatrixAt(n[k]++, O.matrix); };
      if (recife > 0.53) { if (s < 0.2) poe(7 + (h(9) * 2 | 0), 0.5 + h(5) * 1.1, -0.15); else if (s < 0.34) poe(2, 0.8 + h(5) * 0.9); else if (s < 0.45) poe(3, 0.7 + h(5) * 0.8); else if (s < 0.54) poe(4, 0.5 + h(5) * 1.1, 0.08); else if (s < 0.64) poe(5, 0.8 + h(5) * 0.7); else if (s < 0.76) poe(6, 0.9 + h(5)); else if (s < 0.95) poe(0, 0.8 + h(5) * 0.6); }
      else if (mata > 0.5) { if (s < 0.72) poe(0, 0.8 + h(5) * 0.9); else if (s < 0.9 && t < -22) poe(1, 0.7 + h(5) * 0.7); }
      else if (s < 0.05) poe(7 + (h(9) * 2 | 0), 0.25 + h(5) * 0.7, -0.08); else if (s < 0.13) poe(0, 0.6 + h(5) * 0.5);
    }
    this.esp.forEach((o, k) => { o.count = n[k]; o.instanceMatrix.needsUpdate = true; });
  }
  atualiza(sub, cam, t, eu) {
    this.g.visible = sub; if (!sub) return; const { x: X, z: Z } = cam.position, O = this.o; if (Math.hypot(X - this.cx, Z - this.cz) > 5) this.planta(X, Z);
    // um cardume por quadrado de 22 m, dando voltas; abre caminho para quem chega perto
    const n = this.px.map(() => 0), a = Math.round(X / 22), b = Math.round(Z / 22);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const u = a + i, v = b + j, h = k => H(u, v, k + 20), cx = (u + h(1) * 0.6) * 22, cz = (v + h(2) * 0.6) * 22; if (terra(cx, cz) > -26) continue; const e = h(3) * 3 | 0, { o, t: tam } = this.px[e], qt = 9 + h(4) * 12 | 0, R = 3 + h(5) * 4, sen = h(6) < 0.5 ? 1 : -1; this.cor.setHSL([0.09, 0.14, 0.56, 0.52, 0.02][h(7) * 5 | 0], 0.75, 0.6);
      for (let k = 0; k < qt && n[e] < o.instanceMatrix.count; k++) { const q = H(k, u, v), w = H(k, v, u + 3), f = sen * (t * (0.16 + 0.03 * h(8)) + q * 0.9) + h(9) * TAU, r = R + w * 1.8; let x = cx + Math.cos(f) * r, z = cz + Math.sin(f) * r; const chao = altura(x, z), d = Math.hypot(x - eu.x, z - eu.z), foge = Math.max(0, 2.4 - d); if (foge) { x += (x - eu.x) / (d || 1) * foge; z += (z - eu.z) / (d || 1) * foge; }
        O.position.set(x, Math.min(NIVEL - 0.7, chao + 0.9 + (NIVEL - chao - 1.8) * (0.15 + 0.5 * h(10)) + q * 0.9 + Math.sin(t * 0.7 + k) * 0.12), z); O.rotation.set(0, Math.atan2(-Math.cos(f) * sen, -Math.sin(f) * sen), 0); O.scale.setScalar(tam * (0.8 + 0.4 * w)); O.updateMatrix(); o.setMatrixAt(n[e], O.matrix); o.setColorAt(n[e]++, this.cor); }
    }
    this.px.forEach(({ o }, k) => { o.count = n[k]; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; });
  }
}
