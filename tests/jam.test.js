// The cars in the jams of the 3D city as the player meets them: they come and go where nobody sees it, stop for somebody on the road, and a weak
// device gets fewer of them. How they drive: jamflow.test.js.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { LEVELS, ORDER } from '../src/core/settings.js';
import { lighten, workSteps } from '../src/core/looks.js';
import { MODELS, MODEL_IDS } from '../src/life/carshapes.js';
import { FETCH, Jam, jamShapes } from '../src/life/jam.js';
import { Flow } from '../src/life/jamflow.js';
import { piecesOf, stationOf, streets, terrain } from './jams.js';

globalThis.document ??= { createElement: () => ({ getContext: () => null }), baseURI: 'http://x/' };

function cityAt(code, hour, level = 'medium') {
  const st = stationOf(code), horns = [], camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 3000);
  const game = {
    quality: { ...LEVELS[level] }, player: { x: st.x, y: terrain.at(st.x, st.z), z: st.z }, camera, time: hour * 60, ui: { covers: false }, horns,
    get hours() { return this.time / 60; },
    sound: { play: (name) => horns.push(name) },
    world: { surface: new THREE.Group(), tiles: { has: () => true }, underground: false, jamPieces: async (tx, tz) => piecesOf(`${tx}_${tz}`) },
  };
  return game;
}

async function jamAt(...where) {
  const game = cityAt(...where), jam = new Jam(game, { streets, shapes: MODEL_IDS.flatMap(() => [{}, {}, {}]), seed: 3 });
  jam.update(0.03); // asks for the lanes
  await new Promise((r) => setTimeout(r, 0));
  jam.look();
  return { game, jam };
}
const carsOf = (jam) => jam.flow.order.flatMap((p) => p.cars);
const run = (game, jam, seconds, each = () => {}) => {
  for (let n = 0; n < seconds * 25; n++) {
    game.time += 0.04 / 2.5;
    jam.update(0.04);
    jam.draw(0.04);
    each(n);
  }
};
const farOf = ({ player }, c) => Math.hypot(c.x - player.x, c.z - player.z);

test('they fill the road in the rush hour, and few of them drive there at night', async () => {
  const rush = await jamAt('PY14', 18.4), night = await jamAt('PY14', 3);
  for (const { game, jam } of [rush, night]) run(game, jam, 1);
  const speed = (jam) => carsOf(jam).filter((c) => !c.kind.leans).reduce((s, c, _, l) => s + c.v / l.length, 0) * 3.6;
  const dense = ({ game, jam }) => carsOf(jam).filter((c) => farOf(game, c) < 200).length;
  assert.ok(dense(rush) > 3 * dense(night), `${dense(rush)} against ${dense(night)} within 200 m`);
  assert.ok(speed(rush.jam) < 18 && speed(night.jam) > 40, `${speed(rush.jam).toFixed(0)} and ${speed(night.jam).toFixed(0)} km/h`);
  assert.ok(rush.jam.loud > 0.8 && night.jam.loud < rush.jam.loud, 'one hears it');
  assert.ok(rush.jam.count <= LEVELS.medium.jam * 1.3 + 1);
});

test('they are on the road, and come and go only far away or in the ground', async () => {
  const { game, jam } = await jamAt('PY14', 18.4), last = new Map(), wrong = [];
  let least = Infinity;
  run(game, jam, 1);
  run(game, jam, 40, (n) => {
    least = Math.min(least, jam.reach);
    const now = new Set();
    for (const p of jam.flow.order) for (const c of p.cars) {
      const hidden = farOf(game, c) > jam.reach - 34 || Flow.deep(p, c.s - c.kind.length) > 0.98 || Flow.deep(p, c.s) > 0.98;
      now.add(c.id);
      const was = last.get(c.id);
      if (!was && n && !hidden) wrong.push(`${c.kind.id} came at ${farOf(game, c).toFixed(0)} m`);
      if (was && Math.hypot(c.x - was.x, c.z - was.z) > c.v * 0.06 + 0.12) wrong.push(`${c.kind.id} jumped ${Math.hypot(c.x - was.x, c.z - was.z).toFixed(1)} m`);
      last.set(c.id, { x: c.x, z: c.z, hidden, kind: c.kind.id, far: farOf(game, c) });
    }
    for (const [id, was] of last) if (!now.has(id)) {
      if (!was.hidden) wrong.push(`${was.kind} went at ${was.far.toFixed(0)} m`);
      last.delete(id);
    }
  });
  assert.ok(least >= 200, `the road is full up to ${least} m`);
  assert.deepEqual(wrong.slice(0, 6), []);
});

