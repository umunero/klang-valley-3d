// Houses 7, 8 and 9 of Jalan Panggong: three old shop houses with the same shape. Upstairs three windows each with round heads and louvred shutters, one moulding over all of
// them, a ledge that steps round the pillars; below an open covered walkway behind square columns, and a roof of clay tiles. House 7 is 0.27 m higher in all of this.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { arc, beside, column, ledge, moulding, opening, plate, reveal, shutters, slats, soft, stepped, strip } from '../kit/shapes.js';
import { awning, bamboo, capital, card, lamp, palm, pipe } from '../kit/things.js';
import * as lane from './lane.js';
import { BACK, WAY } from './plan.js';
import { edge, roof } from '../kit/roof.js';

// xs: the middles of the windows. moulding: how far beside a window it begins, how wide it is, how much higher it goes over the arch than beside it. lamps: small ones on the ledge.
export const LOOKS = {
  7: { up: 0.27, xs: [1.095, 2.747, 4.509], moulding: [0.02, 0.18, 0.11], wall: 0xecebe1, hood: 0xdcc69e, wood: 0x413b35, dark: 0x181715, tile: 0x5f4a43, back: 0xd9cdb2, lamps: [3.5, 5.2] },
  8: { up: 0, xs: [1.08, 2.89, 4.82], moulding: [0.045, 0.17, 0.045], wall: 0xefeeeb, hood: 0xb77e71, wood: 0x4a4845, dark: 0x1e1d1c, tile: 0x5a453e, back: 0x6d655c, lamps: [1.74, 3.68, 5.33], brick: true },
  9: { up: 0, xs: [1.16, 2.95, 4.77], moulding: [0.045, 0.19, 0.045], wall: 0xf2f2f0, hood: 0xcfd0c4, wood: 0x6a6867, dark: 0x272626, tile: 0x5a443d, back: 0xe6e2d8, lamps: [0.42, 2.04, 3.87, 5.43], last: true },
};

// Heights over the pavement: the beam over the walkway, the ledge, the windows, the moulding, the ceiling of the walkway.
const BEAM = 3.78, LEDGE = 4.1, TOP = 4.43, SILL = 4.54, HEAD = 7.77, RISE = 0.22, FOOT = 6.89, WALL = 8.74, CEILING = 4.07;
const HALF = 0.6, PILLAR = 0.25, COLUMN = 0.475, THICK = 0.57; // metres: half a window, half a flat pillar upstairs, half a column below, how deep a column is
const LAP = 0.006; // metres that whatever stands out goes on over the next house: the fronts are not quite in one line, and a gap as thin as a hair would sparkle
const STEP = 0.05; // so much farther out the ledge goes round a column
// The last column stands farther out to the lane than the wall over it: from where to where, from the end of the house.
const LAST = [-0.63, 0.32];
const STONE = 0xd3d1c7; // the ledges, dirtier than the walls
// The roof of a house of the width w that is `u` higher.
const above = (w, u, last) => ({ x0: -0.02, x1: w + (last ? 0.16 : 0.02), eave: { out: 0.5, y: 8.65 + u }, ridge: { back: -5.2, y: 11.26 + u }, rear: { back: -10.8, y: 8.66 + u }, wall: WALL + u });
const windowOf = (x, u) => ({ x0: x - HALF, x1: x + HALF, y0: SILL + u, y1: HEAD + u, rise: RISE, bar: [2.35, 2.45], fields: [0.85, 1.6] });
// The round-headed way from the walkway to the lane, 1.65 m behind the front at its end. It begins 1 cm behind the back of the column.
const WAYOUT = [THICK + 0.01, 1.65], gate = (at, plain) => opening(...at(...WAYOUT), -0.5, 3.25, 0.535, plain ? 5 : 12);

