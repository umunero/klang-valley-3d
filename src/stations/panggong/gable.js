// House 10 of Jalan Panggong, at the corner of the lane to Kwai Chai Hong: cream, with green ledges, a gable to the street, and a stair tower on the side of the lane.

import { KIND } from '../../world/build.js';
import { arc, beside, ledge, moulding, opening, pane, plate, reveal, soft, strip } from '../kit/shapes.js';
import { HAN, SERIF, across, aircon, grille, pipe, wire, words } from '../kit/things.js';
import { BACK } from './plan.js';

const CREAM = 0xf0eadc, LANE = 0xede0cc, GREEN = 0x86b19d, DARK = 0x24302f, FRAME = 0x3a3e3e, SLAB = 0xf7f2e4, EAVE = 13.6, RIDGE = [8, 17.4];
const LONG = 13.1; // so deep is what this file builds: the first two of the seven houses along the lane
const SKEW = 0.021, OUT = 0.2; // so much the lane goes to the south with every metre from the street, and so far before the wall of the city this one stands
const SOUTH = 0.124; // the other side goes to the south as well
const TOWER = { x: 5.7, front: 2.74, back: 7.8, top: 18.15 };
const GROUPS = [4, 10.42].flatMap((x) => [x, x + 1.72, x + 3.44]), WIDE = 1.42; // the windows of the two upper floors: their left edges and how wide they are
const PIER = [-0.22, 0.2], POSTS = [[2.75, 3.15], [9.42, 9.82], [15.6, 16]]; // the corner and the flat pillars, metres along the front
const LOW = [3.92, 6.95], UPPER = [9.35, 11.02], HALF = [6.76, 9.44, 13.3, 14.54]; // from where to where the windows go up; the half-round one in the gable
const GATE = [0.5, 1.42, 2.5], IN = 0.37; // the way from the lane into the walkway: from, to (metres behind the front) and how high; how thick the wall is there

// The side to the lane as one sees it from there: x runs from the back to the street. at(from, to): metres from the street.
const lane = (o, make) => beside(o, [LONG * SKEW - OUT, -LONG], [-OUT, 0], (s) => make(s, (from, to) => [s.wide - to, s.wide - from]));
const gate = (at, plain) => opening(...at(GATE[0], GATE[1]), -0.5, GATE[2], 0.46, plain ? 5 : 12);

