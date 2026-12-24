// Traffic and driving, checked on real map tiles with a stand-in for the game.
// Run: node --test tests/traffic.test.js
// Set TRAFFIC_PICTURES=<folder> to also draw top views there, TRAFFIC_SECONDS to run longer or shorter.
// Run one part with --test-name-pattern="city centre".

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { Drive } from '../src/life/drive.js';
import { carShapes } from '../src/life/fleet.js';
import { Traffic, density } from '../src/life/traffic.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { TILE } from '../shared/geo.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { buildBuildings } from '../src/world/buildings.js';
import { buildRoads } from '../src/world/roads.js';
import { Solids } from '../src/world/solids.js';
import { decode } from '../src/world/tile.js';
import { indexWalls } from '../src/world/walls.js';
import { CRAFTS } from '../src/workshop/crafts.js';
import { slowness } from './slowness.js';

const shapes = await carShapes({ make: async (kind, about) => CRAFTS[kind](about) });

const SECONDS = Number(process.env.TRAFFIC_SECONDS ?? 600);
const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), files = new Set(grid.files);
const packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));

const loaded = new Map();
function tile(tx, tz) {
  const key = `${tx}_${tz}`;
  if (!loaded.has(key)) {
    const t = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz))), tx, tz);
    const walls = [];
    buildBuildings(t, terrain, 2, walls);
    const roads = buildRoads(t, terrain, 2, walls);
    loaded.set(key, { key, tx, tz, ox: t.ox, oz: t.oz, detail: 2, graph: roads.graph, lifts: roads.lifts, walls: indexWalls(walls), names: t.names });
  }
  return loaded.get(key);
}

// The keys a player would press.
function keys() {
  return {
    free: true,
    held: new Set(),
    pressed: new Set(),
    stick: { x: 0, y: 0 },
    look: { x: 0, y: 0 },
    move() {
      const k = (n) => (this.held.has(n) ? 1 : 0);
      return { x: k('right') - k('left') + this.stick.x, y: k('up') - k('down') + this.stick.y };
    },
    holds(k) {
      return this.held.has(k);
    },
    hit(k) {
      return this.pressed.delete(k);
    },
  };
}

// A stand-in for the game: the world around one place, a player, a camera.
function fakeGame(x, z, { cars = 54, hours = 8, ground = terrain, tiles = null } = {}) {
  const camera = new THREE.PerspectiveCamera(62, 1.5, 0.1, 9000);
  camera.position.set(x, ground.at(x, z) + 3, z);
  const world = {
    terrain: ground,
    underground: false,
    tiles: new Map(),
    nearTiles() {
      return [...this.tiles.values()];
    },
  };
  const near = 380;
  const want = tiles ?? [];
  if (!tiles) {
    for (let tx = Math.floor((x - near) / TILE); tx <= Math.floor((x + near) / TILE); tx++) {
      for (let tz = Math.floor((z - near) / TILE); tz <= Math.floor((z + near) / TILE); tz++) want.push(tile(tx, tz));
    }
  }
  for (const t of want) world.tiles.set(t.key, t);
  world.solids = new Solids(world);
  const game = {
    scene: new THREE.Group(), // so the cars are really handed to the drawing code
    terrain: ground,
    world,
    quality: { cars, shadows: false },
    hours,
    mode: null,
    busy: false,
    hints: [],
    honks: 0,
    input: keys(),
    follow: { yaw: 0, pitch: -0.1, first: false, far: 4.6 },
    camera,
    player: {
      x, y: ground.at(x, z), z, turn: 0, sit: 0, speed: 0, visible: true,
      place(a, b, c, turn) {
        Object.assign(this, { x: a, y: b, z: c, turn });
      },
    },
    hint(key, text, run) {
      if (!this.hints.some((h) => h.key === key)) this.hints.push({ key, text, run });
    },
    sound: { play: (name) => name === 'horn' && game.honks++ },
  };
  return game;
}

