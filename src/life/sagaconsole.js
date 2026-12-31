// What stands between the front seats of the first Proton Saga whose parts move: the tray for cassettes, the gear lever in its bellows, the switches of the windows, the hand brake, a small box behind it, and the buckles of the belts.
// It follows photos of a restored one from 1990, see docs/handover/saga.md: the places were measured in them, together with those of the dashboard.
// Only sagacabin.js loads this. Places are those of the car: x forward, y up, z to the right, the side of the driver.

import { K, add, cross, dot, mix, sub, unit } from './carshapes.js';
import { hardOf, hideOf } from './cabinpaint.js';
import { LEVER, PIVOTS, moved } from './sagalevers.js';
import { around } from './sagalight.js';
import { RIGHT, UP, arcs, bar, flat, half, loft, panel, pebble, pierced, plane, rect, spline, stroke, turned } from './shaping.js';

const satin = (hex, how = 3) => ({ ...hardOf(hex), satin: how }); // see vCloth in cabinpaint.js
const PLASTIC = satin(0x3a3938), GRAIN = hideOf(0x393735), PANEL = satin(0x37332f), SMOOTH = satin(0x241f1c, 4), RUBBER = hardOf(0x2b2d2f), SOOT = hardOf(0x1b1d20), SHELL = satin(0x403a36), GRIP = satin(0x46403c), BALL = satin(0x4a4643, 4), WHITE = hardOf(0xd9d7cc), RED = hardOf(0x561b13);
const HOLE = { hex: 0x030303, kind: K.trim }, STEEL = { hex: 0xaeb1b1, kind: K.cast };

// How high the flat top lies: level as far as the switches, then it rises to the box behind them. And half its width: it gets narrower to the back
const topAt = (x) => 0.405 + 0.118 * (x > 0.225 ? 0 : x > 0.185 ? (0.225 - x) ** 2 / 0.08 : 0.205 - x), wideAt = (x) => 0.0625 + 0.0515 * (x + 0.007), BEND = 0.205;
const top = Object.assign((u, v, c = 0) => [v, topAt(v) + c, u], { out: UP }); // a place on it: to the right, forward, up
// A flat piece of it, cut where it bends
const tile = (pen, mat, far, pts) => { for (const s of [1, -1]) { const part = half(pts, 1, BEND, s); if (part.length > 2) flat(pen, mat, top, far, part); } };

// Something sunk into a flat piece gets darker the deeper it is. high(p): how far a place is above that piece
function sunk(pen, high, draw, deep = 0.026) {
  const { dim } = pen;
  pen.dim = (p, way) => 1 - (1 - dim(p, way)) * Math.exp(Math.min(0, high(p)) / deep);
  draw();
  pen.dim = dim;
}
const over = (on) => (p) => dot(sub(p, on(0, 0)), on.out), above = ([x, y]) => y - topAt(x);
// The walls of a hole and its ground. a, b: the same number of places [u, v] around its upper and its lower edge, from: how deep the upper one lies
function pit(pen, mat, on, a, b, deep, { from = 0, ground = mat } = {}) {
  loft(pen, mat, [[a, from], [a.map((p, i) => p.map((q, k) => mix(q, b[i][k], 0.35))), mix(from, deep, 0.35)], [b, deep]].map(([ring, far]) => ring.map(([u, v]) => on(u, v, -far))), { inside: true });
  if (ground) flat(pen, ground, on, -deep, b);
}
const square = (u0, u1, v0, v1) => panel(u0, u1, v0, v1, 0.0004, { n: 1 }); // with corners of its own for each wall

// ---------- the tray ----------

