// The famous buildings: every one in the list has a model, the models are sound and not too heavy,
// and visitors are not brought to a place inside a building.

import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { LANDMARKS, replaced } from '../shared/landmarks.js';
import { LEVELS, ORDER } from '../src/core/settings.js';
import { Build } from '../src/world/build.js';
import { famousOf, hazeEnd } from '../src/world/detail.js';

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

test('the list knows how tall they are', () => {
  const ground = () => 0;
  for (const m of models) {
    const solid = new Build(), glass = new Build(), { tall } = LANDMARKS.find((l) => l.id === m.id);
    (m.far ?? m.near).call(m, solid, { ground, glass });
    let top = 0;
    for (const b of [solid, glass]) for (let i = 1; i < b.pos.length; i += 3) top = Math.max(top, b.pos[i]);
    assert.ok(Math.abs(top - tall) < tall * 0.05 + 2, `${m.id} is ${Math.round(top)} m tall, the list says ${tall}`);
  }
});

test('far away only what can be seen is shown', () => {
  const of = (id) => LANDMARKS.find((l) => l.id === id);
  for (const level of ORDER) {
    const q = LEVELS[level];
    for (const l of LANDMARKS) {
      assert.equal(famousOf(q, l, 0), 'near');
      assert.equal(famousOf(q, l, 500), q.famous > 500 ? 'near' : 'far', `${l.id} is missing close by`);
      assert.equal(famousOf(q, l, hazeEnd(q) * 1.2, 'far'), null);
      // What is there does not go again at once.
      const end = [...Array(3000).keys()].map((i) => i * 10).find((d) => !famousOf(q, l, d));
      assert.equal(famousOf(q, l, end, 'far'), 'far');
    }
    // The highest towers stand above the city from far away on every device.
    for (const id of ['petronas', 'kltower', 'merdeka118', 'exchange106']) assert.equal(famousOf(q, of(id), 7000), 'far', `${id} on ${level}`);
  }
  assert.equal(famousOf(LEVELS.lowest, of('jamek'), 2000), null);
  assert.equal(famousOf(LEVELS.medium, of('jamek'), 2000), 'far');
  // From the park at the KLCC three of them would only be a few dots behind the city. The hill of the Batu Caves is higher.
  const small = LANDMARKS.filter((l) => !famousOf(LEVELS.medium, l, Math.hypot(l.x - 197, l.z - 183) - l.r)).map((l) => l.id);
  for (const id of ['theanhou', 'stadium', 'pyramid']) assert.ok(small.includes(id), id);
  assert.ok(!small.includes('batucaves'));
});

test('on every screen a famous building goes only where it is hardly ten dots high, on a strong device five', () => {
  for (const [w, h] of [[320, 568], [360, 640], [412, 915], [1280, 720], [1920, 950]]) {
    const dots = h / 2 / Math.tan(((w < h ? 74 : 60) * Math.PI) / 360); // so high is a thing of one metre, one metre away
    for (const level of ORDER) {
      for (const l of LANDMARKS) {
        const end = [...Array(3000).keys()].map((i) => i * 10).find((d) => !famousOf(LEVELS[level], l, d, null, dots));
        if (end < hazeEnd(LEVELS[level])) assert.ok((l.tall * dots) / (end + l.r) < (LEVELS[level].plain ? 11 : 5.5), `${l.id} on ${w} x ${h}: ${((l.tall * dots) / (end + l.r)).toFixed(0)} dots`);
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
