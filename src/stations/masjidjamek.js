// Masjid Jamek from outside: the long white building with the arches that visitors walk past on their way to the mosque, and the red
// brick ground around it. The station and the mosque are built elsewhere (src/transit/masjidjamek.js, src/landmarks/jamek.js).
// The six ways down into the station are in masjidjamek/entrances.js. What was looked at, and what is only a guess: docs/places/masjidjamek.md.

import { KIND, triangles } from '../world/build.js';
import { UP, flat, front, minus, slab } from '../world/fronts.js';
import { BOARDS, entrances } from './masjidjamek/entrances.js';

// Plaster, the dark bands, brick, the dark inside of the arches, paving, its white stripes, the roof, the floor under the arches, the foot.
const WHITE = 0xece9e1, BAND = 0x3f5251, BRICK = 0x8a4333, INSIDE = 0x2a2521, PAVER = 0x7d4638, STRIPE = 0xdcd6c8, ROOF = 0xb3b0a8, FLOOR = 0xaaa59b, FOOT = 0x77726a;

// The building as OpenStreetMap has it (building 581467276): 35 m along its front and 13.6 m deep. `a` runs along the front (east-south-east),
// `d` from the south side to the north side. The small notch at its north-west corner is left out.
const SW = [-1766.4, 941.9], E = [0.9576, 0.2881], N = [0.2881, -0.9576], LONG = 35, DEEP = 13.64;
const at = (a, d) => [SW[0] + a * E[0] + d * N[0], SW[1] + a * E[1] + d * N[1]];
const where = (x, z) => [(x - SW[0]) * E[0] + (z - SW[1]) * E[1], (x - SW[0]) * N[0] + (z - SW[1]) * N[1]];
const corner = { sw: at(0, 0), se: at(LONG, 0), ne: at(LONG, DEEP), nw: at(0, DEEP) };

// Heights above the floor, by eye from one photo: arches, dark band, white wall, dark band, white wall, cornice, low wall. See the notes.
const ARCH = 3.3, BAND1 = [3.3, 3.6], WALL_A = [3.6, 6.2], BAND2 = [6.2, 6.5], WALL_B = [6.5, 7.5], CORNICE = [7.5, 8.0], LIP = [8.0, 8.3];

// The brick ground: the plaza north of the building (the pedestrian area of the map, taken on to the building and to the footway),
// the strip along its south side, and the strip along its east end. Every ring is convex. [x, z] in metres of the world.
const GROUND = [
  [[-1750.9, 899.6], [-1761.9, 908], [-1763.9, 923.8], corner.nw, corner.ne, [-1718, 938.4], [-1713.5, 916]],
  [at(-2, -8), at(LONG + 2.5, -8), at(LONG + 2.5, 0), at(-2, 0)],
  [at(LONG, -8), at(LONG + 9, -8), at(LONG + 9, DEEP), at(LONG, DEEP)],
];

// A pointed arch of half width h that springs at height ys: the points [across, up] from one foot over the top to the other.
// lobes: scallops along each side, bulge: how far they reach out.
function arch(h, ys, steps, lobes = 0, bulge = 0) {
  const half = [];
  for (let i = 1; i <= steps; i++) {
    const k = i / steps, angle = Math.PI - (k * Math.PI) / 3, r = 2 * h + (lobes && i < steps ? bulge * Math.sin(Math.PI * ((k * lobes) % 1)) : 0);
    half.push([h + r * Math.cos(angle), ys + r * Math.sin(angle)]);
  }
  const top = half.pop();
  return [[-h, 0], [-h, ys], ...half, top, ...[...half].reverse().map(([x, y]) => [-x, y]), [h, ys], [h, 0]];
}

