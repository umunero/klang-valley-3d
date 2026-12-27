// Nobody walks on water: people stop at the edge of lakes, pools and rivers, and still get over them on every street, path and bridge.
// The guide knows that, too.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { TILE, inWorld, tileKey } from '../shared/geo.js';
import { AREA, BRIDGE, COVERED, ONEWAY, ROAD } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Player } from '../src/life/player.js';
import { Places } from '../src/places.js';
import { Guide } from '../src/transit/guide.js';
import { Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';
import { readTile } from '../src/world/make.js';
import { buildRoads } from '../src/world/roads.js';
import { WIDE, shoresOf } from '../src/world/shores.js';
import { Solids } from '../src/world/solids.js';
import { beyond, rimOf } from '../src/world/tile.js';
import { indexShores, indexWalls } from '../src/world/walls.js';
import { findWay } from '../src/world/ways.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), files = new Set(grid.files), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin')))), { exits } = new Planner(network);
const RADIUS = 0.32, TALL = 1.75; // of the player, as in src/life/player.js
const PARK = { x: 197, z: 183, turn: -2.418 }; // where the game starts: in the KLCC park, looking at the lake

// The city with nothing in it but the edges of its water and the floors of its bridges, so that nothing else can stop anybody.
const tiles = new Map(), world = { terrain, underground: false, tiles: new Map() }, solids = (world.solids = new Solids(world));
const pack = (tx, tz) => inWorld(tx, tz) && files.has(fileOf(tx, tz, files)) && { packed: takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz), tx, tz };
async function load(tx, tz) {
  const key = tileKey(tx, tz), own = pack(tx, tz);
  if (!own || tiles.has(key)) return;
  const tile = await readTile({ ...own, around: [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => (x || z) && pack(tx + x, tz + z))).filter(Boolean) });
  tiles.set(key, Object.assign(tile, { water: watersOf(tile) }));
  world.tiles.set(key, { ox: tile.ox, oz: tile.oz, lifts: buildRoads(tile, terrain, 2, null).lifts, shores: indexShores(shoresOf(tile)) });
}
const at = (x, z) => tiles.get(tileKey(Math.floor(x / TILE), Math.floor(z / TILE)));

// The water as the map has it, to compare with: lakes and pools as { rings }, wide rivers as { line, half }, each with a box around it.
function watersOf({ areas, rivers }) {
  const box = (p, more) => [0, 1].map((k) => p.filter((_, i) => i % 2 === k)).flatMap((v) => [Math.min(...v) - more, Math.max(...v) + more]);
  return [
    ...areas.filter((a) => a.kind === AREA.water || a.kind === AREA.pool).map(({ rings }) => ({ rings, box: box(rings[0], 0) })),
    ...rivers.filter((r) => r.width >= WIDE).map(({ pts, width }) => ({ line: pts, half: width / 2, box: box(pts, width) })),
  ];
}
const within = (rings, x, z) => rings.reduce((odd, r) => {
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
  return odd;
}, false);
function distance(p, x, z) {
  let best = Infinity;
  for (let i = 2; i < p.length; i += 2) {
    const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], t = Math.max(0, Math.min(1, ((x - p[i - 2]) * dx + (z - p[i - 1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - p[i - 2] - dx * t, z - p[i - 1] - dz * t));
  }
  return best;
}
// Is there water at a place, whatever leads over it?
const flood = (t, px, pz) => t.water.some(({ rings, line, half, box }) => px > box[0] && px < box[1] && pz > box[2] && pz < box[3] && (rings ? within(rings, px, pz) : distance(line, px, pz) < half - 0.3));
// And nothing else on top: no street or path, no pavement and no grass beside it, no square?
function wet(x, z) {
  const t = at(x, z), px = x - t?.ox, pz = z - t?.oz;
  return !!t && flood(t, px, pz) && !t.areas.some((a) => a.kind > AREA.water && a.kind !== AREA.pool && within(a.rings, px, pz))
    && ![...t.roads, ...t.beyond.roads].some((e) => distance(e.pts, px, pz) < e.width / 2 + (e.cls > ROAD.street ? 0.05 : 4.1));
}

// The same for a place in a tile, but only where it is certain. null: at the edge, or below a street.
function sure(t, px, pz) {
  const around = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]];
  const close = ({ rings, line, half }) => (rings ? within(rings, px, pz) || rings.some((r) => distance([...r, r[0], r[1]], px, pz) < 1) : distance(line, px, pz) < half * 1.9);
  return around.every(([a, b]) => wet(px + t.ox + a, pz + t.oz + b)) || (t.water.some(close) ? null : false);
}

function somebody(x, z) {
  const player = Object.create(Player.prototype);
  Object.assign(player, { turn: 0, step: 0, stride: 0, sit: 0, air: 0 });
  player.place(x, terrain.at(x, z), z);
  return player;
}
// Somebody walks on in one direction, given as an angle on the map: 0 is east, a quarter turn is south.
function walk(player, turn, seconds, look = {}, see = () => {}) {
  for (let n = 0; n < seconds * 30; n++) {
    player.walk(1 / 30, { x: 0, y: 1 }, -turn - Math.PI / 2, { solids, ...look });
    see(player);
  }
  return player;
}
// A lake as an area of a tile. Areas are cut 4 m outside of their tile.
const lake = (x0, z0, x1, z1) => ({ kind: AREA.water, rings: [Float32Array.from([x0, z0, x1, z0, x1, z1, x0, z1])] });
// A flat world of one tile with nothing in it but these parts, such as { walls, lifts, shores }, and one with only the water of a tile.
const flat = { at: () => 0 }, made = (parts) => new Solids({ terrain: flat, underground: false, tiles: new Map([[0, { ox: 0, oz: 0, ...parts }]]) });
const waters = (tile) => made({ shores: indexShores(shoresOf({ roads: [], rivers: [], areas: [], ...tile })) });
// A street, path or bridge of a tile. lift: metres above the ground at each of its points.
const road = (cls, lift, pts, more) => ({ cls, flags: 0, width: 2.2, lanes: 1, name: 0, a: -1, b: -1, ta: 0, tb: 0, n: pts.length / 2, lift, pts: Float32Array.from(pts), ...more });
const place = (x, z) => `${x.toFixed(0)}, ${z.toFixed(0)}`, some = (list) => [...list].slice(0, 5).join(' | ');

// The KLCC park, and the tiles of all stations: there people walk.
const places = [[0, 0], ...network.stations.map((s) => [Math.floor(s.x / TILE), Math.floor(s.z / TILE)])].sort(([a, b], [c, d]) => a - c || b - d);
for (const [tx, tz] of places) await load(tx, tz);

for (const [how, look] of Object.entries({ walks: {}, runs: { run: true }, 'runs and jumps': { run: true, jump: true } })) {
  test(`who ${how} to the lake in the KLCC park stops at its edge, from every side`, () => {
    const { rings: [r] } = tiles.get(tileKey(0, 0)).areas.find((a) => a.kind === AREA.water && distance(a.rings[0], PARK.x, PARK.z) < 40), bad = new Set();
    const mid = [0, 1].map((k) => r.filter((_, i) => i % 2 === k).reduce((a, b) => a + b) / (r.length / 2));
    let tried = 0;
    for (let i = 0; i < r.length; i += 2) {
      // From 4 m outside of each corner towards the middle of the lake
      const away = Math.hypot(r[i] - mid[0], r[i + 1] - mid[1]), k = 1 + 4 / away, x = mid[0] + (r[i] - mid[0]) * k, z = mid[1] + (r[i + 1] - mid[1]) * k;
      if (wet(x, z)) continue;
      tried++;
      walk(somebody(x, z), Math.atan2(mid[1] - z, mid[0] - x), 6, look, (p) => wet(p.x, p.z) && bad.add(place(x, z)));
    }
    assert.ok(tried > 10, `${tried} places to start from`);
    assert.equal(bad.size, 0, `in the water from ${bad.size} of ${tried} places, such as ${some(bad)}`);
  });
}

test('who comes to the water at an angle walks on along its edge', () => {
  const { x, z } = walk(somebody(PARK.x, PARK.z), PARK.turn, 5);
  assert.ok(Math.hypot(x - PARK.x, z - PARK.z) < 14, 'they stand where the lake begins');
  const far = [-0.9, 0.9].map((aside) => walk(somebody(x, z), PARK.turn + aside, 4)).map((p) => Math.hypot(p.x - x, p.z - z));
  assert.ok(Math.max(...far) > 3, `${far.map((d) => d.toFixed(1)).join(' and ')} m along the edge in 4 seconds`);
});

test('who stands right at the edge of the water is not moved', () => {
  const solids = waters({ areas: [lake(300, 300, 700, 700)] });
  // The water keeps them 31 cm away, a wall 32 cm
  assert.deepEqual(solids.push(500, 299.691, RADIUS, 0.45, TALL), { x: 500, z: 299.691, hit: false }, 'they touch it by 1 mm');
  const { z, hit } = solids.push(500, 299.8, RADIUS, 0.45, TALL);
  assert.ok(hit && Math.abs(z - 299.69) < 0.002, `11 cm too close: moved back to ${z}`);
});

test('who is in the water gets out, and not in again, also with jumps', () => {
  for (const jump of [false, true]) {
    const player = somebody(PARK.x + Math.cos(PARK.turn) * 25, PARK.z + Math.sin(PARK.turn) * 25);
    assert.ok(wet(player.x, player.z), 'they start in the lake');
    player.aloft = true; // and were on a high bridge before
    player.place(player.x, player.y, player.z);
    walk(player, PARK.turn + Math.PI, 10, { jump });
    assert.ok(!wet(player.x, player.z), `they come out${jump ? ' with jumps' : ''}`);
    walk(player, PARK.turn, 15, { jump });
    assert.ok(!wet(player.x, player.z), `they stay out${jump ? ' with jumps' : ''}`);
  }
});

// All places on streets and paths that lead over water, every 0.4 m: { x, z, y, dx, dz, e, t }. dx, dz: the direction of the street.
const crossings = [];
for (const t of tiles.values()) {
  for (const e of t.water.length ? t.roads : []) {
    for (let i = 1; i < e.n; i++) {
      const [ax, az, bx, bz] = e.pts.subarray(i * 2 - 2, i * 2 + 2), l = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < l; d += 0.4) {
        const x = ax + ((bx - ax) * d) / l, z = az + ((bz - az) * d) / l, lift = e.lift ? e.lift[i - 1] + ((e.lift[i] - e.lift[i - 1]) * d) / l : 0;
        if (x > 0 && z > 0 && x < TILE && z < TILE && flood(t, x, z)) crossings.push({ x: x + t.ox, z: z + t.oz, y: terrain.at(x + t.ox, z + t.oz) + lift, lift, dx: (bx - ax) / l, dz: (bz - az) / l, e, t });
      }
    }
  }
}

test('every street, path and bridge still leads over the water', () => {
  const bad = new Set(), all = new Set(crossings.map((c) => c.e));
  for (const { x, z, y, e, t } of crossings) if (solids.push(x, z, RADIUS, y + 0.45, y + TALL).hit) bad.add(`${t.names[e.name] || 'a path'} at ${place(x, z)}`);
  assert.ok(all.size > 100, `${all.size} of them were looked at`);
  assert.ok([...all].filter((e) => e.flags & COVERED).length > 10, 'some of them with a roof');
  assert.equal(bad.size, 0, `closed at ${bad.size} places, such as ${some(bad)}`);
});

