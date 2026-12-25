// The things that stand in a ticket hall below the ground, as at the MRT station Bukit Bintang: ticket gates, the round desk for
// questions, ticket machines, columns, vending machines, maps in frames, doors, a kiosk, a shop, and the signs that hang from the ceiling.
// The boards they ask for by themselves are FITTINGS in plates.js. Nothing here needs three.js.
//
// t: what a hall gets, see ../README.md. F: the height of the floor, R: of the ceiling. u, v: a place along the station and across it.
// turn: the way a thing looks: 0 is along u, PI / 2 along v. What stands at a wall has its u, v on that wall, in the middle of its back.
// Those with a star draw in pieces: yield* gateRow(t, F, { ... }). All that is on the left is on the left for who looks at the thing.

import { KIND, cross } from '../../world/build.js';
import { UP, dot, flat, minus, mix } from '../../world/fronts.js';
import { board, standing } from '../parts.js';

export const LIT = 0.84, ON = { lit: LIT };
export const BLACK = 0x17181b, STEEL = 0xcfd5d8, PANE = 0xa9c8d0;
const WHITE = 0xf2f2ee, DARK = 0x2b2e32, WINE = 0x6d1016, WARM = 0xffe3b8;
export const PROUD = 0.012; // so far before a face lies what is on it

// Below the ground the light has no direction, so all upright faces are equally bright. What should look round, or like steel, and every
// edge between two white faces brings its own shades: here for the corners of the last piece, 1 is the colour itself.
function shade(b, ...tones) {
  const from = b.paint.length - tones.length * 4;
  tones.forEach((tone, i) => {
    for (let k = 0; k < 3; k++) b.paint[from + i * 4 + k] = Math.min(255, Math.round(b.color[k] * tone));
  });
}

// A flat piece that looks towards `to`, with a shade for every corner.
export function soft(b, points, to, tones, ways = null) {
  const turned = dot(cross(minus(points[1], points[0]), minus(points[2], points[0])), to) < 0;
  b.face(turned ? [...points].reverse() : points, turned && ways ? [...ways].reverse() : ways);
  shade(b, ...(turned ? [...tones].reverse() : tones));
}

// A box as in Build. Its front and back (along x) are lighter than its sides, and all are darker towards the floor.
const TONE = { x: 0.95, X: 1, z: 0.86, Z: 0.9 };
export function block(b, x0, x1, y0, y1, z0, z1, sides = 'xXYzZ', low = 0.92) {
  for (const s of sides) {
    b.box(x0, x1, y0, y1, z0, z1, s);
    const k = TONE[s];
    if (k) shade(b, k * low, k * low, k, k);
  }
}

// A piece that looks ahead, along x.
export const pad = (b, x, y0, y1, z0, z1) => b.box(x, x, y0, y1, z0, z1, 'X');

// White glossy panels on an upright wall from p to q, both [x, z], that looks towards `to`. Between them are thin joints, one of them as
// high as everywhere in this hall. Through a joint one sees what is behind the panels, so that has to be dark.
export const JOINT = 2.5;
const GAP = 0.006, rise = (h) => mix(0.88, 1, Math.min(1, h / 1.6));
function panels(o, p, q, to, low, high, tone = 1, every = 1.1) {
  const { b, plain } = o, l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = plain ? 1 : Math.max(1, Math.round(l / every)), at = (s, y) => [mix(p[0], q[0], s), y, mix(p[1], q[1], s)];
  b.use(WHITE, KIND.paint, ON);
  for (const [y0, y1] of plain || low > JOINT - 0.2 || high < JOINT + 0.1 ? [[low, high]] : [[low, JOINT - GAP], [JOINT + GAP, high]]) {
    for (let i = 0; i < n; i++) {
      const s0 = i / n + (i ? GAP / l : 0), s1 = (i + 1) / n - (i < n - 1 ? GAP / l : 0), [d, c] = [rise(y0) * tone, rise(y1) * tone];
      soft(b, [at(s0, y0), at(s1, y0), at(s1, y1), at(s0, y1)], to, [d, d, c, c]);
    }
  }
}

