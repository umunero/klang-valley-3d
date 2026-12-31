// The dashboard of the first Proton Saga whose parts move: its padding, the instruments, the vents, heater and radio, the glove box, and the steering wheel with what stands behind it.
// It follows photos of a restored one from 1990, see docs/handover/saga.md. The places of its parts were measured in three of them: the radio has a known size, so it says how far apart everything is.
// Only sagacabin.js loads this. Places are those of the car: x forward, y up, z to the right, the side of the driver. What stands there knows nothing of brands: all words are left out.

import { K, PART, dot, mix, soft, sub } from './carshapes.js';
import DASH from '../models/saga-dash.js';
import WHEEL from '../models/saga-wheel.js';
import { hardOf, hideOf } from './cabinpaint.js';
import { dials } from './sagadials.js';
import { column } from './sagacolumn.js';
import { AXES, HUB, RIM, SIZE, TILT } from './sagalevers.js';
import { poured } from './sagaseats.js';
import { LEFT, RIGHT, TURN, UP, arcs, bar, bezel, bolster, dots, filled, flat, hoop, loft, panel, pebble, pierced, plane, rect, shrink, stroke, turned } from './shaping.js';

const PAD = hideOf(0x464544), TRIM = hardOf(0x434241), DARK = hardOf(0x1f2226), SOOT = hardOf(0x18191b), COATED = hardOf(0x101113), BROWN = hardOf(0x524d47), COLUMN = hardOf(0x4a4541), LID = hideOf(0x4c4a48), SIDE = { ...COLUMN, satin: 3 };
const HOLE = { hex: 0x030303, kind: K.trim }, FIN = { hex: 0x2b2e31, kind: K.trim }, GLASSY = hardOf(0x0b0c0d), STEEL = { hex: 0xaeb1b1, kind: K.cast }, MILK = hardOf(0xd9d7cc);
const MARKS = { hex: 0xe8ecdf, kind: K.lit, tag: 1 }, NEEDLE = { hex: 0xe07a1c, kind: K.lit, tag: 1 }; // these shine at night while the lamps are on

const across = (a, b, step) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };
const blend = (a, b, t) => a.map((p, i) => p.map((v, k) => mix(v, b[i][k], t)));

// ---------- its skin ----------

// What is padded and rounded comes from Blender: one skin from door to door, and the black shell that stands in it around the instruments, see models/saga-dash.py. Both lines of the
// slot for the air to the front are told there and here. Like the windscreen everything comes nearer at both ends.
const bow = (z) => 1 - Math.abs(z / 0.64) ** 3, LOW_LIP = (z) => [0.692 + 0.052 * bow(z), 0.8655 + 0.002 * bow(z)], HIGH_LIP = (z) => [0.694 + 0.057 * bow(z), 0.887], ENDS = [-0.6245, 0.6245];
// The vents: the middle of each, which way is right and up there, half its size, its windows, where the slider stands, and how many slats a window has. The one on the left is bigger
const VENTS = [
  { on: plane([0.6335, 0.8105, -0.5645], [0.06, 0, 1], [0.32, 1, 0]), half: [0.0625, 0.0362], windows: [[-0.0385, 0.057]], slide: -0.0502, slats: 4 },
  { on: plane([0.6145, 0.8165, -0.0265], RIGHT, [0.46, 1, 0]), half: [0.1012, 0.0303], windows: [[-0.0955, -0.0125], [0.0045, 0.0955]], slide: -0.004, slats: 3 },
  { on: plane([0.6085, 0.8215, 0.5715], [-0.06, 0, 1], [0.385, 1, 0]), half: [0.0505, 0.0305], windows: [[-0.0445, 0.0265]], slide: 0.0382, slats: 3 },
];
function skin(pen, wide) {
  poured(pen, DASH, 0, 0);
  // In the slot it is dark. Two fins stand in it, with short uprights
  for (const [z0, z1] of [[ENDS[0], 0.104], [0.524, ENDS[1]]]) {
    const list = across(z0, z1, 0.055), line = (t, far, at = list) => at.map((z) => { const [a, b] = LOW_LIP(z), [c, d] = HIGH_LIP(z); return [mix(a, c, t) + far, mix(b, d, t) - far * 0.14, z]; });
    const back = list.map((z) => (Math.abs(z) > 0.62 ? z * 1.013 : z));
    loft(pen, HOLE, [line(-0.2, 0.034, back), line(1.2, 0.034, back)], { closed: false, out: [-1, 0, 0] });
    for (const t of [0.36, 0.72]) for (const [mat, lines] of [[FIN, [line(t + 0.05, 0.0056), line(t - 0.05, 0.005)]], [HOLE, [line(t + 0.02, 0.028), line(t + 0.05, 0.0056)]]]) loft(pen, mat, lines, { closed: false, out: mat === FIN ? [-1, 0, 0] : UP });
    for (let z = z0 + 0.085; z < z1 - 0.03; z += 0.155) { const [a, b] = LOW_LIP(z), [c, d] = HIGH_LIP(z), at = (t, w) => [mix(a, c, t) + 0.0068, mix(b, d, t), z + w]; pen.look(FIN, [at(0, -0.0007), at(0, 0.0007), at(1, 0.0007), at(1, -0.0007)], [-1, 0, 0]); }
  }
  // The gap between its two parts goes on around both ends, down to the front
  for (const s of [-1, 1]) loft(pen, HOLE, [[0.6712, 0.872, 0.6535], [0.6745, 0.871, 0.6556], [0.7288, 0.8511, 0.6556], [0.788, 0.8296, 0.6556]].map(([x, y, z]) => [0.0005, -0.0005].map((d) => [x, y + d, z * s])), { closed: false, out: [0, 0, s] });
  // Its back, seen when the car is taken apart
  const deep = [[-wide + 0.02, 0.782], [-0.5, 0.806], [-0.3, 0.812], [0.3, 0.812], [0.5, 0.806], [wide - 0.02, 0.782]].map(([z, x]) => [[x, 0.752, z], [x, 0.905, z]]);
  for (const [a, b] of deep.slice(1).map((p, i) => [deep[i], p])) pen.look(SOOT, [a[0], b[0], b[1], a[1]], [1, 0, 0]);
}

