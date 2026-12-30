// The roof of the first Proton Saga from inside, for the car whose parts move: its lining, the covers of the pillars beside the windscreen and the rear window, the sun visors, the lamp and the grips over the doors. Only sagacabin.js loads this.
//
// It follows photos of a restored one from 1990: a black lining of thin cloth, drawn tight, and smooth black covers that reach over the frames of the doors up to their windows. A curved seam runs down the cover behind the rear door.
// How the lining is fixed under the roof is not known, so it has no seams across. Places are those of the car, for its right side; the left one is the mirror image.

import { K, add, cross, mix, mix3, sub, unit } from './carshapes.js';
import { hardOf, hideOf, liningOf } from './cabinpaint.js';
import { around } from './sagalight.js';
import { RIGHT, Twin, bar, edge, loft, panel, pebble, plane, spline, turned } from './shaping.js';

const CLOTH = liningOf(0x4b4b4f), COVER = hideOf(0x414143), PADDED = hideOf(0x3e3e40), FRAME = hideOf(0x353535); // the lining, the pillars, the sun visors, the frames of the doors. All black: so light because little light gets there, measured beside the photo
const SOOT = hardOf(0x1c1c1e), GRIP = hardOf(0x232325), MILK = hardOf(0xb4b2a8), STEEL = { hex: 0x8e9191, kind: K.cast };

// What the shape of the car would draw on the inside between its windows. m: the middle of a piece of it. null: here one of the sheets below lies instead of it.
export const border = (m, bone, BONE) => (bone < BONE.door || bone >= BONE.door + 4 ? null : bone < BONE.door + 2 && m[0] > 0.1 && (m[0] > 0.76 || m[1] > 0.862) ? SOOT : FRAME);

// ---------- the lining ----------

// Lines across the car from the windscreen to the rear window: x and y in the middle, and the end at the right side. That is at the rubber over the doors, and in front and behind under the cover of the pillar.
const SHEET = [
  [0.3313, 1.2997, 0.2755, 1.2874, 0.468], [0.3345, 1.2947, 0.2787, 1.2824, 0.468], [0.3315, 1.2921, 0.2757, 1.2798, 0.468], [0.3263, 1.2934, 0.2705, 1.2795, 0.4682], [0.3175, 1.2992, 0.264, 1.2795, 0.4682], [0.3025, 1.3082, 0.2555, 1.2805, 0.468],
  [0.27, 1.3163, 0.225, 1.2939, 0.449], [0.222, 1.3285, 0.1902, 1.3082, 0.4312], [0.16, 1.3337, 0.14, 1.3121, 0.4298], [0.09, 1.3392, 0.08, 1.3168, 0.4281], [0.01, 1.3452, 0.01, 1.3222, 0.4262], [-0.12, 1.3477, -0.12, 1.3256, 0.4262],
  [-0.24, 1.3495, -0.24, 1.3287, 0.4262], [-0.38, 1.3495, -0.38, 1.3285, 0.4262], [-0.51, 1.3495, -0.51, 1.3282, 0.4262], [-0.64, 1.3471, -0.64, 1.3263, 0.4262], [-0.735, 1.3447, -0.735, 1.3248, 0.4262], [-0.795, 1.342, -0.7625, 1.3211, 0.4466],
  [-0.845, 1.3385, -0.7944, 1.3003, 0.4613], [-0.885, 1.334, -0.825, 1.2815, 0.4765], [-0.918, 1.3268, -0.862, 1.283, 0.4745], [-0.945, 1.3178, -0.895, 1.2852, 0.4725], [-0.966, 1.31, -0.92, 1.2872, 0.4705],
  [-0.9817, 1.3058, -0.937, 1.2888, 0.4685], [-0.9897, 1.3056, -0.9455, 1.29, 0.467], [-0.9944, 1.309, -0.95, 1.2925, 0.4655], [-0.992, 1.315, -0.9475, 1.298, 0.4655],
], ACROSS = [0, 0.13, 0.26, 0.39, 0.51, 0.62, 0.71, 0.78, 0.84, 0.89, 0.935, 0.97, 1];
// How high the lining is over a place, for what hangs on it
const lines = SHEET.map(([x, y, ex, ey, ez]) => {
  const falls = 0.1 * ez ** 3, down = y - falls - ey;
  return [...ACROSS.slice(1).reverse().map((t) => -t), ...ACROSS].map((t) => { const s = Math.abs(t); return [mix(x, ex, s ** 3.2), y - falls * s ** 3 - down * Math.max(0, (s - 0.76) / 0.24) ** 2, t * ez]; });
});
export function ceiling(x, z) {
  const at = (line) => { const s = Math.abs(z); let i = ACROSS.length; while (i < line.length - 1 && line[i][2] < s) i++; const [a, b] = [line[i - 1], line[i]]; return mix3(a, b, (s - a[2]) / (b[2] - a[2])); };
  for (let i = 6; i < lines.length - 4; i++) { const [a, b] = [at(lines[i - 1]), at(lines[i])]; if (b[0] <= x) return mix(a[1], b[1], Math.max(0, (a[0] - x) / (a[0] - b[0]))); }
  return lines.at(-5)[ACROSS.length - 1][1];
}

