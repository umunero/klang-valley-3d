// What stands between the front seats of the first Proton Saga whose parts move: the tray for cassettes, the gear lever in its bellows, the switches of the windows, the hand brake, a small box behind it, and the buckles of the belts.
// It follows photos of a restored one from 1990, see docs/handover/saga.md: the places were measured in them, together with those of the dashboard. How the box ends behind the seats is a guess.
// Only sagacabin.js loads this. Places are those of the car: x forward, y up, z to the right, the side of the driver.

import { K, add, cross, dot, mix, sub, unit } from './carshapes.js';
import { hardOf, hideOf } from './cabinpaint.js';
import { LEVER, PIVOTS, moved } from './sagalevers.js';
import { around } from './sagalight.js';
import { AHEAD, LEFT, RIGHT, UP, arcs, bar, bezel, dots, flat, loft, panel, pebble, pierced, plane, rect, spline, stroke, turned } from './shaping.js';

const PLASTIC = hardOf(0x302f2e), GRAIN = hideOf(0x2b2a29), PANEL = hardOf(0x31302e), RUBBER = hardOf(0x17181a), SOOT = hardOf(0x1b1d20), KNOB = hideOf(0x454443), WHITE = hardOf(0xd9d7cc), RED = hardOf(0x561b13);
const HOLE = { hex: 0x030303, kind: K.trim }, STEEL = { hex: 0xaeb1b1, kind: K.cast };
const DECK = 0.375, WIDE = 0.09; // how high its flat top lies, and half its width

// Something sunk into a flat piece gets darker the deeper it is
function sunk(pen, on, draw) {
  const { dim } = pen;
  pen.dim = (p, way) => 1 - (1 - dim(p, way)) * Math.exp(Math.min(0, dot(sub(p, on(0, 0)), on.out)) / 0.022);
  draw();
  pen.dim = dim;
}
// The four walls of a hole and its ground, or walls that stand free: from u0 to u1, from v0 to v1, as deep as said
function pit(pen, mat, on, [u0, u1, v0, v1], deep, from = 0, ground = mat) {
  const up = sub(on(0, 1), on(0, 0)), right = sub(on(1, 0), on(0, 0)), back = (v) => v.map((q) => -q), wall = (a, b, way) => { for (const [f, t] of [[from, deep * 0.35], [deep * 0.35, deep]]) pen.look(mat, [on(...a, -f), on(...b, -f), on(...b, -t), on(...a, -t)], way); };
  wall([u0, v0], [u1, v0], up);
  wall([u0, v1], [u1, v1], back(up));
  wall([u0, v0], [u0, v1], right);
  wall([u1, v0], [u1, v1], back(right));
  if (ground) flat(pen, ground, on, -deep, rect(u0, u1, v0, v1));
}

// ---------- the tray ----------

