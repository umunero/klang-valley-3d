// The doors of the first Proton Saga whose parts move, seen from its seats: the padded roll below the window, cloth, the handle in its frame, the arm rest that is also a grip, carpet with a flat pocket, and the rubber all around.
// It follows photos of a restored one from 1990, see docs/handover/saga.md: both boards were measured in photos of its open doors, taken straight from in front of them.
// Only sagacabin.js loads this. Places are those of the car: x forward, y up, z to the right. `on(x, y, far)` is a place on the inner side of the right door, so far in from its board.

import { add, mix, mix3, soft, sub, unit } from './carshapes.js';
import { feltOf, hardOf, hideOf, tweedOf } from './cabinpaint.js';
import { SHEET } from './sagaboot.js';
import { APART, BEAD, LEAN, beadAt, boardOf, placesOf, taken } from './sagaedge.js';
import { around, light } from './sagalight.js';
import { AHEAD, LEFT, RIGHT, Twin, UP, arcs, bar, calm, edge, flat, hoop, loft, panel, pebble, plane, shrink, spline, thin, turned } from './shaping.js';

export const VINYL = hideOf(0x2d2d2e);
const GRIP = hideOf(0x353230), TWEED = tweedOf(0x525252), CARPET = feltOf(0x242324), BROWN = hardOf(0x302c2a), SOOT = hardOf(0x1c1d1f), BLACK = hardOf(0x08090a), SEAL = hideOf(0x101113), WELT = hideOf(0x1a1b1e), PLATED = hardOf(0x4c4946), THREAD = feltOf(0x5e5852);

// Between the places of a list [x, y] in a straight line, before and after it as at its ends
const along = (list) => (x) => {
  const up = list[0][0] < list.at(-1)[0], all = up ? list : [...list].reverse();
  if (x <= all[0][0]) return all[0][1];
  for (let i = 1; i < all.length; i++) if (x <= all[i][0]) return mix(all[i - 1][1], all[i][1], (x - all[i - 1][0]) / (all[i][0] - all[i - 1][0]));
  return all.at(-1)[1];
};
const steps = (a, b, step) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };
const sorted = (list) => [...new Set(list.map((v) => Math.round(v * 1e5) / 1e5))].sort((a, b) => a - b);