// Pieces in one colour out of the picture of all boards: the colour at x, y of a board, both from 0 to 1. They are as bright as the board,
// and what hangs fades out as a whole.
const spot = ([x0, y0, x1, y1, sheet], x, y) => { const p = mix(x0, x1, x), q = mix(y0, y1, y); return [p, q, p, q, sheet]; };
const put = (o, part, ...corners) => o.signs.add(corners.map((p) => o.move(...p)), part);
function cased(o, part, x0, x1, y0, y1, z0, z1, ends = true) {
  put(o, part, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  put(o, part, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
  put(o, part, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  put(o, part, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  if (!ends) return;
  put(o, part, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  put(o, part, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
}

// A part of the picture of all boards without its outermost dots: there the next board, or nothing, mixes in.
const inner = ([x0, y0, x1, y1, sheet]) => [mix(x0, x1, 0.004), mix(y0, y1, 0.02), mix(x1, x0, 0.004), mix(y1, y0, 0.02), sheet];

// People bump into all four sides of a box.
export function around(o, x0, x1, z0, z1, high) {
  for (const z of [z0, z1]) o.wall(x0, z, x1, z, -0.2, high);
  for (const x of [x0, x1]) o.wall(x, z0, x, z1, -0.2, high);
}

// ---------- ticket gates ----------

const GATE = { long: 0.75, half: 0.14, free: 0.87, wide: 1.3 }; // half the length and half the width of a machine; the width of a lane

// Where the machines and the lanes of a row of gates are that fills the hall from v0 to v1. wide: the ends ('v0', 'v1') that begin with a
// lane for wheelchairs. Gives { posts: [v, ...], lanes: [{ v, half, wide }, ...] }, all from v0 to v1. What is left over goes to the normal lanes.
export function lanesOf({ v0, v1, wide = [] }) {
  const thick = GATE.half * 2, first = wide.includes('v0'), last = wide.includes('v1'), broad = first + last;
  const left = v1 - v0 - thick - broad * (GATE.wide + thick), n = Math.max(broad ? 0 : 1, Math.floor(left / (GATE.free + thick) + 1e-6));
  const usual = n ? left / n - thick : 0, large = n ? GATE.wide : GATE.wide + left / broad;
  const posts = [v0 + GATE.half], lanes = [];
  for (let i = 0; i < n + broad; i++) {
    const here = (first && i === 0) || (last && i === n + broad - 1), half = (here ? large : usual) / 2, v = posts[i] + GATE.half + half;
    lanes.push({ v, half, wide: here });
    posts.push(v + half + GATE.half);
  }
  return { posts, lanes };
}

// The top of a machine from one end to its middle, [x, y], and its shades: a long flat arch that is rounded down at the end. On the slope between
// the end and x = OPEN lies the black reader. Below the arch the middle of the machine is open: one looks through it, between two tubes.
// Every point also knows which way it looks, [x, y]: light runs over the arch without edges.
const bent = (curve) => curve.map((c, i) => {
  if (!i || i === curve.length - 1) return [...c, i ? 0 : 1, i ? 1 : 0];
  const dx = curve[i - 1][0] - curve[i + 1][0], dy = curve[i + 1][1] - curve[i - 1][1], l = Math.hypot(dx, dy);
  return [...c, dy / l, dx / l];
});
const ARCH = bent([[0.75, 0.7, 0.9], [0.739, 0.772, 1.0], [0.704, 0.832, 1.06], [0.64, 0.874, 1.04], [0.42, 0.935, 0.98], [0.3, 0.959, 0.95], [0, 0.99, 0.92]]);
const COARSE = bent([[0.75, 0.72, 0.9], [0.64, 0.874, 1.1], [0.3, 0.959, 0.95], [0, 0.99, 0.92]]);
const OPEN = 0.3, BAND = 0.075, SILL = 0.17, YELLOWISH = 0xe8a02c, GREEN = 0x46e07c, BRUSHED = 0xa3a8ab; // brushed steel is much darker than paint

// One machine. ends: what is on its end against x and on its end along x: null, or { wide: it is for wheelchairs }.
// flaps: how long the flap on its left and on its right side is, or 0. metal: where the outside of its steel is drawn, on strong devices a
// surface that mirrors. That costs, so all else is drawn as usual.
function machine(o, ends, flaps) {
  const { b, g, plain, metal } = o, { long, half } = GATE, rim = 0.045, curve = plain ? COARSE : ARCH, steel = (to = metal) => to.use(BRUSHED, KIND.steel, ON);
  const turn = b.move ?? ((...p) => p), [ox, oy, oz] = turn(0, 0, 0), way = (x, y) => { const p = turn(x, y, 0); return [p[0] - ox, p[1] - oy, p[2] - oz]; };
  b.use(BLACK, KIND.paint, ON).box(-long + 0.04, long - 0.04, 0, 0.07, -half + 0.03, half - 0.03, 'xXzZ');
  ends.forEach((end, e) => {
    const k = e ? 1 : -1;
    const across = (hex, kind, p, q, z0, z1) => soft((hex === BLACK ? b : metal).use(hex, kind, ON), [[k * p[0], p[1], z0], [k * p[0], p[1], z1], [k * q[0], q[1], z1], [k * q[0], q[1], z0]], [k * 0.3, 1, 0], hex === BLACK ? [1, 1, 1.5, 1.5] : [p[2], p[2], q[2], q[2]], [p, p, q, q].map((c) => way(k * c[3], c[4])));
    for (let i = 1; i < curve.length; i++) {
      const p = curve[i - 1], q = curve[i], reader = end && p[0] <= 0.64 && q[0] >= OPEN, over = !plain && p[0] <= OPEN;
      across(reader ? BLACK : BRUSHED, reader ? KIND.screen : KIND.steel, p, q, reader ? rim - half : -half, reader ? half - rim : half);
      if (reader) for (const s of [-1, 1]) across(BRUSHED, KIND.steel, p, q, s * (half - rim), s * half);
      if (!over) continue;
      for (const s of [-1, 1]) soft(steel(), [[k * p[0], p[1] - BAND, s * half], [k * q[0], q[1] - BAND, s * half], [k * q[0], q[1], s * half], [k * p[0], p[1], s * half]], [0, 0, s], [0.86, 0.86, 0.95, 0.95]);
      soft(steel(b), [[k * p[0], p[1] - BAND, -half], [k * p[0], p[1] - BAND, half], [k * q[0], q[1] - BAND, half], [k * q[0], q[1] - BAND, -half]], [0, -1, 0], [0.5, 0.5, 0.5, 0.5]);
    }
    const outer = plain ? curve : curve.filter(([x]) => x >= OPEN), low = plain ? 0.6 : 0.72;
    for (const s of [-1, 1]) soft(steel(), [[k * outer.at(-1)[0], 0.07, s * half], [k * long, 0.07, s * half], ...outer.map(([x, y]) => [k * x, y, s * half])], [0, 0, s], [low, low, ...outer.map(() => 0.93)]);
    soft(steel(), [[k * long, 0.07, -half], [k * long, 0.07, half], [k * long, curve[0][1], half], [k * long, curve[0][1], -half]], [k, 0, 0], [0.7, 0.7, 1, 1]);
    if (!plain) {
      const top = 0.959 - BAND;
      soft(steel(b), [[k * OPEN, SILL, -half], [k * OPEN, SILL, half], [k * OPEN, top, half], [k * OPEN, top, -half]], [-k, 0, 0], [0.55, 0.55, 0.75, 0.75]);
      b.tube([k * 0.07, SILL, 0], [k * 0.07, 0.99 - BAND, 0], 0.021, 0.021, 7, false);
      // A thin joint where the arch begins, and the glass that closes the opening.
      b.use(BLACK, KIND.paint, ON);
      flat(b, [[k * 0.302, 0.9605, -half], [k * 0.302, 0.9605, half], [k * 0.294, 0.9625, half], [k * 0.294, 0.9625, -half]], UP);
      for (const s of [-1, 1]) b.box(Math.min(k * 0.294, k * 0.302), Math.max(k * 0.294, k * 0.302), 0.09, 0.956, s * (half + 0.0035), s * (half + 0.0035), s > 0 ? 'Z' : 'z');
    }
    if (!end) return;
    // On the black slope: nearer to the person a red slot and the rings for the card, above them the screen with an arrow.
    const on = (x) => { const i = curve.findIndex((c) => c[0] <= x), [p, q] = [curve[i - 1], curve[i]]; return mix(p[1], q[1], (x - p[0]) / (q[0] - p[0])) + PROUD; };
    const lie = (x0, x1, z0, z1, up = 0) => flat(b, [[k * x0, on(x0) + up, k * z0], [k * x0, on(x0) + up, k * z1], [k * x1, on(x1) + up, k * z1], [k * x1, on(x1) + up, k * z0]], UP);
    b.use(YELLOWISH, KIND.screen, { glow: 0.5 });
    lie(0.43, 0.33, -0.07, 0.07);
    b.use(0xc8140e, KIND.screen, { glow: 0.45 });
    lie(0.585, 0.485, 0.045, 0.07);
    if (!plain) {
      const ring = (r, n, up) => flat(b, Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2, x = 0.535 + Math.cos(a) * r; return [k * x, on(x) + up, k * (Math.sin(a) * r - 0.025)]; }), UP);
      for (const [i, r] of [0.052, 0.043, 0.03, 0.021].entries()) { b.use(i % 2 ? BLACK : 0x7d8286, KIND.screen, ON); ring(r, 12, 0.004 * i); }
      b.use(0x4a3a18, KIND.screen, ON);
      lie(0.405, 0.38, -0.008, 0.008, 0.008);
      flat(b, [[k * 0.38, on(0.38) + 0.008, k * 0.024], [k * 0.38, on(0.38) + 0.008, -k * 0.024], [k * 0.352, on(0.352) + 0.008, 0]], UP);
    }
    // On the end an arrow into the lane, and the sign of the wide lane.
    const x = k * (long + PROUD), x1 = x + k * PROUD, aslant = ([z, y]) => [x1, 0.555 - (z + y) * Math.SQRT1_2, k * (y - z) * Math.SQRT1_2];
    b.use(BLACK, KIND.screen, ON);
    flat(b, [[x, 0.47, -0.085], [x, 0.47, 0.085], [x, 0.64, 0.085], [x, 0.64, -0.085]], [k, 0, 0]);
    b.use(GREEN, KIND.screen, { glow: 0.85 });
    flat(b, [[-0.055, 0.005], [0.055, 0.005], [0, 0.07]].map(aslant), [k, 0, 0]);
    flat(b, [[-0.02, -0.06], [0.02, -0.06], [0.02, 0.005], [-0.02, 0.005]].map(aslant), [k, 0, 0]);
    if (end.wide) board(o, 'wheelchair', [[x, 0.2, k * 0.11], [x, 0.2, -k * 0.11], [x, 0.42, -k * 0.11], [x, 0.42, k * 0.11]]);
  });
  if (!plain) {
    for (const s of [-1, 1]) soft(steel(), [[-OPEN, 0.07, s * half], [OPEN, 0.07, s * half], [OPEN, SILL, s * half], [-OPEN, SILL, s * half]], [0, 0, s], [0.72, 0.72, 0.8, 0.8]);
    soft(steel(), [[-OPEN, SILL, -half], [OPEN, SILL, -half], [OPEN, SILL, half], [-OPEN, SILL, half]], [0, 1, 0], [0.8, 0.8, 0.8, 0.8]);
    g.use(0x8fb5ad, KIND.glass, { glow: 0.04, lit: LIT });
    for (const s of [-1, 1]) g.face([[-OPEN, SILL, s * (half - 0.03)], [OPEN, SILL, s * (half - 0.03)], [OPEN, 0.959 - BAND, s * (half - 0.03)], [-OPEN, 0.959 - BAND, s * (half - 0.03)]]);
  }
  // The glass flaps stand open: turned back along the machine. Their edges shine a little.
  flaps.forEach((l, e) => {
    if (!l) return;
    const s = e ? 1 : -1, z = (x) => s * (half + 0.022 + (x / l) * 0.034), top = 1.1, low = 0.2, ring = [[0, low], [l, low], [l, top - 0.12], [l - 0.09, top], [0, top]];
    g.use(0x9fd3c0, KIND.glass, { glow: 0.16, lit: LIT }).face(ring.map(([x, y]) => [x + 0.02, y, z(x)]));
    if (plain) return;
    b.use(0xb4ead0, 0, { glow: 0.2, lit: LIT });
    for (let i = 2; i < ring.length; i++) {
      const [p, q] = [ring[i - 1], ring[i]], at = ([x, y], w) => [x + 0.022, y + 0.002, z(x) + w];
      flat(b, [at(p, -0.01), at(p, 0.01), at(q, 0.01), at(q, -0.01)], [q[1] - p[1], p[0] - q[0], 0]);
    }
    // What holds it to the tube, at its foot and near its top.
    steel(b);
    for (const y of [0.26, 0.84]) b.box(0.05, 0.09, y, y + 0.05, Math.min(s * (half + 0.004), s * (half + 0.034)), Math.max(s * (half + 0.004), s * (half + 0.034)), s > 0 ? 'xXyYZ' : 'xXyYz');
  });
  around(o, -long, long, -half, half, 1.2);
}

// A row of ticket gates across the hall, at u, from v0 to v1. wide: as in lanesOf(). Whoever comes has their reader on the right.
export function* gateRow(t, F, { u, v0, v1, wide = [] }) {
  const { posts, lanes } = lanesOf({ v0, v1, wide }), flap = (l) => (l ? Math.min(0.62, l.half * 0.94) : 0), own = { ...t, b: t.own ?? t.b };
  for (let i = 0; i < posts.length; i++) {
    const left = lanes[i - 1], right = lanes[i], end = (l) => l && { wide: l.wide };
    standing(t, u, F, posts[i], 0, (o) => standing(own, u, F, posts[i], 0, ({ b: metal }) => machine({ ...o, metal }, [end(left), end(right)], [flap(left), flap(right)])));
    if (i % 2) yield;
  }
}

// ---------- the desk for questions ----------

// How bright a round glossy front is, seen from its middle: a from -PI / 2 to PI / 2. Two of the lines of light mirror in it.
const bulge = (a) => 0.82 + 0.14 * Math.cos(a) + 0.09 * Math.exp(-(((a - 0.52) / 0.16) ** 2)) + 0.07 * Math.exp(-(((a + 0.4) / 0.13) ** 2));

// The numbers of a red clock, looking along x: [which of its seven lines are on], with the width w and the height h.
const LINES = [[0, 1, 1, 1], [1, 0.5, 1, 1], [1, 0, 1, 0.5], [0, 0, 1, 0], [0, 0, 0, 0.5], [0, 0.5, 0, 1], [0, 0.5, 1, 0.5]]; // from [z, y] to [z, y]
const NUMBERS = { 0: '012345', 1: '12', 2: '01346', 3: '01236', 4: '1256', 5: '02356', 6: '023456', 7: '012', 8: '0123456', 9: '012356' };
function digits(b, text, x, y, z, w, h) {
  const d = h * 0.07;
  for (const c of text) {
    if (c === ':') for (const k of [0.3, 0.7]) flat(b, [[x, y + h * k - d, z - d], [x, y + h * k - d, z + d], [x, y + h * k + d, z + d], [x, y + h * k + d, z - d]], [1, 0, 0]);
    else for (const i of NUMBERS[c]) {
      const [z0, y0, z1, y1] = LINES[i], up = z0 === z1; // who looks at it has the beginning on the left, where z is higher
      const p = [z - z0 * w, y + y0 * h], q = [z - z1 * w, y + y1 * h], lo = Math.min(p[1], q[1]), hi = Math.max(p[1], q[1]);
      if (up) flat(b, [[x, lo + d, p[0] - d], [x, lo + d, p[0] + d], [x, hi - d, p[0] + d], [x, hi - d, p[0] - d]], [1, 0, 0]);
      else flat(b, [[x, lo - d, z - w + d], [x, lo - d, z - d], [x, lo + d, z - d], [x, lo + d, z - w + d]], [1, 0, 0]);
    }
    z -= c === ':' ? w * 0.7 : w * 1.6;
  }
}

// The round desk for questions: a half round white front with a black top, glass above it and a lit white band with the board `name`.
// Its flat back stands at a wall, with u, v in the middle. r: how far it reaches, at least 1.5. wide: metres of the board, which is 0.45 high.
export function* counter(t, F, R, { u, v, r = 2.6, turn, name = 'desk', wide = 3 }) {
  const { plain } = t, n = plain ? 8 : 24, high = R - F, top = Math.min(2.85, high - 0.08), low = top - 0.55, eave = low - 0.1;
  const here = (make) => standing(t, u, F, v, turn, make), angle = (i) => (i / n - 0.5) * Math.PI;
  const at = (a, q, y) => [q * Math.cos(a), y, q * Math.sin(a)];
  // Upright pieces around the middle, from q0 metres off at y0 to q1 at y1. Level ones, that look up or down.
  const round = (b, q0, y0, y1, tone = 1, q1 = q0, from = -9, to = 9) => {
    for (let i = 0; i < n; i++) {
      const [a, c] = [angle(i), angle(i + 1)], m = (a + c) / 2;
      if (m > from && m < to) soft(b, [at(a, q0, y0), at(c, q0, y0), at(c, q1, y1), at(a, q1, y1)], [Math.cos(m), 0, Math.sin(m)], [bulge(a) * tone * 0.93, bulge(c) * tone * 0.93, bulge(c) * tone, bulge(a) * tone]);
    }
  };
  const level = (b, q0, q1, y, dir = 1, from = -9, to = 9) => {
    for (let i = 0; i < n; i++) {
      const [a, c] = [angle(i), angle(i + 1)], m = (a + c) / 2;
      if (m > from && m < to) flat(b, [at(a, q0, y), at(c, q0, y), at(c, q1, y), at(a, q1, y)], [0, dir, 0]);
    }
  };
  const body = r - 0.2, edge = r - 0.1, pane = r - 0.36, band = r - 0.13, shelf = 0.66; // half the angle of the lower shelf
  here((o) => {
    const { b } = o;
    b.use(BLACK, KIND.paint, ON);
    round(b, body - 0.06, 0, 0.14);
    b.use(WHITE, KIND.paint, ON);
    round(b, body, 0.14, 0.98);
    b.use(BLACK, KIND.paint, ON);
    round(b, edge, 0.98, 1.05, 1.3);
    level(b, pane - 0.22, edge, 1.05);
    // A lower shelf in the middle, for people who sit.
    round(b, r - 0.04, 0.7, 0.75, 1.3, r - 0.04, -shelf, shelf);
    level(b, body, r - 0.04, 0.75, 1, -shelf, shelf);
    if (!plain) {
      for (let i = 3; i < n; i += 3) { // thin joints between its panels
        const a = angle(i), d = 0.004 / body;
        soft(b, [at(a - d, body + PROUD, 0.14), at(a + d, body + PROUD, 0.14), at(a + d, body + PROUD, 0.98), at(a - d, body + PROUD, 0.98)], at(a, 1, 0), [2.4, 2.4, 2.4, 2.4]);
      }
    }
  });
  yield;
  here((o) => {
    const { b, g } = o;
    g.use(PANE, KIND.glass, { glow: 0.03, lit: LIT });
    for (let i = 0; i < n; i++) g.face([at(angle(i), pane, 1.05), at(angle(i + 1), pane, 1.05), at(angle(i + 1), pane, eave), at(angle(i), pane, eave)]);
    b.use(STEEL, KIND.steel, ON);
    round(b, pane + 0.02, eave, low, 0.9);
    for (let i = 0; i <= n; i += plain ? 2 : 3) {
      const a = Math.max(angle(0) + 0.012, Math.min(angle(n) - 0.012, angle(i))), [x, , z] = at(a, pane + 0.005, 0);
      b.box(Math.max(0.01, x - 0.018), x + 0.018, 1.05, eave, z - 0.018, z + 0.018, 'xXzZ');
    }
    // The band is a lamp behind white glass, between two dark edges. Above it a dark collar reaches up to the ceiling, or, where that is higher,
    // the desk has a flat roof.
    b.use(DARK, KIND.paint, ON);
    round(b, band - 0.02, low - 0.03, low, 1);
    round(b, band - 0.02, top, top + 0.03, 1);
    level(b, pane, band - 0.02, low - 0.03, -1);
    if (high < top + 0.35) {
      level(b, r * 0.7, band - 0.02, top + 0.03);
      if (high > top + 0.04) round(b, r * 0.8, top + 0.03, high, 0.9);
    } else flat(b, Array.from({ length: n + 1 }, (_, i) => at(angle(i), band - 0.02, top + 0.03)), UP);
    // Its name, bent around the band: one piece on every flat part of it. The band itself has the ground of this board, from beside its corner.
    const far = wide / 2 / band, step = Math.PI / n, cuts = [far, ...Array.from({ length: n + 1 }, (_, i) => angle(n - i)).filter((a) => Math.abs(a) < far - 1e-6), -far], [x0, y0, x1, y1, sheet] = inner(o.part(name));
    const on = (a, side, y) => { const m = (Math.floor(side / step) + 0.5) * step; return at(a, ((band + PROUD) * Math.cos(step / 2)) / Math.cos(a - m), y); };
    const plain1 = spot([x0, y0, x1, y1, sheet], 0.015, 0.14);
    for (let i = 0; i < n; i++) put(o, plain1, at(angle(i + 1), band, low), at(angle(i), band, low), at(angle(i), band, top), at(angle(i + 1), band, top));
    for (let i = 1; i < cuts.length; i++) {
      const [a, c] = [cuts[i - 1], cuts[i]], m = (a + c) / 2, s = (q) => mix(x0, x1, (far - q) / (far * 2));
      put(o, [s(a), y0, s(c), y1, sheet], on(a, m, low + 0.05), on(c, m, low + 0.05), on(c, m, top - 0.05), on(a, m, top - 0.05));
    }
  });
  yield;
  // The room inside: warm light, a pale wall with a cupboard, a clock, a desk with two screens. Nobody is there.
  here((o) => {
    const { b } = o, w = pane - 0.05;
    b.use(0xf6e7cd, KIND.paint, { lit: LIT, glow: 0.1 });
    soft(b, [[0.03, 0, -w], [0.03, 0, w], [0.03, eave, w], [0.03, eave, -w]], [1, 0, 0], [0.8, 0.8, 1, 1]);
    b.use(WARM, 0, { glow: 0.62 });
    flat(b, [[0.02, eave + 0.02, -w], ...Array.from({ length: n + 1 }, (_, i) => at(angle(i) * 0.985, w, eave + 0.02)), [0.02, eave + 0.02, w]], [0, -1, 0]);
    if (plain) return;
    b.use(0xc9b99c, KIND.paint, ON);
    level(b, pane - 0.75, pane - 0.24, 0.76);
    b.use(DARK, KIND.paint, ON);
    round(b, pane - 0.75, 0.2, 0.76, 0.9);
    for (const a of [-0.52, 0.42]) standing(o, ...at(a, pane - 0.5, 0.77), a, (s) => { // their backs look at the people
      s.b.use(DARK, KIND.paint, ON);
      block(s.b, -0.025, 0.02, 0.14, 0.5, -0.29, 0.29);
      s.b.box(-0.02, 0.01, 0, 0.14, -0.04, 0.04, 'xXzZ').box(-0.1, 0.1, 0, 0.012, -0.13, 0.13, 'xXYzZ');
    });
    if (r < 2) return; // a small desk has no room for the rest
    b.use(0xd9cdb8, KIND.paint, ON);
    block(b, 0.04, 0.45, 0, 0.86, -1.7, 0.2, 'XYzZ');
    b.use(0x8d8474, KIND.paint, ON);
    for (const z of [-1.07, -0.43]) b.box(0.45, 0.45 + PROUD, 0.06, 0.8, z - 0.006, z + 0.006, 'X');
    b.use(0x101114, KIND.paint, ON);
    block(b, 0.04, 0.09, 1.66, 1.92, 0.42, 1.26);
    b.use(0xff2a1c, 0, { glow: 0.9 });
    digits(b, '10:08', 0.09 + PROUD, 1.71, 1.19, 0.1, 0.16);
  });
  // Eight short walls around it, and one behind it.
  here((o) => {
    const q = (r - 0.05) / Math.cos(Math.PI / 16), c = Array.from({ length: 9 }, (_, i) => at((i / 8 - 0.5) * Math.PI, q, 0));
    for (let i = 1; i < 9; i++) o.wall(c[i - 1][0], c[i - 1][2], c[i][0], c[i][2], -0.2, top);
    o.wall(0, -q, 0, q, -0.2, top);
  });
}

// ---------- columns ----------

// A white column, long along u: glossy panels on a black foot, with a thin dark joint, and on its two short sides a dark red stripe.
export function column(t, F, R, { u, v, long = 1.9, wide = 0.9 }) {
  standing(t, u, F, v, 0, (o) => {
    const { b, plain } = o, a = long / 2, c = wide / 2, high = R - F, red = 0.225; // red: half the width of the stripe
    b.use(BLACK, KIND.paint, ON).box(-a + 0.02, a - 0.02, 0, high, -c + 0.02, c - 0.02, 'xXzZ'); // the foot, and behind the joints
    for (const k of [-1, 1]) {
      panels(o, [-a, k * c], [a, k * c], [0, 0, k], 0.2, high, 0.9, 0.95);
      panels(o, [k * a, -c], [k * a, -red - GAP], [k, 0, 0], 0.2, high);
      panels(o, [k * a, red + GAP], [k * a, c], [k, 0, 0], 0.2, high);
      b.use(WINE, KIND.paint, ON);
      for (const [y0, y1] of plain || high < JOINT + 0.1 ? [[0.2, high]] : [[0.2, JOINT - GAP], [JOINT + GAP, high]]) {
        soft(b, [[k * a, y0, -red], [k * a, y0, red], [k * a, y1, red], [k * a, y1, -red]], [k, 0, 0], [rise(y0), rise(y0), rise(y1), rise(y1)]);
      }
    }
    around(o, -a, a, -c, c, high);
  });
}

// ---------- ticket machines ----------

const BLUE = 0x2b7be0;

// One ticket machine, its front around z: a dark frame, a steel body, a blue screen, slots for notes, coins and cards, and a tray.
function ticketMachine(o, z) {
  const { b, plain } = o, at = (x, y0, y1, a, c) => pad(b, x, y0, y1, z - c, z - a); // a to c: from left to right, 0 in the middle
  const steel = (y0, y1, low, top) => { at(PROUD, y0, y1, -0.405, 0.405); shade(b, low, low, top, top); };
  b.use(0x1b1d20, KIND.paint, ON);
  if (plain) {
    at(0, 0.1, 1.9, -0.455, 0.455);
    b.use(STEEL, KIND.steel, ON);
    steel(0.1, 1.82, 0.7, 0.98);
    b.use(BLUE, KIND.screen, { glow: 0.7 });
    at(PROUD * 2, 1.2, 1.6, -0.27, 0.27);
    b.use(BLACK, KIND.paint, ON);
    return void at(PROUD * 2, 0.5, 0.72, -0.2, 0.2);
  }
  for (const k of [-1, 1]) block(b, 0, 0.05, 0.1, 1.9, z + k * 0.43 - 0.025, z + k * 0.43 + 0.025, 'XzZ');
  b.box(0, 0.05, 1.82, 1.9, z - 0.405, z + 0.405, 'XyY');
  b.use(STEEL, KIND.steel, ON);
  steel(0.1, 0.44, 0.62, 0.74);
  steel(0.45, 0.84, 0.76, 0.86);
  steel(0.84, 1.82, 0.94, 1.02);
  b.use(0x0e1013, KIND.screen, ON);
  block(b, PROUD, 0.04, 1.15, 1.65, z - 0.32, z + 0.32, 'XyYzZ', 1);
  b.use(BLUE, KIND.screen, { glow: 0.72 });
  at(0.052, 1.2, 1.6, -0.275, 0.275);
  shade(b, 0.8, 0.8, 1.15, 1.15);
  b.use(0xe9f5ff, KIND.screen, { glow: 0.62 });
  at(0.063, 1.545, 1.575, -0.25, 0.06);
  for (const y of [1.42, 1.32]) for (const x of [-0.25, -0.12, 0.01]) at(0.063, y, y + 0.075, x, x + 0.11);
  b.use(GREEN, KIND.screen, { glow: 0.6 });
  at(0.063, 1.23, 1.285, 0.0, 0.12);
  b.use(YELLOWISH, KIND.screen, { glow: 0.6 });
  at(0.063, 1.32, 1.495, 0.15, 0.25);
  b.use(GREEN, KIND.screen, { glow: 0.95 }); // the lamp that says it works
  at(PROUD * 2, 1.735, 1.765, -0.09, 0.09);
  b.use(0x101215, KIND.paint, ON);
  at(PROUD * 2, 0.95, 1.07, -0.31, -0.06); // notes
  at(PROUD * 2, 0.95, 1.07, 0.02, 0.1); // coins
  at(PROUD * 2, 0.9, 1.07, 0.16, 0.31); // cards
  at(PROUD * 2, 0.5, 0.74, -0.24, 0.24); // the tray
  b.use(STEEL, KIND.steel, ON);
  at(PROUD * 3, 0.98, 1.04, 0.053, 0.067);
  block(b, PROUD * 2, 0.075, 0.5, 0.535, z - 0.24, z + 0.24, 'XYzZ');
  b.use(0x57d0ff, KIND.screen, { glow: 0.7 });
  at(PROUD * 3, 0.998, 1.012, -0.28, -0.09);
  at(PROUD * 3, 0.95, 1.02, 0.2, 0.27);
}

// A white block from the floor to the ceiling with n ticket machines side by side in its front, and a lit band over them with the board
// 'tickets' (1.6 by 0.255 m). u, v: the middle of this front. deep: how far the block reaches back from there.
export function* machines(t, F, R, { u, v, turn, n = 4, deep = 1.6 }) {
  const high = R - F, w = (n * 0.95) / 2, half = w + 0.3, low = 1.96, top = Math.min(2.294, high - 0.05), here = (make) => standing(t, u, F, v, turn, make);
  here((o) => {
    const { b } = o;
    b.use(BLACK, KIND.paint, ON).box(-deep + 0.015, -0.015, 0, t.plain ? 0.2 : high, -half + 0.015, half - 0.015, t.plain ? 'xzZ' : 'xzZX'); // the skirting, and behind the joints
    if (t.plain) pad(b, -0.015, 0, top, -half + 0.015, half - 0.015);
    for (const k of [-1, 1]) {
      panels(o, [-deep, k * half], [0, k * half], [0, 0, k], 0.2, high, 0.9);
      panels(o, [0, k * w], [0, k * half], [1, 0, 0], 0.2, high);
    }
    panels(o, [-deep, -half], [-deep, half], [-1, 0, 0], 0.2, high, 0.95);
    panels(o, [0, -w], [0, w], [1, 0, 0], top, high);
    // The band, with the ground of its board
    const part = inner(o.part('tickets')), wide = Math.min(1.6, w * 2 - 0.1), m = (low + top) / 2, h = (Math.min(0.255, top - low - 0.03) * wide) / 1.6 / 2;
    b.use(0x1b1d20, KIND.paint, ON);
    block(b, 0, 0.06, low, top, -w, w, 'XyYzZ', 1);
    const x = 0.06 + PROUD, x1 = x + PROUD;
    put(o, spot(part, 0.02, 0.2), [x, low + 0.02, w - 0.02], [x, low + 0.02, -w + 0.02], [x, top - 0.02, -w + 0.02], [x, top - 0.02, w - 0.02]);
    put(o, part, [x1, m - h, wide / 2], [x1, m - h, -wide / 2], [x1, m + h, -wide / 2], [x1, m + h, wide / 2]);
    around(o, -deep, 0.06, -half, half, high);
  });
  yield;
  for (let i = 0; i < n; i++) {
    here((o) => ticketMachine(o, (i - (n - 1) / 2) * 0.95));
    if (i % 2) yield;
  }
}

// ---------- vending machines ----------

const VEND = { deep: 0.85, high: 1.95 }, SWEETS = [0xd83a2e, 0xf4f1e6, 0x2f9e4f, 0xf2b632, 0x2f6fd0, 0xef7d22, 0x8e3fa8, 0x3fb7c9];
const ring = (n, make) => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2));

// The body that all of them have, w wide around z: on a dark foot.
function cabinet(o, z, w, colour) {
  o.b.use(BLACK, KIND.paint, ON).box(0.05, VEND.deep - 0.05, 0, 0.09, z - w / 2 + 0.03, z + w / 2 - 0.03, 'XzZ');
  o.b.use(colour, KIND.paint, ON);
  block(o.b, 0.02, VEND.deep, 0.09, VEND.high, z - w / 2, z + w / 2, 'XYzZ', 0.86);
}

// Drinks: a dark window with rows of lit tins, on its right the place to pay, below it the flap.
function drinks(o, z, w, colour, header, start) {
  const { b, plain } = o, x = VEND.deep + PROUD, l = z + w / 2, r = z - w / 2;
  cabinet(o, z, w, colour);
  b.use(header, KIND.screen, { glow: 0.42 });
  pad(b, x, 1.77, 1.9, r + 0.06, l - 0.06);
  b.use(0x14181d, KIND.screen, { lit: LIT });
  pad(b, x, 0.6, 1.73, r + 0.27, l - 0.06);
  pad(b, x, 0.2, 0.44, r + 0.27, l - 0.12);
  const rows = plain ? 3 : 5, n = plain ? 1 : 8, high = 1.1 / rows, wide = (w - 0.37) / n;
  for (let i = 0; i < rows; i++) {
    const y = 0.63 + i * high;
    b.use(0xf4f8ff, KIND.screen, { glow: 0.5 });
    pad(b, x + PROUD, y, y + 0.014, r + 0.29, l - 0.08);
    for (let k = 0; k < n; k++) {
      const c = l - 0.09 - (k + 0.5) * wide, hex = SWEETS[(start + i * 3 + (k >> 1)) % SWEETS.length], h = plain ? high * 0.62 : i > 2 ? 0.115 : 0.165;
      b.use(hex, KIND.screen, { glow: 0.2, lit: LIT });
      pad(b, x + PROUD, y + 0.014, y + 0.014 + h, c - wide * 0.39, c + wide * 0.39);
      if (!plain) shade(b, 0.62, 1.05, 1.15, 0.72); // round
    }
  }
  if (plain) return;
  b.use(0x24272b, KIND.paint, ON);
  pad(b, x, 0.6, 1.73, r + 0.05, r + 0.23);
  b.use(0x7fd0ff, KIND.screen, { glow: 0.7 });
  pad(b, x + PROUD, 1.5, 1.6, r + 0.07, r + 0.21);
  b.use(0xc9ced1, KIND.steel, ON);
  pad(b, x + PROUD, 1.22, 1.42, r + 0.08, r + 0.2);
  pad(b, x + PROUD, 1.06, 1.09, r + 0.08, r + 0.2);
  b.use(0x46e07c, KIND.screen, { glow: 0.8 });
  pad(b, x + PROUD, 0.94, 0.97, r + 0.1, r + 0.18);
  b.use(0x50565b, KIND.paint, ON);
  pad(b, x + PROUD, 0.4, 0.42, r + 0.3, l - 0.15);
}

const VENDING = {
  blue: [1.05, (o, z, w) => drinks(o, z, w, 0x1f5fc4, 0x8fc4ff, 0)],
  white: [1.05, (o, z, w) => drinks(o, z, w, 0xe9ebea, 0xfff3d2, 3)],
  red: [1.05, (o, z, w) => drinks(o, z, w, 0xb81f1c, 0xffd9c8, 6)],

  // Ice cream: light blue, with a large lit front
  ice: [1.1, ({ b, plain, ...o }, z, w) => {
    const x = VEND.deep + PROUD, l = z + w / 2, r = z - w / 2;
    cabinet({ b, ...o }, z, w, 0xa4def5);
    b.use(0xdff4fc, KIND.screen, { glow: 0.34 });
    pad(b, x, 0.52, 1.88, r + 0.06, l - 0.06);
    shade(b, 0.8, 0.8, 1.04, 1.04);
    b.use(0x16405a, KIND.paint, ON);
    pad(b, x, 0.2, 0.42, r + 0.3, l - 0.12);
    if (plain) return;
    // A cone with three scoops, and what there is to choose from
    const c = l - 0.34, scoop = (hex, k, y, dz) => flat(b.use(hex, KIND.screen, { glow: 0.22, lit: LIT }), ring(9, (a) => [x + PROUD * k, y + Math.sin(a) * 0.115, c + dz + Math.cos(a) * 0.115]), [1, 0, 0]);
    b.use(0xd9964a, KIND.screen, { glow: 0.2, lit: LIT });
    flat(b, [[x + PROUD, 0.78, c], [x + PROUD, 1.24, c - 0.14], [x + PROUD, 1.24, c + 0.14]], [1, 0, 0]);
    scoop(0xf7a8c0, 2, 1.32, 0.07);
    scoop(0xfff3cf, 3, 1.33, -0.08);
    scoop(0x8a5a3c, 4, 1.48, 0);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) {
      b.use(0xffffff, KIND.screen, { glow: 0.3 });
      pad(b, x + PROUD, 0.82 + i * 0.3, 1.06 + i * 0.3, r + 0.14 + k * 0.2, r + 0.31 + k * 0.2);
      b.use([0xf0719a, 0x63b9e6, 0xf2b632, 0x7cc36a, 0xa56cc9, 0xee7d3b][i * 2 + k], KIND.screen, { glow: 0.2, lit: LIT });
      pad(b, x + PROUD * 2, 0.87 + i * 0.3, 0.98 + i * 0.3, r + 0.165 + k * 0.2, r + 0.285 + k * 0.2);
    }
  }],

  // Coffee: black and orange, with a screen and a lit place for the cup
  orange: [1, ({ b, plain, ...o }, z, w) => {
    const x = VEND.deep + PROUD, l = z + w / 2, r = z - w / 2;
    cabinet({ b, ...o }, z, w, 0x1d1e21);
    b.use(0xf07a1c, KIND.screen, { glow: 0.3 });
    pad(b, x, 1.38, 1.9, r + 0.04, l - 0.04);
    pad(b, x, 0.12, 0.2, r + 0.04, l - 0.04);
    b.use(0x5b3a20, KIND.screen, { glow: 0.1, lit: LIT });
    pad(b, x, 0.7, 1.08, l - 0.5, l - 0.12);
    shade(b, 0.9, 0.9, 2.2, 2.2);
    if (plain) return;
    b.use(0xfff6ea, KIND.screen, { glow: 0.35 }); // a cup, large on the front and small in its place
    flat(b, [[x + PROUD, 1.46, z - 0.1], [x + PROUD, 1.46, z + 0.1], [x + PROUD, 1.74, z + 0.15], [x + PROUD, 1.74, z - 0.15]], [1, 0, 0]);
    pad(b, x + PROUD, 1.76, 1.79, z - 0.165, z + 0.165);
    b.use(0x5a2f17, KIND.screen, ON);
    pad(b, x + PROUD * 2, 1.54, 1.65, z - 0.118, z + 0.118);
    b.use(0xffffff, KIND.screen, { glow: 0.3 });
    flat(b, [[x + PROUD, 0.72, l - 0.345], [x + PROUD, 0.72, l - 0.275], [x + PROUD, 0.86, l - 0.255], [x + PROUD, 0.86, l - 0.365]], [1, 0, 0]);
    b.use(0x0c0d0f, KIND.paint, ON);
    pad(b, x + PROUD, 0.99, 1.08, l - 0.35, l - 0.27);
    b.use(0x3f86d8, KIND.screen, { glow: 0.55 });
    pad(b, x, 0.78, 1.28, r + 0.08, r + 0.4);
    b.use(0xfff0da, KIND.screen, { glow: 0.5 });
    for (let i = 0; i < 6; i++) pad(b, x + PROUD, 0.84 + (i >> 1) * 0.14, 0.94 + (i >> 1) * 0.14, r + 0.11 + (i % 2) * 0.14, r + 0.23 + (i % 2) * 0.14);
    b.use(0xf07a1c, KIND.screen, { glow: 0.5 });
    pad(b, x, 1.2, 1.24, l - 0.5, l - 0.12);
  }],

  // A photo booth: a red and orange frame, a grey curtain, and on its side empty pictures
  photo: [1.2, ({ b, plain, ...o }, z, w) => {
    const x = VEND.deep + PROUD, l = z + w / 2, r = z - w / 2;
    cabinet({ b, ...o }, z, w, 0xcf2f1f);
    b.use(0xf28a1e, KIND.screen, { glow: 0.22, lit: LIT });
    pad(b, x, 1.68, 1.88, r + 0.05, l - 0.05);
    pad(b, x, 0.15, 1.62, r + 0.05, r + 0.38);
    b.use(0x0f1012, KIND.paint, ON);
    pad(b, x, 0.12, 1.62, r + 0.43, l - 0.05);
    b.use(0x8e9296, KIND.cloth, ON);
    const n = plain ? 1 : 9, wide = (w - 0.54) / n;
    for (let i = 0; i < n; i++) { // the folds of the curtain
      pad(b, x + PROUD, 0.42, 1.6, r + 0.45 + i * wide, r + 0.45 + (i + 1) * wide);
      const [d, c] = plain ? [0.9, 0.9] : i % 2 ? [0.62, 1.06] : [1.06, 0.62];
      shade(b, c * 0.9, d * 0.9, d, c);
    }
    if (plain) return;
    b.use(0xc7ccd0, KIND.steel, ON).box(x + PROUD, x + 0.03, 1.6, 1.625, r + 0.43, l - 0.05, 'XYy');
    b.use(0xfdf6ec, KIND.screen, { glow: 0.4 });
    pad(b, x + PROUD, 1.73, 1.83, r + 0.3, l - 0.3);
    for (let i = 0; i < 3; i++) {
      b.use(0xfafafa, KIND.screen, { glow: 0.15, lit: LIT });
      pad(b, x + PROUD, 0.66 + i * 0.31, 0.93 + i * 0.31, r + 0.11, r + 0.32);
      b.use([0x9fc3d8, 0xd8c39f, 0xb7cfa9][i], KIND.screen, ON);
      pad(b, x + PROUD * 2, 0.7 + i * 0.31, 0.91 + i * 0.31, r + 0.135, r + 0.295);
    }
  }],
};

// Vending machines side by side at a wall. kinds: from left to right, 'ice', 'blue', 'white', 'red' (drinks), 'orange' (coffee) or 'photo' (a booth).
// They are 1 to 1.2 m wide, 0.85 deep and 1.95 high. Returns nothing; how wide the row is says rowOf(kinds).
export const rowOf = (kinds) => kinds.reduce((w, kind) => w + VENDING[kind][0] + 0.05, -0.05);
export function* vending(t, F, { u, v, turn, kinds }) {
  const half = rowOf(kinds) / 2;
  let z = half;
  for (const kind of kinds) {
    const [w, make] = VENDING[kind], m = z - w / 2;
    standing(t, u, F, v, turn, (o) => make(o, m, w));
    z -= w + 0.05;
    yield;
  }
  standing(t, u, F, v, turn, (o) => around(o, 0, VEND.deep + 0.03, -half, half, VEND.high));
}

// ---------- on the walls ----------

// A dark frame around a board on a wall. w, h: the size of the board, y: its lower edge above the floor. The frame is 0.04 wide and 0.05 thick.
export function frame(t, F, { u, v, turn, w = 1.6, h = 1.1, y = 1.0, name }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = w / 2, e = 0.04;
    b.use(0x202327, KIND.paint, ON);
    if (plain) block(b, 0, 0.03, y - e, y + h + e, -c - e, c + e, 'XYzZ', 1);
    else {
      block(b, 0, 0.05, y - e, y + h + e, -c - e, -c, 'XYyzZ', 1);
      block(b, 0, 0.05, y - e, y + h + e, c, c + e, 'XYyzZ', 1);
      b.box(0, 0.05, y + h, y + h + e, -c, c, 'XYy').box(0, 0.05, y - e, y, -c, c, 'XYy');
      pad(b, 0.012, y, y + h, -c, c);
    }
    board(o, name, [[plain ? 0.042 : 0.03, y, c], [plain ? 0.042 : 0.03, y, -c], [plain ? 0.042 : 0.03, y + h, -c], [plain ? 0.042 : 0.03, y + h, c]]);
  });
}