// It slopes towards the seats: a wide compartment with a step on the left, three narrow ones for cassettes on the right
function tray(pen) {
  const on = plane([0.5865, 0.4322, 0], RIGHT, [0.095, 0.0885, 0]), U = 0.0995, V = 0.0649, [u0, u1, v0, v1] = [-U + 0.0095, U - 0.0135, -V + 0.0125, V - 0.0085];
  // Below its frame stands a body that is a little wider; it goes down to the carpet
  const side = [[0.665, 0.3], [0.665, 0.452], [0.6485, 0.4685], [0.55, 0.377], [0.53, 0.366], [0.53, 0.3]];
  for (const s of [-1, 1]) pen.look(PLASTIC, side.map(([x, y]) => [x, y, s * 0.1012]), [0, 0, s]);
  pen.look(PLASTIC, [[0.665, 0.3, -0.1012], [0.665, 0.3, 0.1012], [0.665, 0.452, 0.1012], [0.665, 0.452, -0.1012]], AHEAD);
  pebble(pen, PLASTIC, on, panel(-U - 0.0017, U + 0.0017, -V - 0.001, V + 0.004, 0.006, { n: 3, across: 3, up: 2 }), [[0, -0.034], [0, -0.0165], [0.0008, -0.0152], [0.0022, -0.0148]], { lid: false });
  pebble(pen, PLASTIC, on, panel(-U, U, -V, V, 0.0045, { n: 3, across: 3, up: 2 }), [[0, -0.018], [0, -0.0016], [0.0006, -0.0004], [0.0018, 0]], { lid: false });
  const inner = panel(-U + 0.0018, U - 0.0018, -V + 0.0018, V - 0.0018, 0.0027, { n: 2 });
  pierced(pen, PLASTIC, on, 0, inner, [u0, u1, v0, v1]);
  sunk(pen, on, () => {
    const a = 0.0035, b = 0.0065; // the wall between both compartments
    pit(pen, PANEL, on, [u0, a, v0, v1], 0.085);
    flat(pen, PLASTIC, on, 0, rect(a, b, v0, v1));
    // The step at the right of the wide one
    const [s0, high] = [-0.034, 0.047];
    flat(pen, PLASTIC, on, -high, rect(s0, a, v0, v1));
    pen.look(PANEL, [on(s0, v0, -high), on(s0, v1, -high), on(s0, v1, -0.085), on(s0, v0, -0.085)], LEFT);
    pit(pen, PANEL, on, [b, u1, v0, v1], 0.062);
    for (const u of [0.0345, 0.0575]) {
      flat(pen, STEEL, on, -0.0045, rect(u - 0.0006, u + 0.0006, v0, v1 - 0.012));
      for (const s of [-1, 1]) pen.look(PANEL, [on(u + s * 0.0006, v0, -0.0045), on(u + s * 0.0006, v1 - 0.012, -0.0045), on(u + s * 0.0006, v1, -0.062), on(u + s * 0.0006, v0, -0.062)], [0, 0, s]);
      for (const v of [-0.026, 0.004]) pebble(pen, SOOT, on, panel(u - 0.0075, u - 0.001, v, v + 0.012, 0.002, { n: 1 }), [[0, -0.05], [0, -0.032], [0.001, -0.031]]); // the springs that hold a cassette
    }
  });
  // At the side of the driver a small plug in its holder
  const plug = plane([0.603, 0.392, 0.1014], [-1, 0, 0], [0.12, 1, 0]);
  pebble(pen, SOOT, plug, panel(-0.0115, 0.0115, -0.0205, 0.0205, 0.0075, { n: 3 }), [[0, 0], [0, 0.0052], [0.001, 0.0072], [0.003, 0.0082]]);
  turned(pen, RUBBER, plug(0, 0.003, 0.008), plug.out, [[0, 0.0066], [0.006, 0.0062], [0.0078, 0.0048], [0.008, 0]], 12, 0);
}

// ---------- the gear lever ----------

