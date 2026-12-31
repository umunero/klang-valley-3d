// What goes around the openings of the four doors of the first Proton Saga: a round tube of rubber with a thin lip behind it, and beside that the padded edge of the trim, brown below the windows and black beside them.
// Beside the windows a second, flat rubber lies at the edge of the paint, and between both runs a painted channel with a seam.
// It follows photos of a restored one from 1990, see docs/handover/saga.md. The middle line of the tube was measured in three of them. Without a photo: along the roof, and in front of the rear door. There it is made like the rest.
// Only sagaframe.js loads this. Places are those of the car: x forward, y up, z to the right. All is drawn for the right side, and mirrored for the left one.

import { add, dot, mix, mix3, soft, sub, unit } from './carshapes.js';
import { hardOf, hideOf } from './cabinpaint.js';
import { SHEET } from './sagaboot.js';
import { APART, SEAL, away, taken } from './sagaedge.js';
import { light } from './sagalight.js';
import { Twin, loft, thin } from './shaping.js';

const TUBE = { ...SEAL, satin: 4 }, BROWN = { ...hardOf(0x46413d), satin: 3 }, PADDED = hideOf(0x1b1c1e), WORN = { ...BROWN, satin: 6 };

// The middle line of the tube once around each opening, x and y, from above behind (front door) and from above in front (rear door) down
const LOOPS = [
  [
    [-0.1858, 1.1569], [-0.1812, 1.125], [-0.1702, 1.08], [-0.1604, 1.04], [-0.1543, 1], [-0.1502, 0.96], [-0.1462, 0.92], [-0.1407, 0.88], [-0.1332, 0.84], [-0.1241, 0.8], [-0.115, 0.76], [-0.1068, 0.72], [-0.0999, 0.68], [-0.0944, 0.64], [-0.09, 0.6], [-0.0857, 0.56], [-0.0808, 0.52], [-0.0759, 0.482], [-0.071, 0.4479], [-0.0652, 0.419], [-0.0606, 0.4001], [-0.0562, 0.3859], [-0.0521, 0.375], [-0.0478, 0.366],
    [-0.0428, 0.3576], [-0.0379, 0.3509], [-0.0324, 0.3449], [-0.0261, 0.3396], [-0.0192, 0.3349], [-0.0105, 0.3302], [-0.0012, 0.3264], [0.0099, 0.3228], [0.0228, 0.3198], [0.0372, 0.3174], [0.053, 0.3157], [0.0717, 0.3149], [0.096, 0.315], [0.1633, 0.3166], [0.2264, 0.3171], [0.301, 0.3164], [0.3857, 0.3148], [0.4704, 0.3129], [0.5549, 0.3111], [0.6395, 0.3093], [0.6985, 0.308], [0.7143, 0.3085],
    [0.7256, 0.3096], [0.7354, 0.3114], [0.7451, 0.3141], [0.7546, 0.3178], [0.7624, 0.3217], [0.7699, 0.3264], [0.7768, 0.3317], [0.7831, 0.3377], [0.7886, 0.3442], [0.7924, 0.3501], [0.7963, 0.3577], [0.7993, 0.3656], [0.8019, 0.3753], [0.8036, 0.3852], [0.8046, 0.3967], [0.8047, 0.4096], [0.8038, 0.4239], [0.8017, 0.441], [0.797, 0.468], [0.7917, 0.4978], [0.788, 0.5248], [0.7845, 0.559],
    [0.7776, 0.6404], [0.7741, 0.6718], [0.7697, 0.7017], [0.7577, 0.7725], [0.7499, 0.8275], [0.7464, 0.8459], [0.7426, 0.8615], [0.7379, 0.8768], [0.7327, 0.8903], [0.7272, 0.9021], [0.721, 0.9133], [0.7139, 0.9239], [0.7061, 0.934], [0.6966, 0.9446], [0.6845, 0.9567], [0.6694, 0.9701], [0.6447, 0.9902], [0.5915, 1.0319], [0.5527, 1.0613], [0.5109, 1.0914], [0.4555, 1.1299], [0.3855, 1.1776],
    [0.3155, 1.2255], [0.2855, 1.245], [0.2598, 1.2606], [0.2385, 1.2725], [0.2219, 1.2809], [0.2076, 1.2871], [0.1942, 1.2919], [0.1819, 1.2953], [0.1679, 1.2982], [0.1522, 1.3005], [0.1319, 1.3023], [0.0985, 1.304], [0.0142, 1.3071], [-0.0312, 1.3095], [-0.0959, 1.3144], [-0.1162, 1.3151], [-0.1338, 1.3149], [-0.1499, 1.3137], [-0.1646, 1.3116], [-0.1747, 1.3093], [-0.1814, 1.3071], [-0.1875, 1.3043],
    [-0.1917, 1.3015], [-0.1953, 1.2982], [-0.1974, 1.2953], [-0.1995, 1.2909], [-0.2009, 1.2859], [-0.2018, 1.2792], [-0.2019, 1.2705], [-0.2007, 1.2526], [-0.1981, 1.2292], [-0.194, 1.202], [-0.1866, 1.1625],
  ],
  [
    [-0.2685, 1.2704], [-0.2604, 1.2215], [-0.2533, 1.1729], [-0.2473, 1.1245], [-0.2424, 1.076], [-0.2385, 1.0275], [-0.2357, 0.98], [-0.2344, 0.9439], [-0.2343, 0.9129], [-0.2351, 0.8859], [-0.237, 0.8565], [-0.2409, 0.8079], [-0.2419, 0.7835], [-0.242, 0.7603], [-0.2408, 0.7319], [-0.2381, 0.6932], [-0.2316, 0.6125], [-0.2277, 0.5527], [-0.2251, 0.4974], [-0.2238, 0.4517], [-0.2239, 0.432], [-0.2249, 0.4164],
    [-0.2265, 0.4037], [-0.2288, 0.3924], [-0.2319, 0.3815], [-0.2356, 0.372], [-0.2401, 0.3629], [-0.2449, 0.3552], [-0.2504, 0.3479], [-0.2558, 0.3422], [-0.2616, 0.3373], [-0.2669, 0.3338], [-0.2725, 0.3311], [-0.2796, 0.3288], [-0.2883, 0.3271], [-0.2999, 0.3259], [-0.3341, 0.3247], [-0.3772, 0.3242], [-0.4297, 0.3248], [-0.4828, 0.3265], [-0.5379, 0.3292], [-0.583, 0.3323], [-0.6017, 0.3344], [-0.6159, 0.3369],
    [-0.6271, 0.3398], [-0.6366, 0.3431], [-0.6456, 0.3472], [-0.653, 0.3516], [-0.6599, 0.3568], [-0.6662, 0.3627], [-0.6728, 0.3703], [-0.6795, 0.3796], [-0.6856, 0.3896], [-0.6921, 0.4023], [-0.6987, 0.4177], [-0.7062, 0.4382], [-0.7191, 0.4757], [-0.727, 0.496], [-0.7359, 0.516], [-0.7457, 0.5357], [-0.7564, 0.5549], [-0.7679, 0.5736], [-0.7803, 0.5917], [-0.7934, 0.6093], [-0.8066, 0.6251], [-0.8204, 0.6404],
    [-0.835, 0.6549], [-0.8502, 0.6687], [-0.865, 0.6809], [-0.8804, 0.6924], [-0.8963, 0.7031], [-0.9129, 0.713], [-0.93, 0.722], [-0.9497, 0.7317], [-0.9574, 0.7362], [-0.9646, 0.7414], [-0.9712, 0.7473], [-0.9773, 0.7539], [-0.9835, 0.7621], [-0.9914, 0.7743], [-1.0079, 0.8025], [-1.0197, 0.8203], [-1.0338, 0.8411], [-1.0417, 0.8543], [-1.049, 0.8684], [-1.0549, 0.8818], [-1.0594, 0.8943], [-1.0631, 0.907],
    [-1.0655, 0.9185], [-1.0669, 0.9299], [-1.0674, 0.94], [-1.0669, 0.9499], [-1.0655, 0.9597], [-1.0634, 0.968], [-1.0601, 0.9773], [-1.0554, 0.9874], [-1.0498, 0.9973], [-1.0418, 1.009], [-1.0313, 1.0225], [-1.0156, 1.0406], [-0.9735, 1.0867], [-0.9162, 1.1478], [-0.8579, 1.2095], [-0.8287, 1.2393], [-0.8054, 1.2618], [-0.7844, 1.2808], [-0.7725, 1.2905], [-0.7633, 1.297], [-0.7546, 1.3021], [-0.7467, 1.3057],
    [-0.7383, 1.3086], [-0.7283, 1.311], [-0.7154, 1.3131], [-0.6944, 1.3152], [-0.6695, 1.3165], [-0.637, 1.3171], [-0.5525, 1.3171], [-0.4686, 1.3177], [-0.3914, 1.3178], [-0.3333, 1.3169], [-0.3159, 1.3163], [-0.3067, 1.3152], [-0.2992, 1.3136], [-0.2933, 1.3115], [-0.2878, 1.3087], [-0.2829, 1.3051], [-0.2795, 1.3017], [-0.2768, 1.2979], [-0.2741, 1.2926], [-0.2717, 1.2856], [-0.2694, 1.2755],
  ],
];
// How far from the middle of the car it lies on both sides of the pillar between the doors, by its height: that pillar bows out in one even curve. Measured in two photos at once
const POST = [[1.125, 0.6125], [1.08, 0.6355], [1.04, 0.6545], [1, 0.6692], [0.96, 0.6794], [0.92, 0.6856], [0.88, 0.6894], [0.84, 0.6922], [0.8, 0.6942], [0.76, 0.6955], [0.72, 0.6959], [0.68, 0.6956], [0.64, 0.6947], [0.6, 0.6935], [0.56, 0.6921], [0.52, 0.6906], [0.48, 0.6889], [0.44, 0.687]];
const postAt = (y) => { const k = Math.max(1, POST.findIndex((p) => p[0] <= y)), [a, b] = [POST[k - 1], POST[k]]; return mix(a[1], b[1], (a[0] - y) / (a[0] - b[0])); };
const R = 0.0094, SILL = [0.0085, 0.002], BESIDE = 0.022, STEEP = 0.487; // how thick the tube is. How much further out than the inner side of the door its middle lies, on the sill of both openings. How deep below the paint beside the windows, and how much that leans in

