// Stations with a file of their own: the models are sound and not too heavy, weak devices get less, and nothing stands on
// a road, on a footpath, in a house or in front of an entrance.

import assert from 'node:assert/strict';
import fs, { readdirSync } from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { BACK, BUKITBINTANG, onCrossing, onRaised } from '../shared/crossing.js';
import { ONEWAY, ROAD, ZEBRA } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { stationLayout, toWorld } from '../shared/station.js';
import { SITES, exitsOf, siteOf } from '../shared/stations.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { arrange, partOf } from '../src/stations/boards.js';
import { BIKES, MONO_AT, PAVING, THINGS } from '../src/stations/bukitbintang.js';
import { BRIDGES, PIERS } from '../src/stations/bukitbintang/bridges.js';
import { ALOR_STALLS, COLUMNS, FANS, GATE, LIGHTS, RAILINGS, STUBS, TUBS, hedgePieces } from '../src/stations/bukitbintang/look.js';
import { CLIMBS } from '../src/stations/bukitbintang/plan.js';
import { SHOPS } from '../src/stations/data/bukitbintang-shops.js';
import { columnSpots } from '../src/world/roads.js';
import { Network } from '../src/transit/network.js';
import { Build } from '../src/world/build.js';
import { decode } from '../src/world/tile.js';
import { findWay } from '../src/world/ways.js';
import { inside, openings } from './entrances.js';