// ---------- the instruments ----------

// The plate with the dials leans back. Its numbers were measured on a photo as if it were 3 percent bigger: both needles turn at LINE
const LINE = 0.845, SLOPE = 0.328, MIDDLE = [0.2488, 0.243], board = (y) => 0.728 + (y - LINE) * SLOPE;
export const DIALS = 0.97;
// A place on the plate with the dials, see sagadials.js
export const dialAt = (u, v) => { const y = LINE + (v * DIALS) / Math.hypot(1, SLOPE); return [board(y), y, MIDDLE[1] + (u - MIDDLE[0]) * DIALS]; };
function binnacle(pen) {
  const { dim } = pen;
  dials(pen, dialAt(0, 0), rect(0.1457, 0.4818, -0.0445, 0.0646), DIALS);
  // In front of the dials stands a clear pane that is bent. One sees its edge: a dark line on both walls and on the floor of the hollow
  const bent = [[0.6592, 0.8212], [0.6715, 0.8309], [0.6828, 0.8408], [0.6928, 0.8502], [0.702, 0.8596], [0.7098, 0.8681], [0.7169, 0.8768], [0.729, 0.8936], [0.736, 0.9056]];
  for (const s of [-1, 1]) loft(pen, HOLE, bent.map(([x, y]) => [-0.0006, 0.0006].map((d) => [x + d, y - d * 0.9, 0.306 + s * (0.1594 + 0.02 * (0.9 - y))])), { closed: false, out: [0, 0, -s] });
  pen.look(HOLE, [[0.6585, 0.8205, 0.146], [0.6585, 0.8205, 0.466], [0.6602, 0.8201, 0.466], [0.6602, 0.8201, 0.146]], UP);
  // Two small slots in its roof
  const roof = plane([0.6555, 0.9339, 0.306], RIGHT, [0.9436, -0.3314, 0]);
  for (const s of [-1, 1]) flat(pen, HOLE, Object.assign((u, v, c) => roof(u, v, -c), { out: roof.out.map((v) => -v) }), 0.0008, panel(s * 0.104 - 0.0055, s * 0.104 + 0.0055, -0.0022, 0.0022, 0.002, { n: 2 }));
  // Two switches at each side, with a field of small hollows on which a finger does not slip. Those on the right look outwards
  for (const [at, turn, sign] of [[[0.6283, 0.912, 0.1155], 0, 'fan'], [[0.6035, 0.8655, 0.1135], 0, null], [[0.6318, 0.9118, 0.4895], 0.37, 'glass'], [[0.6058, 0.8648, 0.4885], 0.37, 'warn']]) {
    const on = plane(at, [turn, 0, 1], [0.3, 1, 0]), [a, b, c, d] = [-0.0158, 0.0158, -0.0172, 0.0172], dot0 = 0.0001;
    flat(pen, HOLE, on, -0.0042, panel(a - 0.0012, b + 0.0012, c - 0.0012, d + 0.0012, 0.004, { n: 3 }));
    pebble(pen, DARK, on, panel(a, b, c, d, 0.0036, { n: 3, up: 2, across: 2 }), [[0, -0.012], [0, -0.0022], [0.0006, -0.0009], [0.0017, -0.0002], [0.0032, 0]]);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if (!sign || i < 2 || i === 4) flat(pen, HOLE, on, dot0, dots(mix(a, b, (j + 0.75) / 4.5), mix(c, d, (i + 0.8) / 5.5), 0.00105, 6));
    const u = 0, v = mix(c, d, 0.62), ink = dot0 + 0.0001;
    if (sign === 'warn') stroke(pen, MARKS, on, ink, [[u - 0.0052, v - 0.004], [u + 0.0052, v - 0.004], [u, v + 0.005]], 0.0013, true);
    if (sign === 'glass') { stroke(pen, MARKS, on, ink, [[u - 0.0055, v - 0.004], [u + 0.0055, v - 0.004], [u + 0.0066, v + 0.0042], [u - 0.0066, v + 0.0042]], 0.0009, true); for (const w of [-0.0028, 0, 0.0028]) stroke(pen, MARKS, on, ink, [[u + w, v - 0.0024], [u + w, v + 0.0026]], 0.0009); }
    if (sign === 'fan') for (const t of [0.6, 2.7, 4.8]) flat(pen, MARKS, on, ink, dots(u + Math.cos(t) * 0.0029, v + Math.sin(t) * 0.0029, 0.0023, 8));
  }
  pen.dim = dim;
}
// ---------- the vents ----------