test('beside a street the ground is dry as far as its pavement or its grass reaches, and no further', () => {
  // [the street, metres on its right side, on its left side]. It leads to the east through a lake: its right side is the south
  const wide = { width: 8 }, town = { ...wide, town: true };
  for (const [what, right, left, e] of [
    ['a street', 2.25, 2.25, [ROAD.street, null, wide]], ['a street in town', 0.35, 0.35, [ROAD.street, null, town]], ['a larger road', 4, 4, [ROAD.tertiary, null, wide]], ['a larger road in town', 2.4, 2.4, [ROAD.tertiary, null, town]],
    ['a one-way road in town', 0.45, 2.4, [ROAD.tertiary, null, { ...town, flags: ONEWAY }]], ['a main road', 2.4, 2.4, [ROAD.primary, null, wide]], ['a road with a roof', 0, 0, [ROAD.tertiary, null, { ...wide, flags: COVERED }]],
    ['the low end of a ramp', 2.4, 2.4, [ROAD.tertiary, [0, 0], wide]], ['a low bridge for cars', 0.3, 0.3, [ROAD.tertiary, [1, 1], wide]], ['a path', 0, 0, [ROAD.path, null, wide]], ['a footbridge', 0.3, 0.3, [ROAD.path, [1, 1], wide]],
  ]) {
    const [cls, lift, more] = e, street = road(cls, lift, [300, 500, 700, 500], more), beyond = { roads: [street], rivers: [], areas: [] };
    for (const [where, tile] of [['', { roads: [street] }], [' of the next tile', { beyond }]]) {
      const water = waters({ areas: [lake(200, 200, 800, 800)], ...tile }), far = [20, -20].map((side) => (water.dry(500, 500, 500, 500 + side) * 20 - 4).toFixed(2));
      assert.deepEqual(far, [right.toFixed(2), left.toFixed(2)], `${what}${where}: metres on the right and on the left`);
    }
  }
});

test('between the rails of a low bridge the water is nowhere in the way, not in a bend either', () => {
  for (const bend of [0.5, 1, 1.5, 2, 2.4]) {
    const pts = [470, 500, 500, 500, 500 + Math.cos(bend) * 30, 500 + Math.sin(bend) * 30], tile = { ox: 0, oz: 0, roads: [road(ROAD.path, [1, 1, 1], pts)], rivers: [], areas: [lake(400, 400, 600, 600)], beyond: { roads: [] }, columns: [] }, walls = [];
    buildRoads(tile, flat, 2, walls);
    const rails = made({ walls: indexWalls(walls) }), water = waters(tile);
    for (let x = 495; x < 505; x += 0.1) for (let z = 495; z < 505; z += 0.1) {
      if (distance(pts, x, z) > 1.1 - RADIUS) continue;
      const p = rails.push(x, z, RADIUS, 1.45, 1 + TALL);
      if (rails.push(p.x, p.z, RADIUS, 1.45, 1 + TALL).hit) continue; // no room for them
      assert.ok(!water.push(p.x, p.z, RADIUS, 1.45, 1 + TALL).hit, `a bend of ${(bend * 57.3).toFixed(0)}°, ${(p.x - 500).toFixed(1)}, ${(p.z - 500).toFixed(1)} from it`);
    }
  }
});

test('the steepest stairs over the water are open all the way up', () => {
  // From x = 20 to 28 they rise by 5.6 m, along the edge of a lake
  const e = road(ROAD.steps, [0, 0, 5.6, 5.6], [-4, 45, 20, 45, 28, 45, 94, 45], { width: 2.4 }), tile = { ox: 0, oz: 0, roads: [e], rivers: [], areas: [lake(0, 45.2, 90, 90)], beyond: { roads: [] }, columns: [] };
  const { lifts } = buildRoads(tile, flat, 2, null), stairs = made({ lifts, shores: indexShores(shoresOf(tile)) });
  assert.ok(stairs.push(19, 45 + 1.2, RADIUS, 0.45, TALL).hit, 'there is water beside them');
  for (let x = 1; x < 89; x += 0.02) {
    const y = Math.max(0, Math.min(5.6, (x - 20) * 0.7));
    assert.ok(!stairs.push(x, 45, RADIUS, y + 0.45, y + TALL).hit, `stopped ${y.toFixed(2)} m above the water`);
  }
});

test('stairs lead from a high bridge down to a low one, also above the water', () => {
  // Those of the map, and those of a station, which the edges of the water do not know. From x = 20 to 28 they fall by 5 m
  const tile = { ox: 0, oz: 0, roads: [road(ROAD.steps, [5.5, 5.5, 0.5, 0.5], [2, 45, 20, 45, 28, 45, 60, 45])], rivers: [], areas: [lake(-60, -30, 180, 120)], beyond: { roads: [] }, columns: [] };
  const map = made({ lifts: buildRoads(tile, flat, 2, null).lifts, shores: indexShores(shoresOf(tile)) }), station = waters({ areas: tile.areas });
  station.add(30, 45, 30, [], [[2, 5.5, 20, 5.5], [20, 5.5, 28, 0.5], [28, 0.5, 60, 0.5]].flatMap(([x0, y0, x1, y1]) => [x0, 44, y0, x1, 44, y1, x1, 46, y1, x0, 44, y0, x1, 46, y1, x0, 46, y0]));
  for (const [what, stairs] of Object.entries({ map, station })) {
    const p = somebody(10, 45);
    p.place(10, 5.5, 45);
    walk(p, 0, 12, { solids: stairs });
    assert.ok(p.x > 32 && Math.abs(p.y - 0.5) < 0.01, `${what}: they are ${p.y.toFixed(1)} m high, ${(p.x - 20).toFixed(1)} m after the top of the stairs`);
  }
});

test('where a bridge with a roof crosses another one high above it, both keep their rails', () => {
  const roof = { flags: BRIDGE | COVERED }, walls = [];
  buildRoads({ ox: 0, oz: 0, roads: [road(ROAD.path, [6, 6], [20, 50, 80, 50], roof), road(ROAD.path, [2, 2], [50, 20, 50, 80], roof)], beyond: { roads: [] }, columns: [] }, flat, 2, walls);
  const bridges = made({ walls: indexWalls(walls) });
  for (let s = -5; s < 5; s += 0.1) for (const side of [-1, 1]) {
    assert.ok(bridges.push(50 + s, 50 + side, RADIUS, 6.45, 6 + TALL).hit, `the upper one is open ${s.toFixed(1)} m from the middle`);
    assert.ok(bridges.push(50 + side, 50 + s, RADIUS, 2.45, 2 + TALL).hit, `the lower one is open ${s.toFixed(1)} m from the middle`);
  }
});

test('where bridges with a roof meet, no rail stands in the way', () => {
  // Two low footbridges at a right angle, like the one over the river near the station Sentul and the path that leads to it
  const path = (...pts) => road(ROAD.path, [0.5, 0.5], pts, { flags: BRIDGE | COVERED }), walls = [];
  buildRoads({ ox: 0, oz: 0, roads: [path(20, 50, 50, 50), path(50, 50, 50, 80)], beyond: { roads: [] }, columns: [] }, flat, 2, walls);
  const bridges = made({ walls: indexWalls(walls) });
  assert.ok(bridges.push(35, 51, RADIUS, 0.95, 2.25).hit, 'there are rails beside them');
  for (let s = 0; s < 58; s += 0.1) assert.ok(!bridges.push(s < 29 ? 21 + s : 50, s < 29 ? 50 : 21 + s, RADIUS, 0.95, 2.25).hit, `stopped ${(s - 29).toFixed(1)} m after the corner`);
});

test('stairs that begin at a bridge with a roof are open to it, but nobody walks off them below it', () => {
  // They leave the bridge at an angle: for some steps they run on half below it
  const roof = { flags: BRIDGE | COVERED }, roads = [road(ROAD.path, [5, 5], [20, 50, 80, 50], roof), road(ROAD.steps, [5, 0.2, 0], [50, 50, 57, 57, 57.3, 57.3], roof)];
  const walls = [], { lifts } = buildRoads({ ox: 0, oz: 0, roads, beyond: { roads: [] }, columns: [] }, flat, 2, walls), bridges = made({ lifts, walls: indexWalls(walls) }), slope = Math.PI / 4, height = (s) => 5 - (4.8 * s) / Math.hypot(7, 7);
  const go = (s, turn, seconds) => {
    const p = somebody(50 + Math.cos(slope) * s, 50 + Math.sin(slope) * s);
    p.place(p.x, height(s), p.z);
    return walk(p, turn, seconds, { solids: bridges });
  };
  for (let s = 0; s < 8; s += 0.1) for (const side of [-1, 1]) {
    const p = go(s, slope + (side * Math.PI) / 2, 2);
    assert.ok(p.y > height(s) - 1, `${s.toFixed(1)} m down the stairs, at a height of ${height(s).toFixed(1)} m, they walk off to one side and fall to ${p.y.toFixed(1)} m`);
  }
  assert.ok(go(0, slope, 6).y < 0.1, 'from the bridge one gets down the stairs');
  assert.ok(go(9, slope + Math.PI, 6).y > 4.9, 'and up them to the bridge');
});

test('from a path that lies in the water nobody steps down into it', () => {
  const bad = new Set();
  let tried = 0;
  for (const { x, z, dx, dz, e, lift } of crossings) {
    if (e.cls < ROAD.path || lift > 0.05 || tried > 400) continue;
    for (const side of [-1, 1]) {
      const far = side * (e.width / 2 + 1);
      if (!wet(x - dz * far, z + dx * far)) continue;
      tried++;
      const p = walk(somebody(x, z), Math.atan2(dx * side, -dz * side), 3);
      if (wet(p.x, p.z)) bad.add(place(x, z));
    }
  }
  assert.ok(tried > 20, `${tried} places on paths`);
  assert.equal(bad.size, 0, `in the water from ${bad.size} of ${tried} places, such as ${some(bad)}`);
});

test('who jumps against the rail of a low bridge stays on it', () => {
  // Three tiles with many of them, now with their rails
  const bridges = new Map([[-3, 11], [4, 2], [-14, 5]].map(([tx, tz]) => [tiles.get(tileKey(tx, tz)), world.tiles.get(tileKey(tx, tz))])), bad = new Set();
  for (const [t, built] of bridges) {
    const walls = [];
    buildRoads(t, terrain, 2, walls);
    built.walls = indexWalls(walls);
  }
  let tried = 0;
  for (const [k, { x, z, y, dx, dz, lift, t }] of crossings.entries()) {
    if (k % 2 || lift < 0.3 || lift > 1 || !bridges.has(t)) continue;
    for (const side of [-1, 1]) {
      tried++;
      const p = somebody(x, z);
      p.y = y;
      walk(p, Math.atan2(dx * side, -dz * side) + (k % 7) * 0.1 - 0.3, 3, { run: true, jump: true });
      if (wet(p.x, p.z) && p.y < terrain.at(p.x, p.z) + 0.1) bad.add(place(x, z));
    }
  }
  for (const built of bridges.values()) built.walls = null;
  assert.ok(tried > 100, `${tried} jumps`);
  assert.equal(bad.size, 0, `in the water after ${bad.size} of ${tried} jumps, such as ${some(bad)}`);
});

// A footbridge from south to north, 5.8 m above a river that goes from z = 30 to z = 70. Without its rails it is open at the sides.
function highBridge(rails) {
  const walls = [], tile = { ox: 0, oz: 0, roads: [road(ROAD.path, [5.8, 5.8], [50, 1, 50, 99], { flags: BRIDGE })], areas: [], rivers: [{ width: 40, pts: Float32Array.from([-10, 50, 110, 50]) }], beyond: { roads: [], areas: [], rivers: [] }, columns: [] };
  const { lifts } = buildRoads(tile, flat, 2, walls);
  return made({ lifts, walls: indexWalls(rails ? walls : []), shores: indexShores(shoresOf(tile)) });
}
// They run from a place on it, and jump once after some pictures of 1/30 s
function leap(bridge, z, turn, after, seconds = 3) {
  const p = somebody(50, z);
  p.place(50, 5.8, z);
  let n = 0;
  const look = { solids: bridge, run: true, get jump() { return n++ === after; } };
  return walk(p, turn, seconds, look);
}

