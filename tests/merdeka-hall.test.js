// The ticket hall of the MRT Merdeka below ground: its plan is sound, and the real player, guide and stations walk through
// it: in from the three streets, down to the platform, up again to the three exits, and over to the LRT by the link of Entrance C.
// The way to the LRT itself, with its signs: tests/plazarakyat-walk.test.js.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { stationLayout, toWorld, UPPER, WELL } from '../shared/station.js';
import { exitsOf } from '../shared/stations.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Player } from '../src/life/player.js';
import { arrange, partOf } from '../src/stations/boards.js';
import { build as buildHall } from '../src/stations/hall.js';
import { know } from '../src/stations/index.js';
import merdeka from '../src/stations/merdeka.js';
import { Guide } from '../src/transit/guide.js';
import { Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';
import { Stations } from '../src/transit/stations.js';
import { Travel } from '../src/transit/travel.js';
import { Build } from '../src/world/build.js';
import { Solids } from '../src/world/solids.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };

know(merdeka);
const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
const planner = new Planner(network);
const plan = merdeka.hall;
const mrt = network.stations.find((s) => Object.values(s.codes).includes('KG17')), lrt = network.stations.find((s) => Object.values(s.codes).includes('AG8'));

// What the hall builds: triangles and walls.
class Boards {
  constructor() { this.all = []; this.idx = []; }
  add(points, part) {
    assert.ok(points.length === 4 && points.flat().every(Number.isFinite) && part.every(Number.isFinite));
    assert.ok(part[4] === 0, 'a board of the hall has to be in the first picture');
    this.all.push(points);
    this.idx.push(0, 1, 2, 0, 2, 3);
  }
}
function made(plain) {
  const b = new Build(), g = new Build(), signs = new Boards(), walls = [], sheet = arrange(merdeka.boards);
  const part = (name) => { assert.ok(name in sheet.at, `no board ${name}`); return [...partOf(sheet, name), 0]; };
  const t = { b, g, signs, plain, move: (x, y, z) => [x, y, z], part, wall: (...w) => walls.push(w), floor() {}, escalator() {}, side() {} };
  b.move = g.move = t.move;
  const run = buildHall(t, plan);
  while (!run.next().done);
  for (const q of [b, g]) assert.ok(q.pos.every(Number.isFinite) && q.idx.every((i) => i >= 0 && i < q.pos.length / 3));
  assert.ok(walls.flat().every(Number.isFinite));
  return { triangles: (b.idx.length + g.idx.length + signs.idx.length) / 3, boards: signs.all.length };
}

const KG = { ...mrt };
const inRoom = (u, v) => plan.rooms.some(([u0, u1, v0, v1]) => u > u0 && u < u1 && v > v0 && v < v1);
const name = (e) => e.name ?? `well at ${e.at}`;

test('the plan of the hall of Merdeka fits the station and is not too heavy', () => {
  const full = made(false), less = made(true);
  console.log(`merdeka hall: ${full.triangles} triangles, ${less.triangles} on weak devices, ${full.boards} boards`);
  assert.ok(full.triangles < 8000 && less.triangles < full.triangles * 0.8);
  // The station has one island platform, so every well leads to level 0; the doors of the street are the exits of the map.
  assert.equal(stationLayout(KG).platforms.length, 1);
  assert.deepEqual(plan.wells.map((w) => w.level), [0, 0]);
  assert.deepEqual(plan.exits.map((e) => e.name), exitsOf(KG).map((e) => e.name));
  assert.deepEqual(plan.links.map((e) => e.name), ['C']);
  // The escalators of the platform end on its floor.
  assert.equal(plan.y, UPPER);
  for (const w of plan.wells) assert.deepEqual([w.open, Math.abs(w.at[0]), w.at[1], w.long], [true, WELL.head, 0, WELL.foot - WELL.head]);
  // Every board of the plan has its picture, and stairs start at the edge of a room and lead out of it.
  const used = [...plan.wells, ...plan.exits, ...plan.links, ...plan.boards].flatMap((e) => [e.board, e.rear]).filter(Boolean);
  for (const n of [...used, ...plan.marks.flatMap((m) => m.letters)]) assert.ok(n in merdeka.boards, n);
  for (const e of [...plan.exits, ...plan.links]) {
    assert.ok(inRoom(e.at[0] - e.dir[0] * 0.8, e.at[1] - e.dir[1] * 0.8), `${name(e)}: in front of the stairs`);
    assert.ok(!inRoom(e.at[0] + e.dir[0] * 1, e.at[1] + e.dir[1] * 1), `${name(e)}: the stairs lead out of the room`);
  }
  // A well lies wholly in a room, and the gates cross wholly a way between two rooms.
  for (const w of plan.wells) for (const v of [-w.half - 0.1, w.half + 0.1]) for (const u of [w.at[0], w.at[0] + w.dir[0] * w.long]) assert.ok(inRoom(u, w.at[1] + v), `well at ${w.at}`);
});

test('what stands on the floor and hangs in the hall is right', () => {
  // An arrow on the floor points to the exit that its letter names: that lies ahead of it.
  for (const { at, dir, letters } of plan.marks) {
    for (const letter of letters) {
      const e = [...plan.exits, ...plan.links].find((q) => `floor${q.name}` === letter), ahead = (e.at[0] - at[0]) * dir[0] + (e.at[1] - at[1]) * dir[1];
      assert.ok(ahead > 2, `the arrow to ${letter} at ${at}`);
    }
  }
  // No arrow lies over the openings or below a pillar, and no board of the hall hangs there: over the escalators are the signs of the
  // way to the LRT.
  const over = ([u, v], out) => plan.wells.some((w) => { const [a, c] = [w.at[0], w.at[0] + w.dir[0] * w.long]; return u > Math.min(a, c) - out && u < Math.max(a, c) + out && Math.abs(v - w.at[1]) < w.half + out; });
  const post = ([u, v], out) => plan.posts.some(([pu, pv, a, c]) => Math.abs(u - pu) < a + out && Math.abs(v - pv) < c + out);
  for (const { at } of plan.marks) assert.ok(inRoom(...at) && !over(at, 0.6) && !post(at, 0.6), `the arrow at ${at}`);
  for (const { at, w = 0 } of plan.boards) assert.ok(inRoom(...at) && !over(at, w / 2) && !post(at, w / 2), `the board at ${at}`);
  // The names on the boards to the trains are those of the line.
  const board = merdeka.boards.toTrains.lines, line = network.lines.find((l) => l.stops.flat().some((q) => q.station === mrt));
  assert.deepEqual(board.map((row) => row[1].replace('to ', '')).sort(), [...line.ends].sort());
});

// ---------- the player in it ----------

const world = { terrain, tiles: new Map(), holes: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, finished() {}, underground: false, chores: {
  add(work, { done }) { for (const _ of work); done(); return { over: true }; }, finish() {}, cancel() {} } };
world.solids = new Solids(world);
const stations = new Stations(network, world, { keepClear() {} }, { shadows: false, shells: 100, halls: 100 });
const by = (code) => stations.list.find((s) => Object.values(s.st.codes).includes(code));
const S = by('KG17');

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
  game.travel.light = () => {};
  game.guide = new Guide(game, planner);
  return game;
}

