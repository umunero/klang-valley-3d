// Across the street: the foot of a tall tower. Its upper floors stand out over the pavement; below them there are pillars of dark granite, a restaurant with yellow posts, red beams and a small
// roof of black tiles, and its way in over a flight of steps. Behind the south lane follows a grey building. Heights are counted from the pavement before house 1.
// Photos show the tower from the west and the restaurant from along its front. What lies further east of it was seen only in 2021 and from far: there the glass stays plain. Of the grey building
// only the corner at the lane was seen, so its front is a plain wall. The round windows of the tower were seen on its west side; those to the street are made like them.

import { KIND } from '../../world/build.js';
import { board } from '../parts.js';
import { beside, facing, moulding, pane, plate, soft, strip, tiles } from '../kit/shapes.js';
import { HAN, palm, pipe, turned } from '../kit/things.js';
import { BEND, FRONTS, OVER, rise } from './plan.js';

const GRANITE = 0x6c7177, DARK = 0x545c64, PALE = 0xa3a29e, CONCRETE = 0xbab4a7, RED = 0xb02a1f, YELLOW = 0xb5953f, BLACK = 0x24262b, WHITE = 0xbfbdb6, GLASS = 0x2a2c2a, BROWN = 0x5b4a38;
const CEILING = 8.2, SLANT = 0.75, SKIN = 19.6, THIN = 0.2; // where the upper floors begin, how far back their edge slants, up to where the file draws their walls (two floors, then those of the city
// follow), and how far before the walls of the city: the glass lies in between
const FLOORS = [[10.9, 12.55], [15, 16.65]], ROUND = 0.42; // the bands of windows, and how round their corners are
const TILES = 0.06, WALL = 0.7, FRONT = 0.42, OUT = 0.7; // the tile floor over the ground, the low wall, how far it and the pillars stand out
const POSTS = [0.7, 11.495, 18.08, 31.25], THICK = 0.7; // the pillars at the street: where the west side of each stands
const SIDE = [[5.83, 6.58], [12.42, 13.17]]; // and those at Jalan Hang Kasturi
const BAND = [3.4, 4.7], TOP = 7.8; // a pale band between two rows of glass, and where the upper glass ends
const plaster = (b, color, tint = 0.8, night = 0.24) => b.use(color, KIND.plaster, { night, tint });

export function* far(t) {
  const y = (front) => rise(front, t.ground);
  facing(t, OVER.north, (o) => over(o, 3.9, 3.02), y(OVER.north));
  facing(t, OVER.west, (o) => over(o, 2.5, 2.9, 0.012), y(OVER.west));
  yield;
  facing(t, FRONTS[8], street, y(FRONTS[8]));
  yield;
  facing(t, FRONTS[9], kasturi, y(FRONTS[9]));
  for (const n of [10, 11]) facing(t, FRONTS[n], (o) => grey(o, n), y(FRONTS[n]));
}

export function* near(t) {
  if (t.plain) return;
  facing(t, FRONTS[8], streetNear, rise(FRONTS[8], t.ground));
  yield;
}

// ---------- the upper floors ----------

// An outline with round corners, counter-clockwise.
const rounded = (x0, x1, y0, y1, r, n = 4) => [[x1 - r, y0 + r, -1], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2]].flatMap(([x, y, q]) => Array.from({ length: n + 1 }, (_, i) => { const a = ((q + i / n) * Math.PI) / 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }));

