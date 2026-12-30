// The houses 3 and 4 of Jalan Sultan: two low fronts before one old house. House 3 is white and sells tea. House 4 is white, too, with yellow posts; two of them carry a cap with a ball. One covered
// walkway goes below both, through round arches in the walls between the houses. Behind the fronts the old house rises with a row of dark openings below a tile roof.
// x is counted from the left edge of house 3. The shops at the back of the walkway are a guess where docs/places/jalansultan.md does not name them.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { arc, arched, beside, ledge, moulding, opening, pane, plate, soft, stepped, strip } from '../kit/shapes.js';
import { across, bed, card, pipe, sign, turned } from '../kit/things.js';
import { roof } from '../kit/roof.js';
import { BACK } from './plan.js';

const WHITE = 0xe6e5ea, CREAM = 0xe9e4d9, SHADE = 0xcbc8cc, YELLOW = 0xdfa638, BRIGHT = 0xe6a21c, PINK = 0xd3a391, MAUVE = 0xb39c97, BARE = 0xc9beb0, GLASS = 0x303b43, BROWN = 0x7c5128, TILE = 0x7a625d;
const SPLIT = 4.4, BEAM = 3, CEILING = 3.15, DEEP = 2.2; // where house 4 begins; the foot of the wall over the walkway, its ceiling, how deep it is
const TALL = [0.85, 2.5], SMALL = [[5, 6.7, 8.45], [11.25, 13.1, 15.05]], WIDE = 0.9, SILL = 4.5; // the left edges of the windows of house 3 and of house 4
const GUTTER = 7.45, LEDGE = 7.82, TOP = 8.13;
const POSTS = [[4.4, 4.85], [10.34, 10.82], [17.1, 17.56]], PIER = [10.34, 10.85, -0.87]; // the flat yellow posts upstairs, and the pier in the middle of the walkway
const ARCH = [-1.87, -0.85, 2.52], LAST = 17; // the arches in the side walls of the walkway: from z to z, how high; where the last of these walls stands
const HOLES = [[0.6, 2.05], [2.5, 3.95], [5.27, 6.77], [7.64, 9.25], [10.84, 12.5], [13.34, 15.49], [16, 17.2]]; // the dark openings of the old house
const RIDGE = { back: -5.4, y: 12.4 }, EAVE = { out: 0.8, y: 9.72 }, REAR = { back: -11.6, y: 9.72 }, LONG = 37.05; // its roof, in metres from its own front; how long its bare side is
const BRACKETS = [5.32, 8.32, 9.86, 13.88, 16.47];

export function far(o) {
  const { b, plain, wide: w } = o, n = plain ? 4 : 8;
  // The walls upstairs. On weak devices the windows lie before them.
  const holes = (list, top) => (plain ? [] : list.map((x) => opening(x, x + WIDE, SILL, top, WIDE / 2, n)));
  b.use(WHITE, KIND.plaster, { night: 0.2, tint: 0.35 });
  plate(b, opening(0, SPLIT, BEAM, GUTTER), holes(TALL, 6.45), { deep: 0.14 });
  b.use(CREAM, KIND.plaster, { night: 0.2, tint: 0.45 });
  plate(b, opening(SPLIT, w, BEAM, LEDGE + 0.05), holes(SMALL.flat(), 6.2), { deep: 0.14 });
  const z = plain ? 0.014 : -0.08;
  for (const [i, x] of TALL.entries()) arched(o, { x0: x, x1: x + WIDE, y0: SILL, y1: 6.45, z, side: 0.07, frame: 0xdfe0e4, glass: 0x7b828b, bars: [[0.5], [0.36, 0.73]], room: i ? 0.45 : 0 });
  for (const [i, x] of SMALL.flat().entries()) arched(o, { x0: x, x1: x + WIDE, y0: SILL, y1: 6.2, z, side: 0.07, frame: 0xe4e0d4, glass: GLASS, bars: [[0.5], [0.68]], bar: 0.05, room: [0, 0, 0.6, 0, 0.5, 0][i] });
  mouldings(o, n);
  posts(o);
  roofs(o);
  old(o);
  walkway(o);
  // The long boards over the walkway.
  sign(o, 'tea', 0.12, 5.32, 3.3, 4.2, { thick: 0.2, frame: 0x7a5238, rim: 0.02 });
  sign(o, 'color', 5.55, 10.76, 3.35, 4.46, { thick: 0.18, frame: 0xd59a26, rim: 0.02 });
  b.use(0xa8343c, KIND.paint, { night: 0.5 });
  if (!plain) b.tube([1.72, 6.52, 0], [1.72, 6.52, 0.15], 0.6, 0.6, 18, false);
  round(o, 'cup', 1.72, 6.52, 0.62, 0.16);
  round(o, 'cup', 0.34, 3.86, 0.56, 0.23);
  board(o, 'arch', [[10.92, 3.32, 0.24], [11.98, 3.32, 0.24], [11.98, 4.74, 0.24], [10.92, 4.74, 0.24]]);
  // The flower box before the first windows.
  b.use(0x9d6442, KIND.paint, { night: 0.18 }).box(5.15, 10.42, 4.5, 4.92, 0.14, 0.44, 'xXyYZ');
  bed(o, 'shrub', 5.15, 10.42, 0.3, 0.14, 0.66, plain ? 1.1 : 0.72, { foot: () => 4.9, seed: 4 });
}

