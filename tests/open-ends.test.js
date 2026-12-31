// Raised roads and footbridges that stop in the air: closeEnds() in src/world/ends.js finds and closes them in the whole city, shut() in src/world/roads.js draws the
// rail across. For what the footbridges near stations reach see ends.test.js. Run: node --test tests/open-ends.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { REGIONS } from '../shared/geo.js';
import { AREA, BRIDGE, LINK, ROAD, STYLE, ZEBRA } from '../shared/kinds.js';
import { MEETS } from '../shared/links.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { buildBuildings, holdsBack, standOf } from '../src/world/buildings.js';
import { closeEnds } from '../src/world/ends.js';
import { SHORT, SOLID, SURFACE, buildRoads } from '../src/world/roads.js';
import { Solids } from '../src/world/solids.js';
import { decode } from '../src/world/tile.js';
import { indexWalls } from '../src/world/walls.js';
import { findWay } from '../src/world/ways.js';
import { bodies, looks, surface, walk } from './rails.js';
import { above, cityTile, flat, piece, terrain, tileOf } from './streets.js';

// The end of a way: x, z, h: how high it is, and dx, dz: the way out
function endOf({ pts, lift, n }, last) {
  const i = last ? n - 1 : 0, x = pts[i * 2], z = pts[i * 2 + 1];
  let k = last ? n - 2 : 1;
  while (k > 0 && k < n - 1 && Math.hypot(x - pts[k * 2], z - pts[k * 2 + 1]) < 0.3) k += last ? -1 : 1;
  const l = Math.hypot(x - pts[k * 2], z - pts[k * 2 + 1]) || 1;
  return { x, z, h: lift[i], dx: (x - pts[k * 2]) / l, dz: (z - pts[k * 2 + 1]) / l };
}
const bit = (last) => (last ? 2 : 1), shutAt = (e, last) => !!((e.shut ?? 0) & bit(last)), stopAt = (e, last) => !!((e.stop ?? 0) & bit(last)), partAt = (e, last) => !!((e.part ?? 0) & bit(last));

// How far a place is from the middle of a way, and how high that is there
function middle({ pts, lift, n }, x, z) {
  let far = Infinity, high = 0;
  for (let i = 1; i < n; i++) {
    const ax = pts[i * 2 - 2], az = pts[i * 2 - 1], dx = pts[i * 2] - ax, dz = pts[i * 2 + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < far) [far, high] = [d, lift ? lift[i - 1] + (lift[i] - lift[i - 1]) * t : 0];
  }
  return { far, high };
}
// Is a place on the floor of a way? Where two ways meet, or where there is floor so close in front of an end (metres) and so wide that somebody gets through, one gets on to
// the other way. Not on to one that meets it further back: on to that one gets there, and a short piece behind it only touches it with its corner.
const FRONT = 0.6, BODY = 0.6;
const covers = ({ pts, lift, n, width }, x, z, high) => {
  for (let i = 1; i < n; i++) {
    const ax = pts[i * 2 - 2], az = pts[i * 2 - 1], dx = pts[i * 2] - ax, dz = pts[i * 2 + 1] - az, l = Math.hypot(dx, dz) || 1, along = ((x - ax) * dx + (z - az) * dz) / l, t = Math.max(0, Math.min(1, along / l));
    if (along > -0.05 && along < l + 0.05 && Math.abs((x - ax) * dz - (z - az) * dx) / l < width / 2 && high(lift ? lift[i - 1] + (lift[i] - lift[i - 1]) * t : 0)) return true;
  }
  return false;
};
// Bits that are so short are not drawn, and lead nowhere, but at the border of a tile
const unseen = ({ pts, n }) => {
  let long = 0;
  for (let i = 1; i < n; i++) long += Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  return long < SHORT && pts.every((v) => v > 0.1 && v < 999.9);
};
const within = (rings, x, z) => rings.reduce((odd, r) => {
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
  return odd;
}, false);
const boxed = (list, line) => list.map((it) => {
  const p = line(it), xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2);
  return { it, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
});
const close = (list, x, z, room) => list.filter((b) => x > b.x0 - room && x < b.x1 + room && z > b.z0 - room && z < b.z1 + room).map((b) => b.it);

// ---------- the map ----------

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url)), files = new Set(JSON.parse(data('ground.json')).files);
const read = (tx, tz) => { try { return decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz))), tx, tz, terrain); } catch { return null; } }; // null: the sea

