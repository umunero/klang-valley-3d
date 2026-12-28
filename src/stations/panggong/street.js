// The ground of Jalan Panggong: the pavement before the ten houses, what stands on it before house 1 (benches, trees, a cabinet), the hedge at the square across the road and
// the marks on the road. The pavements lie where `floors` of SITES in shared/stations.js takes away those of the city.

import { KIND } from '../../world/build.js';
import { KERB } from '../../world/walls.js';
import { standing } from '../parts.js';
import { facing, strip } from '../kit/shapes.js';
import { bed, card, dice, foliage, post, tree } from '../kit/things.js';
import { BACK, FRONTS } from './plan.js';
import { FRAME } from './corner.js';

const UP = 0.12, PATH = [1.1, 2.8], BED = 1.25; // metres: over the ground, the path before house 1 from its wall, the bed for the trees at the kerb
// How far the pavement goes from the fronts, x metres along them: before house 1, the houses 2 to 9 and house 10. It ends below the kerb stones, 0.33 m from the road.
export const EDGE = (x) => 6.49 - 0.0938 * x, ROW_EDGE = (x) => 2.26 - 0.0191 * x, GABLE_EDGE = (x) => 1.93 - 0.0145 * x;
export const ROW = [FRONTS[2][0], FRONTS[9][1]];
const CROSS = FRAME.filter((_, i) => i % 2 === 0).map((x) => [x - 0.1, x + 1.22]); // dark strips over the pavement, one before each pair of posts
export const TREES = [6.2, 9.4, 14.7, 17.7, 23, 26, 31.8]; // along house 1
const SEATS = [[5.4, 0], [7.1, 1], [8.8, 0], [10.3, 0], [13.6, 1], [15.3, 0], [17, 0]]; // along house 1: a seat of stone, or a long bench of steel

// Ground from x0 to x1 between two lines, inner(x) and outer(x) metres from the front, `up` over the ground of the city. scale: how much finer its pattern is.
function lay(o, x0, x1, inner, outer, up = UP, { scale = 1, off = 0, step = 3 } = {}) {
  const { b } = o, n = Math.max(1, Math.round((x1 - x0) / step)), m = Math.max(1, Math.round((outer(x0) - inner(x0)) / 2.6));
  const at = (i, j) => { const x = x0 + ((x1 - x0) * i) / n, z = inner(x) + ((outer(x) - inner(x)) * j) / m; return [x, o.low(x, z) + up, z]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const p = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)];
    b.face(p, null, p.map(([x, , z]) => [x * scale, z * scale + off]));
  }
}

// The upright sides of a pavement: along the road, and at both its ends as far in as inner(x).
function kerb(o, x0, x1, inner, outer, up = UP) {
  const n = Math.max(1, Math.round((x1 - x0) / 3));
  for (const [x, k] of [[x0, 1], [x1, -1]]) {
    const [p, q] = k > 0 ? [inner(x), outer(x)] : [outer(x), inner(x)], y = (z) => o.low(x, z);
    o.b.face([[x, y(p) - 0.15, p], [x, y(q) - 0.15, q], [x, y(q) + up, q], [x, y(p) + up, p]]);
  }
  for (let i = 0; i < n; i++) {
    const [p, q] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / n), y = (x) => o.low(x, outer(x));
    o.b.face([[p, y(p) - 0.15, outer(p)], [q, y(q) - 0.15, outer(q)], [q, y(q) + up, outer(q)], [p, y(p) + up, outer(p)]]);
  }
}

// Whoever walks there stands on such ground, not in it: from inner(x) to outer(x), and on the kerb stones beside it.
const stand = (o, x0, x1, inner, outer, up = UP) => o.raise([[x0, inner(x0)], [x1, inner(x1)], [x1, outer(x1) + 0.35], [x0, outer(x0) + 0.35]], up);

// Kerb stones beside the road, like those of the city, for a stretch where the city has none: near to a lane it leaves them out, on weak devices everywhere.
function stones(o, x0, x1, edge) {
  const inner = (x) => edge(x) - 0.02, outer = (x) => edge(x) + 0.35, n = Math.round((x1 - x0) / 3), y = (x) => o.low(x, inner(x));
  o.b.use(0xb0aea9, KIND.concrete, { night: 0.3 });
  lay(o, x0, x1, inner, outer, KERB);
  kerb(o, x0, x1, inner, outer, KERB);
  // The small step up from the pavement.
  if (!o.plain) for (let i = 0; i < n; i++) {
    const [p, q] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / n);
    o.b.face([[q, y(q), inner(q)], [p, y(p), inner(p)], [p, y(p) + KERB, inner(p)], [q, y(q) + KERB, inner(q)]]);
  }
}

