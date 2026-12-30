// Where trains change the track, and where two tracks lie side by side: no train leaves the rails, nothing stands in its way, and nowhere one looks through the floor or
// past the walls into the sky. It cuts all tracks as they are drawn, square to the way of the trains. Run: node --test tests/crossing.test.js

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { createCanvas } from '@napi-rs/canvas';
import * as THREE from 'three';
import { fileOf, takeTile } from '../shared/pack.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { LOOKS } from '../src/transit/cars.js';
import { Network } from '../src/transit/network.js';
import { Tracks } from '../src/transit/track.js';
import { readTile } from '../src/world/make.js';
import { besideTracks, plantTrees } from '../src/world/plants.js';
import { buildRoads, columnSpots } from '../src/world/roads.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const grid = JSON.parse(data('ground.json')), packed = zlib.gunzipSync(data('ground.bin'));
const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
const network = new Network(JSON.parse(zlib.gunzipSync(data('transit.bin'))));
const strips = []; // what the tracks keep clear of trees and lamps
const world = { surface: new THREE.Group(), group: new THREE.Group(), terrain, keepClear: (...strip) => strips.push(strip), finished() {}, rails: new Map(), under: new Map(), solids: { add: (x, z, r, walls) => walls, remove() {} } };
const tracks = new Tracks(network, world, { shadows: false, view: 4300, lines: 1 }), laid = tracks.tracks.filter((t) => t.l !== tracks.beam);
const trains = network.lines.filter((line) => line.id !== 'MR').flatMap((line) => line.paths.map((path) => ({ name: `${line.id} to ${line.ends[path.dir]}`, line, path })));
const HALL = 3, WIDE = 4; // what is over a track, see track.js

// Things by squares of the map, each in all that it touches, so many metres around it as well.
class Squares {
  constructor(size, pad) { Object.assign(this, { size, pad, cells: new Map() }); }
  key(x, z) { return Math.floor(x / this.size) * 65536 + Math.floor(z / this.size); }
  add(what, xs, zs) {
    const of = (v) => Math.floor(v / this.size), [x0, x1, z0, z1] = [Math.min(...xs) - this.pad, Math.max(...xs) + this.pad, Math.min(...zs) - this.pad, Math.max(...zs) + this.pad];
    for (let x = of(x0); x <= of(x1); x++) for (let z = of(z0); z <= of(z1); z++) {
      const k = x * 65536 + z;
      if (this.cells.has(k)) this.cells.get(k).push(what);
      else this.cells.set(k, [what]);
    }
  }
  at(x, z) { return this.cells.get(this.key(x, z)) ?? []; }
}

const faces = new Squares(16, 8), rails = new Squares(20, 9), beams = new Squares(20, 9); // beams: the tracks of the monorail
for (const piece of tracks.pieces) {
  for (const _ of tracks.build(piece));
  for (const { geometry: { index, attributes: { position: a } }, position: o } of piece.built) {
    for (let i = 0; i < index.count; i += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => index.getX(i + k)), f = Float32Array.of(a.getX(p) + o.x, a.getY(p) + o.y, a.getZ(p) + o.z, a.getX(q) + o.x, a.getY(q) + o.y, a.getZ(q) + o.z, a.getX(r) + o.x, a.getY(r) + o.y, a.getZ(r) + o.z);
      faces.add(f, [f[0], f[3], f[6]], [f[2], f[5], f[8]]);
    }
  }
}
for (const t of tracks.tracks) for (let i = 1; i < t.x.length; i++) (t.l === tracks.beam ? beams : rails).add([t, i], [t.x[i - 1], t.x[i]], [t.z[i - 1], t.z[i]]);

