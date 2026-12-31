// The ground of Jalan Hang Lekir and what stands on it: the pavement before the houses, the dark one across the street with its step down to the tile floor below the tower, the pale crossing
// at Jalan Hang Kasturi, paint on the road, posts, lamps and signs. The pavements lie where `floors` of SITES in shared/stations.js takes away those of the city. Everything was read from
// photos, see docs/places/jalanhanglekir.md.

import { KIND } from '../../world/build.js';
import { standing } from '../parts.js';
import { UP, YELLOW, border, curb, lay, onRoad, patch, sides, stones } from '../kit/ground.js';
import { beside, facing, local, place } from '../kit/shapes.js';
import { sign } from '../kit/things.js';
import { BACK, EAST, FRONTS, PILLARS, WEST, rise } from './plan.js';

const is = (v) => () => v, TOWER = FRONTS[8], SIDE = FRONTS[9];
const CURB = 0.07; // metres: before the houses 2 to 5 the pavement has a second level, so much higher
// How far the pavements go from the fronts, x metres along them: before the houses 1 to 5, before 6 and 7, before the tower and along its side. They end below the kerb stones, 0.33 m from the road.
export const EDGE = (x) => 2.53 + 0.01 * x, EAST_EDGE = (x) => Math.max(3.33 - 0.0063 * x, 2.79 + 0.0215 * x), TOWER_EDGE = is(6.75), SIDE_EDGE = (x) => Math.min(7.43 + 0.0433 * x, 7.85 - 0.1563 * (x - 9.7));
export const ALONG = { west: [-3.25, 41.8], east: [-1, 40.85], tower: [0.1, 31.42], side: [-1.8, 17.5] }; // from where to where along these fronts

// The step down to the tile floor: along the side of the tower to the north, round its cut corner, and along the street to the lane. The pavement slopes up to it, from 0.12 to 0.22 m over
// the ground, and the tiles lie at 0.06 m. In reality the step is 0.19 m high.
const STEP = 4.73, SIDE_STEP = 3.44, HIGH = 0.22, TILES = 0.06;
export const LINE = [place(SIDE, 17.5, SIDE_STEP), [-1755.1, 1501.5], place(TOWER, 31.42, STEP), place(TOWER, 0.1, STEP)];
const away = ([x, z]) => Math.min(...LINE.slice(1).map(([bx, bz], i) => { const [ax, az] = LINE[i], dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * k, z - az - dz * k); }));
const slope = (o) => (x, z) => HIGH - 0.05 * Math.min(2, away(o.at(x, z)));

