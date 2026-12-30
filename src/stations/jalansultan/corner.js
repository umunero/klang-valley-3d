// House 1 of Jalan Sultan: the peach-pink corner house at Jalan Tun H.S. Lee. Olive pillars with a covered walkway behind them, a cut corner with the door of a shop, small brown windows
// below hoods of concrete, many air-con boxes with their pipes, and a roof on red steel posts over all of it.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, column, ledge, niche, opening, pane, plate, soft, stepped, strip } from '../kit/shapes.js';
import { across, aircon, card, dice, pipe, wire, words } from '../kit/things.js';
import { BACK, CUT, FRONTS, local } from './plan.js';

const WALL = 0xe6cab1, OLIVE = 0x9b9275, STAINED = 0xaca28b, FRAME = 0x4a2c21, STEEL = 0x6c2723, GLASS = 0x36424a;
const WINDOWS = [1.9, 4.2, 8.6, 14.2, 19.25], WIDE = 1.1, SILL = 5.2, HEAD = 6.5; // left edges along the front, and how wide and high they are
const PILASTERS = [6.2, 11.6, 16.8, 22.4], PILLARS = [6.15, 11.55, 16.75, 23.55], THICK = 0.69; // the flat ones upstairs and the pillars below, their left edges
const BEAM = 3.3, LEDGE = 4, CEILING = 3.28, DEEP = 2.28; // heights of the beam over the walkway and of its ceiling; how far behind the pillars the shops are
const TOP = [[24.24, 10.25], [3, 10.25], [0.9, 9.65], [0.2, 9.65]]; // the upper edge of the wall, from the right to the left
const BOXES = [[2.95, 4.36], [4.5, 4.36], [7.2, 4.36], [12.65, 4.36], [13.72, 4.36], [14.8, 4.36], [18.1, 4.72], [19.3, 4.86]]; // the air-con boxes: x and foot
const NOOK = local(FRONTS[1], CUT), REAR = local(FRONTS[1], [-1669.2, 1672.1]), LANE = local(FRONTS[1], [-1641, 1675.6]);
const LIT = { thick: 0.14, frame: 0xd4d4ce, night: 0.6 }; // a box of the shop that has a light in it
const ROOF = [2.4, 24.6, 12.42, 0.12, -7.6]; // the roof of steel: from x to x, the foot of its edge, from z back to z

export function far(o) {
  const { b, wide: w, plain } = o;
  // The wall upstairs with its five windows, and the beam below it.
  b.use(WALL, KIND.plaster, { night: 0.2, tint: 0.75 });
  plate(b, [[0.2, LEDGE], [w, LEDGE], ...TOP], WINDOWS.map((x) => opening(x, x + WIDE, SILL, HEAD)), { deep: 0.12 });
  strip(b, 0.2, w, BEAM, LEDGE, 0, 0.92, 0.8);
  b.use(STAINED, KIND.concrete, { night: 0.12 });
  soft(b, [[0.2, 9.65, 0], [0.9, 9.65, 0], [0.9, 9.65, -0.22], [0.2, 9.65, -0.22]], [1, 1, 1, 1]);
  for (const [[x1, y1], [x0, y0]] of [TOP.slice(0, 2), TOP.slice(1, 3)]) b.face([[x0, y0, 0], [x1, y1, 0], [x1, y1, -0.22], [x0, y0, -0.22]]).face([[x1, 9.5, -0.22], [x0, 9.5, -0.22], [x0, y0, -0.22], [x1, y1, -0.22]]);
  for (const [i, x] of WINDOWS.entries()) window(o, x, WIDE, 6.68, i === 1 || i === 4 ? 0.7 : 0);
  // The stained ledge over the walkway, and a plain grey band of concrete that begins behind the third pillar.
  b.use(STAINED, KIND.plaster, { night: 0.18, tint: 1 });
  ledge(b, [[0.36, 0], [w, 0]], plain ? [[0, 3.86, 0.6], [0.14, 3.9], [0.14, 4.06], [0, 4.1]] : [[0, 3.84, 0.55], [0.07, 3.85, 0.7], [0.07, 3.9], [0.15, 3.95, 0.8], [0.15, 4.06, 1], [0, 4.12, 1]], true);
  b.use(0x9d9a92, KIND.concrete, { night: 0.18 }).box(17.5, w + 0.02, 3.62, 4.7, 0, 0.2, 'xXyYZ');
  // Flat pillars upstairs.
  for (const x of PILASTERS) {
    b.use(0xb8ad94, KIND.plaster, { night: 0.2, tint: 0.9 }).box(x, x + 0.56, x > 17 ? 4.7 : 4.1, 9.1, 0, 0.11, 'xXZ');
    ledge(b, [[x - 0.02, 0], [x - 0.02, 0.11], [x + 0.58, 0.11], [x + 0.58, 0]], stepped(9.05, plain ? [[0.2, 0.09]] : [[0.07, 0.04], [0.13, 0.1]]), true);
  }
  // The pillars of the walkway: a plain shaft, darker at its foot, and a thick block below the beam.
  for (const x of PILLARS) {
    b.use(OLIVE, KIND.plaster, { night: 0.24, tint: 0.8 });
    column(b, x, x + THICK, THICK, -0.6, BEAM, [stepped(2.84, plain ? [[0.45, 0.12]] : [[0.05, 0.05], [0.4, 0.13]])]);
    strip(b, x + THICK, x, -0.6, BEAM, -THICK, 0.75, 0.55);
    post(o, x, x + THICK, 0, -THICK);
  }
  walkway(o);
  cutCorner(o);
  ends(o);
  top(o);
  if (plain) for (const [x, y] of BOXES.slice(0, 6)) aircon(o, x, y);
  else for (const [x, y] of BOXES) aircon(o, x, y);
}

