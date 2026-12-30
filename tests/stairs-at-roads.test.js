// Stairs and footpaths that lead on to a raised road for cars end at its edge, as high as the road is there, and one gets up and down. On the map they go on to the middle of the road and
// come down from there. So until 30 December 2026 they were up to 5 m too low at the edge. reachRoads() in src/world/stairs.js gives them other heights.
// Run: npm test -- tests/stairs-at-roads.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { BRIDGE, ROAD, STYLE, ZEBRA } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { buildBuildings } from '../src/world/buildings.js';
import { closeEnds } from '../src/world/ends.js';
import { SOLID, SURFACE, buildRoads, solidOf } from '../src/world/roads.js';
import { reachRoads } from '../src/world/stairs.js';
import { decode } from '../src/world/tile.js';
import { findWay } from '../src/world/ways.js';
import { around, go, press, solidsOf, world } from './press.js';
import { looks } from './rails.js';
import { ASPHALT, above, cityTile, flat, piece, terrain, tileOf } from './streets.js';

const TILE = 1000, THICK = 1.1, TALL = 1.7; // metres: a tile of the map, a road for cars with its concrete, and somebody who walks there
const walked = (e) => e.cls > ROAD.service && !e.made && !e.steel;

// The pieces of the raised roads for cars in a tile. open: the road ends there, with no junction, and does not go on in the next tile
const cutOff = (...at) => at.some((v) => v < 0.06 || v > TILE - 0.06);
const partsOf = ({ roads }) => roads.filter((e) => e.lift && e.cls <= ROAD.service).flatMap(({ pts, lift, width, n, ta, tb }) => Array.from({ length: n - 1 }, (_, i) => {
  const [ax, az, bx, bz] = pts.subarray(i * 2, i * 2 + 4);
  return { ax, az, dx: bx - ax, dz: bz - az, h: lift[i], g: lift[i + 1], half: width / 2, open: [!i && !(ta > 0) && !cutOff(ax, az), i === n - 2 && !(tb > 0) && !cutOff(bx, bz)] };
}));
// How much higher than y the surface of a raised road is at a place of a tile, of the one that is closest to that, or null
function deckOf({ ox, oz }, land, parts) {
  return (x, z, y, most = 6) => {
    let best = null;
    for (const { ax, az, dx, dz, h, g, half, open } of parts) {
      const px = x - ox - ax, pz = z - oz - az, t = Math.max(0, Math.min(1, (px * dx + pz * dz) / (dx * dx + dz * dz || 1))), far = Math.hypot(dx * t - px, dz * t - pz);
      if (far > half || (far > 0.1 && ((!t && open[0]) || (t === 1 && open[1])))) continue; // beyond the end of a road there is none
      const up = h + (g - h) * t, off = land.at(ox + ax + dx * t, oz + az + dz * t) + up - y;
      if (up > 0.3 && Math.abs(off) < most && (best === null || Math.abs(off) < Math.abs(best))) best = off;
    }
    return best;
  };
}

// ---------- the real city ----------

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url)), files = new Set(JSON.parse(data('ground.json')).files);
const decoded = (tx, tz) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz))), tx, tz, terrain);