// A round sign: a picture whose corners are clear.
const round = (o, name, x, y, r, z) => board(o, name, [[x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z]]);

// The mouldings: two rings round each tall window, one line in waves over the small ones.
function mouldings({ b, plain }, n) {
  b.use(SHADE, KIND.plaster, { night: 0.2, tint: 0.2 });
  const rings = plain ? [[0.05, 0, 0.7], [0.05, 0.05], [0.24, 0.05], [0.24, 0]] : [[0.03, 0, 0.6], [0.03, 0.05, 0.9], [0.11, 0.06, 1.05], [0.11, 0.02, 0.6], [0.2, 0.02, 0.85], [0.2, 0.08, 0.95], [0.28, 0.08, 1.08], [0.28, 0, 1]];
  for (const x of TALL) moulding(b, [[x, SILL - 0.05], ...arc(x, x + WIDE, 6, WIDE / 2, n), [x + WIDE, SILL - 0.05]], rings);
  const wave = plain ? [[0, 0, 0.7], [0, 0.05], [0.12, 0.05], [0.12, 0]] : [[0, 0, 0.6], [0, 0.05, 0.85], [0.08, 0.07, 1.05], [0.08, 0.03, 0.7], [0.15, 0.03, 1], [0.15, 0, 1]];
  for (const group of SMALL) {
    const line = [[group[0] - 0.2, 5.3], ...group.flatMap((x) => arc(x - 0.2, x + WIDE + 0.2, 5.72, 0.7, n)), [group[2] + WIDE + 0.2, 5.3]];
    moulding(b, line, wave);
    // Flat strips between the windows, from the sill up to where the arches begin.
    for (const x of group.slice(1)) b.box(x - 0.58, x - 0.22, SILL - 0.1, 5.7, 0, 0.04, plain ? 'Z' : 'xXZ');
  }
  // One long sill below the windows of house 4.
  b.box(SPLIT + 0.45, 17.1, SILL - 0.13, SILL - 0.02, 0, 0.11, 'yYZ');
}

// A square block whose sides may lean: r0 is half its width at its foot, r1 at its top.
function block(b, x, z, y0, y1, r0, r1 = r0, top = false) {
  const ring = (r, y) => [[x - r, y, z + r], [x + r, y, z + r], [x + r, y, z - r], [x - r, y, z - r]], p = ring(r0, y0), q = ring(r1, y1);
  for (let i = 0; i < 4; i++) b.face([p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]]);
  if (top) b.face(q);
}

