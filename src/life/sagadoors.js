// The doors of the first Proton Saga whose parts move, seen from its seats: the padded roll below the window, cloth, the handle in its frame, the arm rest that is also a grip, carpet with a flat pocket, and the rubber all around.
// It follows photos of a restored one from 1990, see docs/handover/saga.md: both boards were measured in photos of its open doors, taken straight from in front of them.
// Only sagacabin.js loads this. Places are those of the car: x forward, y up, z to the right. `on(x, y, far)` is a place on the inner side of the right door, so far in from its board.

import { add, mix, mix3, soft, sub, unit } from './carshapes.js';
import { feltOf, hardOf, hideOf, tweedOf } from './cabinpaint.js';
import { SHEET } from './sagaboot.js';
import { APART, BEAD, LEAN, beadAt, boardOf, placesOf, taken } from './sagaedge.js';
import { around, light } from './sagalight.js';
import { AHEAD, LEFT, RIGHT, Twin, UP, arcs, bar, calm, dots, edge, flat, hoop, loft, panel, pebble, plane, shrink, spline, thin, turned } from './shaping.js';

export const VINYL = hideOf(0x3a3734);
const GRIP = hideOf(0x393633), TWEED = tweedOf(0x69655f), CARPET = feltOf(0x393736), BROWN = { ...hardOf(0x46413d), satin: 3 }, SOOT = hardOf(0x1c1d1f), BLACK = hardOf(0x08090a), SEAL = hideOf(0x101113), WELT = hideOf(0x1a1b1e), PLATED = hardOf(0x4c4946), THREAD = feltOf(0x9c968e), GAP = feltOf(0x0a0a0a), LIT = feltOf(0xa8a49e);

// Between the places of a list [x, y] in a straight line, before and after it as at its ends
const along = (list) => (x) => {
  const up = list[0][0] < list.at(-1)[0], all = up ? list : [...list].reverse();
  if (x <= all[0][0]) return all[0][1];
  for (let i = 1; i < all.length; i++) if (x <= all[i][0]) return mix(all[i - 1][1], all[i][1], (x - all[i - 1][0]) / (all[i][0] - all[i - 1][0]));
  return all.at(-1)[1];
};
const steps = (a, b, step) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };
const sorted = (list) => [...new Set(list.map((v) => Math.round(v * 1e5) / 1e5))].sort((a, b) => a - b);

