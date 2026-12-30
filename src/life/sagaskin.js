// The outside of the Proton Saga of 1990 on the page that shows one car: what makes it look different from the car of 1985 that drives in the city. Only that page loads this.
// Places and sizes were measured in photos of one restored car, see docs/handover/saga.md. The body itself, its windows, doors and lids are those of the city.
// Places are [x, y, z] in metres from the middle between the axles, forward is +x, up is +y, the right side is +z.

import { BLINK, CHROME, DEEP, FINS, K, KNOWN, MATT, PAINT, PLATE, SHADED, TRIM, TYRE, add, at, backwards, clamp01, cross, dot, mix, mix3, sagaPanel, soft, sub, unit } from './carshapes.js';
import { nozzles } from './sagabonnet.js';
import { AHEAD, RIGHT, TURN, Twin, UP, bar, edge, flat, loft, panel, pebble, plane, rect, spline, turned } from './shaping.js';

const RUBBER = { hex: 0x1b1d20, kind: K.trim }, RIDGE = { hex: 0x3b3e43, kind: K.trim }, SILVER = { hex: 0xb9bdc3, kind: K.steel }, BARE = { hex: 0x8d9194, kind: K.metal };
const AMBER = { hex: 0xdc7d16, kind: K.right, twin: { hex: 0xdc7d16, kind: K.left } }, RED = { hex: 0xb01a1e, kind: K.tail };
const cast = (hex) => ({ hex, kind: K.cast }), IRON = cast(0x5d5a57), DRUM = cast(0x3a3a3b), DARK = cast(0x3c3e41);

// ---------- what the shape of the body itself does differently ----------

// The bumpers lie 8 mm further in than those of the city, because a strip of rubber stands out of them that is as far out as they were. Below the strip they fold in along a sharp edge.
const IN = 0.008, deeper = (levels) => levels.map(([h, less, narrow, n], i) => (i === levels.length - 1 ? [h, less, narrow, n] : [h, less + IN, Array.isArray(narrow) ? narrow.map((v) => v + IN) : narrow + IN, n]));
const [FRONT, REAR] = KNOWN.saga.bumpers, FOLDS = [[0.421, 0.394], [0.4915, 0.4305]];
const bumpers = [
  { ...FRONT, groove: FOLDS[0], hole: { ...FRONT.hole, low: 0.331, high: 0.418, narrow: 0 }, levels: deeper([
    [[0.272, 0.264], 0.166, [0.066, 0.076], 2], [[0.314, 0.3], 0.16, [0.074, 0.07], 0], [[0.331, 0.316], 0.15, [0.078, 0.068], 0], [[0.418, 0.39], 0.036, [0.024, 0.036], 1], [FOLDS[0], 0.0215, [0.0085, 0.0185], 0], [[0.487, 0.472], 0, 0, 2], [[0.5335, 0.5195], 0.001, 0.001, 0],
    [-0.0015, 0.0155, 0.007, 0], [0.547, 0, 0, 2],
  ]) },
  { ...REAR, groove: FOLDS[1], levels: deeper([[[0.4, 0.32], 0.147, 0.088, 2], [[0.4855, 0.4245], 0.098, 0.058, 0], [FOLDS[1], 0.081, 0.042, 1], [[0.59, 0.54], 0.001, 0.004, 2], [-0.034, 0, 0, 0], [-0.006, 0.018, 0.008, 0], [0.668, 0, 0, 2]]) },
];
// Between the lamps the nose of the body is left out: there is the panel with its openings. The tail lamps are as clear as new
const skin = (parts, r, c) => { if (r < 4 && c < 3) return null; const mat = KNOWN.saga.skin(parts, r, c); return mat.kind === K.tail ? RED : mat === BLINK ? AMBER : mat; };
// The tail lamps sit in a frame of their own: a gap runs down in front of them, and on between the wing and the bumper to the wheel
const seams = (parts) => [...KNOWN.saga.seams(parts), [...parts.rim.slice(parts.row(-2.0455)), ...hem.map(parts.on), parts.arches[1].at(-1)]];
// The arches of the wheels are round lines through measured places. Their ends stay where the sill and the bumpers meet them
const arches = [
  [[0.886, 0.246], [0.9155, 0.338], [0.9525, 0.4405], [0.993, 0.5494], [1.028, 0.597], [1.077, 0.6255], [1.137, 0.6375], [1.226, 0.6405], [1.325, 0.6385], [1.424, 0.6306], [1.493, 0.6135], [1.5425, 0.584], [1.584, 0.54]],
  [[-0.722, 0.255], [-0.751, 0.377], [-0.774, 0.458], [-0.799, 0.517], [-0.835, 0.56], [-0.87, 0.583], [-0.907, 0.5945], [-0.985, 0.6035], [-1.1, 0.606], [-1.305, 0.607]],
].map((line) => spline(line, 2).map(([x, y]) => [x, y, 0]));
// The second line along the side runs just where the round arch of the rear wheel is highest: the rear wing does without it. Its lower edge follows the body at one more place instead,
// above the bumper. In the city the wing is 5 mm too flat there, and a black strip hides that.
const hind = KNOWN.saga.bends.filter((v) => v !== 0.568), hem = [[-1.39, 0.6078]];
// How the car of the photos stands, measured in eight of them at once: with its nose a little down, and lower than a wheel is high, because a tyre is flat where it touches the road
export const STANCE = { low: 0.0386, nose: 0.0092, flat: 0.027 };
export const SHAPE = { dressed: true, bumpers, skin, seams, arches, hind, hem, bowls: [[1.97, 0.662, 0.5145, 0.1365, 0.0575, 1]] };

// ---------- wheels ----------

// Places on a wheel: so far from its axle, at which angle, and so far out from the middle of its tyre
const hubOf = ({ axles, track, r }, i) => { const s = i % 2 ? -1 : 1, rear = i > 1 ? 1 : 0, o = [axles[rear], r, s * track[rear]]; return { s, rear, o, way: [0, 0, s], on: (far, turn, d) => [o[0] + Math.cos(turn) * far, o[1] + Math.sin(turn) * far, o[2] + s * d] }; };
const WALL = [[0.0655, 0.1775], [0.0712, 0.1868], [0.0757, 0.202], [0.0775, 0.221], [0.0766, 0.24], [0.0728, 0.2565], [0.066, 0.2702], [0.0565, 0.2803], [0.0455, 0.2862]];
const SLOTS = 33, BAND = 0.0172, TILT = [-13, 9, -26, 31]; // how far the band across each cover is turned, in degrees

