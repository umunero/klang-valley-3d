// House 10 of Jalan Panggong, at the corner of the lane to Kwai Chai Hong: cream, with green ledges, a gable to the street, and a stair tower on the side of the lane.

import { KIND } from '../../world/build.js';
import { arc, beside, ledge, moulding, opening, pane, plate, reveal, soft, strip } from '../kit/shapes.js';
import { aircon, awning, pipe, wire } from '../kit/things.js';
import { BACK } from './plan.js';

const CREAM = 0xf0eadc, LANE = 0xefe3d3, GREEN = 0x86bda2, DARK = 0x24302f, EAVE = 14.1, RIDGE = [8.55, 18.55];
const LONG = 13.1; // so deep is what this file builds: the first two of the seven houses along the lane
const SKEW = 0.021, OUT = 0.2; // so much the lane goes to the south with every metre from the street, and so far before the wall of the city this one stands
const SOUTH = 0.124; // the other side goes to the south as well
const TOWER = { x: 6.4, front: 2.7, back: 8.2, top: 19.2 };
const GROUPS = [4, 11.3].flatMap((x) => [x, x + 1.75, x + 3.5]); // the left edges of the windows, 1.05 m wide

// The side to the lane as one sees it from there: x runs from the back to the street. at(from, to): metres from the street.
const lane = (o, make) => beside(o, [LONG * SKEW - OUT, -LONG], [-OUT, 0], (s) => make(s, (from, to) => [s.wide - to, s.wide - from]));

