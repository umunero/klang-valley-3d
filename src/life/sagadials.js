// The instruments of the first Proton Saga of 1990: speed and turns of the engine, petrol and heat, both counters, the lamps that warn, and the arrows of the indicators.
// All of it was measured on one photo of a restored car, taken straight from in front of them, see docs/handover/saga.md. The name of their maker, which stands there too, is left out.
// Only sagadash.js loads this. Places are those on the plate, in metres: u is how far to the right of the middle of the car, v how far up from the line on which both big needles turn. What moves is a lever, see sagalevers.js.

import { K, add } from './carshapes.js';
import { SIGNAL, hardOf } from './cabinpaint.js';
import { SIGNS } from './carhands.js';
import { AXES, LEVER, SMALL, moved, revsAt, speedAt } from './sagalevers.js';
import { LEFT, RIGHT, TURN, arcs, arrow, dots, filled, flat, half, holed, loft, panel, pierced, plane, rect, stroke, turned, write } from './shaping.js';

const GLASSY = hardOf(0x0b0c0d), SOOT = hardOf(0x18191b), HOLE = { hex: 0x030303, kind: K.trim }, INK = hardOf(0x060607), DRUM = hardOf(0x0c0c0d), LEVEL = { hex: 0x454c51, kind: K.trim }, HUB = hardOf(0x191a1b);
// These shine at night while the lamps are on. bright: down in a round well the marks are as white as on the plate, though little light seems to get there
const lit = (hex, bright = 1) => ({ hex, kind: K.lit, tag: bright }), MARKS = lit(0xe8ecdf), HOT = lit(0xe0452a), NEEDLE = lit(0xf08418), SHADY = lit(0xd86f14), TENTHS = lit(0xc9793a), SUNK = lit(0xe8ecdf, 1.7), SUNK_HOT = lit(0xe0452a, 1.7);
// The lamps behind small pictures. tag: which one it is, see SIGNS in carhands.js, there the car lights them
const lamp = (hex) => (tag) => ({ hex, kind: SIGNAL, tag }), GREEN = lamp(0x2fbf55), RED = lamp(0xe02a1c), AMBER = lamp(0xc87040);

const RAD = Math.PI / 180, R = 0.05205; // how far the dots of both big scales are from the middle
export const SPEED = [0.2488, 0], REVS = [0.3756, 0];
// The two small ones lie in round wells. In front of each the edge of a dark disc covers the place where the needle turns: the middle and the size of the well, then those of that disc
export const WELLS = { fuel: { at: [0.1688, -0.0055], r: 0.0213, foot: [0.1687, -0.0298], disc: 0.01735 }, heat: { at: [0.4574, -0.0055], r: 0.0221, foot: [0.4574, -0.0298], disc: 0.01735 } };
const DEEP = 0.009;

const to = ([u, v], r, t) => [u + Math.cos(t * RAD) * r, v + Math.sin(t * RAD) * r];

// ---------- the plate ----------

// The edge of such a well: around its circle from right to left over the top, and back along the disc
function edgeOf({ at, r, foot, disc }) {
  const d = at[1] - foot[1], low = (r * r - disc * disc + d * d) / (2 * d), side = Math.sqrt(r * r - low * low), a = Math.atan2(-low, side) / RAD, b = Math.atan2(d - low, side) / RAD;
  return [...Array.from({ length: 41 }, (_, i) => to(at, r, a + ((180 - 2 * a) * i) / 40)), ...Array.from({ length: 13 }, (_, i) => to(foot, disc, 180 - b - ((180 - 2 * b) * (i + 1)) / 14))];
}
const COUNTERS = { far: { window: [0.2279, 0.2697, 0.0095, 0.0157], middle: [0.2488, 0.0126], step: 0.00744, drums: 6 }, trip: { window: [0.2321, 0.2647, -0.0161, -0.0099], middle: [0.2484, -0.013], step: 0.009, drums: 4 } };

