// Nobody looks down past the ends of the steps, or between steps and escalator, into what lies below: on the stairs to the street and to
// the platforms. For stairs below the ground and on the ways between two stations see slits() in closed.js.
// Run: node --test tests/slits.test.js

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { EXIT, toWorld } from '../shared/station.js';
import { floorOf, roomsOf, waysOut } from '../src/transit/rooms.js';
import { look } from './drawn.js';
import { by, stations } from './place.js';

const WALL = 0.06; // the sides of the stairs, as thick as they are drawn

for (const [code, what] of [['KJ33', 'raised'], ['PY03', 'raised, with a vault'], ['MR2', 'monorail'], ['AG12', 'on the ground'], ['KJ4', 'on the ground, sunken']]) {
  test(`${code}, ${what}: nobody looks through the stairs`, () => {
    const s = stations.list[by(code).id], { around, seen } = look([s.st], { glass: true }), found = [];
    const stairs = [...roomsOf(s), ...waysOut(s)].filter((p) => p.y2 !== undefined);
    assert.ok(stairs.length > 1, `${stairs.length} stairs`);
    for (const p of stairs) {
      const along = p.along === 'v', [a0, a1, c0, c1] = along ? [p.v0, p.v1, p.u0, p.u1] : [p.u0, p.u1, p.v0, p.v1], m = (c0 + c1) / 2;
      const half = Math.min(c1 - c0, EXIT) / 2 - WALL;
      for (const k of [0.12, 0.5, 0.88]) {
        const a = a0 + (a1 - a0) * k, at = (c) => (along ? [c, a] : [a, c]), [mx, mz] = toWorld(s.st, ...at(m));
        around({ x: mx, y: floorOf(p, ...at(m)), z: mz }, half + 1.5);
        for (let c = m - half; c < m + half; c += 0.02) {
          const [x, z] = toWorld(s.st, ...at(c)), y = floorOf(p, ...at(c)) + 1.2;
          if (!seen(x, y, z, x, y - 1.4, z)) found.push(`${p.id} ${(c - m).toFixed(2)} m from the middle`);
        }
      }
    }
    assert.deepEqual([...new Set(found)], []);
  });
}
