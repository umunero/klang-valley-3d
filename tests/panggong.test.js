// Jalan Panggong: what the file builds and what shared/stations.js changes in the map belong together. The numbers were measured in photos, see docs/places/jalanpanggong.md.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { ROAD, ZEBRA } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { SITES } from '../shared/stations.js';
import { opening, plate } from '../src/stations/kit/shapes.js';
import { card } from '../src/stations/kit/things.js';
import { BACK, FRONTS } from '../src/stations/panggong/plan.js';
import { EDGE, GABLE_EDGE, HEDGE, ROW, ROW_EDGE, TREES } from '../src/stations/panggong/street.js';
import { Signs } from '../src/transit/signs.js';
import { Build } from '../src/world/build.js';
import { decode } from '../src/world/tile.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url)), packs = new Set(JSON.parse(data('ground.json')).files);
const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(-2, 1, packs)}.bin`), -2, 1))), -2, 1);
const site = SITES.find((s) => s.id === 'panggong');
// How far a place is behind the front of a house (less than 0: before it), and how far along it.
const against = ([[ax, az], [bx, bz]], x, z) => { const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; return { back: (x - ax) * dz - (z - az) * dx, along: (x - ax) * dx + (z - az) * dz }; };
const before = ([[ax, az], [bx, bz]], along, out) => { const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; return [ax + dx * along - dz * out, az + dz * along + dx * out]; };
// Metres from the edge of the next road, less than 0 on it.
function road(x, z) {
  let least = Infinity;
  for (const e of tile.roads) {
    if (e.cls > ROAD.service || e.lift) continue;
    for (let i = 1; i < e.n; i++) {
      const [ax, az, bx, bz] = [0, 1, 2, 3].map((k) => e.pts[i * 2 - 2 + k] + (k % 2 ? tile.oz : tile.ox)), dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      least = Math.min(least, Math.hypot(ax + dx * t - x, az + dz * t - z) - e.width / 2);
    }
  }
  return least;
}

test('the bodies of the houses stand back as far as their fronts say', () => {
  const moved = new Map(site.corners.map(([from, to]) => [String(from), to]));
  for (const [n, front] of Object.entries(FRONTS)) {
    const want = n === '1' ? BACK.corner : n === '10' ? BACK.gable : BACK.row;
    for (const end of front) {
      const to = moved.get(String(end));
      assert.ok(to, `house ${n}: the corner ${end} is not in SITES`);
      const { back, along } = against(front, ...to), own = against(front, ...end).along;
      assert.ok(Math.abs(back - want) < 0.05, `house ${n}: ${back.toFixed(2)} m back, not ${want}`);
      assert.ok(Math.abs(along - own) < (n === '1' ? BACK.north + 0.1 : 0.35), `house ${n}: ${along - own} along`);
    }
  }
});

test('the pavements reach the kerb, and trees and hedge stand beside the road', () => {
  // Between the pavement and the road there may be the kerb of the city, 0.35 m wide, and nothing else.
  for (const [name, front, long, edge] of [['house 1', FRONTS[1], 34, EDGE], ['the row', ROW, 54, ROW_EDGE], ['house 10', FRONTS[10], 14, GABLE_EDGE]]) {
    for (let x = 2; x < long; x += 4) {
      const gap = road(...before(front, x, edge(x)));
      assert.ok(gap > -0.1 && gap < 0.46, `${name}, ${x} m along: the pavement ends ${gap.toFixed(2)} m from the road`);
    }
  }
  for (const x of TREES) assert.ok(road(...before(FRONTS[1], x, EDGE(x) - 0.85)) > 0.45, `the tree at ${x} m`);
  for (const [x, z] of HEDGE) assert.ok(road(x, z) > 0.4, `the hedge at ${z}`);
  for (const ring of site.floors) for (const [x, z] of ring) assert.ok(road(x, z) > -0.6, `the floor at ${x}, ${z}: ${road(x, z).toFixed(2)}`);
});

test('the yellow stripes lie between the kerbs', () => {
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
