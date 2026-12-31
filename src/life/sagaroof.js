// The roof of the first Proton Saga from inside, for the car whose parts move: its lining, the covers of the pillars beside the windscreen and the rear window, the sun visors, the lamp and the grips over the doors. Only sagacabin.js loads this.
//
// It follows photos of a restored one from 1990: a black lining of thin cloth, drawn tight, and smooth black covers that reach over the frames of the doors up to their windows. A curved seam runs down the cover behind the rear door.
// How the lining is fixed under the roof is not known, so it has no seams across. Places are those of the car, for its right side; the left one is the mirror image.

import { add, cross, mix, mix3, sub, unit } from './carshapes.js';
import { feltOf, hardOf, liningOf } from './cabinpaint.js';
import { around } from './sagalight.js';
import { RIGHT, Twin, bar, edge, loft, panel, pebble, plane, spline, turned } from './shaping.js';

const CLOTH = liningOf(0x3c3c3e), DULL = liningOf(0x363638), COVER = liningOf(0x262627), PADDED = liningOf(0x303032), TOP = feltOf(0x101011), FRAME = liningOf(0x29292a), ROD = hardOf(0x4a4a4c); // the lining, the pillars behind and in front, the sun visors and their upper side, the frames of the doors. All black: so light because little light gets there, measured beside the photo
const SOOT = hardOf(0x262628), GRIP = liningOf(0x1c1c1e), MILK = hardOf(0xb4b2a8);

// What the shape of the car would draw on the inside between its windows. m: the middle of a piece of it. null: here one of the sheets below lies instead of it.
export const border = (m, bone, BONE) => (bone < BONE.door || bone >= BONE.door + 4 ? null : bone < BONE.door + 2 && m[0] > 0.1 && (m[0] > 0.76 || m[1] > 0.862) ? SOOT : FRAME);

// Places along a way of places, told by a number in front of each
const along = (list, u) => { let i = 1; while (i < list.length - 1 && list[i][0] < u) i++; const [a, b] = [list[i - 1], list[i]], t = (u - a[0]) / (b[0] - a[0]); return a.slice(1).map((v, k) => v + (b[k + 1] - v) * t); };

// ---------- the lining ----------