export function far(o) {
  const { b, wide: w, plain } = o, n = plain ? 5 : 12;
  const oval = Array.from({ length: plain ? 8 : 18 }, (_, i, a = (i / (plain ? 8 : 18)) * Math.PI * 2) => [1.95 + Math.cos(a) * 0.42, 5.75 + Math.sin(a) * 0.72]);
  const heads = GROUPS.map((x) => opening(x, x + 1.05, 4.35, 7.4, 0.525, n)), upper = GROUPS.map((x) => opening(x, x + 1.05, 10.05, 12.2)), half = opening(7.85, 9.25, 14.3, 15.5, 0.7, n);
  // The front with its gable.
  b.use(CREAM, KIND.plaster, { night: 0.18, tint: 0.3 });
  plate(b, [[-0.2, 3.55], [w + 0.05, 3.55], [w + 0.05, EAVE], RIDGE, [-0.2, EAVE - 0.1]], [...heads, ...upper, oval, half], { deep: 0.16 });
  // Its windows: dark panes, pale bars, green heads over those of the first floor, green hoods and blocks at those of the second.
  for (const [i, x] of GROUPS.entries()) {
    b.use(DARK, KIND.room, { night: 0.15, tint: i === 2 || i === 3 ? 0.6 : 0 });
    strip(b, x, x + 1.05, 4.35, 6.85, -0.14, 1, 0.85);
    b.use(DARK, KIND.room, { night: 0.15, tint: i === 5 ? 0.6 : 0 });
    strip(b, x, x + 1.05, 10.05, 12.2, -0.14, 1, 0.8);
  }
  b.use(DARK, KIND.paint, { night: 0.21 });
  plate(b, oval, [], { z: -0.1 });
  plate(b, half, [], { z: -0.14 });
  b.use(0xa9bdb4, 0, { night: 0.15 });
  for (const x of GROUPS) for (const [y0, y1] of [[4.35, 6.85], [10.05, 12.2]]) strip(b, x + 0.5, x + 0.55, y0, y1, -0.12);
  strip(b, 8.52, 8.58, 14.3, 15.5, -0.12);
  b.use(GREEN, 0, { night: 0.21 });
  for (const x of GROUPS) {
    plate(b, opening(x, x + 1.05, 6.8, 7.4, 0.525, n), [], { z: -0.08 });
    b.box(x - 0.15, x + 1.2, 12.2, 12.62, 0, 0.34, 'xXyYZ');
    b.box(x - 0.05, x + 1.1, 9.12, 9.6, 0, 0.2, 'xXyYZ');
  }
  // The pillars, and the ledges that step round them.
  const posts = [[3.1, 3.5], [8.35, 8.8], [13.6, 14.0]], step = (k) => posts.flatMap(([p, q]) => [[p, 0], [p, k], [q, k], [q, 0]]);
  b.use(CREAM, KIND.plaster, { night: 0.24, tint: 0.4 });
  b.box(-0.25, 0.85, -0.5, 9.7, -0.95, 0.1, 'xXzZ').box(w - 0.95, w + 0.08, -0.5, 9.7, -0.95, 0.1, 'xXzZ');
  if (!plain) for (const [p, q] of posts) b.box(p, q, 3.9, 8.6, 0, 0.07, 'xXZ');
  const line = plain ? [[-0.25, -0.95], [-0.25, 0.05], [w + 0.08, 0.05], [w + 0.08, -0.95]] : [[-0.25, -0.95], [-0.25, 0.1], [0.85, 0.1], [0.85, 0], ...step(0.07), [w - 0.95, 0], [w - 0.95, 0.1], [w + 0.08, 0.1], [w + 0.08, -0.95]];
  const big = (y, k = 1) => (plain ? [[0, y, 0.6], [0.24 * k, y + 0.3 * k], [0.24 * k, y + 0.46 * k], [0, y + 0.48 * k]]
    : [[0, y, 0.6], [0.05, y + 0.005, 0.7], [0.05, y + 0.1 * k, 0.95], [0.11 * k, y + 0.14 * k, 0.72], [0.13 * k, y + 0.24 * k, 0.95], [0.22 * k, y + 0.3 * k, 0.72], [0.26 * k, y + 0.45 * k, 1.04], [0, y + 0.5 * k, 1]]);
  b.use(GREEN, 0, { night: 0.21 });
  ledge(b, line, big(8.5), true);
  ledge(b, line, big(7.75, 0.55), true);
  ledge(b, line, big(3.65, 0.9), true);
  for (const corner of [[[-0.25, -0.95], [-0.25, 0.1], [0.85, 0.1], [0.85, 0]], [[w - 0.95, 0], [w - 0.95, 0.1], [w + 0.08, 0.1], [w + 0.08, -0.95]]]) {
    ledge(b, corner, big(9.65, 0.75), true);
    if (!plain) for (const y of [2.95, 3.3]) ledge(b, corner, big(y, 0.32), true);
  }
  // White edges along the gable, with a green line on top.
  const edge = [[-0.24, EAVE - 0.08], RIDGE, [w + 0.12, EAVE - 0.02]];
  b.use(0xf6f4ee, 0, { night: 0.12 });
  moulding(b, edge, [[-0.2, 0, 0.7], [-0.2, 0.1, 0.9], [0.1, 0.12, 1]]);
  b.use(GREEN, 0, { night: 0.12 });
  moulding(b, edge, [[0.1, 0.12, 0.6], [0.1, 0.16], [0.17, 0.16], [0.17, -0.35]]);
  roofs(o);
  arcade(o);
  side(o);
  tower(o);
}

// The two slopes of the roof, seen from the lane and from the south, and the plain gable at its back.
function roofs(o) {
  const { b, wide: w } = o, [x, y] = RIDGE, z = -LONG, low = EAVE - 0.14, l = [-OUT - 0.3, -0.02], end = LONG * SKEW, south = LONG * SOUTH, back = x + (end + south) / 2;
  const slope = (points) => { const up = Math.hypot(points[2][0] - points[1][0], points[2][1] - points[1][1]); b.face(points, null, [[0, 0], [LONG, 0], [LONG, up], [0, up]]); };
  b.use(0x4f3630, KIND.clay, { night: 0.1 });
  // The slope to the lane in three pieces, for the stair tower stands in it. d0, d1: metres from the street, from: how far up the slope a piece begins, 0 to 1.
  const at = (d, k) => { const p = l[0] + d * SKEW, q = x + ((back - x) * d) / LONG; return [p + (q - p) * k, low + (y - 0.05 - low) * k, -d]; }, up = Math.hypot(x - l[0], y - low);
  for (const [d0, d1, from] of [[0.02, TOWER.front + 0.02, 0], [TOWER.front, TOWER.back, 0.74], [TOWER.back - 0.02, LONG, 0]]) b.face([at(d1, from), at(d0, from), at(d0, 1), at(d1, 1)], null, [[LONG - d1, from * up], [LONG - d0, from * up], [LONG - d0, up], [LONG - d1, up]]);
  slope([[w + 0.35, low, l[1]], [w + 0.35 + south, low, z], [back, y - 0.05, z], [x, y - 0.05, l[1]]]);
  b.use(LANE, KIND.plaster, { night: 0.1, tint: 0.4 }).face([[w + south, 11, z], [end, 11, z], [end, low, z], [back, y - 0.05, z], [w + south, low, z]]);
  beside(o, [w + 0.05, 0], [w + 0.05 + south, z], (s) => {
    b.use(LANE, KIND.plaster, { night: 0.15, tint: 0.4 });
    strip(b, 0, s.wide, -0.6, low + 0.1, 0, 0.85, 1);
    b.use(0xf3ede1, 0, { night: 0.18 }).box(0.03, s.wide, EAVE - 0.33, EAVE - 0.13, 0, 0.32, 'xXyZ'); // the pale slab below the tiles, as at the lane
  });
}