// One side of them, z = 0 is the wall that the city draws from BEND on. left, right: how deep its ends are, plain walls. low: the ceilings of both sides meet at the corner, so one lies a little lower.
function over(o, left, right, low = 0) {
  const { b, plain, wide: w } = o, z = THIN, bands = FLOORS.map(([y0, y1]) => rounded(1.3, w - 1.3, y0, y1, ROUND)), ceiling = CEILING - low, deep = 3.9;
  plaster(b, CONCRETE);
  plate(b, [[0, BEND], [w, BEND], [w, SKIN], [0, SKIN]], plain ? [] : bands, { z, deep: 0.17 });
  for (const [x, far, side] of [[0, left, -1], [w, right, 1]]) {
    const ring = [[ceiling, -far], [ceiling, -SLANT], [BEND, z], [SKIN, z], [SKIN, -far]].map(([y, d]) => [x + side * 0.02, y, d]);
    soft(b, side < 0 ? ring : ring.reverse(), side < 0 ? [0.85, 0.85, 0.95, 1, 1] : [1, 1, 0.95, 0.85, 0.85]);
  }
  soft(b, [[0, ceiling, -SLANT], [w, ceiling, -SLANT], [w, BEND, z], [0, BEND, z]], [0.8, 0.8, 0.95, 0.95]);
  soft(b, [[0, SKIN, z], [w, SKIN, z], [w, SKIN, -0.05], [0, SKIN, -0.05]], [1, 1, 1, 1]);
  b.use(0x3b322d, KIND.plaster, { night: 0.24, tint: 0.3 });
  soft(b, [[0, ceiling, -deep], [w, ceiling, -deep], [w, ceiling, -SLANT], [0, ceiling, -SLANT]], [0.7, 0.7, 1.05, 1.05]);
  b.use(0x86705a, KIND.paint, { night: 0.24 }).box(0, w, ceiling - 0.05, ceiling + 0.02, -SLANT - 0.13, -SLANT + 0.01, 'yzZ');
  // Glass between brown bars, a wide one over every pillar.
  for (const [y0, y1] of FLOORS) {
    b.use(0x2c363e, KIND.room, { night: 0.12, tint: y0 > 13 ? 0 : 0.35 });
    if (plain) strip(b, 1.3, w - 1.3, y0, y1, z + 0.014, 1, 0.85);
    else strip(b, 1.25, w - 1.25, y0 - 0.05, y1 + 0.05, z - 0.165, 1, 0.85);
    b.use(BROWN, KIND.paint, { night: 0.18 });
    const n = Math.round((w - 2.6) / (plain ? 6.6 : 1.32));
    for (let i = 1; i < n; i++) { const x = 1.3 + ((w - 2.6) * i) / n, r = plain || i % 5 === 0 ? 0.12 : 0.025; strip(b, x - r, x + r, y0 - 0.03, y1 + 0.03, plain ? z + 0.026 : z - 0.15, 0.95, 0.8); }
  }
  if (plain) return;
  // Joints of the concrete.
  b.use(0x8f8878, 0, { night: 0.2 });
  for (const y of [BEND + 0.02, 13.75, 17.9]) strip(b, 0, w, y, y + 0.022, z + 0.01);
  for (let x = 6.58; x < w - 3; x += 6.58) for (const [y0, y1] of [[BEND, FLOORS[0][0]], [FLOORS[0][1], FLOORS[1][0]], [FLOORS[1][1], SKIN]]) strip(b, x, x + 0.018, y0 + 0.05, y1, z + 0.01);
}

// ---------- at the street ----------

// A pillar: its granite is darker below, where people clean it.
function pillar(b, x0, x1, back, front, low, sides) {
  const [p, q] = [low + 2.3, 5.1], tone = (y0, y1, l0, l1) => {
    if (sides.includes('Z')) soft(b, [[x0, y0, front], [x1, y0, front], [x1, y1, front], [x0, y1, front]], [l0, l0, l1, l1]);
    if (sides.includes('z')) soft(b, [[x1, y0, back], [x0, y0, back], [x0, y1, back], [x1, y1, back]], [l0, l0, l1, l1].map((l) => l * 0.8));
    if (sides.includes('x')) soft(b, [[x0, y0, back], [x0, y0, front], [x0, y1, front], [x0, y1, back]], [l0, l0, l1, l1].map((l) => l * 0.94));
    if (sides.includes('X')) soft(b, [[x1, y0, front], [x1, y0, back], [x1, y1, back], [x1, y1, front]], [l0, l0, l1, l1].map((l) => l * 0.94));
  };
  plaster(b, DARK, 0.5, 0.34);
  tone(-0.9, p, 0.95, 1.05);
  plaster(b, GRANITE, 0.7, 0.3);
  tone(p, q, 1.02, 1.1);
  tone(q, CEILING, 1.1, 0.8);
}

