// The map cuts every road into pieces. Where one of them goes on as another there must be no hole in the road: not at the outside of a bend, not
// where two map tiles meet, and not in the pavement at the corner of a junction. And where the ground has a fold it must not come through the road.
// Looked at from above, in nine tiles in the middle of the city.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TILE } from '../shared/geo.js';
import { COVERED, ROAD, ZEBRA } from '../shared/kinds.js';
import { SURFACE, buildRoads } from '../src/world/roads.js';
import { Solids } from '../src/world/solids.js';
import { beyond, rimOf } from '../src/world/tile.js';
import { tileAt } from './map.js';
import { terrain } from './place.js';

const block = [-2, -1, 0].flatMap((tx) => [-1, 0, 1].map((tz) => [tx, tz])), CELL = 10;
const rims = new Map(), rim = (tx, tz) => rims.get(`${tx}_${tz}`) ?? rims.set(`${tx}_${tz}`, rimOf(tileAt(tx, tz))).get(`${tx}_${tz}`);
const around = (tx, tz) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].filter((j) => i || j).map((j) => rim(tx + i, tz + j)));

// The streets as the city makes them, with what lies in the tiles around.
const made = block.map(([tx, tz]) => {
  const tile = tileAt(tx, tz);
  return { tile, ...buildRoads({ ...tile, beyond: beyond(around(tx, tz), tile) }, terrain, 2, []) };
});

// All that one can walk or drive on, seen from above: triangles in cells of ten metres, each with its kind of surface, whether it is raised, and its heights.
const cells = new Map(), key = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);
let down = 0, tops = 0;
for (const { tile: { ox, oz }, mesh: { pos, idx, a, dir, high } } of made) {
  const kinds = a.length / (pos.length / 3), own = dir.length / (pos.length / 3);
  for (let i = 0; i < idx.length; i += 3) {
    if (dir[idx[i] * own + 1] < 100) continue; // the side of something
    const t = [0, 1, 2].flatMap((k) => [ox + pos[idx[i + k] * 3], oz + pos[idx[i + k] * 3 + 2]]), kind = (a[idx[i] * kinds + 3] & 0xffff) >> 8;
    const area = (t[2] - t[0]) * (t[5] - t[1]) - (t[3] - t[1]) * (t[4] - t[0]);
    if (kind === SURFACE.pavement) {
      tops++;
      if (area > 0.01) down++;
    }
    if (area > -1e-4 || kind === SURFACE.kerb) continue;
    t.push(kind, i < high, ...[0, 1, 2].map((k) => pos[idx[i + k] * 3 + 1]));
    const xs = [t[0], t[2], t[4]], zs = [t[1], t[3], t[5]];
    for (let x = Math.floor(Math.min(...xs) / CELL); x <= Math.floor(Math.max(...xs) / CELL); x++) {
      for (let z = Math.floor(Math.min(...zs) / CELL); z <= Math.floor(Math.max(...zs) / CELL); z++) {
        const k = x * 65536 + z;
        (cells.get(k) ?? cells.set(k, []).get(k)).push(t);
      }
    }
  }
}
const side = (t, i, j, x, z) => (t[j] - t[i]) * (z - t[i + 1]) - (t[j + 1] - t[i + 1]) * (x - t[i]) < 2e-3;
const at = (x, z, is) => (cells.get(key(x, z)) ?? []).filter((t) => is(t[6], t[7]) && side(t, 0, 2, x, z) && side(t, 2, 4, x, z) && side(t, 4, 0, x, z));
const shows = (x, z, is) => at(x, z, is).length > 0;
const top = (x, z, is) => Math.max(...at(x, z, is).map((t) => { // how high it lies there
  const area = (t[2] - t[0]) * (t[5] - t[1]) - (t[3] - t[1]) * (t[4] - t[0]);
  const u = ((x - t[0]) * (t[5] - t[1]) - (z - t[1]) * (t[4] - t[0])) / area, v = ((t[2] - t[0]) * (z - t[1]) - (t[3] - t[1]) * (x - t[0])) / area;
  return t[8] + (t[9] - t[8]) * u + (t[10] - t[8]) * v;
}));
const road = (kind) => kind === SURFACE.road || kind === SURFACE.junction, any = () => true, asphalt = (kind, raised) => road(kind) && !raised;