// The place of that line that is nearest to another one: between which two it lies, and where between them
function nearest(line, p) {
  let near = { far: Infinity };
  for (let k = 1; k < line.length; k++) { const [a, b] = [line[k - 1].o, line[k].o], d = [b[0] - a[0], b[1] - a[1]], s = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]))), o = mix3(a, b, s), far = away(o, p); if (far < near.far) near = { far, k, s, o }; }
  return near;
}
// Where the way from a place p of the edge over another one crosses that line, and how far out it lies there. If it does not cross it: the nearest place of it
export function met(line, p, over) {
  const u = [over[0] - p[0], over[1] - p[1]]; let best = null;
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1].o, line[k].o], d = [b[0] - a[0], b[1] - a[1]], turn = u[0] * d[1] - u[1] * d[0], [x, y] = [a[0] - p[0], a[1] - p[1]], t = (x * d[1] - y * d[0]) / turn, s = (x * u[1] - y * u[0]) / turn;
    if (t > 0 && t < 1.5 && s >= 0 && s <= 1 && (!best || t < best.t)) best = { t, o: mix3(a, b, s) };
  }
  return best?.o ?? nearest(line, p).o;
}

// Where the line of an opening runs beside the pillar between the doors: its place at a height. In the corner under the roof it goes on as it came
export function upright(line, i) {
  const side = line.filter(({ o: [x, y] }) => (i ? x > -0.3 : x < 0.1) && y > 0.42 && y < 1.24).map((r) => r.o).sort((a, b) => a[1] - b[1]);
  return (y) => { const k = Math.min(side.length - 1, Math.max(1, side.findIndex((p) => p[1] >= y) >>> 0)), [a, b] = [side[k - 1], side[k]], t = (y - a[1]) / (b[1] - a[1]); return [mix(a[0], b[0], t), y, mix(a[2], b[2], t)]; };
}

