// Houses 2, 4 and 5 of Jalan Panggong: the tall ones. House 2 is of pale painted brick with a floor of glass on top, house 4 a narrow tower of concrete, house 5 has balconies
// between slanted fins. The upper floors of 4 and 5 stand out over the pavement.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, ledge, niche, opening, pane, plate, soft, strip } from '../kit/shapes.js';
import { across, aircon, awning, bamboo, bed, lantern, pipe, planter } from '../kit/things.js';
import { BACK } from './plan.js';

const LONG = 33.4; // how long these houses are, from the street to the lane behind
const SKEW = 0.026; // metres that a wall between two houses goes to the south with every metre away from the street

export function far(o, n) {
  ({ 2: brick, 4: tower, 5: balconies })[n](o);
  names(o, n);
}

export function near(o, n) {
  if (!o.plain) ({ 2: brickNear, 4: towerNear, 5: balconiesNear })[n](o);
}

// The boards with names, and the clothes before the shop of house 2. One knows the street by them, so weak devices get them too.
function names(o, n) {
  const z = HANG4;
  if (n === 2) {
    board(o, 'clothes', [[0.5, 0.12, -0.22], [3.0, 0.12, -0.22], [3.0, 1.78, -0.22], [0.5, 1.78, -0.22]]);
    board(o, 'clothes', [[3.0, 0.12, -0.3], [5.45, 0.12, -0.3], [5.45, 1.78, -0.3], [3.0, 1.78, -0.3]]);
  } else if (n === 4) {
    for (const k of [-1, 1]) board(o, 'picture', [[0.99 + 0.066 * k, 12.3, z + (k < 0 ? 0.15 : 1.25)], [0.99 + 0.066 * k, 12.3, z + (k < 0 ? 1.25 : 0.15)], [0.99 + 0.066 * k, 14.1, z + (k < 0 ? 1.25 : 0.15)], [0.99 + 0.066 * k, 14.1, z + (k < 0 ? 0.15 : 1.25)]]);
  } else {
    // Two signs across the street at the pier in the middle, one over the other.
    across(o, 'gallery', 5.75, 12.3, 14.35, 1.9, 3.0, { thick: 0.24, frame: 0x8d8a1c });
    across(o, 'wanfo', 5.7, 7.35, 9.45, 1.9, 3.0, { thick: 0.24, frame: 0x8f8747 });
    board(o, 'yellow', [[0.13, 6.08, HANG5 - 0.055], [5.62, 6.08, HANG5 - 0.055], [5.62, 7.02, HANG5 - 0.055], [0.13, 7.02, HANG5 - 0.055]]);
    board(o, 'basket', [[5.5, 2.75, 0.73], [10.6, 2.75, 0.73], [10.6, 6.95, 0.73], [5.5, 6.95, 0.73]]);
    board(o, 'wushu', [[1.83, 3.33, -0.874], [3.32, 3.33, -0.874], [3.32, 4.42, -0.874], [1.83, 4.42, -0.874]]);
  }
}

// The bare wall of a tall house over its low neighbour, 5 cm before the wall that the city draws. left: the north side. make(s, long) paints it: x runs to the back on the south
// side, and from the back to the street on the north side.
function flank(o, left, long, make) {
  const x = left ? -0.05 : o.wide + 0.05, back = [x + long * SKEW, -long], street = [x, 0];
  beside(o, ...(left ? [back, street] : [street, back]), (s) => make(s, long));
}

// A flat roof over the part before the body of the city, with a low wall round it, which stands 2 cm out from the walls below it.
function top(o, y, out, color) {
  const { b, wide: w } = o, e = 0.02;
  b.use(0x8f8c86, KIND.concrete, { night: 0.05 }).face([[0, y, out], [w, y, out], [w, y, -BACK.row - 0.3], [0, y, -BACK.row - 0.3]]);
  b.use(color, 0, { night: 0.1 });
  for (const [x0, x1, z0, z1] of [[-e, w + e, out - 0.18, out + e], [-e, 0.18, -BACK.row, out - 0.18], [w - 0.18, w + e, -BACK.row, out - 0.18]]) b.box(x0, x1, y - 0.02, y + 0.45, z0, z1);
}

// ---------- house 2 ----------

const PAIRS = [9.6, 14, 18.3, 22.55], GREY = 0x97979a, TRIM = 0xf1f0ec, PALE = 0xe3e2df;

