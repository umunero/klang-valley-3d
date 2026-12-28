// What the places of Bukit Bintang share: a line that turns away from a house, rounded corners, and screens along a front.
// Every place has a file of its own in this folder; look.js puts them together.

import { KIND } from '../../world/build.js';
import { UP, back, flat, front, mix } from '../../world/fronts.js';
import { board } from '../parts.js';

export const DARK = 0x211d18, LAMP = 0xfff4dc;
export const off = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Rounds the corners of a line.
export const round = (line, times) => {
  for (; times > 0; times--) line = [line[0], ...line.slice(1).flatMap((q, i) => { const p = line[i]; return [[mix(p[0], q[0], 0.25), mix(p[1], q[1], 0.25)], [mix(p[0], q[0], 0.75), mix(p[1], q[1], 0.75)]]; }), line.at(-1)];
  return line;
};
// Turns a line so that its left side looks away from a place in the building, and moves it out by o metres.
export function outside(line, inside, o) {
  const f = front(line[0], line.at(-1)), m = line[line.length >> 1];
  if (f.out[0] * (m[0] - inside[0]) + f.out[2] * (m[1] - inside[1]) < 0) line = [...line].reverse();
  const outs = line.slice(1).map((q, i) => front(line[i], q).out);
  const push = (by) => line.map((p, i) => {
    const a = outs[Math.max(0, i - 1)], c = outs[Math.min(outs.length - 1, i)], x = a[0] + c[0], z = a[2] + c[2], l = x * x + z * z || 1;
    return [p[0] + (x * 2 * by) / l, p[1] + (z * 2 * by) / l];
  });
  return { line, outs, at: push(o), push };
}

// A screen along a line in front of a house, bent like the line, from y0 to y1. It has a dark frame and a back.
export function screen(t, name, line, inside, y0, y1, { out = 0.8, deep = 0.5, edge = 0.25, frame = DARK } = {}) {
  const s = outside(line, inside, out), rear = s.push(out - deep), { b } = t, [u0, v0, u1, v1, on] = t.part(name);
  const long = s.at.slice(1).reduce((sum, q, i) => sum + off(s.at[i], q), 0);
  let gone = 0;
  for (let i = 1; i < s.at.length; i++) {
    const [p, q, pr, qr] = [s.at[i - 1], s.at[i], rear[i - 1], rear[i]], d = s.outs[i - 1], lift = ([x, z], k = 0.03) => [x + d[0] * k, z + d[2] * k];
    b.use(frame, KIND.paint, { night: 0.3 });
    flat(b, [[p[0], y0 - edge, p[1]], [q[0], y0 - edge, q[1]], [q[0], y1 + edge, q[1]], [p[0], y1 + edge, p[1]]], d);
    flat(b, [[pr[0], y0 - edge, pr[1]], [qr[0], y0 - edge, qr[1]], [qr[0], y1 + edge, qr[1]], [pr[0], y1 + edge, pr[1]]], back(d));
    for (const [y, dir] of [[y1 + edge, UP], [y0 - edge, back(UP)]]) flat(b, [[p[0], y, p[1]], [q[0], y, q[1]], [qr[0], y, qr[1]], [pr[0], y, pr[1]]], dir);
    // The line runs from the right to the left for who reads the board.
    const a = gone / long, c = (gone += off(p, q)) / long, P = lift(p), Q = lift(q);
    t.signs.add([[Q[0], y0, Q[1]], [P[0], y0, P[1]], [P[0], y1, P[1]], [Q[0], y1, Q[1]]].map((v) => t.move(...v)), [mix(u0, u1, 1 - c), v0, mix(u0, u1, 1 - a), v1, on]);
  }
  for (const [i, k] of [[0, -1], [s.at.length - 1, 1]]) {
    const w = front(s.line[Math.max(0, i - 1)], s.line[Math.max(1, i)]).along, p = s.at[i], r = rear[i];
    flat(b, [[p[0], y0 - edge, p[1]], [r[0], y0 - edge, r[1]], [r[0], y1 + edge, r[1]], [p[0], y1 + edge, p[1]]], w.map((v) => v * k));
  }
}