// The ground floor: square columns, a covered walkway behind them, four shops with round heads, a green awning.
function arcade(o) {
  const { b, wide: w, plain } = o, deep = -BACK.gable + 0.2, n = plain ? 4 : 10;
  const doors = [1.35, 5.3, 9.4, 13.5].map((x) => opening(x, x + 2.4, -0.5, 2.7, 0.9, n));
  b.use(0xddd4c0, KIND.plaster, { night: 0.27, tint: 0.5 });
  plate(b, opening(0, w, -0.5, 3.6), doors, { z: deep, deep: 0.18, light: 0.8 });
  b.use(0x2b2621, 0, { night: 0.3, lit: 0.04 });
  strip(b, 1.2, w - 1, -0.5, 2.8, deep - 0.18, 1, 0.6);
  b.use(0xddd4c0, KIND.plaster, { night: 0.27, tint: 0.5 });
  soft(b, [[w, -0.5, deep], [w, -0.5, -0.9], [w, 3.6, -0.9], [w, 3.6, deep]], [0.7, 0.85, 0.6, 0.45]); // the south end of the walkway
  o.wall(w, deep, w, -0.9, -1, 4);
  b.use(0xcfc6b3, 0, { night: 0.24 });
  soft(b, [[0, 3.55, deep], [w, 3.55, deep], [w, 3.55, 0], [0, 3.55, 0]], [0.4, 0.4, 0.75, 0.75]);
  b.use(CREAM, KIND.plaster, { night: 0.27, tint: 0.7 });
  for (const x of [4.1, 8.2, 12.3]) {
    b.box(x, x + 0.75, -0.5, 3.6, -0.6, 0, 'xXzZ');
    if (!plain) ledge(b, [[x, -0.6], [x, 0], [x + 0.75, 0], [x + 0.75, -0.6]], [[0, 2.95, 0.7], [0.07, 3.0, 0.9], [0.07, 3.12, 1], [0, 3.15]]);
    o.wall(x, 0, x + 0.75, 0, -1, 4);
    o.wall(x, -0.6, x + 0.75, -0.6, -1, 4);
  }
  for (const [x0, x1] of [[-0.25, 0.85], [w - 0.95, w]]) o.wall(x0, 0.1, x1, 0.1, -1, 4);
  o.wall(0, deep, w, deep, -1, 4);
  awning(b, 1.0, w - 0.1, 2.72, 3.72, 1.25, 0x2c5a46, { plain, stripe: 0x2f6049, hem: 0.12, every: 0.9 });
}