// ends: where the padded roll begins behind, where it ends in front, how much further back its upper edge begins, and how much further back it ends. roll: its lower edge. cloth: from where to where, its lower edge, and how much further forward its front end is there.
// band: the smooth band below the cloth, from where to where, how high it is and how far below its upper edge the thread runs. carpet: its lower edge. pocket: from where to where the carpet stands off the door.
// frame: the middle of the handle, and how it slopes. plug: a round cap in the cloth. lock: where its button stands. caps: the round ones in the arm rest.
// rest: the arm rest, from its nose to the top of its post: its upper edge x, y and how far it stands out, the crease in its face in the same way, its lower edge x, y; for the grip also how deep the hollow behind it is, and how much further forward it begins at the door
const post = (rows) => rows.map((r) => [...r, 0, 0]), beside = ([bx, by, wide = 0.033, x = 0.0036, y = 0.002]) => [bx + x, by + y, wide, bx, by]; // the rear edge of the post: a place on it, how far it stands out there, and which way the door lies from it
const DOORS = [
  {
    ends: [-0.112, 0.7415, 0.0205, 0.0125], roll: [[-0.13, 0.7985], [-0.041, 0.7924], [0.0732, 0.7911], [0.1605, 0.789], [0.2457, 0.787], [0.3277, 0.7836], [0.4221, 0.7765], [0.503, 0.771], [0.5687, 0.7635], [0.639, 0.7452], [0.6873, 0.7297], [0.75, 0.7125]],
    cloth: [-0.1035, 0.7395, [[-0.1035, 0.7885], [-0.0865, 0.695], [-0.0735, 0.61], [-0.0662, 0.5776], [-0.054, 0.5181], [-0.0477, 0.4938], [0.0338, 0.4918], [0.1605, 0.4922], [0.346, 0.4926], [0.56, 0.4925], [0.7, 0.4945], [0.751, 0.4955]], 0.013], band: [-0.0477, 0.3385, 0.0135, 0.0112], pocket: [0.3495, 0.747],
    carpet: [[-0.0372, 0.479], [-0.0326, 0.4504], [-0.0254, 0.4261], [-0.0167, 0.4049], [-0.0035, 0.3855], [0.0098, 0.374], [0.0344, 0.3672], [0.0761, 0.3634], [0.16, 0.3608], [0.345, 0.3572], [0.53, 0.3538], [0.64, 0.352], [0.7, 0.3522], [0.728, 0.3602], [0.742, 0.3735], [0.7475, 0.392], [0.7485, 0.42]],
    frame: [0.314, 0.7376, 0.046], plug: [0.4436, 0.6581], lock: -0.0738, caps: [[0.2225, 0.6191], [0.0218, 0.6124]],
    rest: [
      [0.3178, 0.6635, 0.026, 0.3178, 0.6595, 0.026, 0.3178, 0.6548, 0, 0.008], [0.3115, 0.667, 0.034, 0.3115, 0.6605, 0.034, 0.3115, 0.6505, 0, 0.0115], [0.304, 0.6688, 0.042, 0.304, 0.6597, 0.042, 0.304, 0.6425, 0, 0.0135], [0.295, 0.6694, 0.0485, 0.295, 0.658, 0.0485, 0.295, 0.6345, 0, 0.0135], [0.2825, 0.6692, 0.0535, 0.2825, 0.656, 0.0535, 0.2825, 0.6236, 0, 0.0115],
      [0.2675, 0.6685, 0.0572, 0.2675, 0.6537, 0.0572, 0.2675, 0.6147, 0.004, 0.008], [0.2575, 0.668, 0.0592, 0.2575, 0.6524, 0.0592, 0.2575, 0.6113, 0.0115, 0.005], [0.2525, 0.6677, 0.0596, 0.2525, 0.6518, 0.0596, 0.2525, 0.6098, 0.0175, 0.0042], [0.2475, 0.6674, 0.06, 0.2475, 0.6512, 0.06, 0.2475, 0.6085, 0.0235, 0.0035], [0.2365, 0.667, 0.061, 0.2365, 0.65, 0.061, 0.2365, 0.6058, 0.033, 0.0015],
      [0.2185, 0.6667, 0.062, 0.2185, 0.6484, 0.062, 0.2185, 0.6028, 0.036, 0], [0.195, 0.6665, 0.0627, 0.195, 0.6472, 0.0627, 0.195, 0.6, 0.036, 0], [0.165, 0.6663, 0.0632, 0.165, 0.646, 0.0632, 0.165, 0.5957, 0.035, 0], [0.1435, 0.6662, 0.0634, 0.1435, 0.645, 0.0634, 0.1435, 0.5917, 0.0325, 0], [0.1375, 0.6662, 0.0635, 0.1375, 0.6447, 0.0635, 0.1375, 0.5907, 0.024, 0], [0.133, 0.6662, 0.0635, 0.133, 0.6444, 0.0635, 0.133, 0.59, 0.007, 0], [0.1275, 0.6662, 0.0635, 0.1275, 0.644, 0.0635, 0.1275, 0.5893, 0, 0],
      ...post([
        [0.0935, 0.6664, 0.0634, 0.0935, 0.6432, 0.0637, 0.0935, 0.5867], [0.057, 0.6669, 0.0632, 0.0555, 0.6428, 0.0636, 0.054, 0.5862], [0.0262, 0.6677, 0.0628, 0.0215, 0.6424, 0.0633, 0.0175, 0.586], [0.0072, 0.67, 0.0618, -0.0045, 0.6424, 0.0626, -0.0148, 0.5857], [-0.0058, 0.676, 0.0598, -0.0305, 0.6438, 0.0605, -0.0425, 0.586], [-0.0152, 0.6852, 0.0572, -0.0515, 0.6472, 0.057, -0.06, 0.5877],
        [-0.0214, 0.6942, 0.055, -0.0682, 0.6515, 0.0505, -0.0712, 0.593], [-0.026, 0.703, 0.0535, -0.0792, 0.6585, 0.041, -0.081, 0.621], ...[[[-0.0302, 0.715, 0.0518], [-0.0863, 0.654]], [[-0.0351, 0.734, 0.05], [-0.0931, 0.69]], [[-0.0397, 0.7555, 0.0484], [-0.0991, 0.7235]], [[-0.0432, 0.774, 0.0472], [-0.1056, 0.7555]], [[-0.0455, 0.7868, 0.0464], [-0.1086, 0.7745]]].map(([t, b]) => [...t, ...beside(b)]),
        [-0.048, 0.7938, 0.0458, ...beside([-0.1098, 0.783])], [-0.0535, 0.7984, 0.0452, ...beside([-0.1104, 0.7868, 0.033, 0.0034, 0.0004])], [-0.068, 0.8002, 0.0445, ...beside([-0.1108, 0.7906, 0.033, 0.0033, -0.0004])], [-0.086, 0.8, 0.0436, ...beside([-0.111, 0.7936, 0.032, 0.003, -0.0012])], [-0.101, 0.7993, 0.0415, ...beside([-0.111, 0.796, 0.031, 0.0026, -0.0018])], [-0.1082, 0.7982, 0.034, ...beside([-0.1112, 0.798, 0.028, 0.0018, -0.001])],
      ]),
    ],
  },
  {
    ends: [-1, -0.2612, 0.051, 0.0125], roll: [[-1.03, 0.8165], [-0.99, 0.8135], [-0.8878, 0.8115], [-0.8, 0.8128], [-0.7085, 0.8158], [-0.6398, 0.8153], [-0.5692, 0.813], [-0.4969, 0.8104], [-0.4228, 0.8082], [-0.333, 0.8062], [-0.262, 0.803]],
    cloth: [-0.99, -0.2583, [[-0.99, 0.81], [-0.95, 0.76], [-0.873, 0.713], [-0.795, 0.64], [-0.7525, 0.5896], [-0.728, 0.5452], [-0.7145, 0.509], [-0.71, 0.506], [-0.5782, 0.51], [-0.4337, 0.5105], [-0.3056, 0.5085], [-0.2425, 0.506]], 0.017], band: [-0.71, -0.2433, 0.0135, 0.0112],
    carpet: [[-0.6914, 0.4885], [-0.6884, 0.4655], [-0.6828, 0.443], [-0.6718, 0.4228], [-0.6535, 0.4047], [-0.6334, 0.3942], [-0.6, 0.3848], [-0.5691, 0.3793], [-0.4943, 0.3733], [-0.4181, 0.3713], [-0.3405, 0.3703], [-0.29, 0.3706], [-0.2705, 0.378], [-0.257, 0.3905], [-0.2475, 0.4065], [-0.2425, 0.4217], [-0.2408, 0.445]], frame: [-0.4447, 0.7642, 0.021], lock: -0.3113, a: 0.8, b: 0.45, caps: [[-0.5587, 0.6464], [-0.6809, 0.6457]],
    rest: [
      [-0.4985, 0.6802, 0.026, -0.4985, 0.6768, 0.026, -0.4985, 0.6725, 0, 0.008], [-0.5045, 0.6826, 0.034, -0.5045, 0.6766, 0.034, -0.5045, 0.661, 0, 0.0115], [-0.512, 0.6842, 0.042, -0.512, 0.6761, 0.042, -0.512, 0.65, 0, 0.0135], [-0.523, 0.6853, 0.0485, -0.523, 0.6751, 0.0485, -0.523, 0.6375, 0, 0.0135], [-0.537, 0.6863, 0.0535, -0.537, 0.6739, 0.0535, -0.537, 0.6242, 0.002, 0.0115],
      [-0.553, 0.6871, 0.0572, -0.553, 0.6728, 0.0572, -0.553, 0.6163, 0.008, 0.008], [-0.566, 0.6877, 0.0592, -0.566, 0.6721, 0.0592, -0.566, 0.6129, 0.0155, 0.005], [-0.57, 0.6879, 0.0596, -0.57, 0.6719, 0.0596, -0.57, 0.6121, 0.0195, 0.0042], [-0.574, 0.6881, 0.06, -0.574, 0.6717, 0.06, -0.574, 0.6114, 0.0235, 0.0035], [-0.585, 0.6885, 0.061, -0.585, 0.6714, 0.061, -0.585, 0.61, 0.0325, 0.0015],
      [-0.6, 0.6888, 0.062, -0.6, 0.6711, 0.062, -0.6, 0.6088, 0.036, 0], [-0.617, 0.689, 0.0627, -0.617, 0.6706, 0.0627, -0.617, 0.6077, 0.035, 0], [-0.6295, 0.689, 0.0632, -0.6295, 0.6702, 0.0632, -0.6295, 0.607, 0.0325, 0], [-0.6355, 0.689, 0.0634, -0.6355, 0.67, 0.0634, -0.6355, 0.6066, 0.024, 0], [-0.64, 0.689, 0.0635, -0.64, 0.6699, 0.0635, -0.64, 0.6063, 0.007, 0], [-0.6455, 0.689, 0.0635, -0.6455, 0.6697, 0.0635, -0.6455, 0.606, 0, 0],
      ...post([
        [-0.675, 0.6892, 0.0634, -0.675, 0.6693, 0.0637, -0.675, 0.6044], [-0.705, 0.6892, 0.0632, -0.707, 0.6691, 0.0635, -0.709, 0.6024], [-0.727, 0.6888, 0.0626, -0.732, 0.6692, 0.063, -0.7365, 0.5988], [-0.742, 0.6884, 0.0616, -0.752, 0.6699, 0.0618, -0.7545, 0.5952], [-0.754, 0.689, 0.0602, -0.769, 0.6711, 0.059, -0.768, 0.6025], [-0.764, 0.6928, 0.0587, -0.785, 0.6735, 0.0545, -0.7845, 0.6215],
        [-0.773, 0.699, 0.0572, -0.8, 0.6775, 0.047, -0.8045, 0.6418], ...[[[-0.782, 0.7075, 0.0557], [-0.8255, 0.662]], [[-0.7935, 0.7195, 0.0542], [-0.8515, 0.6868]], [[-0.809, 0.7325, 0.0527], [-0.8732, 0.7052]], [[-0.827, 0.747, 0.0512], [-0.9, 0.7262]], [[-0.845, 0.7625, 0.0499], [-0.9298, 0.7433]], [[-0.8615, 0.7785, 0.0487], [-0.951, 0.7565]], [[-0.875, 0.7938, 0.0478], [-0.9688, 0.7695]], [[-0.884, 0.8075, 0.047], [-0.9788, 0.7822]]].map(([t, b]) => [...t, ...beside([...b, 0.034, 0.0022, 0.0034])]),
        [-0.8912, 0.8188, 0.0464, ...beside([-0.986, 0.7915, 0.034, 0.003, 0.0026])], [-0.899, 0.8246, 0.0457, ...beside([-0.9903, 0.7988, 0.034, 0.0034, 0.0014])], [-0.913, 0.8262, 0.045, ...beside([-0.9932, 0.805, 0.033, 0.0035, 0.0004])], [-0.94, 0.826, 0.0438, ...beside([-0.995, 0.811, 0.033, 0.0034, -0.0008])], [-0.9675, 0.8255, 0.0425, ...beside([-0.9961, 0.8164, 0.032, 0.003, -0.0014])], [-0.9858, 0.8246, 0.0395, ...beside([-0.9967, 0.8205, 0.031, 0.0026, -0.002])], [-0.9938, 0.8232, 0.034, ...beside([-0.997, 0.8232, 0.028, 0.0016, -0.0012])],
      ]),
    ],
  },
];

