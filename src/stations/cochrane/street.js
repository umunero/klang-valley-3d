// What stands in the street around Cochrane: the two white entrance buildings, the glass pyramid of the plaza between them, the bus stop
// of Entrance A, and the fronts of MyTOWN across Jalan Cochrane. Places are from OpenStreetMap (25 December 2026), the shapes from
// the walking videos and Street View of July 2019 (docs/places/cochrane.md).

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { LAMP, STEEL, board, busStop, clad, motorbikes, nameOn } from '../parts.js';

const block = (t, x, z, a, c, lo, hi) => {
  t.wall(x - a, z - c, x + a, z - c, lo, hi); t.wall(x + a, z - c, x + a, z + c, lo, hi);
  t.wall(x + a, z + c, x - a, z + c, lo, hi); t.wall(x - a, z + c, x - a, z - c, lo, hi);
};

// An entrance building: a white box with a grey roof of louvers over the stairs, open at the front, with the name on the front.
// x runs down the stairs, z to the right.
export function entrance(t, letter) {
  const { b, plain } = t, w = 2.4, x0 = -6.2, x1 = 5.2, top = 4.6;
  b.use(0xe5e7e5, KIND.panel, { night: 0.55, lit: 0.1 });
  for (const k of [-1, 1]) {
    b.box(x0, x1, -1.5, top, k * (w + 0.1), k * (w + 0.5), 'xXYzZ');
    t.wall(x0, k * (w + 0.1), x1, k * (w + 0.1), -1.5, top); t.wall(x0, k * (w + 0.5), x1, k * (w + 0.5), -1.5, top);
  }
  b.box(x1 - 0.4, x1, -1.5, top, -w - 0.5, w + 0.5, 'xXYzZ');
  t.wall(x1, -w - 0.5, x1, w + 0.5, -1.5, top);
  // roof of louvers
  b.use(0x6b7176, KIND.louver, { night: 0.5, lit: 0.05 }).box(x0 - 0.3, x1 + 0.1, top, top + 0.35, -w - 0.7, w + 0.7, 'xXyYzZ');
  b.use(0x3c4146, KIND.paint, { night: 0.4 }).box(x0 - 0.31, x0 - 0.2, top - 0.9, top + 0.36, -w - 0.71, w + 0.71, 'xXyYzZ'); // 1 cm around the roof: in one place they flicker
  // On the dark band: the name with the line (KG21) and beside it the letter of the exit. Both look against x, to the street, and stand
  // 3 cm in front of the band: inside it they could not be seen.
  const fx = x0 - 0.33, fy = top - 0.7;
  board(t, 'plaza', [[fx, fy, -1.7], [fx, fy, 1.7], [fx, fy + 0.425, 1.7], [fx, fy + 0.425, -1.7]]);
  board(t, `letter${letter}`, [[fx, fy - 0.04, 2.0], [fx, fy - 0.04, 2.5], [fx, fy + 0.46, 2.5], [fx, fy + 0.46, 2.0]]);
  // light inside
  b.use(LAMP, 0, { glow: 0.8 }).box(x0 + 1, x1 - 1, top - 0.06, top, -0.12, 0.12, 'y');
  if (plain) return;
  // a grey band low on the front
  b.use(0x8f979b, KIND.steel, { night: 0.4 }).box(x0 - 0.02, x0 + 0.02, 0, 0.45, -w - 0.5, -w - 0.1, 'xXzZ');
  b.box(x0 - 0.02, x0 + 0.02, 0, 0.45, w + 0.1, w + 0.5, 'xXzZ');
}

