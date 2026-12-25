// A shop that lies in the wall of a ticket hall, open to the hall: donuts, as at the MRT station Bukit Bintang. Its name and its goods are our own.
// The boards it asks for by itself are FITTINGS in plates.js. t, F, R, u, v and turn are as in fittings.js.

import { KIND } from '../../world/build.js';
import { flat, mix } from '../../world/fronts.js';
import { board, standing } from '../parts.js';
import { BLACK, JOINT, LIT, ON, PANE, PROUD, STEEL, around, block, menu, pad, ring, shade, soft } from './fittings.js';
import { leaf } from './wallside.js';

// ---------- letters that shine ----------

// Thick round letters as they stand over a shop, 1 high. Each has flat pieces that do not cover each other, and the edges all around them.
// THICK is half as wide as their strokes. x runs to the right, y up.
const THICK = 0.135, Q = Math.PI / 2;
const arc = (x, y, a, b, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const k = mix(from, to, i / n); return [x + Math.cos(k) * a, y + Math.sin(k) * b]; });
// A band between two lines with as many points: one of them outside, one inside. closed: it runs all the way round.
const band = (outer, inner, closed = false) => ({
  flats: outer.map((p, i) => { const k = (i + 1) % outer.length; return !closed && !k ? null : [p, outer[k], inner[k], inner[i]]; }).filter(Boolean),
  rims: closed ? [outer, inner] : [[...outer, ...[...inner].reverse()]],
});
const T = THICK * 2;
const LETTERS = {
  D: (n) => {
    const w = 0.74, r = 0.4, k = r - T, outer = [[0, 1], ...arc(w - r, 1 - r, r, r, Q, 0, n), ...arc(w - r, r, r, r, 0, -Q, n), [0, 0]];
    return { w, ...band(outer, [[T, 1 - T], ...arc(w - r, 1 - r, k, k, Q, 0, n), ...arc(w - r, r, k, k, 0, -Q, n), [T, T]], true) };
  },
  O: (n) => ({ w: 0.82, ...band(arc(0.41, 0.5, 0.41, 0.5, 0, Q * 4 - (Q * 4) / (n * 4), n * 4 - 1), arc(0.41, 0.5, 0.41 - T, 0.5 - T, 0, Q * 4 - (Q * 4) / (n * 4), n * 4 - 1), true) }),
  N: () => {
    const w = 0.78, d = 0.42;
    return { w, flats: [[[0, 0], [T, 0], [T, 1], [0, 1]], [[w - T, 0], [w, 0], [w, 1], [w - T, 1]], [[T, 1 - d], [w - T, 0], [w - T, d], [T, 1]]], rims: [[[0, 0], [T, 0], [T, 1 - d], [w - T, 0], [w, 0], [w, 1], [w - T, 1], [w - T, d], [T, 1], [0, 1]]] };
  },
  U: (n) => { const w = 0.74, r = w / 2; return { w, ...band([[0, 1], ...arc(r, r, r, r, Q * 2, Q * 4, n * 2), [w, 1]], [[T, 1], ...arc(r, r, r - T, r - T, Q * 2, Q * 4, n * 2), [w - T, 1]]) }; },
  T: () => { const w = 0.7, m = w / 2; return { w, flats: [[[0, 1 - T], [w, 1 - T], [w, 1], [0, 1]], [[m - THICK, 0], [m + THICK, 0], [m + THICK, 1 - T], [m - THICK, 1 - T]]], rims: [[[m - THICK, 0], [m + THICK, 0], [m + THICK, 1 - T], [w, 1 - T], [w, 1], [0, 1], [0, 1 - T], [m - THICK, 1 - T]]] }; },
  S: (n) => {
    const w = 0.7, m = w / 2, b = (1 - T) / 4, a = m - THICK, up = 1 - THICK - b, low = THICK + b;
    const line = (out) => [...arc(m, up, a + out, b + out, Q * 0.25, Q * 3, n * 2 + 1), ...arc(m, low, a - out, b - out, Q, -Q * 1.75, n * 2 + 1).slice(1)];
    return { w, ...band(line(THICK), line(-THICK)) };
  },
};

