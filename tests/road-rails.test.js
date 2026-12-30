// Raised roads for cars have a rail everywhere, except exactly where a footpath or another road goes on from there: who gets on to them from a footpath does not fall off, and
// gets on. The road code makes the rails (opening(), sill(), brim() and raise() in src/world/roads.js, and `part` in src/world/ends.js), and the walking code holds who walks there.
// Run: node --test tests/road-rails.test.js

import assert from 'node:assert/strict';
import test from 'node:test';
import { BRIDGE, ROAD } from '../shared/kinds.js';
import { closeEnds } from '../src/world/ends.js';
import { buildRoads } from '../src/world/roads.js';
import { around, go, press, solidsOf, tileOver, world } from './press.js';
import { looks } from './rails.js';
import { hollows } from './rays.js';
import { flat, piece, terrain, tileOf } from './streets.js';

const HIGH = 1.75; // metres: only roads and footpaths that are so high count here
const LOW = 1.5; // metres: on the map stairs begin in the middle of a road. At its edge they may be 1.3 m lower, see DROP in roads.js, and who runs comes down one step further
const show = ({ x, z, deep }) => `${x.toFixed(1)}, ${z.toFixed(1)}: ${deep.toFixed(1)} m`;
const drives = (e) => e.cls <= ROAD.service;

// ---------- the real city ----------

const REACH = 14; // metres around such a place that count

// The place so many metres along a raised way, and the direction there: { x, z, h, dx, dz }, or null behind its end
function along({ pts, lift, n }, metres) {
  for (let i = 1, rest = metres; i < n; i++) {
    const x = pts[i * 2 - 2], z = pts[i * 2 - 1], dx = pts[i * 2] - x, dz = pts[i * 2 + 1] - z, l = Math.hypot(dx, dz);
    if (rest < l) return { x: x + (dx * rest) / l, z: z + (dz * rest) / l, h: lift[i - 1] + ((lift[i] - lift[i - 1]) * rest) / l, dx: dx / l, dz: dz / l };
    rest -= l;
  }
  return null;
}

// How high a raised way is at a place that lies on it or less than `room` beside it, or null
function heightOf({ pts, lift, n, width }, x, z, room) {
  for (let i = 1; i < n; i++) {
    const ax = pts[i * 2 - 2], az = pts[i * 2 - 1], dx = pts[i * 2] - ax, dz = pts[i * 2 + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(ax + dx * t - x, az + dz * t - z) < width / 2 + room) return lift[i - 1] + (lift[i] - lift[i - 1]) * t;
  }
  return null;
}

// What this test wants to know of a tile. crossings: where a raised footpath lies on a raised road or touches it, as high as that. onRoads: places on the raised roads, every two metres
// in the middle and near both edges. paths: the raised footpaths, each a list of places on it. Each place is [x, z, h], h: metres above the ground
function placesOf({ roads, ox, oz }) {
  const raised = roads.filter((e) => e.lift && !e.steel), cars = raised.filter(drives), crossings = [], onRoads = [], paths = [];
  for (const path of raised.filter((e) => !drives(e))) {
    const list = [];
    for (let d = 0.2, p; (p = along(path, d)); d += 0.5) {
      list.push([ox + p.x, oz + p.z, p.h]);
      if (p.h < HIGH || crossings.some(([x, z]) => Math.hypot(ox + p.x - x, oz + p.z - z) < 1.2)) continue;
      if (cars.some((e) => Math.abs((heightOf(e, p.x, p.z, 0.3) ?? Infinity) - p.h) < 0.6)) crossings.push(list.at(-1));
    }
    paths.push(list);
  }
  for (const e of cars) for (let d = 0.3, p; (p = along(e, d)); d += 2) for (const out of [0, 0.7 - e.width / 2, e.width / 2 - 0.7]) if (p.h > HIGH) onRoads.push([ox + p.x - p.dz * out, oz + p.z + p.dx * out, p.h]);
  return { crossings, onRoads, paths };
}

// Presses from such places around x0, z0 in so many directions, `far` metres, walking and running. Returns the falls, and how many places there are where somebody can stand.
async function pressFrom(x0, z0, starts, turns, far) {
  const near = new Set(), falls = [];
  for (const a of [-REACH, REACH]) for (const b of [-REACH, REACH]) near.add(await tileOver(x0 + a, z0 + b, placesOf));
  const solids = world(terrain, ...[...near].map((t) => around(t, x0, z0, REACH + 8)));
  let count = 0;
  for (const [x, z, h] of starts) {
    const y = solids.floor(x, z, terrain.at(x, z) + h, 0.55), free = solids.push(x, z, 0.32, y + 0.45, y + 1.75);
    if (Math.abs(y - terrain.at(x, z) - h) > 0.7 || Math.hypot(free.x - x, free.z - z) > 0.05) continue;
    count++;
    for (const how of [{}, { run: true }]) falls.push(...press(solids, y, [x, z], turns, far, how).filter((f) => f.deep > LOW));
  }
  return { falls, count };
}

