// The seats of the first Proton Saga, after photos of a restored one from 1990, see docs/handover/saga.md. What is soft comes from Blender (models/saga-seat.py and models/saga-bench.py), what is hard is made here.
// Only sagacabin.js loads this.

import BENCH from '../models/saga-bench.js';
import FRONT from '../models/saga-seat.js';
import { model } from '../world/model.js';
import { K, add, dot, spread, sub, unit } from './carshapes.js';
import { C, hardOf } from './cabinpaint.js';
import { AHEAD, RIGHT, arcs, bar, edge, panel, pebble, plane, turned } from './shaping.js';

const DARK = hardOf(0x1e1d1c), BROWN = hardOf(0x464441), COATED = hardOf(0x141517), IRON = { hex: 0x3b3b36, kind: K.cast }, STEEL = { hex: 0xaeb1b1, kind: K.cast };
export const SEAT_Z = 0.34, SEAT_X = -0.09; // how far the middle of a front seat is from the middle of the car, and how far it is pushed back on its rails

const COLORS = { [C.skin]: 0x2c2928 }; // of what comes from Blender, measured again on the photos: the vinyl is a brownish black

// The pieces of a shape from Blender, and how deep each of their places lies between its neighbours: 0 where the cloth bulges, more in a seam and beside the piping. Less light gets there.
const known = new Map();
function piecesOf(shape) {
  if (known.has(shape)) return known.get(shape);
  const list = [], at = new Map();
  let mat = null;
  model({ b: { move: null, use: (hex, kind) => { mat = { hex: COLORS[kind] ?? hex, kind, shady: true }; }, face: (pts, ns, laid) => { const flat = ns ? null : unit(spread(pts)); list.push({ mat, pts, ns: ns ?? pts.map(() => flat), laid }); } } }, shape);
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
// Draws such a shape with a pen. x: how far ahead it is, z: where its middle is
export function poured(pen, shape, x0, z, around = (draw) => draw()) {
  const seen = new Map(), shade = (p, n) => { const key = `${p.map((v) => Math.round(v * 2000))}/${n.map((v) => Math.round(v * 12))}`; if (!seen.has(key)) seen.set(key, pen.dim(p, n)); return seen.get(key); };
  for (const { mat, pts, ns, laid, at } of piecesOf(shape)) {
    const places = pts.map(([x, y, q]) => [x + x0, y, q + z]);
    const most = mat.kind === C.flesh ? 0.22 : 0.6, dim = places.map((p, i) => { const less = shade(p, ns[i]); return less + (1 - less) * Math.min(most, Math.max(0, at[i].deep - 0.05) * 1.7); });
    around(() => pen.face(mat, places, ns, dim.map((v, i) => (!laid ? [v, pts[i][1]] : mat.kind === C.strap ? [v, laid[i][0]] : [v, ...laid[i]]))), mat, places);
  }
}
const UPWARDS = [0, 1, 0];

// A front seat. s: 1 for the right one, -1 for the left one
export function seat(pen, s) {
  const z = s * SEAT_Z;
  poured(pen, FRONT, SEAT_X, z);
  // The head rest is pushed down: one sees little of its two posts, each with a dark cup below the pillow and a collar in the seat
  const up = [-0.1444, 0.9895, 0], foot = [SEAT_X - 0.2235, 0.929, 0];
  for (const w of [-0.052, 0.052]) {
    const at = (h) => add(add(foot, up, h), RIGHT, z + w);
    bar(pen, STEEL, [at(-0.01), at(0.03)], 0.0052, { n: 9 });
    pebble(pen, DARK, plane(at(0.0115), RIGHT, [0.9895, 0.1444, 0]), panel(-0.021, 0.021, -0.022, 0.022, 0.007), [[0.0055, 0], [0.0015, 0.0012], [0, 0.0045], [0, 0.021]], { back: true });
    turned(pen, DARK, at(-0.004), up, [[0, 0.0125], [0.005, 0.0118], [0.0068, 0.009], [0.007, 0.005]], 12, 0);
  }
  // The rails on which it slides
  for (const w of [-0.165, 0.165]) pebble(pen, COATED, plane([SEAT_X + 0.21, 0.3, z + w], RIGHT, AHEAD), panel(-0.014, 0.014, -0.24, 0.23, 0.006, { n: 2 }), [[0, 0], [0, 0.05]], { lid: false });
  // Its back turns around a big bolt on each side: towards the middle of the car on a bare plate, at the door under a cover with the handle that lets it go
  const disc = ([x, y, w], look, list, profile, mat) => { const on = plane([SEAT_X + x, y, z + w], [look, 0, 0], UPWARDS); pebble(pen, mat, on, arcs(list, 4).map(([p, q]) => [(p - x) * look, q - y]), profile); return on; };
  const plate = disc([0.004, 0.405, -s * 0.206], -s, [[-0.03, 0.335, 0.008], [0.058, 0.335, 0.008], [0.05, 0.375, 0.02], [0.03, 0.43, 0.024], [-0.022, 0.43, 0.024]], [[0, -0.006], [0, 0.0045], [0.0012, 0.006]], IRON);
  turned(pen, IRON, plate(0, 0, 0.005), plate.out, [[0, 0.0155], [0.0035, 0.015], [0.0045, 0.0125], [0.0105, 0.0122], [0.012, 0.0105], [0.012, 0.0065], [0.006, 0.006], [0.006, 0]], 18, 0);
  disc([0.02, 0.4, s * 0.212], s, [[-0.052, 0.338, 0.01], [0.13, 0.338, 0.01], [0.13, 0.366, 0.012], [0.022, 0.432, 0.02], [-0.03, 0.438, 0.018]], [[0, -0.02], [0, 0.012], ...edge(0.007, 0.022, 3)], BROWN);
  bar(pen, BROWN, [[0.06, 0.376, 0.236], [0.1, 0.383, 0.2395], [0.15, 0.394, 0.24], [0.188, 0.404, 0.2385]].map(([x, y, w]) => [SEAT_X + x, y, z + s * w]), (i) => [0.0085, 0.0095, 0.0105, 0.0095][i], { n: 10, ends: true, flat: 0.62, up: RIGHT });
}

export function bench(pen) {
  poured(pen, BENCH, 0, 0);
}