// A small red sign for the fire service on a wall, the board 'fire': its lower middle at y, z.
function fireSign(o, y, z, s = 0.22) {
  o.b.use(0x8f1512, KIND.paint, ON).box(0, 0.012, y - 0.01, y + s + 0.01, z - s / 2 - 0.01, z + s / 2 + 0.01, o.plain ? 'X' : 'XYyzZ');
  board(o, 'fire', [[0.024, y, z + s / 2], [0.024, y, z - s / 2], [0.024, y + s, z - s / 2], [0.024, y + s, z + s / 2]]);
}

// The red door of a cabinet with a hose, 0.7 by 0.9 m, flat in the wall, with a small sign over it.
export function fireBox(t, F, { u, v, turn }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o;
    if (!plain) {
      b.use(0x3a0b09, KIND.paint, ON);
      block(b, 0, 0.012, 0.78, 1.72, -0.37, 0.37, 'XYyzZ', 1);
    }
    b.use(0xc4201a, KIND.paint, ON);
    pad(b, 0.024, 0.8, 1.7, -0.35, 0.35);
    shade(b, 0.88, 0.88, 1.04, 1.04);
    if (!plain) {
      b.use(STEEL, KIND.steel, ON);
      block(b, 0.036, 0.06, 1.16, 1.34, -0.3, -0.27, 'XYyzZ', 1); // the handle
      b.use(0xf4f2ee, KIND.paint, ON);
      pad(b, 0.036, 1.42, 1.58, -0.13, 0.17);
    }
    fireSign(o, 1.86, 0);
  });
}