// Walls round something square that one bumps into.
function post(o, x0, x1, z0, z1) {
  for (const [a, c, d, e] of [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]) o.wall(a, c, d, e, -1, 4);
}

// A brown window of two wings in its opening, a sill below it, a hood of concrete on two brackets over it. y: the foot of the hood.
function window(o, x, wide, y, room = 0) {
  const { b, plain } = o;
  pane(o, { x0: x, x1: x + wide, y0: SILL, y1: HEAD, z: plain ? 0.012 : -0.06, side: 0.055, frame: FRAME, glass: GLASS, bars: [[0.5], []], bar: 0.07, room, deep: 0.03 });
  b.use(0xc9ab8d, 0, { night: 0.18 }).box(x - 0.08, x + wide + 0.08, SILL - 0.11, SILL - 0.006, 0, 0.09, 'xXyYZ');
  b.use(STAINED, KIND.concrete, { night: 0.15 }).box(x - 0.3, x + wide + 0.3, y, y + 0.13, 0, 0.46);
  if (plain) return;
  for (const at of [x - 0.16, x + wide + 0.02]) {
    // The bracket: a quarter of a circle below the hood.
    const side = [[0, y - 0.32], [0.08, y - 0.3], [0.2, y - 0.18], [0.34, y - 0.06], [0.4, y], [0, y]];
    for (const [q, right] of [[at, false], [at + 0.14, true]]) { const ring = side.map(([z, h]) => [q, h, z]); b.face(right ? ring.reverse() : ring); }
    for (let i = 1; i < 5; i++) b.face([[at, side[i - 1][1], side[i - 1][0]], [at + 0.14, side[i - 1][1], side[i - 1][0]], [at + 0.14, side[i][1], side[i][0]], [at, side[i][1], side[i][0]]]);
  }
}

// The covered walkway: its ceiling, and the shops at its back. Their floor belongs to street.js.
const SHOPS = [[0.35, 6.4], [6.4, 11.8], [11.8, 17.1], [17.1, 24.2]];
function walkway(o) {
  const { b, wide: w, plain } = o, z = -DEEP;
  b.use(0x8c8171, KIND.plaster, { night: 0.24, tint: 0.4 });
  soft(b, [[0.2, CEILING, z], [w, CEILING, z], [w, CEILING, -0.12], [0.2, CEILING, -0.12]], [0.5, 0.5, 0.85, 0.85]);
  soft(b, [[w, BEAM, -0.12], [0.2, BEAM, -0.12], [0.2, CEILING, -0.12], [w, CEILING, -0.12]], [0.7, 0.7, 0.6, 0.6]);
  soft(b, [[0.2, BEAM, -0.12], [w, BEAM, -0.12], [w, BEAM, 0], [0.2, BEAM, 0]], [0.6, 0.6, 0.8, 0.8]);
  // The walls between the shops, a hand before the glass, and the wall that ends the walkway at the shop of the corner.
  b.use(0xcdbfa8, KIND.plaster, { night: 0.27, tint: 0.5 });
  for (const [, x] of SHOPS.slice(0, 3)) b.box(x - 0.14, x + 0.14, -0.6, CEILING, z, z + 0.16, 'xXZ');
  soft(b, [[0.36, -0.6, -0.05], [0.36, -0.6, z], [0.36, CEILING, z], [0.36, CEILING, -0.05]], [0.95, 0.75, 0.45, 0.6]);
  soft(b, [[w - 0.01, -0.6, z], [w - 0.01, -0.6, -THICK], [w - 0.01, CEILING, -THICK], [w - 0.01, CEILING, z]], [0.75, 0.95, 0.6, 0.45]);
  // A shop with a glass front on a low white wall, black glass with big white letters, the camera shop with its yellow banners, a shop full of small things.
  for (const [i, [x0, x1]] of SHOPS.entries()) {
    const l = x0 + (i ? 0.14 : 0.01), r = i === 3 ? w : x1 - 0.14, name = ['fridges', 'black', 'cameras', 'shelves'][i];
    b.use([0xd8d5cc, 0x232629, 0xb9b3a4, 0xd4d1c8][i], KIND.tile, { night: 0.3 });
    strip(b, l, r, -0.7, 0.42, z + 0.05, 0.8, 1);
    b.face([[l, 0.42, z + 0.05], [r, 0.42, z + 0.05], [r, 0.42, z], [l, 0.42, z]]);
    b.use(0x2a2b2c, KIND.paint, { night: 0.24 });
    strip(b, l, r, 2.62, CEILING, z + 0.03, 0.9, 0.5);
    board(o, name, [[l, 0.42, z + 0.012], [r, 0.42, z + 0.012], [r, 2.62, z + 0.012], [l, 2.62, z + 0.012]]);
    if (plain) continue;
    // The frames of its glass.
    b.use([0x1f2123, 0x17191b, 0x8f8d85, 0xc9c8c2][i], KIND.paint, { night: 0.27 });
    const n = [5, 4, 4, 6][i];
    for (let k = 0; k <= n; k++) { const x = l + 0.03 + ((r - l - 0.06) * k) / n; b.box(x - 0.03, x + 0.03, 0.42, 2.62, z + 0.012, z + 0.07, 'xXZ'); }
    b.box(l, r, 2.56, 2.66, z + 0.012, z + 0.08, 'yYZ');
  }
  b.use(0xfff3d6, 0, { glow: 0.55 });
  for (const x of [3.3, 9.1, 14.5, 20.5]) b.box(x - 0.6, x + 0.6, CEILING - 0.05, CEILING, -1.35, -1.25, 'xXyzZ');
  o.wall(0.2, z, w, z, -1, 4);
}