// What a plane cuts that stands upright through a place, [ex, ez] along it: lines as [v, y, v, y], v metres along the plane, y over the place, not farther away than so many metres.
function cut([px, py, pz], ex, ez, far) {
  const out = [], u = [0, 0, 0], near = far > faces.pad ? [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((k) => faces.at(px + i * faces.size, pz + k * faces.size))) : faces.at(px, pz);
  for (const f of near) {
    for (let k = 0; k < 3; k++) u[k] = (f[k * 3] - px) * ez - (f[k * 3 + 2] - pz) * ex;
    if (u[0] > 0 === u[1] > 0 && u[1] > 0 === u[2] > 0) continue;
    const line = [];
    for (let k = 0; k < 3; k++) {
      const m = (k + 1) % 3, g = u[k] / (u[k] - u[m]);
      if (u[k] > 0 === u[m] > 0) continue;
      const on = (c) => f[k * 3 + c] + (f[m * 3 + c] - f[k * 3 + c]) * g;
      line.push((on(0) - px) * ex + (on(2) - pz) * ez, on(1) - py);
    }
    if (Math.min(line[0], line[2]) < far && Math.max(line[0], line[2]) > -far) out.push(line);
  }
  return out;
}
// Goes along the way of a train: at is the place on the rails, [dx, dz] ahead.
function* along(path, step) {
  const at = [0, 0, 0], next = [0, 0, 0];
  for (let s = 1; s < path.length - 1; s += step) {
    path.at(s, at);
    path.at(s + 0.5, next);
    const l = Math.hypot(next[0] - at[0], next[2] - at[2]) || 1;
    yield { s, at, dx: (next[0] - at[0]) / l, dz: (next[2] - at[2]) / l };
  }
}
const where = ([x, , z]) => `${x.toFixed(0)}, ${z.toFixed(0)}`;

test('trains stay on the rails, also where they change the track', () => {
  const off = [];
  for (const { name, path } of trains) for (const { at: [x, y, z] } of along(path, 3)) {
    let best = Infinity, high = 0;
    for (const [t, i] of rails.at(x, z)) {
      const dx = t.x[i] - t.x[i - 1], dz = t.z[i] - t.z[i - 1], f = Math.max(0, Math.min(1, ((x - t.x[i - 1]) * dx + (z - t.z[i - 1]) * dz) / (dx * dx + dz * dz))), far = Math.hypot(t.x[i - 1] + dx * f - x, t.z[i - 1] + dz * f - z), up = Math.abs(t.y[i - 1] + (t.y[i] - t.y[i - 1]) * f - y);
      if (up < 0.5 && far < best) [best, high] = [far, up];
    }
    if (best > 0.15 || high > 0.12) off.push(`${name} at ${where([x, y, z])}: ${best.toFixed(2)} m beside, ${high.toFixed(2)} m higher or lower`);
  }
  assert.deepEqual(off, []);
});

test('nothing that belongs to the tracks stands in the way of a train', () => {
  const HALF = 1.45, LOW = 0.25, HIGH = 3.6, found = [];
  for (const { name, path } of trains) for (const { s, at, dx, dz } of along(path, 3)) {
    if (s < 4 || path.length - s < 4) continue; // the buffer stop
    for (const [a, b, c, e] of cut(at, -dz, dx, HALF)) {
      let lo = 0, hi = 1;
      for (const [p, q, min, max] of [[a, c, -HALF, HALF], [b, e, LOW, HIGH]]) {
        if (Math.abs(q - p) < 1e-9) hi = p < min || p > max ? -1 : hi;
        else [lo, hi] = [Math.max(lo, Math.min((min - p) / (q - p), (max - p) / (q - p))), Math.min(hi, Math.max((min - p) / (q - p), (max - p) / (q - p)))];
      }
      if (lo >= hi) continue;
      found.push(`${name} at ${where(at)}: ${((a + c) / 2).toFixed(2)} m from the middle, ${((b + e) / 2).toFixed(1)} m over the rails`);
      break;
    }
  }
  assert.deepEqual(found, []);
});

