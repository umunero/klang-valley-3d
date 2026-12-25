// Pieces for Berjaya Times Square: where the land is, which parts of a wall can be seen, and walls with piers.
// See docs/places/timessquare.md. Nothing here needs three.js.

import { DOWN, UP, back, flat, front, mix } from '../../world/fronts.js';
import { ALL, at, inside } from './timesplan.js';

// Colours. The stone is the pinkish brown-grey of the front (by eye, Street View of May 2024); the salmon is the south side.
export const C = {
  stone: 0x7b5f52, pier: 0x8f6f60, dark: 0x45372f, salmon: 0xc59c84, roof: 0x77716a, cream: 0xe5d4b6, white: 0xece7dc,
  ribbon: 0x5d6670, black: 0x20262c, lamp: 0xfff1d2, floor: 0xb9a58a,
};

// Where the land is and where the roofs are, for the parts and the towers. ground(u, v): the height of the land at a place of the frame.
export function levels(ground) {
  const info = new Map(), cache = new Map();
  for (const p of ALL) {
    const ys = p.poly.reduce((s, [u, v]) => s + ground(u, v), 0) / p.poly.length;
    info.set(p, { ys, roof: ys + p.top });
  }
  const lv = {
    ground,
    of: (p) => info.get(p),
    // The highest roof at a place, not counting `except`.
    roofAt(u, v, except) {
      let y = 0;
      for (const p of ALL) if (p !== except && inside(p.poly, u, v)) y = Math.max(y, info.get(p).roof);
      return y;
    },
    // The sides of a part, with the stretches that can be seen.
    sides(p) {
      if (!cache.has(p)) cache.set(p, sidesOf(p, lv));
      return cache.get(p);
    },
  };
  return lv;
}

// The sides of an outline: { i, len, w, runs }. w is a front() from the first corner to the next, looking out. A run { s0, s1, y } is a
// stretch of the side, in metres from its start, where y is the height of the roof that hides the foot of the wall (0: nothing does).
// Where a part that is as high or higher stands against the wall, there is no run.
function sidesOf(p, lv, step = 5) {
  const own = lv.of(p), n = p.poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = p.poly[i], c = p.poly[(i + 1) % n], len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len < 0.5) continue;
    const k = Math.max(1, Math.ceil(len / step)), nu = (c[1] - a[1]) / len, nv = -(c[0] - a[0]) / len, runs = [];
    let run = null;
    for (let j = 0; j < k; j++) {
      const f = (j + 0.5) / k, y = lv.roofAt(mix(a[0], c[0], f) + nu * 0.7, mix(a[1], c[1], f) + nv * 0.7, p);
      if (y >= own.roof - 0.01) { run = null; continue; }
      if (run && Math.abs(run.y - y) < 0.01) run.s1 = ((j + 1) * len) / k;
      else runs.push((run = { s0: (j * len) / k, s1: ((j + 1) * len) / k, y }));
    }
    out.push({ i, len, w: front(at(...a), at(...c)), runs });
  }
  return out;
}

// The height of the land s metres along a front.
export const footAt = (t, w, s) => {
  const q = w.at(s, 0, 0);
  return t.ground(q[0], q[2]);
};

// A flat wall along a front from s0 to s1, o metres out. foot, top: a height, or one for each end. The picture runs in metres along the
// wall and up from y0. across: how many metres of the picture to the metre of the wall, along it (for windows that fit a bay); the
// picture starts at `from` metres.
export function sheet(b, w, s0, s1, foot, top, o, y0, across = 1, from = 0) {
  const [f0, f1] = Array.isArray(foot) ? foot : [foot, foot], [h0, h1] = Array.isArray(top) ? top : [top, top], c = w.at, a = (s0 - from) * across, e = (s1 - from) * across;
  flat(b, [c(s0, f0, o), c(s1, f1, o), c(s1, h1, o), c(s0, h0, o)], w.out, [[a, f0 - y0], [e, f1 - y0], [e, h1 - y0], [a, h0 - y0]]);
}

// A pier along a front: its face, its top and, by `ends` (1: at s0, 2: at s1), its sides. There is no foot and no back.
export function pier(b, w, s0, s1, y0, y1, o0, o1, ends = 3) {
  const c = w.at;
  flat(b, [c(s0, y0, o1), c(s1, y0, o1), c(s1, y1, o1), c(s0, y1, o1)], w.out, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]]);
  flat(b, [c(s0, y1, o0), c(s1, y1, o0), c(s1, y1, o1), c(s0, y1, o1)], UP);
  if (ends & 1) flat(b, [c(s0, y0, o0), c(s0, y0, o1), c(s0, y1, o1), c(s0, y1, o0)], back(w.along), [[o0, y0], [o1, y0], [o1, y1], [o0, y1]]);
  if (ends & 2) flat(b, [c(s1, y0, o0), c(s1, y0, o1), c(s1, y1, o1), c(s1, y1, o0)], w.along, [[o0, y0], [o1, y0], [o1, y1], [o0, y1]]);
}

// A ledge along a front, from s0 to s1: its face, the top and the underside. Heights may differ at the two ends, so that it follows the land.
export function ledge(b, w, s0, s1, foot, top, o0, o1, { under = false } = {}) {
  const [f0, f1] = Array.isArray(foot) ? foot : [foot, foot], [h0, h1] = Array.isArray(top) ? top : [top, top], c = w.at;
  flat(b, [c(s0, f0, o1), c(s1, f1, o1), c(s1, h1, o1), c(s0, h0, o1)], w.out, [[s0, f0], [s1, f1], [s1, h1], [s0, h0]]);
  flat(b, [c(s0, h0, o0), c(s1, h1, o0), c(s1, h1, o1), c(s0, h0, o1)], UP);
  if (under) flat(b, [c(s0, f0, o0), c(s1, f1, o0), c(s1, f1, o1), c(s0, f0, o1)], DOWN);
}

// The sides of a closed outline of [u, v] points, as fronts, for places that do not care about hidden walls.
export function edges(poly) {
  return poly.map((p, i) => {
    const q = poly[(i + 1) % poly.length];
    return { i, len: Math.hypot(q[0] - p[0], q[1] - p[1]), w: front(at(...p), at(...q)) };
  });
}

// The ring of a rectangle of the frame, as places of the world.
export const rect = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