// ---------- the pillars ----------

// Places along a way of places, told by a number in front of each
const along = (list, u) => { let i = 1; while (i < list.length - 1 && list[i][0] < u) i++; const [a, b] = [list[i - 1], list[i]], t = (u - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t); };

// A cover from the edge of a window to the rubber around a door. rows: [its place at the door, its place at the glass, how much further out it lies, ...] from above to below.
// form(long, row): its line from the door to the glass: how far along, how far out
function cover(twin, rows, form, dark = null) {
  const mid = rows.map(([a, b]) => mix3(a, b, 0.5)), hollow = new Set(), rings = rows.map((row, i) => {
    const [a, b, out] = row, w = unit(sub(b, a)), down = sub(mid[Math.min(i + 1, mid.length - 1)], mid[Math.max(i - 1, 0)]), c = unit(cross(w, down)), n = c[2] < 0 ? c.map((v) => -v) : c;
    return form(Math.hypot(...sub(b, a)), row).map(([far, h], k) => { const p = add(add(a, w, far), n, h + out); if (k === dark) hollow.add(p); return p; });
  });
  const { dim } = twin.out;
  if (dark !== null) twin.out.dim = (p, way) => 1 - (1 - dim(p, way)) * (hollow.has(p) ? 0.25 : 1);
  loft(twin, COVER, rings, { closed: false, out: [0, 0, -1] });
  twin.out.dim = dim;
}

// Behind the rear door: [at the door, at the rear window, where the seam is between both, 1 is at the door]
const REAR = [
  [[-0.803, 1.279, 0.4655], [-0.952, 1.294, 0.4615], 0.8], [[-0.806, 1.274, 0.467], [-0.964, 1.2866, 0.4707], 0.76], [[-0.8333, 1.2487, 0.4827], [-0.9987, 1.262, 0.4842], 0.6], [[-0.8605, 1.2234, 0.4984], [-1.0373, 1.235, 0.4976], 0.51], [[-0.9122, 1.1754, 0.5298], [-1.1088, 1.185, 0.5218], 0.5],
  [[-0.9671, 1.1244, 0.5617], [-1.1803, 1.135, 0.5448], 0.54], [[-1.022, 1.0734, 0.5896], [-1.2519, 1.085, 0.5666], 0.585], [[-1.0737, 1.0254, 0.6124], [-1.3162, 1.04, 0.586], 0.64], [[-1.1278, 0.9752, 0.6354], [-1.3801, 0.995, 0.6012], 0.69], [[-1.1445, 0.9515, 0.649], [-1.392, 0.968, 0.612], 0.72], [[-1.1466, 0.9384, 0.6586], [-1.392, 0.948, 0.62], 0.72], [[-1.1401, 0.9249, 0.6589], [-1.392, 0.925, 0.628], 0.72],
];
function rearForm(long, [, , , seam]) {
  const s = long * (1 - seam), a = s - 0.0035, b = s + 0.0035, end = long - 0.032;
  return [
    [0.0012, 0.0125], [-0.0008, 0.0068], [0.0002, 0.0022], [0.003, 0.0002], [0.0085, 0.0006], [Math.min(0.022, a - 0.006), 0.0036], [mix(Math.min(0.022, a - 0.006), a, 0.55), 0.0082],
    [a, 0.0104], [s, 0.0128], [b, 0.0104], [mix(b, end, 0.4), 0.0096], [Math.max(end, b + 0.004), 0.005], [long - 0.0175, -0.0008], [long - 0.009, -0.0032], [long - 0.0035, -0.0022], [long - 0.0008, 0.001], [long - 0.001, 0.006],
  ];
}

