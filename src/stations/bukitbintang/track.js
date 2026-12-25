// Along the monorail: the red board that hangs between its beams over the crossing, the walkway of net between the beams, and the
// screens round the two columns of the crossing. Sizes from chapter 7 of docs/handover/bukitbintang.md.

import { KIND } from '../../world/build.js';
import { UP, back, flat, front, mix } from '../../world/fronts.js';
import { board, boardAcross, standing } from '../parts.js';
import { DARK, outside } from './helpers.js';

// The beams of the game are 1.5 m deep and fall a little towards the north. The tops, in the middle of the crossing.
const DEEP = 1.5;
const beamTop = (z) => 61.5 - (1245 - z) * 0.008;

// The middle between the two beams, from the south end of the board to its north end, as in the photos.
const MIDDLE = [[-33.05, 1241.5], [-40.5, 1218.9]];
const BLACK = 0x16171b, STEEL = 0x526268;

// One board, hung from the walkway below and between the beams: 23.7 m long and 1.9 m high, 0.6 m thick, with a black frame and
// half round black ends. Dark red with white words on both sides.
function board23(t) {
  const { b, plain } = t, [A, B] = MIDDLE, f = front(A, B), g = front(B, A), L = f.long;
  const R = 0.95, H = 1.9, T = 0.3, n = plain ? 4 : 8;
  const low = (s) => beamTop(A[1] + f.along[2] * s) - DEEP - 0.75 - H; // the lower edge, s metres from the south end
  const at = (s, y, o) => f.at(s, low(s) + y, o);
  const [s0, s1] = [R, L - R];
  b.use(BLACK, KIND.paint, { night: 0.3 });
  // The straight part: a black body, and the pictures a little in front of it.
  for (const o of [T, -T]) flat(b, [at(s0, 0, o), at(s1, 0, o), at(s1, H, o), at(s0, H, o)], o > 0 ? f.out : back(f.out));
  for (const y of [0, H]) flat(b, [at(s0, y, T), at(s1, y, T), at(s1, y, -T), at(s0, y, -T)], y ? UP : back(UP));
  // The half round ends, with their faces and their rim.
  for (const [c, dir] of [[s0, -1], [s1, 1]]) {
    const arc = Array.from({ length: n + 1 }, (_, i) => { const p = (i / n) * Math.PI; return [c + dir * Math.sin(p) * R, R - Math.cos(p) * R]; });
    for (let i = 0; i < n; i++) {
      const [p, q] = [arc[i], arc[i + 1]], ms = (p[0] + q[0]) / 2 - c, my = (p[1] + q[1]) / 2 - R;
      for (const o of [T, -T]) flat(b, [at(c, R, o), at(p[0], p[1], o), at(q[0], q[1], o)], o > 0 ? f.out : back(f.out));
      flat(b, [at(p[0], p[1], T), at(q[0], q[1], T), at(q[0], q[1], -T), at(p[0], p[1], -T)], [f.along[0] * ms, my, f.along[2] * ms]);
    }
  }
  // The words, on both sides. The south part of the east side was white in 2024 to 2026: that is left out.
  for (const [fr, rev] of [[f, false], [g, true]]) {
    const lo = (s) => low(rev ? L - s : s), c = (s, y) => fr.at(s, lo(s) + y, T + 0.02);
    board(t, 'ribbon', [c(s1, 0.1), c(s0, 0.1), c(s0, H - 0.1), c(s1, H - 0.1)]);
  }
  // The hangers: thin black posts from the walkway down to the board.
  b.use(BLACK, KIND.paint, { night: 0.3 });
  const posts = plain ? 3 : 6;
  for (let i = 0; i < posts; i++) {
    const s = mix(s0 + 1, s1 - 1, i / (posts - 1)), [x, , z] = f.at(s, 0, 0);
    b.beam([x, low(s) + H, z], [x, beamTop(z) - 0.75 - 0.14, z], 0.08, 0.08);
  }
}