// That line with its depth: at each place where it is, which way is into the opening, which way is out of the car. up: 0 below the windows, 1 beside them. slim: 1 beside the pillar between the doors, where the padded edge is less deep
export function loopOf(i, ring, belt, wall) {
  const line = LOOPS[i], n = line.length, sense = Math.sign(line.reduce((s, [x, y], k) => { const [a, b] = line[(k + 1) % n]; return s + x * b - a * y; }, 0)), high = ring.map((p, k) => [p, ring[(k + 1) % ring.length]]).filter(([a, b]) => !taken(i, a, belt) && !taken(i, b, belt) && away(a, b) < 0.55);
  const paint = ([x, y]) => high.reduce((best, [a, b]) => { const l = away(a, b) || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (l * l))), o = mix3(a, b, t), d = away(o, [x, y]); return d < best[0] ? [d, o[2] + STEEP * (o[1] - y)] : best; }, [Infinity, 0])[1];
  // It starts on the sill, where it is straight: there its end meets its beginning
  const from = line.findIndex(([x, y]) => y < 0.34 && (i ? x < -0.45 : x > 0.35));
  return Array.from({ length: n + 1 }, (_, k) => {
    const [x, y] = line[(from + k) % n], [a, b] = [line[(from + k + n - 1) % n], line[(from + k + 1) % n]], l = away(a, b), h = y - belt(x), up = (i ? x > -0.3 : x < 0.2) ? soft(0.03, 0.09, h) : soft(-0.02, 0.06, h);
    const post = (i ? x > -0.3 : x < 0.2) ? soft(0.44, 0.52, y) * soft(1.125, 1.08, y) : 0, lean = post && (postAt(Math.max(0.45, y - 0.01)) - postAt(Math.min(1.12, y + 0.01))) / 0.02;
    const out = unit([0, mix(0.5 * up, lean, post), 1]), far = [(-(b[1] - a[1]) / l) * sense, ((b[0] - a[0]) / l) * sense, 0], deep = mix(wall(x) + mix(SILL[i], 0.004, soft(0.335, 0.4, y)), up ? paint([x, y]) - BESIDE : 0, up);
    return { o: [x, y, post ? mix(deep, postAt(y), post) : deep], n: unit(sub(far, out.map((v) => v * dot(far, out)))), out, up, slim: (i ? x > -0.45 : x < 0.1) ? soft(0.42, 0.5, y) * (y > 1.2 ? (i ? soft(-0.4, -0.285, x) : soft(-0.04, -0.155, x)) : 1) : 0, wide: (wideOf(i, x, y, h) - 0.0134) / (0.0248 - 0.0134) };
  });
}