export function far(o, n) {
  const { b, wide: w, plain } = o, L = LOOKS[n], { up: u, xs, last } = L, N = plain ? 4 : 8, end = last ? w : w + LAP;
  // The wall upstairs, with the soft shade below the eaves. House 8 shows its bricks: worn paint, some of them still red, most of them at its right end.
  const skin = (tint) => (L.brick ? b.use(0xe3dad0, KIND.brick, { night: 0.21, tint }) : b.use(L.wall, KIND.plaster, { night: 0.21, tint: 0.35 })), over = HEAD + 0.1 + u;
  skin(0.4);
  plate(b, opening(0, w, LEDGE + u, over), xs.map((x) => opening(x - HALF, x + HALF, SILL + u, HEAD + u, RISE, N)), { deep: 0.1 });
  if (L.brick) skin(0.12); // hardly any red up there
  strip(b, 0, w, over, WALL + u, 0, 1, 0.5);
  if (L.brick) {
    skin(0.62);
    strip(b, xs[2] + HALF + 0.03, w - PILLAR, TOP + u, FOOT + 0.02, 0.012);
  }
  // The flat pillars: whoever stands at the right of one builds all of it, the last house also the one at its end.
  b.use(L.wall, KIND.plaster, { night: 0.21, tint: 0.35 });
  for (const [x0, x1, y0] of [n > 7 && [-PILLAR, PILLAR, 0], n === 7 && [0, PILLAR, u], last && [w - 2 * PILLAR, w, 0]].filter(Boolean)) {
    const sides = `Z${x0 ? 'x' : ''}X`;
    b.box(x0, x1, TOP + y0, 8.7 + y0, 0, 0.055, sides);
    if (!plain) b.box(x0 - (x0 ? 0.03 : 0), x1 + (x1 < w ? 0.03 : 0), TOP + y0, 4.72 + y0, 0, 0.085, `${sides}Y`);
  }
  // One moulding from pillar to pillar: along, up beside a window, over its arch, down again.
  b.use(L.hood, 0, { night: 0.21 });
  const [gap, band, high] = L.moulding, k = band / 0.19, r = HALF + gap, line = [[PILLAR + 0.01, FOOT + u]];
  for (const x of xs) line.push([x - r, FOOT + u], ...arc(x - r, x + r, HEAD - RISE + high - gap + u, RISE + gap, plain ? 4 : 10), [x + r, FOOT + u]);
  line.push([w - (last ? 2 * PILLAR + 0.03 : PILLAR + 0.01), FOOT + u]);
  moulding(b, line, (plain ? [[0, 0], [0, 0.06], [0.19, 0.08], [0.19, 0]] : [[0, 0, 0.6], [0, 0.028], [0.055, 0.03], [0.055, 0.055, 0.7], [0.12, 0.057], [0.12, 0.082, 0.7], [0.18, 0.085, 1.04], [0.19, 0, 1]]).map(([d, ...rest]) => [d * k, ...rest]), !plain);
  for (const [i, x] of xs.entries()) shutters(o, { ...windowOf(x, u), paint: L.wood, dark: L.dark, room: n === 9 || (n === 7 && i < 2) ? 0.6 : 0 });
  // The ledge and the beam below it, both a step farther out at the columns.
  const c = COLUMN, e = last ? w + LAST[1] : end, f = last ? w + LAST[0] : w - c;
  const round = [[-LAP, STEP], [c, STEP], [c, 0], [f, 0], [f, STEP], [e, STEP], ...(last ? [[e, -THICK - 0.02], [w - 0.02, -THICK - 0.02]] : [])];
  b.use(STONE, KIND.plaster, { night: 0.24, tint: 0.55 });
  ledge(b, round, (plain ? [[0, 0, 0.7], [0.07, 0.08], [0.17, 0.26], [0.17, 0.33], [0, 0.335]]
    : [[0, 0, 0.8], [0.03, 0.005, 0.7], [0.03, 0.03], [0.055, 0.035, 0.75], [0.055, 0.06], [0.075, 0.065, 0.8], [0.075, 0.14], [0.12, 0.18, 0.78], [0.165, 0.225, 0.9], [0.17, 0.305, 1.03], [0.13, 0.328, 1.05], [0, 0.335, 1]]).map(([d, y, ...rest]) => [d, LEDGE + y + u, ...rest]), n !== 9);
  if (last) b.box(w - 0.02, e, LEDGE, LEDGE + 0.334, -THICK - 0.02, STEP, 'Y');
  b.use(L.wall, KIND.plaster, { night: 0.24, tint: 0.35 });
  strip(b, c, f, BEAM + u, LEDGE + u, 0, 1, 0.8);
  for (const [x0, x1, open] of [[-LAP, c, n === 8 ? 'xX' : 'X'], [f, e, last ? 'xXz' : 'x']]) b.box(x0, x1, BEAM + u, LEDGE + u, last && x1 === e ? -THICK - 0.02 : -0.1, STEP, `Zy${open}`);
  soft(b, [[c, BEAM + u, -0.3], [f, BEAM + u, -0.3], [f, BEAM + u, 0], [c, BEAM + u, 0]], [0.5, 0.5, 0.8, 0.8]);
  // The columns, one half for each of two houses. Those of house 8 have two rings.
  const rings = n !== 8 ? [] : [stepped(3.41, plain ? [[0.33, 0.1]] : [[0.05, 0.03], [0.06, 0.055], [0.09, 0.085], [0.13, 0.12]]), stepped(3.08, plain ? [[0.13, 0.05]] : [[0.04, 0.03], [0.04, 0.05], [0.05, 0.075]])];
  for (const [x0, x1, sides] of [[0, c, 'X'], [f, last ? e - 0.02 : w, last ? 'xX' : 'x']]) {
    b.use(L.wall, KIND.plaster, { night: 0.27, tint: 0.5 });
    column(b, x0, x1, THICK, -0.5, BEAM + 0.05 + u, rings, sides);
    strip(b, x1, x0, -0.5, CEILING + 0.05 + u, -THICK, 0.8, 0.6);
    for (const [x, s] of [[x0, 'x'], [x1, 'X']]) if (sides.includes(s)) b.box(x, x, BEAM + 0.05 + u, CEILING + 0.05 + u, -THICK, -0.3, s); // over the beam
    o.wall(x0, 0, x1, 0, -1, 4);
    o.wall(x0, -THICK, x1, -THICK, -1, 4);
    o.wall(x0, 0, x0, -THICK, -1, 4);
    o.wall(x1, 0, x1, -THICK, -1, 4);
  }
  // The covered walkway: a dark ceiling of boards, the wall behind it.
  const deep = -WAY, top = CEILING + u, past = last ? w - 0.04 : w; // at the lane it ends behind the wall, not in it, or its edge would show as a dotted line
  b.use(0x2c2825, KIND.ribs, { night: 0.21 });
  soft(b, [[0, top, deep - 0.5], [past, top, deep - 0.5], [past, top, -0.28], [0, top, -0.28]], [0.5, 0.5, 1, 1]);
  b.use(0x3a332d, 0, { night: 0.18 }).face([[past, BEAM + u, -0.3], [0, BEAM + u, -0.3], [0, top, -0.3], [past, top, -0.3]]);
  // A floor above it that nobody sees: it keeps the sun from the corner between ceiling and wall, where the shadow of the ceiling alone has a gap.
  b.use(0x2c2825).face([[0, top + 0.8, deep - 0.6], [past, top + 0.8, deep - 0.6], [past, top + 0.8, -0.35], [0, top + 0.8, -0.35]]);
  shop(o, n, L, deep, top);
  roof(b, { ...above(w, u, last), tile: L.tile, side: L.wall, boards: 0x35282a, free: last ? w - 0.01 : 0 });
  if (n === 7) {
    if (!plain) streetLamp(o);
    // House 6 has no covered walkway: here it ends at a wall. On the other side the ceiling of house 8 is lower: the wall between the two over it.
    b.use(L.wall, KIND.plaster, { night: 0.21, tint: 0.5 });
    soft(b, [[0.01, -0.5, -THICK], [0.01, -0.5, deep], [0.01, top, deep], [0.01, top, -THICK]], [0.9, 0.66, 0.45, 0.62]);
    soft(b, [[w, top - u, deep], [w, top - u, -0.28], [w, top, -0.28], [w, top, deep]], [0.42, 0.5, 0.45, 0.36]);
    o.wall(0, -THICK, 0, deep, -1, 4);
    // A dark blue-green cloth on a pale bar before the left openings. The board of the shop hangs across, one reads it when one comes from the station: what is written on both
    // cannot be read.
    awning(b, 0.3, 4.3, 3.98, 4.3, 0.55, 0x202e32, { hem: 0.28, wavy: false, every: 4, z: 0.06, plain });
    b.use(0xa9a79e, 0, { night: 0.18 }).box(0.3, 4.3, 3.975, 4.04, 0.585, 0.63, 'xXyYZz');
    b.use(0x7d8382, KIND.paint, { night: 0.27 }).box(0.2, 0.26, 1.94, 4.08, 0.16, 0.98);
    b.use(0x5f2f30, KIND.paint, { night: 0.27 }).box(0.195, 0.265, 1.93, 2.45, 0.155, 0.985);
    b.use(0x3b3a38, 0, { night: 0.12 });
    for (const y of [2.6, 3.7]) b.box(0.21, 0.25, y, y + 0.04, 0, 0.16, 'xXyY');
  }
  if (n > 7 && !plain) { const [x0, x1, y] = n === 8 ? [4.46, 5.33, 3.785] : [4.47, 5.41, 3.79]; board(o, 'oleh', [[x0, y, 0.008], [x1, y, 0.008], [x1, y + 0.085, 0.008], [x0, y + 0.085, 0.008]]); }
  if (last) {
    board(o, 'coklat', [[0.55, 3.81, 0.008], [1.77, 3.81, 0.008], [1.77, 4.07, 0.008], [0.55, 4.07, 0.008]]);
    // The side to the lane: the walkway goes out through a round-headed way.
    lane.white(o, gate((p, q) => [p, q], plain), L.wall);
    lane.far(o);
    b.use(L.wall, KIND.plaster, { night: 0.21, tint: 0.4 });
    for (const x of [w - 0.5, w - 0.03]) beside(o, [x, deep - 0.05], [x, 0.1 - THICK], (s) => plate(b, opening(0, s.wide, -0.5, top), [gate((p, q) => [p, q].map((d) => s.wide + THICK - 0.1 - d).reverse(), plain)], { light: 0.86 })); // the second one for the shadow
    o.wall(w - 0.5, -1.65, w, -1.65, -1, 4);
    for (const x of [w - 0.5, w]) o.wall(x, -1.65, x, -BACK.row, -1, 4);
  }
}

