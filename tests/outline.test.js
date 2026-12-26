// Floors and ceilings with any outline, with openings in them: see src/stations/hall/outline.js.

import assert from 'node:assert/strict';
import test from 'node:test';
import { clip, edges, pieces, spans, within } from '../src/stations/hall/outline.js';

const HALL = [[-46, -5], [-57, -15.8], [-94, -15.7], [-94, 5.9], [-31, 5.2], [-31, 4], [90, 2.3], [97, -12.4], [-1, -12.4], [-3.7, -10.1], [-13, -10.1], [-22, -18.9], [-25, -5]];
const WELL = [[25, -12.2], [37, -12.2], [37, -6.6], [25, -6.6]], BLOCK = [[-84, -3.5], [-78, -3.5], [-78, 2.5], [-84, 2.5]];

const area = (ring) => ring.reduce((sum, [u, v], i) => { const [p, q] = ring[(i + 1) % ring.length]; return sum + (u * q - p * v) / 2; }, 0);
const size = (list) => list.reduce((sum, ring) => sum + area(ring), 0);

test('a rectangle stays one piece', () => {
  assert.deepEqual(pieces([[[0, 0], [4, 0], [4, 3], [0, 3]]]), [[[0, 0], [4, 0], [4, 3], [0, 3]]]);
});

test('the pieces cover an outline with slanted walls, but not the openings in it', () => {
  const list = pieces([HALL, WELL, BLOCK]);
  assert.ok(Math.abs(size(list) - (Math.abs(area(HALL)) - Math.abs(area(WELL)) - Math.abs(area(BLOCK)))) < 1e-6, `${size(list)} m2`);
  for (const ring of list) assert.ok(ring.length === 4 && area(ring) > 0, 'four corners each, all turning the same way');
});

test('no place lies in two pieces, and every place of the hall in one', () => {
  const list = pieces([HALL, WELL, BLOCK]);
  for (let u = -99.03; u < 99; u += 1.7) {
    for (let v = -19.41; v < 7; v += 0.83) {
      const n = list.filter((ring) => within([ring], u, v)).length;
      assert.equal(n, within([HALL, WELL, BLOCK], u, v) ? 1 : 0, `${n} pieces at ${u.toFixed(2)}, ${v.toFixed(2)}`);
    }
  }
});

test('an opening that touches the wall leaves no slivers', () => {
  const list = pieces([[[0, 0], [10, 0], [10, 6], [0, 6]], [[2, 0], [5, 0], [5, 2], [2, 2]]]);
  assert.ok(Math.abs(size(list) - 54) < 1e-9);
  for (const ring of list) assert.ok(area(ring) > 0.01);
});

test('with a lap the pieces reach a little over each other, or one sees through the joints', () => {
  const list = pieces([HALL, WELL], 0.002), us = list.map(([[u0], [u1]]) => [u0, u1]);
  const joints = us.flat().filter((u, i, all) => all.filter((p) => Math.abs(p - u) < 1e-9).length > 1);
  assert.ok(us.some(([, u1]) => us.some(([u0]) => Math.abs(u1 - u0 - 0.004) < 1e-9)), 'two neighbours overlap by twice the lap');
  void joints;
});

test('the walls around a shape look into it, also around a block that stands in it', () => {
  for (const { a, b, n } of edges([HALL, BLOCK])) {
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    assert.ok(within([HALL, BLOCK], m[0] + n[0] * 0.05, m[1] + n[1] * 0.05), `inside at ${m}`);
    assert.ok(!within([HALL, BLOCK], m[0] - n[0] * 0.05, m[1] - n[1] * 0.05), `outside behind ${m}`);
    assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-9);
  }
  assert.equal(edges([HALL, BLOCK]).length, HALL.length + BLOCK.length);
});

test('a wall looks into the room also where a block stands before its middle', () => {
  const room = [[0, 0], [10, 0], [10, 6], [0, 6]], block = [[4, 0], [6, 0], [6, 2], [4, 2]];
  assert.deepEqual(edges([room, block]).find(({ ring, a, b }) => !ring && !a[1] && !b[1]).n, [0, 1]);
});

test('where stairs begin the wall has a gap, of just their width', () => {
  const gaps = [{ at: [60, 2.65], half: 1.5 }, { at: [-94, 0], half: 1 }];
  const all = edges([HALL]), cut = edges([HALL], gaps), long = (list) => list.reduce((s, { a, b }) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0);
  assert.ok(Math.abs(long(all) - long(cut) - 5) < 0.01, `${(long(all) - long(cut)).toFixed(3)} m are open`);
  assert.equal(cut.length, all.length + 2, 'a piece of the wall on both sides of each');
});

