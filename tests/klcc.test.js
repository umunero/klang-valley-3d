// The ticket hall and the tunnel of KLCC, walked through with the real player, guide and stations.
// down to both platforms, and out again by every exit. A station without a hall still asks where to go.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Player } from '../src/life/player.js';
import klcc, { SIGNS, columns, hall as plan } from '../src/stations/klcc.js';
import { POSTS, PALMS, RULES, STOPS } from '../src/stations/klcc/street.js';
import { CANOPY, COLUMNS, entrance } from '../src/stations/klcc/entrance.js';
import { mend } from '../shared/stations.js';
import { Build } from '../src/world/build.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { decode } from '../src/world/tile.js';
import { know } from '../src/stations/index.js';
import { Guide } from '../src/transit/guide.js';
import { Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';
import { Stations } from '../src/transit/stations.js';
import { Travel } from '../src/transit/travel.js';
import { Solids } from '../src/world/solids.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };

know(klcc);
const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
const planner = new Planner(network);

// Just enough of a city to build stations in.
const world = { terrain, tiles: new Map(), holes: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, finished() {}, underground: false, chores: {
  add(work, { done }) { for (const _ of work); done(); return { over: true }; }, finish() {}, cancel() {} } };
world.solids = new Solids(world);
const stations = new Stations(network, world, { keepClear() {} }, { shadows: false, shells: 100, halls: 100 });
const by = (code) => stations.list.find((s) => Object.values(s.st.codes).includes(code));
const KJ = by('KJ10');

// A player with a guide. asked: the titles of the menus that came up.
function start(s) {
  stations.need(s);
  const player = Object.create(Player.prototype);
  Object.assign(player, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, turn: 0, step: 0, stride: 0, sit: 0, air: 0, ground: true });
  world.underground = false;
  const asked = [];
  const game = { player, world, terrain, stations, network, asked, follow: {}, trains: { standing: () => null }, hint() {}, busy: false,
    fade(change) { change(); return Promise.resolve(); },
    choose(title, options) { asked.push([title, options]); return Promise.resolve(0); } };
  game.travel = new Travel(game);
  game.travel.light = () => {}; // no lamps and no sky here
  game.guide = new Guide(game, planner);
  return game;
}

// Walks to what `aim` gives until `done`. The menus answer in between.
async function walk(game, aim, done, what, most = 60) {
  const { player, travel } = game, dt = 1 / 30;
  for (let t = 0; t < most; t += dt) {
    travel.update(dt, {});
    await null;
    if (done()) return;
    if (process.env.TRACE && Math.round(t / dt) % 15 === 0) console.log(player.x.toFixed(1), player.y.toFixed(1), player.z.toFixed(1), JSON.stringify(aim() && [aim().x.toFixed(1), aim().z.toFixed(1)]));
    const to = aim();
    travel.hall.look = -Infinity; // here a second takes no time, so the guide has to look every time
    if (to) player.walk(dt, { x: 0, y: 1 }, Math.atan2(-(to.x - player.x), -(to.z - player.z)), { solids: world.solids });
  }
  assert.fail(`${what}: stuck at ${player.x.toFixed(1)}, ${player.y.toFixed(1)}, ${player.z.toFixed(1)}`);
}

// From the street down the stairs of an exit.
async function goIn(game, s, i) {
  const e = s.exits[i], { player, travel } = game;
  player.place(e.sx, e.y, e.sz);
  await walk(game, () => ({ x: e.x + Math.cos(e.a) * 4, z: e.z + Math.sin(e.a) * 4 }), () => !!travel.room, `into ${s.name} by ${e.name}`, 15);
}


const ends = (name) => network.stations.find((s) => s.name === name && Object.values(s.codes ?? {}).some((c) => c.startsWith('KJ')));

test('KLCC has the two stairs of OpenStreetMap and a hall of its own', () => {
  assert.deepEqual(KJ.exits.map((e) => e.name), ['A', 'B']);
  // OpenStreetMap, 24 December 2026: subway entrances 3308608988 and 3308608989.
  const osm = { A: [124.2, -95.3], B: [101.1, -100.5] };
  for (const e of KJ.exits) assert.ok(Math.hypot(e.x - osm[e.name][0], e.z - osm[e.name][1]) < 1, e.name);
  assert.ok(KJ.own.file.hall && KJ.own.file.hall === plan);
});

test('the tunnel to the stairs and to Suria KLCC is about as long as the real one', () => {
  // OpenStreetMap way 666495556: 88.6 m from the stairs to the station, and a straight part of 73 m south to the mall.
  const length = (list) => list.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - list[i][0], p[1] - list[i][1]), 0);
  for (const e of plan.exits) {
    const foot = [e.at[0] - e.dir[0] * 0.8, e.at[1] - e.dir[1] * 0.8], walk = length([...e.way, foot]);
    assert.ok(walk > 85 && walk < 100, `${e.name}: ${walk.toFixed(1)} m from the gates to the foot of the stairs`);
  }
  const south = plan.rooms.find((r) => r[3] > 100);
  assert.ok(south[3] - 50 > 65 && south[3] - 50 < 80, 'from the stairs to the door of Suria KLCC');
});

