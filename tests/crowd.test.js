// People in the streets, on platforms and in trains, checked on real map tiles and the real
// timetable with a stand-in for the game.
// Run: node --test tests/crowd.test.js
// Set CROWD_PICTURES=<folder> to also draw plans there, CROWD_SECONDS to run longer or shorter.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { fileOf, takeTile } from '../shared/pack.js';
import { TILE } from '../shared/geo.js';
import { COVERED, ROAD } from '../shared/kinds.js';
import { FLOOR, stationLayout, toWorld } from '../shared/station.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Passersby, busyness, carPlan } from '../src/life/crowd.js';
import { peopleMaterials } from '../src/life/people.js';
import { familyOf } from '../src/transit/cars.js';
import { Network, doorsOf } from '../src/transit/network.js';
import { Trains } from '../src/transit/trains.js';
import { buildBuildings } from '../src/world/buildings.js';
import { buildRoads } from '../src/world/roads.js';
import { Solids } from '../src/world/solids.js';
import { decode } from '../src/world/tile.js';
import { indexWalls } from '../src/world/walls.js';
import { slowness } from './slowness.js';

const SECONDS = Number(process.env.CROWD_SECONDS ?? 300);
const PICTURES = process.env.CROWD_PICTURES;
const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), files = new Set(grid.files);
const packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
for (const line of network.lines) {
  line.family = familyOf(line.id);
}

const loaded = new Map();
function tile(tx, tz) {
  const key = `${tx}_${tz}`;
  if (!loaded.has(key)) {
    const t = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz))), tx, tz);
    const walls = [];
    buildBuildings(t, terrain, 2, walls);
    const roads = buildRoads(t, terrain, 2, walls);
    loaded.set(key, { key, tx, tz, ox: t.ox, oz: t.oz, detail: 2, graph: roads.graph, walks: roads.walks, lifts: roads.lifts, tops: roads.tops, lamps: roads.lamps, places: Float32Array.from(t.places), walls: indexWalls(walls), raw: t });
  }
  return loaded.get(key);
}

// The timetable, without anything to draw.
function fakeTrains() {
  return {
    frame: 0,
    now: {},
    car: Trains.prototype.car,
    standing: Trains.prototype.standing,
    update() {
      this.frame++;
      for (const line of network.lines) {
        for (let k = 0; k < line.count; k++) {
          const t = network.train(line, k, this.now);
          if (!t.stop) continue;
          const q = (t.stop.train ??= {});
          Object.assign(q, { k, doors: t.doors, left: t.left, frame: this.frame });
        }
      }
    },
  };
}

function fakeGame(x, z, { people = 90, hours = 12.5, walks = true, tiles = true, y = null } = {}) {
  const world = {
    terrain,
    underground: false,
    surface: new THREE.Group(),
    tiles: new Map(),
    nearTiles() {
      return [...this.tiles.values()];
    },
  };
  if (tiles) {
    for (let tx = Math.floor((x - 260) / TILE); tx <= Math.floor((x + 260) / TILE); tx++) {
      for (let tz = Math.floor((z - 260) / TILE); tz <= Math.floor((z + 260) / TILE); tz++) {
        const t = tile(tx, tz);
        world.tiles.set(t.key, walks ? t : { ...t, walks: undefined });
      }
    }
  }
  world.solids = new Solids(world);
  const at = y ?? terrain.at(x, z);
  return {
    scene: new THREE.Group(),
    world,
    network,
    trains: fakeTrains(),
    stations: { list: [] },
    travel: { ride: null, room: null },
    peopleMaterials: peopleMaterials(),
    quality: { people, shadows: false },
    hours,
    mode: null,
    camera: { position: { x, y: at + 3, z } },
    follow: { yaw: 0 },
    player: { x, y: at, z },
  };
}

// ---------- measuring ----------

