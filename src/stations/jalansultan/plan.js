// The numbers of Jalan Sultan, measured in photos: docs/places/jalansultan.md says how. A place on the ground is [x, z] in metres of the world.

// The fronts on the line of the map, from left to right as one sees them. 3 is that of the houses 3 and 4 together, one file builds both. The houses 5, 6 and 7 look west, over the gap to the
// crossing, and so do the white house behind them, here 11, and the low one between, 13; all others look at the street. 12 is the fence that closes the gap.
export const FRONTS = {
  1: [[-1666.1, 1679.4], [-1642.1, 1682.8]], 2: [[-1636.8, 1683.7], [-1613.7, 1685.9]], 3: [[-1613.7, 1685.9], [-1596.2, 1687.6]],
  5: [[-1581.1, 1683], [-1580.4, 1691.9]], 6: [[-1575, 1679.7], [-1574.5, 1685.3]], 7: [[-1574.5, 1685.3], [-1573.9, 1692]], 8: [[-1568.1, 1693.1], [-1531, 1695.5]], 10: [[-1519.8, 1697.6], [-1513, 1696.8]],
  11: [[-1578.2, 1668.3], [-1577.6, 1673.9]], 12: [[-1596.2, 1687.65], [-1586, 1691]], 13: [[-1577.6, 1673.9], [-1577.1, 1679.9]],
};
// The outlines of houses whose other sides one sees as well, in the order of the map. House 2: from the lane round its back to the street.
export const OUTLINE = {
  2: [[-1634.3, 1658.9], [-1630.8, 1659.2], [-1630.6, 1658], [-1625.4, 1658.5], [-1625.3, 1657.4], [-1620.2, 1657.9], [-1620.2, 1657.2], [-1615.9, 1657.6], [-1615.8, 1656.6], [-1610.9, 1657.1], [-1613.7, 1685.9], [-1636.8, 1683.7]],
};
export const CUT = [-1669.3, 1676.1]; // where the cut corner of house 1 begins: it goes from here to the left end of its front

// How far the bodies of the houses, which the city draws, stand back behind these fronts. The same is in `corners` of SITES in shared/stations.js, and a test compares it.
export const BACK = { corner: 2.4, pair: 3, row: 1.3 }; // the tower stands back like the pair

// How high the floor of a house lies over the sea; ground(x, z) is the height of the city there. Most of them lie 0.1 m over the ground at the middle of their front. Where houses belong
// together they have one floor: the towers 6 and 7 with the low front 5 before them.
const SAME = { 5: [5, 7], 6: [5, 7], 7: [5, 7], 11: [5, 7], 13: [5, 7] };
export const level = (n, ground) => {
  const [a, c] = SAME[n] ?? [n, n], [p, q] = [FRONTS[a][0], FRONTS[c][1]];
  return ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) + 0.1;
};
// So far it lies over the ground at the middle of its own front, as facing() wants it.
export const rise = (n, ground) => { const [p, q] = FRONTS[n]; return level(n, ground) - ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); };

// A place of the world in the metres of a front: [along, out].
export function local([[ax, az], [bx, bz]], [x, z]) {
  const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l;
  return [(x - ax) * dx + (z - az) * dz, (z - az) * dx - (x - ax) * dz];
}

// The other way round: a place in the metres of a front as a place of the world.
export function place([[ax, az], [bx, bz]], along, out) {
  const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l;
  return [ax + along * dx - out * dz, az + along * dz + out * dx];
}