function plate(pen, on, outline) {
  const [a, b] = [0.1934, 0.4333], middle = half(half(outline, 0, a, 1), 0, b, -1);
  for (const [part, well] of [[half(outline, 0, a, -1), WELLS.fuel], [half(outline, 0, b, 1), WELLS.heat]]) {
    const edge = edgeOf(well), at = (list, far) => list.map(([u, v]) => on(u, v, far));
    filled(pen, GLASSY, at(holed(part, edge), 0), on.out);
    loft(pen, HOLE, [at(edge, 0), at(edge, -DEEP)], { inside: true });
    filled(pen, INK, at(edge, -DEEP), on.out);
    stroke(pen, HUB, on, 0.0003, Array.from({ length: 19 }, (_, i) => to(well.foot, well.disc - 0.0002, 32 + (116 * i) / 18)), 0.0004);
  }
  pierced(pen, GLASSY, on, 0, half(middle, 1, 0, 1), COUNTERS.far.window);
  pierced(pen, GLASSY, on, 0, half(middle, 1, 0, -1), COUNTERS.trip.window);
  // Behind it a flat box: from the front of a car that is taken apart one would see the drums
  loft(pen, SOOT, [outline.map(([u, v]) => on(u, v, -0.0003)), outline.map(([u, v]) => on(u, v, -0.0195))]);
  flat(pen, SOOT, Object.assign((u, v) => on(u, v, -0.0195), { out: on.out.map((v) => -v) }), 0, outline);
}

// ---------- both counters ----------

// White numbers on black drums that turn, the tenths of a kilometre in orange. Only the front of the drums is drawn, the numbers go all around.
function counter(pen, on, first, { window: [u0, u1, v0, v1], middle: [mu, mv], step, drums }, tenths) {
  const ROUND = 0.008, IN = 0.0012, up = on.up, axle = on(mu, mv, -IN - ROUND), at = (u, t, far = 0) => add(add(add(axle, RIGHT, (u - mu) * on.size), on.out, Math.cos(t) * (ROUND + far)), up, Math.sin(t) * (ROUND + far));
  for (const [p, q, way] of [[[u0, v0], [u1, v0], up], [[u0, v1], [u1, v1], up.map((v) => -v)], [[u0, v0], [u0, v1], RIGHT], [[u1, v0], [u1, v1], LEFT]]) pen.look(HOLE, [on(...p, 0), on(...q, 0), on(...q, -IN - 0.001), on(...p, -IN - 0.001)], way);
  loft(pen, DRUM, Array.from({ length: 11 }, (_, i) => [u0 - 0.002, u1 + 0.002].map((u) => at(u, (i / 5 - 1) * 1.1))), { closed: false, out: on.out });
  for (let k = 0; k <= drums; k++) { const u = mu + (k - drums / 2) * step; loft(pen, HOLE, Array.from({ length: 11 }, (_, i) => [u - 0.00035, u + 0.00035].map((w) => at(w, (i / 5 - 1) * 1.1, 0.00012))), { closed: false, out: on.out }); }
  for (let k = 0; k < drums; k++) moved(pen, first + k, axle, () => {
    // The next number lies below, so they come up when the car goes on
    for (let n = 0; n < 10; n++) {
      const t = (-n / 10) * TURN, on2 = Object.assign((u, v, far) => at(u, t + v / ROUND, far), { out: add(on.out.map((v) => v * Math.cos(t)), up, Math.sin(t)) });
      write(pen, tenths && k === drums - 1 ? TENTHS : MARKS, on2, 0.0003, mu + (k - (drums - 1) / 2) * step, 0, 0.0036, n, 0.0005, { step: 1.3 });
    }
  });
}

// ---------- needles ----------

// Two orange slopes with a dark groove between them. It is drawn as it lies while the car stands. t: where that is, in degrees. high: how far above the plate
function needle(pen, on, lever, middle, t, [tail, tip, w0, w1], high, [light, dark] = [NEEDLE, SHADY]) {
  const c = Math.cos(t * RAD), s = Math.sin(t * RAD), at = (along, side, far) => on(middle[0] + c * along - s * side, middle[1] + s * along + c * side, high + far), G = 0.00022;
  const over = (side, k) => add(add([0, 0, 0], on.out, 1), add(add([0, 0, 0], RIGHT, -s), on.up, c), side * k);
  moved(pen, lever, on(...middle), () => {
    for (const k of [-1, 1]) {
      const mat = k * c > 0 ? light : dark; // the slope that looks up is brighter
      pen.look(mat, [at(-tail, k * G, 0.0008), at(tip, k * G * 0.6, 0.0008), at(tip, k * w1, 0.0002), at(-tail, k * w0, 0.0002)], over(k, 0.35));
      pen.look(dark, [at(-tail, k * w0, 0.0002), at(tip, k * w1, 0.0002), at(tip, k * w1, -0.0006), at(-tail, k * w0, -0.0006)], over(k, 9));
    }
    pen.look(HOLE, [at(-tail, -G, 0.0006), at(-tail, G, 0.0006), at(tip, G * 0.6, 0.0006), at(tip, -G * 0.6, 0.0006)], on.out);
  });
}

// ---------- what is painted ----------