// The cut corner: two windows, holes for air and a board over them, a wall with a round top, below the door of the shop, two steps up.
const ARCH = Array.from({ length: 13 }, (_, i) => { const a = (Math.PI * i) / 12; return [2.36 + Math.cos(a) * 1.05, 9.86 + Math.sin(a) * 0.55]; }); // from the right to the left
function cutCorner(o) {
  beside(o, NOOK, [0, 0], (s) => {
    const { b, wide: w, plain } = s, holes = [[0.74, 1.8], [2.88, 3.94]], arch = plain ? ARCH.filter((_, i) => i % 3 === 0) : ARCH;
    const ring = [[0.4, LEDGE], [w, LEDGE], [w, 9.62], [4.02, 9.62], [4.02, 9.86], ...arch, [0.7, 9.86], [0.7, 9.58], [0.4, 9.58]]; // it begins beside the left pillar
    b.use(WALL, KIND.plaster, { night: 0.2, tint: 0.75 });
    plate(b, ring, holes.map(([x0, x1]) => opening(x0, x1, SILL, HEAD)), { deep: 0.12 });
    strip(b, 0, 0.4, 9.25, 9.58, 0);
    // The back and the top of that wall.
    b.use(STAINED, KIND.concrete, { night: 0.12 });
    const edge = ring.slice(2);
    for (let i = 1; i < edge.length; i++) { const [p, q] = [edge[i - 1], edge[i]]; if (Math.abs(p[0] - q[0]) > 0.01) b.face([[...q, 0], [...p, 0], [...p, -0.2], [...q, -0.2]]); else b.face([[...p, p[1] < q[1] ? 0 : -0.2], [...p, p[1] < q[1] ? -0.2 : 0], [...q, p[1] < q[1] ? -0.2 : 0], [...q, p[1] < q[1] ? 0 : -0.2]].reverse()); }
    b.face([[0, 9.4], [w, 9.4], ...edge.slice(0, -1), [0, 9.58]].map(([x, y]) => [x, y, -0.2]).reverse());
    for (const [i, [x0, x1]] of holes.entries()) window(s, x0, x1 - x0, 7.44, i ? 0.6 : 0);
    // Three round blocks with holes for air over each window.
    for (const [x0] of holes) board(s, 'air', [[x0 + 0.12, 6.86, 0.008], [x0 + 0.94, 6.86, 0.008], [x0 + 0.94, 7.12, 0.008], [x0 + 0.12, 7.12, 0.008]]);
    // The board of the guest house, and that of the shop with a strip of cloth below it.
    b.use(0xd9d4c8, 0, { night: 0.3 }).box(0.42, 4.08, 7.56, 9.02, 0.02, 0.1, 'xXyYZ');
    board(s, 'birdnest', [[0.47, 7.61, 0.11], [4.03, 7.61, 0.11], [4.03, 8.97, 0.11], [0.47, 8.97, 0.11]]);
    b.use(0xdcdcd6, KIND.paint, { night: 0.6 }).box(0.06, w + 0.1, 3.3, 4.36, 0.04, 0.42, 'xXyYZ');
    board(s, 'seven', [[0.08, 3.32, 0.43], [w + 0.08, 3.32, 0.43], [w + 0.08, 4.34, 0.43], [0.08, 4.34, 0.43]]);
    b.use(0xdd6c28, KIND.cloth, { night: 0.45 }).box(0.1, w - 0.1, 2.74, 3.24, 0.3, 0.32, 'xXyYzZ');
    b.use(WALL, KIND.plaster, { night: 0.2, tint: 0.6 });
    strip(b, 0.4, w, BEAM, LEDGE, 0, 0.7, 0.8);
    aircon(s, 1.96, 4.66, { w: 0.78 });
    // The left pillar of the corner.
    b.use(OLIVE, KIND.plaster, { night: 0.24, tint: 0.8 });
    column(b, -0.06, 0.4, 0.3, -0.5, 9.25, [stepped(9.05, plain ? [[0.3, 0.1]] : [[0.08, 0.05], [0.22, 0.11]])]);
    // The door: a yellow side with a white arch, glass, and two steps before them.
    b.use(0xb39a72, 0, { night: 0.5, lit: 0.1 });
    niche(b, 0.4, w - 0.2, -0.5, BEAM, -0.95, 0, 0.85, false);
    b.use(0xd9a13c, KIND.paint, { night: 0.5 });
    strip(b, 0.42, 1.05, 0, 2.9, -0.93);
    b.use(0xefece4, 0, { night: 0.5 });
    plate(b, opening(1.05, 2.3, 0, 2.95), [opening(1.2, 2.15, 0.02, 2.55, 0.46, plain ? 4 : 8)], { z: -0.92 });
    const land = s.low(w / 2, 0), step = land + 0.43;
    board(s, 'inside', [[1.05, step, -0.93], [2.3, step, -0.93], [2.3, 2.9, -0.93], [1.05, 2.9, -0.93]]);
    board(s, 'door', [[2.34, step, -0.93], [w - 0.36, step, -0.93], [w - 0.36, 2.75, -0.93], [2.34, 2.75, -0.93]]);
    b.use(0xb0a896, KIND.tile, { night: 0.3 });
    b.box(0.4, w - 0.3, land - 0.2, land + 0.42, -0.95, -0.02, 'YZ').box(0.4, w - 0.3, land - 0.2, land + 0.27, -0.02, 0.32, 'xXYZ');
    s.wall(0.4, -0.9, w - 0.2, -0.9, -1, 4);
    post(s, -0.06, 0.4, 0, -0.3);
  });
  // The thick pillar where both walls meet, turned half way between them.
  const [dx, dz] = [-NOOK[0], -NOOK[1]], l = Math.hypot(dx, dz), m = [dx / l + 1, dz / l], k = 0.37 / Math.hypot(...m);
  beside(o, [-m[0] * k, -m[1] * k], [m[0] * k, m[1] * k], (s) => {
    const { b } = s, line = [[0, -0.3], [0, 0.1], [0.74, 0.1], [0.74, -0.3]], rings = s.plain ? [stepped(2.84, [[0.46, 0.12]]), stepped(9.0, [[0.56, 0.12]])] : [stepped(2.84, [[0.05, 0.05], [0.41, 0.12]]), stepped(8.96, [[0.08, 0.05], [0.14, 0.1], [0.3, 0.06], [0.14, 0.13]])];
    b.use(OLIVE, KIND.plaster, { night: 0.24, tint: 0.9 });
    ledge(b, line, [[0, -0.6, 0.72], [0, 0.1, 1], [0, 9.64, 0.95]]);
    for (const ring of rings) ledge(b, line, ring, true);
    b.use(STAINED, KIND.concrete, { night: 0.12 }).face([[-0.13, 9.64, 0.23], [0.87, 9.64, 0.23], [0.87, 9.64, -0.4], [-0.13, 9.64, -0.4]]);
    post(s, 0, 0.74, 0.1, -0.5);
  });
}
// The sides to Jalan Tun H.S. Lee and to the lane. The first is open below: the walkway goes round the corner.
function ends(o) {
  beside(o, REAR, NOOK, (s) => {
    const { b, wide: w } = s, foot = -0.9, back = -1.5, l = 0.62, r = w - 0.6;
    b.use(WALL, KIND.plaster, { night: 0.18, tint: 0.8 });
    plate(b, [[0, LEDGE], [w, LEDGE], [w, 9.6], [0, 9.6]], [opening(1.35, 2.45, SILL, HEAD)], { z: 0.05, deep: 0.1 });
    strip(b, 0, w, BEAM, LEDGE, 0.05, 0.75, 0.9);
    window(s, 1.35, 1.1, 7.44);
    board(s, 'air', [[1.47, 6.86, 0.058], [2.29, 6.86, 0.058], [2.29, 7.12, 0.058], [1.47, 7.12, 0.058]]);
    b.use(STAINED, KIND.plaster, { night: 0.18, tint: 1 });
    ledge(b, [[0.5, 0.05], [w - 0.3, 0.05]], [[0, 3.86, 0.6], [0.14, 3.9], [0.14, 4.06], [0, 4.1]], true);
    // A grey pillar at the neighbour, as high as the house, and the olive one at the corner.
    b.use(0x8f8b80, KIND.plaster, { night: 0.18, tint: 1 }).box(0, 0.5, foot, 9.3, 0.05, 0.2, 'xXZ');
    ledge(b, [[0, 0.05], [0, 0.2], [0.5, 0.2], [0.5, 0.05]], stepped(9.05, [[0.1, 0.05], [0.18, 0.12]]), true);
    b.use(OLIVE, KIND.plaster, { night: 0.2, tint: 0.8 });
    strip(b, 0.5, l, foot, BEAM, 0.05, 0.8, 1);
    strip(b, r, w, foot, BEAM, 0.05, 0.8, 1);
    // What one sees through it: a dark door, a yellow wall with an arch, black glass with white letters.
    b.use(0xa89f8b, KIND.plaster, { night: 0.35 });
    niche(b, l, r, foot, BEAM, back, 0.05, 0.75, false);
    board(s, 'passage', [[l, 0.1, back + 0.01], [r, 0.1, back + 0.01], [r, 2.95, back + 0.01], [l, 2.95, back + 0.01]]);
    b.use(0xb9a98c, KIND.tile, { night: 0.4 });
    const land = s.low(w / 2, 0);
    b.box(l, r, land - 0.2, land + 0.26, back, 0.12, 'xXYZ');
    s.wall(l, back + 0.05, r, back + 0.05, -1, 4);
    post(s, 0, l, 0.2, back);
    post(s, r, w, 0.05, back);
  });
  beside(o, [o.wide, 0], LANE, (s) => {
    const { b, wide: w } = s;
    b.use(WALL, KIND.plaster, { night: 0.15, tint: 1 });
    strip(b, 0, w, LEDGE, 10.25, 0.05);
    b.use(0xb3a894, KIND.plaster, { night: 0.18, tint: 1 });
    strip(b, 0.6, w, -1, LEDGE, 0.05, 0.8, 1);
    strip(b, 0, 0.6, BEAM, LEDGE, 0.05, 0.9, 1);
    b.use(STAINED, KIND.concrete, { night: 0.12 }).face([[0, 10.25, 0.05], [w, 10.25, 0.05], [w, 10.25, -0.2], [0, 10.25, -0.2]]);
    // Two closed windows.
    b.use(0x5b4a3e, KIND.louver, { night: 0.12 });
    for (const x of [2, 4.7]) strip(b, x, x + 1.1, SILL, HEAD, 0.07);
    s.wall(0.6, 0.05, w, 0.05, -1, 4);
  });
}

