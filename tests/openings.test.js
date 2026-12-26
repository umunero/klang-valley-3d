// The stairs of all stations below ground are open: no path, pavement or street of the map lies over them, and beside
// them nothing is missing. Where stairs come up inside a house, the ground itself is cut exactly.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { DOMMatrix, createCanvas } from '@napi-rs/canvas';
import { fileOf, takeTile } from '../shared/pack.js';
import { toWorld } from '../shared/station.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Network } from '../src/transit/network.js';
import { Stations } from '../src/transit/stations.js';
import { cutOut } from '../src/world/cut.js';
import { makeTile } from '../src/world/make.js';
import { groundMesh } from '../src/world/paint.js';
import { buildRoads } from '../src/world/roads.js';
import { beyond, decode } from '../src/world/tile.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };
globalThis.DOMMatrix ??= DOMMatrix;

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packs = new Set(grid.files), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));

// The openings as the game makes them.
function openings(plain) {
  const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), bare: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, solids: { pits: [], add: () => ({}) } };
  const stations = new Stations(network, world, { keepClear() {} }, { plain, shadows: false, shells: 100, halls: 100 });
  return { holes: world.holes, cuts: world.cuts, bare: world.bare, exits: stations.list.filter((s) => s.st.kind === 'under').flatMap((s) => s.exits.map((e) => ({ ...e, station: s.name }))) };
}

const flatParts = ({ pos, idx, high = 0 }) => {
  const out = [];
  for (let i = high; i < idx.length; i += 3) out.push([0, 1, 2].map((k) => [pos[idx[i + k] * 3], pos[idx[i + k] * 3 + 2], pos[idx[i + k] * 3 + 1]]));
  return out;
};
// edge: how far outside its edges still counts as over it, in square metres. The seams of the cut count as closed.
const over = (x, z, [a, b, c], edge = -1e-3) => {
  const side = (p, q) => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]), u = side(a, b), v = side(b, c), w = side(c, a);
  return (u > -edge && v > -edge && w > -edge) || (u < edge && v < edge && w < edge);
};
const area = (parts) => parts.reduce((sum, [a, b, c]) => sum + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2, 0);