const DOOR = [2.42, 3.54], PANES = [[0.9, 1.68], [4.26, 5.03]]; // the door and the windows of house 9, metres along the front

// What one sees at the back of the walkway.
function shop(o, n, L, deep, top) {
  const { b, wide: w, plain } = o;
  o.wall(0, deep, w, deep, -1, 4);
  const back = (x0, x1, y0, y1, l0 = 1, l1 = 1) => strip(b, x0, x1, y0, y1, deep, l0, l1);
  if (n === 9) {
    // A white wall with a wide door between two windows with bars, and two holes like a clover leaf above them.
    const round = plain ? 8 : 28, clover = (x) => Array.from({ length: round }, (_, i) => {
      // Four circles in one: as far as the farthest of them goes in this direction.
      const a = (i / round) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = Math.abs(c) * 0.185 + Math.abs(s) * 0.13, d = k + Math.sqrt(k * k - 0.0027);
      return [x + c * d, 3.43 + s * d];
    });
    const holes = [opening(...PANES[0], 1.0, 2.71), opening(...DOOR, -0.4, 2.73), opening(...PANES[1], 1.0, 2.71), clover(1.28), clover(4.61)];
    b.use(L.back, 0, { night: 0.3 });
    plate(b, opening(0, w - 0.5, -0.6, 3.85), holes, { z: deep, deep: 0.16 });
    back(0, w - 0.5, 3.85, top, 0.93, 0.7);
    b.use(0x15110f, 0, { night: 0.15 });
    for (const [x0, x1, y0, y1] of [[...PANES[0], 0.95, 2.76], [...PANES[1], 0.95, 2.76], [0.8, 1.76, 3.0, 3.86], [4.13, 5.09, 3.0, 3.86]]) strip(b, x0 - 0.05, x1 + 0.05, y0, y1, deep - 0.165);
    b.use(0x2a1c14, 0, { night: 0.3, lit: 0.06 });
    strip(b, 1.7, 4.2, -0.4, 2.8, deep - (plain ? 0.165 : 0.45), 1, 0.5);
    return;
  }
  b.use(L.back, 0, { night: 0.27 });
  back(0, w, -0.5, 0.4, 0.75, 0.95);
  back(0, w, 0.4, 3.3);
  back(0, w, 3.3, top, 1, 0.5);
  if (n === 8) {
    // Dark inside, with a door and a window.
    b.use(0x171412, 0, { night: 0.18 });
    strip(b, 0.9, 2.5, -0.3, 2.7, deep + 0.02, 1, 0.6);
    strip(b, 3.1, 4.9, 0.9, 2.6, deep + 0.02, 1, 0.6);
    b.use(0x4c3a2b, 0, { night: 0.21 });
    for (const [x0, x1, y0, y1] of [[0.82, 0.92, -0.3, 2.78], [2.48, 2.58, -0.3, 2.78], [0.82, 2.58, 2.7, 2.8], [3.02, 4.98, 0.82, 0.92], [3.02, 4.98, 2.58, 2.68], [3.02, 3.12, 0.9, 2.6], [4.88, 4.98, 0.9, 2.6], [3.96, 4.04, 0.9, 2.6]]) b.box(x0, x1, y0, y1, deep, deep + 0.06, 'xXyYZ');
  } else {
    b.use(0x7b372f, 0, { night: 0.24 });
    strip(b, 0.75, 2.15, -0.3, 2.65, deep + 0.03, 1, 0.8);
    b.use(0xe9e4d8, 0, { night: 0.24 });
    for (const [x0, x1, y0, y1] of [[2.9, 3.0, 0.9, 2.7], [4.6, 4.7, 0.9, 2.7], [2.9, 4.7, 2.6, 2.7], [2.9, 4.7, 0.85, 0.95], [3.75, 3.83, 0.95, 2.6]]) b.box(x0, x1, y0, y1, deep, deep + 0.05, 'xXyYZ');
    b.use(0x2b3135, KIND.paint, { night: 0.21 });
    strip(b, 3.0, 4.6, 0.95, 2.6, deep + 0.015, 1, 0.8);
  }
}