// Walks to what `aim` gives until `done`.
async function walk(game, aim, done, what, most = 60) {
  const { player, travel } = game, dt = 1 / 30;
  for (let t = 0; t < most; t += dt) {
    travel.update(dt, {});
    await null;
    if (done()) return;
    const to = aim();
    travel.hall.look = -Infinity;
    if (to) player.walk(dt, { x: 0, y: 1 }, Math.atan2(-(to.x - player.x), -(to.z - player.z)), { solids: world.solids });
  }
  assert.fail(`${what}: stuck at ${player.x.toFixed(1)}, ${player.y.toFixed(1)}, ${player.z.toFixed(1)}`);
}

async function goIn(game, s, i) {
  const e = s.exits[i], { player, travel } = game;
  player.place(e.sx, e.y, e.sz);
  await walk(game, () => ({ x: e.x + Math.cos(e.a) * 4, z: e.z + Math.sin(e.a) * 4 }), () => !!travel.room, `into ${s.name} by ${e.name}`, 15);
}

test('in by both streets, through the hall, to the platform the guide wants', async () => {
  for (const i of S.exits.keys()) {
    for (const name of ['Pasar Seni', 'Bukit Bintang']) {
      const game = start(S), { travel, guide, player } = game;
      await goIn(game, S, i);
      assert.ok(Math.abs(player.y - S.st.y - plan.y) < 0.3, 'people come into the hall first');
      guide.start(planner.routes({ station: S.st.id }, { station: network.stations.find((s) => s.name === name).id })[0]);
      await walk(game, () => { guide.update(1 / 30); return guide.target; }, () => travel.at?.s === S && travel.at.on, `from ${S.exits[i].name} to ${name}`);
      assert.equal(travel.at.platform, 0);
      assert.equal(game.asked.length, 0, 'no menu');
    }
  }
});