test('the two rows of gates stand side by side, straight ahead of the stairs from the platform', () => {
  // The walking videos (docs/places/klcc.md): Suria KLCC to the left, Avenue K to the right, both about 20 m ahead.
  const [avenue, suria] = plan.gates, [well] = plan.wells;
  assert.equal(avenue.u, suria.u);
  assert.ok(Math.max(avenue.v0, avenue.v1) < 0 && Math.min(suria.v0, suria.v1) > 0, 'one row on each side');
  assert.ok(well.dir[0] > 0 && well.at[0] - avenue.u > 15 && well.at[0] - avenue.u < 30, 'the gates are 15 to 30 m in front of the stairs');
  assert.ok(Math.abs(well.at[1]) < Math.min(suria.v0, -avenue.v1), 'the stairs come up between the rows');
});

test('in by both stairs, through the hall and gates, down to the platform', async () => {
  for (const i of KJ.exits.keys()) {
    for (const name of ['Gombak', 'Putra Heights']) {
      const game = start(KJ), { travel, guide, player } = game;
      await goIn(game, KJ, i);
      assert.ok(Math.abs(player.y - KJ.st.y - plan.y) < 0.3, 'people come into the hall first');
      const to = network.stations.find((s) => s.name === name);
      guide.start(planner.routes({ station: KJ.st.id }, { station: to.id })[0]);
      await walk(game, () => { guide.update(1 / 30); return guide.target; }, () => travel.at?.s === KJ && travel.at.on, `from ${KJ.exits[i].name} to ${name}`, 120);
      assert.equal(game.asked.length, 0, 'no menu');
    }
  }
});

test('up from the platform, through the hall, and out by both stairs', async () => {
  for (const [i, e] of KJ.exits.entries()) {
    const game = start(KJ), { travel, guide, player } = game;
    travel.placeBelow(KJ, 0);
    travel.update(1 / 30, {});
    const route = planner.routes({ station: KJ.st.id }, { x: e.sx, z: e.sz, name: 'Test' })[0];
    guide.start(route, { whole: true });
    await walk(game, () => { guide.update(1 / 30); return guide.target; }, () => !travel.room, `from the platform to ${e.name}`, 150);
    assert.ok(!world.underground && Math.hypot(player.x - e.sx, player.z - e.sz) < 1, `out at ${KJ.exits[i].name}`);
    assert.equal(game.asked.length, 0, 'no menu');
  }
});

test('on the platform the columns of the shared code stand where our panels are, and the signs hang between them', () => {
  const game = start(KJ), { travel, player } = game;
  travel.placeBelow(KJ, 0);
  travel.update(1 / 30, {});
  const { st } = KJ, p = KJ.L.platforms[0];
  const hit = (u, v) => world.solids.push(st.x + st.tx * u - st.tz * v, st.z + st.tz * u + st.tx * v, 0.05, player.y + 0.3, player.y + 1.5).hit;
  // Along the south face of the columns (their depth is 0.9 m): where is something in the way for 1.1 to 1.3 m? The benches and the
  // shafts of the escalators are shorter or longer than that.
  const found = [];
  for (let u = -44; u <= 44; u += 0.05) {
    if (!hit(u, (p.a(u) + p.b(u)) / 2 + 0.45)) continue;
    const last = found.at(-1);
    if (last && u - last[1] < 0.2) last[1] = u;
    else found.push([u, u]);
  }
  const centres = found.filter(([a, b]) => b - a > 1.05 && b - a < 1.35).map(([a, b]) => (a + b) / 2);
  const ours = columns(KJ.L.long);
  assert.equal(centres.length, ours.length, `columns found at ${centres.map((c) => c.toFixed(1))}`);
  centres.forEach((c, i) => assert.ok(Math.abs(c - ours[i]) < 0.15, `column ${i}: ${c.toFixed(2)} against ${ours[i].toFixed(2)}`));
  for (const u of SIGNS) assert.ok(Math.min(...centres.map((c) => Math.abs(c - u))) > 3, `the sign at ${u} hangs between columns`);
});

test('what people bump into is looked up round the whole hall, also at the far end of the tunnel', () => {
  stations.need(KJ);
  const { st } = KJ;
  for (const [u0, u1, v0, v1] of plan.rooms) {
    for (const [u, v] of [[u0, v0], [u0, v1], [u1, v0], [u1, v1]]) {
      const x = st.x + st.tx * u - st.tz * v, z = st.z + st.tz * u + st.tx * v;
      assert.ok(Math.hypot(x - KJ.x, z - KJ.z) <= KJ.r, `the corner ${u}, ${v} is outside the circle of the station`);
    }
  }
});

