// What the places of Bukit Bintang share: a line that turns away from a house, rounded corners, and screens along a front.
// Every place has a file of its own in this folder; look.js puts them together.

import { KIND } from '../../world/build.js';
import { UP, back, flat, front, mix } from '../../world/fronts.js';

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