export function* far(t) {
  const { b, plain } = t, pale = 0xa4a29d, dark = 0x727273, kerb = 0xb0ada5, y = (front) => rise(front, t.ground);
  facing(t, WEST, (o) => {
    const [from, to] = ALONG.west, inside = is(-BACK), wall = is(0);
    b.use(pale, KIND.concrete, { night: 0.36 });
    lay(o, from, 0, wall, EDGE);
    lay(o, 0, o.wide, inside, EDGE);
    lay(o, o.wide, to, wall, EDGE);
    sides(o, from, to, wall, EDGE);
    if (plain) stones(o, from - 0.012, to + 0.012, EDGE);
    // The second level, also below the open shops. The floor of the eating place is a warm brown.
    for (const [x0, x1, color, kind] of [[6.2, 12.4, 0xa39c90, KIND.mosaic], [12.4, 18.55, 0x937d6d, KIND.mosaic], [18.55, o.wide, 0xa29f99, KIND.concrete]]) {
      b.use(color, kind, { night: 0.4 });
      lay(o, x0, x1, inside, wall, UP + CURB, { scale: kind === KIND.mosaic ? 0.5 : 1 });
    }
    b.use(0xabaaa5, KIND.concrete, { night: 0.38 });
    lay(o, 6.2, o.wide, wall, is(0.7), UP + CURB);
    sides(o, 6.2, o.wide, wall, is(0.7), UP + CURB);
    curb(o, [[6.2, -BACK], [6.2, 0]], UP - 0.02, UP + CURB);
  }, y(WEST));
  facing(t, EAST, (o) => {
    const [from, to] = ALONG.east;
    b.use(pale, KIND.concrete, { night: 0.36 });
    lay(o, from, to, is(0), EAST_EDGE);
    // Below the open shops of house 6, a guess, and the pink tiles of the bakery at the corner.
    lay(o, 0, 31.6, is(-BACK), is(0));
    b.use(0xb58f84, KIND.mosaic, { night: 0.42 });
    lay(o, 31.6, o.wide, is(-BACK), is(0), UP, { scale: 0.5 });
    b.use(pale, KIND.concrete, { night: 0.36 });
    sides(o, from, to, is(0), EAST_EDGE);
    if (plain) stones(o, from - 0.012, to + 0.012, EAST_EDGE);
  }, y(EAST));
  yield;
  // The dark pavement across the street, with strips where it was opened and closed again.
  facing(t, TOWER, (o) => {
    const [from, to] = ALONG.tower, step = is(STEP), up = slope(o), here = LINE.map((p) => local(TOWER, p)), [, corner, end] = here, edge = [end[0], TOWER_EDGE()], south = [34.65, 6.76];
    let x = from;
    for (const [x0, x1] of [...ROUGH, [to, to]]) {
      b.use(dark, KIND.concrete, { night: 0.32 });
      lay(o, x, x0, step, TOWER_EDGE, up, { step: 4 });
      if (x1 > x0) {
        b.use(0x5d5d60, KIND.plaster, { night: 0.32 });
        lay(o, x0, x1, step, TOWER_EDGE, up, { scale: 1.6 });
      }
      x = x1;
    }
    // Around the corner to Jalan Hang Kasturi.
    b.use(dark, KIND.concrete, { night: 0.32 });
    patch(o, [end, edge, south, corner], up);
    patch(o, [south, local(TOWER, [-1758.6, 1496.4]), local(TOWER, place(SIDE, ALONG.side[0], SIDE_EDGE(ALONG.side[0]))), corner], up);
    b.use(0x9b9994, KIND.concrete, { night: 0.34 });
    border(o, here, -0.16, 0, (x, z) => up(x, z) + 0.01); // its pale edge at the step
    b.use(0x5a5957, KIND.concrete, { night: 0.3 });
    curb(o, here, TILES - 0.02, (x, z) => up(x, z) + 0.01);
    b.use(kerb, KIND.concrete, { night: 0.3 });
    const kerbs = (x) => (x > 34.6 ? 6.8 : 6.75);
    sides(o, from, 38.1, step, kerbs, up);
    if (plain) stones(o, from, 38.1, kerbs);
    // The tile floor, and at the wall slabs of granite behind a dark line.
    tiled(o, from, 31.35, 1.15, STEP, PILLARS[8].map((x) => x + 0.1 - 1.24));
    b.use(0x8b8e93, KIND.stone, { night: 0.4 });
    lay(o, 0.2, 31.25, is(0), is(1.04), TILES, { scale: [1, 0.67] });
    b.use(0x4c4c4f, KIND.concrete, { night: 0.35 });
    lay(o, 0.2, 31.35, is(1.04), is(1.15), TILES);
    // At the cut corner the tiles lie slanted.
    const s = Math.SQRT1_2;
    b.use(PALE, KIND.mosaic, { night: 0.42 });
    patch(o, [[31.35, STEP], corner, local(TOWER, [-1755.12, 1502.3]), [31.35, 0.99]], TILES, { uv: (x, z) => [(x + z) * s * ALIKE[0], (x - z) * s * ALIKE[1]] });
  }, y(TOWER));
  yield;
  facing(t, SIDE, (o) => {
    const [from, to] = ALONG.side, up = slope(o), step = is(SIDE_STEP);
    b.use(dark, KIND.concrete, { night: 0.32 });
    lay(o, from, to, step, SIDE_EDGE, up);
    b.use(kerb, KIND.concrete, { night: 0.3 });
    sides(o, from, to, step, SIDE_EDGE, up);
    if (plain) stones(o, from, to, SIDE_EDGE);
    const marks = PILLARS[9].map((x) => x - 0.25);
    tiled(o, -1, 0, 0.1, SIDE_STEP, marks);
    tiled(o, 0, to, 0.28, SIDE_STEP, marks);
    b.use(0x857d78, KIND.stone, { night: 0.38 });
    lay(o, 0, to, is(0), is(0.28), TILES);
  }, y(SIDE));
  yield;
  marks(t);
  for (const [front, x, z] of LAMPS) facing(t, front, (o) => lamp(o, x, z));
  const [x, z] = GREY;
  standing(t, x, t.ground(x, z) + UP, z, 0, greyLamp);
}

