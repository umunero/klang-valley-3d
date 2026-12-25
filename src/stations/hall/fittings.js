// The things that stand in a ticket hall below the ground, as at the MRT station Bukit Bintang: ticket gates, the round desk for
// questions, columns. The boards they ask for by themselves are FITTINGS in plates.js. Nothing here needs three.js.
//
// t: what a hall gets, see ../README.md. F: the height of the floor, R: of the ceiling. u, v: a place along the station and across it.
// turn: the way a thing looks: 0 is along u, PI / 2 along v. What stands at a wall has its u, v on that wall, in the middle of its back.
// Those with a star draw in pieces: yield* gateRow(t, F, { ... }).

import { KIND, cross } from '../../world/build.js';
import { UP, dot, flat, minus, mix } from '../../world/fronts.js';
import { board, standing } from '../parts.js';

const LIT = 0.84, ON = { lit: LIT };
const WHITE = 0xf2f2ee, BLACK = 0x17181b, DARK = 0x2b2e32, STEEL = 0xcfd5d8, WINE = 0x6d1016, PANE = 0xa9c8d0, WARM = 0xffe3b8;
const PROUD = 0.012; // so far before a face lies what is on it

// Below the ground the light has no direction, so all upright faces are equally bright. What should look round, or like steel, and every
// edge between two white faces brings its own shades: here for the corners of the last piece, 1 is the colour itself.
function shade(b, ...tones) {
  const from = b.paint.length - tones.length * 4;
  tones.forEach((tone, i) => {
    for (let k = 0; k < 3; k++) b.paint[from + i * 4 + k] = Math.min(255, Math.round(b.color[k] * tone));
  });
}

// A flat piece that looks towards `to`, with a shade for every corner.
function soft(b, points, to, tones) {
  const turned = dot(cross(minus(points[1], points[0]), minus(points[2], points[0])), to) < 0;
  b.face(turned ? [...points].reverse() : points);
  shade(b, ...(turned ? [...tones].reverse() : tones));
}

// A box as in Build. Its front and back (along x) are lighter than its sides, and all are darker towards the floor.
const TONE = { x: 0.95, X: 1, z: 0.86, Z: 0.9 };
function block(b, x0, x1, y0, y1, z0, z1, sides = 'xXYzZ', low = 0.92) {
  for (const s of sides) {
    b.box(x0, x1, y0, y1, z0, z1, s);
    const k = TONE[s];
    if (k) shade(b, k * low, k * low, k, k);
  }
}

// A part of the picture of all boards without its outermost dots: there the next board, or nothing, mixes in.
const inner = ([x0, y0, x1, y1, sheet]) => [mix(x0, x1, 0.004), mix(y0, y1, 0.02), mix(x1, x0, 0.004), mix(y1, y0, 0.02), sheet];

