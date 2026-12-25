// The boards that hang on nothing: just above each there have to be two rods. They are gone when the board is, and they end at a
// ceiling or a roof: not in the air below it, and not above it. around and seen come from look() in drawn.js. count: of all boards.

import { stations } from './place.js';

const LONG = 9; // no rod is longer

export function rods(places, { around, seen }) {
  const bad = [];
  let count = 0;
  for (const { id, codes } of places) {
    for (const { position: o, userData: { hanging } } of stations.list[id].inner.objects) {
      hanging?.update(1, false); // the camera is far from all of them
      for (const b of hanging?.boards ?? []) {
        if (b.to - b.from < 24) continue; // only the writing on the back of another one
        count++;
        for (const k of [-0.76, 0.76]) {
          const x = o.x + b.x + b.ax * (b.half - 0.035) * k, y = o.y + b.top + 0.02, z = o.z + b.z + b.az * (b.half - 0.035) * k;
          around({ x, y, z }, LONG);
          const rod = (h) => seen(x - b.az * 0.1, y + h, z + b.ax * 0.1, x + b.az * 0.1, y + h, z - b.ax * 0.1)?.what === 'a sign';
          let end = 0;
          while (end < LONG && rod(end + 0.1)) end += 0.1;
          // Something begins there, seen from below, before or behind the rod. It may be a thin beam, and only half of the rod below it.
          const held = [-0.2, 0.2].some((s) => [-0.012, 0, 0.012].some((d) => { const p = x + b.az * s + b.ax * d, q = z - b.ax * s + b.az * d; return seen(p, y + end - 0.3, q, p, y + end + 0.2, q); }));
          const why = !rod(0) ? 'no rod' : !held ? `a rod of ${end.toFixed(1)} m that ends at nothing` : null;
          if (why) bad.push(`${Object.values(codes)[0]}: above a board ${b.half.toFixed(2)} m to each side at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}: ${why}`);
        }
      }
    }
  }
  return { bad, count };
}
