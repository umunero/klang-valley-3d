// A way on foot may lead through a building of the map: `through` in shared/stations.js cuts it open there, and all the rest of it
// stays as it was, in its height, its look and its walls. Run: node --test tests/through.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { STYLE } from '../shared/kinds.js';
import { mend } from '../shared/stations.js';
import { buildBuildings } from '../src/world/buildings.js';
import { beyond, rimOf } from '../src/world/tile.js';

const OX = 3000, OZ = -2000, GROUND = 40, H = 20;
const land = { at: (x) => GROUND + (x - OX - 100) * 0.02 }; // it rises to the east
const block = (x0, z0, x1, z1, more = {}) => ({ style: STYLE.office, pitched: false, h: H, min: 0, rings: [Float32Array.of(x0, z0, x1, z0, x1, z1, x0, z1)], ...more });
const tile = (...buildings) => ({ tx: 3, tz: -2, ox: OX, oz: OZ, buildings, roads: [], areas: [], rivers: [], columns: [] });
const cut = (t, ...ways) => mend(t, [{ through: ways.map(([x0, z0, x1, z1, ...rest]) => [x0 + OX, z0 + OZ, x1 + OX, z1 + OZ, ...rest]) }]);

const within = (ring, x, z) => {
  let odd = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) if (ring[i + 1] > z !== ring[j + 1] > z && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) odd = !odd;
  return odd;
};
// How far along a line the first triangle of a mesh is: 1 is its end, and more than that lies behind it.
function hit({ pos, idx }, a, b) {
  const d = b.map((v, i) => v - a[i]);
  let best = Infinity;
  for (let i = 0; i < idx.length; i += 3) {
    const [p, q, r] = [0, 1, 2].map((k) => [0, 1, 2].map((c) => pos[idx[i + k] * 3 + c])), e = q.map((v, c) => v - p[c]), f = r.map((v, c) => v - p[c]);
    const cross = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], dot = (m, n) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2];
    const h = cross(d, f), det = dot(e, h);
    if (Math.abs(det) < 1e-9) continue;
    const s = a.map((v, c) => v - p[c]), u = dot(s, h) / det, g = cross(s, e), v = dot(d, g) / det, t = dot(f, g) / det;
    if (u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < best) best = t;
  }
  return best;
}
const same = (p, q) => p === q || Math.abs(p - q) < 1e-4;
const built = (t, walls = null) => buildBuildings(t, land, 2, walls);

test('a building that a way leads through is open there, from its floor to its roof', () => {
  const before = built(tile(block(100, 100, 140, 160))), after = built(cut(tile(block(100, 100, 140, 160)), [90, 120, 150, 130, 3, 46, 50]));
  // Along the way, at the height of a head and close to its sides, floor and roof
  const l = Math.hypot(60, 10), side = (x, z, v) => [x - (10 / l) * v, z + (60 / l) * v];
  for (const v of [-2.9, 0, 2.9]) for (const y of [46.1, 48, 49.9]) {
    const [a, b] = [side(90, 120, v), side(150, 130, v)], line = [[a[0], y, a[1]], [b[0], y, b[1]]];
    assert.ok(hit(before, ...line) < 1, 'without the way there is a wall');
    assert.ok(hit(after, ...line) > 1, `something stands in the way ${v} m from its middle, at ${y} m`);
  }
  // A step beside, above or below of it the walls stand as before.
  for (const [v, y] of [[-3.1, 48], [3.1, 48], [0, 45.9], [0, 50.1]]) {
    const [a, b] = [side(90, 120, v), side(150, 130, v)], line = [[a[0], y, a[1]], [b[0], y, b[1]]];
    assert.ok(same(hit(after, ...line), hit(before, ...line)), `${v} m from its middle, at ${y} m`);
  }
});

