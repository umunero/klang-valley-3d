// What only the ticket hall of the MRT station Maluri has: the counter with its round corners, the fence of glass along the free aisle, walls of grey
// panels with white joints, the lifts, the screens on the columns, the entrance of the mall, and the lamps across the ceiling.
// What other halls have too comes from ../hall. t, F, R, u, v and turn are as in ../hall/fittings.js; hall.js says where everything stands.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat, mix } from '../../world/fronts.js';
import { LAMP, board, sized, standing } from '../parts.js';
import { BLACK, LIT, ON, PANE, PROUD, STEEL, around, block, frame, pad, shade, soft } from '../hall/fittings.js';
import { endsOf, spotAt } from '../hall/lines.js';
import { shining } from '../hall/shops.js';

const WHITE = 0xf2f2ee, GREY = 0x9fa2a2, PALE = 0xe6e8e6;
const FOOT = 0.18;
export const PANELS = [2.4, 0.7]; // the panels on all walls of this hall, metres

// ---------- the counter ----------

// It fills the corner between the gates and the way to Pintu B, see COUNTER in plan.js: white below, a low black shelf, glass over it, and under the
// ceiling a white band that sticks out and goes round both corners. Its front begins at a white pillar; beside that stands a white wall. Through the
// glass one sees a pale room with lamps and two screens.
export function* counter(t, F, R, { from, to, front, back, r: [r0, r1], shelf, wall }) {
  const { b, g, plain } = t, n = plain ? 2 : 6, high = R - F, low = 0.7, top = 0.76, head = 2.25, end = front - r1, pillar = [from - 0.3, from + 0.85, wall - 0.55, wall], deep = -7.4;
  // The outline, so many metres before the front (behind it: below 0), from v = start on. Each place with the way it looks.
  const round = (u, v, r, a0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (i / n) * (Math.PI / 2), [s, c] = [Math.sin(a), Math.cos(a)]; return (out) => [u + (r + out) * s, v + (r + out) * c, s, c]; });
  const bent = [...round(from + r0, front - r0, r0, -Math.PI / 2), ...round(to - r1, front - r1, r1, 0)], line = (out, start) => [[from - out, start, -1, 0], ...bent.map((at) => at(out))];
  // A piece all along it, from y0 at `out` to y1 at `over`. The lamps of the hall make the side towards the way through the gates brighter.
  const along = (out, y0, over, y1, { to: way, tone = 1, start = wall } = {}) => {
    const p = line(out, start), q = line(over, start), shine = ([, , , c]) => tone * mix(0.9, 1.02, Math.sin(Math.min(1, c * 1.5) * Math.PI * 0.5));
    for (let i = 1; i < p.length; i++) {
      const [a, c, d, e] = [p[i - 1], p[i], q[i], q[i - 1]];
      soft(b, [[a[0], F + y0, a[1]], [c[0], F + y0, c[1]], [d[0], F + y1, d[1]], [e[0], F + y1, e[1]]], way ?? [a[2] + c[2], 0, a[3] + c[3]], [shine(a) * 0.96, shine(c) * 0.96, shine(c), shine(a)]);
    }
  };
  b.use(BLACK, KIND.paint, ON);
  along(-0.03, 0, -0.03, FOOT);
  along(0, low, shelf, low, { to: DOWN });
  along(shelf, low, shelf, top);
  along(shelf, top, -0.3, top, { to: UP });
  b.use(WHITE, KIND.paint, ON);
  along(0, FOOT, 0, low);
  along(shelf + 0.18, head, shelf + 0.18, high, { start: back });
  along(-0.3, head, shelf + 0.18, head, { to: DOWN, tone: 0.78, start: back });
  yield;
  // The room behind the glass: two pale walls, two lamps
  b.use(0xd2d0c9, KIND.panel, { lit: 0.74 });
  flat(b, [[from + 0.3, F, deep], [to, F, deep], [to, R, deep], [from + 0.3, R, deep]], [0, 0, 1]);
  flat(b, [[to - 0.05, F, deep], [to - 0.05, F, end], [to - 0.05, R, end], [to - 0.05, R, deep]], [-1, 0, 0]);
  b.use(LAMP, 0, { glow: 0.95 });
  for (const v of plain ? [] : [-4.4, -6]) b.box(from + 1.2, to - 1, R - 0.02, R - 0.02, v - 0.05, v + 0.05, 'y');
  const pane = line(-0.24, wall);
  g.use(PANE, KIND.glass, { glow: 0.03, lit: LIT });
  for (let i = 1; i < pane.length; i++) { const [p, q] = [pane[i - 1], pane[i]]; g.face([[p[0], F + top, p[1]], [q[0], F + top, q[1]], [q[0], F + head, q[1]], [p[0], F + head, p[1]]]); }
  if (!plain) {
    b.use(0x24272b, KIND.paint, ON);
    for (const [u, v, a] of [[from + 0.75, -4.6, 0], [from + 2.4, front - 0.75, 1]]) b.box(u - (a ? 0.27 : 0.03), u + (a ? 0.27 : 0.03), F + top + 0.1, F + top + 0.46, v - (a ? 0.03 : 0.27), v + (a ? 0.03 : 0.27), 'xXYzZ');
  }
  // The pillar at its beginning with the wall beside it, and the closed wall that goes on at its end
  const plate = (p, q, to) => flat(b, [[p[0], F, p[1]], [q[0], F, q[1]], [q[0], R, q[1]], [p[0], R, p[1]]], to, sized(PANELS, to[0] ? [p[1], q[1]] : [p[0], q[0]], high));
  b.use(0xf0f0ec, KIND.panel, ON);
  plate([pillar[0], pillar[2]], [pillar[0], pillar[3]], [-1, 0, 0]);
  for (const [v, k] of [[pillar[3], 1], [pillar[2], -1]]) plate([pillar[0], v], [pillar[1], v], [0, 0, k]);
  plate([from, back], [from, pillar[2]], [-1, 0, 0]);
  plate([to, back], [to, end], [1, 0, 0]);
  b.use(BLACK, KIND.paint, ON);
  b.box(pillar[0] - 0.015, pillar[1], F, F + FOOT, pillar[2] - 0.015, pillar[3] + 0.015, 'xzZ');
  b.box(from - 0.015, from, F, F + FOOT, back, pillar[2], 'x');
  b.box(to, to + 0.015, F, F + FOOT, back, end, 'X');
  const edge = [[pillar[0], pillar[2]], [pillar[0], wall], ...line(shelf, wall).filter((_, i) => plain || i % 3 !== 2), [to, end], [to, back]];
  t.wall(from, back, from, pillar[2], F - 0.5, R);
  t.wall(from, pillar[2], ...edge[0], F - 0.5, R);
  for (let i = 1; i < edge.length; i++) t.wall(...edge[i - 1].slice(0, 2), ...edge[i].slice(0, 2), F - 0.3, R);
}

