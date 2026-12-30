// What stands behind the steering wheel of the first Proton Saga of 1990: the cover of the column, the lock with its key, and a lever at each side.
// Four photos of a restored one were measured together, see docs/handover/saga.md. Every place is told from the middle of the wheel's rim: how far behind it, to the right and up.
// Only sagadash.js loads this. The left side of the cover and what lies behind it were on no photo.

import { K, add, cross, mix, sub, unit } from './carshapes.js';
import { hardOf } from './cabinpaint.js';
import { AXES, LEVER, LOCK, PIVOTS, SIZE, STALK, TILT, WIPE, behind, moved } from './sagalevers.js';
import { around } from './sagalight.js';
import { RIGHT, TURN, UP, arcs, bar, bezel, dots, filled, flat, hoop, loft, panel, pebble, plane, rect, shrink, strap, stroke, turned, spline } from './shaping.js';

const UPPER = hardOf(0x434140), LOWER = hardOf(0x363331), SOOT = hardOf(0x18191b), COATED = hardOf(0x101113), RUBBER = hardOf(0x131415), MILK = hardOf(0xd9d7cc);
const HOLE = { hex: 0x030303, kind: K.trim }, STEEL = { hex: 0xaeb1b1, kind: K.cast }, COPPER = { hex: 0xa8705a, kind: K.cast }, BRASS = hardOf(0x40392a), EDGE = hardOf(0x4d4945);
const AXIS = AXES.column, BACK = AXIS.map((v) => -v);