// ---------- the arm rest ----------

// One skin from its nose to the top of the post. Behind the front half of its upper edge is the grip: there the skin goes down and leaves room for the fingers.
const UPPER = [[1, 0], [1, 0.3], [0.8, 0.45], [0.2, 0.505], [0, 0.565], [0, 0.66]]; // how much of that depth, and how far out, 1 is its edge
function rest(pen, on, rows, a = 0.66, b = 0.3) {
  const line = spline(rows, 2), rings = line.map((r, i) => {
    const [tx, ty, tw, cx, cy, cw, bx, by, dip, ahead] = r, [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], down = Math.hypot(cx - tx, cy - ty), s = Math.min(1, down / 0.02);
    const to2 = down > 1e-6 ? unit([cx - tx, cy - ty, 0]) : [0, -1, 0], n = unit(add(unit([p[1] - q[1], q[0] - p[0], 0]), to2)), r0 = Math.min(0.0155, tw * 0.27, down * 0.52), to = (d) => [tx + n[0] * d, ty + n[1] * d], past = (d) => [cx + to2[0] * d, cy + to2[1] * d];
    const top = [...UPPER.map(([d, w]) => [...to(Math.max(0, dip) * d - (w > 0.6 ? 0.0006 * s : 0)), w ? tw * w : -0.003]), [...to(0), tw - r0], [...to(r0 * 0.13), tw - r0 * 0.55], [...to(r0 * 0.42), tw - r0 * 0.2], [...to(r0), tw - r0 * 0.02]], last = top.at(-1), crease = [...past(-0.0022 * s), cw + 0.0002];
    const all = [...top, ...[0.3, 0.68].map((t) => last.map((v, k) => mix(v, crease[k], t) + (k === 2 ? 0.0005 : 0))), crease, [...past(0.0003 * s), cw * 0.965], [...past(0.0028 * s), cw * 0.95], [mix(cx, bx, 0.5), mix(cy, by, 0.5), cw * a], [mix(cx, bx, 0.9), mix(cy, by, 0.9), cw * b], [bx, by, -0.003]];
    return all.map(([x, y, w]) => on(x + ahead * Math.max(0, 1 - Math.max(0, w) / tw), y, w));
  });
  // The nose closes along a line half way up, like the bow of a boat, the other end in one place
  const [bow, stern] = [rings[0], rings.at(-1)], mid = (Math.min(...bow.map((p) => p[1])) + Math.max(...bow.map((p) => p[1]))) / 2, end = stern.reduce((sum, p) => add(sum, p, 1 / stern.length), [0, 0, 0]);
  for (const [k, far] of [[0.62, 0.0012], [0, 0.0026]]) rings.unshift(bow.map(([x, y, z]) => [x + far, mix(mid, y, k), z]));
  rings.push(stern.map(() => end));
  loft(pen, GRIP, thin(rings, 0.0005), { closed: false, out: LEFT });
}
// Two round caps lie flush in its lower face: one only sees a thin gap around each
function caps(pen, on, places, rows, a = 0.66, b = 0.3) {
  for (const [x, y] of places) {
    const k = rows.findIndex((r, i) => i && (r[3] - x) * (rows[i - 1][3] - x) <= 0), [p, q] = [rows[k - 1], rows[k]], at = (i) => mix(p[i], q[i], (x - p[3]) / (q[3] - p[3])), [high, far, low] = [at(4), at(5), at(7)], t = (high - y) / (high - low);
    const [t0, w0, t1, w1] = t < 0.5 ? [0.05, 0.95, 0.5, a] : [0.5, a, 0.9, b], way = (w0 - w1) / (t1 - t0) / (high - low) * far; // how fast the face goes in there
    hoop(pen, GAP, plane(on(x, y, far * mix(w0, w1, (t - t0) / (t1 - t0))), [-1, 0, 0], [0, 1, -way]), 0.0004, 0, 0, 0.0104, 0.0109, 26);
  }
}