// ---------- fence, walls ----------

// A fence of glass with posts of steel and a bar for the hand on the side of the platforms: along the hall, { v, u0, u1 }, or across it, { u, v0, v1 }.
export function glassFence(t, F, line) {
  const { b, g, plain } = t, [from, to] = endsOf(line), n = Math.max(1, Math.round((to - from) / (plain ? 3.2 : 1.6))), high = 1.25, hand = 1.08;
  const at = (s, y, a = 0) => { const [u, v] = spotAt(line, s, a); return [u, F + y, v]; };
  const bar = (s0, s1, y0, y1, a0, a1, sides) => { const [p, q] = [at(s0, y0, a0), at(s1, y1, a1)]; b.box(p[0], q[0], p[1], q[1], p[2], q[2], sides); };
  g.use(PANE, KIND.glass, { glow: 0.03, lit: LIT }).face([at(from, 0.08), at(to, 0.08), at(to, high), at(from, high)]);
  b.use(STEEL, KIND.steel, ON);
  for (let i = 0; i <= n; i++) { const s = from + 0.03 + ((to - from - 0.06) * i) / n; bar(s - 0.025, s + 0.025, 0, hand, -0.07, -0.02, plain && line.u === undefined ? 'zZ' : 'xXzZ'); }
  b.beam(at(from, hand, -0.05), at(to, hand, -0.05), 0.05, 0.05);
  if (!plain) { b.use(0xdcebe6, KIND.paint, ON); bar(from, to, high - 0.008, high, -0.006, 0.006, 'xXYzZ'); } // the edge of the glass
  t.wall(...spotAt(line, from), ...spotAt(line, to), F - 0.3, F + 1.2);
}