test('stairs and footpaths are as high as the raised road where they reach its edge', () => {
  const low = [];
  let edges = 0;
  for (let tx = -6; tx < 6; tx++) for (let tz = -6; tz < 6; tz++) {
    const t = decoded(tx, tz), parts = partsOf(t);
    for (const e of t.roads) if (e.lift && walked(e)) {
      const box = [0, 1].map((k) => [Math.min, Math.max].map((f) => f(...e.pts.filter((_, i) => i % 2 === k)))), beside = (a, d, half, [least, most]) => Math.max(a, a + d) > least - half && Math.min(a, a + d) < most + half;
      const deck = deckOf(t, terrain, parts.filter((p) => beside(p.ax, p.dx, p.half, box[0]) && beside(p.az, p.dz, p.half, box[1])));
      const dots = []; // every 5 cm along the way: [x, z, how much higher the road is there or null, is it a point of the map]
      for (let i = 1; i < e.n; i++) {
        const [ax, az, bx, bz] = e.pts.subarray(i * 2 - 2, i * 2 + 2), many = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.05));
        for (let k = i > 1 ? 1 : 0; k <= many; k++) {
          const x = t.ox + ax + ((bx - ax) * k) / many, z = t.oz + az + ((bz - az) * k) / many;
          dots.push([x, z, deck(x, z, terrain.at(x, z) + e.lift[i - 1] + ((e.lift[i] - e.lift[i - 1]) * k) / many), k % many === 0]);
        }
      }
      // Each part of it over or below a road: if one of its points lies on that, how much too low is it where it leaves the road?
      for (let from = 0, to; from < dots.length; from = to + 1) {
        for (to = from; to < dots.length && dots[to][2] !== null;) to++;
        const part = dots.slice(from, to);
        if (!part.some(([, , off, point]) => point && Math.abs(off) < 0.3)) continue;
        for (const [x, z, off] of [from > 0 && part[0], to < dots.length && part.at(-1)].filter(Boolean)) {
          edges++;
          if (off > 0.15) low.push([+x.toFixed(1), +z.toFixed(1), +off.toFixed(2)]);
        }
      }
    }
  }
  const near = low.filter(([x, z]) => Math.hypot(x, z) < 3000);
  assert.ok(edges > 200, `only ${edges} places`);
  assert.deepEqual(near.filter(([, , off]) => off > 0.3), [], 'within 3 km of the Petronas Towers');
  assert.ok(low.length < 16, `${low.length} of ${edges} are too low: ${low.map((p) => p.join(', ')).join(' | ')}`);
});

// Stairs near stations that were 1 m to 4.6 m too low at the edge of the road: the point of the map in the middle of the road where they begin, and one on the ground behind them
const PLACES = {
  'Dang Wangi, east': [[-999.8, 168], [-990.6, 166.3]],
  'Dang Wangi, west': [[-1000.05, 168.2], [-1007.6, 179.9]], // at the border of the tile: the road goes on in the next one
  'Masjid Jamek, east': [[-1157.7, 1008.8], [-1160.1, 1022.9]],
  'Masjid Jamek, west': [[-1175.1, 1006.8], [-1186.4, 1005.4]],
  'Merdeka, north': [[-1261.8, 1686.5], [-1248.2, 1689.9]],
  'Merdeka, south': [[-1314.5, 1849.4], [-1301.1, 1858.3]],
  'Pasar Seni': [[-1865.1, 1701.1], [-1857.1, 1680.3]],
  'Pasar Seni, south': [[-1765.1, 1936.4], [-1755.3, 1927.2]],
  'Pasar Seni, over the river': [[-2001.4, 2167.2], [-2000.8, 2157.1]],
  'Maharajalela, east': [[-1762.5, 2347.9], [-1739.4, 2359.7]],
  'Maharajalela, west': [[-1762.5, 2347.9], [-1756.6, 2371.1]],
  PWTC: [[-2251.2, -743], [-2251.3, -761.5]],
  "Dato' Keramat": [[2582.3, -698.7], [2582.2, -685.5]],
  Bangsar: [[-3276, 3681.6], [-3290.2, 3683]],
  'Taman Jaya': [[-7168.3, 5712.4], [-7172.8, 5722.5]],
  'Phileo Damansara': [[-7567.8, 3231.8], [-7571.6, 3222.7]],
};
const made = new Map();
async function tileOver(x, z) {
  const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), key = `${tx},${tz}`;
  if (!made.has(key)) {
    const t = await cityTile(tx, tz);
    made.set(key, { t, ...solidsOf(t, terrain, (walls) => buildBuildings({ ...t, all: t.buildings }, terrain, 2, walls)) });
  }
  return made.get(key);
}

// The shortest way on foot from a place on a road to one on the ground, along the middle of the footpaths and stairs: [x, z, metres above the ground]…, or null
function down({ roads, ox, oz }, from, to) {
  const points = roads.filter(walked).flatMap((e) => Array.from({ length: e.n }, (_, i) => ({ e, i, x: ox + e.pts[i * 2], z: oz + e.pts[i * 2 + 1], h: e.lift?.[i] ?? 0, cost: Infinity, before: null })));
  const near = points.filter((p) => Math.hypot(p.x - from[0], p.z - from[1]) < 40), open = new Set(near), far = (p, [x, z]) => Math.hypot(p.x - x, p.z - z);
  for (const p of near) if (far(p, from) < 0.1 && p.h > 0.5) p.cost = 0;
  while (open.size) {
    const a = [...open].reduce((p, q) => (q.cost < p.cost ? q : p));
    if (a.cost === Infinity) return null;
    if (far(a, to) < 0.1 && a.h < 0.1) {
      const way = [];
      for (let p = a; p; p = p.before) way.unshift([p.x, p.z, p.h]);
      return way;
    }
    open.delete(a);
    for (const b of open) {
      const metres = far(b, [a.x, a.z]);
      if ((b.e === a.e ? Math.abs(b.i - a.i) === 1 : metres < 0.1 && Math.abs(b.h - a.h) < 0.36) && a.cost + metres < b.cost) Object.assign(b, { cost: a.cost + metres, before: a });
    }
  }
  return null;
}

