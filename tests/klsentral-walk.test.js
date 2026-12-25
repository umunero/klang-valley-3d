// The way on foot between the MRT station Muzium Negara and the raised LRT station KL Sentral: under the towers, over the walkway and
// through the main hall. It is outside the gates: one goes out through those of one station and in through those of the other.
// Run: node --test tests/klsentral-walk.test.js

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { stop, world } from './place.js';
import { walkTests } from './walks.js';

const over = ['way to KL Sentral', 'corridor', 'walkway', 'main hall', 'gates'], mrt = ['way to KL Sentral', 'hall'];
const { low, high, passage } = walkTests('KG15', 'KJ15', {
  trips: [
    { from: 'KG08', to: 'KJ25', id: 'KJ', d: 1, over },
    { from: 'KG10', to: 'KJ28', id: 'KJ', d: 1, over },
    { from: 'KJ25', to: 'KG08', id: 'KG', d: 0, over },
    { from: 'KJ17', to: 'KG12', id: 'KG', d: 0, over },
  ],
  numbers: [{ Kajang: 1, 'Kwasa Damansara': 2 }, { Gombak: 1, 'Putra Heights': 2 }],
  metres: [380, 560], seconds: [280, 520],
});

// The rows of ticket gates on a way: where something as high as a hand is close by on both sides, and free above it.
function rows(ids) {
  const found = [], { underground } = world;
  let last = false;
  for (let i = 1; i < ids.length; i++) {
    const [a, b] = [passage.at.get(ids[i - 1]), passage.at.get(ids[i])], l = Math.hypot(b.x - a.x, b.z - a.z);
    if (Math.abs(a.y - b.y) > 0.1 || l < 0.1) continue; // on stairs
    const part = passage.parts.find((p) => p.at.includes(a.id) && p.at.includes(b.id)), n = Math.ceil(l * 4), s = [-(b.z - a.z) / l, (b.x - a.x) / l];
    world.underground = !!part?.deep;
    for (let k = 0; k < n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n, near = (h) => [-1, 1].every((d) => world.solids.clear(x, a.y + h, z, x + s[0] * d * 1.2, a.y + h, z + s[1] * d * 1.2) < 1);
      const gate = near(0.6) && ![-1, 1].some((d) => world.solids.clear(x, a.y + 1.6, z, x + s[0] * d * 1.2, a.y + 1.6, z + s[1] * d * 1.2) < 1);
      if (gate && !last) found.push(passage.part(x, a.y, z)?.id);
      last = gate;
    }
  }
  world.underground = underground;
  return found;
}

test('from the MRT to the LRT one goes out through one row of gates and in through another, and back the same way', () => {
  for (const [from, goal, ...want] of [['w1', 'high1', mrt, ['gates']], ['a0', 'low0', ['gates'], mrt]]) {
    const found = rows(passage.chain(from, goal).map((p) => p.id));
    assert.ok(found.length === 2 && want.every((parts, i) => parts.includes(found[i])), `${from} to ${goal}: ${found}`);
  }
});

test('the guide says at which gates one goes out, and at which one goes in', () => {
  const mrtStop = stop('KG', 0, low), lrtStop = stop('KJ', 1, high);
  for (const [from, to, way] of [
    [mrtStop, lrtStop, [/^Go up the escalator/, /^Go out through the gates/, /walkway/, /main hall/, /^Go through the gates to the LRT/, /platform 2: the train/]],
    [lrtStop, mrtStop, [/^Go out through the gates/, /main hall/, /walkway/, /^Go through the gates to the MRT/, /^Go down to the platform: the train/]],
  ]) {
    const all = passage.tell(from, to, 'the train');
    let at = -1;
    for (const what of way) {
      const next = all.findIndex((s, i) => i > at && what.test(s));
      assert.ok(next > at, `${what} after "${all[at] ?? 'the start'}": ${all.join(' | ')}`);
      at = next;
    }
    for (const what of [/^Go out through the gates/, /^Go through the gates/]) assert.equal(all.filter((s) => what.test(s)).length, 1, all.join(' | '));
  }
});

// ---------- what stands on the walkway ----------

