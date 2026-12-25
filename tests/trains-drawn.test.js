// How the trains and the player get into the picture: every car that can be seen is there, where it is, and as little as possible is
// worked out and sent to the graphics chip for it. The real three.js draws them on a pretended chip (chip.js).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { chip } from './chip.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };
const { Avatar } = await import('../src/life/avatar.js');
const { peopleMaterials } = await import('../src/life/people.js');
const { buildCar } = await import('../src/transit/cars.js');
const { Network } = await import('../src/transit/network.js');
const { Trains, trainShapes } = await import('../src/transit/trains.js');
const { shared } = await import('../src/world/shade.js');
const { shortWay } = await import('../src/world/shortway.js');

const network = new Network(JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../public/data/transit.bin', import.meta.url)))));
for (const line of network.lines) for (const stops of line.stops) for (const stop of stops) stop.edge = {}; // as the stations do
const shapes = await trainShapes(network, { make: async (_, options) => buildCar(options) });

// The trains of the whole city at one level, and a camera.
function city({ shadows = false, seats = 12, windows = 60 } = {}) {
  const group = new THREE.Group(), world = { group, surface: { visible: true }, showDeep: true };
  const trains = new Trains(network, world, { view: 3000, lines: 1, seats, windows, shadows }, shapes);
  return { trains, group, world, camera: new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 4000) };
}

// The camera 1.7 m above the rails of a line, beside them, turned by so many degrees from the way along them.
function stand(camera, line, s, beside, turn) {
  const a = [0, 0, 0], b = [0, 0, 0], path = line.paths[0];
  path.at(s, a);
  path.at(s + 5, b);
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l;
  camera.position.set(a[0] - dz * beside, a[1] + 1.7, a[2] + dx * beside);
  camera.rotation.set(0, Math.atan2(-dx, -dz) + (turn * Math.PI) / 180, 0, 'YXZ');
  camera.updateMatrixWorld();
}

const spots = network.lines.flatMap((line) => [0.12, 0.5, 0.83].flatMap((share, i) => [0, 60, 150, 270].map((turn) => ({ line, s: line.paths[0].length * share, beside: [6, -9, 25][i], turn, clock: 7.6 * 3600 + i * 1234 + turn }))));

// The cars that are drawn: place counted from the camera, direction, slope, doors, lamps and colour, from the lists as the chip reads them.
function drawn(group) {
  const cars = [];
  group.traverse((m) => {
    if (!m.isMesh || !m.visible || m.renderOrder) return; // the glass has the same cars
    const { aAt, aTilt, aTint } = m.geometry.attributes;
    for (let i = 0; i < m.geometry.instanceCount; i++) {
      cars.push([aAt.getX(i), aAt.getY(i), aAt.getZ(i), aAt.getW(i), aTilt.getX(i), aTilt.getY(i), aTilt.getZ(i), aTilt.getW(i), aTint.getX(i) * 255, aTint.getY(i) * 255, aTint.getZ(i) * 255]);
    }
  });
  return cars;
}

// Looks from one spot after the other.
function* looks(trains, camera) {
  for (const { line, s, beside, turn, clock } of spots) {
    network.clock = clock;
    stand(camera, line, s, beside, turn);
    trains.update(camera);
    yield `at ${line.id} ${s.toFixed(0)}, ${turn} degrees`;
  }
}

// Every car that is not too far away. q: where it is, x, y, z: the same counted from the camera.
function* near(trains, { position: eye }) {
  for (const l of network.lines) for (let k = 0; k < l.count; k++) {
    const t = network.train(l, k, {});
    for (let c = 0; c < l.cars; c++) {
      const q = trains.car(l, t, c), x = q.x - eye.x, y = q.y - eye.y, z = q.z - eye.z;
      if (Math.hypot(x, z) < trains.view - 200) yield { l, t, c, q, x, y, z, name: `${l.id}, train ${k}, car ${c}, ${Math.hypot(x, y, z).toFixed(0)} m from the camera` };
    }
  }
}
const mineOf = (cars, { x, y, z }) => cars.find((o) => Math.abs(o[0] - x) < 0.01 && Math.abs(o[1] - y) < 0.01 && Math.abs(o[2] - z) < 0.01);