// Grey panels with white joints before a wall, from p to q, that look towards `to`. Its joints lie as high as those of the white walls.
// hole: [from, to] metres from p, where a way begins.
export function greyWall(t, F, R, p, q, to, holes = []) {
  const { b, plain } = t, long = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (s, y, out) => [p[0] + ((q[0] - p[0]) * s) / long + to[0] * out, F + y, p[1] + ((q[1] - p[1]) * s) / long + to[1] * out];
  const sheet = (s0, s1, y0, y1, out) => flat(b, [at(s0, y0, out), at(s1, y0, out), at(s1, y1, out), at(s0, y1, out)], [to[0], 0, to[1]]), high = R - F, thin = plain ? 0.015 : 0.009, [wide, tall] = PANELS;
  const free = []; // what is left between the holes
  let from = 0;
  for (const [a, c] of [...holes, [long, long]]) { if (a - from > 0.05) free.push([from, a]); from = c; }
  for (const [a, c] of free) {
    const s0 = a || -0.034, s1 = c < long ? c : long + 0.034; // at its ends it reaches round the corner
    b.use(GREY, KIND.paint, ON);
    sheet(s0, s1, FOOT, high, 0.03);
    b.use(BLACK, KIND.paint, ON);
    sheet(s0, s1, 0, FOOT, 0.034);
    b.use(PALE, KIND.paint, ON);
    for (let y = FOOT + tall; y < high - 0.2; y += tall) sheet(s0, s1, y - thin, y + thin, 0.034);
    for (let s = Math.ceil((a + 0.3) / wide) * wide; s < c - 0.3; s += wide) sheet(s - thin, s + thin, FOOT, high, 0.036);
  }
}

// ---------- lifts and screens ----------

// A lift: two leaves in a wide frame of steel, over them a green light. w: how wide its front is. deep: it stands free, so far it reaches back.
export function lift(t, F, R, { u, v, turn, w = 2.2, deep = 0 }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = w / 2, high = R - F, door = 0.6, head = 2.15, x = 0.026, thin = plain ? 0.012 : 0.006; // x: before the black foot of the wall, which stands out 0.02
    if (deep) {
      b.use(0xe2e3e0, KIND.panel, ON).box(0.01 - deep, 0, 0, high, -c, c, 'xzZ'); // the wall behind it stands at -deep
      b.use(BLACK, KIND.paint, ON).box(-deep, -0.01, 0, FOOT, -c - 0.015, c + 0.015, 'zZ');
      around(o, -deep, 0, -c, c, high);
    }
    b.use(0xb9bcbc, KIND.steel, ON);
    pad(b, PROUD, 0, high, -c, c);
    shade(b, 0.84, 0.84, 1, 1);
    b.use(0x202225, KIND.paint, ON);
    pad(b, x, 0, head + 0.05, -door - 0.05, door + 0.05);
    b.use(0xa4a7a6, KIND.steel, ON);
    for (const k of [-1, 1]) { pad(b, x + PROUD, 0.012, head, k < 0 ? -door : thin, k < 0 ? -thin : door); shade(b, 0.82, 0.82, 1, 1); }
    b.use(0x17191c, KIND.paint, ON);
    pad(b, x, 2.4, 2.62, -0.46, 0.46);
    b.use(0x57e06a, 0, { glow: 0.85 });
    pad(b, x + PROUD, 2.46, 2.56, -0.24, 0.24);
    if (plain) return;
    b.use(0x55595c, KIND.steel, ON);
    block(b, PROUD, 0.035, 0.95, 1.25, -door - 0.34, -door - 0.2, 'XYyzZ', 1); // the button
    b.use(0xff9a3c, 0, { glow: 0.8 });
    pad(b, 0.035 + PROUD * 0.5, 1.09, 1.13, -door - 0.29, -door - 0.25);
  });
}

// A flat screen high on a wall or a column, in a dark case. name: its board, 0.98 by 0.56 m.
export function screen(t, F, { u, v, turn, name, y = 2.16 }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = 0.49, h = 0.56, e = 0.035, x = 0.13;
    b.use(0x1b1d20, KIND.paint, ON);
    block(b, 0.03, x, y - e, y + h + e, -c - e, c + e, plain ? 'XzZ' : 'XYyzZ', 1);
    board(o, name, [[x + PROUD, y, c], [x + PROUD, y, -c], [x + PROUD, y + h, -c], [x + PROUD, y + h, c]]);
  });
}

// A small board flat on a wall. w, h: its size, y: its lower edge.
export function plaque(t, F, { u, v, turn, y, w, h, name }) {
  standing(t, u, F, v, turn, (o) => {
    o.b.use(0x2b2e32, KIND.paint, ON);
    block(o.b, 0, 0.03, y - 0.015, y + h + 0.015, -w / 2 - 0.015, w / 2 + 0.015, o.plain ? 'XzZ' : 'XYyzZ', 1);
    board(o, name, [[0.03 + PROUD, y, w / 2], [0.03 + PROUD, y, -w / 2], [0.03 + PROUD, y + h, -w / 2], [0.03 + PROUD, y + h, w / 2]]);
  });
}