// One or two windows with slats in a frame, beside them a slider that shuts them. The windows are real holes: behind the slats stand uprights, and it gets dark there.
function vent(pen, { on: skinned, half: [wide, tall], windows, slide, slats }) {
  // It is a little smaller than the hole in the skin and lies a little deeper
  const SUNK = 0.0042, on = Object.assign((u, v, c = 0) => skinned(u, v, c - SUNK), { out: skinned.out }), [u0, u1, v0, v1] = [0.0004 - wide, wide - 0.0004, 0.0004 - tall, tall - 0.0004];
  const { dim } = pen, up = sub(on(0, 1), on(0, 0)), back = (v) => v.map((q) => -q), RIM = 0.0048, DEEP = 0.026, FLAT = -0.0006, low = v0 + 0.0128, high = v1 - 0.0062, u2 = u0 + RIM - 0.001, u3 = u1 - RIM + 0.001;
  pen.dim = (p, way) => 1 - (1 - dim(p, way)) * Math.exp(Math.min(0, dot(sub(p, on(0, 0)), on.out) + 0.002) / 0.005);
  pebble(pen, TRIM, on, panel(u0, u1, v0, v1, 0.0085, { n: 4, across: 4, up: 2 }), [[0, -0.002], [0, 0.0012], [0.0007, 0.0021], [0.0019, 0.0026], [0.0034, 0.0022], [0.0045, 0.0009], [RIM, FLAT]], { lid: false });
  const plate = (...at) => flat(pen, TRIM, on, FLAT, rect(...at)), posts = [u2, ...windows.flat(), u3];
  plate(u2, u3, v0 + RIM - 0.001, low);
  plate(u2, u3, high, v1 - RIM + 0.001);
  for (let i = 0; i < posts.length; i += 2) plate(posts[i], posts[i + 1], low, high);
  for (const [a, b] of windows) {
    const wall = (p, q, way, mat = TRIM, from = FLAT, to = -DEEP) => pen.look(mat, [on(...p, from), on(...q, from), on(...q, to), on(...p, to)], way), corner = [[a, low], [b, low], [b, high], [a, high]];
    [up, LEFT, back(up), RIGHT].forEach((way, i) => wall(corner[i], corner[(i + 1) % 4], way));
    flat(pen, HOLE, on, -DEEP, rect(a, b, low, high));
    for (let u = a + 0.0085; u < b - 0.003; u += 0.0125) {
      flat(pen, SOOT, on, -0.011, rect(u - 0.0006, u + 0.0006, low, high));
      for (const s of [-1, 1]) wall([u + s * 0.0006, low], [u + s * 0.0006, high], [0, 0, s], SOOT, -0.011, -0.024);
    }
    // The slats stand in the frame, the middle one has two thicker places to hold it
    const blade = (p, q, v, k) => loft(pen, TRIM, [p, q].map((u) => [[-0.0105, -0.0008], [-0.002, -0.0012 * k], [0.0006, -0.0013 * k], [0.0021 * k, -0.0007 * k], [0.0023 * k, 0.0004], [0.0012, 0.0013 * k], [-0.002, 0.0014 * k], [-0.0105, 0.001]].map(([c, w]) => on(u, v + w, c))));
    for (const [i, t] of Array.from({ length: slats }, (_, k) => (k + 1.05) / (slats + 0.85)).entries()) { const v = mix(high, low, t); blade(a, b, v, 1); if (i === 1) for (const at of [0.02, 0.8]) blade(mix(a, b, at), mix(a, b, at + 0.17), v, 1.5); }
    // Below them a small wheel turns the uprights
    const m = mix(a, b, 0.46);
    pebble(pen, TRIM, on, arcs([[m - 0.026, v0 + 0.0036], [m + 0.026, v0 + 0.0036], [m + 0.0215, low - 0.0004], [m - 0.0215, low - 0.0004]], 1), [[0, -0.0014], [0, -0.0003], [0.0006, 0.0001], [0.0018, 0.0002]]);
    pebble(pen, COATED, on, panel(m - 0.0165, m + 0.0165, v0 + 0.0058, low - 0.0022, 0.0022, { n: 2 }), [[0, 0], [0.0008, 0.0016], [0.0021, 0.0022]]);
    for (let i = 0; i < 9; i++) flat(pen, STEEL, on, 0.0024, rect(m - 0.0133 + i * 0.0032, m - 0.0121 + i * 0.0032, v0 + 0.0075, low - 0.0042));
  }
  const s0 = v0 + 0.0075, s1 = v1 - 0.0075;
  pebble(pen, TRIM, on, panel(slide - 0.0082, slide + 0.0082, v0 + 0.0035, v1 - 0.0035, 0.002, { n: 2 }), [[0, -0.0014], [0, -0.0006], [0.0008, 0]]);
  flat(pen, HOLE, on, 0.0004, panel(slide - 0.0042, slide + 0.0042, s0 + 0.0085, s1, 0.001, { n: 1 }));
  pebble(pen, COATED, on, panel(slide - 0.0048, slide + 0.0048, s1 - 0.0155, s1 - 0.0015, 0.0016, { n: 2 }), [[0, 0], [0, 0.0036], [0.0012, 0.0052]]);
  for (let i = 0; i < 3; i++) flat(pen, STEEL, on, 0.0055, rect(slide - 0.0032, slide + 0.0032, s1 - 0.0045 - i * 0.0022, s1 - 0.0033 - i * 0.0022));
  stroke(pen, COATED, on, 0.0004, rect(slide - 0.0028, slide + 0.0028, s0, s0 + 0.0056), 0.0006, true);
  for (const s of [-1, 1]) stroke(pen, COATED, on, 0.0004, [[slide - 0.0024, s0 + 0.0028 - s * 0.0024], [slide + 0.0024, s0 + 0.0028 + s * 0.0024]], 0.0005);
  pen.dim = dim;
}