export function far(o) {
  const { b, wide: w, plain } = o, n = plain ? 5 : 12, round = plain ? 8 : 18;
  const oval = Array.from({ length: round }, (_, i, a = (i / round) * Math.PI * 2) => [1.6 + Math.cos(a) * 0.38, 5.5 + Math.sin(a) * 0.52]);
  const heads = GROUPS.map((x) => opening(x, x + WIDE, ...LOW, WIDE / 2, n)), upper = GROUPS.map((x) => opening(x, x + WIDE, ...UPPER)), half = opening(...HALF, 1.24, n);
  // The front with its gable.
  b.use(CREAM, KIND.plaster, { night: 0.18, tint: 0.3 });
  plate(b, [[-0.2, 3.2], [w + 0.05, 3.2], [w + 0.05, EAVE], RIDGE, [-0.2, EAVE]], [...heads, ...upper, oval, half], { deep: 0.13 });
  // Its windows: dark panes in dark frames, green heads over those of the first floor, green hoods over those of the second and green blocks below them.
  const spring = LOW[1] - WIDE / 2;
  for (const [i, x] of GROUPS.entries()) {
    b.use(DARK, KIND.room, { night: 0.15, tint: i === 2 || i === 3 ? 0.6 : 0 });
    strip(b, x, x + WIDE, LOW[0], spring, -0.12, 1, 0.85);
    b.use(DARK, KIND.room, { night: 0.15, tint: i === 5 ? 0.6 : 0 });
    strip(b, x, x + WIDE, ...UPPER, -0.12, 1, 0.8);
  }
  b.use(DARK, KIND.paint, { night: 0.21 });
  plate(b, oval, [], { z: -0.1 });
  plate(b, half, [], { z: -0.12 });
  b.use(FRAME, 0, { night: 0.12 });
  for (const x of GROUPS) for (const [y0, y1] of [[LOW[0], spring], UPPER]) strip(b, x + WIDE / 2 - 0.05, x + WIDE / 2 + 0.05, y0, y1, -0.1);
  strip(b, 8.06, 8.14, HALF[2], HALF[3], -0.1);
  b.use(GREEN, 0, { night: 0.21 });
  for (const x of GROUPS) {
    plate(b, opening(x, x + WIDE, spring - 0.16, LOW[1], WIDE / 2, n), [], { z: -0.07 });
    b.box(x - 0.1, x + WIDE + 0.1, UPPER[1] - 0.06, UPPER[1] + 0.3, 0, 0.2, 'xXyYZ');
    b.box(x + 0.12, x + WIDE - 0.12, 8.22, 8.66, 0, 0.2, 'xXyYZ');
  }
  // The pillars, and the ledges that step round them.
  const step = (k) => POSTS.flatMap(([p, q]) => [[p, 0], [p, k], [q, k], [q, 0]]), last = w - 0.32;
  b.use(CREAM, KIND.plaster, { night: 0.24, tint: 0.4 });
  b.box(...PIER, -0.5, 8.95, -0.39, 0.1, 'xXzZ').box(last, w + 0.08, -0.5, 8.95, -0.39, 0.1, 'xXzZ');
  if (!plain) for (const [p, q] of POSTS) b.box(p, q, 3.4, 7.7, 0, 0.07, 'xXZ');
  const line = plain ? [[PIER[0], -0.39], [PIER[0], 0.05], [w + 0.08, 0.05], [w + 0.08, -0.39]] : [[PIER[0], -0.39], [PIER[0], 0.1], [PIER[1], 0.1], [PIER[1], 0], ...step(0.07), [last, 0], [last, 0.1], [w + 0.08, 0.1], [w + 0.08, -0.39]];
  // A ledge from the height y, `high` metres and as far out as `out`.
  const big = (y, high, out) => (plain ? [[0, 0, 0.6], [0.92, 0.6], [0.92, 0.95], [0, 1]] : [[0, 0, 0.6], [0.2, 0.01, 0.7], [0.2, 0.2, 0.95], [0.42, 0.28, 0.72], [0.5, 0.48, 0.95], [0.85, 0.6, 0.72], [1, 0.9, 1.04], [0, 1, 1]]).map(([d, h, ...light]) => [d * out, y + h * high, ...light]);
  b.use(GREEN, 0, { night: 0.21 });
  ledge(b, line, big(7.65, 0.48, 0.28), true);
  ledge(b, line, big(7.08, 0.25, 0.15), true);
  ledge(b, line, big(3.24, 0.32, 0.24), true);
  for (const corner of [[[PIER[0], -0.39], [PIER[0], 0.1], [PIER[1], 0.1], [PIER[1], 0]], [[last, 0], [last, 0.1], [w + 0.08, 0.1], [w + 0.08, -0.39]]]) {
    ledge(b, corner, big(8.84, 0.27, 0.23), true);
    if (!plain) for (const [y, high] of [[3.84, 0.15], [2.84, 0.15], [2.6, 0.12]]) ledge(b, corner, big(y, high, 0.11), true);
  }
  if (!plain) for (const [p, q] of POSTS) ledge(b, [[p, 0], [p, 0.07], [q, 0.07], [q, 0]], big(3.9, 0.16, 0.09)); // the feet of the flat pillars
  // The wall of the gable ends in a thin green line and goes up a little over the tiles, with a pale top. A short piece of green ledge at the corner.
  const edge = [[-0.2, EAVE], RIDGE, [w + 0.08, EAVE]];
  b.use(GREEN, 0, { night: 0.12 });
  moulding(b, edge, [[-0.06, 0, 0.6], [-0.06, 0.05, 0.9], [0.03, 0.05, 1], [0.03, -0.02, 1]], true);
  if (!plain) ledge(b, [[-0.2, 0], [0.62, 0]], big(13.1, 0.24, 0.15), true);
  b.use(0xe9e5d8, 0, { night: 0.12 });
  moulding(b, edge, [[0.03, -0.02, 1], [0.03, -0.18, 1], [-0.3, -0.18, 0.7]]);
  roofs(o);
  arcade(o);
  side(o);
  tower(o);
}