// One step of the game as far as cars are concerned.
function tick(game, traffic, dt = 0.05) {
  game.hints = [];
  game.mode?.update(dt);
  game.camera.updateMatrixWorld();
  traffic?.update(dt);
  if (traffic) {
    // In the game this happens between two pictures. A new place is learned in the dark, all at once.
    const { chores, known } = traffic;
    do chores.run(0); while (!known && chores.busy);
    if (!known && traffic.known) traffic.update(dt);
  }
  for (const h of game.hints) {
    if (game.input.hit(h.key)) {
      h.run();
      break;
    }
  }
}

// ---------- measuring ----------

// Do two cars seen from above overlap? A little rubbing (8 cm) does not count.
function overlap(p, q) {
  if (Math.abs(p.y - q.y) > 2) return false;
  const far = (p.length + q.length) / 2 + 1;
  if (Math.abs(p.x - q.x) > far || Math.abs(p.z - q.z) > far) return false;
  const axes = [[p.c, p.sn], [-p.sn, p.c], [q.c, q.sn], [-q.sn, q.c]];
  for (const [ax, az] of axes) {
    const size = (o) => (Math.abs(o.c * ax + o.sn * az) * o.length + Math.abs(-o.sn * ax + o.c * az) * o.width) / 2;
    if (Math.abs((q.x - p.x) * ax + (q.z - p.z) * az) > size(p) + size(q) - 0.08) return false;
  }
  return true;
}

// How far outside all roads a car is, and on which side of the one going its way it drives.
// (A wide road's outer lane can be closer to the middle of a small road beside it than to its own,
// and half way round a corner no road goes its way at all.)
function roadUnder(net, c) {
  let best = null, out = 99;
  const i0 = Math.floor(c.x / 40), j0 = Math.floor(c.z / 40);
  for (let i = i0 - 1; i <= i0 + 1; i++) {
    for (let j = j0 - 1; j <= j0 + 1; j++) {
      for (const e of net.grid.get(i * 100003 + j) ?? []) {
        for (let k = 1; k < e.n; k++) {
          const ax = e.pts[k * 3 - 3], az = e.pts[k * 3 - 2], dx = e.pts[k * 3] - ax, dz = e.pts[k * 3 + 1] - az;
          const l = Math.hypot(dx, dz);
          if (!l) continue;
          const t = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.z - az) * dz) / (l * l)));
          const d = Math.hypot(c.x - ax - dx * t, c.z - az - dz * t);
          const h = net.terrain.at(ax + dx * t, az + dz * t) + e.pts[k * 3 - 1] + (e.pts[k * 3 + 2] - e.pts[k * 3 - 1]) * t;
          const along = (c.c * dx + c.sn * dz) / l;
          if (Math.abs(h - c.y) > 2.5) continue;
          out = Math.min(out, d - e.width / 2);
          if (Math.abs(along) < 0.8 || (e.oneway && along < 0) || d - e.width / 2 > 1) continue;
          const side = (((c.x - ax) * dz - (c.z - az) * dx) / l) * Math.sign(along); // positive: left
          // A road on whose left half it drives is preferred to one where it would be on the right.
          const score = d - e.width / 2 + (!e.oneway && side < -0.1 ? 3 : 0);
          if (!best || score < best.score) best = { edge: e, side, score };
        }
      }
    }
  }
  return { out, edge: best?.edge, side: best?.side };
}

// Junctions and road ends near a place. They are sorted into squares once, or the test would crawl.
const marks = new WeakMap();
function near(net, x, z) {
  let m = marks.get(net);
  if (!m || m.junctions !== net.junctions) {
    m = { junctions: net.junctions, cells: new Map() };
    marks.set(net, m);
    const put = (px, pz, reach, end) => {
      for (let i = Math.floor((px - reach) / 40); i <= Math.floor((px + reach) / 40); i++) {
        for (let j = Math.floor((pz - reach) / 40); j <= Math.floor((pz + reach) / 40); j++) {
          const k = i * 100003 + j;
          if (!m.cells.has(k)) m.cells.set(k, []);
          m.cells.get(k).push({ x: px, z: pz, reach, end });
        }
      }
    };
    for (const j of net.junctions) put(j.x, j.z, j.r + 3, false);
    for (const e of net.edges) for (const n of [e.a, e.b]) if (n.edges.length === 1) put(n.x, n.z, 9, true);
  }
  return m.cells.get(Math.floor(x / 40) * 100003 + Math.floor(z / 40)) ?? [];
}
const atJunction = (net, x, z) => near(net, x, z).some((p) => !p.end && Math.hypot(p.x - x, p.z - z) < p.reach);
// Where a road stops, cars turn around, sideways to it for a moment.
const atEnd = (net, x, z) => near(net, x, z).some((p) => p.end && Math.abs(p.x - x) < 9 && Math.abs(p.z - z) < 9);