// How deep two of them are in each other, as they are drawn: rectangles that may lie across to each other.
const cornersOf = ({ x, z, turn, kind }) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => {
  const u = (a * kind.length) / 2, v = b * (kind.width / 2 - 0.05);
  return [x + u * Math.cos(turn) - v * Math.sin(turn), z + u * Math.sin(turn) + v * Math.cos(turn)];
});
function overlap(c, d) {
  if (Math.abs(c.y - d.y) > 2 || Math.hypot(c.x - d.x, c.z - d.z) > (c.kind.length + d.kind.length) / 2 + 0.5) return 0; // one road can be above the other
  const a = cornersOf(c), b = cornersOf(d);
  return Math.min(...[c.turn, c.turn + Math.PI / 2, d.turn, d.turn + Math.PI / 2].map((way) => {
    const on = (pts) => pts.map(([x, z]) => x * Math.cos(way) + z * Math.sin(way)), one = on(a), two = on(b);
    return Math.min(Math.max(...one), Math.max(...two)) - Math.max(Math.min(...one), Math.min(...two));
  }));
}

// A sharp bend and a slip road, three lanes that become one, and lanes that end at a fork.
for (const code of ['AG3', 'PY18', 'SP24']) test(`around ${stationOf(code).name} nobody drives into others, beside the road, or stands for ever`, async () => {
  const { game, jam } = await jamAt(code, 18.2), still = new Map(), touched = new Map(), beside = [], stuck = [];
  let cars = 0;
  run(game, jam, 200, (n) => {
    if (n % 25) return;
    const cells = new Map();
    cars = Math.max(cars, jam.count);
    for (const p of jam.flow.order) for (const c of p.cars) {
      if (farOf(game, c) > jam.reach - 16 || Flow.deep(p, c.s - c.kind.length / 2) > 0.7) continue; // they sink into the road there
      still.set(c.id, c.v < 0.1 ? (still.get(c.id) ?? 0) + 1 : 0);
      if (still.get(c.id) === 120) stuck.push(`${c.kind.id} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`);
      if (c.kind.leans) continue;
      const right = p.edge + Math.min(0, p.shift(0, c.s)), left = p.edge + p.lanes * p.lane + Math.max(0, p.shift(p.lanes - 1, c.s));
      if (c.off < right - 0.2 || c.off > left + 0.2) beside.push(`${c.kind.id} at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`);
      const [a, b] = [Math.floor(c.x / 16), Math.floor(c.z / 16)];
      for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const o of cells.get(`${i}_${j}`) ?? []) {
        const deep = overlap(c, o);
        if (deep > 0.15) touched.set(`${o.id} ${c.id}`, `${deep.toFixed(1)} m at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`);
      }
      (cells.get(`${a}_${b}`) ?? cells.set(`${a}_${b}`, []).get(`${a}_${b}`)).push(c);
    }
  });
  assert.ok(cars > 250, `${cars} cars`);
  assert.deepEqual(stuck, []);
  assert.deepEqual(beside, []);
  assert.ok(touched.size < 3, `${touched.size} pairs of cars: ${[...touched.values()].slice(0, 5).join('; ')}`);
});

