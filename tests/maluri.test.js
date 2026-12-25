// Maluri: the exits of the data, and the building of Entrance C over the long escalator, where the covered way to the LRT begins.
// Looked up on 25 and 26 December 2026 (OpenStreetMap), see docs/places/maluri.md. The hall: tests/maluri-hall.test.js, the way: tests/maluri-walk.test.js.

import assert from 'node:assert/strict';
import test from 'node:test';
import { exitsOf } from '../shared/stations.js';
import { END, NARROW, STEP, TOWER, WIDE, house, inverse, opening, world } from '../src/stations/maluri/link.js';
import { Build } from '../src/world/build.js';
import './maluri-known.js';
import { by, joined, terrain } from './place.js';

const { passage } = joined('KG22', 'AG13');
const [up, bridge] = ['up', 'bridge'].map((id) => passage.plan.legs.find((l) => l.id === id));

test('the MRT has the four exits of the map, and C is the way to the LRT', () => {
  // OpenStreetMap, 25 December 2026: the pavilions A, B and D, and the passage to AEON, "Pintu A | AEON" on its sign, so A2 here.
  const osm = { A: [1716.1, 3597.9], A2: [1745.9, 3624.3], B: [1704, 3686], D: [1790.4, 3719.2] };
  const list = exitsOf(by('KG22'));
  assert.deepEqual(list.map((e) => e.name).sort(), ['A', 'A2', 'B', 'D']);
  for (const e of list) assert.ok(Math.hypot(e.x - osm[e.name][0], e.z - osm[e.name][1]) < 9, e.name);
});

test('the building of Entrance C is where the map has it, with the escalator inside', () => {
  // OpenStreetMap way 516568226 ("Maluri MRT Station Linkway Building"): its corners. Each lies on the outline here, within 4.5 m.
  const osm = [[1760.2, 3789.2], [1773.7, 3780.7], [1740.7, 3729.2], [1734.7, 3733], [1731.3, 3735.1], [1749.4, 3763.4], [1745.3, 3766], [1755.4, 3781.7], [1758.6, 3786.7]];
  const ring = [[0, 0], [0, NARROW], [STEP, NARROW], [STEP, WIDE], [END, WIDE], [END, 0], [0, 0]].map((p) => world(...p));
  const reach = ([x, z], [ax, az], [bx, bz]) => {
    const dx = bx - ax, dz = bz - az, s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(ax + dx * s - x, az + dz * s - z);
  };
  for (const corner of osm) assert.ok(Math.min(...ring.slice(1).map((q, i) => reach(corner, ring[i], q))) < 4.5, `the corner ${corner} of the map`);
  // The escalator, from where it leaves the ground to its top, lies inside: in the part of 11 m before the step, in the one of 16 m behind it.
  for (let u = 0; u <= up.long; u += 1) {
    const [a, c] = inverse([up.frame.x + u * up.frame.tx, up.frame.z + u * up.frame.tz]);
    assert.ok(a > 0 && a < END && c > 0 && c < (a < STEP ? NARROW : WIDE), `the escalator at ${u} m is inside it (${a.toFixed(1)}, ${c.toFixed(1)})`);
  }
});

test('the covered way leaves through the glass pavilion, over its floor and under its roof', () => {
  const { hole, sill, lintel, pavilion } = opening(bridge);
  // The opening is in the wall of the pavilion, not of the tower, and leaves a wall at both its sides.
  assert.ok(hole[0] > TOWER + 1 && hole[1] < END - 1.5, `the opening ${hole.map((x) => x.toFixed(1))} is in the pavilion (${TOWER} to ${END})`);
  assert.ok(hole[1] - hole[0] > (bridge.half + 0.14) * 2 && hole[1] - hole[0] < 7, 'it is as wide as the way and its roof');
  // Its sill is under the floor of the way and its top over the roof; the roof of the pavilion over it.
  const roof = bridge.y + bridge.high + 0.35;
  assert.ok(sill < bridge.y - 0.45 && lintel > roof, 'the way fits through it');
  assert.ok(pavilion - 0.45 >= lintel, 'under the roof of the pavilion');
});

// What the building draws: faces and walls, in the frame of the first piece of the way.
function made(plain) {
  const b = new Build(), g = new Build(), walls = [];
  const t = { b, g, plain, s: { passage }, move: (x, y, z) => [x, y, z], wall: (...w) => walls.push(w) };
  b.move = g.move = t.move;
  const run = house(t, up, terrain);
  while (!run.next().done);
  for (const q of [b, g]) assert.ok(q.pos.every(Number.isFinite) && q.idx.every((i) => i >= 0 && i < q.pos.length / 3));
  assert.ok(walls.flat().every(Number.isFinite));
  return { triangles: (b.idx.length + g.idx.length) / 3, walls };
}

test('the building is not heavy, and lighter on weak devices', () => {
  const full = made(false), less = made(true);
  console.log(`maluri entrance C: ${full.triangles} triangles, ${less.triangles} on weak devices`);
  assert.ok(full.triangles < 3000, `${full.triangles} triangles`);
  assert.ok(less.triangles < full.triangles * 0.55, `${less.triangles} on weak devices`);
});

test('people in the street bump into the building all around, except where the covered way goes out', () => {
  const { walls } = made(false), { frame } = up;
  const [hole] = [opening(bridge).hole];
  const local = ([x, z]) => [(x - frame.x) * frame.tx + (z - frame.z) * frame.tz, (z - frame.z) * frame.tx - (x - frame.x) * frame.tz];
  const onWall = (u, v, y) => walls.some(([u0, v0, u1, v1, lo, hi]) => {
    const dx = u1 - u0, dz = v1 - v0, long = Math.hypot(dx, dz), s = ((u - u0) * dx + (v - v0) * dz) / (long * long);
    return s >= -0.001 && s <= 1.001 && Math.hypot(u0 + dx * s - u, v0 + dz * s - v) < 0.06 && y > lo && y < hi;
  });
  const ring = [[0, 0], [0, NARROW], [STEP, NARROW], [STEP, WIDE], [END, WIDE], [END, 0], [0, 0]];
  for (let i = 1; i < ring.length; i++) {
    const [from, to] = [ring[i - 1], ring[i]], long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    for (let s = 0.3; s < long; s += 0.7) {
      const p = [from[0] + ((to[0] - from[0]) * s) / long, from[1] + ((to[1] - from[1]) * s) / long], [u, v] = local(world(...p));
      const ground = terrain.at(...world(...p)), inHole = p[1] === WIDE && p[0] > hole[0] && p[0] < hole[1];
      assert.ok(onWall(u, v, ground + 1), `a wall at ${p.map((x) => x.toFixed(1))}, 1 m over the ground`);
      assert.ok(onWall(u, v, ground + 9) || inHole, `a wall at ${p.map((x) => x.toFixed(1))}, 9 m over the ground`);
      // Where the way goes out, nobody on the floor of the way bumps into the wall.
      if (inHole) assert.ok(!onWall(u, v, bridge.y + 1), `the opening at ${p.map((x) => x.toFixed(1))} is free at the height of the way`);
    }
  }
});