// Seen along it: so far into the opening from the middle of the tube, so far out of the car. The first six places are the lip, then comes the padded edge. Behind it the trim goes on: beside the pillars back to their lining, on the sill as the plate on which one steps. Beside the pillars it lies next to the tube, on the sill behind it
const UPRIGHT = [[0.006, -0.006], [0.0085, -0.0062], [0.0097, 0.0012], [0.011, 0.003], [0.0124, 0.0022], [0.0134, -0.0013], [0.0134, -0.0013], [0.015, 0.001], [0.0174, 0.0026], [0.0204, 0.0022], [0.023, -0.0006], [0.0245, -0.0056], [0.0248, -0.0112], [0.0236, -0.015], [0.0192, -0.0178], [0.0105, -0.019], [-0.002, -0.0195], [-0.018, -0.0193], [-0.034, -0.0185]];
const LYING = [[0, -0.0075], [0.002, -0.0092], [0.0076, -0.0098], [0.0085, -0.0108], [0.0078, -0.0118], [0.0039, -0.0124], [0.0039, -0.0124], [0.0066, -0.0142], [0.0084, -0.0172], [0.0088, -0.021], [0.0078, -0.0252], [0.0052, -0.029], [0.0026, -0.0316], [0.0012, -0.0336], [0.001, -0.0526], [0.0044, -0.0552], [0.0036, -0.064], [-0.0014, -0.0686], [-0.017, -0.0712]]; // behind the edge a flat field, and a step up at its inner side
const ROUND = Array.from({ length: 9 }, (_, k) => { const a = -0.55 + (k / 8) * 4.4; return [Math.cos(a) * R, Math.sin(a) * R]; }); // its back is never seen
export const LIPS = 6;
const EDGE = 0.0134; // there the lip ends and the padded edge begins
// How far into the opening it goes, beside the tube: measured below and above the belt, at the pillar in front and at the one between the doors
const wideOf = (i, x, y, h) => (y > 1.25 ? 0.021 : (i ? x > -0.4 : x < 0.35) ? mix(0.0185, 0.0205, soft(-0.03, 0.05, h)) : i ? 0.0248 : mix(0.0188, 0.027, soft(-0.03, 0.05, h)));
const at = ({ o, n, out }, u, v) => add(add(o, n, u), out, v);
// The section behind the tube at a place of that line
export const beside = (row) => { const flat = soft(0.55, 0.95, row.n[1]) * (1 - row.up); return UPRIGHT.map(([u, v], k) => at(row, mix(u > EDGE ? EDGE + (u - EDGE) * row.wide : u, LYING[k][0], flat), mix(v * (k > 7 && v < 0 ? 1 - 0.2 * row.slim : 1), LYING[k][1], flat) - Math.min(0.012, Math.max(0, k - 12) * 0.003) * row.up * (1 - row.slim))); };

