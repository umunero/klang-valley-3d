// The ground of Jalan Sultan on the side of the houses, and what stands on it: pavements, crossings of small stones, painted kerbs, posts, signs and lamps. The pavements lie where
// `floors` of SITES in shared/stations.js takes away those of the city. The kerb stones of the city stay, but on weak devices it draws none, so there we do. Where a thing stands was
// read from photos, see docs/places/jalansultan.md; the corners of our kerbs are not round like the real ones, so what stands there was moved by up to a metre.

import { KIND } from '../../world/build.js';
import { standing } from '../parts.js';
import { UP, WHITE, lay, onRoad, sides, stones } from '../kit/ground.js';
import { beside, facing } from '../kit/shapes.js';
import { dice, sign } from '../kit/things.js';
import { BACK, FRONTS, local, place } from './plan.js';
import * as walkway from './walkway.js';

const is = (v) => () => v, STEP = 0.16; // metres: so much higher the walkway of house 1 lies than the pavement
// How far the pavement goes from the fronts, x metres along them: before house 1, from house 2 to the end of the fence, and from the gap to the gate. It ends below the kerb stones,
// 0.33 m from the road.
export const EDGE = (x) => 2.84 - 0.0079 * x, PAIR_EDGE = (x) => Math.min(2.53 + 0.0646 * x, 3.63 + 0.0235 * x), ROW_EDGE = (x) => 2.21 + (x < 0 ? 0.0325 : 0.0277) * x;
export const PAIR = [FRONTS[2][0], FRONTS[3][1]], ALONG = { pair: [0, 51.15], row: [-12.05, 37.1] }; // from where to where along these lines
// On the other side the corner house of Jalan Panggong, along its walkway: from its east end to the crossing.
export const CORNER = [[-1569.5, 1707.3], [-1599.8, 1704.9]], CORNER_EDGE = (x) => Math.max(2.6 + 0.0181 * x, 2.35 + 0.04 * x), WEST = 36.95;
const FENCE = (x) => 0.05 + (x - 40.79) * 0.2252; // the line of the fence, from the end of house 4 on