// The first of the folds stays where it is, and from the cone on all goes along with the stick
const bellows = ([, y]) => Math.max(0, Math.min(1, (y - 0.378) / 0.0815));
function lever(pen) {
  moved(pen, LEVER.stick, PIVOTS.stick, () => stick(pen), bellows);
}
function stick(pen) {
  // Eight folds, each a little smaller than the one below, then a smooth cone with a collar
  const ring = (x, y, hx, hz, r = 0.013) => panel(-hx, hx, -hz, hz, Math.min(r, hx * 0.7, hz * 0.7), { n: 3 }).map(([u, v]) => [x + u, y, v]), at = (t) => [mix(0.4255, 0.4165, t), mix(0.383, 0.4555, t), mix(0.0605, 0.0445, t), mix(0.0555, 0.0295, t)], folds = [];
  for (let i = 0; i < 8; i++) {
    const [x, y, hx, hz] = at(i / 8), [x1, , h1, k1] = at((i + 1) / 8);
    folds.push(ring(x, y, hx + 0.0016, hz + 0.0016), ring(x, y + 0.0026, hx + 0.0034, hz + 0.0034), ring(x, y + 0.0056, hx + 0.0022, hz + 0.0022), ring(x1, y + 0.0074, h1 - 0.0006, k1 - 0.0006));
  }
  loft(pen, RUBBER, [ring(0.4255, 0.376, 0.063, 0.058), ...folds, ring(0.4165, 0.457, 0.0448, 0.0298, 0.009), ring(0.4155, 0.4595, 0.0425, 0.0282, 0.008), ring(0.394, 0.4995, 0.0148, 0.0136, 0.005), ring(0.3935, 0.501, 0.0152, 0.014, 0.005), ring(0.392, 0.5055, 0.0146, 0.0134, 0.005), ring(0.3918, 0.506, 0.0116, 0.0106, 0.004), ring(0.392, 0.5035, 0.0105, 0.0095, 0.004), ring(0.3922, 0.503, 0.001, 0.001, 0.0006)]);
  bar(pen, SOOT, spline([[0.396, 0.492, 0], [0.387, 0.509, 0], [0.3725, 0.5265, 0], [0.3555, 0.544, 0]], 2), 0.0056, { n: 10 });
  // The knob: like a pear, with the way of the gears cut into it
  const way = unit([-0.0375, 0.111, 0]), foot = [0.3585, 0.5365, 0];
  turned(pen, KNOB, foot, way, [[0, 0.0098], [0, 0.0114], [0.0008, 0.0124], [0.012, 0.0132], [0.026, 0.0145], [0.04, 0.0166], [0.054, 0.0198], [0.066, 0.023], [0.077, 0.025], [0.087, 0.0254], [0.096, 0.0239], [0.103, 0.0211], [0.108, 0.0177], [0.1117, 0.0137], [0.1141, 0.0092], [0.1155, 0.0046], [0.116, 0]], 28, 0);
  const face = plane(add(foot, way, 0.1168), RIGHT, [way[1], -way[0], 0]);
  for (const line of [[[-0.0065, 0.0052], [-0.0065, -0.0052]], [[0, 0.0052], [0, -0.0052]], [[0.0065, 0.0052], [0.0065, -0.0052]], [[-0.0065, 0], [0.0065, 0]]]) {
    // It lies on the bulge of the knob
    stroke(pen, SOOT, Object.assign((u, v, c) => face(u, v, c - (u * u + v * v) * 21), { out: face.out }), 0.0002, line.length === 2 ? [line[0], line[0].map((q, k) => (q + line[1][k]) / 2), line[1]] : line, 0.0009);
  }
}

// ---------- the flat top ----------