function brick(o) {
  const { b, wide: w, plain } = o, deep = 14;
  // The front: pale brick at both edges, grey plaster between.
  b.use(PALE, KIND.brick, { night: 0.18 });
  for (const [x0, x1] of [[-0.11, 0.95], [w - 0.95, w]]) b.box(x0, x1, 6.7, 22.6, -0.1, 0, 'xXyZ'); // at the lane 1 cm past the wall of that side
  b.use(GREY, KIND.plaster, { night: 0.18, tint: 0.2 });
  strip(b, 0.95, w - 0.95, 6.7, 22.6, -0.09);
  strip(b, 0, w, 23.1, 24.42, 0, 1, 0.95);
  // White ledges in pairs, round the corner to the north side.
  const line = [[deep * SKEW, -deep], [0, 0], [w, 0], [w, -1.2]], step = (y) => (plain ? [[0, y, 0.7], [0.16, y + 0.06], [0.16, y + 0.17], [0, y + 0.18]] : [[0, y, 0.55], [0.07, y + 0.005, 0.7], [0.07, y + 0.06, 0.95], [0.16, y + 0.09, 0.8], [0.17, y + 0.17, 1.02], [0, y + 0.19, 1]]);
  for (const y of PAIRS) {
    b.use(0xaaa59f, KIND.plaster, { night: 0.18, tint: 0.3 });
    ledge(b, line, [[0.012, y + 0.1, 0.9], [0.012, y + 0.5, 0.75]]);
    b.use(TRIM, 0, { night: 0.21 });
    ledge(b, line, step(y));
    ledge(b, line, step(y + 0.46));
  }
  // One large window on each floor, a grille over it.
  for (const y of [10.55, 15, 19.3]) {
    b.use(0x3f4143, KIND.louver, { night: 0.12 }).box(1.15, 4.85, y + 2.62, y + 3.28, -0.09, 0.0, 'xXyZ');
    pane(o, { x0: 1.1, x1: 4.9, y0: y - 0.05, y1: y + 2.6, z: 0.05, side: 0.32, frame: TRIM, glass: y < 12 ? 0x7d5562 : 0x5d6b77, deep: 0.12, light: 0.3, room: y > 12 && y < 18 ? 0.75 : 0 }); // a pink curtain on the second floor
    b.use(0x2c2f33, 0, { night: 0.12 });
    const x0 = 1.42, x1 = 4.58, y0 = y + 0.27, y1 = y + 2.28, z = -0.06, r = 0.03;
    for (const [p, q] of [[x0, 0.035], [x1 - 0.035, 0.035]]) strip(b, p, p + q, y0, y1, z);
    for (const q of [y0, y0 + 0.5, y1 - 0.53, y1 - 0.035]) strip(b, x0, x1, q, q + 0.035, z);
    for (const p of [2.45, 3.55]) strip(b, p - r / 2, p + r / 2, y0 + 0.5, y1 - 0.5, z);
    for (const [p, q] of [[y0, y0 + 0.5], [y1 - 0.5, y1]]) strip(b, 3 - r / 2, 3 + r / 2, p, q, z);
  }
  // Two narrow windows with round heads on the first floor.
  for (const x of [1.25, 3.4]) {
    const n = plain ? 6 : 14, outer = opening(x, x + 1.35, 6.75, 9.05, 0.8, n), inner = opening(x + 0.32, x + 1.03, 6.85, 8.75, 0.52, n);
    b.use(TRIM, 0, { night: 0.21 });
    plate(b, outer, [inner], { z: 0.03, deep: 0.1 });
    b.use(0x2f373d, KIND.room, { night: 0.12, tint: 0.7 });
    plate(b, inner, [], { z: -0.06 });
    b.use(0x2c2f33, 0, { night: 0.12 });
    strip(b, x + 0.66, x + 0.69, 6.85, 8.75, -0.05);
    strip(b, x + 0.32, x + 1.03, 8.1, 8.14, -0.049);
  }
  // The white band with the name, from the lane round the corner. What the name says cannot be read in any photo: the board stays empty.
  b.use(0xeceae6, KIND.brick, { night: 0.21 });
  ledge(b, line, [[0.05, 4.95, 0.75], [0.05, 5.3, 1], [0.05, 6.72, 1], [0, 6.74, 1]]);
  b.use(0x46464a, 0, { night: 0.15 });
  for (const y of [5.05, 6.6]) ledge(b, line, [[0.05, y, 0.9], [0.075, y], [0.075, y + 0.05], [0.05, y + 0.05]]);
  b.use(0x26282a, 0, { night: 0.24 }).box(0.75, 4.15, 5.55, 6.4, 0.05, 0.13, 'xXyYZ');
  b.use(0xf4f3ef, KIND.paint, { night: 0.7 });
  strip(b, 0.81, 4.09, 5.61, 6.34, 0.14);
  // The flat roof over the pavement, also along the lane.
  const roof = [[-1.0, 1.1], [w + 0.35, 1.1], [w + 0.35, 0.02], [0.02, 0.02], [deep * SKEW, -deep], [deep * SKEW - 1.0, -deep]];
  b.use(0xd3dadb, 0, { night: 0.12 }).face(roof.map(([x, z]) => [x, 4.95, z]));
  b.use(0x453f3b, KIND.ribs, { night: 0.3 }).face(roof.map(([x, z]) => [x, 4.75, z]).reverse());
  b.use(0xe5e9e9, 0, { night: 0.18 });
  ledge(b, [[deep * SKEW - 1.0, -deep], [-1.0, 1.1], [w + 0.35, 1.1], [w + 0.35, 0]], [[0, 4.75, 0.9], [0, 4.95, 1]]);
  // The shop: open to the street, full of clothes.
  b.use(0x7a6353, 0, { night: 0.7, lit: 0.14 });
  niche(b, 0.42, w - 0.42, -0.5, 4.75, -2.7, 0, 0.8, false);
  o.wall(0, -0.7, w, -0.7, -1, 4);
  b.use(0xe6e4df, KIND.plaster, { night: 0.27, tint: 0.4 });
  for (const [x0, x1] of [[-0.06, 0.42], [w - 0.42, w]]) b.box(x0, x1, -0.5, 4.75, -0.6, 0.02, 'xXZ');
  b.use(0xfff0d2, 0, { glow: 0.6 });
  for (const x of [1.4, 3, 4.6]) b.box(x - 0.5, x + 0.5, 4.6, 4.66, -1.5, -1.38);
  // Blinds of pale cloth hang from the edge of that roof.
  b.use(0xe0b78c, KIND.cloth, { night: 0.27 });
  for (const [x0, x1, y] of [[1.0, 2.75, 2.85], [2.78, 4.0, 2.8], [4.03, 5.75, 2.72]]) {
    soft(b, [[x0, y, 0.98], [x1, y, 0.98], [x1, 4.75, 1.0], [x0, 4.75, 1.0]], [1, 1, 0.92, 0.92]);
    soft(b, [[x1, y, 0.97], [x0, y, 0.97], [x0, 4.75, 0.99], [x1, 4.75, 0.99]], [0.62, 0.62, 0.5, 0.5]);
  }
  north(o, deep, line);
  flank(o, false, LONG, (s, long) => { b.use(0xa19f9c, KIND.plaster, { night: 0.08, tint: 0.5 }); strip(b, 0, long, 7.9, 24.42, 0, 0.9, 1); });
  // The floor of glass, set back a little, with a flat roof.
  b.use(0x86aebf, KIND.glass, { night: 0.24 }).box(0.25, w - 0.25, 24.4, 27.15, -9, -0.25, 'xXZz');
  b.use(0xeef2f3, 0, { night: 0.12 });
  for (let x = 0.25; x <= w - 0.2; x += 1.1) b.box(x - 0.03, x + 0.03, 24.4, 27.15, -0.25, -0.2, 'xXZ');
  for (const y of [25.1, 26.5]) b.box(0.25, w - 0.25, y - 0.025, y + 0.025, -0.25, -0.2, 'yYZ');
  for (const [x, side] of [[0.25, 'xzZ'], [w - 0.25, 'XzZ']]) for (let z = -1.35; z > -9; z -= 1.1) b.box(x - 0.05, x + 0.05, 24.4, 27.15, z - 0.03, z + 0.03, side);
  b.use(0x73777a, 0, { night: 0.1 }).box(0.05, w - 0.05, 27.15, 27.34, -9.2, 0);
  top(o, 24.4, 0, 0xa09f9e);
}