for (const rails of [true, false]) {
  test(`from a high bridge ${rails ? 'nobody jumps over the rail' : 'without a rail nobody runs or jumps'} into the water, but down to the land they may`, () => {
    const bridge = highBridge(rails);
    for (let after = 0; after < 24; after++) for (const lean of [-1.2, -0.5, 0, 0.5, 1.2]) for (const turn of [0, Math.PI]) {
      const p = leap(bridge, 50, turn + lean, after);
      assert.ok(p.y > 5.7, `jump after ${after} pictures, ${lean} to the side: they are at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}, ${p.y.toFixed(1)} m high`);
    }
    const down = leap(bridge, 15, 0, 1);
    assert.ok(down.y === 0 && down.x > 53, `over the land they are at ${down.x.toFixed(1)}, ${down.y.toFixed(1)} m high`);
  });
}

test('who jumps from a high bridge beside the water does not fly into it', () => {
  const bridge = highBridge(true);
  let landed = 0;
  for (let z = 20; z < 30; z += 0.5) for (const turn of [0.5, 0.9, 1.2]) {
    const p = leap(bridge, z, turn, 1);
    if (p.y > 5) continue; // still up there
    landed++;
    assert.ok(p.z < 30, `from z = ${z} they come down at z = ${p.z.toFixed(1)}`);
  }
  assert.ok(landed > 10, `${landed} came down`);
});

test('who jumps along the rail of a high bridge gets on as fast as without jumping', () => {
  const bridge = highBridge(true), turn = Math.PI / 2 - 0.5; // to the south and a little against the rail
  const far = (jumps) => {
    const p = somebody(50, 32);
    p.place(50, 5.8, 32);
    let n = 0;
    return walk(p, turn, 5, { solids: bridge, run: true, get jump() { return jumps && n++ > 30; } }).z - 32;
  };
  assert.ok(far(true) > far(false) * 0.95, `${far(true).toFixed(1)} m instead of ${far(false).toFixed(1)} m`);
});

test('on a high bridge one stops where the next tile is not there yet, and walks on as soon as it is', () => {
  // A footbridge leads from one tile into the next, 5.8 m above a lake or a meadow. The half in the next tile is still missing
  for (const water of [true, false]) {
    const tile = (ox, pts, ring) => ({ ox, oz: 0, buildings: [], roads: [road(ROAD.path, [5.8, 5.8], pts, { flags: BRIDGE })], rivers: [], areas: water ? [lake(...ring)] : [], columns: [] });
    const west = tile(0, [940, 500, TILE, 500], [500, 400, 1004, 600]), east = tile(TILE, [0, 500, 60, 500], [-4, 400, 500, 600]);
    const built = (one, other) => {
      const walls = [], whole = { ...one, beyond: beyond([rimOf(other)], one) }, { lifts } = buildRoads(whole, flat, 2, walls);
      return { ox: one.ox, oz: 0, lifts, walls: indexWalls(walls), shores: indexShores(shoresOf(whole)) };
    };
    const world = { terrain: flat, underground: false, tiles: new Map([['west', built(west, east)]]) }, look = { solids: new Solids(world), run: true }, p = somebody(985, 500);
    p.place(985, 5.8, 500);
    walk(p, 0, 4, look);
    assert.ok(p.y > 5.7 && p.x < TILE + 2, `above the ${water ? 'lake' : 'meadow'} they are at ${p.x.toFixed(1)}, ${p.y.toFixed(1)} m high`);
    world.tiles.set('east', built(east, west));
    walk(p, 0, 4, look);
    assert.ok(p.y > 5.7 && p.x > TILE + 20, `with the next tile above the ${water ? 'lake' : 'meadow'} they are at ${p.x.toFixed(1)}, ${p.y.toFixed(1)} m high`);
  }
});

test('who has jumped above the water walks off a ledge like everybody else later', () => {
  // On the land beside the river is a ledge, 1 m high. It ends at x = 90, and a low wall stands at its foot
  const bridge = highBridge(true), p = leap(bridge, 50, 0, 1);
  bridge.add(85, 10, 10, [90.25, 5, 90.25, 15, 0, 0.5], [80, 5, 1, 90, 5, 1, 90, 15, 1, 80, 5, 1, 90, 15, 1, 80, 15, 1]);
  p.place(85, 1, 10);
  walk(p, 0, 4, { solids: bridge });
  assert.ok(p.x > 91 && p.y === 0, `they are at ${p.x.toFixed(1)}, ${p.y.toFixed(1)} m high`);
});

test('who falls through the gap between two high streets comes down on land, not in the water beside it', () => {
  // The two halves of a wide street, 6 m high. Between them is a gap of some centimetres without a rail. The second one is a little higher,
  // and below it, close to the gap, a lake begins
  let down = 0;
  for (const gap of [0.2, 0.35, 0.5]) for (const more of [0.32, 0.4]) for (const shore of [50.45, 50.6, 50.75]) {
    const half = (z, lift) => road(ROAD.primary, [lift, lift], [1, z, 99, z], { width: 7, flags: BRIDGE });
    const tile = { ox: 0, oz: 0, roads: [half(46.5 - gap / 2, 5.8), half(53.5 + gap / 2, 5.8 + more)], rivers: [], areas: [lake(-10, shore, 110, 90)], beyond: { roads: [] }, columns: [] };
    const streets = made({ lifts: buildRoads(tile, flat, 2, null).lifts, shores: indexShores(shoresOf(tile)) });
    for (let start = 47; start < 47.5; start += 0.04) for (const run of [false, true]) {
      const p = somebody(50, start);
      p.place(50, 5.8, start);
      walk(p, Math.PI / 2, 2, { solids: streets, run });
      if (p.y > 1) continue; // on the second one
      down++;
      assert.ok(p.z < shore, `a gap of ${gap} m, ${more} m higher, the lake from ${shore} on: in the water at z = ${p.z.toFixed(2)}`);
    }
  }
  assert.ok(down > 20, `${down} came down`);
});

test('who jumps from a steep bank stops at the water as well', () => {
  // The ground falls by 2 m on the last 3 m before the lake, which begins at z = 0
  const slope = { at: (x, z) => Math.max(0, Math.min(2, (-z * 2) / 3)) }, shores = indexShores(shoresOf({ roads: [], rivers: [], areas: [lake(0, 0, 90, 90)] }));
  const bank = new Solids({ terrain: slope, underground: false, tiles: new Map([[0, { ox: 0, oz: 0, shores }]]) });
  for (let after = 0; after < 40; after++) for (const lean of [-0.8, 0, 0.8]) {
    const p = somebody(45, -8);
    p.place(45, 2, -8);
    let n = 0;
    walk(p, Math.PI / 2 + lean, 3, { solids: bank, run: true, get jump() { return n++ === after; } }, () => assert.ok(p.z < 0, `jump after ${after} pictures, ${lean} to the side: in the water at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`));
  }
});

test('whether there is water at a place is known everywhere', async () => {
  // Compared with the map itself, each time with the tiles around as in the game: the middle of the city, rivers and lakes
  let water = 0, land = 0;
  const bad = [];
  for (const [tx, tz] of [[0, 0], [-2, 0], [-5, 4], [2, 8], [7, 1]]) {
    const near = new Map(), city = new Solids({ terrain, underground: false, tiles: near });
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
      const key = tileKey(tx + a, tz + b);
      await load(tx + a, tz + b);
      if (world.tiles.has(key)) near.set(key, world.tiles.get(key));
    }
    const t = tiles.get(tileKey(tx, tz));
    for (let i = 0; i < 6000; i++) {
      // Not on the 10 cm of the map, where a corner may lie exactly to the east
      const px = ((i * 377.31) % 996) + 2.0137, pz = ((i * 611.87) % 996) + 2.0137, x = px + t.ox, z = pz + t.oz, is = sure(t, px, pz);
      if (is === null) continue;
      if (is) water++;
      else land++;
      if (city.wet(x, z) !== is) bad.push(`${is ? 'water' : 'land'} at ${place(x, z)}`);
    }
  }
  assert.ok(water > 500 && land > 20000, `${water} places in the water, ${land} on land`);
  assert.equal(bad.length, 0, `${bad.length} wrong, such as ${some(bad)}`);
});

test('right after a jump the water at the place before does not turn land into water', () => {
  // The tile of the new place is there, and still one of the place before. Of the tiles between them nothing is known yet
  const all = [...tiles.values()], bad = new Set(), city = (...list) => new Solids({ terrain, underground: false, tiles: new Map(list.map((t) => [t, world.tiles.get(tileKey(t.ox / TILE, t.oz / TILE))])) });
  let water = 0, land = 0;
  for (const t of all) {
    const spots = Array.from({ length: 12 }, (_, i) => [((i * 377.31 + 91) % 996) + 2.0137, ((i * 611.87 + 57) % 996) + 2.0137]).map(([px, pz]) => [px + t.ox, pz + t.oz, sure(t, px, pz)]).filter(([, , is]) => is !== null);
    for (const old of all) {
      const far = Math.max(Math.abs(old.ox - t.ox), Math.abs(old.oz - t.oz)) / TILE;
      if (far < 1 || far > 4) continue;
      const left = city(t, old);
      for (const [x, z, is] of spots) {
        if (is) water++;
        else land++;
        if (left.wet(x, z) !== is) bad.add(`${is ? 'water' : 'land'} at ${place(x, z)} with the tile at ${place(old.ox, old.oz)}`);
      }
    }
  }
  assert.ok(water > 200 && land > 10000, `${water} times in the water, ${land} times on land`);
  assert.equal(bad.size, 0, `${bad.size} wrong, such as ${some(bad)}`);
});

test('the tile across a corner tells what is water only together with the two tiles beside it', () => {
  const tile = (ox, oz, ...areas) => ({ ox, oz, shores: indexShores(shoresOf({ roads: [], rivers: [], areas })) }), water = (...ring) => ({ kind: AREA.water, rings: [Float32Array.from(ring)] });
  const ask = (x, z, ...list) => new Solids({ terrain: flat, underground: false, tiles: new Map(list.map((t) => [t, t])) }).wet(x, z);
  // A lake fills three tiles. Only in the fourth, across the corner, it has a bank
  const full = lake(-4, -4, 1004, 1004);
  assert.equal(ask(990, 990, tile(0, 0, full), tile(TILE, 0, full), tile(0, TILE, full), tile(TILE, TILE, lake(-4, -4, 500, 500))), true, 'far out on a lake');
  // A river comes from there at an angle and ends in the tile beside it, 319 m from here. Once more with x and z the other way round
  for (const turn of [(list) => list, (list) => list.map((_, i) => list[i ^ 1])]) {
    const spot = turn([940, 600]), here = tile(0, 0), other = tile(...turn([0, TILE]));
    const river = tile(TILE, TILE, water(...turn([98, -4, 198, -4, 300, 200, 200, 200]))), end = tile(...turn([TILE, 0]), water(...turn([102, 1004, 202, 1004, 150, 900, 50, 900])));
    assert.equal(ask(...spot, here, other, end, river), false, 'the end of the river is known');
    assert.equal(ask(...spot, here, other, river), false, 'the end of the river is not known yet');
    assert.equal(ask(...spot, here, other, { ox: end.ox, oz: end.oz }, river), false, 'its tile is there, but still without the edges of its water');
    assert.equal(ask(...spot, other, end, river), null, 'of its own tile nothing is known yet');
  }
});

