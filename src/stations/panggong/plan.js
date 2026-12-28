// The numbers of Jalan Panggong, measured in photos: docs/places/jalanpanggong.md says how. A place on the ground is [x, z] in metres of the world.

import { standing } from '../parts.js';

// The fronts of the houses 1 to 10 on the line of the map, from left to right as one sees them from the street (from north to south).
export const FRONTS = {
  1: [[-1599.8, 1704.9], [-1602.2, 1734.7]], 2: [[-1602.8, 1746.6], [-1603.2, 1752.6]], 3: [[-1603.2, 1752.6], [-1603.5, 1758.6]], 4: [[-1603.5, 1758.6], [-1603.9, 1764.6]],
  5: [[-1603.9, 1764.6], [-1604.7, 1776.5]], 6: [[-1604.7, 1776.5], [-1605.1, 1782.5]], 7: [[-1605.1, 1782.5], [-1605.5, 1788.4]], 8: [[-1605.5, 1788.4], [-1605.9, 1794.4]],
  9: [[-1605.9, 1794.4], [-1606.1, 1800.1]], 10: [[-1606.4, 1806.9], [-1606.9, 1824]],
};

// How far the bodies of the houses, which the city draws, stand back behind these fronts. The same is in `corners` of SITES in shared/stations.js, and a test compares it.
export const BACK = { corner: 0.8, north: 3.15, row: 3.2, gable: 2.3 };

// The covered walkway of the row: how deep it is (a guess), and how high its floor lies over the ground.
export const WAY = { deep: 2.6, up: 0.1 };

// A frame for a front: x along it from its left end, z out to the street, y from the pavement at its middle. make(o) gets what a file gets, in these metres, and `wide`,
// how long the front is. o.low(x, z) is the height of the ground there, in this frame.
export function facing(t, [p, q], make) {
  const dx = q[0] - p[0], dz = q[1] - p[1], wide = Math.hypot(dx, dz), y = t.ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) + WAY.up;
  standing(t, p[0], y, p[1], Math.atan2(dz, dx), (o) => make({ ...o, wide, low: (x, z) => t.ground(...o.at(x, z)) - y }));
}