// All ends of the whole map that are more than 30 cm above the ground. Not those at the border of a tile: there a way goes on in the next one.
const ends = [];
let ways = 0;
for (const r of REGIONS) for (let tx = r.tx0; tx <= r.tx1; tx++) for (let tz = r.tz0; tz <= r.tz1; tz++) {
  const tile = read(tx, tz);
  if (!tile) continue;
  const { ox, oz, roads, buildings } = tile, raised = boxed(roads.filter((e) => e.lift && !unseen(e)), (e) => e.pts), flats = boxed(roads.filter((e) => !e.lift), (e) => e.pts);
  let houses = null;
  ways += raised.length;
  for (const { it: e } of raised) for (const last of [false, true]) {
    const { x, z, h, dx, dz } = endOf(e, last), half = e.width / 2;
    if (h <= 0.3 || x < 0.1 || z < 0.1 || x > 999.9 || z > 999.9) continue;
    const near = close(h < 0.4 ? [...raised, ...flats] : raised, x, z, 12).filter((o) => o !== e).map((o) => ({ o, ...middle(o, x, z) }));
    const level = (high) => Math.abs(high - h) < (high > 0.35 ? 0.55 : 0.35), touch = (o, p) => middle(o, p.x, p.z).far < 0.15, other = near.some(({ o, far, high }) => { // one gets on to another way there
      if (far < 0.15 && level(high)) return true;
      if (far > o.width / 2 + FRONT || touch(o, endOf(e, !last)) || [false, true].some((k) => o.lift && touch(e, endOf(o, k)))) return false;
      for (let d = 0.1; d <= FRONT + 0.01; d += 0.1) for (let s = -half, wide = 0; s < half + 0.01; s += 0.1) if ((wide = covers(o, x + dx * d - dz * s, z + dz * d + dx * s, level) ? wide + 0.1 : 0) > BODY) return true;
      return false;
    });
    const slab = near.some(({ o, far, high }) => o.cls <= ROAD.service && far < o.width / 2 && high > h && (high < SOLID[0] || high - h < 0.65)); // it ends below the surface of a road, in its concrete
    const junction = (last ? e.tb : e.ta) > 0, shut = shutAt(e, last);
    // Over how much of its breadth is a house right behind it, as high as somebody on the way? Looked at every 10 cm of the walkway. held: does one bump into it?
    let wall = 0, held = true;
    if (shut || !(other || slab || junction)) {
      houses ??= boxed(buildings.filter((b) => b.style !== STYLE.canopy || b.bridge), (b) => b.rings[0]);
      const ground = (px, pz) => terrain.at(ox + px, oz + pz), y = ground(x, z) + h, list = close(houses, x, z, 12).filter((b) => { const { top, bottom } = standOf(b, ground); return top > y + 0.5 && bottom < y + 0.6; });
      const across = Array.from({ length: Math.floor(half * 20) + 1 }, (_, k) => k * 0.1 - half), behind = (b, s) => within(b.rings, x - dz * s + dx * 0.2, z + dx * s + dz * 0.2);
      if (list.length) wall = across.filter((s) => list.some((b) => behind(b, s))).length / across.length;
      held = stopAt(e, last) || across.every((s) => list.every((b) => !behind(b, s)) || list.some((b) => holdsBack(b) && behind(b, s)));
    }
    const station = !!(e.steel || e.made || (e.meets ?? 0) & bit(last)) || MEETS.some(([mx, mz]) => Math.hypot(ox + x - mx, oz + z - mz) < 0.2);
    ends.push({ x: ox + x, z: oz + z, h, name: `${(ox + x).toFixed(1)}, ${(oz + z).toFixed(1)} (${h.toFixed(1)} m)`, cls: e.cls, shut, stop: stopAt(e, last), part: partAt(e, last), wall, held, other, slab, junction, station, ring: Math.hypot(e.pts[0] - e.pts.at(-2), e.pts[1] - e.pts.at(-1)) < 0.01 });
  }
}

test('no raised road and no footbridge of the whole map ends open in the air', () => {
  assert.ok(ways > 15000 && ends.length > 15000, `${ways} raised ways, ${ends.length} raised ends`);
  assert.deepEqual(ends.filter((q) => !(q.shut || q.junction || q.other || q.part || q.slab || q.station || q.ring || q.wall > 0.85)).map((q) => q.name), []); // part: another way lies beside it, see below
  assert.ok(ends.filter((q) => q.shut).length > 100, 'hardly one has a rail');
  assert.deepEqual(ends.filter((q) => !q.shut && !q.station && !q.held).map((q) => q.name), [], 'one walks through the wall of a house and falls');
});

test('no rail stands across a way that goes on', () => {
  const shut = (what) => ends.filter((q) => q.shut && what(q)).map((q) => q.name);
  assert.deepEqual(shut((q) => q.junction || q.station || q.ring), [], 'at a junction, or at what a station builds');
  assert.deepEqual(shut((q) => q.other), [], 'another way goes on there');
  assert.deepEqual(shut((q) => q.wall >= 0.9), [], 'it goes to a house');
});

// The ends that were counted on 29 December 2026 within 3 km of the centre, away from stations and houses, and what became of them
const COUNTED = {
  rail: [[-2335.3, -1132.3], [600.2, 1801.4], [-1320.2, 1748.2], [-1326.2, 1755], [-1675.1, -188.2], [-201.6, 1963.7], [-2296.3, -927.5], [39.7, 631.7], [516.1, 1576.1], [-641.1, -2101.5]],
  down: [[-257, -280.6], [-249.6, -283.9], [790.3, 1844.4], [-1351.3, -1843.6], [-1144.5, -227.3], [-1931, 103.1]],
  road: [[2579.4, -781.7]], // a crossing, it ends at the rail of the road
  house: [[-67.1, 1650.8]], // it leads to the wall of Berjaya Times Square
};
const LOWER = [-29485.1, -4437.7]; // far outside: the house there stands on a hillside, and its roof is lower than the footbridge
const home = ([x, z]) => `${Math.floor(x / 1000)},${Math.floor(z / 1000)}`, city = new Map();
async function built(key) {
  if (!city.has(key)) {
    const tile = await cityTile(...key.split(',').map(Number)), { ox, oz } = tile, walls = [], { mesh, lifts, tops } = buildRoads(tile, terrain, 2, walls), look = looks(mesh);
    buildBuildings({ ...tile, all: tile.buildings }, terrain, 2, walls);
    const solids = new Solids({ terrain, underground: false, tiles: new Map([[0, { ox, oz, lifts, tops, walls: indexWalls(walls) }]]) }), land = { at: (x, z) => terrain.at(ox + x, oz + z) };
    // Goes from place to place in the tile. All in metres of the tile, as its ways are
    const go = (places, h) => { const { x, z, up } = walk(solids, terrain, places.map(([px, pz]) => [ox + px, oz + pz]), h); return { x: x - ox, z: z - oz, up }; };
    city.set(key, { tile, land, look, go });
  }
  return city.get(key);
}