// Steel doors in a wall: n leaves of 0.9 m, 2.1 high, in a thin dark joint, and beside them the small sign for the fire service.
// name: a board for the left one, 0.5 by 0.125 m. They stay shut. All of it lies before the skirting of the hall.
export function doors(t, F, { u, v, turn, n = 2, name, color = 0xeeeeeb }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, half = n * 0.45, x = 0.024;
    if (!plain) {
      b.use(0xa9adb0, KIND.steel, ON);
      for (const k of [-1, 1]) block(b, 0, 0.06, 0, 2.17, k * (half + 0.035) - 0.03, k * (half + 0.035) + 0.03, 'XYzZ', 0.9);
      b.box(0, 0.06, 2.115, 2.17, -half - 0.005, half + 0.005, 'XYy');
    }
    b.use(0x1a1c1f, KIND.paint, ON);
    if (plain) pad(b, x, 0, 2.14, -half - 0.04, half + 0.04);
    else pad(b, x, 0, 2.115, -half - 0.005, half + 0.005);
    for (let i = 0; i < n; i++) {
      const z = half - 0.45 - i * 0.9, k = n > 1 && i % 2 ? 1 : -1; // on which side its handle is: two leaves have them in the middle
      b.use(color, KIND.paint, ON);
      pad(b, x + PROUD, 0.012, 2.105, z - 0.442, z + 0.442);
      shade(b, 0.86, 0.86, 1, 1);
      if (plain) continue;
      b.use(STEEL, KIND.steel, ON);
      pad(b, x + PROUD * 2, 0.02, 0.26, z - 0.42, z + 0.42); // the plate for the shoes
      shade(b, 0.7, 0.7, 0.86, 0.86);
      b.use(0x8d959a, KIND.steel, ON);
      block(b, x + PROUD * 2, x + 0.065, 1.0, 1.03, z + k * 0.37 - 0.07, z + k * 0.37 + 0.07, 'XYyzZ', 1);
    }
    if (name) { const x1 = x + PROUD * 2; board(o, name, [[x1, 1.52, half - 0.2], [x1, 1.52, half - 0.7], [x1, 1.645, half - 0.7], [x1, 1.645, half - 0.2]]); }
    fireSign(o, 1.5, -half - 0.3);
  });
}

