// Nothing of a road lies in the way of a train, on all lines. And the raised roads that have other heights than the map files say, see src/world/levels.js.
// Run: npm test -- tests/levels.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { TILE } from '../shared/geo.js';
import { BRIDGE, ROAD } from '../shared/kinds.js';
import { COVERS } from '../shared/overtracks.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { LOOKS } from '../src/transit/cars.js';
import { Network } from '../src/transit/network.js';
import { FLAT, POINTS, WALKS, level } from '../src/world/levels.js';
import { readTile } from '../src/world/make.js';
import { columnSpots } from '../src/world/roads.js';
import { piece, terrain, tileOf } from './streets.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const files = new Set(JSON.parse(data('ground.json')).files), network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin')))), tiles = new Map();
const keyOf = (x, z) => `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`;
async function tileAt(key) {
  const [tx, tz] = key.split(',').map(Number);
  if (!tiles.has(key)) tiles.set(key, await readTile({ packed: takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz), tx, tz }, terrain));
  return tiles.get(key);
}

// How far a place is from the line between two others, and where along it that is, from 0 to 1.
function beside(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return [Math.hypot(ax + dx * f - x, az + dz * f - z), f];
}
// The places along the middle of a way of a tile, about every metre: [x, z, metres over the ground]
function* along({ ox, oz }, { pts, n, lift }) {
  for (let i = 1; i < n; i++) {
    const [ax, az, bx, bz] = [pts[i * 2 - 2] + ox, pts[i * 2 - 1] + oz, pts[i * 2] + ox, pts[i * 2 + 1] + oz], steps = Math.ceil(Math.hypot(bx - ax, bz - az)) || 1, [a, b] = lift ? [lift[i - 1], lift[i]] : [0, 0];
    for (let k = i > 1 ? 1 : 0; k <= steps; k++) yield [ax + ((bx - ax) * k) / steps, az + ((bz - az) * k) / steps, a + ((b - a) * k) / steps];
  }
}
// The nearest place on the middle of a way: [metres to it, metres over the ground there]
function nearest({ ox, oz }, { pts, n, lift }, x, z) {
  let best = [Infinity, 0];
  for (let i = 1; i < n; i++) {
    const [d, f] = beside(x, z, pts[i * 2 - 2] + ox, pts[i * 2 - 1] + oz, pts[i * 2] + ox, pts[i * 2 + 1] + oz);
    if (d < best[0]) best = [d, lift ? lift[i - 1] + (lift[i] - lift[i - 1]) * f : 0];
  }
  return best;
}
const slab = (e) => (e.cls >= ROAD.plaza ? 0.45 : 1.1); // metres: so thick is a raised way, as in src/world/roads.js

test('nothing of a road, a stair or a path lies in the way of a train, on all lines', async () => {
  const cells = new Map(), under = new Set(), found = new Set(), cell = (v) => Math.floor(v / 20);
  for (const { id, width, paths } of network.lines) for (const { x, y, z } of paths) for (let i = 1; i < x.length; i++) {
    const rail = { id, half: width / 2, low: LOOKS[id === 'SP' ? 'AG' : id].low ?? 0.2, high: LOOKS[id === 'SP' ? 'AG' : id].high, at: [x[i - 1], z[i - 1], x[i], z[i]], y: [y[i - 1], y[i]] };
    under.add(keyOf(x[i], z[i]));
    for (let a = cell(Math.min(x[i - 1], x[i]) - 12); a <= cell(Math.max(x[i - 1], x[i]) + 12); a++) for (let b = cell(Math.min(z[i - 1], z[i]) - 12); b <= cell(Math.max(z[i - 1], z[i]) + 12); b++) {
      const k = a * 65536 + b;
      if (cells.has(k)) cells.get(k).push(rail);
      else cells.set(k, [rail]);
    }
  }
  let over = 0;
  const crossed = new Set(); // where a street crosses the rails as high as they lie
  for (const key of under) {
    const tile = await tileAt(key);
    for (const e of tile.roads) for (const [x, z, up] of along(tile, e)) for (const { id, half, low, high, at, y } of cells.get(cell(x) * 65536 + cell(z)) ?? []) {
      const [d, f] = beside(x, z, ...at), free = terrain.at(x, z) + up - y[0] - (y[1] - y[0]) * f;
      if (d > half + e.width / 2 + 0.05 || (free > 2 && d > half + (e.width / 2) * 0.95)) continue; // over the side of a train, its edge may be some centimetres further in: the roof is round there
      if (free > high) over++;
      if (e.cls <= ROAD.service && free <= low && free > -3 && d < half) crossed.add(`${id} at ${x.toFixed(0)}, ${z.toFixed(0)}: "${tile.names[e.name] ?? ''}", ${free.toFixed(1)} m over the rails`);
      const rails = up > (e.cls >= ROAD.path ? 0.02 : 0.5) ? 1 : 0; // metres: at the sides of a raised way. Those of stairs and ramps begin on the ground
      if (free + rails <= low || free - (up > 0.5 ? slab(e) : 0) >= high) continue;
      if (COVERS.some(({ from, to }) => beside(x, z, ...from, ...to)[0] < 12)) continue; // the way lies on the roof of a tunnel there
      found.add(`${id} at ${x.toFixed(0)}, ${z.toFixed(0)}: "${tile.names[e.name] ?? ''}", ${free.toFixed(1)} m over the rails`);
    }
  }
  assert.ok(under.size > 150 && over > 10000, `only ${under.size} tiles, ${over} places over a track`);
  assert.deepEqual([...crossed], []);
  // A footpath beside Putrajaya Sentral ends at the walls of the cutting, see tests/overtracks.test.js
  assert.deepEqual([...found].filter((text) => !/^KT at -(489|490)\d, 263[01]\d: ""/.test(text)), []);
});