// The side to the lane: a low part with small windows, the wall of the stair tower, and what is behind them.
const VENTS = [11.25, 8.35, 5.3], BLOCKS = [[12.6, 14.1], [10.25, 11.65], [7.5, 8.9]];
function side(o) {
  const { b, plain } = o, { front, back, top } = TOWER;
  lane(o, (s, at) => {
    const vents = VENTS.flatMap((y) => [[0.45, 1.15], [1.85, 2.55]].map(([p, q]) => opening(...at(p, q), y, y + 0.6))), gate = opening(...at(0.62, 1.98), -0.5, 2.62, 0.68, plain ? 5 : 12);
    b.use(LANE, KIND.plaster, { night: 0.21, tint: 0.35 });
    plate(b, opening(...at(0, front), -0.5, EAVE - 0.2), [gate, ...vents], { deep: 0.13 });
    reveal(b, gate, -0.13, -0.42, 0.62, 0.4); // the wall of the walkway behind it stands 0.4 m farther in
    strip(b, ...at(back, LONG), -0.8, EAVE - 0.1, 0, 0.85, 1);
    b.use(CREAM, KIND.plaster, { night: 0.21, tint: 0.35 });
    plate(b, opening(...at(front, back), -0.6, top), [...BLOCKS.map(([p, q]) => opening(...at(3.3, 4.4), p, q)), opening(...at(3.2, 4.0), 4.5, 5.95)], { deep: 0.12 });
    // Windows of glass blocks, a pair of black shutters.
    for (const [p, q] of BLOCKS) {
      const [x0, x1] = at(3.3, 4.4);
      b.use(0x93a9b6, KIND.room, { night: 0.15, tint: p > 8 && p < 12 ? 0.5 : 0 });
      strip(b, x0, x1, p, q, -0.1);
      if (plain) continue;
      b.use(0xdfe6e8, 0, { night: 0.24 });
      for (let i = 1; i < 5; i++) strip(b, x0 + ((x1 - x0) * i) / 5 - 0.009, x0 + ((x1 - x0) * i) / 5 + 0.009, p, q, -0.095);
      for (let i = 1; i < 7; i++) strip(b, x0, x1, p + ((q - p) * i) / 7 - 0.009, p + ((q - p) * i) / 7 + 0.009, -0.094);
    }
    b.use(0x2a2b2c, KIND.louver, { night: 0.12 });
    strip(b, ...at(3.2, 4.0), 4.5, 5.95, -0.06);
    // The small windows, black inside, a thin ledge over each pair.
    b.use(0x14181a, KIND.paint, { night: 0.15 });
    for (const y of VENTS) for (const [p, q] of [[0.45, 1.15], [1.85, 2.55]]) strip(b, ...at(p, q), y, y + 0.6, -0.12);
    b.use(0xf3ede1, 0, { night: 0.18 });
    for (const y of VENTS) b.box(...at(0.3, 2.68), y + 0.62, y + 0.68, 0, 0.14, 'xXyYZ');
    // The pale slab below the tiles.
    for (const [d0, d1] of [[-0.12, front], [back, LONG]]) b.box(...at(d0, d1), EAVE - 0.33, EAVE - 0.13, 0, 0.36, 'xXyZ');
    for (const [x, y] of [[0.3, 5.0], [0.3, 4.32]]) aircon(s, at(x, x + 0.82)[0], y - 0.55, { z: 0.05, w: 0.82 });
    // The way into the walkway of the house: from inside one sees the same wall.
    s.wall(...at(1.98, LONG).flatMap((x) => [x, 0]), -1, 4);
  });
  beside(o, [0.2, 0], [0.2, -BACK.gable - 0.1], (s) => { b.use(0xddd4c0, KIND.plaster, { night: 0.27, tint: 0.5 }); plate(b, opening(0, s.wide, -0.5, 3.6), [opening(0.62, 1.98, -0.5, 2.62, 0.68, plain ? 5 : 12)], { light: 0.8 }); });
}