// The arches of one side: red brick with a white frame, and a dark recess behind each. depth: how deep the recess is.
function arches(t, w, L, F, depth) {
  const { b, plain } = t, n = Math.max(2, Math.round(L / 2.2)), p = L / n, h = 0.7, f = 0.34, ys = 1.4, lobes = plain ? 0 : 3, steps = plain ? 3 : 9;
  const inner = arch(h, ys, steps, lobes, 0.05), outer = arch(h + f, ys, steps), up = ARCH;
  const middle = (s) => w.at(s, F + ys, -depth / 2);
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * p, P = ([x, y], o = 0) => w.at(c + x, F + y, o);
    const wall = [[-p / 2, 0], ...outer, [p / 2, 0], [p / 2, up], [-p / 2, up]];
    b.use(BRICK, KIND.plain, { night: 0.3 });
    for (const tri of triangles(wall)) flat(b, tri.map((k) => P(wall[k])), w.out);
    b.use(WHITE, KIND.plain, { night: 0.4 });
    for (let k = 1; k < inner.length; k++) flat(b, [P(inner[k - 1], 0.03), P(inner[k], 0.03), P(outer[k], 0.03), P(outer[k - 1], 0.03)], w.out);
    b.use(INSIDE, KIND.plain, { night: 0.2 });
    for (const tri of triangles(inner)) flat(b, tri.map((k) => P(inner[k], -depth)), w.out);
    const centre = middle(c);
    for (let k = 1; k < inner.length; k++) {
      const quad = [P(inner[k - 1]), P(inner[k]), P(inner[k], -depth), P(inner[k - 1], -depth)];
      flat(b, quad, minus(centre, [(quad[0][0] + quad[2][0]) / 2, (quad[0][1] + quad[2][1]) / 2, (quad[0][2] + quad[2][2]) / 2]));
    }
    b.use(FLOOR, KIND.plain, { night: 0.2 });
    flat(b, [P([-h, 0]), P([h, 0]), P([h, 0], -depth), P([-h, 0], -depth)].map(([x, y, z]) => [x, y + 0.02, z]), UP);
  }
}

// Above the arches: dark bands that stand out of the wall, white walls between them, a low wall on top.
function upper(t, w, L, F) {
  const { b } = t;
  b.use(BAND, KIND.plain, { night: 0.3 });
  for (const [[y0, y1], out] of [[BAND1, 0.32], [BAND2, 0.32], [CORNICE, 0.4]]) slab(b, w, -out, L + out, F + y0, F + y1, 0, out);
  b.use(WHITE, KIND.plain, { night: 0.4 });
  for (const [y0, y1] of [WALL_A, WALL_B, LIP]) flat(b, [w.at(0, F + y0), w.at(L, F + y0), w.at(L, F + y1), w.at(0, F + y1)], w.out);
  b.use(FOOT, KIND.plain, { night: 0.2 });
  flat(b, [w.at(0, F - 1), w.at(L, F - 1), w.at(L, F), w.at(0, F)], w.out);
}

// The small spikes on top of the low wall.
function spikes(t, w, L, F) {
  const { b } = t, n = Math.floor(L / 1.1), q = L / n;
  b.use(WHITE, KIND.plain, { night: 0.4 });
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * q, y = F + LIP[1], o = 0.12, apex = w.at(s, y + 0.5, o), feet = [[-0.16, -0.12], [0.16, -0.12], [0.16, 0.12], [-0.16, 0.12]].map(([ds, dop]) => w.at(s + ds, y, o + dop));
    feet.forEach((from, k) => {
      const to = feet[(k + 1) % 4];
      flat(b, [from, to, apex], [(from[0] + to[0]) / 2 - apex[0], 0.3, (from[2] + to[2]) / 2 - apex[2]]);
    });
  }
}

