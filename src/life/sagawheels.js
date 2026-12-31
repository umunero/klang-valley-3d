// The wheels of the Proton Saga of 1990 on the page that shows one car: the tyre, the cover of silver plastic, the rim behind it and the brake. How rubber shines, the tread and the silver: outsidepaint.js. Only sagaskin.js loads this.
// All was measured in photos of one restored car, see docs/handover/saga.md.

import { DEEP, K, add, backwards, clamp01, mix, sub } from './carshapes.js';
import { SILVER, TYRE } from './outsidepaint.js';
import { TURN, loft, turned } from './shaping.js';

const cast = (hex) => ({ hex, kind: K.cast }), IRON = cast(0x5d5a57), DRUM = cast(0x3a3a3b), DARK = cast(0x3c3e41);
const HALF = 0.0885; // half as wide is the tyre: a 175/70 R 13, as two lists of data say. Its width is also that of the photos from behind and in front

// How far the middle of each tyre is from the middle of the car, in front and behind, measured in the photos straight from behind and in front. The silver cover stands that much further out than the rim: as far as the rubber
export const TRACK = [0.685, 0.65];
const PROUD = 0.0205;

// Places on a wheel: so far from its axle, at which angle, and so far out from the middle of its tyre
const hubOf = ({ axles, r }, i) => { const s = i % 2 ? -1 : 1, rear = i > 1 ? 1 : 0, o = [axles[rear], r, s * TRACK[rear]]; return { s, rear, o, way: [0, 0, s], on: (far, turn, d) => [o[0] + Math.cos(turn) * far, o[1] + Math.sin(turn) * far, o[2] + s * d] }; };
const WALL = [[0.0655, 0.1775], [0.0745, 0.1875], [0.0835, 0.2035], [0.0885, 0.2215], [0.0877, 0.2395], [0.0832, 0.2563], [0.0755, 0.27], [0.0655, 0.2798], [0.0545, 0.2856]];
const SLOTS = 33, BAND = 0.0172, TILT = [-13, 9, -26, 31]; // how far the band across each cover is turned, in degrees

export function wheels(out, spec, BONE) {
  for (let i = 0; i < 4; i++) {
    const hub = hubOf(spec, i), { s, rear, o, way, on } = hub, pen = out.part(BONE.wheel + i);
    // The tyre, from its inner bead over the tread to the outer one. Each place carries how far across the tyre it lies: -1 at the wall inside, 1 at the one outside
    out.dim = ([, , z]) => (Math.abs(z) - Math.abs(o[2])) / HALF;
    turned(pen, TYRE, o, way, [...WALL.filter((_, k) => k % 2 === 0).map(([d, r]) => [-d, r]), [-0.036, 0.2884], [-0.012, 0.289], [0.012, 0.289], [0.036, 0.2884], ...backwards(WALL)], 48, 0);
    cover(pen, { ...hub, o: add(o, way, PROUD), on: (far, turn, d) => on(far, turn, d + PROUD) }, (TILT[i] * Math.PI) / 180);
    // Its inner side: the rim, and in it the brake
    out.dim = ([x, y, z]) => mix(0.35, 0.72, clamp01((0.078 - Math.abs(Math.abs(z) - Math.abs(o[2]))) / 0.09));
    turned(pen, DARK, o, way, [[0.031, 0.11], [0.03, 0.135], [0.02, 0.153], [-0.012, 0.1575], [-0.05, 0.1665], [-0.0665, 0.1725], [-0.0725, 0.181], [-0.0705, 0.1838], [-0.062, 0.1775]], 32, 0);
    if (rear) turned(pen, DRUM, o, way, [[-0.07, 0.03], [-0.04, 0.036], [-0.0285, 0.045], [-0.0285, 0.114], [-0.022, 0.119, 1], [-0.022, 0.1255, 1], [0.03, 0.128]], 28, true);
    else {
      turned(pen, IRON, o, way, [[-0.07, 0.022], [-0.05, 0.032], [-0.03, 0.04], [-0.024, 0.064], [-0.013, 0.07, 1], [-0.013, 0.115, 1], [0.004, 0.115, 1]], 28, true);
      turned(pen, DRUM, o, way, [[0.004, 0.115], [0.004, 0.07, 1], [0.03, 0.07]], 28, 0);
    }
    out.dim = null;
  }
}

// The cover of silver plastic: a round ring 17 mm wide, 33 slots inside of it with thin ribs, and a smooth lid with a shallow band across it that ends in one dark notch
function cover(pen, { s, o, way, on }, tilt) {
  const lathe = (mat, line, n = 66) => turned(pen, mat, o, way, line, n, 0), R = 0.1455, step = TURN / SLOTS;
  lathe(SILVER, [[0.041, 0.1812], [0.0628, 0.1812], [0.0674, 0.1802], [0.0693, 0.178], [0.0697, 0.1748], [0.0692, 0.17], [0.0682, 0.1658], [0.0662, 0.1638], [0.061, 0.1629], [0.0465, 0.162]]);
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