// The side to the lane, seen from the square: brick, a plain field, blocks with holes, windows with white frames.
function north(o, deep) {
  const { b } = o, floors = [[6.72, 9.62], [10.24, 14.02], [14.64, 18.32], [18.94, 22.57]];
  flank(o, true, deep, (s, long) => {
    const at = (from, to) => [long - to, long - from]; // metres from the street
    for (const [y0, y1] of floors) {
      b.use(PALE, KIND.brick, { night: 0.18 });
      b.box(...at(0, 1.1), y0, y1, 0, 0.05, 'xyZ');
      b.use(GREY, KIND.plaster, { night: 0.18, tint: 0.35 });
      strip(b, ...at(1.1, 3.25), y0, y1, 0);
      strip(b, ...at(8.4, long), y0, y1, 0);
      b.use(TRIM, 0, { night: 0.18 });
      for (const x of [3.25, 8.15]) s.b.box(...at(x, x + 0.4), y0, y1, 0, 0.06, 'xXZ');
      b.use(0x8d8c8a, 0, { night: 0.18 });
      strip(b, ...at(3.6, 8.2), y0, y1, 0.0);
      const [l, r] = at(3.65, 8.15), m = (l + r) / 2;
      for (const [x0, x1] of [[l, m], [m, r]]) board(s, 'blocks', [[x0, y0, 0.012], [x1, y0, 0.012], [x1, y1, 0.012], [x0, y1, 0.012]]);
      for (const x of [8.75, 11.45]) {
        const [x0, x1] = at(x, x + 2.3), h = Math.min(y1 - y0 - 0.7, 2.3);
        pane(s, { x0, x1, y0: y0 + 0.35, y1: y0 + 0.35 + h, z: 0.06, side: 0.2, frame: TRIM, glass: 0x4c5862, bars: [[0.33, 0.67], [0.3]], deep: 0.05, light: 0.2, room: (Math.round(y0) + Math.round(x)) % 4 ? 0 : 0.6 });
      }
    }
    b.use(0xa09f9e, KIND.plaster, { night: 0.12, tint: 0.5 });
    strip(b, 0, long, 23.1, 24.42, 0);
    // Below the flat roof: a plain wall along the lane.
    b.use(0xd8d5cf, KIND.plaster, { night: 0.24, tint: 0.6 });
    strip(b, 0, long, -1.2, 4.76, 0, 0.75, 0.8);
  });
}