// ---------- a kiosk and a shop ----------

// A row of goods on a shelf: boxes in all colours from z0 to z1, at most h high, with their backs at x.
function goods(b, x, y, z0, z1, h, n, start, deep = 0.16, sides = 'XY') {
  const w = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const hex = SWEETS[(start + i * 3 + (i >> 2)) % SWEETS.length], k = 0.62 + (((i * 7 + start * 5) % 10) / 10) * 0.38;
    b.use(hex, KIND.paint, { lit: LIT, glow: 0.05 });
    block(b, x, x + deep, y, y + h * k, z0 + w * (i + 0.1), z0 + w * (i + 0.9), sides, 0.85);
  }
}

// A menu on a lit screen: w by h, its left upper corner at z, y. Only shapes, no words.
function menu(o, x, y, z, w, h, hex, ink, n = 3) {
  const { b, plain } = o;
  b.use(hex, KIND.screen, { glow: 0.45 });
  pad(b, x, y - h, y, z - w, z);
  if (plain) return;
  shade(b, 0.8, 0.8, 1.1, 1.1);
  b.use(ink, KIND.screen, { glow: 0.55 });
  pad(b, x + PROUD, y - h * 0.24, y - h * 0.12, z - w * 0.52, z - w * 0.07);
  for (let i = 0; i < n; i++) pad(b, x + PROUD, y - h * (0.44 + i * 0.18), y - h * (0.37 + i * 0.18), z - w * (0.34 + ((i * 5) % 3) * 0.06), z - w * 0.07);
  const r = Math.min(h * 0.27, w * 0.2);
  flat(b, ring(14, (a) => [x + PROUD, y - h * 0.56 + Math.sin(a) * r, z - w * 0.77 + Math.cos(a) * r]), [1, 0, 0]);
}