function scales(pen, on) {
  const ink = (mat, middle, r, t, size, n) => flat(pen, mat, on, 0.0009, dots(...to(middle, r, t), size, n)), line = (u, v0, v1) => stroke(pen, MARKS, on, 0.0009, [[u, v0], [u, v1]], 0.0008), side = (u0, u1) => stroke(pen, MARKS, on, 0.0009, [[u0, 0], [u1, 0]], 0.0008);
  const tick = (mat, middle, t) => { ink(mat, middle, R, t, 0.0008, 8); stroke(pen, mat, on, 0.0009, [to(middle, R, t), to(middle, R - 0.0025, t)], 0.0005); };
  // The speed: a big dot every 20 km/h, half way a smaller one with a tail, and four dots before and after that. The dots are not quite evenly spread
  const SMALLS = [0.262, 0.443, 0.624, 0.805];
  for (let kmh = 0; kmh <= 180; kmh += 20) {
    ink(MARKS, SPEED, R, kmh ? speedAt(kmh) : 180.6, 0.0016, 14);
    if (kmh === 180) break;
    tick(MARKS, SPEED, speedAt(kmh + 10));
    for (const share of SMALLS) for (const at of kmh ? [share * 10, 20 - share * 10] : [20 - share * 10]) ink(MARKS, SPEED, R, speedAt(kmh + at), 0.0004, 6);
  }
  for (const [kmh, u, v] of [[0, -0.0442, 0.0005], [20, -0.0434, 0.0111], [40, -0.0353, 0.0285], [60, -0.0207, 0.0396], [80, 0.0006, 0.0463], [100, 0.0198, 0.0401], [120, 0.0328, 0.0289], [140, 0.0419, 0.0114], [160, 0.0425, -0.008], [180, 0.0345, -0.0263]]) write(pen, MARKS, on, 0.0009, SPEED[0] + u, v, 0.0047, kmh, 0.0007);
  // The turns of the engine: a big dot for each 1,000, red from 6,000 on
  for (let i = 0; i <= 80; i++) {
    const t = revsAt(i / 10), mat = i >= 60 ? HOT : MARKS;
    if (i % 10 === 0) { ink(mat, REVS, R, t, 0.0016, 14); if (i) write(pen, MARKS, on, 0.0009, ...to(REVS, 0.0465, t), 0.0053, i / 10, 0.00078); } else if (i % 5 === 0) tick(mat, REVS, t);
    else ink(mat, REVS, R, t, 0.0004, 6);
  }
  const [a, b] = [SPEED[0], REVS[0]];
  line(a, 0.0164, 0.0402); line(a, 0.0068, 0.0092); line(a, -0.0092, -0.007); line(a, -0.0263, -0.017); side(a + 0.0128, a + 0.0375);
  line(b, 0.0073, 0.041); line(b, -0.0264, -0.0069); side(b + 0.013, b + 0.04);
  write(pen, MARKS, on, 0.0009, 0.2046, -0.0178, 0.0032, 'km/h', 0.0005);
  write(pen, MARKS, on, 0.0009, 0.3395, -0.018, 0.0039, 'x1000 r/min', 0.00055);
  // Two faint lines join both windows beside the middle
  for (const u of [a - 0.0132, a + 0.0132]) stroke(pen, HOLE, on, 0.0004, [[u, -0.0099], [u, 0.0095]], 0.0004);
  for (const m of [a, b]) turned(pen, HUB, on(m, 0, 0.0004), on.out, [[0, 0.0064], [0.0032, 0.0064], [0.004, 0.0057], [0.004, 0]], 24, 0);
}

// Thin grey lines like those on a sheet of paper, 7.6 mm from one to the next, but not where a dial is
function levels(pen, on, [u0, u1]) {
  const free = [[...SPEED, 0.0541], [...REVS, 0.0541], [...WELLS.fuel.at, 0.0226], [...WELLS.heat.at, 0.0234]];
  for (let i = 1; i < 12; i++) {
    const v = -0.0288 + i * 0.00758;
    let parts = [[u0 + 0.001 + i * 0.0004, u1 - 0.001 - i * 0.0009]];
    for (const [cu, cv, r] of free) { const w = Math.sqrt(Math.max(0, r * r - (v - cv) ** 2)); if (w) parts = parts.flatMap(([a, b]) => [[a, Math.min(b, cu - w)], [Math.max(a, cu + w), b]]).filter(([a, b]) => b - a > 0.0015); }
    for (const [a, b] of parts) stroke(pen, LEVEL, on, 0.0004, [[a, v], [b, v]], 0.00035);
  }
  // Below them two boxes: one for the knob that sets the trip back to 0, one for the lamps that warn
  stroke(pen, LEVEL, on, 0.0004, [[0.1939, -0.0412], [0.1939, -0.0288], [0.4314, -0.0288], [0.4314, -0.0412]], 0.00035);
  stroke(pen, LEVEL, on, 0.0004, [[0.352, -0.0288], [0.352, -0.0412]], 0.00035);
}