// The line of the walkway: from the north end of the station over the crossing, on the middle of the two beams.
const WALK = [[-19.25, 1282], [-25.75, 1262.5], [-31.55, 1245.8], [-37.95, 1227], [-43.95, 1208], [-44.9, 1205]];
function walkway(t) {
  const { b, plain } = t, s = outside(WALK, [100, 1200], 0), half = 1.55, left = s.push(half), right = s.push(-half);
  const up = (p, d = 0) => [p[0], beamTop(p[1]) - 0.75 + d, p[1]];
  b.use(STEEL, KIND.steel, { night: 0.3 });
  for (let i = 1; i < s.line.length; i++) {
    const [a, c, d, e] = [left[i - 1], left[i], right[i], right[i - 1]];
    flat(b, [up(a), up(c), up(d), up(e)], UP);
    flat(b, [up(a, -0.14), up(c, -0.14), up(d, -0.14), up(e, -0.14)], back(UP));
    flat(b, [up(a), up(c), up(c, -0.14), up(a, -0.14)], s.outs[i - 1]);
    flat(b, [up(e), up(d), up(d, -0.14), up(e, -0.14)], back(s.outs[i - 1]));
    if (plain) continue;
    // A low net on both sides.
    b.use(0x3b474c, KIND.louver, { night: 0.3 });
    for (const [p, q, to] of [[a, c, s.outs[i - 1]], [e, d, back(s.outs[i - 1])]]) {
      flat(b, [up(p), up(q), up(q, 0.55), up(p, 0.55)], to);
      flat(b, [up(p), up(q), up(q, 0.55), up(p, 0.55)], back(to));
    }
    b.use(STEEL, KIND.steel, { night: 0.3 });
  }
}

export function ribbons(t) {
  walkway(t);
  board23(t);
}

// The two columns of the crossing, K0 in the south and KN in the north, are columns of the map: they get a black coat, a
// black head under the beams, and a cube of screens. The map has them 8 m and 4 m away from where they stand in reality; `columns` of the site
// in shared/stations.js moves them, and these are the real places (chapter 7.2). The pictures are made up.
// [x, z, the way of the line, along the track, across it, lower and upper edge of the screens, lower and upper edge of the head]
export const COLUMNS = [[-27.8, 1253.2, -1.91, 4.4, 2.1, 3.5, 6.4, 7.0, 8.3, 5.4, 4.95], [-40.8, 1213.8, -1.89, 3.8, 1.8, 4.1, 6.4, 6.7, 8.6, 6.0, 4.8]];
export function wraps(t) {
  COLUMNS.forEach(([x, z, turn, along, across, low, high, h0, h1, headAlong, headAcross], i) => {
    const ground = t.ground(x, z), top = beamTop(z) - DEEP - ground; // the underside of the beams
    standing(t, x, ground, z, turn, (o) => {
      const [a, c] = [along / 2, across / 2];
      o.b.use(DARK, KIND.paint, { night: 0.5 });
      o.b.box(-1.1, 1.1, -0.4, low, -0.7, 0.7, 'xXzZ').box(-a, a, low, high, -c, c, 'xXyYzZ').box(-headAlong / 2, headAlong / 2, h0, h1, -headAcross / 2, headAcross / 2, 'xXyYzZ');
      o.b.use(0xc3c1bb, KIND.concrete, { night: 0.2 }).box(-0.9, 0.9, h1, top, -0.8, 0.8, 'xXzZ');
      const names = i % 2 ? ['cube', 'festive'] : ['festive', 'cube'], w = c * 0.93, k = a / 2;
      for (const to of [-1, 1]) {
        boardAcross(o, names[0], to * (a + 0.03), low + 0.12, 0, w * 2, high - low - 0.24, to);
        for (const m of [-1, 1]) {
          const d = to * (c + 0.03), q = m * k;
          board(o, names[(m > 0) === (to > 0) ? 0 : 1], [[q - w * to, low + 0.12, d], [q + w * to, low + 0.12, d], [q + w * to, high - 0.12, d], [q - w * to, high - 0.12, d]]);
        }
      }
    });
  });
}
