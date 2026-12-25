// The open shaft between the two platforms of the MRT station Bukit Bintang. The middle of the lower platform is a high room: pale metal
// over the platform doors, two white beams across, ceilings that follow the escalators down on both sides. In its middle one looks up
// through the floor of platform 1. Above platform 1 two openings lead on into the hall. The escalators and stairs are in concourse.js.
// Heights are metres above the lower rails, measured in photos, see docs/places/bukitbintang-platforms.md. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { DOORS, ROOM, at, ramp, range } from './kit.js';
import { CEILINGS, EDGE, FLOORS, OPENINGS, RED, SHAFT } from './plan.js';

const PALE = 0xb8b8b2, WHITE = 0xdedcd6, DARKSTEEL = 0x6f706e, STEEL = 0xa9aaa8, BLACK = 0x0c0c0d, JOINT = 0x4a4946, LAMP = 0xfff8ea;
const LOWER = FLOORS.lower, UPPER = FLOORS.upper, HALL = FLOORS.hall;
export const WALL = 2.1; // how far from the doors the wall above them stands
const LOW = 1.9; // where the low ceiling along the doors ends below it
const TRIM = 0.27; // the steel edge of a floor
const { u0, u1, high } = SHAFT, UNDER = LOWER + CEILINGS.lower;
const [HOLE, STAIRS] = OPENINGS.upper.map((h) => ({ u0: h[0][0], u1: h[1][0], v0: RED, v1: h[2][1] }));
const BEAMS = [[-5.1, -3], [3, 5.1]], BEAM = { low: LOWER + 4.45, high: LOWER + 6.05 };

// Along the slanted ceilings: from the edge of the low ceiling up to the edge of the opening.
const slope = (u) => UNDER + (high - UNDER) * (u < 0 ? (u - u0) / (HOLE.u0 - u0) : (u1 - u) / (u1 - HOLE.u1));

// Thin joints between panels.
const line = (k, make) => { if (k.plain) return; k.b.use(JOINT, KIND.plain, { lit: 0.5 }); make(); };