// A word of such letters, `size` high, its lower middle at y and z; its back at x0, its front at x1. color: of the front, side: of the edges.
export function shining(o, word, { x0, x1, y, z = 0, size, color, side, glow = 0.95, gap = 0.075 }) {
  const { b, plain } = o, made = [...word].map((c) => LETTERS[c](plain ? 2 : 4)), wide = made.reduce((sum, { w }) => sum + w + gap, -gap) * size;
  let from = z + wide / 2; // the left is where z is larger
  const at = (x, [p, q]) => [x, y + q * size, from - p * size];
  for (const { w, flats, rims } of made) {
    b.use(color, KIND.screen, { glow });
    for (const f of flats) flat(b, f.map((p) => at(x1, p)), [1, 0, 0]);
    if (!plain) {
      b.use(side, KIND.screen, { glow: glow * 0.6 });
      for (const rim of rims) rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; b.face([at(x0, p), at(x0, q), at(x1, q), at(x1, p)]); });
    }
    from -= (w + gap) * size;
  }
  return wide;
}

// ---------- the shop ----------

const ORANGE = 0xc9682f, WOOD = 0xd99c62, CREAM = 0xf3e4cd, INK = 0x23211f;
// From where to where the shop is open to the hall, and its room behind: to the left and to the right of the middle of the front.
export const SHOP_OPENING = [1.27, -1.87];
const ROOM = [2.15, -2.55], COUNTER = -1.5, BACK = -3.3, HEAD = 2.12, OVER = 2.42; // the counter, the back wall, the lintel and the ceiling inside
const SUGAR = [0xf08db4, 0x6b3a1f, 0xf7e7c4, 0xe9973a, 0xfafafa, 0xc65a7e];

