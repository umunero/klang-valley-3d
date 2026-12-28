// Berjaya Times Square: what stands before the front on Jalan Imbi. The footbridge with a glass roof, 8 to 15 m over the street, the
// arched canopy of the porch under it, and the big screen on its black pillar. See docs/places/timessquare.md.

import { KIND } from '../../world/build.js';
import { DOWN, UP, back, flat, front, mix } from '../../world/fronts.js';
import { board } from '../parts.js';
import { footAt } from './timesparts.js';
import { FRONT, PARTS, PORCH, WIDE, at, pilaster } from './timesplan.js';

const PALE = 0xd9d4c8, STEEL = 0xe3e5e2, GLASS = 0x8fb3bb, BLACK = 0x1d2023, CREAM = 0xf0e8d6;

// Metres out of the front (o) and over the street (y). The deck and the roof are 8 to 15 m up [R]; the rest is a guess.
export const BRIDGE = { from: 1, to: 146, o0: 1.2, o1: 5.2, low: 8, deck: 8.6, eave: 12.4, crown: 14.8 };
// The pilasters that have a column under the outer edge: no road, path, porch or bollard is there (tests/timesfront.test.js).
export const COLUMNS = [5, 8, 13, 18, 20];
export const COLUMN_O = 4.6;
// The screen: metres along the front and out from it, and how high it hangs.
export const SCREEN = { s: 98, o: 13.2, wide: 9, high: 5, low: 8 };

export function* footbridge(t, lv) {
  const { b, g, plain } = t, ys = lv.of(PARTS[0]).ys, w = front(at(0, 0), at(FRONT, 0));
  const { from, to, o0, o1, low, deck, eave, crown } = BRIDGE, mid = (o0 + o1) / 2, out = (o1 - o0) / 2 + 0.2;
  const face = (s0, s1, y0, y1, o, dir) => flat(b, [w.at(s0, ys + y0, o), w.at(s1, ys + y0, o), w.at(s1, ys + y1, o), w.at(s0, ys + y1, o)], dir);
  const level = (y, a, c, dir) => flat(b, [w.at(from, ys + y, a), w.at(to, ys + y, a), w.at(to, ys + y, c), w.at(from, ys + y, c)], dir);

  // The deck.
  b.use(PALE, KIND.concrete, { night: 0.35 });
  face(from, to, low, deck, o1, w.out);
  face(from, to, low, deck, o0, back(w.out));
  level(deck, o0, o1, UP);
  level(low, o0, o1, DOWN);
  for (const [s, dir] of [[from, back(w.along)], [to, w.along]]) flat(b, [w.at(s, ys + low, o0), w.at(s, ys + low, o1), w.at(s, ys + deck, o1), w.at(s, ys + deck, o0)], dir);
  yield;

  // Glass along both sides, and the round glass roof: [o, height] from one eave over to the other.
  const n = plain ? 2 : 6, arc = Array.from({ length: n + 1 }, (_, k) => [mid - Math.cos((Math.PI * k) / n) * out, eave + Math.sin((Math.PI * k) / n) * (crown - eave)]);
  g.use(GLASS, KIND.glass, { glow: 0.08 });
  for (const o of [o0 + 0.05, o1 - 0.05]) flat(g, [w.at(from, ys + deck, o), w.at(to, ys + deck, o), w.at(to, ys + eave, o), w.at(from, ys + eave, o)], w.out);
  for (let k = 0; k < n; k++) {
    const [a, ya] = arc[k], [c, yc] = arc[k + 1];
    flat(g, [w.at(from, ys + ya, a), w.at(to, ys + ya, a), w.at(to, ys + yc, c), w.at(from, ys + yc, c)], UP);
  }
  // Posts and ribs of white steel over each pilaster, and the gutters.
  b.use(STEEL, KIND.steel, { night: 0.45, lit: 0.05 });
  const marks = [from, ...Array.from({ length: 22 }, (_, k) => pilaster(k)).filter((s) => s > from + 1 && s < to - 1), to];
  for (const s of marks) {
    for (const o of [o0, o1]) b.beam(w.at(s, ys + deck, o), w.at(s, ys + eave, o), 0.14, 0.14);
    if (plain) continue;
    for (let k = 0; k < n; k++) b.beam(w.at(s, ys + arc[k][1], arc[k][0]), w.at(s, ys + arc[k + 1][1], arc[k + 1][0]), 0.1, 0.12);
  }
  for (const [o, y] of [[o0 - 0.2, eave], [o1 + 0.2, eave], ...(plain ? [] : [[mid, crown], [o1, deck + 1.1]])]) b.beam(w.at(from, ys + y, o), w.at(to, ys + y, o), 0.16, 0.16);
  // A line of light under the roof.
  b.use(0xfff1d2, KIND.paint, { glow: 0.9, night: 0.5 });
  flat(b, [w.at(from, ys + eave - 0.05, mid - 0.15), w.at(to, ys + eave - 0.05, mid - 0.15), w.at(to, ys + eave - 0.05, mid + 0.15), w.at(from, ys + eave - 0.05, mid + 0.15)], DOWN);
  yield;

  // The columns.
  b.use(PALE, KIND.concrete, { night: 0.35 });
  for (const k of COLUMNS) {
    const s = pilaster(k), [x, , z] = w.at(s, 0, COLUMN_O);
    b.tube([x, footAt(t, w, s) - 0.5, z], [x, ys + low, z], 0.35, 0.35, plain ? 6 : 10, false);
    t.wall(x - 0.35, z - 0.35, x + 0.35, z + 0.35, t.ground(x, z) - 0.5, ys + low);
    t.wall(x - 0.35, z + 0.35, x + 0.35, z - 0.35, t.ground(x, z) - 0.5, ys + low);
  }
}

