// Jalan Panggong: what the file builds and what shared/stations.js changes in the map belong together. The numbers were measured in photos, see docs/places/jalanpanggong.md.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { cross, dot, flicker, minus } from '../scripts/stations/faces.js';
import { whole } from '../src/core/chores.js';
import { ROAD, ZEBRA } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { SITES } from '../shared/stations.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import panggong from '../src/stations/panggong.js';
import { opening, plate } from '../src/stations/kit/shapes.js';
import { LEAVES, card } from '../src/stations/kit/things.js';
import { BACK, FRONTS } from '../src/stations/panggong/plan.js';
import { EDGE, GABLE_EDGE, HEDGE, ROW, ROW_EDGE, TREES, YELLOWS } from '../src/stations/panggong/street.js';
import { Signs } from '../src/transit/signs.js';
import { Build } from '../src/world/build.js';
import { Solids } from '../src/world/solids.js';
import { decode } from '../src/world/tile.js';
import { underfoot } from '../src/world/underfoot.js';
import { raysOf } from './rays.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url)), grid = JSON.parse(data('ground.json')), packs = new Set(grid.files);
const heights = zlib.gunzipSync(data('ground.bin')), terrain = new Terrain(grid, unpackHeights(new Int16Array(heights.buffer, heights.byteOffset, heights.length / 2), grid.cols));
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

// Every triangle of the street as scripts/stations/faces.js wants it. Boards have no paint, but the name of their picture.
function faces(plain) {
  const all = [], { x: ox, z: oz } = panggong, part = (name) => Object.assign([0, 0, 1, 1, 0], { name }), ground = (x, z) => terrain.at(x, z);
  const add = (pts, paint, kind, light, board) => {
    const e = minus(pts[1], pts[0]), g = minus(pts[2], pts[0]), n = cross(e, g), l = Math.hypot(...n), of = (k) => pts.map((p) => p[k]);
    if (l < 2e-4) return;
    const unit = n.map((v) => v / l);
    all.push({ pts, e, g, n: unit, far: dot(unit, pts[0]), both: false, paint, kind, light, board, low: [0, 1, 2].map((k) => Math.min(...of(k))), top: [0, 1, 2].map((k) => Math.max(...of(k))) });
  };
  for (const make of ['far', 'near']) {
    const b = new Build(), at = (i) => [b.pos[i * 3] - ox, b.pos[i * 3 + 1], b.pos[i * 3 + 2] - oz];
    // A picture without a name is a part of one: only the leaves of the hedge are such parts.
    const signs = { add: (corners, { name = 'hedge' }) => { const [p, q, r, s] = corners.map(([x, y, z]) => [x - ox, y, z - oz]); for (const three of [[p, q, r], [p, r, s]]) add(three, null, -1, [0, 0, 0], name); } };
    for (const _ of panggong[make]({ b, g: b, signs, plain, part, ground, move: (...p) => p, wall() {} }));
    for (let i = 0; i < b.idx.length; i += 3) {
      const [k, m, n] = b.idx.slice(i, i + 3), paint = b.paint.slice(k * 4, k * 4 + 4);
      add([at(k), at(m), at(n)], paint, b.info[k * 4] % 128, [b.info[k * 4 + 1], b.info[k * 4 + 2], paint[3]]);
    }
  }
  return all;
}