test('three travelators run along the walkway: people walk over them and beside them, but not through their handrails', async () => {
  const { TRAVELATORS } = await import('../src/stations/klsentral/link.js');
  assert.equal(TRAVELATORS.length, 3);
  for (const { leg: id, u0, u1, v0, v1 } of TRAVELATORS) {
    const { frame, y } = passage.plan.legs.find((l) => l.id === id), v = (v0 + v1) / 2;
    assert.ok(id === 'walkway' && u1 - u0 >= 20 && v1 - v0 >= 1, 'long enough, and wide enough for somebody to stand on it');
    assert.ok(v0 * v1 > 0 && Math.min(Math.abs(v0), Math.abs(v1)) >= 1.15, 'the middle of the walkway stays free');
    const free = (a, c) => { const [x0, z0] = toWorld(frame, ...a), [x1, z1] = toWorld(frame, ...c); return world.solids.sweep(x0, y + 0.9, z0, x1, y + 0.9, z1, 0.3) === 1; };
    assert.ok(free([u0 - 2, v], [u1 + 2, v]), 'along it, from before its beginning to behind its end');
    assert.ok(free([u0 - 2, 0], [u1 + 2, 0]), 'beside it');
    for (let u = u0 + 1; u < u1 - 1; u += 3) assert.ok(!free([u, v], [u, 0]), `through its handrail at ${u.toFixed(0)}`);
  }
});

test('KL Sentral: columns, counters and kiosks leave the middle of the way free', () => {
  for (const id of ['corridor', 'lobby', 'walkway', 'main hall', 'arcade', 'way to the trains', 'end']) {
    const { frame, long, y } = passage.plan.legs.find((l) => l.id === id);
    for (const v of [-1.15, 0, 1.15]) {
      const [x0, z0] = toWorld(frame, 1.5, v), [x1, z1] = toWorld(frame, long - 1.5, v);
      assert.ok(world.solids.sweep(x0, y + 0.9, z0, x1, y + 0.9, z1, 0.02) === 1, `${id}: something stands at ${v} m`);
    }
  }
});

test('KL Sentral: beside the travelators the arrow does not point back', () => {
  const { frame, long, y } = passage.plan.legs.find((l) => l.id === 'walkway');
  const [x0, z0] = toWorld(frame, 0, 0), [x1, z1] = toWorld(frame, 1, 0), along = (p) => (p.x - x0) * (x1 - x0) + (p.z - z0) * (z1 - z0);
  for (const [goal, d] of [[passage.plan.platforms[1][0], 1], [passage.plan.platforms[0][0], -1]]) {
    // Between the travelators, and at places from which the next one is seen only past its ends
    for (let u = 2; u < long - 4; u += 1.5) for (const v of [-0.9, 0, 0.9, 1.8, 2.1]) {
      const [x, z] = toWorld(frame, u, v), clear = (p) => world.solids.clear(x, y + 0.5, z, p.x, p.y + 0.5, p.z) === 1;
      const next = passage.first(passage.part(x, y, z), goal, x, y, z, clear, clear);
      assert.ok(d * (along(next) - u) > 0, `back at ${u} m, ${v} m to the right, towards ${goal}`);
    }
  }
});

test('KL Sentral: the look of the way is not heavy, and weak devices draw a third of its pieces or fewer', async () => {
  const [{ walk, boards, deepBoards }, { Build }, { terrain }] = await Promise.all(['../src/stations/klsentral/link.js', '../src/world/build.js', './place.js'].map((p) => import(p)));
  const drawn = (plain) => {
    let triangles = 0;
    const each = [];
    for (const leg of passage.plan.legs) {
      const q = walk.legs[leg.id], b = new Build(), g = new Build(), move = (x, y, z) => [x, y, z];
      b.move = g.move = move;
      const t = { b, g, plain, move, signs: { add: () => (triangles += 2) }, part: (name) => (assert.ok(name in boards || name in deepBoards, name), [0, 0, 1, 1]), wall() {}, lintel() {}, floor() {}, usual: function* () {} };
      const before = triangles;
      for (const run of [q?.inside?.(t, leg, {}), q?.shell?.(t, leg, terrain)]) while (run && !run.next().done);
      triangles += (b.idx.length + g.idx.length) / 3;
      each.push(`${leg.id} ${triangles - before}`);
    }
    console.log(`${plain ? 'weak' : 'full'}: ${triangles} triangles (${each.join(', ')})`);
    return triangles;
  };
  const [full, plain] = [drawn(false), drawn(true)];
  assert.ok(full < 9000 && plain <= full / 3, `${plain} of ${full} triangles`);
});