function simulate(game, traffic, seconds, watch) {
  const r = {
    carSteps: 0, overlaps: 0, parkedOverlaps: 0, checked: 0, onRight: 0, off: 0, worstOff: 0, speed: 0, moving: 0, longest: 0, longestStuck: 0,
    goalError: 0, samples: 0, ms: [], popIn: 0, popOut: 0, examples: [], strays: [], wrong: [], pairs: new Map(),
  };
  const stopped = new Map();
  let before = new Map();
  const dt = 0.05, steps = Math.round(seconds / dt);
  for (let step = 0; step < steps; step++) {
    // The player slowly looks around, so that "behind the camera" changes.
    game.follow.yaw += 0.1 * dt;
    const t0 = performance.now();
    tick(game, traffic, dt);
    if (step) r.ms.push(performance.now() - t0);
    const cars = traffic.cars;
    const now = new Map();
    for (const c of cars) now.set(c.id, [c.x, c.z]);
    if (step > 1) {
      for (const [id, [x, z]] of now) if (!before.has(id) && traffic.seen(x, z) && Math.hypot(x - game.camera.position.x, z - game.camera.position.z) < 155) r.popIn++;
      for (const [id, [x, z]] of before) if (!now.has(id) && traffic.seen(x, z) && Math.hypot(x - game.camera.position.x, z - game.camera.position.z) < 155) r.popOut++;
    }
    before = now;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      r.carSteps++;
      r.speed += c.v;
      if (c.v > 0.5) r.moving++;
      const s = c.v < 0.3 ? (stopped.get(c.id) ?? 0) + dt : 0;
      stopped.set(c.id, s);
      r.longest = Math.max(r.longest, s);
      let hit = false;
      for (let k = 0; k < cars.length; k++) {
        if (k !== i && overlap(c, cars[k])) {
          hit = true;
          const pair = `${Math.min(c.id, cars[k].id)}-${Math.max(c.id, cars[k].id)}`;
          r.pairs.set(pair, (r.pairs.get(pair) ?? 0) + dt / 2);
          if (i < k && r.examples.length < 6 && r.pairs.get(pair) < dt) r.examples.push({ t: +(step * dt).toFixed(1), x: Math.round(c.x), z: Math.round(c.z), a: c.model, b: cars[k].model, va: +c.v.toFixed(1), vb: +cars[k].v.toFixed(1), junction: atJunction(traffic.net, c.x, c.z) });
          break;
        }
      }
      if (hit) r.overlaps++;
      if (step % 10 === 0) {
        const list = traffic.near(c.x, c.z, 4, c.y);
        if (list?.parked && overlap(c, list)) r.parkedOverlaps++;
      }
      if (step % 10 === 0 && !atJunction(traffic.net, c.x, c.z) && !atEnd(traffic.net, c.x, c.z)) {
        const under = roadUnder(traffic.net, c);
        r.checked++;
        r.worstOff = Math.max(r.worstOff, under.out);
        if (under.out > 1) {
          r.off++;
          if (r.strays.length < 6) r.strays.push({ t: step * dt, id: c.id, x: Math.round(c.x), z: Math.round(c.z), out: +under.out.toFixed(1), v: +c.v.toFixed(1) });
        }
        if (under.edge && !under.edge.oneway && under.side < -0.1) {
          r.onRight++;
          if (r.wrong.length < 6) r.wrong.push({ t: step * dt, id: c.id, m: c.model, x: Math.round(c.x), z: Math.round(c.z), side: +under.side.toFixed(1), w: under.edge.width, park: under.edge.park, v: +c.v.toFixed(1) });
        }
      }
    }
    if (step % 20 === 0 && step > 100) {
      r.samples++;
      r.goalError += Math.abs(cars.length - traffic.goal()) / Math.max(1, traffic.goal());
    }
    watch?.(step);
  }
  r.ms.sort((a, b) => a - b);
  // Once more without any measuring in between: the garbage of the checks above would count too.
  const from = performance.now();
  for (let i = 0; i < 1000; i++) {
    game.follow.yaw += 0.1 * dt;
    tick(game, traffic, dt);
  }
  r.clean = (performance.now() - from) / 1000;
  return {
    ...r,
    overlapShare: r.overlaps / r.carSteps,
    speed: r.speed / r.carSteps,
    movingShare: r.moving / r.carSteps,
    goalError: r.goalError / r.samples,
    mean: r.ms.reduce((a, b) => a + b, 0) / r.ms.length,
    p99: r.ms[Math.floor(r.ms.length * 0.99)],
    worstPairs: [...r.pairs].sort((a, b) => b[1] - a[1]).slice(0, 3),
  };
}