function deck(pen) {
  const on = plane([0, DECK, 0], RIGHT, AHEAD); // places on it: to the right, forward, up
  const back = -0.012, front = 0.542, body = arcs([[-WIDE, back], [WIDE, back], [WIDE, front], [-WIDE, front]], 1, [3, 8, 3, 8]);
  pebble(pen, PLASTIC, on, body, [[-0.004, -0.07], [-0.001, -0.02], [0, -0.004], [0.0008, -0.0012], [0.0026, 0]], { lid: false });
  const tile = (mat, far, ...at) => flat(pen, mat, on, far, rect(...at)), e = 0.0026, [b0, b1] = [-0.0785, 0.0785]; // the inner side of the two ledges
  for (const s of [-1, 1]) for (const [a, b] of [[back + e, 0.2], [0.2, front - e]]) tile(PLASTIC, 0, Math.min(s * b1, s * (WIDE - e)), Math.max(s * b1, s * (WIDE - e)), a, b);
  // Around the lever, with a line all around
  tile(PLASTIC, 0, b0, b1, 0.362, front - e);
  stroke(pen, HOLE, on, 0.0003, panel(b0 + 0.002, b1 - 0.002, 0.3635, 0.5, 0.004, { n: 1 }), 0.0009, true);
  // Behind it a small tray in a raised frame
  const [t0, t1] = [0.3105, 0.3595];
  tile(PLASTIC, 0, b0, b1, 0.292, 0.305);
  pebble(pen, PLASTIC, on, panel(b0, b1, 0.3035, 0.3635, 0.004, { n: 2, across: 2 }), [[0, 0], [0, 0.0018], [0.0007, 0.0028], [0.0018, 0.003]], { lid: false });
  pierced(pen, PLASTIC, on, 0.003, panel(b0 + 0.0018, b1 - 0.0018, 0.3053, 0.3617, 0.0022, { n: 1 }), [-0.0605, 0.0605, t0 + 0.004, t1 - 0.004]);
  sunk(pen, on, () => pit(pen, PANEL, on, [-0.0605, 0.0605, t0 + 0.004, t1 - 0.004], 0.013, -0.003, PLASTIC));
  // Two grooves across, then a smooth brown cover, and beside it the lower place in which the hand brake lies
  for (const x of [0.2965, 0.2895]) stroke(pen, HOLE, on, 0.0004, [[-WIDE + 0.003, x], [WIDE - 0.003, x]], 0.0016);
  tile(PLASTIC, 0, b0, b1, 0.284, 0.292);
  const left = -0.047;
  sunk(pen, on, () => {
    const low = [b0, left, 0.108, 0.284];
    pit(pen, PANEL, on, low, 0.012);
    tile(PANEL, -0.0022, left + 0.0015, b1, 0.2035, 0.284);
    pen.look(PLASTIC, [on(left, 0.2035, 0), on(left, 0.284, 0), on(left + 0.0015, 0.284, -0.0022), on(left + 0.0015, 0.2035, -0.0022)], [0, 1, 1]);
    pen.look(PLASTIC, [on(left, 0.284, 0), on(b1, 0.284, 0), on(b1, 0.2825, -0.0022), on(left, 0.2825, -0.0022)], [-1, 1, 0]);
  });
  // A blank plate, and the switches for the windows: they rock forward and back
  tile(PLASTIC, 0, left, b1, 0.1275, 0.2035);
  pebble(pen, PLASTIC, on, panel(left + 0.002, -0.0035, 0.1335, 0.2015, 0.002, { n: 1 }), [[0, 0], [0, 0.0006], [0.0006, 0.0011]]);
  for (const u of [0.0175, 0.0545]) {
    pebble(pen, SOOT, on, panel(u - 0.0178, u + 0.0178, 0.1345, 0.2015, 0.0022, { n: 2 }), [[0, 0], [0, 0.0014], [0.0009, 0.0024]], { lid: false });
    pierced(pen, SOOT, on, 0.0024, panel(u - 0.0169, u + 0.0169, 0.1354, 0.2006, 0.0013, { n: 1 }), [u - 0.0102, u + 0.0102, 0.1455, 0.1905]);
    sunk(pen, on, () => pit(pen, SOOT, on, [u - 0.0102, u + 0.0102, 0.1455, 0.1905], 0.004, -0.0024, HOLE));
    // The rocker: both ends higher than its middle
    const rock = (v) => 0.0036 + 0.0024 * ((v - 0.168) / 0.021) ** 2, line = [0.1465, 0.1478, 0.1505, 0.158, 0.168, 0.178, 0.1855, 0.1882, 0.1895];
    loft(pen, RUBBER, line.map((v, i) => { const end = i === 0 || i === line.length - 1; return [[-0.0095, -0.003], [-0.0095, 0], [-0.0088, 0.0009], [0.0088, 0.0009], [0.0095, 0], [0.0095, -0.003]].map(([w, h]) => on(u + w, v, end ? Math.min(h, 0) - 0.002 : h + rock(v))); }), { closed: false, out: UP });
    for (const [v, s] of [[0.1585, -1], [0.1785, 1]]) {
      const sign = Object.assign((a, b, c) => on(u - b, v + a, rock(v + a) + 0.0011 + c), { out: UP }), k = 0.0068;
      stroke(pen, WHITE, sign, 0, [[s * k, 0], [0, k * 0.8], [0, k * 0.36], [-s * k * 0.75, k * 0.36], [-s * k * 0.75, -k * 0.36], [0, -k * 0.36], [0, -k * 0.8]], 0.0009, true);
    }
  }
  // The hand brake comes out of a frame with a cover of rubber
  const hole = [-0.0585, -0.0165, 0.004, 0.0995];
  tile(PLASTIC, 0, b0, left, 0.1, 0.108);
  tile(PLASTIC, 0, left, b1, 0.1, 0.1275);
  tile(PLASTIC, 0, b0, hole[0], back + e, 0.1);
  tile(PLASTIC, 0, hole[1], b1, back + e, 0.1);
  tile(PLASTIC, 0, hole[0], hole[1], back + e, hole[2]);
  bezel(pen, PLASTIC, on, panel(hole[0] - 0.003, hole[1] + 0.003, hole[2] - 0.003, 0.1025, 0.005, { n: 3 }), 0.0046, 0.0022, 0.0008, RUBBER);
  brake(pen);
}

// ---------- the hand brake ----------