// u, v: the middle of its front, which closes a hall from one wall to another, w wide. In it are, from the left, a white door, a picture, the shop
// in its orange frame and another picture. The room of the shop reaches 3.3 m back from there. name: its shining letters.
export function* shop(t, F, R, { u, v, turn, w = 7.8, name = 'DONUTS' }) {
  const { plain } = t, high = R - F, c = w / 2, [left, right] = SHOP_OPENING, post = 0.23, line = Math.min(JOINT, high), here = (make) => standing(t, u, F, v, turn, make);
  const [inL, inR] = [Math.min(ROOM[0], c), Math.max(ROOM[1], -c)];
  // The front: white and glossy like all walls here, with thin joints.
  standing({ ...t, b: t.own ?? t.b }, u, F, v, turn, ({ b }) => {
    b.use(0xf2f2ee, KIND.paint, ON);
    for (const [z0, z1, y0] of [[left + post, c, 0.2], [-c, right - post, 0.2], [right - post, left + post, HEAD + 0.28]]) pad(b, 0, y0, high, z0, z1);
  });
  here((o) => {
    const { b } = o;
    b.use(BLACK, KIND.paint, ON);
    for (const [z0, z1] of [[left + post, c], [-c, right - post]]) pad(b, -0.015, 0, 0.2, z0, z1);
    b.use(0x5c5d5e, KIND.paint, ON);
    if (line < high) pad(b, PROUD, line - 0.007, line + 0.007, -c, c);
    if (!plain) for (const z of [c - 0.5, c - 1.52, right - post - 0.12, -c + 0.25]) { pad(b, PROUD, 0.2, line - 0.02, z - 0.005, z + 0.005); if (line < high) pad(b, PROUD, line + 0.02, high, z - 0.005, z + 0.005); }
    // The orange frame around the opening.
    b.use(ORANGE, KIND.paint, { lit: LIT, glow: 0.12 });
    for (const [z0, z1, side] of [[left, left + post, 'z'], [right - post, right, 'Z']]) {
      block(b, -0.3, 0.03, 0, HEAD, z0, z1, `X${side}`, 0.85);
      b.box(-0.3, 0.03, 0, HEAD, z0, z1, side === 'z' ? 'Z' : 'z'); // its thin outer edge
    }
    block(b, -0.3, 0.03, HEAD, HEAD + 0.28, right - post, left + post, 'XYyzZ', 1);
    o.wall(0, left, 0, c, -0.2, high);
    o.wall(0, -c, 0, right, -0.2, high);
    for (const z of [left, right]) o.wall(0, z, -0.3, z, -0.2, high);
  });
  leafIn(t, F, { u, v, turn, z: c - 1.02 });
  here((o) => {
    const { b } = o, x = PROUD;
    for (const [face, z, wide, y, tall] of [['donutsLeft', left + post + 0.48, 0.64, 0.32, 1.5], ['donutsRight', right - post - 0.85, 1.05, 0.35, 1.84]]) {
      b.use(INK, KIND.paint, ON).box(0, x, y - 0.02, y + tall + 0.02, z - wide / 2 - 0.02, z + wide / 2 + 0.02, plain ? 'X' : 'XYyzZ');
      const e = x + PROUD, k = wide / 2;
      board(o, face, [[e, y, z + k], [e, y, z - k], [e, y + tall, z - k], [e, y + tall, z + k]]);
    }
    const m = (left + right) / 2, long = shining(o, name, { x0: 0.034, x1: 0.15, y: HEAD + 0.06, z: m, size: 0.58, color: 0xffa21a, side: 0xd8700e, glow: 0.52 });
    // A small pink ring behind the last letter.
    b.use(0xff6fc4, KIND.screen, { glow: 0.95 });
    const n = plain ? 6 : 14, at = (r) => ring(n, (a) => [0.12, HEAD + 0.55 + Math.sin(a) * r, m - long / 2 - 0.17 + Math.cos(a) * r]), [big, small] = [at(0.1), at(0.045)];
    for (let i = 0; i < n; i++) { const k = (i + 1) % n; b.face([big[i], big[k], small[k], small[i]]); }
  });
  yield;
  // The room behind it: a floor, walls and a ceiling in a warm bright light.
  here((o) => {
    const { b, g } = o, warm = { lit: LIT, glow: 0.2 };
    b.use(0xe6d8c2, KIND.paint, warm);
    flat(b, [[-0.02, inL], [-0.02, inR], [BACK, inR], [BACK, inL]].map(([x, z]) => [x, 0.008, z]), [0, 1, 0]);
    b.use(CREAM, KIND.paint, warm);
    for (const [z, k] of [[inL, -1], [inR, 1]]) soft(b, [[-0.3, 0, z], [BACK, 0, z], [BACK, OVER, z], [-0.3, OVER, z]], [0, 0, k], [0.9, 0.75, 0.9, 1.05]);
    b.box(BACK, -0.3, OVER, OVER, inR, inL, 'y');
    for (const [z0, z1, y0] of [[left, inL, 0], [inR, right, 0], [right, left, HEAD]]) b.box(-0.3, -0.3, y0, OVER, z0, z1, 'x'); // the back of the front
    b.use(0xb9a48c, KIND.paint, { lit: LIT, glow: 0.12 });
    pad(b, BACK, 0, OVER, inR, inL);
    b.use(0xfff4dc, 0, { glow: 0.95 });
    for (const x of plain ? [-1.1] : [-0.75, -1.5, -2.6]) b.box(x - 0.09, x + 0.09, OVER - 0.012, OVER - 0.012, inR + 0.35, inL - 0.35, 'y');
    // The menus over the counter: pale blue ones, a pink one in the middle.
    const wide = 0.97, screens = [[1.63 + wide / 2, 0], [1.13, 0], [0.155, 1], [-0.82, 0], [-1.8, 0]];
    for (const [z, pink] of screens) {
      const z1 = Math.min(z + wide / 2 - 0.02, inL - 0.02), z0 = Math.max(z - wide / 2 + 0.02, inR + 0.02);
      if (!plain) { b.use(BLACK, KIND.paint, ON); block(b, COUNTER - 0.42, COUNTER - 0.36, 1.6, 2.22, z0 - 0.012, z1 + 0.012, 'xXYyzZ', 1); }
      menu(o, COUNTER - 0.36 + PROUD, 2.21, z1, z1 - z0, 0.6, pink ? 0xe25aa8 : 0x8fb8e6, pink ? 0xffe6f4 : 0xf6fbff);
    }
    // The counter: pale wood with a line of light below its edge, on a white foot.
    b.use(0xe9e2d6, KIND.paint, warm);
    block(b, COUNTER - 0.62, COUNTER - 0.06, 0, 0.24, inR, inL, 'X', 0.9);
    b.use(WOOD, KIND.paint, { lit: LIT, glow: 0.14 });
    block(b, COUNTER - 0.7, COUNTER, 0.24, 0.86, inR, inL, 'Xy', 0.85);
    b.use(0xf1ece3, KIND.paint, warm).box(COUNTER - 0.72, COUNTER + 0.03, 0.86, 0.9, inR, inL, 'XYyx');
    b.use(0xffe3a4, 0, { glow: 0.9 });
    for (const y of plain ? [0.24] : [0.2, 0.83]) pad(b, COUNTER + (y < 0.24 ? -0.045 : PROUD), y, y + 0.022, inR, inL);
    if (!plain) { b.use(0xa8713f, KIND.paint, ON); for (let z = inR + 0.24; z < inL; z += 0.24) if (z < -0.75 || z > 1.2) pad(b, COUNTER + PROUD * 0.5, 0.25, 0.82, z - 0.004, z + 0.004); }
    around(o, BACK, COUNTER, inR, inL, high);
    for (const z of [inL, inR]) o.wall(-0.3, z, BACK, z, -0.2, high);
    for (const [z0, z1] of [[left, inL], [inR, right]]) o.wall(-0.3, z0, -0.3, z1, -0.2, high);
    g.use(PANE, KIND.glass, { glow: 0.03, lit: LIT }).face([[COUNTER + 0.085, 0.34, 1.14], [COUNTER + 0.085, 0.34, -0.69], [COUNTER + 0.02, 1.3, -0.69], [COUNTER + 0.02, 1.3, 1.14]]);
  });
  yield;
  here((o) => donutCase(o, [1.15, -0.7]));
  yield;
  if (!plain) here(behind);
}