// The places where exactly two roads end: { x, z, is: what has to be seen there, high: metres over the ground, half: half the width, bend: to the outside of the bend, sharp: how much, border: between two tiles }
const joints = [], ends = new Map();
for (const { tile: { ox, oz, roads } } of made) {
  for (const e of roads) {
    if (e.cls === ROAD.steps || e.flags & ZEBRA) continue; // these end square, see roads.js
    let l = 0;
    for (let i = 2; i < e.n * 2; i += 2) l += Math.hypot(e.pts[i] - e.pts[i - 2], e.pts[i + 1] - e.pts[i - 1]);
    if (l < 0.3) continue; // is not drawn
    for (const last of [false, true]) {
      const i = last ? e.n * 2 - 2 : 0, j = last ? i - 2 : 2, x = ox + e.pts[i], z = oz + e.pts[i + 1], d = Math.hypot(e.pts[i] - e.pts[j], e.pts[i + 1] - e.pts[j + 1]) || 1;
      const place = e.cls <= ROAD.service ? (last ? e.b : e.a) : `${x.toFixed(1)} ${z.toFixed(1)}`;
      (ends.get(place) ?? ends.set(place, []).get(place)).push({ x, z, half: e.width / 2, dx: (e.pts[i] - e.pts[j]) / d, dz: (e.pts[i + 1] - e.pts[j + 1]) / d, car: e.cls <= ROAD.service, cut: last ? e.tb : e.ta, high: e.lift?.[last ? e.n - 1 : 0] ?? 0, ox, oz });
    }
  }
}
for (const [p, q, more] of ends.values()) {
  if (!q || more || p.cut > 0 || q.cut > 0 || Math.hypot(p.x - q.x, p.z - q.z) > 0.2 || Math.abs(p.high - q.high) > 0.3) continue;
  const x = p.dx + q.dx, z = p.dz + q.dz, sharp = Math.hypot(x, z);
  joints.push({ x: p.x, z: p.z, half: Math.min(p.half, q.half), is: p.car ? road : any, high: p.high, sharp, bend: sharp > 0.01 ? [x / sharp, z / sharp] : [-p.dz, p.dx], border: p.ox !== q.ox || p.oz !== q.oz });
}

test('no ground shows at the outside of a bend', (t) => {
  const bends = joints.filter((j) => j.sharp > 0.05), open = bends.filter(({ x, z, is, half, bend }) => [0.35, 0.65, 0.95].some((f) => !shows(x + bend[0] * half * f, z + bend[1] * half * f, is)));
  t.diagnostic(`${bends.length} bends, ${bends.filter((j) => j.sharp > 1).length} of them sharper than 60 degrees`);
  assert.ok(bends.length > 900);
  assert.deepEqual(open.map((j) => `${j.x.toFixed(1)}, ${j.z.toFixed(1)}`), []);
});

test('no slit stays open where a road leaves a map tile', (t) => {
  const borders = joints.filter((j) => j.border), open = borders.filter(({ x, z, is, half, bend: [bx, bz] }) => [-0.9, -0.5, 0, 0.5, 0.9].some((f) => [-0.1, -0.05, 0, 0.05, 0.1].some((g) => !shows(x + bx * half * f - bz * g, z + bz * half * f + bx * g, is))));
  t.diagnostic(`${borders.length} roads that leave a tile`);
  assert.ok(borders.length > 150);
  assert.deepEqual(open.map((j) => `${j.x.toFixed(1)}, ${j.z.toFixed(1)}`), []);
});

test('the pavement at the corners of junctions is to be seen from above', (t) => {
  t.diagnostic(`${down} of ${tops} pieces of pavement face down`);
  assert.ok(tops > 9000);
  assert.ok(down / tops < 0.02, 'only where two pavements lie over each other at the inside of a corner');
});

