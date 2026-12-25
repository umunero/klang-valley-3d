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