function brickNear(o) {
  const { b, wide: w } = o;
  // The rail for the clothes, lanterns under the roof: one is gold and larger.
  b.use(0x9b9b9b, KIND.steel, { night: 0.24 });
  b.box(0.45, 5.5, 1.74, 1.77, -0.24, -0.21);
  lantern(o, -0.55, 4.15, 0.65, 0.27, 0xd09b27);
  for (const [x, y, z, r] of [[0.1, 4.2, 0.7, 0.2], [0.5, 4.05, 0.45, 0.22], [0.3, 3.65, 0.6, 0.2], [0.85, 4.2, 0.2, 0.2], [1.2, 3.9, 0.45, 0.2], [-0.6, 4.25, -1.5, 0.2], [-0.6, 4.25, -3.2, 0.2], [-0.6, 4.25, -4.9, 0.2]]) lantern(o, x, y, z, r);
  b.use(0x8a8a88, 0, { night: 0.18 });
  pipe(b, [[w - 0.12, 22.4, 0.07], [w - 0.12, 4.95, 0.07]], 0.045, 6);
}

// ---------- house 4 ----------

const HANG4 = 0.85, SLAB = 0xc9c8c4;

function tower(o) {
  const { b, wide: w, plain } = o, z = HANG4, hi = 22.4;
  // Two piers, a grey field between them with an opening on every floor.
  b.use(0xd8d7d3, KIND.plaster, { night: 0.15, tint: 0.5 }).box(0, 0.9, 5.6, hi, -0.2, z, 'xXyZ');
  b.use(0xe2e1dd, KIND.plaster, { night: 0.15, tint: 0.5 }).box(w - 0.8, w, 5.6, hi, -0.2, z, 'xXyZ');
  const holes = [[6.45, 7.95], [10.1, 11.5], [13.6, 15.2], [17.6, 20.15]], x0 = 0.9, x1 = w - 0.8, f = z - 0.22;
  b.use(0xaeaeab, KIND.plaster, { night: 0.15, tint: 0.5 });
  let y = 5.6;
  for (const [a, c] of [...holes, [hi, hi]]) {
    strip(b, x0, x1, y, a, f, 0.95, 1);
    y = c;
  }
  for (const [a, c] of holes) {
    b.use(0x8c8a86, KIND.plaster, { night: 0.21, tint: 0.6 });
    niche(b, x0, x1, a, c, -0.9, f, 0.6);
    // A door and a window at its back.
    b.use(0x20262a, KIND.room, { night: 0.24, tint: a > 12 && a < 16 ? 0.7 : 0 });
    strip(b, x0 + 0.35, x0 + 1.75, a + 0.12, c - 0.3, -0.88, 1, 0.7);
    b.use(0xb9bcbc, 0, { night: 0.18 });
    for (const s of [0.3, 1.02, 1.72]) strip(b, x0 + s, x0 + s + 0.05, a + 0.1, c - 0.28, -0.87, 0.9, 0.7);
  }
  b.use(0x77777a, 0, { night: 0.18 }).face([[0.9, 5.6, -0.2], [x1, 5.6, -0.2], [x1, 5.6, f], [0.9, 5.6, f]]);
  // On top a white band with holes and upright fins.
  b.use(0xe2e1dd, KIND.plaster, { night: 0.12, tint: 0.5 }).box(-0.01, w + 0.01, 20.2, hi, 0, z + 0.05, 'xXyZ');
  b.use(0x4a4a48, 0, { night: 0.1 });
  for (let i = 0; i < 7; i++) strip(b, 0.7 + i * 0.76, 0.86 + i * 0.76, 20.5, 20.95, z + 0.06);
  b.use(0x6f6f6d, 0, { night: 0.1 });
  strip(b, 0.3, w - 0.3, 21.2, 22.0, z + 0.06, 0.8, 0.6);
  b.use(0xdad9d5, 0, { night: 0.12 });
  for (let i = 0; i < (plain ? 9 : 18); i++) { const x = 0.36 + i * (plain ? 0.62 : 0.305); strip(b, x, x + (plain ? 0.2 : 0.1), 21.2, 22.0, z + 0.07); }
  // Marks of dark letters down the right pier: they cannot be read in the photos.
  b.use(0x3a3a38, 0, { night: 0.15 });
  for (let i = 0; i < 8; i++) for (const [p, q, u, v] of [[0, 0.36, 0.3, 0.36], [0.15, 0.21, 0, 0.42], [0.02, 0.34, 0.12, 0.18]]) strip(b, w - 0.58 + p, w - 0.58 + q, 18.9 - i * 0.62 + u, 18.9 - i * 0.62 + v, z + 0.006);
  // The bare side over house 3: brown render in lifts of 1.2 m.
  flank(o, true, LONG, (s, long) => {
    for (let i = 0, h = 8; h < 22.4; i++, h += 1.2) { b.use([0xa88d76, 0xb0957d, 0xa38973][i % 3], KIND.plaster, { night: 0.08, tint: 0.5 }); strip(b, 0, long, h, Math.min(22.4, h + 1.2), 0, 0.86, 1.02); }
  });
  flank(o, false, LONG, (s, long) => { b.use(0xb5b3ae, KIND.plaster, { night: 0.05, tint: 0.5 }); strip(b, 0, long, 20, 22.42, 0); });
  // The awning over the plants, the grey sheet over the shops, the picture that hangs across the street.
  awning(b, 0.55, w - 0.45, 7.55, 8.7, 0.95, 0x5e2430, { z, plain, stripe: 0x561f2a, hem: 0.16 });
  b.use(0x98a09c, KIND.ribs, { night: 0.12 }).face([[-0.2, 4.85, 1.95], [w + 0.2, 4.85, 1.95], [w, 5.55, z], [0, 5.55, z]]);
  b.use(0x5f6562, KIND.ribs, { night: 0.21 }).face([[w + 0.2, 4.84, 1.95], [-0.2, 4.84, 1.95], [0, 5.54, z], [w, 5.54, z]]);
  b.use(0x8d5a35, 0, { night: 0.18 }).box(0.93, 1.05, 12.25, 14.15, z + 0.1, z + 1.3);
  // The shops below.
  b.use(0x67574b, 0, { night: 0.3, lit: 0.05 });
  niche(b, 0.45, w - 0.45, -0.5, 5.55, -1.6, 0.1, 0.7, false);
  strip(b, 0.45, w - 0.45, 4.2, 5.6, 0.1, 0.8, 0.6);
  o.wall(0, -0.7, w, -0.7, -1, 4);
  b.use(0xe6e3dc, KIND.plaster, { night: 0.27, tint: 0.5 });
  for (const x of [0, w - 0.45]) b.box(x, x + 0.45, -0.5, 5.6, -0.7, 0.12, 'xXZ');
  b.use(0xc9a37a, 0, { night: 0.27 }).box(0.45, 4.6, 3.35, 4.45, -0.3, 0.14, 'xXyYZ');
  b.use(0xdedbd3, 0, { night: 0.3 }).box(0.75, 1.0, -0.4, 3.35, -0.7, 0, 'xXZ').box(2.75, 3.05, -0.4, 3.35, -0.7, 0, 'xXZ');
  b.use(0xb9b6ae, KIND.louver, { night: 0.27 });
  strip(b, 1.0, 2.75, -0.4, 3.35, -0.55, 0.95, 0.75);
  b.use(0xb32c1c, KIND.paint, { night: 0.7, lit: 0.1 }).box(4.85, 4.97, 3.4, 4.75, 0.15, 0.7);
  top(o, hi, z, SLAB);
}

