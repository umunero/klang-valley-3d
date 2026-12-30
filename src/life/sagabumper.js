// The front bumper of the Proton Saga of 1990 on the page that shows one car, and the panel of sheet metal below it. Only that page loads this.
// Measured in five photos of one restored car, see docs/handover/saga.md. Places are [x, y, z] in metres from the middle between the axles, forward is +x, up is +y, the right side is +z.

import { DEEP, K, MATT, PAINT, PLATE, SHADED, add, at, cross, dot, mix, mix3, soft, sub, unit } from './carshapes.js';
import { STRIP } from './outsidepaint.js';
import { Pair, Twin, UP, arcs, bar, edge, flat, lit, loft, moulding, panel, pebble, plane, shrink, spline, turned } from './shaping.js';

export const RUBBER = { hex: 0x1b1d20, kind: K.trim };
export const AMBER = { hex: 0xff7a04, kind: K.right, twin: { hex: 0xff7a04, kind: K.left } };

// Where the bumper ends at the wheel, by height
const wheel = (y) => 1.29 + 0.357 * Math.sqrt(1 - ((y - 0.289) / 0.45) ** 2);
// From the middle of the car around the corner to the wheel: [x, z, how much it looks ahead there, how much aside, 0 in front to 1 at the wheel, and where its upper side ends: x, z, height]
const BOW = [
  [2.131, 0, 1, 0, 0, 2.028, 0, 0.543], [2.1265, 0.16, 1, 0, 0, 2.0255, 0.16, 0.543], [2.118, 0.266, 1, 0, 0, 2.0205, 0.266, 0.543], [2.1165, 0.279, 1, 0, 0, 2.0195, 0.279, 0.543], [2.107, 0.345, 1, 0, 0, 2.013, 0.345, 0.543],
  [2.0925, 0.42, 1, 0, 0.05, 2.0045, 0.42, 0.543], [2.0775, 0.5, 1, 0, 0.1, 1.9935, 0.5, 0.543], [2.0575, 0.61, 0.98, 0.18, 0.2, 1.9765, 0.602, 0.543], [2.0495, 0.6385, 0.93, 0.36, 0.25, 1.966, 0.625, 0.5435], [2.033, 0.6715, 0.76, 0.65, 0.3, 1.945, 0.6465, 0.544],
  [1.998, 0.7, 0.5, 0.87, 0.36, 1.9, 0.700, 0.5445], [1.947, 0.7225, 0.3, 0.95, 0.44, 1.855, 0.722, 0.545], [1.87, 0.742, 0.17, 0.985, 0.57, 1.795, 0.7315, 0.5455], [1.73, 0.7635, 0.11, 0.99, 0.8, 1.69, 0.743, 0.5455], [1.6, 0.7785, 0, 1, 1, 1.584, 0.76, 0.545],
];
const LAST = BOW.length - 1, EDGE = BOW.map(([x, z]) => [x, z]).reverse(), FLOOR = 3; // so many places of it lie in the flat recess for the plate
const plateX = (y) => 2.116 - (0.472 - y) * 0.3366; // the plate leans back, and the recess with it
// A place on the bumper: so high, and so far in
const place = (j, y, back) => { const [x, z, ahead, aside] = BOW[j]; return j === LAST ? [wheel(y), y, at(EDGE, wheel(y)) - back] : [x - back * ahead, y, z - back * aside]; };
const between = (a, b) => (j) => mix(a, b, BOW[j][4]);