export function* far(t) {
  const { b, plain } = t, stone = 0x8b8a87, kerb = 0xb3ad9f;
  facing(t, FRONTS[1], (o) => {
    b.use(stone, KIND.stone, { night: 0.3 });
    lay(o, 0, 24, is(0.1), EDGE, UP, { scale: 1.3 });
    b.use(kerb, KIND.concrete, { night: 0.3 });
    sides(o, 0, 24, is(-BACK.corner), EDGE);
    if (plain) stones(o, 0, 24, EDGE);
    // The walkway, a step higher.
    b.use(0xb9a98c, KIND.tile, { night: 0.4 });
    lay(o, 0.37, 24.22, is(-BACK.corner), is(0.1), UP + STEP, { scale: 1.6 });
    sides(o, 0.37, 24.22, is(-BACK.corner), is(0.1), UP + STEP);
  });
  yield;
  facing(t, PAIR, (o) => {
    const at = local(PAIR, FRONTS[3][0])[0], [from, to] = [at + 0.3, at + 17], back = is(-2.2), end = ALONG.pair[1], inner = (x) => (x < at ? -BACK.pair : x < o.wide ? 0.02 : FENCE(x));
    b.use(stone, KIND.stone, { night: 0.3 });
    lay(o, 0, at, is(-BACK.pair), PAIR_EDGE, UP, { scale: 1.3 });
    lay(o, at, o.wide, is(0.02), PAIR_EDGE, UP, { scale: 1.3 });
    lay(o, o.wide, end, FENCE, PAIR_EDGE, UP, { scale: 1.3 });
    b.use(kerb, KIND.concrete, { night: 0.3 });
    sides(o, 0, end, inner, PAIR_EDGE);
    if (plain) stones(o, 0, end, PAIR_EDGE);
    // The walkway of the houses 3 and 4 lies a step higher: pale tiles, then red ones.
    for (const [x0, x1, color] of [[from, at + 4.6, 0xb7b0a8], [at + 4.6, to, 0x9a5f49]]) {
      b.use(color, KIND.tile, { night: 0.4 });
      lay(o, x0, x1, back, is(0.02), UP + STEP, { scale: 1.9 });
    }
    b.use(0xa9a196, KIND.concrete, { night: 0.35 });
    sides(o, from, to, back, is(0.02), UP + STEP);
  });
  yield;
  // Before the food front: a step of concrete, 0.33 m wide. The way to the car park begins there.
  facing(t, FRONTS[5], (o) => {
    b.use(kerb, KIND.concrete, { night: 0.3 });
    lay(o, 0, o.wide, is(0), is(0.33), UP);
    sides(o, 0, o.wide, is(0), is(0.33));
  });
  // Along the side of house 5 and before house 8, also into its open shops.
  facing(t, FRONTS[8], (o) => {
    const [from, to] = ALONG.row, inner = (x) => (x < 0 ? 0.0325 * x : -BACK.row);
    b.use(stone, KIND.stone, { night: 0.3 });
    lay(o, from, 0, inner, ROW_EDGE, UP, { scale: 1.3 });
    lay(o, 0, to, is(-BACK.row), ROW_EDGE, UP, { scale: 1.3 });
    b.use(kerb, KIND.concrete, { night: 0.3 });
    sides(o, from, to, inner, ROW_EDGE);
    if (plain) stones(o, from, to, ROW_EDGE);
  });
  // The city has a pavement at the kerb there and a way at the house, with a ditch between them. In the photo it is one even pavement.
  facing(t, CORNER, (o) => {
    b.use(0x97989a, KIND.stone, { night: 0.55 }); // like the slabs round the corner, in panggong/street.js
    lay(o, 0, o.wide, is(-0.3), CORNER_EDGE, UP, { scale: 0.9 });
    lay(o, o.wide, WEST, is(0.1), CORNER_EDGE, UP, { scale: 0.9 });
    b.use(kerb, KIND.concrete, { night: 0.3 });
    sides(o, 0, WEST, is(0.1), CORNER_EDGE);
  });
  yield;
  for (const [k, [from, to, white]] of SETTS.entries()) setts(t, from, to, white, k + 3);
  marks(t);
  yield;
  for (const line of KERBS) painted(t, line);
  for (const [front, x, z] of LAMPS) facing(t, front, (o) => lamp(o, x, z));
  walkway.far(t);
  if (!plain) yield;
}

export function* near(t) {
  if (t.plain) return;
  for (const [x, z] of BOLLARDS) standing(t, x, t.ground(x, z) + UP, z, 0.15, bollard);
  yield;
  facing(t, FRONTS[1], (o) => {
    // Two warning signs for the drivers and a tall board with a map of the streets, all before house 1.
    warning(o, 18.27, 2.15, 'signalAhead', 'lampu');
    warning(o, 1.6, 1.7, 'onFoot');
    pillar(o, 3.6, 1.2);
    lights(o);
  });
  const [x, z] = PILLAR;
  standing(t, x, t.ground(x, z) + UP, z, 0.12, (o) => pillar({ ...o, low: is(-UP) }, 0, 0));
  yield;
  walkway.near(t);
  yield;
}

// ---------- on the road ----------