// The same as clad() in parts.js, but only the bands whose colour is a function of the panel are cut into panels. A band of one colour is
// one piece for every wall, so a wall of 20 bands and 30 panels is 20 pieces and not 600. The picture is the same. The ledge of a band that
// stands out has its top and its underside only where somebody can see them: the top where the band above is not as far out, the underside
// where the band below is not.
// The middle of the colours that a function of the number of the panel goes round (patterns of 1, 2, 3 or 6 colours).
const middle = (color) => {
  const all = Array.from({ length: 6 }, (_, n) => color(n)), part = (shift) => Math.round(all.reduce((sum, c) => sum + ((c >> shift) & 255), 0) / all.length);
  return (part(16) << 16) | (part(8) << 8) | part(0);
};

// No camera of the game comes higher than this, in metres over the sea, so nobody sees the upper side of a ledge above it.
const EYES = 68;

export function cladding(t, line, inside, from, bands, { panel = 0, off = 0.45 } = {}) {
  const { b } = t, last = bands.length - 1;
  const sides = line.slice(1).map((q, i) => { const w = front(line[i], q), m = w.at(w.long / 2); return w.out[0] * (m[0] - inside[0]) + w.out[2] * (m[2] - inside[1]) < 0 ? { ...w, out: back(w.out) } : w; });
  const corner = (i, o) => {
    const n0 = sides[Math.max(0, i - 1)].out, n1 = sides[Math.min(sides.length - 1, i)].out, x = n0[0] + n1[0], z = n0[2] + n1[2], l = x * x + z * z || 1;
    return [line[i][0] + (x * 2 * o) / l, line[i][1] + (z * 2 * o) / l];
  };
  const inward = ([x, y, z], w, o) => [x - w.out[0] * o, y, z - w.out[2] * o];
  let along = 0, number = 0;
  for (const [i, w] of sides.entries()) {
    const n = panel ? Math.max(1, Math.round(w.long / (t.plain ? panel * 3 : panel))) : 1;
    let low = from;
    for (const [j, { to, color, kind = KIND.panel, night = 0.25, lit = 0, glow = 0, out = 0 }] of bands.entries()) {
      const o = off + out, p = corner(i, o), q = corner(i + 1, o), at = (s, y) => [mix(p[0], q[0], s), y, mix(p[1], q[1], s)];
      // Weak devices get one colour for a band whose panels change colour: the middle of the colours it goes round. It is one piece, not one for every panel.
      const varies = typeof color === 'function' && !t.plain, one = typeof color === 'function' ? (varies ? null : middle(color)) : color;
      const cut = varies ? n : 1, below = j ? bands[j - 1].out ?? 0 : 0, above = j < last ? bands[j + 1].out ?? 0 : -1;
      for (let k = 0; k < cut; k++) {
        const s0 = k / cut, s1 = (k + 1) / cut;
        b.use(varies ? color(number + k) : one, kind, { night, lit, glow });
        flat(b, [at(s0, low), at(s1, low), at(s1, to), at(s0, to)], w.out, [[along + s0 * w.long, low], [along + s1 * w.long, low], [along + s1 * w.long, to], [along + s0 * w.long, to]]);
        if ((out > 0.02 && above < out - 0.02 || j === last) && to < EYES) flat(b, [at(s0, to), at(s1, to), inward(at(s1, to), w, o), inward(at(s0, to), w, o)], [0, 1, 0]);
        if (out > 0.02 && below < out - 0.02) flat(b, [at(s0, low), at(s1, low), inward(at(s1, low), w, o), inward(at(s0, low), w, o)], [0, -1, 0]);
      }
      low = to;
    }
    number += n;
    along += w.long;
  }
  // The two open ends. A line that comes back to its start has none: they would be inside the house.
  const shut = Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < 0.01;
  for (const [i, w, k] of shut ? [] : [[0, sides[0], -1], [line.length - 1, sides.at(-1), 1]]) {
    let low = from;
    for (const { to, color, kind = KIND.panel, night = 0.25, lit = 0, glow = 0, out = 0 } of bands) {
      const p = corner(i, off + out), q = line[i];
      b.use(typeof color === 'function' ? (t.plain ? middle(color) : color(0)) : color, kind, { night, lit, glow });
      flat(b, [[q[0], low, q[1]], [p[0], low, p[1]], [p[0], to, p[1]], [q[0], to, q[1]]], [w.along[0] * k, 0, w.along[2] * k]);
      low = to;
    }
  }
}