// Lines across the car from the windscreen to the rear window: x and y in the middle, and the end at the right side. That is at the rubber over the doors, a little further out above the pillar between them, and in front and behind under the cover of the pillar.
const SHEET = [
  [0.3313, 1.2997, 0.2755, 1.2874, 0.468], [0.3345, 1.2947, 0.2787, 1.2824, 0.468], [0.3315, 1.2921, 0.2757, 1.2798, 0.468], [0.3263, 1.2934, 0.2705, 1.2795, 0.4682], [0.3175, 1.2992, 0.264, 1.2795, 0.4682], [0.3025, 1.3082, 0.2555, 1.2805, 0.468],
  [0.27, 1.3163, 0.225, 1.2939, 0.449], [0.222, 1.3285, 0.1902, 1.3082, 0.4312], [0.16, 1.3337, 0.14, 1.3121, 0.4298], [0.09, 1.3392, 0.08, 1.3168, 0.4281], [0.01, 1.3452, 0.01, 1.3222, 0.4262], [-0.11, 1.3476, -0.11, 1.3222, 0.4385],
  [-0.18, 1.3488, -0.18, 1.3236, 0.4405], [-0.27, 1.3495, -0.27, 1.3247, 0.4405], [-0.34, 1.3495, -0.34, 1.3252, 0.4385], [-0.45, 1.3495, -0.45, 1.3284, 0.4262], [-0.51, 1.3495, -0.51, 1.3282, 0.4262], [-0.64, 1.3471, -0.64, 1.3263, 0.4262], [-0.735, 1.3447, -0.735, 1.3248, 0.4262], [-0.795, 1.342, -0.7625, 1.3211, 0.4466],
  [-0.845, 1.3385, -0.7944, 1.3003, 0.4613], [-0.885, 1.334, -0.825, 1.2815, 0.4765], [-0.918, 1.3268, -0.862, 1.283, 0.4745], [-0.945, 1.3178, -0.895, 1.2852, 0.4725], [-0.966, 1.31, -0.92, 1.2872, 0.4705],
  [-0.9817, 1.3058, -0.937, 1.2888, 0.4685], [-0.9897, 1.3056, -0.9455, 1.29, 0.467], [-0.9944, 1.309, -0.95, 1.2925, 0.4655], [-0.992, 1.3133, -0.9475, 1.297, 0.4655],
], ACROSS = [0, 0.13, 0.26, 0.39, 0.51, 0.62, 0.71, 0.78, 0.84, 0.89, 0.935, 0.97, 1];
// The upper edges of both windows, which are not quite so round: [z, x, y]. how: how closely the first and the last lines follow them
const FRONT = [[0, 0.3393, 1.2939], [0.2151, 0.3341, 1.2929], [0.4311, 0.2977, 1.2864], [0.4749, 0.2808, 1.2807]], BACK = [[0, -0.9992, 1.3088], [0.2011, -0.9956, 1.308], [0.403, -0.9705, 1.3021], [0.4581, -0.9543, 1.296], [0.4676, -0.9559, 1.2923]];
const how = (i) => Math.max(0, Math.min(1, 1.35 - Math.min(i, SHEET.length - 1 - i) * 0.21));
// From the middle to an end: flat, and then down to it in a bow
const bow = ([x, y], [ex, ey], ez, s) => { const falls = 0.1 * ez ** 3; return [mix(x, ex, s ** 3.2), y - falls * s ** 3 - (y - falls - ey) * Math.max(0, (s - 0.76) / 0.24) ** 2]; };
const lines = SHEET.map(([x, y, ex, ey, ez], i) => [...ACROSS.slice(1).reverse().map((t) => -t), ...ACROSS].map((t) => {
  const s = Math.abs(t), at = (z) => along(i < SHEET.length / 2 ? FRONT : BACK, z), real = at(s * ez), round = bow(at(0), at(ez), ez, s), here = bow([x, y], [ex, ey], ez, s);
  return [...here.map((v, k) => v + (real[k] - round[k]) * how(i)), t * ez];
}));
// How high the lining is over a place, for what hangs on it
export function ceiling(x, z) {
  const at = (line) => { const s = Math.abs(z); let i = ACROSS.length; while (i < line.length - 1 && line[i][2] < s) i++; const [a, b] = [line[i - 1], line[i]]; return mix3(a, b, (s - a[2]) / (b[2] - a[2])); };
  for (let i = 6; i < lines.length - 4; i++) { const [a, b] = [at(lines[i - 1]), at(lines[i])]; if (b[0] <= x) return mix(a[1], b[1], Math.max(0, (a[0] - x) / (a[0] - b[0]))); }
  return lines.at(-5)[ACROSS.length - 1][1];
}

// ---------- the pillars ----------

// A cover from the seal around the opening of a door to the glass in front or behind. rows: [its edge at that opening, where it crosses the seal, its edge at the glass, [how much further out it lies at the rubber and at the glass]: there it goes under the lining, ...] from above to below.
// form(so long to the rubber, so long from there, row): its line from edge to edge: 0 before and 1 behind the rubber, how far along, how far out
function cover(twin, mat, rows, form, dark = null) {
  const mid = rows.map(([, b, c]) => mix3(b, c, 0.5)), hollow = new Set(), rings = rows.map((row, i) => {
    const down = sub(mid[Math.min(i ? i + 1 : 2, mid.length - 1)], mid[Math.max(i - 1, i ? 0 : 1)]), legs = [0, 1].map((k) => { const w = unit(sub(row[k + 1], row[k])), c = unit(cross(w, down)); return [row[k], w, c[2] < 0 ? c.map((v) => -v) : c]; });
    return form(...[0, 1].map((k) => Math.hypot(...sub(row[k + 1], row[k]))), row).map(([k, far, h], q) => { const [from, w, n] = legs[k], [near, end] = row[3], under = k ? mix(near, end, far / Math.hypot(...sub(row[2], row[1]))) : near, p = add(add(from, w, far), n, near ? under + (h > 0 ? h * 0.3 : h) : h); if (q === dark) hollow.add(p); return p; });
  });
  const { dim } = twin.out;
  if (dark !== null) twin.out.dim = (p, way) => 1 - (1 - dim(p, way)) * (hollow.has(p) ? 0.3 : 1);
  loft(twin, mat, rings, { closed: false, out: [0, 0, -1] });
  twin.out.dim = dim;
}
const EDGE = [[0, 0.0012, 0.0115], [0, -0.0008, 0.0062], [0, 0.0002, 0.002], [0, 0.003, 0.0002], [0, 0.0085, -0.0006]]; // round, and back towards the door

