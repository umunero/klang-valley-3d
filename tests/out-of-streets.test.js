// Stairs and ramps end beside the street: leaveStreets() in src/world/feet.js. The map joins all ways on the middle line of a street, so until 31 December 2026 the foot of 289 of them
// stood in its lanes, and the cars of the jams drove through them. The guide still has to know the way over the street, and no road for cars may change.
// Run: npm test -- tests/out-of-streets.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { BRIDGE, ROAD } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { Network } from '../src/transit/network.js';
import { buildBuildings } from '../src/world/buildings.js';
import { leaveStreets } from '../src/world/feet.js';
import { decode } from '../src/world/tile.js';
import { around, go, solidsOf, world } from './press.js';
import { cityTile, flat, piece, terrain, tileOf } from './streets.js';

const STANDS = 3, LOW = 0.06, KERB = 0.1; // metres: a way lower than STANDS over a street stands in it, LOW is on the ground, and so much of a way may lie on the edge of the asphalt
const onFoot = (e) => e.cls > ROAD.service && !e.made && !e.steel;

// All that stands in a street of a tile, every 25 cm and at both sides: [x, z, metres of the way, how high]…
function standing(t) {
  const streets = t.roads.filter((e) => e.cls <= ROAD.service).flatMap((e) => Array.from({ length: e.n - 1 }, (_, i) => [...e.pts.subarray(i * 2, i * 2 + 4), e.width / 2, e.lift?.[i] ?? 0, e.lift?.[i + 1] ?? 0]));
  const cells = new Map(), cell = (v) => Math.floor(v / 20), found = [];
  for (const s of streets) {
    const [ax, az, bx, bz, half] = s;
    for (let x = cell(Math.min(ax, bx) - half); x <= cell(Math.max(ax, bx) + half); x++) for (let z = cell(Math.min(az, bz) - half); z <= cell(Math.max(az, bz) + half); z++) {
      const k = x * 4096 + z;
      if (cells.has(k)) cells.get(k).push(s);
      else cells.set(k, [s]);
    }
  }
  const inside = (x, z, high) => (cells.get(cell(x) * 4096 + cell(z)) ?? []).some(([ax, az, bx, bz, half, h0, h1]) => {
    const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), up = h0 + (h1 - h0) * u;
    return up <= 0.3 && high > up + LOW && half - Math.hypot(ax + dx * u - x, az + dz * u - z) > KERB; // a raised street is another matter, see stairs.js
  });
  for (const e of t.roads) if (e.lift && onFoot(e)) for (let i = 1; i < e.n; i++) {
    const [ax, az, bx, bz] = e.pts.subarray(i * 2 - 2, i * 2 + 2), l = Math.hypot(bx - ax, bz - az), many = Math.ceil(l / 0.25), nx = (-(bz - az) / l) * (e.width / 2), nz = ((bx - ax) / l) * (e.width / 2);
    for (let k = 0; k < many; k++) {
      const u = (k + 0.5) / many, h = e.lift[i - 1] + (e.lift[i] - e.lift[i - 1]) * u, x = ax + (bx - ax) * u, z = az + (bz - az) * u;
      if (h > LOW && h < STANDS && [0, -1, 1].some((side) => inside(x + nx * side, z + nz * side, h))) found.push([t.ox + x, t.oz + z, l / many, h]);
    }
  }
  return found;
}
const metres = (found) => found.reduce((sum, [, , l]) => sum + l, 0);

