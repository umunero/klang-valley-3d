// The jammed roads as they are in the city, for the tests of the cars that stand on them.

import fs from 'node:fs';
import zlib from 'node:zlib';
import { TILE } from '../shared/geo.js';
import { fileOf, takeTile } from '../shared/pack.js';
import { Terrain, unpackHeights } from '../shared/terrain.js';
import { Lanes } from '../src/life/lanes.js';
import { jamPieces } from '../src/roads/pieces.js';
import { POINT, WORDS, readStreets } from '../src/roads/streets.js';
import { decode } from '../src/world/tile.js';

const read = (path) => fs.readFileSync(new URL(`../public/${path}`, import.meta.url));
const grid = JSON.parse(read('data/ground.json')), files = new Set(grid.files), packed = zlib.gunzipSync(read('data/ground.bin'));

export const terrain = new Terrain(grid, unpackHeights(new Int16Array(packed.buffer, packed.byteOffset, packed.length / 2), grid.cols));
export const streets = readStreets(read('jams.txt').toString());
export const net = JSON.parse(zlib.gunzipSync(read('data/transit.bin')));
export const stationOf = (code) => net.stations.find((s) => Object.values(s.codes).includes(code));

export function tileOf(key) {
  const [tx, tz] = key.split('_').map(Number);
  return decode(JSON.parse(zlib.gunzipSync(takeTile(read(`data/t/${fileOf(tx, tz, files)}.bin`), tx, tz))), tx, tz);
}

// What the helper in the background works out for a tile.
const made = new Map();
export function piecesOf(key, tile = null) {
  if (!made.has(key)) {
    const t = tile ?? tileOf(key);
    made.set(key, jamPieces(t, streets.tiles.get(key), (x, z) => terrain.at(t.ox + x, t.oz + z)));
  }
  return made.get(key);
}

// The names of the tiles with jammed roads around a place.
export function keysAround({ x, z }, far) {
  const keys = [];
  for (let tx = Math.floor((x - far) / TILE); tx <= Math.floor((x + far) / TILE); tx++) {
    for (let tz = Math.floor((z - far) / TILE); tz <= Math.floor((z + far) / TILE); tz++) if (streets.tiles.has(`${tx}_${tz}`)) keys.push(`${tx}_${tz}`);
  }
  return keys;
}

export function lanesOf(keys) {
  const lanes = new Lanes((key) => !streets.tiles.has(key) || lanes.tiles.has(key));
  for (const key of keys) lanes.add(key, piecesOf(key));
  return lanes;
}

// A road made by hand, for the rules of driving. parts: { x, z: its points, lanes, lane, next: number of the part that comes after it, gate, ... }.
export function roadOf(...parts) {
  const about = [], pts = [];
  for (const { x = [], z = [], lanes = 1, lane = 3.2, edge = (-lanes * lane) / 2, next = -1, skip = 0, other = -1, spare = 0, gate = 0, before = 0, after = 0, sort = 0 } of parts) {
    about.push(...WORDS.map((w) => ({ road: 0, cls: 2, lanes, closed: 0, lane, edge, sort, next, skip, other, spare, gate, before, after, at: pts.length / POINT, n: x.length })[w]));
    x.forEach((v, i) => pts.push(v, 0, z[i] ?? 0, 0));
  }
  const lanes = new Lanes();
  lanes.add('0_0', { about: Float32Array.from(about), pts: Float32Array.from(pts) });
  return lanes;
}