// Four shelves full of donuts in a lit case, from z1 on the left to z0 on the right.
function donutCase(o, [z1, z0]) {
  const { b, plain } = o, x = COUNTER + 0.1, back = COUNTER - 0.5, top = 1.32;
  b.use(0xfff0cf, KIND.paint, { lit: LIT, glow: 0.45 });
  pad(b, COUNTER + 0.026, 0.3, top, z0, z1);
  b.use(0x8b5a33, KIND.paint, ON);
  for (const z of [z0, z1]) block(b, COUNTER + 0.014, x, 0.3, top, z - 0.02, z + 0.02, 'XzZ', 0.9);
  block(b, back, x, top, top + 0.05, z0 - 0.02, z1 + 0.02, 'xXYyzZ', 1);
  block(b, COUNTER + 0.014, x, 0.26, 0.3, z0 - 0.02, z1 + 0.02, 'XYyzZ', 1);
  const shelves = plain ? [0.42, 0.9] : [0.36, 0.6, 0.84, 1.08], count = plain ? 5 : 11, wide = (z1 - z0 - 0.08) / count;
  for (const [k, y] of shelves.entries()) {
    b.use(0xffe9b0, 0, { glow: 0.92 });
    pad(b, COUNTER + 0.04, y + 0.17, y + 0.19, z0 + 0.03, z1 - 0.03);
    for (let i = 0; i < count; i++) {
      const z = z1 - 0.04 - (i + 0.5) * wide, r = Math.min(0.075, wide * 0.46), at = (a, q, out) => [COUNTER + 0.055 + out + Math.sin(a) * q * -0.3, y + 0.075 + Math.sin(a) * q * 0.95, z + Math.cos(a) * q], n = plain ? 6 : 9;
      b.use(0xc98a4b, KIND.paint, { lit: LIT, glow: 0.2 });
      flat(b, ring(n, (a) => at(a, r, 0)), [1, 0.3, 0]);
      if (plain) continue;
      b.use(SUGAR[(i + k * 2 + (i >> 2)) % SUGAR.length], KIND.paint, { lit: LIT, glow: 0.25 });
      flat(b, ring(n, (a) => at(a, r * 0.84, 0.012)), [1, 0.3, 0]);
      b.use(0x7a4a22, KIND.paint, ON);
      flat(b, ring(5, (a) => at(a, r * 0.27, 0.024)), [1, 0.3, 0]);
    }
  }
}