export function* shaft(k) {
  const { b, g, plain, lit } = k, w = at(WALL), top = (h) => LOWER + h;
  // Above the doors: the edge of the low ceiling, pale panels, a black gap, and dark shiny steel up to the ceiling.
  b.use(STEEL, KIND.steel, { lit });
  k.ceiling(u0, u1, w, at(LOW), top(3.07));
  k.along(u0, u1, top(3.07), top(3.14), at(LOW), DOORS);
  k.shade((u, y) => ramp(y - LOWER, [[3.07, 1.06], [3.6, 0.98], [4.2, 0.92]]), () => {
    b.use(PALE, KIND.paint, { lit });
    k.along(u0, u1, top(3.07), top(4.09), w, ROOM).along(u0, u1, top(4.11), top(4.2), w, ROOM);
  });
  b.use(BLACK, KIND.plain, { lit: 0.3 });
  k.along(u0, u1, top(4.05), top(4.6), w + 0.12, ROOM);
  k.ceiling(u0, u1, w, w + 0.12, top(4.45));
  b.use(PALE, KIND.paint, { lit });
  k.along(u0, u1, top(4.45), top(4.6), w, ROOM);
  yield;
  b.use(DARKSTEEL, KIND.steel, { lit });
  k.shade((u, y) => ramp(y, [[5.6, 1.12], [8, 0.9], [high, 0.78]]), () => { for (const [a, c] of [[5.65, 7.6], [7.6, 9.6], [9.6, high]]) k.along(u0, u1, a, c, w, ROOM); });
  line(k, () => {
    for (const u of range(u0, u1, 0.925)) k.along(u - 0.005, u + 0.005, top(3.07), top(4.2), w - 0.003, ROOM);
    k.along(u0, u1, top(4.6) - 0.012, top(4.6), w - 0.003, ROOM);
  });
  b.use(0x9a9a96, KIND.steel, { lit });
  if (!plain) {
    for (const u of range(u0, u1, 1.24)) k.along(u - 0.008, u + 0.008, 5.65, high, w - 0.004, ROOM);
    for (const y of [7.6, 9.6]) k.along(u0, u1, y - 0.008, y + 0.008, w - 0.004, ROOM);
  }
  yield;
  yield* curtains(k);
  yield* beams(k);

  // The way past the escalators has a flat ceiling high up. At both ends a slanted band leads down to the low ceiling.
  b.use(PALE, KIND.paint, { lit });
  k.ceiling(u0, u1, EDGE, w, high);
  for (const [end, to] of [[u0, 1], [u1, -1]]) {
    const inner = end + to * 0.8, y = UNDER + 1.5;
    b.use(PALE, KIND.steel, { lit });
    flat(b, [[end, UNDER, EDGE], [end, UNDER, w], [inner, y, w], [inner, y, EDGE]], [to, -0.6, 0]);
    k.shade((u, h) => ramp(h, [[y, 1], [high, 0.86]]), () => { b.use(PALE, KIND.paint, { lit }); k.across(inner, y, high, EDGE, w, to); });
    line(k, () => {
      for (const h of range(y, high, 1.2)) k.across(inner + to * 0.003, h - 0.005, h + 0.005, EDGE, w, to);
      k.across(inner + to * 0.003, y, high, (EDGE + w) / 2 - 0.005, (EDGE + w) / 2 + 0.005, to);
    });
    down(k, end + to * 0.4, UNDER + 0.75, (EDGE + w) / 2);
    // Behind the edge of the low ceiling there is nothing to see.
    b.use(BLACK, KIND.plain, { lit: 0.3 });
    k.across(end, top(3.05), top(3.74), at(2.55), at(LOW - 0.02), to);
  }
  yield;

  // The ceilings that follow the escalators: over all lanes in the west, in the east only as far as the stairs.
  for (const [from, to, back] of [[u0, HOLE.u0, STAIRS.v1], [u1, HOLE.u1, RED]]) {
    b.use(PALE, KIND.paint, { lit });
    k.shade((u) => ramp(Math.abs(u), [[5.5, 0.84], [17, 1.02]]), () => { flat(b, [[from, UNDER, back], [from, UNDER, EDGE], [to, high, EDGE], [to, high, back]], [0, -1, 0]); });
    line(k, () => {
      for (const s of [0.25, 0.5, 0.75]) { const u = from + (to - from) * s, y = slope(u) - 0.003, d = 0.006 * Math.sign(to - from); flat(b, [[u - d, y - 0.004, back], [u - d, y - 0.004, EDGE], [u + d, y + 0.004, EDGE], [u + d, y + 0.004, back]], [0, -1, 0]); }
    });
    for (const s of [0.12, 0.37, 0.62, 0.87]) for (const v of back === RED ? [-6.4, -9.2] : [-6.4, -8.1]) down(k, from + (to - from) * s, slope(from + (to - from) * s), v);
    // The wall between this ceiling and the high one beside it.
    b.use(WHITE, KIND.paint, { lit });
    flat(b, [[from, UNDER, EDGE], [to, high, EDGE], [from, high, EDGE]], DOORS);
    yield;
  }
  // The stairs from the middle floor up to platform 1 have a lane of their own beside the red wall.
  b.use(WHITE, KIND.paint, { lit });
  flat(b, [[u0, UNDER, STAIRS.v1], [HOLE.u0, high, STAIRS.v1], [HOLE.u0, UPPER - 0.8, STAIRS.v1], [u0, UPPER - 0.8, STAIRS.v1]], ROOM);
  k.ceiling(STAIRS.u1, HOLE.u0, RED, STAIRS.v1, UPPER - 0.8);
  k.along(STAIRS.u0, STAIRS.u1, UPPER - 3.2, UPPER - TRIM, STAIRS.v1, ROOM);
  k.across(STAIRS.u1, UPPER - 0.8, UPPER - TRIM, RED, STAIRS.v1, -1);
  k.across(u0, UNDER, high + 0.4, RED, STAIRS.v1, 1);
  k.across(HOLE.u0, UPPER - 0.8, UPPER - TRIM, RED, STAIRS.v1, 1);
  b.use(STEEL, KIND.steel, { lit });
  k.along(STAIRS.u0, STAIRS.u1, UPPER - TRIM, UPPER, STAIRS.v1, ROOM);
  k.across(STAIRS.u1, UPPER - TRIM, UPPER, RED, STAIRS.v1, -1);
  k.across(STAIRS.u0, UPPER - TRIM, UPPER, RED, STAIRS.v1, 1);
  yield;
  // The edge of the opening in the floor of platform 1: a steel trim, under it two rows of white panels.
  edge(k, [[HOLE.u0, EDGE], [HOLE.u1, EDGE]], [0, 0, -1], high, UPPER);
  edge(k, [[HOLE.u1, RED], [HOLE.u1, EDGE]], [-1, 0, 0], high, UPPER);
  edge(k, [[HOLE.u0, STAIRS.v1], [HOLE.u0, EDGE]], [1, 0, 0], high, UPPER);
  b.use(STEEL, KIND.steel, { lit });
  k.across(HOLE.u0, UPPER - TRIM, UPPER, RED, STAIRS.v1, 1);
  void g;
}

