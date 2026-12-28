// House 1 of Jalan Panggong, at the corner of Jalan Sultan: white tiles, five floors. Three rows of parapets with bands of louvred windows over them go round it; on Jalan
// Sultan the upper floors hang over the walkway. Below, on Jalan Panggong, shop windows behind a frame of dark steel with a roof of milky glass.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, niche, opening, pane, plate, soft, strip } from '../kit/shapes.js';
import { across, aircon, bed, card, dice, pipe } from '../kit/things.js';
import { BACK } from './plan.js';

const LONG = 30.4, ROWS = [9.35, 13.02, 16.68], HIGH = 1.75, TOP = 20.4, SOFFIT = 9.78; // LONG: from Jalan Panggong to its other end
const WHITE = 0xecebe5, PINK = 0xd98a95, RED = 0x8f3d48, SLAT = 0x4d5254, PALE = 0x7d8482, STEEL = 0x34312e;
export const BAY = (i) => 3.5 + 4.18 * i; // the left edges of the six bays on Jalan Panggong
export const FRAME = [3.05, 4.1, 11.7, 12.7, 19.9, 20.9, 28.3, 29.3]; // the posts of the steel frame
const TILED = { night: 0.18, tint: 0.75 };

export function far(o) {
  const { b, wide: w, plain } = o;
  // The wall on Jalan Panggong: tiles with a band of windows on the first floor and shop windows below.
  const shops = [0, 1, 2, 3, 4, 5].map((i) => opening(BAY(i), BAY(i) + (i < 5 ? 3.75 : 4.6), 0.5, 3.62)), bands = [0, 1, 2, 3, 4].map((i) => opening(BAY(i), BAY(i) + 3.72, 7.25, 9.3));
  b.use(WHITE, KIND.mosaic, TILED);
  plate(b, opening(3.0, w + 0.08, -0.5, SOFFIT), [...shops, ...bands], { deep: 0.24 });
  strip(b, BAY(5) - 0.35, w + 0.08, SOFFIT, TOP, 0);
  strip(b, 0, 3.1, ROWS[0], TOP, 0.42);
  // Where the part that hangs over Jalan Sultan ends: its side, and the wall as far as the first window.
  b.face([[3.1, ROWS[0], 0.42], [3.1, ROWS[0], 0], [3.1, TOP, 0], [3.1, TOP, 0.42]]);
  strip(b, 3.1, BAY(0) - 0.09, SOFFIT, TOP, 0);
  for (const i of [0, 1, 2, 3, 4]) glazed(o, BAY(i), BAY(i) + 3.72, 7.25, 9.3, -0.24);
  rows(o, [0, 1, 2, 3, 4].map(BAY), true);
  // Small windows below the ceilings of the plain part.
  for (const y of [8.6, 12.45, 16.12, 19.74]) for (const [x, wide] of [[25, 1.4], [27.1, 0.85]]) pane(o, { x0: x, x1: x + wide, y0: y, y1: y + 0.62, z: 0.05, side: 0.05, frame: 0x8f8d86, glass: 0x4d5a60, bars: [[0.5], []], deep: 0.03 });
  for (const ring of shops) shop(o, ring[0][0], ring[1][0]);
  frame(o);
  for (const x of [3.0, w]) o.wall(x, 0, x, -BACK.corner, -1, 9);
  o.wall(3.0, 0.5, w, 0.5, -1, 9);
  // The other three sides, the roof.
  sultan(o);
  beside(o, [w + 0.08, 0], [w + 0.08, -LONG], (s) => {
    b.use(WHITE, KIND.mosaic, TILED);
    strip(b, 0, s.wide, -1.5, TOP, 0, 0.9, 1);
    rows(s, Array.from({ length: 6 }, (_, i) => 2.2 + i * 4.6), false, 4.35);
  });
  b.use(0x8f8c86, KIND.concrete, { night: 0.05 });
  b.face([[0, TOP, 0.42], [w, TOP, 0.42], [w, TOP, -1.4], [0, TOP, -1.4]]).face([[0, TOP, -1.4], [3.6, TOP, -1.4], [3.6, TOP, -LONG], [0, TOP, -LONG]]);
  b.use(0xd6d3cb, KIND.plaster, { night: 0.1, tint: 1 });
  b.box(-0.06, w + 0.5, TOP - 0.02, TOP + 0.34, 0.3, 0.56, 'xXYzZ').box(-0.06, 0.2, TOP - 0.02, TOP + 0.34, -LONG, 0.3, 'xXYz');
  // What one sees of them from below.
  b.use(0x908c85, 0, { night: 0.12 });
  for (const [x0, x1, z0, z1] of [[-0.06, w + 0.5, 0, 0.56], [-0.06, 0.2, -LONG, 0]]) b.face([[x0, TOP - 0.02, z0], [x1, TOP - 0.02, z0], [x1, TOP - 0.02, z1], [x0, TOP - 0.02, z1]]);
}