// The flat roof behind the parapet, the roof of steel on its posts, the green gable behind the cut corner.
function top(o) {
  const { b, wide: w, plain } = o, [x0, x1, y, z0, z1] = ROOF;
  b.use(0x8d8a83, KIND.concrete, { night: 0.05 }).face([[0.1, 9.5, -0.2], [w, 9.5, -0.2], [w, 9.5, -BACK.corner], [-1.46, 9.5, -BACK.corner]]).face([[NOOK[0] + 0.1, 9.5, NOOK[1]], [0.1, 9.5, -0.2], [-1.46, 9.5, -BACK.corner], [-2.38, 9.5, REAR[1]], [REAR[0] + 0.05, 9.5, REAR[1]]]);
  b.use(STEEL, KIND.paint, { night: 0.12 });
  const posts = plain ? [2.9, 9.9, 16.9, 23.9] : [2.9, 7.1, 11.3, 15.5, 19.7, 23.9];
  for (const z of plain ? [-0.32] : [-0.32, -7]) for (const x of posts) b.box(x - 0.07, x + 0.07, 9.5, y, z - 0.07, z + 0.07, 'xXzZ');
  b.box(x0 + 0.4, x1 - 0.6, 11.1, 11.2, -0.36, -0.28, 'yYzZ');
  if (!plain) for (const [i, x] of posts.entries()) if (i < 5) { b.beam([x + 0.07, 11.2, -0.32], [x + 2.1, y, -0.32], 0.07); b.beam([x + 4.13, 11.2, -0.32], [x + 2.1, y, -0.32], 0.07); }
  // The sheets: they rise a little to the back, dark from below.
  b.use(STEEL, KIND.paint, { night: 0.12 }).box(x0, x1, y, y + 0.3, z0 - 0.06, z0, 'xXyYZ');
  b.use(0x76706a, KIND.ribs, { night: 0.05 }).face([[x0, y + 0.31, z0], [x1, y + 0.31, z0], [x1, y + 0.75, z1], [x0, y + 0.75, z1]]);
  b.use(0x24201e, KIND.ribs, { night: 0.1 }).face([[x0, y + 0.67, z1], [x1, y + 0.67, z1], [x1, y + 0.23, z0 - 0.06], [x0, y + 0.23, z0 - 0.06]]);
  b.use(STEEL, KIND.paint, { night: 0.12 });
  for (const [x, turn] of [[x0, true], [x1, false]]) { const side = [[x, y + 0.02, z0 - 0.06], [x, y + 0.46, z1], [x, y + 0.75, z1], [x, y + 0.31, z0 - 0.06]]; b.face(turn ? side.reverse() : side); }
  b.use(0x8fa56a, KIND.plaster, { night: 0.12, tint: 1 });
  const gable = [[-3.9, 9.3], [6.2, 9.3], [6.2, 12.6], [3.4, 12.6], [-3.9, 11.1]];
  b.face(gable.map(([x, h]) => [x, h, -7.05])).face(gable.map(([x, h]) => [x, h, -7.25]).reverse());
  b.use(0x7b7f68, KIND.concrete, { night: 0.1 }).face([[-3.9, 11.1, -7.05], [3.4, 12.6, -7.05], [3.4, 12.6, -7.25], [-3.9, 11.1, -7.25]]).face([[-3.9, 9.3, -7.25], [-3.9, 9.3, -7.05], [-3.9, 11.1, -7.05], [-3.9, 11.1, -7.25]]);
}