function towerNear(o) {
  const { b, wide: w } = o, z = HANG4;
  aircon(o, 1.0, 10.15, { w: 0.85, z: z - 0.5, deep: 0.35 });
  aircon(o, 1.0, 10.15, { w: 0.85, z: z - 0.5, deep: 0.35, near: true });
  aircon(o, 3.95, 10.15, { w: 0.85, z: z - 0.5, deep: 0.35 });
  aircon(o, 3.95, 10.15, { w: 0.85, z: z - 0.5, deep: 0.35, near: true });
  bed(o, 'grass', 1.0, w - 0.9, z - 0.35, 0.15, 0.75, 0.9, { foot: () => 6.45, seed: 9 });
  bed(o, 'palm', 1.4, w - 1.2, z - 0.55, 0.1, 1.05, 1.0, { foot: () => 6.45, seed: 2 });
  b.use(0x2e2e2d, 0, { night: 0.12 });
  for (const y of [12.6, 13.8]) b.box(0.97, 1.01, y - 0.02, y + 0.02, z - 0.2, z + 0.12, 'xXyY');
  b.use(0x3c3b39, 0, { night: 0.12 });
  pipe(b, [[w - 0.95, 20.2, z - 0.16], [w - 0.95, 5.7, z - 0.16]], 0.035, 6);
}

// ---------- house 5 ----------

const HANG5 = 1.4, FLOORS = [[8.6, 10.6], [12.15, 14.25], [15.8, 18.1]], RAW = 0xc4c3be;

