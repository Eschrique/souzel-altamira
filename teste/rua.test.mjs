import test from 'node:test';
import assert from 'node:assert/strict';
import { grade, caminho, Rua } from '../js/rua.js';
import { PerspectiveCamera, Vector3 } from '../js/vendor/three.module.min.js';

test('freguês contorna a prateleira e sai pela porta', () => {
  const sol = [[-6, 6, 4, 5], [-14.9, -2.5, 11.3, 11.7], [2.5, 14.9, 11.3, 11.7]], g = grade(sol), v = caminho(g, [0, 14.2], [0, 1]);
  assert.ok(v.length >= 2); const f = v.at(-1); assert.ok(Math.hypot(f[0], f[1] - 1) < 0.6);
  let a = [0, 14.2]; for (const b of v) { for (let i = 0; i <= 20; i++) { const x = a[0] + (b[0] - a[0]) * i / 20, z = a[1] + (b[1] - a[1]) * i / 20; assert.ok(!sol.some(([p, q, r, s]) => x > p && x < q && z > r && z < s), `atravessou em ${x},${z}`); } a = b; }
});
test('destino cercado: para no ponto livre mais perto, sem travar', () => {
  const v = caminho(grade([[-3, 3, 0, 3]]), [0, 14.2], [0, 1.5]); assert.ok(v.length && v.at(-1)[1] > 3);
});
test('câmera: olha para o personagem em qualquer ângulo', () => {
  for (const g of [-2, 0, 1.3, 3]) {
    const eu = { p: { x: 40, z: -250 }, cam: { g, i: 0.2, d: 4 }, sx: 40, sz: -250, y: 0, nado: 0, fundo: 0, amp: 0, fase: 0, dc: 4, solidos: () => [] }, cam = new PerspectiveCamera(60, 1.6, 0.1, 1000);
    Rua.prototype.camera.call(eu, cam, 1, true); const v = new Vector3(40, 1, -250).project(cam); assert.ok(Math.abs(v.x) < 0.6 && Math.abs(v.y) < 0.9 && v.z < 1, `${g}: ${v.x} ${v.y} ${v.z}`);
  }
});
