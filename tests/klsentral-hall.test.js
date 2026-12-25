// The ticket hall of Muzium Negara (KG15): its plan fits the station and the real stairs to the street, the models are sound, and the
// real player and guide walk through it: in by A and B, down to the platform, up again and out. The walking is the same as in
// hall.test.js, which does it for Bukit Bintang. The way on foot to KL Sentral that begins here: tests/klsentral-walk.test.js.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { UPPER, WELL, stationLayout } from '../shared/station.js';
import { exitsOf } from '../shared/stations.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Player } from '../src/life/player.js';
import { arrange, partOf } from '../src/stations/boards.js';
import { build as buildHall } from '../src/stations/hall.js';
import { know } from '../src/stations/index.js';
import museum from '../src/stations/muziumnegara.js';
import { Guide } from '../src/transit/guide.js';
import { Network } from '../src/transit/network.js';
import { Planner } from '../src/transit/planner.js';
import { Stations } from '../src/transit/stations.js';
import { Travel } from '../src/transit/travel.js';
import { Build } from '../src/world/build.js';
import { Solids } from '../src/world/solids.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };

know(museum);
const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const transit = JSON.parse(zlib.gunzipSync(data('transit.bin')));
const network = new Network(transit);
const planner = new Planner(network);
const plan = museum.hall;

// ---------- the plan ----------

class Boards {
  constructor() {
    this.all = [];
    this.idx = [];
  }

  add(points, part) {
    assert.ok(points.length === 4 && points.flat().every(Number.isFinite) && part.every(Number.isFinite));
    assert.ok(part[4] === 0 || part[4] === 1, 'the fifth number, which says in which picture the board is, got lost');
    this.all.push(points);
    this.idx.push(0, 1, 2, 0, 2, 3);
  }
}

// What the hall builds: triangles, walls and boards.
function made(plain) {
  const b = new Build(), g = new Build(), signs = new Boards(), walls = [], plans = [museum.boards, {}].map(arrange);
  const part = (name) => { const on = plans.findIndex((p) => name in p.at); assert.ok(on >= 0, `a board called ${name} is missing`); return [...partOf(plans[on], name), on]; };
  const t = { b, g, signs, plain, move: (x, y, z) => [x, y, z], part, ground: (x, z) => terrain.at(x, z), wall: (...w) => walls.push(w), floor() {}, escalator() {} };
  b.move = g.move = t.move;
  const steps = buildHall(t, plan);
  while (!steps.next().done);
  for (const q of [b, g]) assert.ok(q.pos.every(Number.isFinite) && q.dir.every(Number.isFinite) && q.idx.every((i) => i >= 0 && i < q.pos.length / 3));
  assert.ok(walls.flat().every(Number.isFinite));
  return { triangles: (b.idx.length + g.idx.length + signs.idx.length) / 3, walls, boards: signs.all.length };
}

const side = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
const meet = ([ax, az, bx, bz], [cx, cz, dx, dz]) => side(ax, az, bx, bz, cx, cz) > 0 !== side(ax, az, bx, bz, dx, dz) > 0 && side(cx, cz, dx, dz, ax, az) > 0 !== side(cx, cz, dx, dz, bx, bz) > 0;
const KG = transit.stations.find((s) => Object.values(s.codes).includes('KG15'));
const toStation = (st, x, z) => { const dx = x - st.x, dz = z - st.z; return [dx * st.tx + dz * st.tz, -dx * st.tz + dz * st.tx]; };

