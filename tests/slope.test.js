// A long house on a slope: each of its walls goes as deep as the ground beside it needs, and not as deep as the lowest corner. At KL Sentral such a wall hung through the ceiling of
// the tunnel below the hill. Run: node --test tests/slope.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { STYLE } from '../shared/kinds.js';
import { buildBuildings } from '../src/world/buildings.js';

const X = 3000, Z = -2000; // where the tile begins
const house = { style: STYLE.office, pitched: false, h: 12, min: 0, rings: [Float32Array.of(100, 100, 300, 100, 300, 130, 100, 130)] };
const built = (at) => buildBuildings({ tx: 3, tz: -2, ox: X, oz: Z, buildings: [house], roads: [], areas: [], rivers: [], columns: [] }, { at: (x, z) => at(x - X, z - Z) }, 2, []);
// The lowest points of its walls: [x, y, z]
const feet = ({ pos }) => {
  const low = new Map();
  for (let i = 0; i < pos.length; i += 3) {
    const key = `${pos[i].toFixed(1)},${pos[i + 2].toFixed(1)}`, was = low.get(key);
    if (!was || pos[i + 1] < was[1]) low.set(key, [pos[i], pos[i + 1], pos[i + 2]]);
  }
  return [...low.values()];
};

test('on a steep slope no wall hangs far below the ground, and none ends above it', () => {
  const hill = (x) => 20 - x * 0.05, mesh = built(hill); // it falls 10 m along the long side
  const low = feet(mesh).filter(([x]) => x > 299);
  assert.ok(low.length >= 2);
  for (const [x, y, z] of low) assert.ok(Math.abs(y - (hill(x) - 0.5)) < 0.01, `${x}, ${z}: ${y.toFixed(2)}, the ground at ${hill(x).toFixed(2)}`);
  // The wall at the upper end stands half a metre in the ground, the long ones go from there to the lower end.
  const { pos } = mesh, end = [];
  for (let i = 0; i < pos.length; i += 12) { // four corners of a wall
    const xs = [0, 3, 6, 9].map((k) => pos[i + k]);
    if (xs.every((x) => Math.abs(x - 100) < 0.01)) end.push(Math.min(...[1, 4, 7, 10].map((k) => pos[i + k])));
  }
  assert.ok(end.length, 'there is a wall at the upper end');
  for (const y of end) assert.ok(Math.abs(y - (hill(100) - 0.5)) < 0.01, `it goes down to ${y.toFixed(2)}, the ground is at ${hill(100).toFixed(2)}`);
});

test('on nearly level ground all walls of a house begin at the same height, as before', () => {
  const land = (x) => 5 - x * 0.01, at = feet(built(land)), low = Math.min(...at.map((p) => p[1]));
  assert.ok(Math.abs(low - (land(300) - 0.5)) < 0.01);
  for (const [, y] of at) assert.ok(Math.abs(y - low) < 0.01 || y > 5);
});
