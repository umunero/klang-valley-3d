// The dashboard of the first Proton Saga whose parts move: its padding, the instruments, the vents, heater and radio, the glove box, and the steering wheel with what stands behind it.
// It follows photos of a restored one from 1990, see docs/handover/saga.md. The places of its parts were measured in three of them: the radio has a known size, so it says how far apart everything is.
// Only sagacabin.js loads this. Places are those of the car: x forward, y up, z to the right, the side of the driver. What stands there knows nothing of brands: all words are left out.

import { K, PART, add, dot, mix, soft, sub } from './carshapes.js';
import { hardOf, hideOf } from './cabinpaint.js';
import { around } from './sagalight.js';
import { LEFT, RIGHT, TURN, UP, arcs, arrow, bar, bezel, bolster, dots, flat, hoop, loft, panel, pebble, pierced, plane, rect, shrink, spline, stroke, turned, write } from './shaping.js';

const PAD = hideOf(0x464544), TRIM = hardOf(0x434241), DARK = hardOf(0x1f2226), SOOT = hardOf(0x18191b), COATED = hardOf(0x101113), BROWN = hardOf(0x3f3b36), COLUMN = hardOf(0x353230);
const HOLE = { hex: 0x030303, kind: K.trim }, GLASSY = hardOf(0x0b0c0d), STEEL = { hex: 0xaeb1b1, kind: K.cast }, MILK = hardOf(0xd9d7cc);
const MARKS = { hex: 0xe8ecdf, kind: K.lit }, HOT = { hex: 0xc23a22, kind: K.lit }, NEEDLE = { hex: 0xe07a1c, kind: K.lit }; // these shine at night while the lamps are on
export const HUB = [0.385, 0.853, 0.335], TILT = 0.482; // the middle of the steering wheel, and how far it leans back

const across = (a, b, step) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };
const blend = (a, b, t) => a.map((p, i) => p.map((v, k) => mix(v, b[i][k], t)));

// ---------- the padding ----------