// The crossings of small grey stone blocks: from kerb to kerb, and how white their stripes still are. At Jalan Panggong they are new, at Jalan Tun H.S. Lee worn (photos of 2019).
export const SETTS = [[[-1606.62, 1705.02], [-1615.95, 1703.76], 0.85], [[-1668.8, 1682.26], [-1670.03, 1690.94], 0.35], [[-1671.58, 1675.65], [-1680.87, 1674.15], 0.35]], HALF = 1.6;
const SETT = [0.2, 0.128]; // metres: a block along the row (in every other row it is half as long), and from row to row
function setts(t, [x0, z0], [x1, z1], white, seed) {
  onRoad(t, (x0 + x1) / 2, (z0 + z1) / 2, ({ b, piece }) => {
    const l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l, at = (a, o) => [x0 + dx * a - dz * o, z0 + dz * a + dx * o], n = Math.round(l / (SETT[1] * 5)), deep = l / n, chance = dice(seed);
    const patch = (i, k0, k1) => { const [a0, a1] = [i * deep, i * deep + deep], v = i * 5 * 0.075, uv = [[k0, v], [k1, v], [k1, v + 0.375], [k0, v + 0.375]].map(([u, w]) => [(u * 0.22) / SETT[0], w]); piece([at(a0, k0), at(a0, k1), at(a1, k1), at(a1, k0)], uv); };
    // Five rows of grey and five rows of white, worn in some places more than in others.
    const tone = (k) => [0x6f, 0x6f, 0x70].map((c, i) => Math.round(c + ([0xc6, 0xc6, 0xc0][i] - c) * k)).reduce((s, c) => s * 256 + c), m = t.plain ? 1 : 4, wide = (2 * HALF) / m;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      b.use(tone(i % 2 ? white * chance(0.72, 1.05) : chance(-0.04, 0.06)), KIND.brick, { night: 0.45 });
      patch(i, j * wide - HALF, (j + 1) * wide - HALF);
    }
    // A row of long stones on both sides.
    if (!t.plain) for (const k of [-1, 1]) {
      b.use(0x85847f, KIND.brick, { night: 0.45 });
      for (let i = 0; i < n; i += 3) { const [a0, a1] = [i * deep, Math.min(n, i + 3) * deep]; piece([at(a0, k * HALF), at(a0, k * (HALF + 0.15)), at(a1, k * (HALF + 0.15)), at(a1, k * HALF)], [[a0 * 0.73, 0.004], [a0 * 0.73, 0.071], [a1 * 0.73, 0.071], [a1 * 0.73, 0.004]]); }
    }
  });
}

// Yellow boxes where nobody may stop, before the gate and at Jalan Tun H.S. Lee: their corners. And a yellow line at the kerb before house 1.
export const BOXES = [[[-1529.2, 1699.6], [-1517.6, 1699.65], [-1517.2, 1707.45], [-1528.6, 1707.65]], [[-1673.9, 1682.2], [-1675.2, 1689.7], [-1684.1, 1689.05], [-1682.8, 1681.55]]];
export const LINE = [place(FRONTS[1], -0.45, EDGE(-0.45) + 0.63), place(FRONTS[1], 22.5, EDGE(22.5) + 0.63)]; // it begins beside the crossing
const marks = (t) => onRoad(t, -1600, 1695, ({ b, line }) => {
  b.use(0xaa9355, KIND.concrete, { night: 0.45 }); // worn, paler than on other roads
  line(...LINE, 0.11);
  for (const [a, c, d, e] of BOXES) for (const [p, q] of [[a, c], [c, d], [d, e], [e, a], [a, d], [c, e]]) line(p, q, 0.34, 3);
});

// Black and white blocks painted on the kerb stones of the city, 0.6 m each: at the gap and along the first shops of house 8, and at the corner of Jalan Panggong. The edge of the kerb at
// the road, which lies to the right of somebody who walks along the line.
export const KERBS = [[[-1596.6, 1692.52], [-1585.35, 1693.87]], [[-1579.7, 1694.52], [-1576.75, 1694.84], [-1570.26, 1695.47], [-1562.52, 1696.2]], [[-1598.4, 1701.13], [-1606.52, 1700.16], [-1606.58, 1703.3]]];
const TOP = 0.165; // metres over the ground: 1 cm over the stones of the city
function painted(t, line) {
  const [x, z] = line[0], n = line.length - 1, ways = Array.from({ length: n }, (_, i) => { const [p, q] = [line[i], line[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l, l]; }); // away from the road, and how long
  // At a corner both sides meet in the middle between their directions.
  const away = line.map((_, i) => { const [a, c] = ways[Math.max(0, i - 1)], [d, e] = ways[Math.min(n - 1, i)], k = 1 + a * d + c * e; return [(a + d) / k, (c + e) / k]; });
  let dark = true;
  standing(t, x, 0, z, 0, ({ b }) => {
    for (let i = 0; i < n; i++) {
      const m = Math.max(1, Math.round(ways[i][2] / 0.6)), [p, q] = [line[i], line[i + 1]];
      // o: metres away from the road.
      const at = (k, o, up) => { const s = k / m, [dx, dz] = k === 0 ? away[i] : k === m ? away[i + 1] : ways[i], u = p[0] + (q[0] - p[0]) * s + dx * o, v = p[1] + (q[1] - p[1]) * s + dz * o; return [u - x, t.ground(u, v) + up, v - z]; };
      for (let k = 0; k < m; k++, dark = !dark) {
        b.use(dark ? 0x2c2c2b : WHITE, KIND.concrete, { night: 0.4 });
        b.face([at(k, -0.012, TOP), at(k + 1, -0.012, TOP), at(k + 1, 0.3, TOP), at(k, 0.3, TOP)]);
        b.face([at(k, -0.012, -0.02), at(k + 1, -0.012, -0.02), at(k + 1, -0.012, TOP), at(k, -0.012, TOP)]);
      }
    }
  });
}

// ---------- on the pavement ----------

// Square posts of black steel, 1 m high: around the corner of house 1 and at the corner of Jalan Panggong.
export const BOLLARDS = [
  [-1670.95, 1675.3], [-1671.5, 1677.3], [-1671.75, 1678.65], [-1671.6, 1680.2], [-1670.2, 1680.95], [-1668.8, 1681.2], [-1667.6, 1681.35],
  [-1595.2, 1702.3], [-1597.3, 1702.05], [-1599.4, 1701.8], [-1601.5, 1701.55], [-1603.6, 1701.3], [-1605.6, 1701.15], [-1605.7, 1702.9],
];
function bollard(o) {
  const { b } = o, r = 0.075, c = 0.045;
  b.use(0x303335, KIND.paint, { night: 0.18 }).box(-r, r, -0.1, 0.96, -r, r, 'xXzZ');
  // Its top is cut off at the edges.
  for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) b.face([[p[0] * r, 0.96, p[1] * r], [q[0] * r, 0.96, q[1] * r], [q[0] * c, 1, q[1] * c], [p[0] * c, 1, p[1] * c]]);
  b.face([[-c, 1, c], [c, 1, c], [c, 1, -c], [-c, 1, -c]]);
  o.wall(-r, 0, r, 0, -0.5, 1);
  o.wall(0, -r, 0, r, -0.5, 1);
}