function balconies(o) {
  const { b, wide: w, plain } = o, z = HANG5, low = 7.25, hi = 20.3, bays = [[0.5, 5.3], [6.3, w - 0.9]], piers = [[0, 0.5], [5.3, 6.3], [w - 0.9, w]];
  b.use(RAW, KIND.concrete, { night: 0.15 });
  for (const [x0, x1] of piers) b.box(x0, x1, low, hi, -0.2, z + 0.06, 'xXZ');
  for (const [i, [x0, x1]] of bays.entries()) {
    let y = low;
    for (const [a, c] of [...FLOORS, [hi, hi]]) {
      b.use(0xcfcec9, KIND.concrete, { night: 0.15 });
      strip(b, x0, x1, y, a, z, 0.92, 1.02);
      y = c;
    }
    for (const [k, [a, c]] of FLOORS.entries()) {
      b.use(0x9d9c98, KIND.plaster, { night: 0.24, tint: 0.8 });
      niche(b, x0, x1, a, c, 0.15, z, 0.62);
      // The back of a balcony: a window with a pale frame, a door, a bare piece of wall.
      b.use(0x2a3238, KIND.room, { night: 0.24, tint: (k * 2 + Math.round(x0)) % 3 ? 0 : 0.75 });
      strip(b, x0 + 0.35, x0 + 2.0, a + 0.1, c - 0.35, 0.17, 1, 0.75);
      b.use(0x2a3238, KIND.paint, { night: 0.24 });
      strip(b, x1 - 1.35, x1 - 0.55, a, c - 0.35, 0.17, 1, 0.75);
      b.use(0xd9d7d1, 0, { night: 0.21 });
      for (const s of [0.3, 1.13, 1.96]) strip(b, x0 + s, x0 + s + 0.07, a + 0.05, c - 0.3, 0.18, 0.9, 0.65);
      strip(b, x0 + 0.3, x0 + 2.03, a + 0.05, a + 0.13, 0.182, 0.9, 0.9);
      // A thin beam across the opening.
      b.use(0xb7b6b1, KIND.concrete, { night: 0.15 }).box(x0, x1, c - 0.42, c - 0.28, z - 0.2, z - 0.06, 'yYZ');
      // Two fins stand before every opening: upright slabs that end in a slant.
      b.use(0xbdbcb7, KIND.concrete, { night: 0.15 });
      for (const x of [x0 + 0.3, x1 - 0.95]) {
        const side = [[z - 0.02, a - 1.12], [z + 0.36, a - 0.5], [z + 0.36, c], [z - 0.5, c], [z - 0.5, a], [z - 0.02, a]], at = ([q, v], p) => [p, v, q];
        for (const [p, turn] of [[x, true], [x + 0.13, false]]) {
          const face = [[side[0], side[1], side[2], side[5]], [side[5], side[2], side[3], side[4]]];
          for (const f of face) b.face((turn ? f : [...f].reverse()).map((v) => at(v, p)));
        }
        b.face([at(side[1], x), at(side[1], x + 0.13), at(side[2], x + 0.13), at(side[2], x)]);
        soft(b, [at(side[0], x), at(side[0], x + 0.13), at(side[1], x + 0.13), at(side[1], x)], [0.55, 0.55, 0.7, 0.7]);
      }
      if (!plain && k + i === 1) aircon(o, x1 - 2.2, a + 0.05, { z: 0.5, deep: 0.35 });
    }
    // Holes and a row of fins below the roof.
    b.use(0x454442, 0, { night: 0.1 });
    for (let x = x0 + 0.35; x < x1 - 0.2; x += 0.85) strip(b, x, x + 0.17, 18.45, 18.9, z + 0.006);
    b.use(0x757471, 0, { night: 0.1 });
    strip(b, x0, x1, 19.1, 19.88, z + 0.006, 0.75, 0.55);
    b.use(0xd2d1cc, 0, { night: 0.12 });
    for (let x = x0 + 0.05; x < x1 - 0.05; x += plain ? 0.6 : 0.3) strip(b, x, x + (plain ? 0.2 : 0.1), 19.1, 19.88, z + 0.02);
  }
  // The underside, and the dark open space of the shops below it.
  b.use(0x8b8a86, KIND.concrete, { night: 0.21 });
  soft(b, [[0, low, -0.1], [w, low, -0.1], [w, low, z + 0.06], [0, low, z + 0.06]], [0.45, 0.45, 0.85, 0.85]);
  flank(o, false, LONG, (s, long) => { b.use(0xa9a7a2, KIND.concrete, { night: 0.05 }); strip(b, 0, long, 8.6, 20.32, 0, 0.9, 1); });
  flank(o, true, 0.2, (s, long) => { b.use(RAW, KIND.concrete, { night: 0.05 }); strip(b, 0, long, 20, 20.32, 0); });
  top(o, hi, z, RAW);
  market(o, low);
}

// Its ground floor: two rows of shops, one over the other, behind the line of the front.
function market(o, low) {
  const { b, wide: w, plain } = o;
  b.use(0x5d5650, KIND.plaster, { night: 0.27, tint: 0.6 });
  niche(b, 0.35, 5.35, -0.5, low, -2.4, -0.1, 0.62, false);
  niche(b, 5.75, w - 0.8, -0.5, low, -2.4, -0.1, 0.6, false);
  o.wall(0, -1.1, w, -1.1, -1, 4);
  b.use(0xd9d6ce, KIND.plaster, { night: 0.24, tint: 0.5 });
  for (const [x0, x1] of [[0, 0.35], [5.35, 5.75], [w - 0.8, w]]) b.box(x0, x1, -0.5, low, -0.7, -0.08, 'xXZ');
  // Shops of the left half: a yellow and a red board, a grey shutter, a white wall with a name.
  b.use(0x4a4541, 0, { night: 0.18 });
  strip(b, 0.35, 5.35, 3.25, 3.45, -0.97, 1, 1);
  b.use(0xe5e2da, KIND.plaster, { night: 0.27, tint: 0.5 }).box(2.1, 3.4, -0.5, 3.3, -1.1, -0.98, 'xXZ');
  b.use(0x9b9b98, KIND.louver, { night: 0.24 });
  strip(b, 2.35, 3.2, -0.5, 2.3, -0.97, 0.95, 0.8);
  strip(b, 3.55, 5.2, -0.5, 2.9, -1.0, 0.7, 0.5);
  b.use(0xd3b43c, KIND.paint, { night: 0.55 }).box(0.45, 1.75, 3.35, 4.45, -1.0, -0.9, 'xXyYZ');
  b.use(0xa32c22, KIND.paint, { night: 0.55 }).box(1.8, 3.35, 3.3, 4.45, -1.0, -0.88, 'xXyYZ');
  if (!plain) for (const x of [1.15, 2.05]) aircon(o, x, 4.55, { z: -0.95, w: 0.85, deep: 0.35 });
  // The long yellow board below the edge of the upper floors.
  b.use(0xe0b21f, KIND.paint, { night: 0.7 }).box(0.1, 5.65, 6.05, 7.05, HANG5 - 0.2, HANG5 - 0.06);
  // The basket shop: its red cloth from the first floor down to the door, a blind of cane beside it that hangs across.
  b.use(0x8f1c1c, KIND.cloth, { night: 0.55 });
  strip(b, 5.5, 10.6, 2.75, 6.95, 0.72, 1, 0.9);
  b.use(0x5c1414, KIND.cloth, { night: 0.18 }).face([[10.6, 2.75, 0.7], [5.5, 2.75, 0.7], [5.5, 6.95, 0.7], [10.6, 6.95, 0.7]]);
  b.use(0xb08a4c, KIND.louver, { night: 0.27 }).box(5.38, 5.44, 3.3, 6.75, -0.7, 0.72, 'xXyzZ');
  b.use(0x3a2c22, 0, { night: 0.3, lit: 0.05 }).box(6.0, 8.6, -0.5, 2.6, -1.1, -1.0, 'xXZ');
  b.use(0x8f8e8a, KIND.louver, { night: 0.24 });
  strip(b, 8.8, 10.9, -0.5, 2.7, -1.0, 0.85, 0.6);
}