export function near(o) {
  if (o.plain) return;
  const { b, wide: w } = o;
  // Fans, and the thick black pipes: they climb the wall and go in through a patch of grey cement.
  const holes = [[3.35, 8.3], [4.9, 7.5], [6.9, 8.1], [12.45, 9.0], [13.95, 7.9], [15.8, 8.9], [18.5, 8.6], [20.75, 9.1]];
  for (const [i, [x, y]] of BOXES.entries()) {
    aircon(o, x, y, { near: true });
    const [hx, hy] = holes[i], side = hx > x + 0.4 ? x + 0.82 : x;
    b.use(0x8f8a80, KIND.concrete, { night: 0.15 }).face(Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * Math.PI * 2, r = 0.2 + ((k * 7 + i * 3) % 5) * 0.03; return [hx + Math.cos(a) * r, hy + Math.sin(a) * r * 1.15, 0.007]; }));
    b.use(0x24211f, 0, { night: 0.12 });
    pipe(b, [[side + 0.05, y + 0.35, 0.24], [side + (hx > x ? 0.18 : -0.12), y + 0.55, 0.07], [(side + hx) / 2 + (i % 2 ? 0.12 : -0.1), (y + hy) / 2 + 0.2, 0.05], [hx + 0.03, hy + 0.12, 0.05], [hx, hy + 0.02, 0.0]], 0.03, 5);
  }
  // White rain pipes, one from the parapet to the street.
  b.use(0xe4ded2, 0, { night: 0.18 });
  pipe(b, [[16.32, 9.98, -0.15], [16.32, 9.98, 0.12], [16.32, -0.2, 0.12]], 0.055, 7);
  pipe(b, [[1.0, 9.4, 0.06], [1.0, 7.9, 0.06], [0.62, 7.82, 0.06], [0.62, 4.1, 0.06]], 0.05, 7);
  b.use(0x5a3528, 0, { night: 0.15 });
  pipe(b, [[17.5, 5.6, 0.05], [17.5, 4.86, 0.05], [w - 0.1, 4.98, 0.05]], 0.03, 5);
  // Black cables along the ledge, hanging from pillar to pillar, and one loop.
  b.use(0x1d1c1b, 0, { night: 0.12 });
  const at = [0.5, 3.6, 6.5, 9.2, 11.9, 14.4, 17.1];
  for (const [y, sag, z] of [[4.3, 0.12, 0.17], [4.22, 0.2, 0.19], [4.38, 0.3, 0.15]]) for (let i = 1; i < at.length; i++) wire(b, [at[i - 1], y + ((i * 5) % 3) * 0.03, z], [at[i], y + (((i + 1) * 5) % 3) * 0.03, z], sag + ((i * 3) % 4) * 0.03, 0.016, 5);
  // Small wild plants on the ledge.
  for (const [x, y, s] of [[9.5, 4.1, 0.5], [10.4, 4.08, 0.65], [11.5, 4.12, 0.75], [16.9, 4.1, 0.55], [0.5, 9.6, 0.5], [21.4, 4.72, 0.5]]) card(o, 'shrub', x, y - 0.04, 0.1, s * 1.2, s, x, 0.05);
  // The sign that hangs over the pavement.
  b.use(0x33363a, 0, { night: 0.15 }).box(10.68, 10.72, 5.0, 5.04, 0, 0.3, 'xXyY').box(10.68, 10.72, 5.75, 5.79, 0, 0.3, 'xXyY');
  across(o, 'sevenSmall', 10.7, 4.65, 6.05, 0.3, 1.35, { ...LIT, arms: false });
  beside(o, NOOK, [0, 0], (s) => {
    const { b: c } = s;
    aircon(s, 1.96, 4.66, { w: 0.78, near: true });
    // The wreath on the round top: a thick ring of plaster.
    c.use(0xc9b48f, KIND.concrete, { night: 0.15 });
    for (let i = 0; i < 12; i++) { const [p, q] = [i, i + 1].map((k) => (k / 12) * Math.PI * 2); c.beam([2.36 + Math.cos(p) * 0.3, 9.72 + Math.sin(p) * 0.33, 0.02], [2.36 + Math.cos(q) * 0.3, 9.72 + Math.sin(q) * 0.33, 0.02], 0.11, 0.09); }
    // Steel rails behind that wall.
    c.use(0x9ea5a7, KIND.steel, { night: 0.18 });
    for (const y of [9.9, 10.2]) c.tube([0.1, y, -0.35], [1.2, y, -0.35], 0.025, 0.025, 6, false).tube([3.5, y, -0.35], [4.5, y, -0.35], 0.025, 0.025, 6, false);
    for (const x of [0.12, 1.18, 3.52, 4.48]) c.tube([x, 9.5, -0.35], [x, 10.22, -0.35], 0.022, 0.022, 6, false);
    // Both signs at Jalan Tun H.S. Lee.
    across(s, 'birdnestSmall', -0.02, 6.8, 7.95, 0.25, 1.85, LIT);
    across(s, 'sevenSmall', -0.02, 4.75, 5.95, 0.25, 1.15, LIT);
  });
}