// A white wall below the edge of a floor, from a to c, that looks towards `to`.
function edge(k, [a, c], to, low, floor) {
  const { b, lit } = k, face = (y0, y1, off = 0) => flat(b, [[a[0] + to[0] * off, y0, a[1] + to[2] * off], [c[0] + to[0] * off, y0, c[1] + to[2] * off], [c[0] + to[0] * off, y1, c[1] + to[2] * off], [a[0] + to[0] * off, y1, a[1] + to[2] * off]], to);
  b.use(WHITE, KIND.paint, { lit });
  k.shade((u, y) => ramp(y, [[low, 0.9], [floor, 1.02]]), () => face(low, floor - TRIM));
  b.use(STEEL, KIND.steel, { lit });
  face(floor - TRIM, floor);
  line(k, () => {
    const m = (low + floor - TRIM) / 2, long = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(long / 1.6));
    face(m - 0.005, m + 0.005, 0.003);
    for (let i = 1; i < n; i++) {
      const p = [a[0] + ((c[0] - a[0]) * i) / n, a[1] + ((c[1] - a[1]) * i) / n], s = [((c[0] - a[0]) / long) * 0.005, ((c[1] - a[1]) / long) * 0.005];
      flat(b, [[p[0] - s[0] + to[0] * 0.003, low, p[1] - s[1] + to[2] * 0.003], [p[0] + s[0] + to[0] * 0.003, low, p[1] + s[1] + to[2] * 0.003], [p[0] + s[0] + to[0] * 0.003, floor - TRIM, p[1] + s[1] + to[2] * 0.003], [p[0] - s[0] + to[0] * 0.003, floor - TRIM, p[1] - s[1] + to[2] * 0.003]], to);
    }
  });
}

// A round lamp set into a ceiling.
function down(k, u, y, v) {
  const { b } = k, r = 0.09, n = k.plain ? 6 : 14, ring = (s, h) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = u + Math.cos(a) * s; return [x, h(x), v + Math.sin(a) * s]; });
  const lean = Math.abs(u) > HOLE.u1 && Math.abs(v) > -EDGE ? (x) => slope(x) : () => y;
  b.use(0xe9e7e0, KIND.plain, { lit: 0.9 });
  flat(b, ring(r + 0.03, (x) => lean(x) - 0.006), [0, -1, 0]);
  b.use(LAMP, KIND.plain, { glow: 1 });
  flat(b, ring(r, (x) => lean(x) - 0.012), [0, -1, 0]);
}