export function* far(t) {
  const { b, plain } = t, is = (v) => () => v;
  // Before house 1: slabs at the corner, white gravel at the wall, a smooth path, more gravel with the benches, the bed for the trees, and dark strips from the wall to the kerb.
  facing(t, FRONTS[1], (o) => {
    const inBed = (x) => EDGE(x) - BED, stone = (x) => EDGE(x) - 0.22, last = CROSS.at(-1)[1], gaps = CROSS.map(([, x], i) => [x, CROSS[i + 1]?.[0]]).filter(([, x]) => x);
    b.use(0x97989a, KIND.stone, { night: 0.55 });
    lay(o, -0.1, CROSS[0][0], is(0), stone, UP, { scale: 0.9 });
    b.use(0xa5a198, KIND.stone, { night: 0.3 });
    lay(o, last, 36.2, is(-0.3), stone, UP, { scale: 2 });
    for (const [x0, x1] of CROSS) {
      b.use(0x55575a, KIND.ballast, { night: 0.3 });
      lay(o, x0, x1, is(0), stone, UP, { scale: 3, off: 90 });
    }
    for (const [x0, x1] of gaps) {
      b.use(0xd2cec4, KIND.ballast, { night: 0.55 });
      lay(o, x0, x1, is(0), is(PATH[0]), UP - 0.02, { scale: 0.7, off: 90 });
      if (inBed(x0) > PATH[1] + 0.2) lay(o, x0, x1, is(PATH[1]), (x) => Math.max(PATH[1] + 0.01, inBed(x)), UP - 0.02, { scale: 0.7, off: 90 });
      b.use(0x98989b, KIND.concrete, { night: 0.55 });
      lay(o, x0, x1, is(PATH[0]), is(PATH[1]));
      b.use(0x5d4c3a, KIND.ballast, { night: 0.21 });
      lay(o, x0, x1, (x) => Math.max(PATH[1], inBed(x)), stone, UP + 0.03, { scale: 2, off: 90 });
    }
    b.use(0xbcb7ac, KIND.concrete, { night: 0.3 });
    lay(o, -0.1, 36.2, stone, EDGE);
    kerb(o, -0.1, 36.2, is(0), EDGE);
    stand(o, -0.1, 36.2, is(-0.3), EDGE);
    if (plain) stones(o, 0.4, 33.8, EDGE);
    // The walkway on Jalan Sultan, below the upper floors.
    b.use(0xbca77c, KIND.mosaic, { night: 0.55 });
    lay(o, 0, 3.05, is(-30.4), is(0), UP + 0.02);
    stand(o, 0, 3.05, is(-30.4), is(-0.35), UP + 0.02);
  });
  yield;
  // Before the houses 2 to 9, also into their open shops and the covered walkway, and before house 10.
  facing(t, ROW, (o) => {
    b.use(0xa3a097, KIND.stone, { night: 0.3 });
    lay(o, -0.3, o.wide + 0.02, is(-BACK.row), ROW_EDGE, 0.1, { scale: 1.6 }); // 2 cm past the side of house 9, or both would lie in one plane
    b.use(0xbcb7ac, KIND.concrete, { night: 0.3 });
    kerb(o, -0.3, o.wide + 0.02, is(-BACK.row), ROW_EDGE, 0.1);
    stand(o, -0.3, o.wide + 0.02, is(-BACK.row), ROW_EDGE, 0.1);
    stones(o, plain ? -0.31 : 39.02, o.wide + 0.03, ROW_EDGE);
  });
  facing(t, FRONTS[10], (o) => {
    b.use(0xa3a097, KIND.stone, { night: 0.3 });
    lay(o, -0.2, o.wide + 0.4, is(-BACK.gable), GABLE_EDGE, 0.1, { scale: 1.6 });
    b.use(0xbcb7ac, KIND.concrete, { night: 0.3 });
    kerb(o, -0.2, o.wide + 0.4, is(-BACK.gable), GABLE_EDGE, 0.1);
    stand(o, -0.2, o.wide + 0.4, is(-BACK.gable), GABLE_EDGE, 0.1);
    stones(o, -0.21, plain ? o.wide + 0.41 : 5.73, GABLE_EDGE);
  });
  yield;
  // The trees before house 1.
  facing(t, FRONTS[1], (o) => { for (const [i, x] of TREES.entries()) tree(o, ...spot(o, x), look(i)); });
  hedge(t);
  yield;
  marks(t);
  if (!plain) yield;
}