function balconiesNear(o) {
  const { b, wide: w } = o;
  for (const x of [1.15, 2.05]) aircon(o, x, 4.55, { z: -0.95, w: 0.85, deep: 0.35, near: true, foot: 0.09 });
  aircon(o, 3.1, 8.65, { z: 0.5, deep: 0.35 });
  for (const [x, y] of [[8.8, 8.65], [3.1, 12.2], [3.1, 8.65]]) aircon(o, x, y, { z: 0.5, deep: 0.35, near: true });
  // Two large lanterns on the first balcony, small ones at the basket shop.
  for (const x of [1.75, 3.0]) lantern(o, x, 9.55, HANG5 + 0.02, 0.36);
  for (let i = 0; i < 5; i++) lantern(o, 6.1 + i * 0.62, 2.45, -0.4 + (i % 2) * 0.3, 0.17);
  for (const [x, high] of [[6.25, 1.75], [7.05, 1.5]]) bamboo(o, x, 0.22, high, x);
  planter(o, 'grass', 7.7, 10.3, 0.22, 0.45, 0.8, { seed: 8 });
  b.use(0x5b5955, 0, { night: 0.12 });
  pipe(b, [[w - 0.95, 18, HANG5 - 0.1], [w - 0.95, 7.3, HANG5 - 0.1], [w - 0.95, 7.0, 0.0], [w - 0.95, 0.1, -0.02]], 0.05, 6);
}

const words = (rows, back) => (g, w, h) => {
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [text, y, size, ink, font = 'Georgia, serif', x = 0.5] of rows) {
    g.fillStyle = ink;
    g.font = `700 ${size}px ${font}`;
    g.fillText(text, w * x, h * y, w * 0.9);
  }
};
const HAN = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