function wheels(out, spec, BONE) {
  for (let i = 0; i < 4; i++) {
    const hub = hubOf(spec, i), { s, rear, o, way, on } = hub, pen = out.part(BONE.wheel + i);
    // The tyre, from its outer bead over the tread to the inner one
    turned(pen, TYRE, o, way, [...WALL, [0.03, 0.2886], [0.01, 0.289], [-0.01, 0.289], [-0.03, 0.2886], ...backwards(WALL).filter((_, k) => k % 2 === 0).map(([d, r]) => [-d, r])], 48, 0);
    cover(pen, hub, (TILT[i] * Math.PI) / 180);
    // Its inner side: the rim, and in it the brake
    out.dim = ([x, y, z]) => mix(0.35, 0.72, clamp01((0.078 - Math.abs(Math.abs(z) - Math.abs(o[2]))) / 0.09));
    turned(pen, DARK, o, way, [[-0.062, 0.1775], [-0.0705, 0.1838], [-0.0725, 0.181], [-0.0665, 0.1725], [-0.05, 0.1665], [-0.012, 0.1575], [0.02, 0.153], [0.03, 0.135], [0.031, 0.11]], 32, 0);
    if (rear) turned(pen, DRUM, o, way, [[0.03, 0.128], [-0.022, 0.1255, 1], [-0.022, 0.119, 1], [-0.0285, 0.114], [-0.0285, 0.045], [-0.04, 0.036], [-0.07, 0.03]], 28, true);
    else {
      turned(pen, IRON, o, way, [[0.004, 0.115, 1], [-0.013, 0.115, 1], [-0.013, 0.07, 1], [-0.024, 0.064], [-0.03, 0.04], [-0.05, 0.032], [-0.07, 0.022]], 28, true);
      turned(pen, DRUM, o, way, [[0.03, 0.07], [0.004, 0.07, 1], [0.004, 0.115]], 28, 0);
    }
    out.dim = null;
  }
}

// The cover of silver plastic: a round ring, a slope behind it, 33 slots with thin ribs, and a smooth lid with a shallow band across it that ends in one dark notch
function cover(pen, { s, o, way, on }, tilt) {
  const lathe = (mat, line, n = 66) => turned(pen, mat, o, way, line, n, 0), R = 0.1455, step = TURN / SLOTS;
  lathe(SILVER, [[0.055, 0.1812], [0.0635, 0.1812], [0.0685, 0.1797], [0.0705, 0.177], [0.0702, 0.1742], [0.068, 0.1722], [0.0615, 0.1692], [0.0545, 0.1662], [0.0465, 0.162]].map(([d, r]) => [d, r]));
  // The floor of the slots, and the edge of the lid that comes up from it
  const dark = { ...DEEP, hex: 0x141517 }, floor = 0.0455, turn = (k) => tilt * s + k * step;
  for (let k = 0; k < 66; k++) { const [a, b] = [k, k + 1].map((q) => (q * TURN) / 66); pen.look(dark, [on(0.163, a, floor), on(0.163, b, floor), on(R - 0.001, b, floor), on(R - 0.001, a, floor)], way, Array(4).fill([0.35, 0])); }
  const dome = (r) => 0.077 - 0.0062 * (r / R) ** 2;
  lathe(SILVER, [[0.045, R], [0.0675, R], [0.0695, 0.1447], [dome(0.143), 0.1428], [dome(0.139), 0.139]]);
  // The ribs. Where the band ends there is none
  for (let k = 0; k < SLOTS; k++) {
    const t = turn(k + 0.5), away = Math.abs(((t - tilt * s + Math.PI * 3) % TURN) - Math.PI);
    if (away < 0.125) continue;
    const side = [-Math.sin(t), Math.cos(t), 0], p = (r, d, w) => add(on(r, t, d), side, w), [w0, w1] = [0.0021, 0.0026];
    pen.look(SILVER, [p(R - 0.0005, 0.0645, -w0), p(0.1705, 0.0655, -w1), p(0.1705, 0.0655, w1), p(R - 0.0005, 0.0645, w0)], way);
    for (const e of [-1, 1]) pen.look(SILVER, [p(R - 0.0005, 0.0645, e * w0), p(0.1705, 0.0655, e * w1), p(0.1625, floor, e * w1), p(R - 0.0005, floor, e * w0)], side.map((v) => v * e));
  }
  // The lid: rows beside the band, each as long as the round lid is there. a: along the band, b: across it
  const [c, q] = [Math.cos(tilt), Math.sin(tilt)], lid = 0.1405, place = (a, b, d) => { const r = Math.hypot(a, b); return add(add(o, [c * s * a - q * s * b, q * a + c * b, 0]), way, dome(r) + d); };
  const long = (b) => Math.sqrt(Math.max(0, lid * lid - b * b)), rows = (list, n, deep, end = null) => loft(pen, SILVER, list.map((b) => Array.from({ length: n + 1 }, (_, i) => place(mix(-long(b), end ?? long(b), i / n), b, deep(b)))), { closed: false, out: way });
  for (const e of [-1, 1]) rows([BAND + 0.0012, 0.03, 0.055, 0.08, 0.105, 0.125, 0.136, 0.1403].map((b) => b * e), 14, () => 0);
  const notch = 0.118, low = -0.0016;
  rows([-BAND, -0.008, 0.008, BAND], 12, () => low, notch);
  for (const e of [-1, 1]) loft(pen, SILVER, [[BAND + 0.0012, 0], [BAND, low]].map(([b, d]) => Array.from({ length: 9 }, (_, i) => place(mix(-long(b), long(b), i / 8), b * e, d))), { closed: false, out: way });
  // The notch: its floor, and the walls around it
  const deep = -0.02, box = (a, b, d) => { const p = place(a, b, d); return p; };
  pen.look(dark, [box(notch, -BAND, deep), box(0.152, -BAND, deep), box(0.152, BAND, deep), box(notch, BAND, deep)], way, Array(4).fill([0.45, 0]));
  pen.look(dark, [box(notch, -BAND, low), box(notch, BAND, low), box(notch, BAND, deep), box(notch, -BAND, deep)], sub(box(0.2, 0, 0), box(notch, 0, 0)), [[0.2, 0], [0.2, 0], [0.45, 0], [0.45, 0]]);
  for (const e of [-1, 1]) pen.look(dark, [box(notch, e * BAND, 0), box(0.144, e * BAND, 0), box(0.144, e * BAND, deep), box(notch, e * BAND, deep)], sub(box(notch, 0, 0), box(notch, e * BAND, 0)), [[0.2, 0], [0.2, 0], [0.45, 0], [0.45, 0]]);
}

// ---------- strips of rubber, and the bright edges of the sheet metal ----------