test('nobody is squeezed into the water between a house and its edge, nor into the house', () => {
  // The lake begins at z = 0. A house stands beside it on the land, at an angle: the way between them gets narrower and narrower
  const shores = indexShores(shoresOf({ roads: [], rivers: [], areas: [lake(0, 0, 90, 90)] }));
  for (const gap of [0.1, 0.2, 0.3, 0.4, 0.5]) for (const run of [false, true]) {
    const house = [20, -1.1, 40, -gap, 40, -6, 20, -6], walls = [0, 2, 4, 6].flatMap((i) => [house[i], house[i + 1], house[(i + 2) % 8], house[(i + 3) % 8], 0, 3]);
    const bank = made({ shores, walls: indexWalls(walls) });
    const where = (p) => `at ${p.x.toFixed(1)}, ${p.z.toFixed(2)}, where the way ends ${gap} m wide`, outside = (p) => {
      assert.ok(p.z <= 0 || p.x > 90, `in the water ${where(p)}`);
      assert.ok(!within([house], p.x, p.z), `in the house ${where(p)}`);
    };
    for (let turn = -0.6; turn < 1.5; turn += 0.02) {
      const player = Object.assign(somebody(17, -0.6), { y: 0 });
      walk(player, turn, 5, { run, solids: bank }, outside);
      const { x } = player;
      if (x < 21 || x > 40 || player.z < -1.1) continue; // not between them
      walk(player, Math.PI, 2, { solids: bank });
      assert.ok(player.x < x - 1, `they cannot get back ${where(player)}`);
    }
    // And with a turn to the house and to the water again and again
    for (let turn = 0.05; turn < 1.2; turn += 0.05) for (const often of [0.07, 0.2, 0.4]) {
      const player = Object.assign(somebody(17, -0.6), { y: 0 });
      for (let n = 0; n < 7 / often; n++) walk(player, n % 2 ? turn : -turn, often, { run, solids: bank }, outside);
    }
  }
});

test('one steps over a ditch, a drain or a stream', () => {
  let tried = 0;
  for (const t of tiles.values()) {
    for (const { width, pts } of t.rivers) {
      const [, , px, pz] = pts, x = px + t.ox, z = pz + t.oz, y = terrain.at(x, z);
      if (width >= WIDE || pts.length < 6 || t.water.some(({ rings, line, half }) => (rings ? within(rings, px, pz) || rings.some((r) => distance(r, px, pz) < 1) : distance(line, px, pz) < half + 1))) continue;
      tried++;
      assert.ok(!solids.push(x, z, RADIUS, y + 0.45, y + TALL).hit, `${width} m wide at ${place(x, z)}`);
    }
  }
  assert.ok(tried > 50, `${tried} of them were looked at`);
  const across = (width) => waters({ rivers: [{ width, pts: Float32Array.from([-4, 500, 1004, 500]) }] }).dry(500, 490, 500, 510);
  assert.ok(across(3.9) === 1 && across(4) < 1, 'only what is 4 m wide stops them');
});

// Lines that bend sharply. The first one is a river near -5740, 13615, then there are some with two bends after each other, and some that
// turn round in many small steps
const hooks = [[508.1, 526.2, 502.5, 518.7, 502.5, 510.8, 503.1, 511.3, 505.1, 506.4, 508.5, 501.7]];
for (const turn of [15, 40, 70, 110, 150, 178]) for (const long of [0.7, 3, 12]) for (const next of [0, 2]) {
  const a = (turn * Math.PI) / 180, x = 500 + Math.cos(a) * long, z = 500 + Math.sin(a) * long;
  hooks.push([480, 500, 500, 500, x, z, x + Math.cos(a * next) * 20, z + Math.sin(a * next) * 20]);
}
for (const radius of [1, 3, 7, 12]) for (const step of [9, 20, 27, 45]) {
  const line = [480, 500 - radius];
  for (let a = -90; a <= 90; a += step) line.push(500 + Math.cos((a * Math.PI) / 180) * radius, 500 + Math.sin((a * Math.PI) / 180) * radius);
  hooks.push([...line, 480, 500 + radius]);
}