test('whoever walks on the pavements stands on them, not in them', () => {
  const solids = new Solids({ terrain, near: [], tiles: new Map(), underground: false }), b = new Build(), is = (t, x, z) => {
    const [p, q, r] = t.pts, [u, v, w] = [[p, q], [q, r], [r, p]].map(([a, c]) => (c[0] - a[0]) * (z - a[2]) - (c[2] - a[2]) * (x - a[0]));
    return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0);
  };
  for (const _ of panggong.far({ b, g: b, signs: { add() {} }, plain: false, part: () => [0, 0, 1, 1, 0], ground: (x, z) => terrain.at(x, z), move: (...p) => p, wall() {} }));
  solids.add(panggong.x, panggong.z, panggong.r, [], [], [], [], [], whole(underfoot(b, 0, 0, 0, { land: (x, z) => terrain.at(x, z) })).raised);
  const flat = faces(false).filter((t) => t.n[1] > 0.98), from = (front, xs, out) => xs.map((x) => before(front, x, out));
  const places = [...from(FRONTS[1], [2, 6, 10, 14, 18, 22, 26, 30, 33], 1.95), ...from(FRONTS[1], [1.5], -5), ...from(FRONTS[1], [1.5], -20), ...from(ROW, [2, 8, 14, 20, 26, 32, 38, 44, 50], 1), ...from(ROW, [41, 47], -1.4), ...from(FRONTS[10], [2, 6, 10, 14], 0.8)];
  for (const [x, z] of places) {
    const land = terrain.at(x, z), up = flat.filter((t) => is(t, x - panggong.x, z - panggong.z)).map((t) => t.far / t.n[1] - (t.n[0] * (x - panggong.x) + t.n[2] * (z - panggong.z)) / t.n[1] - land).filter((h) => h < 0.3), drawn = Math.max(...up);
    assert.ok(drawn > 0.05 && Math.abs(solids.kerb(x, z, land) - drawn) < 0.02, `at ${x.toFixed(1)}, ${z.toFixed(1)}: drawn ${drawn.toFixed(3)} m high, the feet at ${solids.kerb(x, z, land).toFixed(3)} m`);
  }
  assert.equal(solids.kerb(-1612, 1760, terrain.at(-1612, 1760)), 0, 'not on the road');
});

test('no two surfaces lie in one place, or they flicker when somebody walks past', () => {
  for (const plain of [false, true]) {
    const all = faces(plain);
    assert.ok(all.length > 10000);
    assert.deepEqual(flicker(all, false, 0.002).map(({ what, size, at }) => `${what}, ${size.toFixed(2)} m² at ${(at[0] + panggong.x).toFixed(1)}, ${at[1].toFixed(1)}, ${(at[2] + panggong.z).toFixed(1)}`), []);
  }
});

test('nothing cuts through a sign or through the front of an air conditioner', () => {
  // Does the line from p to q go through the triangle t, more than only touching its edge?
  const through = (p, q, t) => {
    const d = minus(q, p), n = cross(d, t.g), det = dot(t.e, n), s = minus(p, t.pts[0]), m = cross(s, t.e), u = dot(s, n) / det, v = dot(d, m) / det, k = dot(t.g, m) / det;
    return Math.abs(det) > 1e-9 && u > 0.01 && v > 0.01 && u + v < 0.99 && k > 0.01 && k < 0.99;
  };
  const cuts = (a, b) => [0, 1, 2].some((i) => through(a.pts[i], a.pts[(i + 1) % 3], b)), near = (a, b) => [0, 1, 2].every((k) => a.low[k] < b.top[k] && b.low[k] < a.top[k]);
  const all = faces(false), found = new Set(), boards = all.filter((t) => t.board && !(t.board in LEAVES));
  assert.ok(boards.length > 100);
  for (const t of boards) for (const w of all) if (!w.board && near(t, w) && (cuts(t, w) || cuts(w, t))) found.add(`${t.board} at ${(t.pts[0][0] + panggong.x).toFixed(0)}, ${(t.pts[0][2] + panggong.z).toFixed(0)}`);
  found.delete('clothes at -1603, 1747'); // their rail
  assert.deepEqual([...found], []);
});

// The walls and the flat tops of the houses that the city draws behind the fronts, as faces() gives them. Their floor lies half way between their lowest and their highest corner, see buildings.js.
function bodies() {
  const all = [], { x: ox, z: oz } = panggong, corners = (ring) => Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2] + tile.ox, ring[i * 2 + 1] + tile.oz]);
  const add = (...pts) => { const e = minus(pts[1], pts[0]), g = minus(pts[2], pts[0]), n = cross(e, g), l = Math.hypot(...n), of = (k) => pts.map((p) => p[k]); if (l > 2e-4) all.push({ pts, e, g, n: n.map((v) => v / l), low: [0, 1, 2].map((k) => Math.min(...of(k))), top: [0, 1, 2].map((k) => Math.max(...of(k))) }); };
  for (const b of tile.buildings) {
    const whole = corners(b.whole ?? b.rings[0]), [x, z] = [0, 1].map((k) => whole.reduce((v, p) => v + p[k] / whole.length, 0));
    if (!site.tall.some(([a, c, r]) => Math.hypot(a - x, c - z) < r)) continue;
    const land = whole.map(([a, c]) => terrain.at(a, c)), top = (Math.min(...land) + Math.max(...land)) / 2 + b.h, foot = Math.min(...land) - 0.5, ring = corners(b.rings[0]).map(([a, c]) => [a - ox, c - oz]);
    if (ring.reduce((v, [a, c], i) => { const [d, e] = ring[(i + 1) % ring.length]; return v + a * e - d * c; }, 0) > 0) ring.reverse(); // so that the walls look outwards
    ring.forEach(([a, c], i) => { const [d, e] = ring[(i + 1) % ring.length]; add([a, foot, c], [d, foot, e], [d, top, e]); add([a, foot, c], [d, top, e], [a, top, c]); });
    for (let i = 2; i < ring.length; i++) add([ring[0][0], top, ring[0][1]], [ring[i - 1][0], top, ring[i - 1][1]], [ring[i][0], top, ring[i][1]]);
  }
  assert.equal(all.length, 15 * 10 + 3);
  return all;
}