// Every road for cars of the loaded tiles, straight from the map, to check against.
function roadsOf(game) {
  const cells = new Map(), ends = [];
  for (const t of game.world.tiles.values()) {
    for (const e of t.raw.roads) {
      if (e.cls > ROAD.service || e.flags & COVERED) continue;
      for (let i = 1; i < e.n; i++) {
        const s = [t.ox + e.pts[i * 2 - 2], t.oz + e.pts[i * 2 - 1], t.ox + e.pts[i * 2], t.oz + e.pts[i * 2 + 1], e.width / 2, e.lift ? e.lift[i] : 0];
        if (s[5] > 1) continue;
        for (let a = Math.floor((Math.min(s[0], s[2]) - 12) / 24); a <= Math.floor((Math.max(s[0], s[2]) + 12) / 24); a++) {
          for (let b = Math.floor((Math.min(s[1], s[3]) - 12) / 24); b <= Math.floor((Math.max(s[1], s[3]) + 12) / 24); b++) {
            const key = `${a},${b}`;
            if (!cells.has(key)) cells.set(key, []);
            cells.get(key).push(s);
          }
        }
      }
    }
  }
  for (const t of game.world.tiles.values()) {
    for (const e of t.raw.roads) {
      if (e.cls > ROAD.service || e.flags & COVERED) continue;
      for (const i of [0, e.n - 1]) ends.push([t.ox + e.pts[i * 2], t.oz + e.pts[i * 2 + 1]]);
    }
  }
  return { cells, ends };
}

// How deep a point is on a road surface (metres from the edge, positive = on it), and that road.
function depth(roads, x, z) {
  let best = -9, seg = null;
  for (const s of roads.cells.get(`${Math.floor(x / 24)},${Math.floor(z / 24)}`) ?? []) {
    const dx = s[2] - s[0], dz = s[3] - s[1];
    const t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1)));
    const d = s[4] - Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t);
    if (d > best) [best, seg] = [d, s];
  }
  return { d: best, seg };
}

const quantile = (list, q) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * q)] ?? 0;

// Keeps track of how long two people stay too close to each other.
function overlaps(limit = 0.35) {
  const since = new Map();
  const done = { longest: 0, long: 0, samples: 0 };
  return {
    done,
    step(people, dt) {
      const now = new Set();
      for (let i = 0; i < people.length; i++) {
        for (let j = i + 1; j < people.length; j++) {
          const a = people[i], b = people[j];
          if (Math.abs(a.x - b.x) > limit || Math.abs(a.z - b.z) > limit || Math.abs(a.y - b.y) > 0.6 || Math.hypot(a.x - b.x, a.z - b.z) >= limit) continue;
          const key = `${a.id}-${b.id}`;
          now.add(key);
          since.set(key, (since.get(key) ?? 0) + dt);
          done.samples++;
          if (since.get(key) > done.longest) [done.longest, done.where] = [since.get(key), [a.note, b.note]];
        }
      }
      for (const [key, t] of since) {
        if (now.has(key)) continue;
        if (t > 3) done.long++;
        since.delete(key);
      }
    },
  };
}

async function canvas(w, h) {
  const { createCanvas } = await import('@napi-rs/canvas');
  const c = createCanvas(w, h);
  return [c, c.getContext('2d')];
}

function save(c, name) {
  fs.mkdirSync(PICTURES, { recursive: true });
  fs.writeFileSync(`${PICTURES}/${name}.jpg`, c.toBuffer('image/jpeg', 88));
}

const KINDS = ['#d8432f', '#8b3fc4', '#1f9a5c', '#e08a12', '#0a74c9', '#111111'];

async function streetPicture(game, crowd, name, half = 70) {
  const size = 1400, k = size / (half * 2);
  const [c, g] = await canvas(size, size);
  const { x, z } = game.player;
  const X = (v) => (v - x + half) * k, Z = (v) => (v - z + half) * k;
  g.fillStyle = '#d9d5ca';
  g.fillRect(0, 0, size, size);
  g.lineCap = 'round';
  for (const t of game.world.tiles.values()) {
    for (const [cls, wide] of [[ROAD.service, false], [ROAD.steps, true]]) {
      for (const e of t.raw.roads) {
        if (wide ? e.cls <= ROAD.service || e.cls > cls : e.cls > cls) continue;
        g.strokeStyle = wide ? '#c2b596' : '#8b8d90';
        g.lineWidth = e.width * k;
        g.beginPath();
        for (let i = 0; i < e.n; i++) g[i ? 'lineTo' : 'moveTo'](X(t.ox + e.pts[i * 2]), Z(t.oz + e.pts[i * 2 + 1]));
        g.stroke();
      }
    }
    g.strokeStyle = '#4c4038';
    g.lineWidth = 1.5;
    const s = t.walls.segs;
    for (let i = 0; i < s.length; i += 6) {
      g.beginPath();
      g.moveTo(X(t.ox + s[i]), Z(t.oz + s[i + 1]));
      g.lineTo(X(t.ox + s[i + 2]), Z(t.oz + s[i + 3]));
      g.stroke();
    }
  }
  const street = crowd.street;
  g.strokeStyle = '#4a90c8';
  g.lineWidth = 1;
  for (const line of street.walks.lines) {
    g.beginPath();
    for (let i = 0; i < line.n; i++) g[i ? 'lineTo' : 'moveTo'](X(line.pts[i * 4]), Z(line.pts[i * 4 + 1]));
    g.stroke();
  }
  for (const p of street.parties) {
    if (!p.on) continue;
    for (let n = 0; n < p.n; n++) {
      const m = street.member(p, n);
      const kind = p.h[n] >> 12;
      g.fillStyle = KINDS[kind];
      g.beginPath();
      g.arc(X(m.x), Z(m.z), 0.28 * k, 0, 7);
      g.fill();
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(X(m.x), Z(m.z));
      g.lineTo(X(m.x + Math.cos(m.turn) * 0.55), Z(m.z + Math.sin(m.turn) * 0.55));
      g.stroke();
    }
  }
  g.fillStyle = '#ffdd00';
  g.beginPath();
  g.arc(X(x), Z(z), 0.6 * k, 0, 7);
  g.fill();
  save(c, name);
}