// The stair tower over the roof: three more sides, two green ledges round its top.
function tower(o) {
  const { b, plain } = o, { x, front, back, top } = TOWER, d = (m) => m * SKEW - OUT;
  b.use(CREAM, KIND.plaster, { night: 0.15, tint: 0.35 });
  plate(b, opening(d(front), x, EAVE - 0.6, top), [opening(4.2, 5.6, 16.75, 18.1)], { z: -front, deep: 0.12 });
  b.box(d(front), x, EAVE - 2.4, top, -back, -front, 'Xz');
  b.use(0x45525a, KIND.paint, { night: 0.24 });
  strip(b, 4.2, 5.6, 16.75, 18.1, -front - 0.1);
  if (!plain) {
    b.use(0xdfe6e8, 0, { night: 0.18 });
    for (const p of [4.66, 5.13]) strip(b, p - 0.02, p + 0.02, 16.75, 18.1, -front - 0.09);
    for (const p of [17.2, 17.65]) strip(b, 4.2, 5.6, p - 0.02, p + 0.02, -front - 0.089);
  }
  const ring = [[d(5), -5], [d(front), -front], [x, -front], [x, -back], [d(back), -back], [d(5), -5]];
  b.use(GREEN, 0, { night: 0.15 });
  ledge(b, ring, [[0, 18.55, 0.6], [0.06, 18.58, 0.75], [0.12, 18.72, 0.95], [0.13, 18.8, 1.02], [0, 18.82]]);
  ledge(b, ring, [[0, 19.1, 0.6], [0.08, 19.13, 0.72], [0.1, 19.25, 0.92], [0.22, 19.34, 0.75], [0.25, 19.52, 1.03], [-0.2, 19.54, 1], [-0.2, 19.3, 0.7]]);
  b.use(0x9b968c, KIND.concrete, { night: 0.05 }).face([[0.1, 19.3, -front - 0.1], [x - 0.1, 19.3, -front - 0.1], [x - 0.1, 19.3, -back + 0.1], [0.2, 19.3, -back + 0.1]]);
}