test('every car that can be seen is drawn where it is', () => {
  const { trains, group, camera } = city(), view = new THREE.Frustum(), at = new THREE.Vector3(), clip = new THREE.Matrix4();
  let seen = 0;
  for (const where of looks(trains, camera)) {
    const cars = drawn(group);
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const car of near(trains, camera)) {
      const { l, t, c, q, name } = car, ends = [-0.5, 0, 0.5].map((e) => at.clone().set(q.x + q.c * e * l.carLen, q.y + 2, q.z + q.s * e * l.carLen));
      if (!ends.some((p) => view.containsPoint(p))) continue;
      seen++;
      const mine = mineOf(cars, car), last = c === 0;
      assert.ok(mine, `${name} ${where}`);
      assert.ok(Math.abs(mine[3] - q.turn - (last ? Math.PI : 0)) < 1e-4 && Math.abs(mine[4] - (last ? -q.slope : q.slope)) < 1e-4, 'its direction');
      assert.equal(mine[7], last ? -1 : 1, 'its lamps');
      const open = t.doors ? 1 - (1 - t.doors) ** 2 : 0, side = t.stop?.side ?? 0, left = side < 0 ? open : 0, right = side > 0 ? open : 0;
      assert.ok(Math.abs(mine[5] - (last ? right : left)) < 1e-5 && Math.abs(mine[6] - (last ? left : right)) < 1e-5, 'its doors');
      assert.deepEqual(mine.slice(8).map(Math.round), [l.tint >> 16, (l.tint >> 8) & 255, l.tint & 255], 'its colour');
    }
  }
  assert.ok(seen > 300, `${seen} cars`);
});

test('a train is only left out as a whole when none of its cars counts, also not for its shadow', () => {
  for (const shadows of [false, true]) {
    const { trains, group, camera } = city({ shadows }), around = shadows ? 13.9 : 2.9; // metres beside a car, a little less than update() takes
    let counted = 0;
    for (const where of looks(trains, camera)) {
      const cars = drawn(group);
      for (const car of near(trains, camera)) {
        if (!trains.seen.has(car.x, car.y + 1.8, car.z, car.l.carLen / 2 + around)) continue;
        counted++;
        assert.ok(mineOf(cars, car), `${car.name} ${where}${shadows ? ', with shadows' : ''}`);
      }
    }
    assert.ok(counted > 300, `${counted} cars`);
  }
});

test('the platforms and the sound know the trains wherever one looks', () => {
  const { trains, camera } = city(), at = [0, 0, 0];
  let there = 0, close = 0;
  for (const where of looks(trains, camera)) {
    let least = Infinity;
    for (const line of network.lines) for (let k = 0; k < line.count; k++) {
      const { stop, next, doors, d, s } = network.train(line, k, {}), name = `${line.id}, train ${k}, ${where}`;
      line.paths[d].at(s, at);
      const far = Math.hypot(at[0] - camera.position.x, at[2] - camera.position.z);
      least = Math.min(least, far);
      if (stop) {
        there++;
        const found = trains.standing({ stops: [stop] });
        assert.deepEqual([found?.k, found?.doors], [k, doors], `${name}: it stands there`);
      }
      if (next && far < line.cars * line.carLen) {
        close++;
        assert.equal(next.edge.busy, trains.frame, `${name}: it comes or goes`);
      }
    }
    if (least < trains.view) assert.ok(Math.abs(trains.nearest?.d - least) < 1e-6, `the nearest train ${where}`);
  }
  assert.ok(there > 300 && close > 5, `${there} trains at a platform, ${close} close by`);
});

// Pictures of a group alone, on a pretended chip. move: what happens before each of them. Gives for every picture after the
// second how often three.js had to draw a thing itself, how often numbers were sent, how many bytes, and how many shapes and cars there were.
function pictures(group, camera, move, count = 6) {
  const { gl, canvas } = chip(), renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, depth: false }), scene = new THREE.Scene(), out = [];
  let now = null;
  const { renderBufferDirect } = renderer, { bufferSubData: send, bufferData, bindBuffer } = gl, held = new Map(); // held: a list of the page -> what the chip has of it
  let bound = null;
  gl.bindBuffer = (target, b) => bindBuffer(target, (bound = b));
  gl.bufferData = (target, data, use) => { bufferData(target, data, use); held.set(data, bound); };
  renderer.renderBufferDirect = (...args) => { now.long++; renderBufferDirect(...args); };
  gl.bufferSubData = (target, at, data, from = 0, n = data.length - from) => { now.sent++; now.bytes += n * data.BYTES_PER_ELEMENT; send(target, at, data, from, n); };
  shortWay(renderer, shared);
  // As in the game: into a picture of its own, and with the shadows of far houses.
  renderer.setRenderTarget(new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType }));
  shared.uFarShadow.value ??= Object.assign(new THREE.DepthTexture(4, 4), { compareFunction: THREE.LessEqualCompare, needsUpdate: true });
  scene.add(group);
  for (let i = 0; i < count; i++) {
    move(i);
    now = { long: 0, sent: 0, bytes: 0 };
    renderer.render(scene, camera);
    now.shapes = 0;
    group.traverse((m) => {
      if (!m.isMesh || !m.visible) return;
      if (!m.renderOrder) now.shapes++;
      const { attributes: { aAt }, instanceCount } = m.geometry, n = instanceCount * aAt?.data?.stride;
      if (n) assert.deepEqual(held.get(aAt.data.array).data.slice(0, n), aAt.data.array.slice(0, n), `picture ${i}: the chip has other numbers than the page`);
    });
    out.push(Object.assign(now, { cars: drawn(group).length }));
  }
  return out.slice(2); // three.js sets everything up in the first two
}

