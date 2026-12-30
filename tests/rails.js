// Looks at the sides, the rails and the ends of raised roads, and walks against them. For ramp-sides.test.js and open-ends.test.js.

import { SURFACE, buildRoads } from '../src/world/roads.js';
import { Solids } from '../src/world/solids.js';
import { indexWalls } from '../src/world/walls.js';
import { above, flat, tileOf } from './streets.js';

// How far one sees level from a to b before some concrete is in the way that looks at them, in metres, at the height y. Infinity: nothing is.
export function looks({ pos, idx, dir, a }) {
  const cells = new Map(), cell = (v) => Math.floor(v / 4);
  for (let i = 0; i < idx.length; i += 3) {
    if ((a[idx[i] * 4 + 3] & 0xffff) >> 8 !== SURFACE.concrete || Math.abs(dir[idx[i] * 4 + 1]) > 60) continue; // it does not stand
    const f = [0, 1, 2].flatMap((k) => [...pos.subarray(idx[i + k] * 3, idx[i + k] * 3 + 3)]);
    for (let x = cell(Math.min(f[0], f[3], f[6])); x <= cell(Math.max(f[0], f[3], f[6])); x++) for (let z = cell(Math.min(f[2], f[5], f[8])); z <= cell(Math.max(f[2], f[5], f[8])); z++) {
      const key = x * 65536 + z;
      if (cells.has(key)) cells.get(key).push(f);
      else cells.set(key, [f]);
    }
  }
  return (ax, az, bx, bz, y) => {
    const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, cuts = [0, l];
    for (const [a, d] of [[ax, dx], [az, dz]]) if (d) for (let c = Math.ceil(Math.min(a, a + d * l) / 4) * 4; c < Math.max(a, a + d * l); c += 4) cuts.push((c - a) / d); // there it comes into the next cell
    cuts.sort((p, q) => p - q);
    let best = Infinity;
    for (const key of new Set(cuts.slice(1).map((t, i) => cell(ax + (dx * (cuts[i] + t)) / 2) * 65536 + cell(az + (dz * (cuts[i] + t)) / 2)))) for (const [px, py, pz, qx, qy, qz, rx, ry, rz] of cells.get(key) ?? []) {
      if (y < Math.min(py, qy, ry) - 1e-4 || y > Math.max(py, qy, ry) + 1e-4) continue;
      const ux = qx - px, uy = qy - py, uz = qz - pz, vx = rx - px, vy = ry - py, vz = rz - pz, hy = dz * vx - dx * vz, det = ux * -dz * vy + uy * hy + uz * dx * vy; // as Möller and Trumbore do it
      if (det < 1e-9) continue; // one sees its back only
      const sx = ax - px, sy = y - py, sz = az - pz, u = (sx * -dz * vy + sy * hy + sz * dx * vy) / det, cx = sy * uz - sz * uy, cy = sz * ux - sx * uz, cz = sx * uy - sy * ux, v = (dx * cx + dz * cz) / det;
      if (u < -1e-3 || v < -1e-3 || u + v > 1.001) continue;
      const t = (vx * cx + vy * cy + vz * cz) / det;
      if (t >= 0 && t <= l) best = Math.min(best, t);
    }
    return best;
  };
}

// How high the drawn surface of a road is at a place, if one lies there about as high as y
export const BESIDE = new Set([SURFACE.concrete, SURFACE.pavement, SURFACE.kerb]);
export const surface = (mesh) => {
  const at = above([mesh, 0, 0]);
  return (x, z, y) => at(x, z).filter(([h, kind]) => !BESIDE.has(kind) && Math.abs(h - y) < 0.7).sort((p, q) => Math.abs(p[0] - y) - Math.abs(q[0] - y))[0]?.[0];
};

// Somebody walks from place to place, [x, z], as in src/life/player.js. h: so high above the ground they start. Returns where they end, and how high.
export function walk(solids, land, places, h = 0) {
  let [x, z] = places[0], y = solids.floor(x, z, land.at(x, z) + h, 0.55);
  for (const [px, pz] of places.slice(1)) for (let i = 0; i < 2000 && Math.hypot(px - x, pz - z) > 0.03; i++) {
    const l = Math.hypot(px - x, pz - z), p = solids.push(x + ((px - x) / l) * Math.min(l, 0.05), z + ((pz - z) / l) * Math.min(l, 0.05), 0.32, y + 0.45, y + 1.75);
    if (Math.hypot(p.x - x, p.z - z) < 1e-3) break;
    [x, z] = [p.x, p.z];
    y = solids.floor(x, z, y, 0.55);
  }
  return { x, z, up: y - land.at(x, z) };
}

export const bodies = (roads, land = flat) => {
  const walls = [], { lifts, tops } = buildRoads(tileOf(roads), land, 2, walls);
  return { walls, solids: new Solids({ terrain: land, underground: false, tiles: new Map([[0, { ox: 0, oz: 0, lifts, tops, walls: indexWalls(walls) }]]) }) };
};
