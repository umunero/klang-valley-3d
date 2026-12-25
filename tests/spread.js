// Where somebody gets to on one floor of a station, step by step on a grid, past everything that stands there.

import { toWorld } from '../shared/station.js';

const STEP = 0.25, cell = (n) => Math.round(n / STEP);

// from: the place [along, across] where they begin, y: the height of the floor, shut(u, v): where the way is closed. Returns a function: did they
// come to a place? Its `places` are all of them.
export function spread({ st, solids }, from, y, shut = () => false) {
  const seen = new Map(), key = (i, k) => i * 1000 + k, list = [from.map(cell)];
  while (list.length) {
    const [i, k] = list.pop(), u = i * STEP, v = k * STEP, id = key(i, k);
    if (seen.has(id) || shut(u, v)) continue;
    const [x, z] = toWorld(st, u, v);
    if (Math.abs(solids.floor(x, z, y + 0.3, 0) - y) > 0.05 || solids.push(x, z, 0.32, y + 0.45, y + 1.75).hit) continue;
    seen.set(id, [u, v]);
    list.push([i + 1, k], [i - 1, k], [i, k + 1], [i, k - 1]);
  }
  return Object.assign(([u, v]) => seen.has(key(cell(u), cell(v))), { places: [...seen.values()] });
}
