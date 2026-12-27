// What all vehicles share. The real cars have more tests of their own. Run: node --test tests/vehicles.test.js

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELS, MODEL_IDS } from '../src/life/carshapes.js';
import { DISTANCES, dot, look } from './carlook.js';

const place = (at) => Array.from(at, (v) => v.toFixed(2)).join(' ');

// Paint is dusty up to 66 cm. Its second number has to be the height for that, or the left side of a car is dusty and the right side is not.
test('road dust lies low down on every vehicle, on both sides alike', () => {
  const dust = (y) => Math.min(1, Math.max(0, (0.66 - y) / 0.46));
  for (const id of MODEL_IDS) {
    for (const lod of [0, 1, 2]) {
      const paint = look(id, lod).points.filter((p) => p.what === 'body' || p.what === 'paint'), wrong = paint.filter((p) => Math.abs(dust(p.at[1]) - dust(p.uv[1])) > 0.05);
      assert.ok(paint.length > 0, id);
      assert.deepEqual([...new Set(wrong.map((p) => place(p.at)))], [], `${id}, ${DISTANCES[lod]}`);
    }
  }
});

// A tyre is closed: it has a wall on both sides and a tread, and all of them look away from the middle of the wheel. Otherwise one looks through it. Far away a
// wheel is a flat disc, and the tyres of motorbikes are rings.
test('one does not look through the tyres of cars, buses and lorries', () => {
  for (const id of MODEL_IDS.filter((v) => !MODELS[v].leans)) {
    for (const lod of [0, 1]) {
      const inwards = new Set(), wheels = new Map();
      for (const { what, n, corners } of look(id, lod).triangles) {
        const { pivot } = corners[0], long = Math.hypot(...n), key = place(pivot);
        if (what !== 'tyre' || long < 1e-9) continue;
        if (dot(n, [0, 1, 2].map((k) => (corners[0].at[k] + corners[1].at[k] + corners[2].at[k]) / 3 - pivot[k])) < 0) inwards.add(place(corners[0].at));
        if (!wheels.has(key)) wheels.set(key, new Set());
        wheels.get(key).add(['left wall', 'tread', 'right wall'][1 + Math.round(n[2] / long)]);
      }
      assert.deepEqual([...inwards], [], `${id}, ${DISTANCES[lod]}`);
      assert.ok(wheels.size >= 4, `${id}: ${wheels.size} wheels`);
      for (const [key, parts] of wheels) assert.equal(parts.size, 3, `${id}, ${DISTANCES[lod]}: the tyre at ${key} has only ${[...parts].join(' and ')}`);
    }
  }
});