// ends: where the padded roll begins behind, where it ends in front, and how much further back its upper edge begins. roll: its lower edge. cloth: from where to where, and its lower edge.
// band: the smooth band below the cloth, from where to where, how high it is and how far below its upper edge the thread runs. carpet: its lower edge. pocket: from where to where the carpet stands off the door.
// frame: the middle of the handle. plug: a round cap in the cloth. lock: where its button stands. caps: the round ones in the arm rest.
// rest: the arm rest, from its nose to the top of its post: its upper edge x, y and how far it stands out, the crease in its face in the same way, its lower edge x, y; for the grip also how deep the hollow behind it is, and how much further forward it begins at the door
const post = (rows) => rows.map((r) => [...r, 0, 0]), beside = ([bx, by, wide = 0.033, x = 0.0036, y = 0.002]) => [bx + x, by + y, wide, bx, by]; // the rear edge of the post: a place on it, how far it stands out there, and which way the door lies from it
const DOORS = [
  {
    ends: [-0.111, 0.792, 0.0275], roll: [[-0.13, 0.7985], [-0.033, 0.789], [0.192, 0.78], [0.37, 0.772], [0.553, 0.754], [0.646, 0.741], [0.717, 0.721], [0.789, 0.696]],
    cloth: [-0.105, 0.7885, [[-0.105, 0.79], [-0.0885, 0.695], [-0.0715, 0.61], [-0.0636, 0.5776], [-0.0531, 0.5181], [-0.0452, 0.481], [0.37, 0.4775], [0.79, 0.476]]], band: [-0.0452, 0.3615, 0.0185, 0.0145], pocket: [0.3725, 0.787],
    carpet: [[-0.0305, 0.4615], [-0.0287, 0.4467], [-0.0221, 0.4298], [-0.0142, 0.4098], [-0.0047, 0.3895], [0.0091, 0.3686], [0.0205, 0.3612], [0.0451, 0.3528], [0.0893, 0.3495], [0.13, 0.3465], [0.35, 0.345], [0.59, 0.343], [0.72, 0.3435], [0.752, 0.3475], [0.769, 0.3585], [0.7785, 0.378], [0.7815, 0.41]],
    frame: [0.3443, 0.7306], plug: [0.482, 0.6415], lock: -0.073, caps: [[0.2425, 0.6052], [0.026, 0.5987]],
    rest: [
      [0.3425, 0.6625, 0.026, 0.3425, 0.6535, 0.026, 0.3425, 0.6455, 0, 0.008], [0.3385, 0.666, 0.034, 0.3385, 0.6515, 0.034, 0.3385, 0.6345, 0, 0.0115], [0.331, 0.6685, 0.042, 0.331, 0.6485, 0.042, 0.331, 0.622, 0, 0.0135], [0.32, 0.67, 0.0485, 0.32, 0.645, 0.0485, 0.32, 0.6105, 0, 0.0135], [0.305, 0.6695, 0.0535, 0.305, 0.6405, 0.0535, 0.305, 0.601, 0, 0.0115],
      [0.288, 0.6665, 0.0572, 0.288, 0.636, 0.0572, 0.288, 0.5955, 0, 0.008], [0.274, 0.662, 0.0592, 0.274, 0.6325, 0.0592, 0.274, 0.5943, 0.0005, 0.005], [0.2705, 0.661, 0.0596, 0.2705, 0.6318, 0.0596, 0.2705, 0.5941, 0.014, 0.0042], [0.267, 0.66, 0.06, 0.267, 0.6311, 0.06, 0.267, 0.5939, 0.031, 0.0035], [0.255, 0.6575, 0.061, 0.255, 0.6295, 0.061, 0.255, 0.593, 0.036, 0.0015],
      [0.235, 0.6555, 0.062, 0.235, 0.6278, 0.062, 0.235, 0.591, 0.036, 0], [0.21, 0.6545, 0.0627, 0.21, 0.6265, 0.0627, 0.21, 0.588, 0.036, 0], [0.18, 0.655, 0.0632, 0.18, 0.626, 0.0632, 0.18, 0.584, 0.035, 0], [0.168, 0.6555, 0.0634, 0.168, 0.6259, 0.0634, 0.168, 0.5825, 0.0325, 0], [0.162, 0.656, 0.0635, 0.162, 0.6259, 0.0635, 0.162, 0.5817, 0.024, 0], [0.1575, 0.6562, 0.0635, 0.1575, 0.6258, 0.0635, 0.1575, 0.5812, 0.007, 0], [0.152, 0.6565, 0.0635, 0.152, 0.6258, 0.0635, 0.152, 0.5805, 0, 0],
      ...post([
        [0.11, 0.6573, 0.0634, 0.11, 0.6259, 0.0637, 0.11, 0.5765], [0.07, 0.6573, 0.0632, 0.068, 0.6263, 0.0636, 0.066, 0.5742], [0.037, 0.658, 0.0628, 0.032, 0.6276, 0.0633, 0.028, 0.5732], [0.016, 0.6615, 0.0618, 0.004, 0.6297, 0.0626, -0.006, 0.5735], [0.0035, 0.6693, 0.0598, -0.0235, 0.633, 0.0605, -0.036, 0.5765], [-0.0055, 0.68, 0.0572, -0.0455, 0.637, 0.057, -0.0555, 0.583],
        [-0.0115, 0.69, 0.055, -0.0625, 0.6425, 0.0505, -0.0672, 0.594], [-0.0155, 0.6995, 0.0535, -0.0745, 0.6525, 0.041, -0.0772, 0.622], ...[[[-0.0195, 0.714, 0.0518], [-0.0842, 0.654]], [[-0.024, 0.734, 0.05], [-0.0926, 0.69]], [[-0.0285, 0.7555, 0.0484], [-0.0988, 0.7235]], [[-0.0318, 0.775, 0.0472], [-0.1042, 0.7575]], [[-0.0338, 0.79, 0.0464], [-0.1078, 0.779]]].map(([t, b]) => [...t, ...beside(b)]),
        [-0.0362, 0.7985, 0.0458, ...beside([-0.1092, 0.7875])], [-0.042, 0.8035, 0.0452, ...beside([-0.1098, 0.7915, 0.033, 0.0034, 0.0004])], [-0.058, 0.8052, 0.0445, ...beside([-0.1102, 0.7955, 0.033, 0.0033, -0.0004])], [-0.08, 0.805, 0.0436, ...beside([-0.1105, 0.7985, 0.032, 0.003, -0.0012])], [-0.0985, 0.8043, 0.0415, ...beside([-0.1105, 0.801, 0.031, 0.0026, -0.0018])], [-0.1075, 0.8032, 0.034, ...beside([-0.1108, 0.803, 0.028, 0.0018, -0.001])],
      ]),
    ],
  },
  {
    ends: [-1.0012, -0.216, 0.0445], roll: [[-1.03, 0.8205], [-1.0018, 0.8185], [-0.871, 0.8155], [-0.715, 0.814], [-0.533, 0.812], [-0.382, 0.805], [-0.215, 0.796]],
    cloth: [-0.985, -0.2183, [[-0.985, 0.812], [-0.9385, 0.76], [-0.8611, 0.718], [-0.7814, 0.647], [-0.738, 0.5896], [-0.7122, 0.5452], [-0.6938, 0.5065], [-0.6907, 0.5025], [-0.5, 0.505], [-0.218, 0.5045]]], band: [-0.6907, -0.2183, 0.0165, 0.0125],
    carpet: [[-0.6745, 0.4856], [-0.6711, 0.4687], [-0.6644, 0.4497], [-0.6562, 0.4304], [-0.6466, 0.4092], [-0.6329, 0.3936], [-0.6144, 0.3855], [-0.573, 0.3775], [-0.46, 0.3725], [-0.3966, 0.3696], [-0.2637, 0.3705], [-0.2435, 0.3755], [-0.2295, 0.3885], [-0.222, 0.4145]], frame: [-0.412, 0.7655], lock: -0.2715, a: 0.8, b: 0.45, caps: [[-0.5296, 0.6433], [-0.6573, 0.6405]],
    rest: [
      [-0.4712, 0.6855, 0.026, -0.4712, 0.6765, 0.026, -0.4712, 0.668, 0, 0.008], [-0.4752, 0.69, 0.034, -0.4752, 0.6772, 0.034, -0.4752, 0.6545, 0, 0.0115], [-0.4825, 0.6945, 0.042, -0.4825, 0.6775, 0.042, -0.4825, 0.6405, 0, 0.0135], [-0.494, 0.6975, 0.0485, -0.494, 0.6768, 0.0485, -0.494, 0.628, 0, 0.0135], [-0.509, 0.6972, 0.0535, -0.509, 0.6757, 0.0535, -0.509, 0.6175, 0, 0.0115],
      [-0.526, 0.6938, 0.0572, -0.526, 0.6755, 0.0572, -0.526, 0.6112, 0, 0.008], [-0.54, 0.6908, 0.0592, -0.54, 0.6754, 0.0592, -0.54, 0.6088, 0.0005, 0.005], [-0.5435, 0.6903, 0.0596, -0.5435, 0.6754, 0.0596, -0.5435, 0.6083, 0.014, 0.0042], [-0.547, 0.6899, 0.06, -0.547, 0.6754, 0.06, -0.547, 0.6077, 0.031, 0.0035], [-0.559, 0.689, 0.061, -0.559, 0.6755, 0.061, -0.559, 0.6063, 0.036, 0.0015],
      [-0.573, 0.6886, 0.062, -0.573, 0.6757, 0.062, -0.573, 0.605, 0.036, 0], [-0.59, 0.6885, 0.0627, -0.59, 0.6756, 0.0627, -0.59, 0.6041, 0.035, 0], [-0.602, 0.6886, 0.0632, -0.602, 0.6754, 0.0632, -0.602, 0.6034, 0.0325, 0], [-0.608, 0.6887, 0.0634, -0.608, 0.6753, 0.0634, -0.608, 0.6031, 0.024, 0], [-0.6125, 0.6888, 0.0635, -0.6125, 0.6752, 0.0635, -0.6125, 0.6028, 0.007, 0], [-0.618, 0.689, 0.0635, -0.618, 0.6751, 0.0635, -0.618, 0.6025, 0, 0],
      ...post([
        [-0.65, 0.6892, 0.0634, -0.65, 0.6734, 0.0637, -0.65, 0.5998], [-0.685, 0.6884, 0.0632, -0.687, 0.6716, 0.0635, -0.69, 0.5965], [-0.712, 0.6866, 0.0626, -0.717, 0.6698, 0.063, -0.7215, 0.5932], [-0.73, 0.686, 0.0616, -0.7395, 0.6684, 0.0618, -0.7405, 0.5935], [-0.743, 0.6872, 0.0602, -0.7575, 0.668, 0.059, -0.7505, 0.604], [-0.7535, 0.6905, 0.0587, -0.7725, 0.6695, 0.0545, -0.764, 0.622],
        [-0.7635, 0.6965, 0.0572, -0.7865, 0.6745, 0.047, -0.7805, 0.6432], ...[[[-0.7745, 0.7055, 0.0557], [-0.798, 0.6628]], [[-0.79, 0.7168, 0.0542], [-0.8216, 0.6875]], [[-0.808, 0.73, 0.0527], [-0.8455, 0.7055]], [[-0.8265, 0.7445, 0.0512], [-0.8755, 0.7265]], [[-0.842, 0.7595, 0.0499], [-0.908, 0.7437]], [[-0.8545, 0.777, 0.0487], [-0.9385, 0.757]], [[-0.863, 0.796, 0.0478], [-0.9595, 0.7705]], [[-0.8695, 0.8135, 0.047], [-0.9715, 0.7835]]].map(([t, b]) => [...t, ...beside([...b, 0.034, 0.0022, 0.0034])]),
        [-0.8755, 0.8265, 0.0464, ...beside([-0.98, 0.7965, 0.034, 0.003, 0.0026])], [-0.8835, 0.8325, 0.0457, ...beside([-0.9842, 0.8055, 0.034, 0.0034, 0.0014])], [-0.9, 0.834, 0.045, ...beside([-0.9865, 0.8125, 0.033, 0.0035, 0.0004])], [-0.93, 0.8338, 0.0438, ...beside([-0.9878, 0.819, 0.033, 0.0034, -0.0008])], [-0.96, 0.8335, 0.0425, ...beside([-0.9884, 0.8245, 0.032, 0.003, -0.0014])], [-0.9785, 0.8325, 0.0395, ...beside([-0.9888, 0.8285, 0.031, 0.0026, -0.002])], [-0.986, 0.831, 0.034, ...beside([-0.989, 0.831, 0.028, 0.0016, -0.0012])],
      ]),
    ],
  },
];

