// Shops that lie in the wall of a ticket hall, open to the hall: donuts and tea, as at the MRT station Bukit Bintang. Names and goods are our own.
// The boards it asks for by itself are FITTINGS in plates.js. t, F, R, u, v and turn are as in fittings.js.

import { KIND } from '../../world/build.js';
import { flat, mix } from '../../world/fronts.js';
import { board, standing } from '../parts.js';
import { BLACK, JOINT, LIT, ON, PANE, PROUD, STEEL, around, block, menu, pad, ring, soft } from './fittings.js';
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
const T = THICK * 2, BAR = 0.2; // bars that lie between two others are thinner
export const LETTERS = {
  ' ': () => ({ w: 0.42, flats: [], rims: [] }),
  A: () => {
    const w = 0.92, m = w / 2, y0 = 0.2, y1 = y0 + BAR, leg = (y) => (m - THICK) * y, foot = T * 1.06, inside = (y) => foot + (m - foot) * (y / 0.72); // the inner edges meet 0.72 high
    return { w, flats: [-1, 1].flatMap((k) => { const at = (x, y) => [m + k * (m - x), y]; return [[at(0, 0), at(foot, 0), at(m, 0.72), at(m, 1), at(leg(1), 1)]]; }).concat([[[inside(y0), y0], [w - inside(y0), y0], [w - inside(y1), y1], [inside(y1), y1]]]),
      rims: [[[0, 0], [foot, 0], [inside(y0), y0], [w - inside(y0), y0], [w - foot, 0], [w, 0], [w - leg(1), 1], [leg(1), 1]], [[inside(y1), y1], [m, 0.72], [w - inside(y1), y1]]] };
  },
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
  E: () => {
    const w = 0.62, m = w - 0.05, y0 = 0.5 - BAR / 2, y1 = 0.5 + BAR / 2, h = 1 - BAR;
    return { w, flats: [[[0, 0], [T, 0], [T, 1], [0, 1]], [[T, 0], [w, 0], [w, BAR], [T, BAR]], [[T, y0], [m, y0], [m, y1], [T, y1]], [[T, h], [w, h], [w, 1], [T, 1]]], rims: [[[0, 0], [w, 0], [w, BAR], [T, BAR], [T, y0], [m, y0], [m, y1], [T, y1], [T, h], [w, h], [w, 1], [0, 1]]] };
  },
  H: () => {
    const w = 0.76, k = w - T, y0 = 0.5 - BAR / 2, y1 = 0.5 + BAR / 2;
    return { w, flats: [[[0, 0], [T, 0], [T, 1], [0, 1]], [[k, 0], [w, 0], [w, 1], [k, 1]], [[T, y0], [k, y0], [k, y1], [T, y1]]], rims: [[[0, 0], [T, 0], [T, y0], [k, y0], [k, 0], [w, 0], [w, 1], [k, 1], [k, y1], [T, y1], [T, 1], [0, 1]]] };
  },
  I: () => ({ w: T, flats: [[[0, 0], [T, 0], [T, 1], [0, 1]]], rims: [[[0, 0], [T, 0], [T, 1], [0, 1]]] }),
  M: () => {
    const w = 0.96, k = w - T, m = w / 2, d = 0.42, low = 0.2;
    return { w, flats: [[[0, 0], [T, 0], [T, 1], [0, 1]], [[k, 0], [w, 0], [w, 1], [k, 1]], [[T, 1 - d], [m, low], [m, low + d], [T, 1]], [[m, low], [k, 1 - d], [k, 1], [m, low + d]]], rims: [[[0, 0], [T, 0], [T, 1 - d], [m, low], [k, 1 - d], [k, 0], [w, 0], [w, 1], [k, 1], [m, low + d], [T, 1], [0, 1]]] };
  },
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

// ---------- what every shop has ----------

// The front of a shop: white and glossy like all walls here, with thin joints, from z = c to z = -c, but for a hole from l to r and up to `head`.
function front(t, F, R, { u, v, turn }, c, [l, r], head, joints) {
  const { plain } = t, high = R - F, line = Math.min(JOINT, high);
  standing({ ...t, b: t.own ?? t.b }, u, F, v, turn, ({ b }) => {
    b.use(0xf2f2ee, KIND.paint, ON);
    for (const [z0, z1, y0] of [[l, c, 0.2], [-c, r, 0.2], [r, l, head]]) pad(b, 0, y0, high, z0, z1);
  });
  standing(t, u, F, v, turn, (o) => {
    const { b } = o;
    b.use(BLACK, KIND.paint, ON);
    // The floor of the hall ends at the front: a little below it, or one looks out under the foot. It goes on behind the walls beside it, or one looks out in the corners.
    for (const [z0, z1] of [[l, c + 0.1], [-c - 0.1, r]]) pad(b, -0.015, -0.1, 0.2, z0, z1);
    b.use(0x5c5d5e, KIND.paint, ON);
    if (line < high) for (const [z0, z1] of head > line ? [[l, c], [-c, r]] : [[-c, c]]) pad(b, PROUD, line - 0.007, line + 0.007, z0, z1);
    if (!plain) for (const z of joints) { pad(b, PROUD, 0.2, line - 0.02, z - 0.005, z + 0.005); if (line < high) pad(b, PROUD, line + 0.02, high, z - 0.005, z + 0.005); }
  });
}

// The room behind it, from inL on the left to inR on the right and back to `back`: its floor, walls and ceiling in a bright light. Nobody walks
// through its walls or its counter. tones: the colours of the floor, the walls, the back wall and the lamps.
function room(o, { open: [left, right], sides: [inL, inR], head, over, counter, back, high, tones: [ground, walls, rear, light] }) {
  const { b, plain } = o, warm = { lit: LIT, glow: 0.2 };
  b.use(ground, KIND.paint, warm);
  flat(b, [[-0.02, inL], [-0.02, inR], [back, inR], [back, inL]].map(([x, z]) => [x, 0.008, z]), [0, 1, 0]);
  b.use(walls, KIND.paint, warm);
  for (const [z, k] of [[inL, -1], [inR, 1]]) soft(b, [[-0.3, 0, z], [back, 0, z], [back, over, z], [-0.3, over, z]], [0, 0, k], [0.9, 0.75, 0.9, 1.05]);
  b.box(back, -0.3, over, over, inR, inL, 'y');
  for (const [z0, z1, y0] of [[left, inL, 0], [inR, right, 0], [right, left, head]]) b.box(-0.3, -0.3, y0, over, z0, z1, 'x'); // the back of the front
  b.use(rear, KIND.paint, { lit: LIT, glow: 0.12 });
  pad(b, back, 0, over, inR, inL);
  b.use(light, 0, { glow: 0.95 });
  for (const x of plain ? [-1.1] : [-0.75, -1.5, -2.6]) b.box(x - 0.09, x + 0.09, over - 0.012, over - 0.012, inR + 0.35, inL - 0.35, 'y');
  around(o, back, counter, inR, inL, high);
  for (const z of [inL, inR]) o.wall(-0.3, z, back, z, -0.2, high);
  for (const [z0, z1] of [[left, inL], [inR, right]]) o.wall(-0.3, z0, -0.3, z1, -0.2, high);
}

// ---------- the shop with the donuts ----------

const ORANGE = 0xc9682f, WOOD = 0xd99c62, CREAM = 0xf3e4cd, INK = 0x23211f;
// From where to where the shop is open to the hall, and its room behind: to the left and to the right of the middle of the front.
export const SHOP_OPENING = [1.27, -1.87];
const ROOM = [2.15, -2.55], COUNTER = -1.5, BACK = -3.3, HEAD = 2.12, OVER = 2.42; // the counter, the back wall, the lintel and the ceiling inside
const SUGAR = [0xf08db4, 0x6b3a1f, 0xf7e7c4, 0xe9973a, 0xfafafa, 0xc65a7e];

// u, v: the middle of its front, which closes a hall from one wall to another, w wide. In it are, from the left, a white door, a picture, the shop
// in its orange frame and another picture. The room of the shop reaches 3.3 m back from there. name: its shining letters.
export function* shop(t, F, R, { u, v, turn, w = 7.8, name = 'DONUTS' }) {
  const { plain } = t, high = R - F, c = w / 2, [left, right] = SHOP_OPENING, post = 0.23, here = (make) => standing(t, u, F, v, turn, make);
  const [inL, inR] = [Math.min(ROOM[0], c), Math.max(ROOM[1], -c)];
  front(t, F, R, { u, v, turn }, c, [left + post, right - post], HEAD + 0.28, [c - 0.5, c - 1.52, right - post - 0.12, -c + 0.25]);
  here((o) => {
    const { b } = o;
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
  here((o) => {
    const { b, g } = o, warm = { lit: LIT, glow: 0.2 };
    room(o, { open: [left, right], sides: [inL, inR], head: HEAD, over: OVER, counter: COUNTER, back: BACK, high, tones: [0xe6d8c2, CREAM, 0xb9a48c, 0xfff4dc] });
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

// ---------- the shop with the tea ----------

export const TEA_OPENING = [1.2, -2.35];
const TEA = { sides: [2.3, -3], head: 2.42, over: 2.66, counter: -1.1, back: -2.9, box: [1.42, -2.73], gold: 0.73, high: 0.7 }; // box: of the violet sign over it, gold: the golden end of it
const VIOLET = 0x3b22b4, DARK = 0x2a2140, FRUIT = [0xf2a03a, 0xe4574a, 0x8cc04a, 0xf3d04f, 0xb9713c, 0xe98fb4];

// u, v: the middle of its front, w wide. Over the opening shines a violet box with white letters and a golden end.
export function* teaShop(t, F, R, { u, v, turn, w = 6.3, name = 'MINUM TEH' }) {
  const { plain } = t, high = R - F, c = w / 2, [left, right] = TEA_OPENING, { head, over, counter, back, box: [boxL, boxR], gold } = TEA, here = (make) => standing(t, u, F, v, turn, make);
  const [inL, inR] = [Math.min(TEA.sides[0], c), Math.max(TEA.sides[1], -c)], post = 0.12, top = Math.min(head + TEA.high, high - 0.03), end = Math.min(boxL + gold, c);
  front(t, F, R, { u, v, turn }, c, [left + post, right - post], head, [c - 0.42, -c + 0.3]);
  here((o) => {
    const { b } = o;
    b.use(DARK, KIND.paint, ON); // the dark frame of the opening
    for (const [z0, z1, side] of [[left, left + post, 'z'], [right - post, right, 'Z']]) { block(b, -0.3, 0.03, 0, head, z0, z1, `X${side}`, 0.85); b.box(-0.3, 0.03, 0, head, z0, z1, side === 'z' ? 'Z' : 'z'); }
    b.box(-0.3, 0, head, head, right, left, 'y');
    for (const [z0, z1] of [[left, c], [-c, right]]) o.wall(0, z0, 0, z1, -0.2, high);
    for (const z of [left, right]) o.wall(0, z, -0.3, z, -0.2, high);
    // The sign: it lights the wall and the floor before it.
    const x = 0.2, y0 = head + 0.012;
    b.use(VIOLET, KIND.screen, { glow: 0.55 });
    b.box(0.012, x, y0, top, boxR, boxL, 'XYyz');
    b.use(0xf0a01e, KIND.screen, { glow: 0.42 });
    b.box(0.012, x, y0, top, boxL, end, 'XYyZ');
    const size = Math.min(0.42, (top - y0) * 0.62), y = (y0 + top - size) / 2, m = (boxL + boxR) / 2 + 0.15;
    shining(o, name, { x0: x + 0.004, x1: x + 0.05, y, z: m, size, color: 0xf6f8ff, side: 0x9d8cf0, glow: 0.95 });
    // A small white cup at its right end.
    const z = boxR + 0.22, at = (list) => flat(b, list.map(([p, q]) => [x + PROUD, y + q, z - p]), [1, 0, 0]);
    b.use(0xf6f8ff, KIND.screen, { glow: 0.95 });
    at([[-0.055, 0], [0.055, 0], [0.085, 0.27], [-0.085, 0.27]]);
    if (!plain) at([[0.01, 0.285], [0.035, 0.285], [0.07, 0.4], [0.045, 0.4]]);
  });
  yield;
  here((o) => {
    const { b } = o, bright = { lit: LIT, glow: 0.26 };
    room(o, { open: [left, right], sides: [inL, inR], head, over, counter, back, high, tones: [0xd9dadf, 0xf1eef4, 0xe4deee, 0xf6faff] });
    // The counter: white, with a golden end on the left.
    b.use(0xf4f3f6, KIND.paint, bright);
    block(b, counter - 0.6, counter, 0.1, 0.96, inR, 0.4, 'X', 0.9);
    b.box(counter - 0.62, counter + 0.03, 0.96, 1.0, inR, inL, 'XYy');
    b.use(0xeeb23a, KIND.paint, bright);
    block(b, counter - 0.6, counter, 0.1, 0.96, 0.4, inL, 'X', 0.85);
    b.use(BLACK, KIND.paint, ON);
    pad(b, counter - 0.05, 0, 0.1, inR, inL);
    if (!plain) { b.use(0xb9b4c6, KIND.paint, ON); for (const z of [-1.9, -1.1, -0.3]) pad(b, counter + PROUD * 0.5, 0.13, 0.93, z - 0.004, z + 0.004); }
    // What there is: boards with green heads, right below the ceiling.
    const each = (left - right) / 4;
    for (let i = 0; i < 4; i++) {
      const z1 = left - each * i - 0.02, x = counter - 0.3, wide = each - 0.04;
      b.use(0x3fa650, KIND.screen, { glow: 0.55 });
      pad(b, x, 2.3, 2.44, z1 - wide, z1);
      b.use(0xfbfaf4, KIND.screen, { glow: 0.5 });
      pad(b, x, 1.86, 2.29, z1 - wide, z1);
      if (plain) continue;
      for (let k = 0; k < 6; k++) {
        const z = z1 - wide * (0.18 + (k % 3) * 0.32), y = k < 3 ? 2.1 : 1.89;
        b.use(FRUIT[(k * 2 + i) % FRUIT.length], KIND.screen, { glow: 0.5 });
        flat(b, [[z + 0.03, y], [z - 0.03, y], [z - 0.045, y + 0.15], [z + 0.045, y + 0.15]].map(([q, p]) => [x + PROUD, p, q]), [1, 0, 0]);
      }
    }
  });
  yield;
  if (!plain) here((o) => making(o, inL, inR));
}

// What they work with behind the counter: machines and cups on the shelf at the back wall, two screens and some cups on the counter.
function making(o, inL, inR) {
  const { b } = o, { counter, back } = TEA;
  b.use(0x57506b, KIND.paint, ON);
  block(b, back + 0.02, back + 0.55, 0, 0.9, inR, inL, 'XY', 0.8);
  for (const y of [1.35, 1.75]) b.box(back + 0.02, back + 0.3, y - 0.025, y, inR + 0.1, inL - 0.1, 'XYy');
  b.use(STEEL, KIND.steel, ON);
  for (const [z, w, h] of [[1.2, 0.4, 0.38], [0.5, 0.3, 0.42], [-0.7, 0.5, 0.34], [-1.8, 0.36, 0.42]]) block(b, back + 0.06, back + 0.46, 0.9, 0.9 + h, z - w / 2, z + w / 2, 'XYzZ', 0.8);
  for (const [k, y] of [1.35, 1.75].entries()) for (let i = 0; i < 13; i++) {
    const z = inL - 0.3 - i * 0.33;
    if (z < inR + 0.2) break;
    b.use(k ? FRUIT[(i * 5) % FRUIT.length] : 0xf3f0ea, KIND.paint, { lit: LIT, glow: 0.1 });
    block(b, back + 0.08, back + 0.2, y + 0.002, y + 0.2, z - 0.06, z + 0.06, 'XYzZ', 0.9);
  }
  for (const z of [-0.8, -1.7]) {
    b.use(0x17181c, KIND.paint, ON);
    block(b, counter - 0.3, counter - 0.26, 1.06, 1.36, z - 0.2, z + 0.2, 'xXYyzZ', 1);
    b.box(counter - 0.34, counter - 0.22, 1.0, 1.06, z - 0.05, z + 0.05, 'xXzZ');
    b.use(0x3f86ff, KIND.screen, { glow: 0.7 });
    pad(b, counter - 0.26 + PROUD, 1.08, 1.34, z - 0.18, z + 0.18);
  }
  for (const [i, z] of [0.95, 0.8, 0.6, 0.05, -0.1].entries()) {
    b.use(FRUIT[(i * 2 + 1) % FRUIT.length], KIND.paint, { lit: LIT, glow: 0.16 });
    block(b, counter - 0.28, counter - 0.18, 1.0, 1.17, z - 0.045, z + 0.045, 'XYzZ', 0.85);
  }
}

// The white door in the front.
const leafIn = (t, F, { u, v, turn, z }) => leaf(t, F, { u: u - z * Math.sin(turn), v: v + z * Math.cos(turn), turn });