// Is an end closed for the eyes? From outside from the underside of the floor, or from the ground, to the top of the rail, from on the way from the floor to the top of the rail.
// Gives what is open, or null. deep: so thick is the rail. on: does one also see it from on the way? From far away the insides of the rails are not drawn.
function gap(e, last, land, look, deep = 0.3, on = true) {
  const { x, z, h, dx, dz } = endOf(e, last), half = e.width / 2, kind = e.cls > ROAD.service ? 1 : 0, thick = SOLID[kind] - 2, rail = Math.min([0.85, 1.05][kind], h * 1.6 + 0.12, h * 4), floor = land.at(x, z) + h;
  const wide = half + (deep ? 0.25 : -0.05);
  for (let k = 0; k <= 12; k++) {
    const s = wide * (k / 6 - 1);
    const px = x - dz * s, pz = z + dx * s, low = h < SOLID[kind] ? Math.max(land.at(px, pz), land.at(x, z)) + 0.02 : floor - thick + 0.05;
    for (const t of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
      const y = low + (floor + rail - 0.06 - low) * t, far = look(px + dx * 3, pz + dz * 3, px - dx, pz - dz, y);
      if (far > 3.02) return `from outside, ${s.toFixed(2)} m beside its middle, ${(y - floor).toFixed(2)} m over its floor`;
      const up = floor + 0.06 + (rail - 0.12) * t, back = look(px - dx * 2, pz - dz * 2, px + dx, pz + dz, up);
      if (on && Math.abs(s) < half - 0.05 && !(back > 1.9 - deep && back < 2.05 - deep)) return `from on it, ${s.toFixed(2)} m beside its middle, ${(up - floor).toFixed(2)} m over its floor: ${back.toFixed(2)} m`;
    }
  }
  return null;
}
// Somebody goes straight at the end, and slanting at both of its corners. Do they stay on the way, so far from its end? Gives where they get to if not.
function off(e, last, go, room = 0.55) {
  const { x, z, h, dx, dz } = endOf(e, last), half = e.width / 2, at = (s, d) => [x - dz * s + dx * d, z + dx * s + dz * d];
  for (const [from, to] of [[0, 0], [half - 0.4, half - 0.4], [0.4 - half, 0.4 - half], [0, half], [0, -half], [half - 0.4, -half], [0.4 - half, half]]) {
    const end = go([at(from, -1.2), at(to, 2)], h), out = (end.x - x) * dx + (end.z - z) * dz;
    if (out > -room || Math.abs(end.up - h) > 0.6) return `${out.toFixed(2)} m beyond it, ${end.up.toFixed(2)} m above the ground`;
  }
  return null;
}

test('the ends that were counted within 3 km of the centre are closed, each in its way', async () => {
  const where = ([x, z], { tile }, room = 0.2) => tile.roads.flatMap((e) => (e.lift ? [[e, false], [e, true]] : [])).filter(([e, last]) => { const q = endOf(e, last); return Math.hypot(tile.ox + q.x - x, tile.oz + q.z - z) < room; });
  for (const p of [...COUNTED.rail, LOWER]) {
    const it = await built(home(p)), [found, ...more] = where(p, it);
    assert.ok(found && !more.length && shutAt(...found), `${p}: no rail`);
  }
  for (const p of COUNTED.down) {
    const { tile, go } = await built(home(p)), found = where(p, { tile }, 1); // it may be a little longer now
    assert.equal(found.length, 1, `${p}`);
    const [[e, last]] = found, { x, z, h, dx, dz } = endOf(e, last);
    assert.ok(h === 0 && !e.shut, `${p}: still ${h.toFixed(2)} m high`);
    const before = [x - dx * 6, z - dz * 6], high = middle(e, ...before).high, out = [x + dx * 0.35, z + dz * 0.35];
    const down = go([before, out], high), up = go([out, before]);
    assert.ok(down.up < 0.1 && Math.hypot(down.x - out[0], down.z - out[1]) < 0.1, `${p}: one does not get down, only to ${down.up.toFixed(2)} m`);
    assert.ok(high > 0.3 && Math.abs(up.up - high) < 0.15, `${p}: one does not get up, only to ${up.up.toFixed(2)} of ${high.toFixed(2)} m`);
  }
  for (const [x, z] of COUNTED.road) {
    const { tile, go } = await built(home([x, z])), px = x - tile.ox, pz = z - tile.oz, open = tile.roads.filter((e) => e.lift && [false, true].some((last) => { const q = endOf(e, last); return Math.hypot(q.x - px, q.z - pz) < 2; }));
    assert.deepEqual(open, [], `${x}, ${z}: something ends there`);
    const road = tile.roads.filter((e) => e.lift && e.cls <= ROAD.service).map((e) => ({ e, ...middle(e, px, pz) })).sort((p, q) => p.far - q.far)[0].e; // the one that it leads over
    let best = null;
    for (let i = 1; i < road.n; i++) for (let t = 0; t <= 1; t += 0.05) { const c = [0, 1].map((k) => road.pts[i * 2 - 2 + k] + (road.pts[i * 2 + k] - road.pts[i * 2 - 2 + k]) * t), d = Math.hypot(c[0] - px, c[1] - pz); if (!best || d < best.d) best = { c, d }; }
    const high = middle(road, ...best.c).high, end = go([best.c, [px, pz]], high);
    assert.ok(Math.hypot(end.x - px, end.z - pz) > 1 && end.up > high - 0.5, `${x}, ${z}: one gets off the road, to ${end.up.toFixed(2)} m`);
  }
  for (const p of COUNTED.house) assert.ok(MEETS.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.2), `${p}`);
});

test('nobody looks into such an end or walks off it, in twelve tiles of the city', async () => {
  let all = 0;
  for (const key of new Set(Object.values(COUNTED).flat().map(home))) {
    const { tile, land, look, go } = await built(key);
    for (const e of tile.roads) for (const last of [false, true]) if (shutAt(e, last)) {
      const { x, z } = endOf(e, last), name = `${(tile.ox + x).toFixed(1)}, ${(tile.oz + z).toFixed(1)}`;
      all++;
      assert.equal(gap(e, last, land, look), null, `${name}: open`);
      assert.equal(off(e, last, go), null, `${name}: one walks off it`);
    }
  }
  assert.ok(all >= 14, `only ${all}`);
});