test('a river has its shore where the picture shows it, round at every bend and at both ends', () => {
  for (const line of hooks) {
    const river = waters({ rivers: [{ width: 16, pts: Float32Array.from(line) }] }), open = new Set();
    let tried = 0;
    for (let x = 460; x < 540; x += 0.3) for (let z = 470; z < 545; z += 0.3) {
      if (distance(line, x, z) < 8.26) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (distance(line, x + dx, z + dz) > 7.74) continue;
        tried++;
        if (river.dry(x, z, x + dx, z + dz) === 1) open.add(`${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
    }
    assert.ok(tried > 400, `only ${tried} steps were tried`);
    assert.equal(open.size, 0, `along ${line.map((v) => +v.toFixed(1))}: ${open.size} of ${tried} steps into the water, such as at ${some(open)}`);
  }
});

test('nobody gets off a street into the water beside it, however sharply it bends', () => {
  for (const line of hooks) {
    const street = waters({ areas: [lake(440, 440, 560, 560)], roads: [road(ROAD.street, null, line, { width: 8 })] });
    // All places that one reaches from the beginning of the street in steps of 40 cm
    const next = [[line[0], line[1]]], been = new Set([String(next[0])]);
    while (next.length) {
      const [x, z] = next.pop();
      assert.ok(distance(line, x, z) < 8 * 1.8 + 0.5, `along ${line.map((v) => +v.toFixed(1))}: in the lake at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      for (const [dx, dz] of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) {
        const to = [+(x + dx).toFixed(2), +(z + dz).toFixed(2)], key = String(to);
        if (been.has(key) || street.dry(x, z, ...to) < 1) continue;
        been.add(key);
        next.push(to);
      }
    }
    assert.ok(been.size > 1000, `only ${been.size} places on the street`);
  }
});

test('a lake that goes on in the next tile has no edge at the border', () => {
  for (const beyond of [undefined, { roads: [], rivers: [], areas: [lake(-50, 100, 4, 200)] }]) {
    const list = shoresOf({ roads: [], rivers: [], areas: [lake(-4, 100, 50, 200)], beyond });
    assert.equal(list.length / 4, 3, 'an edge in the north, the east and the south');
    for (let i = 0; i < list.length; i += 4) assert.ok(Math.max(list[i], list[i + 2]) > 1 && Math.min(list[i], list[i + 2]) >= 0, 'none along the border or outside');
  }
});

test('where the next tile has land beside a lake, the border is its edge', async () => {
  // The next tile in the west has only the southern half of the lake
  const list = shoresOf({ roads: [], rivers: [], areas: [lake(-4, 100, 50, 200)], beyond: { roads: [], rivers: [], areas: [lake(-50, 150, 4, 200)] } });
  assert.equal(list.length / 4, 4, 'an edge in the north, the east and the south, and one at the border');
  assert.deepEqual(list.slice(-4), [0, 100, 0, 150], 'where there is land behind it, with the water on its left');
  assert.equal(shoresOf({ roads: [], rivers: [], areas: [lake(950, 150, 1004, 200)], beyond: { roads: [], rivers: [], areas: [lake(996, 100, 1050, 200)] } }).length / 4, 3, 'the tile with the land adds none');
  // The map cuts the lake in the Perdana Botanical Gardens like that: a strip of land, 40 m long, ends at the water of the tile in the north
  await load(-3, 1);
  await load(-3, 2);
  for (const x of [-2965, -2955, -2945, -2935]) {
    assert.ok(!wet(x, 2001.5), 'they start on the land');
    walk(somebody(x, 2001.5), -Math.PI / 2, 3, {}, (p) => assert.ok(!wet(p.x, p.z), `in the water at ${place(p.x, p.z)}`));
  }
});

test('where a lake and a pool do not quite touch, the pool has its edge beside the lake', () => {
  // As in the KLCC park: the corner of the lake is 5 mm away from the side of the pool. Water, then land behind that side
  for (const gap of [0.005, 0, -0.005]) {
    const water = waters({ areas: [lake(480, 480, 512, 500 - gap), lake(500, 500, 520, 510)] });
    for (let x = 512.5; x < 520; x += 0.5) assert.ok(water.dry(x, 495, x, 505) < 1, `with ${gap * 1000} mm between them the pool is open ${(x - 512).toFixed(1)} m beside the lake`);
    assert.equal(water.dry(506, 495, 506, 505), 1, 'from the lake to the pool there is no edge');
  }
});

test('where the solid part of a bridge ends above the water, the water has an edge below it, too', () => {
  // In a lake a wide bridge rises by 8 m from x = 20 to 60, or falls. For cars it is solid up to 3.1 m, for people up to 2.45 m
  for (const [cls, solid] of [[ROAD.primary, 3.1], [ROAD.path, 2.45]]) for (const rises of [true, false]) {
    const end = rises ? 20 + solid * 5 : 60 - solid * 5, water = waters({ areas: [lake(-60, -30, 180, 120)], roads: [road(cls, rises ? [0, 8] : [8, 0], [20, 45, 60, 45], { width: 20 })] });
    for (let x = 20.5; x < 60; x += 0.5) for (const z of [40, 45, 50]) if (Math.abs(x - end) > 0.3) assert.equal(water.wet(x, z), rises ? x > end : x < end, `${solid} m, ${rises ? 'up' : 'down'}: at ${x}, ${z}`);
  }
  // Two high bridges that end at the same place, x = 50, or low ones
  for (const lift of [0.5, 6]) {
    const line = [[20, 50, 50, 50], [80, 50, 50, 50]].map((pts) => road(ROAD.path, [lift, lift], pts)), water = waters({ areas: [lake(0, 0, 100, 100)], roads: line });
    for (const x of [18, 19.5, 49.5, 50, 50.5, 80.5, 82]) assert.equal(water.wet(x, 50.1), lift > 1 || x < 19 || x > 81, `${lift} m high: at ${x}`);
  }
});

test('a chink of a few millimetres in an edge does not turn land into water', () => {
  // A lake with a chink of 2 cm on its western side, at z = 45
  const lines = [20, 44.99, 20, 20, 20, 20, 70, 20, 70, 20, 70, 70, 70, 70, 20, 70, 20, 70, 20, 45.01].map((v, i, all) => all[i - (i % 4) + ((i % 4) + 2) % 4]);
  const water = made({ shores: indexShores(lines) });
  for (const z of [40, 44.98, 45, 45.02, 50]) {
    assert.equal(water.wet(10, z), false, `west of the lake at z = ${z}`);
    assert.equal(water.wet(25, z), true, `in the lake at z = ${z}`);
  }
  // The end of a creek, pointed or 30 cm wide, where two edges miss each other by 8 mm
  const bad = new Set();
  for (const miss of [-0.008, 0, 0.008]) for (const blunt of [0, 0.3]) for (const angle of [0, 5, 30, 90]) for (let turn = 0.05; turn < 6.28; turn += 0.7) {
    const half = (angle * Math.PI) / 360, spot = (a, far, side) => [500 + Math.cos(a) * far - Math.sin(a) * side, 500 + Math.sin(a) * far + Math.cos(a) * side];
    if (!blunt && !angle) continue;
    const ring = [spot(turn, 0, -blunt / 2), spot(turn - half, 40, -blunt / 2), spot(turn + half, 40, blunt / 2), ...(blunt ? [spot(turn, 0, blunt / 2)] : [])], list = [];
    ring.forEach(([x, z], i) => {
      const [nx, nz] = ring[(i + 1) % ring.length], l = Math.hypot(nx - x, nz - z), k = i ? 0 : miss / l; // the first one begins a little too late, or too early
      list.push(nx, nz, x + (nx - x) * k, z + (nz - z) * k);
    });
    const creek = made({ shores: indexShores(list) });
    for (let i = 0; i < 24; i++) for (const far of [0.1, 0.4, 1, 4]) {
      const a = i * 0.2618 + 0.01, x = 500 + Math.cos(a) * far, z = 500 + Math.sin(a) * far;
      if ([-half, half].some((h) => Math.abs(Math.cos(a - turn - h)) * far < 0.01)) continue; // straight across from the chink itself
      if (distance([...ring.flat(), ...ring[0]], x, z) > 0.03 && creek.wet(x, z) !== within([ring.flat()], x, z)) bad.add(`${miss * 1000} mm, ${blunt} m wide, ${angle}° to ${turn.toFixed(2)}, ${far} m away`);
    }
  }
  assert.equal(bad.size, 0, `${bad.size} wrong, such as ${some(bad)}`);
});

test('at the tip of a lake or of a tongue of land it is known what is water, however thin it is', () => {
  const bad = new Set(), area = (kind, ring) => ({ kind, rings: [Float32Array.from(ring)] });
  let tried = 0;
  for (const angle of [0.2, 0.5, 1, 3, 10, 30, 60, 90, 120, 170]) for (let turn = 0.05; turn < 6.28; turn += 0.7) {
    const half = (angle * Math.PI) / 360, arm = (a) => [500 + Math.cos(turn + a) * 40, 500 + Math.sin(turn + a) * 40], tip = [500, 500, ...arm(half), ...arm(-half)];
    for (const [what, ...areas] of [['water', area(AREA.water, tip)], ['land', lake(400, 400, 600, 600), area(AREA.plaza, tip)]]) {
      const city = waters({ areas });
      for (let i = 0; i < 24; i++) for (const far of [0.12, 0.32, 1, 4]) {
        const x = 500 + Math.cos(i * 0.2618 + 0.01) * far, z = 500 + Math.sin(i * 0.2618 + 0.01) * far;
        if (distance([...tip, ...tip.slice(0, 2)], x, z) < 0.05) continue; // at the edge itself
        tried++;
        if (city.wet(x, z) !== (within([tip], x, z) === (what === 'water'))) bad.add(`${what} of ${angle}° to ${turn.toFixed(2)}, ${far} m away`);
      }
    }
  }
  assert.ok(tried > 10000, `${tried} places`);
  assert.equal(bad.size, 0, `${bad.size} wrong, such as ${some(bad)}`);
});

test('where an edge ends at the side of another one, it is known everywhere what is water', async () => {
  // The western side of this lake is at x = 20. Short edges lead from there into the lake, or back, as close() in shores.js makes them. Seen
  // from the west their end is as near as the side behind it, or half a millimetre nearer
  const bad = new Set();
  for (const nearer of [0, 0.0005]) for (const turn of [-1, -0.3, 0, 0.3, 1]) for (const out of [true, false]) {
    const list = shoresOf({ roads: [], rivers: [], areas: [lake(20, 20, 70, 70)] }), foot = [20 - nearer, 45.3], tip = [20 + Math.cos(turn) * 0.05, 45.3 + Math.sin(turn) * 0.05];
    list.push(...(out ? [...foot, ...tip] : [...tip, ...foot]));
    const water = made({ shores: indexShores(list) });
    for (const far of [0.5, 2, 9.7]) for (let z = 45.28; z < 45.32; z += 0.001) if (water.wet(20 - far, z)) bad.add(`${far} m from the lake at ${z.toFixed(3)}`);
  }
  assert.equal(bad.size, 0, `water on land ${bad.size} times, such as ${some(bad)}`);
  // Such a place, 10 m from a lake in the east
  await load(4, -2);
  assert.equal(solids.wet(4926.1576, -1981.3509), false);
});

test('an edge further on that only points at the tip of a lake does not count there', () => {
  // The lake begins at 500, 500. The eastern side of the narrow pool beside it points to this place
  const city = waters({ areas: [{ kind: AREA.water, rings: [Float32Array.from([500, 500, 540, 498, 540, 502])] }, lake(499.5, 503, 500, 520)] });
  for (const far of [0.5, 2, 5, 9]) assert.equal(city.wet(500 - far, 500), false, `${far} m in front of the tip`);
  assert.equal(city.wet(520, 500), true);
  assert.equal(city.wet(499.75, 510), true);
});

test('in the corner of a tile the water ends at the border, too, when only the tile across the corner has water', () => {
  // The lake goes on in the west and in the south-west, there also as a river, but not in the south. Areas are cut 4 m outside of their tile, and
  // the round end of a river reaches as far as it is wide
  const tile = (ox, oz, areas = [], rivers = []) => ({ ox, oz, buildings: [], roads: [], rivers, areas });
  for (const across of [tile(-1000, 1000, [lake(900, -4, 1004, 60)]), tile(-1000, 1000, [], [{ width: 16, pts: Float32Array.from([900, 4, 1000, 4]) }])]) {
    const here = tile(0, 0, [lake(-4, 900, 50, 1004)]);
    here.beyond = beyond([tile(0, 1000), across, tile(-1000, 0, [lake(900, 900, 1004, 1004)])].map(rimOf), here);
    const water = waters(here);
    for (let x = 0.25; x < 50; x += 0.5) assert.ok(water.dry(x, 1001, x, 999) < 1, `open at ${x}`);
    for (let z = 910; z < 999; z += 5) assert.equal(water.dry(-1, z, 1, z), 1, `closed in the west at ${z}`);
  }
});

test('nobody slips through between two pieces of an edge', () => {
  // As at the border between two tiles, where their pieces do not always meet. The water is to the north of z = 50
  const edge = made({ shores: indexShores([0, 50, 49.985, 50, 50.013, 50, 99, 50]) });
  for (let x = 49; x < 51; x += 0.002) assert.ok(edge.dry(x, 50.2, x, 49.8) < 1, `through it at ${x.toFixed(3)}`);
  assert.equal(edge.dry(50, 49.8, 50, 50.2), 1, 'out of the water it is open');
  assert.equal(edge.dry(99.2, 50.2, 99.2, 49.8), 1, 'and beside its end, too');
});

// Two low bridges that lead over a lake and part at x = 500 like the two arms of a V: from there on there is water between them, first a crack
// of millimetres, then more. Every one of these points is one more on the line of the first one, or of both. On the map the same line often
// comes twice. Gives their tile and how far the water reaches from z = 500
function parting(angle, points, { lift = 0.5, other = points, times = 1 } = {}) {
  const half = (angle * Math.PI) / 360, line = (side, on) => [-110, ...on, 110].flatMap((s) => [500 + Math.cos(half) * s - Math.sin(half) * 1.4, 500 + side * (Math.sin(half) * s + Math.cos(half) * 1.4)]);
  const roads = Array(times).fill([[-1, points], [1, other]]).flat().map(([side, on]) => road(ROAD.path, Array(on.length + 2).fill(lift), line(side, on)));
  return { tile: { ox: 0, oz: 0, roads, rivers: [], areas: [lake(400, 400, 600, 600)], beyond: { roads: [] }, columns: [] }, wide: (x) => (x - 500) * Math.tan(half) };
}

test('nobody slips into the water where two low bridges part', () => {
  const wrong = new Set();
  let between = 0;
  for (const angle of [1, 2, 4, 7]) for (const points of [[], [0.5], [1], [2], [0.3, 0.6, 1.2]]) {
    const { tile, wide } = parting(angle, points), walls = [];
    buildRoads(tile, flat, 2, walls);
    const city = made({ shores: indexShores(shoresOf(tile)), walls: indexWalls(walls) });
    for (let turn = -0.3; turn <= 0.3; turn += 0.05) for (const z of [499.9, 500, 500.1]) for (const run of [false, true]) {
      const player = Object.assign(somebody(499, z), { y: 0 });
      walk(player, turn, 3, { run, solids: city }, (p) => {
        if (p.x > 499.5 && Math.abs(p.z - 500) < 0.3) between++;
        if (Math.abs(p.z - 500) < wide(p.x) - 0.05) wrong.add(`${angle}°, points at ${points}, ${(p.x - 500).toFixed(1)} m behind the tip`);
      });
    }
  }
  assert.ok(between > 10000, `${between}`);
  assert.equal(wrong.size, 0, `${wrong.size} in the water, such as ${some(wrong)}`);
});

test('the crack between two bridges is closed, wherever somebody steps into it', () => {
  // From one of the bridges into the middle of the crack, and then along it to where the water is wide
  const open = new Set(), gaps = [];
  const kinds = [{}, { lift: 2 }, { other: [] }, { times: 2 }, { other: [0.8, 3], times: 2 }];
  for (const angle of [0.5, 1, 2, 4, 8, 15]) for (const points of [[], [0.4], [1], [2.5], [6], [0.3, 0.6, 1.2, 2.4, 5]]) for (const [i, kind] of kinds.entries()) {
    const { tile, wide } = parting(angle, points, kind), water = waters(tile);
    for (let far = 0.05; far < 8; far += 0.05) for (const side of [-1, 1]) {
      const x = 500 + far, into = water.dry(x, 500 + side * (wide(x) + 0.1), x, 500), along = water.dry(x, 500, 560, 500);
      if (into === 1 && along === 1) open.add(`${angle}°, points at ${points}, kind ${i}, ${far.toFixed(2)} m from the tip`);
      if (into === 1) gaps.push(wide(x) * 2);
    }
    assert.ok(water.wet(560, 500));
  }
  assert.equal(open.size, 0, `${open.size} times open, such as ${some(open)}`);
  assert.ok(Math.max(...gaps) < 0.09, `one gets into the crack where it is ${(Math.max(...gaps) * 100).toFixed(1)} cm wide`);
});

test('where two tiles do not cut a lake quite alike, nobody gets in between the two halves of its edge', () => {
  // In both tiles the lake is to the south of a line with this slope, but in the next one the line meets the border a little further south or north
  const tile = (ox, areas) => ({ ox, oz: 0, buildings: [], roads: [], rivers: [], areas });
  const half = (from, to, z) => ({ kind: AREA.water, rings: [Float32Array.of(from, z(from), to, z(to), to, 900, from, 900)] });
  for (const slope of [0, 0.6, 3, -3]) for (const miss of [-0.15, -0.09, -0.029, -0.01, -0.004, 0.004, 0.01, 0.029, 0.09, 0.15]) {
    const side = (x) => 500 + slope * (x - 1000), west = tile(0, [half(900, 1004, side)]), east = tile(1000, [half(-4, 100, (x) => side(x + 1000) + miss)]), tiles = new Map();
    west.beyond = beyond([rimOf(east)], west);
    east.beyond = beyond([rimOf(west)], east);
    for (const t of [west, east]) tiles.set(t.ox, { ox: t.ox, oz: 0, shores: indexShores(shoresOf(t)) });
    // Between the two lines one gets from the land in one tile into the water of the other
    const water = new Solids({ terrain: flat, underground: false, tiles }), from = miss > 0 ? 1000.01 : 999.99, to = 2000 - from;
    for (const k of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const z = 500 + miss * k;
      assert.ok(water.dry(from, z + slope * (from - 1000), to, z + slope * (to - 1000)) < 1, `open at ${k} of ${miss * 1000} mm, slope ${slope}`);
    }
    assert.equal(water.dry(990, side(990) + 1, 1010, side(1010) + 1), 1, 'in the lake nothing is in the way');
    assert.equal(water.dry(990, side(990) - 1, 1010, side(1010) - 1), 1, 'nor on the land');
  }
});

test('beside the crack between two bridges it is known what is water', () => {
  const bad = new Set();
  let water = 0, land = 0;
  for (const angle of [0.5, 1, 2, 4, 8, 15]) for (const points of [[], [0.4], [1], [2.5], [6], [0.3, 0.6, 1.2, 2.4, 5]]) {
    const { tile, wide } = parting(angle, points), city = waters(tile);
    if (points.some((far) => wide(500 + far) < 0.005)) continue; // less than 1 cm of water: its two sides end at the same place
    for (let x = 496.013; x < 512; x += 0.17) for (let z = 498.813; z < 501.2; z += 0.075) {
      const off = wide(x) - Math.abs(z - 500); // how far from the bridge into the water, or the other way round
      if (Math.abs(off) < 0.09) continue;
      if (off > 0) water++;
      else land++;
      if (city.wet(x, z) !== off > 0) bad.add(`${angle}°, points at ${points}: ${off > 0 ? 'water' : 'land'} ${(x - 500).toFixed(1)}, ${(z - 500).toFixed(2)} from the tip`);
    }
  }
  assert.ok(water > 1000 && land > 50000, `${water} places in the water, ${land} on land`);
  assert.equal(bad.size, 0, `${bad.size} wrong, such as ${some(bad)}`);
});

test('a lake that comes to the border at a sharp angle has no edge across its own water', () => {
  // In this tile its western side meets the border at z = 501, in the next one at z = 500. The metre between them is the end of the water here
  const area = (...ring) => ({ kind: AREA.water, rings: [Float32Array.from(ring)] }), over = (ring) => ring.map((v, i) => (i % 2 ? 1000 - v : v));
  const here = [960, 100, 1004, 100, 1004, 541.2], behind = [996, 100, 1060, 100, 1060, 1000, 996, 466.7];
  for (const turned of [(ring) => ring, over]) {
    const list = shoresOf({ roads: [], rivers: [], areas: [area(...turned(here))], beyond: { roads: [], rivers: [], areas: [area(...turned(behind))] } });
    assert.equal(list.length / 4, 3, 'its long side, its short side and the metre at the border');
  }
});

test('on a narrow strip of land between two lakes one walks on, and not into the water', () => {
  for (const wide of [0.35, 0.4, 0.5, 0.62, 0.7]) for (const run of [false, true]) for (const lean of [-0.3, 0, 0.3]) {
    const strip = waters({ areas: [lake(400, 450, 600, 500), lake(400, 500 + wide, 600, 550)] }), player = Object.assign(somebody(450, 500 + wide / 2), { y: 0 });
    walk(player, lean, 5, { run, solids: strip }, (p) => assert.ok(p.z >= 500 && p.z <= 500 + wide, `in the water from a strip of ${wide} m, ${(p.z - 500).toFixed(2)}`));
    if (!lean) assert.ok(player.x > 455, `on a strip of ${wide} m they come only ${(player.x - 450).toFixed(1)} m far`);
  }
});

test('in the middle of a river it is known that there is water, also beside a bend', async () => {
  // Two edges of this river in the west missed each other by 7.5 cm. So 15 m² of it counted as land
  await load(-27, -16);
  for (let x = -26987; x < -26984; x += 0.5) for (let z = -15066; z < -15064; z += 0.5) assert.ok(solids.wet(x, z), `land in the river at ${x}, ${z}`);
});

test('a line ends where the water begins, however long it is and wherever it starts', () => {
  const water = waters({ areas: [lake(700.5, 300, 900, 700)] });
  for (let x = 100; x < 700; x += 1.7) for (const slope of [0, 0.3, -0.21]) for (const to of [701, 880]) {
    const far = water.dry(x, 500, to, 500 + slope * (to - x)) * (to - x);
    assert.ok(Math.abs(x + far - 700.5) < 0.01, `from ${x.toFixed(1)} to ${to}, slope ${slope}: it ends at ${(x + far).toFixed(1)}`);
  }
});

test('a pool is water, and a square on the water is not', () => {
  const area = (kind, a, b) => ({ kind, rings: [Float32Array.from([a, a, b, a, b, b, a, b])] }), count = (...areas) => shoresOf({ roads: [], rivers: [], areas }).length / 4;
  assert.equal(count(area(AREA.pool, 100, 110)), 4, 'an edge on each side of the pool');
  assert.equal(count(area(AREA.water, 100, 200), area(AREA.plaza, 140, 160)), 8, 'around the lake and around the square');
  assert.equal(count(area(AREA.water, 100, 200), area(99, 140, 160)), 4, 'an opening in the ground, see make.js, is no land');
  assert.equal(count(area(AREA.plaza, 140, 160)), 0, 'no water, no edge');
});

test('high above the water and below the ground it stops nobody', () => {
  const p = walk(somebody(PARK.x, PARK.z), PARK.turn, 6), x = p.x + Math.cos(PARK.turn) * 0.1, z = p.z + Math.sin(PARK.turn) * 0.1, y = terrain.at(x, z);
  const hit = (up) => solids.push(x, z, RADIUS, y + up + 0.45, y + up + TALL).hit;
  assert.ok(hit(0), 'at the edge');
  assert.ok(hit(4), 'in the air 4 m above it');
  const bridge = solids.add(x, z, 3, [], [x - 3, z - 3, y + 4, x + 3, z - 3, y + 4, x, z + 3, y + 4]);
  assert.ok(!hit(4), 'on a bridge 4 m above it');
  assert.ok(!hit(4.9), 'in the air above that bridge');
  solids.remove(bridge);
  assert.ok(!hit(-8), 'in a station below it');
});

const jumped = (game, x, z) => Object.assign(Object.create(Places.prototype), { game }).free(x, z);

test('who jumps to a place in a lake comes out beside it', () => {
  const t = tiles.get(tileKey(0, 0)), x = PARK.x + Math.cos(PARK.turn) * 25, z = PARK.z + Math.sin(PARK.turn) * 25, edges = [], pts = [];
  assert.ok(wet(x, z), 'the place is in the lake');
  // The streets around, as buildRoads() in roads.js gives them
  for (const e of t.roads) {
    if (e.cls > ROAD.service || e.lift) continue;
    edges.push(e.a, e.b, e.cls, e.flags, e.lanes, e.width * 10, e.name, pts.length / 3, e.n);
    for (let i = 0; i < e.n; i++) pts.push(e.pts[i * 2] + t.ox, e.pts[i * 2 + 1] + t.oz, 0);
  }
  world.nearTiles = () => [{ ox: t.ox, oz: t.oz, graph: { edges, pts }, names: t.names }];
  const spot = jumped({ terrain, world }, x, z);
  assert.ok(!wet(spot.x, spot.z), `they stand in the water at ${place(spot.x, spot.z)}`);
  assert.ok(Math.hypot(spot.x - x, spot.z - z) < 90, `they stand ${Math.hypot(spot.x - x, spot.z - z).toFixed(0)} m away`);
});

// Where somebody stands who jumps to a place. Paths, 3 m wide, each from one point to another, and a lake or several; walls as in walls.js.
// before: tiles of the place before that are still there.
function jumpTo(x, z, water, { paths = [[0, 50, 100, 50]], walls = [], ground = flat, before = [] } = {}) {
  const shores = indexShores(shoresOf({ roads: [], rivers: [], areas: [water].flat() })), pts = paths.flatMap(([ax, az, bx, bz]) => [ax, az, 0, bx, bz, 0]);
  const graph = { edges: paths.flatMap((_, i) => [0, 0, ROAD.path, 0, 1, 30, 0, i * 2, 2]), pts };
  const city = { terrain: ground, underground: false, tiles: new Map([{ ox: 0, oz: 0, shores, walls: indexWalls(walls) }, ...before].map((t) => [t, t])), nearTiles: () => [{ ox: 0, oz: 0, graph, names: [] }] };
  city.solids = new Solids(city);
  return jumped({ terrain: ground, world: city }, x, z);
}

// The four walls of a house or a yard
const box = (x0, z0, x1, z1, y0 = 0, y1 = 3) => [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]].flatMap((wall) => [...wall, y0, y1]);