test('two tracks side by side have a floor without a slit', () => {
  let looked = 0;
  const open = [];
  for (const t of laid) for (let i = 1; i < t.s.length; i++) {
    const deep = Math.max(t.kind[i - 1], t.kind[i]) === 2;
    if (t.crossing || (deep && t.part[i - 1] !== HALL)) continue;
    const at = ['x', 'y', 'z'].map((key) => (t[key][i - 1] + t[key][i]) / 2), dx = t.x[i] - t.x[i - 1], dz = t.z[i] - t.z[i - 1], l = Math.hypot(dx, dz);
    for (const side of [-1, 1]) {
      if (tracks.wallAt(t, i - 1, side)) continue;
      // How far is it to the other track on this side?
      const ex = (-dz / l) * side, ez = (dx / l) * side;
      let far = Infinity;
      for (const [u, k] of rails.at(at[0], at[2])) {
        if (u === t || u.crossing) continue;
        const a = (u.x[k - 1] - at[0]) * ez - (u.z[k - 1] - at[2]) * ex, b = (u.x[k] - at[0]) * ez - (u.z[k] - at[2]) * ex, g = a / (a - b);
        if (a > 0 === b > 0 || Math.abs(u.y[k - 1] + (u.y[k] - u.y[k - 1]) * g - at[1]) > 1) continue;
        const v = (u.x[k - 1] + (u.x[k] - u.x[k - 1]) * g - at[0]) * ex + (u.z[k - 1] + (u.z[k] - u.z[k - 1]) * g - at[2]) * ez;
        if (v > 0.4) far = Math.min(far, v);
      }
      if (far > 7.4) continue;
      looked++;
      let v = 0.3;
      for (const [a, b] of cut(at, ex, ez, far).filter((q) => Math.max(q[1], q[3]) < 1.3 && Math.min(q[1], q[3]) > -2.2).map((q) => [Math.min(q[0], q[2]), Math.max(q[0], q[2])]).sort((p, q) => p[0] - q[0])) {
        if (a > v + 0.03) break;
        v = Math.max(v, b);
      }
      if (v < far - 0.03) open.push(`${network.lines[t.l].id} ${t.d} at ${where(at)}, ${v.toFixed(2)} of ${far.toFixed(2)} m`);
    }
  }
  assert.ok(looked > 40000, `only ${looked} places`);
  assert.deepEqual(open, []);
});

test('where the ground is open over the tracks, something of them lies there', () => {
  const STEP = 0.25, SUNKEN = 2, low = new Squares(4, 0), open = new Map();
  let looked = 0;
  for (const f of new Set([...faces.cells.values()].flat())) {
    if (Math.abs((f[3] - f[0]) * (f[8] - f[2]) - (f[6] - f[0]) * (f[5] - f[2])) < 1e-4) continue; // it stands upright
    const up = [f[1], f[4], f[7]].map((y) => y - terrain.at(f[0], f[2]));
    if (Math.max(...up) > -9 && Math.min(...up) < 2.8) low.add(f, [f[0], f[3], f[6]], [f[2], f[5], f[8]]);
  }
  const over = (f, x, z) => {
    const side = (a, b) => (f[b] - f[a]) * (z - f[a + 2]) - (x - f[a]) * (f[b + 2] - f[a + 2]), p = side(0, 3), q = side(3, 6), r = side(6, 0);
    return Math.min(p, q, r) >= -0.02 || Math.max(p, q, r) <= 0.02;
  };
  for (const [key, rings] of world.rails) for (const ring of rings) {
    const [tx, tz] = key.split('_').map((v) => v * 1000), n = ring.length, [x0, x1, z0, z1] = [0, 0, 1, 1].map((k, i) => Math[i % 2 ? 'max' : 'min'](...ring.filter((_, m) => m % 2 === k)));
    for (let x = Math.ceil(Math.max(0, x0) / STEP) * STEP; x < Math.min(1000, x1); x += STEP) for (let z = Math.ceil(Math.max(0, z0) / STEP) * STEP; z < Math.min(1000, z1); z += STEP) {
      let inside = false;
      for (let i = 0, j = n - 2; i < n; j = i, i += 2) if (ring[i + 1] > z !== ring[j + 1] > z && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) inside = !inside;
      if (!inside) continue;
      looked++;
      const [X, Z] = [x + tx, z + tz];
      if (low.at(X, Z).some((f) => over(f, X, Z)) || rails.at(X, Z).some(([t, i]) => t.part[i - 1] === SUNKEN)) continue; // in a station half below the ground: its platforms
      const spot = `${Math.round(X / 2) * 2}, ${Math.round(Z / 2) * 2}`;
      open.set(spot, (open.get(spot) ?? 0) + 1);
    }
  }
  assert.ok(looked > 4e6, `only ${looked} places`);
  assert.deepEqual([...open].filter(([, many]) => many * STEP * STEP > 0.2).map(([spot, many]) => `${spot}: ${(many * STEP * STEP).toFixed(2)} square metres`), []);
});

