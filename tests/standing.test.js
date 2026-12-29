// The buses that stand at the platforms of a hub: src/transit/buses.js, what shows them in src/transit/road/, and where they stand at Pasar Seni.
// Run: node --test tests/standing.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { ROAD, ZEBRA } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { K, PART, Pen } from '../src/life/carshapes.js';
import seni, { THINGS } from '../src/stations/pasarseni.js';
import { Buses } from '../src/transit/buses.js';
import { SURFACES } from '../src/transit/road/paint.js';
import { MODELS, standingShape } from '../src/transit/road/shapes.js';
import { Standing } from '../src/transit/road/standing.js';
import { decode } from '../src/world/tile.js';

const BUSES = seni.buses, name = ({ id, how }) => `${how.number} (${id})`;

// ---------- the shapes ----------

test('the paint of standing buses knows every surface that they have', () => {
  for (const [what, kind] of Object.entries(SURFACES)) assert.equal(kind, K[what], what);
  const known = new Set(Object.values(SURFACES));
  for (const bus of BUSES) for (const lod of [0, 1, 2]) {
    const { solid, glass } = standingShape({ ...bus, lod }), kinds = new Set(solid.info.filter((_, i) => i % 4 === 0));
    assert.deepEqual([...kinds].filter((kind) => !known.has(kind)), [], `${name(bus)}, version ${lod}`);
    assert.equal(!!glass, !lod, 'only from near one looks through the windows');
  }
});