// ---------- heater, radio, ash tray ----------

const mm = (list) => list.map((v) => v / 1000), box = (a, b, c, d, r = 0.4, n = 2) => panel(...mm([a, b, c, d, r]), { n });
function stack(pen) {
  // What holds them: a brown frame with a seam between the heater and the radio, open below the radio
  const wall = plane([0.6365, 0.6825, -0.007], RIGHT, [0.02, 1, 0]), low = -0.086;
  pebble(pen, BROWN, wall, panel(-0.131, 0.131, 0.0012, 0.095, 0.004, { across: 6, up: 2 }), [[0, -0.16], [0, -0.002], [0.0008, -0.0004], [0.0024, 0]]);
  pebble(pen, BROWN, wall, arcs([[-0.131, low, 0.013], [-0.1075, low, 0.003], [-0.1075, -0.0635, 0.003], [0.106, -0.0635, 0.003], [0.106, low, 0.003], [0.131, low, 0.013], [0.131, -0.0012, 0.004], [-0.131, -0.0012, 0.004]], 3, [1, 1, 6, 1, 1, 2, 6, 2]), [[0, -0.16], [0, -0.0014], [0.0008, 0.0004], [0.0022, 0.001]], { lid: false });
  for (const pts of [[[-0.1288, low + 0.0022], [-0.1097, low + 0.0022], [-0.1097, -0.0613], [-0.1097, -0.0034], [-0.1288, -0.0034]], [[0.1082, low + 0.0022], [0.1288, low + 0.0022], [0.1288, -0.0034], [0.1082, -0.0034], [0.1082, -0.0613]], ...[-0.1097, -0.055, 0, 0.055].map((u, i, all) => rect(u, all[i + 1] ?? 0.1082, -0.0613, -0.0034))]) flat(pen, BROWN, wall, 0.001, pts);
  heater(pen, plane([0.633, 0.7238, -0.0055], RIGHT, [0.02, 1, 0]));
  radio(pen, plane([0.635, 0.6515, -0.009], RIGHT, [0.02, 1, 0]));
  // The ash tray with its rounded front, a post, and the lighter in the dark beside it
  const tray = plane([0.635, 0.6055, -0.007], RIGHT, [0.02, 1, 0]);
  pebble(pen, COLUMN, tray, box(-106.5, 32, -14, 9.5, 5, 3), [[0, -0.05], [0, 0.001], [0.0018, 0.0044], [0.0048, 0.0062]]);
  pebble(pen, BROWN, tray, box(34, 47, -13.5, 12, 1.5), [[0, -0.05], [0, 0], [0.001, 0.001]]);
  flat(pen, HOLE, tray, -0.012, box(47, 106, -14, 14));
  pebble(pen, SOOT, tray, box(56, 105.5, -14.5, 12, 3), [[0, -0.05], [0, -0.004], [0.0012, -0.002]]);
  turned(pen, HOLE, tray(0.0811, 0.0005, -0.002), tray.out, [[0, 0.0108], [0.0036, 0.0108]], 24, 1);
  turned(pen, STEEL, tray(0.0811, 0.0005, -0.002), tray.out, [[0, 0.0122], [0.0038, 0.0122], [0.0052, 0.0115], [0.0052, 0.0104], [0.0036, 0.01]], 24, 0);
}
const PANEL = hardOf(0x2a2f2e), SLIDER = hardOf(0x66615c), KNOB = hardOf(0x22201e), CYAN = hardOf(0x58b4cb);
function heater(pen, on) {
  pebble(pen, PANEL, on, panel(-0.122, 0.122, -0.035, 0.036, 0.0042, { n: 3, across: 6, up: 2 }), [[0, -0.004], [0, 0.0004], [0.0006, 0.001]]);
  const line = (pts, wide = 0.6, mat = MARKS, closed = false) => stroke(pen, mat, on, 0.0014, pts.map(mm), wide / 1000, closed), at = 0.001;
  // Two slots, in each a lever with a pale line on it
  for (const [v0, v1, u] of [[12.5, 28.7, -54], [-28.7, -12, -77]]) {
    flat(pen, HOLE, on, at + 0.0002, box(-113, 13, v0, v1, 0.8));
    flat(pen, SOOT, on, at + 0.0004, box(-111.5, 11.5, v0 + 1.2, v0 + 7.2, 0.4));
    flat(pen, HOLE, on, at + 0.0006, box(-92, -4, v1 - 6.6, v1 - 3.6, 0.4));
    bar(pen, SOOT, [on(u / 1000 + 0.004, (v0 + 11) / 1000, 0.001), on(u / 1000 + 0.001, (v0 + 8) / 1000, 0.009)], 0.0016, { n: 6 });
    pebble(pen, SLIDER, on, box(u - 9.8, u + 9.8, v0 + 1.5, v0 + 13, 2.2), [[0.001, 0.004], [0, 0.0055], [0, 0.0125], [0.0008, 0.0145], [0.0021, 0.0154]]);
    flat(pen, MILK, on, 0.01555, box(u - 0.9, u + 0.6, v0 + 1.9, v0 + 12.6, 0.3, 1));
  }
  // Small pictures along a line: air to the face, to the feet, to the glass, from inside and from outside
  line([[-105.3, 0], [2.3, 0]], 0.7);
  for (const u of [-95, -49.5]) {
    flat(pen, MARKS, on, 0.0014, dots(...mm([u + 4.3, 7.2]), 0.0013, 6));
    line([[u - 5, 3.6], [u - 3, 1.7], [u + 1.2, 1.7], [u + 3.2, 5]], 1);
  }
  for (const v of [5.8, 7.4]) line([[-99.5, v], [-97.5, v + 0.5], [-95.5, v], [-93.6, v + 0.4]], 0.7, CYAN);
  line([[-55, 7.8], [-49, 6]], 0.9, CYAN);
  line([[-10.4, 7.6], [-5.4, 9], [-0.4, 7.6], [-2.8, 1.6], [-8, 1.6]], 0.7, MARKS, true);
  for (const u of [-7.4, -5.4, -3.4]) line([[u, 2.4], [u + 0.4, 4.2], [u, 6]], 0.6);
  for (const u of [-74.4, -25.6]) line([[u - 7, -8.4], [u + 7, -8.4], [u + 7, -5.6], [u + 4, -5], [u + 2.6, -2.8], [u - 3, -2.8], [u - 5, -5.2], [u - 7, -5.8]], 0.7, MARKS, true);
  line([[-71.5, -4.4], [-75, -4.4], [-76, -5.6], [-75, -6.8], [-72, -6.8]], 1, CYAN);
  line([[-32, -2.6], [-29, -4.6], [-26, -6], [-23.4, -6.4]], 1, CYAN);
  // Both knobs with a bar to turn them by
  for (const [u, t] of [[43, -1.13], [95.3, 1.12]]) {
    turned(pen, KNOB, on(u / 1000, 0, at), on.out, [[0, 0.0212], [0.0022, 0.0212], [0.0034, 0.0204], [0.0046, 0.0196], [0.0058, 0.0194], [0.0068, 0.0184], [0.007, 0.0172], [0.006, 0.0158], [0.0056, 0]], 32, 0);
    const c = Math.cos(t), s = Math.sin(t), grip = Object.assign((a, b, h) => on(u / 1000 + a * c - b * s, a * s + b * c, h), { out: on.out });
    pebble(pen, KNOB, grip, panel(-0.0178, 0.0178, -0.0033, 0.0033, 0.0027, { n: 3, across: 3 }), [[0, 0.005], [0, 0.0128], [0.0008, 0.0142], [0.002, 0.0147]]);
    flat(pen, MILK, grip, 0.0149, rect(0.0135, 0.0168, -0.0006, 0.0006));
  }
  // How warm: a ring in five pieces that gets wider. How strong the fan blows: four dots
  const parts = [[1.72, 0.8, 0.9], [0.74, 0.02, 1.5], [-0.05, -0.8, 2.1], [-0.86, -1.62, 2.7], [-1.68, -2.86, 3.4]];
  for (const [from, to, wide] of parts) {
    const n = 6, ring = (r) => Array.from({ length: n + 1 }, (_, i) => { const t = mix(from, to, i / n); return [0.043 + Math.cos(t) * r, Math.sin(t) * r]; }), [a, b] = [ring(0.0273 - wide / 1000), ring(0.0273)];
    for (let i = 0; i < n; i++) flat(pen, CYAN, on, 0.0014, [a[i], a[i + 1], b[i + 1], b[i]]);
  }
  for (const p of [[24.7, 17.7], [77.6, 17.7], [89.2, 24.1], [102.7, 23.9], [114.1, 17.6]]) flat(pen, MARKS, on, 0.0014, dots(...mm(p), 0.0012, 10));
}
const TUNER = hardOf(0x272d36), KEY = hardOf(0x343b46);
function radio(pen, on) {
  pebble(pen, TUNER, on, panel(-0.0925, 0.0925, -0.0285, 0.0285, 0, { across: 6, up: 2 }), [[0, -0.02], [0, 0.0052], [0.001, 0.0062], [0.0068, 0.0062], [0.0084, 0.0046], [0.0092, 0.0044]]);
  const at = 0.0046, tile = (list, r, high, mat) => pebble(pen, mat, on, box(...list, Math.max(r, 0.65)), [[0, at], [0, at + high * 0.6], [0.0006, at + high]]), ink = (mat, pts, wide) => stroke(pen, mat, on, at + 0.0003, pts.map(mm), wide / 1000);
  flat(pen, GLASSY, on, at + 0.0001, box(-83, -17, 4.8, 20.5));
  flat(pen, hardOf(0x4a4526), on, at + 0.0003, box(-77.6, -21.3, 7.4, 17.7, 0.6));
  tile([-16.6, -7.5, 3.5, 17], 0.8, 0.0044, KEY);
  flat(pen, SOOT, on, at + 0.0001, box(-4, 62.5, 4.4, 18.6, 1.2));
  flat(pen, HOLE, on, at + 0.0003, box(-2, 61, 6.2, 16.4, 0.8));
  for (const a of [64.4, 73]) tile([a, a + 7.8, 3.2, 16.6], 0.7, 0.0032, KEY);
  ink({ hex: 0xb9c0c8, kind: K.trim }, [[-81.9, 1.6], [-17.3, 1.6]], 0.4);
  // Three knobs: the big one lies over a ring that turns on its own
  const knob = (u, v, r, high) => turned(pen, KEY, on(u / 1000, v / 1000, at), on.out, [[0, r], [high * 0.86, r * 0.95], [high * 0.97, r * 0.86], [high, r * 0.7], [high, 0]], 20, 0);
  for (const [u, v, r] of [[-72.8, -14.6, 0.0094], [-44, -15.6, 0.0058], [-24.4, -15.6, 0.0058]]) hoop(pen, { hex: 0xb7b39c, kind: K.trim }, on, at + 0.0004, u / 1000, v / 1000, r - 0.0007, r, 24);
  knob(-72.8, -14.6, 0.0086, 0.0145);
  tile([-66.5, -61.5, -18.5, -15.2], 0.8, 0.0062, KEY);
  knob(-44, -15.6, 0.0042, 0.0115);
  knob(-24.4, -15.6, 0.0042, 0.0036);
  flat(pen, NEEDLE, on, at + 0.0004, dots(-0.013, -0.0199, 0.0008, 8));
  for (const a of [-9.4, 2.4, 14.2, 37.9]) tile([a, a + 10.4, -11.4, -7], 0.4, 0.0026, KEY);
  for (let i = 0; i < 5; i++) tile([-9.4 + i * 11.8, 1 + i * 11.8, -25.8, -17.6], 0.4, 0.0034, KEY);
  for (const a of [59, 70]) tile([a, a + 10.4, -11.6, -7.2], 0.4, 0.0022, KEY);
  tile([59, 80.5, -25.2, -13.8], 0.6, 0.0022, KEY);
  for (const u of [-88, 88]) for (const v of [15.5, -19.4]) { turned(pen, HOLE, on(u / 1000, v / 1000, 0.0058), on.out, [[0, 0.0014], [0.0006, 0.0014]], 8, 1); }
}

