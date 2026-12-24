// Things you cannot walk through, as wall pieces [x0, z0, x1, z1, bottom, top], sorted into
// a grid so the game only has to look at the few pieces near a person or car.

import { TILE } from '../../shared/geo.js';

export const CELL = 25;
export const SIDE = TILE / CELL + 2; // one extra row on each side for pieces that stick out

const clamp = (v) => Math.max(0, Math.min(SIDE - 1, Math.floor(v / CELL) + 1));

export function indexWalls(list) {
  const n = list.length / 6;
  const segs = Float32Array.from(list);
  const count = new Uint32Array(SIDE * SIDE + 1);
  const each = (fn) => {
    for (let i = 0; i < n; i++) {
      const k = i * 6;
      const x0 = clamp(Math.min(segs[k], segs[k + 2])), x1 = clamp(Math.max(segs[k], segs[k + 2]));
      const z0 = clamp(Math.min(segs[k + 1], segs[k + 3])), z1 = clamp(Math.max(segs[k + 1], segs[k + 3]));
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

export const wallCell = (x, z) => clamp(z) * SIDE + clamp(x);