export function near(o) {
  const { b, wide: w, plain } = o;
  if (plain) return;
  // Bars of the windows on the front, rays in the green heads, legs of the hoods.
  b.use(0xa9bdb4, 0, { night: 0.15 });
  for (const x of GROUPS) {
    for (const y of [4.85, 5.35, 5.85, 6.35, 10.5, 10.95, 11.4, 11.85]) strip(b, x, x + 1.05, y - 0.015, y + 0.015, -0.118);
    for (const [y0, y1] of [[4.35, 6.85], [10.05, 12.2]]) for (const s of [0.25, 0.8]) strip(b, x + s - 0.012, x + s + 0.012, y0, y1, -0.119);
  }
  b.use(0x5f9a80, 0, { night: 0.18 });
  for (const x of GROUPS) {
    for (let i = 1; i < 6; i++) { const a = (Math.PI * i) / 6, c = Math.cos(a), t = Math.sin(a), m = x + 0.525; soft(b, [[m - 0.015, 6.86, -0.07], [m + 0.015, 6.86, -0.07], [m + c * 0.5 + 0.015, 6.86 + t * 0.5, -0.07], [m + c * 0.5 - 0.015, 6.86 + t * 0.5, -0.07]], [1, 1, 1, 1]); }
    moulding(b, arc(x, x + 1.05, 6.875, 0.525, 10), [[0, 0, 0.7], [0, 0.03], [0.09, 0.03, 1.05], [0.09, 0, 0.8]]);
  }
  b.use(GREEN, 0, { night: 0.21 });
  for (const x of GROUPS) for (const s of [-0.15, 1.12]) b.box(x + s, x + s + 0.08, 11.85, 12.2, 0, 0.3, 'xXyZ');
  // The oval window stands ajar.
  b.use(0x1f2628, 0, { night: 0.12 });
  pane(o, { x0: 1.62, x1: 2.28, y0: 5.3, y1: 6.2, z: 0.05, side: 0.05, frame: 0x1f2628, glass: 0x3c5566, deep: 0.02 });
  lane(o, (s, at) => {
    const x = (d) => s.wide - d;
    // Panes that stand open, black frames.
    for (const y of VENTS) {
      for (const [p, q] of [[0.45, 1.15], [1.85, 2.55]]) {
        const [x0, x1] = at(p, q);
        b.use(0x101314, 0, { night: 0.12 });
        for (const [a, c, e, f] of [[x0, x0 + 0.05, y, y + 0.6], [x1 - 0.05, x1, y, y + 0.6], [x0, x1, y, y + 0.05]]) strip(b, a, c, e, f, -0.02);
        const out = 0.26 + ((y * 7 + p * 3) % 1) * 0.12;
        b.use(0x2c373c, 0, { night: 0.12 }).face([[x0 + 0.03, y + 0.22, out], [x1 - 0.03, y + 0.22, out], [x1 - 0.03, y + 0.59, 0], [x0 + 0.03, y + 0.59, 0]]);
        b.use(0x1b2124, 0, { night: 0.12 }).face([[x1 - 0.03, y + 0.215, out], [x0 + 0.03, y + 0.215, out], [x0 + 0.03, y + 0.585, 0], [x1 - 0.03, y + 0.585, 0]]);
      }
    }
    // The leaves of the black shutters.
    b.use(0x232425, KIND.louver, { night: 0.12 });
    const [l, r] = at(3.2, 4.0);
    for (const [p, q, k] of [[l, l - 0.14, 1], [r, r + 0.14, -1]]) {
      const face = [[p, 4.5, 0], [q, 4.5, 0.36], [q, 5.95, 0.36], [p, 5.95, 0]];
      b.face(k > 0 ? face : [...face].reverse());
      b.face(k > 0 ? [...face].reverse() : face);
    }
    // The white pipe from the roof, with its bend, and a black cable beside it.
    b.use(0xe9e5dc, 0, { night: 0.21 });
    pipe(b, [[x(2.95), 13.7, 0.12], [x(2.95), 5.15, 0.12], [x(2.8), 4.98, 0.12], [x(1.95), 4.92, 0.12], [x(1.78), 4.72, 0.12], [x(1.78), 2.75, 0.12], [x(2.25), 2.45, 0.12], [x(2.25), 0.1, 0.12]], 0.075, 9);
    pipe(b, [[x(2.95), 12.1, 0.12], [x(2.6), 12.35, 0.12], [x(2.25), 12.95, 0.03]], 0.06, 7);
    b.use(0x1a1b1c, 0, { night: 0.1 });
    pipe(b, [[x(2.2), 12.75, 0.03], [x(2.5), 12.4, 0.06], [x(2.72), 11.6, 0.05], [x(2.62), 9.6, 0.05], [x(2.7), 6.4, 0.05], [x(2.55), 4.4, 0.05], [x(2.85), 3.0, 0.05]], 0.022, 5);
    // Steel brackets, some of them empty.
    b.use(0x211d1d, 0, { night: 0.12 });
    const bracket = (from, to, y, out, high) => {
      const [p, q] = at(from, to);
      for (const z of [0.03, out]) b.box(p, q, y - 0.02, y + 0.02, z - 0.02, z + 0.02);
      for (const c of [p, q]) {
        b.box(c - 0.02, c + 0.02, y - 0.02, y + 0.02, 0, out);
        b.box(c - 0.018, c + 0.018, y, y + high, 0.0, 0.035, 'xXYZ');
        b.beam([c, y + high, 0.02], [c, y, out], 0.03);
      }
    };
    bracket(0.35, 1.6, 6.35, 0.5, 0.75);
    bracket(1.7, 2.5, 6.75, 0.4, 0.3);
    bracket(0.6, 3.9, 3.55, 0.45, 0.75);
    bracket(1.1, 1.9, 3.0, 0.4, 0.35);
    for (const y of [5.0, 4.32]) aircon(s, at(0.3, 1.12)[0], y - 0.55, { z: 0.05, w: 0.82, near: true });
    b.use(0xc9c6bd, 0, { night: 0.18 });
    pipe(b, [[x(0.28), 4.75, 0.2], [x(0.05), 4.6, 0.25], [x(-0.12), 4.1, 0.2]], 0.03, 5);
  });
  // The pipe on the tower, a cable over the lane to house 9.
  b.use(0xe9e5dc, 0, { night: 0.12 });
  pipe(b, [[0.45, 18.4, -TOWER.front + 0.08], [0.45, 14.4, -TOWER.front + 0.08], [1.0, 14.35, -TOWER.front + 0.1]], 0.05, 6);
  b.use(0x232323, 0, { night: 0.1 });
  wire(b, [-6.6, 4.5, 0.1], [0.4, 7.7, 0.15], 0.35, 0.011);
  wire(b, [-6.7, 8.3, 0.1], [w * 0.4, 8.9, 0.3], 0.5, 0.011, 8);
}