export function near(o, n) {
  const { b, wide: w, plain } = o, L = LOOKS[n], { up: u, xs, last } = L;
  for (const x of xs) slats(o, { ...windowOf(x, u), paint: L.wood });
  edge(o, { ...above(w, u, last), tile: L.tile });
  if (plain) return;
  if (last) lane.near(o);
  // The capitals of the flat pillars. The one between the houses 7 and 8 sits higher.
  for (const [x0, y] of [n === 8 && [-PILLAR, 8.14], n === 9 && [-PILLAR, 7.65], last && [w - 2 * PILLAR, 7.65]].filter(Boolean)) {
    b.use(L.wall, 0, { night: 0.21 });
    capital(b, x0, x0 + 2 * PILLAR, y, 0.055);
  }
  // A small stone in the crown of each arch.
  if (n === 7) {
    b.use(0xb8935c, 0, { night: 0.21 });
    for (const x of xs) b.face([[x - 0.045, HEAD + 0.1 + u, 0.098], [x + 0.045, HEAD + 0.1 + u, 0.098], [x + 0.065, HEAD + 0.35 + u, 0.098], [x - 0.065, HEAD + 0.35 + u, 0.098]]).box(x - 0.045, x + 0.045, HEAD + 0.1 + u, HEAD + 0.34 + u, 0.02, 0.09, 'xXyY');
  }
  for (const x of L.lamps) lamp(o, x, TOP + 0.005 + u, 0.09); // they light the wall at night
  if (n === 7) gutter(o);
  if (n === 8) for (const [x, z, high] of [[4.36, 0.34, 3.5], [5.04, 0.4, 3.25]]) bamboo(o, x, z, high, x * 2, o.low(x, z) + 0.1);
  if (n === 9) {
    doors(o);
    sign(o);
    for (const [x, turn] of [[0.98, 0.3], [5.12, 1.4]]) yucca(o, x, 0.28, turn, o.low(x, 0.28) + 0.1);
    // Two small lamps of glass below the ceiling, a white box between them, a camera at the end wall.
    for (const x of [1.75, 4.4]) {
      b.use(0x1d1c1b, 0, { night: 0.3 }).tube([x, CEILING - 0.06, -1.3], [x, CEILING, -1.3], 0.07, 0.055, 9, false);
      b.use(0xb9b4a8, 0, { night: 1 }).tube([x, CEILING - 0.12, -1.3], [x, CEILING - 0.06, -1.3], 0.035, 0.05, 9, false).face(Array.from({ length: 9 }, (_, i, a = (i / 9) * Math.PI * 2) => [x + Math.cos(a) * 0.035, CEILING - 0.12, -1.3 + Math.sin(a) * 0.035]));
    }
    b.use(0xe9e7e1, 0, { night: 0.3 }).box(2.92, 3.04, CEILING - 0.04, CEILING, -1.15, -1.03, 'xXyzZ');
    b.use(0x2a2725, 0, { night: 0.21 }).box(5.55, 5.7, 3.2, 3.27, -WAY + 0.02, -WAY + 0.1, 'xXyYZ').beam([5.66, 3.26, -WAY + 0.03], [5.68, CEILING, -WAY + 0.03], 0.02);
  }
}