// Dark brown lamps with two arms, one over the road and one over the pavement: before house 1, before house 4, at the corner of Jalan Panggong and 25 m to the east of it. Which front they stand
// at, how far along it, how far from it.
const SOUTH = [[-1606.52, 1700.16], [-1585.6, 1702.66]];
export const LAMPS = [[FRONTS[1], 12.8, 2.3], [PAIR, 34, 3.95], [SOUTH, 1.75, 6.6], [SOUTH, 26.8, 0.75]];
function lamp(o, x, z) {
  const { b, plain } = o, y = o.low(x, z) + UP, n = plain ? 5 : 9;
  b.use(0x3a2b29, KIND.paint, { night: 0.24 }).tube([x, y - 0.1, z], [x, y + 0.5, z], 0.17, 0.12, n, true).tube([x, y + 0.5, z], [x, y + 10.4, z], 0.09, 0.055, n, false);
  for (const k of [-1, 1]) {
    const arm = plain ? [[0, 9.6], [1.35, 10.5]] : [[0, 9.5], [0.35, 9.85], [0.85, 10.25], [1.4, 10.5]];
    b.use(0x3a2b29, KIND.paint, { night: 0.24 });
    for (let i = 1; i < arm.length; i++) b.beam([x, y + arm[i - 1][1], z + k * arm[i - 1][0]], [x, y + arm[i][1], z + k * arm[i][0]], 0.06);
    b.use(0x55585a, KIND.steel, { night: 0.3 }).box(x - 0.13, x + 0.13, y + 10.46, y + 10.58, z + k * 1.35 - (k < 0 ? 0.65 : 0), z + k * 1.35 + (k > 0 ? 0.65 : 0));
    b.use(0xfff2d8, 0, { glow: 0.5 }).box(x - 0.09, x + 0.09, y + 10.45, y + 10.46, z + k * 1.67 - 0.24, z + k * 1.67 + 0.24, 'y');
  }
  o.wall(x - 0.12, z, x + 0.12, z, y - 1, y + 4);
  o.wall(x, z - 0.12, x, z + 0.12, y - 1, y + 4);
}