// The shortest way on foot between two places, along the middle of the ways that meet at one place, as the guide knows them: [x, z, metres above the ground]…, or null
function route({ roads, ox, oz }, from, to) {
  const at = new Map(), key = (x, z, h) => `${Math.round(x * 10)},${Math.round(z * 10)},${Math.round(h / 2)}`;
  for (const e of roads) for (let i = 0, last = null; i < e.n; i++) {
    const [x, z, h] = [ox + e.pts[i * 2], oz + e.pts[i * 2 + 1], e.lift?.[i] ?? 0], k = key(x, z, h);
    if (!at.has(k)) at.set(k, { x, z, h, cost: Infinity, before: null, next: [] });
    const p = at.get(k);
    if (last && last !== p) for (const [a, b] of [[p, last], [last, p]]) a.next.push([b, Math.hypot(a.x - b.x, a.z - b.z)]);
    last = p;
  }
  const near = ([x, z, h]) => [...at.values()].reduce((a, b) => (Math.hypot(b.x - x, b.z - z, (b.h - h) * 2) < Math.hypot(a.x - x, a.z - z, (a.h - h) * 2) ? b : a));
  const start = near(from), goal = near(to), open = new Set([start]), far = (p, [x, z, h]) => Math.hypot(p.x - x, p.z - z, p.h - h);
  if (far(start, from) > 0.3 || far(goal, to) > 0.3) return null;
  start.cost = 0;
  while (open.size) {
    const a = [...open].reduce((p, q) => (q.cost < p.cost ? q : p));
    if (a === goal) break;
    open.delete(a);
    for (const [b, l] of a.next) if (a.cost + l < b.cost && a.cost + l < 200) {
      Object.assign(b, { cost: a.cost + l, before: a });
      open.add(b);
    }
  }
  if (goal.cost === Infinity) return null;
  const way = [];
  for (let p = goal; p; p = p.before) way.unshift([p.x, p.z, p.h]);
  return way;
}

