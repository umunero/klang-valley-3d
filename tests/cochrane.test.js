// Cochrane: the hall walked through with the real player, guide and stations: in by both exits, down to the island platform, up again and out;
// the long way to MyTOWN and IKEA Cheras to its glass doors.

import assert from 'node:assert/strict';
import test from 'node:test';
import cochrane, { columns } from '../src/stations/cochrane.js';
import { hall as plan } from '../src/stations/cochrane/hall.js';
import { toWorld } from '../shared/station.js';
import { city } from './hallwalk.js';

const { network, planner, world, by, named, start, walk, goIn } = city(cochrane);
const KG = by('KG21');

test('Cochrane has a hall of its own and the exits of the data', () => {
  assert.equal(KG.own.file, cochrane);
  assert.ok(KG.own.file.hall === plan);
  assert.deepEqual(KG.exits.map((e) => e.name).sort(), ['A', 'B']);
  // OpenStreetMap, 25 December 2026: "Pintu B" at (1289, 2862) is 4 m from the exit of the data.
  const b = KG.exits.find((e) => e.name === 'B');
  assert.ok(Math.hypot(b.x - 1289, b.z - 2862) < 5);
});

test('every board of the hall and the exits is in the sheet of the file', () => {
  const names = [...plan.wells, ...plan.exits].map((e) => e.board);
  for (const x of plan.boards) names.push(x.board, ...(x.rear ? [x.rear] : []));
  for (const name of names) assert.ok(name in cochrane.boards, name);
});

test('the hall is more than 7 m over the rails and under the street', () => {
  const floor = KG.st.y + plan.y;
  assert.ok(floor - KG.st.y > 7, 'more than 7 m over the rails');
  for (const e of KG.exits) assert.ok(world.terrain.at(e.x, e.z) - (floor + plan.high) > 1, `${e.name}: the ceiling is under the street`);
});

// The walls and floors of a hall are looked up in a circle round the station, `s.r + 5`, in x and in z (src/world/solids.js, near()).
// Further the player would stand at an invisible wall. Building the hall raises the circle (src/stations/hall.js): all rooms must lie inside.
test('every room of the hall lies where its walls and floors reach', () => {
  start(KG);
  const reach = KG.r + 5 - 1;
  for (const room of plan.rooms) {
    for (const [x, z] of [[room[0], room[2]], [room[0], room[3]], [room[1], room[2]], [room[1], room[3]]].map(([u, v]) => toWorld(KG.st, u, v))) {
      assert.ok(Math.abs(x - KG.x) <= reach && Math.abs(z - KG.z) <= reach, `a corner of ${room} lies at ${(x - KG.x).toFixed(1)}, ${(z - KG.z).toFixed(1)} from the middle, the reach is ${reach.toFixed(1)}`);
    }
  }
});

test('the way to MyTOWN leads away from the gates, behind a free hall that is 30 m long, and is more than 100 m long', () => {
  const way = plan.rooms.find((r) => r[2] > 0), gates = plan.gates[0].u;
  assert.ok(way[0] > gates + 20 && way[1] - way[0] > 100, `${way}`);
});

test('in by both exits, through the gates, down to the island platform', async () => {
  for (const i of KG.exits.keys()) {
    for (const name of ['Kajang', 'Kwasa Damansara']) {
      const game = start(KG), { travel, guide, player } = game;
      await goIn(game, KG, i);
      assert.ok(Math.abs(player.y - KG.st.y - plan.y) < 0.3, 'people come into the hall first');
      guide.start(planner.routes({ station: KG.st.id }, { station: named(name, 'KG').id })[0]);
      await walk(game, () => { guide.update(1 / 30); return guide.target; }, () => travel.at?.s === KG && travel.at.on, `from ${KG.exits[i].name} to ${name}`, 120);
      assert.equal(travel.at.platform, 0);
      assert.equal(game.asked.length, 0, 'no menu');
    }
  }
});

test('up from the platform, through the hall, and out by both exits', async () => {
  for (const [i, e] of KG.exits.entries()) {
    const game = start(KG), { travel, guide, player } = game;
    travel.placeBelow(KG, 0);
    travel.update(1 / 30, {});
    const route = planner.routes({ station: KG.st.id }, { x: e.sx, z: e.sz, name: 'Test' })[0];
    guide.start(route, { whole: true });
    await walk(game, () => { guide.update(1 / 30); return guide.target; }, () => !travel.room, `from the platform to ${e.name}`, 150);
    assert.ok(!world.underground && Math.hypot(player.x - e.sx, player.z - e.sz) < 1, `out at ${KG.exits[i].name}`);
    assert.equal(game.asked.length, 0, 'no menu');
  }
});

test('people can walk the whole way to the glass doors of MyTOWN and back to the gates', async () => {
  const game = start(KG), { travel, player } = game;
  await goIn(game, KG, KG.exits.findIndex((e) => e.name === 'A'));
  // Round the foot of the stairs of exit A (in the middle of the room), then along the tunnel to its end, and back to the gates.
  const way = plan.rooms.find((r) => r[2] > 0), mid = (way[2] + way[3]) / 2;
  const via = [toWorld(KG.st, 27, mid), toWorld(KG.st, 42, mid), toWorld(KG.st, way[1] - 1.2, mid), toWorld(KG.st, 42, mid), toWorld(KG.st, 27, mid), toWorld(KG.st, 12, 0)];
  let i = 0;
  const near = ([x, z]) => Math.hypot(player.x - x, player.z - z) < 0.8;
  await walk(game, () => { if (near(via[i]) && i < via.length - 1) i++; return { x: via[i][0], z: via[i][1] }; }, () => i === via.length - 1 && near(via[i]), 'to the doors of MyTOWN and back', 240);
  assert.ok(travel.room === KG);
});

test('the columns of the platform are where the shared code puts them, and none stands beside the escalators', () => {
  const list = columns(51);
  assert.ok(list.length >= 8 && list.every((u) => Math.abs(Math.abs(u) - 13) >= 7.5));
});