// ---------- streets ----------

const PLACES = [
  { name: 'bukit bintang', x: -60, z: 1270, busy: true },
  { name: 'merdeka square', x: -1990, z: 1080, busy: true },
  { name: 'klcc park', x: 180, z: 260 },
  { name: 'suburb', x: -8500, z: 6500 },
];

function streetRun(place, { seconds = SECONDS, hours = 12.6, walk = true } = {}) {
  const game = fakeGame(place.x, place.z, { hours });
  const crowd = new Passersby(game);
  const roads = roadsOf(game);
  const dt = 0.05;
  const times = [], counts = [], goals = [], speeds = [];
  const stats = { people: 0, onRoad: 0, offCrossing: 0, inWall: 0, standing: 0, standSamples: 0, floating: 0 };
  const close = overlaps();
  const before = new Map();
  let ids = 0;
  const idOf = new WeakMap();
  for (let step = 0; step < seconds / dt; step++) {
    // The player strolls a small loop and looks where they go.
    if (walk) {
      const t = step * dt;
      game.follow.yaw = Math.sin(t / 25) * 2.5;
      game.player.x = place.x + Math.sin(t / 40) * 30;
      game.player.z = place.z + Math.cos(t / 40) * 30 - 30;
      game.player.y = terrain.at(game.player.x, game.player.z);
      Object.assign(game.camera.position, { x: game.player.x + Math.sin(game.follow.yaw) * 4, z: game.player.z + Math.cos(game.follow.yaw) * 4, y: game.player.y + 3 });
    }
    const t0 = performance.now();
    crowd.update(dt);
    const took = performance.now() - t0;
    if (step * dt < 10) continue;
    times.push(took);
    if (step % 4) continue;
    const street = crowd.street;
    counts.push(street.count);
    goals.push(street.goal);
    const people = [];
    for (const p of street.parties) {
      if (!p.on) continue;
      if (!idOf.has(p)) idOf.set(p, ids++ * 4);
      for (let k = 0; k < p.n; k++) {
        const m = street.member(p, k);
        people.push({ id: p.h[k], x: m.x, y: p.y, z: m.z, note: `mode ${p.mode} n ${p.n} ghost ${p.ghost.toFixed(1)}` });
        stats.people++;
        const on = depth(roads, m.x, m.z);
        if (on.d > 0.05) {
          stats.onRoad++;
          // Whoever crosses a road looks out for cars first. Nobody else should be on one.
          const crossing = p.mode === 3 && p.road;
          if (!crossing && !roads.ends.some(([x, z]) => Math.abs(x - m.x) < 24 && Math.abs(z - m.z) < 24 && Math.hypot(x - m.x, z - m.z) < 24)) stats.offCrossing++;
        }
        if (game.world.solids.push(m.x, m.z, 0.12, p.y + 0.3, p.y + 1.6).hit) stats.inWall++;
        const floor = game.world.solids.floor(m.x, m.z, p.y + 0.2, 0.3);
        if (p.y - floor > 0.3 || floor - p.y > 0.2) stats.floating++;
      }
      stats.standSamples++;
      if (p.mode === 1) stats.standing++;
      // Speed of those who walk, over one second.
      const was = before.get(p);
      if (step % 20 === 0) {
        if (was && was.mode === 0 && p.mode === 0 && was.h === p.h[0] && p.held === 0) speeds.push(Math.hypot(p.x - was.x, p.z - was.z));
        before.set(p, { x: p.x, z: p.z, mode: p.mode, h: p.h[0] });
      }
    }
    close.step(people, dt * 4);
  }
  return { game, crowd, times, counts, goals, speeds, stats, close: close.done };
}