test('from the top of the escalators people can walk to the door of Suria KLCC and to the shop front of Avenue K', async () => {
  const { st } = KJ, at = ([u, v]) => ({ x: st.x + st.tx * u - st.tz * v, z: st.z + st.tz * u + st.tx * v });
  // The way of the video: through the gate on the Suria side and along the tunnel (the corners of the plan), or through the gate on the
  // Avenue K side, straight to the cream wall with the glass doors.
  const ways = { 'the door of Suria KLCC': [[-30, 10.07], [-36.5, 10.07], [-36.5, 30.5], [-83, 30.5], [-83, 121.5]], 'the entrance of Avenue K': [[-30, -8.43], [-38.5, -9]] };
  for (const [what, points] of Object.entries(ways)) {
    const game = start(KJ), { travel, player } = game;
    travel.hall.arrive(KJ, plan, 0);
    for (const point of points) {
      const to = at(point);
      await walk(game, () => to, () => Math.hypot(player.x - to.x, player.z - to.z) < 0.6, `to ${what}, at ${point}`, 150);
    }
    assert.ok(Math.abs(player.y - KJ.st.y - plan.y) < 0.3, `${what}: still on the floor of the hall`);
  }
});

test('nothing of the street stands inside a building', () => {
  const tiles = [[-1, -1], [0, -1]].map(([x, z]) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, new Set(grid.files))}.bin`), x, z))), x, z));
  const inside = (px, pz) => tiles.some((t) => t.buildings.some((b) => {
    if (b.min > 2.5) return false;
    const r = b.rings[0], x = px - t.ox, z = pz - t.oz;
    let odd = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd;
    return odd;
  }));
  for (const [x, z] of [...POSTS, ...PALMS, ...RULES, ...STOPS.map(({ x, z }) => [x, z])]) assert.ok(!inside(x, z), `${x}, ${z}`);
});

test('the map roof over the covered drive in front of Suria KLCC is left out, the mall itself stays', () => {
  const ring = (...points) => Float32Array.from(points.flatMap(([x, z]) => [x, z + 1000]));
  const roof = { style: 7, pitched: false, h: 4.9, min: 4.2, rings: [ring([116.5, -55.9], [117.4, -68.8], [118.2, -80], [99.7, -81.7], [98.7, -69.2], [97.8, -56.4], [109.6, -56.1])] };
  const mall = { style: 10, pitched: false, h: 30, min: 0, rings: [ring([-53.8, 99.8], [188.3, 1.1], [183.9, 75.3], [66, 172.7])] };
  const stop = { style: 7, pitched: false, h: 4.9, min: 4.2, rings: [ring([36.7, -127.1], [37.4, -129.4], [114, -106], [113.3, -103.7])] };
  const tile = { tx: 0, tz: -1, ox: 0, oz: -1000, buildings: [roof, mall, stop], roads: [] };
  mend(tile);
  assert.deepEqual(tile.buildings, [mall, stop], 'only the roof of the drive is gone');
});

test('the canopy of Suria KLCC stands on its roof of the map, with its columns outside the road under it', () => {
  const { x0, x1, z0, z1 } = CANOPY;
  assert.ok(x1 - x0 > 19 && x1 - x0 < 21 && z1 - z0 > 24 && z1 - z0 < 26, 'about 20 m by 25 m, as the map has it');
  for (const [x, z, r] of COLUMNS) {
    assert.ok(x - r >= x0 - 0.6 && x + r <= x1 + 0.6 && z - r >= z0 - 0.6 && z + r <= z1, `column ${x}, ${z} on the roof`);
    assert.ok(Math.abs(z + 69) > 4 + r, `column ${x}, ${z} off the road (Persiaran Petronas, z = -69)`);
  }
  for (const plain of [false, true]) {
    const b = new Build(), walls = [], boards = [];
    const t = { b, g: new Build(), plain, ground: () => 43.3, wall: (...w) => walls.push(w), signs: { add: (corners, part) => boards.push(part) }, part: (name) => [name], move: (x, y, z) => [x, y, z] };
    for (const _ of entrance(t));
    assert.ok(b.idx.length > 600, 'something was built');
    assert.deepEqual(boards, [['suriaPlate']], 'the name over the doors');
    assert.equal(walls.length, COLUMNS.length * 4, 'a wall for every side of every column');
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < b.pos.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b.pos[i + k]); hi[k] = Math.max(hi[k], b.pos[i + k]); }
    assert.ok(lo[2] > z0 - 0.5 && hi[2] <= z1 + 1e-6, `all of it north of the wall of the mall (${lo[2]} to ${hi[2]})`);
    assert.ok(lo[0] > 94 && hi[0] < 135 && lo[1] > 43.3 - 0.5 && hi[1] < 43.3 + 40, `inside the screen's width and below 40 m (${lo[0]}…${hi[0]}, ${lo[1]}…${hi[1]})`);
  }
});