// A band of old louvred glass: dark slats above, milky ones below, thin upright bars.
function glazed(o, x0, x1, y0, y1, z, bar = 0x23282a) {
  const { b, plain } = o, mid = y1 - 0.78, n = Math.round((x1 - x0) / 0.745);
  b.use(SLAT, KIND.louver, { night: 0.18 });
  strip(b, x0, x1, mid, y1, z, 0.9, 0.6);
  b.use(PALE, KIND.louver, { night: 0.6 });
  strip(b, x0, x1, y0, mid, z, 0.9, 0.8);
  b.use(bar, 0, { night: 0.15 });
  strip(b, x0, x1, mid - 0.03, mid + 0.03, z + 0.03, 0.9, 0.9);
  if (plain) return;
  for (let i = 0; i <= n; i++) { const x = x0 + 0.02 + ((x1 - x0 - 0.04) * i) / n; strip(b, x - 0.025, x + 0.025, y0, y1, z + 0.032, 1, 0.7); }
}

// Three rows of parapets that stand out from a side, each with a band of windows over it. xs: the left edges of the bays. front: with pink pillars and white window frames.
function rows(o, xs, front, wide = 3.95) {
  const { b, plain } = o, x0 = xs[0] - 0.1, x1 = xs.at(-1) + wide, out = 0.5;
  for (const [k, y] of ROWS.entries()) {
    const sill = y + HIGH, head = ROWS[k + 1] ?? TOP;
    // The parapets, a dark gap between two of them.
    for (const [i, x] of xs.entries()) {
      const l = i ? x : x0, r = x + (xs[i + 1] ? wide : wide);
      b.use(WHITE, KIND.mosaic, TILED).box(l, r, y, sill, 0, out, plain ? `Z${i ? '' : 'x'}${xs[i + 1] ? '' : 'X'}` : 'xXZ');
      b.use(0x4c4a46, 0, { night: 0.15 });
      if (xs[i + 1]) strip(b, r, xs[i + 1], y, sill, plain ? out : out - 0.12);
    }
    b.use(0x908c85, 0, { night: 0.12 }).face([[x0, y, 0], [x1, y, 0], [x1, y, out], [x0, y, out]]);
    b.use(0xc9c6be, KIND.plaster, { night: 0.12, tint: 1 }).face([[x0, sill, out], [x1, sill, out], [x1, sill, -0.2], [x0, sill, -0.2]]);
    // The windows. In front of the wall of the city there is room for a recess on Jalan Panggong only.
    const z = front ? -0.2 : 0.02, lip = ROWS[k + 1] ? 0 : 0.02;
    glazed(o, x0, x1, sill, head, z, front ? 0x7a2f3b : 0x23282a);
    if (front) {
      b.use(0x55524d, 0, { night: 0.12 }).face([[x0, head, z], [x1, head, z], [x1, head, lip], [x0, head, lip]]);
      for (const [i, x] of [...xs, x1].entries()) b.use(i && xs[i] ? PINK : RED, KIND.plaster, { night: 0.18, tint: 0.6 }).box(x - 0.3, x + 0.12, sill, head, z, 0.14, 'xXZ');
    } else {
      b.use(0xd8d6cf, KIND.mosaic, TILED);
      for (const x of [...xs, x1]) b.box(x - 0.35, x + 0.1, sill, head, 0, 0.14, 'xXZ');
    }
    if (!front) continue;
    for (const [i, x] of xs.entries()) {
      if ((i * 3 + k) % 4 === 1) pane(o, { x0: x + 1.0, x1: x + 2.15, y0: sill + 0.08, y1: sill + 1.42, z: z + 0.06, side: 0.06, frame: 0xf2f1ec, glass: 0x51606c, bars: [[0.5], [0.5]], deep: 0.02, light: 0.3, room: (i * 5 + k * 2) % 3 ? 0 : 0.75 });
      if ((i + k * 2) % 3 === 1) aircon(o, x + 2.7, sill + 0.05, { w: 0.8, z: z + 0.1 });
    }
  }
}