// The yellow posts and the yellow ledge. The first and the last post go on over it: a pinkish block, a cap like a small roof, a ball.
function posts({ b, plain, wide: w }) {
  for (const [i, [x0, x1]] of POSTS.entries()) {
    b.use(YELLOW, KIND.plaster, { night: 0.22, tint: 0.7 }).box(x0, x1, BEAM, LEDGE, 0, 0.12, 'xXyZ');
    const line = [[x0, 0], [x0, 0.12], [x1, 0.12], [x1, 0]];
    ledge(b, line, stepped(6.66, plain ? [[0.24, 0.07]] : [[0.05, 0.03], [0.1, 0.08], [0.09, 0.045]]), true);
    if (!plain) ledge(b, line, stepped(5.95, [[0.06, 0.03]]), true);
    if (i === 1) continue;
    const x = (x0 + x1) / 2, z = -0.16;
    b.use(PINK, KIND.plaster, { night: 0.2, tint: 0.6 });
    block(b, x, z, TOP - 0.3, 8.2, 0.3);
    b.use(YELLOW, KIND.plaster, { night: 0.22, tint: 0.5 });
    block(b, x, z, 8.18, 8.24, 0.3, 0.47);
    block(b, x, z, 8.24, 8.3, 0.47, 0.47, true);
    block(b, x, z, 8.3, 8.47, 0.42, 0.24);
    block(b, x, z, 8.47, 8.57, 0.2, 0.15, true);
    turned(b, x, 8.57, z, plain ? [[0, 0.1], [0.16, 0.18], [0.34, 0]] : [[0, 0.08], [0.05, 0.08], [0.09, 0.14], [0.18, 0.18], [0.27, 0.14], [0.35, 0]], plain ? 5 : 10);
  }
  b.use(YELLOW, KIND.plaster, { night: 0.22, tint: 0.7 });
  ledge(b, [[SPLIT + 0.45, 0], [w, 0]], plain ? [[0, LEDGE, 0.6], [0.15, LEDGE + 0.05], [0.15, TOP], [0, TOP]] : [[0, LEDGE, 0.55], [0.07, LEDGE + 0.02, 0.7], [0.07, LEDGE + 0.09, 1], [0.15, LEDGE + 0.13, 0.75], [0.15, TOP - 0.03, 1], [0, TOP, 1]], true);
  b.face([[SPLIT + 0.45, TOP, 0], [w, TOP, 0], [w, TOP, -0.26], [SPLIT + 0.45, TOP, -0.26]]);
}

// What lies over the fronts: a roof of white tin with a band of orange tiles on house 3, and its grey gutter; a flat roof behind the ledge of house 4.
function roofs({ b, wide: w }) {
  const y = (z) => GUTTER + (0.42 - z) * 0.374, back = -BACK.pair + 0.04, slope = (x0, x1, z0, z1) => b.face([[x0, y(z0), z0], [x1, y(z0), z0], [x1, y(z1), z1], [x0, y(z1), z1]], null, [[x0, 0], [x1, 0], [x1, z0 - z1], [x0, z0 - z1]]);
  b.use(0xdcd8d6, KIND.ribs, { night: 0.12 });
  slope(-0.02, SPLIT + 0.3, 0.42, -2);
  b.use(0xc98048, KIND.clay, { night: 0.12 });
  slope(-0.02, SPLIT + 0.3, -2, back);
  b.use(0x656c77, KIND.paint, { night: 0.15 }).box(-0.03, 5.05, GUTTER - 0.15, GUTTER + 0.02, 0.3, 0.44, 'xXyYZ');
  soft(b, [[-0.02, GUTTER - 0.02, 0], [5.05, GUTTER - 0.02, 0], [5.05, GUTTER - 0.12, 0.31], [-0.02, GUTTER - 0.12, 0.31]], [0.45, 0.45, 0.75, 0.75]);
  // Its two ends.
  b.use(WHITE, KIND.plaster, { night: 0.15, tint: 0.6 });
  b.face([[0, -0.9, back], [0, -0.9, 0], [0, y(0), 0], [0, y(back), back]]);
  b.face([[SPLIT + 0.29, 7.5, -0.2], [SPLIT + 0.29, 7.5, back], [SPLIT + 0.29, y(back) - 0.01, back], [SPLIT + 0.29, y(-0.2) - 0.01, -0.2]]);
  b.use(0x8f8b84, KIND.concrete, { night: 0.08 });
  b.face([[SPLIT + 0.29, 7.62, -0.26], [w, 7.62, -0.26], [w, 7.62, back], [SPLIT + 0.29, 7.62, back]]);
  strip(b, w, SPLIT + 0.29, 7.62, TOP, -0.26, 0.6, 0.8);
}