test('each of these places is still on the map, and has the height that is written there', async () => {
  const lost = [];
  for (const [x, z, up, tx = x, tz = z] of [...POINTS, ...WALKS]) {
    const { roads, ox, oz } = await tileAt(keyOf(tx, tz));
    if (!roads.some(({ pts, n, lift }) => Array.from({ length: n }).some((_, i) => Math.hypot(pts[i * 2] + ox - tx, pts[i * 2 + 1] + oz - tz) < 0.06 && Math.abs((lift?.[i] ?? 0) - up) < 0.05))) lost.push([x, z]);
  }
  assert.deepEqual(lost, []);
  for (const [x0, z0, x1, z1] of FLAT) {
    const tile = await tileAt(keyOf((x0 + x1) / 2, (z0 + z1) / 2)), inside = (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
    let ways = 0;
    for (const e of tile.roads) {
      const { pts, n, lift, flags } = e, places = Array.from({ length: n }, (_, i) => [pts[i * 2] + tile.ox, pts[i * 2 + 1] + tile.oz]);
      if (flags & BRIDGE || !places.some((p) => inside(...p)) || places.some(([x, z]) => POINTS.some(([a, b, , c = a, d = b]) => Math.hypot(c - x, d - z) < 0.1))) continue;
      ways++;
      assert.ok(!lift || places.every((p, i) => !inside(...p) || lift[i] < 0.01), `${tile.names[e.name] ?? ''} at ${places[0].map(Math.round).join(', ')} is up in the air`);
    }
    assert.ok(ways > 10, `only ${ways} ways in a square`);
  }
});

test('there no column stands in a road, and where one road lies over another there is room for a truck', async () => {
  const stand = new Set(), narrow = new Set(), near = (x, z) => FLAT.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1) || [...POINTS, ...WALKS].some(([a, b]) => Math.hypot(a - x, b - z) < 20);
  let columns = 0, crossings = 0;
  for (const key of new Set([...POINTS, ...WALKS].map(([x, z]) => keyOf(x, z)))) {
    const tile = await tileAt(key), { ox, oz } = tile, spots = columnSpots(tile), cars = tile.roads.filter((e) => e.cls <= ROAD.service);
    for (let k = 0, i = 0; i < tile.columns.length; i += 6) {
      const [cx, cz, high, , , legs] = Array.from(tile.columns.slice(i, i + 6), (v) => v / 10), top = terrain.at(cx + ox, cz + oz) + high;
      for (let feet = legs > 0 ? 2 : 1; feet; feet--, k += 3) {
        const [x, z, r] = [spots[k] + ox, spots[k + 1] + oz, spots[k + 2]];
        if (!near(x, z)) continue;
        columns++;
        // Two columns that the map files put there stand 20 and 50 cm in a road
        for (const e of cars) if (nearest(tile, e, x, z)[0] < e.width / 2 + r - 0.55 && terrain.at(x, z) + nearest(tile, e, x, z)[1] < top - 0.8) stand.add(`${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
    }
    for (const e of cars) if (e.lift) for (const [x, z, up] of along(tile, e)) {
      if (!near(x, z)) continue;
      for (const o of cars) {
        const [d, low] = o === e ? [Infinity, 0] : nearest(tile, o, x, z);
        if (d > 0.7 || up - low < 1) continue;
        crossings++;
        if (up - low - slab(e) < 4) narrow.add(`${x.toFixed(0)}, ${z.toFixed(0)}: ${(up - low - slab(e)).toFixed(1)} m`);
      }
    }
  }
  assert.ok(columns > 40 && crossings > 40, `only ${columns} columns and ${crossings} crossings`);
  assert.deepEqual([...stand], []);
  // Near Universiti another road lies only 2.5 m over the ramp to the SPE Highway. Both were like that before
  assert.deepEqual([...narrow].filter((text) => !/^-526\d, 479\d: 2\.\d m$/.test(text)), []);
});

// ---------- made-up roads ----------

const lists = { flat: [[100, 100, 200, 200]], points: [[10, 10, 6], [50, 10, 2, 50, 11], [300, 300, 0]], walks: [[300, 330, 0, 304, 330]] };
const way = (cls, width, places, more) => piece(1, 2, places.flatMap(([x, z]) => [x, z]), { cls, width, lift: places.some((p) => p[2]) ? Float32Array.from(places, (p) => p[2] ?? 0) : null, ...more });

test('a way rises evenly from one place to the next, and its columns go along', () => {
  const road = way(ROAD.primary, 8, [[0, 10, 8], [10, 10, 8], [20, 10, 8], [30, 10, 8], [50, 10, 8], [60, 10, 1]], { flags: BRIDGE });
  const tile = tileOf([road], { columns: [150, 100, 69, 0, 80, 0, 300, 100, 69, 0, 80, 0, 300, 100, 20, 0, 80, 0, 400, 100, 69, 0, 80, 0] });
  level(tile, lists);
  assert.deepEqual(Array.from(road.lift), [8, 6, 5, 4, 2, 1]);
  assert.deepEqual(Array.from(road.pts).slice(6), [30, 10, 50, 11, 60, 10]);
  // The first was 6.9 m high under a road 8 m high. One is too low for this road, it carries another. Under the last one the road is only 3 m high now: nobody builds a column there
  assert.deepEqual(tile.columns, [150, 100, 44, 0, 80, 0, 300, 100, 20, 0, 80, 0]);
});

test('in the squares only the bridges of the map stay up, and a path that was made into stairs is a path again', () => {
  const bridge = way(ROAD.trunk, 8, [[110, 120, 6], [190, 120, 6]], { flags: BRIDGE }), ramp = way(ROAD.trunk, 5, [[90, 150, 6], [110, 150, 6], [190, 150, 3]]);
  const steep = way(ROAD.steps, 2.2, [[120, 160, 6], [130, 160, 0]]), stairs = way(ROAD.steps, 2.4, [[120, 170, 6], [130, 170, 0]]), street = way(ROAD.street, 6, [[120, 180], [130, 180]]);
  level(tileOf([bridge, ramp, steep, stairs, street]), lists);
  assert.deepEqual([bridge, ramp, steep, stairs, street].map((e) => e.lift && Array.from(e.lift)), [[6, 6], [6, 0, 0], null, null, null]);
  assert.deepEqual([steep, stairs, street].map((e) => e.cls), [ROAD.path, ROAD.steps, ROAD.street]);
});

test('what moves for people on foot does not bend a street, and a tile without such a place stays as it is', () => {
  const stairs = way(ROAD.steps, 2.4, [[300, 300, 6], [300, 330, 0]]), street = way(ROAD.street, 6, [[290, 330], [300, 330], [340, 330]]);
  level(tileOf([stairs, street]), lists);
  assert.deepEqual([Array.from(stairs.pts), Array.from(street.pts)], [[300, 300, 304, 330], [290, 330, 300, 330, 340, 330]]);
  const far = way(ROAD.primary, 8, [[10, 10, 8], [50, 10, 8]]), { pts, lift } = far, tile = tileOf([far], { tx: 5, tz: 5, ox: 5000, oz: 5000 });
  assert.equal(level(tile, lists), tile);
  assert.ok(far.pts === pts && far.lift === lift);
});