// The two slopes of the roof, seen from the lane and from the south, and the plain gable at its back.
function roofs(o) {
  const { b, wide: w } = o, [x, y] = RIDGE, z = -LONG, low = EAVE - 0.26, l = [-OUT - 0.3, -0.02], end = LONG * SKEW, south = LONG * SOUTH, back = x + (end + south) / 2;
  const slope = (points) => { const up = Math.hypot(points[2][0] - points[1][0], points[2][1] - points[1][1]); b.face(points, null, [[0, 0], [LONG, 0], [LONG, up], [0, up]]); };
  b.use(0x53403a, KIND.clay, { night: 0.1 });
  // The slope to the lane in three pieces, for the stair tower stands in it. d0, d1: metres from the street, from: how far up the slope a piece begins, 0 to 1.
  const at = (d, k) => { const p = l[0] + d * SKEW, q = x + ((back - x) * d) / LONG; return [p + (q - p) * k, low + (y - 0.22 - low) * k, -d]; }, up = Math.hypot(x - l[0], y - low);
  for (const [d0, d1, from] of [[0.02, TOWER.front + 0.02, 0], [TOWER.front, TOWER.back, (TOWER.x - l[0] - 0.2) / (x - l[0])], [TOWER.back - 0.02, LONG, 0]]) b.face([at(d1, from), at(d0, from), at(d0, 1), at(d1, 1)], null, [[LONG - d1, from * up], [LONG - d0, from * up], [LONG - d0, up], [LONG - d1, up]]);
  slope([[w + 0.35, low, l[1]], [w + 0.35 + south, low, z], [back, y - 0.22, z], [x, y - 0.22, l[1]]]);
  b.use(LANE, KIND.plaster, { night: 0.1, tint: 0.4 }).face([[w + south, 10.5, z], [end, 10.5, z], [end, low, z], [back, y - 0.22, z], [w + south, low, z]]);
  beside(o, [w + 0.05, 0], [w + 0.05 + south, z], (s) => {
    b.use(LANE, KIND.plaster, { night: 0.15, tint: 0.4 });
    strip(b, 0, s.wide, -0.6, low + 0.1, 0, 0.85, 1);
    b.use(SLAB, 0, { night: 0.18 }).box(0.03, s.wide, low - 0.38, low + 0.005, 0, 0.32, 'xXyZ'); // the pale slab below the tiles, as at the lane
  });
}

// The ground floor: square columns, a covered walkway behind them, four shops with round heads, a green awning.
function arcade(o) {
  const { b, wide: w, plain } = o, deep = -BACK.gable + 0.2, n = plain ? 4 : 10, high = 3.22;
  const doors = [1.35, 5.3, 9.4, 13.5].map((x) => opening(x, x + 2.4, -0.5, 2.6, 0.9, n));
  b.use(0xddd4c0, KIND.plaster, { night: 0.27, tint: 0.5 });
  plate(b, opening(0, w, -0.5, high + 0.05), doors, { z: deep, deep: 0.18, light: 0.8 });
  b.use(0x2b2621, 0, { night: 0.3, lit: 0.04 });
  strip(b, 1.2, w - 1, -0.5, 2.7, deep - 0.18, 1, 0.6);
  b.use(0xddd4c0, KIND.plaster, { night: 0.27, tint: 0.5 });
  soft(b, [[w, -0.5, deep], [w, -0.5, -0.36], [w, high + 0.05, -0.36], [w, high + 0.05, deep]], [0.7, 0.85, 0.6, 0.45]); // the south end of the walkway
  o.wall(w, deep, w, -0.39, -1, 4);
  b.use(0xcfc6b3, 0, { night: 0.24 });
  soft(b, [[0, high, deep], [w, high, deep], [w, high, 0], [0, high, 0]], [0.4, 0.4, 0.75, 0.75]);
  b.use(CREAM, KIND.plaster, { night: 0.27, tint: 0.7 });
  for (const x of [4.1, 8.2, 12.3]) {
    b.box(x, x + 0.75, -0.5, high + 0.05, -0.6, 0, 'xXzZ');
    if (!plain) ledge(b, [[x, -0.6], [x, 0], [x + 0.75, 0], [x + 0.75, -0.6]], [[0, 2.62, 0.7], [0.07, 2.67, 0.9], [0.07, 2.79, 1], [0, 2.82]]);
    o.wall(x, 0, x + 0.75, 0, -1, 4);
    o.wall(x, -0.6, x + 0.75, -0.6, -1, 4);
  }
  for (const [x0, x1] of [PIER, [w - 0.32, w]]) o.wall(x0, 0.1, x1, 0.1, -1, 4);
  o.wall(0, deep, w, deep, -1, 4);
  // The awning is round: it leaves the wall almost flat and hangs down at its edge, with a white seam at its end.
  const x0 = 0.3, x1 = w - 0.42, cut = plain ? [[0, 3.25], [0.45, 2.88], [0.75, 2.36]] : [[0, 3.25], [0.2, 3.16], [0.4, 2.98], [0.57, 2.74], [0.69, 2.5], [0.75, 2.36]], light = (i) => 1.05 - (0.35 * i) / (cut.length - 1);
  b.use(0x35493f, KIND.cloth, { night: 0.24 });
  cut.slice(1).forEach(([d, y], i) => {
    const [c, q] = cut[i];
    soft(b, [[x0, y, d], [x1, y, d], [x1, q, c], [x0, q, c]], [light(i + 1), light(i + 1), light(i), light(i)]);
    const low = i === cut.length - 2 ? 0 : 0.01, back = low ? 0.008 : 0.001; // both sides meet at the seam
    soft(b, [[x1, y - low, d - back], [x0, y - low, d - back], [x0, q - 0.01, Math.max(0, c - 0.008)], [x1, q - 0.01, Math.max(0, c - 0.008)]], [0.5, 0.5, 0.4, 0.4]);
  });
  for (const [x, k] of [[x0, 1], [x1, -1]]) {
    const end = [[x, 2.36, 0], [x, 2.36, 0.75], ...cut.slice(0, -1).reverse().map(([d, y]) => [x, y, d])];
    b.use(0x35493f, KIND.cloth, { night: 0.24 }).face(k > 0 ? end : [...end].reverse()).face((k > 0 ? [...end].reverse() : end).map(([, y, z]) => [x + 0.004 * k, y, z]));
    if (plain) continue;
    b.use(0xd9d9d0, 0, { night: 0.24 });
    for (let i = 1; i < cut.length; i++) b.beam([x, cut[i - 1][1], cut[i - 1][0]], [x, cut[i][1], cut[i][0]], 0.03);
  }
}