// The tower's own front: a low wall of pale granite, glass in white frames, a pale band, glass again. n: how many panes.
function glazed(o, x0, x1, n, { low = WALL, front = FRONT, z = 0.02, room = 0 } = {}) {
  const { b, plain } = o, bars = Array.from({ length: n - 1 }, (_, i) => (i + 1) / n);
  plaster(b, PALE, 0.5, 0.34);
  strip(b, x0, x1, -0.9, low, front, 0.85, 1);
  soft(b, [[x0, low, front], [x1, low, front], [x1, low, z - 0.03], [x0, low, z - 0.03]], [1.05, 1.05, 0.9, 0.9]);
  pane(o, { x0, x1, y0: low, y1: BAND[0], z, side: 0.07, frame: WHITE, glass: GLASS, bars: [bars, []], bar: 0.06, room });
  b.use(WHITE, 0, { night: 0.26 }).box(x0, x1, ...BAND, z, z + 0.12, plain ? 'Z' : 'yYZ');
  pane(o, { x0, x1, y0: BAND[1], y1: TOP, z, side: 0.07, frame: WHITE, glass: GLASS, bars: [bars, [0.8]], bar: 0.06 });
  plaster(b, CONCRETE);
  strip(b, x0, x1, TOP, CEILING, z + 0.01, 0.8, 0.6);
}

function street(o) {
  const { b, plain } = o;
  for (const [i, x] of POSTS.entries()) {
    const [x0, x1] = [x - THICK, x], back = -0.42;
    pillar(b, x0, x1, back, OUT, o.low((x0 + x1) / 2, OUT) + TILES, i === 3 ? 'xXzZ' : 'xXZ'); // behind the one at the corner lies the glass of the other side
    for (const [p, r, q, s] of [[x0, OUT, x1, OUT], [x0, back, x0, OUT], [x1, back, x1, OUT]]) o.wall(p, r, q, s, -1, 4);
    if (i % 3) block(o, x0, x1);
  }
  glazed(o, POSTS[0], POSTS[1] - THICK, 5);
  o.wall(POSTS[0], FRONT, POSTS[1] - THICK, FRONT, -1, 4);
  entrance(o, POSTS[1], POSTS[2] - THICK);
  restaurant(o, POSTS[2], POSTS[3] - THICK);
  // Small round lamps in the ceiling.
  b.use(0xfff0d2, 0, { glow: 0.75 });
  for (let i = 0; i < (plain ? 5 : 9); i++) {
    const x = 2 + (i * 27.4) / (plain ? 4 : 8), n = plain ? 5 : 9;
    b.face(Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return [x + Math.cos(a) * 0.1, CEILING - 0.012, 1.75 + Math.sin(a) * 0.1]; }));
  }
}

// How high the yellow posts and the red beams of the restaurant are, and its roof: [how far out, how high] at its edge and at the wall.
const BEAM = [3.22, 3.6], EAVE = [0.62, 3.66], RIDGE = [0.09, 5.2], SLATS = [5.26, TOP], STICKS = [18.49, 20.35, 22.36, 24.33, 26.25, 28.23, 30.18];