test('in a tunnel, and in the wide hall where a train changes the track, there is a wall, a floor or a ceiling whichever way one looks', () => {
  const holes = [];
  let looked = 0, wide = 0;
  for (const { name, path } of trains) for (const { at, dx, dz } of along(path, 4)) {
    const on = rails.at(at[0], at[2]).filter(([t, i]) => {
      const u0 = (t.x[i - 1] - at[0]) * dx + (t.z[i - 1] - at[2]) * dz, u1 = (t.x[i] - at[0]) * dx + (t.z[i] - at[2]) * dz, f = u0 / (u0 - u1);
      return u0 > 0 !== u1 > 0 && Math.hypot(t.x[i - 1] + (t.x[i] - t.x[i - 1]) * f - at[0], t.z[i - 1] + (t.z[i] - t.z[i - 1]) * f - at[2]) < 0.2 && Math.abs(t.y[i] - at[1]) < 1;
    });
    if (!on.length || on.some(([t, i]) => Math.max(t.kind[i - 1], t.kind[i]) < 2 || t.part[i - 1] === HALL)) continue; // the station closes its hall itself
    looked++;
    if (on.some(([t, i]) => t.part[i - 1] === WIDE)) wide++;
    const lines = cut(at, -dz, dx, 16), EYE = 2.4;
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12 + 0.05, c = Math.cos(a), s = Math.sin(a);
      const met = lines.some(([v0, y0, v1, y1]) => {
        const p = v0 * s - (y0 - EYE) * c, q = v1 * s - (y1 - EYE) * c, f = p / (p - q);
        return p > 0 !== q > 0 && (v0 + (v1 - v0) * f) * c + (y0 + (y1 - y0) * f - EYE) * s > 0;
      });
      if (!met) { holes.push(`${name} at ${where(at)}, looking ${Math.round((a * 180) / Math.PI)}°`); break; }
    }
  }
  assert.ok(looked > 10000 && wide > 10, `only ${looked} places in tunnels, ${wide} in the hall`);
  assert.deepEqual(holes, []);
});

test('where the wall of a cutting goes on as the low wall of an open track, nobody looks below the ground between the two', () => {
  const holes = [];
  let ends = 0;
  for (const t of laid) for (let k = 1; k < t.x.length - 1; k++) for (const side of [-1, 1]) {
    if (tracks.wallAt(t, k - 1, side) + tracks.wallAt(t, k, side) !== 3) continue;
    ends++;
    const v = 2.47 * side, closed = cut([t.x[k] - t.dz[k] * v, t.y[k], t.z[k] + t.dx[k] * v], t.dx[k], t.dz[k], 0.3).filter(([a, , b]) => Math.abs(a) < 0.02 && Math.abs(b) < 0.02).flatMap(([, y, , z]) => [y, z]);
    if (!(Math.min(...closed) < -0.3 && Math.max(...closed) > 0.7)) holes.push(`${network.lines[t.l].id} ${t.d} at ${where([t.x[k], 0, t.z[k]])}`);
  }
  assert.ok(ends > 200, `only ${ends} such ends`);
  assert.deepEqual(holes, []);
});