// A shop window: a low wall of yellow bricks, dark flower boxes before it, shelves of wood with pots behind the glass.
const DEEP = -0.72; // the back of a shop window
function shop(o, x0, x1) {
  const { b, plain } = o, w = x1 - x0, back = DEEP;
  b.use(0x8a7157, 0, { night: 0.8, lit: 0.12 });
  niche(b, x0, x1, 0.5, 3.62, back, -0.24, 0.72);
  b.use(0xb8956a, 0, { night: 0.8, lit: 0.14 });
  for (let k = 0; k < 4; k++) b.box(x0 + 0.05, x1 - 0.05, 1.22 + k * 0.56, 1.27 + k * 0.56, back, back + 0.26, 'YZy');
  for (let k = 0; k <= 3; k++) { const x = x0 + 0.05 + ((w - 0.16) * k) / 3; b.box(x, x + 0.06, 0.92, 3.5, back + 0.2, back + 0.27, 'xXZ'); }
  // Brick below the glass, a black frame round it.
  b.use(0xdfca92, KIND.brick, { night: 0.27 }).box(x0, x1, 0.4, 0.92, -0.2, 0.04, 'YZ');
  b.use(0x26292b, KIND.paint, { night: 0.21 });
  for (const [a, c, e, f] of [[x0, x1, 0.92, 0.98], [x0, x1, 3.54, 3.62], [x0, x0 + 0.07, 0.92, 3.62], [x1 - 0.07, x1, 0.92, 3.62], [x0 + w / 2 - 0.03, x0 + w / 2 + 0.03, 0.92, 3.62]]) b.box(a, c, e, f, -0.16, -0.08, plain ? 'Z' : 'xXyYZ');
  // The box for flowers: only where no post of the frame stands.
  b.use(0x33373a, KIND.paint, { night: 0.21 }).box(x0 + 0.05, x1 - 0.1, -0.3, 0.5, 0.04, 0.5, 'xXZ');
  b.use(0x3f3428, 0, { night: 0.12 }).face([[x0 + 0.05, 0.49, 0.5], [x1 - 0.1, 0.49, 0.5], [x1 - 0.1, 0.49, 0.04], [x0 + 0.05, 0.49, 0.04]]);
}

// Pots on the shelves of such a window, and its lamps.
function pots({ b }, x0, x1, i) {
  const w = x1 - x0, back = DEEP, chance = dice(i + 21);
  const n = i < 5 ? 22 : 26;
  for (let k = 0; k < n; k++) {
    const x = x0 + 0.3 + ((w - 0.6) * ((k * 7) % n)) / n, y = 1.27 + (k % 4) * 0.56, r = chance(0.05, 0.1), h = chance(0.14, 0.32);
    b.use([0xa9c3bd, 0xd9d2c0, 0x9c4a34, 0x7f9fa0, 0xe6dfcf, 0x5e6a4c][Math.floor(chance(0, 5.99))], KIND.paint, { night: 0.75, lit: 0.1 });
    b.tube([x, y, back + 0.13], [x, y + h * 0.6, back + 0.13], r * 0.7, r, 6, false).tube([x, y + h * 0.6, back + 0.13], [x, y + h, back + 0.13], r, r * 0.45, 6, false);
  }
  b.use(0xffe2b0, 0, { glow: 0.8 });
  for (let k = 0; k < 4; k++) b.box(x0 + w * (0.16 + k * 0.23), x0 + w * (0.16 + k * 0.23) + 0.1, 3.46, 3.55, back + 0.2, back + 0.3, 'yXxZ');
}