// House 7: the pipe that comes down slanting from the gutter to the corner of house 6.
function gutter(o) {
  const { b } = o;
  b.use(0x8d8f8c, 0, { night: 0.15 });
  pipe(b, [[0.7, 8.78, 0.52], [0.58, 8.41, 0.14], [0.35, 6.44, 0.12], [0.09, 4.99, 0.12], [-0.06, 4.75, 0.1], [-0.06, 0.1, 0.1]], 0.04, 7);
}

// The street lamp before house 7.
function streetLamp(o) {
  const { b } = o;
  const y = o.low(0.45, 1) + 0.1; // the pavement
  b.use(0x8c9294, KIND.steel, { night: 0.24 }).tube([0.45, y - 0.2, 1], [0.45, y + 0.5, 1], 0.115, 0.105, 9, true).tube([0.45, y + 0.5, 1], [0.45, 8.68, 1], 0.085, 0.06, 9, true);
  // The head is long and round, thicker in its middle, a little higher at its end.
  for (const [z0, y0, r0, z1, y1, r1] of [[1, 8.64, 0.05, 1.24, 8.72, 0.06], [1.24, 8.72, 0.06, 1.55, 8.77, 0.115], [1.55, 8.77, 0.115, 2, 8.82, 0.105], [2, 8.82, 0.105, 2.16, 8.83, 0.03]]) b.tube([0.45, y0, z0], [0.45, y1, z1], r0, r1, 8, z1 > 2.1);
  b.use(0xfff2d8, 0, { glow: 0.5 }).box(0.38, 0.52, 8.665, 8.72, 1.52, 1.98, 'xXyzZ');
  o.wall(0.37, 1, 0.53, 1, -1, 4);
}