function restaurant(o, x0, x1) {
  const { b, plain } = o, z = 0.02;
  plaster(b, PALE, 0.5, 0.36);
  strip(b, x0, x1, -0.9, WALL, FRONT, 0.85, 1);
  o.wall(x0, FRONT, x1, FRONT, -1, 4);
  plaster(b, 0x9b938c, 0.4, 0.36);
  soft(b, [[x0, WALL, FRONT], [x1, WALL, FRONT], [x1, WALL, 0], [x0, WALL, 0]], [1.05, 1.05, 0.85, 0.85]);
  b.use(0xaa7c36, KIND.paint, { night: 0.34 }).box(x0, x1, WALL, WALL + 0.04, z, 0.2, 'YZ');
  // The glass. By night the room is darker below the strip with the name, where the tables stand. On such wide panes more light would outshine the whole street.
  for (const [y0, y1, tint] of [[WALL, 1.6, 0.1], [1.6, BEAM[1], 0.24]]) { b.use(GLASS, KIND.room, { night: 0.12, tint }); strip(b, x0, x1, y0, y1, z, 1, 0.9); }
  // On every pane the same narrow strip with the name.
  for (const [i, x] of STICKS.entries()) if (i) board(o, 'yipin', [[STICKS[i - 1] + 0.05, 1.49, z + 0.012], [x - 0.05, 1.49, z + 0.012], [x - 0.05, 1.71, z + 0.012], [STICKS[i - 1] + 0.05, 1.71, z + 0.012]]);
  for (const x of STICKS) {
    b.use(YELLOW, KIND.paint, { night: 0.34 }).box(x - 0.055, x + 0.055, WALL + 0.04, BEAM[0], z, 0.12, plain ? 'Z' : 'xXZ');
    b.use(RED, 0, { night: 0.36 });
    if (plain) { b.face([[x - 0.6, BEAM[0] + 0.02, 0.13], [x, 2.6, 0.13], [x + 0.6, BEAM[0] + 0.02, 0.13]]); continue; }
    const half = [[0.075, 2.56], [0.1, 2.78], [0.21, 2.98], [0.4, 3.1], [0.62, 3.14], [0.62, 3.23]];
    plate(b, [...half.map(([d, y]) => [x + d, y]), ...half.map(([d, y]) => [x - d, y]).reverse()], [], { z: 0.13 });
    // The lattice at its foot: uprights that get lower outwards, on two long bars.
    for (const k of [-1, 1]) for (const [d0, d1, y0, y1] of [[0.06, 0.15, 0.75, 1.33], [0.17, 0.25, 0.75, 1.04], [0.27, 0.33, 0.75, 0.98], [0.06, 0.56, 0.78, 0.84], [0.06, 0.56, 0.91, 0.97]]) { const [p, q] = [x + k * d0, x + k * d1].sort((a, c) => a - c); b.box(p, q, y0, y1, 0.06, 0.11, y1 - y0 > 0.1 ? 'xXZ' : 'YZ'); }
  }
  // Two red beams, between them the ribbed underside of the eaves; the roof with its black tiles, a red rod before it.
  b.use(RED, 0, { night: 0.36 }).box(x0, x1, ...BEAM, 0.3, 0.42, 'yzZ').box(x0, x1, BEAM[0] + 0.06, BEAM[1], z, 0.07, 'yZ');
  b.use(0x9c7238, KIND.ribs, { night: 0.34 });
  soft(b, [[x0, BEAM[1] - 0.02, 0.07], [x1, BEAM[1] - 0.02, 0.07], [x1, BEAM[1] - 0.02, 0.3], [x0, BEAM[1] - 0.02, 0.3]], [0.8, 0.8, 1, 1]);
  b.use(0x3b2a25, KIND.paint, { night: 0.24 });
  soft(b, [[x0, BEAM[1], 0.42], [x1, BEAM[1], 0.42], [x1, EAVE[1] - 0.04, EAVE[0]], [x0, EAVE[1] - 0.04, EAVE[0]]], [0.7, 0.7, 1, 1]);
  tiles(b, x0, x1, ...EAVE, ...RIDGE, BLACK, 0.2);
  b.use(BLACK, 0, { night: 0.2 });
  strip(b, x0, x1, EAVE[1] - 0.05, EAVE[1], EAVE[0] + 0.005);
  b.use(WHITE, KIND.paint, { night: 0.26 }).box(x0, x1, RIDGE[1] - 0.02, SLATS[0], z, RIDGE[0] + 0.03, 'YZ');
  b.use(RED, 0, { night: 0.36 });
  pipe(b, [[x0, 4.32, 0.47], [x1, 4.32, 0.47]], 0.045, plain ? 4 : 7);
  // Pale slats before dark glass.
  b.use(GLASS, KIND.room, { night: 0.12, tint: 0.3 });
  strip(b, x0, x1, SLATS[0], SLATS[1], z, 1, 0.75);
  b.use(WHITE, KIND.paint, { night: 0.28 });
  const n = plain ? 16 : 38;
  for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n, r = plain ? 0.2 : 0.09; b.box(x - r, x + r, SLATS[0], SLATS[1], z, z + 0.09, plain ? 'Z' : 'xXZ'); }
  plaster(b, CONCRETE);
  strip(b, x0, x1, TOP, CEILING, z + 0.1, 0.8, 0.6);
}