const spot = (o, x) => { const z = EDGE(x) - 0.85; return [x, o.low(x, z) + UP, z]; };
const look = (i, more = false) => ({ high: 4.8 + ((i * 7) % 5) * 0.25, wide: 2.9 + ((i * 3) % 4) * 0.18, from: 0.7, seed: i + 2, more });

export function* near(t) {
  if (t.plain) return;
  facing(t, FRONTS[1], (o) => {
    const { b } = o;
    for (const [i, x] of TREES.entries()) {
      const [, y, z] = spot(o, x);
      tree(o, x, y, z, look(i, true));
      stakes(b, x, y, z);
      for (const k of [-1, 1]) bed(o, 'grass', x - 1.6, x + 1.6, z + k * 0.24, 0.2, 0.5, 0.8, { foot: () => y, seed: i * 2 + k + 60 });
    }
  });
  yield;
  facing(t, FRONTS[1], (o) => {
    const { b } = o;
    for (const [x, long] of SEATS) {
      const z = (PATH[1] + EDGE(x) - BED) / 2 + 0.05, y = o.low(x, z) + UP - 0.02;
      standing(o, x, y, z, x % 1 > 0.35 ? 0.05 : -0.04, (s) => (long ? longBench(s) : seat(s)));
      o.wall(x - (long ? 1.1 : 0.55), z, x + (long ? 1.1 : 0.55), z, y - 1, y + 0.8);
    }
    // The lamp post on the path, the grey cabinet, bollards at the lane.
    const foot = (x, z) => o.low(x, z) + UP;
    b.use(0x3a2b29, KIND.paint, { night: 0.24 });
    const [x, z] = [18.2, 1.3], y = foot(x, z);
    b.tube([x, y, z], [x, y + 0.5, z], 0.17, 0.12, 10, true).tube([x, y + 0.5, z], [x, y + 11.6, z], 0.085, 0.06, 9, false);
    for (const k of [-1, 1]) {
      b.beam([x, y + 11.4, z], [x + k * 1.5, y + 11.9, z], 0.06);
      b.use(0x55585a, KIND.steel, { night: 0.3 }).box(x + k * 1.4, x + k * 2.05, y + 11.84, y + 11.96, z - 0.13, z + 0.13).use(0x3a2b29, KIND.paint, { night: 0.24 });
    }
    b.use(0xfff2d8, 0, { glow: 0.5 });
    for (const k of [-1, 1]) b.box(x + k * 1.5, x + k * 1.95, y + 11.83, y + 11.84, z - 0.09, z + 0.09, 'y');
    o.wall(x - 0.12, z, x + 0.12, z, -1, 4);
    b.use(0x8a9294, KIND.paint, { night: 0.24 }).box(27.3, 28.1, foot(27.7, 3) - 0.1, foot(27.7, 3) + 1.45, 2.75, 3.15);
    b.use(0x5a6163, KIND.louver, { night: 0.18 });
    strip(b, 27.4, 28.0, foot(27.7, 3) + 0.95, foot(27.7, 3) + 1.3, 3.156);
    o.wall(27.3, 2.95, 28.1, 2.95, -1, 3);
    for (const [bx, bz] of [[33.4, 3.0], [34.8, 2.7], [35.9, 1.7]]) {
      post(b, bx, bz, foot(bx, bz) - 0.05, foot(bx, bz) + 0.95, 0.07, 0x4b4f52);
      b.use(0xd9d9d4, 0, { night: 0.6 }).tube([bx, foot(bx, bz) + 0.75, bz], [bx, foot(bx, bz) + 0.83, bz], 0.075, 0.075, 8, false);
    }
  });
  yield;
}