const S = 'Arial, sans-serif';
// Shelves behind glass: rows of small things of all sizes, in groups of one colour, the light over each row stronger at its top. high: how much of a row they fill.
const shelves = (g, w, h, back, rows, colors, high = 0.72, seed = 3) => {
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  const next = dice(seed), row = h / rows;
  for (let i = 0; i < rows; i++) {
    const y = row * (i + 1) - 4;
    for (let x = 3; x < w - 8;) {
      const wide = next(6, 20), tall = row * next(0.3, high), n = Math.floor(next(1, 5)), c = colors[Math.floor(next(0, colors.length))], round = next() > 0.6;
      for (let k = 0; k < n && x < w - wide; k++, x += wide + 1) {
        g.fillStyle = c;
        if (round) { g.fillRect(x + wide * 0.12, y - tall * 0.72, wide * 0.76, tall * 0.72); g.fillRect(x + wide * 0.36, y - tall, wide * 0.28, tall * 0.3); } else g.fillRect(x, y - tall, wide, tall);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect(x + wide * 0.18, y - tall * 0.5, wide * 0.64, tall * 0.2);
      }
      x += next(1, 9);
    }
    const s = g.createLinearGradient(0, y - row, 0, y);
    s.addColorStop(0, 'rgba(255,250,235,0.16)');
    s.addColorStop(1, 'rgba(8,10,12,0.34)');
    g.fillStyle = s;
    g.fillRect(0, y - row + 4, w, row);
    g.fillStyle = '#b7bab6';
    g.fillRect(0, y, w, 3);
  }
};
// A camera, simply drawn: a dark body, a round lens.
const camera = (g, x, y, s) => { g.fillStyle = '#1d1e20'; g.fillRect(x - s, y - s * 0.62, s * 2, s * 1.3); g.fillRect(x - s * 0.45, y - s * 0.95, s * 0.9, s * 0.4); for (const [r, c] of [[0.56, '#3c3f43'], [0.44, '#111214'], [0.3, '#36506b'], [0.12, '#aebfcd']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, s * r, 0, 7); g.fill(); } };
const lens = (g, x, y, s) => { g.fillStyle = '#17181a'; g.fillRect(x - s * 0.5, y - s, s, s * 2); g.fillStyle = '#5b5f63'; g.fillRect(x - s * 0.5, y - s * 0.35, s, s * 0.2); g.fillRect(x - s * 0.5, y + s * 0.3, s, s * 0.14); };