function report(name, traffic, r) {
  console.log(`\n${name}: ${traffic.cars.length}/${traffic.goal()} cars, ${traffic.net.junctions.length} junctions (${traffic.net.junctions.filter((j) => j.signal).length} with lights), ${[...traffic.byTile.values()].reduce((s, l) => s + l.length, 0)} parked`);
  console.log(`  overlapping ${(r.overlapShare * 100).toFixed(3)} % of car-seconds, touching parked ${r.parkedOverlaps}, on the right half ${r.onRight}/${r.checked}, off the road ${r.off}/${r.checked} (worst ${r.worstOff.toFixed(1)} m)`);
  console.log(`  average speed ${(r.speed * 3.6).toFixed(1)} km/h, moving ${(r.movingShare * 100).toFixed(0)} %, longest stop ${r.longest.toFixed(0)} s, count off goal ${(r.goalError * 100).toFixed(1)} %`);
  console.log(`  seen appearing ${r.popIn}, vanishing ${r.popOut}; update ${r.clean.toFixed(3)} ms a step alone (while checking: mean ${r.mean.toFixed(3)} ms, 99 % ${r.p99.toFixed(3)} ms)`);
  if (r.strays.length) console.log('  off the road, first ones:', r.strays.map((e) => JSON.stringify(e)).join(' '));
  if (r.wrong.length) console.log('  on the right half, first ones:', r.wrong.map((e) => JSON.stringify(e)).join(' '));
  if (r.examples.length) console.log('  overlaps, first ones:', r.examples.map((e) => JSON.stringify(e)).join(' '), 'longest pairs', JSON.stringify(r.worstPairs));
}

async function judge(r, traffic) {
  assert.ok(r.overlapShare <= 0.002, `overlap ${r.overlapShare}`);
  assert.ok(r.onRight <= r.checked * 0.002, `${r.onRight} of ${r.checked} on the right half`);
  assert.ok(r.off <= r.checked * 0.002, `${r.off} of ${r.checked} off the road`);
  assert.ok(r.speed * 3.6 > 12 && r.speed * 3.6 < 60, `speed ${r.speed * 3.6}`);
  assert.ok(r.longest <= 60, `stood ${r.longest} s`);
  assert.ok(r.goalError < 0.1, `count ${r.goalError}`);
  assert.ok(r.popIn === 0 && r.popOut === 0, `seen appearing ${r.popIn}, vanishing ${r.popOut}`);
  assert.ok(r.clean < 0.8 * (await slowness()), `update ${r.clean} ms`);
  assert.ok(traffic.cars.length > 0);
}

// ---------- pictures ----------

const folder = process.env.TRAFFIC_PICTURES;
const createCanvas = folder ? (await import('@napi-rs/canvas')).createCanvas : null;