// ---------- the arm rest ----------

// One skin from its nose to the top of the post. Behind the front half of its upper edge is the grip: there the skin goes down and leaves room for the fingers.
const UPPER = [[1, 0], [1, 0.3], [0.8, 0.45], [0.2, 0.505], [0, 0.565], [0, 0.66]]; // how much of that depth, and how far out, 1 is its edge
function rest(pen, on, rows, a = 0.66, b = 0.3) {
  const line = spline(rows, 2), rings = line.map((r, i) => {
    const [tx, ty, tw, cx, cy, cw, bx, by, dip, ahead] = r, [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], down = Math.hypot(cx - tx, cy - ty), s = Math.min(1, down / 0.02);
    const to2 = down > 1e-6 ? unit([cx - tx, cy - ty, 0]) : [0, -1, 0], n = unit(add(unit([p[1] - q[1], q[0] - p[0], 0]), to2)), r0 = Math.min(0.0155, tw * 0.27, down * 0.52), to = (d) => [tx + n[0] * d, ty + n[1] * d], past = (d) => [cx + to2[0] * d, cy + to2[1] * d];
    const top = [...UPPER.map(([d, w]) => [...to(Math.max(0, dip) * d - (w > 0.6 ? 0.0006 * s : 0)), w ? tw * w : -0.003]), [...to(0), tw - r0], [...to(r0 * 0.13), tw - r0 * 0.55], [...to(r0 * 0.42), tw - r0 * 0.2], [...to(r0), tw - r0 * 0.02]], last = top.at(-1), crease = [...past(-0.0022 * s), cw + 0.0002];
    const all = [...top, ...[0.3, 0.68].map((t) => last.map((v, k) => mix(v, crease[k], t) + (k === 2 ? 0.0005 : 0))), crease, [...past(0.0003 * s), cw * 0.965], [...past(0.0028 * s), cw * 0.95], [mix(cx, bx, 0.5), mix(cy, by, 0.5), cw * a], [mix(cx, bx, 0.9), mix(cy, by, 0.9), cw * b], [bx, by, -0.003]];
    return all.map(([x, y, w]) => on(x + ahead * Math.max(0, 1 - Math.max(0, w) / tw), y, w));
  });
  // The nose closes along a line half way up, like the bow of a boat, the other end in one place
  const [bow, stern] = [rings[0], rings.at(-1)], mid = (Math.min(...bow.map((p) => p[1])) + Math.max(...bow.map((p) => p[1]))) / 2, end = stern.reduce((sum, p) => add(sum, p, 1 / stern.length), [0, 0, 0]);
  for (const [k, far] of [[0.62, 0.0012], [0, 0.0026]]) rings.unshift(bow.map(([x, y, z]) => [x + far, mix(mid, y, k), z]));
  rings.push(stern.map(() => end));
  loft(pen, GRIP, thin(rings, 0.0005), { closed: false, out: LEFT });
}
// Two round caps lie flush in its lower face: one only sees a thin gap around each
function caps(pen, on, places, a = 0.66) {
  for (const [x, y] of places) hoop(pen, BLACK, plane(on(x, y, 0.0634 * a + 0.0005), [-1, 0, 0], [0, 0.72, 0.69]), 0, 0, 0, 0.0104, 0.0112, 20);
}