for (const plain of [false, true]) {
  test(`nothing lies over the stairs of any station below ground${plain ? ', on weak devices too' : ''}`, () => {
    const { holes, exits } = openings(plain);
    let covered = 0;
    for (const [key, rings] of holes) {
      const [tx, tz] = key.split('_').map(Number);
      const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, packs)}.bin`), tx, tz))), tx, tz);
      const { mesh } = buildRoads(tile, terrain, 2, null, plain), before = flatParts(mesh), tall = mesh.idx.slice(0, mesh.high);
      cutOut(mesh, rings);
      const after = flatParts(mesh), corners = mesh.pos.length / 3;
      assert.deepEqual(mesh.idx.slice(0, mesh.high), tall, 'raised roads stay as they are');
      assert.ok(mesh.pos.every(Number.isFinite) && mesh.idx.every((i) => i < corners) && mesh.dir.length === corners * 4 && mesh.a.length === corners * 4);
      assert.ok(area(after) <= area(before) + 0.01 && area(before) - area(after) < rings.length * 80, `${key}: ${area(before) - area(after)} m2 are gone`);
      for (const e of exits) {
        const c = Math.cos(e.a), s = Math.sin(e.a), at = (x, z) => [e.x + c * x - s * z - tile.ox, e.z + s * x + c * z - tile.oz];
        const near = (parts) => parts.filter((t) => t.some(([x, z]) => Math.hypot(x - (e.x - tile.ox), z - (e.z - tile.oz)) < 200));
        const [x0, z0] = at(0, 0);
        if (x0 < -10 || z0 < -10 || x0 > 1010 || z0 > 1010) continue;
        const [was, is] = [near(before), near(after)];
        let hit = false;
        for (let x = -3.2; x < 3.8; x += 0.35) {
          for (let z = -1.3; z <= 1.31; z += 0.325) {
            const p = at(x, z);
            hit ||= was.some((t) => over(...p, t));
            assert.ok(!is.some((t) => over(...p, t)), `something lies over the stairs of ${e.station} ${e.name}`);
          }
        }
        if (hit) covered++;
        // Beside the walls everything is as it was.
        for (let x = -7; x <= 7; x += 0.7) {
          for (const z of [-2.6, 2.6]) {
            const p = at(x, z), h = (parts, edge) => parts.some((t) => area([t]) > 1e-3 && over(...p, t, edge));
            assert.ok(!h(was) || h(is, 1e-3), `a gap beside the stairs of ${e.station} ${e.name}`);
          }
        }
      }
    }
    console.log(`${exits.length} exits, ${covered} had something over the stairs`);
    assert.ok(covered > 20);
  });
}

test('the ground is cut exactly where stairs come up inside a house, on every device', () => {
  const { cuts, holes } = openings(false);
  assert.ok(cuts.size, 'there are such stairs');
  for (const [key, rings] of cuts) {
    const [tx, tz] = key.split('_').map(Number), tile = { ox: tx * 1000, oz: tz * 1000 };
    const whole = flatParts(groundMesh(tile, terrain)), mesh = groundMesh(tile, terrain, rings), left = flatParts(mesh), corners = mesh.pos.length / 3;
    assert.ok(mesh.pos.every(Number.isFinite) && mesh.idx.every((i) => i < corners) && mesh.dir.length === corners * 4);
    const at = (parts, x, z) => parts.filter((t) => over(x, z, t)).map(([a, b, c]) => {
      const n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), u = ((x - a[0]) * (c[1] - a[1]) - (z - a[1]) * (c[0] - a[0])) / n, v = ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / n;
      return a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
    });
    let gone = 0;
    for (const ring of rings) {
      const c = [0, 1, 2, 3].map((i) => [ring[i * 2], ring[i * 2 + 1]]), [o, p, , q] = c, l = Math.hypot(p[0] - o[0], p[1] - o[1]), w = Math.hypot(q[0] - o[0], q[1] - o[1]);
      // On the edge of a tile hangs a curtain, which would stay in the opening. Nobody needs that so far.
      assert.ok(c.every((r) => r.every((n) => n > 1 && n < 999)), 'an opening on the edge of a tile');
      gone += l * w;
      for (let a = -3; a <= l + 3; a += 0.31) {
        for (let b = -3; b <= w + 3; b += 0.29) {
          const x = o[0] + ((p[0] - o[0]) * a) / l + ((q[0] - o[0]) * b) / w, z = o[1] + ((p[1] - o[1]) * a) / l + ((q[1] - o[1]) * b) / w;
          const out = Math.max(-a, a - l, -b, b - w), is = at(left, x, z);
          if (out < -0.005) assert.deepEqual(is, [], 'the ground sticks into the stairs');
          else if (out > 0.005) assert.ok(is.length && is.every((h) => Math.abs(h - at(whole, x, z)[0]) < 0.01), `the ground is missing ${out.toFixed(2)} m beside the stairs`);
        }
      }
      // The picture of the ground has one dot for a metre or two: a hole painted there has a soft edge, which looks like water.
      for (const painted of holes.get(key) ?? []) for (let i = 0; i < painted.length; i += 2) assert.ok(Math.hypot(painted[i] - o[0], painted[i + 1] - o[1]) > 12, 'the opening is painted as well');
    }
    assert.ok(Math.abs(area(whole) - area(left) - gone) < 0.1, `${(area(whole) - area(left)).toFixed(2)} m2 are gone, not ${gone.toFixed(2)}`);
    // No corner lies on the edge of another triangle, or the sky shines through there in single dots.
    const all = left.flat();
    for (const t of left) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [t[k], t[(k + 1) % 3]], dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz);
        for (const p of all) {
          const s = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / long, off = Math.abs((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / long;
          assert.ok(s < 0.002 || s > long - 0.002 || off > 5e-4, `a corner at ${p.map((n) => n.toFixed(2))} on the edge of another triangle`);
        }
      }
    }
  }
});

test('where a station paves the street itself, the pavement of the map is gone and the ground stays', () => {
  // At Masjid Jamek the pavement goes on into the house over the stairs, which begins at -34.85.
  const { bare } = openings(false), st = network.stations.find((q) => q.codes.AG === 'AG7'), key = [st.x, st.z].map((v) => Math.floor(v / 1000)).join('_'), [tx, tz] = key.split('_').map(Number);
  const made = (more) => {
    const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, packs)}.bin`), tx, tz))), tx, tz);
    const steps = makeTile(Object.assign(tile, { beyond: beyond([], tile) }), { detail: 2, paint: 64, trees: 0.2, plain: false, ...more }, terrain);
    let at;
    do at = steps.next(); while (!at.done);
    return { roads: flatParts(at.value.roads), ground: flatParts(at.value.ground) };
  };
  const was = made({}), is = made({ bare: bare.get(key) }), at = (u, v) => { const [x, z] = toWorld(st, u, v); return [x - tx * 1000, z - tz * 1000]; }, lies = (parts, u, v) => parts.some((t) => over(...at(u, v), t));
  for (let u = -37.7; u < -34.6; u += 0.3) {
    for (let v = 8.75; v < 11.05; v += 0.25) assert.ok(lies(was.roads, u, v) && !lies(is.roads, u, v) && lies(is.ground, u, v), `${u.toFixed(1)}, ${v.toFixed(1)}`);
  }
  for (const [u, v] of [[-38.5, 9.8], [-36, 8], [-42, 11]]) assert.ok(!lies(was.roads, u, v) || lies(is.roads, u, v), `something is missing at ${u}, ${v}`);
  const gone = area(was.roads) - area(is.roads);
  assert.ok(gone > 7.5 && gone < 16, `${gone.toFixed(1)} m2 are gone: the opening has 7.9, and a footpath lies under a part of the pavement`);
});
