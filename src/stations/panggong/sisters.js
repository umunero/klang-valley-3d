// Houses 7, 8 and 9 of Jalan Panggong: three old shop houses with the same shape. Upstairs three windows each with round heads and louvred shutters, one moulding over all of
// them, a ledge that steps round the pillars; below an open covered walkway behind square columns, and a roof of clay tiles. House 7 is 0.4 m higher in all of this.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { arc, beside, column, ledge, moulding, opening, plate, shutters, slats, soft, stepped, strip } from '../kit/shapes.js';
import { awning, bamboo, lamp, palm } from '../kit/things.js';
import { BACK, WAY } from './plan.js';
import { edge, roof } from './roof.js';

export const LOOKS = {
  7: { up: 0.4, wall: 0xf0e4c8, hood: 0xd9ad4b, wood: 0x4a4540, dark: 0x1e1b19, tile: 0x64483d, back: 0xd9cdb2 },
  8: { up: 0, wall: 0xefebe3, hood: 0xc4624a, wood: 0x57534e, dark: 0x211f1d, tile: 0x5c4038, back: 0x6d655c, brick: true },
  9: { up: 0, wall: 0xf3f0ea, hood: 0xcfd3ba, wood: 0x5c5852, dark: 0x242220, tile: 0x583c35, back: 0xe6dfd0, last: true },
};

// Heights over the pavement: the beam over the walkway, the ledge, the windows, the moulding, the eaves.
const BEAM = 4.06, LEDGE = 4.42, TOP = 4.82, SILL = 4.87, HEAD = 8.17, RISE = 0.24, FOOT = 7.33, WALL = 8.95, COLUMN = 0.5;
const LAP = 0.006; // metres that whatever stands out goes on over the next house: the fronts are not quite in one line, and a gap as thin as a hair would sparkle
// The roof of a house of the width w that is `u` higher; the last one stands out a little over the lane.
const above = (w, u, last) => ({ x0: -0.02, x1: w + (last ? 0.16 : 0.02), eave: { out: 0.65, y: 8.8 + u }, ridge: { back: -5.2, y: 11.5 + u }, rear: { back: -10.8, y: 8.9 + u }, wall: WALL + u });
const HALF = 0.61, middles = (w) => [1.02, 2.88, 4.72].map((x) => (x * w) / 5.75);
const windowOf = (x, u) => ({ x0: x - HALF, x1: x + HALF, y0: SILL + u, y1: HEAD + u, rise: RISE, bar: [2.41, 2.51], fields: [0.82, 1.59] });