test('near stations one gets down such stairs and up again, no concrete is in the way, and the guide knows them', async () => {
  const wrong = [];
  for (const [name, [from, to]] of Object.entries(PLACES)) {
    const { t, tile } = await tileOver(...from), solids = world(terrain, around(tile, ...from, 60)), deck = deckOf(t, terrain, partsOf(t)), way = down(t, from, to);
    if (!way) {
      wrong.push(`${name}: there is no way`);
      continue;
    }
    const points = way.map(([x, z, h]) => [x, z, terrain.at(x, z) + h]), long = points.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - points[i][0], z - points[i][1]), 0);
    for (const [what, list] of [['down', points], ['up', [...points].reverse()]]) {
      const end = go(solids, list[0][2], list.map(([x, z]) => [x, z]), 8, { each: ({ x, y, z }) => { // a road that is higher than the feet, but not above the head
        const off = deck(x, z, y);
        if (off > 0.4 && off - THICK < TALL) wrong.push(`${name}: in the concrete at ${x.toFixed(0)}, ${z.toFixed(0)}`);
      } });
      if (end.fall || end.far > 0.5) wrong.push(`${name}: one does not get ${what}, only to ${end.x.toFixed(1)}, ${end.z.toFixed(1)}`);
    }
    const [[x, z]] = way, box = { x0: x - 90, x1: x + 90, z0: z - 90, z1: z + 90 }, steps = findWay([t], { from: { x, z, lift: way[0][2] }, to: [{ x: to[0], z: to[1] }], box }, terrain);
    let step;
    do step = steps.next(); while (!step.done);
    let guided = 0, last = [x, z];
    for (let i = 0, { points: p } = step.value; i <= p.length; i += 3) {
      const next = i < p.length ? [p[i], p[i + 1]] : to;
      guided += Math.hypot(next[0] - last[0], next[1] - last[1]);
      last = next;
    }
    if (guided > long + 5) wrong.push(`${name}: the guide leads ${guided.toFixed(0)} m around, not the ${long.toFixed(0)} m down these stairs`);
  }
  assert.deepEqual([...new Set(wrong)], []);
});

// Where a footpath or stairs are more than 5 cm higher than the asphalt of a raised road: [x, z, metres]. A threshold is lower
const own = ([, kind, cls]) => cls > ROAD.service && !ASPHALT.has(kind), concrete = ([, kind]) => kind === SURFACE.concrete;
function sticks(at, x, z, r, what = own, least = 0.05, most = 0.8) {
  const out = [];
  for (let px = x - r; px <= x + r; px += 0.2) for (let pz = z - r; pz <= z + r; pz += 0.2) {
    const found = at(px, pz), road = found.find(([, kind]) => ASPHALT.has(kind)), high = road && found.find((f) => what(f) && f[0] - road[0] < most);
    if (high && high[0] - road[0] > least) out.push([+px.toFixed(1), +pz.toFixed(1), +(high[0] - road[0]).toFixed(2)]);
  }
  return out;
}
test('there nothing of them sticks out of the asphalt', async () => {
  const wrong = {}, room = 4;
  // At these two another way reaches into the road on the map: a pavement, and stairs that lead on in the next tile
  for (const [name, [[x, z]]] of Object.entries(PLACES)) if (name !== 'Merdeka, south' && name !== 'Pasar Seni, over the river') {
    const tiles = new Set(); // at Dang Wangi one half of the crossing lies on the asphalt of the next tile
    for (const dx of [-room, room]) for (const dz of [-room, room]) tiles.add(await tileOver(x + dx, z + dz));
    const at = above(...[...tiles].map(({ t, mesh }) => [mesh, t.ox, t.oz])), found = sticks(at, x, z, room);
    // There the road bends below the crossing, and falls away at one side of it. The edge of the crossing lies deep enough that it does not come out, see SUNK in roads.js
    if (name.startsWith('Dang Wangi')) found.push(...sticks(at, x, z, room, concrete, 0.005, 0.4));
    if (found.length) wrong[name] = found;
  }
  assert.deepEqual(wrong, {});
});