// It slopes towards the seats: on the left a wide compartment that gets narrower to its ground, on the right three narrow ones for cassettes
function tray(pen) {
  const on = plane([0.57, 0.4605, -0.001], RIGHT, [0.0945, 0.081, 0]), [U, V] = [0.0875, 0.062], [u0, u1, v0, v1] = [-0.08, 0.072, -0.0535, 0.052];
  // Under its frame stands a body that is a little wider and goes down to the carpet
  const side = [[0.672, 0.3], [0.664, 0.459], [0.646, 0.4755], [0.5445, 0.3965], [0.53, 0.3]], z = (y) => 0.0935 + (0.44 - y) * 0.09;
  for (const s of [-1, 1]) pen.look(PLASTIC, side.map(([x, y]) => [x, y, s * z(y)]), [0, 0, s]);
  for (const k of [0, 1]) { const [[x0, y0], [x1, y1]] = [side[k], side[k + 1]]; pen.look(PLASTIC, [[x0, y0, -z(y0)], [x0, y0, z(y0)], [x1, y1, z(y1)], [x1, y1, -z(y1)]], [1, k * 0.8, 0]); }
  pebble(pen, PLASTIC, on, panel(-0.0935, 0.0935, -0.0605, 0.0655, 0.004, { n: 2, across: 3, up: 2 }), [[0, -0.04], [0, -0.0335], [0.0006, -0.0322], [0.0018, -0.0316], [0.0075, -0.0312]], { lid: false });
  pebble(pen, PLASTIC, on, panel(-U, U, -V, V, 0.0045, { n: 3, across: 3, up: 2 }), [[0, -0.032], [0, -0.0022], [0.0005, -0.0009], [0.0014, -0.0002], [0.0026, 0]], { lid: false });
  pierced(pen, PLASTIC, on, 0, panel(-U + 0.0026, U - 0.0026, -V + 0.0026, V - 0.0026, 0.0022, { n: 2 }), [u0, u1, v0, v1]);
  sunk(pen, over(on), () => {
    const [a, b] = [0.007, 0.0105]; // the wall between both sides
    pit(pen, PANEL, on, square(u0, a, v0, v1), square(-0.041, a, -0.029, 0.033), 0.045);
    flat(pen, PLASTIC, on, -0.002, rect(a, b, v0, v1));
    pit(pen, PANEL, on, square(b, u1, v0, v1), square(b, u1, v0 + 0.004, v1 - 0.004), 0.062);
    // Thin walls between the cassettes, lower than the frame, and the springs that hold each of them
    for (const u of [0.0325, 0.0525]) {
      flat(pen, PLASTIC, on, -0.013, rect(u - 0.0007, u + 0.0007, v0 + 0.002, 0.039));
      for (const s of [-1, 1]) pen.look(PANEL, [on(u + s * 0.0007, v0 + 0.002, -0.013), on(u + s * 0.0007, 0.039, -0.013), on(u + s * 0.0007, v1 - 0.004, -0.062), on(u + s * 0.0007, v0 + 0.004, -0.062)], [0, 0, s]);
      for (const v of [-0.026, 0.004]) pebble(pen, SOOT, on, panel(u - 0.0085, u - 0.001, v, v + 0.012, 0.002, { n: 1 }), [[0, -0.056], [0, -0.038], [0.001, -0.037]]);
    }
  }, 0.017);
  // At the side of the driver a small plug in its holder
  const plug = plane([0.649, 0.42, 0.0942], [-1, 0, 0], [0.12, 1, 0]);
  pebble(pen, SOOT, plug, panel(-0.0125, 0.0125, -0.019, 0.019, 0.0055, { n: 3 }), [[0, 0], [0, 0.0178], [0.001, 0.0204], [0.003, 0.0216]]);
  turned(pen, RUBBER, plug(0, 0.002, 0.0214), plug.out, [[0, 0.0088], [0.0075, 0.0084], [0.0106, 0.0068], [0.0112, 0]], 14, 0);
}

// ---------- the gear lever ----------

