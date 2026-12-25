// LaLaport, the mall that the link of Hang Tuah leads into: it hides what the map has there, leaves the door for the link open,
// keeps the strip of the link free, closes its outline for people who walk, and is light enough for weak devices.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { fileOf, takeTile } from '../shared/pack.js';
import { mend } from '../shared/stations.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import hangtuah from '../src/stations/hangtuah.js';
import { BOARDS, DOOR, HIDE, PICTURES, lalaport, lalaportNear } from '../src/stations/hangtuah/lalaport.js';
import { arrange, partOf } from '../src/stations/boards.js';
import { Build } from '../src/world/build.js';
import { decode } from '../src/world/tile.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packs = new Set(grid.files);
const heights = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(heights.buffer, heights.byteOffset, heights.length / 2), grid.cols));

// The outline of the mall in OpenStreetMap (way 1113555095), clockwise seen from above: the same 64 corners as in the model.
const OUTLINE = [
  [-523.5, 1924.4], [-524.5, 1915.9], [-523.6, 1911.9], [-522.2, 1909.3], [-519.9, 1906.3], [-516.7, 1903.0], [-512.7, 1901.1], [-500.5, 1898.9],
  [-487.1, 1895.4], [-470.8, 1893.0], [-461.3, 1890.0], [-450.3, 1884.2], [-441.3, 1877.5], [-434.0, 1862.0], [-429.3, 1861.7], [-416.1, 1903.2],
  [-411.4, 1900.7], [-416.1, 1888.4], [-420.3, 1876.2], [-422.2, 1866.5], [-422.7, 1854.8], [-421.8, 1844.9], [-419.8, 1835.5], [-412.4, 1814.3],
  [-407.1, 1815.8], [-401.7, 1817.3], [-407.0, 1836.4], [-405.0, 1836.8], [-402.7, 1837.1], [-397.9, 1819.4], [-387.8, 1796.3], [-363.6, 1836.3],
  [-358.7, 1833.7], [-334.9, 1873.5], [-284.8, 1959.9], [-300.2, 1974.7], [-306.2, 1979.7], [-316.2, 1987.6], [-329.7, 1995.4], [-344.0, 2001.2],
  [-355.3, 2004.5], [-372.5, 2008.3], [-387.2, 2009.6], [-400.8, 2009.5], [-406.4, 2009.2], [-406.2, 2005.1], [-406.8, 2002.8], [-407.9, 2000.4],
  [-409.4, 1998.2], [-411.4, 1996.3], [-413.8, 1994.8], [-416.4, 1993.8], [-419.2, 1993.4], [-422.5, 1993.6], [-425.6, 1994.6], [-428.4, 1996.2],
  [-430.8, 1998.5], [-432.4, 2001.0], [-433.4, 2003.7], [-454.0, 1993.5], [-473.8, 1979.0], [-500.7, 1956.5], [-517.0, 1938.9], [-521.6, 1931.9],
];
const inside = ([px, pz]) => {
  let odd = false;
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [ax, az] = OUTLINE[i], [bx, bz] = OUTLINE[j];
    if (az > pz !== bz > pz && px < ((bx - ax) * (pz - az)) / (bz - az) + ax) odd = !odd;
  }
  return odd;
};

// Boards as the station file has them, and what a file builds: triangles, walls and boards (as in tests/stations.test.js).
class Boards {
  constructor() {
    this.idx = [];
    this.all = [];
  }

  add(points, part) {
    assert.ok(points.length === 4 && points.flat().every(Number.isFinite) && part.every(Number.isFinite));
    assert.ok(part[4] === 0 || part[4] === 1, 'the fifth number, which says in which picture the board is, got lost');
    this.all.push({ points, part });
    this.idx.push(0, 1, 2, 0, 2, 3);
  }
}
function made(run, plain) {
  const b = new Build(), g = new Build(), signs = new Boards(), walls = [], plans = [hangtuah.boards, hangtuah.pictures ?? {}].map(arrange);
  const part = (name) => { const on = plans.findIndex((p) => name in p.at); assert.ok(on >= 0, `no board ${name}`); return [...partOf(plans[on], name), on]; };
  const t = { b, g, signs, plain, move: (x, y, z) => [x, y, z], part, ground: (x, z) => terrain.at(x, z), wall: (...w) => walls.push(w) };
  b.move = g.move = t.move;
  const steps = run(t);
  if (steps?.next) while (!steps.next().done);
  for (const q of [b, g]) {
    assert.ok(q.pos.every(Number.isFinite) && q.dir.every(Number.isFinite), 'a wrong number');
    assert.ok(q.idx.every((i) => i >= 0 && i < q.pos.length / 3));
  }
  assert.ok(walls.flat().every(Number.isFinite));
  return { b, g, signs, walls, triangles: (b.idx.length + g.idx.length + signs.idx.length) / 3 };
}
const far = (plain) => made(lalaport, plain), near = (plain) => made(lalaportNear, plain);

