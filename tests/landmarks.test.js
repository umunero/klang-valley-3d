// The famous buildings: every one in the list has a model, the models are sound and not too heavy,
// and visitors are not brought to a place inside a building.

import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { LANDMARKS, replaced } from '../shared/landmarks.js';
import { Build } from '../src/world/build.js';

const HELPERS = ['index.js', 'models.js', 'worker.js'];
const files = readdirSync(new URL('../src/landmarks/', import.meta.url)).filter((f) => f.endsWith('.js') && !HELPERS.includes(f));
const models = (await Promise.all(files.map((f) => import(`../src/landmarks/${f}`)))).map((m) => m.default);

test('the list and the models belong together', () => {
  assert.deepEqual(models.map((m) => m.id).sort(), LANDMARKS.map((l) => l.id).sort());
});

test('models have sound numbers and are not too heavy', () => {
  const ground = () => 0;
  for (const m of models) {
    for (const detail of ['near', 'far']) {
      const solid = new Build(), glass = new Build();
      (m[detail] ?? m.near).call(m, solid, { ground, glass });
      const triangles = (solid.idx.length + glass.idx.length) / 3, what = `${m.id} ${detail}`;
      assert.ok(triangles > 10, `${what} is empty`);
      assert.ok(triangles < (detail === 'near' ? 60000 : 12000), `${what} has ${triangles} triangles`);
      for (const b of [solid, glass]) {
        const n = b.pos.length / 3;
        assert.ok(b.pos.every(Number.isFinite), `${what} has a wrong number`);
        assert.ok(b.idx.every((i) => i >= 0 && i < n), `${what} uses a corner that is not there`);
      }
    }
  }
});

test('good places to stand, and left out buildings', () => {
  for (const { name, x, z, stand, hide, r } of LANDMARKS) {
    if (stand) {
      const away = Math.hypot(stand[0] - x, stand[1] - z);
      assert.ok(away < r * 1.5 + 40, `${name} is ${Math.round(away)} m away`);
      for (const [hx, hz, hr] of hide ?? []) assert.ok(Math.hypot(stand[0] - hx, stand[1] - hz) > hr + 5, `the place for ${name} is inside a building`);
    }
    // A small building in the middle of a circle is left out, one far away is not. Corners count from the tile.
    for (const [hx, hz] of hide ?? []) {
      const box = (u, v) => [u - 3, v - 3, u + 3, v - 3, u + 3, v + 3, u - 3, v + 3];
      assert.equal(replaced(box(hx, hz), 0, 0), true);
      assert.equal(replaced(box(hx + 1000, hz - 2000), -1000, 2000), true);
      assert.equal(replaced(box(hx + 500, hz), 0, 0), false);
    }
  }
});