// Its outlines, from behind over the top and the front to below: the beam from door to door, the box with the two vents that stands out of its middle, and what is left of it under the instruments
const form = (list) => arcs(list, 5, [2, 4, 2, 1]);
const BEAM = form([[0.8, 0.85], [0.681, 0.85, 0.022], [0.632, 0.744, 0.02], [0.8, 0.739]]), BOX = form([[0.8, 0.857], [0.591, 0.857, 0.016], [0.565, 0.7765, 0.014], [0.8, 0.745]]), LOW = form([[0.8, 0.785], [0.652, 0.785, 0.008], [0.632, 0.744, 0.02], [0.8, 0.739]]);
// The planes on which the vents lie, and each vent: [from, to, below, above] on that plane, its windows, and where its slider stands
const FRONT = plane([0.6572, 0.801, 0], RIGHT, [0.4623, 1, 0]), MIDDLE = plane([0.577, 0.8175, 0], RIGHT, [0.323, 1, 0]);
const VENTS = [
  { on: FRONT, frame: [0.545, 0.6585, -0.0356, 0.0356], windows: [[0.5515, 0.632]], slide: 0.6445 }, { on: FRONT, frame: [-0.6585, -0.545, -0.0356, 0.0356], windows: [[-0.632, -0.5515]], slide: -0.6445 },
  { on: MIDDLE, frame: [-0.102, 0.102, -0.0285, 0.0285], windows: [[-0.0955, -0.0105], [0.0105, 0.0955]], slide: 0 },
];
const near = (z) => soft(0.5, 0.67, Math.abs(z)); // at both ends the upper part comes closer, as the windscreen does
// The padding has a hole behind each vent. All three outlines have five places on their front, 7 to 11: those in the middle go to the edges of the hole, and what lies between them is left out there.
const holeOf = ({ on, frame: [u0, u1, v0, v1] }) => ({ z: [u0 + 0.0026, u1 - 0.0026], y: [on(0, v1 - 0.0045)[1], on(0, v0 + 0.0045)[1]] });
const [RIGHT_HOLE, LEFT_HOLE, MIDDLE_HOLE] = VENTS.map(holeOf);
const cut = (ring, [high, low]) => { const [a, b] = [ring[7], ring[11]], at = (y) => [mix(a[0], b[0], (a[1] - y) / (a[1] - b[1])), y]; return ring.map((p, i) => (i === 8 ? at(high) : i === 9 ? at((high + low) / 2) : i === 10 ? at(low) : p)); };
const open = (z, i) => ((i === 8 || i === 9) && [RIGHT_HOLE, LEFT_HOLE, MIDDLE_HOLE].some(({ z: [a, b] }) => z > a && z < b) ? null : PAD);
function padding(pen, wide, sill) {
  const sides = cut(BEAM, RIGHT_HOLE.y), centre = cut(BOX, MIDDLE_HOLE.y), [l0, l1] = LEFT_HOLE.z, [m0, m1] = MIDDLE_HOLE.z, [r0, r1] = RIGHT_HOLE.z;
  bolster(pen, PAD, (z) => blend(sides, centre, soft(-0.153, -0.119, z)), [-wide, ...across(l0, l1, 0.055), ...across(l1, -0.17, 0.055).slice(1), -0.153, -0.147, -0.141, -0.135, -0.129, -0.119, ...across(m0, m1, 0.05), 0.134], [0.014, 0.013], { of: open });
  bolster(pen, PAD, LOW, across(0.1, 0.55, 0.06), 0);
  bolster(pen, PAD, sides, [0.535, ...across(r0, r1, 0.055), wide], [0, 0.014], { of: open });
  // Above it, up to the windscreen: flat on top, and slanting down to the slot in front. The instruments stand in its way: behind them it is only a strip along the glass.
  const end = wide - 0.006, glass = (z) => { const [x, y] = sill(z); return x - (0.907 - y) * 1.437 - 0.002; };
  const upper = (z) => { const k = near(z), front = 0.812 - 0.03 * k, back = Math.max(glass(z), front + 0.004); return arcs([[back, 0.884], [back, 0.907], [front, 0.9055, 0.013], [0.772 - 0.014 * k, 0.8755, 0.008], [0.782 - 0.014 * k, 0.867], [Math.min(0.815, back - 0.001), 0.867]], 4, [1, 3, 3, 1, 1, 1]); };
  bolster(pen, PAD, upper, [...across(-end, -0.52, 0.03), ...across(-0.46, 0.118, 0.058)], [0.005, 0]);
  bolster(pen, PAD, upper, across(0.524, end, 0.03), [0, 0.005]);
  loft(pen, PAD, across(0.1, 0.54, 0.055).map((z) => [[0.83, 0.9], [0.838, 0.907], [Math.max(0.845, glass(z)), 0.907]].map(([x, y]) => [x, y, z])), { closed: false, out: UP });
  for (const s of [-1, 1]) bolster(pen, PAD, arcs([[0.8, 0.88], [0.758, 0.88], [0.7465, 0.848], [0.8, 0.848]], 1, [1, 2, 1, 1]), s < 0 ? [-end, -end + 0.016] : [end - 0.016, end], 0.005);
  flat(pen, HOLE, plane([0.838, 0.9067, -0.2], RIGHT, [1, 0.015, 0]), 0.0006, panel(-0.16, 0.16, -0.0035, 0.0035, 0.0034, { n: 2, across: 3 })); // the slot for the warm air, close to the glass
  // The long slot between both, with two fins in it and short uprights
  for (const [z0, z1] of [[-end + 0.013, 0.12], [0.52, end - 0.013]]) {
    const list = across(z0, z1, 0.05), deep = (k, x, y) => list.map((z) => [x - 0.014 * near(z) + k, y, z]), line = (x, y) => deep(0, x, y);
    pen.look(HOLE, [[0.795, 0.846, z0], [0.795, 0.846, z1], [0.795, 0.872, z1], [0.795, 0.872, z0]], [-1, 0, 0]);
    for (const [x, y] of [[0.7685, 0.8562], [0.7745, 0.8612]]) loft(pen, SOOT, [deep(0.02, x, y + 0.0004), deep(0.001, x, y + 0.0008), line(x, y), deep(0.001, x, y - 0.0008), deep(0.02, x, y - 0.0004)], { closed: false, out: [-1, 0, 0] });
    const outer = z0 < 0 ? 0 : list.length - 1, s = z0 < 0 ? -1 : 1, low = line(0.7625, 0.8515), high = line(0.7805, 0.8662), turn = [1, 2, 3, 4, 5].map((k) => { const a = (k / 6 - 0.5) * Math.PI, h = (Math.sin(a) + 1) / 2; return [mix(0.7625, 0.7805, h) - 0.014 * near(list[outer]), mix(0.8515, 0.8662, h), list[outer] + s * Math.cos(a) * 0.007]; });
    if (s < 0) { low.reverse(); high.reverse(); }
    bar(pen, SOOT, [...low, ...turn, ...high.reverse()], 0.0014, { n: 5 });
    for (let z = z0 + 0.1; z < z1 - 0.03; z += 0.165) pen.look(SOOT, [[0.7665, 0.853, z - 0.0007], [0.7665, 0.853, z + 0.0007], [0.777, 0.865, z + 0.0007], [0.777, 0.865, z - 0.0007]], [-1, 0.6, 0]);
  }
  // Its back, seen when the car is taken apart
  pen.look(SOOT, [[0.8, 0.739, -wide + 0.002], [0.8, 0.739, wide - 0.002], [0.815, 0.885, wide - 0.012], [0.815, 0.885, -wide + 0.012]], [1, 0, 0]);
}

// ---------- the instruments ----------