export function* near(t) {
  if (t.plain) return;
  for (const [x, z] of BOLLARDS) standing(t, x, t.ground(x, z) + UP, z, 0, bollard);
  for (const [x, z] of SQUARE) standing(t, x, t.ground(x, z) + UP, z, 0, squarePost);
  yield;
  const { b } = t;
  facing(t, WEST, (o) => {
    b.use(0x8f8e89, KIND.bumps, { night: 0.38 });
    lay(o, -0.5, 3.2, (x) => EDGE(x) - 0.62, (x) => EDGE(x) - 0.06, UP + 0.01);
    corner(o);
  }, rise(WEST, t.ground));
  facing(t, TOWER, (o) => {
    const up = slope(o);
    b.use(0x8f8e89, KIND.bumps, { night: 0.38 });
    lay(o, 31.25, 34.95, is(6.08), is(6.64), (x, z) => up(x, z) + 0.01);
    // Two lids in the pavement.
    for (const s of [19.05, 24.85]) for (const [x0, x1, z0, z1] of [[-0.4, 0.4, 0.27, 0.29], [-0.4, 0.4, -0.29, -0.27], [-0.4, -0.38, -0.27, 0.27], [0.38, 0.4, -0.27, 0.27]]) {
      b.use(0x3d3d3f, 0, { night: 0.2 });
      patch(o, [[s + x0, 5.6 + z1], [s + x1, 5.6 + z1], [s + x1, 5.6 + z0], [s + x0, 5.6 + z0]], (x, z) => up(x, z) + 0.008);
    }
  }, rise(TOWER, t.ground));
  signal(t);
  yield;
}

// ---------- the tile floor ----------

const PALE = 0xbab2a5, DARK = 0x9f9790, ROW = 0.155, ALIKE = [0.15 / ROW, 0.3 / ROW]; // tiles of 15.5 × 7.75 cm, their long side along the wall: KIND.mosaic has squares of 15 cm
const BANDS = [-7, 1, -5, 3, 0, 8, 10, 3, 14, 1]; // before every pillar there are darker bands across: where each begins, counted in tiles from the wide one, and how many tiles it is wide

// A floor of these tiles from x0 to x1. wide: where the wide band before each pillar begins.
function tiled(o, x0, x1, inner, outer, wide) {
  const { b, plain } = o, cuts = [], [z0, z1] = [is(inner), is(outer)];
  for (const m of [...wide].sort((p, q) => p - q)) for (let i = 0; i < BANDS.length; i += 2) if (!plain || BANDS[i + 1] === 8) cuts.push([m + BANDS[i] * ROW, m + (BANDS[i] + BANDS[i + 1]) * ROW, m]);
  let x = x0, from = cuts[0][2];
  const piece = (a, c, color, m) => {
    if (c - a < 0.01) return;
    b.use(color, KIND.mosaic, { night: 0.42 });
    patch(o, [[a, z1()], [c, z1()], [c, z0()], [a, z0()]], TILES, { uv: (u, v) => [(u - m) * ALIKE[0], v * ALIKE[1]], step: 4 });
  };
  for (const [p, q, m] of cuts) {
    const a = Math.max(p, x0), c = Math.min(q, x1);
    if (c <= a) continue;
    piece(x, a, PALE, from);
    piece(a, c, DARK, m);
    [x, from] = [c, m];
  }
  piece(x, x1, PALE, from);
}