// Walks along it, down and up. Returns what went wrong
function walks(solids, land, way) {
  const wrong = [], y = (p) => land.at(p[0], p[1]) + p[2];
  for (const [name, line] of [['down', way], ['up', [...way].reverse()]]) {
    const { x, z, far, fall, y: ends } = go(solids, y(line[0]), line.map(([a, b]) => [a, b]), 20);
    if (fall) wrong.push(`${name}: falls ${fall.deep.toFixed(1)} m at ${fall.x.toFixed(1)}, ${fall.z.toFixed(1)}`);
    else if (far > 0.8 || Math.abs(ends - y(line.at(-1))) > 0.8) wrong.push(`${name}: gets only to ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  return wrong;
}

// ---------- made-up places, on flat land ----------

const TOP = 5.8, path = (pts, lift, more) => piece(-1, -1, pts, { cls: ROAD.path, width: 2.4, flags: lift ? BRIDGE : 0, lanes: 0, name: -1, lift: lift ? Float32Array.from(lift) : null, ...more });
const stairs = (pts, lift, more) => path(pts, lift, { cls: ROAD.steps, width: 2.2, ...more });
const street = (more) => piece(0, 1, [400, 500, 480, 500, 600, 500], more); // 7 m wide, along x: its asphalt lies between z = 496.5 and z = 503.5
const back = (e) => ({ ...e, pts: e.pts.map((_, i) => e.pts[e.pts.length - 2 - i + (i % 2) * 2]), lift: e.lift && e.lift.map((_, i) => e.lift[e.n - 1 - i]) }); // as drawn on the map from the other end
const house = (x0, z0, x1, z1) => ({ h: 30, min: 0, style: 0, seed: 1, name: -1, rings: [[x0, z0, x1, z0, x1, z1, x0, z1]] });
const copy = (tile) => structuredClone({ ...tile });

// name: [ways, the top and the goal on the ground, more of the tile, so many metres stand in the street before at least]
const MADE = {
  'stairs from the middle of the street, a path goes on over it': [[stairs([480, 500, 480, 511], [0, TOP]), path([480, 511, 480, 540], [TOP, TOP]), path([480, 500, 480, 480])], [480, 540, TOP], [480, 480, 0]],
  'the same at a slant': [[stairs([480, 500, 487, 509], [0, TOP]), path([487, 509, 505, 532], [TOP, TOP]), path([480, 500, 480, 480])], [505, 532, TOP], [480, 480, 0]],
  'a ramp': [[path([480, 500, 480, 530], [0, TOP]), path([480, 530, 480, 560], [TOP, TOP]), path([480, 500, 480, 480])], [480, 560, TOP], [480, 480, 0]],
  'stairs along the street, a part of them in it': [[stairs([480, 503.2, 490, 503.2], [0, TOP]), path([490, 503.2, 490, 470], [TOP, TOP]), path([480, 503.2, 470, 507])], [490, 470, TOP], [470, 507, 0]],
  'stairs along the street with a landing': [[stairs([480, 502.8, 485, 502.8], [0, 2.9]), path([485, 502.8, 487, 502.8], [2.9, 2.9]), stairs([487, 502.8, 492, 502.8], [2.9, TOP]), path([492, 502.8, 492, 470], [TOP, TOP]), path([480, 502.8, 470, 507])], [492, 470, TOP], [470, 507, 0]],
  'no room for all steps before the bridge turns away': [[stairs([480, 500, 480, 509], [0, TOP]), path([480, 509, 520, 509], [TOP, TOP]), path([460, 509, 480, 509], [TOP, TOP]), path([480, 500, 480, 480])], [520, 509, TOP], [480, 480, 0]],
  'a foot beside the street, but the way crosses it too low': [[path([480, 487, 480, 511], [0, TOP]), path([480, 511, 480, 540], [TOP, TOP]), path([480, 487, 480, 470])], [480, 540, TOP], [480, 470, 0]],
};

test('made-up stairs and ramps end beside the street, one gets up and down, and the guide knows the way over the street', () => {
  for (const [name, [ways, top, goal, more]] of Object.entries(MADE)) for (const turned of [false, true]) {
    const before = tileOf([street(), ...ways.map((e) => (turned ? back(e) : e))], more), what = `${name}${turned ? ', drawn from the other end' : ''}`;
    assert.ok(metres(standing(before)) > 0.7, `${what}: it stood in the street`);
    const tile = leaveStreets(copy(before));
    assert.deepEqual(standing(tile).map((p) => p.map((v) => +v.toFixed(1))), [], what);
    assert.deepEqual([tile.roads[0].pts, tile.roads[0].lift, tile.roads[0].width], [before.roads[0].pts, null, 7], `${what}: the street is as before`);
    const way = route(tile, top, goal);
    assert.ok(way, `${what}: the guide knows no way`);
    for (let i = 1; i < way.length; i++) { // no steeper than the stairs that are made elsewhere
      const [[ax, az, h0], [bx, bz, h1]] = [way[i - 1], way[i]], l = Math.hypot(bx - ax, bz - az);
      assert.ok(Math.abs(h1 - h0) / l < 0.81, `${what}: ${(Math.abs(h1 - h0) / l).toFixed(2)} steep at ${ax.toFixed(1)}, ${az.toFixed(1)}`);
    }
    assert.deepEqual(walks(world(flat, solidsOf(tile, flat).tile), flat, way), [], what);
  }
});

test('a bridge that comes down over a street and goes up again at once stays up', () => {
  const tile = leaveStreets(tileOf([street(), path([480, 470, 480, 490, 480, 500, 480, 510, 480, 530], [TOP, TOP, 1, TOP, TOP])]));
  assert.deepEqual([...tile.roads[1].lift].map((h) => +h.toFixed(1)), [TOP, TOP, TOP, TOP, TOP]);
});

test('where there is no room, at the border of a tile and beside a street nothing changes', () => {
  const same = {
    'houses on both sides, and a bridge that is too near': [[stairs([480, 500, 480, 507], [0, TOP]), path([480, 507, 480, 540], [TOP, TOP], { steel: true })], { buildings: [house(440, 504, 478.7, 540), house(481.3, 504, 520, 540)] }],
    'the foot at the border of the tile': [[stairs([0, 500, 0, 511], [0, TOP]), path([0, 511, 0, 540], [TOP, TOP])], { roads: [piece(0, 1, [0, 480, 0, 520])] }],
    'stairs on the pavement': [[stairs([480, 505.2, 490, 505.2], [0, TOP]), path([490, 505.2, 490, 470], [TOP, TOP])], {}],
    'a footpath on the ground over the street': [[path([480, 480, 480, 500, 480, 520])], {}],
  };
  for (const [name, [ways, { roads = [street()], ...more }]] of Object.entries(same)) {
    const before = tileOf([...roads, ...ways], more), now = leaveStreets(copy(before));
    assert.deepEqual(now.roads.map(({ pts, lift, cls }) => [pts, lift, cls]), before.roads.map(({ pts, lift, cls }) => [pts, lift, cls]), name);
  }
});

// ---------- the real city ----------

const data = (name) => fs.readFileSync(new URL(`../public/data/${name}`, import.meta.url)), files = new Set(JSON.parse(data('ground.json')).files);
const decoded = (tx, tz) => {
  const file = fileOf(tx, tz, files);
  return file && decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${file}.bin`), tx, tz))), tx, tz, terrain);
};

