// Todo ramo se monta, com e sem estoque, e só usa peças que existem na folha escaneada
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Geo } from '../js/geo.js';
import { Estoque } from '../js/loja.js';
import { mobilia } from '../js/interior.js';
import { OBRAS } from '../js/negocios.js';

test('interior de cada ramo', () => {
  const D = JSON.parse(readFileSync(new URL('../data/loja.json', import.meta.url))), f = readFileSync(new URL('../data/loja.bin', import.meta.url)), bin = f.buffer.slice(f.byteOffset, f.byteOffset + f.length), m = {};
  for (const n in D) { const d = D[n]; m[n] = { p: new Float32Array(bin, ...d.p), n: new Int8Array(bin, ...d.n), u: new Uint16Array(bin, ...d.u), i: new Uint16Array(bin, ...d.i), t: d.t }; }
  for (const tipo in OBRAS) for (const cheio of [true, false]) {
    const g = new Geo(), e = new Estoque({ m }), t = Date.now(), q = mobilia(g, e, tipo, cheio, 0x335577), tri = l => (l.i.length + g.i.length) / 3;
    for (const [l, max] of [[e.perto, 280000], [e.longe, 90000]]) { assert.ok(l.p.every(Number.isFinite) && g.p.a.every(Number.isFinite), tipo); assert.ok(l.i.every(i => i < l.p.length / 3), tipo); assert.ok(tri(l) < max, `${tipo}: ${tri(l)} triângulos`); assert.equal(l.u.length / 2, l.p.length / 3); assert.equal(l.c.length, l.p.length); }
    if (process.env.VER) console.log(tipo, cheio, 'perto', tri(e.perto), 'longe', tri(e.longe), Date.now() - t, 'ms', q.objetos.length);
  }
});