// Strips of rougher, darker asphalt across the pavement before the tower, from where to where along it.
const ROUGH = [[2.05, 3.55], [8.05, 9.45], [15.55, 16.55], [20.75, 21.95], [26.15, 27.45]];

// ---------- on the road ----------

// The crossing at Jalan Hang Kasturi, a smooth pale slab: its middle from kerb to kerb, and half its width.
export const CROSSING = [[-1753.48, 1490.21], [-1753.48, 1496.19]], HALF = 2.35;
// Yellow lines at both kerbs, and white dashes: they do not lie in the middle, but nearer to the tower.
export const YELLOWS = [
  [[-1750.9, 1490.44], [-1713.3, 1490.95]], [[-1707.3, 1490.99], [-1687, 1490.99], [-1670.6, 1491.43]],
  [[-1750.9, 1496.08], [-1720.9, 1496.47]], [[-1715.2, 1496.55], [-1690, 1496.61], [-1670.4, 1497.08]],
];
export const DASHES = Array.from({ length: 14 }, (_, i) => { const x = -1750.3 + i * 5.6; return [[x, 1494.6 + (x + 1750.3) * 0.0105], [x + 1.72, 1494.62 + (x + 1750.3) * 0.0105]]; });
const marks = (t) => onRoad(t, -1712, 1494, ({ b, piece, line }) => {
  const [[x, z0], [, z1]] = CROSSING, n = t.plain ? 1 : 3, strip = (from, to, low, high) => piece([[from, low], [to, low], [to, high], [from, high]], [[from, low], [to, low], [to, high], [from, high]]);
  b.use(0x9d9c99, KIND.concrete, { night: 0.45 });
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) strip(x - HALF + (i * 2 * HALF) / n, x - HALF + ((i + 1) * 2 * HALF) / n, z0 + ((z1 - z0) * j) / 2, z0 + ((z1 - z0) * (j + 1)) / 2);
  b.use(0x39393a, 0, { night: 0.3 }); // the dark joint around it
  for (const k of [-1, 1]) line([x + k * (HALF + 0.03), z0], [x + k * (HALF + 0.03), z1], 0.06, 3);
  b.use(0xb9b8b2, KIND.concrete, { night: 0.45 });
  line([x - HALF - 0.16, z0 + 0.1], [x - HALF - 0.16, z1 - 0.1], 0.13, 3);
  for (const [from, to] of DASHES) line(from, to, 0.11);
  b.use(YELLOW, KIND.concrete, { night: 0.45 });
  for (const way of YELLOWS) for (let i = 1; i < way.length; i++) line(way[i - 1], way[i], 0.16);
});

// ---------- on the pavement ----------

// Round grey posts, 1 m high, at both ends of the crossing.
export const BOLLARDS = [[-1755.05, 1489.58], [-1753.1, 1489.61], [-1754.6, 1496.97], [-1752.6, 1497]];
function bollard(o) {
  const { b } = o, r = 0.052;
  b.use(0x4b535a, KIND.paint, { night: 0.2 }).tube([0, -0.1, 0], [0, 1, 0], r, r, 10, true);
  o.wall(-r, 0, r, 0, -0.5, 1);
  o.wall(0, -r, 0, r, -0.5, 1);
}