// A block of granite before a pillar: the gate stands on it. The steps lie between two of them.
const BLOCK = 1.5, HEAD = 0.25, STEP = 0.31, HIGH = 0.145;
function block(o, x0, x1) {
  const { b } = o;
  plaster(b, DARK, 0.5, 0.34).box(x0, x1, -0.9, HEAD, OUT, BLOCK, 'xXZ');
  plaster(b, GRANITE, 0.5, 0.36).box(x0 - 0.02, x1 + 0.02, HEAD, HEAD + 0.04, OUT, BLOCK + 0.02, 'xXyYZ');
  for (const [p, r, q, s] of [[x0, BLOCK, x1, BLOCK], [x0, OUT, x0, BLOCK], [x1, OUT, x1, BLOCK]]) o.wall(p, r, q, s, -1, 1.3);
}

// The way into the restaurant: six pale steps, dark glass doors, before them the gate: red posts on white feet with a small black roof. An upright dark red board hangs over it: what stands on it
// cannot be read.
function entrance(o, x0, x1) {
  const { b, plain } = o, foot = o.low((x0 + x1) / 2, BLOCK) + TILES, z = -0.26, floor = foot + 6 * HIGH, head = 3.35; // the wall of the city stands 32 cm behind the front
  for (let i = 0; i < 6; i++) {
    const front = BLOCK - i * STEP, y = foot + (i + 1) * HIGH;
    b.use(0xb5b0a5, KIND.stone, { night: 0.38 });
    strip(b, x0, x1, i ? y - HIGH : -0.9, y, front, 0.78, 0.86);
    soft(b, [[x0, y, front], [x1, y, front], [x1, y, i < 5 ? front - STEP : z], [x0, y, i < 5 ? front - STEP : z]], [1.05, 1.05, 0.95, 0.95]);
  }
  o.wall(x0, BLOCK - STEP, x1, BLOCK - STEP, -1, 4);
  pane(o, { x0, x1, y0: floor, y1: head, z, side: 0.08, frame: 0x54433a, glass: GLASS, bars: [[0.25, 0.5, 0.75], [0.84]], bar: 0.07, room: 0.26 });
  b.use(0x5c2420, 0, { night: 0.28 });
  strip(b, x0, x1, head, BAND[1], z + 0.01, 0.9, 0.8);
  pane(o, { x0, x1, y0: BAND[1], y1: TOP, z, side: 0.07, frame: WHITE, glass: GLASS, bars: [[1 / 3, 2 / 3], [0.8]], bar: 0.06 });
  plaster(b, CONCRETE);
  strip(b, x0, x1, TOP, CEILING, z + 0.01, 0.75, 0.55);
  // The gate.
  const [l, r] = [x0 - THICK / 2, x1 + THICK / 2], d = 0.93, top = 3.2;
  for (const x of [l, r]) {
    b.use(0xbdb9ae, KIND.stone, { night: 0.38 });
    turned(b, x, HEAD + 0.04, d, [[0, 0.19], [0.09, 0.2], [0.14, 0.16], [0.2, 0.13]], plain ? 6 : 12);
    b.use(RED, 0, { night: 0.38 }).tube([x, HEAD + 0.2, d], [x, top, d], 0.105, 0.105, plain ? 6 : 12, false);
    b.box(x - 0.06, x + 0.06, top - 0.02, top + 0.15, OUT, BLOCK + 0.02, 'xXyZ'); // the beam over it, from the pillar out
    if (plain) continue;
    b.beam([x, top - 0.42, d + 0.08], [x, top, d + 0.42], 0.05, 0.09);
    turned(b, x, top - 0.62, BLOCK - 0.06, [[0, 0.008], [0.07, 0.05], [0.2, 0.055], [0.3, 0.035], [0.38, 0.05], [0.6, 0.05]], 8); // a carved end that hangs from it
  }
  b.box(l - 0.35, r + 0.35, top, top + 0.17, d - 0.05, d + 0.05, plain ? 'yZ' : 'xXyzZ').box(l - 0.35, r + 0.35, top - 0.02, top + 0.13, BLOCK - 0.1, BLOCK + 0.02, plain ? 'yZ' : 'xXyzZ');
  const [a, c, e0, y0, e1, y1] = [l - 0.55, r + 0.55, 1.68, 3.4, 0.5, 3.98]; // its roof, from the eaves back to the pillars
  tiles(b, a, c, e0, y0, e1, y1, BLACK, 0.2);
  b.use(BLACK, 0, { night: 0.2 });
  strip(b, a, c, y0 - 0.06, y0, e0 + 0.004);
  b.face([[a, y0 - 0.06, e1], [a, y0 - 0.06, e0], [a, y0, e0], [a, y1, e1]]).face([[c, y0 - 0.06, e0], [c, y0 - 0.06, e1], [c, y1, e1], [c, y0, e0]]);
  if (!plain) moulding(b, [[a, y1 + 0.02], [c, y1 + 0.02]], [[-0.02, e1 - 0.08, 0.8], [-0.02, e1 + 0.09, 0.9], [0.14, e1 + 0.07, 1], [0.14, e1 - 0.08, 1]], true);
  b.use(0x56231d, KIND.paint, { night: 0.26 }).face([[a, y0 - 0.06, e1], [c, y0 - 0.06, e1], [c, y0 - 0.06, e0], [a, y0 - 0.06, e0]]);
  // The upright board.
  const m = (x0 + x1) / 2;
  b.use(0x4d1a1e, 0, { night: 0.32 }).box(m - 0.85, m + 0.85, 5.3, 7.05, 0.42, 0.56, 'xXyYZ');
  b.use(RED, 0, { night: 0.38 });
  for (const [p, q, s, u] of [[m - 1.05, m + 1.05, 5.2, 5.34], [m - 1.05, m + 1.05, 7, 7.14], [m - 0.93, m - 0.8, 5.05, 7.3], [m + 0.8, m + 0.93, 5.05, 7.3]]) b.box(p, q, s, u, 0.4, q - p > 1 ? 0.61 : 0.63, 'xXyYZ');
  b.use(0x3a322d, 0, { night: 0.16 });
  for (const x of [m - 0.6, m + 0.6]) b.beam([x, 7.05, 0.49], [x, CEILING, 0.49], 0.03);
}

