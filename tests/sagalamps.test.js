// The lamps of the first Proton Saga: how large they are, as measured in three photos that were laid flat, what lies around them, and when the reversing lamps are lit.
// Run: node --test tests/sagalamps.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CarMotion } from '../src/life/carmotion.js';
import { movingShape } from '../src/life/carparts.js';
import { LAMP_TOP } from '../src/life/sagalamps.js';
import { close, first, lit, parts } from './carlook.js';

const PAINT = 20, HEAD = 21, AMBER = 25, TRIM = 30; // surfaces by their numbers in carshapes.js
const car = parts(movingShape({ id: 'saga' })), at = (y, z) => first(car, [4, y, z], [-1, 0, 0]), kind = (y, z) => at(y, z)?.piece.corners[0].kind;
// From where to where one meets a surface from in front, looked up every half millimetre
const reach = (wanted, from, to, place) => { const all = []; for (let v = from; v <= to; v += 0.0005) if (kind(...place(v)) === wanted) all.push(v); return [all[0], all.at(-1)]; };

test('the head lamps are as large as in the photos, with only a silver frame before the lamp at the corner', () => {
  const [low, high] = reach(HEAD, 0.57, 0.73, (y) => [y, 0.5]), [inner, outer] = reach(HEAD, 0.36, 0.655, (z) => [0.65, z]), corner = reach(HEAD, 0.655, 0.72, (z) => [0.65, z])[0];
  for (const [is, should, what] of [[low, 0.5915, 'lower edge'], [high, 0.7095, 'upper edge'], [inner, 0.3855, 'inner end'], [outer, 0.6475, 'outer end'], [corner, 0.663, 'the lamp at the corner']]) close(is, should, 0.003, what);
  assert.equal(kind(0.65, (outer + corner) / 2), TRIM, 'the silver frame');
});

test('the painted ledge below the head lamps does not come up before their glass', () => {
  for (let z = 0.4; z < 0.645; z += 0.01) assert.equal(kind(0.594, z), HEAD, `${z.toFixed(2)} m from the middle`);
});

test('the glass of the indicators in front is 154 by 52 mm, and the shader knows it', () => {
  const place = (y, z) => [4 - at(y, z).away, y, z], far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])); // measured along the glass, which leans
  const [low, high] = reach(AMBER, 0.41, 0.5, (y) => [y, 0.537]), [inner, outer] = reach(AMBER, 0.44, 0.64, (z) => [0.452, z]), height = far(place(low, 0.537), place(high, 0.537)), width = far(place(0.452, inner), place(0.452, outer));
  close(height, 0.052, 0.002, 'height');
  close(width, 0.154, 0.002, 'width');
  const [, wide, tall] = LAMP_TOP.match(/vec2\((0\.07\d*), (0\.02\d*)\), at_/).map(Number);
  close(tall * 2, height, 0.002, 'height in the shader');
  close(wide * 2, width, 0.002, 'width in the shader');
});

test('below them the paint slopes up into the light, and does not count as the edge of a gap', () => {
  for (const z of [0.48, 0.537, 0.59]) {
    const hit = at(0.4255, z);
    assert.equal(hit.piece.corners[0].kind, PAINT);
    assert.ok(lit(hit)[1] > 0.3, `it looks up: ${lit(hit)[1].toFixed(2)}`);
    assert.ok(hit.piece.corners.every((c) => c.uv[0] > 1), 'far from any gap');
  }
});

test('the reversing lamps are lit only while the car goes backwards', () => {
  const m = new CarMotion('saga'), run = (gas, seconds) => { m.gas = gas; for (let i = 0; i < seconds * 120; i++) m.step(1 / 120); };
  run(0, 0.1);
  assert.equal(m.state.back, 0, 'standing');
  run(-1, 0.5);
  assert.equal(m.state.back, 1, 'backwards');
  run(1, 2);
  assert.ok(m.speed > 0.1);
  assert.equal(m.state.back, 0, 'forwards again');
  assert.match(LAMP_TOP, /\* uBack/); // the white part of the lamps behind
});