// It is drawn as it stands on the photo: pulled up, so that it holds the car. Let down it lies just above the flat top; its sleeve bends then
function brake(pen) {
  moved(pen, LEVER.hand, PIVOTS.hand, () => grip(pen), ([x]) => Math.max(0, Math.min(1, (x - 0.012) / 0.115)));
}
function grip(pen) {
  const z = -0.0375, { dim } = pen;
  pen.dim = around([0.17, 0.49, z], 0.03);
  // Its sleeve of rubber, then a grip with flat sides, and the button in front
  const line = [[0.012, 0.366], [0.03, 0.379], [0.06, 0.4], [0.095, 0.4265], [0.138, 0.46]];
  bar(pen, RUBBER, spline(line.map(([x, y]) => [x, y, z]), 2), (i) => 0.0112 + i * 0.0002, { n: 12, up: RIGHT, flat: 1.15 });
  const way = unit([0.0945, 0.0695, 0]), up = [-way[1], way[0], 0], at = (far, w, low, high, r) => panel(-w, w, low, high, r, { n: 2 }).map(([u, v]) => add(add([0.132 + way[0] * far, 0.4595 + way[1] * far, z + u], up, v), up, 0));
  loft(pen, GRAIN, [at(-0.002, 0.0004, -0.0004, 0.0004, 0.0002), at(-0.002, 0.0108, -0.0145, 0.0142, 0.004), at(0.0012, 0.0126, -0.0164, 0.0162, 0.0045), at(0.006, 0.0132, -0.0172, 0.0172, 0.0045), at(0.055, 0.0136, -0.0188, 0.0195, 0.0045), at(0.1, 0.0138, -0.0205, 0.0214, 0.0045), at(0.1135, 0.0138, -0.021, 0.022, 0.0045), at(0.1172, 0.0126, -0.0196, 0.0206, 0.0042), at(0.118, 0.0104, -0.0172, 0.0182, 0.0036), at(0.118, 0.0004, -0.0004, 0.0004, 0.0002)]);
  const tip = add(add([0.132, 0.4595, z], way, 0.117), up, 0.006);
  turned(pen, SOOT, tip, way, [[0, 0.0098], [0.0016, 0.0094]], 16, 1);
  turned(pen, STEEL, tip, way, [[0, 0.0074], [0.0105, 0.0074], [0.0132, 0.0064], [0.0146, 0.0044], [0.0149, 0]], 16, 0);
  pen.dim = dim;
}

// ---------- behind it ----------

function box(pen) {
  // The top steps down with a round grained edge, and there the box for small things begins. Its lid is padded.
  const outline = [[-0.0095, 0.37], [-0.02, 0.3675], [-0.0285, 0.3625], [-0.0345, 0.3555], [-0.042, 0.351], [-0.055, 0.3498], [-0.24, 0.3485], [-0.2475, 0.3455], [-0.252, 0.338], [-0.2535, 0.3]];
  const half = [[WIDE + 0.004, -0.06], [WIDE + 0.001, -0.016], [WIDE - 0.001, -0.007], [WIDE - 0.0055, -0.0018], [WIDE - 0.012, 0], [0.04, 0]], row = [...half.map(([w, d]) => [-w, d]), ...half.slice().reverse()];
  loft(pen, GRAIN, outline.map(([x, y]) => row.map(([w, d]) => [x, Math.max(0.29, y + d), w])), { closed: false, out: UP });
  const slots = plane([-0.0262, 0.3645, -0.0705], RIGHT, [0.86, 0.5, 0]);
  for (let i = 0; i < 6; i++) flat(pen, HOLE, slots, 0.0006, panel(-0.0135 + i * 0.0048, -0.0107 + i * 0.0048, -0.0072, 0.0072, 0.0012, { n: 1 }));
  const lid = plane([-0.146, 0.3493, 0], RIGHT, AHEAD);
  flat(pen, HOLE, lid, 0.0004, panel(-0.0735, 0.0735, -0.0835, 0.0785, 0.0125));
  pebble(pen, GRAIN, lid, panel(-0.0715, 0.0715, -0.0815, 0.0765, 0.0125, { n: 4, across: 4, up: 4 }), [[0, 0], [0, 0.0035], [0.0015, 0.0066], [0.0048, 0.0088], [0.0105, 0.0098]]);
  pebble(pen, SOOT, lid, panel(-0.017, 0.017, 0.0745, 0.081, 0.002, { n: 2 }), [[0, 0], [0, 0.0045], [0.0012, 0.0058]]);
}