test('the rest of it is as high as before, and looks the same', () => {
  const whole = tile(block(100, 100, 140, 160)), pieces = cut(tile(block(100, 100, 140, 160)), [90, 120, 150, 130, 3, 46, 50]);
  assert.ok(pieces.buildings.length > 1);
  const a = built(whole), b = built(pieces), top = (m) => Math.max(...m.pos.filter((_, i) => i % 3 === 1)), low = (m) => Math.min(...m.pos.filter((_, i) => i % 3 === 1));
  assert.ok(Math.abs(top(a) - top(b)) < 1e-4 && Math.abs(low(a) - low(b)) < 1e-4, `${top(a)}, ${top(b)}`);
  // From far above and from all sides one meets the same walls and the same roof.
  for (let i = 0; i < 40; i++) {
    const x = 101 + (i * 7.3) % 38, z = 101 + (i * 11.7) % 58, eye = [120 + Math.cos(i) * 90, GROUND + 5 + (i % 9) * 6, 130 + Math.sin(i) * 90];
    assert.ok(same(hit(a, [x, 200, z], [x, 0, z]), hit(b, [x, 200, z], [x, 0, z])), `the roof at ${x}, ${z}`);
    const to = [x, eye[1], z], [p, q] = [hit(a, eye, to), hit(b, eye, to)], at = [eye[0] + (to[0] - eye[0]) * p, eye[2] + (to[2] - eye[2]) * p];
    if (Math.abs((at[1] - 120) * 60 - (at[0] - 90) * 10) / Math.hypot(60, 10) < 3.2 && eye[1] > 45.9 && eye[1] < 50.1) continue; // through the opening
    assert.ok(same(p, q), `from ${eye.map((v) => v.toFixed(0))}: ${p}, ${q}`);
  }
  // The colour and the kind of house are in the first numbers of every corner.
  const looks = (m) => new Set(Array.from({ length: m.pos.length / 3 }, (_, i) => [...m.b.slice(i * 8, i * 8 + 6)].join()));
  for (const look of looks(b)) assert.ok(looks(a).has(look), `a new look: ${look}`);
});

