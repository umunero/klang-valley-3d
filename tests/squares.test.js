// Only what can be seen of a shape is drawn (src/world/sorting.js and squares.js). Here nothing may get lost: not while its triangles are sorted, and not when
// somebody looks at it from anywhere. And what nobody sees must mostly be left out, or it would be of no use.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { DOMMatrix, createCanvas } from '@napi-rs/canvas';
import { TILE, tileKey } from '../shared/geo.js';
import { Build } from '../src/world/build.js';
import { meshing } from '../src/world/built.js';
import { BLOCK, NETS, SINK, distance } from '../src/world/distance.js';
import { makeTile } from '../src/world/make.js';
import { along, curve, intoSquares } from '../src/world/sorting.js';
import { leaveOut, squared, watch } from '../src/world/squares.js';
import { beyond } from '../src/world/tile.js';
import { tileAt } from './map.js';
import { terrain } from './place.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };
globalThis.DOMMatrix ??= DOMMatrix;

const run = (steps) => {
  let at;
  do at = steps.next(); while (!at.done);
  return at.value;
};
// The same numbers every time.
function dice(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The corners of all triangles, sorted, so that two lists can be compared.
const triangles = (pos, idx, first = 0, last = idx.length) => Array.from({ length: (last - first) / 3 }, (_, t) => [0, 1, 2].map((k) => idx[first + t * 3 + k]).join(' ')).sort();

// Is what a list of squares says true? Every triangle lies in the box of all squares that it belongs to, and the squares in a square are all of it.
function sound({ from, to, next, box }, pos, idx, first, last, name) {
  assert.ok(from[0] === first && to[0] === last && next[0] === next.length, `${name}: the first square has everything`);
  for (let i = 0; i < next.length; i++) {
    let at = from[i];
    for (let k = i + 1; k < next[i]; k = next[k]) {
      assert.equal(from[k], at, `${name}: square ${k} follows the one before`);
      at = to[k];
    }
    assert.ok(next[i] === i + 1 || at === to[i], `${name}: the squares in square ${i} are all of it`);
    for (let c = from[i]; c < to[i]; c++) {
      for (let k = 0; k < 3; k++) assert.ok(Math.abs(pos[idx[c] * 3 + k] - box[i * 6 + k]) <= box[i * 6 + 3 + k], `${name}: a corner lies outside of the box of square ${i}`);
    }
  }
}

const view = new THREE.Frustum(), all = new THREE.Matrix4(), point = new THREE.Vector3();
let picture = 0;
// Looks at a mesh as three.js does before it draws it. Gives [corners drawn, corners of triangles that are surely in the picture]. low: how far points may sink.
function lookAt(mesh, camera, { gone = () => false, low = null } = {}) {
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  mesh.updateMatrixWorld(true);
  const { geometry: g } = mesh, renderer = { info: { render: { frame: ++picture } } };
  mesh.onBeforeRender(renderer, null, camera, g);
  const { index: { array: idx }, attributes: { position: { array: pos } }, parts, drawRange } = g, drawn = new Uint8Array(idx.length);
  let many = 0, end = 0;
  for (let i = 0; i < parts.n; i++) {
    const [at, n] = [parts.at[i * 2], parts.at[i * 2 + 1]];
    assert.ok(at >= end && n > 0 && n % 3 === 0 && at + n <= idx.length, 'the parts follow each other');
    drawn.fill(1, at, at + n);
    many += n;
    end = at + n;
  }
  assert.deepEqual([drawRange.start, drawRange.count], parts.n ? [parts.at[0], parts.at[1]] : [0, 0], 'three.js draws the first part');
  view.setFromProjectionMatrix(all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
  const { x, y, z } = mesh.position, [{ from, to }] = [g.squares];
  let seen = 0;
  for (let t = from[0]; t < to[0]; t += 3) {
    let inside = false;
    for (let c = 0; c < 3 && !inside; c++) {
      const v = idx[t + c] * 3;
      inside = view.containsPoint(point.set(pos[v] + x, pos[v + 1] + y, pos[v + 2] + z)) || (low && view.containsPoint(point.set(pos[v] + x, low[idx[t + c]] + y, pos[v + 2] + z)));
    }
    if (gone(t)) assert.ok(!drawn[t], `the triangle at ${t} is drawn, but it should be gone`);
    else if (inside) {
      seen += 3;
      assert.ok(drawn[t], `the triangle at ${t} can be seen, but it is not drawn`);
    }
  }
  return [many, seen];
}

// Somebody on the street, on a roof or in the air, or the sun, which sees everything without getting smaller.
function cameras(roll, x, z, size) {
  const eye = new THREE.PerspectiveCamera(40 + roll() * 50, 0.5 + roll() * 1.6, 0.15, 200 + roll() * 6000), sun = new THREE.OrthographicCamera(-62, 62, 62, -62, 10, 700);
  eye._reversedDepth = roll() < 0.5;
  const px = x + (roll() - 0.5) * size, pz = z + (roll() - 0.5) * size, y = terrain.at(px, pz), high = [1.6, 1.6, 9, 60, 300][Math.floor(roll() * 5)], a = roll() * 7;
  eye.position.set(px, y + high, pz);
  eye.lookAt(px + Math.cos(a) * 10, y + high + (roll() - 0.5) * 8, pz + Math.sin(a) * 10);
  sun.position.set(px + 200 * (roll() - 0.5), y + 300, pz + 200 * (roll() - 0.5));
  sun.lookAt(px, y, pz);
  return [eye, sun];
}

test('the squares follow each other as neighbours, and a quarter of their list is a quarter of the place', () => {
  for (const side of [2, 4, 8, 16]) {
    const list = along(side), order = curve(side);
    assert.equal(new Set(order).size, side * side);
    for (const [i, [x, z]] of list.entries()) {
      assert.equal(order[z * side + x], i);
      if (i) assert.equal(Math.abs(x - list[i - 1][0]) + Math.abs(z - list[i - 1][1]), 1, `${side}: from square ${i - 1} to ${i} there is a jump`);
    }
    for (let wide = side; wide >= 1; wide /= 2) {
      for (let i = 0; i < list.length; i += wide * wide) {
        const part = list.slice(i, i + wide * wide), xs = part.map(([x]) => x), zs = part.map(([, z]) => z);
        assert.ok(Math.max(...xs) - Math.min(...xs) === wide - 1 && Math.max(...zs) - Math.min(...zs) === wide - 1, `${side}: ${wide * wide} squares from ${i} on are no square`);
      }
    }
  }
});

test('sorting loses nothing, keeps the order within a square, and leaves the rest of the list alone', () => {
  const roll = dice(5), pos = Float32Array.from({ length: 9000 * 3 }, (_, i) => [roll() * 400 - 50, roll() * 30, roll() * roll() * 300][i % 3]);
  for (let i = 0; i < 3000; i++) for (const k of [3, 6]) for (let a = 0; a < 3; a++) pos[i * 9 + k + a] = pos[i * 9 + a] + (roll() - 0.5) * 8;
  for (const [name, options] of [['all of it', {}], ['a part', { first: 900, last: 7200 }], ['a place that is smaller', { place: { x: 0, z: 0, size: 200 } }], ['a very small place', { place: { x: 20, z: 20, size: 1 } }]]) {
    const old = Uint16Array.from({ length: 9000 }, (_, i) => i), idx = old.slice(), { first = 0, last = 9000 } = options, squares = run(intoSquares({ pos, idx }, options));
    assert.deepEqual(triangles(pos, idx, first, last), triangles(pos, old, first, last), name);
    assert.deepEqual([...idx.subarray(0, first), ...idx.subarray(last)], [...old.subarray(0, first), ...old.subarray(last)], `${name}: the rest`);
    sound(squares, pos, idx, first, last, name);
    for (let i = 0; i < squares.next.length; i++) {
      if (squares.next[i] !== i + 1) continue;
      const wide = { 1: 3000, 200: 320 }[options.place?.size] ?? 200; // what reaches out of a place belongs to the squares at its edge
      assert.ok((squares.to[i] - squares.from[i]) / 3 <= wide, `${name}: square ${i} has ${(squares.to[i] - squares.from[i]) / 3} triangles`);
    }
  }
  // A square in which two triangles lie on each other: the later one stays the later one, or another one would be seen.
  const flat = Float32Array.from({ length: 60 * 9 }, (_, i) => [0, 1, 0, 2, 1, 0, 0, 1, 2][i % 9] + (Math.floor(i / 9) % 2 ? (i % 3 === 0) * 90 : 0)), idx = Uint16Array.from({ length: 180 }, (_, i) => i);
  run(intoSquares({ pos: flat, idx }));
  for (const side of [0, 1]) {
    const row = [...idx].filter((v) => Math.floor(v / 3) % 2 === side);
    assert.deepEqual(row, row.toSorted((a, b) => a - b));
  }
  assert.deepEqual(run(intoSquares({ pos: new Float32Array(0), idx: new Uint16Array(0) })).next.length, 0, 'nothing has no squares');
});

test('at Lot 10 nothing that can be seen is left out, and most of the rest is', () => {
  const tile = tileAt(-1, 1), out = run(makeTile(Object.assign(tile, { beyond: beyond([], tile) }), { detail: 2, paint: 64, trees: 0.2, plain: false }, terrain)), roll = dice(3);
  const things = [['ground', out.ground, out.ground.squares], ['houses', out.buildings, out.buildings.squares], ...out.roads.squares.map((squares, i) => [i ? 'streets' : 'raised streets', out.roads, squares])];
  assert.equal(things.length, 4);
  for (const [name, { pos, idx }, squares] of things) {
    sound(squares, pos, idx, squares.from[0], squares.to[0], name);
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setIndex(new THREE.BufferAttribute(idx, 1)), mesh = watch(new THREE.Mesh(squared(g, squares)));
    mesh.position.set(-TILE, 0, TILE);
    let drawn = 0, seen = 0, parts = 0;
    for (let i = 0; i < 150; i++) {
      for (const camera of cameras(roll, -500, 1500, 1100)) {
        const [a, b] = lookAt(mesh, camera);
        drawn += a;
        seen += b;
        parts += g.parts.n;
      }
    }
    const mean = Math.round(drawn / 900); // 300 looks, three corners each
    // Of a wall or a street that goes right through the picture no corner is seen.
    assert.ok(mean < seen / 900 * 1.5 + 600, `${name}: ${mean} triangles are drawn, but only ${Math.round(seen / 900)} seen`);
    assert.ok(parts / 300 < 4, `${name}: ${(parts / 300).toFixed(1)} parts for a picture`);
  }
});

test('what a station builds is sorted, but glass and what has several surfaces stays as it is', () => {
  const build = () => {
    const b = new Build();
    for (let i = 0; i < 900; i++) b.use(0x808080 + i).box((i % 30) * 6, (i % 30) * 6 + 2, 0, 3, Math.floor(i / 30) * 6, Math.floor(i / 30) * 6 + 2);
    return b;
  };
  const b = build(), old = Uint32Array.from(b.idx), solid = run(meshing(b, new THREE.MeshLambertMaterial())), pane = run(meshing(b, new THREE.MeshLambertMaterial({ transparent: true })));
  const { index: { array: idx }, attributes: { position: { array: pos } }, squares } = solid.geometry;
  assert.ok(squares.next.length > 20);
  sound(squares, pos, idx, 0, idx.length, 'a big part');
  assert.deepEqual(triangles(pos, idx), triangles(pos, old));
  assert.ok(pane.geometry.squares.next.length === 1 && pane.geometry.index.array.every((v, i) => v === old[i]), 'one can look through glass, so its order counts');
  const two = build();
  for (const _ of two.divide(1.5, (kind, above) => (above ? 1 : 0)));
  const parted = run(meshing(two, [new THREE.MeshLambertMaterial(), new THREE.MeshLambertMaterial()]));
  assert.ok(parted.geometry.squares.next.length === 1 && parted.geometry.groups.length === 2);
  const roll = dice(8);
  for (let i = 0; i < 60; i++) {
    for (const mesh of [solid, pane, parted]) {
      mesh.position.set(-500, terrain.at(-500, 1500), 1500);
      for (const camera of cameras(roll, -410, 1590, 260)) lookAt(mesh, camera);
    }
  }
});

test('the simple towers and the land far away: nothing is missing, and no tower stands where a tile is loaded', () => {
  const data = (path) => zlib.gunzipSync(fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url))), rows = JSON.parse(data('skyline.bin')), roll = dice(11);
  const { nets, land, towers } = distance({ grid: terrain, heights: terrain.h, rows });
  let count = 0;
  const keys = new Set();
  for (const { ox, oz, pos, idx, squares, tiles } of towers) {
    sound(squares, pos, idx, 0, idx.length, `towers at ${ox}, ${oz}`);
    count += idx.length / 30;
    for (let i = 0; i < tiles.length; i++) {
      assert.equal(!!tiles[i], squares.next[i] === i + 1, 'the smallest squares are map tiles');
      if (!tiles[i]) continue;
      assert.ok(!keys.has(tiles[i]), `${tiles[i]} is there twice`);
      keys.add(tiles[i]);
      for (let t = squares.from[i]; t < squares.to[i]; t += 30) {
        // The middle of a tower is the middle of its roof, which is what comes last.
        const roof = [...idx.subarray(t + 24, t + 27), idx[t + 29]], mid = (k, o) => roof.reduce((sum, v) => sum + pos[v * 3 + k], 0) / 4 + o;
        assert.equal(tileKey(Math.floor(mid(0, ox) / TILE + 1e-5), Math.floor(mid(2, oz) / TILE + 1e-5)), tiles[i], 'a tower belongs to the tile it stands on');
      }
    }
  }
  assert.equal(count, rows.length / 8, 'all towers are there');

  // Some tiles are loaded, others not, and that changes.
  const block = towers.reduce((a, b) => (a.idx.length > b.idx.length ? a : b)), { pos, idx, tiles, ox, oz } = block, squares = { ...block.squares, off: new Uint8Array(tiles.length) };
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setIndex(new THREE.BufferAttribute(idx, 1)), mesh = watch(new THREE.Mesh(squared(g, squares)));
  mesh.position.set(ox, 0, oz);
  const tileOf = (t) => tiles.findIndex((key, i) => key && t >= squares.from[i] && t < squares.to[i]), of = Array.from({ length: idx.length / 3 }, (_, t) => tileOf(t * 3));
  for (const share of [0, 0.1, 0.4, 0.8, 1]) {
    const loaded = new Set(tiles.filter((key) => key && roll() < share));
    leaveOut(squares, (i) => loaded.has(tiles[i]));
    for (let i = 0; i < 25; i++) for (const camera of cameras(roll, ox + BLOCK / 2, oz + BLOCK / 2, BLOCK)) lookAt(mesh, camera, { gone: (t) => loaded.has(tiles[of[t / 3]]) });
  }

  // The land sinks on slopes where detailed tiles begin.
  assert.equal(nets.length, NETS.length);
  for (const { x, z, pos: points, dir, squares: each } of land.filter((_, i) => i % 5 === 0)) {
    const low = Array.from({ length: points.length / 3 }, (_, i) => points[i * 3 + 1] - (SINK * Math.hypot(dir[i * 3], dir[i * 3 + 2])) / Math.max(dir[i * 3 + 1], 0.3));
    for (const [i, net] of nets.entries()) {
      sound(each[i], points, net, 0, net.length, `land at ${x}, ${z}, net ${i}`);
      const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(points, 3)).setIndex(new THREE.BufferAttribute(net, 1)), ground = watch(new THREE.Mesh(squared(shape, each[i])));
      for (let n = 0; n < 12; n++) lookAt(ground, cameras(roll, x, z, BLOCK * 1.3)[0], { low });
    }
  }
});