// The old house: its wall over the fronts, dark openings, the tile roof. And its bare side to the gap, 5 cm before the body that the city draws.
function old(o) {
  const { wide: w, plain } = o;
  beside(o, [0, -BACK.pair], [w, -BACK.pair], ({ b }) => {
    b.use(MAUVE, KIND.plaster, { night: 0.12, tint: 0.9 });
    strip(b, 0, w, 7.4, 9.79, 0.05, 0.95, 0.7);
    b.use(0xa88f6c, KIND.stone, { night: 0.1 });
    strip(b, 4.15, 5.1, 7.6, 9.7, 0.062, 0.9, 0.7);
    b.use(0x24272b, KIND.room, { night: 0.06 });
    for (const [x0, x1] of HOLES) strip(b, x0, x1, 8.62, 9.5, 0.064, 1, 0.7);
    b.use(0x8d7a75, 0, { night: 0.1 });
    for (const [x0, x1] of HOLES) for (let i = plain ? 9 : 1; i < 4; i++) { const x = x0 + ((x1 - x0) * i) / 4; strip(b, x - 0.02, x + 0.02, 8.62, 9.5, 0.075, 1, 0.7); }
    roof(b, { x0: 0, x1: w + 0.22, eave: EAVE, ridge: RIDGE, rear: REAR, wall: 9.78, tile: TILE, side: MAUVE, boards: 0x46332f, free: w });
  });
  beside(o, [w, 0], [w, -LONG], (s) => {
    const { b } = s, d = BACK.pair, ring = [[0, -0.9], [LONG, -0.9], [LONG, 9.26], [d - REAR.back, 9.26], [d - REAR.back, REAR.y - 0.06], [d - RIDGE.back, RIDGE.y - 0.07], [d, 9.98], [d, 7.62], [0.26, 7.62], [0.26, TOP - 0.02], [0, TOP - 0.02]];
    b.use(BARE, KIND.plaster, { night: 0.1, tint: 1 });
    plate(b, ring, [], { z: 0.05 });
    s.wall(0, 0.05, d, 0.05, -1, 4);
    if (plain) return;
    // Traces of what stood here: a band of bare concrete along each floor, and an old pipe.
    b.use(0xa69c90, KIND.concrete, { night: 0.1 });
    for (const y of [3.35, 6.6]) strip(b, 0.3, LONG - 0.2, y, y + 0.28, 0.062, 0.95, 1);
    b.use(0x8c8a85, KIND.paint, { night: 0.1 }).tube([9.2, -0.9, 0.13], [9.2, 9.3, 0.13], 0.055, 0.055, 6, false);
  });
}

