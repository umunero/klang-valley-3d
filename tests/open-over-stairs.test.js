// Over the stairs of every station below ground nothing of the map lies lower than 2.3 m: not the steps of a footbridge,
// a ramp or their rails. tests/openings.test.js looks at the flat streets and paths, this one at all of a tile.
// Run: node --test tests/open-over-stairs.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { DOMMatrix, createCanvas } from '@napi-rs/canvas';
import { fileOf, takeTile } from '../shared/pack.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Network } from '../src/transit/network.js';
import { Stations } from '../src/transit/stations.js';
import { makeTile } from '../src/world/make.js';
import { Solids } from '../src/world/solids.js';
import { beyond, decode } from '../src/world/tile.js';
import { around, inside } from './entrances.js';

globalThis.document ??= { createElement: () => createCanvas(1, 1) };
globalThis.DOMMatrix ??= DOMMatrix;

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packs = new Set(grid.files), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));

const world = { terrain, tiles: new Map(), holes: new Map(), cuts: new Map(), bare: new Map(), under: new Map(), surface: new THREE.Group(), group: new THREE.Group(), keepClear() {} };
world.solids = new Solids(world);
world.solids.add = () => ({});
const stations = new Stations(network, world, { keepClear() {} }, { plain: false, shadows: false, shells: 100, halls: 100 });
const exits = stations.list.filter((s) => s.st.kind === 'under').flatMap((s) => s.exits.map((e) => ({ ...e, station: s.name })));

const made = new Map();
function tileAt(tx, tz) {
  const key = `${tx}_${tz}`;
  if (!made.has(key)) {
    const tile = decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, packs)}.bin`), tx, tz))), tx, tz);
    const steps = makeTile(Object.assign(tile, { beyond: beyond([], tile) }), { detail: 2, paint: 64, trees: 0.2, holes: world.holes.get(key), cuts: world.cuts.get(key), bare: world.bare.get(key) }, terrain);
    let at;
    do at = steps.next(); while (!at.done);
    made.set(key, { ...at.value, ox: tile.ox, oz: tile.oz, roadsOfMap: tile.roads });
  }
  return made.get(key);
}

// What of the map lies at places of an entrance, x down its stairs and z to the right: { x, z, ground, heights }, in the world. The heights are those over the ground.
function mapAt(e) {
  const tile = tileAt(Math.floor(e.x / 1000), Math.floor(e.z / 1000)), { pos, idx } = tile.roads, c = Math.cos(e.a), s = Math.sin(e.a), parts = [];
  world.tiles = new Map([['one', tile]]);
  world.near = [tile];
  for (let i = 0; i < idx.length; i += 3) {
    const t = [0, 1, 2].map((k) => [pos[idx[i + k] * 3], pos[idx[i + k] * 3 + 1], pos[idx[i + k] * 3 + 2]]);
    if (t.some((p) => Math.hypot(p[0] + tile.ox - e.x, p[2] + tile.oz - e.z) < 80)) parts.push(t);
  }
  return (along, aside) => {
    const x = e.x + c * along - s * aside, z = e.z + s * along + c * aside, px = x - tile.ox, pz = z - tile.oz, ground = terrain.at(x, z), heights = [];
    for (const [a, b, d] of parts) {
      const det = (b[2] - d[2]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[2] - d[2]);
      if (Math.abs(det) < 1e-3) continue;
      const u = ((b[2] - d[2]) * (px - d[0]) + (d[0] - b[0]) * (pz - d[2])) / det, v = ((d[2] - a[2]) * (px - d[0]) + (a[0] - d[0]) * (pz - d[2])) / det;
      if (u >= 1e-3 && v >= 1e-3 && u + v <= 1 - 1e-3) heights.push(u * a[1] + v * b[1] + (1 - u - v) * d[1] - ground);
    }
    return { x, z, ground, heights };
  };
}

test('over the stairs of every station below ground nothing of the map is lower than 2.3 m, to see or to stand on', () => {
  const bad = [];
  for (const e of exits) {
    const at = mapAt(e);
    for (const [along, aside] of inside(e)) {
      const { x, z, ground, heights } = at(along, aside), where = `${e.station} ${e.name}: %, ${along.toFixed(1)}, ${aside.toFixed(1)}`;
      for (const h of heights) if (h < 2.25) bad.push(where.replace('%', `seen ${h.toFixed(1)} m up`));
      const floor = world.solids.floor(x, z, ground + 2, 0);
      if (floor > ground - 0.1) bad.push(where.replace('%', `one stands ${(floor - ground).toFixed(1)} m up`));
    }
  }
  assert.deepEqual([...new Set(bad)].slice(0, 12), []);
  assert.ok(exits.length > 60);
});

// At Pintu F of Bukit Bintang the pavement of the street went through the glass house, 9 cm above its floor.
test('where a glass house has a floor of its own no pavement of the map lies on it, and nobody walks as high as one', () => {
  let n = 0, lifted = 0;
  for (const e of exits.filter((q) => q.ways)) {
    const at = mapAt(e), [{ door, w }] = e.ways, { x1 } = around(e);
    for (let along = door + 0.05; along < x1; along += 0.3) for (let aside = -w + 0.05; aside < w; aside += 0.25) {
      const { x, z, ground, heights } = at(along, aside);
      n++;
      assert.deepEqual(heights.filter((h) => h < 2.25), [], `${e.name}: at ${along.toFixed(1)}, ${aside.toFixed(1)}`);
      assert.equal(world.solids.kerb(x, z, ground), 0, `${e.name}: the feet at ${along.toFixed(1)}, ${aside.toFixed(1)}`);
    }
    for (let along = door - 9; along < door; along += 0.5) for (let aside = -4; aside <= 4; aside++) { const { x, z, ground } = at(along, aside); lifted += world.solids.kerb(x, z, ground) > 0; }
  }
  assert.ok(n > 1000 && lifted > 5, `${n} places, and ${lifted} on pavements before the doors`);
});

test('no entrance cuts the stairs or the ramp of a footbridge in two', () => {
  const bad = [];
  for (const e of exits) {
    const { roadsOfMap, ox, oz } = tileAt(Math.floor(e.x / 1000), Math.floor(e.z / 1000)), c = Math.cos(e.a), s = Math.sin(e.a), { x0, x1, z0, z1 } = around(e);
    for (const { pts, lift, n, width } of roadsOfMap) {
      if (!lift) continue;
      for (let i = 1; i < n; i++) {
        const [ax, az, bx, bz] = [pts[i * 2 - 2] + ox - e.x, pts[i * 2 - 1] + oz - e.z, pts[i * 2] + ox - e.x, pts[i * 2 + 1] + oz - e.z], parts = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2) || 1;
        for (let k = 0; k <= parts; k++) {
          const x = ax + ((bx - ax) * k) / parts, z = az + ((bz - az) * k) / parts, h = lift[i - 1] + ((lift[i] - lift[i - 1]) * k) / parts;
          // The foot of the steps that lead to the entrance itself lies on the ground.
          if (h > 0.4 && h < 2.3 && Math.abs(c * x + s * z - (x0 + x1) / 2) < (x1 - x0) / 2 + 0.3 && Math.abs(c * z - s * x - (z0 + z1) / 2) < (z1 - z0 + width) / 2 + 0.3) bad.push(`${e.station} ${e.name}: a way ${h.toFixed(1)} m up`);
        }
      }
    }
  }
  assert.deepEqual([...new Set(bad)], []);
});