// Square dark grey ones at the crossing over Jalan Tun H.S. Lee. Their tops slope to the road.
export const SQUARE = [[-1665.95, 1486.75], [-1665.92, 1485.55], [-1665.9, 1484.35]];
function squarePost(o) {
  const { b } = o, r = 0.095;
  b.use(0x3a3f44, KIND.paint, { night: 0.2 }).box(-r, r, -0.1, 0.94, -r, r, 'xXzZ');
  b.face([[-r, 1, r], [r, 0.94, r], [r, 0.94, -r], [-r, 1, -r]]);
  b.face([[-r, 0.94, r], [r, 0.94, r], [-r, 1, r]]).face([[r, 0.94, -r], [-r, 0.94, -r], [-r, 1, -r]]).face([[-r, 0.94, -r], [-r, 0.94, r], [-r, 1, r], [-r, 1, -r]]);
  o.wall(-r, 0, r, 0, -0.5, 1);
  o.wall(0, -r, 0, r, -0.5, 1);
}

// Red-brown lamps with a ball on top and two arms, one straight over the road and one slanted to the west. Which front they stand at, how far along it, how far from it.
export const LAMPS = [[WEST, 18.9, 2.56], [EAST, 2.7, 3.16], [EAST, 27.5, 3.24]];
function lamp(o, x, z) {
  const { b, plain } = o, y = o.low(x, z) + UP, n = plain ? 5 : 8, paint = () => b.use(0x6b4d47, 0, { night: 0.24 }); // no shiny paint: in the shade it would mirror the blue sky
  paint().tube([x, y - 0.1, z], [x, y + 3.7, z], 0.092, 0.09, n, false).tube([x, y + 3.7, z], [x, y + 7.7, z], 0.066, 0.064, n, false).tube([x, y + 7.7, z], [x, y + 9.82, z], 0.042, 0.04, n, false);
  if (!plain) {
    b.tube([x, y - 0.1, z], [x, y + 0.06, z], 0.17, 0.15, 10, true).tube([x, y + 3.66, z], [x, y + 3.76, z], 0.1, 0.1, n, true).tube([x, y + 7.66, z], [x, y + 7.75, z], 0.078, 0.078, n, true);
    b.tube([x, y + 9.8, z], [x, y + 9.86, z], 0.045, 0.085, n, false).tube([x, y + 9.86, z], [x, y + 9.95, z], 0.085, 0.05, n, true); // the ball
  }
  for (const [dx, dz] of [[0.09, 0.996], [-0.7, 0.714]]) {
    const arm = plain ? [[0, 9], [1.45, 9.32]] : [[0, 9], [0.22, 9.16], [0.55, 9.28], [1.45, 9.32]], at = (d, up, side = 0) => [x + dx * d - dz * side, y + up, z + dz * d + dx * side];
    paint();
    for (let i = 1; i < arm.length; i++) b.beam(at(...arm[i - 1]), at(...arm[i]), 0.045);
    if (!plain) b.beam(at(0, 9.42), at(0.55, 9.29), 0.022);
    // Its flat grey head: a box that gets thinner towards its tip, with the light below.
    const box = (d0, d1, w0, w1, low, high0, high1) => {
      const c = [[d0, w0], [d1, w1]].flatMap(([d, w], i) => [-1, 1].flatMap((k) => [at(d, low, k * w), at(d, i ? high1 : high0, k * w)]));
      const [a, A, e, E, f, F, g, G] = c;
      b.face([A, F, G, E].reverse()).face([a, e, g, f].reverse()).face([a, f, F, A].reverse()).face([e, E, G, g].reverse()).face([a, A, E, e].reverse()).face([f, g, G, F].reverse());
    };
    b.use(0x6a6a6b, 0, { night: 0.3 });
    box(1.42, 2.05, 0.1, 0.13, 9.27, 9.38, 9.33);
    b.use(0xfff2d8, 0, { glow: 0.5 }).face([at(1.62, 9.262, 0.09), at(1.99, 9.262, 0.1), at(1.99, 9.262, -0.1), at(1.62, 9.262, -0.09)]);
  }
  o.wall(x - 0.1, z, x + 0.1, z, y - 1, y + 4);
  o.wall(x, z - 0.1, x, z + 0.1, y - 1, y + 4);
}