// The chocolate shop: open doors of brown wood, bars before its windows, the sign over the door.
function doors(o) {
  const { b } = o, deep = -WAY, [l, r] = DOOR, wide = 0.6, foot = o.low(l, deep) + 0.11; // just over the floor
  // A leaf, seen from the street, x from 0 to `wide`: a small solid field at the top, upright slats below it.
  const wing = (s) => {
    const { b: c } = s;
    c.use(0x9c6236, 0, { night: 0.3 }).box(0, wide, foot, 2.73, -0.045, 0, 'xXYz');
    plate(c, opening(0, wide, foot, 2.73), [opening(0.09, wide - 0.09, foot + 0.12, 2.34), opening(0.09, wide - 0.09, 2.43, 2.66)], { deep: 0.025 });
    strip(c, 0.09, wide - 0.09, 2.43, 2.66, -0.025, 0.95, 0.8);
    strip(c, 0.09, wide - 0.09, foot + 0.12, 2.34, -0.03, 0.4, 0.35);
    for (let i = 0; i < 7; i++) c.box(0.105 + i * 0.06, 0.135 + i * 0.06, foot + 0.12, 2.34, -0.03, -0.006, 'xXZ');
  };
  // The left one stands open at an angle, the right one lies flat before the wall.
  beside(o, [l - 0.56, deep + 0.38], [l - 0.1, deep + 0.05], wing);
  beside(o, [r + 0.12, deep + 0.05], [r + 0.12 + wide, deep + 0.05], wing);
  // The frame goes back into the wall, the posts end in blocks on which the leaves turn.
  b.use(0x33221d, 0, { night: 0.24 });
  for (const x of [l - 0.1, r - 0.02]) b.box(x, x + 0.12, foot - 0.1, 2.71, deep - 0.17, deep + 0.045, 'xXZ').box(x - 0.01, x + 0.13, 2.75, 2.85, deep, deep + 0.09, 'xXyYZ');
  b.box(l - 0.1, r + 0.1, 2.7, 2.77, deep - 0.17, deep + 0.05, 'xXyYZ');
  b.use(0x4a2c26, 0, { night: 0.24 });
  for (const [x0, x1] of PANES) for (const [p, q, y0, y1] of [[x0 - 0.01, x0 + 0.05, 0.99, 2.72], [x1 - 0.05, x1 + 0.01, 0.99, 2.72], [x0, x1, 2.65, 2.72], [x0, x1, 0.99, 1.05]]) b.box(p, q, y0, y1, deep - 0.17, deep + 0.012, 'xXyYZ');
  b.use(0x201c19, 0, { night: 0.18 });
  for (const [x0, x1] of PANES) {
    for (let i = 0; i <= 6; i++) b.box(x0 + ((x1 - x0) * i) / 6 - 0.012, x0 + ((x1 - x0) * i) / 6 + 0.012, 1.0, 2.71, deep - 0.06, deep - 0.035, 'xXZ');
    for (const y of [1.45, 2.3]) b.box(x0, x1, y - 0.015, y + 0.015, deep - 0.065, deep - 0.032, 'yYZ');
  }
  plaque(o, 2.97, 3.42, deep + 0.05, 0.5, 0.34);
  board(o, 'neon', [[2.86, 2.32, deep - 0.4], [3.42, 2.32, deep - 0.4], [3.42, 2.56, deep - 0.4], [2.86, 2.56, deep - 0.4]]); // red light in the dark behind the door
}