// All the corners of everything that is drawn: walls, glass and boards.
const corners = ({ b, g, signs }) => [...[b, g].flatMap((q) => Array.from({ length: q.pos.length / 3 }, (_, i) => q.pos.slice(i * 3, i * 3 + 3))), ...signs.all.flatMap((s) => s.points)];

test('the names of the boards and pictures are the ones of the station file and begin with lala', () => {
  for (const list of [BOARDS, PICTURES]) for (const name of Object.keys(list)) assert.ok(name.startsWith('lala'), name);
  assert.equal(Object.keys(BOARDS).filter((n) => n in PICTURES).length, 0);
  for (const name of [...Object.keys(BOARDS), ...Object.keys(PICTURES)]) assert.ok(name in { ...hangtuah.boards, ...hangtuah.pictures }, `${name} is not in the station file`);
  // The words are plain letters of the building itself.
  assert.deepEqual(Object.values(BOARDS).map((b) => b.text).sort(), ['BUKIT BINTANG CITY CENTRE', 'LaLaport', 'LaLaport']);
});

test('it is not too heavy, and lighter for weak devices', () => {
  const full = far(false), less = far(true), nFull = near(false), nLess = near(true);
  console.log(`lalaport: far ${full.triangles} triangles (${less.triangles} on weak devices), near ${nFull.triangles} (${nLess.triangles}), ${full.signs.all.length} boards`);
  assert.ok(full.triangles > 1000 && full.triangles < 20000, `${full.triangles} triangles`);
  assert.ok(less.triangles < 6000 && less.triangles <= full.triangles * 0.65, `${less.triangles} triangles on weak devices`);
  assert.ok(nFull.triangles < 3000 && nLess.triangles <= nFull.triangles * 0.65, `near: ${nFull.triangles} and ${nLess.triangles}`);
});