test('the plan of the hall fits the station: one level, the two exits at the real stairs', () => {
  assert.equal(stationLayout(KG).platforms.length, 1);
  assert.equal(plan.y, UPPER, 'the escalators of the platform end on the floor of the hall');
  assert.deepEqual(plan.wells.map((w) => w.level), [0, 0], 'an opening over each of the two escalators of the one platform');
  assert.deepEqual(plan.exits.map((e) => e.name).sort(), exitsOf(KG).map((e) => e.name).sort());
  assert.deepEqual(plan.exits.map((e) => e.name).sort(), ['A', 'B']);
  assert.deepEqual(plan.links.map((e) => e.name), ['C']);
  for (const e of exitsOf(KG)) {
    const real = toStation(KG, e.x, e.z), own = plan.exits.find((q) => q.name === e.name), top = [own.at[0] + own.dir[0] * 6.72, own.at[1] + own.dir[1] * 6.72];
    assert.ok(Math.hypot(top[0] - real[0], top[1] - real[1]) < 3, `the stairs of ${e.name} end ${Math.hypot(top[0] - real[0], top[1] - real[1]).toFixed(1)} m from the real exit`);
    assert.ok((real[0] - own.at[0]) * own.dir[0] + (real[1] - own.at[1]) * own.dir[1] > 3, `the stairs of ${e.name} lead towards the exit`);
  }
  // The openings lie over the escalators of the platform, which reach the hall at u = 8.4 and -8.4, and lead down away from the middle.
  assert.deepEqual(plan.wells.map((w) => w.dir[0]).sort(), [-1, 1]);
  for (const well of plan.wells) assert.deepEqual([well.open, well.dir[0], Math.abs(well.at[0]), well.at[1], well.long], [true, Math.sign(well.at[0]), WELL.head, 0, WELL.foot - WELL.head]);
  // All of an opening lies in a room, with the rest of the way to the wall.
  for (const { at, dir, long } of plan.wells) assert.ok(plan.rooms.some(([u0, u1, v0, v1]) => [at[0], at[0] + dir[0] * long].every((u) => u > u0 + 1 && u < u1 - 1) && at[1] - 1.5 > v0 && at[1] + 1.5 < v1));
});

test('the hall is not too heavy, lighter for weak devices, and every board has its picture', () => {
  const full = made(false), less = made(true);
  console.log(`muziumnegara hall: ${full.triangles} triangles, ${less.triangles} on weak devices, ${full.boards} boards`);
  // The rooms, floors and stairs come from hall.js and are the same on weak devices; only the machines lose their small parts.
  assert.ok(full.triangles > 500 && full.triangles < 7000 && less.triangles < full.triangles);
  for (const { board, rear } of [...plan.boards, ...plan.exits, ...plan.wells]) for (const name of [board, rear].filter(Boolean)) assert.ok(museum.boards[name], `a board called ${name}`);
  for (const { letters } of plan.marks) for (const name of letters) assert.ok(museum.boards[name]);
  // Where the trains go is on the signs of the way to KL Sentral, over the escalators: tests/klsentral-walk.test.js.
});

test('whoever walks in the hall gets from every stair to every other', () => {
  const full = made(false), walls = full.walls.filter((w) => w[4] < plan.y + 0.6 && w[5] > plan.y + 0.6), body = 0.32;
  const open = (p, q) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(-(q[1] - p[1]) / l) * body, ((q[0] - p[0]) / l) * body];
    for (const k of [-1, 0, 1]) for (const w of walls) if (meet([p[0] + n[0] * k, p[1] + n[1] * k, q[0] + n[0] * k, q[1] + n[1] * k], w)) return false;
    return true;
  };
  const front = ({ at, dir }) => [at[0] - dir[0] * 0.8, at[1] - dir[1] * 0.8], ends = [...plan.wells, ...plan.exits, ...plan.links];
  for (const from of ends) {
    for (const to of ends) {
      if (from === to) continue;
      const spots = [front(from), ...ends.flatMap((e) => e.way ?? []), ...plan.corners, front(to)], seen = new Set([0]), next = [0];
      while (next.length) {
        const i = next.pop();
        spots.forEach((q, k) => { if (!seen.has(k) && open(spots[i], q)) seen.add(k), next.push(k); });
      }
      assert.ok(seen.has(spots.length - 1), `no way from ${from.name ?? `platform ${from.level}`} to ${to.name ?? `platform ${to.level}`}`);
    }
  }
  // The gates leave a way free, in the middle.
  for (const { u } of plan.gates) assert.ok(open([u - 2, 0], [u + 2, 0]), 'the gates are open in the middle');
  // An arrow on the floor points to the right exits: they lie ahead of it or around the corner it leads to.
  for (const { at, dir, letters } of plan.marks) {
    for (const letter of letters) {
      const e = plan.exits.find((q) => `floor${q.name}` === letter), ahead = (e.at[0] - at[0]) * dir[0] + (e.at[1] - at[1]) * dir[1];
      assert.ok(ahead > 2, `the arrow to ${letter} at ${at}`);
    }
  }
  // The ticket machines stand along a wall, and the stair of the exit is clear of them.
  for (const e of plan.exits) for (const w of walls) assert.ok(!meet([...e.way.at(-1), ...front(e)], w), `a wall on the last way to ${e.name}`);
});