export const boards = {
  air: {
    w: 120, h: 40,
    paint(g, w, h) {
      g.fillStyle = '#3f372f'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d5c3a8';
      for (const x of [20, 60, 100]) {
        g.lineWidth = 5; g.strokeRect(x - 18, 2, 36, 36);
        g.lineWidth = 3.5; g.beginPath(); g.arc(x, 20, 12, 0, 7); g.stroke();
        for (let k = 0; k < 3; k++) { const a = k * 2.094 - 1.57; g.beginPath(); g.moveTo(x, 20); g.lineTo(x + Math.cos(a) * 17, 20 + Math.sin(a) * 17); g.stroke(); }
      }
    },
  },
  // Through the open side at Jalan Tun H.S. Lee.
  passage: {
    w: 240, h: 240,
    paint(g, w, h) {
      g.fillStyle = '#8d8676'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#1c1a18'; g.fillRect(0, h * 0.1, w * 0.17, h * 0.9);
      g.fillStyle = '#d29b38'; g.fillRect(w * 0.17, h * 0.05, w * 0.22, h * 0.95);
      g.fillStyle = '#2a241d'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.1); g.quadraticCurveTo(w * 0.27, h * 0.1, w * 0.27, h * 0.5); g.lineTo(w * 0.27, h); g.fill();
      g.fillStyle = '#15181a'; g.fillRect(w * 0.44, h * 0.08, w * 0.56, h * 0.92);
      g.fillStyle = 'rgba(150,175,185,0.14)'; g.beginPath(); g.moveTo(w * 0.6, h); g.lineTo(w * 0.86, h * 0.08); g.lineTo(w, h * 0.08); g.lineTo(w * 0.78, h); g.fill();
      g.fillStyle = '#e4e6e4'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 34px ${S}`; g.fillText('A New', w * 0.48, h * 0.34);
      const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(10,8,6,0.4)'); s.addColorStop(0.5, 'rgba(10,8,6,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    },
  },
  birdnest: { w: 420, h: 166, paint: words('#6f1f31', [['BIRDNEST', 0.36, 74, '#ead9b4', 'Georgia, serif'], ['cafe & guesthouse', 0.75, 42, '#ead9b4', S]]) },
  birdnestSmall: { w: 160, h: 112, paint: words('#6f1f31', [['BIRDNEST', 0.26, 27, '#ead9b4', 'Georgia, serif'], ['cafe &', 0.55, 22, '#ead9b4', S], ['guesthouse', 0.8, 22, '#ead9b4', S]]) },
  seven: {
    w: 480, h: 108,
    paint(g, w, h) {
      g.fillStyle = '#eceae3'; g.fillRect(0, 0, w, h);
      for (const [y, c] of [[0.2, '#d9702d'], [0.44, '#2c7a4c'], [0.68, '#b93a33']]) { g.fillStyle = c; g.fillRect(10, h * y, w * 0.29, h * 0.15); g.fillRect(w * 0.69, h * y, w * 0.29, h * 0.15); }
      g.fillStyle = '#23513a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 44px ${S}`; g.fillText('7-ELEVEN', w * 0.5, h * 0.52, w * 0.34);
    },
  },
  sevenSmall: { w: 96, h: 128, paint: words('#eceae3', [['7', 0.34, 62, '#cf5f2a', S], ['ELEVEN', 0.68, 21, '#23513a', S], ['24', 0.88, 20, '#b93a33', S]]) },
  fridges: {
    w: 560, h: 208,
    paint(g, w, h) {
      shelves(g, w, h, '#1f2a30', 5, ['#7fa9bd', '#c4d6db', '#9fbfca', '#d7dde0', '#5c8ca6', '#cfa04a', '#b9473a'], 0.8, 11);
      g.fillStyle = 'rgba(14,20,24,0.45)'; g.fillRect(0, 0, w, h);
      for (const [x, c] of [[0.06, '#c23b32'], [0.27, '#e0c04a'], [0.49, '#e8e6df'], [0.7, '#c23b32']]) { g.fillStyle = c; g.fillRect(w * x, h * 0.1, 44, 58); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(w * x + 6, h * 0.1 + 34, 32, 5); g.fillRect(w * x + 6, h * 0.1 + 43, 24, 4); }
    },
  },
  black: {
    w: 500, h: 208,
    paint(g, w, h) {
      g.fillStyle = '#171a1c'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#273238'; g.fillRect(w * 0.55, h * 0.06, w * 0.42, h * 0.9);
      g.fillStyle = 'rgba(150,175,185,0.18)'; g.beginPath(); g.moveTo(w * 0.62, h); g.lineTo(w * 0.78, 0); g.lineTo(w * 0.88, 0); g.lineTo(w * 0.72, h); g.fill();
      g.fillStyle = '#e4e6e4'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 54px ${S}`; g.fillText('A New', w * 0.08, h * 0.34);
    },
  },
  cameras: {
    w: 540, h: 232,
    paint(g, w, h) {
      shelves(g, w, h, '#28303a', 5, ['#2c2d30', '#46484c', '#8a8d90', '#b7babc', '#5e4a35'], 0.7, 5);
      const yellow = (x, wide, y, high) => { g.fillStyle = '#e8cb2f'; g.fillRect(x, y, wide, high); g.strokeStyle = '#8c7a17'; g.lineWidth = 2; g.strokeRect(x, y, wide, high); g.textAlign = 'center'; g.textBaseline = 'middle'; };
      const line = (text, x, y, size, ink, wide) => { g.fillStyle = ink; g.font = `700 ${size}px ${S}`; g.fillText(text, x, y, wide); };
      for (const x of [6, 236, 440]) { yellow(x, 74, 14, 206); line('WE SALE', x + 37, 30, 16, '#1f2022', 66); line('BATTERY', x + 37, 50, 14, '#a62f22', 66); camera(g, x + 37, 86, 19); lens(g, x + 24, 132, 13); lens(g, x + 50, 132, 13); line('SCAN', x + 37, 166, 18, '#1f2022', 66); line('PRINT', x + 37, 188, 18, '#1f2022', 66); }
      yellow(92, 134, 6, 220); line('REPAIR CAMERA', 159, 24, 17, '#1f2022', 124); line('LENS CLEANING', 159, 44, 15, '#a62f22', 124); camera(g, 159, 86, 30); line('MEMBAIKI KAMERA', 159, 128, 17, '#a62f22', 124); line('SERVIS LENSA', 159, 147, 15, '#1f2022', 124);
      for (const x of [112, 135, 159, 183, 206]) lens(g, x, 174, 11);
      line('精修相机', 159, 208, 24, '#1f2022', 124);
    },
  },
  shelves: { w: 600, h: 208, paint(g, w, h) { shelves(g, w, h, '#31363a', 6, ['#d5d8d5', '#a33f36', '#e3c65d', '#6e93a8', '#8a8f92', '#efefec', '#4c6f59', '#c98a45'], 0.75, 21); g.fillStyle = '#e8cb2f'; g.fillRect(6, 6, 150, 42); for (const x of [30, 81, 132]) camera(g, x, 28, 14); } },
  inside: { w: 128, h: 264, paint(g, w, h) { shelves(g, w, h, '#4a3524', 7, ['#d8b04a', '#c4543c', '#e6ddc8', '#6d8a55', '#d98d3c'], 0.8, 8); const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(255,214,140,0.45)'); s.addColorStop(1, 'rgba(20,12,6,0.35)'); g.fillStyle = s; g.fillRect(0, 0, w, h); } },
  door: {
    w: 220, h: 264,
    paint(g, w, h) {
      shelves(g, w, h, '#2b2a28', 6, ['#c9c4b4', '#a8483a', '#d8b04a', '#6f8791', '#7d8f5c'], 0.75, 15);
      g.fillStyle = 'rgba(30,30,30,0.35)'; g.fillRect(0, 0, w, h);
      for (const [x, y, c] of [[0.05, 0.06, '#c63a30'], [0.05, 0.36, '#c63a30'], [0.3, 0.16, '#e6dfcf'], [0.56, 0.08, '#c63a30'], [0.56, 0.42, '#e0b83c'], [0.8, 0.2, '#c63a30']]) { g.fillStyle = c; g.fillRect(w * x, h * y, 40, 62); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(w * x + 6, h * y + 40, 28, 5); g.fillRect(w * x + 6, h * y + 49, 20, 4); }
      g.fillStyle = '#17181a'; for (const x of [0, 0.485, 0.97]) g.fillRect(w * x, 0, w * 0.03, h); g.fillRect(0, 0, w, 8);
      g.fillStyle = '#b9bcbd'; for (const x of [0.44, 0.53]) g.fillRect(w * x, h * 0.5, 4, 52);
    },
  },
};