const FOLD = between(0.4135, 0.406), IN = between(0.0235, 0.0075), ROOT = between(0.0205, 0.005);
const face = (y, back) => (j) => (j < FLOOR ? [plateX(y(j)) - 0.0065, y(j), BOW[j][1]] : place(j, y(j), back(j)));
const fold = face(FOLD, IN), top = face(() => 0.4915, () => 0);
// How far ahead its paint lies between them
const paintAt = (y, z) => {
  const [a, b] = [fold, top].map((level) => { const j = BOW.findIndex((_, i) => i && level(i)[2] >= z), [p, q] = [level(j - 1), level(j)]; return mix3(p, q, (z - p[2]) / (q[2] - p[2])); });
  return mix(a[0], b[0], (y - a[1]) / (b[1] - a[1]));
};
// Above the strip its painted edge bends over and goes back to the grille: in front in a narrow bend that catches the sun, around the corner softer. far: so much of the way back, high: so much of the way up, in front and at the side
const crown = (far, high, far1, high1) => (j) => { const [,,,,, x, z, top] = BOW[j], root = place(j, 0.5285, ROOT(j)), s = soft(6, 9, j), f = mix(far, far1, s); return [mix(root[0], x, f), mix(0.5285, top, mix(high, high1, s)), mix(root[2], z, f)]; };
const CROWN = [crown(0.018, 0.22, 0.12, 0.34), crown(0.07, 0.46, 0.26, 0.6), crown(0.24, 0.7, 0.5, 0.86)];

// The panel below it, level by level: how high in the middle and at the wheel, and at each place of BOW where it lies. It slants back below the bumper, then it hangs down.
const Z = BOW.slice(0, 7).map(([, z]) => z), panels = ([y0, y1], xs, corner, end) => (j) => { const y = mix(y0, y1, BOW[j][4]); return j === LAST ? [wheel(y), y, end] : j < 7 ? [xs[j], y, Z[j]] : [corner[j - 7][0], y, corner[j - 7][1]]; };
const LOWER = [
  panels([0.272, 0.279], [1.934, 1.929, 1.9175, 1.9155, 1.902, 1.885, 1.8675], [[1.836, 0.616], [1.826, 0.634], [1.808, 0.649], [1.785, 0.656], [1.76, 0.66], [1.73, 0.6645], [1.69, 0.67]], 0.676),
  panels([0.3, 0.304], [1.9325, 1.9275, 1.916, 1.914, 1.9005, 1.8835, 1.866], [[1.8355, 0.6172], [1.826, 0.6355], [1.8085, 0.651], [1.7855, 0.6582], [1.7605, 0.6625], [1.7305, 0.667], [1.69, 0.6725]], 0.678),
  panels([0.3125, 0.315], [1.9385, 1.9335, 1.922, 1.92, 1.9065, 1.8905, 1.873], [[1.843, 0.6185], [1.8325, 0.637], [1.8145, 0.6535], [1.79, 0.6615], [1.765, 0.6665], [1.735, 0.6715], [1.692, 0.677]], 0.682),
  panels([0.3245, 0.326], [1.96, 1.955, 1.9435, 1.9415, 1.9315, 1.9235, 1.9065], [[1.876, 0.6205], [1.863, 0.6425], [1.843, 0.6615], [1.813, 0.6735], [1.782, 0.6805], [1.747, 0.6865], [1.698, 0.6925]], 0.6955),
  panels([0.365, 0.363], [2.018, 2.014, 2.0045, 2.003, 1.9945, 1.9848, 1.9695], [[1.941, 0.627], [1.926, 0.6515], [1.9, 0.675], [1.862, 0.692], [1.822, 0.7015], [1.772, 0.7102], [1.706, 0.7185]], 0.7225),
  panels([0.4045, 0.398], [2.076, 2.073, 2.0655, 2.0645, 2.0575, 2.0457, 2.0325], [[2.008, 0.633], [1.991, 0.6595], [1.96, 0.687], [1.912, 0.7095], [1.86, 0.7215], [1.797, 0.7312], [1.716, 0.7385]], 0.7425),
];