// ---------- made-up roads and stairs, on flat land ----------

const M = 500, SIZE = 7, EDGE = SIZE / 2; // metres: here the stairs begin in the middle of the road, and so wide is that
const heading = (degrees) => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
// A way through places, [x, z, height], in metres from the place where the stairs begin
const way = (cls, width, places, more) => piece(-1, -1, places.flatMap(([x, z]) => [M + x, M + z]), {
  cls, width, lanes: cls > ROAD.service ? 0 : 2, name: -1, flags: places.some((p) => p[2]) ? BRIDGE : 0, lift: places.some((p) => p[2]) ? Float32Array.from(places, (p) => p[2] ?? 0) : null, ...more,
});
const drive = (...places) => way(ROAD.street, SIZE, places), stairs = (...places) => way(ROAD.steps, 2.4, places), path = (...places) => way(ROAD.path, 2.2, places);
const numbers = ({ cls, flags, n, pts, lift }) => [cls, flags, n, [...pts], lift && [...lift]];

// Such ways with their ends closed and their heights settled as in the real city. No road for cars is another one after that, and what is new comes behind all others.
function settled(ways, buildings = []) {
  const tile = tileOf(ways.map((e) => ({ ...e, pts: e.pts.slice(), lift: e.lift?.slice() ?? null })), { buildings });
  closeEnds(tile, flat);
  const roads = [...tile.roads], before = roads.map(numbers);
  reachRoads(tile, flat);
  roads.forEach((e, i) => {
    assert.equal(tile.roads[i], e, 'a way has another number');
    if (e.cls <= ROAD.service) assert.deepEqual(numbers(e), before[i], 'a road for cars is another one');
  });
  return { tile, before, stays: () => assert.deepEqual(tile.roads.map(numbers), before) };
}
function city(ways, plain = false) {
  const { tile } = settled(ways), { mesh, tile: parts } = solidsOf(tile, flat, () => {}, plain), solids = world(flat, parts);
  const arrives = (places, how) => {
    const { fall, far } = go(solids, places[0][2] ?? 0, places.map(([x, z]) => [M + x, M + z]), 30, how);
    return !fall && far < 0.5;
  };
  return {
    tile, mesh,
    leads: (places) => [{}, { run: true, dt: 0.05 }].every((how) => arrives(places, how) && arrives([...places].reverse(), how)),
    falls: (places) => places.flatMap(([x, z, y]) => [{}, { run: true, dt: 0.05 }].flatMap((how) => press(solids, y, [M + x, M + z], 16, 5, how))).filter((f) => f.deep > 1.6).map((f) => `${(f.x - M).toFixed(1)}, ${(f.z - M).toFixed(1)}: ${f.deep.toFixed(1)} m`),
  };
}
// How high a way on foot is at a place, the highest one if there are several, or null
const heightAt = ({ roads }, x, z) => {
  let high = null;
  for (const e of roads) if (walked(e)) for (let i = 1; i < e.n; i++) {
    const [ax, az, bx, bz] = e.pts.subarray(i * 2 - 2, i * 2 + 2), dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((M + x - ax) * dx + (M + z - az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(ax + dx * t - M - x, az + dz * t - M - z) < 0.05) high = Math.max(high ?? 0, e.lift ? e.lift[i - 1] + (e.lift[i] - e.lift[i - 1]) * t : 0);
  }
  return high;
};
const steepest = ({ roads }, kind) => Math.max(0, ...roads.filter((e) => walked(e) && e.lift && (e.cls === ROAD.steps) === (kind === ROAD.steps)).flatMap((e) => Array.from({ length: e.n - 1 }, (_, i) => {
  const [ax, az, bx, bz] = e.pts.subarray(i * 2, i * 2 + 4);
  return Math.abs(e.lift[i + 1] - e.lift[i]) / Math.hypot(bx - ax, bz - az);
})));

test('stairs on to a road and a pavement beside it: one gets up from both sides, not too steeply, and nobody falls', () => {
  const wrong = [];
  // high: the road, far: the pavement is so far from its middle, on the ground, climb: the road goes up
  for (const high of [2.2, 4, 5.5, 7]) for (const degrees of [90, 60, 130]) for (const far of [5.4, 7.5, 12]) for (const climb of [0, 0.06]) {
    const [dx, dz] = heading(degrees), foot = [(far * dx) / dz, far], edge = [(EDGE * dx) / dz, EDGE], top = high + climb * edge[0], where = `${high} m high, at ${degrees} degrees, a pavement ${far} m away${climb ? ', the road climbs' : ''}`;
    const { tile, mesh, leads, falls } = city([drive([-60, 0, high - 60 * climb], [60, 0, high + 60 * climb]), stairs([0, 0, high], foot), path([foot[0] - 30, far], foot), path(foot, [foot[0] + 30, far])]);
    if (Math.abs(heightAt(tile, ...edge) - top + 0.03) > 0.04) wrong.push(`${where}: ${heightAt(tile, ...edge)?.toFixed(2)} m high at the edge of the road`);
    if (steepest(tile, ROAD.steps) > 0.805 || steepest(tile, ROAD.path) > 0.36) wrong.push(`${where}: too steep`);
    // Where the stairs end on the ground they still stand on one half of the pavement, as before: one walks around their foot
    const landing = heightAt(tile, ...foot), line = landing > 0.2 ? far : far + 1.6;
    for (const side of [-25, 25]) if (!leads([[-8, 0, high - 8 * climb], [0, 0], foot, [foot[0], line], [foot[0] + side, line, 0]])) wrong.push(`${where}: one does not get to the pavement on the side of ${side} m`);
    if (!leads([[foot[0] - 28, line, 0], [foot[0], line], [foot[0] + 28, line, 0]])) wrong.push(`${where}: one does not get along the pavement`);
    for (const f of new Set(falls([[0, 0, high], [...edge, top], [...foot, landing]].filter(([, , y]) => y > 1.4)))) wrong.push(`${where}: falls at ${f}`);
    const out = sticks(above([mesh, 0, 0]), M, M, EDGE - 0.2);
    if (out.length) wrong.push(`${where}: ${out[0][2]} m of it stick out of the road`);
  }
  assert.deepEqual(wrong, []);
});

test('a landing has no narrow gaps at its corners: if it would be only a bit too high for closed sides it lies lower', async () => {
  // The sides of a footpath go down to the ground where it is no higher than 2.45 m, see SOLID in roads.js. Beside a road that is lower than 3.1 m they always do, see the next test
  for (const [high, landing] of [[4.1, 2.38], [4.3, 2.38], [4.6, 3.02]]) {
    const { tile, leads } = city([drive([-40, 0, high], [40, 0, high]), stairs([0, 0, high], [0, 7.5]), path([-30, 7.5], [0, 7.5]), path([0, 7.5], [30, 7.5])]), is = heightAt(tile, 0, 7.5);
    assert.ok(Math.abs(is - landing) < 0.05, `below a road of ${high} m it is ${is.toFixed(2)} m high`);
    assert.ok(steepest(tile, ROAD.steps) < 0.805 && leads([[-8, 0, high], [0, 0], [0, 7.5], [25, 7.5, 0]]), `${high} m`);
  }
  // In the city: near Merdeka and near Dato' Keramat
  for (const [x, z] of [[-1260.6, 1691.8], [2577.7, -692.9]]) {
    const { roads, ox, oz } = (await tileOver(x, z)).t, is = Math.max(...roads.filter((e) => walked(e) && e.lift).flatMap((e) => Array.from(e.lift, (h, i) => (Math.hypot(ox + e.pts[i * 2] - x, oz + e.pts[i * 2 + 1] - z) < 0.1 ? h : 0))));
    assert.ok(is > 2 && is < 2.45, `the landing at ${x}, ${z} is ${is.toFixed(2)} m high`);
  }
});

test('beside a road that still stands on walls the stairs do so, too, and nobody looks into them at its edge. What passes below stays open', () => {
  const wrong = [], far = 4;
  for (const plain of [false, true]) for (const high of [2.5, 2.8, 3.05, 3.4]) {
    const { tile, mesh } = city([drive([-40, 0, high], [40, 0, high]), stairs([0, 0, high], [0, 12]), path([0, 12], [0, 40])], plain), look = looks(mesh);
    let open = 0;
    for (let z = EDGE + 0.4; z < 9; z += 0.1) for (const side of [-1, 1]) for (const y of [0.3, 1.2, 2.1]) if (y < heightAt(tile, 0, z) - 0.1 && look(M + side * far, M + z, M, M + z, y) > far - 1.1) open++;
    if (high < SOLID[0] ? open : !open) wrong.push(`${high} m high${plain ? ', weak devices' : ''}: open at ${open} places`);
  }
  // A footbridge that goes on for some metres before its stairs. Without a path below it, it would stand on walls
  const bridge = [drive([-40, 0, 3], [40, 0, 3]), path([0, 0, 3], [0, 14, 3]), stairs([0, 14, 3], [0, 19]), path([0, 19], [0, 40])], through = [[-15, 9, 0], [15, 9, 0]];
  if (city(bridge).leads(through)) wrong.push('a footbridge with nothing below it is open');
  if (!city([...bridge, path([-20, 9], [20, 9])]).leads(through)) wrong.push('one does not get through below a footbridge');
  assert.deepEqual(wrong, []);
});

test('in the city there is no slit at the edge of a road that stands on walls', () => {
  const wrong = [];
  let edges = 0;
  for (const [tx, tz] of [[-1, 0], [-2, 1], [-6, 4], [-8, 5], [-5, 0], [-2, -1]]) {
    const t = decoded(tx, tz), deck = deckOf(t, terrain, partsOf(t));
    for (const e of t.roads) if (walked(e) && e.sunk && e.lift) for (const i of [0, e.n - 1]) {
      const h = e.lift[i], x = t.ox + e.pts[i * 2], z = t.oz + e.pts[i * 2 + 1];
      if (h <= SOLID[1] || h > SOLID[0] - 0.1 || deck(x, z, terrain.at(x, z) + h, 0.4) !== null) continue; // only just outside of a road, and where that has walls below it
      for (const o of t.roads) if (walked(o) && o.lift && !o.sunk) for (const k of [0, o.n - 1]) if (Math.hypot(o.pts[k * 2] - e.pts[i * 2], o.pts[k * 2 + 1] - e.pts[i * 2 + 1]) < 0.05 && Math.abs(o.lift[k] - h) < 0.1) {
        edges++;
        if (solidOf(o) < h) wrong.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${h.toFixed(2)} m high`);
      }
    }
  }
  assert.ok(edges > 4, `only ${edges} of them`);
  assert.deepEqual(wrong, []);
});

// The way that the guide takes on foot from one place on the ground to another one: [x, z, metres above the ground]…
function guided(t, land, from, to) {
  const [x0, x1, z0, z1] = [0, 1].flatMap((k) => [Math.min(from[k], to[k]) - 80, Math.max(from[k], to[k]) + 80]), steps = findWay([t], { from: { x: from[0], z: from[1], lift: 0 }, to: [{ x: to[0], z: to[1] }], box: { x0, x1, z0, z1 } }, land);
  let step;
  do step = steps.next(); while (!step.done);
  const p = step.value.points, way = [[...from, 0]];
  for (let i = 0; i < p.length; i += 3) way.push([p[i], p[i + 1], p[i + 2] - land.at(p[i], p[i + 1])]);
  return [...way, [...to, 0]];
}

test('one walks past a landing on the ground, on a path around its stairs, and the guide leads there', async () => {
  const wrong = [];
  for (const high of [4, 5.5, 6.5]) for (const degrees of [90, 70]) for (const far of [5.4, 7.5]) {
    const [dx, dz] = heading(degrees), x = (far * dx) / dz, where = `${high} m high, at ${degrees} degrees, a pavement ${far} m away`;
    const { tile, leads } = city([drive([-60, 0, high], [60, 0, high]), stairs([0, 0, high], [x, far]), path([x - 30, far], [x, far]), path([x, far], [x + 30, far])]), way = guided(tile, flat, [M + x - 28, M + far], [M + x + 28, M + far]);
    if (heightAt(tile, x, far) < 0.6) wrong.push(`${where}: there is no landing`);
    if (Math.max(...way.map(([, , h]) => h)) > 0.1) wrong.push(`${where}: the guide leads over the landing`);
    if (!leads(way.map(([px, pz]) => [px - M, pz - M, 0]))) wrong.push(`${where}: one does not get along there`);
  }
  // Where a house or a street is in the way of it there is none
  const ways = [drive([-40, 0, 4], [40, 0, 4]), stairs([0, 0, 4], [0, 7.5]), path([-30, 7.5], [0, 7.5]), path([0, 7.5], [30, 7.5])], beyond = ({ tile, before }) => tile.roads.slice(before.length).filter((e) => e.pts.some((v, i) => i % 2 && v > M + 9)).length;
  const house = { style: STYLE.shop, min: 0, h: 15, rings: [Float32Array.from([-20, 9.5, 20, 9.5, 20, 25, -20, 25], (v) => M + v)] }, street = way(ROAD.tertiary, 8, [[-40, 13.5], [40, 13.5]]);
  assert.deepEqual([settled(ways), settled(ways, [house]), settled([...ways, street])].map(beyond), [1, 0, 0]);
  // It touches no stairs: seen from the path, the rail at their foot is as high as without it, where it would open for a way
  const [here, there] = [[], [house]].map((buildings) => looks(buildRoads(settled(ways, buildings).tile, flat, 2, null).mesh)), top = (look, x) => {
    let y = 0;
    while (y < 5 && look(M + x, M + 11, M + x, M + 7.5, y + 0.005) < 3) y += 0.01;
    return y;
  };
  for (let x = -7; x < 7; x += 0.05) if (Math.abs(top(here, x) - top(there, x)) > 0.02) wrong.push(`the rail at x ${x.toFixed(2)} is ${top(here, x).toFixed(2)} m high, without the path ${top(there, x).toFixed(2)} m`);
  // In the city: near Merdeka and near Maharajalela
  for (const [from, to] of [[[-1276, 1700], [-1226, 1691]], [[-1288, 1713], [-1248, 1690]], [[-1287, 1859], [-1326, 1825]], [[-1294, 1871], [-1326, 1825]]]) {
    const { t, tile } = await tileOver(...from), way = guided(t, terrain, from, to), end = go(world(terrain, around(tile, ...from, 80)), terrain.at(...from), way.map(([x, z]) => [x, z]), 30);
    if (Math.max(...way.map(([, , h]) => h)) > 0.1) wrong.push(`${from}: the guide leads over the landing`);
    if (end.fall || end.far > 0.5) wrong.push(`${from}: one gets only to ${end.x.toFixed(1)}, ${end.z.toFixed(1)}`);
  }
  assert.deepEqual(wrong, []);
});

test('with enough room they come down without a landing, on weak devices too, and a footpath becomes a ramp or stairs', () => {
  const wrong = [];
  for (const plain of [false, true]) for (const [what, on] of [['stairs', stairs], ['a footpath', path]]) for (const high of [1.2, 3, 5.5]) for (const far of [high * 1.6 + 2, 30]) {
    const { tile, leads } = city([drive([-40, 0, high], [40, 0, high]), on([0, 0, high], [0, far]), path([0, far], [0, 50])], plain), where = `${what}, ${high} m high, on the ground after ${far.toFixed(0)} m${plain ? ', weak devices' : ''}`;
    if (Math.abs(heightAt(tile, 0, EDGE) - high + 0.03) > 0.01) wrong.push(`${where}: ${heightAt(tile, 0, EDGE).toFixed(2)} m high at the edge`);
    if (steepest(tile, ROAD.steps) > 0.805 || steepest(tile, ROAD.path) > 0.36) wrong.push(`${where}: too steep`);
    if (!leads([[-8, 0, high], [0, 0], [0, 48, 0]])) wrong.push(`${where}: one does not get up and down`);
  }
  assert.deepEqual(wrong, []);
});

test('between two raised roads a way goes from edge to edge, and a crossing lies on the road', () => {
  const wrong = [];
  for (const [high, low, apart] of [[5.5, 5, 12], [5.5, 4, 12], [5.5, 4, 8.6], [4, 4, 10]]) {
    const { tile, leads } = city([drive([-40, 0, high], [40, 0, high]), drive([-40, apart, low], [40, apart, low]), stairs([0, 0, high], [0, apart, low])]), where = `${high} m and ${low} m high, ${apart} m apart`;
    if (Math.abs(heightAt(tile, 0, EDGE) - high) > 0.04) wrong.push(`${where}: ${heightAt(tile, 0, EDGE).toFixed(2)} m high at the edge of the first one`);
    if (!leads([[-8, 0, high], [0, 0], [0, apart], [8, apart, low]])) wrong.push(`${where}: one does not get from one to the other`);
  }
  const high = 5.5, { tile, mesh, leads } = city([drive([-40, 0, high], [40, 0, high]), way(ROAD.path, 3, [[0, -EDGE - 0.4, high], [0, EDGE + 0.4, high]], { flags: ZEBRA | BRIDGE }), stairs([0, EDGE + 0.4, high], [0, 14]), path([0, 14], [0, 40])]), at = above([mesh, 0, 0]);
  if (tile.roads.filter((e) => e.flags & ZEBRA).length !== 1 || at(M, M + 1)[0][0] < high) wrong.push('one does not see the crossing');
  if (!leads([[0, -2, high], [0, 38, 0]])) wrong.push('one does not get from the crossing down the stairs');
  assert.deepEqual(wrong, []);
});

test('where another road is close above, a way takes away no headroom', () => {
  const high = 4, was = (z) => high - 0.12 * z; // as at -4377, 4538 it comes down to a point 7.5 m from the middle of the road
  for (const above of [5.9, 6.3]) { // so high is the other road, which begins 2 m beside this one: there was hardly room for people below it, or just enough
    const { tile } = city([drive([-40, 0, high], [40, 0, high]), drive([-40, 9, above], [40, 9, above]), path([0, 0, high], [0, 7.5, was(7.5)], [0, 30])]), edge = heightAt(tile, 0, EDGE);
    assert.ok(Math.abs(edge - high + 0.03) < 0.01, `${edge} m high at the edge of the road`);
    for (const z of [5.6, 6.5, 7.5]) assert.ok(heightAt(tile, 0, z) < was(z) + 0.06, `below a road of ${above} m it is ${(heightAt(tile, 0, z) - was(z)).toFixed(2)} m higher than before`);
  }
});

test('a crossing at the border of the tile keeps its height there, and comes out of the asphalt soon', () => {
  const high = 4, end = TILE - M, l = Math.hypot(10, 12), { tile } = city([drive([end - 60, 0, high], [end, 0, high]), way(ROAD.path, 3, [[end, 0, high - 0.1], [end - 10, 12]], { flags: ZEBRA | BRIDGE })]);
  const at = (metres) => heightAt(tile, end - (10 * metres) / l, (12 * metres) / l);
  assert.ok(Math.abs(at(0) - high + 0.1) < 0.001, `at the border it is ${at(0)} m high`);
  for (const metres of [0.7, 2, 4]) assert.ok(at(metres) > high + 0.02, `after ${metres} m it is ${at(metres).toFixed(2)} m high, and the asphalt ${high} m`);
});

test('where a street, a house, the border of the tile or a station is in the way all stays as it was', () => {
  const high = 5.5, road = drive([-40, 0, high], [40, 0, high]), steps = stairs([0, 0, high], [0, 5.2]), on = path([0, 5.2], [0, 30]), box = (x0, z0, x1, z1) => [Float32Array.from([x0, z0, x1, z0, x1, z1, x0, z1], (v) => M + v)];
  const house = { style: STYLE.shop, min: 0, h: 15, rings: box(-8, 6, 8, 20) }, side = [stairs([20, 0, high], [20, 14]), path([20, 14], [20, 30])];
  settled([road, steps, on, way(ROAD.tertiary, 8, [[-40, 10], [40, 10]])]).stays();
  settled([road, steps, path([0, 5.2], [0, 6])], [house]).stays();
  settled([road, stairs([0, 0, high], [0, 5.2]), way(ROAD.path, 3, [[0, 5.2], [30, 5.2]], { made: true })]).stays();
  // At the border of the tile: there the next tile goes on with the old height
  const far = 994.5 - M, end = settled([drive([-40, far, high], [40, far, high]), stairs([0, far, high], [0, 500, 1])]);
  end.stays();
  // But other stairs beside them come down from the edge all the same
  const { tile, before } = settled([road, steps, path([0, 5.2], [0, 6]), ...side], [house]);
  assert.deepEqual(tile.roads.slice(0, 3).map(numbers), before.slice(0, 3));
  assert.ok(Math.abs(heightAt(tile, 20, EDGE) - high + 0.03) < 0.01, `${heightAt(tile, 20, EDGE)}`);
});