// The first of the folds stays where it is, and from the cone on all goes along with the stick
const bellows = ([, y]) => Math.max(0, Math.min(1, (y - 0.408) / 0.071));
function lever(pen) {
  moved(pen, LEVER.stick, PIVOTS.stick, () => stick(pen), bellows);
}
const MANY = 9; // folds
function stick(pen) {
  // An outline around the stick: its middle, half its size along and across, how much higher it is in front, and how round its corners are
  const ring = ([x, y, z], hx, hz, rise = 0, r = 0.012) => panel(-hx, hx, -hz, hz, Math.min(r, hx * 0.55, hz * 0.55), { n: 3 }).map(([u, v]) => [x + u, y + u * rise, z + v]);
  // Folds of rubber, each smaller than the one below, with a thick round edge: how far out, and how high in one of them
  const at = (t) => [[mix(0.431, 0.41, t), mix(0.4055, 0.479, t), mix(-0.0105, -0.0085, t)], mix(0.068, 0.0285, t), mix(0.0565, 0.0265, t), 0.23 * t], FOLD = [[-0.0042, 0], [-0.0006, 0.17], [0, 0.38], [-0.0005, 0.62], [-0.0024, 0.86]], folds = [];
  for (let i = 0; i < MANY; i++) for (const [d, t] of FOLD) { const [c, hx, hz, rise] = at((i + t) / MANY), [, bx, bz] = at(i / MANY); folds.push(ring(c, bx + d, bz + d, rise)); }
  // A smooth cone on top of them, with a collar through which the stick comes
  const cone = (t) => [mix(0.41, 0.3868, t), mix(0.479, 0.521, t), mix(-0.0085, -0.019, t)], lean = 0.42;
  loft(pen, RUBBER, [ring([0.431, 0.403, -0.0105], 0.07, 0.0585), ...folds,
    ring(cone(-0.02), 0.0262, 0.0242, 0.23, 0.007), ring(cone(0.03), 0.0268, 0.0248, 0.24, 0.007), ring(cone(0.12), 0.0252, 0.0234, 0.26, 0.0065), ring(cone(0.5), 0.0193, 0.0184, 0.33, 0.005), ring(cone(0.95), 0.0121, 0.0119, lean, 0.004),
    ring(cone(1), 0.0123, 0.0121, lean, 0.004), ring(cone(1.05), 0.0117, 0.0115, lean, 0.004), ring(cone(1.07), 0.0102, 0.01, lean, 0.0035), ring(cone(1.07), 0.0066, 0.0064, lean, 0.0035), ring(cone(1), 0.0058, 0.0058, lean, 0.003)]);
  bar(pen, SOOT, spline([[0.391, 0.511, -0.0186], [0.3845, 0.5235, -0.0194], [0.378, 0.537, -0.0201], [0.3715, 0.5505, -0.0207]], 2), 0.0056, { n: 10 });
  // The knob: like a pear, of brown plastic, with the way of the gears cut into it
  const way = unit([-0.43, 0.9, 0.06]), foot = [0.374, 0.545, -0.0205], side = unit(sub(RIGHT, way.map((q) => q * way[2])));
  turned(pen, BALL, foot, way, [[0, 0.0104], [0, 0.0122], [0.0008, 0.0131], [0.011, 0.0141], [0.025, 0.0156], [0.038, 0.0179], [0.051, 0.0214], [0.063, 0.025], [0.073, 0.0273], [0.0825, 0.0281], [0.091, 0.0268], [0.098, 0.0239], [0.1035, 0.0199], [0.1075, 0.0151], [0.1098, 0.0102], [0.111, 0.0052], [0.1114, 0]], 32, 0);
  const face = plane(add(foot, way, 0.1122), side, cross(way, side));
  for (const line of [[[-0.0065, 0.0052], [-0.0065, -0.0052]], [[0, 0.0052], [0, -0.0052]], [[0.0065, 0.0052], [0.0065, -0.0052]], [[-0.0065, 0], [0.0065, 0]]]) {
    // It lies on the bulge of the knob
    stroke(pen, SOOT, Object.assign((u, v, c) => face(u, v, c - (u * u + v * v) * 21), { out: face.out }), 0.0002, line.length === 2 ? [line[0], line[0].map((q, k) => (q + line[1][k]) / 2), line[1]] : line, 0.0009);
  }
}

// ---------- the flat top ----------