// How high its brown part ends: behind, and in front
const JOINTS = [[0.8895, 0.837], [0.9185, 0.89]], MIDDLE = [0.3, -0.6];
// Where two pieces of it meet beside the sill
const SPLITS = [[[-0.034, 0.346], [0.757, 0.342]], [[-0.64, 0.374], [-0.238, 0.368]]];
export function seals(twin, out, i, line) {
  const { dim } = out, all = line.map(beside), padded = all.map((r) => r.slice(LIPS)), over = ({ o: [x, y] }) => y - JOINTS[i][x < MIDDLE[i] ? 0 : 1];
  out.dim = () => 0.3;
  loft(twin, TUBE, thin(line.map((r) => ROUND.map(([u, v]) => at(r, u, v))), 0.00015, 0.09), { closed: false, out: [0, 0.2, 1] });
  out.dim = () => 0.5;
  loft(twin, TUBE, thin(all.map((r) => r.slice(0, LIPS)), 0.0002, 0.09), { closed: false, out: [0, 0.3, 1] });
  // It starts and ends on the sill, brown. Between two places it goes over to black, and back again
  out.dim = (p, way) => 1 - (1 - light(p, way)) * (1 - 0.6 * soft(0.3, 0.9, way[1]) * soft(0.4, 0.34, p[1])); // on the sill it lies in the shade of the seat and the open door
  const parts = [[padded[0]]];
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [over(line[k - 1]), over(line[k])];
    if (a > 0 !== b > 0) { const mid = padded[k].map((p, q) => mix3(padded[k - 1][q], p, a / (a - b))); parts.at(-1).push(mid); parts.push([mid]); }
    parts.at(-1).push(padded[k]);
  }
  // Between both joints on the sill it is rubbed dull
  const [[from], [to]] = SPLITS[i];
  parts.forEach((rows, k) => {
    const list = thin(rows, 0.0002, 0.09), sill = (r) => list[r][0][1] < 0.4 && list[r][0][0] > from && list[r][0][0] < to;
    loft(twin, BROWN, list, { closed: false, out: (r, q) => (q < 7 ? [0, 0.3, 1] : [0, 0, 0]), of: (r) => (k % 2 ? PADDED : sill(r) || sill(r + 1) ? WORN : BROWN) });
  });
  out.dim = () => 0.9;
  for (const spot of SPLITS[i]) {
    const { k, s } = nearest(line, spot), mid = padded[k].map((p, q) => mix3(padded[k - 1][q], p, s)), way = unit(sub(line[k].o, line[k - 1].o)), row = line[k];
    loft(twin, SEAL, [-0.0007, 0.0007].map((far) => mid.slice(0, 12).map((p) => add(add(p, way, far), unit(add(row.n, row.out)), 0.0004))), { closed: false, out: [0, 0.2, 1] });
  }
  out.dim = dim;
}