function streetNear(o) {
  const { b } = o, [x0, x1] = [POSTS[2], POSTS[3] - THICK];
  // The round ends of the tiles, joints of the granite, the bars of the glass between the posts.
  b.use(0x33363c, 0, { night: 0.2 });
  const disc = (x, y, z, r, n = 7) => b.face(Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }));
  for (let x = x0 + 0.14; x < x1 - 0.05; x += 0.24) disc(x, EAVE[1] - 0.02, EAVE[0] + 0.02, 0.07);
  for (let x = POSTS[1] - 0.8; x < POSTS[2] + 0.2; x += 0.24) disc(x, 3.38, 1.7, 0.07);
  b.use(0x23272b, 0, { night: 0.16 });
  for (const x of POSTS) for (const y of [0.95, 2.15, 3.35, 4.55, 5.75, 6.95]) { strip(b, x - THICK, x, y, y + 0.012, OUT + 0.008); beside(o, [x, OUT], [x, -0.3], ({ b: s, wide }) => strip(s, 0, wide, y, y + 0.012, 0.008)); }
  b.use(0x8a877f, 0, { night: 0.2 });
  for (let x = x0 + 1.5; x < x1; x += 1.56) strip(b, x, x + 0.01, -0.5, WALL, FRONT + 0.008);
  for (let x = POSTS[0] + 1.6; x < POSTS[1] - THICK; x += 1.68) strip(b, x, x + 0.01, -0.5, WALL, FRONT + 0.008);
  // A palm in a white pot on each block.
  for (const [x, turn] of [[POSTS[1] - THICK / 2, 0.4], [POSTS[2] - THICK / 2, 2.1]]) palm(o, x, 1.3, 1.15, turn, 0xbdbab0, HEAD + 0.04);
}

// ---------- at Jalan Hang Kasturi ----------

