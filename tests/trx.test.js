// Tun Razak Exchange: the two halls (one for each line) walked through with the real player, guide and stations: in by both exits,
// down to both platforms, up again and out; the way to The Exchange TRX; and the two halls do not touch.

import assert from 'node:assert/strict';
import test from 'node:test';
import kajang, { hall as planKG } from '../src/stations/trx.js';
import putrajaya, { hall as planPY } from '../src/stations/trxputrajaya.js';
import { toWorld } from '../shared/station.js';
import { SITES } from '../shared/stations.js';
import { city } from './hallwalk.js';

const { network, planner, world, by, named, start, walk, goIn } = city(kajang, putrajaya);
const KG = by('KG20'), PY = by('PY23');

test('both lines have their own file, a hall of their own, and the exits of OpenStreetMap', () => {
  assert.equal(KG.own.file, kajang);
  assert.equal(PY.own.file, putrajaya);
  assert.ok(KG.own.file.hall === planKG && PY.own.file.hall === planPY && planKG !== planPY);
  assert.deepEqual(KG.exits.map((e) => e.name), ['A', 'B']);
  assert.deepEqual(PY.exits.map((e) => e.name), ['A', 'B']);
  // OpenStreetMap, 25 December 2026: the node "Pintu B | Jalan Tun Razak" (935.2, 1696.1): the data had it 10 m west, in the zebra crossing.
  const b = KG.exits.find((e) => e.name === 'B');
  assert.ok(Math.hypot(b.x - 935.2, b.z - 1696.1) < 1);
  // Entrance A: the stairs of both lines side by side under the same canopy, 6 m apart.
  const [a1, a2] = [KG, PY].map((s) => s.exits.find((e) => e.name === 'A'));
  assert.ok(Math.hypot(a1.x - a2.x, a1.z - a2.z) > 4 && Math.hypot(a1.x - a2.x, a1.z - a2.z) < 8);
  assert.deepEqual(SITES.filter((s) => s.codes.some((c) => ['KG20', 'PY23'].includes(c))).map((s) => s.id), ['trx', 'trxputrajaya']);
});

test('every board of the halls and the exits is in the sheet of its file', () => {
  for (const file of [kajang, putrajaya]) {
    const plan = file.hall, names = [...plan.wells, ...plan.exits].map((e) => e.board);
    for (const x of plan.boards) names.push(x.board, ...(x.rear ? [x.rear] : []));
    for (const name of names) assert.ok(name in file.boards, `${file.id}: ${name}`);
  }
});

test('the halls are more than 7 m over the rails of the upper platform, and under the street', () => {
  for (const s of [KG, PY]) {
    const plan = s.own.file.hall, floor = s.st.y + plan.y, upper = Math.max(...(s.st.ys ?? [s.st.y]));
    assert.ok(floor - upper > 7, `${s.name}: ${(floor - upper).toFixed(1)} m over the rails of the upper platform`);
    for (const e of s.exits) assert.ok(world.terrain.at(e.x, e.z) - (floor + plan.high) > 1, `${s.name} ${e.name}: the ceiling is under the street`);
  }
});

// The rooms of a hall in the world, as rectangles [x0, z0, x1, z1] along the line of the station (a little loose: boxes of the corners).
const corners = (s, [u0, u1, v0, v1]) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => toWorld(s.st, u, v));
const inside = (poly, [x, z]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};

test('the two halls do not lie in one another, so nothing flickers where they are both drawn', () => {
  const rooms = (s) => s.own.file.hall.rooms.map((r) => corners(s, r));
  for (const a of rooms(KG)) for (const b of rooms(PY)) {
    for (const p of a) assert.ok(!inside(b, p), 'a corner of the Kajang hall lies in the Putrajaya hall');
    for (const p of b) assert.ok(!inside(a, p), 'a corner of the Putrajaya hall lies in the Kajang hall');
    // and not even crossing: the middles of the sides
    for (const [p, q] of a.map((p, i) => [p, a[(i + 1) % 4]])) assert.ok(!inside(b, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]));
  }
});

// The walls and floors of a hall are looked up in a circle round the station, `s.r + 5`, in x and in z (src/world/solids.js, near()).
// Further the player would stand at an invisible wall. Building the hall raises the circle (src/stations/hall.js): all rooms must lie inside.
test('every room of both halls lies where its walls and floors reach', () => {
  for (const s of [KG, PY]) {
    start(s);
    const reach = s.r + 5 - 1;
    for (const room of s.own.file.hall.rooms) {
      for (const [x, z] of [[room[0], room[2]], [room[0], room[3]], [room[1], room[2]], [room[1], room[3]]].map(([u, v]) => toWorld(s.st, u, v))) {
        assert.ok(Math.abs(x - s.x) <= reach && Math.abs(z - s.z) <= reach, `${s.name} (${s.st.codes && Object.values(s.st.codes)}): a corner of ${room} lies at ${(x - s.x).toFixed(1)}, ${(z - s.z).toFixed(1)} from the middle, the reach is ${reach.toFixed(1)}`);
      }
    }
  }
});