for (const place of PLACES) {
  test(`streets: ${place.name}`, async (t) => {
    const r = streetRun(place);
    const { stats } = r;
    const mean = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);
    const count = mean(r.counts), goal = mean(r.goals);
    t.diagnostic(`lines ${r.crowd.street.walks.lines.length}, people ${count.toFixed(0)} of goal ${goal.toFixed(0)}, standing ${((100 * stats.standing) / (stats.standSamples || 1)).toFixed(0)} %`);
    t.diagnostic(`speed p10 ${quantile(r.speeds, 0.1).toFixed(2)}, middle ${quantile(r.speeds, 0.5).toFixed(2)}, p90 ${quantile(r.speeds, 0.9).toFixed(2)} m/s`);
    t.diagnostic(`on a road ${((100 * stats.onRoad) / (stats.people || 1)).toFixed(2)} % of the time, away from the end of a road piece ${((100 * stats.offCrossing) / (stats.people || 1)).toFixed(3)} %, in a wall ${((100 * stats.inWall) / (stats.people || 1)).toFixed(3)} %, floating ${((100 * stats.floating) / (stats.people || 1)).toFixed(3)} %`);
    t.diagnostic(`closer than 0.35 m: longest ${r.close.longest.toFixed(1)} s, ${r.close.long} times over 3 s ${r.close.where?.join(' | ') ?? ''}`);
    t.diagnostic(`update: middle ${quantile(r.times, 0.5).toFixed(2)} ms, p95 ${quantile(r.times, 0.95).toFixed(2)} ms, p99 ${quantile(r.times, 0.99).toFixed(2)} ms`);
    if (PICTURES) await streetPicture(r.game, r.crowd, `street-${place.name.replace(' ', '-')}`);
    assert.ok(count >= goal * 0.8 && count <= goal + 8, 'count near the goal');
    if (place.busy) assert.ok(goal > 40, 'a busy place has many people');
    assert.ok(stats.offCrossing <= stats.people * 0.003, 'nobody on the road except at crossings');
    assert.ok(stats.inWall <= stats.people * 0.003, 'nobody inside walls');
    if (r.speeds.length > 50) assert.ok(quantile(r.speeds, 0.5) > 0.95 && quantile(r.speeds, 0.5) < 1.5 && quantile(r.speeds, 0.98) < 1.9, 'walking speeds');
    assert.ok(r.close.longest < 4, 'no two people inside each other for long');
    assert.ok(quantile(r.times, 0.5) < 0.8 * (await slowness()), 'cheap');
  });
}

test('streets: fewer at night, and nobody appears in front of the camera', (t) => {
  let now = 0; // a clock of its own, as in "only people who are somewhere are drawn": walks.work() reads it
  t.mock.method(performance, 'now', () => (now += 0.01));
  const day = streetRun(PLACES[0], { seconds: 30, walk: false });
  const night = streetRun(PLACES[0], { seconds: 30, hours: 3, walk: false });
  assert.ok(night.crowd.street.count < day.crowd.street.count * 0.3, `night ${night.crowd.street.count}, day ${day.crowd.street.count}`);
  // Watch who is new.
  const { crowd, game } = day;
  const street = crowd.street;
  const had = new Set(street.parties.filter((p) => p.on));
  let seen = 0, born = 0;
  for (let step = 0; step < 2400; step++) {
    game.follow.yaw = Math.sin(step / 300) * 3;
    crowd.update(0.05);
    for (const p of street.parties) {
      if (!p.on) had.delete(p);
      else if (!had.has(p)) {
        had.add(p);
        born++;
        const dx = p.x - game.camera.position.x, dz = p.z - game.camera.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 60 && (dx * -Math.sin(game.follow.yaw) + dz * -Math.cos(game.follow.yaw)) / d > 0.3) seen++;
      }
    }
  }
  assert.equal(seen, 0, `${seen} of ${born} appeared in view`);
});