// ---------- the handle ----------

// A frame with a hollow like a scoop. The lever is a square ring over its rear part: the fingers reach behind it from the front, and through it one sees the bottom of the hollow.
function handle(pen, on, [x, y, tilt], own) {
  const o = on(x, y, 0.004), face = plane(o, [-1, tilt, 0], [tilt, 1, 0]); // on it: backwards, up, and out
  const { dim } = pen, U = 0.0451, V = 0.0309, inner = around(o, 0.03);
  own(inner);
  pebble(pen, BROWN, face, panel(-U, U, -V, V, 0.0055, { n: 3 }), [[0, -0.002], [0, 0.0046], [0.0009, 0.0068], [0.0028, 0.0078], [0.005, 0.007]], { lid: false });
  own((p, n) => 1 - (1 - inner(p, n)) * Math.exp(Math.min(0, o[2] - p[2]) / 0.034) * (1 - 0.5 * Math.max(0, n[1]) * soft(0, 0.006, p[2] - o[2]))); // the deeper, the darker
  // Its front is a slope, above, below and behind it is steeper
  const form = ([d, far, s]) => { const a = U - 0.005 - d, b = (V - 0.005 - d) * (1 - 0.27 * s); return panel(0.0135 * s - a, a - 0.002 * s, -b, b, 0.0038 - 0.25 * d, { n: 3 }).map((p) => [...p, far]); }, deep = [0.0085, -0.0146, 1];
  loft(pen, BROWN, [[0, 0.007, 0], [0.0015, 0.0046, 0], [0.0021, 0.0006, 0], [0.0025, -0.0035, 0.2], [0.0029, -0.009, 0.62], [0.0036, -0.0127, 0.9], [0.0062, -0.0143, 1], deep].map((row) => form(row).map((p) => face(...p))), { out: face.out });
  flat(pen, BROWN, face, deep[1], form(deep));
  // A part of the lock behind it
  pebble(pen, BROWN, face, panel(0.0062, 0.0285, -0.0062, 0.0096, 0.0035, { n: 2 }), [[0, -0.0147], [0.0002, -0.0138], [0.0009, -0.0134]]);
  // The lever: a square ring
  const [wide, open] = [panel(-0.0228, 0.0372, -0.0236, 0.023, 0.0034, { n: 3 }), panel(-0.0122, 0.0247, -0.0187, 0.0186, 0.0028, { n: 3 })];
  loft(pen, BROWN, [[wide, 0, -0.0045], [wide, 0, 0.0008], [wide, 0.0006, 0.0019], [wide, 0.0018, 0.0025], [open, -0.0014, 0.0025], [open, -0.0005, 0.002], [open, 0, 0.0009], [open, 0.0008, -0.0022], [open, 0.0011, -0.0068]].map(([form, d, far]) => shrink(form, d).map(([a, b]) => face(a, b, far))), { out: face.out });
  own(dim);
}

