import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { geraSW } from '../gera-sw.mjs';

test('sw.js corresponde aos arquivos do jogo (senão rode npm run sw)', () => {
  assert.equal(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), geraSW());
});
