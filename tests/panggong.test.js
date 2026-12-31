// Jalan Panggong: what the file builds and what shared/stations.js changes in the map belong together. The numbers were measured in photos, see docs/places/jalanpanggong.md.

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { flicker } from '../scripts/stations/faces.js';
import { ROAD, ZEBRA } from '../shared/kinds.js';
import { SITES } from '../shared/stations.js';
import panggong from '../src/stations/panggong.js';
import { opening, plate } from '../src/stations/kit/shapes.js';
import { card } from '../src/stations/kit/things.js';
import { BACK, FRONTS } from '../src/stations/panggong/plan.js';
import { EDGE, GABLE_EDGE, HEDGE, ROW, ROW_EDGE, TREES, YELLOWS } from '../src/stations/panggong/street.js';
import { Signs } from '../src/transit/signs.js';
import { Build } from '../src/world/build.js';
import { against, before, bodies, covered, cutBoards, faces, holes, land, painted, road, stands, tile } from './shapes.js';

const site = SITES.find((s) => s.id === 'panggong');

test('the bodies of the houses stand back as far as their fronts say', () => {
  for (const [n, front] of Object.entries(FRONTS)) {
    const want = n === '1' ? BACK.corner : n === '10' ? BACK.gable : BACK.row;
    for (const end of front) {
      const [, to] = site.corners.find(([from]) => Math.hypot(from[0] - end[0], from[1] - end[1]) < 0.55) ?? []; // house 9 is 0.5 m wider than on the map
      assert.ok(to, `house ${n}: the corner ${end} is not in SITES`);
      const { back, along } = against(front, ...to), own = against(front, ...end).along;
      assert.ok(Math.abs(back - want) < 0.05, `house ${n}: ${back.toFixed(2)} m back, not ${want}`);
      assert.ok(Math.abs(along - own) < (n === '1' ? BACK.north + 0.1 : 0.35), `house ${n}: ${along - own} along`);
    }
  }
});

test('the pavements reach the kerb, and trees and hedge stand beside the road', () => {
  // Between the pavement and the road there is the kerb, 0.35 m wide, and nothing else.
  for (const [name, front, long, edge] of [['house 1', FRONTS[1], 34, EDGE], ['the row', ROW, 54, ROW_EDGE], ['house 10', FRONTS[10], 14, GABLE_EDGE]]) {
    for (let x = 2; x < long; x += 4) {
      const gap = road(...before(front, x, edge(x)));
      assert.ok(gap > 0.27 && gap < 0.36, `${name}, ${x} m along: the pavement ends ${gap.toFixed(2)} m from the road`);
    }
  }
  for (const x of TREES) assert.ok(road(...before(FRONTS[1], x, EDGE(x) - 0.85)) > 0.45, `the tree at ${x} m`);
  for (const [x, z] of HEDGE) assert.ok(road(x, z) > 0.4, `the hedge at ${z}`);
  for (const [[x0, z0], [x1, z1]] of YELLOWS) for (const k of [0, 0.25, 0.5, 0.75, 1]) {
    const x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, d = -road(x, z);
    assert.ok(d > 0.15 && d < 0.45, `the yellow line at ${x.toFixed(1)}, ${z.toFixed(1)} is ${d.toFixed(2)} m inside the road`);
  }
  for (const ring of site.floors) for (const [x, z] of ring) assert.ok(road(x, z) > -0.6, `the floor at ${x}, ${z}: ${road(x, z).toFixed(2)}`);
});

test('where one piece of the road goes on as the next, no gap opens between them', () => {
  // The pieces of this street lie in one line, so its kerbs are straight. A wedge that opens at an angle is closed everywhere since 28 December 2026, see joints() in src/world/roads.js.
  const ends = [];
  for (const e of tile.roads) {
    if (e.cls > ROAD.service || e.lift) continue;
    for (const [at, open, i, m] of [[e.a, !e.ta, 0, 1], [e.b, !e.tb, e.n - 1, e.n - 2]]) {
      const dx = e.pts[i * 2] - e.pts[m * 2], dz = e.pts[i * 2 + 1] - e.pts[m * 2 + 1], l = Math.hypot(dx, dz);
      if (open) ends.push({ at, wide: e.width, x: tile.ox + e.pts[i * 2], z: tile.oz + e.pts[i * 2 + 1], dx: dx / l, dz: dz / l });
    }
  }
  let joints = 0;
  for (const [i, p] of ends.entries()) {
    const q = ends.find((r, k) => k > i && r.at === p.at);
    if (!q || Math.abs(p.x + 1611) > 12 || p.z < 1700 || p.z > 1826) continue;
    joints++;
    const gap = Math.min(p.wide, q.wide) * Math.tan(Math.asin(Math.min(1, Math.abs(p.dx * q.dz - p.dz * q.dx))) / 2);
    assert.ok(gap < 0.03, `at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} ${(gap * 100).toFixed(0)} cm are open`);
  }
  assert.ok(joints > 0);
});