// Beside the windscreen: the rubber of the door and the glass, by how far down one is
const DOOR = [[-0.026, 0.2506, 1.2693, 0.4624], [0.0815, 0.305, 1.2309, 0.4894], [0.3536, 0.4445, 1.1324, 0.5501], [0.6625, 0.6063, 1.0181, 0.6034], [0.9138, 0.7402, 0.9236, 0.6362], [1.0315, 0.804, 0.8786, 0.6483]], GLASS = [[0, 0.2867, 1.2827, 0.4596], [1, 0.81, 0.9115, 0.6313]];
const frontForm = (long, [, , , bulge]) => [
  [0.001, 0.01], [-0.0004, 0.005], [0.0004, 0.0012], [0.003, -0.0012], [0.008, -0.0036 * bulge], [long * 0.36, -0.0096 * bulge], [long * 0.57, -0.0108 * bulge], [long * 0.78, -0.0082 * bulge], [long - 0.006, -0.0032], [long - 0.0015, -0.0004], [long, 0.0022],
];

// ---------- all of it ----------

export function roof({ out, BONE }) {
  const pen = out.part(BONE.body), twin = new Twin(out, BONE.body);
  loft(pen, CLOTH, lines, { closed: false, out: [0, -1, 0] });
  // Both covers begin with a thin edge under which the lining ends
  const [first] = REAR, lower = (row, by, far) => [row[0], row[1]].map((p) => add(p, [0, by, 0])).concat(far, row[2]);
  cover(twin, [lower(first, 0.0008, 0.0085), lower(first, 0.0004, 0.0022), lower(first, -0.0022, 0), ...REAR.slice(1).map((r) => [r[0], r[1], 0, r[2]])], rearForm, 8);
  cover(twin, [[-0.075, 0.013, 0], [-0.045, 0.006, 0.1], [-0.02, 0.0012, 0.45], [0.015, 0, 0.8], [0.06, 0, 1], ...[0.13, 0.22, 0.33, 0.45, 0.57, 0.69, 0.81, 0.92, 1.03].map((u) => [u, 0, 1])].map(([u, far, bulge]) => [along(DOOR, u), along(GLASS, u), far, bulge]), frontForm);

  visors(pen);
  lamp(pen);
  // A grip over three doors, on the lining close to the rubber
  grip(pen, 0.02, -1);
  for (const s of [-1, 1]) grip(pen, -0.5, s);
}