// ---------- the handle ----------

// A frame with a deep hollow. The lever fills its rear part, the fingers reach behind it from the front.
function handle(pen, on, [x, y], own) {
  const o = on(x, y, 0.004), face = plane(o, [-1, 0.055, 0], [0.055, 1, 0]); // on it: backwards, up, and out
  const { dim } = pen, U = 0.0465, V = 0.0312;
  own(around(o, 0.03));
  pebble(pen, BROWN, face, panel(-U, U, -V, V, 0.0055, { n: 3 }), [[0, -0.002], [0, 0.0046], [0.0009, 0.0068], [0.0028, 0.0078], [0.005, 0.007]], { lid: false });
  const inner = around(o, 0.03), dark = (p, n) => 1 - (1 - inner(p, n)) * Math.exp(Math.min(0, o[2] - p[2]) / 0.009); // the deeper, the darker
  own(dark);
  const u = U - 0.0084, v = V - 0.0084;
  pebble(pen, BROWN, face, panel(0.005 - U, U - 0.005, 0.005 - V, V - 0.005, 0.0038, { n: 3 }), [[0, 0.007], [0.0015, 0.0046], [0.0021, 0.0004], [0.0028, -0.006], [0.0036, -0.0145]], { lid: false });
  loft(pen, BROWN, [[-u, -0.0035], [-0.03, -0.0085], [-0.019, -0.013], [0.004, -0.0145], [u, -0.0145]].map(([a, far]) => [-v, 0, v].map((b) => face(a, b, far))), { closed: false, out: LEFT });
  own((p, n) => mix(inner(p, n), dark(p, n), 0.55));
  // The lever: a square ring
  const lever = (d, r) => panel(d - 0.0165, u - 0.0006 - d, d - v + 0.0008, v - 0.0008 - d, r, { n: 2 });
  pebble(pen, BROWN, face, lever(0, 0.003), [[0, -0.0145], [0, -0.001], [0.0008, 0.0014], [0.0024, 0.0022], [0.0044, 0.0021]], { lid: false });
  pebble(pen, BROWN, face, lever(0.0044, 0.0034), [[0, 0.0021], [0.0012, 0.0011], [0.0019, -0.001], [0.0028, -0.0085]], { lid: BLACK });
  own(dim);
}