// What stands on and behind the counter: boxes to take away, a till, a machine for the coffee, cups on two boards.
function behind(o) {
  const { b } = o, x = COUNTER, [inL, inR] = ROOM;
  for (const [i, z] of [0.95, 0.62, 0.3, -0.02, -0.4].entries()) {
    b.use(i % 2 ? 0xf6f2ea : 0xf28a2e, KIND.paint, { lit: LIT, glow: 0.08 });
    block(b, x - 0.4, x - 0.12, 1.37, 1.37 + [0.16, 0.1, 0.2, 0.12, 0.16][i], z - 0.13, z + 0.13, 'XYzZ', 1);
  }
  b.use(0x1b1c1f, KIND.paint, ON);
  block(b, x - 0.3, x - 0.25, 1.0, 1.27, -1.1, -0.78, 'xXYzZ', 1);
  b.box(x - 0.34, x - 0.24, 0.9, 1.0, -0.98, -0.9, 'xXzZ');
  b.use(0x9fd4ff, KIND.screen, { glow: 0.6 });
  pad(b, x - 0.25 + PROUD, 1.02, 1.25, -1.08, -0.8);
  b.use(STEEL, KIND.steel, ON);
  block(b, BACK + 0.05, BACK + 0.55, 0.9, 1.42, -1.75, -1.0, 'XYzZ', 0.8);
  block(b, BACK + 0.05, BACK + 0.5, 0.9, 1.3, -2.3, -1.85, 'XYzZ', 0.8);
  b.use(0x141518, KIND.paint, ON);
  pad(b, BACK + 0.55 + PROUD, 0.98, 1.22, -1.68, -1.07);
  pad(b, BACK + 0.5 + PROUD, 0.95, 1.2, -2.24, -1.91);
  b.use(0x8a6a4a, KIND.paint, ON);
  block(b, BACK + 0.02, BACK + 0.55, 0, 0.9, inR, inL, 'XY', 0.8);
  for (const [k, y] of [1.12, 1.42].entries()) {
    b.use(0x8a6a4a, KIND.paint, ON).box(BACK + 0.02, BACK + 0.26, y - 0.025, y, -0.85, inL - 0.1, 'XYy');
    for (let i = 0; i < 12; i++) {
      const z = inL - 0.25 - i * 0.22;
      b.use([0xf4f0e8, 0xf28a2e, 0xe25aa8][(i + k) % 3], KIND.paint, { lit: LIT, glow: 0.1 });
      pad(b, BACK + 0.2, y + 0.002, y + 0.15, z - 0.07, z + 0.07);
    }
  }
}

// The white door in the front.
const leafIn = (t, F, { u, v, turn, z }) => leaf(t, F, { u: u - z * Math.sin(turn), v: v + z * Math.cos(turn), turn });
