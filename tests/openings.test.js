// The stairs of all stations below ground are open: no path, pavement or street of the map lies over them, and beside
// them nothing is missing.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { createCanvas } from '@napi-rs/canvas';
import { fileOf, takeTile } from '../shared/pack.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Network } from '../src/transit/network.js';
import { Stations } from '../src/transit/stations.js';
import { cutOut } from '../src/world/cut.js';
import { buildRoads } from '../src/world/roads.js';
import { decode } from '../src/world/tile.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packs = new Set(grid.files), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));

// The openings as the game makes them.
function openings(plain) {
  const world = { terrain, tiles: new Map(), holes: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {}, solids: { pits: [], add: () => ({}) } };
  const stations = new Stations(network, world, { keepClear() {} }, { plain, shadows: false, shells: 100, halls: 100 });
  return { holes: world.holes, exits: stations.list.filter((s) => s.st.kind === 'under').flatMap((s) => s.exits.map((e) => ({ ...e, station: s.name }))) };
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