test('nobody looks into a wall through its back', () => {
  // Looks around from the pavements, the covered walkway and the road. What one meets first has to be the front of something: backs are not drawn, there one sees through the house.
  const row = (from, to, step, out, front = ROW) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => before(front, from + i * step, out)), STEP = Math.PI / 60;
  const lane = [-15, -12, -9, -6, -3, 0].map((d) => [-1606 - d, 1803.6 + (d > -4 ? 0 : -d * 0.02)]); // between the houses 9 and 10
  const eyes = [...lane, ...row(1, 33, 4, 1.95, FRONTS[1]), ...row(1, 33, 4, 9, FRONTS[1]), ...row(1, 53, 2.6, 1), ...row(0, 54, 4.5, 8), ...row(38, 53, 2.5, -1.4), ...row(1, 17, 4, 1.3, FRONTS[10]), ...row(1, 17, 4, 7, FRONTS[10]), ...row(2, 16, 3.5, -1.4, FRONTS[10])];
  const long = Object.fromEntries(Object.entries(FRONTS).map(([n, [a, b]]) => [n, Math.hypot(b[0] - a[0], b[1] - a[1])])), city = bodies();
  for (const plain of [false, true]) {
    const meets = raysOf([...city, ...faces(plain).filter((t) => !t.board)]), found = new Set();
    // The back that one sees first in this direction, if there is one: [how far, in which house, how far along it].
    const hole = (eye, dir) => {
      const [first] = meets(eye, dir);
      if (!first || first[2]) return null;
      const p = eye.map((v, k) => v + dir[k] * first[0]), [x, z] = [p[0] + panggong.x, p[2] + panggong.z], n = Object.keys(FRONTS).find((k) => { const { back, along } = against(FRONTS[k], x, z); return along > -0.3 && along < long[k] + 0.3 && back < 13; }); // so deep are the parts of the file
      if (!n || p[1] < terrain.at(x, z)) return null;
      if (meets(p.map((v, k) => v - first[1].n[k] * 0.12), first[1].n).some(([far, , front]) => front && far < 0.1205)) return null; // the back of something thin, such as a cloth
      return [first[0], n, `house ${n}, ${against(FRONTS[n], x, z).along.toFixed(0)} m along, ${(p[1] - terrain.at(x, z)).toFixed(0)} m high`];
    };
    for (const [x, z] of eyes) {
      const eye = [x - panggong.x, terrain.at(x, z) + 1.7, z - panggong.z];
      for (let up = -0.3; up < 1.2; up += STEP) for (let turn = 0.01; turn < Math.PI * 2; turn += STEP) {
        const c = Math.cos(up), s = Math.sin(up), dir = [Math.cos(turn) * c, s, Math.sin(turn) * c], one = hole(eye, dir);
        if (!one) continue;
        // Only a hole that is as wide as a hand in all directions counts.
        const by = 0.09 / one[0], side = [-Math.sin(turn), 0, Math.cos(turn)], top = [-Math.cos(turn) * s, c, -Math.sin(turn) * s];
        if ([[by, 0], [-by, 0], [0, by], [0, -by]].every(([a, b]) => hole(eye, dir.map((v, k) => v + side[k] * a + top[k] * b)))) found.add(one[2]);
      }
    }
    assert.deepEqual([...found], []);
  }
});