// A yellow sign that stands on its corner, for the drivers, who come from the east. plate: a board with words below it.
function warning(o, x, z, name, plate) {
  const y = o.low(x, z) + UP, { b } = o;
  b.use(0xb4b8b8, KIND.steel, { night: 0.3 }).tube([x, y - 0.1, z], [x, y + 3.4, z], 0.035, 0.035, 7, true);
  o.wall(x - 0.05, z, x + 0.05, z, y - 1, y + 3);
  beside(o, [x + 0.045, z + 0.1], [x + 0.045, z - 0.9], (s) => {
    const r = 0.47, h = y + 3, ring = [[0.1, h - r, 0], [0.1 + r, h, 0], [0.1, h + r, 0], [0.1 - r, h, 0]];
    s.signs.add(ring.map(([a, u]) => s.move(a, u, 0.012)), s.part(name));
    s.b.use(0x9a9d9c, KIND.steel, { night: 0.2 }).face(ring).face([...ring].reverse());
    if (plate) sign(s, plate, 0.1 - 0.44, 0.1 + 0.44, y + 2.18, y + 2.52, { thick: 0.02, frame: 0xc98f1c, rim: 0.01 });
  });
}

// The tall board of the city with a map of the streets: grey, with a red head.
const PILLAR = [-1597.9, 1703.3]; // one more stands behind the posts at Jalan Panggong
function pillar(o, x, z) {
  const y = o.low(x, z) + UP, { b } = o;
  b.use(0x5e6264, KIND.paint, { night: 0.3 }).box(x - 0.1, x + 0.1, y - 0.1, y + 1.9, z - 0.31, z + 0.31, 'xXzZ');
  b.use(0x9c2c2b, KIND.paint, { night: 0.4 }).box(x - 0.105, x + 0.105, y + 1.9, y + 2.45, z - 0.315, z + 0.315);
  for (const k of [-1, 1]) for (const [name, y0, y1, r] of [['info', 1.95, 2.4, 0.225], ['streets', 0.85, 1.75, 0.27]]) {
    const at = x + k * 0.112;
    o.signs.add([[at, y + y0, z + k * r], [at, y + y0, z - k * r], [at, y + y1, z - k * r], [at, y + y1, z + k * r]].map((p) => o.move(...p)), o.part(name));
  }
  o.wall(x, z - 0.31, x, z + 0.31, y - 1, y + 2.4);
}

// The lights at the corner of house 1: one post for the crossing over Jalan Sultan, one for that over Jalan Tun H.S. Lee, each with a man for who walks. They change by the clock of the
// city, see KIND.signal in src/world/materials.js: the number of a lamp is 1 red, 2 amber, 3 green, and 3 more for the road that crosses. The man is green while the cars have red.
export const LIGHTS = [[-1666.7, 1681.05, 0], [-1670.75, 1676.6, 1]];
function lights(o) {
  for (const [wx, wz, road] of LIGHTS) {
    const [x, z] = local(FRONTS[1], [wx, wz]), y = o.low(x, z) + UP, { b } = o, lampOf = (n) => ({ night: 0.5, tint: (n + 3 * road) / 255 });
    b.use(0x9a9fa0, KIND.steel, { night: 0.4 }).tube([x, y - 0.1, z], [x, y + 3.5, z], 0.06, 0.055, 8, true);
    o.wall(x - 0.08, z, x + 0.08, z, y - 1, y + 3);
    // Cars come along Jalan Sultan from the east, along Jalan Tun H.S. Lee from the north; who walks looks from the other side of the road.
    const cars = road ? [[x + 0.1, z - 0.1], [x - 0.9, z - 0.1]] : [[x + 0.1, z + 0.12], [x + 0.1, z - 0.88]], walkers = road ? [[x - 0.1, z - 0.15], [x - 0.1, z + 0.85]] : [[x - 0.42, z + 0.1], [x + 0.58, z + 0.1]];
    beside(o, ...cars, (s) => {
      s.b.use(0x17181a, KIND.paint, { night: 0.2 }).box(0, 0.34, y + 2.45, y + 3.5, 0, 0.2);
      for (const [i, [color, n]] of [[0x18ee7c, 3], [0xffa010, 2], [0xff2a16, 1]].entries()) {
        const h = y + 2.64 + i * 0.33;
        s.b.use(color, KIND.signal, lampOf(n)).face(Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * 6.2832; return [0.17 + Math.cos(a) * 0.12, h + Math.sin(a) * 0.12, 0.21]; }));
        s.b.use(0x17181a, KIND.paint, { night: 0.2 }).beam([0.04, h + 0.12, 0.3], [0.3, h + 0.12, 0.3], 0.2, 0.02);
      }
    });
    beside(o, ...walkers, (s) => {
      s.b.use(0x17181a, KIND.paint, { night: 0.2 }).box(0, 0.32, y + 2.7, y + 3.4, 0, 0.18);
      man(s.b, 0.16, y + 3.07, 0.19, 0xff2a16, lampOf(3), false);
      man(s.b, 0.16, y + 2.74, 0.19, 0x18ee7c, lampOf(1), true);
    });
  }
}
// A small figure, 0.29 m high: standing, or walking with its legs apart.
function man(b, x, y, z, color, how, walks) {
  const w = walks ? 0.075 : 0.03;
  b.use(color, KIND.signal, how).face(Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * 6.2832; return [x + Math.cos(a) * 0.028, y + 0.262 + Math.sin(a) * 0.028, z]; }));
  b.face([[x - 0.03, y + 0.12, z], [x + 0.03, y + 0.12, z], [x + 0.045, y + 0.225, z], [x - 0.045, y + 0.225, z]]);
  for (const k of [-1, 1]) b.face([[x + k * w - 0.016, y, z], [x + k * w + 0.016, y, z], [x + (k > 0 ? 0.03 : 0.0), y + 0.12, z], [x + (k > 0 ? 0.0 : -0.03), y + 0.12, z]]);
}