// The side to the lane: a low part with small windows, the wall of the stair tower, and what is behind them. The small windows stand in pairs under thin ledges.
const VENTS = [[10.6, 11.14], [7.79, 8.44], [4.85, 5.38]], PAIR = [[0.6, 1.22], [2.0, 2.64]], BLOCKS = [12.29, 9.85, 7.12], PANES = [3.26, 4.05], SHUTTERS = [3.3, 4.06];
function side(o) {
  const { b, plain } = o, { front, back, top } = TOWER;
  lane(o, (s, at) => {
    const vents = VENTS.flatMap(([y]) => PAIR.map(([p, q]) => opening(...at(p, q), y, y + 0.56))), way = gate(at, plain);
    b.use(LANE, KIND.plaster, { night: 0.21, tint: 0.35 });
    plate(b, opening(...at(0, front), -0.5, EAVE - 0.2), [way, ...vents], { deep: 0.13 });
    reveal(b, way, -0.13, -IN, 0.62, 0.4); // as far as the wall of the walkway
    strip(b, ...at(back, LONG), -0.8, EAVE - 0.1, 0, 0.85, 1);
    b.use(CREAM, KIND.plaster, { night: 0.21, tint: 0.35 });
    plate(b, opening(...at(front, back), -0.6, top), [...BLOCKS.map((y) => opening(...at(...PANES), y, y + 1.4)), opening(...at(...SHUTTERS), 4.08, 5.52), opening(...at(5.96, 7.16), 14.63, 15.26, 0.6, plain ? 5 : 12)], { deep: 0.12 });
    for (const d of [front, back]) strip(b, ...at(d - 0.05, d + 0.05), -0.5, EAVE - 0.2, -0.02); // behind the seams at both ends of the tower, or single dots would sparkle in them
    // Windows of glass blocks, a pair of black shutters, the half-round window of the stairs.
    for (const y of BLOCKS) {
      const [x0, x1] = at(...PANES);
      b.use(0x93a9b6, KIND.room, { night: 0.15, tint: y === 9.85 ? 0.5 : 0 });
      strip(b, x0, x1, y, y + 1.4, -0.1);
      if (plain) continue;
      b.use(0xdfe6e8, 0, { night: 0.24 });
      for (let i = 1; i < 4; i++) strip(b, x0 + ((x1 - x0) * i) / 4 - 0.009, x0 + ((x1 - x0) * i) / 4 + 0.009, y, y + 1.4, -0.095);
      for (let i = 1; i < 7; i++) strip(b, x0, x1, y + 0.2 * i - 0.009, y + 0.2 * i + 0.009, -0.094);
    }
    b.use(0x2a2b2c, KIND.louver, { night: 0.12 });
    strip(b, ...at(...SHUTTERS), 4.08, 5.52, -0.06);
    b.use(0x4a5b66, KIND.room, { night: 0.15, tint: 0.5 });
    strip(b, ...at(5.9, 7.2), 14.6, 15.3, -0.1);
    b.use(FRAME, 0, { night: 0.12 });
    strip(b, ...at(6.52, 6.6), 14.63, 15.24, -0.09);
    // The small windows, black inside, a thin ledge over each pair.
    b.use(0x14181a, KIND.paint, { night: 0.15 });
    for (const [y] of VENTS) for (const [p, q] of PAIR) strip(b, ...at(p, q), y, y + 0.56, -0.12);
    b.use(SLAB, 0, { night: 0.18 });
    for (const [y, over] of VENTS) b.box(...at(0.45, 2.73), Math.max(y + 0.565, over), Math.max(y + 0.565, over) + 0.055, 0, 0.12, 'xXyYZ');
    // The pale slab below the tiles.
    for (const [d0, d1] of [[-0.05, front], [back, LONG]]) b.box(...at(d0, d1), EAVE - 0.63, EAVE - 0.27, 0, 0.27, 'xXyZ').box(...at(Math.max(d0, 0.02), d1), EAVE - 0.262, EAVE - 0.262, 0.2, 0.3, 'y');
    for (const [x, y] of COOLERS) aircon(s, at(x, x + 0.68)[0], y, { z: 0, w: 0.68, bare: true });
    if (!plain) across(s, 'sinhing', s.wide - 9.2, 2.85, 5.05, 0.12, 1.02, { thick: 0.14, frame: 0x9a9b80, night: 0.4 });
    // The way into the walkway of the house: from inside one sees the same wall.
    s.wall(...at(GATE[1], LONG).flatMap((x) => [x, 0]), -1, 4);
  });
  const deep = BACK.gable + 0.1, z = IN * SKEW; // the wall of the walkway, IN metres farther in, straight behind the other one
  beside(o, [IN - OUT, z], [IN - OUT + deep * SKEW, z - deep], (s) => { b.use(0xddd4c0, KIND.plaster, { night: 0.27, tint: 0.5 }); plate(b, opening(0, s.wide, -0.5, 3.27), [gate((p, q) => [p, q], plain)], { light: 0.8 }); });
}
const COOLERS = [[0.4, 4.27], [0.4, 3.68]]; // the air-con boxes at the lane: metres behind the front, and their feet