// The right half of the outline of the cover, from its top to its bottom: how far to the side, and up or down. 1 is as far as it goes there.
const HALF = [[0, 1], [0.36, 1], [0.6, 0.985], [0.69, 0.935], [0.755, 0.85], [0.82, 0.72], [0.875, 0.585], [0.93, 0.43], [0.965, 0.26], [0.99, 0.08], [1, -0.1], [0.995, -0.35], [0.97, -0.64], [0.93, -0.81], [0.86, -0.915], [0.74, -0.975], [0.5, -1], [0, -1]];
const FORM = [...HALF, ...HALF.slice(1, -1).reverse().map(([u, v]) => [-u, v])];
// Under the dashboard it ends slantwise: longer below than on top
const END = (v) => Math.min(0.24, 0.1345 + 1.4 * (0.0606 - v));
// Its outlines: how far back, how wide to each side, how low and how high, and how much of the way from there to that end. First a collar, then a narrow joint, then the two halves of it.
const COLLAR = [[0.0405, 0.036, 0.034, 0.034], [0.042, 0.0452, 0.0428, 0.0425], [0.0465, 0.0506, 0.0466, 0.0464], [0.054, 0.0527, 0.047, 0.048], [0.0808, 0.0566, 0.0466, 0.053], [0.0816, 0.0554, 0.0454, 0.0518], [0.0817, 0.0538, 0.0438, 0.0502], [0.0831, 0.0538, 0.0438, 0.0502], [0.0832, 0.0556, 0.0456, 0.052]];
const HALVES = [[0.0842, 0.0572, 0.0472, 0.0537], [0.1, 0.0588, 0.0486, 0.0583], [0.118, 0.0588, 0.0515, 0.0609], [0.118, 0.0588, 0.054, 0.0612, 0.5], [0.118, 0.0588, 0.0545, 0.0606, 0.975], [0.118, 0.0578, 0.0535, 0.0596, 0.995], [0.118, 0.0562, 0.0519, 0.058, 1]];
const place = ([far, wide, low, high, t = 0], [u, v]) => { const y = v * (v > 0 ? high : low); return [far + t * (END(y) - far), u * wide, y]; };
// How wide it is at a place of its side, so that what is painted there lies on it
const wide = (far, v) => {
  const line = HALF.map((p) => { const way = HALVES.map((row) => place(row, p)), k = Math.max(1, way.findIndex(([f]) => f >= far)), [a, b] = [way[k - 1], way[k]], t = (far - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; });
  const i = Math.max(1, line.findIndex(([, y]) => y <= v)), [a, b] = [line[i - 1], line[i]];
  return mix(a[0], b[0], (a[1] - v) / (a[1] - b[1]));
};
const beside = (s) => Object.assign((far, v, c = 0) => behind(far, s * (wide(far, v) + c), v), { out: [0, 0, s] });

function cover(pen) {
  const rings = [...COLLAR, ...HALVES].map((row) => FORM.map((p) => behind(...place(row, p))));
  loft(pen, LOWER, rings, { of: (r, i) => (r > 4 && r < 8 ? HOLE : r > 7 && FORM[i][1] + FORM[(i + 1) % FORM.length][1] > -0.2 ? UPPER : LOWER) });
  filled(pen, HOLE, rings.at(-1), AXIS);
  for (const s of [-1, 1]) {
    const on = beside(s);
    bezel(pen, LOWER, on, panel(0.0868, 0.1086, -0.0164, 0.0124, 0.0045, { n: 3 }), 0.0018, 0.0011, -0.0004, HOLE);
  }
  // On the right a groove leads from the slot to the housing of the lock, and behind that the joint of the halves goes on
  stroke(pen, HOLE, beside(1), 0.0005, [[0.1086, -0.0055], [0.118, -0.0059], [0.1425, -0.0068]], 0.0026);
  stroke(pen, HOLE, beside(-1), 0.0005, [[0.1086, -0.005], [0.118, -0.0052], [0.17, -0.0054], [0.224, -0.0054]], 0.0009);
  signs(pen, beside(1));
}
// Above the right slot small signs say what its lever does: three lamps with their beams beside a line, then the way of each indicator, all on a field with a fine edge
function signs(pen, on) {
  stroke(pen, EDGE, on, 0.0003, panel(0.0897, 0.1148, 0.0152, 0.0462, 0.0035, { n: 2, across: 3, up: 6 }), 0.0007, true);
  const line = (pts, thick, closed) => stroke(pen, MILK, on, 0.0005, pts, thick, closed), lamp = (v, k) => {
    line([[-0.0006, -0.002], [0.0012, -0.0018], [0.0021, 0], [0.0012, 0.0018], [-0.0006, 0.002]].map(([a, b]) => [0.1012 + a * k, v + b * k]), 0.0006 * k, true);
    for (const b of [-0.0015, 0, 0.0015]) line([[0.1012 - 0.0044 * k, v + (b - 0.0006) * k], [0.1012 - 0.0014 * k, v + b * k]], 0.0006 * k);
  };
  line([[0.094, 0.0195], [0.094, 0.0315], [0.094, 0.0435]], 0.0008);
  lamp(0.0372, 0.8);
  lamp(0.0311, 1.15);
  lamp(0.0252, 0.8);
  flat(pen, MILK, on, 0.0005, [[0.1056, 0.0362], [0.1124, 0.0362], [0.109, 0.0424]]);
  flat(pen, MILK, on, 0.0005, [[0.1056, 0.0258], [0.1124, 0.0258], [0.109, 0.0196]]);
  line(dots(0, 0, 0.0022, 14).map(([a, b]) => [0.109 + a * 1.25, 0.031 + b]), 0.0009, true);
}

// On the right the cover is broader, for the lock: a round body along the column, cut by the face in which the lock sits. Its outline to the right and up, and how far back that face lies there
const BODY = [[0.05, 0.0075], [0.0585, 0.0018], [0.066, -0.0014], [0.078, -0.0035], [0.09, -0.0056], [0.0975, -0.0085], [0.1035, -0.0132], [0.1072, -0.0195], [0.1088, -0.027], [0.109, -0.031], [0.1088, -0.035], [0.107, -0.042], [0.1032, -0.048], [0.0965, -0.0523], [0.087, -0.0545], [0.066, -0.0549], [0.04, -0.0536], [0.04, -0.02]];
const FACE = (u, v) => 0.1661 + (0.421 * (u - 0.088) - 0.158 * (v + 0.0309)) / 0.893;
function housing(pen) {
  const front = [[0.0027, 0], [0.0013, 0.0005], [0.0004, 0.0014], [0, 0.0028]].map(([d, far]) => shrink(BODY, d).map(([u, v]) => behind(FACE(u, v) + far, u, v)));
  const back = [[0, -0.003], [0.001, -0.0006], [0.0028, 0]].map(([d, far]) => shrink(BODY, d).map(([u, v]) => behind(END(v) + far, u, v)));
  loft(pen, LOWER, [...front, ...back], { of: (r, i) => (r > 1 && i < 9 ? UPPER : LOWER) }); // the face and its edge belong to the lower half
  filled(pen, LOWER, front[0], AXES.key);
  filled(pen, HOLE, back.at(-1), AXIS);
  stroke(pen, HOLE, Object.assign((far, v, c = 0) => behind(far, 0.109 + c, v), { out: RIGHT }), 0.0004, [[0.1772, -0.031], [0.2375, -0.031]], 0.0009);
}

// The lock looks at the driver and a little to the right. Its middle turns with the key, and from the key hang a ring, a chain and a tag of brass.
function lock(pen) {
  const way = AXES.key, at = (d) => add(LOCK, way, d * SIZE), up = unit(add(UP, way, -way[1])), flank = unit(cross(way, up));
  const round = (mat, d, line, n = 36) => turned(pen, mat, at(d), way, line.map((p) => p.map((q) => q * SIZE)), n, 0), sized = (on) => Object.assign((a, b, c = 0) => on(a * SIZE, b * SIZE, c * SIZE), { out: on.out });
  round(SOOT, -0.0045, [[0, 0.0199], [0.0032, 0.0197], [0.0045, 0.0187], [0.0045, 0.0174]]);
  round(STEEL, -0.0008, [[0, 0.0175], [0.0006, 0.0168], [0, 0.0159]]);
  round(SOOT, -0.0008, [[0, 0.016], [-0.0018, 0.0124]]);
  moved(pen, LEVER.key, LOCK, () => {
    round(STEEL, -0.0027, [[0, 0.0126], [0.0008, 0.0118], [0.0012, 0.0096], [0.0012, 0]], 24);
    const key = sized(plane(at(-0.0015), up, way));
    flat(pen, HOLE, sized(plane(at(-0.0014), up, unit(cross(way, up)))), 0, rect(-0.0052, 0.0052, -0.0011, 0.0011));
    pebble(pen, STEEL, key, rect(-0.0042, 0.0042, -0.002, 0.012), [[0, -0.001], [0, 0.001]], { back: true });
    pebble(pen, SOOT, key, panel(-0.0135, 0.0135, 0.0085, 0.0325, 0.0068, { n: 4 }), [[0.0014, -0.0036], [0.0004, -0.0031], [0, -0.0022], [0, 0.0022], [0.0004, 0.0031], [0.0014, 0.0036]], { back: true });
  });
  const link = (from, r, long, side, thick) => bar(pen, COPPER, Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * TURN; return add(add(from, UP, (Math.cos(t) - 1) * long), side, Math.sin(t) * r); }), thick, { n: 5, closed: true });
  link(at(0.03), 0.01, 0.012, flank, 0.0008);
  let from = add(at(0.03), UP, -0.0231);
  for (let i = 0; i < 4; i++) { link(from, 0.0026, 0.0045, i % 2 ? flank : unit([way[0], 0, way[2]]), 0.0007); from = add(from, UP, -0.0078); }
  const tag = plane(add(from, UP, 0.0042), unit([0.42, 0, 0.91]), UP), form = arcs([[-0.0115, -0.054, 0.002], [0.0115, -0.054, 0.002], [0.012, -0.001, 0.0085], [-0.012, -0.001, 0.0085]], 3, [2, 5, 2, 5]);
  pebble(pen, BRASS, tag, form, [[0.0022, -0.0048], [0.0007, -0.0043], [0, -0.0032], [0, 0.0032], [0.0007, 0.0043], [0.0022, 0.0048]], { back: true });
  for (const s of [-1, 1]) for (const v of [-0.017, -0.026, -0.043]) flat(pen, { hex: 0x4e4322, kind: K.trim }, Object.assign((a, b, c) => tag(a, b, s * c), { out: tag.out.map((q) => q * s) }), 0.0049, rect(-0.0092, 0.0092, v - 0.0003, v + 0.0003));
}