// The face of the dark frame and the plate with the dials: how far forward each is at a height. Both lean back.
const face = (y) => 0.645 + (y - 0.817) * 0.354, board = (y) => 0.78 + (y - 0.789) * 0.421, LEAN = Math.hypot(1, 0.354);
// An outline of four corners at such a plane: its lower corners, its upper ones, from below to above, and how round both are
const quad = (l0, r0, l1, r1, y0, y1, low, high, x) => arcs([[l0, y0, low], [r0, y0, low], [r1, y1, high], [l1, y1, high]], 5, [5, 3, 6, 3]).map(([z, y]) => [x(y), y, z]);
export const DIALS = { speed: [0.246, 0.821], turns: [0.379, 0.821], fuel: [0.156, 0.8155], heat: [0.464, 0.8155] }; // their middles: z, y
export const dialAt = (z, y) => [board(y), y, z];
function binnacle(pen, sill) {
  const deep = (t) => quad(mix(0.1295, 0.136, t), mix(0.4925, 0.494, t), mix(0.1445, 0.142, t), mix(0.483, 0.484, t), mix(0.8185, 0.7885, t), mix(0.9305, 0.885, t), 0.0055, 0.009, (y) => mix(face(y) + 0.004, board(y), t));
  const outer = (d, up, x) => quad(0.0755 - d, 0.5715 + d, 0.1005 - d, 0.545 + d, 0.7965, 0.9425 + up, 0.006, 0.06, x), at = (far) => (y) => face(y) + (far < 0 ? far * soft(0.8, 0.86, y) : far);
  const frame = [deep(1), deep(0.66), deep(0.33), deep(0), quad(0.1282, 0.4938, 0.1432, 0.4843, 0.8172, 0.9318, 0.0068, 0.0103, at(0.0009)), quad(0.1262, 0.4958, 0.1412, 0.4863, 0.8152, 0.9338, 0.0088, 0.0123, at(0))];
  // From the edge of the dark frame a padded hood goes over the instruments and down along the windscreen, a finger below the glass
  const clear = ([x, y, z]) => { const [gx, gy] = sill(z), most = gy + (gx - x) * 0.69 - 0.012; return [x, (y + most) / 2 - Math.hypot((y - most) / 2, 0.004), z]; };
  const hood = [outer(0, 0, at(0)), outer(0.0012, 0.0012, at(0.0035)), outer(0.0024, 0.0024, at(0.0005)), outer(0.004, 0.008, at(-0.0045)), outer(0.0062, 0.0165, at(-0.005)), outer(0.008, 0.0235, at(0.0015)), outer(0.0092, 0.0275, at(0.013)), outer(0.0098, 0.0285, at(0.032)), outer(0.0098, 0.0265, at(0.06)), outer(0.0095, 0.0195, at(0.09)), outer(0.009, 0.006, at(0.118)), outer(0.008, -0.018, at(0.146)), outer(0.007, -0.05, at(0.168))];
  loft(pen, DARK, [...frame, ...hood.slice(0, 2)]);
  loft(pen, PAD, hood.slice(2).map((ring, i) => (i < 4 ? ring : ring.map(clear))), { of: (_, i) => (i >= 5 && i < 10 ? SOOT : PAD) });
  // The light edge below the window
  const on = plane([face(0.806), 0.806, 0], RIGHT, [0.354, 1, 0]);
  pebble(pen, DARK, on, panel(0.128, 0.494, -0.0085, 0.0062, 0.003, { n: 3, across: 6 }), [[0, -0.001], [0, 0.0026], [0.0008, 0.0042], [0.0028, 0.005]]);
  // The plate, and what is painted on it
  const plate = deep(1);
  loft(pen, GLASSY, [plate, plate.map(() => [board(0.84), 0.84, 0.31])], { out: [-1, 0, 0] });
  dials(pen, plane([board(0.821), 0.821, 0], RIGHT, [0.421, 1, 0]));
  // Two switches at each side, with a field of small hollows on which a finger does not slip
  const col = plane([face(0.817), 0.817, 0], RIGHT, [0.354, 1, 0]), up = (y) => (y - 0.817) * LEAN;
  for (const [z0, z1, y0, y1, sign] of [[0.0965, 0.1285, 0.885, 0.9165, 'fan'], [0.0885, 0.1205, 0.8335, 0.866, null], [0.4965, 0.529, 0.885, 0.9165, 'glass'], [0.5005, 0.5325, 0.8335, 0.866, 'warn']]) {
    const [a, b, c, d] = [z0, z1, up(y0), up(y1)], u = (a + b) / 2;
    flat(pen, HOLE, col, 0.0004, panel(a - 0.0012, b + 0.0012, c - 0.0012, d + 0.0012, 0.003, { n: 2 }));
    pebble(pen, DARK, col, panel(a, b, c, d, 0.0024, { n: 2, up: 2, across: 2 }), [[0, 0], [0, 0.0032], [0.0007, 0.0046], [0.0022, 0.0054]]);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if (!sign || i < 2 || i === 4) flat(pen, HOLE, col, 0.0056, dots(mix(a, b, (j + 0.75) / 4.5), mix(c, d, (i + 0.8) / 5.5), 0.00105, 6));
    const v = mix(c, d, 0.64);
    if (sign === 'warn') stroke(pen, MARKS, col, 0.0057, [[u - 0.0052, v - 0.004], [u + 0.0052, v - 0.004], [u, v + 0.005]], 0.0013, true);
    if (sign === 'glass') { stroke(pen, MARKS, col, 0.0057, [[u - 0.0055, v - 0.004], [u + 0.0055, v - 0.004], [u + 0.0066, v + 0.0042], [u - 0.0066, v + 0.0042]], 0.0009, true); for (const w of [-0.0028, 0, 0.0028]) stroke(pen, MARKS, col, 0.0057, [[u + w, v - 0.0024], [u + w, v + 0.0026]], 0.0009); }
    if (sign === 'fan') for (const t of [0.6, 2.7, 4.8]) flat(pen, MARKS, col, 0.0057, dots(u + Math.cos(t) * 0.0029, v + Math.sin(t) * 0.0029, 0.0023, 8));
  }
  pebble(pen, DARK, col, panel(0.4995, 0.534, up(0.8085), up(0.8295), 0.0024, { n: 2 }), [[0, 0], [0, 0.0016], [0.0012, 0.0028]]);
}
// Speed and turns with a round scale of dots, beside them petrol and heat. All needles rest: nothing runs.
function dials(pen, on) {
  const v0 = -0.034, ring = (u, v, r, n = 40) => dots(u, v, r, n).map(([a, b]) => [a, Math.max(b, v0)]), to = (u, r, t) => [u + Math.cos(t) * r, Math.sin(t) * r], INK = { hex: 0x050607, kind: K.trim };
  for (let i = 0; i < 9; i++) { const v = -0.028 + i * 0.0108; stroke(pen, { hex: 0x191c1f, kind: K.trim }, on, 0.0003, [[0.14 + i * 0.0006, v], [0.488 - i * 0.0008, v]], 0.0005); }
  const [a, b] = [DIALS.speed[0], DIALS.turns[0]];
  for (const u of [a, b]) flat(pen, INK, on, 0.0006, ring(u, 0, 0.0635));
  const scale = (u, n, from, step, small, red, names) => {
    for (let i = 0; i <= n; i++) {
      const t = from - i * step, mat = i >= red ? HOT : MARKS;
      flat(pen, mat, on, 0.0009, dots(...to(u, 0.0592, t), 0.00125, 6));
      if (i < n) for (let k = 1; k < small; k++) flat(pen, i + k / small > red ? HOT : MARKS, on, 0.0009, dots(...to(u, 0.0592, t - (step * k) / small), 0.0005, 4));
      if (names(i) !== null) write(pen, MARKS, on, 0.0009, ...to(u, 0.0492, t), 0.0058, names(i));
    }
  };
  scale(a, 7, Math.PI * 0.985, 0.409, 6, 99, (i) => (i ? i * 20 : null));
  scale(b, 8, Math.PI * 0.978, 0.4615, 5, 6, (i) => i || null);
  stroke(pen, MARKS, on, 0.0009, [[a, 0.012], [a, 0.041]], 0.0006);
  stroke(pen, MARKS, on, 0.0009, [[b + 0.002, 0.012], [b + 0.002, 0.041]], 0.0006);
  stroke(pen, MARKS, on, 0.0009, [[b, -0.012], [b, -0.0325]], 0.0006);
  stroke(pen, MARKS, on, 0.0009, [[b + 0.012, 0], [b + 0.048, 0]], 0.0006);
  // How far the car went: six white numbers in a small window
  flat(pen, HOLE, on, 0.0009, rect(a - 0.0265, a + 0.0205, 0.0072, 0.0152));
  [...'048215'].forEach((n, i) => write(pen, MARKS, on, 0.0012, a - 0.0225 + i * 0.0078, 0.0112, 0.0046, n));
  const needle = (u, t, long, tail, wide) => { const c = Math.cos(t), s = Math.sin(t), at = (q, w) => [u + c * q - s * w, s * q + c * w]; flat(pen, NEEDLE, on, 0.0052, [at(-tail, -wide), at(long, -wide * 0.55), at(long, wide * 0.55), at(-tail, wide)]); };
  for (const [u, t] of [[a, Math.PI * 0.985], [b, Math.PI * 0.978]]) {
    turned(pen, INK, on(u, 0, 0.0006), on.out, [[0, 0.0088], [0.0026, 0.0082], [0.0038, 0.006], [0.0039, 0]], 16, 0);
    needle(u, t, 0.0575, 0.012, 0.0011);
  }
  for (const [[u, y], left, right, mark] of [[DIALS.fuel, 'E', 'F', 1], [DIALS.heat, 'C', 'H', 0]]) {
    const v = y - 0.821;
    flat(pen, INK, on, 0.0006, ring(u, v, 0.0235, 28));
    hoop(pen, { hex: 0x1d2023, kind: K.trim }, on, 0.0008, u, v, 0.0229, 0.0237, 28);
    stroke(pen, MARKS, on, 0.0009, [[u - 0.0145, v + 0.0005], [u - 0.0165, v + 0.007], [u + 0.0165, v + 0.007], [u + 0.0145, v + 0.0005]], 0.0015);
    if (!mark) stroke(pen, HOT, on, 0.0011, [[u + 0.0145, v + 0.0005], [u + 0.0162, v + 0.0062]], 0.0018);
    write(pen, MARKS, on, 0.0009, u - 0.0155, v + 0.0118, 0.0046, left);
    write(pen, MARKS, on, 0.0009, u + 0.0155, v + 0.0118, 0.0046, right);
    flat(pen, NEEDLE, on, 0.0014, [[u - 0.0122, v - 0.0098], [u - 0.0098, v - 0.0088], [u - 0.0158, v + 0.0048], [u - 0.0171, v + 0.0043]]);
    stroke(pen, MARKS, on, 0.0009, mark ? [[u - 0.0024, v - 0.0145], [u - 0.0024, v - 0.0085], [u + 0.0018, v - 0.0085], [u + 0.0018, v - 0.0145]] : [[u, v - 0.0145], [u, v - 0.008]], 0.0011, !!mark);
  }
  // The arrows of the blinkers, dark now
  for (const [u, s] of [[0.2975, -1], [0.3355, 1]]) arrow(pen, { hex: 0x35403a, kind: K.trim }, on, 0.0009, u, 0.047, s, 0.0075);
}