// The stair tower over the roof: three more sides, two green ledges round its top.
const EYE = [3.38, 4.92, 15.95, 16.93]; // its window to the street
function tower(o) {
  const { b, plain } = o, { x, front, back, top } = TOWER, d = (m) => m * SKEW - OUT;
  b.use(CREAM, KIND.plaster, { night: 0.15, tint: 0.35 });
  plate(b, opening(d(front), x, EAVE - 0.6, top), [opening(...EYE)], { z: -front, deep: 0.12 });
  b.box(d(back), x, EAVE - 2.4, top, -back, -front, 'Xz');
  b.use(0x45525a, KIND.paint, { night: 0.24 });
  strip(b, ...EYE, -front - 0.1);
  if (!plain) {
    b.use(FRAME, 0, { night: 0.15 });
    for (const k of [1, 2]) strip(b, EYE[0] + k * 0.513 - 0.025, EYE[0] + k * 0.513 + 0.025, EYE[2], EYE[3], -front - 0.09);
    strip(b, EYE[0], EYE[1], 16.4, 16.45, -front - 0.089);
  }
  const ring = [[d(5), -5], [d(front), -front], [x, -front], [x, -back], [d(back), -back], [d(5), -5]];
  b.use(GREEN, 0, { night: 0.15 });
  ledge(b, ring, [[0, 17.54, 0.6], [0.06, 17.56, 0.75], [0.12, 17.67, 0.95], [0.13, 17.75, 1.02], [0, 17.77]]);
  ledge(b, ring, [[0, 18.05, 0.6], [0.08, 18.08, 0.72], [0.1, 18.17, 0.92], [0.22, 18.25, 0.75], [0.25, 18.41, 1.03], [-0.2, 18.43, 1], [-0.2, 18.2, 0.7]]);
  b.use(0x9b968c, KIND.concrete, { night: 0.05 }).face([[0.1, 18.2, -front - 0.1], [x - 0.1, 18.2, -front - 0.1], [x - 0.1, 18.2, -back + 0.1], [0.2, 18.2, -back + 0.1]]);
}

