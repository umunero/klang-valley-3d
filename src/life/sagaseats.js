// The seats of the first Proton Saga, after photos of a restored one from 1990, see docs/handover/saga.md. What is soft comes from Blender (models/saga-seat.py and models/saga-bench.py), what is hard is made here.
// Only sagacabin.js loads this.

import BENCH from '../models/saga-bench.js';
import FRONT from '../models/saga-seat.js';
import { model } from '../world/model.js';
import { K, add, dot, soft, spread, sub, unit } from './carshapes.js';
import { C, hardOf } from './cabinpaint.js';
import { cover } from './sagacovers.js';
import { AHEAD, RIGHT, arcs, bar, panel, pebble, plane, turned } from './shaping.js';

const DARK = hardOf(0x1e1d1c), COATED = hardOf(0x141517), IRON = { hex: 0x3b3b36, kind: K.cast }, STEEL = { hex: 0xaeb1b1, kind: K.cast };
export const SEAT_Z = 0.34, SEAT_X = -0.07; // how far the middle of a front seat is from the middle of the car, and how far it is pushed back on its rails

const COLORS = { [C.skin]: 0x231f1d, [C.cloth]: 0x676a6c, [C.tweed]: 0x4e5051 }; // of what comes from Blender, measured again on the photos: the vinyl is a brownish black

// The pieces of a shape from Blender, and how deep each of their places lies between its neighbours: 0 where the cloth bulges, more in a seam and beside the piping. Less light gets there.
const known = new Map(), CORD = 0x1f1d1c; // the piping of the bench has no grain
function piecesOf(shape) {
  if (known.has(shape)) return known.get(shape);
  const list = [], at = new Map();
  let mat = null;
  model({ b: { move: null, use: (hex, kind) => { mat = { hex: COLORS[kind] ?? hex, kind, shady: true, ...(kind === C.hide && hex === CORD ? { satin: 4 } : {}) }; }, face: (pts, ns, laid) => { const flat = ns ? null : unit(spread(pts)); list.push({ mat, pts, ns: ns ?? pts.map(() => flat), laid }); } } }, shape);
  for (const f of list) {
    f.at = f.pts.map((p, i) => {
      const key = p.map((v) => Math.round(v * 2000)).join(), one = at.get(key) ?? { way: [0, 0, 0], beside: [] };
      one.way = add(one.way, f.ns[i]);
      one.beside.push(sub(f.pts.at(i - 1), p), sub(f.pts[(i + 1) % f.pts.length], p));
      at.set(key, one);
      return one;
    });
  }
  for (const one of at.values()) {
    const way = unit(one.way);
    one.deep = one.beside.reduce((s, d) => s + Math.max(0, dot(way, unit(d))), 0) / one.beside.length;
  }
  known.set(shape, list);
  return list;
}
// How dark it is in the gap of a front seat where its back stands on the cushion
const gap = ([x, y]) => 0.92 * soft(0.07, 0.03, x) * soft(0.475, 0.445, y);
// Draws such a shape with a pen. x: how far ahead it is, z: where its middle is. put: what turns a place and a way of it, for a shape that does not stand like the car; flip: that mirrors it
export function poured(pen, shape, x0, z, around = (draw) => draw(), put = null) {
  const seen = new Map(), shade = (p, n) => { const key = `${p.map((v) => Math.round(v * 2000))}/${n.map((v) => Math.round(v * 12))}`; if (!seen.has(key)) seen.set(key, pen.dim(p, n)); return seen.get(key); };
  for (const piece of piecesOf(shape)) {
    const { mat, pts, laid, at } = put?.flip ? { ...piece, pts: piece.pts.toReversed(), at: piece.at.toReversed() } : piece;
    const ns = put ? (put.flip ? piece.ns.toReversed() : piece.ns).map(put.way) : piece.ns, places = put ? pts.map(put.at) : pts.map(([x, y, q]) => [x + x0, y, q + z]);
    // The vinyl of the front seats shines the same all around, as on every photo
    const most = mat.kind === C.flesh ? 0.22 : 0.6, dim = places.map((p, i) => { const got = shade(p, ns[i]), less = 1 - (1 - (mat.kind === C.skin && shape === FRONT ? 0.3 + 0.26 * got : got)) * (shape === FRONT ? 1 - gap(pts[i]) : 1); return less + (1 - less) * Math.min(most, Math.max(0, at[i].deep - 0.05) * 1.7); });
    around(() => pen.face(mat, places, ns, dim.map((v, i) => (laid ? [v, ...laid[i]] : [v, pts[i][1]]))), mat, places);
  }
}
const UPWARDS = [0, 1, 0];

// A front seat. s: 1 for the right one, -1 for the left one
export function seat(pen, s) {
  const z = s * SEAT_Z;
  poured(pen, FRONT, SEAT_X, z);
  // Its head rest stands on two posts. Hardly anything of them is seen between the cup above, in the head rest, and the small collar in the seat
  const up = [-0.1664, 0.986, 0], ahead = [0.986, 0.1664, 0], foot = [SEAT_X - 0.1704, 0.9453, 0];
  for (const w of [-0.067, 0.067]) {
    const at = (h) => add(add(foot, up, h), RIGHT, z + w);
    bar(pen, STEEL, [at(-0.004), at(0.034)], 0.0052, { n: 9 });
    pebble(pen, DARK, plane(at(0.0095), RIGHT, ahead), panel(-0.018, 0.018, -0.016, 0.016, 0.006, { n: 3 }), [[0.0045, 0], [0.0032, 0.001], [0.0004, 0.0085], [0, 0.0095], [0, 0.03]], { back: true });
    pebble(pen, DARK, plane(at(0.0045), RIGHT, ahead), panel(-0.0135, 0.0135, -0.013, 0.013, 0.005, { n: 3 }), [[0, -0.012], [0, -0.0026], [0.0009, -0.0007], [0.0028, 0]]);
  }
  // The rails on which it slides
  for (const w of [-0.165, 0.165]) pebble(pen, COATED, plane([SEAT_X + 0.21, 0.3, z + w], RIGHT, AHEAD), panel(-0.014, 0.014, -0.24, 0.23, 0.006, { n: 2 }), [[0, 0], [0, 0.05]], { lid: false });
  // Its back turns around a big bolt on each side: towards the middle of the car on a bare plate, at the door under the cover with the levers
  const side = -s * 0.206, on = plane([SEAT_X + 0.004, 0.405, z + side], [-s, 0, 0], UPWARDS);
  pebble(pen, IRON, on, arcs([[-0.03, 0.335, 0.008], [0.058, 0.335, 0.008], [0.05, 0.375, 0.02], [0.03, 0.43, 0.024], [-0.022, 0.43, 0.024]], 4).map(([x, y]) => [(x - 0.004) * -s, y - 0.405]), [[0, -0.006], [0, 0.0045], [0.0012, 0.006]]);
  turned(pen, IRON, on(0, 0, 0.005), on.out, [[0, 0.0155], [0.0035, 0.015], [0.0045, 0.0125], [0.0105, 0.0122], [0.012, 0.0105], [0.012, 0.0065], [0.006, 0.006], [0.006, 0]], 18, 0);
  cover(pen, SEAT_X, z, s, s > 0);
}

export function bench(pen) {
  poured(pen, BENCH, 0, 0);
}