// Dark steel along the shop windows: pairs of posts, a beam high up, and lower down a roof of milky glass that rises a little to the wall.
function frame(o) {
  const { b, plain } = o, [l, r] = [FRAME[0], FRAME.at(-1) + 0.12], z = 0.62;
  b.use(STEEL, 0, { night: 0.24 });
  for (const x of FRAME) {
    b.box(x, x + 0.12, -0.5, 5.52, z, z + 0.12, 'xXzZ');
    o.wall(x, z + 0.1, x + 0.12, z + 0.1, -1, 4);
  }
  for (const [y, h, z0] of [[5.4, 0.12, z], [3.62, 0.12, z], [3.46, 0.12, 1.92], [3.46, 0.06, 1.72]]) b.box(l, r, y, y + h, z0, z0 + 0.1);
  const n = plain ? 9 : 18, y0 = 3.6, y1 = 3.96;
  for (let i = 0; i <= n; i++) { const x = l + 0.05 + ((r - l - 0.1) * i) / n; b.beam([x, y1 - 0.06, 0.02], [x, y0 - 0.06, 1.98], 0.06, 0.1); }
  b.use(0xd3dedf, KIND.paint, { night: 0.55, lit: 0.06 });
  b.face([[l, y0, 2.0], [r, y0, 2.0], [r, y1, 0.02], [l, y1, 0.02]]);
  b.use(0xe3ebea, 0, { night: 0.75, lit: 0.12 }).face([[r, y0 - 0.012, 2.0], [l, y0 - 0.012, 2.0], [l, y1 - 0.012, 0.02], [r, y1 - 0.012, 0.02]]);
}

// The side to Jalan Sultan. The upper floors stand on the wall below and hang 3 m over the walkway.
function sultan(o) {
  const { b, plain } = o;
  beside(o, [0, -LONG], [0, 0.42], (s) => {
    b.use(WHITE, KIND.mosaic, TILED);
    strip(b, 0, s.wide, ROWS[0], TOP, 0);
    rows(s, Array.from({ length: 6 }, (_, i) => 1.4 + i * 4.75), false, 4.45);
  });
  // Seen from below: beams from the wall to the edge, plain fields between them.
  b.use(0xbdb9b0, KIND.plaster, { night: 0.21, tint: 0.5 });
  soft(b, [[0, SOFFIT, -LONG], [3.1, SOFFIT, -LONG], [3.1, SOFFIT, 0.42], [0, SOFFIT, 0.42]], [0.85, 0.5, 0.5, 0.85]);
  b.box(0, 0.3, ROWS[0], SOFFIT, -LONG, 0.42, 'yX').box(0.3, 3.1, ROWS[0], SOFFIT, 0.14, 0.42, 'yz');
  for (let i = 0; i < 9; i++) { const z = -1.9 - i * 3.45; b.box(0.3, 3.1, ROWS[0], SOFFIT, z - 0.13, z + 0.13, 'zZy'); }
  // The wall below: white tiles, shops, a first floor with dark windows.
  beside(o, [3.0, -LONG], [3.0, 0], (s) => {
    const W = s.wide, bays = Array.from({ length: 7 }, (_, i) => W - 0.65 - (i + 1) * 4.2);
    b.use(WHITE, KIND.mosaic, { night: 0.24, tint: 0.6 });
    strip(b, 0, W, -1.6, SOFFIT, 0, 0.72, 0.62);
    for (const [i, x] of bays.entries()) {
      glazed(s, x + 0.2, x + 4.05, 7.25, 9.3, 0.03);
      if (i % 2 === 0) pane(s, { x0: x + 2.3, x1: x + 3.8, y0: 7.3, y1: 8.7, z: 0.09, side: 0.06, frame: 0xf2f1ec, glass: 0x51606c, bars: [[0.25, 0.5, 0.75], [0.33, 0.67]], deep: 0.02, light: 0.3, room: i % 4 ? 0 : 0.7 });
      const [wall, door] = [[0x5c4634, 0x2f2620], [0x4a4641, 0x8c8a85], [0x7a746a, 0x35506a], [0x51483f, 0x8f8d88]][i % 4];
      b.use(wall, 0, { night: 0.55, lit: 0.04 });
      strip(b, x + 0.2, x + 4.05, -1.2, 3.7, 0.02, 0.85, 0.65);
      b.use(door, i % 2 ? KIND.louver : 0, { night: 0.3 });
      strip(b, x + 0.7, x + 2.0, -1.2, 2.6, 0.04, 0.9, 0.7);
      b.use(0x2a2f33, KIND.paint, { night: 0.7, lit: 0.05 });
      strip(b, x + 2.25, x + 3.85, 0.7, 3.0, 0.04, 1, 0.8);
      b.use(WHITE, KIND.mosaic, { night: 0.24, tint: 0.6 });
      for (const [a, c] of [[x - 0.05, x + 0.2]]) b.box(a, c, -1.2, 3.7, 0, 0.12, 'xXZ');
    }
    if (!plain) for (const [i, y] of [[1, 6.4], [2, 6.2], [4, 6.4]]) aircon(s, bays[i] + 1.4, y, {});
    b.use(0x6d5641, KIND.plaster, { night: 0.3 }).box(bays[0] + 0.2, bays[0] + 4.05, 4.3, 5.75, 0, 0.12, 'xXyYZ');
    b.use(0x35373a, 0, { night: 0.3 }).box(bays[1] + 2.75, bays[1] + 4.0, 4.1, 5.3, 0, 0.36);
    b.use(0x29407e, KIND.paint, { night: 0.6 }).box(bays[1] - 0.9, bays[1] + 1.8, 4.25, 5.9, 0, 0.14, 'xXyYZ');
    b.use(0x8f2f28, KIND.paint, { night: 0.6 }).box(bays[2] - 0.4, bays[2] + 2.8, 4.2, 5.6, 0, 0.2, 'xXyYZ');
    s.wall(0, 0.05, W, 0.05, -2, 9);
    // The names over the shops, and two boards across the walkway.
    board(s, 'cane', [[bays[0] + 0.3, 4.36, 0.13], [bays[0] + 3.95, 4.36, 0.13], [bays[0] + 3.95, 5.69, 0.13], [bays[0] + 0.3, 5.69, 0.13]]);
    board(s, 'hotel', [[bays[1] - 0.84, 4.3, 0.15], [bays[1] + 1.74, 4.3, 0.15], [bays[1] + 1.74, 5.85, 0.15], [bays[1] - 0.84, 5.85, 0.15]]);
    board(s, 'optik', [[bays[2] - 0.34, 4.26, 0.21], [bays[2] + 2.74, 4.26, 0.21], [bays[2] + 2.74, 5.54, 0.21], [bays[2] - 0.34, 5.54, 0.21]]);
    across(s, 'rooms', bays[3] + 1.0, 6.2, 8.9, 1.2, 2.3, { thick: 0.12, frame: 0x232b57, arms: false });
    across(s, 'mata', bays[4] + 0.6, 4.6, 6.7, 1.5, 2.3, { thick: 0.1, frame: 0x9c2f45, arms: false });
  });
}