export function near(o) {
  const { b, plain } = o;
  if (plain) return;
  // The windows on the front: two leaves each, with three rows of panes in the upper ones and pale fields below.
  const spring = LOW[1] - WIDE / 2;
  for (const x of GROUPS) {
    b.use(FRAME, 0, { night: 0.12 });
    for (const [y0, y1, bars] of [[LOW[0], spring, [4.5, 4.62, 5.06, 5.5, 5.94]], [...UPPER, [9.68, 10, 10.33, 10.66]]]) {
      for (const [p, q] of [[0, 0.07], [WIDE - 0.07, WIDE]]) strip(b, x + p, x + q, y0, y1, -0.099);
      for (const s of [0.38, WIDE - 0.38]) strip(b, x + s - 0.013, x + s + 0.013, y0, y1, -0.105);
      for (const y of bars) strip(b, x, x + WIDE, y - 0.02, y + 0.02, -0.102);
      strip(b, x, x + WIDE, y0, y0 + 0.07, -0.098);
    }
    b.use(0xc9ced0, 0, { night: 0.18 });
    for (const [y0, y1] of [[9.42, 9.98], [3.99, 4.48]]) for (const p of [0.09, 0.4, 0.78, 1.06]) strip(b, x + p, x + p + 0.24, y0, y1, -0.112);
    b.use(0x9b968c, 0, { night: 0.18 }).box(x - 0.04, x + WIDE + 0.04, UPPER[0] - 0.1, UPPER[0], 0, 0.06, 'xXyYZ');
  }
  // Rays in the green heads, the cheeks of the hoods.
  b.use(0x5f8f7a, 0, { night: 0.18 });
  for (const x of GROUPS) {
    const m = x + WIDE / 2, r = WIDE / 2 - 0.04;
    for (let i = 1; i < 6; i++) { const a = (Math.PI * i) / 6, c = Math.cos(a), t = Math.sin(a), y = spring + 0.02; soft(b, [[m - 0.015, y, -0.06], [m + 0.015, y, -0.06], [m + c * r + 0.015, y + t * r, -0.06], [m + c * r - 0.015, y + t * r, -0.06]], [1, 1, 1, 1]); }
    moulding(b, arc(x, x + WIDE, spring, WIDE / 2, 12), [[0, 0, 0.7], [0, 0.03], [0.09, 0.03, 1.05], [0.09, 0, 0.8]]);
  }
  b.use(GREEN, 0, { night: 0.21 });
  for (const x of GROUPS) for (const s of [-0.1, WIDE + 0.03]) b.box(x + s, x + s + 0.07, UPPER[1] - 0.24, UPPER[1] - 0.06, 0, 0.18, 'xXyZ');
  // The oval window stands ajar.
  b.use(0x1f2628, 0, { night: 0.12 });
  pane(o, { x0: 1.33, x1: 1.9, y0: 5.16, y1: 5.86, z: 0.05, side: 0.05, frame: 0x1f2628, glass: 0x3c5566, deep: 0.02 });
  lane(o, (s, at) => {
    const x = (d) => s.wide - d;
    // Panes that stand open, hinged at their upper edge, in black frames. The one below at the street is closed.
    for (const [y] of VENTS) for (const [p, q] of PAIR) {
      const [x0, x1] = at(p, q), out = y < 5 && p < 1 ? 0 : 0.34 + ((y * 7 + p * 3) % 1) * 0.08, low = y + 0.53 - Math.sqrt(0.5 * 0.5 - out * out);
      b.use(0x101314, 0, { night: 0.12 });
      for (const [a, c, e, f] of [[x0, x0 + 0.05, y, y + 0.56], [x1 - 0.05, x1, y, y + 0.56], [x0, x1, y, y + 0.05]]) strip(b, a, c, e, f, -0.02);
      b.use(0x35444d, 0, { night: 0.12 }).face([[x0 + 0.05, low, out - 0.03], [x1 - 0.05, low, out - 0.03], [x1 - 0.05, y + 0.53, -0.03], [x0 + 0.05, y + 0.53, -0.03]]);
      if (out) b.use(0x1b2124, 0, { night: 0.12 }).face([[x1 - 0.05, low - 0.005, out - 0.03], [x0 + 0.05, low - 0.005, out - 0.03], [x0 + 0.05, y + 0.525, -0.03], [x1 - 0.05, y + 0.525, -0.03]]);
    }
    // The leaves of the black shutters.
    b.use(0x232425, KIND.louver, { night: 0.12 });
    const [l, r] = at(...SHUTTERS);
    for (const [p, q, k] of [[l, l - 0.14, 1], [r, r + 0.14, -1]]) {
      const face = [[p, 4.08, 0], [q, 4.08, 0.36], [q, 5.52, 0.36], [p, 5.52, 0]];
      b.face(k > 0 ? face : [...face].reverse());
      b.face(k > 0 ? [...face].reverse() : face);
    }
    // The white pipe from the roof, with its bend, and a black cable beside it.
    b.use(0xe9e5dc, 0, { night: 0.21 });
    pipe(b, [[x(2.88), 13, 0.12], [x(2.9), 4.75, 0.12], [x(2.78), 4.57, 0.12], [x(2.3), 4.52, 0.12], [x(2.12), 4.3, 0.12], [x(2.14), 0.1, 0.12]], 0.075, 9);
    for (const y of [12.6, 10.35, 8.1, 5.9]) b.tube([x(2.89), y, 0.12], [x(2.89), y + 0.12, 0.12], 0.092, 0.092, 9, true); // where two pieces of it meet
    pipe(b, [[x(2.88), 11.7, 0.12], [x(2.55), 11.96, 0.12], [x(2.2), 12.26, 0.03]], 0.055, 7);
    b.use(0x1a1b1c, 0, { night: 0.1 });
    pipe(b, [[x(2.05), 11.98, 0.03], [x(2.41), 11.84, 0.06], [x(2.71), 11.42, 0.05], [x(2.74), 9.69, 0.05], [x(2.76), 8.87, 0.05], [x(2.98), 6.49, 0.22], [x(3.02), 4.74, 0.22], [x(3.13), 3.52, 0.05], [x(3.39), 2.79, 0.05], [x(3.68), 2.29, 0.05]], 0.022, 5);
    // Steel brackets, some of them empty: how far behind the front, their height, how far out, how high they go up at the wall, and where their arms are. The first `held`
    // arms have a strut; on the others stands an air-con box.
    b.use(0x211d1d, 0, { night: 0.12 });
    const bracket = (from, to, y, out, high, arms = [from + 0.02, to - 0.02], held = arms.length) => {
      const [p, q] = at(from, to);
      for (const z of [0.03, out]) b.box(p, q, y - 0.02, y + 0.02, z - 0.02, z + 0.02);
      for (const [i, c] of arms.map(x).entries()) {
        b.box(c - 0.02, c + 0.02, y - 0.018, y + 0.018, 0, out);
        if (i >= held) continue;
        b.box(c - 0.018, c + 0.018, y, y + high, 0.0, 0.035, 'xXYZ');
        b.beam([c, y + high, 0.02], [c, y, out], 0.03);
      }
    };
    bracket(0.63, 1.7, 5.55, 0.4, 0.43);
    bracket(1.95, 2.78, 6.82, 0.4, 0.22);
    bracket(1.3, 6.2, 3.15, 0.62, 0.85, [1.32, 2.25, 3.64, 5, 6.18], 3);
    bracket(1.13, 1.95, 2.46, 0.42, 0.3);
    bracket(2.36, 3.41, 2.14, 0.52, 0.36);
    foot(s, x);
    for (const [d, y] of COOLERS) aircon(s, at(d, d + 0.68)[0], y, { z: 0, w: 0.68, near: true, foot: 0.05 });
    b.use(0xc9c6bd, 0, { night: 0.18 });
    pipe(b, [[x(0.36), 4.5, 0.2], [x(0.1), 4.36, 0.25], [x(-0.12), 3.9, 0.2]], 0.03, 5);
  });
  // The pipe on the tower. Two cables over the lane: from the arm of the sign at house 9, and from its last pillar to a window.
  b.use(0xe9e5dc, 0, { night: 0.12 });
  pipe(b, [[0.4, 16.9, -TOWER.front + 0.08], [0.4, 13.9, -TOWER.front + 0.08], [0.9, 13.86, -TOWER.front + 0.1]], 0.05, 6);
  b.use(0x232323, 0, { night: 0.1 });
  const up = o.above(9);
  wire(b, [-6.47, 4.13 + up, 0.93], [PIER[0], 6.9, 0.12], 0.18, 0.009);
  wire(b, [-6.36, 6.2 + up, 0.08], [GROUPS[0], 9.3, 0.08], 0.12, 0.009, 8);
}

