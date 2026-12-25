// The monorail station seen from the street: the cream bands across both ends of the deck, the platform ends that are open with
// pale green glass, and the two long boxes round the columns in the strip below. Sizes from chapter 7 of
// docs/handover/bukitbintang.md. The hall of the game lies 2 m lower than the real one, so the bands sit lower than the real ones.
// The frame of `standing`: x along the line to the north, y up from the rails, z to the east.

import { FLOOR } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { UP, back, flat, mix } from '../../world/fronts.js';
import { board, boardAcross, standing } from '../parts.js';

const CREAM = 0xe6cf7e, PLATE = 0x5a9a32, WHITE = 0xe9ebea;

// The band across each end of the deck, as wide as the deck: cream yellow, a bow below, the green plate with the name in the middle,
// and white plates above it up to the platforms.
export function bands(t, M) {
  const { b, plain } = t, W0 = M.v0 - 0.6, W1 = M.v1 + 0.6, m = (W0 + W1) / 2, half = (W1 - W0) / 2, n = plain ? 6 : 12;
  const top = -3.35, roof = -1.9, lowMid = -5.95, lowSide = -5.4, X = M.long + 0.05;
  const edge = (v) => mix(lowMid, lowSide, ((v - m) / half) ** 2), vs = Array.from({ length: n + 1 }, (_, i) => mix(W0, W1, i / n));
  standing(t, M.x, M.y, M.z, Math.atan2(M.tz, M.tx), (o) => {
    for (const e of [-1, 1]) {
      const x = e * X;
      b.use(CREAM, KIND.paint, { night: 0.4 });
      for (let i = 0; i < n; i++) {
        const q = [[x, edge(vs[i]), vs[i]], [x, edge(vs[i + 1]), vs[i + 1]], [x, top, vs[i + 1]], [x, top, vs[i]]];
        flat(b, q, [e, 0, 0]);
        if (!plain) flat(b, q, [-e, 0, 0]);
        flat(b, [q[0], q[1], [x - e * 0.3, q[1][1], q[1][2]], [x - e * 0.3, q[0][1], q[0][2]]], back(UP));
      }
      b.use(WHITE, KIND.panel, { night: 0.35 });
      const wall = [[x, top, W0], [x, top, W1], [x, roof, W1], [x, roof, W0]];
      flat(b, wall, [e, 0, 0]);
      if (!plain) flat(b, wall, [-e, 0, 0]);
      b.use(PLATE, KIND.paint, { night: 0.5, lit: 0.06 }).box(x, x + e * 0.12, -5.05, -4.05, m - 2.6, m + 2.6, e > 0 ? 'XyYzZ' : 'xyYzZ');
      boardAcross(o, 'mono', x + e * 0.135, -4.86, m, 4.9, 0.616, e);
    }
  });
}

// The ends of the platforms are half round: a skirt of white metal below the floor, 0.7 m of grey mesh and 1.0 m of pale green glass
// above it, open to the sky. Before, they were closed white tubs.
export function ends(t, M) {
  const { b, g, plain } = t;
  standing(t, M.x, M.y, M.z, Math.atan2(M.tz, M.tx), () => {
    for (const [k, v] of [[-1, M.v0], [1, M.v1]]) {
      const inner = k * 3.75, mid = (v + inner) / 2, r = Math.abs(v - inner) / 2, n = plain ? 6 : 14;
      for (const e of [-1, 1]) {
        const ring = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [e * (M.long + Math.sin(a) * r), mid + Math.cos(a) * r]; });
        for (let i = 0; i < n; i++) {
          const [p, q] = [ring[i], ring[i + 1]], dir = [e * Math.abs(p[1] - q[1]), 0, (p[1] + q[1]) / 2 - mid];
          const piece = (y0, y1, [a, c] = [p, q]) => [[a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]];
          b.use(0xf0f1ef, KIND.paint, { night: 0.45 });
          flat(b, piece(-1.9, FLOOR), dir);
          const f = 1.012, s = ([x, z]) => [e * M.long + (x - e * M.long) * f, mid + (z - mid) * f];
          b.use(0x5fa52a, KIND.paint, { night: 0.5 });
          flat(b, piece(-0.6, -0.2, [s(p), s(q)]), dir);
          b.use(0x575d62, KIND.louver, { night: 0.3 });
          flat(b, piece(FLOOR, FLOOR + 0.7), dir);
          flat(b, piece(FLOOR, FLOOR + 0.7), back(dir));
          g.use(0x8fa3a0, KIND.glass, { glow: 0.03 }).face(piece(FLOOR + 0.7, FLOOR + 1.7));
        }
        b.use(0xbdb9b0, KIND.concrete, { night: 0.3 });
        for (const [y, d] of [[FLOOR - 0.02, 1], [-1.9, -1]]) flat(b, ring.map(([x, z]) => [x, y, z]), [0, d, 0]);
      }
    }
  });
}

// The two long boxes in the planted strip, round the columns below the station: cream yellow, a bright green north end, adverts.
// [south end, north end] of the middle line, and the width.
const BOXES = [[[-3.5, 1333.95], [-9.18, 1314.6], 1.9], [[-14.65, 1297.05], [-20.4, 1277.5], 1.8]];
export function boxes(t) {
  for (const [from, to, w] of BOXES) {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]), turn = Math.atan2(to[1] - from[1], to[0] - from[0]), cx = (from[0] + to[0]) / 2, cz = (from[1] + to[1]) / 2;
    const ground = Math.min(t.ground(...from), t.ground(...to), t.ground(cx, cz)), a = len / 2, c = w / 2, high = 5.6;
    standing(t, cx, ground, cz, turn, (o) => {
      o.b.use(0xe3d28a, KIND.paint, { night: 0.45 }).box(-a, a, -0.15, high, -c, c, 'xYzZ');
      o.b.use(0x3aa63a, KIND.paint, { night: 0.5 });
      flat(o.b, [[a, -0.15, -c], [a, high, -c], [a, high, c], [a, -0.15, c]], [1, 0, 0]);
      for (const to of [-1, 1]) for (const [i, q] of [-0.55, 0, 0.55].entries()) {
        const d = to * (c + 0.03), x = q * a, hw = 0.75;
        board(o, i % 2 ? 'cube' : 'festive', [[x - hw * to, 1.8, d], [x + hw * to, 1.8, d], [x + hw * to, 3.8, d], [x - hw * to, 3.8, d]]);
      }
      for (const z of [-c, c]) o.wall(-a, z, a, z, -0.3, high);
      for (const x of [-a, a]) o.wall(x, -c, x, c, -0.3, high);
    });
  }
}