test('nobody walks through the house at such an end and falls, there and where that house holds nobody', async () => {
  const wanted = ends.filter((q) => !q.shut && !q.station && !q.junction && !q.other && !q.slab && !q.ring && q.wall > 0.85), own = new Set(Object.values(COUNTED).flat().map(home));
  let all = 0, stops = 0;
  for (const q of wanted) {
    const key = home([q.x, q.z]);
    if (!own.has(key) && !q.stop) continue;
    const { tile, land, go } = await built(key), [e, last] = tile.roads.flatMap((v) => (v.lift ? [[v, false], [v, true]] : [])).find(([v, w]) => { const p = endOf(v, w); return Math.hypot(tile.ox + p.x - q.x, tile.oz + p.z - q.z) < 0.01; });
    // They come from where the way is not in a house yet: places every half metre, from the end on
    const places = [], line = last ? Array.from({ length: e.n }, (_, i) => e.n - 1 - i) : Array.from({ length: e.n }, (_, i) => i);
    for (const [k, i] of line.entries()) if (k) {
      const [ax, az, ah, bx, bz, bh] = [line[k - 1], i].flatMap((j) => [e.pts[j * 2], e.pts[j * 2 + 1], e.lift[j]]), steps = Math.ceil(Math.hypot(bx - ax, bz - az) * 2) || 1;
      for (let t = places.length ? 1 : 0; t <= steps; t++) places.push([ax + ((bx - ax) * t) / steps, az + ((bz - az) * t) / steps, ah + ((bh - ah) * t) / steps]);
    }
    const inHouse = places.map(([x, z, h]) => tile.buildings.some((b) => holdsBack(b) && within(b.rings, x, z) && standOf(b, land.at).top > land.at(x, z) + h + 0.45));
    const from = places.findIndex((_, i) => i > 4 && !inHouse.slice(i - 2, i + 1).includes(true));
    if (from < 0) continue; // all of it is in houses, nobody gets there
    const { x, z, h, dx, dz } = endOf(e, last), end = go([...places.slice(0, from + 1).reverse(), [x + dx * 2, z + dz * 2]], places[from][2]);
    all++;
    if (stopAt(e, last)) stops++;
    assert.ok(end.up > Math.min(h, places[from][2]) - 0.6, `${q.name}: one falls`);
  }
  assert.ok(all > 20 && stops > 5, `${all} at houses, ${stops} of them hold nobody`);
});

// The way that has a point there, and whether that is its last one
const endAt = ({ tile }, [px, pz]) => tile.roads.filter((e) => e.lift).flatMap((e) => [[e, false], [e, true]]).filter(([e, last]) => { const { x, z } = endOf(e, last); return Math.hypot(tile.ox + x - px, tile.oz + z - pz) < 0.2; });

test('at Maluri the covered bridge has a rail 2 m behind its stairs, and those stay open', async () => {
  const it = await built('1,3'), { ox, oz } = it.tile, [[e, last], ...more] = endAt(it, [1502.3, 3522.4]), on = [1502.7 - ox, 3508 - oz], top = [1503.4 - ox, 3520.2 - oz], foot = [1534.6 - ox, 3533.8 - oz];
  assert.ok(!more.length && shutAt(e, last), 'no rail');
  assert.equal(gap(e, last, it.land, it.look), null);
  assert.equal(off(e, last, it.go), null);
  const down = it.go([on, top, foot], 5.8), up = it.go([foot, top, on], 0);
  assert.ok(down.up < 0.1 && Math.hypot(down.x - foot[0], down.z - foot[1]) < 0.1, `one does not get down, only to ${down.up.toFixed(2)} m`);
  assert.ok(up.up > 5.7 && Math.hypot(up.x - on[0], up.z - on[1]) < 0.1, `one does not get up, only to ${up.up.toFixed(2)} m`);
});

test('2 m of stairs that led down to nothing are gone, and those that end beside the street there now lead to the ground', async () => {
  const it = await built('-18,2'), { ox, oz } = it.tile, way = [[-17473, 2708.2], [-17469.4, 2706.1], [-17468.4, 2705.4], [-17460.8, 2700]].map(([x, z]) => [x - ox, z - oz]);
  assert.equal(endAt(it, [-17467.3, 2705.3]).length, 0);
  assert.equal(endAt(it, [-17469.4, 2706.1]).length, 2, 'the footbridge and the way to the stairs meet there');
  for (const [name, line, from, to] of [['down', way, 5.8, 0], ['up', [...way].reverse(), 0, 5.8]]) {
    const end = it.go(line, from), out = Math.hypot(end.x - line.at(-1)[0], end.z - line.at(-1)[1]);
    assert.ok(out < 0.3 && Math.abs(end.up - to) < 0.3, `one does not get ${name}, only to ${end.up.toFixed(2)} m, ${out.toFixed(1)} m away`);
  }
});

// ---------- made-up ways ----------

// One corner of the tile is at 0, 0, and nothing is closed at its border. So all of this lies 100 m away from it.
const at = (pts) => pts.map((v) => v + 100);
const way = (pts, lift, more) => piece(-1, -1, at(pts), { cls: ROAD.path, width: 2.2, flags: BRIDGE, lift: Float32Array.from(lift), ...more });
const turned = (e) => ({ ...e, a: e.b, b: e.a, ta: e.tb, tb: e.ta, pts: e.pts.map((_, i) => e.pts[e.pts.length - 2 - i + 2 * (i % 2)]), lift: e.lift.map((_, i) => e.lift[e.n - 1 - i]) });
const box = (x0, z0, x1, z1) => [Float32Array.from(at([x0, z0, x1, z0, x1, z1, x0, z1]))];
const house = (x0, z0, x1, z1, more) => ({ style: STYLE.shop, min: 0, h: 15, rings: box(x0, z0, x1, z1), ...more });
// Closes the ends of a list of ways. None is added, taken away or gets another place: the cars in the jams know their streets by the number.
function closed(roads, more, land = null) {
  const before = [...roads], out = closeEnds(tileOf(roads, more), land).roads;
  assert.ok(out.length === before.length && out.every((e, i) => e === before[i]), 'the list of the ways is another one');
  return out;
}
const steepest = (e) => Math.max(...Array.from({ length: e.n - 1 }, (_, i) => Math.abs(e.lift[i + 1] - e.lift[i]) / Math.hypot(e.pts[i * 2 + 2] - e.pts[i * 2], e.pts[i * 2 + 3] - e.pts[i * 2 + 1])));