// ---------- the board ----------

// line: the edge of the board, from the belt behind down, forward, and up again in front
function board(pen, on, belt, door, line, own) {
  const { ends: [x0, tip, lean, nose = 0], cloth: [c0, c1, under, slant], pocket, frame: [hx, hy], rest: rows, band: [b0, b1, tall, seam] } = door, roll = along(spline(door.roll, 3)), low = along(under), foot = along(door.carpet), t = (x) => (pocket ? Math.max(0, Math.min(1, (x - pocket[0]) / (pocket[1] - pocket[0]))) : 0), off = (x) => (pocket ? 0.0235 * Math.sin(t(x) * Math.PI) ** 0.8 : 0), sag = (x) => (pocket ? 0.0006 * Math.sin(t(x) * Math.PI) ** 0.9 : 0);
  // Cloth on a board, with a real hole where the handle is. It gets less light close below the roll and around the arm rest.
  const hole = [hx - 0.0411, hx + 0.0411, hy - 0.0269, hy + 0.0269], shape = rows.map((r) => [r[0] + r[9] * 0.6, r[1], r[6], r[7]]), [front, back] = [Math.max(...shape.map((r) => r[0])), Math.min(...shape.map((r) => r[0]))], top = along(shape.map((r) => [r[0], r[1]])), under2 = along(shape.map((r) => [r[2], r[3]]));
  const near = (x, y) => { const side = Math.max(0, x - front, back - x), [a, b] = [under2(x), top(x)]; return Math.hypot(side, Math.max(0, a - y) * 0.55, Math.max(0, y - b) * 2.2); };
  const xs = sorted([c0, c0 + 0.003, ...steps(c0 + 0.02, hole[0] - 0.012, 0.042), hole[0], hole[1], ...steps(hole[1] + 0.012, c1 - 0.02, 0.042), c1 - 0.003, c1, ...under.map(([x]) => x).filter((x) => x > c0 && x < c1)]), ys = [0.49, 0.505, 0.525, 0.55, 0.575, 0.594, 0.612, 0.64, 0.665, 0.685, hole[2], hy, hole[3]];
  const height = (x, j) => { const [a, b] = [low(x), roll(x) + 0.004]; return j < 0 ? a - 0.004 : j < ys.length ? Math.max(a, Math.min(b - 0.013, ys[j])) : b - [0.013, 0.0055, 0][j - ys.length]; };
  const lines = Array.from({ length: ys.length + 4 }, (_, j) => j - 1), aslant = (x, y) => [x + slant * soft(c1 - 0.14, c1, x) * Math.min(1, (roll(x) - y) / (roll(x) - low(x))), y]; // its front edge stands further forward below, like the edge of the door
  own((p, n) => { const y = p[1], x = p[0], close = 0.5 * Math.exp((y - roll(x)) / 0.012) + 0.55 * Math.exp(-near(x, y) / 0.022) + 0.3 * Math.exp((low(x) - y) / 0.007); return 1 - (1 - light(p, n)) * (1 - Math.min(0.72, close)); });
  loft(pen, TWEED, xs.map((x, i) => lines.map((j) => on(...aslant(x, height(x, j)), i && i < xs.length - 1 ? 0.004 : 0))), { closed: false, out: LEFT, laid: (i, j) => aslant(xs[i], height(xs[i], lines[j])), of: (i, j) => (xs[i] > hole[0] - 1e-4 && xs[i + 1] < hole[1] + 1e-4 && lines[j] >= 0 && ys[lines[j]] >= hole[2] - 1e-4 && ys[lines[j] + 1] <= hole[3] + 1e-4 ? null : TWEED) });

  // Smooth stuff goes around the edge of the board: a thin line beside the cloth, wider beside the carpet
  const rim = line.filter(([x, y]) => y < roll(x) + 0.012), beside = (x, y) => mix(0.0125, 0.0042, soft(low(x) - tall - 0.004, low(x) - 0.004, y)), inward = (k) => { const [a, b] = [rim[Math.max(0, k - 1)], rim[Math.min(rim.length - 1, k + 1)]]; return unit([a[1] - b[1], b[0] - a[0], 0]); };
  own((p, n) => 1 - (1 - light(p, n)) * 0.86);
  loft(pen, VINYL, thin(rim.map(([x, y], k) => { const n = inward(k), wide = beside(x, y); return [[-0.0003, -0.003], [0, 0.0012], [0.0011, 0.0032], [0.0032, 0.0043], [wide, 0.0042], [wide + 0.0035, 0.0024], [wide + 0.0075, 0.0012]].map(([d, w]) => on(x + n[0] * d, y + n[1] * d, w)); }), 0.0004, 0.08), { closed: false, out: LEFT });

  // The roll: nearly upright towards the seats below its round back, thin beside the end of the dashboard. Its rear end leans like the edge of the door.
  own((p, n) => 1 - (1 - light(p, n)) * (1 - 0.35 * Math.exp((roll(p[0]) - p[1]) / 0.01)));
  const far = (x) => mix(1, 0, soft(0.5, 0.582, x)), round = [[0, 0.02], [0.0008, 0.42], [0.0028, 0.7], [0.0065, 0.89], [0.013, 0.98]], long = [...round.map(([d, k]) => [x0 + d, k]), ...steps(x0 + 0.045, tip - 0.05, 0.05).map((x) => [x, 1]), ...round.map(([d, k]) => [tip - d, k]).reverse()];
  loft(pen, VINYL, long.map(([x, k]) => {
    const [b, l] = [belt(x), roll(x)], thick = far(x) * k, high = b - 0.046 - l, down = 0.004 * (1 - k), back = lean * (1 - soft(0, 0.17, x - x0)) + nose * soft(-0.17, 0, x - tip);
    return [[-0.036, 0], [-0.022, 0.0032], [-0.008, 0.0036], [0.006, 0.0016], [0.0165, -0.0042], [0.0235, -0.0125], [0.0275, -0.0235], [0.0292, -0.036], [0.0296, -0.05 - high * 0.3], [0.0288, -0.046 - high * 0.72], [0.0262, l - b + 0.009], [0.0215, l - b + 0.0028], [0.0125, l - b + 0.0004], [0.002, l - b], [-0.003, l - b - 0.014]].map(([w, h]) => on(x - back * Math.min(1, 1 + h / (b - l)), b + h - (h > -0.01 ? down : 0), w > 0 ? w * thick - 0.0025 * (1 - far(x)) : w));
  }), { closed: false, out: [0, 0.35, -1] });
  bar(pen, SEAL, steps(x0 - lean + 0.01, tip - 0.01, 0.12).map((x) => on(x, belt(x) + 0.0015, -0.0335)), 0.0032, { n: 6, ends: true }); // the lip that wipes the glass

  // Below the cloth a smooth band, sewn on along its lower edge
  const lower = (x) => low(x) - tall, wide = [b0, b0 + 0.0016, ...steps(b0 + 0.02, b1 - 0.02, 0.09), b1 - 0.0016, b1];
  own((p, n) => 1 - (1 - light(p, n)) * 0.94);
  loft(pen, VINYL, wide.map((x, i) => { const k = i && i < wide.length - 1 ? 1 : 0.45; return [[0.003, 0.0036], [0, 0.0058], [-0.0028, 0.0074], [-tall * 0.5, 0.0082], [-seam + 0.002, 0.0076], [-seam, 0.0069], [-seam - 0.0018, 0.0073], [-tall, 0.0066], [-tall - 0.0006, 0.003]].map(([h, w]) => on(x, low(x) + h, w * k)); }), { closed: false, out: LEFT });
  for (const x of steps(b0 + 0.006, b1 - 0.007, 0.0082)) flat(pen, THREAD, plane(on(x, low(x) - seam, 0.0078), [-1, 0, 0], UP), 0, [[-0.0027, -0.0004], [0.0027, -0.0006], [0.0027, 0.0004], [-0.0027, 0.0006]]);

  // Carpet below. In front it stands off the door: a flat pocket
  const carpet = (a, b, from, high) => {
    const feet = sorted([a, a + 0.003, ...steps(a + 0.02, b - 0.02, 0.065), ...door.carpet.map(([x]) => x).filter((x) => x > a + 0.003 && x < b - 0.003), b - 0.003, b]);
    own((p, n) => 1 - (1 - light(p, n)) * (1 - 0.3 * Math.exp((p[1] - from(p[0])) / 0.01)));
    loft(pen, CARPET, feet.map((x, i) => [0, 0.12, 0.3, 0.55, 0.8, 0.97, 1].map((s, j) => on(x, mix(from(x), foot(x), s), i && i < feet.length - 1 && j < 6 ? 0.0055 + high(x) * (1 - soft(0, 0.85, s)) : 0))), { closed: false, out: LEFT });
  };
  carpet(Math.max(b0 + 0.004, door.carpet[0][0]), pocket ? b1 - 0.001 : door.carpet.at(-1)[0], (x) => lower(x) + 0.001, () => 0);
  if (!pocket) return;
  const [p0, p1] = pocket, lip = (x) => low(x) - 0.0042 - sag(x);
  carpet(p0 - 0.0105, door.carpet.at(-1)[0], lip, off); // it begins under that band
  // Its round edge, the wall behind it, and the upright band where it ends
  own((p, n) => 1 - (1 - light(p, n)) * 0.8);
  const open = steps(p0 - 0.004, p1, 0.06);
  loft(pen, VINYL, open.map((x) => [0.003, 0, -0.012, -0.04].map((h, k) => on(x, low(x) + h, [0.0032, 0.0014, 0.001, 0.001][k]))), { closed: false, out: LEFT });
  loft(pen, BLACK, open.map((x) => [0, 1].map((k) => on(x, lip(x) - 0.03, k * (0.003 + off(x) * 0.7)))), { closed: false, out: UP });
  own(light);
  bar(pen, WELT, steps(p0 - 0.002, p1 - 0.002, 0.03).map((x) => on(x, lip(x) + 0.001, 0.0058 + off(x))), 0.0056, { n: 8, ends: true, flat: 0.88 });
  const post2 = [[low(p0) - 0.001, 0.3366, 0.3491], [0.455, 0.336, 0.348], [0.4, 0.3345, 0.3458], [foot(0.34) + 0.002, 0.333, 0.344], [foot(0.34), 0.333, 0.344]];
  loft(pen, VINYL, post2.map(([y, a, b], i) => [[a - 0.0022, 0.0015], [a, 0.0042], [a + 0.0008, 0.0068], [a + 0.0032, 0.0084], [mix(a, b, 0.6), 0.0088], [b - 0.002, 0.0078], [b, 0.0052], [b + 0.0012, 0.0022]].map(([x, w]) => on(x, y, i < 4 ? w : 0))), { closed: false, out: LEFT });
}

