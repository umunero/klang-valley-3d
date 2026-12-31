// The belts of the rear bench in the Proton Saga whose parts move. A workshop put them in later, with parts of another car. The owner compares with photos that show them, so they lie here as they do there:
// the one on the right is buckled across the bench, the one on the left hangs down beside the door, and in the middle there is one that goes only over the lap.
//
// All places are those of the car in metres, measured on a photo by lines of sight that meet our bench.

import { K, cross, mix3, sub, unit } from './carshapes.js';
import { hardOf, strapOf } from './cabinpaint.js';
import { around } from './sagalight.js';
import { bar, panel, pebble, plane, spline, strap, turned } from './shaping.js';

export const WEBBING = strapOf(0x5a453d); // the front ones are of the same webbing
export const RED = hardOf(0x4a1410); // the button of a buckle
const SHELL = hardOf(0x131314), STEEL = { hex: 0x8d9092, kind: K.cast };
// Where the two outer ones hang at the pillars behind the doors: a plate on the cover of the pillar, and to where it looks. up: its long way. to: where the webbing goes from there, face: to where its broad side looks at the plate
const HANG = { at: [-1.112, 1.135, 0.558], out: [0.115, -0.559, -0.821], up: [-0.688, 0.552, -0.472], to: [-1, 0.982, 0.513], face: [0, 0.3, -0.954] };
const PLATE = plane(HANG.at, cross(HANG.up, HANG.out), HANG.up), LOOP = PLATE(0, -0.02, 0.015); // the loop below it holds the webbing
const BACK = unit([0.9, 0.42, 0]), FLANK = unit([0.6, 0.25, 0.76]); // to where the back of the bench looks, and its cushion beside the left door

const left = ([x, y, z]) => [x, y, -z];

// Webbing along a line of places. out: to where its broad side looks. from: the same at its upper end, where it is tight and turns on its straight way to the second place, in so many steps:
// with too few of them its back would come through its front.
const lay = (pen, line, out, from = null, steps = 0) => {
  const places = [...Array.from({ length: steps }, (_, i) => mix3(line[0], line[1], i / steps)), ...spline(steps ? line.slice(1) : line, 3)], way = (i) => sub(places[Math.min(i + 1, places.length - 1)], places[Math.max(i - 1, 0)]);
  strap(pen, WEBBING, places, 0.047, 0.0019, (i) => cross(i < steps ? mix3(from, out, i / steps) : out, way(i)));
};
// A buckle that lies there shut. at: where the tongue goes in, along: from there to the far end of the housing. Its red button is as broad as the housing
const buckle = (pen, at, along, out) => {
  const w = unit(along), on = plane(at, w, cross(out, w)), shell = (u0, u1, v, low, high) => pebble(pen, SHELL, on, panel(u0, u1, -v, v, 0.005, { n: 2 }), [[0.004, low], [0.0008, low + 0.0025], [0, high - 0.004], [0.0012, high - 0.001], [0.0038, high]], { back: true });
  pen.dim = around(on(0.03, 0, 0.012), 0.05);
  shell(0.004, 0.036, 0.0215, -0.0085, 0.0035);
  pebble(pen, RED, on, panel(0.006, 0.0345, -0.0188, 0.0188, 0.0035, { n: 2, up: 3 }), [[0, 0.002], [0, 0.0062], [0.0008, 0.0078], [0.0028, 0.0084]]);
  shell(0.0335, 0.066, 0.0245, -0.0095, 0.0112);
  return on;
};
// The tongue: a frame through which the webbing runs
const frame = (pen, on) => bar(pen, SHELL, panel(-0.032, 0.002, -0.0315, 0.0315, 0.007, { n: 3 }).map(([u, v]) => on(u, v, 0.0015)), 0.0044, { closed: true, n: 6 });

export function rearBelts(pen) {
  // On the right: from the pillar over the shoulder of the bench down to its middle, and from there back into the gap between cushion and back
  let on = buckle(pen, [-0.853, 0.521, 0.262], [0.02, -0.3, -0.95], BACK);
  frame(pen, on);
  pen.dim = around([-0.92, 0.8, 0.4], 0.05);
  lay(pen, [LOOP, [-1.011, 0.982, 0.513], [-0.985, 0.925, 0.473], [-0.93, 0.786, 0.401], [-0.9, 0.69, 0.355], [-0.881, 0.62, 0.324], [-0.864, 0.565, 0.297], on(-0.004, 0, -0.001)], BACK, HANG.face, 16);
  pen.dim = around([-0.84, 0.51, 0.36], 0.04);
  lay(pen, [on(-0.004, -0.003, -0.0036), [-0.852, 0.512, 0.33], [-0.854, 0.495, 0.385], [-0.872, 0.468, 0.442]], BACK);
  lay(pen, [on(0.06, 0, -0.002), [-0.854, 0.49, 0.165], [-0.874, 0.468, 0.118]], BACK);

  // On the left: it hangs beside the cushion of the back
  on = buckle(pen, [-0.824, 0.536, -0.494], [-0.24, -0.64, 0.73], FLANK);
  frame(pen, on);
  pen.dim = around([-0.9, 0.8, -0.48], 0.05);
  lay(pen, [left(LOOP), [-0.985, 0.98, -0.513], [-0.915, 0.797, -0.503], [-0.86, 0.664, -0.499], [-0.836, 0.572, -0.499], on(-0.004, 0, -0.001)], FLANK, left(HANG.face), 8);
  lay(pen, [on(0.06, 0, -0.002), [-0.857, 0.488, -0.425], [-0.874, 0.468, -0.365]], BACK);

  // In the middle: only over the lap, with a slide for its length before the buckle
  on = buckle(pen, [-0.843, 0.522, -0.083], [-0.03, -0.05, -1], BACK);
  pebble(pen, SHELL, on, panel(-0.044, 0.002, -0.0235, 0.0235, 0.005, { n: 2, across: 3 }), [[0.004, -0.0085], [0, -0.006], [0, 0.004], [0.0014, 0.0068], [0.004, 0.0078]], { back: true });
  pen.dim = around([-0.84, 0.51, 0.05], 0.04);
  lay(pen, [[-0.874, 0.466, 0.118], [-0.854, 0.488, 0.078], [-0.846, 0.51, 0.018], on(-0.04, 0, 0)], BACK);
  lay(pen, [on(0.06, 0, -0.002), [-0.854, 0.5, -0.176], [-0.876, 0.47, -0.212]], BACK);
}

// A plate with its bolt, and the loop that holds the webbing. twin: builds on both sides
export function hangers(twin, out) {
  const way = unit(sub(HANG.to, LOOP)), eye = plane(LOOP, unit(cross(HANG.face, way)), way), on = PLATE;
  out.dim = around([-1.1, 1.1, 0.55], 0.03);
  pebble(twin, SHELL, on, panel(-0.026, 0.026, -0.018, 0.028, 0.014, { n: 3 }), [[0.001, -0.005], [0, -0.001], [0, 0.0045], [0.0016, 0.0068], [0.005, 0.0078]], { back: true });
  turned(twin, STEEL, on(0, 0.014, 0.0076), on.out, [[0, 0.0125], [0.0022, 0.012], [0.0034, 0.0088, 1], [0.0062, 0.0082], [0.0068, 0.006]], 12);
  bar(twin, SHELL, panel(-0.0285, 0.0285, -0.012, 0.007, 0.004, { n: 2 }).map(([u, v]) => eye(u, v, 0)), 0.0036, { closed: true, n: 6 });
}