test('who jumps to a place in the water stands on the bank, also where it is close to the street', () => {
  for (let gap = 0.1; gap < 4; gap += 0.1) {
    const spot = jumpTo(50, 60, lake(-10, 51.5 + gap, 110, 90));
    assert.ok(spot.z < 51.5 + gap - 0.3, `${gap.toFixed(1)} m between the path and the lake: at ${spot.z.toFixed(2)}, the water begins at ${(51.5 + gap).toFixed(2)}`);
  }
  // Between two waters is a strip of land that is closer, but nobody gets away from there
  const { z } = jumpTo(50, 70, [lake(-10, 51.6, 110, 52.9), lake(-10, 57, 110, 90)]);
  assert.ok(z < 51.6, `they stand between two waters, at ${z.toFixed(1)}`);
});

test('who jumps a short way stands at the place, and not at a river of the place before', () => {
  // The river leads out of a tile 2 km away that is still there. How it goes on is not known yet
  const river = { ox: 0, oz: -3 * TILE, shores: indexShores(shoresOf({ roads: [], rivers: [], areas: [lake(20, 500, 80, 1004)] })) };
  for (const x of [30, 50, 70]) {
    const spot = jumpTo(x, 60, [], { before: [river] });
    assert.ok(Math.hypot(spot.x - x, spot.z - 60) < 1, `to ${x}, 60: they stand at ${place(spot.x, spot.z)}`);
  }
});

test('who jumps to a place behind a wall is not pushed into the water beside it', () => {
  for (let wall = 51.6; wall < 53; wall += 0.03) for (const gap of [0.2, 0.4, 0.6]) {
    const spot = jumpTo(50, 56, lake(-10, wall + gap, 110, 90), { walls: [-10, wall, 110, wall, 0, 3] });
    assert.ok(spot.z < wall + gap, `a wall at ${wall.toFixed(2)}, the water ${gap} m behind it: at ${spot.z.toFixed(2)}`);
  }
});

test('who jumps to a place on the other bank of a river stands there, also when every street is on this side', () => {
  const river = lake(-10, 55, 110, 65);
  for (let z = 66; z < 90; z += 4) {
    const spot = jumpTo(50, z, river);
    assert.ok(Math.hypot(spot.x - 50, spot.z - z) < 1, `to 50, ${z}: they stand at ${place(spot.x, spot.z)}`);
  }
  // And in front of the wall of a house there. On this side only when there is no room between it and the water
  for (let wall = 65.2; wall < 74; wall += 0.4) {
    const { z } = jumpTo(50, 75, river, { walls: [-10, wall, 110, wall, 0, 3] });
    assert.ok(z < 55 || (z > 65 && z < wall), `a wall at ${wall.toFixed(1)}: they stand at ${z.toFixed(1)}`);
    if (wall > 67) assert.ok(z > 65, `a wall at ${wall.toFixed(1)}: they stand on the wrong side, at ${z.toFixed(1)}`);
  }
});

test('who jumps to a house close to the street stands in front of it, not behind its wall', () => {
  // The middle of the path of jumpTo() is at z = 50. It is 3 m wide
  for (let wall = 50.2; wall < 56; wall += 0.1) {
    const { z } = jumpTo(50, 60, [], { walls: [-10, wall, 110, wall, 0, 3] });
    assert.ok(z < wall && z > 49, `a wall at ${wall.toFixed(1)}: they stand at ${z.toFixed(1)}`);
    if (wall > 53) assert.ok(z > 52, `a wall at ${wall.toFixed(1)}: they stand on the path, at ${z.toFixed(1)}`);
  }
});

test('who jumps to an island stands at the side of the lake, where one can walk on, but on an island with a bridge they stand there', () => {
  // A lake with an island of 12 by 12 m
  const pond = { kind: AREA.water, rings: [[30, 55, 70, 55, 70, 95, 30, 95], [44, 69, 56, 69, 56, 81, 44, 81]].map((r) => Float32Array.from(r)) }, path = [0, 50, 100, 50];
  for (const [x, z] of [[50, 75], [46, 71], [55, 80]]) {
    const without = jumpTo(x, z, pond), over = jumpTo(x, z, pond, { paths: [path, [50, 50, 50, 75]] });
    assert.ok(without.z < 55, `to ${x}, ${z}: they stand at ${place(without.x, without.z)}`);
    assert.ok(Math.hypot(over.x - x, over.z - z) < 1, `to ${x}, ${z}, with a bridge: they stand at ${place(over.x, over.z)}`);
  }
  // A long island. Its bridge is at the other end, farther away than the street on this side
  const long = { kind: AREA.water, rings: [[30, 55, 70, 55, 70, 150, 30, 150], [44, 60, 56, 60, 56, 140, 44, 140]].map((r) => Float32Array.from(r)) };
  const far = jumpTo(50, 72, long, { paths: [path, [50, 100, 50, 200]] });
  assert.ok(Math.hypot(far.x - 50, far.z - 72) < 1, `with a bridge at the other end: at ${place(far.x, far.z)}`);
});