// Something that runs along the car: at each place its middle, the way up and the way out. form: its outline [up, out] from below to above, or a function of the number of the place.
//   of: the surface of the piece that begins at a place of that outline. ends: so far on it goes flat into the wall. lean: how much further its upper edge reaches at the first and at the last place, on one metre.
function moulding(pen, mat, places, form, { of = null, ends = [0.002, 0.002], lean = [0, 0] } = {}) {
  const many = places.length, along = (i) => unit(sub(places[Math.min(many - 1, i + 1)].o, places[Math.max(0, i - 1)].o)), shape = (i) => (form instanceof Function ? form(i) : form);
  const ring = (i, on = 0, foot = false) => { const { o, up, out } = places[i], w = along(i), tilt = i === 0 ? lean[0] : i === many - 1 ? lean[1] : 0, list = shape(i), low = Math.min(...list.map(([, h]) => h)); return list.map(([v, h]) => add(add(add(o, up, v), out, foot ? low : h), w, on + v * tilt)); };
  const rings = places.map((_, i) => ring(i));
  if (ends[0]) rings.unshift(ring(0, -ends[0], true));
  if (ends[1]) rings.push(ring(many - 1, ends[1], true));
  const way = places.reduce((sum, { out }) => add(sum, out), [0, 0, 0]);
  loft(pen, mat, rings, { closed: false, out: way, of });
}
// The strip of rubber: two round beads, and a ridge between them. high: how high it is. It stands out so far. foot: how deep its edges go into the wall.
const strip = (high, out = 0.0108, foot = -0.006) => [[-0.5, foot], [-0.5, 0.35], [-0.47, 0.68], [-0.4, 0.92], [-0.27, 1], [-0.13, 0.96], [-0.075, 0.7], [-0.045, 0.9], [0.045, 0.9], [0.075, 0.7], [0.13, 0.96], [0.27, 1], [0.4, 0.92], [0.47, 0.68], [0.5, 0.35], [0.5, foot]].map(([v, h], i) => [v * high, h === foot ? foot : h * out]);
const ridge = (_, i) => (i === 7 ? RIDGE : RUBBER);
// An edge of the sheet metal that catches the light
const lip = (high, out) => [[0, -0.004], [0, 0.6], [0.06, 0.88], [0.16, 1], [0.3, 0.95], [0.6, 0.62], [0.88, 0.24], [1, -0.004]].map(([v, h]) => [v * high, h === -0.004 ? h : h * out]);

// The middle of the strips and how high they are, by x: one line from the rear door to the front bumper
const LINE = [[-1.38, 0.5622], [-0.763, 0.5425], [-0.142, 0.532], [0.408, 0.5208], [0.857, 0.5162], [0.98, 0.5146], [1.61, 0.501]], HIGH = [[-1.38, 0.0335], [-0.76, 0.0355], [0.857, 0.0395]];
function strips({ out, side, BONE, paint }) {
  const D = 0.012, frame = (x, y) => { const o = side([x, y]), up = unit(sub(side([x, y + D]), side([x, y - D]))); return { o, up, out: unit(cross(unit(sub(side([x + D, y]), side([x - D, y]))), up)) }; };
  const line = (x0, x1, y, step = 0.12) => { const n = Math.max(1, Math.round((x1 - x0) / step)); return Array.from({ length: n + 1 }, (_, i) => { const x = mix(x0, x1, i / n); return frame(x, y(x)); }); };
  for (const [bone, x0, x1, lean, b0, b1] of [[BONE.door + 2, -0.756, -0.1795, [-0.55, 0.05], -0.784, -0.164], [BONE.door, -0.141, 0.848, [0, 0.16], -0.149, 0.8535], [BONE.body, 0.8705, 0.971, [0, 0.33], 0.8655, 0.982]]) {
    const pen = new Twin(out, bone, bone === BONE.body ? bone : bone + 1), places = line(x0, x1, (x) => at(LINE, x)), xs = places.map(({ o }) => o[0]);
    out.dim = () => 0;
    moulding(pen, RUBBER, places, (i) => strip(at(HIGH, xs[i])), { of: ridge, lean });
    out.dim = paint;
    moulding(pen, PAINT, line(b0, b1, (x) => at(LINE, x) + at(HIGH, x) / 2 + 0.0012), lip(0.0132, 0.0098), { ends: [0.0008, 0.0008] });
  }
  // The same edge right below the doors, on the sill, and on in front of them
  const low = (x) => at([[-0.716, 0.2895], [-0.163, 0.2815], [0.41, 0.2738], [0.9, 0.2735]], x), sill = new Twin(out, BONE.body);
  for (const [x0, x1] of [[-0.717, 0.8055], [0.8135, 0.8895]]) moulding(sill, PAINT, line(x0, x1, low), lip(0.0145, 0.0125), { ends: [0.0008, 0.0008] });
}

// The edge around each wheel is bent in, and stands out a little
function flanges({ out, side, BONE, paint }) {
  const pen = new Twin(out, BONE.body), D = 0.012;
  out.dim = paint;
  for (const line of arches) {
    const places = line.map(([x, y], i) => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], w = unit([b[0] - a[0], b[1] - a[1], 0]), s = a[0] < b[0] ? 1 : -1, away = [-w[1] * s, w[0] * s];
      const o = side([x, y]), up = unit(sub(side([x + away[0] * D, y + away[1] * D]), o)), way = unit(sub(side([b[0], b[1]]), side([a[0], a[1]]))), n = unit(cross(way, up));
      return { o, up, out: n[2] < 0 ? n.map((v) => -v) : n };
    });
    moulding(pen, PAINT, places, [[0, -0.014], [0, 0.0016], [0.0014, 0.0036], [0.0045, 0.0042], [0.009, 0.003], [0.0145, -0.0006]], { ends: [0, 0] });
  }
}

// Around the bumpers: from one wheel to the other. rows: [x, z, how high its middle lies], from the middle of the car to the wheel
function around(pen, rows, high, end, joint) {
  const half = spline(rows, 2), whole = [...backwards(half).slice(0, -1).map(([x, z, y]) => [x, y, -z]), ...half.map(([x, z, y]) => [x, y, z])];
  const places = whole.map((o, i) => { const w = unit(sub(whole[Math.min(whole.length - 1, i + 1)], whole[Math.max(0, i - 1)])), out = unit(cross(UP, w).map((v) => v * end)); return { o: add(o, out, -0.0085), up: UP, out }; });
  moulding(pen, RUBBER, places, (i) => strip(high(whole[i]), 0.0108, -0.02), { of: ridge, ends: [0.004, 0.004], lean: end > 0 ? [0.4, -0.4] : [0.9, -0.9] });
  // At each corner two parts of the strip meet: a small ring of rubber covers the joint
  for (const s of [-1, 1]) {
    const k = whole.findIndex((p, i) => i && (Math.abs(p[2]) - joint) * (Math.abs(whole[i - 1][2]) - joint) <= 0 && p[2] * s > 0), t = (joint - Math.abs(whole[k - 1][2])) / (Math.abs(whole[k][2]) - Math.abs(whole[k - 1][2]));
    const [a, b] = [places[k - 1], places[k]], w = unit(sub(b.o, a.o)), o = mix3(a.o, b.o, t), way = unit(mix3(a.out, b.out, t)), h = high(whole[k]);
    moulding(pen, RUBBER, [-0.005, 0.005].map((d) => ({ o: add(o, w, d), up: UP, out: way })), strip(h * 1.04, 0.0128, -0.012), { ends: [0.0015, 0.0015] });
  }
}