function picture(traffic, game, file, cx, cz, span, size = 1400) {
  if (!folder) return;
  const canvas = createCanvas(size, size);
  const g = canvas.getContext('2d');
  const k = size / span;
  g.fillStyle = '#6d7a58';
  g.fillRect(0, 0, size, size);
  g.setTransform(k, 0, 0, k, size / 2 - cx * k, size / 2 - cz * k);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const pass of [0, 1]) {
    for (const e of traffic.net.edges) {
      g.beginPath();
      for (let i = 0; i < e.n; i++) g[i ? 'lineTo' : 'moveTo'](e.pts[i * 3], e.pts[i * 3 + 1]);
      g.strokeStyle = pass ? (e.oneway ? '#cfc9b0' : '#e8d37a') : '#4a4a4c';
      g.lineWidth = pass ? 0.18 : e.width;
      if (pass) g.setLineDash([3, 3]);
      g.stroke();
      g.setLineDash([]);
    }
  }
  if (span < 500) {
    for (const j of traffic.net.junctions) {
      g.beginPath();
      g.arc(j.x, j.z, j.r, 0, 7);
      g.strokeStyle = j.signal ? '#ff5040' : '#ffffff55';
      g.lineWidth = 0.3;
      g.stroke();
    }
  }
  const car = (c, color) => {
    g.save();
    g.translate(c.x, c.z);
    g.rotate(c.turn);
    // Seen from far up the cars are drawn bigger, or they would be specks.
    if (span > 500) g.scale(2.2, 2.2);
    g.fillStyle = color;
    g.fillRect(-c.length / 2, -c.width / 2, c.length, c.width);
    g.fillStyle = '#111';
    g.fillRect(c.length / 2 - 0.9, -c.width / 2 + 0.2, 0.6, c.width - 0.4);
    if (c.signal) {
      g.fillStyle = '#ffa000';
      g.fillRect(c.length / 2 - 0.4, c.signal * c.width * 0.5 - 0.3, 0.7, 0.6);
    }
    g.restore();
  };
  traffic.each(cx, cz, span, (c) => c.parked && car(c, '#9fb4c8'));
  for (const c of traffic.cars) car(c, c.v < 0.3 ? '#ff6a5a' : '#fff4d0');
  g.fillStyle = '#20d0ff';
  g.beginPath();
  g.arc(game.player.x, game.player.z, Math.max(0.5, span / 300), 0, 7);
  g.fill();
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(`${folder}/${file}.jpg`, canvas.toBuffer('image/jpeg', 92));
}

// A good place to look closer: the junction with most cars around it.
function busiest(traffic) {
  let best = traffic.net.junctions[0], most = -1;
  for (const j of traffic.net.junctions) {
    let n = traffic.cars.filter((c) => Math.hypot(c.x - j.x, c.z - j.z) < 50).length;
    if (j.signal) n += 0.5;
    if (n > most) [most, best] = [n, j];
  }
  return best;
}

// ---------- the tests ----------

test('how many cars by the hour', () => {
  assert.ok(Math.abs(density(3) - 0.15) < 1e-9);
  assert.equal(density(8), 1);
  assert.equal(density(18), 1);
  assert.ok(density(13) < density(8) && density(13) > 0.6);
});

for (const [name, x, z] of [['city centre', -1000, 1000], ['Petronas area', 100, 300], ['suburb', -8500, 6500]]) {
  test(`traffic, ${name}`, async () => {
    const game = fakeGame(x, z);
    const traffic = new Traffic(game, { shapes });
    const r = simulate(game, traffic, SECONDS, (step) => {
      if (step === 2400) {
        const j = busiest(traffic);
        const slug = name.split(' ')[0].toLowerCase();
        picture(traffic, game, `${slug}-wide`, x, z, 900);
        picture(traffic, game, `${slug}-junction`, j.x, j.z, 130);
        // And the street with most parked cars near the player.
        const parked = [...traffic.byTile.values()].flat();
        const crowded = (p) => parked.filter((q) => Math.abs(q.x - p.x) < 40 && Math.abs(q.z - p.z) < 40).length;
        const near = parked.filter((q) => Math.hypot(q.x - x, q.z - z) < 380).filter((q, i) => i % 4 === 0);
        const street = near.sort((a, b) => crowded(b) - crowded(a))[0];
        if (street) picture(traffic, game, `${slug}-street`, street.x, street.z, 110);
      }
    });
    report(name, traffic, r);
    await judge(r, traffic);
  });
}

