// The numbers of Jalan Hang Lekir, measured in photos: docs/places/jalanhanglekir.md says how. A place on the ground is [x, z] in metres of the world.

import { UP } from '../kit/ground.js';

// The fronts from left to right as one sees them from the road, with the houses 1 to 7. The lane lies between 5 and 6. Then the other side of the street: the foot of the tower, 8, and its side
// at Jalan Hang Kasturi, 9; the building behind the south lane with its side at that lane, 10, and its front, 11. Last the house beyond Jalan Tun H.S. Lee: its cut corner, 12, and its long side, 13.
export const FRONTS = {
  1: [[-1754.9, 1487.35], [-1748.7, 1487.376]], 2: [[-1748.7, 1487.376], [-1742.5, 1487.402]], 3: [[-1742.5, 1487.402], [-1736.35, 1487.427]], 4: [[-1736.35, 1487.427], [-1730, 1487.454]],
  5: [[-1730, 1487.454], [-1718.9, 1487.5]], 6: [[-1706.5, 1487.18], [-1688.1, 1487.295]], 7: [[-1688.1, 1487.295], [-1669.8, 1487.41]],
  8: [[-1720.45, 1503.7], [-1751.7, 1503.3]], 9: [[-1751.7, 1503.3], [-1752.2, 1520.85]], 10: [[-1716.2, 1499.9], [-1716.8, 1522.7]], 11: [[-1678.6, 1500.9], [-1716.2, 1499.9]],
  12: [[-1657.1, 1481], [-1654.8, 1485.9]], 13: [[-1654.8, 1485.9], [-1620.3, 1485.8]],
};
export const WEST = [FRONTS[1][0], FRONTS[5][1]], EAST = [FRONTS[6][0], FRONTS[7][1]]; // the houses 1 to 5 and the houses 6 and 7 as one line each
export const LOW = 5.7; // metres: so wide is the low part of house 6, at its left end

// The grid of the tower, one line every 6.585 m: where the west side of a pillar stands along front 8, and the north side along front 9. The bands in the tile floor follow it. A pillar
// does not stand on every line: see POSTS and SIDE in tower.js.
export const PILLARS = { 8: [31.25, 24.665, 18.08, 11.495, 4.91, 0.7], 9: [-0.75, 5.83, 12.42] };

// Its upper floors stand out over the pavement: their wall to the street and the one to Jalan Hang Kasturi. The city draws them from the height BEND on, over the pavement of house 1; below that
// their edge slants back to the ceiling. The same is in `corners` and `through` of SITES.
export const OVER = { north: [[-1720.4, 1500.25], [-1751.7, 1500.25]], west: [[-1754.2, 1503.2], [-1754.7, 1520.88]] }, BEND = 9.56;

// How far the bodies of the houses, which the city draws, stand back behind these fronts. The same is in `corners` of SITES in shared/stations.js, and a test compares it.
export const BACK = 3;

// The street is flat, so all its houses have one floor: that of the pavement before house 3. ground(x, z) is the height of the city there.
export const level = (ground) => ground(-1740, 1487.41) + UP;
// So far it lies over the ground at the middle of a front, as facing() wants it.
export const rise = ([p, q], ground) => level(ground) - ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