test('what is no bridge on the map comes down to the ground, if that is not too steep', () => {
  // What, how long, how high it was at its end, more, and what becomes of it: how steep, as what, and how much longer than on the map. Or a rail
  for (const [what, long, low, more, slope, cls, longer = 0] of [
    ['a footpath', 30, 1.2, {}, 5.8 / 30, ROAD.path], ['a steep footpath', 17, 2, {}, 5.8 / 17, ROAD.path], ['a short footpath', 10, 2.3, {}, 0.58, ROAD.steps], ['a shorter one', 7, 3, {}, 0.8, ROAD.steps, 0.25], ['a very short one', 5, 4.9, {}, null], ['a crossing', 10, 2.3, { flags: ZEBRA }, null],
    ['stairs', 8, 1, { cls: ROAD.steps }, 0.725, ROAD.steps], ['short stairs', 6, 2, { cls: ROAD.steps }, 0.85, ROAD.steps, 5.8 / 0.85 - 6], ['very short stairs', 4, 3, { cls: ROAD.steps }, null],
    ['a street', 40, 1.9, { cls: ROAD.street, width: 5 }, 0.145, ROAD.street], ['a shorter street', 32, 2, { cls: ROAD.street, width: 5 }, 0.178, ROAD.street, 5.8 / 0.178 - 32], ['a short street', 20, 3, { cls: ROAD.street, width: 5 }, null],
    ['a slip road of a motorway', 60, 1.9, { cls: ROAD.motorway, width: 6, flags: LINK }, 5.8 / 60, ROAD.motorway], ['a short one', 40, 1.9, { cls: ROAD.motorway, width: 6, flags: LINK }, null],
  ]) for (const flip of [false, true]) {
    const it = way([0, 0, long / 2, 0, long, 0], [5.8, (5.8 + low) / 2, low], { flags: 0, ...more }), old = { ...it }, bridge = way([-30, 0, 0, 0], [5.8, 5.8], { ...more, flags: BRIDGE });
    const [e] = closed([flip ? turned(it) : it, bridge]), end = endOf(e, !flip), top = endOf(e, flip), name = `${what}${flip ? ', turned round' : ''}`;
    assert.ok(Math.abs(top.h - 5.8) < 1e-6 && !shutAt(e, flip) && Math.hypot(end.x - 100 - long - longer, end.z - 100) < 1e-3, `${name}: its other end is not as it was, or it is ${(end.x - 100).toFixed(2)} m long`);
    if (slope === null) assert.ok(shutAt(e, !flip) && Math.abs(end.h - low) < 1e-6 && e.cls === it.cls, `${name}: no rail`);
    else assert.ok(!e.shut && end.h === 0 && steepest(e) < slope + 1e-3 && e.cls === cls, `${name}: ${end.h.toFixed(2)} m high, as steep as ${steepest(e).toFixed(2)}, ${e.cls}`);
    for (let x = 100; x <= 100 + long; x += 0.5) assert.ok(middle(e, x, 100).high < middle(old, x, 100).high + 1e-4, `${name}: higher than before`);
  }
  // A street gets no pavement for the last half metre, it would stand there like a block. At its other end, on the ground, it has one.
  for (const flip of [false, true]) {
    const it = way([-20, 0, 0, 0, 40, 0, 80, 0], [0, 0, 5.8, 1.9], { cls: ROAD.street, width: 5, flags: 0 }), [e] = closed([flip ? turned(it) : it, way([40, 0, 40, 40], [5.8, 5.8], { cls: ROAD.street, width: 5 })]);
    const beside = (bare) => { const { mesh: { pos, a } } = buildRoads(tileOf([{ ...e, bare }]), flat, 2, null); return Array.from({ length: a.length / 4 }, (_, i) => i).filter((i) => (a[i * 4 + 3] & 0xffff) >> 8 === SURFACE.kerb).map((i) => pos[i * 3]); };
    assert.ok(endOf(e, !flip).h === 0 && Math.max(...e.lift) > 5.7 && beside(0).some((x) => x > 170), 'the street has no pavement at all');
    assert.ok(beside(e.bare).every((x) => x < 101) && beside(e.bare).some((x) => x < 90), 'at the foot, or no longer at the other end');
  }
  // It does not get longer where a house stands in the way, or the border of the tile.
  const short = (more, x = 0) => closed([way([x, 0, x + 6, 0], [5.8, 2], { cls: ROAD.steps, flags: 0 }), way([x - 30, 0, x, 0], [5.8, 5.8])], more)[0];
  assert.equal(short({ buildings: [house(7.5, -5, 20, 5, { h: 2 })] }).shut, 2, 'a low house');
  assert.ok(!short({ buildings: [house(7.8, -5, 20, 5, { h: 2 })] }).shut, 'one further away');
  assert.equal(short({}, 893.5).shut, 2, 'the border');
  // Where another way joins it, it stays as high as it was.
  const [e] = closed([way([0, 0, 30, 0], [5.8, 1.2], { flags: 0 }), way([-30, 0, 0, 0], [5.8, 5.8]), way([12, 0, 12, 30], [3.96, 3.96])]);
  assert.ok(endOf(e, true).h === 0 && Math.abs(middle(e, 112, 100).high - 3.96) < 0.02, `${middle(e, 112, 100).high}`);
  // One on a bridge with the same line gets a rail: a bridge has its height for something.
  assert.equal(closed([way([0, 0, 30, 0], [5.8, 1.2]), way([-30, 0, 0, 0], [5.8, 5.8])])[0].shut, 2);
});