// People bump into all four sides of a box.
function around(o, x0, x1, z0, z1, high) {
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

// The top of a machine from one end to its middle, [x, y], and its shades: a long flat arch that is rounded down at the end. Between the
// two marked points lies dark glass.
const ARCH = [[0.75, 0.7, 0.84], [0.739, 0.772, 1.02], [0.704, 0.832, 1.14], [0.64, 0.874, 1.08], [0.42, 0.935, 0.98], [0.18, 0.977, 0.93], [0, 0.99, 0.92]];
const COARSE = [[0.75, 0.72, 0.9], [0.64, 0.874, 1.1], [0.18, 0.977, 0.95], [0, 0.99, 0.92]];
const YELLOWISH = 0xffcf3a, GREEN = 0x46e07c;

// One machine. ends: what is on its end against x and on its end along x: null, or { screen: a colour, wide: it is for wheelchairs }.
// flaps: how long the flap on its left and on its right side is, or 0.
function machine(o, ends, flaps) {
  const { b, g, plain } = o, { long, half } = GATE, rim = 0.1, curve = plain ? COARSE : ARCH;
  b.use(BLACK, KIND.paint, ON).box(-long + 0.04, long - 0.04, 0, 0.07, -half + 0.03, half - 0.03, 'xXzZ');
  ends.forEach((end, e) => {
    const k = e ? 1 : -1;
    const across = (hex, kind, p, q, z0, z1) => soft(b.use(hex, kind, ON), [[k * p[0], p[1], z0], [k * p[0], p[1], z1], [k * q[0], q[1], z1], [k * q[0], q[1], z0]], [k * 0.3, 1, 0], hex === BLACK ? [1, 1, 1.5, 1.5] : [p[2], p[2], q[2], q[2]]);
    for (let i = 1; i < curve.length; i++) {
      const p = curve[i - 1], q = curve[i], glass = end && p[0] <= 0.64 && q[0] >= 0.18;
      across(glass ? BLACK : STEEL, glass ? KIND.screen : KIND.steel, p, q, glass ? -rim : -half, glass ? rim : half);
      if (glass) for (const s of [-1, 1]) across(STEEL, KIND.steel, p, q, s * rim, s * half);
      for (const s of [-1, 1]) for (const [y0, y1, y2, low, top] of plain ? [[0.07, p[1], q[1], 0.6, 0.9]] : [[0.07, 0.4, 0.4, 0.56, 0.7], [0.4, p[1], q[1], 0.8, 0.95]]) {
        soft(b.use(STEEL, KIND.steel, ON), [[k * p[0], y0, s * half], [k * q[0], y0, s * half], [k * q[0], y2, s * half], [k * p[0], y1, s * half]], [0, 0, s], [low, low, top, top]);
      }
    }
    for (const [y0, y1, low, top] of plain ? [[0.07, curve[0][1], 0.7, 1]] : [[0.07, 0.4, 0.64, 0.78], [0.4, curve[0][1], 0.9, 1]]) {
      soft(b.use(STEEL, KIND.steel, ON), [[k * long, y0, -half], [k * long, y0, half], [k * long, y1, half], [k * long, y1, -half]], [k, 0, 0], [low, low, top, top]);
    }
    if (!end) return;
    // On the slope the screen, and nearer to the person the round reader.
    const on = (x) => { const i = curve.findIndex((c) => c[0] <= x), [p, q] = [curve[i - 1], curve[i]]; return mix(p[1], q[1], (x - p[0]) / (q[0] - p[0])) + PROUD; };
    b.use(end.screen, KIND.screen, { glow: 0.8 });
    flat(b, [[k * 0.4, on(0.4), -0.075], [k * 0.4, on(0.4), 0.075], [k * 0.235, on(0.235), 0.075], [k * 0.235, on(0.235), -0.075]], UP);
    b.use(0xf0302a, KIND.screen, { glow: 0.75 });
    const disc = (r, n, up = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2, x = 0.535 + Math.cos(a) * r; return [k * x, on(x) + up, Math.sin(a) * r]; });
    flat(b, disc(0.056, plain ? 4 : 10), UP);
    if (!plain) {
      flat(b.use(0x4c0d0b, KIND.screen, ON), disc(0.03, 6, 0.01), UP);
      b.use(0x2b3a22, KIND.screen, ON);
      for (const [x, w] of [[0.36, 0.045], [0.32, 0.055], [0.28, 0.03]]) flat(b, [[k * (x + 0.007), on(x + 0.007) + 0.01, -k * 0.055], [k * (x + 0.007), on(x + 0.007) + 0.01, k * (w * 2 - 0.055)], [k * (x - 0.007), on(x - 0.007) + 0.01, k * (w * 2 - 0.055)], [k * (x - 0.007), on(x - 0.007) + 0.01, -k * 0.055]], UP);
    }
    // On the end the arrow, and the sign of the wide lane.
    const x = k * (long + PROUD), x1 = x + k * PROUD;
    b.use(BLACK, KIND.screen, ON);
    flat(b, [[x, 0.47, -0.085], [x, 0.47, 0.085], [x, 0.64, 0.085], [x, 0.64, -0.085]], [k, 0, 0]);
    b.use(GREEN, KIND.screen, { glow: 0.85 });
    flat(b, [[x1, 0.553, -0.06], [x1, 0.553, 0.06], [x1, 0.625, 0]], [k, 0, 0]);
    flat(b, [[x1, 0.488, -0.022], [x1, 0.488, 0.022], [x1, 0.553, 0.022], [x1, 0.553, -0.022]], [k, 0, 0]);
    if (end.wide) board(o, 'wheelchair', [[x, 0.2, k * 0.11], [x, 0.2, -k * 0.11], [x, 0.42, -k * 0.11], [x, 0.42, k * 0.11]]);
  });
  // The glass flaps stand open: turned back along the machine. Their edges shine a little.
  flaps.forEach((l, e) => {
    if (!l) return;
    const s = e ? 1 : -1, z = (x) => s * (half + 0.022 + (x / l) * 0.034), top = 1.1, low = 0.2, ring = [[0, low], [l, low], [l, top - 0.12], [l - 0.09, top], [0, top]];
    g.use(0x9fd3c0, KIND.glass, { glow: 0.16, lit: LIT }).face(ring.map(([x, y]) => [x + 0.02, y, z(x)]));
    if (plain) return;
    b.use(0xa6dcc4, 0, { glow: 0.1, lit: LIT });
    for (let i = 2; i < ring.length; i++) {
      const [p, q] = [ring[i - 1], ring[i]], at = ([x, y], w) => [x + 0.022, y + 0.002, z(x) + w];
      flat(b, [at(p, -0.01), at(p, 0.01), at(q, 0.01), at(q, -0.01)], [q[1] - p[1], p[0] - q[0], 0]);
    }
    b.use(STEEL, KIND.steel, ON).box(-0.03, 0.018, 0.14, top + 0.012, Math.min(s * (half + 0.004), s * (half + 0.046)), Math.max(s * (half + 0.004), s * (half + 0.046)), s > 0 ? 'xXYZ' : 'xXYz');
  });
  around(o, -long, long, -half, half, 1.2);
}