// E and F, C and H: a bar whose ends are bent down, a small picture on the disc below, and the needle that comes up from behind that
function small(pen, on, lever, { at: [u, v], foot }, [left, right]) {
  const far = 0.0004 - DEEP, top = v + 0.0075, low = v + 0.0046, end = v + 0.0012, fuel = lever === LEVER.fuel;
  for (const s of [-1, 1]) {
    const mat = !fuel && s > 0 ? SUNK_HOT : SUNK, leg = [[0.0155, top], [0.0132, end], [0.0112, end], [0.0135, low]].map(([a, b]) => [u + s * a, b]);
    flat(pen, mat, on, far, leg);
    flat(pen, mat, on, far, [[u + s * 0.0155, top], [u + s * 0.0135, low], [u + s * (fuel ? 0.0005 : mat === SUNK_HOT ? 0.0072 : 0), low], [u + s * (fuel ? 0.0005 : mat === SUNK_HOT ? 0.0072 : 0), top]]);
    if (mat === SUNK_HOT) flat(pen, SUNK, on, far, rect(u, u + 0.0068, low, top));
    write(pen, SUNK, on, far, u + s * 0.012, v + 0.011, 0.0042, s < 0 ? left : right, 0.0006);
  }
  needle(pen, on, lever, foot, SMALL.rest, [-0.012, 0.0313, 0.001, 0.0007], 0.0034 - DEEP, [lit(0xf08418, 1.7), lit(0xd86f14, 1.7)]);
}
function pictures(pen, on) {
  const far = 0.0006, line = (mat, pts, wide, closed = false) => stroke(pen, mat, on, far, pts, wide, closed), shape = (mat, pts) => filled(pen, mat, pts.map(([u, v]) => on(u, v, far)), on.out);
  // A pump with its hose
  let [u, v] = [0.1676, -0.0195];
  line(MARKS, [[u - 0.0012, v - 0.0026], [u - 0.0012, v + 0.0025], [u + 0.0014, v + 0.0025], [u + 0.0014, v - 0.0026]], 0.0008);
  flat(pen, MARKS, on, far, rect(u - 0.0012, u + 0.0014, v - 0.0026, v + 0.0002));
  flat(pen, MARKS, on, far, rect(u - 0.0021, u + 0.0023, v - 0.0033, v - 0.0024));
  line(MARKS, arcs([[u + 0.0021, v + 0.0026], [u + 0.0037, v + 0.0008, 0.0008], [u + 0.0037, v - 0.002, 0.0007], [u + 0.0026, v - 0.0022, 0.0006], [u + 0.0026, v - 0.0002, 0.0005], [u + 0.0018, v - 0.0002]], 3), 0.0006);
  // A thermometer in water
  [u, v] = [0.4574, -0.0189];
  line(MARKS, [[u, v - 0.0002], [u, v + 0.0035]], 0.0011);
  flat(pen, MARKS, on, far, dots(u, v - 0.0008, 0.0011, 12));
  for (const k of [0.0008, 0.002, 0.0032]) line(MARKS, [[u + 0.0008, v + k], [u + 0.0022, v + k]], 0.0005);
  for (const [k, from] of [[-0.0008, 0.0016], [-0.0028, 0]]) for (const s of from ? [-1, 1] : [0]) line(MARKS, Array.from({ length: 9 }, (_, i) => { const w = s ? s * (from + (i / 8) * 0.0026) : (i / 8 - 0.5) * 0.0084; return [u + w, v + k + Math.sin(w * 2300) * 0.00035]; }), 0.0005);
  // Four lamps: a door is open, the hand brake is on, the battery, the oil
  v = -0.0352;
  {
    const mat = RED(SIGNS.door);
    line(mat, panel(0.368 - 0.0015, 0.368 + 0.0015, v - 0.0037, v + 0.0037, 0.0012, { n: 3 }), 0.0006, true);
    for (const k of [-0.0014, 0.0012]) line(mat, [[0.368 - 0.0015, v + k], [0.368 + 0.0015, v + k]], 0.0005);
    for (const s of [-1, 1]) for (const k of [0.0012, -0.0012]) line(mat, [[0.368 + s * 0.0017, v + k], [0.368 + s * 0.0037, v + k - 0.0012]], 0.0006);
  }
  {
    const mat = RED(SIGNS.brake);
    u = 0.3857;
    line(mat, dots(u, v, 0.0026, 20), 0.0006, true);
    line(mat, [[u, v + 0.0015], [u, v - 0.0004]], 0.0007);
    flat(pen, mat, on, far, dots(u, v - 0.0014, 0.00042, 8));
    for (const s of [0, 180]) line(mat, Array.from({ length: 9 }, (_, i) => to([u, v], 0.0038, s - 48 + i * 12)), 0.0006);
  }
  {
    const mat = RED(SIGNS.battery);
    u = 0.4037;
    line(mat, rect(u - 0.0036, u + 0.0036, v - 0.0024, v + 0.0018), 0.0006, true);
    for (const s of [-1, 1]) { flat(pen, mat, on, far, rect(u + s * 0.0022 - 0.0008, u + s * 0.0022 + 0.0008, v + 0.0021, v + 0.0029)); line(mat, [[u + s * 0.0019 - 0.0009, v - 0.0002], [u + s * 0.0019 + 0.0009, v - 0.0002]], 0.0005); }
    line(mat, [[u + 0.0019, v - 0.0011], [u + 0.0019, v + 0.0007]], 0.0005);
  }
  {
    const mat = RED(SIGNS.oil);
    u = 0.4206;
    shape(mat, [[u - 0.0026, v - 0.0019], [u + 0.0016, v - 0.0019], [u + 0.0034, v + 0.0012], [u + 0.003, v + 0.0014], [u + 0.0014, v], [u + 0.0009, v + 0.0007], [u - 0.0026, v + 0.0007]]);
    flat(pen, mat, on, far, rect(u - 0.0013, u - 0.0001, v + 0.0007, v + 0.0014));
    flat(pen, mat, on, far, rect(u - 0.002, u + 0.0006, v + 0.0014, v + 0.0019));
    line(mat, [[u - 0.0026, v + 0.0003], [u - 0.0042, v + 0.0012]], 0.0006);
    flat(pen, mat, on, far, dots(u + 0.0037, v - 0.0004, 0.0005, 8));
  }
  write(pen, AMBER(SIGNS.fuel), on, far, 0.1716, 0.0279, 0.0025, 'FUEL WARNING', 0.00036);
  for (const [at, s, n] of [[0.2957, -1, SIGNS.left], [0.3291, 1, SIGNS.right]]) {
    flat(pen, INK, on, 0.0004, panel(at - 0.0062, at + 0.0062, 0.0458, 0.0572, 0.001, { n: 1 }));
    arrow(pen, GREEN(n), on, far, at + s * 0.0002, 0.0515, s, 0.0049);
  }
  // The knob for the trip
  write(pen, MARKS, on, far, 0.2171, -0.0353, 0.0034, 'TRIPMETER', 0.0005);
  for (const at of [0.2378, 0.2401, 0.2424]) flat(pen, MARKS, on, far, dots(at, -0.0353, 0.0006, 8));
  turned(pen, HOLE, on(0.2479, -0.0357, 0), on.out, [[0, 0.0046], [0.0003, 0.0046]], 20, 1);
  turned(pen, SOOT, on(0.2479, -0.0357, 0), on.out, [[0, 0.0036], [0.0078, 0.0036], [0.0084, 0.003], [0.0084, 0.0016], [0.0068, 0.0013], [0.0068, 0]], 20, 0);
}