// ---------- the clock, the glove box and the panel below the wheel ----------

function clock(pen) {
  const on = plane([0.7655, 0.9095, 0.004], RIGHT, [0.0335, 0.0405, 0]);
  pebble(pen, DARK, on, panel(-0.0585, 0.0585, -0.0195, 0.0195, 0.0035, { n: 3, across: 4 }), [[0, -0.004], [0, 0.0014], [0.0012, 0.0026], [0.0032, 0.0028]]);
  for (const v of [0.0068, -0.0052]) pebble(pen, SOOT, on, box(-51, -45.5, v * 1000 - 1.7, v * 1000 + 1.7, 0.8), [[0, 0.002], [0, 0.0038], [0.0006, 0.0044]]);
  const window = (d, far) => arcs([[-0.0385 + d, -0.0115 + d, 0.001], [0.051 - d, -0.0115 + d, 0.001], [0.051 - d, 0.0125 - d, 0.001], [-0.0325 + d, 0.0125 - d, 0.001]], 1).map(([u, v]) => on(u, v, far));
  loft(pen, SOOT, [window(0, 0.0032), window(0.0012, 0.0032), window(0.004, 0.003)], { out: on.out });
  flat(pen, GLASSY, on, 0.0031, arcs([[-0.0345, -0.0075], [0.047, -0.0075], [0.047, 0.0085], [-0.0295, 0.0085]], 1));
}
function gloveBox(pen, wide) {
  const on = plane([0.695, 0.6475, 0], RIGHT, [-0.345, 1, 0]), end = -wide + 0.012;
  // Its body goes on below the beam and below the lid, dark
  pebble(pen, COLUMN, on, arcs([[end + 0.012, -0.083, 0.045], [-0.147, -0.081, 0.014], [-0.147, 0.113], [end + 0.012, 0.113]], 5, [6, 2, 1, 2]), [[0, -0.11], [0, -0.0095], [0.0018, -0.0072], [0.005, -0.006]]);
  const lid = arcs([[end, -0.0565, 0.052], [-0.1955, -0.0545, 0.0045], [-0.1955, 0.113, 0.0045], [end, 0.113, 0.0045]], 5, [9, 3, 8, 4]); // no corner is tighter than its round edge is wide
  flat(pen, HOLE, on, -0.0056, shrink(lid, -0.0016));
  // The latch: a flap in it, and below that a hollow for the fingers with a bright lower edge
  const [u0, u1, v0, v1] = [-0.447, -0.363, 0.0208, 0.0802], TOP = 0, FLAP = v0 + 0.0285;
  pebble(pen, LID, on, lid, [[0, -0.012], [0, -0.003], [0.0009, -0.0011], [0.0024, -0.0003], [0.0039, TOP]], { lid: false });
  pierced(pen, LID, on, TOP, shrink(lid, 0.0039), [u0, u1, v0, v1]);
  stroke(pen, HOLE, on, 0.0002, [[-0.6345, 0.092], [-0.5905, -0.0425]], 0.0007); // where the lid ends on the left one sees a fine line
  const wall = (p, q, way, far = -0.0125) => pen.look(TRIM, [on(...p, 0), on(...q, 0), on(...q, far), on(...p, far)], way), up = sub(on(0, 1), on(0, 0));
  wall([u0, v0], [u0, v1], RIGHT);
  wall([u1, v0], [u1, v1], LEFT);
  wall([u0, v1], [u1, v1], up.map((v) => -v));
  pen.look(TRIM, [on(u0, v0, 0), on(u1, v0, 0), on(u1, v0 + 0.0052, -0.0125), on(u0, v0 + 0.0052, -0.0125)], up);
  flat(pen, SOOT, on, -0.0125, rect(u0, u1, v0, v1));
  pebble(pen, LID, on, panel(u0 + 0.0009, u1 - 0.0009, FLAP, v1 - 0.0011, 0.0016, { n: 2, across: 3 }), [[0.002, -0.0075], [0.0002, -0.0068], [0, -0.0022], [0.0008, -0.0009], [0.0024, -0.0006]], { back: true });
}
// It begins at the right side of the steering column. On its left one looks into the dark, down to the carpet
function lower(pen, wide) {
  // Below the vent a low upright band, whose lower edge stands out, then a broad one that falls away to the front
  // Towards the door that one draws back in a curve, as one sees through the open door
  const sides = [1, 1, 1, 2, 2, 5, 1, 1], line = arcs([[0.785, 0.7665], [0.6535, 0.7665], [0.6505, 0.7155, 0.002], [0.6478, 0.7125, 0.0022], [0.6492, 0.7075, 0.002], [0.6958, 0.5765, 0.009], [0.712, 0.574, 0.005], [0.785, 0.62]], 2, sides), end = arcs([[0.785, 0.7665], [0.6535, 0.7665], [0.6505, 0.7165, 0.002], [0.6485, 0.7135, 0.0022], [0.6525, 0.7095, 0.002], [0.683, 0.6535, 0.03], [0.736, 0.5995, 0.03], [0.785, 0.564]], 2, sides);
  bolster(pen, SIDE, (z) => { const t = soft(0.592, 0.652, z); return t ? line.map((p, k) => [mix(p[0], end[k][0], t), mix(p[1], end[k][1], t)]) : line; }, [...across(0.389, 0.59, 0.05), ...across(0.602, wide - 0.014, 0.013)], [0.0045, 0.0045]);
  const mid = plane([0.6522, 0.7285, 0], RIGHT, [0.058, 1, 0]), low = plane([0.6695, 0.65, 0], RIGHT, [-0.356, 1, 0]);
  // A dark plate with a bright button at the door, a round black knob beside the lock
  bezel(pen, SOOT, mid, panel(0.584, 0.632, -0.0165, 0.0165, 0.003, { n: 2 }), 0.0022, 0.0028, 0.0008, SOOT);
  const push = mid(0.6095, 0, 0), dimmer = mid(0.451, 0.0035, 0);
  turned(pen, STEEL, push, mid.out, [[0, 0.0112], [0.0046, 0.0112], [0.0058, 0.0104], [0.0058, 0.0093], [0.0046, 0.0086]], 28, 0);
  turned(pen, HOLE, push, mid.out, [[0.0042, 0.0087], [0.0042, 0.0078]], 28, 0);
  turned(pen, STEEL, push, mid.out, [[0.0044, 0.0078], [0.0054, 0.0068], [0.0056, 0.004], [0.0052, 0]], 24, 0);
  turned(pen, SOOT, dimmer, mid.out, [[0, 0.0158], [0.0022, 0.0158], [0.0034, 0.0148], [0.0036, 0.0128], [0.0125, 0.0118], [0.0142, 0.0106], [0.0146, 0.0085], [0.0146, 0]], 24, 0);
  // Two lids: the left one has a latch over a hollow for the fingers, the right one many small holes before the loudspeaker
  for (const ring of [arcs([[0.4, -0.0595, 0.022], [0.4835, -0.0595, 0.002], [0.4835, 0.0505, 0.002], [0.4, 0.0505, 0.002]], 4), arcs([[0.4865, -0.0595, 0.002], [0.633, -0.0595, 0.004], [0.633, 0.0505, 0.015], [0.4865, 0.0505, 0.002]], 4)]) {
    pebble(pen, COLUMN, low, ring, [[0, -0.001], [0, 0.0009], [0.0006, 0.0018], [0.0018, 0.0021]]);
    stroke(pen, HOLE, low, 0.0005, shrink(ring, -0.0007), 0.0015, true);
  }
  pebble(pen, SOOT, low, panel(0.428, 0.4775, 0.0125, 0.0415, 0.0035, { n: 2, across: 2 }), [[0, 0.0015], [0, 0.0026]]);
  pebble(pen, COLUMN, low, panel(0.4295, 0.476, 0.0225, 0.0415, 0.0045, { n: 3 }), [[0, 0.002], [0, 0.0095], [0.0014, 0.0115], [0.0035, 0.0122]]);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 14; j++) {
    const v = 0.0135 - i * 0.0049;
    if (j - i < 12) flat(pen, HOLE, low, 0.0023, dots(0.505 + j * 0.0069, v, 0.0017, 6).map(([a, b]) => [a, v + (b - v) * 0.68]));
  }
  // Below it hangs the handle that opens the bonnet, with a small white picture of that
  const at = [0.706, 0.5595, 0.5265], handle = plane(at, RIGHT, [0.16, 1, 0]);
  bar(pen, COATED, [[0.004, -0.0015, -0.0055], [0.024, 0.0095, -0.0055], [0.04, 0.034, -0.0055], [0.044, 0.08, -0.0055]].map((p) => p.map((v, k) => v + at[k])), 0.004, { n: 6 });
  pebble(pen, COATED, handle, panel(-0.021, 0.021, -0.0085, 0.0085, 0.0028, { n: 3 }), [[0.002, -0.012], [0, -0.01], [0, -0.0012], [0.0008, -0.0002], [0.002, 0]], { back: true });
  const car = [[-0.0095, -0.0028], [0.0095, -0.0028], [0.0098, 0.0002], [0.0062, 0.0011], [0.0034, 0.0036], [-0.0012, 0.0036], [-0.0034, 0.0012], [-0.0092, 0.0004]];
  filled(pen, MILK, car.map(([u, v]) => handle(u, v, 0.0004)), handle.out);
  stroke(pen, MILK, handle, 0.0004, [[-0.0036, 0.0016], [-0.0078, 0.0046]], 0.0009);
}

