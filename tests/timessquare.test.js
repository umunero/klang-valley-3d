// Berjaya Times Square at Imbi: not too heavy, lighter for weak devices, no wrong numbers, names that belong to it, and the plain wall at
// the north end of the hotel where the station builds its stair tower. Run: node --test tests/timessquare.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { arrange, partOf } from '../src/stations/boards.js';
import { BOARDS, PICTURES, timesSquare, timesSquareNear } from '../src/stations/imbi/timessquare.js';
import { ALL, FRONT, MAIN, TOWER, TOWERS, WEST, at, size, uvOf } from '../src/stations/imbi/timesplan.js';
import { Build } from '../src/world/build.js';

// The land slopes from 50 m in the north-west to 45 m in the south-east, as it does there.
const ground = (x, z) => 48 - 0.012 * (x + 120) - 0.02 * (z - 1725);

// What a file builds: triangles, walls, boards and the points of all its pieces.
function made(run, plain) {
  const b = new Build(), g = new Build(), walls = [], boards = [], plans = [BOARDS, PICTURES].map(arrange);
  const part = (name) => {
    const on = plans.findIndex((p) => name in p.at);
    assert.ok(on >= 0, `no board with the name ${name}`);
    return [...partOf(plans[on], name), on];
  };
  const t = { b, g, plain, move: (x, y, z) => [x, y, z], part, ground, wall: (...w) => walls.push(w), signs: { add: (corners, p) => boards.push({ corners, p }) } };
  b.move = g.move = t.move;
  const steps = run(t);
  while (!steps.next().done);
  return { b, g, walls, boards, triangles: (b.idx.length + g.idx.length) / 3 + boards.length * 2 };
}

const far = [false, true].map((plain) => made(timesSquare, plain)), near = [false, true].map((plain) => made(timesSquareNear, plain));

test('the mall is not too heavy, and lighter on weak devices', () => {
  console.log(`times square far: ${far[0].triangles} triangles, ${far[1].triangles} on weak devices; near: ${near[0].triangles}, ${near[1].triangles}`);
  assert.ok(far[0].triangles > 1000 && far[0].triangles < 20000, `${far[0].triangles} triangles`);
  assert.ok(far[1].triangles < 6000 && far[1].triangles <= far[0].triangles * 0.65, `${far[1].triangles} triangles on weak devices`);
  assert.ok(near[0].triangles > 100 && near[0].triangles < 3000, `${near[0].triangles} triangles close by`);
  assert.ok(near[1].triangles <= near[0].triangles * 0.65, `${near[1].triangles} triangles close by on weak devices`);
});

test('every number is sound, and the names belong to the building', () => {
  for (const m of [...far, ...near]) {
    for (const q of [m.b, m.g]) {
      assert.ok(q.pos.every(Number.isFinite) && q.dir.every(Number.isFinite) && q.uv.every(Number.isFinite));
      assert.ok(q.idx.every((i) => i >= 0 && i < q.pos.length / 3));
    }
    assert.ok(m.walls.flat().every(Number.isFinite));
    for (const w of m.walls) assert.ok(w[5] > w[4], 'a wall that is not high');
    for (const { corners, p } of m.boards) {
      assert.ok(corners.length === 4 && corners.flat().every(Number.isFinite) && p.length === 5 && p.every(Number.isFinite));
      assert.ok(p[4] === 0 || p[4] === 1);
    }
  }
  const names = [...Object.keys(BOARDS), ...Object.keys(PICTURES)];
  assert.equal(new Set(names).size, names.length);
  for (const name of names) assert.ok(name.startsWith('times'), name);
  // The mall, its hotel, and the doors of the lobby are all on the building.
  assert.equal(far[0].boards.length, 5);
  // The only words are the names of the building itself.
  assert.deepEqual(Object.values(BOARDS).map((b) => b.text).sort(), ['BERJAYA TIMES SQUARE', 'BERJAYA TIMES SQUARE HOTEL']);
});

test('the outlines run clockwise, and the towers stand at the two ends of the front', () => {
  for (const p of ALL) assert.ok(size(p.poly) > 50, `${p.id} runs the wrong way`);
  assert.deepEqual(TOWERS.map((t) => t.top), [TOWER, TOWER]);
  const [u0, v0] = uvOf(...at(0, 0)), [u1, v1] = uvOf(...at(FRONT, 0));
  assert.ok(Math.abs(u0) < 0.01 && Math.abs(v0) < 0.01 && Math.abs(u1 - FRONT) < 0.01 && Math.abs(v1) < 0.01);
  // The main door of OpenStreetMap is in the middle of the front.
  const [x, z] = at(MAIN, 0);
  assert.ok(Math.hypot(x + 147.8, z - 1675) < 0.5, `${x}, ${z}`);
  // Heights: nothing is lower than the land or higher than a tower.
  for (const m of far) {
    const { pos } = m.b;
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      const up = pos[i + 1] - ground(pos[i], pos[i + 2]);
      low = Math.min(low, up);
      high = Math.max(high, up);
    }
    assert.ok(low > -1.6, `${low.toFixed(2)} m under the land`);
    assert.ok(high > TOWER && high < TOWER + 8, `${high.toFixed(1)} m high`);
  }
});

// The station builds a stair tower and a bridge at exit E, in front of the north end of the hotel, in the circle of 14 m round
// (-235, 1694). Up to 12 m it has to find a plain wall: nothing that stands out of it, no signs, steps or columns.
test('the north wall of the hotel stays plain where the stair tower stands', () => {
  const wall = ([u]) => (0.3 * -u) / 23.5; // the north wall runs from (-23.5, 0.3) to (0, 0) in the frame of the mall
  assert.deepEqual([WEST[0], WEST[1]], [[-23.5, 0.3], [0, 0]]);
  let seen = 0;
  for (const m of [...far, ...near]) {
    for (const q of [m.b, m.g]) {
      for (let i = 0; i < q.pos.length; i += 3) {
        const [x, y, z] = [q.pos[i], q.pos[i + 1], q.pos[i + 2]];
        if (Math.hypot(x + 235, z - 1694) > 14 || y > ground(x, z) + 12) continue;
        seen++;
        const [u, v] = uvOf(x, z);
        assert.ok(v > wall([u]) - 0.02, `something stands ${(wall([u]) - v).toFixed(2)} m out of the wall at ${x.toFixed(1)}, ${z.toFixed(1)}, ${(y - ground(x, z)).toFixed(1)} m up`);
      }
    }
    for (const { corners } of m.boards) for (const [x, y, z] of corners) assert.ok(Math.hypot(x + 235, z - 1694) > 14 || y > ground(x, z) + 12, 'a sign in the plain wall');
  }
  assert.ok(seen > 20, 'there is a wall to look at');
});

test('people bump into the mall and the towers', () => {
  const walls = far[0].walls;
  assert.ok(walls.length > 25);
  // Along the front, at its middle and at its ends, and round the south side.
  for (const [u, v] of [[MAIN, 0], [20, 0], [120, 0], [-12, 0], [160, -0.2], [100, 150], [209.1, 125], [-8, 100]]) {
    const [x, z] = at(u, v), near = Math.min(...walls.map(([x0, z0, x1, z1]) => {
      const dx = x1 - x0, dz = z1 - z0, k = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x0 + dx * k - x, z0 + dz * k - z);
    }));
    assert.ok(near < 6, `no wall near ${u}, ${v}: ${near.toFixed(1)} m`);
  }
});
