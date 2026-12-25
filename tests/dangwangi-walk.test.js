// The way on foot between the LRT station Dang Wangi and the raised monorail station Bukit Nanas: up the long escalators, over the
// footbridge on Jalan Ampang, along the covered walkway and up the long stair. It is outside the gates: one goes out through those
// of one station and in through those of the other.
// Run: node --test tests/dangwangi-walk.test.js

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { toWorld } from '../shared/station.js';
import { by, stop, world } from './place.js';
import { walkTests } from './walks.js';

const over = ['long escalators', 'footbridge', 'walkway 3', 'stairs to the monorail', 'gates'];
const { low, high, passage } = walkTests('KJ12', 'MR8', {
  trips: [
    { from: 'KJ5', to: 'MR7', id: 'MR', d: 1, over },
    { from: 'KJ5', to: 'MR10', id: 'MR', d: 0, over },
    { from: 'MR10', to: 'KJ3', id: 'KJ', d: 0, over },
    { from: 'MR10', to: 'KJ19', id: 'KJ', d: 1, over },
  ],
  numbers: [{ Gombak: 1, 'Putra Heights': 2 }, { Titiwangsa: 1, 'KL Sentral': 2 }],
  metres: [380, 700], seconds: [280, 700],
  into: ['stairs to the monorail'],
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

test('from the LRT to the monorail one goes out through one row of gates and in through another, and back the same way', () => {
  for (const [from, goal, ...want] of [['w1', 'high1', ['hall', 'way to A', 'passage'], ['gates']], ['a0', 'low0', ['gates'], ['hall', 'way to A', 'passage']]]) {
    const found = rows(passage.chain(from, goal).map((p) => p.id));
    assert.ok(found.length === 2 && want.every((parts, i) => parts.includes(found[i])), `${from} to ${goal}: ${found}`);
  }
});

test('the way keeps to the places of the map: the stairs of the bridge, its south end and the foot of the stair of Bukit Nanas', () => {
  const at = (id) => passage.plan.legs.find((l) => l.id === id), near = ([x, z], [a, c], metres, what) => assert.ok(Math.hypot(x - a, z - c) < metres, `${what}: ${x.toFixed(1)}, ${z.toFixed(1)}`);
  near(toWorld(at('stairs to the footbridge').frame, 0, 0), [-1028.3, 192.6], 3, 'the foot of the stairs of the bridge');
  // The bend at the south end of the bridge is cut by a few metres: the way passes close to its corner
  const bridge = passage.plan.legs.filter((l) => /^(footbridge|end of the bridge)/.test(l.id));
  const closest = Math.min(...bridge.flatMap((l) => Array.from({ length: 21 }, (_, i) => toWorld(l.frame, (l.long * i) / 20, 0))).map(([x, z]) => Math.hypot(x + 994.3, z - 209.8)));
  assert.ok(closest < 3, `the south end of the bridge is ${closest.toFixed(1)} m from the way`);
  near(toWorld(at('stairs to the monorail').frame, 0, 0), [-785.6, 173.3], 3, 'the foot of the stair of Bukit Nanas');
});

test('the way is covered at every height of the real ground: no piece lies lower than the ground under its middle', () => {
  const { terrain } = world;
  for (const leg of passage.plan.legs) {
    if (leg.deep) continue;
    const steps = Math.ceil(leg.long / 2);
    for (let i = 0; i <= steps; i++) {
      const u = (leg.long * i) / steps, [x, z] = toWorld(leg.frame, u, 0), y = leg.y + ((leg.y2 - leg.y) * u) / leg.long, ground = terrain.at(x, z);
      assert.ok(y > ground - 1.2, `${leg.id} at ${u.toFixed(0)} m: the floor is ${y.toFixed(1)} and the ground ${ground.toFixed(1)}`);
    }
  }
});

test('the guide says at which gates one goes out, and at which one goes in', () => {
  const lrtStop = stop('KJ', 1, low), monoStop = stop('MR', 1, high);
  for (const [from, to, way] of [
    [lrtStop, monoStop, [/^Go up the long escalators/, /footbridge/, /covered walkway/, /^Go up the stairs to the monorail/, /^Go through the gates to the monorail/]],
    [monoStop, lrtStop, [/^Go out through the gates/, /covered walkway/, /footbridge/, /^Go down the long escalators/]],
  ]) {
    const all = passage.tell(from, to, 'the train');
    let at = -1;
    for (const what of way) {
      const next = all.findIndex((s, i) => i > at && what.test(s));
      assert.ok(next > at, `${what} after "${all[at] ?? 'the start'}": ${all.join(' | ')}`);
      at = next;
    }
  }
});