test('the buildings of the map that it hides are the mall, and nothing else stands in its outline', () => {
  assert.equal(OUTLINE.length, 64);
  assert.equal(HIDE.length, 5);
  // Clockwise seen from above (north up): in x and z the corners go with a positive sum.
  const area = OUTLINE.reduce((sum, [x, z], i) => sum + x * OUTLINE[(i + 1) % OUTLINE.length][1] - OUTLINE[(i + 1) % OUTLINE.length][0] * z, 0) / 2;
  assert.ok(area > 20000 && area < 35000, `${area} square metres`);
  let gone = 0;
  for (const [x, z] of [[-1, 1], [-1, 2]]) {
    // decode() has done what `hide` of the site says already; hiding the circles of this file takes away the rest.
    const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, packs)}.bin`), x, z))), x, z), all = [...tile.buildings];
    const middle = (b) => {
      const [ring] = b.rings;
      let mx = 0, mz = 0;
      for (let i = 0; i < ring.length; i += 2) { mx += (ring[i] * 2) / ring.length; mz += (ring[i + 1] * 2) / ring.length; }
      return [tile.ox + mx, tile.oz + mz];
    };
    mend(tile, [{ hide: HIDE }]);
    // What the circles took away was in the mall; and nothing of the map is in the mall any more.
    for (const b of all.filter((q) => !tile.buildings.includes(q))) assert.ok(inside(middle(b)), `a building at ${middle(b)} is not in the mall`), gone++;
    for (const b of tile.buildings) assert.ok(!inside(middle(b)), `a building of the map at ${middle(b)} is left in the mall`);
  }
  assert.ok(gone <= HIDE.length);
});

test('the door of the link is open, and the strip in front of it is free', () => {
  assert.deepEqual([DOOR.x, DOOR.z, DOOR.up, DOOR.wide, DOOR.high], [-529, 1922, 6.5, 3, 3]);
  for (const plain of [false, true]) {
    const model = far(plain), sill = terrain.at(DOOR.x, DOOR.z) + DOOR.up, triangles = [];
    for (const q of [model.b, model.g]) {
      for (let i = 0; i < q.idx.length; i += 3) triangles.push([0, 1, 2].map((k) => q.pos.slice(q.idx[i + k] * 3, q.idx[i + k] * 3 + 3)));
    }
    for (const { points } of model.signs.all) triangles.push([points[0], points[1], points[2]], [points[0], points[2], points[3]]);
    // The first thing that a ray along x meets, from the west, at height y and place z.
    const first = (y, z) => {
      let best = Infinity;
      for (const [a, b, c] of triangles) {
        const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        // The ray is (1, 0, 0) from (-540, y, z): p = d x e2, det = e1 . p
        const p = [0, -e2[2], e2[1]], det = e1[1] * p[1] + e1[2] * p[2];
        if (Math.abs(det) < 1e-9) continue;
        const s = [-540 - a[0], y - a[1], z - a[2]], u = (s[1] * p[1] + s[2] * p[2]) / det;
        if (u < 0 || u > 1) continue;
        const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = q[0] / det;
        if (v < 0 || u + v > 1) continue;
        const hit = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
        if (hit > 0) best = Math.min(best, hit);
      }
      return -540 + best;
    };
    // Through the door the eye goes into the hall, to the wall of the mall; beside the door it stops at the face of the porch.
    for (const z of [DOOR.z - 1.3, DOOR.z, DOOR.z + 1.3]) for (const y of [sill + 0.4, sill + 1.5, sill + 2.6]) assert.ok(first(y, z) > -525.5, `the door is shut at ${z}, ${y - sill}: the first wall is at x = ${first(y, z).toFixed(2)}`);
    for (const z of [DOOR.z - 4, DOOR.z + 3.8]) assert.ok(Math.abs(first(sill + 1.5, z) - DOOR.x) < 0.1, `the porch has no wall at z = ${z}: ${first(sill + 1.5, z).toFixed(2)}`);
    assert.ok(Math.abs(first(sill + 3.9, DOOR.z) - DOOR.x) < 0.1, 'no lintel over the door');
    // Nothing of the mall is in the strip x -600 to -535, z 1912 to 1936, under 12 m (above the street).
    for (const [x, y, z] of corners(model)) if (x > -600 && x < -535 && z > 1912 && z < 1936) assert.ok(y - terrain.at(x, z) >= 12, `something at ${x}, ${y.toFixed(1)}, ${z} is in the way of the link`);
    for (const [x0, z0, x1, z1] of model.walls) if (Math.min(x0, x1) < -535 && Math.max(z0, z1) > 1912 && Math.min(z0, z1) < 1936) assert.fail(`a wall in the strip of the link: ${[x0, z0, x1, z1]}`);
  }
});

test('people cannot walk through the outline, nor through the door', () => {
  const full = far(false), key = (x, z) => `${x.toFixed(1)},${z.toFixed(1)}`, ends = new Set(full.walls.flatMap(([x0, z0, x1, z1]) => [key(x0, z0), key(x1, z1)]));
  for (const [x, z] of OUTLINE) assert.ok(ends.has(key(x, z)), `no wall at the corner ${x}, ${z}`);
  // The wall of the porch is shut over the width of the door, from the ground to above the lintel.
  const shut = full.walls.find(([x0, z0, x1, z1]) => x0 === DOOR.x && x1 === DOOR.x && Math.min(z0, z1) < DOOR.z - 1.5 && Math.max(z0, z1) > DOOR.z + 1.5);
  assert.ok(shut, 'the door of the porch is not shut');
  assert.ok(shut[4] < terrain.at(DOOR.x, DOOR.z) && shut[5] > terrain.at(DOOR.x, DOOR.z) + DOOR.up + DOOR.high);
  // Weak devices have fewer corners but the same walls round the same mall: every wall starts and ends on the outline.
  const less = far(true);
  for (const [x0, z0, x1, z1] of less.walls.filter(([x0, , x1]) => x0 !== x1)) for (const [x, z] of [[x0, z0], [x1, z1]]) assert.ok(OUTLINE.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 0.05) || Math.abs(x - DOOR.x) < 0.01 || x > -526, `a wall that ends at ${x}, ${z}`);
});

test('the names face away from the mall and hang on its walls', () => {
  const full = far(false), middle = [-410, 1900];
  const names = full.signs.all.filter(({ part }) => ['lalaName', 'lalaCity', 'lalaDoor'].some((n) => Math.abs(part[0] - partOf(arrange(hangtuah.boards), n)[0]) < 1e-9 && part[4] === 0));
  assert.ok(names.length >= 4, `${names.length} names`);
  for (const { points: [a, b, , d] } of names) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const out = (a[0] - middle[0]) * n[0] + (a[2] - middle[1]) * n[2];
    assert.ok(out > 0, `a name at ${a} looks into the mall`);
    assert.ok(a[1] - terrain.at(a[0], a[2]) > 5, `a name at ${a} hangs too low`);
  }
});