// The tall pale grey lamp at the corner of Jalan Hang Kasturi: a high arm to the west over that street, a low one to the east over the tile floor.
export const GREY = [-1756.9, 1497.25];
function greyLamp(o) {
  const { b, plain } = o, n = plain ? 5 : 9, paint = () => b.use(0x85868a, KIND.steel, { night: 0.32 });
  paint().tube([0, -0.1, 0], [0, 3.55, 0], 0.115, 0.115, n, false);
  if (!plain) b.tube([0, -0.1, 0], [0, 0.05, 0], 0.21, 0.21, 8, true).tube([0, 0.05, 0], [0, 0.26, 0], 0.2, 0.125, 8, false).tube([0, 3.55, 0], [0, 3.63, 0], 0.115, 0.07, n, true);
  // Both arms rise side by side out of the thick foot and bend outwards.
  for (const [k, line] of [[1, [[0.05, 3.5], [0.07, 4.05], [0.2, 4.6], [0.48, 5.12], [0.86, 5.45]]], [-1, [[0.05, 3.5], [0.055, 8.3], [0.2, 9], [0.6, 9.5], [1.15, 9.75]]]]) {
    const way = plain ? line.filter((_, i) => i !== 1 || k < 0).filter((_, i) => i % 2 === 0 || i === line.length - 1) : line, [dx, dz] = [0.972 * k, 0.235 * k], at = (d, up, side = 0) => [dx * d - dz * side, up, dz * d + dx * side];
    paint();
    for (let i = 1; i < way.length; i++) b.tube(at(...way[i - 1]), at(...way[i]), 0.052, 0.05, plain ? 4 : 7, false);
    const [d, up] = line.at(-1), slab = [[d - 0.03, 0.09, 0.02], [d + 0.16, 0.14, 0.06], [d + 0.72, 0.11, 0.03]]; // how far out, half its width, half its thickness
    b.use(0x77787c, KIND.steel, { night: 0.3 });
    for (let i = 1; i < slab.length; i++) {
      const [[p, w, h], [q, v, g]] = [slab[i - 1], slab[i]], y = up + 0.02;
      b.face([at(p, y + h, w), at(q, y + g, v), at(q, y + g, -v), at(p, y + h, -w)]).face([at(p, y - h, -w), at(q, y - g, -v), at(q, y - g, v), at(p, y - h, w)]);
      b.face([at(p, y - h, w), at(q, y - g, v), at(q, y + g, v), at(p, y + h, w)]).face([at(q, y - g, -v), at(p, y - h, -w), at(p, y + h, -w), at(q, y + g, -v)]);
    }
    const [q, v, g] = slab[2];
    b.face([at(q, up + 0.02 - g, v), at(q, up + 0.02 - g, -v), at(q, up + 0.02 + g, -v), at(q, up + 0.02 + g, v)]);
    b.use(0xfff2d8, 0, { glow: 0.5 }).face([at(d + 0.26, up - 0.052, -0.09), at(d + 0.62, up - 0.032, -0.08), at(d + 0.62, up - 0.032, 0.08), at(d + 0.26, up - 0.052, 0.09)]);
  }
  o.wall(-0.13, 0, 0.13, 0, -1, 4);
  o.wall(0, -0.13, 0, 0.13, -1, 4);
}

