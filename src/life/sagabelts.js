// The belts of the rear bench in the Proton Saga whose parts move. A workshop put them in later, with parts of another car. The owner compares with photos that show them, so they lie here as they do there:
// the one on the right is buckled across the bench, the one on the left hangs down beside the door, and in the middle there is one that goes only over the lap.
//
// All places are those of the car in metres, measured in two photos at once. Where a belt lies on the bench, it was laid on the cloth of ours.

import { K, cross, mix3, sub, unit } from './carshapes.js';
import { hardOf, strapOf } from './cabinpaint.js';
import { around } from './sagalight.js';
import { bar, panel, pebble, plane, spline, strap, turned } from './shaping.js';

const LYING = 100; // from so many metres on webbing counts as lying on the bench, away from the light of the doors, see cabinpaint.js
export const WEBBING = strapOf(0x3a2c27); // the front ones are of the same webbing
export const RED = hardOf(0x4a1410); // the button of a buckle
const SHELL = hardOf(0x131314), STEEL = { hex: 0x8d9092, kind: K.cast };
// Where the two outer ones hang at the pillars behind the doors: a plate on the cover of the pillar, and to where it looks. up: its long way. to: where the webbing goes from there, face: to where its broad side looks at the plate
const HANG = { at: [-1.112, 1.135, 0.558], out: [0.115, -0.559, -0.821], up: [-0.688, 0.552, -0.472], to: [-1.067, 1.01, 0.53], face: [0, 0.3, -0.954] };
const PLATE = plane(HANG.at, cross(HANG.up, HANG.out), HANG.up), LOOP = PLATE(0, -0.02, 0.015); // the loop below it holds the webbing
const left = ([x, y, z]) => [x, y, -z];

