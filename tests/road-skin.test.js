// The skin of the road vehicles (src/transit/road/skin.js): whatever is cut out of a body, its surface stays whole. What is cut out has a colour of its own, and together they are as large as the body was.
import test from 'node:test';
import assert from 'node:assert/strict';
import { K, Pen } from '../src/life/carshapes.js';
import { Skin, rect, round } from '../src/transit/road/skin.js';

const HALF = 1.275, PAINT = { hex: 0xffffff, kind: K.paint }, OTHER = { hex: 0x2040a0, kind: K.paint }, THIRD = { hex: 0x101010, kind: K.dark };
const body = (lod) => new Skin({
  ends: [-6, 6], side: [[0.3, HALF], [1, HALF], [2.6, HALF], [3, 1.2], [3.15, 1.05]], nose: [[0.3, 0.05], [0.9, 0], [3.15, 0.2]], tail: [[0.3, 0.02], [3.15, 0.08]],
  front: [[0, 0], [0.45, 0.016], [0.8, 0.06], [1.05, 0.125], [1.18, 0.185], [HALF, 0.36]], rear: [[0, 0], [0.75, 0.016], [1.08, 0.07], [HALF, 0.3]], crown: 0.05,
}, PAINT, lod);
const surface = (skin) => {
  const pen = new Pen();
  skin.draw(pen);
  const { pos, idx } = pen.b, at = (i, k) => pos[i * 3 + k];
  let sum = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = idx.slice(i, i + 3), u = [0, 1, 2].map((k) => at(b, k) - at(a, k)), v = [0, 1, 2].map((k) => at(c, k) - at(a, k));
    sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  }
  return sum;
};
// A square centimetre may be lost: that is a sliver nobody sees.
const SPECK = 1e-4;

// The edges of the body lie at y = 1 and 2.6 and x = 5.64: what is cut ends there, or a hair beside.
test('a cut that ends beside an edge of the body takes nothing away', () => {
  for (const lod of [0, 1, 2]) {
    const all = surface(body(lod));
    for (const hair of [0, 1e-6, -1e-6, 1e-5, -1e-5, 1.5e-5, -2.5e-5, 5e-5, -1e-4, 1e-3, -2e-3]) for (const soft of [0, 0.1]) for (const [where, ...r] of [
      ['left', -1, 1, 1.4, 2.6 + hair], ['left', -1, 1, 1 + hair, 2], ['right', -1, 1, 1 + hair, 2.6 - hair], ['right', -1, 5.64 + hair, 1.4, 2.6 + hair], ['sides', -5, 5.64 + hair, 1.4, 2], ['front', -0.45 + hair, 0.45 - hair, 1.4, 2],
      ['front', 0.3, 0.8 + hair, 1.2, 2.6 + hair], ['rear', 0.3, 0.75 + hair, 1.2, 2.6 + hair]]) {
      const skin = body(lod);
      skin.cut(where, rect(...r, soft), OTHER);
      const lost = all - surface(skin);
      assert.ok(Math.abs(lost) < SPECK, `form ${lod}: ${where} ${r.map((v) => +v.toFixed(6)).join(' ')}${soft ? ', round corners' : ''}: ${(lost * 1e4).toFixed(1)} cm² are missing`);
    }
  }
});

test('cuts that touch and overlap take nothing away', () => {
  for (const lod of [0, 1, 2]) {
    const all = surface(body(lod)), skin = body(lod);
    skin.cut('sides', rect(-5.2, 5.5, 1.2, 2.5, 0.1), THIRD);
    for (let x = -5; x < 5; x += 1.25) skin.cut('sides', rect(x, x + 1.25, 1.3, 2.4), x < 0 ? OTHER : PAINT);
    skin.cut('sides', round(-3, 0.5, 0.55, 14), THIRD).cut('sides', round(3, 0.5, 0.55, 14), OTHER);
    skin.cut('front', rect(-1.1, 1.1, 1.2, 2.7, 0.15), THIRD).cut('front', rect(-1, 1, 1.3, 2.6), OTHER).cut('rear', rect(-1, 0, 0.6, 1.6), OTHER).cut('rear', rect(0, 1, 0.6, 1.6), THIRD);
    const lost = all - surface(skin);
    assert.ok(Math.abs(lost) < SPECK, `form ${lod}: ${(lost * 1e4).toFixed(1)} cm² are missing`);
  }
});