export function far(o, n) {
  const { b, wide: w, plain } = o, L = LOOKS[n], u = L.up, xs = middles(w), N = plain ? 4 : 8, last = L.last ? 1 : 0, end = last ? w : w + LAP;
  // The wall upstairs, with the soft shade below the eaves.
  const holes = xs.map((x) => opening(x - HALF, x + HALF, SILL + u, HEAD + u, RISE, N));
  b.use(L.wall, KIND.plaster, { night: 0.21, tint: 0.35 });
  plate(b, opening(0, w, LEDGE + u, HEAD + 0.12 + u), holes, { deep: 0.1 });
  strip(b, 0, w, HEAD + 0.12 + u, WALL + u, 0, 1, 0.62);
  if (L.brick) {
    // House 8 shows its bricks between the windows: worn paint, some of them still red.
    b.use(0xe6dbd2, KIND.brick, { night: 0.21, tint: 0.42 });
    const at = [COLUMN - 0.08, ...xs.flatMap((x) => [x - HALF - 0.02, x + HALF + 0.02]), w - COLUMN + 0.08];
    for (let i = 0; i < at.length; i += 2) if (at[i + 1] - at[i] > 0.05) strip(b, at[i], at[i + 1], TOP + u, FOOT + 0.02 + u, 0.012);
    for (let i = 0; i < xs.length; i++) strip(b, at[0], at[at.length - 1], HEAD + 0.36 + u, WALL + u, 0.012, 0.95, 0.62);
  }
  // Flat pillars at both ends of the wall, each half of the one that two houses share.
  b.use(L.wall, KIND.plaster, { night: 0.21, tint: 0.35 });
  for (const [x0, x1, open] of [[-LAP, 0.42, 'X'], [w - 0.42, end, 'x']]) {
    b.box(x0, x1, TOP + u, 8.62 + u, 0, 0.055, `Z${open}${last && x1 === w ? 'X' : ''}`);
    if (!plain) b.box(x0, x1 + (open === 'X' ? 0.03 : 0), TOP + u, 5.07 + u, 0.05, 0.085, `ZY${open}`);
  }
  // One moulding from pillar to pillar: along, up beside a window, over its arch, down again.
  b.use(L.hood, 0, { night: 0.21 });
  const r = HALF + 0.045, line = [[0.42, FOOT + u]];
  for (const x of xs) line.push([x - r, FOOT + u], ...arc(x - r, x + r, HEAD - RISE + u, RISE + 0.03, plain ? 4 : 10), [x + r, FOOT + u]);
  line.push([w - 0.42, FOOT + u]);
  moulding(b, line, plain ? [[0, 0], [0, 0.06], [0.2, 0.08], [0.2, 0]] : [[0, 0, 0.6], [0, 0.028], [0.055, 0.03], [0.055, 0.055, 0.7], [0.12, 0.057], [0.12, 0.082, 0.7], [0.19, 0.085, 1.04], [0.2, 0, 1]]);
  for (const [i, x] of xs.entries()) shutters(o, { ...windowOf(x, u), paint: L.wood, dark: L.dark, room: n === 9 || (n === 7 && i < 2) ? 0.6 : 0 });
  // The ledge and the beam below it, both a step farther out at the pillars.
  b.use(L.wall, KIND.plaster, { night: 0.24, tint: 0.3 });
  const c = COLUMN, s = 0.05, round = [[-LAP, s], [c, s], [c, 0], [w - c, 0], [w - c, s], [end, s], ...(last ? [[w, -1.2]] : [])];
  ledge(b, round, plain ? [[0, LEDGE + u, 0.7], [0.07, 4.5 + u], [0.17, 4.7 + u], [0.17, TOP + u], [0, TOP + u]]
    : [[0, LEDGE + u, 0.8], [0.03, LEDGE + u, 0.7], [0.03, 4.45 + u], [0.055, 4.455 + u, 0.75], [0.055, 4.49 + u], [0.075, 4.495 + u, 0.8], [0.075, 4.6 + u], [0.12, 4.645 + u, 0.78], [0.165, 4.7 + u, 0.9], [0.17, 4.79 + u, 1.03], [0.13, 4.815 + u, 1.05], [0, 4.83 + u, 1]], n !== 9);
  strip(b, c, w - c, BEAM + u, LEDGE + u, 0, 1, 0.8);
  for (const [x0, x1, open] of [[-LAP, c, 'X'], [w - c, end, 'x']]) b.box(x0, x1, BEAM + u, LEDGE + u, -0.1, s, `Zy${open}`);
  soft(b, [[c, BEAM + u, -0.32], [w - c, BEAM + u, -0.32], [w - c, BEAM + u, 0], [c, BEAM + u, 0]], [0.5, 0.5, 0.8, 0.8]);
  // The columns.
  for (const x of [0, w - c]) {
    const rings = n === 9 ? [] : [stepped(3.7 + u, plain ? [[0.36, 0.1]] : [[0.05, 0.03], [0.07, 0.055], [0.1, 0.085], [0.14, 0.13]]), stepped(3.3 + u, plain ? [[0.12, 0.05]] : [[0.04, 0.03], [0.04, 0.05], [0.05, 0.075]])];
    b.use(L.wall, KIND.plaster, { night: 0.27, tint: 0.45 });
    column(b, x, x + c, c, -0.5, 4.5 + u, rings);
    b.face([[x + c, -0.5, -c], [x, -0.5, -c], [x, 4.5 + u, -c], [x + c, 4.5 + u, -c]]);
    o.wall(x, 0, x + c, 0, -1, 4);
    o.wall(x, -c, x + c, -c, -1, 4);
    o.wall(x, 0, x, -c, -1, 4);
    o.wall(x + c, 0, x + c, -c, -1, 4);
  }
  // The covered walkway: a dark ceiling of boards, the wall behind it.
  const deep = -WAY.deep, high = 4.5 + u;
  b.use(0x2c2825, KIND.ribs, { night: 0.21 });
  soft(b, [[0, high, deep - 0.5], [w, high, deep - 0.5], [w, high, -0.3], [0, high, -0.3]], [0.5, 0.5, 1, 1]);
  b.use(0x3a332d, 0, { night: 0.18 }).face([[w - c, BEAM + u, -0.32], [c, BEAM + u, -0.32], [c, high, -0.32], [w - c, high, -0.32]]);
  // A floor above it that nobody sees: it keeps the sun from the corner between ceiling and wall, where the shadow of the ceiling alone has a gap.
  b.use(0x2c2825).face([[0, high + 0.8, deep - 0.6], [w, high + 0.8, deep - 0.6], [w, high + 0.8, -0.35], [0, high + 0.8, -0.35]]);
  shop(o, n, L, deep, high);
  roof(b, { ...above(w, u, last), tile: L.tile, side: L.wall, free: last ? w - 0.01 : 0 });
  if (n === 7) {
    // House 6 has no covered walkway: here it ends at a wall. On the other side the ceiling of house 8 is lower: the wall between the two over it.
    b.use(L.wall, KIND.plaster, { night: 0.21, tint: 0.5 });
    soft(b, [[0.01, -0.5, -c], [0.01, -0.5, deep], [0.01, high, deep], [0.01, high, -c]], [0.9, 0.66, 0.45, 0.62]);
    soft(b, [[w, high - u, deep], [w, high - u, -0.32], [w, high, -0.32], [w, high, deep]], [0.42, 0.5, 0.45, 0.36]);
    o.wall(0, -c, 0, deep, -1, 4);
    // A dark green awning below the ledge, and the board of a shop before the left column: grey, with a red strip. What is written on them cannot be read in the photo.
    awning(b, 0.02, 4.4, 4.36, 4.78, 0.62, 0x24483f, { hem: 0.17, every: 0.55, stripe: 0x203f38, z: 0.05, plain });
    b.use(0xb9bab6, KIND.paint, { night: 0.27 }).box(0.06, 1.36, 2.2, 4.3, 0.1, 0.16);
    b.use(0x8e2f2b, KIND.paint, { night: 0.27 });
    strip(b, 0.1, 1.32, 2.24, 2.72, 0.166);
  }
  if (last) {
    board(o, 'coklat', [[0.62, 4.1, 0.008], [2.62, 4.1, 0.008], [2.62, 4.37, 0.008], [0.62, 4.37, 0.008]]);
    // The side to the lane: the walkway goes out through a round-headed way.
    const gate = (x) => opening(x, x + 1.5, -0.5, 3.02, 0.72, plain ? 5 : 12);
    beside(o, [w - 0.01, 0], [w - 0.01, -BACK.row - 0.05], (s) => { // 1 cm behind the side of the pillar
      b.use(L.wall, KIND.plaster, { night: 0.21, tint: 0.4 });
      plate(b, opening(0, s.wide, -0.5, WALL), [gate(0.68)], { deep: 0.25 });
    });
    for (const x of [w - 0.25, w - 0.03]) beside(o, [x, deep - 0.05], [x, -COLUMN], (s) => plate(b, opening(0, s.wide, -0.5, high), [gate(s.wide - 1.68)], { light: 0.86 })); // the second one for the shadow
    o.wall(w, -COLUMN, w, -0.68, -1, 4);
    o.wall(w, -2.18, w, -BACK.row, -1, 4);
  }
}