// ---------- stations ----------

// The parts of a built station that the people need, made the way transit/stations.js does it.
function fakeStation(st) {
  const L = stationLayout(st);
  const s = { st, L, id: st.id, name: st.name, x: st.x, z: st.z, kind: st.kind, inner: {}, away: -1 };
  s.edges = L.platforms.flatMap((p, i) => [-1, 1].map((side, k) => ({ p, platform: i, side, track: p.edges[k] })))
    .filter((e) => e.track >= 0)
    .map((e) => ({ ...e, y: st.stacked ? st.ys[e.platform] : st.y, stops: network.lines.flatMap((l) => l.stops.flat()).filter((q) => q.station === st && q.track === e.track) }));
  for (const e of s.edges) {
    e.doors = e.stops.length ? doorsOf(e.stops[0].line) : [];
    for (const q of e.stops) q.edge = e;
  }
  if (st.kind === 'under') {
    s.lifts = [];
    for (const lv of st.stacked ? [0, 1] : [0]) {
      const p = L.platforms[lv];
      const F = FLOOR + (st.stacked ? st.ys[lv] - st.y : 0);
      for (const k of [-1, 1]) {
        const island = p.edges[0] >= 0 && p.edges[1] >= 0;
        const z = island ? (p.a(k * 13) + p.b(k * 13)) / 2 : p.edges[0] < 0 ? p.a(0) + 1.15 : p.b(0) - 1.15;
        s.lifts.push({ x: k * 17.5, z, k, y: F, platform: lv });
      }
    }
  }
  return s;
}

const named = (name, kind) => network.stations.find((s) => s.name === name && (!kind || s.kind === kind));

async function stationPicture(game, slot, name, people) {
  const { s } = slot;
  const { L, st } = s;
  const half = L.long + 4, wide = Math.max(L.v1, -L.v0) + 1;
  const k = 1800 / (half * 2);
  const [c, g] = await canvas(1800, Math.round(wide * 2 * k));
  const X = (u) => (u + half) * k, Z = (v) => (v + wide) * k;
  g.fillStyle = '#55585c';
  g.fillRect(0, 0, c.width, c.height);
  const count = s.kind === 'under' && !st.stacked ? 1 : L.platforms.length;
  for (let i = 0; i < count; i++) {
    const p = L.platforms[i];
    if (st.stacked && i === 1) continue;
    g.fillStyle = '#cfc9bc';
    g.beginPath();
    for (let u = -L.long; u <= L.long; u += 2) g[u === -L.long ? 'moveTo' : 'lineTo'](X(u), Z(p.a(u)));
    for (let u = L.long; u >= -L.long; u -= 2) g.lineTo(X(u), Z(p.b(u)));
    g.fill();
    g.strokeStyle = '#e9b220';
    g.lineWidth = 3;
    for (const e of s.edges.filter((e) => e.platform === i)) {
      g.beginPath();
      for (let u = -L.long; u <= L.long; u += 2) g[u === -L.long ? 'moveTo' : 'lineTo'](X(u), Z(e.side < 0 ? p.a(u) + 0.8 : p.b(u) - 0.8));
      g.stroke();
      g.fillStyle = '#2b6fd0';
      for (const u of e.doors) g.fillRect(X(u - 0.7), Z(e.side < 0 ? p.a(u) - 0.25 : p.b(u)), 1.4 * k, 0.25 * k);
    }
  }
  g.fillStyle = '#9a958a';
  for (const q of L.stairs.filter(() => s.kind !== 'under')) g.fillRect(X(Math.min(q.u0, q.u1)), Z(q.v - 1.3), Math.abs(q.u1 - q.u0) * k, 2.6 * k);
  for (const l of s.lifts ?? []) if (!st.stacked || l.platform === 0) g.fillRect(X(Math.min(l.x, l.x - l.k * 9.1)), Z(l.z - 1.05), 9.1 * k, 2.1 * k);
  for (const p of people) {
    g.fillStyle = p.mode === 2 ? '#d8432f' : p.mode === 1 ? '#8b3fc4' : '#1f7a4a';
    g.beginPath();
    g.arc(X(p.u), Z(p.v), 0.23 * k, 0, 7);
    g.fill();
  }
  save(c, name);
}