test('a part of a shape can be cut out along straight lines, also where the shape has several arms there', () => {
  // A comb with two teeth: cut above its back there are two pieces, joined only by a line without any width.
  const comb = [[0, 0], [10, 0], [10, 6], [7, 6], [7, 2], [3, 2], [3, 6], [0, 6]], teeth = clip(comb, { v0: 3 });
  assert.ok(Math.abs(size(pieces([teeth])) - 18) < 1e-9);
  for (const [u, v, there] of [[1, 4, true], [9, 4, true], [5, 4, false], [1, 1, false]]) assert.equal(within([teeth], u, v), there, `${u}, ${v}`);
  assert.ok(Math.abs(size(pieces([comb, teeth])) - (size(pieces([comb])) - 18)) < 1e-9, 'and the rest without it');
  assert.ok(Math.abs(size(pieces([clip(comb, { u0: 2, u1: 8, v0: 1, v1: 4 })])) - (6 + 2 + 2)) < 1e-9);
  assert.deepEqual(clip(comb, { u0: 20 }), []);
});

test('each wall knows the ring it belongs to', () => {
  const list = edges([[[0, 0], [10, 0], [10, 8], [0, 8]], [[4, 3], [6, 3], [6, 5], [4, 5]]]);
  assert.deepEqual(list.map((e) => e.ring), [0, 0, 0, 0, 1, 1, 1, 1]);
});

test('an opening at a wall has no side there: that is the wall of the room', () => {
  const room = [[0, 0], [10, 0], [10, 8], [0, 8]], well = [[2, 0], [5, 0], [5, 3], [2, 3]], own = edges([room, well]).filter((e) => e.ring === 1);
  assert.equal(own.length, 3);
  assert.ok(own.every(({ a, b }) => a[1] + b[1] > 0));
});

test('where only a part of its side lies at a wall, the opening has a side beside that wall, and none in it', () => {
  const room = [[0, 0], [5, 0], [5, 2], [10, 2], [10, 8], [0, 8]], well = [[2, 0], [5, 0], [5, 6], [2, 6]], own = edges([room, well]).filter((e) => e.ring === 1);
  assert.deepEqual(own.map(({ a, b }) => [a, b]), [[[5, 2], [5, 6]], [[5, 6], [2, 6]], [[2, 6], [2, 0]]]);
  assert.deepEqual(own[0].n, [1, 0]);
  const all = edges([room, well], [{ at: [5, 4], half: 0.5 }]).filter((e) => e.ring === 1 && e.a[0] === 5 && e.b[0] === 5); // somebody steps off there
  assert.deepEqual(all.map(({ a, b }) => [a[1], b[1]]), [[2, 3.5], [4.5, 6]]);
});

test('each wall knows how its ring goes on: round a corner that stands out, into a corner of the room, or not at all', () => {
  const room = [[0, 0], [5, 0], [5, 2], [10, 2], [10, 8], [0, 8]], well = [[2, 0], [5, 0], [5, 6], [2, 6]], turns = (list, ring) => list.filter((e) => e.ring === ring).map((e) => e.turn);
  const all = edges([room, well]), of = (from, to) => all.find(({ a, b }) => `${a} ${b}` === `${from} ${to}`).turn;
  assert.deepEqual(of([5, 2], [10, 2]), [1, -1]);
  assert.deepEqual(of([10, 2], [10, 8]), [-1, -1]);
  assert.deepEqual(turns(all, 1), [[0, 1], [1, 1], [1, 0]]); // from the wall of the room round both corners and back to it
  assert.deepEqual(turns(edges([room, well], [{ at: [5, 4], half: 0.5 }]), 1), [[0, 0], [0, 1], [1, 1], [1, 0]]); // where somebody steps off it ends
});

test('from wall to wall across a shape at one place', () => {
  const round = (list) => list.map((pair) => pair.map((v) => Math.round(v * 100) / 100 + 0));
  const room = [[0, 0], [10, 0], [10, 8], [0, 4]], well = [[2, 1], [5, 1], [5, 3], [2, 3]];
  assert.deepEqual(round(spans([room, well], 3)), [[0, 1], [3, 5.2]]);
  assert.deepEqual(round(spans([room, well], 7.5)), [[0, 7]]);
  assert.deepEqual(spans([room, well], 12), []);
});