const LEDGE = 0.0112; // along both edges, as wide as this
function deck(pen) {
  const [back, front] = [0.0095, 0.545], e = 0.0026, inner = (x) => wideAt(x) - LEDGE, across = (s, x, d) => [s * (wideAt(x) - d), x];
  // Both sides go down to the carpet, a little further out there
  for (const s of [-1, 1]) loft(pen, PLASTIC, [back, 0.06, 0.12, 0.165, BEND, 0.225, 0.3, 0.42, front].map((x) => [[0.016, 0.29], [0.0065, topAt(x) - 0.042], [0.0008, topAt(x) - 0.0075], [0, topAt(x) - 0.0035], [-0.0009, topAt(x) - 0.001], [-e, topAt(x)]].map(([d, y]) => [x, y, s * (wideAt(x) + d)])), { closed: false, out: [0, 0.2, s] });
  const strip = (a, b) => { for (const s of [-1, 1]) tile(pen, PLASTIC, 0, [across(s, a, e), across(s, b, e), across(s, b, LEDGE), across(s, a, LEDGE)]); }; // the two ledges, from a to b
  const broad = (mat, a, b, far = 0, d = LEDGE) => tile(pen, mat, far, [across(-1, a, d), across(1, a, d), across(1, b, d), across(-1, b, d)]);
  // Around the lever, with a line all around
  broad(PLASTIC, 0.357, front, 0, e);
  stroke(pen, HOLE, top, 0.0003, panel(-0.07, 0.062, 0.3635, 0.511, 0.004, { n: 1 }), 0.0009, true);
  // Behind it a small tray in a raised frame
  const frame = [-0.0725, 0.0725, 0.309, 0.357], hole = [-0.053, 0.053, 0.3165, 0.346];
  for (const s of [-1, 1]) tile(pen, PLASTIC, 0, [across(s, 0.309, e), across(s, 0.357, e), [s * 0.0725, 0.357], [s * 0.0725, 0.309]]);
  pebble(pen, PLASTIC, top, panel(...frame, 0.005, { n: 3, across: 2 }), [[0, 0], [0, 0.0014], [0.0005, 0.0024], [0.0013, 0.0029], [0.0022, 0.003]], { lid: false });
  pierced(pen, PLASTIC, top, 0.003, panel(frame[0] + 0.0022, frame[1] - 0.0022, frame[2] + 0.0022, frame[3] - 0.0022, 0.0028, { n: 2 }), hole);
  sunk(pen, above, () => pit(pen, PLASTIC, top, square(...hole), square(-0.051, 0.051, 0.3235, 0.3445), 0.012, { from: -0.003 }));
  // Two grooves across, then a smooth cover that lies a little lower
  broad(PLASTIC, 0.2885, 0.309, 0, e);
  for (const x of [0.2998, 0.2915]) stroke(pen, HOLE, top, 0.0004, [across(-1, x, 0.004), across(1, x, 0.004)], 0.0017);
  strip(0.1945, 0.2885);
  const low = 0.0022, [c0, c1] = [0.1945, 0.2885];
  sunk(pen, above, () => {
    broad(SMOOTH, c0, c1, -low, LEDGE + 0.0006);
    const wall = (p, q, way) => tileWall(pen, PLASTIC, p, q, low, way);
    wall(across(-1, c1, LEDGE), across(1, c1, LEDGE), [-1, 0.6, 0]);
    wall(across(1, c0, LEDGE), across(1, c1, LEDGE), [0, 0.6, -1]);
    wall(across(-1, c0, LEDGE), across(-1, c1, LEDGE), [0, 0.6, 1]);
  });
  // The rest has the grain of leather. On the left the place where the hand brake lies when it is down, and beside that the switches for the windows
  const [r0, r1, inside] = [0.13, c0, -0.0005], deep = 0.0045;
  strip(r0, r1);
  tile(pen, GRAIN, 0, [[inside, r0], across(1, r0, LEDGE), across(1, r1, LEDGE), [inside, r1]]);
  sunk(pen, above, () => {
    tile(pen, PLASTIC, -deep, [across(-1, r0, LEDGE), [inside, r0], [inside, r1], across(-1, r1, LEDGE)]);
    tileWall(pen, GRAIN, [inside, r0], [inside, r1], deep, [0, 0.4, -1]);
    tileWall(pen, GRAIN, across(-1, r0, LEDGE), [inside, r0], deep, [1, 0.4, 0]);
    tileWall(pen, PLASTIC, across(-1, r0, LEDGE), across(-1, r1, LEDGE), deep, [0, 0.4, 1]);
    tileWall(pen, SMOOTH, across(-1, r1, LEDGE), [inside, r1], deep, [-1, 0.4, 0], low);
  });
  broad(GRAIN, back, r0, 0, e);
  for (const u of [0.0172, 0.0434]) rocker(pen, u, 0.162);
  // A pad in a double frame, and through its slot comes the hand brake
  const pad = panel(HAND - 0.0262, HAND + 0.0262, 0.0185, 0.119, 0.0065, { n: 3, up: 3 });
  pebble(pen, GRAIN, top, pad, [[0, 0], [0.0004, 0.0009], [0.0014, 0.0013], [0.0026, 0.0009], [0.0034, 0.0002], [0.0044, 0.0009], [0.0056, 0.0013], [0.0068, 0.0007], [0.0074, 0.0001]], { lid: PLASTIC });
  flat(pen, HOLE, top, 0.0006, panel(HAND - 0.0078, HAND + 0.0078, 0.026, 0.1085, 0.0074, { n: 4, up: 2 }));
  brake(pen);
}
// A low wall on the flat top, from p to q [to the right, forward], down to deep. from: how deep it begins
function tileWall(pen, mat, p, q, deep, way, from = 0) {
  const cuts = [p, ...((p[1] - BEND) * (q[1] - BEND) < 0 ? [p.map((v, k) => mix(v, q[k], (BEND - p[1]) / (q[1] - p[1])))] : []), q];
  for (let i = 1; i < cuts.length; i++) { const [a, b] = [cuts[i - 1], cuts[i]]; pen.look(mat, [top(...a, -from), top(...b, -from), top(...b, -deep), top(...a, -deep)], way); }
}
// A switch in its plate: it rocks forward and back. Both ends are higher than its middle, and each has an arrow
function rocker(pen, u, v0) {
  const on = Object.assign((a, b, c = 0) => top(u + a, v0 + b, c), { out: UP }), [w, l] = [0.0076, 0.0186], rock = (b) => 0.0032 + 0.0019 * (b / 0.0165) ** 2, line = [-1, -0.94, -0.82, -0.45, 0, 0.45, 0.82, 0.94, 1].map((t) => t * 0.0178);
  pebble(pen, SOOT, on, panel(-0.0129, 0.0129, -0.025, 0.025, 0.002, { n: 2 }), [[0, 0], [0, 0.0014], [0.0008, 0.0024]], { lid: false });
  pierced(pen, SOOT, on, 0.0024, panel(-0.0121, 0.0121, -0.0242, 0.0242, 0.0012, { n: 1 }), [-w, w, -l, l]);
  sunk(pen, above, () => pit(pen, SOOT, on, square(-w, w, -l, l), square(-w, w, -l, l), 0.004, { from: -0.0024, ground: HOLE }));
  loft(pen, SOOT, line.map((b, i) => { const end = i === 0 || i === line.length - 1; return [[-0.0071, -0.003], [-0.0071, 0], [-0.0065, 0.0008], [0.0065, 0.0008], [0.0071, 0], [0.0071, -0.003]].map(([a, h]) => on(a, b, end ? Math.min(h, 0) - 0.0016 : h + rock(b))); }), { closed: false, out: UP });
  for (const [b0, s] of [[-0.0082, -1], [0.0082, 1]]) {
    const sign = Object.assign((a, b, c) => on(-b, b0 + a, rock(b0 + a) + 0.001 + c), { out: UP }), k = 0.0054;
    stroke(pen, WHITE, sign, 0, [[s * k, 0], [0, k * 0.8], [0, k * 0.36], [-s * k * 0.75, k * 0.36], [-s * k * 0.75, -k * 0.36], [0, -k * 0.36], [0, -k * 0.8]], 0.0008, true);
  }
}