// The plaza between the entrances has a glass pyramid over the upper concourse: 11 m square, 6 m high, in a steel frame.
const PYRAMID = [1272, 2800];
export function* pyramid(t) {
  const { b, g, plain } = t, [px, pz] = PYRAMID, y = t.ground(px, pz), s = 5.5, h = 6;
  const corners = [[px - s, pz - s], [px + s, pz - s], [px + s, pz + s], [px - s, pz + s]];
  const apex = [px, y + h, pz];
  b.use(0x5a6167, KIND.concrete, { night: 0.4 }).box(px - s - 0.3, px + s + 0.3, y - 0.3, y + 0.7, pz - s - 0.3, pz + s + 0.3, 'xXYzZ');
  corners.forEach(([x, z], i) => {
    const [qx, qz] = corners[(i + 1) % 4];
    g.use(0xa9c8d0, KIND.glass, { glow: 0.06 });
    const face = [[x, y + 0.7, z], [qx, y + 0.7, qz], apex], out = [(x + qx) / 2 - px, h, (z + qz) / 2 - pz];
    flat(g, face, out);
    flat(g, face, out.map((v) => -v));
    b.use(STEEL, KIND.steel, { night: 0.5 }).beam([x, y + 0.7, z], apex, 0.12, 0.12);
    if (!plain) b.beam([x, y + 0.7, z], [qx, y + 0.7, qz], 0.1, 0.1);
  });
  block(t, px, pz, s + 0.3, s + 0.3, y - 0.5, y + 0.7);
  yield;
}

// MyTOWN across Jalan Cochrane: the walls of the mall (OpenStreetMap way 408780563, 25 December 2026) that face the street, from the corner at
// Jalan Cochrane to the east, as grey patterned panels over a dark podium (Street View, July 2019), with the name in plain letters. The
// map gives the building 22 m, as high as the clothes here. The shopfronts the city makes by itself have names that are made up: they are covered.
const MYTOWN = [[1231.7, 2595.8], [1262.1, 2643.8], [1260, 2652.2], [1255.5, 2671.9], [1270.9, 2676.1], [1313.7, 2687.6], [1317.2, 2674.1], [1321.7, 2671.5],
  [1326.5, 2668.6], [1359.5, 2678], [1366, 2652.6]];
export function* myTown(t) {
  const y = Math.min(...MYTOWN.map(([x, z]) => t.ground(x, z))) - 0.3, top = y + 22.3;
  clad(t, MYTOWN, [1300, 2560], y, [
    { to: y + 0.9, color: 0x3a3b3d, kind: KIND.tile, night: 0.4 },
    { to: y + 7.5, color: 0x24292d, kind: KIND.paint, night: 0.7, lit: 0.04, glow: 0.3, out: 0.1 },
    { to: y + 8.4, color: 0x585b5e, kind: KIND.paint, night: 0.4, out: 0.8 },
    { to: top, color: (n) => (n % 3 ? 0x8a8c8e : 0x77797c), kind: KIND.panel, night: 0.3, lit: 0.03, out: 0.3 },
  ], { panel: 2.4, off: 0.5 });
  yield;
  nameOn(t, 'myTown', MYTOWN[8], MYTOWN[9], [1300, 2560], y + 10, 12, 1.9, { s: 0.5, off: 1.0, color: 0x2a2d30 });
  yield;
}

// IKEA Cheras (OpenStreetMap way 405795473): a big plain blue box with its name in yellow letters on the south wall, as on Street View of May 2024
// (Jalan Cochrane, from the road south of it). The map gives it 22 m. Only the wall along Jalan Cochrane and the ends of it are clothed;
// the glazed stair tower at the east end of the south wall and the chimney behind are not made.
const IKEA = [[996.8, 2560.4], [986, 2600.8], [1091.3, 2628.7], [1104.4, 2579.8]];
export function* ikea(t) {
  const y = Math.min(...IKEA.map(([x, z]) => t.ground(x, z))) - 0.3, top = y + 22.3;
  clad(t, IKEA, [1050, 2500], y, [
    { to: y + 0.6, color: 0x40454b, kind: KIND.tile, night: 0.4 },
    { to: top - 1.6, color: 0x0a4fb4, kind: KIND.paint, night: 0.35, lit: 0.03 },
    { to: top, color: 0x083f93, kind: KIND.paint, night: 0.35, out: 0.2 },
  ], { panel: 6, off: 0.5 });
  yield;
  nameOn(t, 'ikea', IKEA[2], IKEA[1], [1050, 2500], y + 13, 20, 5, { s: 0.65, off: 0.62, color: 0x0a4fb4 });
  yield;
}