test('who jumps over a river into a yard stands there only when there is a way out of it', () => {
  // The yard has walls in the west and in the east, and the river in the north
  const river = lake(-10, 55, 110, 65), sides = [40, 65, 40, 80, 0, 3, 60, 65, 60, 80, 0, 3], open = jumpTo(50, 72, river, { walls: sides }), shut = jumpTo(50, 72, river, { walls: [...sides, 40, 80, 60, 80, 0, 3] });
  assert.ok(Math.hypot(open.x - 50, open.z - 72) < 1, `with a way out: at ${place(open.x, open.z)}`);
  assert.ok(shut.z < 55, `shut in at ${place(shut.x, shut.z)}`);
  // Only a gap in one corner
  for (const [a, b] of [[44, 60], [40, 56]]) {
    const { x, z } = jumpTo(50, 72, river, { walls: [...sides, a, 80, b, 80, 0, 3] });
    assert.ok(Math.hypot(x - 50, z - 72) < 1, `a wall from ${a} to ${b}: at ${place(x, z)}`);
  }
});

test('who jumps to a closed yard with a path inside stands outside of it, where one can walk on', () => {
  const yard = box(40, 60, 60, 80), inside = [45, 70, 55, 70], street = [0, 50, 100, 50];
  for (const [x, z] of [[50, 70], [44, 64], [57, 78]]) {
    const spot = jumpTo(x, z, [], { paths: [inside, street], walls: yard });
    assert.ok(spot.z < 60 && spot.z > 49, `to ${x}, ${z}: they stand at ${place(spot.x, spot.z)}`);
    // Without a street outside there is nothing else
    const only = jumpTo(x, z, [], { paths: [inside], walls: yard });
    assert.ok(Math.hypot(only.x - x, only.z - z) < 1, `to ${x}, ${z}, no street outside: they stand at ${place(only.x, only.z)}`);
  }
  // A house in the yard: then in front of it
  const { z } = jumpTo(50, 74, [], { paths: [[45, 65, 55, 65]], walls: [...yard, ...box(45, 70, 55, 78)] });
  assert.ok(z > 60 && z < 70, `in the house, at ${z.toFixed(1)}`);
});

test('a yard is closed, too, when its wall is only 70 cm high or ends 95 cm above the ground', () => {
  // Where the ground falls along a house, the lower edge of its wall hangs above it. Nobody gets through there
  for (const [y0, y1] of [[0, 0.7], [0.95, 3]]) {
    const { x, z } = jumpTo(50, 72, [], { paths: [[45, 70, 55, 70], [0, 50, 100, 50]], walls: box(40, 60, 60, 80, y0, y1) });
    assert.ok(z < 60 && z > 49, `a wall from ${y0} to ${y1} m: they stand at ${place(x, z)}`);
  }
});

test('who jumps to a yard stands in it when there is a way out, also one around a corner and back past the yard', () => {
  const walls = [[40, 60, 60, 60], [40, 60, 40, 86], [60, 60, 60, 80], [40, 80, 56, 80], [40, 86, 70, 86], [70, 50, 70, 86]], paths = [[45, 70, 55, 70], [0, 40, 100, 40]];
  // Once more with x and z the other way round
  for (const turn of [(line) => line, ([a, b, c, d]) => [b, a, d, c]]) {
    const [x, z] = turn([50, 70, 0, 0]), spot = jumpTo(x, z, [], { paths: paths.map(turn), walls: walls.flatMap((wall) => [...turn(wall), 0, 3]) });
    assert.ok(Math.hypot(spot.x - x, spot.z - z) < 1, `to ${x}, ${z}: they stand at ${place(spot.x, spot.z)}`);
  }
});

test('who jumps into a big mall stands in front of it, and it is searched only once, however many corridors it has', () => {
  // 140 by 100 m, without a door, and with 180 pieces of corridors. The street is 5 m in front of it
  const mall = box(-20, 55, 120, 155), street = [-150, 50, 250, 50], corridors = Array.from({ length: 180 }, (_, i) => [-10 + (i % 2) * 60, 60 + i / 2, 50 + (i % 2) * 60, 60 + i / 2]);
  const { clear } = Solids.prototype;
  let looks = 0;
  Solids.prototype.clear = function (...line) {
    looks++;
    return clear.apply(this, line);
  };
  try {
    for (const [x, z] of [[50, 58], [50, 105], [-15, 150]]) {
      looks = 0;
      const spot = jumpTo(x, z, [], { paths: [street, ...corridors], walls: mall });
      assert.ok(spot.z < 55 && spot.z > 49, `to ${x}, ${z}: they stand at ${place(spot.x, spot.z)}`);
      // Its floor has 6,200 squares of 1.5 by 1.5 m, with four sides each
      assert.ok(looks < 30000, `to ${x}, ${z}: ${looks} looks`);
    }
  } finally {
    Solids.prototype.clear = clear;
  }
});

test('who jumps into a very long building stands outside of it, too', () => {
  // The satellite building of KLIA is more than 400 m long
  const { x, z } = jumpTo(20, 70, [], { paths: [[10, 70, 410, 70], [0, 50, 420, 50]], walls: box(0, 60, 420, 80) });
  assert.ok(z < 60 && z > 49, `they stand at ${place(x, z)}`);
});

test('who jumps to a place behind a wall stands there if one can see it from another street, also from one far away', () => {
  for (const [z, wall, other] of [[55, 52.8, 60], [85, 55, 165]]) {
    const spot = jumpTo(50, z, [], { paths: [[0, 50, 100, 50], [0, other, 100, other]], walls: [-10, wall, 110, wall, 0, 3] });
    assert.ok(Math.hypot(spot.x - 50, spot.z - z) < 1, `to 50, ${z}: they stand at ${place(spot.x, spot.z)}`);
  }
  // A yard that is open in the east, where one street is. Between that street and the place is a wall. Through a gap in the north
  // one sees the place from the end of a street farther away
  const yard = [0, 20, 26, 20, 0, 3, 31, 20, 100, 20, 0, 3, 0, 20, 0, 80, 0, 3, 0, 80, 100, 80, 0, 3, 50, 30, 50, 70, 0, 3];
  const spot = jumpTo(38, 50, [], { paths: [[110, 0, 110, 100], [-60, -40, 10, -40]], walls: yard });
  assert.ok(Math.hypot(spot.x - 38, spot.z - 50) < 1, `in the yard: at ${place(spot.x, spot.z)}`);
});

test('who jumps to a house stands in front of it at the street, not on the field behind it, also where that is a little nearer', () => {
  const house = box(20, 55, 80, 75);
  for (const [back, last] of [[90, 66], [150, 72]]) for (let z = 60; z <= last; z += 1) {
    const spot = jumpTo(50, z, [], { paths: [[0, 50, 100, 50], [0, back, 100, back]], walls: house });
    assert.ok(spot.z < 55, `to 50, ${z}, another street at z = ${back}: they stand at ${place(spot.x, spot.z)}`);
  }
});

test('who jumps to a house on a hill stands outside of it', () => {
  // The ground rises by 6 m from the path on, and in the house it is 2 m lower again. A straight line from the path into the house leads below
  // its wall at z = 92
  const ground = { at: (x, z) => (z < 50 ? 0 : z < 60 ? (z - 50) * 0.6 : z < 93 ? 6 : 4) };
  const inside = jumpTo(50, 100, [], { ground, walls: box(20, 92, 80, 108, 5, 12) });
  assert.ok(inside.z < 92 && inside.z > 89, `at ${inside.z.toFixed(1)}`);
  const beside = jumpTo(50, 91.8, [], { ground, walls: box(20, 92, 80, 108, 5, 12) });
  assert.ok(beside.z < 91.55, `only ${(92 - beside.z).toFixed(2)} m from the wall`);
  // The same house close to the edge of the hill
  const edge = jumpTo(50, 70, [], { ground: { at: (x, z) => ground.at(x, z < 62.5 ? z : 100) }, walls: box(20, 62, 80, 78, 5, 12) });
  assert.ok(edge.z < 62 && edge.z > 59, `at the edge of the hill: at ${edge.z.toFixed(1)}`);
});

test('where there is no room between a pool and a house, who jumps there stands in front of them', () => {
  const { x, z } = jumpTo(50, 60, lake(47, 55, 49.9, 90), { walls: box(50.3, 55, 58, 65) });
  assert.ok(z < 55 && Math.abs(x - 50) < 2, `at ${place(x, z)}`);
});

test('who jumps to a place beside a road high above the water stands on the bank', () => {
  // The path of jumpTo() from x = 0 to 100 leads through this lake: such a road stands on columns
  for (let x = 25; x <= 75; x += 10) for (let z = 12; z <= 88; z += 4) {
    const spot = jumpTo(x, z, lake(20, 30, 80, 70));
    assert.ok(spot.x <= 20 || spot.x >= 80 || spot.z <= 30 || spot.z >= 70, `to ${x}, ${z}: they stand at ${place(spot.x, spot.z)}`);
    const away = Math.hypot(spot.x - x, spot.z - z), least = Math.max(0, Math.min(x - 20, 80 - x, z - 30, 70 - z));
    assert.ok(away < least + 1.1, `to ${x}, ${z}: ${away.toFixed(1)} m away, the nearest bank is ${least} m away`);
  }
});

test('who jumps to a place in the water beside a house stands outside of the house', () => {
  // A house stands at the northern side of this lake, 30 or 70 cm from the water
  for (const front of [29.7, 29.3]) for (const deep of [0.8, 3, 8]) for (let x = 38; x <= 62; x += 2) {
    const back = front - deep, spot = jumpTo(x, 34, lake(20, 30, 80, 70), { walls: box(40, back, 60, front) });
    assert.ok(spot.x < 40 || spot.x > 60 || spot.z > front || spot.z < back, `to ${x}, 34: in the house at ${place(spot.x, spot.z)}, ${deep} m deep`);
    assert.ok(spot.x <= 20 || spot.x >= 80 || spot.z <= 30 || spot.z >= 70, `to ${x}, 34: in the water at ${place(spot.x, spot.z)}`);
  }
  // The wall of this house and the side of the lake are the same line, in every direction
  for (let turn = 0.03; turn < 6.28; turn += 0.13) {
    const at = (x, z) => [500 + Math.cos(turn) * x - Math.sin(turn) * z, 500 + Math.sin(turn) * x + Math.cos(turn) * z], corners = [[-10, 0], [10, 0], [10, -8], [-10, -8]].map(([x, z]) => at(x, z));
    const house = corners.flatMap((c, i) => [...c, ...corners[(i + 1) % 4], 0, 3]), pond = { kind: AREA.water, rings: [Float32Array.from([at(-10, 0), at(10, 0), at(10, 40), at(-10, 40)].flat())] };
    for (const x of [-7.3, -2.1, 0.6, 5]) {
      const spot = jumpTo(...at(x, 1.3), pond, { paths: [], walls: house });
      assert.ok(!within([corners.flat()], spot.x, spot.z), `in the house at ${place(spot.x, spot.z)}, turned by ${turn.toFixed(2)}`);
    }
  }
  // The place is inside of a house whose wall stands at the water. The road leads high over it
  const { z } = jumpTo(50, 76, lake(20, 30, 80, 70), { walls: [-10, 70.3, 110, 70.3, 0, 3] });
  assert.ok(z < 70, `in the house, at ${z.toFixed(1)}`);
});