const STATIONS = [
  ['raised', () => named('KL Sentral', 'high')],
  ['island', () => named('Taman Suntex')],
  ['ground', () => network.stations.find((s) => s.kind === 'ground' && s.stops.length > 1)],
  ['under', () => named('KLCC', 'under')],
  ['under-stacked', () => named('Ampang Park', 'under')],
];

for (const [kind, find] of STATIONS) {
  test(`station: ${kind}`, async (t) => {
    const st = find();
    const s = fakeStation(st);
    const under = st.kind === 'under';
    const u0 = st.stacked ? 0 : 0;
    const e0 = s.edges[u0];
    const [x, z] = toWorld(st, 40, e0.side < 0 ? e0.p.a(40) + 1.7 : e0.p.b(40) - 1.7);
    const y = e0.y + FLOOR;
    const game = fakeGame(x, z, { tiles: false, hours: 8, y });
    game.world.underground = under;
    game.travel.room = under ? s : null;
    game.stations.list = [s];
    network.clock = 1000;
    const crowd = new Passersby(game);
    const dt = 0.05;
    const close = overlaps(), times = [], counts = [];
    let unsafe = 0, samples = 0, boarded = 0, out = 0, most = 0;
    let picture = false, last = new Set();
    for (let step = 0; step < 420 / dt; step++) {
      network.clock += dt;
      game.trains.update();
      const t0 = performance.now();
      crowd.update(dt);
      if (step * dt > 3) times.push(performance.now() - t0);
      if (step % 4) continue;
      const slot = crowd.stations[0];
      assert.equal(slot.s, s, 'the station has people');
      const people = [];
      const now = new Set();
      for (let i = 0; i < slot.people.length; i++) {
        const p = slot.people[i];
        if (!p.on) continue;
        const v = slot.v(p);
        const [px, pz] = toWorld(st, p.u, v);
        if (!(p.mode === 2 && p.delay > 0 && p.w < 0 && p.frame === 0)) people.push({ id: i, x: px, z: pz, y: st.y + p.y, u: p.u, v, mode: p.mode, note: `mode ${p.mode} goal ${p.goal} u ${p.u.toFixed(1)} w ${p.w.toFixed(1)}` });
        now.add(p);
        if (!last.has(p) && p.goal === 1 && p.frame === 0 && p.w < 0) out++;
        if (p.goal === 2) boarded++;
        // Behind the yellow line, except on the way through an open door.
        if (p.frame === 0 && !(p.mode === 2 && p.goal !== 0)) {
          samples++;
          if (p.w < 0.95) unsafe++;
        }
      }
      last = now;
      most = Math.max(most, people.length);
      if (step * dt > 20) close.step(people, dt * 4);
      for (const e of slot.edges) {
        const n = slot.people.filter((p) => p.on && p.edge === e && p.goal !== 1).length;
        if (step * dt > 60) counts.push(n / e.share);
      }
      if (PICTURES && !picture && step * dt > 30 && slot.edges.some((e) => e.here) && people.some((p) => p.mode === 2)) {
        picture = step * dt;
      }
      if (PICTURES && picture && picture !== true && step * dt > picture + 5) {
        await stationPicture(game, slot, `station-${kind}`, people);
        picture = true;
      }
    }
    t.diagnostic(`${st.name}: waiting or coming per platform edge, middle ${quantile(counts, 0.5).toFixed(0)} (${quantile(counts, 0.02).toFixed(0)} to ${quantile(counts, 0.98).toFixed(0)}), most at once ${most}, got out ${out}, boarding samples ${boarded}`);
    t.diagnostic(`too near the edge ${unsafe} of ${samples}; closer than 0.35 m: longest ${close.done.longest.toFixed(1)} s, ${close.done.long} times over 3 s ${close.done.where?.join(' | ') ?? ''}`);
    t.diagnostic(`update: middle ${quantile(times, 0.5).toFixed(2)} ms, p99 ${quantile(times, 0.99).toFixed(2)} ms`);
    assert.ok(quantile(counts, 0.5) >= 6 && quantile(counts, 0.98) <= 27, 'people per platform');
    assert.ok(out > 0 && boarded > 0, 'people get out and in');
    assert.ok(unsafe <= samples * 0.002, 'behind the yellow line');
    assert.ok(close.done.longest < 4, 'no two people inside each other for long');
  });
}

// ---------- trains ----------

function ride(line, k, car) {
  const now = network.train(line, k, {});
  return { line, k, car, x: 0, z: 0, now };
}