test('night is quiet', () => {
  const game = fakeGame(-1000, 1000, { hours: 2 });
  const traffic = new Traffic(game, { shapes });
  for (let i = 0; i < 1200; i++) tick(game, traffic);
  assert.ok(traffic.cars.length >= 6 && traffic.cars.length <= 9, `${traffic.cars.length} cars at night`);
});

test('the same parked cars when you come back, and people are kept out of cars', () => {
  const game = fakeGame(-8500, 6500);
  const traffic = new Traffic(game, { shapes });
  tick(game, traffic);
  const list = () => [...traffic.byTile.values()].flat().map((c) => `${c.key} ${c.model} ${c.color}`).sort();
  const first = list();
  assert.ok(first.length > 40, `${first.length} parked`);
  const tiles = game.world.nearTiles();
  game.world.tiles.clear();
  game.player.x += 3000;
  for (let i = 0; i < 20; i++) tick(game, traffic);
  assert.equal(list().length, 0);
  assert.equal(traffic.cars.length, 0);
  for (const t of tiles) game.world.tiles.set(t.key, t);
  game.player.x -= 3000;
  for (let i = 0; i < 20; i++) tick(game, traffic);
  assert.deepEqual(list(), first);

  const car = [...traffic.byTile.values()][0][0];
  const p = traffic.push(car.x + 0.1, car.z + 0.1, 0.32, car.y);
  assert.ok(p.hit);
  const u = (p.x - car.x) * car.c + (p.z - car.z) * car.sn, v = (p.z - car.z) * car.c - (p.x - car.x) * car.sn;
  assert.ok(Math.abs(u) >= car.length / 2 + 0.31 || Math.abs(v) >= car.width / 2 + 0.31, 'pushed clear of the car');
  assert.equal(traffic.near(car.x, car.z, 1, car.y), car);
});

test('cars stop for a person on the road, and honk', () => {
  const game = fakeGame(-1000, 1000, { cars: 34 });
  const traffic = new Traffic(game, { shapes });
  for (let i = 0; i < 600; i++) tick(game, traffic);
  let tried = 0, hit = 0, stoppedShort = 0;
  for (let round = 0; round < 200 && tried < 8; round++) {
    const car = traffic.cars[round % traffic.cars.length];
    if (!car || car.v < 5 || car.ps[car.n - 1] - car.s < 60) {
      for (let i = 0; i < 20; i++) tick(game, traffic);
      continue;
    }
    const p = {};
    traffic.at(car, car.s + 32, p);
    traffic.last = null;
    Object.assign(game.player, { x: p.x, y: p.y, z: p.z });
    Object.assign(game.camera.position, { x: p.x, y: p.y + 3, z: p.z });
    tried++;
    let gap = Infinity;
    for (let i = 0; i < 160 && car.alive; i++) {
      tick(game, traffic);
      const u = (p.x - car.x) * car.c + (p.z - car.z) * car.sn - car.length / 2, v = Math.abs((p.z - car.z) * car.c - (p.x - car.x) * car.sn);
      if (v < car.width / 2 + 0.3 && u > -car.length) gap = Math.min(gap, u);
    }
    if (gap < 0.3) hit++;
    else stoppedShort++;
    traffic.last = null;
    game.player.x += 400;
    for (let i = 0; i < 100; i++) tick(game, traffic);
  }
  console.log(`\nperson on the road: ${stoppedShort}/${tried} cars stayed clear, ${hit} came within 0.3 m, ${game.honks} honks`);
  assert.equal(hit, 0);
  assert.ok(game.honks >= 1);
});

// ---------- driving ----------

const flat = { at: () => 0 };

function driver(model = 'hatch') {
  const game = fakeGame(0, 0, { ground: flat, tiles: [] });
  game.mode = new Drive(game, { x: 0, y: 0, z: 0, turn: 0, model, color: 0xffffff });
  return game;
}
const run = (game, seconds, held = [], dt = 1 / 30) => {
  game.input.held = new Set(held);
  for (let t = 0; t < seconds - 1e-9; t += dt) tick(game, null, dt);
};