// ---------- the front ----------

// The panel between the lamps: the plane of the city's car, but down at its feet it turns back a little
const face = (z, y, out = 0) => { const low = Math.max(0, 0.605 - y); return low ? add(sagaPanel(z, 0.605, out), [low * 0.504 - 10.5 * low * low, -low, 0]) : sagaPanel(z, y, out); };
// The outer face of the bars below the lamps, from the middle of the car around the corner to the wheel
const NOSE = [[2.046, 0], [2.0435, 0.2], [2.0395, 0.335], [2.0375, 0.389], [2.026, 0.445], [2.013, 0.502], [1.9925, 0.62], [1.9845, 0.652], [1.973, 0.6735], [1.9585, 0.692], [1.94, 0.7065], [1.916, 0.7155], [1.893, 0.7212], [1.812, 0.7312], [1.7, 0.7472], [1.621, 0.7582], [1.57, 0.7632]];

function front(out, { rows, side, skin: { above, front: ahead }, BONE, paint }) {
  const pen = new Twin(out, BONE.body), LOW = 0.553, foot = 0.588;
  // The opening, from its foot beside the middle leg over its top to its foot beside the lamp
  const hole = [[0.0107, 0.557], [0.0107, 0.574], [0.0107, 0.5895], [0.0148, 0.597], [0.0205, 0.604], [0.028, 0.6118], [0.0358, 0.619], [0.0432, 0.6255], [0.0514, 0.6302], [0.062, 0.632], [0.11, 0.632], [0.17, 0.632], [0.23, 0.632], [0.29, 0.632], [0.317, 0.632], [0.3275, 0.631], [0.335, 0.6275], [0.3387, 0.6215], [0.3402, 0.6135], [0.3415, 0.6005], [0.343, foot]];
  const border = [[0, 0.557], [0, 0.574], [0, 0.5895], [0, 0.605], [0, 0.62], [0, 0.638], [0, 0.658], [0, 0.678], [0, 0.698], [0, 0.7225], [0.075, 0.7225], [0.15, 0.7225], [0.225, 0.7225], [0.295, 0.7225], [0.335, 0.7225], [0.3705, 0.7225], [0.3705, 0.7], [0.3692, 0.672], [0.368, 0.645], [0.3667, 0.616], [0.3654, foot]];
  const n = hole.length, away = hole.map((p, i) => { const [a, b] = [hole[Math.max(0, i - 1)], hole[Math.min(n - 1, i + 1)]], w = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...w); return [-w[1] / l, w[0] / l]; }); // away from the opening
  const wide = at.bind(null, [[0, 0.003], [3, 0.004], [8, 0.007], [10, 0.034], [13, 0.034], [15, 0.018], [17, 0.012], [20, 0.011]]), sink = at.bind(null, [[0, 0.003], [3, 0.004], [8, 0.006], [10, 0.013], [13, 0.013], [15, 0.009], [17, 0.007], [20, 0.006]]);
  const BEND = [[1, 0], [0.68, 0.02], [0.42, 0.12], [0.22, 0.34], [0.08, 0.66], [0, 1]], lines = [border.map(([z, y]) => face(z, y)), border.map(([z, y], k) => { const [hz, hy] = hole[k], [a, b] = away[k], w = wide(k), q = [hz + a * w, hy + b * w]; return face(mix(z, q[0], 0.5), mix(y, q[1], 0.5)); })];
  for (const [f, g] of BEND) lines.push(hole.map(([z, y], k) => face(z + away[k][0] * wide(k) * f, y + away[k][1] * wide(k) * f, -sink(k) * g)));
  out.dim = paint;
  loft(pen, PAINT, lines, { closed: false, out: AHEAD });
  // Its walls go in: first in the colour of the car, then black
  const wall = (deep) => hole.map(([z, y], k) => add(face(z, y, -sink(k)), [-deep, 0, 0])), shade = (a, b) => { let k = 0; out.dim = () => (k++ < n ? a : b); };
  shade(0.25, 0.7);
  loft(pen, SHADED, [wall(0), wall(0.008)], { closed: false, out: AHEAD, inside: false });
  shade(0.72, 0.95);
  loft(pen, DEEP, [wall(0.008), hole.map(([z, y], k) => [1.968, y, z])], { closed: false, out: AHEAD });
  // The edges beside the lamp and at the foot
  const outer = border.slice(15);
  out.dim = null;
  for (let k = 1; k < outer.length; k++) { const [a, b] = [outer[k - 1], outer[k]].map(([z, y]) => face(z, y)); pen.look(SHADED, [a, b, add(b, [-0.022, 0, 0]), add(a, [-0.022, 0, 0])], [0, 0, 1], [[0.55, 0], [0.55, 0], [0.95, 0], [0.95, 0]]); }
  pen.look(DEEP, [face(0.343, foot, -0.006), face(0.3654, foot), add(face(0.3654, foot), [-0.03, 0, 0]), add(face(0.343, foot), [-0.03, 0, 0])], [0, -1, 0], Array(4).fill([0.8, 0]));

  // What is behind it: black down to the bumper and beside the lamps, a floor, the radiator
  const on = (r, z) => { const [a, b] = [rows[r][1], rows[r][2]], [c] = rows[r]; return z < a[2] ? mix3(c, a, z / a[2]) : mix3(a, b, (z - a[2]) / (b[2] - a[2])); }, part = (r, t, z) => mix3(on(r, z), on(r + 1, z), t), END = 0.349, SIDE = rows[0][2][2];
  const share = (LOW - rows[0][0][1]) / (rows[1][0][1] - rows[0][0][1]), pane = (mat, pts, way, shades) => pen.look(mat, pts, way, shades.map((v) => [v, 0]));
  for (const [z0, z1] of [[0, 0.195], [0.195, END]]) {
    pane(DEEP, [part(0, 0, z0), part(0, 0, z1), part(0, share, z1), part(0, share, z0)], AHEAD, [0.45, 0.45, 0.45, 0.45]);
    pane(DEEP, [part(0, share, z0), part(0, share, z1), [1.968, LOW, z1], [1.968, LOW, z0]], UP, [0.55, 0.55, 0.95, 0.95]);
    pen.look(FINS, [[1.968, LOW - 0.004, z0], [1.968, LOW - 0.004, z1], [1.968, 0.66, z1], [1.968, 0.66, z0]], AHEAD, [[z0, LOW], [z1, LOW], [z1, 0.66], [z0, 0.66]]);
  }
  pane(DEEP, [part(0, share, END), [1.968, LOW, END], [1.968, 0.66, END], part(2, 0.45, END)], [0, 0, -1], [0.6, 0.95, 0.95, 0.7]);
  for (const r of [0, 1]) pen.look(TRIM, [on(r, END), on(r, SIDE), on(r + 1, SIDE), on(r + 1, END)], AHEAD);
  pen.look(TRIM, [face(0.3705, 0.7225), on(3, 0.3705), on(3, SIDE)], UP);

  // Three thin bars, two struts behind them, and a frame of thin wire
  const inner = (y) => at([[0.555, 0.0205], [0.5895, 0.0215], [0.6106, 0.0375], [0.6235, 0.054]], y), grid = (z) => sagaPanel(z, 0.6)[0] - 0.024;
  out.dim = paint;
  for (const y of [0.5734, 0.5922, 0.6106]) bar(pen, PAINT, [inner(y), 0.08, 0.16, 0.24, 0.329].map((z) => [grid(z), y, z]), 0.0025, { n: 6 });
  bar(pen, PAINT, spline([[0.0205, LOW], [0.0215, 0.5895], [0.0375, 0.6106], [0.0545, 0.6235], [0.073, 0.6265], [0.19, 0.6268], [0.305, 0.6262], [0.3235, 0.622], [0.3315, 0.61], [0.3325, LOW]], 2).map(([z, y]) => [grid(z) - 0.001, y, z]), 0.0019, { n: 5 });
  out.dim = () => 0.1;
  for (const z of [0.1245, 0.2305]) bar(pen, SHADED, [[1.992, LOW, z], [1.992, 0.634, z]], 0.0015, { n: 4 });

  // The bars below the lamps: thin in front, higher on the wing, with grooves between them. The lowest runs on below the opening
  const steps = NOSE.map(([x, z]) => [x, z, soft(1.99, 1.9, x)]), places = (from, to) => steps.slice(from, to).map(([x, z, s], i, list) => { const a = steps[Math.max(0, from + i - 1)], b = steps[Math.min(steps.length - 1, from + i + 1)], w = unit([b[0] - a[0], 0, b[1] - a[1]]); return { o: [x, 0, z], up: UP, out: from + i ? [w[2], 0, -w[0]] : AHEAD, s }; });
  const beam = (list, [a0, a1], [b0, b1], ends) => moulding(pen, PAINT, list, (i) => { const { s } = list[i], [y0, y1] = [mix(a0, b0, s), mix(a1, b1, s)], r = mix(0.0022, 0.0016, s), foot = mix(-0.02, -0.009, s); return [[y0, foot], [y0, -r], [y0 + r * 0.3, -r * 0.3], [y0 + r, 0], [y1 - r, 0], [y1 - r * 0.3, -r * 0.3], [y1, -r], [y1, foot]]; }, { ends });
  out.dim = paint;
  const [all, half] = [places(0, 17), places(2, 17)], crown = places(3, 13);
  beam(all, [0.5494, 0.5558], [0.5458, 0.5643], [0, 0.001]);
  beam(half, [0.5663, 0.5721], [0.5695, 0.5838], [0.001, 0.001]);
  beam(crown, [0.5828, 0.5925], [0.5885, 0.5935], [0.001, 0.001]);
  // In the top of the bumper behind its bright edge one sees the dark front, not the sky: so its light turns back more and more
  const shelf = [[2.03, 2.099, 0], [2.026, 2.092, 0.22], [2.008, 2.0645, 0.402], [2.002, 2.0525, 0.45], [1.978, 2.0285, 0.602], [1.95, 1.97, 0.672]].map(([a, b, z], i) => [0, 0.35, 0.7, 1].map((t) => [mix(a, b, t), z + (i ? 0.002 * t : 0)])), lean = [-0.75, -0.6, -0.28, 0.04].map((v) => unit([v, 1, 0]));
  for (let i = 1; i < shelf.length; i++) for (let k = 1; k < 4; k++) {
    const pts = [shelf[i - 1][k - 1], shelf[i][k - 1], shelf[i][k], shelf[i - 1][k]].map(([x, z]) => [x, (above(x, z, 0.546) ?? 0.546) + 0.0009, z]);
    pen.face(PAINT, pts, [lean[k - 1], lean[k - 1], lean[k], lean[k]], pts.map((p) => [9, p[1]]));
  }
  const [u, v] = [ahead(0.4593, 0.48), ahead(0.4593, 0.594)], spot = plane([(u + v) / 2, 0.4593, 0.537], [v - u, 0, 0.114].map((q) => -q), sub([ahead(0.475, 0.537), 0.475, 0.537], [ahead(0.443, 0.537), 0.443, 0.537]));
  out.dim = paint;
  pebble(pen, PAINT, spot, panel(-0.0825, 0.0825, -0.0278, 0.0268, 0.011), [[0, -0.003], [0.0006, 0.0014], [0.0022, 0.0026], [0.0045, 0.002], [0.005, 0]], { lid: false });
  out.dim = null;
  pebble(pen, RUBBER, spot, panel(-0.0785, 0.0785, -0.0236, 0.0236, 0.0085), [[0, -0.003], [0.0004, 0.003], [0.002, 0.0038]], { lid: false });
  pebble(new Pair(out, BONE.body), AMBER, spot, panel(-0.0768, 0.0768, -0.0219, 0.0219, 0.0075), [[0, 0], [0, 0.0042], ...edge(0.0036, 0.008)]);
  for (const e of [-1, 1]) turned(pen, CHROME, spot(e * 0.067, 0.0045, 0.0075), spot.out, [[0, 0.0034], [0.0012, 0.0034], [0.002, 0.0022]], 8, 1);
  // Behind the bars the wing is black, on to the wheel
  const wing = (x, y) => { const p = side([x, y]); return add(p, [0, 0, 0.0014]); };
  out.dim = null;
  loft(pen, TRIM, [0.5375, 0.547, 0.557, 0.567, 0.577, 0.5895].map((y) => Array.from({ length: 13 }, (_, i) => wing(mix(mix(1.585, 1.56, (y - 0.5375) / 0.052), 1.704 + ((y - 0.527) / 0.061) * 0.207, i / 12), y))), { closed: false, out: [0, 0, 1] });
  // Along their rear edge the lamps have a strip of rubber
  bar(pen, RUBBER, [rows[3][6], mix3(rows[3][6], rows[2][6], 0.5), rows[2][6]].map((p) => add(p, [-0.0035, 0, 0.0006])), 0.0042, { n: 6, ends: true });
  // The number plate, blank: a thin sheet that lies along the bumper, its lower half in front of the air intake
  const board = [-0.26, -0.254, -0.2, -0.13, -0.065, 0, 0.065, 0.13, 0.2, 0.254, 0.26].map((z) => ({ x: ahead(0.46, Math.abs(z)) + 0.0075, z, cut: Math.abs(z) > 0.255 ? 0.006 : 0 })), middle = out.part(BONE.body);
  const line2 = (up, deep) => board.map(({ x, z, cut }) => [x - deep, up ? 0.475 - cut : 0.3665 + cut, z]);
  for (const [mat, a, b, way] of [[PLATE, line2(0, 0), line2(1, 0), AHEAD], [PLATE, line2(0, 0.004), line2(1, 0.004), [-1, 0, 0]], [MATT, line2(1, 0), line2(1, 0.004), UP], [MATT, line2(0, 0), line2(0, 0.004), [0, -1, 0]]]) loft(middle, mat, [a, b], { closed: false, out: way });
  for (const k of [0, board.length - 1]) middle.look(MATT, [line2(0, 0)[k], line2(1, 0)[k], line2(1, 0.004)[k], line2(0, 0.004)[k]], [0, 0, k ? 1 : -1]);
  // The indicator between them
  const lamp = plane(wing(1.65, 0.562), sub(side([1.7, 0.562]), side([1.6, 0.562])), UP), glass = panel(-0.0335, 0.0335, -0.0142, 0.0142, 0.005);
  pebble(pen, RUBBER, lamp, panel(-0.0355, 0.0355, -0.0162, 0.0162, 0.006), [[0, -0.003], [0, 0.0062], [0.002, 0.007]], { lid: false });
  pebble(new Pair(out, BONE.body), BLINK, lamp, glass, [[0, 0.004], [0, 0.0085], ...edge(0.0035, 0.0125)]);
}
// Like a Twin, but what has another surface on the left side gets that there
class Pair extends Twin {
  face(mat, pts, n = null, uv = null) {
    const flip = ([x, y, z]) => [x, y, -z];
    this.out.part(this.right).face(mat, pts, n, uv);
    this.out.part(this.left).face(mat.twin ?? mat, pts.map(flip).reverse(), n && (Array.isArray(n[0]) ? n.map(flip).reverse() : flip(n)), uv && [...uv].reverse());
    return this;
  }
}