test('a standing bus is the model without its driver, and dark below', () => {
  for (const bus of BUSES) for (const lod of [0, 1, 2]) {
    const pen = new Pen(), what = `${name(bus)}, version ${lod}`, { length, width, height } = MODELS[bus.id];
    MODELS[bus.id].make(pen, lod, bus.how);
    const { solid, glass, shade } = standingShape({ ...bus, lod });
    const corners = ({ pos, uv, paint, idx }) => [...idx].map((i) => [...pos.subarray(i * 3, i * 3 + 3), ...uv.subarray(i * 2, i * 2 + 2), ...paint.subarray(i * 4, i * 4 + 4)].join());
    const left = ({ idx, more, ...lists }) => corners({ ...lists, idx: idx.filter((_, i) => more[idx[i - (i % 3)] * 4 + 3] !== PART.driver) });
    const all = corners(solid), seen = all.slice(0, shade || all.length), at = (i) => [...solid.pos.subarray(solid.idx[i] * 3, solid.idx[i] * 3 + 3)];
    // The last 22 triangles are the dark ground: they look up, and only at the sides they are as pale as the road.
    assert.deepEqual(seen.slice(0, -66), left(pen.b.data()), what);
    for (let i = seen.length - 66; i < seen.length; i += 3) {
      const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
      assert.ok((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0, `${what}: the ground looks up`);
      for (const n of [i, i + 1, i + 2]) {
        const [x, y, z] = at(n).map(Math.abs), out = x > length / 2 || z > width / 2, dark = solid.paint[solid.idx[n] * 4] < 40;
        assert.ok(y > 0.02 && y < 0.05 && x < length / 2 + 0.3 && z < width / 2 + 0.3 && dark !== out, `${what}: the ground at ${x}, ${z}`);
      }
    }
    assert.equal(new Set(solid.idx).size, solid.pos.length / 3, 'no point is there for nothing');
    assert.equal(shade > 0, !lod, 'only from near the shadow has a shape of its own');
    if (lod) continue;
    // That one is simple, and lies inside the bus.
    assert.ok(all.length - shade < 800 * 3, `${what}: ${(all.length - shade) / 3} triangles only for the shadow`);
    for (let i = shade; i < all.length; i++) {
      const [x, y, z] = at(i).map(Math.abs);
      assert.ok(x < length / 2 && y > 0 && y < height && z < width / 2 + 0.3, `${what}: the shadow is not bigger than the bus`);
    }
    // Glass is there twice: first the panes that look away, then those that look at the viewer.
    const n = glass.pos.length / 6, half = glass.idx.length / 2, panes = left(pen.g.data()), twice = corners(glass);
    assert.deepEqual([twice.slice(0, half), twice.slice(half)], [panes, panes]);
    assert.ok(glass.idx.every((at, i) => at < n === i < half && glass.info[at * 4 + 1] === (i < half ? 0 : 255)));
  }
});

// ---------- the hub of Pasar Seni ----------

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url)), packs = new Set(JSON.parse(data('ground.json')).files);
const tiles = [[-2, 1], [-1, 1]].map(([x, z]) => decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(x, z, packs)}.bin`), x, z))), x, z));
const reach = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
// Metres to the edge of the next road for cars, and to the next crossing. Less than 0: on it.
function around(px, pz) {
  const out = { road: Infinity, crossing: Infinity };
  for (const t of tiles) for (const e of t.roads) {
    if (e.lift && Math.max(...e.lift) > 2.5) continue;
    const kind = e.cls <= ROAD.service ? 'road' : e.flags & ZEBRA ? 'crossing' : null;
    if (kind) for (let i = 1; i < e.n; i++) out[kind] = Math.min(out[kind], reach(px - t.ox, pz - t.oz, e.pts[i * 2 - 2], e.pts[i * 2 - 1], e.pts[i * 2], e.pts[i * 2 + 1]) - e.width / 2);
  }
  return out;
}
// A point of a bus: along it, -1 to 1 from the rear to the front, and across it, -1 to 1 from its left to its right.
const point = ({ x, z, turn, long, wide }, a, b) => [x + Math.cos(turn) * a * long / 2 - Math.sin(turn) * b * wide / 2, z + Math.sin(turn) * a * long / 2 + Math.cos(turn) * b * wide / 2];
const inside = (bus, px, pz) => {
  const dx = px - bus.x, dz = pz - bus.z, c = Math.cos(bus.turn), s = Math.sin(bus.turn);
  return Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - bus.long / 2), Math.max(0, Math.abs(dz * c - dx * s) - bus.wide / 2));
};

test('the hub says how big its buses are, and which two are for weak devices', () => {
  assert.deepEqual(BUSES.map((b) => b.how.number).sort(), ['600', '640', '650', '750', '751', '772', '780']);
  for (const bus of BUSES) {
    const { length, width, height } = MODELS[bus.id];
    assert.deepEqual([bus.long, bus.wide, bus.high], [length, width, height], name(bus));
  }
  assert.deepEqual(BUSES.filter((b) => b.weak).map((b) => b.how.number), ['750', '650']);
});

test('every bus stands on the road, its doors at the kerb of its bay', () => {
  for (const bus of BUSES) {
    // From the front to the rear: on the road, and its right side too.
    for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-0.7, 0, 1]) {
      const near = around(...point(bus, a, b));
      assert.ok(near.road < 0.3, `${name(bus)}: ${near.road.toFixed(2)} m beside the road`);
      assert.ok(near.crossing > 1, `${name(bus)}: on a crossing`);
    }
    // The poles of the bays stand to the left of the bus, where it has its doors, and one of them beside the front door.
    const poles = THINGS.filter(([what]) => what === 'bay').map(([, x, z]) => [x, z]), door = point(bus, 1 - 3 / bus.long, -1);
    const next = Math.min(...poles.map(([x, z]) => Math.hypot(x - door[0], z - door[1])));
    assert.ok(next < 2.6, `${name(bus)}: the next pole is ${next.toFixed(1)} m from its front door`);
  }
});

test('nothing of the hub stands in a bus, and no bus in another one', () => {
  for (const bus of BUSES) {
    for (const [what, x, z, room] of THINGS) assert.ok(inside(bus, x, z) > room, `${name(bus)}: ${what} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    for (const other of BUSES) if (other !== bus) for (const a of [-1, 0, 1]) for (const b of [-1, 1]) assert.ok(inside(bus, ...point(other, a, b)) > 0.9, `${name(bus)} and ${name(other)}`);
  }
});

// ---------- how they come and go ----------

const HIGH = { inside: 30, shape: 100, halls: 200, plain: false }, WEAK = { inside: 7, shape: 40, halls: 100, plain: true };
const soon = () => new Promise((r) => setTimeout(r));
const SHAPE = { pos: new Float32Array(9), dir: new Int8Array(12), paint: new Uint8Array(12), info: new Uint8Array(12), uv: new Float32Array(6), idx: Uint16Array.of(0, 1, 2, 2, 1, 0) };

// Buses along the x axis, every 10 m, looking north, on ground that rises towards south and under each of them a little towards east. asked: what the helper was asked for.
const ground = (x, z) => 10 + z * 0.1 + (x - Math.round(x / 10) * 10) * 0.04;
function hub(quality, places, { make = async ({ lod }) => ({ solid: SHAPE, glass: null, shade: lod ? 0 : 3 }), prepare = async () => true } = {}) {
  const shown = new Set(), walls = new Set(), asked = [];
  const world = {
    quality, terrain: { at: ground }, finished() {}, surface: { add: (g) => shown.add(g), remove: (g) => shown.delete(g) },
    solids: { add: (x, z, r, list) => { const e = { x, z, list }; walls.add(e); return e; }, remove: (e) => walls.delete(e) },
  };
  const all = new Standing(world, prepare, (job) => (asked.push([job.id, job.lod]), make(job)));
  all.add(places.map((x, i) => ({ id: `bus${i}`, how: {}, x, z: 0, turn: -Math.PI / 2, long: 12, wide: 2.5, high: 3, weak: !i })));
  // Somebody stands there until everything is as it has to be.
  const stand = async (x, y, z) => { for (let i = 0; i < 40; i++) { all.update(x, y, z); await soon(); } return all.list.map((b) => b.lod); };
  return { all, world, shown, walls, asked, stand };
}