// The hanging sign: a bracket of black iron on the last column, 1 m out over the pavement. One reads it along the street.
function sign(o) {
  const { b, wide: w } = o, x = w - 0.15;
  beside(o, [x, 0], [x, 1.2], (s) => {
    const y = 4.12;
    b.use(0x1c1a19, 0, { night: 0.18 });
    b.box(0.095, 0.125, 3.17, y + 0.015, -0.015, 0.015).box(0.11, 1.03, y - 0.015, y + 0.015, -0.012, 0.012);
    for (const v of [3.25, 3.7]) b.box(0, 0.1, v - 0.015, v + 0.015, -0.012, 0.012, 'yYzZ');
    b.beam([0.12, 3.3, 0], [0.62, y, 0], 0.02);
    for (const [px, py, r] of [[0.25, 0.13, 0.09], [0.43, 0.1, 0.065], [0.2, 0.38, 0.075], [1.06, 0.05, 0.055]]) {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 5.4, c = ((i + 1) / 9) * 5.4, q = (v, k) => [px + Math.cos(v) * r * k, y - py + Math.sin(v) * r * k, 0];
        b.beam(q(a, 1 - i * 0.07), q(c, 1 - (i + 1) * 0.07), 0.014);
      }
    }
    for (const v of [0.58, 0.73]) b.box(v - 0.008, v + 0.008, 3.78, y, -0.008, 0.008, 'xXzZ');
    for (const k of [1, -1]) plaque(s, 0.625, 3.5, 0.03 * k, 0.3, 0.35, k);
  });
}