// ---------- the vents ----------

// One or two windows with slats in a frame, beside them a slider that shuts them. The windows are real holes: behind the slats stand uprights, and it gets dark there.
function vent(pen, { on, frame: [u0, u1, v0, v1], windows, slide }) {
  const { dim } = pen, up = sub(on(0, 1), on(0, 0)), back = (v) => v.map((q) => -q), RIM = 0.0048, DEEP = 0.026, FLAT = -0.0006, low = v0 + 0.0128, high = v1 - 0.0062, u2 = u0 + RIM - 0.001, u3 = u1 - RIM + 0.001;
  pen.dim = (p, way) => 1 - (1 - dim(p, way)) * Math.exp(Math.min(0, dot(sub(p, on(0, 0)), on.out) + 0.002) / 0.009);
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
    for (const [i, t] of [0.27, 0.53, 0.79].entries()) { const v = mix(high, low, t); blade(a, b, v, 1); if (i === 1) for (const at of [0.02, 0.8]) blade(mix(a, b, at), mix(a, b, at + 0.17), v, 1.5); }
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
  const wall = plane([0.6345, 0.675, 0], RIGHT, [0.03, 1, 0]), low = -0.086;
  pebble(pen, BROWN, wall, panel(-0.131, 0.131, 0.0012, 0.095, 0.004, { across: 6, up: 2 }), [[0, -0.16], [0, -0.002], [0.0008, -0.0004], [0.0024, 0]]);
  pebble(pen, BROWN, wall, arcs([[-0.131, low, 0.013], [-0.1075, low, 0.003], [-0.1075, -0.0635, 0.003], [0.106, -0.0635, 0.003], [0.106, low, 0.003], [0.131, low, 0.013], [0.131, -0.0012, 0.004], [-0.131, -0.0012, 0.004]], 3, [1, 1, 6, 1, 1, 2, 6, 2]), [[0, -0.16], [0, -0.0014], [0.0008, 0.0004], [0.0022, 0.001]], { lid: false });
  for (const pts of [[[-0.1288, low + 0.0022], [-0.1097, low + 0.0022], [-0.1097, -0.0613], [-0.1097, -0.0034], [-0.1288, -0.0034]], [[0.1082, low + 0.0022], [0.1288, low + 0.0022], [0.1288, -0.0034], [0.1082, -0.0034], [0.1082, -0.0613]], ...[-0.1097, -0.055, 0, 0.055].map((u, i, all) => rect(u, all[i + 1] ?? 0.1082, -0.0613, -0.0034))]) flat(pen, BROWN, wall, 0.001, pts);
  heater(pen, plane([0.6302, 0.716, 0], RIGHT, [0.057, 1, 0]));
  radio(pen, plane([0.623, 0.6475, 0], RIGHT, [0.04, 1, 0]));
  // The ash tray with its rounded front, a post, and the lighter in the dark beside it
  const tray = plane([0.633, 0.601, 0], RIGHT, [0.03, 1, 0]);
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
  const on = plane([0.792, 0.8905, 0], RIGHT, [0.04, 0.03, 0]);
  pebble(pen, DARK, on, panel(-0.0585, 0.0585, -0.0195, 0.0195, 0.0035, { n: 3, across: 4 }), [[0, -0.004], [0, 0.0014], [0.0012, 0.0026], [0.0032, 0.0028]]);
  for (const v of [0.0068, -0.0052]) pebble(pen, SOOT, on, box(-51, -45.5, v * 1000 - 1.7, v * 1000 + 1.7, 0.8), [[0, 0.002], [0, 0.0038], [0.0006, 0.0044]]);
  const window = (d, far) => arcs([[-0.0385 + d, -0.0115 + d, 0.001], [0.051 - d, -0.0115 + d, 0.001], [0.051 - d, 0.0125 - d, 0.001], [-0.0325 + d, 0.0125 - d, 0.001]], 1).map(([u, v]) => on(u, v, far));
  loft(pen, SOOT, [window(0, 0.0032), window(0.0012, 0.0032), window(0.004, 0.003)], { out: on.out });
  flat(pen, GLASSY, on, 0.0031, arcs([[-0.0345, -0.0075], [0.047, -0.0075], [0.047, 0.0085], [-0.0295, 0.0085]], 1));
}
function gloveBox(pen, wide) {
  const on = plane([0.71, 0.6475, 0], RIGHT, [-0.345, 1, 0]), end = -wide + 0.004;
  // Its body goes on below the beam, dark and a little smaller than the lid
  pebble(pen, COLUMN, on, arcs([[end, -0.095, 0.045], [-0.152, -0.0755, 0.014], [-0.152, 0.1], [end, 0.1]], 5, [6, 2, 1, 2]), [[0, -0.11], [0, -0.0045], [0.0018, -0.0014], [0.005, 0]]);
  const lid = arcs([[-0.6555, -0.0835, 0.036], [-0.2025, -0.0625, 0.012], [-0.1995, 0.0825, 0.004], [-0.6555, 0.0825, 0.004]], 5, [8, 3, 8, 3]);
  flat(pen, HOLE, on, 0.0004, shrink(lid, -0.0016));
  // The latch: a flap, and below it a real hollow for the fingers
  const u0 = -0.4735, u1 = -0.3775, v0 = 0.0055, v1 = 0.066, TOP = 0.0074;
  pebble(pen, PAD, on, lid, [[0, 0.0006], [0, 0.0034], [0.0009, 0.0056], [0.0024, 0.0069], [0.0039, TOP]], { lid: false });
  pierced(pen, PAD, on, TOP, shrink(lid, 0.0039), [u0 + 0.0016, u1 - 0.0016, v0 + 0.0016, v1 - 0.0016]);
  pebble(pen, TRIM, on, panel(u0, u1, v0, v1, 0.0036, { n: 3 }), [[0, TOP - 0.001], [0, TOP + 0.0008], [0.0006, TOP + 0.0016], [0.0016, TOP + 0.0016], [0.0024, TOP + 0.0006], [0.0026, 0.0012]], { lid: SOOT });
  pebble(pen, TRIM, on, panel(u0 + 0.0036, u1 - 0.0036, 0.0325, 0.0625, 0.0032, { n: 2, across: 3 }), [[0.0004, 0.0012], [0, 0.003], [0, TOP + 0.001], [0.001, TOP + 0.0024], [0.003, TOP + 0.0028]]);
  flat(pen, TRIM, on, 0.0016, rect(u0 + 0.006, u1 - 0.006, 0.01, 0.017));
}
function lower(pen, wide) {
  // Three bands one below the other, the middle one a little further out
  const line = (z) => { const k = 0.004 * soft(0.12, 0.16, z); return arcs([[0.8, 0.75], [0.7045, 0.75], [0.7125 - k, 0.7225, 0.002], [0.7095, 0.7195, 0.002], [0.7285, 0.6655, 0.003], [0.7335, 0.6615, 0.002], [0.773, 0.5385, 0.012], [0.8, 0.533]], 2, [1, 1, 1, 2, 1, 5, 1, 1]); };
  bolster(pen, COLUMN, line, across(0.133, wide - 0.002, 0.045), 0.0018);
  const mid = plane([0.719, 0.6925, 0], RIGHT, [-0.352, 1, 0]), low = plane([0.7535, 0.5995, 0], RIGHT, [-0.321, 1, 0]);
  // A dark plate with a bright knob at the door, a round black knob beside the lock
  bezel(pen, SOOT, mid, panel(0.6145, 0.6675, -0.0175, 0.0175, 0.003, { n: 2 }), 0.0022, 0.0028, 0.0008, SOOT);
  turned(pen, STEEL, mid(0.6455, 0.0005, 0), mid.out, [[0, 0.0105], [0.0062, 0.0105], [0.0084, 0.0096], [0.0092, 0.0078], [0.0084, 0.0058], [0.0084, 0]], 24, 0);
  stroke(pen, HOLE, mid, 0.0088, [[0.6425, 0.0035], [0.6485, -0.0025]], 0.0014);
  turned(pen, SOOT, mid(0.47, 0.012, 0), mid.out, [[0, 0.0158], [0.0022, 0.0158], [0.0034, 0.0148], [0.0036, 0.0128], [0.0125, 0.0118], [0.0142, 0.0106], [0.0146, 0.0085], [0.0146, 0]], 24, 0);
  // The handle that opens the bonnet, and the panel with many small holes before the loudspeaker
  pebble(pen, SOOT, low, panel(0.4445, 0.4935, 0.027, 0.05, 0.004, { n: 3, across: 2 }), [[0, -0.001], [0, 0.0025], [0.0012, 0.0036]]);
  pebble(pen, COLUMN, low, panel(0.4465, 0.4915, 0.0355, 0.0485, 0.0037, { n: 2 }), [[0, 0.002], [0, 0.0125], [0.0014, 0.0142], [0.0035, 0.0146]]);
  pebble(pen, COLUMN, low, panel(0.537, 0.6735, -0.0555, 0.0535, 0.007, { n: 3, across: 3, up: 3 }), [[0, -0.001], [0, 0.0018], [0.0008, 0.0028], [0.0024, 0.0032]]);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) flat(pen, HOLE, low, 0.0034, dots(0.5585 + j * 0.0074, -0.0375 + i * 0.0088, 0.0018, 5));
}