test('one bus after the other is made, the nearest first, each as far as one sees it', async () => {
  const { all, shown, walls, asked, stand } = hub(HIGH, [0, 20, 150, 400]);
  all.update(30, 10, 0);
  assert.equal(all.waits, true);
  assert.deepEqual(asked, [['bus1', 0]], 'one at a time');
  for (let i = 0; i < 9; i++) await soon();
  assert.deepEqual([asked.length, all.waits], [3, false], 'but one right after the other');
  assert.deepEqual(await stand(30, 10, 0), [0, 0, 2, null]);
  assert.deepEqual(asked, [['bus1', 0], ['bus0', 0], ['bus2', 2]]);
  assert.equal(all.waits, false);
  assert.deepEqual([shown.size, walls.size], [3, 3]);
  // It stands on the road, as steep as that is and leaning with it: all four wheels touch it. Its front looks north, its right side east.
  const { group } = all.list[0];
  for (const a of [-4, 4]) for (const b of [-1.2, 1.2]) {
    const wheel = group.localToWorld(group.position.clone().set(a, 0, b));
    assert.ok(Math.abs(wheel.y - ground(wheel.x, wheel.z) - 0.012) < 1e-3, `the wheel at ${a}, ${b} is ${(wheel.y - ground(wheel.x, wheel.z)).toFixed(3)} m over the road`);
    assert.ok(wheel.x * b > 0 && wheel.z * a < 0);
  }
  // From near, the corners behind `shade` only throw its shadow.
  const [body] = group.children, { drawRange } = body.geometry;
  assert.deepEqual([body.castShadow, drawRange.start, drawRange.count], [true, 0, 3]);
  body.onBeforeShadow();
  assert.deepEqual([drawRange.start, drawRange.count], [3, Infinity]);
  body.onAfterShadow();
  assert.deepEqual([drawRange.start, drawRange.count], [0, 3]);
  assert.deepEqual([all.list[2].group.children[0].castShadow, all.list[2].group.children[0].geometry.drawRange.count], [false, Infinity]);
  // Nothing changes that when a picture is drawn, wherever the camera looks. Things that watch() of world/squares.js looks after are different.
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500), renderer = { info: { render: { frame: 0 } } };
  for (const turn of [0, 1.5, 3]) {
    camera.position.set(0, 12, 15);
    camera.rotation.set(0, turn, 0);
    camera.updateMatrixWorld(true);
    renderer.info.render.frame++;
    body.onBeforeRender(renderer, null, camera, body.geometry, body.material, null);
    assert.deepEqual([drawRange.start, drawRange.count], [0, 3], `turned by ${turn}`);
    body.onAfterRender(renderer, null, camera, body.geometry, body.material, null);
  }
  // Its walls are its four sides.
  const [e] = walls, xs = [], zs = [];
  for (let i = 0; i < 24; i += 6) { xs.push(e.list[i], e.list[i + 2]); zs.push(e.list[i + 1], e.list[i + 3]); assert.deepEqual([e.list[i + 4], e.list[i + 5]], [9, 13]); }
  assert.deepEqual([Math.min(...xs) - e.x, Math.max(...xs) - e.x, Math.min(...zs), Math.max(...zs)].map((v) => +v.toFixed(6)), [-1.25, 1.25, -6, 6]);
});

// three.js leaves out what is outside of the picture. For that a bus has a ball around it, which has to hold however the bus is turned.
test('no part of a bus reaches out of the ball that says whether it can be seen', async () => {
  for (const bus of BUSES) for (const lod of [0, 1, 2]) {
    const { all, stand } = hub({ ...HIGH, inside: lod ? 1 : 30, shape: lod === 2 ? 1 : 100 }, [0], { make: async () => standingShape({ ...bus, lod }) });
    Object.assign(all.list[0], { long: bus.long, wide: bus.wide, high: bus.high, how: bus.how });
    assert.deepEqual(await stand(20, 10, 0), [lod]);
    for (const { geometry: { attributes: { position: { array } }, boundingSphere: { center, radius } } } of all.list[0].group.children) {
      let far = 0;
      for (let i = 0; i < array.length; i += 3) far = Math.max(far, Math.hypot(array[i] - center.x, array[i + 1] - center.y, array[i + 2] - center.z));
      assert.ok(far <= radius && far > radius - 1.2, `${name(bus)}, version ${lod}: a point ${far.toFixed(2)} m from the middle, the ball is ${radius.toFixed(2)} m`);
    }
  }
});