// ---------- the board ----------

// line: the edge of the board, from the belt behind down, forward, and up again in front
function board(pen, on, belt, door, line, own) {
  const { ends: [x0, tip, lean], cloth: [c0, c1, under], pocket, frame: [hx, hy], rest: rows, band: [b0, b1, tall, seam] } = door, roll = along(spline(door.roll, 3)), low = along(under), foot = along(door.carpet), t = (x) => (pocket ? Math.max(0, Math.min(1, (x - pocket[0]) / (pocket[1] - pocket[0]))) : 0), off = (x) => (pocket ? 0.0235 * Math.sin(t(x) * Math.PI) ** 0.8 : 0), sag = (x) => (pocket ? 0.0045 * Math.sin(t(x) * Math.PI) ** 0.9 : 0);
  // Cloth on a board, with a real hole where the handle is. It gets less light close below the roll and around the arm rest.
  const hole = [hx - 0.0425, hx + 0.0425, hy - 0.0272, hy + 0.0272], shape = rows.map((r) => [r[0] + r[9] * 0.6, r[1], r[6], r[7]]), [front, back] = [Math.max(...shape.map((r) => r[0])), Math.min(...shape.map((r) => r[0]))], top = along(shape.map((r) => [r[0], r[1]])), under2 = along(shape.map((r) => [r[2], r[3]]));
  const near = (x, y) => { const side = Math.max(0, x - front, back - x), [a, b] = [under2(x), top(x)]; return Math.hypot(side, Math.max(0, a - y) * 0.55, Math.max(0, y - b) * 2.2); };
  const xs = sorted([c0, c0 + 0.003, ...steps(c0 + 0.02, hole[0] - 0.012, 0.042), hole[0], hole[1], ...steps(hole[1] + 0.012, c1 - 0.02, 0.042), c1 - 0.003, c1, ...under.map(([x]) => x).filter((x) => x > c0 && x < c1)]), ys = [0.49, 0.505, 0.525, 0.55, 0.575, 0.594, 0.612, 0.64, 0.665, 0.685, hole[2], hy, hole[3]];
  const height = (x, j) => { const [a, b] = [low(x), roll(x) + 0.004]; return j < 0 ? a - 0.004 : j < ys.length ? Math.max(a, Math.min(b - 0.013, ys[j])) : b - [0.013, 0.0055, 0][j - ys.length]; };
  const lines = Array.from({ length: ys.length + 4 }, (_, j) => j - 1);
  own((p, n) => { const y = p[1], x = p[0], close = 0.5 * Math.exp((y - roll(x)) / 0.012) + 0.55 * Math.exp(-near(x, y) / 0.022) + 0.3 * Math.exp((low(x) - y) / 0.007); return 1 - (1 - light(p, n)) * (1 - Math.min(0.72, close)); });
  loft(pen, TWEED, xs.map((x, i) => lines.map((j) => on(x, height(x, j), i && i < xs.length - 1 ? 0.004 : 0))), { closed: false, out: LEFT, laid: (i, j) => [xs[i], height(xs[i], lines[j])], of: (i, j) => (xs[i] > hole[0] - 1e-4 && xs[i + 1] < hole[1] + 1e-4 && lines[j] >= 0 && ys[lines[j]] >= hole[2] - 1e-4 && ys[lines[j] + 1] <= hole[3] + 1e-4 ? null : TWEED) });

  // Smooth stuff goes around the edge of the board: a thin line beside the cloth, wider beside the carpet
  const rim = line.filter(([x, y]) => y < roll(x) + 0.012), beside = (x, y) => mix(0.0125, 0.0042, soft(low(x) - tall - 0.004, low(x) - 0.004, y)), inward = (k) => { const [a, b] = [rim[Math.max(0, k - 1)], rim[Math.min(rim.length - 1, k + 1)]]; return unit([a[1] - b[1], b[0] - a[0], 0]); };
  own((p, n) => 1 - (1 - light(p, n)) * 0.86);
  loft(pen, VINYL, thin(rim.map(([x, y], k) => { const n = inward(k), wide = beside(x, y); return [[-0.0003, -0.003], [0, 0.0012], [0.0011, 0.0032], [0.0032, 0.0043], [wide, 0.0042], [wide + 0.0035, 0.0024]].map(([d, w]) => on(x + n[0] * d, y + n[1] * d, w)); }), 0.0004, 0.08), { closed: false, out: LEFT });

  // The roll: nearly upright towards the seats below its round back, thin beside the end of the dashboard. Its rear end leans like the edge of the door.
  own((p, n) => 1 - (1 - light(p, n)) * (1 - 0.35 * Math.exp((roll(p[0]) - p[1]) / 0.01)));
  const far = (x) => mix(1, 0, soft(0.515, 0.598, x)), round = [[0, 0.02], [0.0008, 0.42], [0.0028, 0.7], [0.0065, 0.89], [0.013, 0.98]], long = [...round.map(([d, k]) => [x0 + d, k]), ...steps(x0 + 0.045, tip - 0.05, 0.05).map((x) => [x, 1]), ...round.map(([d, k]) => [tip - d, k]).reverse()];
  loft(pen, VINYL, long.map(([x, k]) => {
    const [b, l] = [belt(x), roll(x)], thick = far(x) * k, high = b - 0.046 - l, down = 0.004 * (1 - k), back = lean * (1 - soft(0, 0.17, x - x0));
    return [[-0.036, 0], [-0.022, 0.0032], [-0.008, 0.0036], [0.006, 0.0016], [0.0165, -0.0042], [0.0235, -0.0125], [0.0275, -0.0235], [0.0292, -0.036], [0.0296, -0.05 - high * 0.3], [0.0288, -0.046 - high * 0.72], [0.0262, l - b + 0.009], [0.0215, l - b + 0.0028], [0.0125, l - b + 0.0004], [0.002, l - b], [-0.003, l - b - 0.014]].map(([w, h]) => on(x - back * Math.min(1, 1 + h / (b - l)), b + h - (h > -0.01 ? down : 0), w > 0 ? w * thick - 0.0025 * (1 - far(x)) : w));
  }), { closed: false, out: [0, 0.35, -1] });
  bar(pen, SEAL, steps(x0 - lean + 0.01, tip - 0.01, 0.12).map((x) => on(x, belt(x) + 0.0015, -0.0335)), 0.0032, { n: 6, ends: true }); // the lip that wipes the glass

  // Below the cloth a smooth band, sewn on along its lower edge
  const lower = (x) => low(x) - tall, wide = [b0, b0 + 0.0016, ...steps(b0 + 0.02, b1 - 0.02, 0.09), b1 - 0.0016, b1];
  own((p, n) => 1 - (1 - light(p, n)) * 0.94);
  loft(pen, VINYL, wide.map((x, i) => { const k = i && i < wide.length - 1 ? 1 : 0.45; return [[0.003, 0.0036], [0, 0.0058], [-0.0028, 0.0074], [-tall * 0.5, 0.0082], [-seam + 0.002, 0.0076], [-seam, 0.0069], [-seam - 0.0018, 0.0073], [-tall, 0.0066], [-tall - 0.0006, 0.003]].map(([h, w]) => on(x, low(x) + h, w * k)); }), { closed: false, out: LEFT });
  for (const x of steps(b0 + 0.006, b1 - 0.007, 0.0082)) flat(pen, THREAD, plane(on(x, low(x) - seam, 0.0078), [-1, 0, 0], UP), 0, [[-0.0027, -0.0004], [0.0027, -0.0006], [0.0027, 0.0004], [-0.0027, 0.0006]]);

  // Carpet below. In front it stands off the door: a flat pocket
  const carpet = (a, b, from, high) => {
    const feet = sorted([a, a + 0.003, ...steps(a + 0.02, b - 0.02, 0.065), ...door.carpet.map(([x]) => x).filter((x) => x > a + 0.003 && x < b - 0.003), b - 0.003, b]);
    own((p, n) => 1 - (1 - light(p, n)) * (1 - 0.3 * Math.exp((p[1] - from(p[0])) / 0.01)));
    loft(pen, CARPET, feet.map((x, i) => [0, 0.12, 0.3, 0.55, 0.8, 0.97, 1].map((s, j) => on(x, mix(from(x), foot(x), s), i && i < feet.length - 1 && j < 6 ? 0.0055 + high(x) * (1 - soft(0, 0.85, s)) : 0))), { closed: false, out: LEFT });
  };
  carpet(Math.max(b0 + 0.004, door.carpet[0][0]), pocket ? b1 - 0.001 : door.carpet.at(-1)[0], (x) => lower(x) + 0.001, () => 0);
  if (!pocket) return;
  const [p0, p1] = pocket, lip = (x) => low(x) - 0.0062 - sag(x);
  carpet(p0 - 0.0105, door.carpet.at(-1)[0], lip, off); // it begins under that band
  // Its round edge, the wall behind it, and the upright band where it ends
  own((p, n) => 1 - (1 - light(p, n)) * 0.8);
  const open = steps(p0 - 0.004, p1, 0.06);
  loft(pen, VINYL, open.map((x) => [0.003, 0, -0.012, -0.04].map((h, k) => on(x, low(x) + h, [0.0032, 0.0014, 0.001, 0.001][k]))), { closed: false, out: LEFT });
  loft(pen, BLACK, open.map((x) => [0, 1].map((k) => on(x, lip(x) - 0.03, k * (0.003 + off(x) * 0.7)))), { closed: false, out: UP });
  own(light);
  bar(pen, WELT, steps(p0 - 0.002, p1 - 0.002, 0.03).map((x) => on(x, lip(x) + 0.001, 0.0058 + off(x))), 0.0056, { n: 8, ends: true, flat: 0.88 });
  const post2 = [[low(p0) - 0.001, 0.3595, 0.3735], [0.455, 0.359, 0.3725], [0.4, 0.357, 0.368], [foot(0.36) + 0.002, 0.356, 0.3645], [foot(0.36), 0.356, 0.3645]];
  loft(pen, VINYL, post2.map(([y, a, b], i) => [[a, 0.004], [a + 0.0008, 0.0068], [a + 0.0032, 0.0084], [mix(a, b, 0.6), 0.0088], [b - 0.002, 0.0078], [b, 0.0052]].map(([x, w]) => on(x, y, i < 4 ? w : 0))), { closed: false, out: LEFT });
}