test('who jumps into a lake far from every street stands at the nearest bank', () => {
  const spot = jumpTo(430, 500, lake(300, 300, 800, 800), { paths: [] });
  assert.ok(spot.x < 299.6 && spot.x > 298 && Math.abs(spot.z - 500) < 1, `at ${spot.x.toFixed(1)}, ${spot.z.toFixed(1)}`);
  assert.ok(Math.cos(spot.turn) > 0.99, 'and looks at the lake');
  // Two lakes with only 5 cm of land between them in the west: that is no bank
  const next = jumpTo(430, 500, [lake(300, 300, 800, 800), lake(290, 300, 299.95, 800)], { paths: [] });
  assert.ok(next.x < 289.6 && next.x > 288, `not between two lakes, at ${next.x.toFixed(1)}`);
  const dry = jumpTo(200, 500, lake(300, 300, 800, 800), { paths: [] });
  assert.deepEqual([dry.x, dry.z], [200, 500], 'on the land it is the place itself');
});

const guide = (...args) => {
  const steps = findWay(...args);
  let step;
  do step = steps.next(); while (!step.done);
  return step.value;
};

// A river from west to east with one footbridge, 0.5 m high. As at the station Pandan Jaya it has a step at both ends and a roof, or as
// at Damai a short piece of stairs. It stands everywhere between the squares into which the guide divides open ground. Says where the
// guide from start(x, z, lean) to the other side leads into the water or through a rail, or finds no way; x, z is the end in the south.
function lowBridges(start) {
  const rivers = [{ pts: Float32Array.from([-4, 500, 1004, 500]), width: 14 }], box = { x0: 340, x1: 660, z0: 340, z1: 660 }, bad = [];
  let tried = 0;
  for (const [stairs, roof] of [[false, COVERED], [false, 0], [true, 0]]) for (const lean of [-12, 0, 12]) for (let dx = 0; dx < 10; dx += 2) for (let dz = 0; dz < 10; dz += 2) {
    const way = (cls, lift, ...pts) => road(cls, lift, pts, { flags: BRIDGE | roof });
    const x = 495 + dx, z = 510 + dz, roads = [way(ROAD.path, [0.5, 0.5], x, z, x + lean, z - 28)];
    if (stairs) roads.push(way(ROAD.steps, [0.5, 0], x, z, x, z + 0.8), way(ROAD.steps, [0.5, 0], x + lean, z - 28, x + lean, z - 28.8));
    const tile = { ox: 0, oz: 0, roads, rivers, areas: [], buildings: [], columns: [] }, river = waters(tile);
    const from = start(x, z, lean), { points, open } = guide([tile], { from, to: [{ x: 520, z: 440 }], box }, flat);
    const between = (px, pz) => Math.abs(px - x - ((z - pz) / 28) * lean) < 1.4 * Math.hypot(1, lean / 28); // the rails
    let good = open, [ax, az] = [from.x, from.z];
    for (let i = 0; i < points.length; i += 3) {
      const [bx, bz] = points.subarray(i, i + 2), parts = Math.ceil(Math.hypot(bx - ax, bz - az) * 4), step = (k) => [ax + ((bx - ax) * k) / parts, az + ((bz - az) * k) / parts];
      good &&= river.dry(ax, az, bx, bz) === 1;
      for (let k = 1; k <= parts; k++) if (step(k).concat(step(k - 1)).every((v, j) => j % 2 === 0 || (v > z - 27 && v < z - 1))) good &&= between(...step(k)) === between(...step(k - 1));
      [ax, az] = [bx, bz];
    }
    tried++;
    if (!good) bad.push(`${roof ? 'roof ' : ''}${stairs ? 'stairs ' : ''}lean ${lean} at ${x}, ${z}`);
  }
  assert.equal(bad.length, 0, `no way over ${bad.length} of ${tried} bridges, such as ${bad.slice(0, 4).join(' | ')}`);
}

test('the guide takes a low bridge over the water, also where no path leads to it', () => lowBridges(() => ({ x: 480, z: 560, lift: 0 })));

// Does the guide get over a river on these bridges?
function gets(...roads) {
  const tile = { ox: 0, oz: 0, roads, rivers: [{ pts: Float32Array.from([-4, 500, 1004, 500]), width: 14 }], areas: [], buildings: [], columns: [] };
  return guide([tile], { from: { x: 480, z: 560, lift: 0 }, to: [{ x: 520, z: 440 }], box: { x0: 340, x1: 660, z0: 340, z1: 660 } }, flat).open;
}

test('the guide leads nobody onto a bridge that ends a metre above the ground', () => {
  const bridge = (lift) => road(ROAD.path, [lift, lift], [500, 512, 500, 488], { flags: BRIDGE });
  assert.ok(gets(bridge(0.5)), 'one gets up a step of half a metre');
  assert.ok(!gets(bridge(1)), 'but not of a whole one');
});

test('a high bridge with a roof may lead through houses: the guide takes only those without', () => {
  const bridge = (flags) => [[ROAD.steps, [0, 5], [500, 530, 500, 520]], [ROAD.path, [5, 5], [500, 520, 500, 480]], [ROAD.steps, [5, 0], [500, 480, 500, 470]]].map((way) => road(...way, { flags }));
  assert.ok(gets(...bridge(BRIDGE)), 'without a roof');
  assert.ok(!gets(...bridge(BRIDGE | COVERED)), 'with a roof');
});

test('from the middle of a low bridge the guide goes on along it', () => lowBridges((x, z, lean) => ({ x: x + lean / 2, z: z - 14, lift: 0.5 })));

test('from the kerb beside a low bridge the guide does not lead over it', () => {
  // They stand 0.2 m high, 8 m before the open end of a bridge in the north, and want to go to the south.
  const tile = { ox: 0, oz: 0, roads: [road(ROAD.path, [0.4, 0.4], [500, 492, 500, 462], { flags: BRIDGE })], rivers: [], areas: [], buildings: [], columns: [] };
  const { points, open } = guide([tile], { from: { x: 500, z: 500, lift: 0.2 }, to: [{ x: 500, z: 600 }], box: { x0: 340, x1: 660, z0: 340, z1: 760 } }, flat);
  assert.ok(open);
  for (let i = 0; i < points.length; i += 3) assert.ok(points[i + 1] >= 499, `by way of ${place(points[i], points[i + 1])}`);
});

test('the arrow leads around the end of the water and onto a bridge, not across to the other bank', () => {
  const street = (...pts) => road(ROAD.path, null, pts), empty = { ox: 0, oz: 0, roads: [], rivers: [], areas: [], buildings: [], columns: [] };
  const cases = {
    'a creek that ends': [{ ...empty, areas: [lake(400, 500, 700, 510)] }, [440, 496], [440, 514]],
    'a path over the river': [{ ...empty, areas: [lake(300, 500, 700, 520)], roads: [street(420, 497, 500, 497), street(500, 497, 500, 523), street(500, 523, 580, 523)] }, [430, 497], [570, 523]],
  };
  for (const [name, [tile, [x, z], [gx, gz]]] of Object.entries(cases)) {
    const water = waters(tile), goal = { x: gx, z: gz, y: 0 }, box = { x0: 300, x1: 700, z0: 400, z1: 620 };
    const player = Object.assign(somebody(x, z), { y: 0 }), findWay = (from, to) => ({ then: (done) => done(guide([tile], { from: { x: from.x, z: from.z, lift: 0 }, to, box }, flat)) });
    const leader = Object.assign(Object.create(Guide.prototype), { game: { player, world: { solids: water, terrain: flat, findWay } }, pause: 0 });
    leader.along(goal);
    assert.ok(leader.way.open, `${name}: there is a way`);
    // Straight to each point it shows. As at the corner of a house, the next one comes in the last metre before a point, or when only land lies between
    let steps = 0;
    for (let shown = 1; steps < 30 * 90 && Math.hypot(player.x - gx, player.z - gz) > 1.5; steps++) {
      const to = leader.along(goal), { points, i } = leader.way;
      if (i !== shown) assert.ok(Math.hypot(points[i - 1].x - player.x, points[i - 1].z - player.z) < 1 || water.dry(player.x, player.z, to.x, to.z) === 1, `${name}: from ${place(player.x, player.z)} the arrow points over the water to ${place(to.x, to.z)}`);
      shown = i;
      player.walk(1 / 30, { x: 0, y: 1 }, Math.atan2(player.x - to.x, player.z - to.z), { solids: water });
    }
    assert.ok(steps < 30 * 90, `${name}: they still stand at ${place(player.x, player.z)}`);
  }
});

test('the guide begins and ends on the right side of a river, however long the way to the bridge is', () => {
  // The river flows from west to east, with a street on its southern bank and one bridge far in the east
  const street = (...pts) => road(ROAD.path, null, pts), tile = { ox: 0, oz: 0, roads: [street(20, 525, 900, 525), street(900, 480, 900, 525)], rivers: [{ pts: Float32Array.from([-4, 500, 1004, 500]), width: 14 }], areas: [], buildings: [], columns: [] };
  const river = waters(tile);
  const north = { x: 100, z: 488 }, south = { x: 100, z: 560 };
  for (const [from, to] of [[north, south], [south, north]]) {
    const { points, open } = guide([tile], { from: { ...from, lift: 0 }, to: [to], box: { x0: 0, x1: 1000, z0: 300, z1: 800 } }, flat), all = [from.x, from.z, 0, ...points, to.x, to.z, 0];
    assert.ok(open, `there is a way from ${place(from.x, from.z)}`);
    for (let i = 3; i < all.length; i += 3) assert.equal(river.dry(all[i - 3], all[i - 2], all[i], all[i + 1]), 1, `from ${place(from.x, from.z)}: into the water between ${place(all[i - 3], all[i - 2])} and ${place(all[i], all[i + 1])}`);
  }
  // Who is in the river gets out of it
  const { points } = guide([tile], { from: { x: 100, z: 500, lift: 0 }, to: [south], box: { x0: 0, x1: 1000, z0: 300, z1: 800 } }, flat);
  assert.ok(points.length && points.every((v, i) => i % 3 !== 1 || v > 506), 'straight to the bank where the goal is');
});

test('the guide leads nobody into the water', async () => {
  // To stations from places with a lake or a river in between
  const from = { AG7: [-1998, 1073], AG12: [646, 4706], AG14: [2894, 3815], KJ22: [-9412, 6438], KJ25: [-13565, 5284], PY33: [-64, 14858], SP19: [-4520, 10320] };
  for (const [code, [x, z]] of Object.entries(from)) {
    const to = exits[network.stations.find((s) => Object.values(s.codes).includes(code)).id], xs = [x, ...to.map((e) => e.x)], zs = [z, ...to.map((e) => e.z)], list = [];
    const box = { x0: Math.min(...xs) - 260, x1: Math.max(...xs) + 260, z0: Math.min(...zs) - 260, z1: Math.max(...zs) + 260 };
    for (let tx = Math.floor(box.x0 / TILE); tx <= Math.floor(box.x1 / TILE); tx++) {
      for (let tz = Math.floor(box.z0 / TILE); tz <= Math.floor(box.z1 / TILE); tz++) {
        await load(tx, tz);
        if (tiles.has(tileKey(tx, tz))) list.push(tiles.get(tileKey(tx, tz)));
      }
    }
    const { points, open } = guide(list, { from: { x, z, lift: 0 }, to, box }, terrain);
    assert.ok(open, `there is a way to ${code}`);
    for (let i = 0, last = [x, z]; i < points.length; i += 3) {
      const [px, pz, y] = points.subarray(i, i + 3);
      if (y < terrain.at(px, pz) + 2) assert.equal(solids.dry(...last, px, pz), 1, `to ${code} between ${place(...last)} and ${place(px, pz)}`);
      last = [px, pz];
    }
  }
});
