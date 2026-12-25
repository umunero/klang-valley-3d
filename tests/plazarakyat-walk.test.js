// The way on foot between the MRT station Merdeka and the raised LRT station Plaza Rakyat: up an escalator, through the long passage
// under the street, and up a long escalator into the hall of the LRT, which has two platforms at its sides.
// Run: node --test tests/plazarakyat-walk.test.js

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { joined, world } from './place.js';
import { walkTests } from './walks.js';

walkTests('KG17', 'AG8', {
  trips: [
    { from: 'KG14', to: 'AG4', id: 'AG', d: 1, over: ['up', 'passage', 'long escalator'] },
    { from: 'KG14', to: 'AG12', id: 'AG', d: 0, over: ['up', 'passage', 'long escalator'] },
    { from: 'KG20', to: 'SP16', id: 'SP', d: 0, over: ['up', 'passage', 'long escalator'] },
    { from: 'AG4', to: 'KG20', id: 'KG', d: 1, over: ['long escalator', 'passage', 'up'] },
    { from: 'SP14', to: 'KG12', id: 'KG', d: 0, over: ['long escalator', 'passage', 'up'] },
  ],
  numbers: [{ Kajang: 1, 'Kwasa Damansara': 2 }, { 'Sentul Timur': 1, Ampang: 2, 'Putra Heights': 2 }],
  metres: [240, 420], seconds: [200, 420],
});

// ---------- what stands in the passage ----------

test('Merdeka: a travelator runs along the passage: people walk over it and beside it, but not through its handrails', async () => {
  const { TRAVELATOR: { leg: id, u0, u1, v0, v1 } } = await import('../src/stations/merdeka/link.js');
  const { passage } = joined('KG17', 'AG8'), { frame, y } = passage.plan.legs.find((l) => l.id === id), v = (v0 + v1) / 2;
  assert.ok(u1 - u0 > 60 && v1 - v0 >= 1, 'long enough, and wide enough for somebody to stand on it');
  assert.ok(Math.min(Math.abs(v0), Math.abs(v1)) >= 1.15, 'the middle of the passage stays free');
  const free = (a, c) => { const [x0, z0] = toWorld(frame, ...a), [x1, z1] = toWorld(frame, ...c); return world.solids.sweep(x0, y + 0.9, z0, x1, y + 0.9, z1, 0.3) === 1; };
  assert.ok(free([u0 - 2, v], [u1 + 2, v]), 'along it, from before its beginning to behind its end');
  assert.ok(free([u0 - 2, 0], [u1 + 2, 0]), 'beside it');
  for (let u = u0 + 1; u < u1 - 1; u += 3) assert.ok(!free([u, v], [u, 0]), `through its handrail at ${u.toFixed(0)}`);
});

test('Merdeka: the columns of the old concourse and the portal leave the middle free for people', () => {
  const { passage } = joined('KG17', 'AG8');
  for (const id of ['under the viaduct', 'end']) {
    const { frame, long, y } = passage.plan.legs.find((l) => l.id === id);
    const free = (v, a, c) => { const [x0, z0] = toWorld(frame, a, v), [x1, z1] = toWorld(frame, c, v); return world.solids.sweep(x0, y + 0.9, z0, x1, y + 0.9, z1, 0.3) === 1; };
    for (const v of [-1.5, 0, 1.5]) assert.ok(free(v, 1, long - 1), `${id}: something stands at ${v} m`);
    if (id === 'under the viaduct') for (const v of [-2, 2]) assert.ok(!free(v, 10, 35), `no column to walk against at ${v} m`);
  }
});

test('Merdeka: on weak devices the way draws a third of its pieces or fewer', async () => {
  const [{ walk, boards }, { Build }, { terrain }] = await Promise.all(['../src/stations/merdeka/link.js', '../src/world/build.js', './place.js'].map((p) => import(p)));
  const { passage } = joined('KG17', 'AG8');
  const drawn = (plain) => {
    let triangles = 0;
    for (const leg of passage.plan.legs) {
      const q = walk.legs[leg.id], b = new Build(), g = new Build(), move = (x, y, z) => [x, y, z];
      b.move = g.move = move;
      const t = { b, g, plain, move, signs: { add: () => (triangles += 2) }, part: (name) => (assert.ok(name in boards, name), [0, 0, 1, 1, 0]), wall() {}, lintel() {}, floor() {}, usual: function* () {} };
      for (const run of [q?.inside?.(t, leg, {}), q?.shell?.(t, leg, terrain)]) while (run && !run.next().done);
      triangles += (b.idx.length + g.idx.length) / 3;
    }
    return triangles;
  };
  const [full, plain] = [drawn(false), drawn(true)];
  assert.ok(plain <= full / 3, `${plain} of ${full} triangles`);
});

test('Merdeka: beside the travelator the arrow does not point back', () => {
  const { passage } = joined('KG17', 'AG8');
  const { frame, long, y } = passage.plan.legs.find((l) => l.id === 'passage');
  const [x0, z0] = toWorld(frame, 0, 0), [x1, z1] = toWorld(frame, 1, 0), along = (p) => (p.x - x0) * (x1 - x0) + (p.z - z0) * (z1 - z0);
  for (const [goal, d] of [[passage.plan.platforms[1][0], 1], [passage.plan.platforms[0][0], -1]]) {
    for (let u = 2; u < long - 1; u += 1.5) for (const v of [1.5, 1.8, 2.1]) {
      // As the guide looks for its next point, half a metre above the floor.
      const [x, z] = toWorld(frame, u, v), clear = (p) => world.solids.clear(x, y + 0.5, z, p.x, p.y + 0.5, p.z) === 1;
      const next = passage.first(passage.part(x, y, z), goal, x, y, z, clear, clear);
      assert.ok(d * (along(next) - u) > 0, `back at ${u} m, ${v} m to the right, towards ${goal}`);
    }
  }
});