// Round things with an upright axis at x, z (lanterns, lamp heads): `profile` is [height, radius] from the bottom to the top, `sides` corners round.
// The bottom and the top stay open unless `caps` has 'b' or 't': nobody looks into a lantern, and a tube would pay 2 caps of its own.
export function lathe(b, x, z, profile, sides, caps = '') {
  const rings = profile.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2; return [x + Math.cos(a) * r, y, z - Math.sin(a) * r]; }));
  b.skin(rings);
  if (caps.includes('b')) b.face([...rings[0]].reverse());
  if (caps.includes('t')) b.face(rings.at(-1));
}

// A bar with four sides and open ends, `wide` across and `high` up: what a beam of parts.js is, without its two ends (4 triangles less).
// Nobody looks at the end of a bar that lies on a roof or hangs from one. For posts that stand on the floor it is the same.
// `not`: sides that something else covers for good, so they are left out too: 'u' the upper one, 'd' the lower one.
export function bar(b, a, c, wide, high = wide, not = '') {
  const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d) || 1, flatLong = Math.hypot(d[0], d[2]);
  const r = flatLong > 1e-3 ? [d[2] / flatLong, 0, -d[0] / flatLong] : [1, 0, 0];
  const u = [(d[1] * r[2] - d[2] * r[1]) / l, (d[2] * r[0] - d[0] * r[2]) / l, (d[0] * r[1] - d[1] * r[0]) / l];
  const at = (q, i, k) => q.map((v, n) => v + (r[n] * i * wide) / 2 + (u[n] * k * high) / 2);
  for (const [[i, k], [m, n], to, side] of [[[-1, -1], [-1, 1], back(r)], [[1, -1], [1, 1], r], [[-1, 1], [1, 1], u, 'u'], [[-1, -1], [1, -1], back(u), 'd']]) if (!side || !not.includes(side)) flat(b, [at(a, i, k), at(a, m, n), at(c, m, n), at(c, i, k)], to, [[0, 0], [0, 0.1], [l, 0.1], [l, 0]]);
}

// A thin rod between two points, for wires and rails of a few centimetres. It has three sides, one bar less: nobody can tell at that size.
export function rod(b, a, c, w) {
  const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d) || 1, flatLong = Math.hypot(d[0], d[2]);
  const r = flatLong > 1e-3 ? [d[2] / flatLong, 0, -d[0] / flatLong] : [1, 0, 0];
  const u = [(d[1] * r[2] - d[2] * r[1]) / l, (d[2] * r[0] - d[0] * r[2]) / l, (d[0] * r[1] - d[1] * r[0]) / l];
  const ring = [[-0.5, -0.29], [0.5, -0.29], [0, 0.58]], at = (q, [i, k]) => q.map((v, n) => v + (r[n] * i + u[n] * k) * w);
  for (let n = 0; n < 3; n++) {
    const p = ring[n], q = ring[(n + 1) % 3];
    flat(b, [at(a, p), at(a, q), at(c, q), at(c, p)], r.map((v, m) => v * (p[0] + q[0]) + u[m] * (p[1] + q[1])), [[0, 0], [0, 0.1], [l, 0.1], [l, 0]]);
  }
}

// The sign of a shop for weak devices: the board alone, without the little hood of four pieces round it (shopSign in parts.js).
export function shopBoard(t, name, [, x, z, turn, y, w, h]) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (d, k, up) => [x + c * d - s * k, y + up, z + s * d + c * k], W = w / 2 + 0.06, top = h + 0.04, out = 0.16;
  board(t, name, [at(out, W, -0.04), at(out, -W, -0.04), at(out, -W, top), at(out, W, top)]);
}