test('the way to The Exchange TRX leads west and ends at the mall, about 50 m from the plaza', () => {
  const room = planKG.rooms.find((r) => r[2] < -20), [u0, u1, v0] = room, [x, z] = toWorld(KG.st, (u0 + u1) / 2, v0);
  // The map's east front of the mall (OpenStreetMap way 863227716) runs from (867.3, 1652.2) to (874.8, 1686.3): the door is behind it.
  assert.ok(x < 868 && x > 830, `the door is at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  assert.ok(z > 1640 && z < 1680);
});

async function inAndDown(s, levels) {
  for (const i of s.exits.keys()) {
    for (const [id, level] of levels) {
      const game = start(s), { travel, guide, player } = game;
      await goIn(game, s, i);
      assert.ok(Math.abs(player.y - s.st.y - s.own.file.hall.y) < 0.3, 'people come into the hall first');
      guide.start(planner.routes({ station: s.st.id }, { station: id })[0]);
      await walk(game, () => { guide.update(1 / 30); return guide.target; }, () => travel.at?.s === s && travel.at.on, `from ${s.exits[i].name} to ${id}`, 120);
      assert.equal(travel.at.platform, level, `${s.name}: from ${s.exits[i].name} to ${id}`);
      assert.equal(game.asked.length, 0, 'no menu');
    }
  }
}

async function upAndOut(s) {
  for (const level of [0, 1]) {
    for (const [i, e] of s.exits.entries()) {
      const game = start(s), { travel, guide, player } = game;
      travel.placeBelow(s, level);
      travel.update(1 / 30, {});
      const route = planner.routes({ station: s.st.id }, { x: e.sx, z: e.sz, name: 'Test' })[0];
      guide.start(route, { whole: true });
      await walk(game, () => { guide.update(1 / 30); return guide.target; }, () => !travel.room, `from platform ${level} to ${e.name}`, 150);
      assert.ok(!world.underground && Math.hypot(player.x - e.sx, player.z - e.sz) < 1, `out at ${s.exits[i].name}`);
      assert.equal(game.asked.length, 0, 'no menu');
    }
  }
}

test('Kajang Line: in by both exits, through the gates, down to the platform the guide wants', async () => {
  // Platform 1 (towards Kajang) is the upper one, level 1; platform 2 (towards Kwasa Damansara) the lower one, level 0.
  await inAndDown(KG, [[named('Kajang', 'KG').id, 1], [named('Kwasa Damansara', 'KG').id, 0]]);
});

test('Kajang Line: up from both platforms, through the hall, and out by both exits', async () => {
  await upAndOut(KG);
});

test('Putrajaya Line: in by both exits, through the gates, down to the platform the guide wants', async () => {
  // Platform 3 (towards Putrajaya Sentral) is the upper one, level 0; platform 4 (towards Kwasa Damansara) the lower one, level 1.
  await inAndDown(PY, [[named('Putrajaya Sentral', 'PY').id, 0], [named('Kwasa Damansara', 'PY').id, 1]]);
});

test('Putrajaya Line: up from both platforms, through the hall, and out by both exits', async () => {
  await upAndOut(PY);
});

test('people can walk along the way to the mall to its glass doors, and back to the gates', async () => {
  const game = start(KG), { travel, player } = game;
  await goIn(game, KG, 0);
  const room = planKG.rooms.find((r) => r[2] < -20), [u0, u1, v0] = room, mid = (u0 + u1) / 2;
  // Through the mouth of the way, then along it to its end; then back to the gates in the north.
  const via = [toWorld(KG.st, mid, -5), toWorld(KG.st, mid, v0 + 1.2), toWorld(KG.st, mid, -5), toWorld(KG.st, 12, 0)];
  let i = 0;
  const near = ([x, z]) => Math.hypot(player.x - x, player.z - z) < 0.8;
  await walk(game, () => { if (near(via[i]) && i < via.length - 1) i++; return { x: via[i][0], z: via[i][1] }; }, () => i === via.length - 1 && near(via[i]), 'to the doors of the mall and back', 120);
  assert.ok(travel.room === KG);
});