// ---------- the walk ----------

// Just enough of a city to build stations in.
const world = { terrain, tiles: new Map(), holes: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, finished() {}, underground: false, chores: {
  add(work, { done }) { for (const _ of work); done(); return { over: true }; }, finish() {}, cancel() {} } };
world.solids = new Solids(world);
const stations = new Stations(network, world, { keepClear() {} }, { shadows: false, shells: 100, halls: 100 });
const by = (code) => stations.list.find((s) => Object.values(s.st.codes).includes(code));
const MN = by('KG15');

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

// Walks to what `aim` gives until `done`. The menus answer in between.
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

// From the street down the stairs of an exit.
async function goIn(game, s, i) {
  const e = s.exits[i], { player, travel } = game;
  player.place(e.sx, e.y, e.sz);
  await walk(game, () => ({ x: e.x + Math.cos(e.a) * 4, z: e.z + Math.sin(e.a) * 4 }), () => !!travel.room, `into ${s.name} by ${e.name}`, 15);
}

test('in by A and by B, through the hall, to the platform for both directions', async () => {
  for (const i of MN.exits.keys()) {
    for (const name of ['Pasar Seni', 'Semantan']) {
      const game = start(MN), { travel, guide, player } = game;
      await goIn(game, MN, i);
      assert.ok(Math.abs(player.y - MN.st.y - plan.y) < 0.3, 'people come into the hall first');
      guide.start(planner.routes({ station: MN.st.id }, { station: network.stations.find((s) => s.name === name).id })[0]);
      await walk(game, () => { guide.update(1 / 30); return guide.target; }, () => travel.at?.s === MN && travel.at.on, `from ${MN.exits[i].name} to ${name}`);
      assert.equal(travel.at.platform, 0);
      assert.equal(game.asked.length, 0, 'no menu');
    }
  }
});

test('each stair down of the hall stands over the escalator of the platform it leads to', () => {
  start(MN);
  assert.equal(MN.lifts.length, 2);
  for (const well of plan.wells) {
    const lift = MN.lifts.find((l) => l.k === Math.sign(well.dir[0]));
    assert.ok(lift && lift.platform === well.level, 'an escalator for the stair');
    // The escalator comes up to u = k * 8.4 along the middle of the platform.
    assert.ok(Math.abs(well.at[0] - lift.k * 8.4) < 0.01 && Math.abs(well.at[1] - lift.z) < 0.3, `the stair at ${well.at} and the escalator at ${lift.k * 8.4}, ${lift.z}`);
  }
});

test('up from the platform by either escalator, through the hall, and out by A and by B', async () => {
  for (const [i, e] of MN.exits.entries()) for (const k of [1, -1]) {
    const game = start(MN), { travel, guide, player } = game;
    travel.placeBelow(MN, 0, k);
    travel.update(1 / 30, {});
    const route = planner.routes({ station: MN.st.id }, { x: e.sx, z: e.sz, name: 'Test' })[0];
    guide.start(route, { whole: true });
    await walk(game, () => { guide.update(1 / 30); return guide.target; }, () => !travel.room, `from the platform to ${e.name} by the escalator ${k}`, 90);
    assert.ok(!world.underground && Math.hypot(player.x - e.sx, player.z - e.sz) < 1, `out at ${MN.exits[i].name}`);
    assert.equal(game.asked.length, 0, 'no menu');
  }
});