// Behind the rear door: [at the seal of its opening, under that, at the rear window, where the seam is between the last two, 1 is at the seal]. Where the seal runs: wayOf() in sagaframe.js
const REAR = [
  [[-0.8008, 1.274, 0.4731], [-0.8091, 1.2789, 0.465], [-0.952, 1.294, 0.4615], 0.8], [[-0.8049, 1.2702, 0.4754], [-0.8132, 1.2751, 0.4673], [-0.964, 1.2866, 0.4707], 0.76], [[-0.8322, 1.2448, 0.4907], [-0.8405, 1.2497, 0.4826], [-0.9987, 1.262, 0.4842], 0.6], [[-0.8594, 1.2196, 0.5062], [-0.8677, 1.2245, 0.4982], [-1.0373, 1.235, 0.4976], 0.51],
  [[-0.9111, 1.1716, 0.5374], [-0.9194, 1.1765, 0.5294], [-1.1088, 1.185, 0.5218], 0.5], [[-0.966, 1.1206, 0.5689], [-0.9743, 1.1255, 0.5608], [-1.1803, 1.135, 0.5448], 0.54], [[-1.0209, 1.0696, 0.5965], [-1.0292, 1.0745, 0.5885], [-1.2519, 1.085, 0.5666], 0.585], [[-1.0552, 1.0377, 0.6125], [-1.0636, 1.0425, 0.6045], [-1.3162, 1.04, 0.586], 0.64],
  [[-1.0697, 0.9866, 0.6404], [-1.0811, 0.9827, 0.6368], [-1.3801, 0.995, 0.6012], 0.69], [[-1.0619, 0.9632, 0.6547], [-1.0726, 0.9576, 0.651], [-1.392, 0.968, 0.612], 0.72], [[-1.0528, 0.941, 0.6574], [-1.0639, 0.9377, 0.6526], [-1.392, 0.948, 0.62], 0.72], [[-1.0454, 0.916, 0.6569], [-1.0562, 0.9121, 0.6519], [-1.392, 0.925, 0.628], 0.72],
];
function rearForm(near, long, [, , , , seam]) {
  // Above, where the seam comes close to the rubber, there is no room to go far out
  const s = long * (1 - seam), a = s - 0.0035, b = s + 0.0035, end = long - 0.032, first = Math.min(0.014, a * 0.4), deep = Math.min(0.0098, a * 0.105), low = -0.0016;
  return [
    ...EDGE.map(([k, far, h]) => [k, Math.min(far, near * 0.3), h]), [0, near * 0.42, -0.0024], [0, near * 0.74, -0.0028], [1, 0, 0.0002], [1, first, low], [1, mix(first, a, 0.25), mix(low, deep, 0.18)], [1, mix(first, a, 0.6), mix(low, deep, 0.6)],
    [1, a, deep], [1, s, deep + 0.002], [1, b, deep], [1, mix(b, end, 0.4), deep * 0.96], [1, Math.max(end, b + 0.004), deep * 0.5], [1, long - 0.0175, -0.0008], [1, long - 0.009, -0.0032], [1, long - 0.0035, -0.0022], [1, long - 0.0008, 0.001], [1, long - 0.001, 0.006],
  ];
}