// ---------- the roof, the windows, and below the car ----------

function trims(out, { rows, side, skin: { above }, BONE, paint }) {
  const twin = new Twin(out, BONE.body), curve = (a, b, c, t) => mix3(mix3(a, b, t), mix3(b, c, t), t);
  // Around the windscreen and the rear window a thin bright line lies in the black rubber, but not along the lower edge
  for (const [low, high] of [[8, 13], [24, 20]]) {
    const a = rows[low], b = rows[high], list = rows.slice(Math.min(low, high) + 1, Math.max(low, high)).map((r) => r[3]), up = low < high ? list : backwards(list), last = up.at(-1);
    const line = [mix3(a[3], up[0], 0.12), ...up, curve(last, b[3], b[2], 1 / 3), curve(last, b[3], b[2], 2 / 3), b[2], b[1], b[0]], n = unit(cross(sub(b[0], a[0]), [0, 0, 1])), away = n[1] < 0 ? n.map((v) => -v) : n;
    const middle = mix3(a[0], b[0], 0.5), into = (p, i) => { const w = unit(sub(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)])), q = unit(cross(away, w)); return dot(q, sub(middle, p)) < 0 ? q.map((v) => -v) : q; };
    bar(twin, CHROME, line.map((p, i) => add(add(p, into(p, i), 0.0125), away, -0.0022)), 0.0021, { n: 5, up: away });
  }
  // The gutter along the edge of the roof: a round band in the colour of the car with a dark line above it, that goes on down the pillar of the windscreen. In its middle is a joint
  const band = (list) => {
    const lines = list.map(([r, t = 0]) => rows[r].map((p, c) => (t ? mix3(p, rows[r + 1][c], t) : p)));
    // tall: at its ends it goes flat into the roof
    const rings = lines.map((row, i) => {
      const tall = list[i][2] ?? 1, w = unit(sub(lines[Math.min(lines.length - 1, i + 1)][6], lines[Math.max(0, i - 1)][6])), out3 = (a, b) => { const q = unit(cross(w, sub(b, a))); return q[2] < 0 ? q.map((v) => -v) : q; };
      const [d, c, b, a] = row.slice(3), [n0, n1, n2] = [out3(a, b), out3(b, c), out3(c, d)], down = unit(sub(a, b)), n01 = unit(add(n0, n1)), n12 = unit(add(n1, n2)), end = mix3(c, d, 0.2), low = (n, h) => [n, tall === 1 ? h : h * tall];
      return { paint: [add(a, down, 0.0035 * tall), add(add(a, down, 0.0035 * tall), ...low(n0, 0.0035)), add(add(a, down, 0.001 * tall), ...low(n0, 0.0052)), add(b, ...low(n01, 0.0062)), add(c, ...low(n12, 0.0056)), add(mix3(c, d, 0.12), ...low(n2, 0.0036)), add(end, ...low(n2, 0.0004))], dark: [add(end, n2, 0.0011), add(mix3(c, d, 0.42), n2, 0.0011)] };
    });
    out.dim = paint;
    loft(twin, PAINT, rings.map((ring) => ring.paint), { closed: false, out: [0.1, 0.5, 0.9] });
    out.dim = null;
    for (let i = 1; i < rings.length; i++) twin.look(TRIM, [...rings[i - 1].dark, ...backwards(rings[i].dark)], [0, 0.8, 0.6]);
  };
  band([[8, 0.33, 0.04], [8, 0.37], [9], [10], [11], [12], [13], [14], [15], [15, 0.98], [15, 0.988, 0.04]]);
  band([[16, 0.01, 0.04], [16, 0.016], [17], [18], [19], [19, 0.26], [19, 0.32, 0.04]]);
  // The aerial on the front edge of the roof, on the right side only, leans to the middle of the car
  const pen = out.part(BONE.body), x = 0.128, z = 0.45, root = [x, above(x, z), z], tip = [-0.602, 1.816, 0.155], way = unit(sub(tip, root));
  out.dim = () => 0;
  turned(pen, RUBBER, add(root, UP, -0.003), UP, [[0, 0.0145], [0.0045, 0.0145], [0.008, 0.0118], [0.0095, 0.0068, 1], [0.013, 0.0068], [0.0175, 0.0045]], 14, 1);
  bar(pen, BARE, [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1].map((t) => add(add(mix3(add(root, UP, 0.011), tip, t), UP, 0.03 * Math.sin(t * Math.PI)), way, 0)), (i) => mix(0.0024, 0.0013, i / 7), { n: 6, ends: true });
  return pen;
}