// ---------- the boards ----------

// A square that hangs on its corner: what is painted has to be turned by an eighth, or it would lie on its side.
const diamond = (draw) => ({
  w: 160, h: 160,
  paint(g, w, h) {
    g.fillStyle = '#e8a413'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1d1a14'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16);
    g.translate(w / 2, h / 2);
    g.rotate(Math.PI / 4);
    g.fillStyle = '#1d1a14';
    draw(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
  },
});
export const boards = {
  signalAhead: diamond((g) => {
    g.fillRect(-19, -52, 38, 104);
    for (const [y, c] of [[-33, '#c8301f'], [0, '#f2c22b'], [33, '#2f9a55']]) { g.fillStyle = c; g.beginPath(); g.arc(0, y, 13, 0, 7); g.fill(); }
  }),
  onFoot: diamond((g) => {
    g.beginPath(); g.arc(4, -44, 10, 0, 7); g.fill();
    g.strokeStyle = '#1d1a14'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [wide, line] of [[15, [[2, -28], [-1, 6]]], [10, [[-1, 6], [14, 26], [16, 48]]], [10, [[-1, 6], [-10, 28], [-24, 46]]], [7, [[2, -26], [18, -8], [27, 4]]], [7, [[1, -26], [-17, -12], [-21, 6]]]]) { g.lineWidth = wide; g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  }),
  lampu: {
    w: 220, h: 85,
    paint(g, w, h) {
      g.fillStyle = '#e8a413'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1d1a14'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#1d1a14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 28px Arial, sans-serif';
      g.fillText('LAMPU ISYARAT', w / 2, 28, w - 18);
      g.fillText('DI HADAPAN', w / 2, 59, w - 18);
    },
  },
  info: {
    w: 96, h: 96,
    paint(g, w, h) {
      g.fillStyle = '#a52f2e'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#f1ece6'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, 34, 0, 7); g.stroke();
      g.fillStyle = '#f1ece6'; g.beginPath(); g.arc(w / 2, 31, 6, 0, 7); g.fill(); g.fillRect(w / 2 - 5, 42, 10, 26);
    },
  },
  // A map of the streets around here, only as a pattern: what the real one shows cannot be read in the photos.
  streets: {
    w: 120, h: 200,
    paint(g, w, h) {
      g.fillStyle = '#d9d5c9'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#ffffff'; g.lineWidth = 6;
      for (const [a, c] of [[[0, 118], [120, 98]], [[34, 0], [50, 200]], [[92, 0], [84, 200]], [[0, 52], [120, 38]], [[0, 168], [120, 160]]]) { g.beginPath(); g.moveTo(...a); g.lineTo(...c); g.stroke(); }
      g.fillStyle = '#b7332f'; g.beginPath(); g.arc(62, 108, 6, 0, 7); g.fill();
      g.fillStyle = '#6d6a62'; g.fillRect(8, 8, 60, 7); g.fillRect(8, 20, 42, 4);
    },
  },
};