// ---------- behind the steering wheel ----------

const AXIS = [Math.cos(TILT), -Math.sin(TILT), 0], back = (far) => add(HUB, AXIS, far);
function column(pen) {
  // A cover of two halves around the column, with the lock at its right side
  const at = (far) => { const o = back(far); return (u, v) => add(add(o, [Math.sin(TILT), Math.cos(TILT), 0], v), RIGHT, u); }, ring = (far, w, low, high, r) => panel(-w, w, low, high, r, { n: 4 }).map(([u, v]) => at(far)(u, v));
  pen.dim = around(add(back(0.13), [0, 0.02, 0]), 0.03);
  loft(pen, COLUMN, [ring(0.05, 0.026, -0.026, 0.026, 0.02), ring(0.05, 0.036, -0.036, 0.034, 0.02), ring(0.056, 0.0395, -0.0405, 0.0365, 0.018), ring(0.12, 0.043, -0.046, 0.039, 0.018), ring(0.2, 0.045, -0.05, 0.04, 0.018), ring(0.33, 0.046, -0.054, 0.04, 0.018)]);
  stroke(pen, HOLE, Object.assign((u, v, c) => at(u)(0.0432 + (u - 0.12) * 0.022 + c, v), { out: RIGHT }), 0.0006, [[0.06, 0.004], [0.3, 0.004]], 0.0012);
  const lock = add(back(0.2), [0, -0.004, 0.043]), way = [-0.8, 0.18, 0.57];
  turned(pen, COLUMN, add(lock, way, -0.03), way, [[0, 0.0265], [0.049, 0.026], [0.0535, 0.0245], [0.0545, 0.0225]], 24, 0);
  turned(pen, STEEL, add(lock, way, 0.0235), way, [[0, 0.0228], [0.0012, 0.0218], [0.001, 0.0172], [-0.0012, 0.0166]], 24, 0);
  turned(pen, COATED, add(lock, way, 0.022), way, [[0, 0.0168], [0.0022, 0.0162], [0.003, 0.0135], [0.003, 0]], 20, 0);
  const key = plane(add(lock, way, 0.025), [-0.58, 0, -0.81], way);
  pebble(pen, STEEL, key, rect(-0.0042, 0.0042, -0.002, 0.012), [[0, -0.0011], [0, 0.0011]], { back: true });
  pebble(pen, SOOT, key, panel(-0.0115, 0.0115, 0.0085, 0.032, 0.0065, { n: 3 }), [[0.0012, -0.0036], [0, -0.0022], [0, 0.0022], [0.0012, 0.0036]], { back: true });
  // The stalks: left a flat broad one for the wipers, right one for the lamps, thicker towards its end
  const lever = (list, mat) => { const line = spline(list, 3); loft(pen, mat, line.map(([x, y, z, wide, thick], i) => {
    const [a, b] = [line[Math.min(i + 1, line.length - 1)], line[Math.max(0, i - 1)]], l = Math.hypot(a[2] - b[2], a[1] - b[1]), n = [(a[2] - b[2]) / l, -(a[1] - b[1]) / l], s = Math.sign(n[0]) || 1;
    return panel(-wide / 2, wide / 2, -thick / 2, thick / 2, Math.min(wide, thick) * 0.42, { n: 2 }).map(([p, q]) => [x - q, y + n[0] * s * p, z + n[1] * s * p]);
  })); };
  pen.dim = around([0.51, 0.82, 0.2], 0.02);
  lever([[0.507, 0.792, 0.3, 0.01, 0.009], [0.508, 0.807, 0.25, 0.012, 0.0092], [0.514, 0.822, 0.208, 0.0165, 0.0098], [0.529, 0.842, 0.16, 0.0225, 0.0104], [0.5385, 0.8525, 0.134, 0.0205, 0.0098], [0.541, 0.8553, 0.1265, 0.0185, 0.008], [0.5412, 0.8556, 0.1258, 0.004, 0.002]], COATED);
  const mark = plane([0.5288, 0.842, 0.16], [0, -0.4, 0.92], [0, 0.92, 0.4]);
  for (let i = 0; i < 4; i++) stroke(pen, MILK, mark, 0.0056, [[0.002 + i * 0.0052, -0.008], [0.0035 + i * 0.0052, 0.001]], 0.0009);
  stroke(pen, MILK, mark, 0.0056, dots(-0.0165, 0.0005, 0.0036, 8).filter(([, v]) => v > -0.002), 0.0009);
  pen.dim = around([0.51, 0.82, 0.47], 0.02);
  lever([[0.507, 0.793, 0.37, 0.0098, 0.009], [0.509, 0.798, 0.41, 0.011, 0.0098], [0.518, 0.8045, 0.448, 0.0175, 0.0145], [0.527, 0.809, 0.476, 0.0222, 0.019], [0.531, 0.8108, 0.488, 0.0228, 0.0205]], COATED);
  const tip = [0.531, 0.8108, 0.488], out = [0.36, 0.14, 0.92];
  turned(pen, SOOT, tip, out, [[-0.001, 0.0112], [0.0006, 0.0118], ...Array.from({ length: 6 }, (_, i) => [[0.002 + i * 0.0032, 0.0118], [0.0034 + i * 0.0032, 0.0112]]).flat(), [0.0225, 0.0118], [0.026, 0.0106], [0.0272, 0.0085], [0.0274, 0]], 20, 0);
  const sign = plane([0.5185, 0.805, 0.45], [0.2, 0.12, 0.97], [0, 0.97, -0.12]);
  for (const [u, s] of [[-0.0125, -1], [-0.0055, 1]]) arrow(pen, MILK, sign, 0.0075, u, 0, s, 0.003);
  for (const v of [-0.0052, 0, 0.0052]) flat(pen, MILK, sign, 0.0088, dots(0.0085, v, 0.0011, 6));
}