// Behind the cover a strap with two bolts holds the column under the dashboard, and its shaft goes on with a joint to the floor
function shaft(pen) {
  const under = (u, v) => behind(0.222, u, v), hung = [[-0.062, 0.05], [-0.045, 0.05], [-0.036, 0.042], [-0.033, -0.022], [-0.026, -0.032], [0.026, -0.032], [0.033, -0.022], [0.036, 0.042], [0.045, 0.05], [0.062, 0.05]];
  strap(pen, COATED, hung.map((p) => under(...p)), 0.03, 0.0032, AXIS);
  for (const u of [-0.053, 0.053]) turned(pen, STEEL, under(u, 0.0484), [-Math.sin(TILT), -Math.cos(TILT), 0], [[0, 0.0078], [0.0014, 0.0078], [0.0015, 0.0052], [0.0062, 0.005], [0.0066, 0.0042]], 6);
  const [knee, foot] = [behind(0.3458, 0, 0), [0.862, 0.5, 0.318]], down = unit(sub(foot, knee));
  turned(pen, COATED, behind(0.19, 0, 0), AXIS, [[0, 0.013], [0.142, 0.013], [0.144, 0.0165], [0.166, 0.0165]], 12);
  turned(pen, COATED, add(knee, down, -0.002), down, [[0, 0.0165], [0.022, 0.0165], [0.024, 0.0095], [0.15, 0.0095]], 12);
  bar(pen, STEEL, [add(knee, RIGHT, -0.018), add(knee, RIGHT, 0.018)], 0.006, { n: 8, ends: true });
  turned(pen, RUBBER, add(foot, down, -0.052), down, [[0, 0.0125], [0.006, 0.0165], [0.014, 0.0165], [0.02, 0.022], [0.028, 0.0215], [0.034, 0.029], [0.06, 0.036]], 28, 0);
}