// A post before the corner of house 1 with two boards to the west of it, both read from the street.
function corner(o) {
  const { b } = o, x = -0.27, z = 0.3, y = o.low(x, z) + UP;
  b.use(0xa9acab, KIND.steel, { night: 0.3 }).tube([x, y - 0.1, z], [x, y + 3.05, z], 0.03, 0.03, 7, true);
  o.wall(x - 0.05, z, x + 0.05, z, y - 1, y + 3);
  sign(o, 'oneWay', x - 0.45, x + 0.45, y + 2.36, y + 2.62, { z: z + 0.034, thick: 0.02, frame: 0x24569c, rim: 0.004 });
  sign(o, 'reggae', x - 1.05, x - 0.04, y + 2.68, y + 3.02, { z: z + 0.034, thick: 0.02, frame: 0xa3202a, rim: 0.004 });
}

// The post with the lights at the crossing over Jalan Tun H.S. Lee, red-brown like the lamps, with a grey box. The lights look to the cars that come from the north.
export const SIGNAL = [-1666.35, 1482.9];
function signal(t) {
  const [x, z] = SIGNAL;
  standing(t, x, t.ground(x, z) + UP, z, 0, (o) => {
    const { b } = o;
    b.use(0x45302e, KIND.paint, { night: 0.24 }).tube([0, -0.1, 0], [0, 0.05, 0], 0.24, 0.24, 10, true).tube([0, 0.05, 0], [0, 0.12, 0], 0.17, 0.15, 10, true).tube([0, 0.12, 0], [0, 3.6, 0], 0.085, 0.08, 9, false).tube([0, 3.6, 0], [0, 5.6, 0], 0.06, 0.055, 8, true);
    b.tube([0, 3.55, 0], [0, 3.65, 0], 0.095, 0.095, 9, true);
    b.use(0x8f9290, KIND.paint, { night: 0.3 }).box(-0.24, 0.12, 2.15, 2.72, 0.09, 0.27);
    o.wall(-0.12, 0, 0.12, 0, -1, 4);
    o.wall(0, -0.12, 0, 0.12, -1, 4);
    // Cars come from the north; the number of a lamp is 1 red, 2 amber, 3 green, see KIND.signal in src/world/materials.js.
    beside(o, [0.42, -0.1], [0.1, -0.1], (s) => {
      s.b.use(0x17181a, KIND.paint, { night: 0.2 }).box(0, 0.32, 2.4, 3.42, 0, 0.18);
      for (const [i, [color, n]] of [[0x18ee7c, 3], [0xffa010, 2], [0xff2a16, 1]].entries()) {
        const h = 2.58 + i * 0.33;
        s.b.use(color, KIND.signal, { night: 0.5, tint: n / 255 }).face(Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * 6.2832; return [0.16 + Math.cos(a) * 0.115, h + Math.sin(a) * 0.115, 0.19]; }));
        s.b.use(0x17181a, KIND.paint, { night: 0.2 }).beam([0.03, h + 0.12, 0.27], [0.29, h + 0.12, 0.27], 0.17, 0.02);
      }
    });
  });
}

// ---------- the boards ----------

export const boards = {
  oneWay: {
    w: 256, h: 74,
    paint(g, w, h) {
      g.fillStyle = '#2a62ae'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#eef0f2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 26px Arial, sans-serif';
      g.fillText('JALAN SEHALA', w / 2, 21, w - 16);
      g.fillRect(62, 46, 118, 11);
      g.beginPath(); g.moveTo(180, 38); g.lineTo(204, 51.5); g.lineTo(180, 65); g.fill();
    },
  },
  reggae: {
    w: 256, h: 88,
    paint(g, w, h) {
      g.fillStyle = '#b4202a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f3ece6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 27px Arial, sans-serif';
      g.fillText('REGGAE BAR', w / 2, 18, w - 20);
      g.fillText('CAFE', w / 2, 44, w - 20);
      g.fillRect(28, 66, 120, 7);
      g.beginPath(); g.moveTo(148, 60); g.lineTo(168, 69.5); g.lineTo(148, 79); g.fill();
      g.font = '700 20px Arial, sans-serif';
      g.fillText('100M', 206, 70);
    },
  },
};