// ---------- the hand brake ----------

const HAND = PIVOTS.hand[2]; // how far to the right it stands
// It is drawn as it stands on the photos: pulled up, so that it holds the car. Let down it lies just above the flat top
function brake(pen) {
  moved(pen, LEVER.hand, PIVOTS.hand, () => grip(pen));
}
function grip(pen) {
  const { dim } = pen, way = unit([0.081, 0.0725, 0]), up = [-way[1], way[0], 0], from = [0.1193, 0.4935, HAND], place = (far, v, u = 0) => add(add(add(from, way, far), up, v), RIGHT, u);
  pen.dim = around([0.17, 0.52, HAND], 0.03);
  // Its arm of steel comes out of the slot, then a grip with flat sides, thicker behind, and the button in front
  bar(pen, SOOT, spline([[-0.01, 0.392, HAND], [0.035, 0.425, HAND], [0.08, 0.46, HAND], [0.124, 0.4978, HAND]], 2), 0.0092, { n: 10, up: RIGHT, flat: 0.62 });
  const at = (far, w, low, high, r) => panel(-w, w, low, high, r, { n: 4 }).map(([u, v]) => place(far, v, u));
  loft(pen, GRIP, [at(-0.0006, 0.0004, -0.0004, 0.0004, 0.0002), at(-0.0006, 0.0112, -0.0135, 0.0135, 0.0072), at(0.0016, 0.0128, -0.0152, 0.0151, 0.0088), at(0.006, 0.0133, -0.0157, 0.0154, 0.0088), at(0.03, 0.0134, -0.015, 0.0148, 0.0088), at(0.06, 0.0131, -0.0137, 0.0139, 0.0088), at(0.085, 0.0128, -0.0131, 0.0134, 0.0088), at(0.1035, 0.0128, -0.013, 0.0134, 0.0086), at(0.1072, 0.012, -0.0121, 0.0126, 0.0078), at(0.1087, 0.0104, -0.0105, 0.011, 0.0062), at(0.1087, 0.0004, -0.0004, 0.0004, 0.0002)]);
  const tip = place(0.1085, 0.0045);
  turned(pen, SOOT, tip, way, [[0, 0.0086], [0.0014, 0.0082]], 16, 1);
  turned(pen, SOOT, tip, way, [[0, 0.0062], [0.0085, 0.0062], [0.0112, 0.0054], [0.0126, 0.0036], [0.013, 0]], 16, 0);
  pen.dim = dim;
}