// ---------- the rubber around it ----------

// On the inner side of a door, around its window: the painted bead of its frame. It is dark behind the seal of the body while the door is shut.
function frame(pen, ring, i, belt, places) {
  const n = ring.length, ends = [places.at(-1), places[0]], clear = (p) => ends.every((r) => Math.hypot(p[0] - r.p[0], p[1] - r.p[1]) > 0.03), high = (p) => !taken(i, p, belt), first = ring.findIndex((p, k) => high(p) && !high(ring.at(k - 1))), run = [first];
  while (high(ring[(run.at(-1) + 1) % n])) run.push(run.at(-1) + 1);
  const kept = calm(ring, BEAD.at(-1)[0]), some = kept.map((k) => ring[k]), sheets = BEAD.map(([far]) => { const all = shrink(some, far), whole = shrink(ring, far); return ring.map((_, k) => all[kept.indexOf(k)] ?? whole[k]); });
  // Both ends are those of the sheet of the door, see sagaedge.js
  const [head, tail] = ends.map((r) => beadAt(r.p, r.high)), rows = run.map((k) => k % n).filter((k) => kept.includes(k) && clear(ring[k])).map((k) => BEAD.map(([, deep], q) => { const [x, y] = sheets[q][k]; return [x, y, ring[k][2] + LEAN * (ring[k][1] - y) - deep]; }));
  loft(pen, SHEET, [head, ...rows, tail], { closed: false, out: LEFT, across: () => APART });
}
// On the edge of the body, around the windows of both doors: the soft foot of the seal on which they press, see sagaframe.js. inner: the inner edge of the frame. lower: which of its places lie below the windows.
const TUBE = [[-0.0016, -0.036], [-0.001, 0.0035], [0.004, 0.0058], [0.0105, 0.004], [0.0145, -0.001], [0.0145, -0.007], [0.0115, -0.0115], [0.0055, -0.0135], [0.0018, -0.0165], [0.0014, -0.0235], [-0.001, -0.024]]; // so far towards the door, so much nearer to the middle of the car. Its foot runs on along the frame, or one would see paint in the gap from the seat of the driver, and beside the windows a lip runs along the back of it to the lining
export function tube({ out, inner, lower, BONE }) {
  const kept = calm(inner, 0.0145), some = kept.map((k) => inner[k]), sheets = TUBE.map(([far]) => shrink(some, far)), was = out.dim;
  out.dim = (p, way) => (way[2] * p[2] > 0 ? 0.96 : light(p, way)); // its back is in the gap behind the door: no sky is mirrored there
  const list = [...kept.keys(), 0], rows = list.map((i) => { const k = kept[i]; return TUBE.map(([, far], q) => { const [x, y] = sheets[q][i]; return [x, y, inner[k][2] - far + 0.54 * (inner[k][1] - y)]; }); }), covered = (i) => lower[kept[i]] || taken(1, inner[kept[i]], () => -1), high = list.findIndex(covered), again = list.findLastIndex(covered);
  // Where the sheet of the opening begins it runs out into a point, below the round seal that goes on there
  const point = (from, to) => { const [a, b] = [from, to].map((ring) => mix3(ring[2], ring[6], 0.5)), p = mix3(a, b, Math.min(1, 0.045 / Math.hypot(...sub(b, a)))); return from.map(() => p); };
  for (const part of [[...rows.slice(0, high), point(rows[high - 1], rows[high])], [point(rows[again + 1], rows[again]), ...rows.slice(again + 1)]]) if (part.length > 2) loft(new Twin(out, BONE.body), SEAL, part, { closed: false });
  out.dim = was;
}
// The plate on the sill below each door: a round ridge beside the seal, a flat field, and a step up along its inner edge. The front one has a joint near the pillar. wall: how far the side is from the middle of the car
const PLATE = [[-0.002, 0.302], [-0.002, 0.3165], [0.0002, 0.3205], [0.0045, 0.3224], [0.009, 0.3216], [0.0125, 0.3186], [0.015, 0.3174], [0.034, 0.3172], [0.0358, 0.3202], [0.0382, 0.321], [0.0455, 0.3197], [0.0498, 0.315], [0.0518, 0.308], [0.0525, 0.2995]]; // so far in from the wall, so high
export function sills(twin, wall) {
  for (const [a, b] of [[-0.13, 0.795], [-0.7, -0.213]]) {
    const xs = [a, ...steps(a + 0.001, b - 0.001, 0.12), b];
    loft(twin, PLATED, xs.map((x, i) => PLATE.map(([far, y]) => [x, i && i < xs.length - 1 ? y : Math.min(y, 0.3), wall(x) - 0.0025 - far])), { closed: false, out: UP });
  }
  loft(twin, BLACK, [-0.0106, -0.0094].map((x) => PLATE.slice(1, 8).map(([far, y]) => [x, y + 0.0004, wall(x) - 0.0025 - far])), { closed: false, out: UP });
}