function below(out, { BONE }) {
  const twin = new Twin(out, BONE.body);
  // The mud flaps: sheets of rubber behind the wheels. line: where each hangs, from above to below. wide: from where to where it goes, above and below
  out.dim = () => 0;
  for (const [line, wide, thick] of [[[[-1.303, 0.585], [-1.351, 0.512], [-1.404, 0.425], [-1.426, 0.345], [-1.438, 0.28], [-1.455, 0.208]], [[0.555, 0.781], [0.567, 0.771]], 0.006], [[[0.927, 0.41], [0.915, 0.33], [0.9, 0.25], [0.888, 0.178]], [[0.56, 0.745], [0.565, 0.738]], 0.005]]) {
    const n = line.length - 1, rows = spline(line, 2).map(([x, y], i, all) => { const [a, b] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]], w = unit([b[0] - a[0], b[1] - a[1], 0]); return { p: [x, y, 0], out: [w[1], -w[0], 0], t: i / (n * 2) }; });
    const rings = rows.map(({ p, out: way, t }, i) => { const [z0, z1] = [0, 1].map((k) => mix(wide[0][k], wide[1][k], t)), round = i === rows.length - 1 ? 0.02 : i === rows.length - 2 ? 0.004 : 0, [a, b] = [z0 + round, z1 - round]; return [[a, thick / 2], [mix(a, b, 0.5), thick / 2], [b, thick / 2], [b + 0.0015, 0], [b, -thick / 2], [mix(a, b, 0.5), -thick / 2], [a, -thick / 2], [a - 0.0015, 0]].map(([z, h]) => add([p[0], p[1], z], way, h)); });
    const last = rings.at(-1), end = [...last].map((p) => { const m = mix3(last[0], last[4], 0.5); return [mix(p[0], m[0], 1) + 0, m[1] - 0.004, mix(p[2], m[2], 0.06)]; });
    loft(twin, RUBBER, [...rings, end]);
  }
  // The exhaust, on the right side: a round silencer behind the axle, its pipe that bends down to it, and a bright end
  const pen = out.part(BONE.body), tip = [-2.024, 0.3445, 0.4325], way = unit([-1, -0.075, 0.004]);
  out.dim = ([, y]) => 0.2 + 0.4 * soft(0.24, 0.4, y);
  turned(pen, DARK, [-1.17, 0.318, 0.42], unit([-1, 0.004, 0]), [[0, 0.03], [0.012, 0.07], [0.022, 0.085], [0.034, 0.088], [0.36, 0.088], [0.372, 0.0905, 1], [0.38, 0.0905, 1], [0.382, 0.083], [0.374, 0.06], [0.371, 0.02]], 28, 1);
  bar(pen, DARK, spline([[-1.53, 0.284, 0.424], [-1.585, 0.285, 0.426], [-1.65, 0.304, 0.429], [-1.72, 0.337, 0.4308], [-1.79, 0.3555, 0.4316], [-1.88, 0.3553, 0.4319], add(tip, way, -0.07)], 3), 0.0203, { n: 14 });
  turned(pen, DARK, [-1.606, 0.289, 0.4266], unit([-0.95, 0.24, 0.02]), [[0, 0.02], [0.001, 0.036, 1], [0.0115, 0.036, 1], [0.0125, 0.02]], 14, 0); // a flange
  out.dim = null;
  turned(pen, CHROME, add(tip, way, -0.075), way, [[0, 0.0207], [0.004, 0.0228], [0.066, 0.0232], [0.0715, 0.0246], [0.0748, 0.0242], [0.075, 0.0226], [0.072, 0.0212]], 20, 0);
  turned(pen, DEEP, add(tip, way, -0.0031), way.map((v) => -v), [[0, 0.0213], [0.06, 0.0205]], 20, 1);
  // What reaches down out of the engine bay behind the wings has a black cover, or one sees it over the front wheels
  for (const [x0, x1, y0, y1, z0, z1, faces] of [[1.255, 1.5, 0.515, 0.655, 0.419, 0.548, 'xXyZ'], [1.3, 1.46, 0.6, 0.655, 0.548, 0.618, 'xXyZ'], [1.42, 1.52, 0.578, 0.655, -0.475, -0.419, 'xXyz'], [1.52, 1.578, 0.545, 0.62, -0.58, -0.419, 'xXyz'], [1.571, 1.695, 0.43, 0.66, 0.419, 0.614, 'xyZ']]) pen.box(TRIM, x0, x1, y0, y1, z0, z1, faces);
  // Dark things below the car: behind the bumper the round bottom of the tank, the axle of the rear wheels with its arms, the arms of the front wheels, and the pipe that comes down from the engine
  out.dim = ([, y]) => 0.62 + 0.3 * soft(0.2, 0.38, y);
  const pan = (z, k) => [[-1.47, 0.42], [-1.485, 0.365], [-1.525, 0.341], [-1.58, 0.3355], [-1.86, 0.3355], [-1.905, 0.345], [-1.935, 0.372], [-1.945, 0.42]].map(([x, y]) => [mix(-1.71, x, k), mix(0.42, y, k), z]);
  loft(pen, DARK, [[-0.372, 0.5], [-0.355, 0.8], [-0.325, 0.95], [-0.28, 1], [0.24, 1], [0.285, 0.95], [0.315, 0.8], [0.332, 0.5]].map(([z, k]) => pan(z, k)), { closed: false, out: [0, -1, 0] });
  bar(pen, DARK, [[-1.14, 0.252, -0.6], [-1.14, 0.252, 0.6]], 0.042, { n: 12 });
  bar(twin, DARK, spline([[-1.14, 0.252, 0.52], [-0.98, 0.262, 0.515], [-0.8, 0.285, 0.5], [-0.68, 0.3, 0.49]], 2), 0.03, { n: 8 });
  bar(pen, DARK, [[1.36, 0.222, -0.36], [1.36, 0.222, 0.36]], 0.036, { n: 10 });
  loft(twin, DARK, [[0.3, 0.11], [0.42, 0.07], [0.56, 0.035], [0.625, 0.03]].map(([z, w]) => { const y = mix(0.214, 0.172, (z - 0.3) / 0.325); return [[1.3 - w, y], [1.3 - w * 0.6, y - 0.014], [1.3 + w * 0.6, y - 0.014], [1.3 + w, y], [1.3 + w * 0.6, y + 0.014], [1.3 - w * 0.6, y + 0.014]].map(([x, h]) => [x, h, z]); }));
  bar(pen, IRON, spline([[1.61, 0.36, -0.1], [1.605, 0.29, -0.1], [1.57, 0.225, -0.098], [1.5, 0.195, -0.09], [1.4, 0.186, -0.075]], 3), 0.0245, { n: 12 });
  bar(pen, DARK, spline([[1.4, 0.186, -0.075], [1.2, 0.192, -0.05], [0.95, 0.21, -0.02], [0.75, 0.236, 0], [0.6, 0.275, 0]], 3), 0.024, { n: 10 });
  out.dim = null;
}

