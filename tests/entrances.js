// Where the entrances of the stations below ground are open. In the frame of an entrance x runs down its stairs from the point in shared/stations.js, z to the
// right of whoever goes down. For the tests that look at what lies over, beside and before them.

import { openingsOf } from '../src/stations/hall/climb.js';

// The openings in the ground: { x0, x1, z0, z1 }. Where the stairs go on down to the hall in one piece (`ways`, see src/stations/hall/climb.js) one over each of them.
export const openings = (e) => (e.ways ? e.ways.flatMap(openingsOf) : [{ x0: -3.2, x1: 3.8, z0: -1.3, z1: 1.31 }]);

// Places in them, some 30 cm from one to the next.
export const inside = (e) => openings(e).flatMap(({ x0, x1, z0, z1 }) => {
  const out = [];
  for (let x = x0; x < x1; x += 0.35) for (let z = z0; z <= z1; z += 0.325) out.push([x, z]);
  return out;
});

// All of them together: from where to where they reach.
export const around = (e) => {
  const all = openings(e), [x0, z0] = ['x0', 'z0'].map((k) => Math.min(...all.map((q) => q[k]))), [x1, z1] = ['x1', 'z1'].map((k) => Math.max(...all.map((q) => q[k])));
  return { x0, x1, z0, z1 };
};