test('driving: accelerate, top speed, brake, reverse', () => {
  const game = driver();
  const car = game.mode;
  run(game, 5, ['up']);
  console.log(`\ndriving: ${(car.speed * 3.6).toFixed(0)} km/h after 5 s`);
  assert.ok(car.speed > 15 && car.speed < 23);
  run(game, 60, ['up']);
  console.log(`  top speed ${(car.speed * 3.6).toFixed(0)} km/h`);
  assert.ok(car.speed * 3.6 > 135 && car.speed * 3.6 <= 150.1);
  const from = car.x;
  let t = 0;
  game.input.held = new Set(['down']);
  while (car.speed > 0.4 && t < 10) tick(game, null, 1 / 30), (t += 1 / 30);
  console.log(`  braking from top speed: ${t.toFixed(1)} s, ${(car.x - from).toFixed(0)} m`);
  assert.ok(t < 6 && car.x - from < 110);
  run(game, 4, ['down']);
  assert.ok(car.speed < -5 && car.speed >= -7.01, `reverse ${car.speed}`);
  run(game, 3, []);
  run(game, 6, []);
  assert.ok(Math.abs(car.z) < 0.01, 'straight all the way');
  assert.equal(game.player.x, car.x);
  assert.equal(game.player.sit, 1);
  assert.equal(game.player.visible, false);
});

test('driving: steering, grip and hand brake', () => {
  const game = driver('sedan');
  const car = game.mode;
  run(game, 2, ['up']);
  run(game, 1, ['up', 'right']);
  assert.ok(car.turn > 0.3, `right turns right, ${car.turn}`);
  assert.ok(car.bank < -0.01, 'body leans out of the bend');
  run(game, 8, ['up']);
  const v = car.speed, a = car.turn;
  run(game, 0.5, ['right']);
  const side = (car.speed * (car.turn - a)) / 0.5;
  console.log(`\nsteering: ${(v * 3.6).toFixed(0)} km/h, sideways pull ${side.toFixed(1)} m/s2`);
  assert.ok(side > 3 && side < 9.5);
  const before = car.speed;
  run(game, 1, ['jump', 'left']);
  assert.ok(car.speed < before - 4, 'hand brake slows');
});

test('driving: a wall stops the car', () => {
  const game = driver();
  const car = game.mode;
  // A wall across the road 60 m ahead, and one slanted further on.
  game.world.solids.add(60, 0, 40, [60, -20, 60, 20, 0, 3]);
  let worst = -Infinity;
  game.input.held = new Set(['up']);
  for (let i = 0; i < 300; i++) {
    tick(game, null, 1 / 30);
    worst = Math.max(worst, car.x + car.length / 2);
  }
  console.log(`\nwall at 60 m: nose got to ${worst.toFixed(2)} m, speed after ${car.speed.toFixed(1)} m/s`);
  assert.ok(worst < 60.3, `went into the wall: ${worst}`);
  assert.ok(Math.abs(car.speed) < 3);
  // At an angle it slides along and does not get through.
  run(game, 3, ['down']);
  car.x = 30;
  car.z = 0;
  car.turn = 0.7;
  car.vx = car.vz = car.speed = 0;
  game.input.held = new Set(['up']);
  for (let i = 0; i < 100; i++) {
    tick(game, null, 1 / 30);
    assert.ok(car.x < 60 || Math.abs(car.z) > 20, 'through the wall');
  }
});

test('driving: getting out, only when slow, at the driver side', () => {
  const game = driver();
  const car = game.mode;
  run(game, 3, ['up']);
  assert.ok(!game.hints.some((h) => h.text === 'Get out'), 'not at speed');
  run(game, 3, ['jump']);
  run(game, 0.1, []);
  assert.ok(Math.abs(car.speed) < 1.39);
  assert.ok(game.hints.some((h) => h.key === 'car' && h.text === 'Get out'));
  const { x, z, turn } = car;
  game.input.pressed.add('car');
  tick(game, null);
  assert.equal(game.mode, null);
  assert.equal(game.player.visible, true);
  assert.equal(game.player.sit, 0);
  const right = (game.player.z - z) * Math.cos(turn) - (game.player.x - x) * Math.sin(turn);
  assert.ok(right > 1, `driver side is the right one, ${right}`);

  // With a wall on that side, the other door.
  const other = driver();
  other.world.solids.add(0, 1.3, 6, [-5, 1.3, 5, 1.3, 0, 3]);
  other.mode.z = 0.2;
  other.mode.leave();
  assert.ok(other.player.z < 0, `other side, ${other.player.z}`);
});