// The bumper as carshapes.js wants it, see bumpersOf() there. Its opening and the hollow for the indicator are cut there too, see sagaFront()
export const FRONT = {
  end: 1, wheel, black: fold,
  bend: BOW.map(([x, z, ahead, aside, share, tx, tz, top]) => [x, z, ahead, tx, tz, share, top, aside, 2]),
  levels: [...LOWER, fold, top, (j) => place(j, 0.5285, ROOT(j)), ...CROWN, 0.547].map((level) => [level, 0, 0, 2]),
};
// Its end at the wheel, from above to below: there the sheet of the wheel housing goes on behind it, so far that nobody looks between them from behind
export const TIP = [[1.604, 0.546, 0.762], [1.634, 0.474, 0.764], ...[fold, ...[...LOWER].reverse()].map((level) => level(LAST)).map(([x, y, z]) => [x + 0.022, y, z])].map(([x, y, z]) => [x, y, z - 0.003]);

// ---------- what lies on it ----------

// The strip of rubber around the front bumper: two round lips with a groove between them, the lower one further out. [up, out], from below to above, out from the line where it is widest. In front it is 35 mm high, and at the sides 39: there its lower lip is taller
const LIPS = [
  [[-0.02, -0.03], [-0.02, -0.0165], [-0.0189, -0.0105], [-0.0166, -0.0055], [-0.013, -0.0018], [-0.0088, 0], [-0.0052, -0.0013], [-0.002, -0.0045], [0.001, -0.0092], [0.0026, -0.0096], [0.0037, -0.0072], [0.0053, -0.0057], [0.0072, -0.0059], [0.0094, -0.0085], [0.0116, -0.0132], [0.0136, -0.0195], [0.0158, -0.0255], [0.0182, -0.0325]],
  [[-0.018, -0.03], [-0.018, -0.0165], [-0.0168, -0.0105], [-0.0142, -0.0055], [-0.0095, -0.0018], [-0.0035, 0], [0.002, -0.0012], [0.0065, -0.0045], [0.0098, -0.0088], [0.0112, -0.0092], [0.0122, -0.0068], [0.0137, -0.0056], [0.0152, -0.006], [0.017, -0.0085], [0.0186, -0.013], [0.0201, -0.0195], [0.0211, -0.026], [0.0216, -0.0325]],
];
const lips = ([, , z]) => { const s = soft(0.6, 0.735, Math.abs(z)); return LIPS[0].map(([v, h], i) => [mix(v, LIPS[1][i][0], s), mix(h, LIPS[1][i][1], s)]); };
// The strip of rubber along the sides and around the rear bumper: below a wide round bead, then a groove, and above it a narrow bead that looks up at the sky: the light line that one sees on all photos.
// high: how high it is. It stands out so far. foot: how deep its edges go into the wall.
const BEADS = [[-0.5, null], [-0.5, 0.35], [-0.47, 0.66], [-0.4, 0.89], [-0.3, 0.98], [-0.2, 1], [-0.1, 0.975], [0, 0.905], [0.07, 0.82], [0.1, 0.745], [0.125, 0.745], [0.155, 0.83], [0.21, 0.84], [0.29, 0.79], [0.37, 0.66], [0.44, 0.48], [0.485, 0.28], [0.5, 0.16], [0.5, null]];
export const strip = (high, out = 0.0108, foot = -0.006) => BEADS.map(([v, h]) => [v * high, h === null ? foot : h * out]);
const FOOT = { hex: 0x141517, kind: K.vinyl };
export const edged = (_, i) => (i < 1 || i > BEADS.length - 3 ? FOOT : STRIP); // where it goes into the wall it is dark
// Around a bumper from one wheel to the other. rows: [x, z, height], where the strip is widest, from the middle of the car to the wheel. form(place): its outline there. joint: so far from the middle two
// parts of it meet, and a small ring of rubber covers that. ring: so far it stands out, wide: half its width. lean: how its ends slant at the wheels.
export function around(pen, rows, form, end, joint, { of = null, ring = 0.0015, wide = 0.005, lean = 0.4 } = {}) {
  const half = spline(rows, 2), whole = [...half.slice(1).reverse().map(([x, z, y]) => [x, y, -z]), ...half.map(([x, z, y]) => [x, y, z])];
  const places = whole.map((o, i) => { const w = unit(sub(whole[Math.min(whole.length - 1, i + 1)], whole[Math.max(0, i - 1)])); return { o, up: UP, out: unit(cross(UP, w).map((v) => v * end)) }; });
  moulding(pen, STRIP, places, (i) => form(whole[i]), { of, ends: [0.004, 0.004], lean: [lean, -lean * end] });
  for (const s of [-1, 1]) {
    const k = whole.findIndex((p, i) => i && (Math.abs(p[2]) - joint) * (Math.abs(whole[i - 1][2]) - joint) <= 0 && p[2] * s > 0), t = (joint - Math.abs(whole[k - 1][2])) / (Math.abs(whole[k][2]) - Math.abs(whole[k - 1][2]));
    const [a, b] = [places[k - 1], places[k]], w = unit(sub(b.o, a.o)), o = mix3(a.o, b.o, t), way = unit(mix3(a.out, b.out, t));
    moulding(pen, STRIP, [-wide, wide].map((d) => ({ o: add(o, w, d), up: UP, out: way })), form(whole[k]).map(([v, h]) => [v * 1.04, h + ring]), { of: (r) => (r === 1 ? STRIP : MATT), ends: [0.0015, 0.0015] });
  }
}