test('the stripes lie between the kerbs', () => {
  const [[x, z, from, to]] = site.stripes, e = tile.roads.find((r) => r.flags & ZEBRA && Math.hypot(tile.ox + r.pts[0] - x, tile.oz + r.pts[1] - z) < 0.2);
  assert.deepEqual([e.ta, e.tb], [from, to]);
  const place = (d) => { for (let i = 1, left = d; i < e.n; i++) { const l = Math.hypot(e.pts[i * 2] - e.pts[i * 2 - 2], e.pts[i * 2 + 1] - e.pts[i * 2 - 1]); if (left <= l) return [0, 1].map((k) => (k ? tile.oz : tile.ox) + e.pts[i * 2 - 2 + k] + ((e.pts[i * 2 + k] - e.pts[i * 2 - 2 + k]) * left) / l); left -= l; } return null; };
  const long = Array.from({ length: e.n - 1 }, (_, i) => Math.hypot(e.pts[i * 2 + 2] - e.pts[i * 2], e.pts[i * 2 + 3] - e.pts[i * 2 + 1])).reduce((a, b) => a + b);
  for (const d of [from, long - to]) assert.ok(Math.abs(road(...place(d))) < 0.45, `${d} m along: ${road(...place(d)).toFixed(2)} m from the edge of the road`);
});

test('a wall with openings gets the light of the way it really faces', () => {
  const b = new Build(), a = 0.7;
  b.move = (x, y, z) => [x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)];
  plate(b, opening(0, 5, 0, 4), [opening(1, 2, 1, 3)]);
  assert.ok(b.idx.length > 0);
  for (let i = 0; i < b.dir.length; i += 4) for (const [k, v] of [-Math.sin(a), 0, Math.cos(a)].entries()) assert.ok(Math.abs(b.dir[i + k] / 127 - v) < 0.02);
});

test('leaves get their light from above and have no lamp of their own', () => {
  const signs = new Signs(), o = { signs, move: (x, y, z) => [x, y, z], part: () => [0, 0, 1, 1] };
  signs.add([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [0, 0, 1, 1]);
  card(o, 'grass', 0, 0, 0, 1, 1, 0.4, 0.2);
  const { attributes } = signs.mesh(new THREE.MeshBasicMaterial()).geometry;
  assert.deepEqual([...attributes.aGone.array], [0, 0, 0, 0, ...Array(8).fill(-1)]);
  for (let i = 4; i < 12; i++) assert.ok(attributes.normal.getY(i) > 0.5);
  assert.equal(attributes.normal.getY(0), 0);
});

test('whoever walks on the pavements stands on them, not in them', () => {
  const from = (front, xs, out) => xs.map((x) => before(front, x, out));
  const solids = stands(panggong, [
    ...from(FRONTS[1], [2, 6, 10, 14, 18, 22, 26, 30, 33], 1.95), ...from(FRONTS[1], [1.5], -5), ...from(FRONTS[1], [1.5], -20), ...from(ROW, [2, 8, 14, 20, 26, 32, 38, 44, 50], 1), ...from(ROW, [41, 47], -1.4),
    ...from(FRONTS[10], [2, 6, 10, 14], 0.8),
  ]);
  assert.equal(solids.kerb(-1612, 1760, land(-1612, 1760)), 0, 'not on the road');
});

test('no two surfaces lie in one place, or they flicker when somebody walks past', () => {
  for (const plain of [false, true]) {
    const all = faces(panggong, plain);
    assert.ok(all.length > 10000);
    assert.deepEqual(flicker(all, false, 0.002).map(({ what, size, at }) => `${what}, ${size.toFixed(2)} m² at ${(at[0] + panggong.x).toFixed(1)}, ${at[1].toFixed(1)}, ${(at[2] + panggong.z).toFixed(1)}`), []);
  }
});

test('nothing cuts through a sign or through the front of an air conditioner', () => {
  const { found, boards } = cutBoards(panggong);
  assert.ok(boards > 100);
  found.delete('clothes at -1603, 1747'); // their rail
  assert.deepEqual([...found], []);
});

test('no window and no board lies behind the wall that it belongs to', () => {
  const { all: city } = bodies(panggong, site);
  for (const plain of [false, true]) {
    const { found, seen } = painted(panggong, { city, plain });
    assert.ok(seen > 150);
    assert.deepEqual(found, []);
  }
});

test('nobody looks into a wall through its back, and no wall of the city comes through one of the street', () => {
  // From the pavements, the covered walkway and the road.
  const row = (from, to, step, out, front = ROW) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => before(front, from + i * step, out));
  const lane = [-15, -12, -9, -6, -3, 0].map((d) => [-1606 - d, 1803.6 + (d > -4 ? 0 : -d * 0.02)]); // between the houses 9 and 10
  const eyes = [...lane, ...row(1, 33, 4, 1.95, FRONTS[1]), ...row(1, 33, 4, 9, FRONTS[1]), ...row(1, 53, 2.6, 1), ...row(0, 54, 4.5, 8), ...row(38, 53, 2.5, -1.4), ...row(1, 17, 4, 1.3, FRONTS[10]), ...row(1, 17, 4, 7, FRONTS[10]), ...row(2, 16, 3.5, -1.4, FRONTS[10])];
  const { all: city } = bodies(panggong, site, [[-1590.2, 1817.4, 1]]); // the house in the lane behind house 10 hides the back of that one
  assert.equal(city.length, 16 * 10 + 3);
  for (const plain of [false, true]) {
    assert.deepEqual(holes(panggong, { city, fronts: FRONTS, eyes, plain }), []);
    assert.deepEqual(covered(panggong, { city, eyes, plain }), []);
  }
});