// A kiosk at a wall: an open counter, behind it a lit wall with shelves full of coloured goods, and three coloured screens over it. w: from 2 on.
export function* kiosk(t, F, R, { u, v, turn, w = 5, deep = 2.5 }) {
  const { plain } = t, high = R - F, half = w / 2, top = Math.min(2.8, high - 0.08), low = top - 0.52, here = (make) => standing(t, u, F, v, turn, make);
  here((o) => {
    const { b } = o;
    b.use(0x26282c, KIND.paint, ON);
    for (const k of [-1, 1]) block(b, 0.02, deep - 0.3, 0, low, k * (half - 0.05) - 0.05, k * (half - 0.05) + 0.05, 'XzZ');
    block(b, 0.02, deep - 0.22, low, top, -half, half, 'XYzZ', 1);
    b.use(0xd8c7a8, KIND.paint, ON);
    pad(b, 0.03, 0, low, -half + 0.1, half - 0.1);
    b.use(0xfff0d4, KIND.screen, { glow: 0.5 });
    pad(b, 0.042, 1.02, low - 0.06, -half + 0.2, half - 0.2);
    b.use(0xe8dcc4, KIND.paint, { lit: 0.7 }).box(0.03, deep - 0.24, low - 0.01, low - 0.01, -half + 0.1, half - 0.1, 'y');
    b.use(0xffedcf, 0, { glow: 0.9 });
    for (const z of plain ? [0] : [-w * 0.3, 0, w * 0.3]) b.box(deep - 1.1, deep - 0.95, low - 0.03, low - 0.02, z - 0.55, z + 0.55, 'y');
    const each = (w - 0.4) / 3;
    [[0xf07a1c, 0xfff1dc], [0xd9337f, 0xffe3ef], [0x1f8fd0, 0xe4f5ff]].forEach(([hex, ink], i) => menu(o, deep - 0.22 + PROUD, top - 0.05, half - 0.2 - each * i - 0.04, each - 0.08, 0.42, hex, ink, 2));
    around(o, 0, deep, -half, half, low);
  });
  yield;
  here((o) => {
    const { b, g } = o, front = deep - 0.62;
    b.use(BLACK, KIND.paint, ON).box(front + 0.05, deep - 0.08, 0, 0.1, -half + 0.04, half - 0.04, 'xXzZ');
    b.use(0x8a5f41, KIND.paint, ON); // wood
    block(b, front, deep - 0.04, 0.1, 0.98, -half - 0.015, half + 0.015, 'xXzZ', 0.8);
    b.use(0xece8e0, KIND.paint, ON).box(front - 0.03, deep, 0.98, 1.03, -half - 0.03, half + 0.03, 'xXYyzZ');
    b.use(0xffd9a0, 0, { glow: 0.7 }).box(deep - 0.03, deep - 0.028, 0.93, 0.955, -half + 0.05, half - 0.05, 'X');
    b.use(0x5f3f2a, KIND.paint, ON);
    if (plain) {
      b.box(0.05, 0.32, 1.36, 1.4, -half + 0.22, half - 0.22, 'XY');
      return void goods(b, 0.07, 1.4, -half + 0.3, half - 0.3, Math.min(0.5, low - 1.45), 8, 1, 0.18, 'X');
    }
    for (let z = -half + 0.5; z < half - 0.2; z += 0.5) b.box(deep - 0.04 + PROUD, deep - 0.04 + PROUD, 0.12, 0.9, z - 0.006, z + 0.006, 'X');
    for (const [i, y] of [1.06, 1.42, 1.78].entries()) {
      if (y + 0.27 > low) break; // under a low ceiling there are fewer shelves
      b.use(0x5f3f2a, KIND.paint, ON).box(0.05, 0.32, y - 0.025, y, -half + 0.22, half - 0.22, 'XYy');
      goods(b, 0.07, y + 0.002, -half + 0.26, half - 0.26, 0.27, 15, i * 3, 0.18);
    }
    // A glass box with cakes, a machine for coffee, a till
    const z0 = 0.1, z1 = half - 0.4;
    for (const [i, y] of [1.045, 1.2].entries()) goods(b, front + 0.12, y, z0 + 0.05, z1 - 0.05, 0.09, 9, i * 2 + 1, 0.3);
    b.use(0xd5dadd, KIND.steel, ON).box(front + 0.08, deep - 0.1, 1.185, 1.195, z0, z1, 'XY').box(front + 0.06, deep - 0.08, 1.37, 1.39, z0 - 0.02, z1 + 0.02, 'xXYzZ');
    g.use(PANE, KIND.glass, { glow: 0.03, lit: LIT }).face([[deep - 0.09, 1.03, z1], [deep - 0.09, 1.03, z0], [deep - 0.09, 1.37, z0], [deep - 0.09, 1.37, z1]]);
    for (const z of [z0, z1]) g.face([[front + 0.07, 1.03, z], [deep - 0.09, 1.03, z], [deep - 0.09, 1.37, z], [front + 0.07, 1.37, z]]);
    b.use(STEEL, KIND.steel, ON);
    block(b, front + 0.06, deep - 0.16, 1.03, 1.42, -half + 0.35, -half + 0.95, 'xXYzZ', 0.8);
    b.use(0x15171a, KIND.paint, ON);
    pad(b, deep - 0.16 + PROUD, 1.1, 1.26, -half + 0.42, -half + 0.88);
    const till = Math.max(-0.75, 1 - half); // beside the machine, if there is room before the cakes
    if (till + 0.4 > z0) return;
    block(b, front + 0.2, front + 0.24, 1.1, 1.34, till, till + 0.35, 'xXYzZ', 1);
    b.box(front + 0.16, front + 0.3, 1.03, 1.1, till + 0.13, till + 0.22, 'xXYzZ');
  });
}

