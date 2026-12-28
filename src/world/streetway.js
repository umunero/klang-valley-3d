// A way on foot along the real streets, without the 3D city: for the arrow on the camera picture. The city asks world.js instead.

import { TILE, inWorld } from '../../shared/geo.js';
import { Terrain } from '../../shared/terrain.js';
import { Chores } from '../core/chores.js';
import { paintsBehind } from './canvas.js';
import { Here } from './here.js';
import { Pieces } from './pieces.js';
import Builder from './worker.js?worker';

const AROUND = [260, 900]; // metres beside the straight line: first the near streets, then a detour, around a railway for example
const MOST = 20; // more map tiles than this are too much for a phone
// The heights of the ground are 0.9 MB. On the street nobody asks for them.
const FLAT = { x0: 0, z0: 0, step: 1e6, cols: 2, rows: 2 };

export class StreetWay {
  constructor() {
    this.pieces = new Pieces();
    this.jobs = new Map();
    this.count = 0;
  }

  // The shortest way from a place to one of the others: [{ x, z }, ...], the last one is that place. Null when there is none.
  // It throws when the map could not be loaded.
  async find(from, to) {
    let found = null;
    for (const around of AROUND) {
      const way = await this.seek(from, to, around);
      if (way?.open || !found) found = way ?? found;
      if (way?.open) break;
    }
    if (!found) return null;
    const { points } = found, out = [];
    for (let i = 0; i < points.length; i += 3) out.push({ x: points[i], z: points[i + 1] });
    return [...out, { x: to[found.goal].x, z: to[found.goal].z }];
  }

  async seek(from, to, around) {
    const xs = [from, ...to].map((p) => p.x), zs = [from, ...to].map((p) => p.z), tiles = [];
    const box = { x0: Math.min(...xs) - around, x1: Math.max(...xs) + around, z0: Math.min(...zs) - around, z1: Math.max(...zs) + around };
    for (let x = Math.floor(box.x0 / TILE); x <= Math.floor(box.x1 / TILE); x++) {
      for (let z = Math.floor(box.z0 / TILE); z <= Math.floor(box.z1 / TILE); z++) if (inWorld(x, z)) tiles.push([x, z]);
    }
    if (!tiles.length || tiles.length > MOST) return null;
    const packs = (await Promise.all(tiles.map(([tx, tz]) => this.pieces.get(tx, tz).then((packed) => ({ packed, tx, tz }), (err) => {
      if (err.message !== 'no such tile') throw err; // jungle or sea: nothing is known there
    })))).filter(Boolean);
    const id = ++this.count;
    this.helper ??= this.employ();
    return new Promise((done, fail) => {
      this.jobs.set(id, { done, fail });
      this.helper.postMessage({ id, packs, way: { from: { x: from.x, z: from.z, lift: 0 }, to: to.map(({ x, z }) => ({ x, z })), box } });
    });
  }

  employ() {
    let w;
    try {
      if (paintsBehind()) w = new Builder();
    } catch {
      // then the page does it
    }
    if (!w) {
      const chores = new Chores();
      w = new Here(chores, new Terrain(FLAT, new Int16Array(4)));
      this.timer = setInterval(() => chores.run(6), 30);
    }
    w.onmessage = ({ data }) => {
      const job = this.jobs.get(data.id);
      this.jobs.delete(data.id);
      if (data.error) job?.fail(new Error(data.error));
      else job?.done(data.way ?? null);
    };
    w.onerror = () => {
      for (const { fail } of this.jobs.values()) fail(new Error('no helper'));
      this.jobs.clear();
    };
    w.postMessage({ start: true, grid: FLAT, heights: new Int16Array(4) });
    return w;
  }

  close() {
    this.helper?.terminate?.();
    clearInterval(this.timer);
    this.helper = null;
    for (const { fail } of this.jobs.values()) fail(new Error('closed'));
    this.jobs.clear();
  }
}
