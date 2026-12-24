// The land and the tallest towers all the way to the horizon, as plain lists of numbers. The workshop makes
// them while the city is loading, see workshop/crafts.js.

import { TILE, WORLD, tileKey } from '../../shared/geo.js';
import { Terrain } from '../../shared/terrain.js';
import { MeshData } from './mesh.js';

export const BLOCK = 8000; // land and towers come in blocks of so many metres
export const EVERY = 250; // the land has a point every so many metres

const COLORS = [[208, 200, 184], [186, 192, 196], [226, 220, 206], [150, 168, 178], [196, 184, 166]];

// grid, heights: the ground, see terrain.js. rows: the towers, from skyline.bin.
export function distance({ grid, heights, rows }) {
  const terrain = new Terrain(grid, heights);
  return { land: land(terrain), towers: towers(terrain, rows) };
}

function land(terrain) {
  const blocks = [], n = BLOCK / EVERY, half = EVERY / 2, wide = WORLD.x1 - WORLD.x0, deep = WORLD.z1 - WORLD.z0;
  for (let bz = WORLD.z0; bz < WORLD.z1; bz += BLOCK) {
    for (let bx = WORLD.x0; bx < WORLD.x1; bx += BLOCK) {
      const pos = new Float32Array((n + 1) * (n + 1) * 3), dir = new Float32Array(pos.length), uv = new Float32Array((n + 1) * (n + 1) * 2);
      for (let j = 0, k = 0; j <= n; j++) {
        for (let i = 0; i <= n; i++, k++) {
          const x = Math.min(WORLD.x1, bx + i * EVERY), z = Math.min(WORLD.z1, bz + j * EVERY);
          const dx = (terrain.at(x - half, z) - terrain.at(x + half, z)) / EVERY, dz = (terrain.at(x, z - half) - terrain.at(x, z + half)) / EVERY;
          const l = Math.hypot(dx, 1, dz);
          pos[k * 3] = x;
          pos[k * 3 + 1] = terrain.at(x, z);
          pos[k * 3 + 2] = z;
          dir[k * 3] = dx / l;
          dir[k * 3 + 1] = 1 / l;
          dir[k * 3 + 2] = dz / l;
          uv[k * 2] = (x - WORLD.x0) / wide;
          uv[k * 2 + 1] = (z - WORLD.z0) / deep;
        }
      }
      blocks.push({ x: bx + BLOCK / 2, z: bz + BLOCK / 2, pos, dir, uv });
    }
  }
  return blocks;
}

// They are shown where no detailed tile is loaded. at: which corners of the block belong to which tile.
function towers(terrain, rows) {
  const blocks = new Map();
  for (let i = 0; i < rows.length; i += 8) {
    const x = rows[i], z = rows[i + 1], w = rows[i + 2] / 20, d = rows[i + 3] / 20, a = rows[i + 4] / 100, h = rows[i + 5], min = rows[i + 6], style = rows[i + 7];
    const key = `${Math.floor(x / BLOCK)}_${Math.floor(z / BLOCK)}`;
    let b = blocks.get(key);
    if (!b) blocks.set(key, (b = { ox: Math.floor(x / BLOCK) * BLOCK, oz: Math.floor(z / BLOCK) * BLOCK, mesh: new MeshData(Int16Array, 2, Uint8Array, 8), at: [] }));
    const m = b.mesh;
    const g = terrain.at(x, z);
    const foot = min > 0 ? min : -30; // on slopes the far ground may lie lower, see GROUND in materials.js
    const c = Math.cos(a), s = Math.sin(a);
    const p = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x - b.ox + u * c - v * s, z - b.oz + u * s + v * c]);
    const from = m.idx.n;
    const seed = (i * 37) % 256;
    const color = style === 3 ? [110 + (seed % 60), 138 + (seed % 40), 150 + (seed % 30)] : COLORS[(i / 8) % 5];
    const cell = style === 3 ? 1.5 : 3.3, step = style === 3 ? 80 : 62;
    for (let k = 0; k < 4; k++) {
      const [ax, az] = p[k], [bx, bz] = p[(k + 1) % 4];
      const len = Math.hypot(bx - ax, bz - az), nx = (bz - az) / len, nz = (ax - bx) / len;
      const cells = Math.max(1, Math.round(len / cell)) * 100;
      const v = m.vert(bx, g + foot, bz, nx, 0, nz);
      m.vert(ax, g + foot, az, nx, 0, nz);
      m.vert(ax, g + h, az, nx, 0, nz);
      m.vert(bx, g + h, bz, nx, 0, nz);
      for (const [u, y] of [[0, foot], [cells, foot], [cells, h], [0, h]]) {
        m.setA(u, y * 50);
        m.setB(...color, style, seed, step, 4 * Math.min(63, Math.round((h - min) / (step / 20))), 9);
      }
      m.quad(v, v + 1, v + 2, v + 3);
    }
    const v = m.vert(p[3][0], g + h, p[3][1], 0, 1, 0);
    m.setA(0, 0);
    for (const k of [2, 1, 0]) {
      m.vert(p[k][0], g + h, p[k][1], 0, 1, 0);
      m.setA(0, 0);
    }
    for (let k = 0; k < 4; k++) m.setB(150, 146, 138, style, seed, step, 1, Math.min(255, h / 2));
    m.quad(v, v + 1, v + 2, v + 3);
    b.at.push([tileKey(Math.floor(x / TILE), Math.floor(z / TILE)), from, m.idx.n]);
  }
  return [...blocks.values()].map(({ ox, oz, mesh, at }) => ({ ox, oz, at, ...mesh.done() }));
}