test('no column stands on the rails, also not of another bridge, and no beam on top of one hangs too low over them', async () => {
  const files = new Set(grid.files), found = [], tiles = new Set(network.lines.flatMap(({ paths }) => paths).flatMap(({ x, z }) => Array.from(x, (v, i) => `${Math.floor(v / 1000)},${Math.floor(z[i] / 1000)}`)));
  const all = (x, z) => [...rails.at(x, z), ...beams.at(x, z)], train = (l) => ({ low: 0.2, ...LOOKS[network.lines[l].id === 'SP' ? 'AG' : network.lines[l].id] }); // the monorail reaches below the top of its beam
  const on = ([t, n], x, z) => { // how far a place is from the middle of a track, and how high the rails are there
    const dx = t.x[n] - t.x[n - 1], dz = t.z[n] - t.z[n - 1], f = Math.max(0, Math.min(1, ((x - t.x[n - 1]) * dx + (z - t.z[n - 1]) * dz) / (dx * dx + dz * dz)));
    return [Math.hypot(t.x[n - 1] + dx * f - x, t.z[n - 1] + dz * f - z), t.y[n - 1] + (t.y[n] - t.y[n - 1]) * f];
  };
  let looked = 0, odd = 0;
  for (const [tx, tz] of [...tiles].map((t) => t.split(',').map(Number))) {
    const tile = await readTile({ packed: takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz), tx, tz }, terrain), spots = columnSpots(tile), c = tile.columns;
    for (let i = 0, k = 0; i < c.length; i += 6) {
      const top = terrain.at(c[i] / 10 + tile.ox, c[i + 1] / 10 + tile.oz) + c[i + 2] / 10;
      for (let feet = c[i + 5] > 0 ? 2 : 1; feet; feet--, k += 3) {
        const [x, z, r] = [spots[k] + tile.ox, spots[k + 1] + tile.oz, spots[k + 2]], low = terrain.at(x, z) - 0.5;
        looked++;
        let own = Infinity;
        for (const p of all(x, z)) {
          const [far, y] = on(p, x, z), { l, d } = p[0];
          if (far < 1.4 + r * 0.9 && top > y + train(l).low + 0.05 && low < y + 3.5) found.push(`${network.lines[l].id} ${d}: a column at ${x.toFixed(1)}, ${z.toFixed(1)}, ${far.toFixed(1)} m from the middle`);
          if (l !== tracks.beam && far < 3 && Math.abs(top - y + 1.9) < Math.abs(own)) own = top - y + 1.9;
        }
        if (Math.abs(own) > 0.5 && Math.abs(own) < 3) odd++;
      }
      // The beam: 1.35 m high, across the way that lies on it, see "Columns under flyovers" in src/world/roads.js
      const r = spots[k - 1], legs = c[i + 5] / 10, reach = legs > 0 ? legs + r + 0.4 : Math.max(r + 0.2, c[i + 4] / 20 - 0.5), a = c[i + 3] / 100;
      for (let o = -reach; o <= Math.max(reach, r - legs); o += 0.5) {
        const x = c[i] / 10 + tile.ox - Math.sin(a) * o, z = c[i + 1] / 10 + tile.oz + Math.cos(a) * o;
        for (const p of all(x, z)) {
          const [far, y] = on(p, x, z), { l, d } = p[0];
          if (far < 1.4 && top > y + train(l).low + 0.05 && top - 1.35 < y + train(l).high) found.push(`${network.lines[l].id} ${d}: a beam at ${x.toFixed(1)}, ${z.toFixed(1)}, ${(top - 1.35 - y).toFixed(1)} m over the rails`);
        }
      }
    }
  }
  assert.ok(looked > 15000, `only ${looked} columns`);
  assert.deepEqual(found, []);
  // Some portals of the map carry two tracks of different heights. More of them: the heights of a track have changed, and its columns were forgotten, see LOWER in shared/links.js.
  assert.ok(odd <= 20, `${odd} columns end below their track or stand out of it`);
});

// What the tracks keep clear in a tile, as keepClear() in src/world/world.js gives it to the helpers
const clearIn = ({ ox, oz }) => Float32Array.from(strips.filter(([ax, az]) => Math.abs(ax - ox - 500) < 540 && Math.abs(az - oz - 500) < 540).flatMap(([ax, az, bx, bz, width, ay, by]) => [ax - ox, az - oz, bx - ox, bz - oz, width, ay, by]));