// The outline of the hollow for an indicator, [z, y]: cut into the bumper by sagaFront() in carshapes.js. As many places as its glass has
export const HOLLOW = arcs([[0.6178, 0.421, 0.017], [0.4582, 0.421, 0.008], [0.4582, 0.4812, 0.005], [0.6178, 0.4812, 0.007]], 4);
// The orange glass of an indicator in front. The shader finds out where a dot of it lies, see amberInside() in sagalamps.js: so far from its middle to the middle of the car, 5.1 more (the small one beside the bars: 6.1), and so high above it
export function indicator(out, bone, lamp, outline, profile, small) {
  const o = lamp(0, 0), right = sub(lamp(1, 0), o), before = out.dim;
  out.dim = (p) => 5.1 + small + dot(sub(p, o), right);
  pebble(new Pair(out, bone), AMBER, lamp, outline, profile, { across: (r, i) => (r < profile.length ? shrink(outline, profile[r][0])[i][1] : 0) });
  out.dim = before;
}

export function bumper({ out, BONE, paint, skin: { front: ahead } }) {
  const gap = new Twin(out, BONE.body);
  // Between the panel and its corner piece is a narrow upright gap, hardly to be seen on the photos
  for (let k = 1; k < LOWER.length; k++) {
    const [a, b] = [LOWER[k - 1], LOWER[k]].map((level) => { const [p, q, r] = [6, 7, 8].map(level), on = unit(sub(r, p)), up = unit(cross(on, UP)), way = up[0] < 0 ? up.map((v) => -v) : up; return [-0.0008, 0.0008].map((w) => add(add(q, on, w), way, 0.0009)); });
    gap.look(DEEP, [a[0], a[1], b[1], b[0]], [0.9, -0.2, 0.4], Array(4).fill([0.45, 0]));
  }
  // In its top behind the round edge one sees the dark front of the car, not the sky. At the corner that fades out
  const tops = [CROWN[1], CROWN[2], (j) => [BOW[j][5], BOW[j][7], BOW[j][6]]], dims = [0.25, 0.5, 0.62];
  for (let j = 1; j < 10; j++) for (let k = 1; k < 3; k++) {
    const four = [[j - 1, k - 1], [j, k - 1], [j, k], [j - 1, k]];
    gap.look(SHADED, four.map(([i, l]) => add(tops[l](i), [0.0002, 0.0009, 0])), UP, four.map(([i, l]) => [dims[l] * (1 - soft(6, 9, i)), 0]));
  }
  const body = out.part(BONE.body), twin = new Twin(out, BONE.body), H = 0.5105;
  out.dim = () => 0;
  around(body, [[2.142, 0, H], [2.1372, 0.16, H], [2.1235, 0.3, H], [2.106, 0.407, H], [2.071, 0.6, H], [2.0595, 0.6415, H], [2.0405, 0.6795, H], [2.003, 0.711, H], [1.95, 0.7345, H], [1.87, 0.7545, H], [1.73, 0.7755, H], [1.614, 0.79, H]], lips, 1, 0.669, { of: (_, i) => (i > 14 ? MATT : STRIP), lean: -0.3 }); // where it goes in below the painted edge it is dark
  // The lower edge of the opening is bent over: a thin line that catches the light. It is narrower than a dot of most pictures, with the shine of the paint it would be a row of dashes
  out.dim = () => 0.3;
  bar(twin, SHADED, [0, 0.08, 0.16, 0.266, 0.345, 0.3985].map((z) => [ahead(0.3238, z) - 0.0005, 0.3252, z]), 0.0019, { n: 6 });
  // The number plate, blank, leans back on the bumper. Behind its lower half is a wedge of black plastic
  const mid = plateX(0.42325), on = plane([mid, 0.42325, 0], [0, 0, -1], [0.3366, 1, 0]), W = 0.266, half = 0.055;
  out.dim = null;
  pebble(body, MATT, on, panel(-W, W, -half, half, 0.01), [[0, -0.0075], [0, -0.0009], [0.0009, 0]], { lid: false });
  flat(body, PLATE, on, 0, panel(-W + 0.0009, W - 0.0009, -half + 0.0009, half - 0.0009, 0.0091));
  const wedge = [[plateX(0.3735) - 0.002, 0.3735], [2.049, 0.381], [2.087, 0.4125], [plateX(0.4125) - 0.002, 0.4125]].map(([x, y]) => [-0.25, 0.25].map((z) => [x, y, z]));
  body.look(MATT, [wedge[0][0], wedge[0][1], wedge[1][1], wedge[1][0]], [0, -1, 0]);
  body.look(MATT, [wedge[1][0], wedge[1][1], wedge[2][1], wedge[2][0]], [-1, 0, 0]);
  for (const s of [0, 1]) body.look(MATT, wedge.map((p) => p[s]), [0, 0, s ? 1 : -1]);
  // The indicators: orange glass that lies a little deeper at its foot, wider round at its lower outer corner, and two screws. The paint goes down to it in a slope, widest below it, where it looks up into the light
  const at3 = (z, y) => [paintAt(y, z), y, z], q = 0.4541, lamp = plane(add(mix3(at3(0.46, q), at3(0.614, q), 0.5), [-0.0022, 0, 0]), sub(at3(0.46, q), at3(0.614, q)), add(sub(at3(0.537, 0.48), at3(0.537, 0.432)), [0.0034, 0, 0]));
  const shape = (u, v) => arcs([[-u, -v, 0.013], [u, -v, 0.0045], [u, v, 0.0045], [-u, v, 0.0055]], 4), foot = shape(0.0773, 0.0267), slope = [[0, 0], [0.18, 0.0004], [0.85, 0.0029], [1, 0.004], [1, 0.0088]].map(([t, h]) => HOLLOW.map(([z, y], i) => add(mix3([paintAt(y, z) - 0.0009, y, z], lamp(...foot[i], 0.0013), t), lamp.out, -h)));
  out.dim = paint; // without that it counts as the edge of a gap, and is black
  loft(twin, PAINT, slope, { out: lamp.out });
  out.dim = null;
  indicator(out, BONE.body, lamp, shape(0.0768, 0.0262), [[0, -0.008], [0, -0.0024], ...edge(0.0036, 0.0012)], 0);
  for (const e of [-1, 1]) turned(twin, { hex: 0xb4b7b9, kind: K.trim }, lamp(e * 0.067, 0.0045, 0.0007), lamp.out, [[0, 0.0034], [0.0012, 0.0034], [0.002, 0.0022]], 8, 1);
}