// The covered walkway: piers, side walls with round arches, the shops at its back, the ceiling. The floor belongs to street.js.
function walkway(o) {
  const { b, plain, wide: w } = o, z = -DEEP, n = plain ? 4 : 8, white = [WHITE, KIND.plaster, { night: 0.27, tint: 0.4 }], yellow = [BRIGHT, KIND.plaster, { night: 0.27, tint: 0.45 }];
  // The piers at the street. Those at the ends belong to the side walls.
  b.use(...white);
  strip(b, 0, 0.3, -0.9, BEAM, 0, 0.85, 1);
  strip(b, SPLIT, SPLIT + 0.45, -0.9, BEAM, 0, 0.85, 1);
  b.use(...yellow);
  strip(b, LAST, w, -0.9, BEAM, 0, 0.8, 1);
  b.box(PIER[0], PIER[1], -0.9, BEAM, PIER[2], 0, 'xXzZ');
  // The ceiling and the beam at the street.
  b.use(0xbdb8b4, KIND.plaster, { night: 0.27, tint: 0.3 });
  soft(b, [[0.3, CEILING, z], [LAST, CEILING, z], [LAST, CEILING, -0.2], [0.3, CEILING, -0.2]], [0.55, 0.55, 0.85, 0.85]);
  soft(b, [[LAST, BEAM, -0.2], [0.3, BEAM, -0.2], [0.3, CEILING, -0.2], [LAST, CEILING, -0.2]], [0.7, 0.7, 0.6, 0.6]);
  soft(b, [[0.3, BEAM, -0.2], [LAST, BEAM, -0.2], [LAST, BEAM, 0], [0.3, BEAM, 0]], [0.65, 0.65, 0.85, 0.85]);
  // The side walls. The one between the houses is open to walk through.
  const door = (from, to) => opening(from, to, -0.5, ARCH[2], (to - from) / 2, n), side = (x, west, color, holes, deep) => beside(o, west ? [x, z] : [x, 0], west ? [x, 0] : [x, z], (s) => {
    s.b.use(...color);
    plate(s.b, opening(0, DEEP, -0.9, CEILING), holes, { deep, light: 0.85 });
  });
  side(0.3, false, white, [], 0);
  side(SPLIT, true, white, [door(DEEP + ARCH[0], DEEP + ARCH[1])], 0.45);
  side(SPLIT + 0.45, false, yellow, [door(-ARCH[1], -ARCH[0])], 0);
  side(LAST, true, yellow, [door(0.12, DEEP - 0.9)], 0.1);
  board(o, 'mural', [[LAST + 0.09, -0.3, z + 0.1], [LAST + 0.09, -0.3, -0.905], [LAST + 0.09, 2.54, -0.905], [LAST + 0.09, 2.54, z + 0.1]], true);
  // The back of house 3: white, a wide door of glass with a warm light behind it, one narrow window.
  b.use(...white);
  strip(b, 0.3, SPLIT, -0.9, CEILING, z, 0.95, 0.65);
  pane(o, { x0: 0.62, x1: 2.9, y0: -0.5, y1: 2.5, z: z + 0.05, side: 0.08, frame: 0x8b6a4d, glass: 0x5a4b3a, bars: [[0.5], [0.84]], bar: 0.07, light: 0.3, room: 0.9 });
  pane(o, { x0: 3.4, x1: 3.78, y0: 0.95, y1: 2.4, z: z + 0.05, side: 0.05, frame: 0xc6c4c8, glass: GLASS });
  // The back of house 4: yellow, on the left a wide shop window, on the right brown grilles that are closed.
  b.use(...yellow);
  strip(b, SPLIT + 0.45, LAST, -0.9, CEILING, z, 0.95, 0.6);
  pane(o, { x0: 5.5, x1: 9.7, y0: -0.5, y1: 2.55, z: z + 0.05, side: 0.09, frame: 0x4b2f1c, glass: 0x4c4439, bars: [[0.25, 0.5, 0.75], [0.84]], bar: 0.06, light: 0.3, room: 0.85 });
  for (const [x0, x1] of [[10.95, 12.26], [12.38, 13.2]]) {
    b.use(BROWN, KIND.louver, { night: 0.27 });
    strip(b, x0, x1, -0.9, 2.34, z + 0.03, 0.9, 0.65);
    if (plain) continue;
    b.use(0x4c2f16, 0, { night: 0.24 });
    for (let x = x0 + 0.2; x < x1 - 0.05; x += 0.22) strip(b, x - 0.012, x + 0.012, -0.9, 2.34, z + 0.045, 0.9, 0.65);
  }
  board(o, 'strip', [[10.9, 2.38, z + 0.06], [14.3, 2.38, z + 0.06], [14.3, 2.58, z + 0.06], [10.9, 2.58, z + 0.06]]);
  b.use(0xe4e4e2, 0, { night: 0.3 });
  strip(b, 15.25, 16.9, 2.38, 2.58, z + 0.04);
  b.use(0xfff0cf, 0, { glow: 0.55 });
  for (const x of [2.4, 7.6, 13.9]) b.box(x - 0.55, x + 0.55, CEILING - 0.05, CEILING, -1.2, -1.1, 'xXyzZ');
  // What one bumps into.
  for (const [x0, z0, x1, z1] of [[0, z, w, z], [0.3, z, 0.3, 0], [0, 0, 0.3, 0], [LAST, 0, LAST, z], [LAST, 0, w, 0], [PIER[0], 0, PIER[1], 0], [PIER[1], 0, PIER[1], PIER[2]], [PIER[1], PIER[2], PIER[0], PIER[2]], [PIER[0], PIER[2], PIER[0], 0]]) o.wall(x0, z0, x1, z1, -1, 4);
  for (const x of [SPLIT, SPLIT + 0.45]) for (const [p, q] of [[z, ARCH[0]], [ARCH[1], 0]]) o.wall(x, p, x, q, -1, 4);
  for (const q of [ARCH[0], ARCH[1], 0]) o.wall(SPLIT, q, SPLIT + 0.45, q, -1, 4);
}