// ---------- the steering wheel ----------

const RIM_SKIN = { ...hideOf(0x514b46), rough: true }, SPOKES = hardOf(0x5f5852), SEAM = hardOf(0x141312), FRAME = { hex: 0x9fa3a5, kind: K.cast }, PLATE = hardOf(0x0a1322); // it is browner than the dashboard
// The steering wheel, with a thick grained rim. In its middle an upright bar, higher than what lies beside it: two broad spokes that begin upright and sweep out to eight and four o'clock. They and the bar come from Blender, see models/saga-wheel.py.
// Places on it: to the right, up, and towards the driver.
export function wheel(pen) {
  const on = (u, v, w = 0) => [HUB[0] + (Math.sin(TILT) * v - Math.cos(TILT) * w) * SIZE, HUB[1] + (Math.cos(TILT) * v + Math.sin(TILT) * w) * SIZE, HUB[2] + u * SIZE], THICK = 0.014;
  pen.part(PART.steering, ...HUB);
  // At ten and two o'clock the rim has a hump inside, for the thumbs: steep above, and below it runs out slowly
  const PEAK = 0.4, hump = (t) => { const m = t > Math.PI / 2 && t < 1.5 * Math.PI ? Math.PI - t : t; return m > PEAK ? 1 - soft(0, 0.05, m - PEAK) : soft(-0.24, 0, m - PEAK) ** 1.3; };
  const beside = [-0.24, -0.18, -0.13, -0.09, -0.055, -0.025, 0, 0.016, 0.032, 0.05].map((d) => PEAK + d), turns = [...across(-Math.PI / 2, beside[0], 0.085).slice(0, -1), ...beside, ...across(beside.at(-1), Math.PI / 2, 0.085).slice(1)], all = [...turns, ...turns.slice(0, -1).reverse().map((t) => Math.PI - t)];
  const around = (t, thick, h = 0, many = 18) => Array.from({ length: many }, (_, k) => { const a = (k / many) * TURN, c = Math.cos(a), r = RIM + c * thick - (c < 0 ? 0.0082 * h * c * c : 0); return on(Math.cos(t) * r, Math.sin(t) * r, Math.sin(a) * thick * 0.985); });
  loft(pen, RIM_SKIN, all.map((t) => around(t, THICK, hump(t))));
  const turned2 = (s) => ({ at: ([x, y, z]) => on(s * z, y, -x), way: ([x, y, z]) => [Math.sin(TILT) * y + Math.cos(TILT) * x, Math.cos(TILT) * y - Math.sin(TILT) * x, s * z], flip: s < 0 });
  for (const s of [1, -1]) {
    poured(pen, WHEEL, 0, 0, (draw, { kind }) => { if (s > 0 || kind === SPOKES.kind) draw(); }, turned2(s));
    // Where the cover of the spoke goes around the rim there is a seam at both of its ends
    for (const t of [-0.4294, -0.7784]) { const at = s > 0 ? t : Math.PI - t; loft(pen, SEAM, [-0.0032, 0.0032].map((d) => around(at + d, THICK + 0.0003))); }
  }
  const badge = Object.assign((u, v, c) => on(u, v - 0.02, c - 0.0014), { out: AXES.column.map((v) => -v) });
  // The cover of its screw: a dark blue plate in a frame of dull metal that is broader below. The real one has a mark on it, ours has none
  bezel(pen, FRAME, badge, panel(-0.0138, 0.0138, -0.016, 0.016, 0.0014, { n: 2 }), 0.0009, 0.0011, 0.0003, FRAME, { foot: -0.002 });
  pebble(pen, PLATE, Object.assign((u, v, c) => badge(u, v, c + 0.0006 * (1 - (u / 0.0124) ** 2)), { out: badge.out }), panel(-0.0124, 0.0124, -0.0098, 0.0146, 0.0012, { n: 2, across: 4 }), [[0, 0.0002], [0.0001, 0.0006], [0.0007, 0.0009]]);
  pebble(pen, SOOT, Object.assign((u, v, c) => on(u, v, -c), { out: AXES.column }), panel(-0.05, 0.05, -0.052, 0.048, 0.022, { n: 4 }), [[0, 0.022], [0, 0.034], [0.006, 0.042], [0.02, 0.05]]);
  pen.part(PART.body);
}

// ---------- all of it ----------

// wide: how far it is from the middle of the car to the lining of the doors. sill: the lower edge of the windscreen, [x, y] at a distance from the middle.
export function dash(pen, wide, sill) {
  const { dim } = pen;
  skin(pen, wide);
  binnacle(pen);
  for (const one of VENTS) vent(pen, one);
  clock(pen);
  stack(pen);
  gloveBox(pen, wide);
  lower(pen, wide);
  column(pen);
  pen.dim = dim;
}