test('only people who are somewhere are drawn', (t) => {
  // walks.work() makes road lines until the clock says its time is up. How many are ready when people are
  // placed decides where they stand, so how many come close enough for the detailed body with the most
  // triangles. On a busy computer that changed, so this test has a clock of its own: every reading is 0.01 ms
  // later than the one before, and the same lines are made in the same order on every run.
  let now = 0;
  t.mock.method(performance, 'now', () => (now += 0.01));
  const game = fakeGame(-60, 1270, { people: 26 });
  const crowd = new Passersby(game);
  // How many bodies the graphics chip gets, and how many people there are.
  const drawn = () => {
    let bodies = 0;
    for (const parent of [game.scene, game.world.surface]) parent.traverse((o) => { if (o.isMesh && o.visible) bodies += o.geometry.instanceCount; });
    return bodies;
  };
  assert.equal(drawn(), 0, 'nobody before anybody came');
  for (let i = 0; i < 200; i++) crowd.update(0.05);
  const people = [crowd.street, ...crowd.stations, crowd.passengers].reduce((n, c) => n + c.cast.count, 0);
  assert.ok(crowd.street.cast.count > 5, `${crowd.street.cast.count} people in the street`);
  assert.ok(drawn() <= people * 1.2 + 6, `${drawn()} bodies for ${people} people`);
  // Whoever is far away has a simple body, and nobody has two.
  const { cast } = crowd.street;
  let corners = 0;
  game.world.surface.traverse((o) => { if (o.isMesh && o.visible) corners += o.geometry.instanceCount * o.geometry.index.count; });
  assert.ok(corners / 3 < cast.count * 700, `${Math.round(corners / 3 / cast.count)} triangles for one person`);
  assert.equal(cast.owners.flat().reduce((n, o) => n + o.filter((h) => h >= 0).length, 0), cast.level.reduce((n, l) => n + l.filter((v) => v >= 0).length, 0));
  crowd.clear();
  crowd.street.cast.show();
  crowd.passengers.cast.show();
  assert.equal(drawn(), 0, 'nobody stays behind');
});