export const boards = {
  // Blocks with holes, in rows that are moved by half a block.
  blocks: {
    w: 256, h: 340,
    paint(g, w, h) {
      g.fillStyle = '#b4b3b0';
      g.fillRect(0, 0, w, h);
      const nx = 14, ny = 22, sx = w / nx, sy = h / ny;
      for (let j = 0; j < ny; j++) {
        for (let i = -1; i < nx; i++) {
          const x = (i + (j % 2) * 0.5) * sx, y = j * sy;
          g.fillStyle = '#9c9b98';
          g.fillRect(x, y, sx, 1.4);
          g.fillRect(x, y, 1.4, sy);
          g.fillStyle = '#3c3d3f';
          g.fillRect(x + sx * 0.28, y + sy * 0.24, sx * 0.48, sy * 0.56);
          g.fillStyle = '#d6d5d1';
          g.fillRect(x + sx * 0.28, y + sy * 0.8, sx * 0.48, 1.6);
        }
      }
    },
  },
  // Long dresses with patterns on a rail.
  clothes: {
    w: 320, h: 212,
    paint(g, w, h) {
      g.clearRect(0, 0, w, h);
      const n = 9, step = w / n, colors = ['#1d1a1f', '#7a1f5c', '#c58f1d', '#1f6d62', '#96281f', '#2c3a78', '#d9762b', '#4d1b2c', '#2f7d3b'];
      for (let i = 0; i < n; i++) {
        const x = step * (i + 0.5), a = step * 0.3, c = step * 0.52;
        g.fillStyle = colors[i];
        g.beginPath();
        g.moveTo(x - a * 0.5, h * 0.03);
        g.lineTo(x + a * 0.5, h * 0.03);
        g.lineTo(x + a * 1.35, h * 0.13);
        g.lineTo(x + a * 1.1, h * 0.36);
        g.lineTo(x + c, h * 0.97);
        g.lineTo(x - c, h * 0.97);
        g.lineTo(x - a * 1.1, h * 0.36);
        g.lineTo(x - a * 1.35, h * 0.13);
        g.fill();
        g.save();
        g.clip();
        g.fillStyle = ['#e2b64c', '#f0d9c0', '#6d1f1a', '#f3e2b2'][i % 4];
        for (let k = 0; k < 34; k++) {
          const px = x + (((k * 37) % 23) / 23 - 0.5) * c * 1.9, py = h * (0.12 + ((k * 53) % 41) / 48);
          g.beginPath();
          g.arc(px, py, 1.6 + (k % 3), 0, 7);
          g.fill();
        }
        g.restore();
      }
    },
  },
  picture: {
    w: 128, h: 204,
    paint(g, w, h) {
      g.fillStyle = '#a8764a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#d9b58d';
      g.fillRect(8, 8, w - 16, h * 0.34);
      g.fillStyle = '#8c4f2a';
      g.fillRect(8, h * 0.4, w - 16, h * 0.55);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = ['#c98a55', '#6d3a1d', '#e0b07c'][i % 3];
        g.beginPath();
        g.arc(14 + ((i * 47) % (w - 28)), h * 0.42 + ((i * 29) % (h * 0.5)), 3 + (i % 4), 0, 7);
        g.fill();
      }
    },
  },
  gallery: { w: 132, h: 244, paint: words([['CULTURE', 0.13, 27, '#2d5a2b'], ['STREET', 0.26, 27, '#2d5a2b'], ['ARTS &', 0.39, 27, '#2d5a2b'], ['GALLERY', 0.52, 27, '#2d5a2b'], ['文化街', 0.7, 30, '#8f2b1d', HAN], ['藝坊', 0.85, 30, '#8f2b1d', HAN]], '#cdc52a') },
  wanfo: { w: 132, h: 250, paint: words([['RESTORAN', 0.08, 21, '#3b7d4a'], ['WAN', 0.23, 37, '#a7b53a'], ['FO', 0.38, 37, '#a7b53a'], ['YUAN', 0.53, 37, '#a7b53a'], ['萬佛緣', 0.73, 31, '#8f2b1d', HAN], ['齊菜館', 0.88, 31, '#8f2b1d', HAN]], '#cfc173') },
  // The long yellow board: a red mark and black letters. The letters cannot be read in the photo, so they are left out.
  yellow: {
    w: 512, h: 88,
    paint(g, w, h) {
      g.fillStyle = '#efbf25';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#7d6110';
      g.lineWidth = 4;
      g.strokeRect(2, 2, w - 4, h - 4);
      g.fillStyle = '#cf3f1c';
      for (const [x, r] of [[0.17, 0.27], [0.215, 0.27]]) {
        g.beginPath();
        g.ellipse(w * x, h * 0.5, h * r * 0.62, h * r * 1.15, 0, 0, 7);
        g.fill();
      }
    },
  },
  basket: {
    w: 448, h: 368,
    paint(g, w, h) {
      g.fillStyle = '#a01f1f';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(60,6,6,0.35)';
      for (let y = 18; y < h; y += 23) g.fillRect(0, y, w, 1.6);
      g.fillStyle = '#b3282a';
      g.fillRect(0, h * 0.79, w, h * 0.21);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#f4ead9';
      g.font = '600 27px Georgia, serif';
      g.fillText('THE', w * 0.5, h * 0.27);
      g.font = '700 46px Georgia, serif';
      g.fillText('BASKET', w * 0.55, h * 0.38, w * 0.5);
      g.font = '500 17px Georgia, serif';
      g.fillText('SHOP', w * 0.58, h * 0.47);
      g.font = '500 17px "Segoe UI", Arial, sans-serif';
      g.fillText('KEDAI BAKUL', w * 0.17, h * 0.06);
      // Round baskets with their handles.
      for (const [x, y, r] of [[0.13, 0.67, 34], [0.24, 0.7, 26], [0.9, 0.68, 30]]) {
        g.strokeStyle = '#cf9f62';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(w * x, h * y, r, Math.PI, 0);
        g.stroke();
        g.fillStyle = '#a9713a';
        g.beginPath();
        g.moveTo(w * x - r, h * y);
        g.lineTo(w * x + r, h * y);
        g.lineTo(w * x + r * 0.72, h * y + r * 0.95);
        g.lineTo(w * x - r * 0.72, h * y + r * 0.95);
        g.fill();
        g.strokeStyle = '#6d4420';
        g.lineWidth = 1.4;
        for (let k = 1; k < 5; k++) {
          g.beginPath();
          g.moveTo(w * x - r * (1 - k * 0.06), h * y + (r * k) / 5.4);
          g.lineTo(w * x + r * (1 - k * 0.06), h * y + (r * k) / 5.4);
          g.stroke();
        }
      }
    },
  },
  wushu: { w: 176, h: 128, paint: words([['PERSATUAN WULUNG', 0.2, 16, '#e2b04a'], ['SELANGOR DAN', 0.36, 16, '#e2b04a'], ['KUALA LUMPUR', 0.52, 16, '#e2b04a']], '#8f211b') },
};