// Pictures of a train of every line that is in front of the camera.
const meetings = network.lines.map((line) => {
  for (let clock = 8 * 3600; ; clock += 7) {
    network.clock = clock;
    const t = network.train(line, 0, {});
    if (t.d === 0 && t.s > 400 && t.s < line.paths[0].length - 400) return { line, clock, s: t.s - 60 };
  }
});

function meet({ line, clock, s }) {
  const { trains, group, camera } = city();
  network.clock = clock;
  return pictures(group, camera, () => {
    network.clock += 1 / 30;
    stand(camera, line, s, 6, 0);
    trains.update(camera);
  });
}

test('the numbers of all cars with the same shape are sent to the chip in one go, and only those', () => {
  for (const place of meetings) {
    const { line } = place;
    for (const { sent, bytes, shapes, cars } of meet(place)) {
      assert.ok(cars > 1, `${line.id}: ${cars} cars`);
      assert.ok(sent <= shapes, `${line.id}: sent ${sent} times for ${shapes} shapes`);
      assert.ok(bytes <= cars * 48, `${line.id}: ${bytes} bytes for ${cars} cars`);
    }
  }
});

test('the chip has the numbers of every car that is drawn, also when more of them come into view', () => {
  const { trains, group, camera } = city(), look = looks(trains, camera), counts = pictures(group, camera, () => look.next(), spots.length).map((p) => p.cars);
  assert.ok(counts.filter((n, i) => n > (counts[i - 1] ?? n)).length > 10, `cars: ${counts}`);
});

test('trains are drawn the quick way', () => {
  for (const place of meetings) for (const { long, shapes } of meet(place)) assert.equal(long, 0, `${place.line.id}: three.js drew ${long} things itself, for ${shapes} shapes`);
});

test('the player is drawn the quick way', () => {
  const group = new THREE.Group(), camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 4000), avatar = new Avatar(group, peopleMaterials().light, { shadows: false, plain: true });
  const p = { x: 0, y: 0, z: -4, turn: 0, step: 0, stride: 1, sit: 0, air: 0, speed: 1.7, vy: 0, high: 0 };
  for (const { long, shapes } of pictures(group, camera, () => { p.x += 0.05; p.step += 0.2; avatar.draw(p, 1 / 30); })) {
    assert.equal(shapes, 1);
    assert.equal(long, 0, 'three.js drew them itself');
  }
});

test('nothing is worked out for the cars of a train that is out of sight', () => {
  const { trains, camera } = city(), { car } = trains, asked = new Map(), { train } = network;
  let now = null;
  network.train = (line, k, out) => { now = `${line.id} ${k}`; return train.call(network, line, k, out); };
  trains.car = (line, t, c, out) => {
    const q = car.call(trains, line, t, c, out), x = q.x - camera.position.x, y = q.y + 1.8 - camera.position.y, z = q.z - camera.position.z;
    if (!asked.has(now)) asked.set(now, []);
    asked.get(now).push(trains.seen.has(x, y, z, line.carLen / 2 + 3));
    return q;
  };
  let all = 0, none = 0;
  try {
    for (const _ of looks(trains, camera)) {
      for (const cars of asked.values()) {
        all++;
        if (!cars.includes(true)) none++;
      }
      asked.clear();
    }
  } finally {
    delete network.train;
  }
  assert.ok(all > 100, `${all} trains`);
  assert.ok(none / all < 0.05, `the cars of ${all} trains were looked at, and of ${none} of them none could be seen`);
});