test('a version stays a little longer than where it is put there, so that none comes and goes at one place', async () => {
  const { shown, walls, asked, stand } = hub(HIGH, [0]), side = 1.25;
  assert.deepEqual(await stand(side + 29, 10, 0), [0]);
  assert.deepEqual(await stand(side + 32, 10, 0), [0], 'still from near');
  assert.deepEqual(await stand(side + 34, 10, 0), [1]);
  assert.deepEqual(await stand(side + 32, 10, 0), [1], 'and now not yet');
  assert.deepEqual(await stand(side + 109, 10, 0), [1]);
  assert.deepEqual(await stand(side + 111, 10, 0), [2]);
  assert.deepEqual(await stand(side + 229, 10, 0), [2]);
  assert.deepEqual(await stand(side + 231, 10, 0), [null]);
  assert.deepEqual([shown.size, walls.size], [0, 0], 'nothing is left of it');
  assert.deepEqual(await stand(side + 201, 10, 0), [null]);
  assert.deepEqual(asked.map(([, lod]) => lod), [0, 1, 2], 'nothing was made for nothing');
  // High above, for example on the platform of the trains, the way down counts too.
  assert.deepEqual(await stand(side + 20, 45, 0), [1]);
});

test('nobody is locked into a bus', async () => {
  const { all, shown, walls, stand } = hub(HIGH, [0]);
  assert.deepEqual(await stand(0.5, 10, 2), [null], 'somebody stands where it would come');
  assert.deepEqual(await stand(1.6, 10, 2), [null], 'or too close');
  assert.deepEqual(await stand(2.2, 10, 2), [0]);
  assert.deepEqual(await stand(1.6, 10, 2), [0], 'now one can walk up to it');
  assert.deepEqual([await stand(0.5, 10, 2), shown.size, walls.size], [[null], 0, 0], 'after a jump into it, it has gone');
  assert.deepEqual(await stand(0.5, 18, 2), [0], 'on a bridge above it, one sees it');
  // It is taken away while a new version of it is being made.
  all.update(40, 10, 2);
  all.update(0.5, 10, 2);
  await soon();
  assert.equal(shown.size, 0);
});

test('weak devices show only the buses of the bays that they have', async () => {
  const { stand } = hub(WEAK, [0, 10]);
  assert.deepEqual(await stand(5, 10, 0), [0, null]);
});

test('without a program or a shape there is no bus, but everything else goes on', async (t) => {
  t.mock.method(console, 'error', () => {});
  const refused = hub(HIGH, [0, 20], { prepare: async () => false });
  assert.deepEqual([await refused.stand(10, 10, 0), refused.shown.size, refused.all.waits], [[null, null], 0, false], 'the graphics chip refuses the paint: the buses would be black');
  assert.equal(refused.asked.length, 1, 'and no more are asked for');
  const broken = hub(HIGH, [0, 20], { make: async ({ id }) => { if (id === 'bus0') throw new Error('no shape'); return { solid: SHAPE, glass: null, shade: 0 }; } });
  assert.deepEqual([await broken.stand(8, 10, 0), broken.all.waits], [[null, 0], false], 'only the one is missing');
  assert.equal(broken.asked.filter(([id]) => id === 'bus0').length, 1, 'it is not asked for again and again');
});

test('the code for the buses is only loaded near a hub, and not again and again without a network', async (t) => {
  const warned = t.mock.method(console, 'warn', () => {}).mock, places = [{ own: { file: {} }, x: 0, z: 0, r: 50 }, { own: { file: { buses: [{ x: 30, z: 0 }] } }, x: 0, z: 0, r: 50 }];
  const buses = new Buses({ quality: HIGH, showDeep: false }, places, null);
  buses.update(500, 10, 0);
  assert.deepEqual([buses.coming, buses.missing(500, 0)], [false, false]);
  buses.world.showDeep = true;
  buses.update(100, 10, 0);
  assert.deepEqual([buses.coming, buses.missing(100, 0)], [false, false], 'below ground nobody sees them');
  buses.world.showDeep = false;
  buses.update(300, 10, 0);
  assert.deepEqual([buses.coming, buses.missing(300, 0), buses.missing(100, 0)], [true, false, true]);
  // Node cannot make the helper of the page: here that stands for a file that does not come.
  while (buses.coming) await soon();
  assert.equal(warned.callCount(), 1);
  buses.update(100, 10, 0);
  assert.deepEqual([buses.standing, buses.coming, buses.missing(100, 0)], [null, false, false], 'the light of a jump does not wait for it');
});
