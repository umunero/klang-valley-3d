// The land and the tallest towers all the way to the horizon, as plain lists of numbers. The workshop makes
// them while the city is loading, see workshop/crafts.js.

import { TILE, WORLD, tileKey } from '../../shared/geo.js';
import { Terrain } from '../../shared/terrain.js';
import { MeshData } from './mesh.js';
import { along, noEnds, tree, widen } from './sorting.js';

export const BLOCK = 8000; // land and towers come in blocks of so many metres
const EVERY = 250; // the land has a point every so many metres
// How it is drawn: with every, every second or every fourth point, and metres up to such a block.
export const NETS = [[1, 1000], [2, 6000], [4, Infinity]];
export const SINK = 180; // how the land sinks on slopes where detailed tiles begin, see GROUND in materials.js
// For squares.js: the land has squares of 2 km, the towers one for every map tile.
const SIDE = 4, LAND = along(SIDE), TILES = along(BLOCK / TILE);

const COLORS = [[208, 200, 184], [186, 192, 196], [226, 220, 206], [150, 168, 178], [196, 184, 166]];

// grid, heights: the ground, see terrain.js. rows: the towers, from skyline.bin.
export function distance({ grid, heights, rows }) {
  const terrain = new Terrain(grid, heights), nets = NETS.map(([every]) => net(every));
  return { nets: nets.map(({ idx }) => idx), land: land(terrain, nets), towers: towers(terrain, rows) };
}

// The triangles between the points of a block, square after square, and where each square starts in their list.
function net(every) {
  const n = BLOCK / EVERY, wide = n / SIDE, idx = [], starts = [0];
  for (const [x, z] of LAND) {
    for (let j = z * wide + every; j <= (z + 1) * wide; j += every) {
      for (let i = x * wide + every; i <= (x + 1) * wide; i += every) {
        const k = j * (n + 1) + i, above = k - every * (n + 1);
        idx.push(above - every, k - every, above, k, above, k - every);
      }
    }
    starts.push(idx.length);
  }
  return { idx: Uint16Array.from(idx), starts };
}

function land(terrain, nets) {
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
      const ends = noEnds(LAND.length), side = n / SIDE;
      LAND.forEach(([sx, sz], q) => {
        for (let j = sz * side; j <= (sz + 1) * side; j++) {
          for (let i = sx * side; i <= (sx + 1) * side; i++) {
            const k = (j * (n + 1) + i) * 3, y = pos[k + 1];
            widen(ends, q, pos[k], y, pos[k + 2]);
            widen(ends, q, pos[k], y - (SINK * Math.hypot(dir[k], dir[k + 2])) / Math.max(dir[k + 1], 0.3), pos[k + 2]);
          }
        }
      });
      blocks.push({ x: bx + BLOCK / 2, z: bz + BLOCK / 2, pos, dir, uv, squares: nets.map(({ starts }) => tree(starts, ends)) });
    }
  }
  return blocks;
}

// They are shown where no detailed tile is loaded: tiles says to which one each of the squares belongs, or null for those with smaller ones in them.
function towers(terrain, rows) {
  const blocks = new Map(), tiles = new Map(); // tile -> its towers
  for (let i = 0; i < rows.length; i += 8) {
    const x = rows[i], z = rows[i + 1], key = tileKey(Math.floor(x / TILE), Math.floor(z / TILE));
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key).push(i);
    const bx = Math.floor(x / BLOCK), bz = Math.floor(z / BLOCK);
    blocks.set(`${bx}_${bz}`, [bx, bz]);
  }
  return [...blocks.values()].map(([bx, bz]) => {
    const ox = bx * BLOCK, oz = bz * BLOCK, m = new MeshData(Int16Array, 2, Uint8Array, 8), starts = [0], ends = noEnds(TILES.length), at = new Map();
    TILES.forEach(([x, z], q) => {
      const key = tileKey(ox / TILE + x, oz / TILE + z), first = m.count;
      for (const i of tiles.get(key) ?? []) tower(m, terrain, rows, i, ox, oz);
      if (m.count > first) at.set(m.idx.n, key);
      for (let v = first; v < m.count; v++) widen(ends, q, m.pos.a[v * 3], m.pos.a[v * 3 + 1], m.pos.a[v * 3 + 2]);
      starts.push(m.idx.n);
    });
    const squares = tree(starts, ends, 0);
    return { ox, oz, squares, tiles: Array.from(squares.next, (after, i) => (after === i + 1 ? at.get(squares.to[i]) : null)), ...m.done() };
  });
}

// One simple tower.
function tower(m, terrain, rows, i, ox, oz) {
  const x = rows[i], z = rows[i + 1], w = rows[i + 2] / 20, d = rows[i + 3] / 20, a = rows[i + 4] / 100, h = rows[i + 5], min = rows[i + 6], style = rows[i + 7];
  const g = terrain.at(x, z);
  const foot = min > 0 ? min : -30; // on slopes the far ground may lie lower, see GROUND in materials.js
  const c = Math.cos(a), s = Math.sin(a);
  const p = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x - ox + u * c - v * s, z - oz + u * s + v * c]);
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
}