// The two white beams. The stairs turn round on the eastern one: under their landing it is lower, with a thin wall on its west side.
function* beams(k) {
  const { b, plain, lit } = k, w = at(WALL), landing = -7.3;
  for (const [a, c] of BEAMS) {
    const east = a < 0;
    b.use(WHITE, KIND.paint, { lit });
    const faces = (u, to, v0, v1, y1) => {
      b.use(WHITE, KIND.paint, { lit });
      k.shade((p, y) => ramp(y, [[BEAM.low, 1.05], [BEAM.high, 0.94]]), () => k.across(u, BEAM.low, y1, v0, v1, to));
      line(k, () => { for (const v of range(RED, w, 0.885)) if (v > v0 + 0.05 && v < v1 - 0.05) k.across(u + to * 0.003, BEAM.low, y1, v - 0.005, v + 0.005, to); });
    };
    faces(c, 1, RED, w, BEAM.high);
    if (east) {
      faces(a, -1, landing, w, BEAM.high);
      faces(a, -1, RED, landing, FLOORS.middle - 0.23);
      b.use(WHITE, KIND.paint, { lit });
      k.floor(a, c, landing, w, BEAM.high);
      k.floor(c - 0.15, c, RED, landing, BEAM.high);
      k.across(c - 0.15, FLOORS.middle - 0.3, BEAM.high, RED, landing, -1);
      k.along(a, c, FLOORS.middle - 0.3, BEAM.high, landing, ROOM);
    } else {
      faces(a, -1, RED, w, BEAM.high);
      k.floor(a, c, RED, w, BEAM.high);
    }
    yield;
    // The shiny underside with its line of light, and the lamps on the side that one sees first.
    b.use(PALE, KIND.steel, { lit });
    k.ceiling(a, c, RED, w, BEAM.low);
    b.use(LAMP, KIND.plain, { glow: 1 });
    const m = east ? c - 1.2 : c - 1.2;
    k.ceiling(m - 0.05, m + 0.05, RED + 0.4, w - 0.3, BEAM.low - 0.004);
    for (const [u, to] of [[c, 1], [a, -1]]) {
      for (const d of [5.1, 7.8]) {
        if (to < 0 && east && at(d) < landing) continue;
        b.use(LAMP, KIND.plain, { glow: 0.95 });
        const y = (BEAM.low + BEAM.high) / 2, n = plain ? 2 : 6, end = (s) => Array.from({ length: n + 1 }, (_, i) => { const q = Math.PI * (i / n - 0.5) * s; return [at(d) + s * 0.28 + Math.cos(q) * 0.05 * s, y + Math.sin(q) * 0.05]; });
        flat(b, [...end(1), ...end(-1)].map(([v, h]) => [u + to * 0.012, h, v]), [to, 0, 0]);
      }
    }
    yield;
  }
}

// Panes that keep smoke from spreading: along the low ceiling, and across the platform where the smooth ceiling ends.
function* curtains(k) {
  const { b, g, plain, lit } = k, low = LOWER + 2.33, d = at(LOW - 0.04);
  g.use(0x2b3436, KIND.glass, { glow: 0.02, lit: 0.6 });
  flat(g, [[u0, low, d], [u1, low, d], [u1, LOWER + 3.12, d], [u0, LOWER + 3.12, d]], ROOM);
  for (const u of [-22.2, 22.2]) flat(g, [[u, low, RED + 0.1], [u, low, at(0.15)], [u, LOWER + 3.36, at(0.15)], [u, LOWER + 3.36, RED + 0.1]], [1, 0, 0]);
  b.use(STEEL, KIND.steel, { lit });
  b.box(u0, u1, low - 0.05, low, d - 0.02, d + 0.02);
  for (const u of [-22.2, 22.2]) b.box(u - 0.02, u + 0.02, low - 0.05, low, RED + 0.02, at(0.12));
  if (plain) return;
  yield;
  for (const u of range(u0 + 0.6, u1 - 0.6, 1.35)) b.box(u - 0.008, u + 0.008, low, LOWER + 3.12, d - 0.008, d + 0.008, 'xXzZ');
  for (const u of [-22.2, 22.2]) for (const v of range(RED + 0.8, at(0.5), 2.2)) b.box(u - 0.008, u + 0.008, low, LOWER + (v > at(2.4) ? 3.12 : 3.4), v - 0.008, v + 0.008, 'xXzZ');
}

// ---------- platform 1: the railings around the openings, and the openings above it ----------