const RIM_SKIN = hideOf(0x4c4847), SPOKES = hardOf(0x565150), FRAME = { hex: 0x9fa3a5, kind: K.cast }, PLATE = hardOf(0x0a1322); // it is browner than the dashboard
// The steering wheel, with a thick grained rim. In its middle an upright bar, higher than what lies beside it: two broad spokes that begin upright and sweep out to eight and four o'clock.
// Places on it: to the right, up, and towards the driver.
export function wheel(pen) {
  const on = (u, v, w = 0) => [HUB[0] + Math.sin(TILT) * v - Math.cos(TILT) * w, HUB[1] + Math.cos(TILT) * v + Math.sin(TILT) * w, HUB[2] + u], RIM = 0.1748, THICK = 0.014;
  pen.part(PART.steering, ...HUB);
  // At ten and two o'clock the rim has a hump inside, for the thumbs
  const hump = (t) => [0.39, Math.PI - 0.39].reduce((s, m) => { const d = (m < 1.5 ? t - m : m - t); return s + (d < 0 ? soft(-0.075, 0, d) : 1 - soft(0, 0.17, d)); }, 0), many = 84;
  const around0 = Array.from({ length: many + 1 }, (_, i) => { const t = ((i % many) / many) * TURN - Math.PI / 2, h = hump(((t + TURN) % TURN)); return Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * TURN, c = Math.cos(a), r = RIM + c * THICK - (c < 0 ? 0.0078 * h * c * c : 0); return on(Math.cos(t) * r, Math.sin(t) * r, Math.sin(a) * THICK * 0.97); }); });
  loft(pen, RIM_SKIN, around0);
  // A spoke: at each place along it its outer and its inner edge, [across, up], then how high its face is and how high its back
  const SPOKE = [[0.0385, 0.0552, 0.0312, 0.0552, -0.0165, -0.027], [0.0425, 0.0545, 0.03, 0.055, -0.0135, -0.03], [0.0505, 0.0518, 0.0296, 0.0512, -0.012, -0.031], [0.0562, 0.0455, 0.0297, 0.0435, -0.0115, -0.0315], [0.0595, 0.034, 0.03, 0.0315, -0.0112, -0.0315], [0.0622, 0.0185, 0.0303, 0.0155, -0.011, -0.0315], [0.065, 0.003, 0.0308, -0.004, -0.0108, -0.0315],
    [0.0685, -0.012, 0.0316, -0.026, -0.0104, -0.031], [0.0735, -0.0255, 0.0328, -0.0485, -0.0098, -0.03], [0.0798, -0.0352, 0.0342, -0.0672, -0.0088, -0.0285], [0.0876, -0.0424, 0.0378, -0.0772, -0.0074, -0.0268], [0.0974, -0.0484, 0.0452, -0.0868, -0.005, -0.0245], [0.11, -0.0542, 0.0606, -0.096, -0.0008, -0.0215], [0.1265, -0.0596, 0.081, -0.1048, 0.0045, -0.0185], [0.1425, -0.0644, 0.0985, -0.1122, 0.0092, -0.0162], [0.154, -0.0682, 0.1115, -0.117, 0.012, -0.0148], [0.162, -0.0712, 0.1215, -0.12, 0.0128, -0.0136]];
  const slab = ([a, b, c, d, face0, under], s, k = 1) => Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * TURN, p = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.42 * k, q = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.62 * k; return on(s * ((a + c) / 2 + (p * (a - c)) / 2), (b + d) / 2 + (p * (b - d)) / 2, (face0 + under) / 2 + (q * (face0 - under)) / 2 + 0.0012 * (1 - p * p) * (q > 0 ? 1 : 0)); });
  for (const s of [-1, 1]) {
    loft(pen, SPOKES, [slab(SPOKE[0], s, 0.02), slab(SPOKE[0], s, 0.7), ...SPOKE.map((row) => slab(row, s))]);
    // Where it meets the rim its cover goes around that, a little thicker, with a seam at both ends
    const [from, to] = [3.538, 3.905], arc = [0, 0.003, 0.01, ...across(0.03, to - from - 0.03, 0.06), to - from - 0.01, to - from - 0.003, to - from].map((d) => from + d), thick = (i) => { const far = Math.min(i, arc.length - 1 - i); return THICK + [-0.0008, 0.0006, 0.0012][Math.min(2, far)]; };
    loft(pen, RIM_SKIN, arc.map((t, i) => Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * TURN, r = RIM + Math.cos(a) * thick(i); return on(-s * Math.cos(t) * r, Math.sin(t) * r, Math.sin(a) * thick(i)); })));
  }
  const bar0 = arcs([[-0.0316, -0.061, 0.0055], [0.0316, -0.061, 0.0055], [0.0281, 0.0565, 0.0045], [-0.0281, 0.0565, 0.0045]], 4, [2, 4, 2, 4]);
  pebble(pen, RIM_SKIN, Object.assign((u, v, c) => on(u, v, c - (v < -0.045 ? (v + 0.045) ** 2 * -9 : 0)), { out: AXIS.map((v) => -v) }), bar0, [[0, -0.033], [0, -0.0082], [0.0006, -0.0054], [0.002, -0.0034], [0.0043, -0.0022]]);
  const badge = Object.assign((u, v, c) => on(u, v - 0.02, c - 0.0014), { out: AXIS.map((v) => -v) });
  // The cover of its screw: a dark blue plate in a frame of dull metal that is broader below. The real one has a mark on it, ours has none
  bezel(pen, FRAME, badge, panel(-0.0138, 0.0138, -0.016, 0.016, 0.0014, { n: 2 }), 0.0009, 0.0011, 0.0003, FRAME, { foot: -0.002 });
  pebble(pen, PLATE, Object.assign((u, v, c) => badge(u, v, c + 0.0006 * (1 - (u / 0.0124) ** 2)), { out: badge.out }), panel(-0.0124, 0.0124, -0.0098, 0.0146, 0.0012, { n: 2, across: 4 }), [[0, 0.0002], [0.0001, 0.0006], [0.0007, 0.0009]]);
  pebble(pen, SOOT, Object.assign((u, v, c) => on(u, v, -c), { out: AXIS }), panel(-0.05, 0.05, -0.052, 0.048, 0.022, { n: 4 }), [[0, 0.022], [0, 0.034], [0.006, 0.042], [0.02, 0.05]]);
  pen.part(PART.body);
}

// ---------- all of it ----------

// wide: how far it is from the middle of the car to the lining of the doors. sill: the lower edge of the windscreen, [x, y] at a distance from the middle.
export function dash(pen, wide, sill) {
  const { dim } = pen;
  padding(pen, wide, sill);
  binnacle(pen, sill);
  for (const one of VENTS) vent(pen, one);
  clock(pen);
  stack(pen);
  gloveBox(pen, wide);
  lower(pen, wide);
  column(pen);
  pen.dim = dim;
}