// A lever along places of the car, each with how high and how thick it is there
const lever = (pen, mat, places, sizes) => {
  const line = spline(places.map((p, i) => [...p, ...sizes[i].map((q) => q * SIZE)]), 3);
  loft(pen, mat, line.map(([x, y, z, wide, thick], i) => {
    const [a, b] = [line[Math.min(i + 1, line.length - 1)], line[Math.max(0, i - 1)]], l = Math.hypot(a[2] - b[2], a[1] - b[1]), n = [(a[2] - b[2]) / l, -(a[1] - b[1]) / l], s = Math.sign(n[0]) || 1;
    return panel(-wide / 2, wide / 2, -thick / 2, thick / 2, Math.min(wide, thick) * 0.42, { n: 3 }).map(([p, q]) => [x - q, y + n[0] * s * p, z + n[1] * s * p]);
  }));
};
// The face of a lever that looks at the driver, around a place on it: along it to the right, and up
const faceOf = (from, to, at) => { const right = unit(sub(to, from)), on = plane(at, right, cross(BACK, right)); return Object.assign((a, b, c = 0) => on(a * SIZE, b * SIZE, c * SIZE), { out: on.out }); };

// The right one is for the indicators and has the switch of the lamps at its end, with fine ribs and a smooth dark cap. The left one is broad and flat, for the wipers.
function levers(pen) {
  pen.dim = around(behind(0.095, 0.12, 0.012), 0.02);
  moved(pen, LEVER.stalk, PIVOTS.stalk, () => {
    lever(pen, COATED, STALK, [[0.0085, 0.008], [0.009, 0.0085], [0.0142, 0.0125], [0.0188, 0.0168], [0.0208, 0.0192]]);
    const sign = faceOf(STALK[2], STALK[3], behind(0.088, 0.115, 0.0079)), high = 0.0076, thin = 0.00055;
    // Two arrows, a lamp with its rays for the small lights, a ring for off
    for (const s of [-1, 1]) stroke(pen, MILK, sign, high, [[0.0004, 0.0009], [0.0014, 0.0009], [0.0014, 0.0021], [0.0033, 0], [0.0014, -0.0021], [0.0014, -0.0009], [0.0004, -0.0009]].map(([u, v]) => [-0.0032 + s * u, v]), thin, true);
    for (const s of [-1, 1]) {
      stroke(pen, MILK, sign, high, [[0.0005, -0.0015], [0.0015, -0.0012], [0.0019, 0], [0.0015, 0.0012], [0.0005, 0.0015]].map(([u, v]) => [0.0052 + s * u, v]), thin, true);
      for (const k of [-1, 0, 1]) stroke(pen, MILK, sign, high, [[0.0052 + s * 0.0024, k * 0.0011], [0.0052 + s * 0.0036, k * 0.0018]], thin);
    }
    hoop(pen, MILK, sign, high, 0.0052, -0.0052, 0.0006, 0.0011, 10);
  });
  moved(pen, LEVER.lamps, PIVOTS.stalk, () => {
    // Fine ribs around it, a smooth dark cap, and a white line that says how far it is turned
    const tip = STALK.at(-1), out = AXES.lamps, side = unit(cross(UP, out)), over = cross(out, side), many = 44, at = (d) => add(tip, out, d * SIZE);
    const ring = (d, r, deep) => Array.from({ length: many }, (_, i) => { const t = (i / many) * TURN, q = (i % 2 ? r - deep : r) * SIZE; return add(add(at(d), side, Math.cos(t) * q), over, Math.sin(t) * q); });
    loft(pen, SOOT, [ring(-0.001, 0.0098, 0), ring(0.0004, 0.0108, 0.0006), ring(0.0178, 0.011, 0.0006), ring(0.0184, 0.0104, 0)]);
    turned(pen, COATED, tip, out, [[0.0182, 0.0104], [0.0186, 0.0111], [0.0222, 0.011], [0.0248, 0.0099], [0.0266, 0.0077], [0.0275, 0.0045], [0.0278, 0]].map((p) => p.map((q) => q * SIZE)), 28, 0);
    pen.look(MILK, [[0.0024, -0.0004], [0.0092, -0.0004], [0.0092, 0.0004], [0.0024, 0.0004]].map(([d, k]) => add(add(at(d), BACK, 0.0114 * SIZE), over, k)), BACK);
  });
  pen.dim = around(behind(0.095, -0.12, 0.012), 0.02);
  moved(pen, LEVER.wiper, PIVOTS.wiper, () => {
    lever(pen, COATED, WIPE, [[0.0088, 0.008], [0.0105, 0.0086], [0.0165, 0.0098], [0.0225, 0.0104], [0.0208, 0.0098], [0.0185, 0.008], [0.004, 0.002]]);
    const mark = faceOf(WIPE[3], WIPE[2], behind(0.0815, -0.146, 0.027));
    for (let i = 0; i < 4; i++) stroke(pen, MILK, mark, 0.0056, [[0.002 + i * 0.0052, -0.008], [0.0035 + i * 0.0052, 0.001]], 0.0009);
    stroke(pen, MILK, mark, 0.0056, dots(-0.0165, 0.0005, 0.0036, 8).filter(([, v]) => v > -0.002), 0.0009);
  });
}

export function column(pen) {
  pen.dim = around(behind(0.13, 0, 0.02), 0.03);
  cover(pen);
  housing(pen);
  shaft(pen);
  pen.dim = around(add(LOCK, AXES.key, 0.01), 0.03);
  lock(pen);
  levers(pen);
}