// Beside the windscreen: the rubber of the door and the glass, by how far down one is
const DOOR = [[-0.026, 0.2506, 1.2693, 0.4494], [0.0815, 0.305, 1.2309, 0.4764], [0.3536, 0.4445, 1.1324, 0.5371], [0.6625, 0.6063, 1.0181, 0.5904], [0.9138, 0.7402, 0.9236, 0.6232], [1.0315, 0.804, 0.8786, 0.6353]], GLASS = [[0, 0.2842, 1.2786, 0.4582], [0.07, 0.3202, 1.2512, 0.4694], [0.2, 0.3887, 1.2041, 0.4923], [1, 0.8083, 0.9087, 0.6303]];
const frontForm = (near, long, [, , , , bulge]) => [
  ...EDGE, [0, near * 0.7, -0.0016], [1, 0.002, -0.0014], [1, long * 0.2, -0.0066 * bulge], [1, long * 0.4, -0.0102 * bulge], [1, long * 0.6, -0.0106 * bulge], [1, long * 0.79, -0.0078 * bulge], [1, long - 0.006, -0.0032], [1, long - 0.0015, -0.0004], [1, long, 0.0022],
];

// ---------- all of it ----------

export function roof({ out, BONE }) {
  const pen = out.part(BONE.body), twin = new Twin(out, BONE.body);
  loft(pen, CLOTH, lines, { closed: false, out: [0, -1, 0] });
  // Both covers begin with a thin edge under which the lining ends
  const [first] = REAR;
  cover(twin, DULL, [[add(first[0], [-0.0085, 0.0032, -0.0034]), ...first.slice(1, 3).map((p) => add(p, [0, 0.0035, 0])), [0.009, 0.009], first[3]], ...REAR.map((r) => [r[0], r[1], r[2], [0, 0], r[3]])], rearForm, 12);
  cover(twin, COVER, [[-0.07, 0.012, 0], [-0.042, 0.005, 0.1], [-0.02, 0.0012, 0.45], [0.015, 0, 0.8], [0.06, 0, 1], ...[0.13, 0.22, 0.33, 0.45, 0.57, 0.69, 0.81, 0.92, 1.03].map((u) => [u, 0, 1])].map(([u, far, bulge]) => [add(along(DOOR, u), [-0.0066, -0.0094, 0.0205]), along(DOOR, u), along(GLASS, Math.max(u, u * 0.1 - 0.036)), [far, 0], bulge]), frontForm);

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
    pebble(pen, PADDED, on, panel(-0.1835, 0.1835, -0.0775, 0.0775, 0.026, { n: 4, across: 5, up: 2 }), [[0.025, -0.0068], [0.0235, -0.0068], [0.0165, -0.0061], [0.0098, -0.0044], [0.0064, -0.0016], [0.0048, -0.001], [0.0004, -0.001], [0.0004, 0.001], [0.0048, 0.001], [0.0064, 0.0016], [0.0098, 0.0044], [0.0165, 0.0061]], { back: true, of: (r) => (r < 7 ? TOP : PADDED) }); // its upper side stands before the glass: on the photos it is as dark as the roof behind it
    pen.dim = around(on(0, -0.07, 0), 0.03);
    bar(pen, ROD, [on(inner * 0.2065, -0.0712, 0), on(-inner * 0.197, -0.0712, 0)], 0.0033, { n: 8, ends: true });
    // The hook at its inner end, and the foot on which it swings to the side window
    const hook = on(inner * 0.1995, -0.0712, 0), foot = on(-inner * 0.1965, -0.0712, 0), up = [0.27, 1.2932, s * 0.4245];
    turned(pen, SOOT, on(inner * 0.1935, -0.0712, 0), sub(on(inner, 0), on(0, 0)), [[0, 0], [0, 0.0068], [0.001, 0.0076], [0.011, 0.0076], [0.012, 0.0068], [0.012, 0]], 14, 0);
    bar(pen, SOOT, [add(hook, [-0.003, 0.002, 0]), add(hook, [-0.012, 0.017, 0]), add(hook, [-0.026, 0.037, 0])], (i) => 0.0052 + i * 0.0008, { n: 8 });
    bar(pen, SOOT, [...[0, 0.25, 0.5, 0.75, 1].map((t) => add(add(foot, [0, 0, s], -0.009 * (1 - t) ** 2), unit(sub(up, foot)), 0.009 * t ** 2)), up], 0.0052, { n: 8, ends: true });
    turned(pen, SOOT, up, [-0.5, -0.85, -0.17 * s], [[-0.004, 0.0135], [0.0035, 0.0135], [0.006, 0.011], [0.0068, 0.0065], [0.007, 0]], 16, 0);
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