test('trains: full by the time of day, stable, never inside the player', (t) => {
  const line = network.lines.find((l) => l.id === 'KJ');
  network.clock = 5000;
  const r = ride(line, 3, 1);
  const game = fakeGame(0, 0, { tiles: false, hours: 8 });
  game.travel.ride = r;
  game.mode = r;
  const place = () => {
    Object.assign(r.now, network.train(line, r.k, r.now));
    const q = game.trains.car(line, r.now, r.car);
    Object.assign(game.player, { x: q.x, y: q.y + 1.05, z: q.z });
    Object.assign(game.camera.position, { x: q.x, y: q.y + 2.6, z: q.z });
  };
  place();
  const crowd = new Passersby(game);
  const riders = crowd.passengers;
  const share = () => {
    // The car of the player and the ones next to it. There are not enough bodies for all of them.
    const cars = riders.list.filter((f) => f.rank <= 1).map((f) => f.slot);
    const on = cars.reduce((n, s) => n + s.riders.filter((q) => q.on).length, 0);
    const room = cars.reduce((n, s) => n + s.plan.spots.length, 0);
    return { cars: cars.length, on, room, part: on / room };
  };
  const signature = () => {
    const slot = riders.slots.find((s) => s.line && s.p === (r.now.d ? line.cars - 1 - r.car : r.car));
    return slot.riders.map((q) => (q.on && q.mode !== 2 ? `${q.h >> 12}${slot.plan.spots[slot.riders.indexOf(q)].type}` : '-')).join(',');
  };
  crowd.update(0.05);
  for (const [hours, low, high] of [[8, 0.55, 0.75], [11, 0.3, 0.6], [23, 0.22, 0.42]]) {
    game.hours = hours;
    for (const s of riders.slots) riders.empty(s);
    riders.since = 9;
    crowd.update(0.05);
    const f = share();
    t.diagnostic(`${hours}:00, ${f.cars} cars, ${f.on} of ${f.room} places taken (${(f.part * 100).toFixed(0)} %), load curve ${busyness(hours).toFixed(2)}`);
    assert.ok(f.part > low && f.part < high, 'how full');
  }
  game.hours = 8;
  for (const s of riders.slots) riders.empty(s);
  riders.since = 9;
  crowd.update(0.05);
  const a = signature();
  for (const s of riders.slots) riders.empty(s);
  riders.since = 9;
  crowd.update(0.05);
  assert.equal(signature(), a, 'the same people when one comes back');

  // Ten minutes of riding, walking up and down the car. Check the player is never stood on.
  let inside = 0, changes = 0, before = signature(), walking = 0, stops = 0, lastStop = null, times = [], most = 0;
  for (let step = 0; step < 12000; step++) {
    network.clock += 0.05;
    place();
    r.x = Math.sin(step / 200) * 7;
    r.z = Math.sin(step / 77) * 0.45;
    const t0 = performance.now();
    crowd.update(0.05);
    times.push(performance.now() - t0);
    if (r.now.stop && r.now.stop !== lastStop) [lastStop, stops] = [r.now.stop, stops + 1];
    if (step % 5) continue;
    const q = game.trains.car(line, r.now, r.car);
    const px = q.x + q.c * r.x - q.s * r.z, pz = q.z + q.s * r.x + q.c * r.z;
    const cast = riders.cast;
    for (const slot of riders.slots) {
      if (!slot.line) continue;
      for (const p of slot.riders) {
        if (!p.on) continue;
        if (p.mode) walking++;
        const kind = p.h >> 12, own = p.h & 4095, level = cast.level[kind][own];
        if (level < 0) continue;
        const { row } = cast.levels[level][cast.shape(kind, level)], i = cast.slot[kind][own] * 8;
        const x = row[i] + cast.ox, z = row[i + 2] + cast.oz;
        const sitting = row[i + 6] > 0.5;
        if (Math.hypot(x - px, z - pz) < (sitting ? 0.4 : 0.4)) inside++;
      }
    }
    most = Math.max(most, riders.cast.count);
    const now = signature();
    if (now !== before) changes++;
    before = now;
  }
  t.diagnostic(`${stops} stops, the car changed ${changes} times, samples of people getting up or walking ${walking}, someone within 0.4 m of the player ${inside} times, most bodies ${most}, update middle ${quantile(times, 0.5).toFixed(2)} ms p99 ${quantile(times, 0.99).toFixed(2)} ms`);
  assert.equal(inside, 0, 'nobody inside the player');
  assert.ok(changes > 0 && walking > 0, 'people get on and off');
  // A free seat on the player's side.
  r.x = 2;
  r.z = 0.4;
  const seat = crowd.freeSeat(r);
  assert.ok(!seat || Math.sign(seat.z) === 1, 'free seat on the same side');
  t.diagnostic(`free seat beside the player: ${seat ? `${seat.x.toFixed(2)}, ${seat.z.toFixed(2)}` : 'none within 2.5 m'}`);
});

test('trains: the middle of the car stays free to walk through', async () => {
  for (const line of network.lines) {
    for (const end of [false, true]) {
      const plan = carPlan(line, end);
      const W = line.width / 2;
      assert.ok(plan.seats >= 20, `${line.id} has ${plan.seats} seats`);
      for (const s of plan.spots) {
        // Sitting: knees end 0.48 in front of the body, or people look along the car and leave 0.34 m on their side of the middle. Standing: only one side at a time.
        if (s.type === 1) assert.ok(Math.abs(Math.sin(s.face)) > 0.5 ? Math.abs(s.z) >= W - 0.43 : Math.abs(s.z) - 0.22 >= 0.34);
        else if (!s.vestibule) {
          assert.ok(Math.abs(s.z) >= 0.38);
          assert.ok(!plan.spots.some((o) => o !== s && o.type === 2 && !o.vestibule && Math.abs(o.x - s.x) < 0.6 && o.z * s.z < 0), 'no pair blocking the aisle');
        }
      }
    }
  }
  if (!PICTURES) return;
  const line = network.lines.find((l) => l.id === 'KJ');
  const plan = carPlan(line, false);
  const k = 70;
  const [c, g] = await canvas(line.carLen * k + 40, line.width * k + 40);
  g.fillStyle = '#cfc9bc';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#9aa';
  for (const d of plan.doors) g.fillRect((d - 0.7 + line.carLen / 2) * k + 20, 10, 1.4 * k, c.height - 20);
  for (const s of plan.spots) {
    g.fillStyle = s.type === 1 ? '#2d62a6' : '#d8432f';
    g.beginPath();
    g.arc((s.x + line.carLen / 2) * k + 20, (s.z + line.width / 2) * k + 20, 0.2 * k, 0, 7);
    g.fill();
  }
  save(c, 'car-plan');
});