// A railing of glass between steel posts, from one place to another: a flat rail on the glass, a round one to hold on to, one at the foot.
export function railing(k, [a, v0], [c, v1], F, side = 1) {
  const { b, g, plain, lit } = k, long = Math.hypot(c - a, v1 - v0), du = (c - a) / long, dv = (v1 - v0) / long, nu = -dv * side, nv = du * side;
  const p = (s, y, o = 0) => [a + du * s + nu * o, F + y, v0 + dv * s + nv * o];
  g.use(0x9fb4b4, KIND.glass, { glow: 0.03, lit: 0.6 });
  flat(g, [p(0.04, 0.1), p(long - 0.04, 0.1), p(long - 0.04, 1.08), p(0.04, 1.08)], [nu, 0, nv]);
  b.use(STEEL, KIND.steel, { lit });
  b.beam(p(0, 1.1), p(long, 1.1), 0.05, 0.04);
  b.tube(p(0, 0.92, 0.09), p(long, 0.92, 0.09), 0.021, 0.021, plain ? 4 : 8, false);
  if (!plain) b.tube(p(0, 0.13, 0.07), p(long, 0.13, 0.07), 0.016, 0.016, 6, false);
  const n = Math.max(1, Math.round(long / 1.5));
  for (let i = 0; i <= n; i++) {
    const s = 0.05 + ((long - 0.1) * i) / n;
    for (const o of plain ? [0] : [-0.035, 0.035]) b.beam(p(s + o, 0, 0.03), p(s + o, 1.0, 0.03), 0.012, 0.06);
    if (!plain) b.beam(p(s, 0.92, 0.02), p(s, 0.92, 0.09), 0.02, 0.012);
  }
  k.wall(a, v0, c, v1, F - 0.2, F + 1.2);
}

export function railings(k) {
  const F = UPPER;
  // Around the shaft: the long side, and at both ends as far as no escalator passes there.
  railing(k, [HOLE.u0 - 0.06, EDGE + 0.06], [HOLE.u1 + 0.06, EDGE + 0.06], F, 1);
  railing(k, [HOLE.u0 - 0.06, -7.3], [HOLE.u0 - 0.06, EDGE + 0.06], F, 1);
  railing(k, [HOLE.u1 + 0.06, EDGE - 1.8], [HOLE.u1 + 0.06, RED + 0.05], F, 1);
  // Around the stairs: open where one steps on.
  railing(k, [STAIRS.u0, STAIRS.v1 + 0.06], [STAIRS.u1 + 0.06, STAIRS.v1 + 0.06], F, 1);
  railing(k, [STAIRS.u1 + 0.06, STAIRS.v1 + 0.06], [STAIRS.u1 + 0.06, RED + 0.05], F, 1);
}

// Where the escalators to the hall pass the ceiling of platform 1 it rises in front of the opening, or people would hit their heads.
const LANE = [-7.3, EDGE];
export const RISES = [[-19.5, OPENINGS.hall[0][0][0]], [6.2, OPENINGS.hall[1][0][0]]];
export const ABOVE = [...OPENINGS.hall.map((ring, i) => {
  // The outline of an opening together with its rise: the corner at the lane of the single escalator moves east.
  const [from] = RISES[i], start = ring[0][0];
  return [[start, RED], ring[1], ring[2], ring[3], ring[4], [from, LANE[1]], [from, LANE[0]], [start, LANE[0]]];
})];

export function* openings(k) {
  const { b, lit } = k, low = UPPER + CEILINGS.upper;
  for (const ring of OPENINGS.hall) {
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      if (p[1] === RED && q[1] === RED) continue; // the red wall goes on
      // The inside of the outline lies to the left, the rings run counter-clockwise.
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]), to = [-(q[1] - p[1]) / long, 0, (q[0] - p[0]) / long];
      const east = p[0] === q[0] && p[0] === ring[0][0]; // the side with the rise
      if (!east) edge(k, [p, q], to, low, HALL);
      else {
        edge(k, [[p[0], RED], [p[0], LANE[0]]], to, low, HALL);
        edge(k, [[p[0], LANE[0]], [p[0], LANE[1]]], to, 19.1, HALL);
      }
      yield;
    }
  }
  for (const [a, c] of RISES) {
    b.use(PALE, KIND.paint, { lit });
    flat(b, [[a, low, LANE[0]], [a, low, LANE[1]], [c, 19.1, LANE[1]], [c, 19.1, LANE[0]]], [0, -1, 0]);
    b.use(WHITE, KIND.paint, { lit });
    for (const [v, to] of [[LANE[0], DOORS], [LANE[1], ROOM]]) flat(b, [[a, low, v], [c, low, v], [c, 19.1, v]], to);
  }
}
