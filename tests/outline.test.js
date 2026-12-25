// Floors and ceilings with any outline, with openings in them: see src/stations/hall/outline.js.

import assert from 'node:assert/strict';
import test from 'node:test';
import { edges, pieces, within } from '../src/stations/hall/outline.js';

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

test('where stairs begin the wall has a gap, of just their width', () => {
  const gaps = [{ at: [60, 2.65], half: 1.5 }, { at: [-94, 0], half: 1 }];
  const all = edges([HALL]), cut = edges([HALL], gaps), long = (list) => list.reduce((s, { a, b }) => s + Math.hypot(b[0] - a[0], b[1] - a[1]), 0);
  assert.ok(Math.abs(long(all) - long(cut) - 5) < 0.01, `${(long(all) - long(cut)).toFixed(3)} m are open`);
  assert.equal(cut.length, all.length + 2, 'a piece of the wall on both sides of each');
});