test('they stop for somebody who stands on the road, honk after a while, and drive on afterwards', async () => {
  const { game, jam } = await jamAt('PY14', 12.5), spot = {};
  run(game, jam, 2);
  // In the middle of a lane, in front of a car that is near.
  const p = jam.flow.order.find((q) => q.away < 60 && q.length > 30 && q.lanes > 1 && q.cars.some((c) => !c.kind.leans && c.s < q.length - 22 && c.s > 4)), car = p.cars.find((c) => !c.kind.leans && c.s < p.length - 22 && c.s > 4);
  p.at(car.s + 20, p.mid(car.lane, car.s + 20), spot);
  while (p.cars.some((c) => Math.hypot(c.x - spot.x, c.z - spot.z) < c.kind.length + 1.5)) run(game, jam, 0.2);
  Object.assign(game.player, spot);
  let touched = 0;
  run(game, jam, 22, (n) => n > 25 && (touched += jam.push(spot.x, spot.z, 0.3, spot.y).hit));
  assert.equal(touched, 0, 'nobody drives into them');
  assert.ok(game.horns.length >= 1 && game.horns.length <= 3 && game.horns.every((h) => h === 'horn'), `${game.horns.length} times`);
  assert.ok(jam.flow.order.some((q) => q.cars.some((c) => c.waited > 2)), 'somebody waits');
  const waiting = carsOf(jam).filter((c) => c.waited > 2).map((c) => [c, c.x, c.z]);
  game.player.x += 60;
  game.player.z += 60;
  run(game, jam, 12);
  assert.ok(waiting.some(([c, x, z]) => Math.hypot(c.x - x, c.z - z) > 5), 'they go on');
  // Who walks into a car is held off by it.
  const c = carsOf(jam).find((o) => o.kind.id === 'myvi'), held = jam.push(c.x, c.z, 0.32, c.y);
  assert.ok(held.hit && Math.hypot(held.x - c.x, held.z - c.z) > 0.9);
});

test('under a screen, in a tunnel and on the weakest devices nothing is worked out', async () => {
  const { game, jam } = await jamAt('PY14', 18.4), places = () => carsOf(jam).map((c) => [c.id, c.s].join());
  run(game, jam, 1);
  const was = places(), { clock } = jam.flow;
  assert.ok(was.length > 300);
  game.ui.covers = true;
  run(game, jam, 1);
  assert.deepEqual(places(), was);
  assert.equal(jam.flow.clock, clock);
  game.ui.covers = false;
  // On stairs from the street into a station one still sees and hears them.
  game.world.underground = true;
  run(game, jam, 0.2);
  assert.ok(jam.count > 300 && jam.loud > 0.8);
  game.world.surface.visible = false;
  jam.update(0.04);
  assert.deepEqual([jam.count, jam.loud], [0, 0]);
  game.world.underground = false;
  game.world.surface.visible = true;
  run(game, jam, 0.2);
  assert.ok(jam.count > 300, 'and outside they are there again at once');
  assert.equal(LEVELS.lowest.jam, 0);
});

test('a slow device gets fewer cars, a weak level fewer of them and fewer kinds', async () => {
  for (const level of ORDER) {
    const q = LEVELS[level], made = [];
    assert.ok(q.jamFar + FETCH < 1000, 'the lanes of the next tiles are enough');
    assert.equal(q.jam > 0, q.jamKinds > 0);
    for (let step = 1; step <= workSteps; step++) assert.ok(lighten(q, step).jam <= lighten(q, step - 1).jam);
    if (!q.jam) continue;
    await jamShapes({ make: async (what, { id, lod }) => made.push([id, lod]) }, q);
    assert.ok(made.every(([id]) => MODELS[id]) && new Set(made.map(String)).size === made.length);
    assert.equal(new Set(made.filter(([, lod]) => lod === 1).map(([id]) => id)).size, q.jamKinds + (q.plain ? 1 : 2), 'every kind and the motorbikes');
    if (q.plain) assert.ok(made.length <= 12, `${made.length} shapes on "${level}"`);
  }
  const { game, jam } = await jamAt('PY14', 18.4, 'low'), first = jam.count;
  assert.ok(first > 150 && first <= 240 * 1.3 + 1, `${first} cars`);
  Object.assign(game.quality, lighten(LEVELS.low, workSteps));
  run(game, jam, 25);
  assert.ok(jam.count < first / 2, `${jam.count} of ${first} are left`);
});

test('a motorbike that rides past is heard once', async () => {
  const { game, jam } = await jamAt('KJ9', 18.4), heard = new Map();
  run(game, jam, 20, () => {
    const bike = jam.coming(0);
    if (!bike) return;
    assert.ok(bike.away >= 7 && bike.away <= 25 && bike.speed >= 3 && Math.abs(bike.side) === 1);
    for (const c of carsOf(jam)) if (c.heard === c.id && !heard.has(c.id)) heard.set(c.id, c.kind.leans);
  });
  assert.ok(heard.size >= 3 && [...heard.values()].every(Boolean), `${heard.size} in 20 seconds`);
});
