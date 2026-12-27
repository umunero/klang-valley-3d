// The lines that part a ticket hall below the ground, rows of gates and fences (src/stations/hall/lines.js): where they stand, and which rooms hang
// together without them. Then the same for every station that has a hall: from inside the gates nobody comes out past them.
// Run: node --test tests/hall-lines.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { lanesOf } from '../src/stations/hall/fittings.js';
import { areas, besideOf, between, boxOf, endsOf, lanesIn, spotAt, within } from '../src/stations/hall/lines.js';

const across = { u: 28, v0: -2, v1: 4 }, along = { v: 5, u0: -30, u1: -20 };

test('a line lies across the hall or along it', () => {
  assert.deepEqual([boxOf(across), boxOf(along)], [[28, 28, -2, 4], [-30, -20, 5, 5]]);
  assert.deepEqual([endsOf(across), endsOf(along)], [[-2, 4], [-30, -20]]);
  assert.deepEqual([spotAt(across, 1, 0.5), spotAt(along, -25, 0.5)], [[28.5, 1], [-25, 5.5]]);
  assert.deepEqual([besideOf(across, 26, 100), besideOf(across, 30, 0), besideOf(along, 0, 4), besideOf(along, 0, 7)], [-2, 2, -1, 2]);
  assert.deepEqual([within(across, 0, 0), within(across, 0, 5), within(along, -25, 0), within(along, -10, 0)], [true, false, true, false]);
});

test('the lanes of a row are as far from each other everywhere, or the row says it by itself', () => {
  for (const row of [across, along]) {
    const { posts, lanes } = lanesIn(row), [from, to] = endsOf(row);
    assert.ok(lanes.length > 2 && posts.length === lanes.length + 1);
    assert.ok(posts.every((s) => s >= from && s <= to) && lanes.every((s, i) => s > posts[i] && s < posts[i + 1]));
  }
  const own = { ...along, posts: [-29.9, -28, -20.1], lanes: [-29, -24] };
  assert.deepEqual([lanesIn(own).posts, lanesIn(own).lanes], [own.posts, own.lanes]);
});

test('rooms that touch hang together, but not through gates or a fence, and not where only their corners meet', () => {
  const rooms = [[0, 10, 0, 10], [10, 20, 0, 10], [0, 10, 10, 20], [20, 30, 10, 20]], near = 10 / (1 + 7e-6); // the rows stand a hair before the edge
  assert.deepEqual(areas({ rooms }), [0, 0, 0, 3]);
  const row = { u: near, v0: 0, v1: 10 }, fence = { v: near, u0: 0, u1: 10 };
  assert.ok(between(row, rooms[0], rooms[1]) && !between(row, rooms[0], rooms[2]) && between(fence, rooms[0], rooms[2]) && !between(fence, rooms[0], rooms[1]));
  assert.equal(new Set(areas({ rooms, gates: [row] })).size, 3);
  assert.deepEqual(areas({ rooms, gates: [row] })[0], areas({ rooms, gates: [row] })[2]);
  assert.equal(new Set(areas({ rooms, gates: [row], fences: [fence] })).size, 4);
});

// ---------- the halls of the stations ----------

const folder = new URL('../src/stations/', import.meta.url), halls = [];
for (const file of fs.readdirSync(folder)) {
  if (!file.endsWith('.js') || ['index.js', 'parts.js', 'boards.js', 'hall.js'].includes(file)) continue;
  const { default: { id, hall } } = await import(new URL(file, folder));
  if (hall?.rooms) halls.push({ id, plan: hall });
}
// The room in which a place lies, and the one before stairs that lead out of it
const roomAt = ({ rooms }, u, v) => rooms.findIndex(([u0, u1, v0, v1]) => u >= u0 && u <= u1 && v >= v0 && v <= v1), before = ({ at: [u, v], dir: [du, dv] }) => [u - du * 0.5, v - dv * 0.5];

test('in every hall below the ground the gates part the platforms from the street', () => {
  assert.ok(halls.length >= 8 && halls.some(({ plan }) => plan.fences), halls.map((h) => h.id).join());
  for (const { id, plan } of halls) {
    const of = areas(plan), area = (u, v) => { const i = roomAt(plan, u, v); assert.ok(i >= 0, `${id}: no room at ${u}, ${v}`); return of[i]; };
    for (const line of [...plan.gates, ...(plan.fences ?? [])]) assert.ok(plan.rooms.some((r, i) => plan.rooms.some((q, k) => i !== k && between(line, r, q))), `${id}: ${JSON.stringify(boxOf(line))} does not stand where two rooms touch`);
    const paid = new Set(plan.wells.map(({ at }) => area(...at))), free = new Set(plan.exits.map((e) => area(...before(e))));
    for (const n of free) assert.ok(!paid.has(n), `${id}: a way out without gates`);
    for (const { at } of plan.shops) assert.ok(free.has(area(...at)), `${id}: a ticket machine behind the gates`);
  }
});

test('where the plan of a hall says where its gates stand, they stand there', () => {
  let n = 0;
  for (const { id, plan } of halls) for (const row of plan.gates.filter((g) => g.lanes)) {
    const [v0, v1] = endsOf(row), real = lanesOf({ v0, v1, wide: row.wide?.map((end) => end.replace('u', 'v')) }), says = `${id}, the row at ${row.u ?? row.v}`;
    assert.equal(row.lanes.length, real.lanes.length, says);
    row.lanes.forEach((s, i) => assert.ok(Math.abs((s.v ?? s) - real.lanes[i].v) < 0.02, `${says}: lane ${i}`));
    row.posts.forEach((s, i) => assert.ok(Math.abs(s - real.posts[i]) < 0.02, `${says}: machine ${i}`));
    n++;
  }
  assert.ok(n >= 2, `${n} rows`);
});