// ---------- all of it ----------

// ring: the edge of the door. Everything here is drawn for the right door, and mirrored for the left one.
export function card({ out, bone, i, ring, belt, wall }) {
  const door = DOORS[i], twin = new Twin(out, bone, bone + 1), own = (dim) => { out.dim = dim; }, on = Object.assign((x, y, w = 0) => [x, y, wall(x) - w], { out: LEFT });
  const places = placesOf(ring, i, belt, wall);
  own(() => 0.2);
  frame(twin, ring, i, belt, places);
  board(twin, on, belt, door, boardOf(places), own);
  own(light);
  rest(twin, on, door.rest, door.a, door.b);
  caps(twin, on, door.caps, door.rest, door.a, door.b);
  handle(twin, on, door.frame, own);
  own(light);
  if (door.plug) turned(twin, SOOT, on(...door.plug, 0.003), LEFT, [[0, 0.0225], [0.0034, 0.0225], [0.005, 0.0212], [0.0046, 0.0195], [0.0036, 0.0185], [0.0042, 0.0168], [0.0044, 0]], 28, 0);
  // The button of the lock on the upper edge: a flat bar in an oval plate, with a small picture in a hollow and an arrow below it
  const { lock } = door, foot = [lock, belt(lock) + 0.003, wall(lock) + 0.012], bean = (a, b, r = b) => panel(-a, a, -b, b, r, { n: 3 }), broad = plane(add(foot, LEFT, 0.0052), [-1, 0, 0], [0, 1, 0.03]);
  pebble(twin, BROWN, plane(foot, RIGHT, AHEAD), bean(0.0086, 0.0138), [[0, -0.002], [0, 0.001], [0.0012, 0.0022], [0.0036, 0.0016]]);
  loft(twin, BROWN, [[0, 0.0076, 0.0052], [0.0235, 0.0069, 0.0045], [0.0258, 0.0064, 0.0041], [0.0269, 0.0052, 0.003], [0.0273, 0.0002, 0.0002]].map(([h, a, b]) => bean(a, b, Math.min(b * 0.6, 0.0022)).map(([u, v]) => add(foot, [u, h, v]))));
  hoop(twin, GAP, broad, 0.0003, 0, 0.0182, 0.0039, 0.0044, 18);
  flat(twin, LIT, broad, 0.0003, dots(0.0004, 0.0174, 0.0013, 8));
  flat(twin, LIT, broad, 0.0003, [[-0.0032, 0.0092], [-0.0026, 0.0097], [0.0032, 0.0053], [0.0026, 0.0048]]);
  if (i) return;
  // The cover behind the mirror, and the little lever that turns its glass
  const cover = plane([0.69, 0.94, 0.678], [-1, 0, 0], [0, 1, -0.583]);
  pebble(twin, SOOT, cover, arcs([[0.036, -0.0405], [0.036, 0.0365, 0.009], [-0.068, -0.0405, 0.006]], 4), [[0, -0.002], [0, 0.0026], ...edge(0.0038, 0.0072, 3)]);
  own(around(cover(0, -0.03, 0.02), 0.02));
  turned(twin, SOOT, cover(-0.03, -0.028, 0.006), cover.out, [[0, 0.0098], [0.004, 0.0092], [0.0072, 0.0062], [0.0085, 0.0034]], 14, 1);
  bar(twin, SOOT, spline([cover(-0.03, -0.028, 0.012), cover(-0.022, -0.028, 0.0175), cover(-0.002, -0.027, 0.02), cover(0.014, -0.026, 0.0205)], 2), (k) => 0.0021 + (k > 4 ? 0.0012 : 0) + (k > 5 ? 0.001 : 0), { n: 8, ends: true });
  own(light);
}
