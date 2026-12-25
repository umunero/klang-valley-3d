// The way on foot at Pasar Seni between the MRT below the ground and the raised LRT station: up a long escalator in the house of
// Entrance C, and over the street on a bridge. Run: node --test tests/pasarseni-walk.test.js

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { look } from './drawn.js';
import { joined, terrain, world } from './place.js';
import { walkerOf } from './walker.js';
import { walkTests } from './walks.js';

walkTests('KG16', 'KJ14', {
  trips: [
    { from: 'KG20', to: 'KJ10', id: 'KJ', d: 0, over: ['up', 'bridge'] },
    { from: 'KG20', to: 'KJ18', id: 'KJ', d: 1, over: ['up', 'bridge'] },
    { from: 'KJ10', to: 'KG20', id: 'KG', d: 1, over: ['bridge', 'up'] },
    { from: 'KJ10', to: 'KG12', id: 'KG', d: 0, over: ['bridge', 'up'] },
  ],
  numbers: [{ Kajang: 1, 'Kwasa Damansara': 2 }, { Gombak: 1, 'Putra Heights': 2 }],
  metres: [90, 220], seconds: [70, 220],
});

const place = joined('KG16', 'KJ14'), { low, high, passage } = place;

test('Pasar Seni: from between two stalls on the bridge the guide leads out to its middle and on, not back to its beginning', () => {
  const { Walk, onto } = walkerOf(place), { frame, y } = passage.plan.legs.find((l) => l.id === 'bridge');
  for (const [u, v, way, ...train] of [[16, 1.8, 1, 0, 'KJ', 'KJ10'], [14, -1.9, -1, 1, 'KG', 'KG20']]) {
    const walk = new Walk(frame, u, v, y), { step } = Walk.prototype;
    let least = 0;
    walk.step = function (...to) {
      step.apply(this, to);
      least = Math.min(least, ((this.player.x - frame.x) * frame.tx + (this.player.z - frame.z) * frame.tz - u) * way);
    };
    walk.led(onto(...train));
    assert.ok(least > -0.5, `${(-least).toFixed(1)} m back from ${u}, ${v}`);
  }
});

// ---------- what is seen of it from the street ----------

const { around, seen } = look([low, high], { glass: true });
// The house over the stairs of Entrance C, as OpenStreetMap has it: its corners, 12 m high
const HOUSE = [[-1778.8, 1696.3], [-1741.9, 1694.0], [-1741.2, 1707.1], [-1778.2, 1708.9]], MIDDLE = [-1760, 1701.6];
const SPOTS = HOUSE.flatMap((a, i) => [0.15, 0.5, 0.85].map((k) => { const c = HOUSE[(i + 1) % 4]; return [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k]; }));
// The place 6 m in front of a spot of its walls, and one 1.5 m behind it
const before = ([x, z]) => { const d = Math.hypot(x - MIDDLE[0], z - MIDDLE[1]), k = (m) => [x + ((x - MIDDLE[0]) / d) * m, z + ((z - MIDDLE[1]) / d) * m]; return [k(6), k(-1.5)]; };

test('Pasar Seni: over the long escalator stands the house of Entrance C', () => {
  const wrong = [];
  for (const spot of SPOTS) {
    const [a, c] = before(spot), g = terrain.at(...spot);
    for (const h of [1.6, 5, 9]) { // for the eyes of people in the street, and up to its roof
      // Where the line runs into the bridge that leaves it, nothing may stand across the way. Everywhere else: its walls.
      const through = passage.part(spot[0], g + h, spot[1])?.id === 'bridge';
      around({ x: spot[0], y: g + h, z: spot[1] }, 9);
      const hit = seen(a[0], g + h, a[1], c[0], g + h, c[1]);
      if (!hit !== through) wrong.push(`${spot.map((v) => v.toFixed(0))}, ${h} m high: ${hit ? 'closed' : 'open'}`);
    }
  }
  assert.deepEqual(wrong, []);
});

test('Pasar Seni: nobody walks into the house of Entrance C from the street', () => {
  const open = SPOTS.filter((spot) => { const [a, c] = before(spot), y = terrain.at(...spot) + 1; return world.solids.sweep(a[0], y, a[1], c[0], y, c[1], 0.3) === 1; });
  assert.deepEqual(open.map((p) => p.map(Math.round)), []);
});