// ---------- all of it ----------

// o: where the line between both big needles would begin, at 0. outline: the edge of the plate, [u, v]. size: how big one metre of all these numbers is in the car
export function dials(pen, o, outline, size) {
  const up = [AXES.dial[1], -AXES.dial[0], 0], flat0 = plane([o[0], o[1], 0], RIGHT, up), on = Object.assign((u, v, c = 0) => flat0(o[2] + u * size, v * size, c), { up, size, out: flat0.out });
  plate(pen, on, outline);
  levels(pen, on, [Math.min(...outline.map(([u]) => u)), Math.max(...outline.map(([u]) => u))]);
  scales(pen, on);
  counter(pen, on, LEVER.far, COUNTERS.far, false);
  counter(pen, on, LEVER.trip, COUNTERS.trip, true);
  small(pen, on, LEVER.fuel, WELLS.fuel, 'EF');
  small(pen, on, LEVER.heat, WELLS.heat, 'CH');
  pictures(pen, on);
  needle(pen, on, LEVER.speed, SPEED, speedAt(0), [0.0112, 0.0506, 0.00205, 0.0008], 0.0048);
  needle(pen, on, LEVER.revs, REVS, revsAt(0), [0.0112, 0.0506, 0.00205, 0.0008], 0.0048);
}
