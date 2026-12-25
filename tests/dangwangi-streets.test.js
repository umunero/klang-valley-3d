// What the files of Dang Wangi and Bukit Nanas build in the streets (hoardings, the netted block, signposts, name boards) has walls, and
// the walls are only added to the solids in the game: the walk tests build "just enough of a city" and do not see them. So this test
// builds the two files as the game does, and walks along the way between the stations looking for a wall that stands in it.
// Run: node --test tests/dangwangi-streets.test.js

import './known.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { arrange, partOf } from '../src/stations/boards.js';
import bukitnanas from '../src/stations/bukitnanas.js';
import dangwangi from '../src/stations/dangwangi.js';
import { Build } from '../src/world/build.js';
import { joined, terrain } from './place.js';

const { passage } = joined('KJ12', 'MR8');

// What a file builds in one part: only its walls, [x0, z0, x1, z1, lowest, highest] in the world.
function wallsOf(file, part, plain) {
  const b = new Build(), g = new Build(), walls = [], plans = [file.boards, file.pictures ?? {}].map(arrange);
  const take = (name) => { const on = plans.findIndex((p) => name in p.at); return [...partOf(plans[on], name), on]; };
  const t = { b, g, signs: { add() {} }, plain, move: (x, y, z) => [x, y, z], part: take, ground: (x, z) => terrain.at(x, z), wall: (...w) => walls.push(w) };
  b.move = g.move = t.move;
  const steps = file[part](t);
  if (steps?.next) while (!steps.next().done);
  return walls;
}

// The way between the stations, in both directions and from every platform that the plan has: the points of the middle line, every 0.4 m.
function line() {
  const found = [];
  for (const [from, goal] of [['w1', 'high1'], ['a0', 'low0'], ['w1', 'high0'], ['a1', 'low1'], ['b0', 'low0']]) {
    let ids;
    try { ids = passage.chain(from, goal).map((p) => p.id); } catch { continue; }
    for (let i = 1; i < ids.length; i++) {
      const [a, b] = [passage.at.get(ids[i - 1]), passage.at.get(ids[i])], l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 0.4));
      for (let k = 0; k <= n; k++) found.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n, y: a.y + ((b.y - a.y) * k) / n, s: [-(b.z - a.z) / (l || 1), (b.x - a.x) / (l || 1)], leg: `${ids[i - 1]} to ${ids[i]}` });
    }
  }
  return found;
}

const near = (x, z, [x0, z0, x1, z1]) => {
  const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz, k = l2 ? Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2)) : 0;
  return Math.hypot(x - (x0 + dx * k), z - (z0 + dz * k));
};

test('no wall of the streets stands in the way between the stations', () => {
  const way = line(), bad = new Set();
  assert.ok(way.length > 500, 'the way was found');
  for (const file of [dangwangi, bukitnanas]) for (const part of ['far', 'near']) for (const plain of [false, true]) {
    const walls = wallsOf(file, part, plain);
    for (const p of way) for (const side of [-0.9, 0, 0.9]) {
      const x = p.x + p.s[0] * side, z = p.z + p.s[1] * side;
      for (const w of walls) if (w[4] < p.y + 1.75 && w[5] > p.y + 0.45 && near(x, z, w) < 0.32) bad.add(`${file.id} ${part}${plain ? ' (weak)' : ''}: wall ${w.slice(0, 4).map((v) => v.toFixed(1))} (${w[4].toFixed(1)} to ${w[5].toFixed(1)} m) in ${p.leg} at ${x.toFixed(1)}, ${z.toFixed(1)}, ${p.y.toFixed(1)} m`);
    }
  }
  assert.deepEqual([...bad].slice(0, 12), []);
});