// A lit shop front, orange and pink, at a wall: a glass counter full of sweet things, over it menus on screens and a band with the board
// `name` (2.4 by 0.36 m, smaller in a narrow shop). w: from 2 on. deep: how far it reaches from there. For a shop in a bay or behind an opening u, v is on the wall at the back.
export function* shop(t, F, R, { u, v, turn, w = 6, name, deep = 1.8 }) {
  const { plain } = t, high = R - F, half = w / 2, top = Math.min(2.8, high - 0.08), low = top - 0.5, here = (make) => standing(t, u, F, v, turn, make), ORANGE = 0xf57a1d, PINK = 0xe23a86;
  here((o) => {
    const { b } = o, n = plain ? 2 : 8, each = (w - 0.3) / n;
    b.use(0xf6f1ea, KIND.paint, ON);
    for (const k of [-1, 1]) block(b, 0.02, deep - 0.35, 0, low, k * (half - 0.07) - 0.07, k * (half - 0.07) + 0.07, 'XzZ');
    for (let i = 0; i < n; i++) { // the wall behind it, in stripes
      b.use(i % 2 ? PINK : ORANGE, KIND.paint, { lit: LIT, glow: 0.16 });
      pad(b, 0.03, 0, low, -half + 0.15 + i * each, -half + 0.15 + (i + 1) * each);
      shade(b, 0.8, 0.8, 1.05, 1.05);
    }
    b.use(0xfff1dc, KIND.paint, { lit: LIT, glow: 0.1 }).box(0.03, deep - 0.32, low, low, -half + 0.14, half - 0.14, 'y');
    b.use(0xfff0d6, 0, { glow: 0.92 });
    for (const x of plain ? [0.9] : [0.55, 1.15]) b.box(x, x + 0.1, low - 0.02, low - 0.012, -half + 0.4, half - 0.4, 'y');
    // The band over it. Its two halves have the colours that the board has at its two ends.
    const x = deep - 0.3, part = name && inner(o.part(name));
    for (const [k, hex] of [[1, ORANGE], [-1, PINK]]) {
      b.use(hex, KIND.screen, { glow: 0.34 });
      block(b, 0.02, x, low, top, k > 0 ? 0 : -half, k > 0 ? half : 0, (part ? 'Y' : 'XY') + (k > 0 ? 'Z' : 'z'), 1);
      if (part) put(o, spot(part, k > 0 ? 0.004 : 0.996, 0.5), [x, low, k > 0 ? half : 0], [x, low, k > 0 ? 0 : -half], [x, top, k > 0 ? 0 : -half], [x, top, k > 0 ? half : 0]);
    }
    b.use(0xfffaf2, KIND.screen, { glow: 0.5 });
    pad(b, x + PROUD, low, low + 0.035, -half, half);
    const long = Math.min(1.2, half - 0.1), m = low + 0.255, tall = long * 0.15;
    if (part) put(o, part, [x + PROUD, m - tall, long], [x + PROUD, m - tall, -long], [x + PROUD, m + tall, -long], [x + PROUD, m + tall, long]);
    around(o, 0, deep, -half, half, low);
  });
  yield;
  here((o) => {
    const { b, g } = o, front = deep - 0.75, m = plain ? 1 : 4, each = (w - 0.9) / m, up = Math.min(2.14, low - 0.03);
    for (let i = 0; i < m; i++) {
      b.use(0x1a1b1e, KIND.paint, ON);
      if (!plain) block(b, 0.03, 0.08, up - 0.56, up, half - 0.45 - each * i - each + 0.04, half - 0.45 - each * i - 0.04, 'XYyzZ', 1);
      menu(o, 0.08 + PROUD, up - 0.03, half - 0.45 - each * i - 0.07, each - 0.14, 0.5, i % 2 ? 0x3b1330 : 0x4a2410, i % 2 ? 0xffc6de : 0xffe0b8);
    }
    b.use(0xf7f4ee, KIND.paint, ON);
    block(b, front, deep - 0.02, 0.1, 0.52, -half + 0.02, half - 0.02, 'xXzZ', 0.86);
    b.use(BLACK, KIND.paint, ON).box(front + 0.05, deep - 0.06, 0, 0.1, -half + 0.06, half - 0.06, 'xXzZ');
    b.use(0xf7f4ee, KIND.paint, ON).box(front - 0.02, deep, 1.24, 1.29, -half - 0.015, half + 0.015, 'xXYyzZ');
    b.use(0xfff3dc, KIND.paint, { lit: LIT, glow: 0.22 });
    pad(b, front + 0.03, 0.52, 1.24, -half + 0.05, half - 0.05);
    b.use(0xf3efe8, KIND.paint, ON).box(front, deep - 0.02, 0.52, 0.52, -half + 0.02, half - 0.02, 'Y');
    g.use(PANE, KIND.glass, { glow: 0.02, lit: LIT }).face([[deep - 0.03, 0.53, half - 0.03], [deep - 0.03, 0.53, -half + 0.03], [deep - 0.03, 1.24, -half + 0.03], [deep - 0.03, 1.24, half - 0.03]]);
    for (const k of [-1, 1]) g.face([[front, 0.53, k * (half - 0.03)], [deep - 0.03, 0.53, k * (half - 0.03)], [deep - 0.03, 1.24, k * (half - 0.03)], [front, 1.24, k * (half - 0.03)]]);
    b.use(ORANGE, KIND.paint, ON);
    pad(b, deep - 0.02 + PROUD, 0.4, 0.48, -half + 0.02, half - 0.02);
    if (plain) return void goods(b, front + 0.2, 0.53, -half + 0.3, half - 0.3, 0.24, 9, 2, 0.3);
    // Rings with icing on two shelves
    const SUGAR = [0xf08db4, 0x6b3a1f, 0xf7e7c4, 0xe9973a, 0xfafafa, 0xc65a7e], count = Math.floor((w - 0.5) / 0.27);
    for (const [k, y] of [0.6, 0.9].entries()) {
      b.use(0xdfe4e6, KIND.steel, ON).box(front + 0.05, deep - 0.08, y - 0.02, y - 0.01, -half + 0.06, half - 0.06, 'XY');
      for (let i = 0; i < count; i++) {
        const z = (i - (count - 1) / 2) * 0.27, x = deep - 0.26, tilt = (a, q, up) => [x + Math.cos(a) * q * 0.8, y + 0.075 + up - Math.cos(a) * q * 0.55, z + Math.sin(a) * q];
        b.use(0xc98a4b, KIND.paint, { lit: LIT, glow: 0.08 });
        flat(b, ring(10, (a) => tilt(a, 0.11, 0)), [0.5, 1, 0]);
        b.use(SUGAR[(i + k * 2 + (i >> 2)) % SUGAR.length], KIND.paint, { lit: LIT, glow: 0.12 });
        flat(b, ring(10, (a) => tilt(a, 0.092, 0.014)), [0.5, 1, 0]);
        b.use(0x7a4a22, KIND.paint, ON);
        flat(b, ring(5, (a) => tilt(a, 0.03, 0.028)), [0.5, 1, 0]);
      }
    }
  });
}