// ---------- beside the windows ----------

const FLAT = [[0.0022, 0.0085], [0.0026, 0.0058], [0.0045, 0.0042], [0.0078, 0.0045], [0.0112, 0.0062], [0.0136, 0.009], [0.0147, 0.0125], [0.0149, 0.0165]]; // the second rubber: so far into the opening from the edge of the paint, so far below the paint
const CHANNEL = [[0, 0], [0.0007, 0.003], [0.0012, 0.008], [0.002, 0.014], [0.012, 0.015], [0.0146, 0.015], [0.0165, 0.0158], [0.0205, 0.0163], [0.0238, 0.0165], [0.0249, 0.0156], [0.0262, 0.0166]]; // the painted sheet below it, with a seam. From there it goes on to the tube
const SHADE = [0.4, 0.5, 0.7, 0.9, 0.95, 0.75, 0.4, 0.22, 0.24, 0.12, 0.24, 0.2, 0.3, 0.7];
// high: the places of the edge there, one after the other. before, after: the row of the frame below the windows that it begins or ends with
export function channel(twin, out, line, high, { before = null, after = null }) {
  const { dim } = out, chain = [...(before ? [before[0]] : []), ...high, ...(after ? [after[0]] : [])], shift = before ? 1 : 0;
  const inward = (a, b) => { const l = away(a, b), v = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; return (0.3 - (a[0] < -0.24 ? 0.85 : 0) - a[0]) * v[0] + (0.8 - a[1]) * v[1] < 0 ? v.map((w) => -w) : v; };
  const rows = high.map((p, k) => {
    // The way in is square to the edge, in a corner half way between both. Places that lie on each other count as one
    let [e, f] = [k + shift - 1, k + shift + 1];
    while (e >= 0 && away(chain[e], p) < 0.006) e--;
    while (f < chain.length && away(chain[f], p) < 0.006) f++;
    const [a, b] = [chain[e] ? inward(chain[e], p) : null, chain[f] ? inward(p, chain[f]) : null], [m, n] = [a ?? b, b ?? a], c = 1 + m[0] * n[0] + m[1] * n[1], to = [(m[0] + n[0]) / c, (m[1] + n[1]) / c];
    const on = ([d, h]) => [p[0] + to[0] * d, p[1] + to[1] * d, p[2] - STEEP * to[1] * d - h], end = met(line, p, [p[0] + to[0] * 0.05, p[1] + to[1] * 0.05]);
    return { p, sheet: [...CHANNEL.map(on), ...[0.45, 0.8].map((t) => { const q = mix3(on(CHANNEL.at(-1)), end, t); return [q[0], q[1], q[2] - 0.001]; }), end], rubber: FLAT.map(on) };
  });
  // Where several rows begin at one corner their sheet is one: the deepest
  const deep = rows.map(({ p, sheet }) => sheet.map((o, k) => (k < 3 || k === sheet.length - 1 ? o[2] : Math.min(...rows.filter((r) => away(r.p, p) < 0.006).map((r) => r.sheet[k][2])))));
  rows.forEach(({ sheet }, r) => sheet.forEach((o, k) => { o[2] = deep[r][k]; }));
  const dark = new Map(rows.flatMap(({ sheet }) => sheet.map((o, k) => [o, SHADE[k]])));
  out.dim = (o) => dark.get(o) ?? 0.3;
  loft(twin, SHEET, [...(before ? [before] : []), ...rows.map((r) => r.sheet), ...(after ? [after] : [])], { closed: false, out: [0, 0.4, 1], across: () => APART });
  // Both ends of the rubber run out into a point
  const point = (a, b) => { const [p, q] = [a, b].map((r) => mix3(r[1], r[6], 0.5)), l = Math.hypot(...sub(p, q)); return a.map(() => add(p, sub(p, q), Math.min(1, 0.01 / l))); }, flat = rows.map((r) => r.rubber);
  out.dim = () => 0.35;
  loft(twin, TUBE, [point(flat[0], flat[1]), ...flat, point(flat.at(-1), flat.at(-2))], { closed: false, out: [0, 0.4, 1] });
  out.dim = dim;
}