// The 21 places where one fell until 30 December 2026: at the edge of a raised road above a footpath that is lower, between two raised roads that part, and beside stairs and
// footpaths that go on from a raised road
const FOUND = [
  [-2247.7, -741.2], [-1171.6, 1003.4], [892.5, 1947.7], [-4359, 4503.7], [-5235, 4777], [-29198.5, 12349.8], [-6127.6, -3552.9], [-9619, 3012.9], [-18440.9, 6109.4], [5319.6, 6527.2],
  [-1150, 970.8], [-3230.1, 2888], [-3270.9, 3681.5], [-5258.3, -3501.1], [-4721.6, 25513.7], [-2669.4, 27315.1],
  [817.5, 1896.2], [-2176.8, 359.5], [-4059, 18242.8], [-10849.5, 16268.4], [-10893.2, 16250.2],
];
// Where one fell, too, as it was found then: a raised road goes on as another one that is less wide
const NARROWER = [[-3223.6, 2896.7], [-3230.8, 2905.3], [-22037.4, -6838.1], [-10884.3, 8240.1], [-10904.3, 8245.7], [-20890.2, 8018], [-23160, 19023], [-6264.7, 8208.1], [-1419.9, -4521.2]];

test('at the raised roads where one fell nobody falls any more, neither walking nor running', async () => {
  const wrong = [];
  const look = async (x, z, starts, turns, far) => {
    const { falls, count } = await pressFrom(x, z, starts, turns, far);
    if (count < 3) wrong.push(`${x}, ${z}: only ${count} places`);
    wrong.push(...falls.map((f) => `${x}, ${z}: falls at ${show(f)}`));
  };
  const near = (list, x, z, r) => list.filter(([a, b]) => Math.hypot(a - x, b - z) < r);
  for (const [x, z] of FOUND) await look(x, z, near((await tileOver(x, z, placesOf)).crossings, x, z, 12).flatMap(([a, b, h]) => [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].map(([p, q]) => [a + p, b + q, h])), 32, 6);
  for (const [x, z] of NARROWER) await look(x, z, near((await tileOver(x, z, placesOf)).onRoads, x, z, 7), 16, 10);
  assert.deepEqual([...new Set(wrong)], []);
});

// Footpaths and stairs that cross the edge of a raised road there. On the map stairs begin in the middle of a road, and at its edge they are already lower: where that is more than
// 1.3 m, see DROP in roads.js, one only gets up there. Who walks down is held by the rail
const WAYS = [[-1171.6, 1003.4], [892.5, 1947.7], [817.5, 1896.2], [-2176.8, 359.5], [5318.5, 6529.3]], UPWARDS = [[-4021.4, 18262.8], [-3280, 3681.4], [-1261.4, 1688.7]];

test('and everybody gets on to these roads and off them along the footpaths', async () => {
  const wrong = [];
  for (const [x, z] of [...WAYS, ...UPWARDS]) {
    const tile = await tileOver(x, z, placesOf), solids = world(terrain, around(tile, x, z, 24)), far = (p) => Math.hypot(p[0] - x, p[1] - z);
    const path = tile.paths.reduce((best, list) => (Math.min(...list.map(far)) < Math.min(...best.map(far)) ? list : best)), near = path.filter((p) => far(p) < 6);
    assert.ok(near.length > 5, `no footpath at ${x}, ${z}`);
    for (const leg of [near, [...near].reverse()]) {
      const [[x0, z0, h0]] = leg, end = go(solids, terrain.at(x0, z0) + h0, leg.map(([a, b]) => [a, b])), held = leg.at(-1)[2] < h0 && UPWARDS.some(([a]) => a === x);
      if (end.fall?.deep > LOW || end.far < 0.5 === held) wrong.push(`${x}, ${z}: ${held ? 'gets down to' : 'gets only to'} ${end.x.toFixed(1)}, ${end.z.toFixed(1)}`);
    }
  }
  assert.deepEqual(wrong, []);
});

// ---------- made-up roads, on flat land ----------