// Near stations: a place on the bridge, and one on the ground beyond the street or beside the foot, with the height above the ground
const PLACES = {
  Damai: [[1433.8, -746, 5.8], [1433.6, -761.6, 0]], // back
  'UiTM Shah Alam': [[-23438, 10447.3, 5.8], [-23425.8, 10469.2, 0]],
  'Chan Sow Lin': [[501.3, 3243.9, 5.8], [521.3, 3226.2, 0]],
  'Muzium Negara, north': [[-2635.3, 2107.6, 5.8], [-2666.1, 2055.6, 0]],
  'Hang Tuah': [[-474.1, 2016.9, 10.8], [-491.4, 2040.8, 0]],
  Bandaraya: [[-1884.6, 263, 9.4], [-1850.2, 254.2, 0]], // aside
  Bangsar: [[-3641.3, 3406.4, 5.8], [-3665.5, 3398.1, 0]],
  Kerinchi: [[-4887.4, 4756.2, 5.8], [-4917.1, 4729.2, 0]],
  KLCC: [[393.6, -199, 5.8], [407.9, -229.3, 0]],
  Taipan: [[-13482.5, 12148, 5.8], [-13488, 12188.7, 0]],
  'Medan Tuanku': [[-1541.4, -162.2, 5.8], [-1530.5, -140.4, 0]],
  'Tun Sambanthan': [[-2414.3, 2840.2, 5.8], [-2445.5, 2840.4, 0]],
  'Kelana Jaya': [[-11844.7, 4998.1, 5.8], [-11884.6, 4990.1, 0]], // only the foot moved
  'Muzium Negara, south': [[-2918.5, 2331.9, 5.8], [-2896.3, 2357, 0]],
  'Asia Jaya': [[-8000.1, 6075.7, 5.8], [-8015.7, 6072.4, 0]], // round a corner
  'KLIA T2': [[-3023.1, 45632.2, 6], [-3049.1, 45634.5, 0]],
  'Taman Midah': [[2293.5, 5877.5, 5.8], [2263.8, 5862.9, 0]], // steeper from the same foot
  'Pasar Seni': [[-1932.7, 1507.1, 9.6], [-1934.6, 1523.1, 0]],
  'Putrajaya & Cyberjaya': [[-4558.1, 25042.7, 10.8], [-4600.5, 25000, 0]],
  'Sultan Ismail': [[-1775, -301.8, 5.8], [-1795.1, -307.2, 0]], // the bridge stays up over the street
};

test('near stations one gets from the bridge to the ground and up again', async () => {
  const wrong = [];
  for (const [name, [top, goal]] of Object.entries(PLACES)) {
    const t = await cityTile(Math.floor(top[0] / 1000), Math.floor(top[1] / 1000)), way = route(t, top, goal);
    if (!way) {
      wrong.push(`${name}: the guide knows no way`);
      continue;
    }
    const { tile } = solidsOf(t, terrain, (walls) => buildBuildings({ ...t, all: t.buildings }, terrain, 2, walls)), x = (top[0] + goal[0]) / 2, z = (top[1] + goal[1]) / 2;
    wrong.push(...walks(world(terrain, around(tile, x, z, 90)), terrain, way).map((text) => `${name}: ${text}`));
    const left = standing(t).filter(([a, b]) => way.some(([c, d]) => Math.hypot(a - c, b - d) < 8));
    if (left.length) wrong.push(`${name}: ${metres(left).toFixed(1)} m still stand in the street, at ${left[0].map((v) => v.toFixed(1)).join(', ')}`);
  }
  assert.deepEqual(wrong, []);
});

// Less than 300 m from a station something still stands in a street here, see docs/handover/stairs-in-streets.md
const LEFT = [];

test('less than 300 m from any station no other stairs or ramps stand in a street', () => {
  const { stations } = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin')))), tiles = new Map(), NEAR = 300, found = [];
  for (const { x, z } of stations) for (const a of [-NEAR, NEAR]) for (const b of [-NEAR, NEAR]) tiles.set([x + a, z + b].map((v) => Math.floor(v / 1000)).join(), null);
  for (const key of tiles.keys()) for (const p of standing(decoded(...key.split(',').map(Number)) ?? tileOf([]))) if (stations.some(({ x, z }) => Math.hypot(p[0] - x, p[1] - z) < NEAR)) found.push(p);
  assert.ok(tiles.size > 200, `only ${tiles.size} tiles`);
  const other = found.filter(([x, z]) => LEFT.every(([a, b]) => Math.hypot(a - x, b - z) > 12));
  assert.deepEqual(other.map(([x, z, , h]) => `${x.toFixed(1)}, ${z.toFixed(1)}: ${h.toFixed(1)} m high`), []);
});