// Around each wheel, inside of its arch: black sheet, that ends at a wall
function housings(out, { side, BONE }) {
  const twin = new Twin(out, BONE.body), R = 0.328, H = KNOWN.saga.r;
  out.dim = null;
  arches.forEach((line, i) => {
    // From the sill over the wheel, and down behind the bumper: its end goes in below, and the sheet with it, or the sun shines through between them
    const x0 = KNOWN.saga.axles[i], own = [...line.map(([x, y]) => [x, y, side([x, y])[2] - 0.013]), ...(i ? [[-1.364, 0.527], [-1.398, 0.472], [-1.423, 0.426], [-1.47, 0.325]] : [[1.617, 0.47], [1.6368, 0.3945, 0.745], [1.6377, 0.39, 0.7276], [1.646, 0.316, 0.6946], [1.6466, 0.3, 0.6925], [1.6462, 0.264, 0.6866]]).map(([x, y, z = 0.748]) => [x, y, z])];
    const round = own.map(([x, y]) => { const far = Math.hypot(x - x0, y - H); return [x0 + ((x - x0) / far) * R, H + ((y - H) / far) * R]; }), deep = i ? 0.583 : 0.424;
    loft(twin, RUBBER, own.map((p, k) => [p, [...round[k], Math.min(0.742, p[2] - 0.006)], [...round[k], 0.66], [...round[k], deep]]), { closed: false, out: [0, -1, 0] });
    if (i) for (let k = 1; k < round.length; k++) twin.look(RUBBER, [[x0, H - 0.05, deep], [...round[k - 1], deep], [...round[k], deep]], [0, 0, 1]);
  });
}