// Its low wall has a dark slot for air. After the third pillar steps lead up to a door.
function kasturi(o) {
  const { b, plain, wide: w } = o, sill = 0.55, z = -0.22;
  for (const [x0, x1] of SIDE) pillar(b, x0, x1, -0.4, 0.02, o.low(x0, 0.1) + TILES, 'xXZ');
  for (const [x0, x1] of [[0.4, SIDE[0][0]], [SIDE[0][1], SIDE[1][0]]]) {
    glazed(o, x0, x1, 3, { low: sill, front: 0, z });
    if (plain) continue;
    b.use(0x2b2c2e, KIND.louver, { night: 0.18 });
    strip(b, x0 + 0.3, x1 - 0.12, 0.13, 0.37, 0.008, 0.7, 0.45);
    plaster(b, PALE, 0.5, 0.34).box(x0, x1, 0.38, sill + 0.002, 0, 0.05, 'xXyYZ');
  }
  const x0 = SIDE[1][1], foot = o.low(w - 2, 0.9) + TILES, n = 4;
  for (let i = 0; i < n; i++) {
    const front = 0.9 - i * 0.3, y = foot + (i + 1) * 0.15;
    b.use(0xa9a498, KIND.stone, { night: 0.34 });
    strip(b, x0, w, i ? y - 0.15 : -0.9, y, front, 0.78, 0.86);
    soft(b, [[x0, y, front], [w, y, front], [w, y, i < n - 1 ? front - 0.3 : -0.38], [x0, y, i < n - 1 ? front - 0.3 : -0.38]], [1.05, 1.05, 0.95, 0.95]);
    if (i < 3) soft(b, [[x0, -0.9, front - 0.3], [x0, -0.9, front], [x0, y, front], [x0, y, front - 0.3]], [0.7, 0.7, 0.9, 0.9]);
  }
  plaster(b, DARK, 0.5, 0.26);
  strip(b, x0, w, foot, CEILING, -0.37, 0.75, 0.6);
  pane(o, { x0: x0 + 0.9, x1: w - 0.7, y0: foot + n * 0.15, y1: 2.6, z: plain ? -0.356 : -0.34, side: 0.07, frame: 0x6f6c66, glass: GLASS, bars: [[0.5], []], bar: 0.06, room: 0.4 });
  o.wall(0, 0.02, x0, 0.02, -1, 4);
  o.wall(x0, 0.6, w, 0.6, -1, 4);
  o.wall(x0, 0, x0, 0.6, -1, 4);
}

// ---------- behind the south lane ----------

// The grey building: dark blue-grey below, as at its corner in 2025. 10 is its side at the lane, 11 the long wall to the street.
function grey(o, n) {
  const { b, plain, wide: w } = o, top = 5.45, z = 0.03, lane = n === 10;
  plaster(b, 0x565e67, 0.5, 0.22);
  strip(b, 0, w, -0.9, top, z, 0.85, 1);
  b.use(0x474e56, 0, { night: 0.2 }).box(0, w, top - 0.02, top + 0.1, 0, 0.1, plain ? 'YZ' : 'xXyYZ');
  if (lane) {
    b.use(0xc2c0b8, KIND.louver, { night: 0.26 }).box(0.5, 1.6, 0.87, 2.15, 0, 0.07, 'xXyYZ');
    plaster(b, 0xb0aea6, 0.7, 0.22);
    strip(b, 0, w, top + 0.1, 10.2, z, 0.95, 1);
    pane(o, { x0: 0.7, x1: 1.9, y0: 5.75, y1: 7.2, z: z + 0.05, side: 0.07, frame: WHITE, glass: GLASS, bars: [[0.5], []] });
  } else {
    plaster(b, 0x4e565f, 0.5, 0.2);
    const k = 8;
    for (let i = 0; i <= k; i++) { const x = ((w - 0.4) * i) / k; b.box(x, x + 0.4, -0.9, top - 0.02, z, 0.09, plain ? 'Z' : 'xXZ'); }
  }
}

// ---------- the board ----------

export const boards = {
  // On the glass of the restaurant: a narrow dark green strip.
  yipin: {
    w: 420, h: 52,
    paint(g, w, h) {
      const green = g.createLinearGradient(0, 0, w, 0);
      [[0, '#2e4243'], [0.5, '#35504f'], [1, '#27393c']].forEach(([p, c]) => green.addColorStop(p, c));
      g.fillStyle = green; g.fillRect(0, 0, w, h);
      g.fillStyle = '#a9c4b4'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = '400 24px Arial, sans-serif'; g.fillText('Welcome', 34, 28);
      g.font = '700 15px Arial, sans-serif'; g.fillText('YIPINLAO HOTPOT', 232, 16, 150);
      g.font = `700 15px ${HAN}`; g.fillText('伊品捞火锅', 268, 36, 100);
      g.fillStyle = '#7e8f86'; g.fillRect(0, h - 2, w, 1);
    },
  },
};