// The sun visors: padded vinyl with a welded edge. Each hangs on a rod that runs through its front edge, right behind the top of the windscreen.
function visors(pen) {
  const { dim } = pen;
  for (const s of [-1, 1]) {
    const on = plane([0.2545, 1.2873, s * 0.2235], [-0.076 * s, -0.012 * s, 1], [-0.147, 0.042, 0]), inner = -s; // inner: the end at the middle of the car
    pebble(pen, PADDED, on, panel(-0.1835, 0.1835, -0.0775, 0.0775, 0.026, { n: 4, across: 5, up: 2 }), [[0.034, -0.0068], [0.018, -0.0062], [0.0098, -0.0044], [0.0064, -0.0016], [0.0048, -0.001], [0.0004, -0.001], [0.0004, 0.001], [0.0048, 0.001], [0.0064, 0.0016], [0.0098, 0.0044], [0.018, 0.0062], [0.034, 0.0068]], { back: true });
    pen.dim = around(on(0, -0.07, 0), 0.03);
    bar(pen, STEEL, [on(inner * 0.2065, -0.0712, 0), on(-inner * 0.197, -0.0712, 0)], 0.0033, { n: 8, ends: true });
    // The hook at its inner end, and the foot on which it swings to the side window
    const hook = on(inner * 0.1995, -0.0712, 0), foot = on(-inner * 0.1965, -0.0712, 0), up = [0.2905, ceiling(0.262, 0.424) + 0.003, s * 0.4245];
    turned(pen, SOOT, on(inner * 0.1935, -0.0712, 0), sub(on(inner, 0), on(0, 0)), [[0, 0], [0, 0.0068], [0.001, 0.0076], [0.011, 0.0076], [0.012, 0.0068], [0.012, 0]], 14, 0);
    bar(pen, SOOT, [add(hook, [-0.003, 0.002, 0]), add(hook, [-0.012, 0.017, 0]), add(hook, [-0.026, 0.037, 0])], (i) => 0.0052 + i * 0.0008, { n: 8 });
    bar(pen, SOOT, spline([foot, add(foot, [-0.002, 0.006, s * 0.007]), mix3(foot, up, 0.55), up], 2), 0.0052, { n: 8, ends: true });
    turned(pen, SOOT, up, [-0.24, -0.93, -0.28 * s], [[-0.004, 0.0135], [0.0035, 0.0135], [0.006, 0.011], [0.0068, 0.0065], [0.007, 0]], 16, 0);
    pen.dim = dim;
  }
}

// The lamp: a black foot, a cloudy cover with a frame around it, and a switch that slides
function lamp(pen) {
  const { dim } = pen, x = -0.15, at = plane([x, ceiling(x, 0) + 0.0012, 0], RIGHT, [-1, 0, 0]);
  pen.dim = around(at(0, 0, 0.02), 0.01);
  pebble(pen, SOOT, at, panel(-0.061, 0.061, -0.035, 0.035, 0.011, { n: 4 }), [[0, -0.003], [0, 0.0055], ...edge(0.0045, 0.0118, 3)]);
  pebble(pen, MILK, at, panel(-0.036, 0.052, -0.026, 0.026, 0.0075, { n: 4 }), [[0, 0.0105], [0, 0.0145], ...edge(0.0065, 0.0208, 3)]);
  pebble(pen, GRIP, at, panel(-0.051, -0.044, -0.009, 0.009, 0.0022, { n: 2 }), [[0, 0.0105], [0, 0.0145], [0.0012, 0.0158]]);
  pen.dim = dim;
}

// A grip: a flat handle of hard plastic, bent at both ends, on two feet. x: its middle, s: on which side.
function grip(pen, x, s) {
  const { dim } = pen, z = 0.4, high = (dx) => ceiling(x + dx, z), lie = unit([0, 0.96, 0.28 * s]), hang = unit([0, -0.88, -0.47 * s]), at = (dx, far) => add([x + dx, high(dx), s * z], hang, far);
  pen.dim = around(at(0, 0.03), 0.02);
  const line = spline([[-0.0905, 0.002], [-0.0865, 0.0115], [-0.0725, 0.0225], [-0.048, 0.0285], [0, 0.0305], [0.048, 0.0285], [0.0725, 0.0225], [0.0865, 0.0115], [0.0905, 0.002]].map((p) => at(...p)), 2);
  bar(pen, GRIP, line, (i) => 0.0088 + 0.0016 * (Math.abs(i / 8 - 1) ** 3), { n: 10, flat: 0.55, up: unit(cross(cross([1, 0, 0], hang), [1, 0, 0])) });
  for (const e of [-1, 1]) {
    const on = plane(add([x + e * 0.096, high(e * 0.096), s * z], lie, 0.001), [-s, 0, 0], cross(lie, [s, 0, 0]));
    pebble(pen, GRIP, on, panel(-0.02, 0.02, -0.0125, 0.0125, 0.0095, { n: 4 }), [[0, -0.003], [0, 0.0025], [0.0015, 0.0052], [0.0048, 0.0064]]);
  }
  pen.dim = dim;
}
