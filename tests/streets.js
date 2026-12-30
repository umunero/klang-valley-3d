// Streets for the tests: some made up, and those of the real city, and what one sees of them from above and from below. For turns.test.js and junctions.test.js.

import fs from 'node:fs';
import zlib from 'node:zlib';
import { createCanvas } from '@napi-rs/canvas';
import { ROAD, ZEBRA } from '../shared/kinds.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { readTile } from '../src/world/make.js';
import { SURFACE } from '../src/world/roads.js';

globalThis.OffscreenCanvas ??= class { constructor(w, h) { return createCanvas(w, h); } };

export const flat = { at: () => 0 }, ASPHALT = new Set([SURFACE.road, SURFACE.junction, SURFACE.zebra]);

// A piece of a street from node a to node b of the map.
export const piece = (a, b, pts, more) => ({ cls: ROAD.tertiary, flags: 0, width: 7, lanes: 2, name: 0, a, b, ta: 0, tb: 0, n: pts.length / 2, lift: null, pts: Float32Array.from(pts), ...more });
export const tileOf = (roads, more) => ({ tx: 0, tz: 0, ox: 0, oz: 0, names: [''], roads, areas: [], rivers: [], buildings: [], trees: [], columns: [], beyond: { roads: [], buildings: [] }, ...more });

// The road material draws each kind of surface some millimetres higher than it is in the mesh, that the right one is on top: so many metres. See roadMaterial()
const shader = fs.readFileSync(new URL('../src/world/materials.js', import.meta.url), 'utf8'), [, layer] = shader.match(/float layer = (.*);/), [, much] = shader.match(/transformed\.y \+= layer \* ([\d.]+);/);
export const lifted = new Function('surface', 'cls', `return (${layer}) * ${much};`);

// What one sees from above at a place in the world: [height, surface, its kind of road or colour] of all that lies there, the highest first. meshes: [mesh, ox, oz]
export function above(...meshes) {
  const cells = new Map(), cell = (v) => Math.floor(v / 4);
  for (const [{ pos, idx, dir, a }, ox, oz] of meshes) {
    for (let i = 0; i < idx.length; i += 3) {
      const p = idx[i], q = idx[i + 1], r = idx[i + 2];
      if (dir[p * 4 + 1] < 100) continue; // it stands, or lies face down
      const f = [pos[p * 3] + ox, pos[p * 3 + 2] + oz, pos[q * 3] + ox, pos[q * 3 + 2] + oz, pos[r * 3] + ox, pos[r * 3 + 2] + oz, pos[p * 3 + 1], pos[q * 3 + 1], pos[r * 3 + 1], (a[p * 4 + 3] & 0xffff) >> 8, a[p * 4 + 3] & 15];
      if ((f[3] - f[1]) * (f[4] - f[0]) - (f[2] - f[0]) * (f[5] - f[1]) <= 0) continue; // one sees its back only
      const last = cell(Math.max(f[1], f[3], f[5]));
      for (let x = cell(Math.min(f[0], f[2], f[4])); x <= cell(Math.max(f[0], f[2], f[4])); x++) for (let z = cell(Math.min(f[1], f[3], f[5])); z <= last; z++) {
        const k = x * 65536 + z;
        if (cells.has(k)) cells.get(k).push(f);
        else cells.set(k, [f]);
      }
    }
  }
  return (x, z) => {
    const found = [];
    for (const [ax, az, bx, bz, cx, cz, ay, by, cy, kind, cls] of cells.get(cell(x) * 65536 + cell(z)) ?? []) {
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz), u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, w = 1 - u - v;
      if (u > -1e-4 && v > -1e-4 && w > -1e-4) found.push([u * ay + v * by + w * cy, kind, cls]);
    }
    return found.sort((p, q) => q[0] - p[0]);
  };
}

// The same from below, of one mesh: what lies there face down, the lowest first
export function below(mesh) {
  const at = above([{ ...mesh, dir: mesh.dir.map((v) => -v), idx: mesh.idx.map((_, i) => mesh.idx[i - (i % 3) + [0, 2, 1][i % 3]]) }, 0, 0]);
  return (x, z) => at(x, z).reverse();
}

// Is a place on a zebra crossing of these tiles, or so many metres beside it?
export function crossings(tiles, pad = 0) {
  const cells = new Map(), cell = (v) => Math.floor(v / 16);
  for (const { roads, ox, oz } of tiles) for (const { flags, lift, pts, n, width } of roads) for (let i = 1; i < n && flags & ZEBRA && !lift; i++) {
    const [ax, az, bx, bz] = [-2, -1, 0, 1].map((k) => pts[i * 2 + k] + (k % 2 ? oz : ox)), far = width / 2 + pad;
    for (let x = cell(Math.min(ax, bx) - far); x <= cell(Math.max(ax, bx) + far); x++) for (let z = cell(Math.min(az, bz) - far); z <= cell(Math.max(az, bz) + far); z++) {
      const k = x * 65536 + z;
      cells.set(k, [...(cells.get(k) ?? []), [ax, az, bx, bz, far]]);
    }
  }
  return (x, z) => (cells.get(cell(x) * 65536 + cell(z)) ?? []).some(([ax, az, bx, bz, far]) => {
    const l = Math.hypot(bx - ax, bz - az) || 1, along = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l;
    return along > -pad && along < l + pad && Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l < far;
  });
}

// ---------- the city ----------

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), files = new Set(grid.files), packed = zlib.gunzipSync(data('ground.bin'));
export const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const pack = (tx, tz) => ({ packed: takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz), tx, tz });

export const cityTile = (tx, tz) => readTile({ ...pack(tx, tz), around: [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => (x || z) && pack(tx + x, tz + z))).filter(Boolean) }, terrain);