// What one sees at the back of the walkway.
function shop(o, n, L, deep, high) {
  const { b, wide: w, plain } = o;
  o.wall(0, deep, w, deep, -1, 4);
  const back = (x0, x1, y0, y1, l0 = 1, l1 = 1) => strip(b, x0, x1, y0, y1, deep, l0, l1);
  if (n === 9) {
    // A white wall with a wide door between two windows with bars, and two holes like a clover leaf above them.
    const round = plain ? 8 : 28, clover = (x) => Array.from({ length: round }, (_, i) => {
      // Four circles in one: as far as the farthest of them goes in this direction.
      const a = (i / round) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = Math.abs(c) * 0.2 + Math.abs(s) * 0.155, d = k + Math.sqrt(Math.max(0, k * k - 0.004));
      return [x + c * d, 3.72 + s * d];
    });
    const holes = [opening(0.95, 1.85, 1.0, 2.9), opening(2.62, 3.98, -0.02, 2.92), opening(4.45, 5.2, 1.0, 2.9), clover(1.42), clover(4.78)];
    b.use(L.back, 0, { night: 0.3 });
    plate(b, opening(0, w, -0.6, 4.14), holes, { z: deep, deep: 0.16 });
    back(0, w, 4.14, high, 0.93, 0.55);
    b.use(0x15110f, 0, { night: 0.15 });
    for (const [x0, x1, y0, y1] of [[0.9, 1.9, 0.95, 2.95], [4.4, 5.25, 0.95, 2.95], [0.9, 1.95, 3.2, 4.2], [4.3, 5.25, 3.2, 4.2]]) strip(b, x0, x1, y0, y1, deep - 0.2);
    b.use(0x2a1c14, 0, { night: 0.3, lit: 0.06 });
    strip(b, 1.95, 4.35, -0.4, 2.98, deep - 0.45, 1, 0.5);
    return;
  }
  b.use(L.back, 0, { night: 0.27 });
  back(0, w, -0.5, 0.4, 0.75, 0.95);
  back(0, w, 0.4, 3.6);
  back(0, w, 3.6, high, 1, 0.5);
  if (n === 8) {
    // Dark inside, with a door and a window.
    b.use(0x171412, 0, { night: 0.18 });
    strip(b, 0.9, 2.5, -0.3, 2.9, deep + 0.02, 1, 0.6);
    strip(b, 3.1, 4.9, 0.9, 2.8, deep + 0.02, 1, 0.6);
    b.use(0x4c3a2b, 0, { night: 0.21 });
    for (const [x0, x1, y0, y1] of [[0.82, 0.92, -0.3, 2.98], [2.48, 2.58, -0.3, 2.98], [0.82, 2.58, 2.9, 3.0], [3.02, 4.98, 0.82, 0.92], [3.02, 4.98, 2.78, 2.88], [3.02, 3.12, 0.9, 2.8], [4.88, 4.98, 0.9, 2.8], [3.96, 4.04, 0.9, 2.8]]) b.box(x0, x1, y0, y1, deep, deep + 0.06, 'xXyYZ');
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
  const { b, wide: w, plain } = o, L = LOOKS[n], u = L.up, xs = middles(w), last = L.last ? 1 : 0;
  for (const x of xs) slats(o, { ...windowOf(x, u), paint: L.wood });
  edge(o, { ...above(w, u, last), tile: L.tile });
  if (plain) return;
  // The capitals of the flat pillars: a block with leaves under three steps.
  if (n !== 7) {
    for (const right of n === 8 ? [true] : [false, true]) {
      const [x0, x1] = right ? [w - 0.42, last ? w : w + LAP] : [-LAP, 0.42], back = right ? 0 : 0.001;
      b.use(L.wall, KIND.plaster, { night: 0.21, tint: 0.35 });
      const line = [[x0 + back, -0.05], [x0, 0.055], [x1, 0.055], [x1 - back, -0.05]], open = right ? line.slice(0, 3) : line.slice(1), all = last && right ? line : open;
      ledge(b, all, stepped(8.42 + u, [[0.05, 0.03], [0.06, 0.06], [0.09, 0.1], [0.06, 0.13]]));
      ledge(b, all, stepped(8.0 + u, [[0.05, 0.035]]));
      for (let i = 0; i < 3; i++) {
        const x = x0 + 0.07 + i * 0.14, y = 8.06 + u;
        soft(b, [[x - 0.06, y, 0.06], [x + 0.06, y, 0.06], [x + 0.07, y + 0.26, 0.12], [x - 0.07, y + 0.26, 0.12]], [0.75, 0.75, 1.05, 1.05]);
        soft(b, [[x - 0.07, y + 0.26, 0.12], [x + 0.07, y + 0.26, 0.12], [x + 0.045, y + 0.34, 0.075], [x - 0.045, y + 0.34, 0.075]], [1.05, 1.05, 0.7, 0.7]);
        for (const [i0, i1] of [[-1, 1]]) soft(b, [[x + 0.07 * i1, y + 0.26, 0.12], [x + 0.06 * i1, y, 0.06], [x + 0.06 * i1, y, 0.055], [x + 0.07 * i1, y + 0.26, 0.055]], [0.7, 0.6, 0.5, 0.6]);
      }
    }
  }
  // Small lamps on the ledge, that light the wall at night.
  for (const x of [xs[0] + 0.95, xs[1] + 0.93]) lamp(o, x, TOP + 0.01 + u, 0.12);
  if (n === 9) {
    doors(o);
    for (const x of [0.75, 5.0]) palm(o, x, 0.32, 1.0, x);
  }
  if (n === 8) for (const [x, z, high] of [[0.95, 0.22, 2.9], [1.62, 0.1, 3.3], [2.3, 0.2, 2.7]]) bamboo(o, x, z, high, x * 2);
}

// The chocolate shop: open doors of brown wood, bars before its windows, the sign over the door and the one that hangs over the lane.
function doors(o) {
  const { b, wide: w } = o, deep = -WAY.deep;
  b.use(0x8a4a24, 0, { night: 0.3 });
  for (const [x, k] of [[2.62, -1], [3.98, 1]]) {
    // Each leaf stands open, flat before the wall beside the door: a solid field above, upright slats below.
    const x0 = k < 0 ? x - 0.62 : x, x1 = x0 + 0.62, z = deep + 0.07;
    b.box(x0, x1, 0, 2.86, deep + 0.02, z, 'xXY');
    plate(b, opening(x0, x1, 0, 2.86), [opening(x0 + 0.09, x1 - 0.09, 0.12, 1.72), opening(x0 + 0.09, x1 - 0.09, 1.9, 2.74)], { z, deep: 0.025 });
    strip(b, x0 + 0.09, x1 - 0.09, 1.9, 2.74, z - 0.025, 0.9, 0.75);
    strip(b, x0 + 0.09, x1 - 0.09, 0.12, 1.72, z - 0.03, 0.4, 0.35);
    for (let i = 0; i < 7; i++) b.box(x0 + 0.115 + i * 0.062, x0 + 0.145 + i * 0.062, 0.12, 1.72, z - 0.03, z - 0.006, 'xXZ');
  }
  b.use(0x3f2114, 0, { night: 0.24 });
  for (const x of [2.56, 3.94]) b.box(x, x + 0.1, 0, 3.0, deep, deep + 0.1, 'xXYZ');
  b.box(2.56, 4.04, 2.92, 3.04, deep, deep + 0.09, 'xXyYZ');
  b.use(0x201c19, 0, { night: 0.18 });
  for (const [x0, x1] of [[0.95, 1.85], [4.45, 5.2]]) for (let i = 0; i <= 6; i++) b.box(x0 + ((x1 - x0) * i) / 6 - 0.012, x0 + ((x1 - x0) * i) / 6 + 0.012, 1.0, 2.9, deep - 0.06, deep - 0.035, 'xXZ');
  for (const [x0, x1] of [[0.95, 1.85], [4.45, 5.2]]) for (const y of [1.5, 2.4]) b.box(x0, x1, y - 0.015, y + 0.015, deep - 0.065, deep - 0.032, 'yYZ');
  plaque(o, 3.3, 3.62, deep + 0.05, 0.56, 0.37);
  // The hanging sign: a bracket of black iron at the corner, 1 m out over the lane.
  b.use(0x1c1a19, 0, { night: 0.18 });
  const x = w + 0.03, y = 4.2, z = -0.18;
  b.box(x, x + 0.03, y - 1.05, y + 0.02, z - 0.015, z + 0.015);
  b.box(x, x + 1.0, y - 0.015, y + 0.015, z - 0.012, z + 0.012);
  b.beam([x + 0.03, y - 0.95, z], [x + 0.62, y, z], 0.02);
  for (const [px, py, r] of [[0.16, 0.16, 0.1], [0.36, 0.13, 0.08], [0.15, 0.42, 0.09], [1.03, 0.06, 0.06]]) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 5.4, c = ((i + 1) / 9) * 5.4, q = (v, k) => [x + px + Math.cos(v) * r * k, y - py + Math.sin(v) * r * k, z];
      b.beam(q(a, 1 - i * 0.07), q(c, 1 - (i + 1) * 0.07), 0.014);
    }
  }
  for (const s of [0.42, 0.7]) b.box(x + s - 0.008, x + s + 0.008, y - 0.34, y, z - 0.008, z + 0.008, 'xXzZ');
  for (const k of [1, -1]) plaque(o, x + 0.56, y - 0.66, z + 0.03 * k, 0.32, 0.36, k);
}

// A sign of dark red wood with a wavy edge and a name in gold.
function plaque(o, x, y, z, rx, ry, k = 1) {
  const { b } = o, n = 48, wave = (s) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, d = s * (1 + 0.045 * Math.cos(8 * a)); return [x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d]; });
  const ring = wave(1), face = ring.map(([p, q]) => [p, q, z]);
  b.use(0x5c2219, KIND.paint, { night: 0.55 }).face(k > 0 ? face : [...face].reverse());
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
  coklat: { text: 'KEDAI COKLAT', ink: '#23211e', back: '#23211e33', w: 512, h: 72 },
  beryls: { text: "Beryl's", ink: '#e7cf98', back: '#e7cf9833', w: 192, h: 84, slant: true },
};