// Webbing along a line of places. outs: to where its broad side looks at each of them. from: the same at its upper end, where it is tight and turns on its straight way to the second place, in so many steps:
// with too few of them its back would come through its front.
const lay = (pen, line, outs, from = null, steps = 0) => {
  const places = [...Array.from({ length: steps }, (_, i) => mix3(line[0], line[1], i / steps)), ...spline(steps ? line.slice(1) : line, 3)], looks = spline(outs, 3), way = (i) => sub(places[Math.min(i + 1, places.length - 1)], places[Math.max(i - 1, 0)]);
  strap(pen, WEBBING, places, 0.047, 0.0019, (i) => cross(i < steps ? mix3(from, looks[0], i / steps) : looks[i - steps], way(i)), LYING);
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
  let out = [0.963, 0.068, 0.26], on = buckle(pen, [-0.8295, 0.513, 0.2517], [0.269, -0.282, -0.921], out);
  frame(pen, on);
  pen.dim = around([-0.92, 0.8, 0.41], 0.05);
  lay(pen, [LOOP, [-1.067, 1.0105, 0.53], [-1.043, 0.9935, 0.522], [-1.018, 0.959, 0.5], [-0.9985, 0.9175, 0.475], [-0.9725, 0.8725, 0.448], [-0.9512, 0.8175, 0.417], [-0.9238, 0.7558, 0.384], [-0.8945, 0.6825, 0.345], [-0.8705, 0.6265, 0.316], [-0.8515, 0.562, 0.285], on(-0.004, 0, -0.001)],
    [[0.63, 0.77, -0.08], [0.78, 0.61, -0.1], [0.89, 0.45, -0.03], [0.9, 0.43, 0], [0.91, 0.41, 0], [0.9, 0.43, -0.01], [0.89, 0.45, -0.08], [0.89, 0.44, -0.1], [0.92, 0.38, -0.03], [0.93, 0.36, 0.02], out], HANG.face, 16);
  pen.dim = around([-0.81, 0.51, 0.36], 0.04);
  lay(pen, [on(-0.004, -0.003, -0.0036), [-0.8315, 0.511, 0.305], [-0.827, 0.5055, 0.35], [-0.8205, 0.492, 0.388], [-0.817, 0.472, 0.425], [-0.834, 0.45, 0.452]], [out, [0.97, 0.22, 0.06], [0.97, 0.23, -0.03], [0.96, 0.27, 0], [0.9, 0.42, 0.1], [0.8, 0.6, 0.1]]);
  lay(pen, [on(0.06, 0, -0.002), [-0.821, 0.485, 0.15], [-0.832, 0.468, 0.115], [-0.85, 0.45, 0.095]], [out, [0.93, 0.36, 0.1], [0.88, 0.47, 0.05], [0.8, 0.6, 0]]);

  // On the left: it hangs down before the back of the bench, and lies on it only above the buckle, which is in the corner between cushion and back
  out = [0.716, 0.498, 0.489];
  on = buckle(pen, [-0.7945, 0.5288, -0.4899], [-0.123, -0.599, 0.791], out);
  frame(pen, on);
  pen.dim = around([-0.87, 0.8, -0.5], 0.05);
  lay(pen, [left(LOOP), [-0.941, 0.866, -0.504], [-0.907, 0.804, -0.498], [-0.877, 0.739, -0.504], [-0.8485, 0.67, -0.513], [-0.8305, 0.6365, -0.516], [-0.815, 0.601, -0.516], [-0.8055, 0.566, -0.507], on(-0.004, 0, -0.001)],
    [[0.7, 0.29, 0.65], [0.72, 0.3, 0.62], [0.76, 0.3, 0.58], [0.82, 0.31, 0.48], [0.85, 0.32, 0.42], [0.82, 0.36, 0.45], [0.78, 0.42, 0.47], out], left(HANG.face), 8);
  lay(pen, [on(0.06, 0, -0.002), [-0.814, 0.478, -0.405], [-0.836, 0.456, -0.365]], [out, [0.8, 0.55, 0.25], [0.8, 0.6, 0]]);

  // In the middle: only over the lap, with a slide for its length before the buckle
  out = [0.774, 0.467, 0.428];
  on = buckle(pen, [-0.8215, 0.5086, -0.0864], [0.476, 0.016, -0.879], out);
  pebble(pen, SHELL, on, panel(-0.044, 0.002, -0.0235, 0.0235, 0.005, { n: 2, across: 3 }), [[0.004, -0.0085], [0, -0.006], [0, 0.004], [0.0014, 0.0068], [0.004, 0.0078]], { back: true });
  pen.dim = around([-0.81, 0.51, 0.05], 0.04);
  lay(pen, [[-0.852, 0.449, 0.1], [-0.833, 0.471, 0.078], [-0.8295, 0.49, 0.035], [-0.833, 0.503, -0.012], on(-0.04, 0, 0)], [[0.8, 0.6, 0], [0.88, 0.47, 0.05], [0.94, 0.33, 0.1], [0.9, 0.38, 0.22], out]);
  lay(pen, [on(0.06, 0, -0.002), [-0.801, 0.499, -0.166], [-0.83, 0.468, -0.195]], [out, [0.8, 0.55, 0.2], [0.8, 0.6, 0]]);
}

// A plate with its bolt, and the loop that holds the webbing. twin: builds on both sides
export function hangers(twin, out) {
  const way = unit(sub(HANG.to, LOOP)), eye = plane(LOOP, unit(cross(HANG.face, way)), way), on = PLATE;
  out.dim = around([-1.1, 1.1, 0.55], 0.03);
  pebble(twin, SHELL, on, panel(-0.026, 0.026, -0.018, 0.028, 0.014, { n: 3 }), [[0.001, -0.005], [0, -0.001], [0, 0.0045], [0.0016, 0.0068], [0.005, 0.0078]], { back: true });
  turned(twin, STEEL, on(0, 0.014, 0.0076), on.out, [[0, 0.0125], [0.0022, 0.012], [0.0034, 0.0088, 1], [0.0062, 0.0082], [0.0068, 0.006]], 12);
  bar(twin, SHELL, panel(-0.0285, 0.0285, -0.012, 0.007, 0.004, { n: 2 }).map(([u, v]) => eye(u, v, 0)), 0.0036, { closed: true, n: 6 });
}