// Four stakes round a young tree, with bars from one to the next.
function stakes(b, x, y, z) {
  b.use(0x8f7d64, 0, { night: 0.21 });
  const p = [[-0.62, -0.42], [0.62, -0.42], [0.62, 0.42], [-0.62, 0.42]].map(([u, v]) => [x + u, z + v]);
  p.forEach(([u, v], i) => {
    const [s, w] = p[(i + 1) % 4];
    b.beam([u, y - 0.1, v], [u, y + 1.75, v], 0.055);
    b.beam([u, y + 1.45 + (i % 2) * 0.06, v], [s, y + 1.45 + (i % 2) * 0.06, w], 0.045);
  });
}

// A seat: a thick slab of pale stone on two frames of dark steel, each like an A.
function seat({ b }) {
  b.use(0xd8cbaa, KIND.stone, { night: 0.3 }).box(-0.5, 0.5, 0.36, 0.48, -0.24, 0.24);
  b.use(0x35383b, KIND.paint, { night: 0.24 });
  for (const x of [-0.42, 0.42]) {
    b.beam([x, 0, -0.34], [x, 0.66, -0.16], 0.07, 0.05).beam([x, 0, 0.34], [x, 0.66, 0.16], 0.07, 0.05);
    b.box(x - 0.035, x + 0.035, 0.62, 0.69, -0.2, 0.2).box(x - 0.03, x + 0.03, 0.29, 0.36, -0.27, 0.27, 'xXyzZ');
  }
}

// A long bench: bars of dark steel between three blocks of stone.
function longBench({ b }) {
  b.use(0xcbbd9a, KIND.stone, { night: 0.3 });
  for (const x of [-1.05, 0, 1.05]) b.box(x - 0.09, x + 0.09, 0, x ? 0.62 : 0.4, -0.26, 0.26, 'xXYzZ');
  b.use(0x3a3d40, KIND.paint, { night: 0.24 });
  for (const [x0, x1] of [[-0.96, -0.09], [0.09, 0.96]]) for (let i = 0; i < 6; i++) b.box(x0, x1, 0.4, 0.44, -0.25 + i * 0.086, -0.19 + i * 0.086, 'YyzZ');
}

// The hedge between the square and the road, about 0.9 m high, loose and round as in photo P3: a round heart with leaves painted on it, and bunches of leaves that stand out of it in all directions.
export const HEDGE = [[-1616.75, 1707.6], [-1616.85, 1738]];
const HEART = [[0.4, -0.1], [0.45, 0.36], [0.32, 0.6], [0, 0.7], [-0.32, 0.6], [-0.45, 0.36], [-0.4, -0.1]]; // its cut: metres towards the road, metres up
function hedge(t) {
  facing(t, HEDGE, (o) => {
    const { plain } = o, n = Math.round(o.wide / 1.5), step = o.wide / n, chance = dice(77), y = (x) => o.low(x, 0);
    for (let i = 0; i < n; i++) {
      const x0 = step * i, x1 = x0 + step, [p, q] = [y(x0), y(x1)];
      for (let k = 1; k < HEART.length; k++) {
        const [z0, y0] = HEART[k - 1], [z1, y1] = HEART[k], l = Math.hypot(z1 - z0, y1 - y0), piece = l / (step / 2), low = chance(0, 1 - piece);
        foliage(o, 'hedge', [[x0, p + y0, z0], [x1, q + y0, z0], [x1, q + y1, z1], [x0, p + y1, z1]], [0, 0.4 + (0.6 * (z0 - z1)) / l, (0.8 * (y1 - y0)) / l], low, low + piece);
      }
    }
    for (const [x, turn] of [[0, -1], [o.wide, 1]]) {
      const foot = y(x), side = turn < 0 ? HEART : [...HEART].reverse();
      for (const [from, to] of [[0, 1], [1, 2], [2, 3]]) foliage(o, 'hedge', [side.at(-1 - from), side[from], side[to], side.at(-1 - to)].map(([z, up]) => [x, foot + up, z]), [turn * 0.8, 0.6, 0]);
    }
    const m = Math.round(o.wide / (plain ? 1.5 : 0.7)), wide = plain ? 2 : 1.25;
    for (let i = 0; i < m; i++) {
      const at = () => ((i + chance(0.2, 0.8)) / m) * o.wide, foot = y(at());
      for (const [z, turn] of [[0.52, 0], [-0.52, Math.PI]]) card(o, 'shrub', at(), foot - 0.08, z, wide, chance(0.84, 1), turn + chance(-0.35, 0.35), chance(0.12, 0.3));
      for (const z of plain ? [0] : [0.2, -0.2]) card(o, 'shrub', Math.min(o.wide - 0.45, Math.max(0.45, at())), foot + chance(0.34, 0.46), z + chance(-0.1, 0.1), chance(0.9, 1.2), chance(0.46, 0.58), chance(0, 6.28), chance(0.05, 0.3));
    }
    for (const [x, turn] of [[0, -Math.PI / 2], [o.wide, Math.PI / 2]]) for (const [up, high, out] of [[-0.05, 0.9, 0.1], [0.36, 0.55, -0.04]]) card(o, 'shrub', x + Math.sign(turn) * out, y(x) + up, 0, 1.2, high, turn + up, 0.16);
    o.wall(0, 0, o.wide, 0, -1.5, 2);
  });
}