test('no tree grows on the rails', async () => {
  globalThis.document ??= { createElement: () => createCanvas(1024, 1024) };
  const files = new Set(grid.files), bad = [];
  let looked = 0;
  for (const [tx, tz] of [[0, 3], [0, 35], [-1, 2], [4, 2]]) { // behind Chan Sow Lin, on the way to the airport, near Pudu, and Cempaka: one stood in the middle of the track
    const tile = await readTile({ packed: takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz), tx, tz }, terrain);
    tile.beyond = { roads: [], buildings: [] };
    for (const rows of plantTrees(tile, terrain, 2, 1, clearIn(tile))) for (let i = 0; i < rows.length; i += 6) {
      const x = rows[i] + tile.ox, z = rows[i + 2] + tile.oz;
      looked++;
      for (const [t, n] of rails.at(x, z)) {
        const dx = t.x[n] - t.x[n - 1], dz = t.z[n] - t.z[n - 1], f = Math.max(0, Math.min(1, ((x - t.x[n - 1]) * dx + (z - t.z[n - 1]) * dz) / (dx * dx + dz * dz || 1))), far = Math.hypot(t.x[n - 1] + dx * f - x, t.z[n - 1] + dz * f - z);
        if (t.kind[n] !== 2 && far < 4) bad.push(`${x.toFixed(0)}, ${z.toFixed(0)}: ${far.toFixed(1)} m from the middle of a track`);
      }
    }
  }
  assert.ok(looked > 1000, `only ${looked} trees`);
  assert.deepEqual(bad, []);
});

test('no street lamp stands in the way of a train, and nearly all of them stay', async () => {
  const files = new Set(grid.files), ways = new Squares(20, 3);
  for (const { id, width, paths } of network.lines) for (const { x, y, z } of paths) for (let i = 1; i < x.length; i++) {
    ways.add({ id, half: width / 2, low: 0.2, ...LOOKS[id === 'SP' ? 'AG' : id], i, x, y, z }, [x[i - 1], x[i]], [z[i - 1], z[i]]);
  }
  // A lamp as in src/world/lamps.js: its post, its arm and both ends of its head
  const inWay = (x, y, z, turn) => [[0, 0, 7.6], [0.8, 7.7, 7.9], [1.5, 7.9, 8.15], [2.35, 7.95, 8.15]].some(([out, from, to]) => {
    const px = x + Math.cos(turn) * out, pz = z - Math.sin(turn) * out;
    return ways.at(px, pz).some(({ half, low, high, i, ...w }) => {
      const ax = w.x[i - 1], az = w.z[i - 1], dx = w.x[i] - ax, dz = w.z[i] - az, f = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))), rail = w.y[i - 1] + (w.y[i] - w.y[i - 1]) * f;
      return Math.hypot(ax + dx * f - px, az + dz * f - pz) < half && y + from < rail + high && y + to > rail + low;
    });
  });
  let all = 0, before = 0, gone = 0;
  const bad = [];
  for (const [tx, tz] of [[-2, -2], [-3, 2], [-7, 20], [-12, -5]]) { // Titiwangsa, beside KL Sentral, north of Putra Permai, and Sungai Buloh
    const tile = await readTile({ packed: takeTile(data(`t/${fileOf(tx, tz, files)}.bin`), tx, tz), tx, tz }, terrain), { ox, oz } = tile, { lamps } = buildRoads(tile, terrain, 2, []);
    const stay = besideTracks(lamps, clearIn(tile)), look = (rows, say) => { for (let i = 0; i < rows.length; i += 4) if (inWay(rows[i] + ox, rows[i + 1], rows[i + 2] + oz, rows[i + 3])) say(rows[i] + ox, rows[i + 2] + oz); };
    look(lamps, () => before++);
    look(stay, (x, z) => bad.push(`${x.toFixed(0)}, ${z.toFixed(0)}`));
    all += lamps.length / 4;
    gone += (lamps.length - stay.length) / 4;
  }
  assert.ok(before >= 15 && all > 1000, `only ${before} of ${all} lamps would stand in the way: the test looks at the wrong places`);
  assert.deepEqual(bad, []);
  assert.ok(gone < all * 0.05, `${gone} of ${all} lamps are gone`);
});
