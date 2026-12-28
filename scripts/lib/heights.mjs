// How high buildings are of which the map does not say it. Satellites saw it: Google Open Buildings 2.5D Temporal, pictures of 2023.
// scripts/heights/measure.py made the list heights.bin, and scripts/raise-buildings.mjs puts it into the finished map.
// In the list are only buildings for which the guess of buildings.mjs was clearly wrong, each with its middle: x, z and metres.
// Satellites cannot see how high a tower over 100 m is. Published heights and numbers of floors stand in scripts/heights/towers.json, written
// by hand and each with its source. They come first.

import { readFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';

const FILE = new URL('../heights/heights.bin', import.meta.url), TOWERS = new URL('../heights/towers.json', import.meta.url);
const NEAR = 0.6; // metres: as far apart may two middles of the same building be

export const FLOOR = { house: 3.1, shop: 3.9, flat: 3.1, office: 4, factory: 4.2, civic: 3.7, worship: 5, canopy: 4.5, parking: 3, condo: 3.2, mall: 5.4 };

// The look and the height of a building that is `seen` metres high: whole floors, and no terrace house of ten floors.
export function seenAs(kind, seen) {
  if (kind === 'house' && seen > 14) kind = 'flat';
  if (kind === 'shop' && seen > 40) kind = 'office';
  return { kind, h: Math.max(1, Math.round(seen / FLOOR[kind])) * FLOOR[kind] + 0.4 };
}

const key = (x, z) => `${Math.floor(x / 2)}_${Math.floor(z / 2)}`;

export class Heights {
  // list: [[x, z, metres], …], towers: those of towers.json
  constructor(list, towers = []) {
    this.size = list.length;
    this.towers = towers;
    this.cells = new Map();
    for (const e of list) {
      const k = key(e[0], e[1]);
      if (!this.cells.has(k)) this.cells.set(k, []);
      this.cells.get(k).push(e);
    }
  }

  // Metres, or 0 when the list does not have it.
  at(x, z) {
    let best = null, near = NEAR;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (const e of this.cells.get(key(x + i * 2, z + j * 2)) ?? []) {
          const d = Math.hypot(e[0] - x, e[1] - z);
          if (d < near) [best, near] = [e, d];
        }
      }
    }
    return best ? best[2] : 0;
  }

  // The look and the height of the building with this middle, or null when nothing is known about it.
  look(kind, x, z) {
    const t = this.towers.find((e) => Math.hypot(e.x - x, e.z - z) < NEAR);
    if (t) return { kind: t.kind, h: t.metres ?? t.floors * FLOOR[t.kind] + 0.4 };
    const seen = this.at(x, z);
    return seen ? seenAs(kind, seen) : null;
  }
}

// In the file: decimetres, x and z as steps from one to the next.
export function packList(list) {
  const x = [], z = [], h = [], sorted = [...list].sort((a, b) => Math.floor(a[0] / 500) - Math.floor(b[0] / 500) || a[1] - b[1]);
  let px = 0, pz = 0;
  for (const e of sorted) {
    const qx = Math.round(e[0] * 10), qz = Math.round(e[1] * 10);
    x.push(qx - px);
    z.push(qz - pz);
    h.push(Math.round(e[2]));
    [px, pz] = [qx, qz];
  }
  return gzipSync(JSON.stringify({ x, z, h }), { level: 9 });
}

export const readTowers = () => JSON.parse(readFileSync(TOWERS, 'utf8'));

export function readHeights(file = FILE) {
  const { x, z, h } = JSON.parse(gunzipSync(readFileSync(file)));
  let px = 0, pz = 0;
  return new Heights(h.map((m, i) => [(px += x[i]) / 10, (pz += z[i]) / 10, m]), readTowers());
}