// ---------- the tail ----------

// Around the lamps: thin black lines at their edges, a black frame beside the clear part, and the slanted side of the panel for the number plate
function tail(out, { rows, skin: { right }, BONE, paint }) {
  const twin = new Twin(out, BONE.body), [high, low] = [rows[29], rows[30]], col = (row, z) => { const c = z < row[1][2] ? 0 : z < row[2][2] ? 1 : 2; return mix3(row[c], row[c + 1], (z - row[c][2]) / (row[c + 1][2] - row[c][2])); };
  const on = (z, t, far = 0) => add(mix3(col(high, z), col(low, z), t), [-far, 0, 0]);
  for (const t of [0.022, 0.978]) bar(twin, TRIM, [...[0.339, 0.49, 0.635].map((z) => on(z, t, 0.0006)), ...[3, 4, 5].map((c) => { const p = mix3(high[c], low[c], t); return add(p, unit([-0.6, 0, c > 3 ? 0.8 : 0.3]), 0.0006); }), add(mix3(high[6], low[6], t), [-0.004, 0, 0.0004])], 0.0022, { n: 5 });
  bar(twin, TRIM, [on(0.6345, 0.02), on(0.6345, 0.98)], 0.0018, { n: 5 });
  const upright = (mat, places) => loft(twin, mat, places.map(([z, far]) => [on(z, 0.004, far), on(z, 0.5, far), on(z, 0.996, far)]), { closed: false, out: [-1, 0, 0] });
  out.dim = null;
  upright(TRIM, [[0.3185, 0.011], [0.321, 0.0135], [0.326, 0.0142], [0.331, 0.0128], [0.336, 0.0085], [0.3395, 0.0035]]);
  out.dim = paint;
  upright(PAINT, [[0.2935, 0.0004], [0.297, 0.0012], [0.306, 0.0058], [0.315, 0.0104], [0.3188, 0.0116]]);
  // Where the bumper leaves the body is a gap: across the back, around the corner, and on to the wheel. Behind, the bumper comes out of the wing there, further on the wing hangs over it
  const [r31, r32] = [rows[31], rows[32]], back = r31.map((p, c) => add(mix3(p, r32[c], 0.064), unit([-1, 0, c > 3 ? (c - 3) * 0.9 : 0]), 0.0004)), meet = [];
  for (let x = -1.845; x < -1.3; x = x < -1.79 ? x + 0.011 : x < -1.35 ? x + 0.05 : x + 0.0165) {
    for (let y = 0.7, z = right(x, y); y > 0.58; y -= 0.001) { const next = right(x, y - 0.001); if (next && z && Math.abs(next - z) > 0.0006) { meet.push(next > z ? [x, y - 0.0005, z + 0.0004] : [x, y - 0.0027, next + 0.0006]); break; } z = next || z; }
  }
  meet.push(add(meet.at(-1), unit(sub(meet.at(-1), meet.at(-2))), 0.0055));
  out.dim = null;
  bar(twin, MATT, [...back.slice(0, 6), ...meet], 0.0027, { n: 5, ends: true });
  // The lock of the lid
  const lock = plane(mix3(rows[27][0], rows[28][0], 0.654), RIGHT, sub(rows[27][0], rows[28][0])), lid = out.part(BONE.lid);
  turned(lid, CHROME, lock(0, 0, -0.003), lock.out, [[0, 0.0135], [0.0045, 0.0135], [0.0062, 0.0125], [0.0068, 0.0105], [0.006, 0.0092], [0.006, 0]], 24, 0);
  flat(lid, MATT, lock, 0.0033, rect(-0.0008, 0.0008, -0.005, 0.005));
}

// ---------- all of it ----------

export function dress({ out, spec, rows, skin: places, side, high, BONE }) {
  const before = out.dim, paint = () => 9; // for paint: far from any gap
  const all = { out, rows, side, skin: places, BONE, paint };
  wheels(out, spec, BONE);
  strips(all);
  flanges(all);
  out.dim = () => 0;
  around(out.part(BONE.body), [[2.142, 0, 0.5146], [2.1372, 0.16, 0.5146], [2.1235, 0.3, 0.5146], [2.106, 0.407, 0.5144], [2.071, 0.6, 0.5135], [2.0595, 0.6405, 0.513], [2.0405, 0.6775, 0.5123], [2.003, 0.7075, 0.511], [1.95, 0.729, 0.5088], [1.87, 0.7475, 0.5062], [1.73, 0.7645, 0.5025], [1.619, 0.7775, 0.5]], () => 0.0398, 1, 0.6716);
  around(out.part(BONE.body), [[-2.142, 0, 0.6126], [-2.1385, 0.2, 0.6126], [-2.132, 0.45, 0.6124], [-2.119, 0.64, 0.6112], [-2.108, 0.6775, 0.6102], [-2.086, 0.7095, 0.6085], [-2.05, 0.7345, 0.606], [-1.99, 0.7515, 0.6005], [-1.87, 0.767, 0.5905], [-1.7, 0.7735, 0.5775], [-1.52, 0.7795, 0.5685], [-1.372, 0.782, 0.562]], ([x]) => at([[-2.1, 0.0355], [-1.4, 0.0335]], x), -1, 0.668);
  front(out, all);
  nozzles(new Twin(out, BONE.bonnet), high);
  trims(out, all);
  below(out, all);
  housings(out, all);
  tail(out, all);
  out.dim = before;
}