// ---------- the rubber around it ----------

// On the inner side of a door, around its window: the painted bead of its frame. It is dark behind the seal of the body while the door is shut.
function frame(pen, ring, i, belt, places) {
  const n = ring.length, ends = [places.at(-1), places[0]], clear = (p) => ends.every((r) => Math.hypot(p[0] - r.p[0], p[1] - r.p[1]) > 0.03), high = (p) => !taken(i, p, belt), first = ring.findIndex((p, k) => high(p) && !high(ring.at(k - 1))), run = [first];
  while (high(ring[(run.at(-1) + 1) % n])) run.push(run.at(-1) + 1);
  const kept = calm(ring, BEAD.at(-1)[0]), some = kept.map((k) => ring[k]), sheets = BEAD.map(([far]) => { const all = shrink(some, far), whole = shrink(ring, far); return ring.map((_, k) => all[kept.indexOf(k)] ?? whole[k]); });
  // Both ends are those of the sheet of the door, see sagaedge.js
  const [head, tail] = ends.map((r) => beadAt(r.p, r.high)), rows = run.map((k) => k % n).filter((k) => kept.includes(k) && clear(ring[k])).map((k) => BEAD.map(([, deep], q) => { const [x, y] = sheets[q][k]; return [x, y, ring[k][2] + LEAN * (ring[k][1] - y) - deep]; }));
  loft(pen, SHEET, [head, ...rows, tail], { closed: false, out: LEFT, across: () => APART });
}
// On the edge of the body, around the windows of both doors: the soft foot of the seal on which they press, see sagaframe.js. inner: the inner edge of the frame. lower: which of its places lie below the windows.
const TUBE = [[-0.0016, -0.036], [-0.001, 0.0035], [0.004, 0.0058], [0.0105, 0.004], [0.0145, -0.001], [0.0145, -0.007], [0.0115, -0.0115], [0.0055, -0.0135], [0.0018, -0.0165], [0.0014, -0.0235], [-0.001, -0.024]]; // so far towards the door, so much nearer to the middle of the car. Its foot runs on along the frame, or one would see paint in the gap from the seat of the driver, and beside the windows a lip runs along the back of it to the lining
export function tube({ out, inner, lower, BONE }) {
  const kept = calm(inner, 0.0145), some = kept.map((k) => inner[k]), sheets = TUBE.map(([far]) => shrink(some, far)), was = out.dim;
  out.dim = (p, way) => (way[2] * p[2] > 0 ? 0.96 : light(p, way)); // its back is in the gap behind the door: no sky is mirrored there
  const list = [...kept.keys(), 0], rows = list.map((i) => { const k = kept[i]; return TUBE.map(([, far], q) => { const [x, y] = sheets[q][i]; return [x, y, inner[k][2] - far + 0.54 * (inner[k][1] - y)]; }); }), covered = (i) => lower[kept[i]] || taken(1, inner[kept[i]], () => -1), high = list.findIndex(covered), again = list.findLastIndex(covered);
  // Where the sheet of the opening begins it runs out into a point, below the round seal that goes on there
  const point = (from, to) => { const [a, b] = [from, to].map((ring) => mix3(ring[2], ring[6], 0.5)), p = mix3(a, b, Math.min(1, 0.045 / Math.hypot(...sub(b, a)))); return from.map(() => p); };
  for (const part of [[...rows.slice(0, high), point(rows[high - 1], rows[high])], [point(rows[again + 1], rows[again]), ...rows.slice(again + 1)]]) if (part.length > 2) loft(new Twin(out, BONE.body), SEAL, part, { closed: false });
  out.dim = was;
}
// The plate on the sill below each door: a round ridge beside the seal, a flat field, and a step up along its inner edge. The front one has a joint near the pillar. wall: how far the side is from the middle of the car
const PLATE = [[-0.002, 0.302], [-0.002, 0.3165], [0.0002, 0.3205], [0.0045, 0.3224], [0.009, 0.3216], [0.0125, 0.3186], [0.015, 0.3174], [0.034, 0.3172], [0.0358, 0.3202], [0.0382, 0.321], [0.0455, 0.3197], [0.0498, 0.315], [0.0518, 0.308], [0.0525, 0.2995]]; // so far in from the wall, so high
export function sills(twin, wall) {
  for (const [a, b] of [[-0.13, 0.795], [-0.7, -0.213]]) {
    const xs = [a, ...steps(a + 0.001, b - 0.001, 0.12), b];
    loft(twin, PLATED, xs.map((x, i) => PLATE.map(([far, y]) => [x, i && i < xs.length - 1 ? y : Math.min(y, 0.3), wall(x) - 0.0025 - far])), { closed: false, out: UP });
  }
  loft(twin, BLACK, [-0.0106, -0.0094].map((x) => PLATE.slice(1, 8).map(([far, y]) => [x, y + 0.0004, wall(x) - 0.0025 - far])), { closed: false, out: UP });
}

