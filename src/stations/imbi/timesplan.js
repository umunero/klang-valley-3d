// Berjaya Times Square: where everything stands. See docs/places/timessquare.md.
//
// The outlines come from OpenStreetMap (the building parts of "Berjaya Times Square", 25 December 2026), turned into a frame that
// follows the front on Jalan Imbi: u runs along the front (east-north-east), v runs into the building (south-south-east), both in
// metres. The two towers are the "West Wing" and the "East Wing" of OpenStreetMap, 48 levels and 203 m each, 169 m apart. The mall
// lies between them with 10 levels at the front and 7 to 12 levels behind it. The outlines are [M] (from the map); the heights of
// the parts are [G] (the levels of OpenStreetMap times 4.6 m).

export const X0 = -217.7, Z0 = 1695.9, AX = 0.9583, AZ = -0.2858;
// A place of the frame in the world, and a place of the world in the frame.
export const at = (u, v) => [X0 + u * AX - v * AZ, Z0 + u * AZ + v * AX];
export const uvOf = (x, z) => [(x - X0) * AX + (z - Z0) * AZ, -(x - X0) * AZ + (z - Z0) * AX];

export const LEVEL = 4.6; // metres of one level of the mall [G]. The towers have 4.23 m (203 m in 48 levels).
export const TOWER = 203; // metres, as OpenStreetMap and the map have it

// The area of an outline, positive when it runs clockwise on the map (u to the right, v down).
export const size = (poly) => poly.reduce((s, [u, v], i) => s + u * poly[(i + 1) % poly.length][1] - poly[(i + 1) % poly.length][0] * v, 0) / 2;
// Every outline runs clockwise, so that the left of a side is outside and front() looks outwards.
const clockwise = (poly) => (size(poly) < 0 ? poly.reverse() : poly);

export const WEST = clockwise([[-23.5, 0.3], [0, 0], [1.7, 87.6], [-21.9, 87.6]]); // the hotel: West Wing
export const EAST = clockwise([[145.6, 0], [169.1, -0.4], [170.7, 86.5], [147.1, 86.4]]); // East Wing
export const TOWERS = [{ id: 'west', top: TOWER, poly: WEST }, { id: 'east', top: TOWER, poly: EAST }];

// The parts of the mall. `top` is the height in metres above the street, `kind` how the walls look.
export const PARTS = [
  // The front block: 10 levels, 60 m deep at both ends and 40 m behind the main entrance.
  { id: 'front', top: 10 * LEVEL, kind: 'stone', poly: [[0, 0], [146, 0], [146.8, 60.2], [99.6, 60], [99.7, 40.7], [43.7, 40.5], [43.9, 61], [1.3, 60.8]] },
  // Behind the main entrance, a block of 12 levels.
  { id: 'centre', top: 12 * LEVEL, kind: 'stone', poly: [[43.7, 40.5], [99.7, 40.7], [99.4, 97.1], [44.2, 95.8]] },
  // Blocks of 11 levels behind the two ends of the front.
  { id: 'westback', top: 11 * LEVEL, kind: 'stone', poly: [[1.3, 60.8], [43.9, 61], [44.1, 89.7], [1.7, 89]] },
  { id: 'eastback', top: 11 * LEVEL, kind: 'stone', poly: [[99.6, 60], [140.7, 60.2], [141.3, 91.1], [99.4, 90.3]] },
  // The strip on the south side, 10 levels.
  { id: 'south', top: 10 * LEVEL, kind: 'salmon', poly: [[-21.9, 87.6], [163, 91], [162.9, 101.2], [66.4, 99.5], [-7.6, 98.2], [-18.3, 98], [-21.8, 94.1]] },
  // The black glass bulge on the south side, 8 levels.
  { id: 'glass', top: 8 * LEVEL, kind: 'glass', poly: [[-7.6, 98.2], [66.4, 99.5], [61.9, 107.8], [52.9, 116.5], [41.7, 122.1], [34, 123.2], [29.2, 123.9], [15.5, 121.3], [3.4, 114.3], [-5.5, 103.5]] },
  // The big block in the south-east, 7 levels.
  { id: 'southeast', top: 7 * LEVEL, kind: 'salmon', poly: [[34, 123.2], [30.8, 127.8], [30.3, 131.6], [33.8, 134.2], [84.1, 154.8], [93.7, 151.9], [129.5, 146.3], [163.7, 153.1], [185.8, 153], [196.5, 150.9], [205.3, 141.5], [209.1, 132.2], [209.2, 116.9], [203.6, 101.9], [196.7, 98.9], [186.7, 97.4], [163, 97.6], [162.9, 101.2], [66.4, 99.5], [61.9, 107.8], [52.9, 116.5], [41.7, 122.1]] },
  // Along the west face of the hotel, 11 levels. It has the side door of the hotel (an entrance of OpenStreetMap).
  { id: 'westannex', top: 11 * LEVEL, kind: 'stone', poly: [[-27.5, 16.1], [-23.2, 16], [-22.1, 71.1], [-26.5, 71.2], [-26.7, 62.6], [-29.4, 62.7], [-32.7, 52.7], [-35.3, 44.7], [-29.9, 24.5], [-27.4, 24.5]] },
  // Low parts east of the East Wing; the map has them 12 m high.
  { id: 'eastannex', top: 3 * LEVEL, kind: 'salmon', poly: [[169.1, 4], [172, 4], [174.1, 24.5], [182.7, 42.4], [177.3, 62.6], [173.1, 71.2], [173.4, 83.1], [182.7, 89.8], [186.7, 97.4], [163, 97.6], [163, 91], [170.7, 86.5]] },
];
PARTS.forEach((p) => clockwise(p.poly));
export const ALL = [...PARTS, ...TOWERS];

// The two round things on the roof of the front block, 12 levels high [M]: [u, v, radius, metres, pointed roof].
export const DRUMS = [[54.6, 22.1, 6.1, 2 * LEVEL, true], [88.9, 24.9, 6.1, 2 * LEVEL, false]];

// The main entrance of OpenStreetMap is in the middle of the front (u = 72.9, v = 0), and the front is 146 m long between the towers.
export const MAIN = 72.9;
export const FRONT = 146;
// The front has BAYS bays between BAYS + 1 pilasters, each WIDE metres wide. The porch with the main doors lies between pilasters 9 and
// 12, so that its middle is the main entrance of OpenStreetMap. pilaster(k): the middle of pilaster k, metres along the front.
export const BAYS = 21, WIDE = 2, PORCH = [9, 12];
export const PORCH_DEEP = 9.5; // metres from the face of the pilasters to the doors
export const pilaster = (k) => WIDE / 2 + (k * (FRONT - WIDE)) / BAYS;

export const inside = (poly, u, v) => {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ui, vi] = poly[i], [uj, vj] = poly[j];
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) odd = !odd;
  }
  return odd;
};

// The direction in from a side of a clockwise outline: to the right of the way.
function norm(p, q) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
}

// The outline moved inwards by d metres (outwards when d is negative). Only for outlines that bend the same way everywhere.
export function inset(poly, d) {
  const n = poly.length;
  return poly.map((p, i) => {
    const a = poly[(i + n - 1) % n], c = poly[(i + 1) % n];
    const n0 = norm(a, p), n1 = norm(p, c), k = 1 + n0[0] * n1[0] + n0[1] * n1[1];
    return [p[0] + ((n0[0] + n1[0]) * d) / k, p[1] + ((n0[1] + n1[1]) * d) / k];
  });
}

export const middle = (poly) => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