// A white board on two posts, each with a flat foot. name: the board on it, 1.05 by 0.66 m.
export function stand(t, F, { u, v, turn, name }) {
  standing(t, u, F, v, turn, (o) => {
    const { b, plain } = o, c = 0.55, y0 = 0.98, y1 = 1.7;
    b.use(0xdcdedd, KIND.paint, ON);
    block(b, -0.02, 0.02, y0, y1, -c, c, plain ? 'xX' : 'xXYyzZ', 1);
    for (const k of [-0.36, 0.36]) {
      block(b, -0.018, 0.018, 0.02, y0, k - 0.02, k + 0.02, plain ? 'xX' : 'xXzZ', 0.8);
      b.box(-0.22, 0.22, 0, 0.025, k - 0.05, k + 0.05, plain ? 'Y' : 'xXYzZ');
    }
    board(o, name, [[0.02 + PROUD, y0 + 0.03, c - 0.025], [0.02 + PROUD, y0 + 0.03, 0.025 - c], [0.02 + PROUD, y1 - 0.03, 0.025 - c], [0.02 + PROUD, y1 - 0.03, c - 0.025]]);
    around(o, -0.22, 0.22, -c, c, y1);
  });
}

// ---------- the entrance of the mall ----------

// A short room of the mall, [u from, to, v from, to]: over its beginning a white beam with the name in big letters, on its walls a dark band and
// posters in frames, round lamps in the ceiling. The colours of floor, walls and ceiling are in hall.js.
export function* mall(t, F, R, [u0, u1, v0, v1], posters) {
  const { b, plain } = t, low = 2.3, m = (u0 + u1) / 2;
  b.use(0xf4f2ec, KIND.paint, ON).box(u0, u1, F + low, R, v0, v0 + 0.14, 'yzZ');
  standing(t, m, F, v0, -Math.PI / 2, (o) => shining(o, 'AEON', { x0: 0.03, x1: 0.11, y: low + 0.1, size: 0.5, color: 0xd0187f, side: 0x8e0f57, glow: 0.8 }));
  yield;
  for (const [u, turn, k] of [[u0, 0, 1], [u1, Math.PI, -1]]) {
    b.use(0x5a5b5a, KIND.paint, ON);
    flat(b, [[u + k * 0.012, F + 0.86, v0 + 0.14], [u + k * 0.012, F + 0.86, v1], [u + k * 0.012, F + 1.04, v1], [u + k * 0.012, F + 1.04, v0 + 0.14]], [k, 0, 0]);
    posters.forEach((name, i) => frame(t, F, { u, v: v0 + 1.1 + i * 1.35, turn, w: 0.9, h: 1.25, y: 1.16, name }));
  }
  b.use(LAMP, 0, { glow: 0.9 });
  for (let u = u0 + 1.2; u < u1 - 0.6; u += 1.65) for (const v of plain ? [v0 + 2.4] : [v0 + 1.4, v0 + 3.4]) {
    const ring = Array.from({ length: plain ? 4 : 8 }, (_, i) => { const a = (i / (plain ? 4 : 8)) * Math.PI * 2; return [u + 0.12 * Math.cos(a), R - 0.012, v + 0.12 * Math.sin(a)]; });
    flat(b, ring, DOWN);
  }
}

// ---------- the ceiling ----------

// Long thin lamps under the ceiling, across fields of it. fields: [u from, to, v from, to, along]: with `along` they lie along the hall.
const EVERY = 2.625, FIRST = 2.8; // four of them from one pair of columns to the next
export function* lamps({ b, plain }, R, fields) {
  const step = plain ? EVERY * 2 : EVERY;
  b.use(LAMP, 0, { glow: 0.95 });
  for (const [u0, u1, v0, v1, along] of fields) {
    const [a, c] = along ? [v0, v1] : [u0, u1];
    for (let s = FIRST + Math.ceil((a + 0.4 - FIRST) / EVERY) * EVERY; s < c - 0.3; s += step) {
      if (along) b.box(u0, u1, R - 0.025, R - 0.004, s - 0.045, s + 0.045, plain ? 'y' : 'yzZ');
      else b.box(s - 0.045, s + 0.045, R - 0.025, R - 0.004, v0, v1, plain ? 'y' : 'yxX');
    }
    yield;
  }
}

// Flat paler bands under the ceiling over the rows of columns: [u from, to, v].
export function bands({ b }, R, rows) {
  b.use(0xa9a7a3, KIND.paint, { lit: 0.6 });
  for (const [u0, u1, v] of rows) b.box(u0, u1, R - 0.01, R - 0.01, v - 0.62, v + 0.62, 'y');
}