// A plant as tall as a man: thin bare stems in a pot, each with a head of long leaves. y: the pavement.
function yucca(o, x, z, turn, y) {
  palm(o, x, z, 0.5, turn, 0x8c877c, y);
  o.b.use(0x7a6a52, 0, { night: 0.18 });
  for (const [i, [dx, dz, high]] of [[-0.12, 0.05, 1.78], [0.16, -0.04, 1.7], [0.02, 0.12, 1.4]].entries()) {
    o.b.tube([x + dx * 0.3, y + 0.3, z + dz * 0.3], [x + dx, y + high, z + dz], 0.022, 0.016, 5, false);
    for (let k = 0; k < 3; k++) card(o, 'palm', x + dx, y + high - 0.3, z + dz, 0.85, 0.72, turn + i + (k * Math.PI) / 3, 0.05);
  }
}

// A sign of dark red wood with a wavy edge and a name in gold.
function plaque(o, x, y, z, rx, ry, k = 1) {
  const { b } = o, n = 48, wave = (s) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, d = s * (1 + 0.045 * Math.cos(8 * a)); return [x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d]; });
  const ring = wave(1), face = ring.map(([p, q]) => [p, q, z]);
  b.use(0x74301f, KIND.paint, { night: 0.55 }).face(k > 0 ? face : [...face].reverse());
  b.use(0x3a140e, 0, { night: 0.24 });
  ring.forEach((p, i) => { const q = ring[(i + 1) % n], e = z - 0.03 * k; b.face(k > 0 ? [[...p, e], [...q, e], [...q, z], [...p, z]] : [[...q, e], [...p, e], [...p, z], [...q, z]]); });
  // A thin line of gold inside the edge.
  b.use(0xb58d55, 0, { night: 0.55 });
  const [l, m] = [wave(0.91), wave(0.885)], g = z + 0.004 * k;
  l.forEach((p, i) => { const j = (i + 1) % n, q = [[...m[i], g], [...p, g], [...l[j], g], [...m[j], g]]; b.face(k > 0 ? q : q.reverse()); });
  const a = rx * 0.68, c = ry * 0.3, f = z + 0.006 * k;
  board(o, 'beryls', [[x - a * k, y - c, f], [x + a * k, y - c, f], [x + a * k, y + c, f], [x - a * k, y + c, f]]);
}

export const boards = {
  coklat: { text: 'KEDAI COKLAT', ink: '#23211e', back: '#23211e33', w: 512, h: 108, weight: 500 },
  oleh: { text: 'oleh: CHOCOLICIOUS SDN. BHD.', ink: '#3a3835', back: '#3a383533', w: 300, h: 30, weight: 600 },
  neon: { text: "Beryl's", ink: '#e2414c', back: '#e2414c33', w: 192, h: 84, slant: true },
  beryls: { text: "Beryl's", ink: '#e7cf98', back: '#e7cf9833', w: 192, h: 84, slant: true },
};