export function near(o) {
  const { b, plain, wide: w } = o;
  if (plain) return;
  // The steel frames under the yellow ledge, where a long billboard once hung.
  b.use(0x1f1f21, 0, { night: 0.12 });
  for (const x of BRACKETS) {
    b.beam([x, 7, 0.02], [x, 7, 0.55], 0.045).beam([x, 7.76, 0.02], [x, 7.76, 0.55], 0.045).beam([x, 6.98, 0.55], [x, 7.78, 0.55], 0.045).beam([x, 6.98, 0.03], [x, 7.78, 0.03], 0.045).beam([x, 7.02, 0.04], [x, 7.74, 0.53], 0.03);
  }
  // A weed that grows out of the wall, the pipe of the gutter, cables along the front.
  card(o, 'shrub', 5.75, 6.62, 0.1, 0.8, 0.62, 0.2, -0.1);
  card(o, 'shrub', 16.7, 8.1, -0.3, 1.1, 0.9, 0.3, 0);
  b.use(0xd9d8d6, 0, { night: 0.18 });
  pipe(b, [[0.12, GUTTER - 0.14, 0.36], [0.12, GUTTER - 0.5, 0.1], [0.12, 4.25, 0.1]], 0.045, 7);
  b.use(0x2b2a29, 0, { night: 0.12 });
  for (let x = SPLIT + 0.5; x < w - 0.8; x += 2.45) b.beam([x, 6.86 + ((x * 7) % 3) * 0.015, 0.05], [Math.min(w, x + 2.45), 6.86 + (((x + 2.45) * 7) % 3) * 0.015, 0.05], 0.018);
  // The handles of the doors, and a small purple sign that hangs across the walkway.
  b.use(0xb9b4aa, KIND.steel, { night: 0.3 });
  for (const x of [1.66, 1.86, 7.5, 7.7]) b.box(x - 0.012, x + 0.012, 0.85, 1.4, -DEEP + 0.08, -DEEP + 0.12, 'xXyYZ');
  across(o, 'flag', 15.7, 1.75, 2.75, 0.06, 0.4, { thick: 0.05, frame: 0x5d2f7a, night: 0.4, arms: false });
}