// ---------- the buckles ----------

// Grey-brown housings on stiff stalks that lean forward beside both seats, the left one far more. Each has its button at the end, where the tongue goes in.
export function buckles(pen) {
  for (const [z, s, foot, top, stalk] of [[-0.1005, -1, [0.055, 0.4165], [0.153, 0.4585], [[-0.052, 0.335], [-0.03, 0.362], [0.012, 0.3935], [0.06, 0.419]]], [0.1005, 1, [0.032, 0.4445], [0.0925, 0.5335], [[-0.05, 0.335], [-0.036, 0.362], [-0.008, 0.396], [0.036, 0.4505]]]]) {
    pen.dim = around([mix(foot[0], top[0], 0.6), mix(foot[1], top[1], 0.6) + 0.02, z], 0.035);
    const long = Math.hypot(top[0] - foot[0], top[1] - foot[1]), way = [(top[0] - foot[0]) / long, (top[1] - foot[1]) / long, 0], on = plane([...foot, z], RIGHT, cross(way, RIGHT)); // on it: to the right, across the housing, and along it
    bar(pen, SOOT, spline(stalk.map(([x, y]) => [x, y, z]), 3), 0.0105, { flat: 0.36, up: RIGHT, n: 10 });
    // Its outline from the foot to the end: it gets broader, with a bend in the edge at the back
    const slice = (far, low, high, w, r) => panel(-w, w, low, high, r, { n: 3, up: 2 }).map(([u, v]) => on(u, v, far));
    loft(pen, KNOB, [slice(-0.002, -0.0002, 0.0002, 0.0002, 0.0001), slice(-0.002, -0.0145, 0.0145, 0.0076, 0.0035), slice(0.0006, -0.0168, 0.0168, 0.0092, 0.0045), slice(0.005, -0.0178, 0.0178, 0.0102, 0.005), slice(0.034, -0.0206, 0.0205, 0.0108, 0.005), slice(0.048, -0.0228, 0.0226, 0.0112, 0.005), slice(0.072, -0.0236, 0.0234, 0.0114, 0.005), slice(long - 0.0045, -0.024, 0.0238, 0.0114, 0.005), slice(long - 0.0012, -0.0232, 0.023, 0.0106, 0.0045), slice(long, -0.0216, 0.0214, 0.0088, 0.0036), slice(long, -0.0002, 0.0002, 0.0002, 0.0001)]);
    // The red button takes more than half of the end. It goes around its edge on the side towards the middle of the car: whoever sits there sees only a line of it. Beside it the slot
    const end = plane([...top, z], RIGHT, cross(way, RIGHT)), wrap = (w, u0, u1, r) => (s > 0 ? panel(-u1, -u0, w[0], w[1], r, { n: 2, up: 3 }) : panel(u0, u1, w[0], w[1], r, { n: 2, up: 3 }));
    pebble(pen, RED, end, wrap([-0.0215, 0.0065], -0.0084, 0.0112, 0.0024), [[0.0004, -0.0132], [-0.0009, -0.0122], [-0.0011, -0.0015], [-0.0003, 0.0009], [0.0016, 0.0017]]);
    pebble(pen, SOOT, end, panel(-0.009, 0.009, 0.009, 0.0195, 0.0018, { n: 1 }), [[0, 0], [0.0006, 0.0008]]);
    flat(pen, HOLE, end, 0.0009, panel(-0.0072, 0.0072, 0.0125, 0.0152, 0.0008, { n: 1 }));
    // Both broad sides: a line across below the end, two screws in the middle, and further down a field with the words of its maker, which are left out
    for (const side of [-1, 1]) {
      const face = plane(on(side * 0.0111, 0, 0), way.map((q) => -side * q), cross(way, RIGHT)), far = (u) => -side * u; // far: how far along the housing, from its foot
      if (side === s) flat(pen, HOLE, face, 0.0004, rect(...[far(long - 0.014), far(long - 0.0131)].sort((a, b) => a - b), -0.0225, 0.0222));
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
