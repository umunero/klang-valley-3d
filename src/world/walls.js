// Things you cannot walk through, as wall pieces [x0, z0, x1, z1, bottom, top], and pavements, as four
// corners [x, z] each, sorted into a grid so the game only has to look at the few near a person or car.

import { TILE } from '../../shared/geo.js';

export const CELL = 25;
export const SIDE = TILE / CELL + 2; // one extra row on each side for pieces that stick out
export const KERB = 0.13; // pavements are this much higher than the road
export const SHORT = 0.03; // metres: shorter pieces of the edge of the water are left out, except at the border between two tiles

const clamp = (v) => Math.max(0, Math.min(SIDE - 1, Math.floor(v / CELL) + 1));

// size: numbers that belong to one thing. It starts with its corners, x and z of each.
function index(list, size, corners) {
  const n = list.length / size;
  const segs = Float32Array.from(list);
  const count = new Uint32Array(SIDE * SIDE + 1);
  const each = (fn) => {
    for (let i = 0; i < n; i++) {
      let ax = Infinity, bx = -Infinity, az = Infinity, bz = -Infinity;
      for (let k = i * size, end = k + corners * 2; k < end; k += 2) {
        ax = Math.min(ax, segs[k]);
        bx = Math.max(bx, segs[k]);
        az = Math.min(az, segs[k + 1]);
        bz = Math.max(bz, segs[k + 1]);
      }
      const x0 = clamp(ax), x1 = clamp(bx), z0 = clamp(az), z1 = clamp(bz);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) fn(z * SIDE + x, i);
    }
  };
  each((c) => count[c + 1]++);
  for (let c = 0; c < SIDE * SIDE; c++) count[c + 1] += count[c];
  const items = new Uint32Array(count[SIDE * SIDE]);
  const fill = count.slice();
  each((c, i) => (items[fill[c]++] = i));
  return { segs, start: count, items };
}

export const indexWalls = (list) => index(list, 6, 2);
export const indexPavements = (list) => index(list, 8, 4);
export const indexShores = (list) => index(list, 4, 2);

export const wallCell = (x, z) => clamp(z) * SIDE + clamp(x);