test('a path that becomes stairs still turns into the footbridge at its top without a gap', () => {
  for (const turn of [-1, 1]) for (const flip of [false, true]) {
    const it = way([0, 0, 10, 0], [5.8, 2.3], { flags: 0 }), roads = closed([flip ? turned(it) : it, way([0, 0, 0, 20 * turn], [5.8, 5.8])]), name = `to the ${turn < 0 ? 'left' : 'right'}${flip ? ', turned round' : ''}`;
    assert.equal(roads[0].cls, ROAD.steps);
    const { solids } = bodies(roads), floor = surface(buildRoads(tileOf(roads), flat, 2, null).mesh);
    for (const out of [0.3, 0.6, 0.9, 1.05]) assert.ok(Math.abs(floor(100 - out, 100 - out * turn, 5.8) - 5.8) < 0.05, `${name}: no floor ${out} m out at the corner`);
    for (let a = 0; a < 360; a += 10) { // from the corner in every direction: on one of the two ways they stay
      const { x, z, up } = walk(solids, flat, [[100, 100], [100 + Math.cos((a * Math.PI) / 180) * 4, 100 + Math.sin((a * Math.PI) / 180) * 4]], 5.8);
      assert.ok(roads.some((e) => { const { far, high } = middle(e, x, z); return far < 1.6 && Math.abs(high - up) < 0.6; }), `${name}, ${a} degrees: they get to ${(x - 100).toFixed(1)}, ${(z - 100).toFixed(1)}, ${up.toFixed(1)} m high`);
    }
  }
});

test('a low bridge comes down on its last metres, but not into the water', () => {
  for (const [what, long, high, more, slope, top] of [['a footbridge', 20, 0.5, {}, 0.28, 0.5], ['a short one, both sides meet in its middle', 2, 0.5, {}, 0.28, 0.28], ['one for cars', 30, 0.9, { cls: ROAD.service, width: 3.4 }, 0.17, 0.9]]) {
    const [e] = closed([way([0, 0, long / 2, 0, long, 0], [high, high, high], more)]);
    assert.ok(!e.shut && e.lift[0] === 0 && e.lift[e.n - 1] === 0 && steepest(e) < slope + 1e-3 && Math.abs(middle(e, 100 + long / 2, 100).high - top) < 0.01, `${what}: ${e.lift}`);
  }
  const pier = (more) => closed([way([0, 0, 20, 0], [0.5, 0.5])], more)[0], lake = { kind: AREA.water, rings: box(8, -20, 60, 20) };
  for (const e of [pier({ areas: [lake] }), pier({ rivers: [{ width: 16, pts: Float32Array.from(at([24, -40, 24, 40])) }] })]) {
    assert.ok(e.shut === 2 && e.lift[0] === 0 && Math.abs(e.lift[e.n - 1] - 0.5) < 1e-6, `at the water: rail ${e.shut}, ${e.lift}`);
  }
  assert.equal(pier({ areas: [lake, { kind: AREA.plaza, rings: box(18, -5, 30, 5) }] }).shut, undefined, 'a square is painted over the water');
  assert.equal(pier({ areas: [{ kind: AREA.park, rings: box(18, -5, 30, 5) }, lake] }).shut, 2, 'and the water over a park');
  assert.equal(closed([way([0, 0, 20, 0], [5.8, 5.8])])[0].shut, 3, 'a high bridge');
});

test('a way that stops just in front of a house goes on to its wall, one that is there already stays as it is', () => {
  const to = (b, more) => closed([way([0, 0, 20, 0], [5.8, 5.8], more)], { buildings: [b] })[0], x = (e) => e.pts[e.n * 2 - 2] - 100;
  for (const [what, b, end] of [['a house', house(22, -5, 30, 5), 22.02], ['a house with one corner beside the rail', house(22, -1, 30, 5), 22.02], ['one that it reaches', house(20.1, -5, 30, 5), 20], ['one that it stands in', house(15, -5, 30, 5), 20]]) {
    const e = to(b);
    assert.ok(!shutAt(e, true) && Math.abs(x(e) - end) < 0.01 && Math.abs(e.lift[e.n - 1] - 5.8) < 1e-6, `${what}: it ends at ${x(e).toFixed(2)}, rail ${e.shut}`);
  }
  for (const [what, b] of [
    ['a house beside half of it', house(22, 0.3, 30, 5)], ['a low one', house(22, -5, 30, 5, { h: 5 })], ['one that begins above it', house(22, -5, 30, 5, { min: 8 })], ['one further away', house(25, -5, 30, 5)], ['a roof on posts', house(18, -5, 30, 5, { style: STYLE.canopy, min: 5 })],
  ]) assert.ok(shutAt(to(b), true) && Math.abs(x(to(b)) - 20) < 0.01, `${what}: no rail`);
  // A slanting wall: to the corner that is furthest from it, so no gap stays open.
  const slanting = { ...house(0, 0, 0, 0), rings: [Float32Array.from(at([19, -10, 26, 10, 40, 10, 40, -10]))] }, e = to(slanting);
  for (const s of [-1.38, 0, 1.38]) assert.ok(within(slanting.rings, e.pts[e.n * 2 - 2], 100 + s), `a slanting wall: a gap ${s} m beside the middle`);
});

test('on a hillside the real height of the house counts', () => {
  // The land is flat up to 21 m along the way. Behind that it falls or rises, and there stands the house, 9.5 m further down or up
  const at = (up) => ({ at: (x) => Math.max(0, x - 121) * up }), end = (b, land) => closed([way([0, 0, 20, 0], [5.8, 5.8])], { buildings: [b] }, land)[0], b = house(22, -5, 40, 5, { h: 12 });
  assert.ok(!shutAt(end(b, null), true) && !shutAt(end(b, at(0)), true) && endOf(end(b, at(0)), true).x > 122, 'on flat land it goes on to the house');
  assert.ok(shutAt(end(b, at(-0.95)), true) && Math.abs(endOf(end(b, at(-0.95)), true).x - 120) < 0.01, 'its roof is lower than the way: no rail');
  const low = house(22, -5, 40, 5, { h: 5 });
  assert.ok(shutAt(end(low, at(0)), true) && !shutAt(end(low, at(0.95)), true), 'a low house, higher up');
});