// Paint on the road, measured in photo P3: a stop line, the line in the middle, an arrow to the left, yellow lines at the kerbs, yellow marks of the parking bays.
const LEVEL = 0.075, WHITE = 0xd3d3cd, YELLOW = 0xd8ac35;
export const YELLOWS = [[[-1606.88, 1708], [-1606.46, 1738.5]], [[-1615.72, 1708], [-1615.34, 1735.8]], [[-1616.3, 1748], [-1618.59, 1802]]]; // along the kerbs: at house 1, at the square, across from the houses 2 to 9
function marks(t) {
  const X = -1611, Z = 1764;
  standing(t, X, 0, Z, 0, (o) => {
    const { b } = o, y = (x, z) => t.ground(X + x, Z + z) + LEVEL, piece = (points) => {
      const turn = points.reduce((sum, [x0, z0], i) => { const [x1, z1] = points[(i + 1) % points.length]; return sum + (x1 - x0) * (z1 + z0); }, 0), p = points.map(([x, z]) => [x - X, y(x - X, z - Z), z - Z]);
      b.face(turn > 0 ? p : p.reverse()); // always with its front up
    };
    // A line from a to c, `wide` metres, in pieces that follow the ground.
    const line = ([x0, z0], [x1, z1], wide, step = 4) => {
      const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / step)), u = ((z1 - z0) / l) * (wide / 2), v = (-(x1 - x0) / l) * (wide / 2);
      for (let i = 0; i < n; i++) {
        const [p, q] = [i / n, (i + 1) / n].map((k) => [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k]);
        piece([[p[0] + u, p[1] + v], [p[0] - u, p[1] - v], [q[0] - u, q[1] - v], [q[0] + u, q[1] + v]]);
      }
    };
    b.use(WHITE, 0, { night: 0.55 });
    line([-1611.05, 1707.25], [-1615.55, 1706.85], 0.3);
    const middle = (z) => -1611.05 - (z - 1707.25) * 0.036;
    line([middle(1707.1), 1707.1], [middle(1711.6), 1711.6], 0.12);
    for (let z = 1713.7; z < 1737; z += 5.15) line([middle(z), z], [middle(z + 2.95), z + 2.95], 0.12);
    // The arrow: a stem that bends to the left, and its head.
    const stem = [[-1612.97, 1713.35], [-1612.88, 1711.5], [-1612.9, 1710.95], [-1613.03, 1710.45], [-1613.3, 1710.1], [-1613.8, 1709.92]], sides = [0.2, -0.2].map((w) => stem.map(([x, z], i) => {
      const [p, q] = [stem[Math.max(0, i - 1)], stem[Math.min(stem.length - 1, i + 1)]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [x + ((q[1] - p[1]) / l) * w, z - ((q[0] - p[0]) / l) * w];
    }));
    for (let i = 1; i < stem.length; i++) piece([sides[0][i - 1], sides[0][i], sides[1][i], sides[1][i - 1]]);
    piece([[-1613.75, 1709.2], [-1613.85, 1710.6], [-1614.85, 1709.75]]);
    b.use(YELLOW, 0, { night: 0.55 });
    for (const [a, c] of YELLOWS) line(a, c, 0.11);
    // The bays: the ends of the lines between them, shaped like a T.
    for (let z = 1748; z < 1800; z += 2.55) {
      const x = -1610.6 - (z - 1748) * 0.028;
      line([x, z - 0.32], [x, z + 0.32], 0.1);
      line([x + 0.5, z], [x + 0.05, z], 0.1);
    }
  });
}