test('up from the platform by both lifts, through the hall, and out by both exits', async () => {
  for (const k of [1, -1]) {
    for (const [i, e] of S.exits.entries()) {
      const game = start(S), { travel, guide, player } = game;
      travel.placeBelow(S, 0, k);
      travel.update(1 / 30, {});
      guide.start(planner.routes({ station: S.st.id }, { x: e.sx, z: e.sz, name: 'Test' })[0], { whole: true });
      await walk(game, () => { guide.update(1 / 30); return guide.target; }, () => !travel.room, `from the platform (lift ${k}) to ${e.name}`, 120);
      assert.ok(!world.underground && Math.hypot(player.x - e.sx, player.z - e.sz) < 1, `out at ${S.exits[i].name}`);
      assert.equal(game.asked.length, 0, 'no menu');
    }
  }
});

test('on the stairs to the street nobody walks through the side of the escalator, and both sides lead up', async () => {
  for (const exit of plan.exits) {
    const { at: [u, v], dir: [du, dv] } = exit, spot = (along, across) => { const [x, z] = toWorld(S.st, u + du * along - dv * across, v + dv * along + du * across); return { x, z }; };
    // On the escalator, on the steps: from there to the other side, a metre above the hall.
    for (const [from, to] of [[-0.7, 0.9], [0.7, -0.9]]) {
      const game = start(S), { player, travel } = game, a = spot(1.6, from), b = spot(1.6, to), way = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      travel.hall.place(S, plan, exit);
      player.place(a.x, S.st.y + plan.y + 1, a.z);
      for (let i = 0; i < 90; i++) player.walk(1 / 30, { x: 0, y: 1 }, way, { solids: world.solids });
      const gone = Math.hypot(player.x - a.x, player.z - a.z);
      assert.ok(gone < 0.6, `Entrance ${exit.name}: from ${from} m beside the middle somebody walked ${gone.toFixed(2)} m to the side`);
      await walk(game, () => spot(8, from), () => !travel.room, `up Entrance ${exit.name} ${from < 0 ? 'on the escalator' : 'on the steps'}`, 15);
    }
  }
});

test('from the platform of the MRT to the LRT Plaza Rakyat by the link of Entrance C', async () => {
  const game = start(S), { travel, guide } = game;
  travel.placeBelow(S, 0);
  travel.update(1 / 30, {});
  // A train ride to Masjid Jamek on the Ampang line begins with a change from the MRT to the LRT.
  const route = planner.routes({ station: S.st.id }, { station: by('AG7').st.id })[0];
  assert.ok(route.legs.some((l) => l.kind === 'change' && l.to.station === lrt.id), 'a change of station');
  guide.start(route, { whole: true });
  const there = () => stations.locate(game.player.x, game.player.y, game.player.z)?.s === by('AG8');
  await walk(game, () => { guide.update(1 / 30); return guide.target; }, there, 'from the platform to the LRT', 150);
  assert.ok(!travel.room, 'the LRT concourse is not below ground');
  assert.equal(game.asked.length, 0, 'one other station: no menu');
});