test('where one sees the wall of a house but does not bump into it, the end stops people', () => {
  const covered = { style: STYLE.canopy, bridge: true, min: 5, h: 9 };
  for (const [what, b, stop] of [['a house that hangs over the ground', house(20.1, -5, 30, 5, { min: 5 }), true], ['one 2 m further', house(22, -5, 30, 5, { min: 5 }), true], ['a covered footbridge', house(19.9, -3, 40, 3, covered), true], ['a house on the ground', house(20.1, -5, 30, 5), false]]) for (const flip of [false, true]) {
    const it = way([0, 0, 20, 0], [5.8, 5.8]), [e] = closed([flip ? turned(it) : it], { buildings: [b] }), { solids } = bodies([e]), go = (places, h) => walk(solids, flat, places, h), name = `${what}${flip ? ', turned round' : ''}`;
    assert.ok(stopAt(e, !flip) === stop && !shutAt(e, !flip) && !stopAt(e, flip), `${name}: stop ${e.stop}, rail ${e.shut}`);
    if (stop) assert.equal(off(e, !flip, go, 0.3), null, name);
    else assert.notEqual(off(e, !flip, go, 0.3), null, `${name}: its own wall does that`);
  }
});

test('a crossing over a raised road ends at the rail of that road', () => {
  const road = () => way([0, -40, 0, 40], [5.8, 5.8], { cls: ROAD.primary, width: 7 });
  for (const flip of [false, true]) {
    const it = way([0, 0, 9, 0], [5.8, 5.3], { flags: ZEBRA }), roads = closed([road(), flip ? turned(it) : it]), { x } = endOf(roads[1], !flip), { solids } = bodies(roads);
    assert.ok(!roads[1].shut && x > 102.8 && x < 103.5, `it ends at ${(x - 100).toFixed(2)}`);
    for (const z of [99, 100, 101]) assert.ok(walk(solids, flat, [[100, 100], [109, z]], 5.8).x < 103.3, 'one gets off the road');
  }
  assert.equal(closed([way([0, 0, 9, 0], [5.8, 5.3], { flags: ZEBRA })])[0].shut, 3, 'without a road below it');
});

test('an end is left alone where one goes on', () => {
  const it = (more) => way([0, 0, 20, 0], [5.8, 5.8], more), shut = (e, others = [], more) => shutAt(closed([e, ...others], more)[0], true);
  for (const [what, other] of [
    ['the next piece', way([20, 0, 40, 5], [5.8, 5.8])], ['stairs', way([20, 0, 28, 0], [5.8, 0], { cls: ROAD.steps })], ['a way that it ends on', way([20, -20, 20, 20], [5.8, 5.8])], ['a road that it ends beside', way([24, -20, 24, 20], [5.8, 5.8], { cls: ROAD.primary, width: 7 })],
    ['one that is 30 cm lower', way([20, 0, 40, 0], [5.5, 5.5])], ['one that is a step higher', way([20, 0, 40, 0], [6.3, 6.3])],
  ]) assert.ok(!shut(it(), [other]), `${what}: a rail stands across`);
  for (const [what, other] of [['a way below it', way([20, -20, 20, 20], [4.6, 4.6])], ['a way above it', way([20, -20, 20, 20], [7, 7])], ['a way on the ground', piece(-1, -1, at([20, 0, 40, 0]), { cls: ROAD.path, width: 2.2 })], ['a way 2 m beside it', way([23.2, -20, 23.2, 20], [5.8, 5.8])]]) {
    assert.ok(shut(it(), [other]), `${what}: no rail`);
  }
  assert.ok(!shut(it({ tb: 3.5 })), 'at a junction');
  for (const mark of [{ steel: true }, { made: true }, { meets: 2 }]) assert.ok(!shut(it(mark)), `made for a station: ${Object.keys(mark)}`);
  assert.ok(shut(it({ meets: 1 })), 'what is made for the other end counts for this one');
  for (const [x, z] of MEETS) assert.ok(!shut(it(), [], { ox: x - 120, oz: z - 100 }), `${x}, ${z}`);
  const border = (x0, x1) => shutAt(closed([piece(-1, -1, [x0, 500, x1, 500], { cls: ROAD.path, width: 2.2, flags: BRIDGE, lift: Float32Array.of(5.8, 5.8) })])[0], true);
  assert.ok(!border(980, 1000) && !border(20, 0) && border(980, 999), 'at the border of the tile');
  assert.equal(closed([way([0, 0, 20, 0, 20, 20, 0, 0], [5.8, 5.8, 5.8, 5.8])])[0].shut, undefined, 'a ring');
  // So low that one steps from the ground on to it: a way on the ground is enough there.
  assert.equal(closed([way([0, 0, 20, 0], [0, 0.3], { cls: ROAD.steps }), piece(-1, -1, at([20, 0, 40, 0]), { cls: ROAD.path, width: 2.2 })])[0].lift[1], Math.fround(0.3));
});

test('the columns under a way that has come down are shorter, or gone', () => {
  const column = (x, z, h) => [x, z, h - 1.1, 0, 2, 1].map((v, i) => Math.round((i < 2 ? v + 100 : v) * [10, 10, 10, 100, 10, 10][i])); // up to the underside of a way that is h metres high, see placeColumns() in scripts/lib/site.mjs
  const columns = [...column(-15, 0, 9), ...column(10, 0, 7), ...column(30, 0, 5), ...column(10, 0, 14), ...column(10, 8, 7)], given = [...columns];
  const tile = closeEnds(tileOf([way([0, 0, 40, 0], [8, 4], { flags: 0 }), way([-30, 0, 0, 0], [8, 8])], { columns })), [e] = tile.roads;
  assert.ok(endOf(e, true).h === 0 && Math.abs(middle(e, 110, 100).high - 6) < 0.01, `${e.lift}`);
  assert.deepEqual(columns, given, 'the list belongs to the data of the map');
  // The second one carries it where it is 1 m lower now, the third one stood where it is only 2 m high. The others carry something else.
  assert.deepEqual(tile.columns, [...column(-15, 0, 9), ...column(10, 0, 6), ...column(10, 0, 14), ...column(10, 8, 7)]);
});