export function near(o) {
  const { b, plain } = o;
  if (plain) return;
  for (let i = 0; i < 6; i++) pots(o, BAY(i), BAY(i) + (i < 5 ? 3.75 : 4.6), i);
  // Air-con boxes under the windows, those of the upper floors, white window frames, a pipe at the corner.
  for (let i = 0; i < 5; i++) {
    if (i === 3) continue;
    for (const x of i % 2 ? [BAY(i) + 1.9] : [BAY(i) + 1.9, BAY(i) + 2.95]) { aircon(o, x, 6.3, { w: 0.85 }); aircon(o, x, 6.3, { w: 0.85, near: true }); }
  }
  for (const [k, y] of ROWS.entries()) for (let i = 0; i < 5; i++) if ((i + k * 2) % 3 === 1) aircon(o, BAY(i) + 2.7, y + HIGH + 0.05, { w: 0.8, z: -0.1, near: true });
  for (const [i, x] of [[2, 0.9], [4, 0.9], [3, 0.1]]) pane(o, { x0: BAY(i) + x, x1: BAY(i) + x + 1.55, y0: 7.28, y1: 8.53, z: -0.14, side: 0.06, frame: 0xf4f3ee, glass: 0x51606c, bars: [[0.25, 0.5, 0.75], [0.33, 0.67]], bar: 0.03, deep: 0.02, light: 0.3, room: i === 4 ? 0.8 : 0 });
  b.use(0xeceae4, 0, { night: 0.21 });
  pipe(b, [[2.6, 9.6, 0.1], [2.9, 9.2, 0.14], [3.05, 8.9, 0.14], [3.05, 0.1, 0.14]], 0.075, 8);
  // The black lamp on the wall.
  b.use(0x24282a, 0, { night: 0.18 }).box(5.62, 5.78, 6.1, 6.4, 0.08, 0.24).beam([5.7, 6.45, 0], [5.7, 6.45, 0.16], 0.03);
  // Green over the edge of the flower boxes, small boxes with creepers between the pairs of posts.
  for (let i = 0; i < 6; i++) bed(o, 'grass', BAY(i) + 0.2, BAY(i) + (i < 5 ? 3.5 : 4.3), 0.34, 0.14, 0.42, 0.75, { foot: () => 0.42, seed: 30 + i });
  for (let i = 0; i < FRAME.length; i += 2) {
    const x = (FRAME[i] + FRAME[i + 1] + 0.12) / 2;
    b.use(STEEL, 0, { night: 0.24 });
    for (const [k, y] of [0.75, 1.45, 2.15, 2.85].entries()) {
      b.box(x - 0.24, x + 0.24, y, y + 0.2, 0.44, 0.7, 'xXyzZ');
      if (k % 2 === i % 4 / 2) card(o, 'grass', x, y + 0.12, 0.58, 0.6, 0.34, 0.2);
      else card(o, 'grass', x, y + 0.12, 0.58, 0.5, 0.26, -0.3);
    }
  }
  // Along Jalan Sultan.
  beside(o, [3.0, -LONG], [3.0, 0], (s) => {
    const at = (i) => s.wide - 0.65 - (i + 1) * 4.2;
    for (const [i, y] of [[1, 6.4], [2, 6.2], [4, 6.4]]) aircon(s, at(i) + 1.4, y, { near: true });
    // Pots with plants beside the first door.
    for (const [x, z, h] of [[at(0) + 2.5, 0.45, 1.2], [at(0) + 3.0, 0.5, 0.9], [at(0) + 3.5, 0.42, 1.35]]) {
      const y = s.low(x, z);
      b.use(0xa5502f, 0, { night: 0.21 }).tube([x, y, z], [x, y + 0.3, z], 0.13, 0.19, 8, false);
      for (let k = 0; k < 2; k++) card(s, 'palm', x, y + 0.24, z, h * 0.9, h, k * 1.5 + x);
    }
    b.use(0x2b2b2b, 0, { night: 0.12 });
    for (const [x, z0, z1, y] of [[at(3) + 1.0, 1.35, 2.15, 8.9], [at(4) + 0.6, 1.6, 2.2, 6.7]]) for (const z of [z0, z1]) b.beam([x, y, z], [x, 9.4, z], 0.03);
  });
}