// A row of ticket gates across the hall, at u, from v0 to v1. wide: as in lanesOf(). Whoever comes has their reader on the right.
export function* gateRow(t, F, { u, v0, v1, wide = [] }) {
  const { posts, lanes } = lanesOf({ v0, v1, wide }), flap = (l) => (l ? Math.min(0.62, l.half * 0.94) : 0);
  for (let i = 0; i < posts.length; i++) {
    const left = lanes[i - 1], right = lanes[i], end = (l) => l && { screen: (i + (l === left)) % 2 ? YELLOWISH : GREEN, wide: l.wide };
    standing(t, u, F, posts[i], 0, (o) => machine(o, [end(left), end(right)], [flap(left), flap(right)]));
    if (i % 3 === 2) yield;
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
// Its flat back stands at a wall, with u, v in the middle. r: how far it reaches. wide: metres of the board, which is 0.45 high.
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
    // The band is a lamp behind white glass, between two dark edges. Above it the desk ends in a dark collar.
    b.use(DARK, KIND.paint, ON);
    round(b, band - 0.02, low - 0.03, low, 1);
    round(b, band - 0.02, top, top + 0.03, 1);
    level(b, pane, band - 0.02, low - 0.03, -1);
    level(b, r * 0.7, band - 0.02, top + 0.03);
    if (high > top + 0.04) round(b, r * 0.8, top + 0.03, high, 0.9);
    // Its name, bent around the band: one piece on every flat part of it. The band itself has the ground of this board, from beside its corner.
    const far = wide / 2 / band, step = Math.PI / n, cuts = [far, ...Array.from({ length: n + 1 }, (_, i) => angle(n - i)).filter((a) => Math.abs(a) < far - 1e-6), -far], [x0, y0, x1, y1, sheet] = inner(o.part(name));
    const on = (a, side, y) => { const m = (Math.floor(side / step) + 0.5) * step; return at(a, ((band + PROUD) * Math.cos(step / 2)) / Math.cos(a - m), y); };
    const gx = mix(x0, x1, 0.015), gy = mix(y0, y1, 0.14);
    for (let i = 0; i < n; i++) o.signs.add([at(angle(i + 1), band, low), at(angle(i), band, low), at(angle(i), band, top), at(angle(i + 1), band, top)].map((p) => o.move(...p)), [gx, gy, gx, gy, sheet]);
    for (let i = 1; i < cuts.length; i++) {
      const [a, c] = [cuts[i - 1], cuts[i]], m = (a + c) / 2, s = (q) => mix(x0, x1, (far - q) / (far * 2));
      o.signs.add([on(a, m, low + 0.05), on(c, m, low + 0.05), on(c, m, top - 0.05), on(a, m, top - 0.05)].map((p) => o.move(...p)), [s(a), y0, s(c), y1, sheet]);
    }
  });
  yield;
  // The room inside: warm light, a pale wall with a cupboard, a clock, a desk with two screens. Nobody is there.
  here((o) => {
    const { b } = o, w = pane - 0.05;
    b.use(0xf6e7cd, KIND.paint, { lit: LIT, glow: 0.1 });
    soft(b, [[0.02, 0, -w], [0.02, 0, w], [0.02, eave, w], [0.02, eave, -w]], [1, 0, 0], [0.8, 0.8, 1, 1]);
    b.use(WARM, 0, { glow: 0.62 });
    flat(b, [[0.02, eave + 0.02, -w], ...Array.from({ length: n + 1 }, (_, i) => at(angle(i) * 0.985, w, eave + 0.02)), [0.02, eave + 0.02, w]], [0, -1, 0]);
    if (plain) return;
    b.use(0xd9cdb8, KIND.paint, ON);
    block(b, 0.03, 0.45, 0, 0.86, -1.7, 0.2, 'XYzZ');
    b.use(0x8d8474, KIND.paint, ON);
    for (const z of [-1.07, -0.43]) b.box(0.45, 0.45 + PROUD, 0.06, 0.8, z - 0.006, z + 0.006, 'X');
    b.use(0xc9b99c, KIND.paint, ON);
    level(b, pane - 0.75, pane - 0.24, 0.76);
    b.use(DARK, KIND.paint, ON);
    round(b, pane - 0.75, 0.2, 0.76, 0.9);
    for (const a of [-0.52, 0.42]) standing(o, ...at(a, pane - 0.5, 0.77), a, (s) => { // their backs look at the people
      s.b.use(DARK, KIND.paint, ON);
      block(s.b, -0.025, 0.02, 0.14, 0.5, -0.29, 0.29);
      s.b.box(-0.02, 0.01, 0, 0.14, -0.04, 0.04, 'xXzZ').box(-0.1, 0.1, 0, 0.012, -0.13, 0.13, 'xXYzZ');
    });
    b.use(0x101114, KIND.paint, ON);
    block(b, 0.03, 0.09, 1.66, 1.92, 0.42, 1.26);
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

// A white column, long along u: glossy panels on a black foot, with a thin dark joint at 2.3 m, and on its two short sides a dark red stripe.
export function column(t, F, R, { u, v, long = 1.9, wide = 0.9 }) {
  standing(t, u, F, v, 0, (o) => {
    const { b, plain } = o, a = long / 2, c = wide / 2, high = R - F, red = 0.225, gap = 0.006, joint = 2.3;
    b.use(BLACK, KIND.paint, ON).box(-a + 0.02, a - 0.02, 0, plain ? 0.2 : high, -c + 0.02, c - 0.02, 'xXzZ'); // the foot, and behind the joints
    const rows = plain || high < joint + 0.2 ? [[0.2, high]] : [[0.2, joint - gap], [joint + gap, high]];
    for (const [y0, y1] of rows) for (const k of [-1, 1]) {
      const tone = (h) => mix(0.88, 1, Math.min(1, h / 1.6));
      b.use(WHITE, KIND.paint, ON);
      for (const [x0, x1] of plain ? [[-a, a]] : [[-a, -gap], [gap, a]]) soft(b, [[x0, y0, k * c], [x1, y0, k * c], [x1, y1, k * c], [x0, y1, k * c]], [0, 0, k], [tone(y0) * 0.9, tone(y0) * 0.9, tone(y1) * 0.9, tone(y1) * 0.9]);
      const strip = (z0, z1) => soft(b, [[k * a, y0, z0], [k * a, y0, z1], [k * a, y1, z1], [k * a, y1, z0]], [k, 0, 0], [tone(y0), tone(y0), tone(y1), tone(y1)]);
      strip(-c, -red - gap);
      strip(red + gap, c);
      b.use(WINE, KIND.paint, ON);
      strip(-red, red);
    }
    around(o, -a, a, -c, c, high);
  });
}