// ---------- all of it ----------

// ring: the edge of the door. Everything here is drawn for the right door, and mirrored for the left one.
export function card({ out, bone, i, ring, belt, wall }) {
  const door = DOORS[i], twin = new Twin(out, bone, bone + 1), own = (dim) => { out.dim = dim; }, on = Object.assign((x, y, w = 0) => [x, y, wall(x) - w], { out: LEFT });
  const places = placesOf(ring, i, belt, wall);
  own(() => 0.2);
  frame(twin, ring, i, belt, places);
  board(twin, on, belt, door, boardOf(places), own);
  own(light);
  rest(twin, on, door.rest, door.a, door.b);
  caps(twin, on, door.caps, door.a);
  handle(twin, on, door.frame, own);
  own(light);
  if (door.plug) turned(twin, SOOT, on(...door.plug, 0.003), LEFT, [[0, 0.0225], [0.0034, 0.0225], [0.005, 0.0212], [0.0046, 0.0195], [0.0036, 0.0185], [0.0042, 0.0168], [0.0044, 0]], 28, 0);
  // The button of the lock on the upper edge: a flat bar in a small oval plate
  const { lock } = door, foot = [lock, belt(lock) + 0.003, wall(lock) + 0.012], bean = (a, b, r = b) => panel(-a, a, -b, b, r, { n: 3 });
  pebble(twin, BROWN, plane(foot, RIGHT, AHEAD), bean(0.0062, 0.0105), [[0, -0.002], [0, 0.0008], [0.0012, 0.0018], [0.003, 0.0014]]);
  loft(twin, BROWN, [[0, 0.0062, 0.0042], [0.027, 0.0053, 0.0034], [0.0295, 0.0048, 0.003], [0.0308, 0.0034, 0.0018], [0.0311, 0.0001, 0.0001]].map(([h, a, b]) => bean(a, b, Math.min(b * 0.7, 0.0018)).map(([u, v]) => add(foot, [u, h, v]))));
  if (i) return;
  // The cover behind the mirror, and the little lever that turns its glass
  const cover = plane([0.69, 0.94, 0.678], [-1, 0, 0], [0, 1, -0.583]);
  pebble(twin, SOOT, cover, arcs([[0.036, -0.0405], [0.036, 0.0365, 0.009], [-0.068, -0.0405, 0.006]], 4), [[0, -0.002], [0, 0.0026], ...edge(0.0038, 0.0072, 3)]);
  own(around(cover(0, -0.03, 0.02), 0.02));
  turned(twin, SOOT, cover(-0.03, -0.028, 0.006), cover.out, [[0, 0.0098], [0.004, 0.0092], [0.0072, 0.0062], [0.0085, 0.0034]], 14, 1);
  bar(twin, SOOT, spline([cover(-0.03, -0.028, 0.012), cover(-0.022, -0.028, 0.0175), cover(-0.002, -0.027, 0.02), cover(0.014, -0.026, 0.0205)], 2), (k) => 0.0021 + (k > 4 ? 0.0012 : 0) + (k > 5 ? 0.001 : 0), { n: 8, ends: true });
  own(light);
}