// ---------- small things ----------

// A wall of red lockers for parcels, n columns of 0.46 m, 2 m high and 0.5 deep, with a screen in one of them.
export function* parcels(t, F, { u, v, turn, n = 6 }) {
  const { plain } = t, w = 0.46, half = (n * w) / 2, high = 2, x = 0.5, own = Math.floor(n / 2);
  const ROWS = [[0.3, 0.3, 0.2, 0.2, 0.42, 0.42], [0.42, 0.2, 0.2, 0.3, 0.3, 0.42], [0.2, 0.42, 0.3, 0.3, 0.2, 0.42], [0.62, 0.3, 0.2, 0.42, 0.3]];
  standing(t, u, F, v, turn, (o) => {
    const { b } = o;
    b.use(0x2a0a09, KIND.paint, ON);
    pad(b, x, 0, high, -half, half);
    b.use(0xb51a17, KIND.paint, ON);
    block(b, 0.01, x, 0, high, -half, half, 'YzZ');
    around(o, 0, x, -half, half, high);
  });
  yield;
  standing(t, u, F, v, turn, (o) => {
    const { b } = o;
    for (let i = 0; i < n; i++) {
      const z = half - (i + 0.5) * w;
      let y = 0.08;
      if (plain) {
        b.use(i === own ? 0x1b1d20 : 0xc4201b, KIND.paint, ON);
        pad(b, x + PROUD, y, high - 0.06, z - w / 2 + 0.008, z + w / 2 - 0.008);
      } else for (const h of i === own ? [0.42, 0.3] : ROWS[i % ROWS.length]) {
        b.use(0xc4201b, KIND.paint, ON);
        pad(b, x + PROUD, y + 0.006, y + h - 0.006, z - w / 2 + 0.006, z + w / 2 - 0.006);
        const k = 0.94 + (((i * 5 + Math.round(y * 10)) % 5) / 5) * 0.1;
        shade(b, k * 0.93, k * 0.93, k, k);
        b.use(0x1b1d20, KIND.paint, ON);
        pad(b, x + PROUD * 2, y + h * 0.5 - 0.018, y + h * 0.5 + 0.018, z - w / 2 + 0.03, z - w / 2 + 0.06);
        b.use(0xf3efe9, KIND.paint, ON);
        pad(b, x + PROUD * 2, y + h - 0.06, y + h - 0.03, z + w / 2 - 0.1, z + w / 2 - 0.04);
        y += h;
      }
      if (i !== own) continue;
      const s = plain ? 0 : y;
      b.use(0x17191c, KIND.paint, ON);
      if (!plain) pad(b, x + PROUD, s + 0.006, high - 0.074, z - w / 2 + 0.006, z + w / 2 - 0.006);
      b.use(0x4fa7ee, KIND.screen, { glow: 0.65 });
      pad(b, x + PROUD * 2, 1.3, 1.6, z - 0.18, z + 0.18);
      if (plain) continue;
      b.use(0xf4faff, KIND.screen, { glow: 0.6 });
      pad(b, x + PROUD * 3, 1.5, 1.54, z - 0.02, z + 0.15);
      for (const k of [0, 1]) pad(b, x + PROUD * 3, 1.34, 1.44, z - 0.15 + k * 0.16, z - 0.01 + k * 0.16);
      b.use(0xc9ced1, KIND.steel, ON);
      pad(b, x + PROUD * 2, 0.96, 1.12, z - 0.09, z + 0.09);
      b.use(0xe3352b, KIND.screen, { glow: 0.7 });
      pad(b, x + PROUD * 2, 1.18, 1.2, z - 0.08, z + 0.08);
    }
  });
}

// A grey stand with a screen, 2 m high. name: the board on it, 0.58 by 1.16 m.
export function standee(t, F, { u, v, turn, name }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o;
    b.use(0x2b2e32, KIND.steel, ON);
    if (!plain) block(b, -0.2, 0.2, 0, 0.035, -0.42, 0.42, 'xXYzZ', 1);
    b.use(0x9aa0a5, KIND.steel, ON);
    block(b, -0.06, 0.06, plain ? 0 : 0.035, 2, -0.37, 0.37, plain ? 'xXzZ' : 'xXYzZ', 0.72);
    b.use(0x0e1013, KIND.screen, ON);
    if (!plain) pad(b, 0.06 + PROUD, 0.62, 1.92, -0.32, 0.32);
    const x = 0.06 + PROUD * 2;
    if (name) board(o, name, [[x, 0.7, 0.29], [x, 0.7, -0.29], [x, 1.86, -0.29], [x, 1.86, 0.29]]);
    around(o, -0.09, 0.09, -0.38, 0.38, 2);
  });
}

// Posts for a queue at the places [u, v], with a black band from each to the next.
export function posts(t, F, points) {
  const { b, plain } = t;
  points.forEach(([u, v], i) => {
    standing(t, u, F, v, 0, (o) => {
      b.use(0x2b2e32, KIND.steel, ON).tube([0, 0.003, 0], [0, 0.03, 0], 0.17, 0.15, plain ? 6 : 14);
      b.use(STEEL, KIND.steel, ON).tube([0, 0.03, 0], [0, 0.94, 0], 0.03, 0.03, plain ? 4 : 8, false);
      if (!plain) b.use(BLACK, KIND.paint, ON).tube([0, 0.84, 0], [0, 0.985, 0], 0.036, 0.036, 8);
      o.wall(-0.1, 0, 0.1, 0, -0.2, 1.2);
      o.wall(0, -0.1, 0, 0.1, -0.2, 1.2);
    });
    if (!i) return;
    const [u0, v0] = points[i - 1], l = Math.hypot(u - u0, v - v0);
    if (l < 0.01) return;
    b.use(0x1a1b1e, KIND.cloth, ON);
    const [dx, dz] = [(u - u0) / l, (v - v0) / l], e = plain ? 0 : 0.036;
    b.face([[u0 + dx * e, F + 0.875, v0 + dz * e], [u - dx * e, F + 0.875, v - dz * e], [u - dx * e, F + 0.93, v - dz * e], [u0 + dx * e, F + 0.93, v0 + dz * e]]);
    t.wall(u0, v0, u, v, F - 0.2, F + 1.2);
  });
}

// ---------- signs that hang from the ceiling ----------

const RIM = 0.03, WALK = 2.1; // the frame around a sign; and so much room stays below it at least

// Where a sign with the height h hangs under a ceiling: [its lower edge, how much smaller it has to be]. With its frame its lower edge is at
// 2.35 m, or lower if that does not fit, but nobody has to bow.
function hangs(high, h) {
  const room = high - 0.05 - RIM * 2, k = Math.min(1, (room - WALK) / h); // its rods are at least 0.05 long
  return [Math.max(WALK, Math.min(2.35, room - h * k)), k];
}

// draw(): the boards and the case, rods(): what it hangs on. All of it fades out when it comes between the camera and the player.
function hung(o, draw, rods) {
  if (o.signs.hang) o.signs.hang(draw, rods);
  else { draw(); rods(); }
}

// A flat light box on two rods. front: the board that somebody reads who walks in the direction `turn`; back: the one on its other side, or
// nothing for a quiet grey plate. w, h: the size of the boards, without the frame of 0.03 around them.
export function hanging(t, F, R, { u, v, turn, w, h = 0.36, front, back }) {
  const high = R - F, [low, k] = hangs(high, h), y = low + RIM, top = y + h * k, c = (w * k) / 2;
  standing(t, u, F, v, turn, (o) => {
    const face = o.part(front), dark = spot(face, (0.012 * h) / w, 0.012), x = 0.045 + PROUD;
    hung(o, () => {
      put(o, inner(face), [-x, y, -c], [-x, y, c], [-x, top, c], [-x, top, -c]);
      put(o, back ? inner(o.part(back)) : spot(o.part('blank'), 0.5, 0.5), [x, y, c], [x, y, -c], [x, top, -c], [x, top, c]);
      cased(o, dark, -0.045, 0.045, low, top + RIM, -c - RIM, c + RIM);
    }, () => rodsOf(o, dark, top + RIM, high, c + RIM));
  });
}

// Two rods from the upper edge of a sign, at y, to the ceiling. half: of the sign, with its frame.
function rodsOf(o, dark, y, high, half) {
  for (const s of [-1, 1]) { const z = s * 0.76 * (half - 0.035); cased(o, dark, -0.012, 0.012, y, high, z - 0.012, z + 0.012, false); }
}

// The black board over the middle of a row of gates from v0 to v1, 1.55 m long: four yellow squares with round signs, for those who walk in the
// direction `turn`. Its back is black. For both directions hang two of them back to back, 0.2 m apart.
export function overGates(t, F, R, { u, v0, v1, turn }) {
  const high = R - F, size = 0.35, [low, k] = hangs(high, size), s = size * k, y = low + RIM, step = s + 0.03, half = step * 2 - 0.015 + RIM;
  standing(t, u, F, (v0 + v1) / 2, turn, (o) => {
    const go = o.part('go'), stop = o.part('stop'), dark = spot(go, 0.02, 0.02), x = -0.04 - PROUD;
    hung(o, () => {
      [go, stop, stop, go].forEach((part, i) => {
        const z = (i - 1.5) * step;
        put(o, part, [x, y, z - s / 2], [x, y, z + s / 2], [x, y + s, z + s / 2], [x, y + s, z - s / 2]);
      });
      cased(o, dark, -0.04, 0.04, low, y + s + RIM, -half, half);
    }, () => rodsOf(o, dark, y + s + RIM, high, half));
  });
}
