// Os jet skis na tela: o do jogador e os que esperam nos píeres. A física está em mar.js
import * as T from './vendor/three.module.min.js';
import { copias, lataria } from './geo.js';
import { PIERES } from './mapa.js';
import { onda, larga } from './mar.js';

const O = new T.Object3D(); O.rotation.order = 'YZX';
export class Jets {
  constructor(cena, modelo) {
    const novo = (l, n) => { const m = copias(l, Array.from({ length: n }, (_, i) => [0, -50, 0, 0, [0xe9ecec, 0xd8432e, 0x1f9aa8, 0xf0b93a][i % 4]]), lataria()); m.frustumCulled = false; cena.add(m); return m; };
    this.meu = novo(modelo.lods[0], 1);
    // três por píer; o quarto lugar, na ponta, é o de quem sai pilotando
    this.vagas = PIERES.flatMap(p => { const c = Math.cos(p.g), s = -Math.sin(p.g), q = larga(p); return [[-5, 0], [-10, 0], [-3, -6.4]].map(([d, l]) => [q.x + c * d - s * l, q.z + s * d + c * l, p.g]); }); this.parados = novo(modelo.lods[1], this.vagas.length);
  }
  atualiza(J, t, cam) {
    const poe = (m, i, x, y, z, g, p, r) => { O.position.set(x, y, z); O.rotation.set(r, g, p); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
    this.meu.visible = !!J; if (J) { poe(this.meu, 0, J.x, J.y, J.z, J.g, J.p, J.r); this.meu.instanceMatrix.needsUpdate = true; }
    this.vagas.forEach(([x, z, g], i) => { if (Math.hypot(x - cam.position.x, z - cam.position.z) > 300) return; const c = Math.cos(g), s = -Math.sin(g), a = onda(x + c, z + s, t), b = onda(x - c, z - s, t); poe(this.parados, i, x, (a + b) / 2, z, g, Math.atan2(a - b, 2), 0.05 * Math.sin(t * 1.1 + i)); }); this.parados.instanceMatrix.needsUpdate = true;
  }
}