test('driving in the city: take a car, bump into others, stay out of buildings, get out, get in again', () => {
  const game = fakeGame(-1000, 1000, { cars: 34 });
  const traffic = (game.traffic = new Traffic(game, { shapes }));
  for (let i = 0; i < 200; i++) tick(game, traffic);
  const parked = [...traffic.byTile.values()].flat()[0];
  const side = { x: parked.x + parked.sn * 1.6, z: parked.z - parked.c * 1.6 };
  Object.assign(game.player, { x: side.x, y: parked.y, z: side.z });
  tick(game, traffic);
  assert.ok(game.hints.some((h) => h.key === 'car' && h.text === 'Drive'), 'offered to drive');
  game.input.pressed.add('car');
  tick(game, traffic);
  assert.ok(game.mode?.isCar, 'driving');
  assert.equal(traffic.driven, game.mode);
  const car = game.mode;
  assert.ok(![...traffic.byTile.values()].flat().some((c) => c.key === parked.key && traffic.near(c.x, c.z, 0.1) === c));

  // Drive about wildly for two minutes; never inside a wall or another car for long.
  let inside = 0, far = 0, steps = 0, last = { x: car.x, z: car.z }, roads = new Set();
  const plan = [['up'], ['up', 'left'], ['up'], ['up', 'right'], ['down'], ['up', 'right'], ['up'], ['up', 'left', 'jump']];
  for (let i = 0; i < 2400; i++) {
    game.input.held = new Set(plan[Math.floor(i / 45) % plan.length]);
    tick(game, traffic);
    steps++;
    const p = game.world.solids.push(car.x, car.z, car.width / 2 - 0.25, car.y + 0.5, car.y + 1.2);
    if (p.hit) inside++;
    far += Math.hypot(car.x - last.x, car.z - last.z);
    last = { x: car.x, z: car.z };
    if (car.road) roads.add(car.road);
    assert.ok(Number.isFinite(car.x + car.y + car.z + car.turn + car.speed));
  }
  console.log(`\ndriven ${far.toFixed(0)} m, in a wall ${inside}/${steps} steps, roads: ${[...roads].slice(0, 5).join(', ')}`);
  assert.ok(inside < steps * 0.01);
  game.input.held = new Set();
  for (let i = 0; i < 100; i++) {
    game.input.held = new Set(car.speed > 0.6 ? ['down'] : car.speed < -0.6 ? ['up'] : []);
    tick(game, traffic);
  }
  game.input.held = new Set();
  game.input.pressed.add('use');
  tick(game, traffic);
  assert.equal(game.mode, null, 'got out');
  assert.equal(traffic.left.length, 1);
  assert.equal(traffic.driven, null);
  tick(game, traffic);
  assert.ok(game.hints.some((h) => h.text === 'Drive'), 'can get in again');
  game.input.pressed.add('car');
  tick(game, traffic);
  assert.ok(game.mode?.isCar);
  assert.equal(traffic.left.length, 0);
});

test('driving: a moving car stops for you to get in', () => {
  const game = fakeGame(-1000, 1000, { cars: 34 });
  const traffic = new Traffic(game, { shapes });
  for (let i = 0; i < 600; i++) tick(game, traffic);
  const car = traffic.cars.find((c) => c.v > 7);
  traffic.last = null;
  Object.assign(game.player, { x: car.x + car.sn * 2.5, y: car.y, z: car.z - car.c * 2.5 });
  tick(game, traffic);
  const hint = game.hints.find((h) => h.key === 'car');
  assert.ok(hint, 'offered');
  hint.run();
  for (let i = 0; i < 40 && !game.mode; i++) tick(game, traffic);
  assert.ok(game.mode?.isCar, 'got in');
  const away = Math.hypot(game.mode.x - game.player.x, game.mode.z - game.player.z);
  assert.ok(away < 0.1, 'sitting in it');
  assert.ok(!traffic.cars.includes(car));
});