// ---------- behind it ----------

// A box for small things. It gets narrower and lower to the back, and there its lid has a latch
const BOX = [[0.0095, 0.4281, 0.0634], [-0.007, 0.43, 0.0625], [-0.04, 0.4283, 0.0585], [-0.068, 0.425, 0.0562], [-0.1, 0.4203, 0.0538], [-0.119, 0.4168, 0.0525]]; // how far ahead, how high its edge lies, half its width there
function box(pen) {
  const at = (x) => { const i = Math.max(1, BOX.findIndex(([a]) => a <= x) < 0 ? BOX.length - 1 : BOX.findIndex(([a]) => a <= x)), t = (x - BOX[i - 1][0]) / (BOX[i][0] - BOX[i - 1][0]); return [mix(BOX[i - 1][1], BOX[i][1], t), mix(BOX[i - 1][2], BOX[i][2], t)]; };
  const on = Object.assign((u, v, c = 0) => [v, at(v)[0] + c, u], { out: UP }), end = -0.1255, lid = [-0.1215, -0.0245], rim = 0.0068;
  // Around it from the front on the left over the back to the front on the right, from its upper edge down to the carpet: how far out of the line of the edge, and how high
  const round = (d) => { const list = [], [, w] = at(-0.119), r = 0.011; for (const [x, , half_] of BOX.slice(0, -1)) list.push([x, half_ + d]); for (let k = 0; k <= 4; k++) { const a = (k / 4) * (Math.PI / 2); list.push([end + r - (r + d) * Math.sin(a), w - r + (r + d) * Math.cos(a)]); } return [...list.map(([x, z]) => [x, -z]), [end - d, 0], ...list.reverse().map(([x, z]) => [x, z])]; };
  const LINE = [[-rim, 0], [-0.0035, -0.0002], [-0.0014, -0.0012], [-0.0002, -0.0034], [0.0006, -0.007], [0.0048, -0.038], [0.0064, -0.0392], [0.0068, -0.041], [0.0098, -0.075], [0.0118, -0.14]];
  loft(pen, PLASTIC, LINE.map(([d, y]) => round(d).map(([x, z]) => { const high = at(Math.max(end, Math.min(0.0095, x)))[0]; return [x, y < -0.03 ? mix(high, 0.4175, Math.min(1, (-y - 0.007) / 0.03)) + y : high + y, z]; })), { closed: false, out: (r, i) => { const [x, z] = round(0)[i]; return [x < -0.115 ? -1 : 0, 0.3, z * 14]; } });
  // Before the lid the top goes on, with six slots on the left for the air
  const w = (x) => at(x)[1] - rim;
  for (const [a, b] of [[lid[1], -0.007], [-0.007, 0.0095]]) flat(pen, PLASTIC, on, 0, [[-w(a), a], [w(a), a], [w(b), b], [-w(b), b]]);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) flat(pen, HOLE, on, 0.0003, half(panel(-0.0557 + i * 0.0051, -0.0526 + i * 0.0051, -0.0125, 0.0035, 0.0012, { n: 1 }), 1, -0.007, s));
  // The lid is padded and has the grain of leather. It lies in a rim that stands around it
  const field = [[-w(lid[0]), lid[0]], [w(lid[0]), lid[0]], [w(lid[1]), lid[1]], [-w(lid[1]), lid[1]]];
  sunk(pen, ([x, y]) => y - at(x)[0], () => { pit(pen, PLASTIC, on, field, field, 0.007, { ground: HOLE }); });
  pebble(pen, GRAIN, on, arcs(field.map(([u, v]) => [u - Math.sign(u) * 0.0012, v + (v < -0.08 ? 0.0012 : -0.0012), 0.006]), 4, [4, 4, 4, 4]), [[0, -0.006], [0, -0.0012], [0.0008, 0.0012], [0.0026, 0.0028], [0.0064, 0.0036]]);
  // Under its rear edge the latch: a curved strip of black plastic
  const latch = [[-0.0385, -0.0062], [-0.03, -0.0105], [-0.015, -0.0128], [0, -0.0136], [0.015, -0.0128], [0.03, -0.0105], [0.0385, -0.0062]], high = at(-0.119)[0];
  loft(pen, SOOT, latch.map(([z, low], i) => { const s = i % 6 ? 1 : 0.35; return [[0.002, -0.0022], [-0.0022 * s, -0.003], [-0.0042 * s, -0.0052], [-0.0046 * s, low * 0.5 - 0.003], [-0.0038 * s, low], [0.002, low - 0.0012]].map(([x, y]) => [end + x, high + y, z]); }), { closed: false, out: [-1, 0, 0] });
}