// The canopy over the porch: an arch from side to side, under the footbridge.
export function canopy(t, lv) {
  const { b, plain } = t, ys = lv.of(PARTS[0]).ys, w = front(at(0, 0), at(FRONT, 0));
  const [p0, p1] = PORCH.map(pilaster), s0 = p0 + WIDE / 2, s1 = p1 - WIDE / 2, n = plain ? 6 : 16, o0 = -0.4, o1 = 4.2, thick = 0.35;
  const y = (k) => ys + 4.8 + Math.sin((Math.PI * k) / n) * 2.6, s = (k) => mix(s0, s1, k / n);
  for (let k = 0; k < n; k++) {
    const q = (o, up) => [w.at(s(k), y(k) + up, o), w.at(s(k + 1), y(k + 1) + up, o)];
    const [a, c] = q(o0, 0), [d, e] = q(o1, 0), [f, h] = q(o0, thick), [i, j] = q(o1, thick);
    b.use(CREAM, KIND.paint, { night: 0.5, lit: 0.05 });
    flat(b, [f, h, j, i], UP);
    flat(b, [d, e, j, i], w.out);
    b.use(0xfff1d2, KIND.plain, { night: 0.6, lit: 0.45 });
    flat(b, [a, c, e, d], DOWN);
  }
}

// The big screen on its black pillar, in the strip between the pavement and the road.
export function screen(t) {
  const { b, plain } = t, w = front(at(0, 0), at(FRONT, 0)), { s, o, wide, high, low } = SCREEN, gr = footAt(t, w, s);
  const [x, , z] = w.at(s, 0, o), a = s - wide / 2, c = s + wide / 2;
  b.use(BLACK, KIND.paint, { night: 0.25 });
  b.tube([x, gr - 0.4, z], [x, gr + low + 0.2, z], 0.45, 0.4, plain ? 6 : 10, false);
  t.wall(x - 0.45, z - 0.45, x + 0.45, z + 0.45, gr - 0.5, gr + low);
  t.wall(x - 0.45, z + 0.45, x + 0.45, z - 0.45, gr - 0.5, gr + low);
  // The case: a box 0.5 m thick, the picture on its face to the road.
  const q = (at0, h, deep) => w.at(at0, gr + h, o + deep);
  flat(b, [q(a, low, -0.25), q(c, low, -0.25), q(c, low + high, -0.25), q(a, low + high, -0.25)], back(w.out));
  flat(b, [q(a, low, 0.25), q(c, low, 0.25), q(c, low + high, 0.25), q(a, low + high, 0.25)], w.out);
  flat(b, [q(a, low + high, -0.25), q(c, low + high, -0.25), q(c, low + high, 0.25), q(a, low + high, 0.25)], UP);
  flat(b, [q(a, low, -0.25), q(c, low, -0.25), q(c, low, 0.25), q(a, low, 0.25)], DOWN);
  for (const [end, dir] of [[a, back(w.along)], [c, w.along]]) flat(b, [q(end, low, -0.25), q(end, low, 0.25), q(end, low + high, 0.25), q(end, low + high, -0.25)], dir);
  board(t, 'timesScreen', [q(c - 0.3, low + 0.3, 0.3), q(a + 0.3, low + 0.3, 0.3), q(a + 0.3, low + high - 0.3, 0.3), q(c - 0.3, low + high - 0.3, 0.3)]);
}
