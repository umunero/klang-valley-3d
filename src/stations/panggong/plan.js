// The numbers of Jalan Panggong, measured in photos: docs/places/jalanpanggong.md says how. A place on the ground is [x, z] in metres of the world.

// The fronts of the houses 1 to 10 on the line of the map, from left to right as one sees them from the street (from north to south).
export const FRONTS = {
  1: [[-1599.8, 1704.9], [-1602.2, 1734.7]], 2: [[-1602.8, 1746.6], [-1603.2, 1752.6]], 3: [[-1603.2, 1752.6], [-1603.5, 1758.6]], 4: [[-1603.5, 1758.6], [-1603.9, 1764.6]],
  5: [[-1603.9, 1764.6], [-1604.7, 1776.5]], 6: [[-1604.7, 1776.5], [-1605.1, 1782.5]], 7: [[-1605.1, 1782.5], [-1605.5, 1788.4]], 8: [[-1605.5, 1788.4], [-1605.9, 1794.4]],
  9: [[-1605.9, 1794.4], [-1606.12, 1800.6]], 10: [[-1606.4, 1806.9], [-1606.9, 1824]],
};

// How high the floor of a house lies over the sea; ground(x, z) is the height of the city there. That comes from satellites and falls 2.2 m along the row, but the photos show the
// real street almost level, with ledges and eaves that go on from house to house. So the houses 7 to 9 stand on one level, and their neighbours half way between that and their ground.
const EVEN = { 6: 0.5, 7: 1, 9: 1, 10: 0.5 };
const own = (n, ground) => { const [p, q] = FRONTS[n]; return ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); };
export const level = (n, ground) => own(n, ground) + (own(8, ground) - own(n, ground)) * (EVEN[n] ?? 0) + 0.1;
// So far it lies over the ground at the middle of its front.
export const rise = (n, ground) => level(n, ground) - own(n, ground);

// How far the bodies of the houses, which the city draws, stand back behind these fronts. The same is in `corners` of SITES in shared/stations.js, and a test compares it.
export const BACK = { corner: 0.8, north: 3.15, row: 3.2, gable: 2.3 };

// How deep the covered walkway of the houses 7 to 9 is: through the opening of house 8 one photo sees the window and the door of house 9 where the other has them.
export const WAY = 2;