// ---------- the buckles ----------

// Grey-brown housings on stiff stalks that lean forward and towards the middle beside both seats, the left one more. Each has its button at the end, where the tongue goes in. way: along it, side: out of its broad side
const standing = (top, foot) => { const way = unit(sub(top, foot)); return { top, foot, way, side: unit(sub(RIGHT, way.map((q) => q * way[2]))), long: Math.hypot(...sub(top, foot)) }; };
const LEFT_ONE = standing([0.144, 0.512, -0.056], [0.0625, 0.4437, -0.0745]);
export const BUCKLE = standing([0.0975, 0.54, 0.0535], [0.0305, 0.4588, 0.0745]); // that of the driver
export function buckles(pen) {
  for (const [s, { top, foot, way, side, long }, stalk] of [[-1, LEFT_ONE, [[-0.04, 0.33, -0.1], [-0.022, 0.37, -0.095], [0.02, 0.41, -0.085], [0.066, 0.4466, -0.0738]]], [1, BUCKLE, [[-0.05, 0.33, 0.1], [-0.038, 0.37, 0.097], [-0.008, 0.413, 0.087], [0.034, 0.463, 0.0734]]]]) {
    pen.dim = around([mix(foot[0], top[0], 0.6), mix(foot[1], top[1], 0.6) + 0.02, top[2]], 0.035);
    const on = plane(foot, side, cross(way, side)); // on it: to the right, across the housing, and along it
    bar(pen, SOOT, spline(stalk, 3), 0.0105, { flat: 0.36, up: RIGHT, n: 10 });
    // Its outline from the foot to the end: it gets broader, with a bend in the edge at the back
    const slice = (far, low, high, w, r) => panel(-w, w, low, high, r, { n: 3, up: 2 }).map(([u, v]) => on(u, v, far));
    loft(pen, SHELL, [slice(-0.002, -0.0002, 0.0002, 0.0002, 0.0001), slice(-0.002, -0.0145, 0.0145, 0.0076, 0.0035), slice(0.0006, -0.0168, 0.0168, 0.0092, 0.0045), slice(0.005, -0.0178, 0.0178, 0.0102, 0.005), slice(0.034, -0.0206, 0.0205, 0.0108, 0.005), slice(0.048, -0.0228, 0.0226, 0.0112, 0.005), slice(0.072, -0.0236, 0.0234, 0.0114, 0.005), slice(long - 0.0045, -0.024, 0.0238, 0.0114, 0.005), slice(long - 0.0012, -0.0232, 0.023, 0.0106, 0.0045), slice(long, -0.0216, 0.0214, 0.0088, 0.0036), slice(long, -0.0002, 0.0002, 0.0002, 0.0001)]);
    // The red button takes more than half of the end. It goes around its edge on the side towards the middle of the car: whoever sits there sees only a line of it. Beside it the slot
    const end = plane(top, side, cross(way, side)), wrap = (w, u0, u1, r) => (s > 0 ? panel(-u1, -u0, w[0], w[1], r, { n: 2, up: 3 }) : panel(u0, u1, w[0], w[1], r, { n: 2, up: 3 }));
    pebble(pen, RED, end, wrap([-0.0215, 0.0065], -0.0084, 0.0112, 0.0024), [[0.0004, -0.0132], [-0.0009, -0.0122], [-0.0011, -0.0018], [-0.0003, 0.0002], [0.0016, 0.0007]]);
    pebble(pen, SOOT, end, panel(-0.009, 0.009, 0.009, 0.0195, 0.0018, { n: 1 }), [[0, 0], [0.0006, 0.0008]]);
    flat(pen, HOLE, end, 0.0009, panel(-0.0072, 0.0072, 0.0125, 0.0152, 0.0008, { n: 1 }));
    // Both broad sides: a line across below the end, two screws in the middle, and further down a field with the words of its maker, which are left out
    for (const k of [-1, 1]) {
      const face = plane(on(k * 0.0111, 0, 0), way.map((q) => -k * q), cross(way, side)), far = (u) => -k * u; // far: how far along the housing, from its foot
      if (k === s) flat(pen, HOLE, face, 0.0004, rect(...[far(long - 0.014), far(long - 0.0131)].sort((a, b) => a - b), -0.0225, 0.0222));
      for (const v of [-0.0135, 0.0135]) {
        turned(pen, SOOT, face(far(0.043), v, -0.0004), face.out, [[0, 0.0034], [0.0008, 0.0031], [0.0008, 0]], 12);
        flat(pen, HOLE, face, 0.0006, rect(far(0.043) - 0.0022, far(0.043) + 0.0022, v - 0.0004, v + 0.0004));
      }
    }
  }
}

export function middle(pen) {
  tray(pen);
  lever(pen);
  deck(pen);
  box(pen);
}