test('in the street one still bumps into its walls, on the way one does not', () => {
  const walls = [];
  built(cut(tile(block(100, 100, 140, 160)), [90, 120, 150, 130, 3, 46, 50]), walls);
  const crossed = (z, y) => { // on a line to the east
    let n = 0;
    for (let i = 0; i < walls.length; i += 6) {
      const [ax, az, bx, bz, lo, hi] = walls.slice(i, i + 6), t = (z - az) / (bz - az), x = ax + (bx - ax) * t;
      if (t >= 0 && t < 1 && x > 90 && x < 150 && y > lo && y < hi) n++;
    }
    return n;
  };
  for (const z of [110, 125, 150]) assert.ok(crossed(z, 41.5) >= 2, `in the street at ${z}`);
  let free = 0;
  for (let i = 0; i < walls.length; i += 6) {
    const [ax, az, bx, bz, lo, hi] = walls.slice(i, i + 6);
    if (hi < 46.01 || lo > 49.99) continue;
    for (let k = 0; k <= 10; k++) {
      const x = ax + ((bx - ax) * k) / 10, z = az + ((bz - az) * k) / 10, v = ((z - 120) * 60 - (x - 90) * 10) / Math.hypot(60, 10);
      assert.ok(Math.abs(v) > 2.99, `a wall at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      free++;
    }
  }
  assert.ok(free > 0);
});

test('a building beside the way is left alone, also one that only touches it, and one with a courtyard keeps it', () => {
  const beside = block(100, 100, 140, 116), yard = block(100, 100, 160, 160, { rings: [Float32Array.of(100, 100, 160, 100, 160, 160, 100, 160), Float32Array.of(110, 140, 110, 150, 150, 150, 150, 140)] });
  const t = cut(tile(beside, yard), [90, 119, 170, 119, 3, 46, 50]);
  assert.equal(t.buildings[0], beside);
  const pieces = t.buildings.slice(1);
  assert.ok(pieces.length >= 3);
  // Ground that was covered is covered, and the courtyard is open.
  const covers = (x, z) => pieces.some(({ rings: [outer, ...holes] }) => within(outer, x, z) && !holes.some((r) => within(r, x, z)));
  for (const [x, z, on] of [[130, 145, false], [130, 130, true], [130, 119, true], [130, 105, true], [105, 145, true], [170, 119, false]]) assert.equal(covers(x, z), on, `${x}, ${z}`);
});

test('two ways through one building, one behind the other', () => {
  const t = cut(tile(block(100, 100, 160, 160)), [90, 130, 130, 130, 4, 46, 52], [130, 130, 130, 170, 3, 46, 50]), m = built(t);
  assert.ok(hit(m, [90, 48, 131], [129, 48, 131]) > 1);
  assert.ok(hit(m, [129, 48, 131], [129, 48, 170]) > 1);
  assert.ok(hit(m, [129, 51, 131], [129, 51, 170]) < 1, 'the second one is lower');
});

test('a block that stands on posts is cut open, too, and none of its posts stands in the way', () => {
  const raised = () => tile(block(100, 100, 150, 160, { h: 12, min: 8 })), way = [90, 130, 160, 130, 4, 0, 50.5], m = built(cut(raised(), way)), whole = built(raised());
  const posts = (mesh) => { // how many there are: each has walls that go down to the ground
    const at = new Set();
    for (let i = 0; i < mesh.pos.length; i += 3) if (mesh.pos[i + 1] < 42) at.add(`${Math.round(mesh.pos[i] / 1.5)}, ${Math.round(mesh.pos[i + 2] / 1.5)}`);
    return at.size;
  };
  assert.ok(posts(whole) >= 4 && posts(m) >= 2, `${posts(whole)} posts, now ${posts(m)}`);
  for (let i = 0; i < m.idx.length; i += 3) {
    const p = [0, 1, 2].map((k) => [0, 1, 2].map((c) => m.pos[m.idx[i + k] * 3 + c]));
    // A triangle that begins below the roof of the way lies beside it
    if (Math.min(...p.map((q) => q[1])) > 50.49) continue;
    assert.ok(p.every((q) => q[2] <= 126.01) || p.every((q) => q[2] >= 133.99) || p.every((q) => q[0] > 149.9) || p.every((q) => q[0] < 100.1), `in the way: ${p.map((q) => q.map((v) => v.toFixed(1)))}`);
  }
  // Its roof is whole.
  for (const z of [110, 130, 150]) assert.ok(Math.abs(hit(m, [120, 200, z], [120, 0, z]) - hit(whole, [120, 200, z], [120, 0, z])) < 1e-4, `the roof at ${z}`);
});

test('a way is found in every tile that it leads through, not only in the one where it begins', () => {
  const west = tile(block(960, 100, 1010, 160)), east = { ...tile(block(-20, 100, 30, 160)), tx: 4, ox: OX + 1000 }, way = [900 + OX, 130 + OZ, 1100 + OX, 130 + OZ, 3, 46, 50];
  for (const t of [west, east]) {
    const before = t.buildings.length;
    mend(t, [{ through: [way] }]);
    assert.ok(t.buildings.length > before, `nothing happens in tile ${t.tx}`);
  }
});

test('the tile next to it knows the pieces, too, all of them in its own metres', () => {
  const west = cut(tile(block(960, 100, 1010, 160)), [900, 130, 1100, 130, 3, 46, 50]), near = beyond([rimOf(west)], { ox: OX + 1000, oz: OZ }).buildings;
  assert.ok(near.length > 1 && near.length === west.buildings.length);
  near.forEach((b, i) => {
    const own = west.buildings[i];
    for (const [there, here] of [[b.whole, own.whole], [b.rings[0], own.rings[0]]]) assert.deepEqual([...there], [...here].map((v, n) => (n % 2 ? v : v - 1000)));
  });
});