// The part of a convex outline that lies inside another one: both as [a, d] points, the second one counter-clockwise.
function clip(subject, by) {
  let out = subject;
  for (let i = 0; i < by.length && out.length; i++) {
    const [p, q] = [by[i], by[(i + 1) % by.length]], input = out, side = (r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    out = [];
    for (let k = 0; k < input.length; k++) {
      const c = input[k], d = input[(k + 1) % input.length], sc = side(c), sd = side(d);
      if (sc >= 0) out.push(c);
      if (sc >= 0 !== sd >= 0) out.push([c[0] + ((d[0] - c[0]) * sc) / (sc - sd), c[1] + ((d[1] - c[1]) * sc) / (sc - sd)]);
    }
  }
  return out;
}

// Paving that follows the ground, in squares of `cell` metres cut to the outline. Seen in the frame of the building so that the stripes run with it.
function* pave(t, ring, cell, wide) {
  const { b } = t, shape = ring.map(([x, z]) => where(x, z));
  if (shape.reduce((s, p, i) => s + p[0] * shape[(i + 1) % shape.length][1] - shape[(i + 1) % shape.length][0] * p[1], 0) < 0) shape.reverse();
  const as = shape.map((p) => p[0]), ds = shape.map((p) => p[1]), a0 = Math.floor(Math.min(...as) / cell) * cell, d0 = Math.floor(Math.min(...ds) / cell) * cell;
  const lay = (part, up) => part.length > 2 && flat(b, part.map(([a, d]) => { const [x, z] = at(a, d); return [x, t.ground(x, z) + up, z]; }), UP, part);
  const gap = cell * 2, line = (lo, hi) => { const k = Math.ceil(lo / gap) * gap; return k < hi ? k : null; };
  for (let a = a0; a < Math.max(...as); a += cell) {
    for (let d = d0; d < Math.max(...ds); d += cell) {
      b.use(PAVER, KIND.concrete, { night: 0.25 });
      lay(clip([[a, d], [a + cell, d], [a + cell, d + cell], [a, d + cell]], shape), 0.08);
      if (!wide) continue;
      // White stripes, every `gap` metres, both ways.
      const ka = line(a, a + cell), kd = line(d, d + cell);
      b.use(STRIPE, KIND.plain, { night: 0.35 });
      if (ka !== null) lay(clip([[ka - wide / 2, d], [ka + wide / 2, d], [ka + wide / 2, d + cell], [ka - wide / 2, d + cell]], shape), 0.105);
      if (kd !== null) lay(clip([[a, kd - wide / 2], [a + cell, kd - wide / 2], [a + cell, kd + wide / 2], [a, kd + wide / 2]], shape), 0.105);
    }
    yield;
  }
}

// The floor of the arcade: as high as the ground in the middle of the building, a little more.
const floorOf = (t) => (t.ground(...at(LONG / 2, 0)) + t.ground(...at(LONG / 2, DEEP))) / 2 + 0.12;

export default {
  id: 'masjidjamek', x: -1742, z: 927, r: 48,
  bare: [[...at(0, DEEP / 2), ...at(LONG, DEEP / 2), 16]],
  boards: BOARDS,
  entrances, // the six ways down to the Kelana Jaya Line
  *far(t) {
    const F = floorOf(t), { sw, se, ne, nw } = corner, sides = [[front(se, sw), LONG, 1], [front(nw, ne), LONG, 0.25], [front(ne, se), DEEP, 0.25], [front(sw, nw), DEEP, 0.25]];
    for (const [w, L, depth] of sides) {
      arches(t, w, L, F, depth);
      upper(t, w, L, F);
      yield;
    }
    t.b.use(ROOF, KIND.concrete, { night: 0.2 });
    flat(t.b, [sw, se, ne, nw].map(([x, z]) => [x, F + CORNICE[1], z]), UP);
    for (const [[x0, z0], [x1, z1]] of [[sw, se], [se, ne], [ne, nw], [nw, sw]]) t.wall(x0, z0, x1, z1, F - 1, F + 9);
    for (const ring of GROUND) yield* pave(t, ring, t.plain ? 6 : 3, t.plain ? 0.3 : 0.17); // weak devices: bigger squares, fewer stripes
  },
  *near(t) {
    const F = floorOf(t), { sw, se, ne, nw } = corner;
    for (const [w, L] of [[front(se, sw), LONG], [front(nw, ne), LONG], [front(ne, se), DEEP], [front(sw, nw), DEEP]]) {
      if (!t.plain) spikes(t, w, L, F);
      yield;
    }
  },
};