const HELPERS = ['index.js', 'parts.js', 'boards.js', 'hall.js'];
const names = readdirSync(new URL('../src/stations/', import.meta.url)).filter((f) => f.endsWith('.js') && !HELPERS.includes(f));
const files = (await Promise.all(names.map((f) => import(`../src/stations/${f}`)))).map((m) => m.default);

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packs = new Set(grid.files);
const heights = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(heights.buffer, heights.byteOffset, heights.length / 2), grid.cols));
const transit = JSON.parse(zlib.gunzipSync(data('transit.bin')));
const tiles = [[-1, 1], [0, 1]].map(([x, z]) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, packs)}.bin`), x, z))), x, z));
const stationOf = (code) => transit.stations.find((s) => Object.values(s.codes).includes(code));

class Boards {
  constructor() {
    this.idx = [];
    this.all = [];
  }

  add(points, part) {
    assert.ok(points.length === 4 && points.flat().every(Number.isFinite) && part.every(Number.isFinite));
    assert.ok(part[4] === 0 || part[4] === 1, 'the fifth number, which says in which picture the board is, got lost');
    this.all.push(points);
    this.idx.push(0, 1, 2, 0, 2, 3);
  }
}

// What a file builds: triangles and walls.
function made(file, run, plain) {
  const b = new Build(), g = new Build(), signs = new Boards(), walls = [], plans = [file.boards, file.pictures ?? {}].map(arrange);
  const part = (name) => { const on = plans.findIndex((p) => name in p.at); return [...partOf(plans[on], name), on]; };
  const t = { b, g, signs, plain, move: (x, y, z) => [x, y, z], part, ground: (x, z) => terrain.at(x, z), wall: (...w) => walls.push(w), floor() {} };
  b.move = g.move = t.move;
  const steps = run(t);
  if (steps?.next) while (!steps.next().done);
  for (const q of [b, g]) {
    assert.ok(q.pos.every(Number.isFinite) && q.dir.every(Number.isFinite), `${file.id} has a wrong number`);
    assert.ok(q.idx.every((i) => i >= 0 && i < q.pos.length / 3));
  }
  assert.ok(walls.flat().every(Number.isFinite));
  return { triangles: (b.idx.length + g.idx.length + signs.idx.length) / 3, walls, boards: signs.all.length };
}

test('every site has a file (unless it only mends the map), and its stations exist', () => {
  assert.deepEqual(files.map((f) => f.id).sort(), SITES.filter((s) => !s.mapOnly).map((s) => s.id).sort());
  for (const site of SITES) for (const code of site.codes) assert.equal(siteOf(stationOf(code)), site, code);
  assert.equal(siteOf(stationOf('KJ20')), null);
  assert.equal(exitsOf(stationOf('KJ20')), stationOf('KJ20').exits);
});

test('an exit asks only for boards that its file has', () => {
  for (const { id, exits = {} } of SITES) for (const { board, name } of Object.values(exits).flat()) assert.ok(!board || files.find((f) => f.id === id).boards[board], `${id}: board of exit ${name}`);
});

test('boards do not overlap in their picture', () => {
  for (const { boards, pictures = {}, rooms = {} } of files) for (const list of [boards, pictures, rooms]) {
    const { W, H, at } = arrange(list), all = Object.values(at);
    assert.ok(W <= 2048 && H <= 2048, `${H} dots high`);
    all.forEach(([x, y, w, h], i) => {
      assert.ok(x >= 0 && y >= 0 && x + w <= W && y + h <= H);
      for (const [x2, y2, w2, h2] of all.slice(i + 1)) assert.ok(x + w <= x2 || x2 + w2 <= x || y + h <= y2 || y2 + h2 <= y);
    });
  }
});

// The street of Bukit Bintang was full at 19,000 and 24,000 triangles, and it is where real places are built after photos. The whole
// picture at the crossing has about 1,000,000 triangles on "high", so 20,000 more are 2 to 3 %. Weak devices stay at 10,000 each.
// Bukit Bintang was made lighter on 25 and 26 December (issue 27: far 27,700 and near 25,400 before, 9,700 and 8,200 on weak devices), and has
// its own, lower ceilings: [full, weak]. On "medium" every one of these triangles is drawn twice, in the picture and in the shadows of the sun.
// `near` was 23,000 and 6,500 until 29 December 2026: what stands around the real crossing in front of McDonald's (lamp posts, lights, low posts, palms, banners) takes 2,900
// more, and 600 on weak devices.
const LEAN = { bukitbintang: { far: [24000, 9000], near: [25500, 7000] } };
test('the streets are not too heavy, and lighter for weak devices', () => {
  for (const file of files) {
    for (const [part, most, weak] of [['far', 40000, 10000], ['near', 30000, 10000]]) {
      const [top, weakTop] = LEAN[file.id]?.[part] ?? [most, weak];
      const full = made(file, (t) => file[part](t), false), less = made(file, (t) => file[part](t), true);
      console.log(`${file.id} ${part}: ${full.triangles} triangles, ${less.triangles} on weak devices, ${full.boards} boards`);
      assert.ok(full.triangles > 100 && full.triangles < top && less.triangles < full.triangles * 0.65, `${file.id} ${part}: ${full.triangles} triangles, at most ${top}`);
      assert.ok(less.triangles < weakTop, `${file.id} ${part}: ${less.triangles} triangles on weak devices, at most ${weakTop}`);
    }
  }
});

// Distance from a point to the closest road, crossing, footpath and house, and whether it is in a house.
const reach = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
// In front of McDonald's the kerbs and the stripes count that were measured, not the roads of the map: see shared/crossing.js. There the ways over the stripes and on
// to the pavement are ways like others.
const kerbs = BUKITBINTANG.raised.flatMap(({ ring }) => ring.flatMap(([x, z, side], i) => (side === BACK ? [] : [[x, z, ...ring[(i + 1) % ring.length].slice(0, 2)]])));
const rows = BUKITBINTANG.stripes.map(({ from: [x, z], step: [dx, dz], half: [hx, hz], n }) => [[-0.26, -1], [n - 0.74, -1], [n - 0.74, 1], [-0.26, 1]].map(([t, k]) => [x + dx * t + hx * k, z + dz * t + hz * k]));
const onRow = (x, z, ring) => [1, -1].some((way) => ring.every(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % 4]; return ((bx - ax) * (z - az) - (bz - az) * (x - ax)) * way > 0; }));
function around(px, pz) {
  const out = { road: Infinity, crossing: Infinity, path: Infinity, house: Infinity };
  for (const t of tiles) {
    const x = px - t.ox, z = pz - t.oz;
    for (const e of t.roads) {
      if (e.lift && Math.max(...e.lift) > 2.5) continue;
      const kind = e.cls <= ROAD.service ? 'road' : e.flags & ZEBRA && !e.measured ? 'crossing' : 'path';
      for (let i = 1; i < e.n; i++) out[kind] = Math.min(out[kind], reach(x, z, e.pts[i * 2 - 2], e.pts[i * 2 - 1], e.pts[i * 2], e.pts[i * 2 + 1]) - (kind === 'path' ? 0 : e.width / 2));
    }
    for (const b of t.buildings) {
      if (b.min > 2.5) continue;
      const r = b.rings[0];
      let odd = false;
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        out.house = Math.min(out.house, reach(x, z, r[j], r[j + 1], r[i], r[i + 1]));
        if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
      }
      if (odd) out.house = -1;
    }
  }
  if (onCrossing(BUKITBINTANG, px, pz)) {
    out.road = Math.min(...kerbs.map((k) => reach(px, pz, ...k))) * (onRaised(BUKITBINTANG, px, pz) ? 1 : -1);
    out.crossing = Math.min(...rows.map((ring) => (onRow(px, pz, ring) ? -1 : Math.min(...ring.map((p, i) => reach(px, pz, ...p, ...ring[(i + 1) % 4]))))));
  }
  return out;
}

const bb = files.find((f) => f.id === 'bukitbintang'); // not the first: other places sort before it
const KG = stationOf('KG18A'), MR = stationOf('MR6');
const real = new Network(transit).stations;
// The glass houses, from where to where along their stairs. The ways up from the hall say where the door is and how wide each is inside.
const HOUSES = { A: 14.5, C: 33, D: 13.5, E: 13.5, F: 7 }, waysOf = (e) => CLIMBS.filter((way) => way.name === e.name);
// An entrance on the map: from x0 (at D the end with the lift) to x1, half its width w, and its walls.
const entrance = (e) => {
  const c = Math.cos(e.a), s = Math.sin(e.a), at = (x, z) => [e.x + c * x - s * z, e.z + s * x + c * z], ways = waysOf(e), [{ street, door, w }] = ways, y = KG.ys[0] + street;
  const { walls, triangles } = made(bb, (t) => bb.entrances[e.name].build({ ...t, ways, exit: e.name, hold: () => {}, floor: () => {}, high: (x, z) => terrain.at(...at(x, z)) - y }), false);
  return { at, w, triangles, ways, x0: e.mouth ? -13.5 : door, x1: HOUSES[e.name], door: e.mouth?.foot ?? [door - 1.3, 0], walls: walls.map(([x0, z0, x1, z1]) => [...at(x0, z0), ...at(x1, z1)]) };
};
const side = (ax, az, bx, bz, x, z) => (bx - ax) * (z - az) - (bz - az) * (x - ax);
const meet = ([ax, az, bx, bz], [cx, cz, dx, dz]) => side(ax, az, bx, bz, cx, cz) > 0 !== side(ax, az, bx, bz, dx, dz) > 0 && side(cx, cz, dx, dz, ax, az) > 0 !== side(cx, cz, dx, dz, bx, bz) > 0;

test('Bukit Bintang has its real entrances', () => {
  const st = real.find((s) => s.code === 'KG18A');
  assert.deepEqual(st.exits.map((e) => e.name), ['A', 'C', 'D', 'E', 'F']);
  assert.deepEqual(real.find((s) => s.code === 'MR6').exits.map((e) => e.name).sort(), ['A', 'C']);
  // OpenStreetMap, 24 December 2026
  const osm = { A: [-173, 1306], C: [-100, 1303], D: [5, 1223], E: [1, 1201], F: [-55, 1217] };
  for (const e of st.exits) assert.ok(Math.hypot(e.x - osm[e.name][0], e.z - osm[e.name][1]) < 9, `entrance ${e.name}`);
});

test('entrances stand clear of roads and houses, and people can walk in', () => {
  for (const e of exitsOf(KG)) {
    const { at, w, walls, triangles, ways, x0, x1 } = entrance(e);
    assert.ok(triangles < 4000, `entrance ${e.name} has ${triangles} triangles`);
    for (let x = x0; x <= x1; x += 1) {
      for (const z of [-w, w]) {
        const near = around(...at(x, z));
        assert.ok(near.road > 0 && near.crossing > 0 && near.house > 1.5, `entrance ${e.name} at ${x}, ${z}: ${JSON.stringify(near)}`);
        // The path to entrance D leads in at its open side.
        if (e.name !== 'D' || z > 0) assert.ok(near.path > 0.5, `the path beside entrance ${e.name} at ${x}, ${z}: ${near.path}`);
      }
    }
    // From the street, or at D from the middle of its floor, straight down every flight of stairs and every escalator.
    for (const q of openings({ ways })) for (const z of [q.z0 + 0.4, (q.z0 + q.z1) / 2, q.z1 - 0.4]) {
      const line = [...at(e.mouth ? -7 : x0 - 2, z), ...at(q.x1 - 0.3, z)];
      for (const wall of walls) assert.ok(!meet(line, wall), `a wall in entrance ${e.name}, on the way down at ${z.toFixed(2)}`);
    }
  }
});

test('nothing in the street stands in the way', () => {
  const columns = tiles.flatMap((t) => Array.from({ length: columnSpots(t).length / 3 }, (_, i) => [t.ox + columnSpots(t)[i * 3], t.oz + columnSpots(t)[i * 3 + 1]]));
  const houses = exitsOf(KG).map((e) => ({ ...e, ...entrance(e) }));
  const free = (what, x, z, room) => {
    const near = around(x, z);
    for (const k in near) assert.ok(near[k] > room * (k === 'path' ? 1 : 0.8), `${what} at ${x}, ${z}: ${k} ${near[k].toFixed(2)}`);
    for (const e of houses) {
      const c = Math.cos(e.a), s = Math.sin(e.a), u = c * (x - e.x) + s * (z - e.z), v = c * (z - e.z) - s * (x - e.x);
      assert.ok(u < e.x0 - 0.3 || u > e.x1 + 0.3 || Math.abs(v) > e.w + 0.3, `${what} at ${x}, ${z} is in entrance ${e.name}`);
      for (const [ax, az, bx, bz] of e.walls) assert.ok(reach(x, z, ax, az, bx, bz) > Math.min(room, 0.9) * 0.4, `${what} touches entrance ${e.name}`);
    }
  };
  for (const [what, x, z, room] of THINGS) free(what, x, z, room);
  for (const [[ax, az], [bx, bz]] of BIKES) for (let k = 0; k <= 10; k++) free('motorbike', ax + ((bx - ax) * k) / 10, az + ((bz - az) * k) / 10, 1.1);
  for (const [x, z, r] of PIERS) free('a column of the footbridge', x, z, r + 0.1);
  for (const [x, z] of ALOR_STALLS) {
    const near = around(x, z);
    assert.ok(near.house > 2.5 && near.road > 1.3 && near.path > 1.3, `the stall in Jalan Alor at ${x}, ${z}: ${JSON.stringify(near)}`);
  }
  // Hedges and banners keep off the roads, the stripes and the footpaths, and leave the entrances open.
  for (const [p, q] of hedgePieces()) for (let k = 0; k <= 8; k++) {
    const x = p[0] + ((q[0] - p[0]) * k) / 8, z = p[1] + ((q[1] - p[1]) * k) / 8, near = around(x, z);
    assert.ok(near.house > 1 && near.road > 0.42 && near.crossing > 1 && near.path > 0.8, `a hedge at ${x}, ${z}: ${JSON.stringify(near)}`);
    for (const [what, a, c, room] of THINGS) assert.ok(Math.hypot(x - a, z - c) > room + 0.45, `a hedge at ${x}, ${z} meets the ${what}`);
    for (const line of PAVING) for (let i = 1; i < line.length; i++) assert.ok(reach(x, z, ...line[i - 1], ...line[i]) > 0.8, `a hedge at ${x}, ${z} on the yellow paving`);
  }
  // So do the railings and the poles of the traffic lights.
  const thin = [...RAILINGS.flatMap(([p, q]) => Array.from({ length: 11 }, (_, k) => [p[0] + ((q[0] - p[0]) * k) / 10, p[1] + ((q[1] - p[1]) * k) / 10])), ...LIGHTS];
  for (const [x, z] of thin) {
    const near = around(x, z);
    assert.ok(near.house > 1 && near.road > 0.3 && near.crossing > 0.8 && near.path > 0.8, `a railing or pole at ${x}, ${z}: ${JSON.stringify(near)}`);
    for (const [what, a, c, room] of THINGS) assert.ok(Math.hypot(x - a, z - c) > room + 0.1, `a railing or pole at ${x}, ${z} meets the ${what}`);
    for (const line of PAVING) for (let i = 1; i < line.length; i++) assert.ok(reach(x, z, ...line[i - 1], ...line[i]) > 0.6, `a railing or pole at ${x}, ${z} on the yellow paving`);
  }
  // What stands on the corners and the islands of the crossing, see corners.js: [name, places, how far from the kerb, from the stripes, from a way on foot]. The low posts
  // stand beside such ways, one gets through between them. A bush has corners.
  const bushes = BUKITBINTANG.beds.flatMap(([x, z, turn, long, wide]) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [x + (Math.cos(turn) * u * long - Math.sin(turn) * v * wide) * 0.45, z + (Math.sin(turn) * u * long + Math.cos(turn) * v * wide) * 0.45]));
  for (const [what, places, kerb, stripes, way] of [
    ['lamp post', BUKITBINTANG.lamps, 0.4, 1, 0.8], ['tub', TUBS, 0.6, 1, 1.2], ['bush', bushes, 0.05, 0.6, 0.6], ['fan palm', FANS, 0.6, 1, 0.8], ['high post', GATE, 0.2, 0.4, 0.3], ['low post', STUBS, 0.15, 0.3, 0.2],
    ['tree', BUKITBINTANG.trees.filter(([, , , , deep]) => !deep), 0.5, 1, 0.8], ['wild bush', BUKITBINTANG.trees.filter(([, , , , deep]) => deep), 0.3, 1, 0.8],
  ]) for (const [x, z] of places) {
    const near = around(x, z);
    assert.ok(near.house > 0.8 && near.road > kerb && near.crossing > stripes && near.path > way, `a ${what} at ${x.toFixed(2)}, ${z.toFixed(2)}: ${JSON.stringify(near)}`);
    if (what !== 'low post' && what !== 'high post') assert.ok(onRaised(BUKITBINTANG, x, z), `a ${what} at ${x}, ${z} does not stand on the pavement of the crossing`);
    for (const [other, a, c, room] of THINGS) assert.ok(Math.hypot(x - a, z - c) > room + 0.2, `a ${what} at ${x}, ${z} meets the ${other}`);
    for (const line of PAVING) for (let i = 1; i < line.length; i++) assert.ok(reach(x, z, ...line[i - 1], ...line[i]) > 0.45, `a ${what} at ${x}, ${z} on the yellow paving`);
  }
  // The screens around the columns stand on columns of the map.
  for (const [x, z] of COLUMNS) assert.ok(columns.some(([a, c]) => Math.hypot(a - x, c - z) < 0.3), `no column at ${x}, ${z}`);
  // The yellow paving leads over no road and into no house, and nothing stands on it.
  const { walls } = made(bb, (t) => bb.near(t), false);
  for (const line of PAVING) {
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]));
      for (let k = 0; k <= n; k++) {
        const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[1] + ((q[1] - p[1]) * k) / n, near = around(x, z);
        assert.ok(near.road > -0.3 && near.house > 0.2, `yellow paving at ${x.toFixed(1)}, ${z.toFixed(1)}: ${JSON.stringify(near)}`);
      }
      for (const w of [...walls.map((v) => v.slice(0, 4)), ...houses.flatMap((h) => h.walls)]) assert.ok(!meet([...p, ...q], w), `something stands on the yellow paving near ${p}`);
    }
  }
});

test('the guide finds a way from the crossing to every entrance', () => {
  const from = { x: -50, z: 1262, y: terrain.at(-50, 1262) }, box = { x0: -330, x1: 260, z0: 960, z1: 1560 };
  const network = new Network(transit), out = new Map(network.stations.map((s) => [s.code, s]));
  const all = exitsOf(KG).map(entrance), solids = Float32Array.from(all.flatMap((h) => h.walls).flat());
  for (const [i, e] of out.get('KG18A').exits.entries()) {
    const [x, z] = all[i].at(...all[i].door), to = { x, z };
    const steps = findWay(tiles, { from, to: [to], box, walls: solids }, terrain);
    let at;
    do at = steps.next();
    while (!at.done);
    const p = at.value?.points, last = p && [p[p.length - 3], p[p.length - 2]];
    assert.ok(p?.length && Math.hypot(last[0] - to.x, last[1] - to.z) < 25, `no way to entrance ${e.name}: ${last} ${[to.x, to.z]}`);
    assert.ok(at.value.open !== false, `entrance ${e.name} is shut`);
  }
});

test('the monorail station and its bridges fit together', () => {
  const L = stationLayout(MR);
  for (const [a, b] of [[MONO_AT.x, MR.x], [MONO_AT.y, MR.y], [MONO_AT.z, MR.z], [MONO_AT.tx, MR.tx], [MONO_AT.tz, MR.tz], [MONO_AT.hall, MR.y + L.hall.y], [MONO_AT.v0, L.v0], [MONO_AT.v1, L.v1], [MONO_AT.long, L.long]]) assert.ok(Math.abs(a - b) < 0.02);
  // The round balconies leave room for the trains.
  for (const p of L.platforms) assert.ok(Math.min(Math.abs(p.a(L.long)), Math.abs(p.b(L.long))) > 3.4);
  for (const { u, side } of bb.doors) {
    assert.ok(Math.abs(u) + 1.6 < L.hall.u && L.stairs.every((q) => Math.abs(u - q.u0) > 2 && Math.abs(u - q.u1) > 2.4));
    // A raised footway ends at the door, at the height of the floor.
    const [x, z] = toWorld(MR, u, side > 0 ? L.v1 : L.v0), ends = [];
    for (const t of tiles) for (const e of t.roads) if (e.lift && e.cls > ROAD.service) for (const i of [0, e.n - 1]) ends.push([t.ox + e.pts[i * 2], t.oz + e.pts[i * 2 + 1], e.lift[i]]);
    const [near] = ends.sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z));
    assert.ok(Math.hypot(near[0] - x, near[1] - z) < 0.5, `no bridge at the door ${side}`);
    assert.ok(Math.abs(terrain.at(near[0], near[1]) + near[2] - MR.y - L.hall.y) < 0.15, `a step at the door ${side}`);
  }
});

test('the steel footbridges lie where the map has them', () => {
  const on = ([x, z, up], line) => line.some((q, i) => i && reach(x, z, ...line[i - 1].slice(0, 2), ...q.slice(0, 2)) < 0.3 && Math.min(q[2], line[i - 1][2]) - 0.05 <= up && Math.max(q[2], line[i - 1][2]) + 0.05 >= up);
  const map = tiles.flatMap((t) => t.roads.filter((e) => e.steel && !e.own).map((e) => Array.from({ length: e.n }, (_, i) => [t.ox + e.pts[i * 2], t.oz + e.pts[i * 2 + 1], e.lift[i]])));
  assert.ok(map.length >= 5);
  // Whatever has no concrete shape gets a steel one, and there is no steel where nobody can walk.
  for (const p of map.flat()) assert.ok(BRIDGES.some(({ line }) => on(p, line)), `no steel at ${p}`);
  for (const p of BRIDGES.flatMap((q) => q.line)) assert.ok(map.some((line) => on(p, line)), `no footway at ${p}`);
});

test('no mapped path or road lies over the stairs of an entrance', () => {
  for (const e of exitsOf(KG)) {
    const { at, ways } = entrance(e);
    for (const [x, z] of inside({ ways })) {
      const near = around(...at(x, z));
      // The path to entrance D leads in at its open side.
      assert.ok(near.road > 0.3 && near.crossing > 0.3 && near.path > (e.name === 'D' ? 0.7 : 1), `entrance ${e.name} at ${x.toFixed(1)}, ${z.toFixed(1)}: ${JSON.stringify(near)}`);
    }
  }
});

test('the names of the shops hang on houses, with nothing over them', () => {
  assert.ok(SHOPS.length > 50 && new Set(SHOPS.map((s) => `${s[1]} ${s[2]}`)).size === SHOPS.length);
  const ends = SHOPS.map(([name, x, z, turn, y, w, h]) => {
    assert.ok(name && [x, z, turn, y, w, h].every(Number.isFinite) && w > 1 && w < 9 && h > 0.3 && h < 1.6, name);
    const up = y - terrain.at(x, z);
    assert.ok(up > 2.2 && up < 9, `${name} hangs ${up.toFixed(1)} m above the street`);
    assert.ok(around(x, z).house < 1.2, `${name} hangs ${around(x, z).house.toFixed(1)} m from the next house`);
    return { name, x, z, y, w, h };
  });
  ends.forEach((a, i) => { for (const b of ends.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1.5 || Math.abs(a.y - b.y) > a.h, `${a.name} and ${b.name}`); });
});

test('the stripes of the crossing are yellow and wide, and the guide still uses them', () => {
  let yellow = 0;
  for (const t of tiles) {
    for (const e of t.roads) {
      if (!(e.flags & ZEBRA)) continue;
      const far = Math.hypot(t.ox + e.pts[0] + 50, t.oz + e.pts[1] - 1236);
      assert.equal(e.flags & ONEWAY ? 'yellow' : 'white', far < 60 ? 'yellow' : 'white');
      if (far < 60) yellow++, assert.ok(e.width > 4);
    }
  }
  assert.ok(yellow > 10, `${yellow} pieces`);
});