const M = 500, H = 6, heading = (degrees) => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
// A raised way through such points, [x, z, height above the ground]. more.a, more.b: the numbers of the places where it begins and ends on the map
const way = (points, more) => piece(more.a ?? -1, more.b ?? -1, points.flatMap(([x, z]) => [x, z]), { cls: ROAD.path, width: 2.2, flags: BRIDGE, lanes: 0, name: -1, ...more, lift: Float32Array.from(points, (p) => p[2]) });
const road = (points, more) => way(points, { cls: ROAD.primary, width: 8, lanes: 2, ...more });
// Straight on from a place, so many metres, and so much up with every metre
const ray = ([x, z, h], degrees, long, up = 0) => { const [dx, dz] = heading(degrees); return [[x, z, h], [x + dx * long, z + dz * long, h + up * long]]; };
const beside = ([x, z, h], degrees, d, out, up = 0) => { const [dx, dz] = heading(degrees); return [x + dx * d - dz * out, z + dz * d + dx * out, h + up * d]; }; // the place so far along it, and so far to its right
const C = [M, M, H];

// Builds the roads, presses from places on them, [x, z, height], and walks along the legs, lists of such places. Returns what is wrong
function tryOut(name, roads, starts, legs = [], ends = false) {
  const tile = tileOf(roads);
  if (ends) closeEnds(tile, flat);
  const solids = world(flat, solidsOf(tile, flat).tile), wrong = [];
  for (const [x, z, h] of starts) for (const f of press(solids, h, [x, z], 24, 8)) if (f.deep > LOW) wrong.push(`${name}: falls at ${show(f)}`);
  for (const leg of legs) {
    const { x, z, far, fall } = go(solids, leg[0][2], leg.map(([x, z]) => [x, z]), 6);
    if (fall ? fall.deep > LOW : far > 0.5) wrong.push(`${name}: gets only to ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  return [...new Set(wrong)];
}

test('the rail of a raised road opens exactly for a footpath that leads over its edge', () => {
  const wrong = [];
  for (const up of [0.45, 0.3, 0, -0.4, -0.8, -1.1, -1.5, -2, -2.5]) for (const degrees of [90, 60, 30, 15]) {
    const h = H + up, d = 4 / heading(degrees)[1], name = `a footpath ${up} m higher, at ${degrees}°`; // so far along it one comes to the edge
    const starts = [-6, -3, 0, 3, 6].flatMap((x) => [[M + x, M + 3.2, H], [M + x, M, H]]), leg = [C, beside([M, M, h], degrees, d + 4, 0)], back = [leg[1], [M, M]]; // who comes from stairs that are too low for an opening passes below the rail
    wrong.push(...tryOut(name, [road([[M - 40, M, H], [M + 40, M, H]]), way(ray([M, M, h], degrees, 30), {})], [...starts, ...[1, 2.5].map((q) => beside([M, M, h], degrees, d + q, 0))], up > -1.2 ? [leg, back] : up > -1.6 ? [back] : []));
  }
  assert.deepEqual(wrong, []);
});

// A road that parts into two: how wide the three are, and at which angle
const parting = (w, w1, w2, degrees, up = 0, ta = Math.max(w, w1, w2) / 2) => [road(ray(C, 180, 60), { width: w, a: 1, b: 2, ta }), road(ray(C, 0, 60), { width: w1, a: 1, b: 3, ta }), road(ray(C, degrees, 60, up), { width: w2, a: 1, b: 4, ta })];

test('where raised roads part nobody falls between them', () => {
  const wrong = [];
  for (const [w, w1, w2] of [[8, 8, 8], [13.2, 6, 9.6], [6, 13.2, 6], [9.6, 6, 6]]) for (const degrees of [5, 8, 12, 20, 35, 60]) for (const up of [0, -0.05]) {
    const starts = [];
    for (let d = 2; d < 45; d += 4) starts.push(beside(C, 0, d, w1 / 2 - 0.6), beside(C, degrees, d, 0.6 - w2 / 2, up));
    wrong.push(...tryOut(`${w} m wide, then ${w1} m and ${w2} m, at ${degrees}°, ${up} up`, parting(w, w1, w2, degrees, up), starts));
  }
  // Two that lie side by side, with a slit between them. The higher one has a rail if it is a step or more
  for (const slit of [0, 0.05, 0.15, 0.25, 0.4, 0.8]) for (const down of [0, 0.3, 0.6]) {
    const z = M + 8 + slit, starts = [-8, -3, 2, 7].flatMap((x) => [[M + x, M + 3.4, H], [M + x, M + 4.6 + slit, H - down]]);
    wrong.push(...tryOut(`side by side, ${slit} m between them, one ${down} m lower`, [road([[M - 40, M, H], [M + 40, M, H]]), road([[M - 40, z, H - down], [M + 40, z, H - down]])], starts, slit < 0.2 && down < 0.4 ? [[[M, M + 2, H], [M, z - 2]], [[M, z - 2, H - down], [M, M + 2]]] : []));
  }
  assert.deepEqual(wrong, []);
});

test('the rail of a lower road holds also those on the higher one beside it, and no wall stands in the way above a ramp or in the middle of a road', () => {
  const wrong = [], there = (h, h2 = h) => [[[M - 9, M, h], [M + 9, M]], [[M + 9, M, h2], [M - 9, M]]]; // along the first road and back
  // One road climbs and the other one falls. Just where they part people stand so high above the lower one that they would step over its rail
  for (const [degrees, up] of [[17, 0.05], [18, 0.05], [19, 0.05], [18, 0.06]]) {
    const roads = [road(ray(C, 181, 60), { width: 10, a: 1, b: 2, ta: 4 }), road(ray(C, 0, 60, up), { a: 1, b: 3, ta: 5 }), road(ray(C, degrees, 40, -up), { width: 5, a: 1, b: 4, ta: 5 })];
    const starts = [3, 3.7, 4.4, 5.1, 5.8, 6.5, 7.2].flatMap((d) => [1, 1.6, 2.2, 2.8, 3.4].map((out) => beside(C, 0, d, out, up)));
    wrong.push(...tryOut(`one ${up} up and one down, at ${degrees}°`, roads, starts));
  }
  // The wall in the rail of a ramp ends where the rail does, and not all along a piece of it as high as at the upper end of that: another road leads over the lower part
  for (const foot of [1, 4]) wrong.push(...tryOut(`over a ramp, ${foot} m from the foot of its upper piece`, [road([[M, M - 18 - foot, 0], [M, M - foot, 3], [M, M + 18 - foot, H]]), road([[M - 30, M, H], [M + 30, M, H]])], [], there(H)));
  // Two roads lie in each other: where the edge of one is in the middle of the other one there is no rail, if it is only a step
  for (const up of [0.2, 0.42, 0.48]) for (const degrees of [3, 30]) {
    const lower = road([[M - 40, M, H], [M + 40, M, H]], { width: 13.2 }), [p, q] = [-40, 40].map((d) => beside([M, M, H + up], degrees, d, 4.8)); // its left edge crosses the middle of the lower one there
    wrong.push(...tryOut(`a road ${up} m higher lies in it at ${degrees}°`, [lower, road([p, q], { width: 9.6 })], [], there(H, H)));
  }
  assert.deepEqual(wrong, []);
});

const GOING = { 'a footpath': [{}, 0], 'stairs down': [{ cls: ROAD.steps, width: 2.4 }, -0.5], 'stairs up': [{ cls: ROAD.steps, width: 2.4 }, 0.5] };
test('where only a footpath or stairs go on from the end of a raised road a rail stands beside them', () => {
  const wrong = [];
  for (const [what, [more, up]] of Object.entries(GOING)) for (const degrees of [0, 30, 60, -45]) for (const back of [false, true]) {
    const roads = [road(back ? ray(C, 180, 30).reverse() : ray(C, 180, 30)), way(ray(C, degrees, 11, up), more)], starts = [[M - 1, M, H], [M - 1.5, M + 3, H], [M - 1.5, M - 3, H]], on = beside(C, degrees, 4, 0, up);
    wrong.push(...tryOut(`${what} at ${degrees}°`, roads, starts, Math.abs(degrees) < 45 ? [[[M - 5, M, H], on], [on, C, [M - 5, M]]] : [], true));
  }
  assert.deepEqual(wrong, []);
});

// Looks from the street and from the roads to places around [cx, M], up to dx and dz away, as high as the rails and the edge below them. Returns where one looks into something hollow
function looked(name, mesh, cx, dx, dz) {
  const eyes = Array.from({ length: 20 }, (_, i) => [...heading(i * 18 + 8).map((v) => v * [4.5, 9, 14][i % 3]), 1.6]).concat([[-3, -2, H + 1.4], [-3, 2, H + 1.4], [3, 0, H + 1.4], [6, 1, H + 1.4]]).map(([x, z, y]) => [cx + x, y, M + z]);
  const places = Array.from({ length: 400 }, (_, k) => [cx - dx + ((k * 0.8191725) % 1) * 2 * dx, H - 1.3 + ((k * 0.6710436) % 1) * 2.3, M - dz + ((k * 0.5497005) % 1) * 2 * dz]);
  return hollows(mesh, eyes, places, (x, z) => Math.abs(x - cx) < dx + 1 && Math.abs(z - M) < dz + 1).map(([x, y, z]) => `${name}: hollow at ${[x - M, y - H, z - M].map((v) => v.toFixed(1)).join(', ')}`);
}

test('one sees that rail, also on weak devices, and nobody looks into the end of the road', () => {
  const wrong = [];
  for (const [what, [more, up]] of Object.entries(GOING)) for (const degrees of [0, 30, 60, -45]) for (const plain of [false, true]) {
    const tile = tileOf([road(ray(C, 180, 30)), way(ray(C, degrees, 11, up), more)]), name = `${what} at ${degrees}°${plain ? ', weak devices' : ''}`;
    closeEnds(tile, flat);
    const { mesh } = buildRoads(tile, flat, 2, [], plain), look = looks(mesh), [cos, sin] = heading(degrees), room = (more.width ?? 2.2) / 2;
    for (let out = -3.9; out < 4; out += 0.1) {
      // The footpath begins square to its own way: if it goes on at an angle, its floor lies at the end of the road only on one side of the middle. Stairs down get too low there,
      // and stairs up hide what is below them
      const far = look(M - 2, M + out, M + 1.7, M + out, H + 0.4), aside = Math.abs(out * cos), past = out * sin, step = past * up, open = past > -0.01 && aside < room - 0.1 && Math.abs(step) < 0.4;
      if (open ? far < 2.5 : (past < -0.35 || aside > room + 0.4 || step < -0.7) && Math.abs(far - 2) > 0.35) wrong.push(`${name}: ${open ? 'a rail' : 'none'} ${out.toFixed(1)} m from the middle`);
    }
    if (!plain) wrong.push(...looked(name, mesh, M, 1.5, 4.5));
  }
  assert.deepEqual([...new Set(wrong)], []);
});

// So short that there is no room to get narrow, see `more` in trace(), or long enough
const PIECES = [[14, 6, 0, 3], [14, 6, 20, 4], [14, 6, -35, 4], [14, 6, 60, 9], [10, 6, 0, 3], [10, 6, 20, 3], [10, 6, -35, 4], [10, 6, 60, 9], [13.2, 9.6, 0, 3], [13.2, 9.6, 20, 3], [13.2, 9.6, -35, 5], [20.4, 9.6, 6, 5], [8, 8, 40, 3]];
const narrower = ([w, w2, degrees, long]) => { const [p, q] = ray(C, degrees, long); return [road(ray(C, 180, 30).reverse(), { width: w, a: 4, b: 5 }), road([p, q], { width: w2, a: 5, b: 6 }), road(ray(q, degrees, 30), { width: w2, a: 6, b: 7 })]; };
test('where a raised road goes on as a narrower one a rail stands across what is too wide', () => {
  const wrong = [];
  for (const it of PIECES) {
    const [w, w2, degrees, long] = it, starts = [[C, 180, 0.3, 0], [C, 180, 1, 0], [C, 180, 5, w / 2 - 0.8], [C, 180, 5, 0.8 - w / 2], [C, degrees, 1, 0], [C, degrees, long + 3, w2 / 2 - 0.6], [C, degrees, long + 3, 0.6 - w2 / 2]].map((p) => beside(...p));
    wrong.push(...tryOut(`${w} m wide, then ${w2} m, at ${degrees}°, ${long} m long`, narrower(it), starts, [[[M - 5, M, H], C, beside(C, degrees, 8, 0)]]));
  }
  assert.deepEqual(wrong, []);
});

test('nobody looks into the rails there, nor where raised roads part', () => {
  const wrong = [], mesh = (roads) => buildRoads(tileOf(roads), flat, 2, []).mesh;
  for (const it of [0, 1, 2, 5, 11].map((i) => PIECES[i])) wrong.push(...looked(`${it[0]} m wide, then ${it[1]} m, at ${it[2]}°`, mesh(narrower(it)), M + 1, 3, it[0] / 2 + 0.5));
  for (const [w, w1, w2, degrees] of [[8, 8, 8, 8], [13.2, 6, 9.6, 20], [6, 13.2, 6, 35], [9.6, 6, 6, 60]]) wrong.push(...looked(`roads that part at ${degrees}°`, mesh(parting(w, w1, w2, degrees)), M + 10, 12, 10));
  assert.deepEqual([...new Set(wrong)], []);
});