const plainWords = (rows, back) => (g, w, h) => {
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [text, x, y, size, ink, font = 'Arial, sans-serif'] of rows) {
    g.fillStyle = ink;
    g.font = `700 ${size}px ${font}`;
    g.fillText(text, w * x, h * y, w * 0.94);
  }
};

export const boards = {
  // Old wood with dark letters.
  cane: {
    w: 384, h: 140,
    paint(g, w, h) {
      g.fillStyle = '#7d6449';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 150; i++) {
        g.fillStyle = ['rgba(60,42,28,0.28)', 'rgba(190,160,120,0.2)', 'rgba(90,66,44,0.25)'][i % 3];
        g.fillRect((i * 97) % w, (i * 31) % h, 40 + ((i * 13) % 90), 1.5);
      }
      for (let y = 28; y < h; y += 28) { g.fillStyle = 'rgba(40,28,18,0.6)'; g.fillRect(0, y, w, 1.6); }
      g.fillStyle = '#191512';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '700 42px Georgia, serif';
      g.fillText('PURPLE CANE', w * 0.5, h * 0.52, w * 0.86);
    },
  },
  hotel: { w: 288, h: 172, paint: plainWords([['HOTEL', 0.5, 0.5, 74, '#f1f2f6']], '#26407f') },
  rooms: { w: 88, h: 216, paint: plainWords([...'HOTEL'].map((c, i) => [c, 0.5, 0.22 + i * 0.155, 34, '#d6392c']), '#232b57') },
  optik: { w: 320, h: 132, paint: plainWords([['PEMBORONG', 0.5, 0.3, 36, '#f0c9b4'], ['CERMIN MATA', 0.5, 0.68, 40, '#f3e2a6']], '#8d302a') },
  mata: { w: 84, h: 220, paint: plainWords([['Pemborong', 0.5, 0.12, 15, '#f6e3df'], ['Cermin', 0.5, 0.24, 20, '#f6e3df'], ['Mata', 0.5, 0.36, 24, '#f3d35c']], '#a5364f') },
};