// Sunway Velocity Mall (OpenStreetMap way 458630896): the wall that turns towards Lingkaran SV, as large panels in orange, yellow, pale blue and
// white over a dark ground floor (Street View of May 2024: the walls along Lingkaran SV and Jalan Cheras). The pattern is by eye: the real one
// is made of slanted shapes. The map gives the building 22 m; the real walls are higher (6 to 7 floors).
const SUNWAY = [[1394.5, 3277.5], [1357.5, 3301.7], [1334.1, 3341.9], [1318.2, 3369.1]];
const PATCHES = [0xe9e7e2, 0xe9e7e2, 0xf08a4b, 0xf6c244, 0xc3ccd6, 0xe9e7e2, 0xe9714f, 0xc3ccd6, 0xf6c244, 0xe9e7e2];
// On weak devices the panels are three times as wide (8 in all): the order is chosen so that orange and yellow still show.
const FEW = [0xf08a4b, 0xe9e7e2, 0xf6c244, 0xc3ccd6, 0xe9e7e2, 0xe9714f, 0xf6c244, 0xc3ccd6];
export function* sunwayVelocity(t) {
  const y = Math.min(...SUNWAY.map(([x, z]) => t.ground(x, z))) - 0.3, top = y + 22.3;
  const color = t.plain ? (n) => FEW[n % FEW.length] : (n) => PATCHES[(n * 3 + (n >> 1)) % PATCHES.length];
  clad(t, SUNWAY, [1430, 3340], y, [
    { to: y + 5.2, color: 0x353a40, kind: KIND.paint, night: 0.5, lit: 0.05, glow: 0.2 },
    { to: top, color, kind: KIND.panel, night: 0.3, lit: 0.03, out: 0.15 },
  ], { panel: 5, off: 0.5 });
  yield;
  nameOn(t, 'sunway', SUNWAY[1], SUNWAY[2], [1430, 3340], y + 6.5, 16, 1.8, { s: 0.5, off: 0.8, color: 0x2b2d31 });
  yield;
}

// Bus stop of Entrance A on Jalan Cochrane, taxis' lay-by with bollards, parked motorbikes and lamps: close by.
export function* stop(t) {
  const { b, plain } = t;
  busStop(t, 1237, 2718, 0, 'stopA', { buses: 'bus' });
  yield;
  if (!plain) {
    motorbikes(t, [1228, 2735], [1228, 2750]);
    motorbikes(t, [1224.5, 2736], [1224.5, 2748]);
    b.use(0x6c7378, KIND.steel, { night: 0.4 });
    for (const [x, z] of [[1240, 2745], [1240, 2747.5], [1240, 2750], [1240, 2752.5], [1240, 2755]]) {
      const y = t.ground(x, z);
      b.tube([x, y, z], [x, y + 0.85, z], 0.09, 0.09, 6, true);
    }
    yield;
  }
  for (const [x, z] of [[1252, 2750], [1268, 2790], [1285, 2848], [1262, 2770], [1280, 2830]].slice(0, plain ? 1 : 5)) {
    const y = t.ground(x, z);
    b.use(0x596066, KIND.steel, { night: 0.4 }).tube([x, y - 0.2, z], [x, y + 7, z], 0.09, 0.06, 6, true);
    b.use(LAMP, 0, { glow: 0.9 }).box(x - 0.45, x + 0.45, y + 7, y + 7.08, z - 0.1, z + 0.1, 'yxXzZ');
  }
}