// What hangs and stands farther in at the wall of the lane, after a photo that looks into it: air-con boxes on the long bracket, two small windows, two steel doors, pipes. x(d): the place
// d metres behind the front.
function foot(s, x) {
  const { b } = s, over = 3.19;
  for (const near of [false, true]) {
    aircon(s, x(5.72), over, { w: 0.92, z: -0.02, deep: 0.36, bare: true, near });
    beside(s, [x(5.86), 0.84], [x(5.86), 0.04], (t) => aircon(t, 0.02, over, { w: 0.76, z: -0.42, deep: 0.3, bare: true, near })); // this one looks at the street
  }
  // The pane nearer to the street stands wide open, the other one ajar.
  for (const [d, wide, out] of [[3.85, 0.88, 0.4], [5.06, 0.72, 0.13]]) {
    const x0 = x(d), x1 = x0 + wide, y0 = 1.28, y1 = 1.9, low = y1 - 0.04 - Math.sqrt(0.5 * 0.5 - out * out);
    b.use(0x17191b, KIND.paint, { night: 0.12 });
    strip(b, x0, x1, y0, y1, 0.012);
    b.use(0x3b3c3b, 0, { night: 0.12 });
    b.box(x0 - 0.05, x1 + 0.05, y1, y1 + 0.06, 0, 0.07, 'xXyYZ').box(x0 - 0.05, x1 + 0.05, y0 - 0.06, y0, 0, 0.08, 'xXyYZ').box(x0 - 0.05, x0, y0, y1, 0, 0.06, 'xXZ').box(x1, x1 + 0.05, y0, y1, 0, 0.06, 'xXZ');
    if (out > 0.3) grille(b, x0, x1, y0, y1, 0.02, 5, 3, 0x4c4b48, 0.016);
    const leaf = [[x0 + 0.01, low, out + 0.03], [x1 - 0.01, low, out + 0.03], [x1 - 0.01, y1 - 0.02, 0.05], [x0 + 0.01, y1 - 0.02, 0.05]];
    b.use(0x585c5c, 0, { night: 0.12 }).face(leaf).face([...leaf].reverse());
  }
  // The doors: a red-brown one, and one of steel bars.
  const top = 1.5;
  b.use(0x6f5450, 0, { night: 0.15 });
  strip(b, x(6.2), x(5.46), -0.6, top, 0.02, 0.85, 1);
  b.use(0x232220, 0, { night: 0.12 });
  strip(b, x(7.4), x(6.32), -0.6, top, 0.012);
  b.use(0x403d3a, 0, { night: 0.12 });
  for (const [d0, d1] of [[6.2, 5.46], [7.4, 6.32]]) b.box(x(d0) - 0.05, x(d1) + 0.05, top, top + 0.06, 0, 0.06, 'xXyYZ').box(x(d0) - 0.05, x(d0), -0.6, top, 0, 0.06, 'xXZ').box(x(d1), x(d1) + 0.05, -0.6, top, 0, 0.06, 'xXZ');
  grille(b, x(7.4), x(6.32), -0.4, top, 0.024, 9, 15, 0x77736e, 0.024);
  b.use(0x8d8a84, KIND.steel, { night: 0.15 }).box(x(5.62), x(5.56), 0.5, 0.62, 0.02, 0.06, 'xXyYZ');
  // A thin level pipe that turns down, two white ones where the tower ends, and the black cables of the boxes.
  b.use(0xe3ded1, 0, { night: 0.18 });
  pipe(b, [[x(7.9), 3.0, 0.05], [x(3.62), 3.0, 0.05], [x(3.62), 2.1, 0.05]], 0.032, 6);
  pipe(b, [[x(7.95), 13, 0.09], [x(7.95), -0.4, 0.09]], 0.06, 8);
  pipe(b, [[x(8.2), 12.9, 0.06], [x(8.2), -0.4, 0.06]], 0.035, 6);
  b.use(0x1a1b1c, 0, { night: 0.1 });
  pipe(b, [[x(6.2), 3.5, 0.3], [x(6.7), 3.75, 0.06], [x(7.5), 4.9, 0.04], [x(7.6), 7.4, 0.04]], 0.028, 5);
  pipe(b, [[x(5.3), 3.86, 0.1], [x(6.5), 4.1, 0.05], [x(7.4), 4.6, 0.05], [x(7.5), 6.8, 0.04]], 0.02, 5);
}

// The sign over the lane says its name in plain letters; the mark of a drink that is on the real one is left out.
export const boards = {
  sinhing: { w: 132, h: 332, paint: words('#d9dcb4', [['KEDAI', 0.27, 32, '#33352f'], ['RUNCIT', 0.37, 32, '#33352f'], ['SIN', 0.48, 31, '#27336b', SERIF], ['HING', 0.57, 31, '#27336b', SERIF], ['LOONG', 0.66, 31, '#27336b', SERIF], ['新 興 隆', 0.79, 27, '#a3a676', HAN], ['雜 貨 店', 0.89, 27, '#a3a676', HAN]]) },
};