const clear = (g, w, h, color) => { g.clearRect(0, 0, w, h); g.fillStyle = color; g.fillRect(0, 0, w, h); }; // its colour goes on into the soft edges
export const boards = {
  // The tea shop. Its own sign has a drawing in the round fields, here it is a plain cup.
  tea: {
    w: 640, h: 108,
    paint(g, w, h) {
      ['#a8785a', '#9c6c4e', '#ab7c5f', '#a07052', '#a6765a'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, (h * i) / 5, w, h / 5); });
      g.fillStyle = 'rgba(70,40,24,0.5)';
      for (let i = 1; i < 5; i++) g.fillRect(0, (h * i) / 5 - 1, w, 2);
      for (let i = 0; i < 14; i++) g.fillRect((i * 97) % w, Math.floor(((i * 3) % 5) * (h / 5)), 2, h / 5);
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.font = '700 62px Arial, sans-serif';
      g.fillStyle = 'rgba(60,34,20,0.55)';
      g.fillText('CHAGEE', 183, h * 0.56);
      g.fillStyle = '#f7f4ee';
      g.fillText('CHAGEE', 180, h * 0.53);
    },
  },
  cup: {
    w: 128, h: 128,
    paint(g, w, h) {
      clear(g, w, h, 'rgba(244,240,238,0.2)');
      const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.fill(); };
      disc(62, '#f4f0ee');
      disc(55, '#c63140');
      g.fillStyle = '#f7eeec';
      g.beginPath();
      g.moveTo(38, 58);
      g.lineTo(84, 58);
      g.quadraticCurveTo(82, 90, 61, 90);
      g.quadraticCurveTo(40, 90, 38, 58);
      g.fill();
      g.strokeStyle = '#f7eeec';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(87, 69, 8, -1.4, 1.7);
      g.stroke();
      g.lineWidth = 4;
      for (const x of [51, 63, 75]) { g.beginPath(); g.moveTo(x, 51); g.quadraticCurveTo(x - 6, 43, x, 36); g.stroke(); }
      g.fillRect(34, 95, 56, 5);
    },
  },
  // One reads only the first word of this board in the photos.
  color: {
    w: 640, h: 136,
    paint(g, w, h) {
      const sky = g.createLinearGradient(0, 0, w, 0);
      [[0, '#f3b23a'], [0.25, '#f0a92c'], [0.6, '#f4b944'], [1, '#eebb58']].forEach(([t, c]) => sky.addColorStop(t, c));
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,240,170,0.55)';
      for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(18 + ((i * 53) % 118), 14 + ((i * 37) % 108), 3 + (i % 4) * 2, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(226,120,40,0.4)';
      g.fillRect(150, 16, w - 175, 10);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 74px Arial, sans-serif';
      g.lineWidth = 9;
      g.strokeStyle = '#fbeefc';
      g.strokeText('COLOR', w * 0.6, h * 0.58);
      g.fillStyle = '#7a3a9a';
      g.fillText('COLOR', w * 0.6, h * 0.58);
    },
  },
  arch: {
    w: 104, h: 140,
    paint(g, w, h) {
      clear(g, w, h, 'rgba(240,232,242,0.2)');
      const shape = (d, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(d, h); g.lineTo(d, w / 2); g.arc(w / 2, w / 2, w / 2 - d, Math.PI, 0); g.lineTo(w - d, h); g.fill(); };
      shape(1, '#f1e9f2');
      shape(7, '#7b3a86');
      shape(17, '#a6549c');
      shape(26, '#f0c9dc');
      g.fillStyle = '#7b3a86';
      g.beginPath();
      g.arc(w / 2, h * 0.52, 12, 0, 7);
      g.fill();
      for (let i = 0; i < 3; i++) g.fillRect(w / 2 - 18, h * 0.7 + i * 12, 36, 5);
    },
  },
  // The picture in the last arch: one only sees that it is grey and beige.
  mural: {
    w: 96, h: 214,
    paint(g, w, h) {
      g.fillStyle = '#a89c94';
      g.fillRect(0, 0, w, h);
      const spots = ['#8d8480', '#bfb2a6', '#9a8f93', '#cbbfb0', '#7c7473', '#b3a59c'];
      for (let i = 0; i < 46; i++) { g.fillStyle = spots[i % 6]; g.globalAlpha = 0.4; g.beginPath(); g.ellipse((i * 41) % w, (i * 67) % h, 9 + (i % 5) * 4, 5 + (i % 4) * 4, i, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      g.fillStyle = '#d8cabb';
      g.beginPath();
      g.ellipse(w * 0.5, h * 0.42, 21, 28, 0, 0, 7);
      g.fill();
      g.fillStyle = '#5f5653';
      g.beginPath();
      g.ellipse(w * 0.5, h * 0.33, 25, 18, 0, Math.PI, 0);
      g.fill();
      g.fillStyle = '#c7a79c';
      g.fillRect(w * 0.26, h * 0.57, w * 0.48, h * 0.3);
    },
  },
  strip: {
    w: 256, h: 16,
    paint(g, w, h) {
      const s = g.createLinearGradient(0, 0, w, 0);
      [[0, '#f4eeee'], [0.12, '#e8404a'], [0.36, '#ee7a34'], [0.58, '#f0c83a'], [0.8, '#8cc152'], [1, '#2f9a55']].forEach(([t, c]) => s.addColorStop(t, c));
      g.fillStyle = s;
      g.fillRect(0, 0, w, h);
    },
  },
  flag: {
    w: 48, h: 128,
    paint(g, w, h) {
      g.fillStyle = '#6a3a88';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#efe4f4';
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2, 20 + i * 29, 9, 0, 7); g.fill(); }
    },
  },
};