// What, more, and how high it is on its last 20 m
const KINDS = [
  ['a road', { cls: ROAD.tertiary, width: 7 }, [5.8, 5.8, 5.8]], ['a narrow road that is still solid', { cls: ROAD.service, width: 3.4 }, [2.9, 2.6, 2.6]], ['a low road', { cls: ROAD.tertiary, width: 7 }, [1.9, 1.9, 1.9]], ['a footpath', {}, [10.8, 10.8, 10.8]],
  ['a low footpath', {}, [1.2, 1.2, 1.2]], ['a pier', {}, [0.5, 0.5, 0.5]], ['stairs', { cls: ROAD.steps, width: 2.4 }, [0, 7.6, 8]],
];
const LANDS = [['flat', flat], ['a slope', { at: (x) => x * 0.06 }], ['a slope across it', { at: (x, z) => z * 0.08 }]];

test('a rail closes the whole end, and below a low one a wall, also from far away and on weak devices', () => {
  for (const [what, more, lift] of KINDS) for (const [where, land] of LANDS) for (const flip of [false, true]) for (const [detail, plain] of more.cls <= ROAD.service ? [[2, false], [2, true], [1, false], [0, false]] : [[2, false], [2, true]]) {
    const it = way([0, 0, 19, 0, 20, 0], lift, { ...more, shut: 2 }), e = flip ? { ...turned(it), shut: 1 } : it, { mesh } = buildRoads(tileOf([e]), land, detail, null, plain), look = looks(mesh), deep = detail === 2 && !plain ? 0.3 : 0;
    const name = `${what} on ${where}, detail ${detail}${plain ? ', weak' : ''}${flip ? ', turned round' : ''}`, half = e.width / 2, h = lift[2], floor = land.at(120, 100) + h, rail = Math.min(more.cls <= ROAD.service ? 0.85 : 1.05, h * 1.6 + 0.12);
    assert.equal(gap(e, !flip, land, look, deep, detail > 0), null, name);
    // No slit at the corners, where the rail across meets those at the sides. From many places around each corner, every 3 mm
    for (const side of [-1, 1]) for (const [dx, dz] of [[1, 0.02], [1, 0.5], [1, 1], [0.5, 1], [0.02, 1]]) for (let s = -0.06; s <= 0.06; s += 0.003) {
      const cx = 120 - 0.14, cz = 100 + side * (half + (deep ? 0.16 : -0.14)), l = Math.hypot(dx, dz), ux = dx / l, uz = (side * dz) / l;
      assert.ok(look(cx + ux * 3 - uz * s, cz + uz * 3 + ux * s, cx - ux * 0.4 - uz * s, cz - uz * 0.4 + ux * s, floor + rail * 0.5) < 3.3, `${name}: a slit at a corner`);
    }
    if (plain) for (const s of [0.1 - half, 0, half - 0.1]) for (const up of [-0.1, 0.1]) { // as thin as paper: in one plane with the end of the floor, dots of that would shine through
      const far = look(122, 100 + s, 110, 100 + s, floor + up);
      assert.ok(far > 1.95 && far < 1.99, `${name}: from 2 m outside one sees ${far.toFixed(3)} m far`);
    }
    if (deep) for (const s of [-half, 0, half]) { // its top
      const [[top] = []] = above([mesh, 0, 0])(119.85, 100 + s);
      assert.ok(Math.abs(top - land.at(119.85, 100 + s) - h - rail) < 0.05 + Math.abs(land.at(120, 100 + s) - land.at(119.7, 100)), `${name}: its top is at ${(top - floor).toFixed(2)}`);
    }
  }
});

test('nobody walks off such an end, and nobody climbs on to a low one from there', () => {
  for (const [what, more, lift] of KINDS) for (const [where, land] of LANDS) for (const flip of [false, true]) {
    const it = way([0, 0, 19, 0, 20, 0], lift, { ...more, shut: 2 }), e = flip ? { ...turned(it), shut: 1 } : it, { solids } = bodies([e], land), go = (places, h) => walk(solids, land, places, h), name = `${what} on ${where}${flip ? ', turned round' : ''}`;
    assert.equal(off(e, !flip, go), null, name);
    for (const s of [-0.8, 0, 0.8]) {
      const { x, up } = go([[123, 100 + s], [112, 100 + s]]), low = lift[2] < SOLID[more.cls <= ROAD.service ? 0 : 1];
      assert.ok(up < 0.2 && (!low || x > 120.3), `${name}: from outside one gets to ${(x - 120).toFixed(2)} m, ${up.toFixed(2)} m high`); // a low one is closed down to the ground
    }
    // Without the mark it is open as before.
    assert.notEqual(off(e, !flip, (places, h) => walk(bodies([{ ...e, shut: 0 }], land).solids, land, places, h)), null, `${name}: closed without a rail`);
  }
});

test('the way that the guide shows does not lead over such an end', () => {
  const lead = (shut) => {
    const pier = way([0, 0, 4, 0, 30, 0], [0, 0.5, 0.5], { shut }), steps = findWay([tileOf([pier])], { from: { x: 127, z: 100, lift: 0.5 }, to: [{ x: 140, z: 100 }], box: { x0: 60, x1: 180, z0: 60, z1: 140 } }, flat);
    for (;;) { const { done, value } = steps.next(); if (done) return [127, 100, 0.5, ...value.points, 140, 100, 0]; }
  };
  const over = (points) => { // does it cross the end?
    for (let i = 3; i < points.length; i += 3) { const [ax, az, , bx, bz] = points.slice(i - 3, i + 3); if ((ax - 130) * (bx - 130) <= 0 && ax !== bx && Math.abs(az + ((bz - az) * (130 - ax)) / (bx - ax) - 100) < 1.4) return true; }
    return false;
  };
  assert.ok(over(lead(0)), 'without a rail it leads down there');
  const around = lead(2);
  assert.ok(!over(around) && Math.min(...around.filter((_, i) => i % 3 === 0)) < 104, `it does not go back to the other end: ${around}`);
});