test('nobody falls through the bend of a bridge', (t) => {
  const solids = new Solids({ terrain, underground: false, near: [], tiles: new Map(made.map(({ tile: { ox, oz }, lifts }, i) => [i, { ox, oz, lifts }])) });
  const bends = joints.filter((j) => j.high > 2 && j.sharp > 0.05), open = bends.filter(({ x, z, high, half, bend }) => [0.3, 0.6, 0.9].some((f) => {
    const px = x + bend[0] * half * f, pz = z + bend[1] * half * f;
    return solids.floor(px, pz, terrain.at(x, z) + high) < terrain.at(px, pz) + 1.5;
  }));
  t.diagnostic(`${bends.length} bends of bridges`);
  assert.ok(bends.length > 40);
  assert.deepEqual(open.map((j) => `${j.x.toFixed(1)}, ${j.z.toFixed(1)}`), []);
});

test('neither the ground nor a footpath comes through a road', (t) => {
  const gaps = [], grass = [], paths = [], path = (kind, raised) => !raised && (kind === SURFACE.path || kind === SURFACE.plaza || kind === SURFACE.dirt);
  let spots = 0, below = 0;
  for (const { tile: { ox, oz, roads } } of made) {
    for (const e of roads) {
      if (e.lift || e.flags & ZEBRA) continue;
      for (let i = 2; i < e.n * 2; i += 2) {
        const ax = ox + e.pts[i - 2], az = oz + e.pts[i - 1], dx = ox + e.pts[i] - ax, dz = oz + e.pts[i + 1] - az, l = Math.hypot(dx, dz);
        for (let d = 0.5; d < l; d += 3) for (const f of [-0.8, -0.4, 0, 0.4, 0.8]) {
          const o = (e.width / 2) * f, x = ax + (dx * d - dz * o) / l, z = az + (dz * d + dx * o) / l, place = `${x.toFixed(1)}, ${z.toFixed(1)}`;
          if (!f && !shows(x, z, any)) gaps.push(place);
          if (!shows(x, z, asphalt)) continue;
          const y = top(x, z, asphalt), under = top(x, z, path);
          spots++;
          if (terrain.at(x, z) > y + 0.01) grass.push(place); // it is drawn 11 to 19 mm higher
          if (under > -Infinity) below++;
          if (under > y + 0.003) paths.push(place); // and this 7 mm
        }
      }
    }
  }
  t.diagnostic(`${spots} spots on roads, ${below} of them over a footpath: grass at ${grass.length}, a footpath at ${paths.length}`);
  assert.ok(spots > 100000 && below > 5000);
  assert.deepEqual(gaps, []);
  assert.ok(grass.length < 3, grass.join('; ')); // where a road begins to climb across a slope
  assert.deepEqual(paths, []);
});

test('no pavement lies across another road', (t) => {
  const across = [], pavement = (kind, raised) => !raised && kind === SURFACE.pavement;
  let spots = 0;
  for (const { tile: { ox, oz, roads } } of made) {
    for (const e of roads) {
      if (e.lift || e.cls > ROAD.service || e.flags & COVERED) continue; // a covered lane runs below a house
      for (let i = 2; i < e.n * 2; i += 2) {
        const ax = ox + e.pts[i - 2], az = oz + e.pts[i - 1], dx = ox + e.pts[i] - ax, dz = oz + e.pts[i + 1] - az, l = Math.hypot(dx, dz);
        for (let d = 0.5; d < l; d += 2) {
          spots++;
          if (shows(ax + (dx * d) / l, az + (dz * d) / l, pavement)) across.push(`${(ax + (dx * d) / l).toFixed(1)}, ${(az + (dz * d) / l).toFixed(1)}`);
        }
      }
    }
  }
  t.diagnostic(`${spots} spots in the middle of roads, ${across.length} of them below a pavement`);
  assert.ok(spots > 50000);
  assert.deepEqual(across, []);
});
