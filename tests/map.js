// What of the map lies at a place: houses, raised roads and tracks, with their heights. For tests of what the game builds between them.

import fs from 'node:fs';
import zlib from 'node:zlib';
import { fileOf, takeTile } from '../shared/pack.js';
import { buildRoads } from '../src/world/roads.js';
import { decode } from '../src/world/tile.js';
import { network, terrain } from './place.js';

const data = (path) => fs.readFileSync(new URL(`../public/data/${path}`, import.meta.url));
const packs = new Set(JSON.parse(data('ground.json')).files), TILE = 1000, tiles = new Map();

export function tileAt(tx, tz) {
  const key = `${tx}_${tz}`;
  if (!tiles.has(key)) tiles.set(key, decode(JSON.parse(zlib.gunzipSync(takeTile(data(`t/${fileOf(tx, tz, packs)}.bin`), tx, tz))), tx, tz));
  return tiles.get(key);
}

const inside = (ring, x, z) => {
  let odd = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if (ring[i + 1] > z !== ring[j + 1] > z && x < ((ring[j] - ring[i]) * (z - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) odd = !odd;
  }
  return odd;
};

// Everything within a box: call it with x, z and two heights, and it names what is there between them.
export function mapIn(x0, z0, x1, z1) {
  const houses = [], decks = [], rails = [];
  for (let tx = Math.floor((x0 - 50) / TILE); tx <= Math.floor((x1 + 50) / TILE); tx++) {
    for (let tz = Math.floor((z0 - 50) / TILE); tz <= Math.floor((z1 + 50) / TILE); tz++) {
      const t = tileAt(tx, tz), { ox, oz } = t;
      for (const b of t.buildings) {
        const put = (r) => [...r].map((v, i) => v + (i % 2 ? oz : ox)), ring = put(b.rings[0]), whole = put(b.whole ?? b.rings[0]), xs = ring.filter((_, i) => !(i % 2)), zs = ring.filter((_, i) => i % 2);
        if (Math.max(...xs) < x0 || Math.min(...xs) > x1 || Math.max(...zs) < z0 || Math.min(...zs) > z1) continue;
        const land = whole.flatMap((x, i) => (i % 2 ? [] : [terrain.at(x, whole[i + 1])])), low = Math.min(...land), mid = (low + Math.max(...land)) / 2;
        houses.push({ ring, lo: b.from ?? (b.min <= 0 ? low - 0.5 : mid + b.min), hi: b.to ?? mid + b.h, at: `${(xs.reduce((a, c) => a + c) / xs.length).toFixed(0)}, ${(zs.reduce((a, c) => a + c) / zs.length).toFixed(0)}` });
      }
      const { pos, idx, high } = buildRoads(t, terrain, 2, null).mesh;
      for (let i = 0; i < high; i += 3) {
        const p = [0, 1, 2].map((k) => [pos[idx[i + k] * 3] + ox, pos[idx[i + k] * 3 + 1], pos[idx[i + k] * 3 + 2] + oz]);
        if (p.some(([x, , z]) => x > x0 && x < x1 && z > z0 && z < z1)) decks.push(p);
      }
    }
  }
  for (const path of network.paths) for (let i = 0; i < path.x.length; i++) if (path.x[i] > x0 - 5 && path.x[i] < x1 + 5 && path.z[i] > z0 - 5 && path.z[i] < z1 + 5) rails.push([path.x[i], path.y[i], path.z[i]]);
  return (x, z, lo, hi) => {
    const house = houses.find((h) => h.lo < hi && h.hi > lo && inside(h.ring, x, z));
    if (house) return `a house at ${house.at}`;
    for (const [a, b, c] of decks) {
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(d) < 1e-6) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d, w = 1 - u - v;
      if (u < 0 || v < 0 || w < 0) continue;
      const y = u * a[1] + v * b[1] + w * c[1];
      if (y > lo && y < hi) return 'a raised road';
    }
    // A train and the girder below its rails
    return rails.some(([rx, ry, rz]) => Math.hypot(rx - x, rz - z) < 2.2 && ry + 4 > lo && ry - 1.6 < hi) ? 'a track' : null;
  };
}
