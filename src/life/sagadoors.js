// The doors of the first Proton Saga whose parts move, seen from its seats: the padded roll below the window, cloth, the handle in its frame, the arm rest that is also a grip, carpet with a flat pocket, and the rubber all around.
// It follows photos of a restored one from 1990, see docs/handover/saga.md: both were measured in them. How the post of the arm rest ends towards the pillar is a guess.
// Only sagacabin.js loads this. Places are those of the car: x forward, y up, z to the right. `on(x, y, far)` is a place on the inner side of the right door, so far in from its board.

import { add, mix, soft, unit } from './carshapes.js';
import { feltOf, hardOf, hideOf, tweedOf } from './cabinpaint.js';
import { around, light } from './sagalight.js';
import { LEFT, Twin, UP, arcs, bar, calm, edge, flat, loft, panel, pebble, plane, shrink, spline, thin, turned } from './shaping.js';

export const VINYL = hideOf(0x41403f);
const GRIP = hideOf(0x434241), TWEED = tweedOf(0x6c6c69), CARPET = feltOf(0x33312e), SOOT = hardOf(0x1c1d1f), BLACK = hardOf(0x08090a), SEAL = hideOf(0x101113), PLATED = hardOf(0x2b2a29);

// Between the places of a list [x, y] in a straight line, before and after it as at its ends
const along = (list) => (x) => {
  const up = list[0][0] < list.at(-1)[0], all = up ? list : [...list].reverse();
  if (x <= all[0][0]) return all[0][1];
  for (let i = 1; i < all.length; i++) if (x <= all[i][0]) return mix(all[i - 1][1], all[i][1], (x - all[i - 1][0]) / (all[i][0] - all[i - 1][0]));
  return all.at(-1)[1];
};
const steps = (a, b, step) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };
const sorted = (list) => [...new Set(list.map((v) => Math.round(v * 1e5) / 1e5))].sort((a, b) => a - b);

// roll: the lower edge of the padded roll. cloth: from where to where, and its lower edge. carpet: its lower edge. pocket: from where to where the carpet stands off the door.
// frame: the middle of the handle. plug: a round cap in the cloth. rest: the arm rest, from its nose to the top of its post:
//   its upper edge x, y and how far it stands out, the crease in its face in the same way, its lower edge x, y, how deep the grip is behind it, how much of its height is there, and how much further forward it begins at the door
const NOSE = [
  [0.2792, 0.6765, 0.0428, 0.2792, 0.656, 0.0428, 0.2792, 0.6295, 0, 0.55, 0.064], [0.2778, 0.677, 0.0447, 0.2778, 0.656, 0.0447, 0.2778, 0.628, 0, 0.78, 0.0628], [0.2748, 0.6775, 0.0477, 0.2748, 0.656, 0.0477, 0.2748, 0.626, 0, 0.92, 0.0605], [0.27, 0.6778, 0.0515, 0.27, 0.6555, 0.0515, 0.27, 0.6238, 0, 0.985, 0.0562], [0.262, 0.6777, 0.0553, 0.262, 0.655, 0.0553, 0.262, 0.6215, 0, 1, 0.047],
  [0.2535, 0.677, 0.0575, 0.2535, 0.6545, 0.0575, 0.2535, 0.62, 0.0005, 1, 0.04], [0.2505, 0.677, 0.058, 0.2505, 0.6545, 0.058, 0.2505, 0.6195, 0.014, 1, 0.039], [0.247, 0.677, 0.0588, 0.247, 0.654, 0.0588, 0.247, 0.619, 0.031, 1, 0.036], [0.236, 0.6765, 0.0602, 0.236, 0.654, 0.0602, 0.236, 0.618, 0.036, 1, 0.022], [0.215, 0.6755, 0.0617, 0.215, 0.653, 0.0617, 0.215, 0.6165, 0.036, 1, 0.006], [0.186, 0.6745, 0.0632, 0.186, 0.652, 0.0632, 0.186, 0.6145, 0.035, 1, 0],
  [0.168, 0.674, 0.0637, 0.168, 0.6515, 0.0637, 0.168, 0.6125, 0.0325, 1, 0], [0.162, 0.6735, 0.0638, 0.162, 0.6515, 0.0638, 0.162, 0.612, 0.024, 1, 0], [0.1575, 0.6735, 0.0639, 0.1575, 0.6512, 0.0639, 0.1575, 0.6115, 0.007, 1, 0], [0.152, 0.6735, 0.064, 0.152, 0.651, 0.064, 0.152, 0.611, 0, 1, 0],
];
const moved = (rows, by) => rows.map((r) => r.map((v, k) => (k === 0 || k === 3 || k === 6 ? v + by : v)));
const post = (rows) => rows.map((r) => [...r, 0, 1, 0]), higher = (rows) => moved(rows, 0.105).map((r) => r.map((v, k) => (k === 1 || k === 4 || k === 7 ? v + 0.015 * soft(0.72, 0.8, v) : v)));
const DOORS = [
  {
    roll: [[-0.18, 0.8], [0, 0.797], [0.18, 0.789], [0.33, 0.778], [0.414, 0.769], [0.534, 0.753], [0.628, 0.737], [0.685, 0.717], [0.75, 0.692], [0.81, 0.662]],
    cloth: [-0.15, 0.797, [[-0.16, 0.476], [0.8, 0.468]]], carpet: [[-0.16, 0.322], [0.69, 0.322], [0.735, 0.326], [0.765, 0.338], [0.785, 0.358], [0.797, 0.392]], pocket: [0.385, 0.797], frame: [0.3495, 0.73], plug: [0.484, 0.642], lock: -0.08, lower: [0.66, 0.3],
    rest: [...NOSE, ...post([
      [0.128, 0.6728, 0.0635, 0.128, 0.6506, 0.0643, 0.128, 0.6095], [0.096, 0.6725, 0.0635, 0.0953, 0.6496, 0.0643, 0.094, 0.607], [0.062, 0.674, 0.0632, 0.0584, 0.6492, 0.064, 0.052, 0.605], [0.037, 0.681, 0.0625, 0.0267, 0.6494, 0.0633, 0.012, 0.604], [0.0175, 0.6945, 0.0608, -0.0072, 0.652, 0.0616, -0.035, 0.604],
      [0.003, 0.7145, 0.0575, -0.0383, 0.6643, 0.0583, -0.083, 0.61], [-0.0085, 0.742, 0.053, -0.0552, 0.6951, 0.0538, -0.11, 0.64], [-0.0155, 0.77, 0.0485, -0.0607, 0.7277, 0.0493, -0.116, 0.676], [-0.0185, 0.791, 0.0455, -0.0624, 0.751, 0.0463, -0.116, 0.702], [-0.0225, 0.803, 0.0442, -0.0646, 0.7639, 0.045, -0.116, 0.716],
      [-0.034, 0.809, 0.0435, -0.0709, 0.7728, 0.0443, -0.116, 0.7285], [-0.06, 0.8095, 0.0435, -0.0852, 0.7845, 0.0443, -0.116, 0.754], [-0.088, 0.809, 0.043, -0.1006, 0.7966, 0.0438, -0.116, 0.7815], [-0.104, 0.8075, 0.0415, -0.1094, 0.8025, 0.0423, -0.116, 0.7965], [-0.1125, 0.8045, 0.03, -0.1141, 0.8029, 0.03, -0.116, 0.801],
    ])],
  },
  {
    roll: [[-1.16, 0.834], [-0.95, 0.829], [-0.857, 0.825], [-0.65, 0.816], [-0.468, 0.81], [-0.18, 0.801]],
    cloth: [-1.089, -0.198, [[-1.089, 0.79], [-1.072, 0.742], [-1.054, 0.695], [-1.035, 0.654], [-1.012, 0.641], [-0.9, 0.637], [-0.85, 0.62], [-0.803, 0.598], [-0.776, 0.552], [-0.756, 0.515], [-0.747, 0.491], [-0.18, 0.488]]],
    carpet: [[-0.745, 0.466], [-0.737, 0.45], [-0.722, 0.4], [-0.705, 0.345], [-0.695, 0.325], [-0.18, 0.322]], frame: [-0.4125, 0.765], lock: -0.93, a: 0.94, b: 0.74, plugs: [[-0.633, 0.6385], [-0.505, 0.641]],
    rest: [...moved(NOSE, -0.7385), ...higher(post([
      [-0.7155, 0.6728, 0.0635, -0.7155, 0.6506, 0.0643, -0.7155, 0.6095], [-0.742, 0.6725, 0.0635, -0.742, 0.6508, 0.0643, -0.742, 0.6095], [-0.772, 0.6725, 0.0635, -0.772, 0.6511, 0.0643, -0.772, 0.6095], [-0.822, 0.6725, 0.0635, -0.8215, 0.6509, 0.0643, -0.8205, 0.609], [-0.855, 0.6755, 0.063, -0.8568, 0.6514, 0.0638, -0.86, 0.6085], [-0.883, 0.685, 0.062, -0.8922, 0.6546, 0.0628, -0.905, 0.6125], [-0.907, 0.702, 0.0598, -0.9236, 0.6689, 0.0606, -0.944, 0.6285],
      [-0.928, 0.727, 0.0565, -0.9514, 0.6973, 0.0573, -0.98, 0.661], [-0.944, 0.756, 0.052, -0.9692, 0.7249, 0.0528, -1, 0.687], [-0.9535, 0.781, 0.048, -0.9798, 0.7475, 0.0488, -1.012, 0.7065], [-0.959, 0.8, 0.0455, -0.9864, 0.7649, 0.0463, -1.02, 0.722], [-0.965, 0.811, 0.0442, -0.9918, 0.7754, 0.045, -1.0245, 0.732],
      [-0.977, 0.816, 0.0435, -1.0004, 0.7832, 0.0443, -1.029, 0.743], [-1.002, 0.8165, 0.0433, -1.0177, 0.7942, 0.0441, -1.037, 0.767], [-1.026, 0.816, 0.043, -1.0334, 0.8043, 0.0438, -1.0425, 0.79], [-1.038, 0.814, 0.0415, -1.0414, 0.8079, 0.0423, -1.0455, 0.8005], [-1.0445, 0.81, 0.03, -1.0455, 0.808, 0.03, -1.0468, 0.8055],
    ]))],
  },
];

// ---------- the arm rest ----------

// One skin from its nose to the top of the post. Behind the front half of its upper edge is the grip: there the skin goes down and leaves room for the fingers.
const UPPER = [[1, 0], [1, 0.3], [0.8, 0.45], [0.2, 0.505], [0, 0.565], [0, 0.69]]; // how much of that depth, and how far out, 1 is its edge
function rest(pen, on, rows, a = 0.66, b = 0.3) {
  const line = spline(rows, 2), rings = line.map((r, i) => {
    const [tx, ty, tw, cx, cy, cw, bx, by, dip, high, ahead] = r, [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], down = Math.hypot(cx - tx, cy - ty), s = Math.min(1, down / 0.02);
    const n = unit(add(unit([p[1] - q[1], q[0] - p[0], 0]), unit([cx - tx, cy - ty, 0]))), r0 = Math.min(0.011, tw * 0.22, down * 0.55), to = (d) => [tx + n[0] * d, ty + n[1] * d];
    const top = [...UPPER.map(([d, w]) => [...to(Math.max(0, dip) * d - (w > 0.6 ? 0.0006 * s : 0)), w ? tw * w : -0.003]), [...to(0), tw - r0], [...to(r0 * 0.3), tw - r0 * 0.3], [...to(r0), tw]], last = top.at(-1), crease = [cx, cy + 0.0022 * s, cw + 0.0002];
    const all = [...top, ...[0.3, 0.68].map((t) => last.map((v, k) => mix(v, crease[k], t) + (k === 2 ? 0.0005 : 0))), crease, [cx, cy - 0.0028 * s, cw * 0.94], [mix(cx, bx, 0.5), mix(cy, by, 0.5), cw * a], [mix(cx, bx, 0.9), mix(cy, by, 0.9), cw * b], [bx, by, -0.003]];
    return all.map(([x, y, w]) => on(x + ahead * Math.max(0, 1 - Math.max(0, w) / tw), mix(cy, y, high), w));
  });
  // The nose closes along a line half way up, like the bow of a boat, the other end in one place
  const [bow, stern] = [rings[0], rings.at(-1)], mid = (Math.min(...bow.map((p) => p[1])) + Math.max(...bow.map((p) => p[1]))) / 2, end = stern.reduce((sum, p) => add(sum, p, 1 / stern.length), [0, 0, 0]);
  for (const [k, far] of [[0.62, 0.0012], [0, 0.0026]]) rings.unshift(bow.map(([x, y, z]) => [x + far, mix(mid, y, k), z]));
  rings.push(stern.map(() => end));
  loft(pen, GRIP, thin(rings, 0.0005), { closed: false, out: LEFT });
}

// ---------- the handle ----------

// A frame with a deep hollow. The lever fills its rear part, the fingers reach behind it from the front.
function handle(pen, on, [x, y], own) {
  const o = on(x, y, 0.004), face = plane(o, [-1, 0, 0], UP); // on it: backwards, up, and out
  const { dim } = pen, U = 0.0475, V = 0.028;
  own(around(o, 0.03));
  pebble(pen, SOOT, face, panel(-U, U, -V, V, 0.0055, { n: 3 }), [[0, -0.002], [0, 0.0042], [0.0009, 0.0062], [0.0028, 0.0071], [0.005, 0.0064]], { lid: false });
  const inner = around(o, 0.03), dark = (p, n) => 1 - (1 - inner(p, n)) * Math.exp(Math.min(0, o[2] - p[2]) / 0.009); // the deeper, the darker
  own(dark);
  const u = U - 0.0084, v = V - 0.0084;
  pebble(pen, SOOT, face, panel(0.005 - U, U - 0.005, 0.005 - V, V - 0.005, 0.0038, { n: 3 }), [[0, 0.0064], [0.0015, 0.0042], [0.0021, 0.0004], [0.0028, -0.006], [0.0036, -0.0145]], { lid: false });
  loft(pen, SOOT, [[-u, -0.0035], [-0.03, -0.0085], [-0.019, -0.013], [0.004, -0.0145], [u, -0.0145]].map(([a, far]) => [-v, 0, v].map((b) => face(a, b, far))), { closed: false, out: LEFT });
  own((p, n) => mix(inner(p, n), dark(p, n), 0.55));
  const lever = (d, r) => panel(d - 0.0165, u - 0.0006 - d, d - v + 0.0008, v - 0.0008 - d, r, { n: 2 });
  pebble(pen, SOOT, face, lever(0, 0.003), [[0, -0.0145], [0, -0.001], [0.0008, 0.0012], [0.0022, 0.0019]], { lid: false });
  pebble(pen, SOOT, face, lever(0.0022, 0.0034), [[0, 0.0019], [0.0014, 0.0011], [0.0021, -0.001], [0.003, -0.0075]], { lid: BLACK });
  own(dim);
}

// ---------- the board ----------

function board(pen, on, belt, door, tip, x0, own) {
  const { cloth: [c0, c1, under], pocket, frame: [hx, hy], rest: rows } = door, roll = along(spline(door.roll, 3)), low = along(under), foot = along(door.carpet), t = (x) => (pocket ? Math.max(0, Math.min(1, (x - pocket[0]) / (pocket[1] - pocket[0]))) : 0), off = (x) => (pocket ? 0.0235 * Math.sin(t(x) * Math.PI) ** 0.8 : 0), cut = (x) => (pocket ? 0.005 * Math.sin(t(x) * Math.PI) ** 0.9 : 0);
  // Cloth on a board, with a real hole where the handle is. It gets less light close below the roll and around the arm rest.
  const hole = [hx - 0.0435, hx + 0.0435, hy - 0.024, hy + 0.024], shape = rows.map((r) => [r[0] + r[10] * 0.6, r[1], r[6], r[7]]), [front, back] = [Math.max(...shape.map((r) => r[0])), Math.min(...shape.map((r) => r[0]))], top = along(shape.map((r) => [r[0], r[1]])), under2 = along(shape.map((r) => [r[2], r[3]]));
  const near = (x, y) => { const side = Math.max(0, x - front, back - x), [a, b] = [under2(x), top(x)]; return Math.hypot(side, Math.max(0, a - y) * 0.55, Math.max(0, y - b) * 2.2); };
  const xs = sorted([c0, c0 + 0.003, ...steps(c0 + 0.02, hole[0] - 0.012, 0.042), hole[0], hole[1], ...steps(hole[1] + 0.012, c1 - 0.02, 0.042), c1 - 0.003, c1, ...under.map(([x]) => x).filter((x) => x > c0 && x < c1)]), ys = [0.49, 0.505, 0.525, 0.55, 0.575, 0.594, 0.612, 0.64, 0.665, 0.685, hole[2], hy, hole[3]];
  const height = (x, j) => { const [a, b] = [low(x) + cut(x), roll(x) + 0.004]; return j < 0 ? a - 0.004 : j < ys.length ? Math.max(a, Math.min(b - 0.013, ys[j])) : b - [0.013, 0.0055, 0][j - ys.length]; };
  const lines = Array.from({ length: ys.length + 4 }, (_, j) => j - 1);
  own((p, n) => { const y = p[1], x = p[0], close = 0.5 * Math.exp((y - roll(x)) / 0.012) + 0.55 * Math.exp(-near(x, y) / 0.022) + 0.3 * Math.exp((low(x) + cut(x) - y) / 0.007); return 1 - (1 - light(p, n)) * (1 - Math.min(0.72, close)); });
  loft(pen, TWEED, xs.map((x, i) => lines.map((j) => on(x, height(x, j), i && i < xs.length - 1 ? 0.004 : 0))), { closed: false, out: LEFT, laid: (i, j) => [xs[i], height(xs[i], lines[j])], of: (i, j) => (xs[i] > hole[0] - 1e-4 && xs[i + 1] < hole[1] + 1e-4 && lines[j] >= 0 && ys[lines[j]] >= hole[2] - 1e-4 && ys[lines[j] + 1] <= hole[3] + 1e-4 ? null : TWEED) });

  // The roll: a round back towards the seats, thin beside the end of the dashboard, with round ends
  own((p, n) => 1 - (1 - light(p, n)) * (1 - 0.35 * Math.exp((roll(p[0]) - p[1]) / 0.01)));
  const far = (x) => mix(1, 0, soft(0.515, 0.598, x)), ends = [[0.004, 0.02], [0.005, 0.4], [0.008, 0.68], [0.013, 0.88], [0.022, 0.98]], line = [...ends.map(([d, k]) => [x0 + d, k]), ...steps(x0 + 0.05, tip - 0.05, 0.05).map((x) => [x, 1]), ...ends.map(([d, k]) => [tip - d, k]).reverse()];
  loft(pen, VINYL, line.map(([x, k]) => {
    const [b, l] = [belt(x), roll(x)], thick = far(x) * k, high = b - 0.046 - l, down = 0.004 * (1 - k);
    return [[-0.036, 0], [-0.022, 0.0032], [-0.008, 0.0036], [0.0055, 0.0014], [0.0175, -0.0052], [0.0272, -0.0165], [0.0332, -0.0305], [0.0354, -0.046], [0.0345, -0.046 - high * 0.35], [0.0308, -0.046 - high * 0.68], [0.0252, l - b + 0.0125], [0.0185, l - b + 0.0035], [0.0095, l - b + 0.0004], [0.002, l - b]].map(([w, h]) => on(x, b + h - (h > -0.01 ? down : 0), w > 0 ? w * thick - 0.0025 * (1 - far(x)) : w));
  }), { closed: false, out: [0, 0.35, -1] });
  bar(pen, SEAL, steps(x0 + 0.01, tip - 0.01, 0.12).map((x) => on(x, belt(x) + 0.0015, -0.0335)), 0.0032, { n: 6, ends: true }); // the lip that wipes the glass

  // Carpet below, with a rubber edge above it. In front it stands off the door: a flat pocket
  const a = Math.max(c0, door.carpet[0][0]), feet = sorted([a, a + 0.004, ...steps(a + 0.02, c1 - 0.03, 0.065), ...door.carpet.map(([x]) => x).filter((x) => x > a && x < c1), c1 - 0.004, c1]), rim = (x) => along(under)(Math.max(x, a)) - 0.0035;
  own((p, n) => 1 - (1 - light(p, n)) * (1 - 0.3 * Math.exp((p[1] - rim(p[0])) / 0.01)));
  loft(pen, CARPET, feet.map((x, i) => [0, 0.12, 0.3, 0.55, 0.8, 0.97, 1].map((s, j) => { const y = mix(rim(x), foot(x), s); return on(x, y, i && i < feet.length - 1 && j < 6 ? 0.0052 + off(x) * (1 - soft(0, 0.85, s)) : 0); })), { closed: false, out: LEFT });
  own(light);
  bar(pen, SOOT, steps(a + 0.004, c1 - 0.004, 0.04).map((x) => on(x, rim(x), 0.0052 + off(x))), 0.0046, { n: 7, ends: true, flat: 0.8 });
  if (pocket) {
    const wide = steps(pocket[0] - 0.004, pocket[1], 0.06);
    loft(pen, BLACK, wide.map((x) => [0.045, 0, -0.03].map((h) => on(x, rim(x) + h, 0.0012))), { closed: false, out: LEFT });
    loft(pen, BLACK, wide.map((x) => [0, 1].map((k) => on(x, rim(x) - 0.03, k * (0.0045 + off(x))))), { closed: false, out: UP });
    turned(pen, SOOT, on(pocket[0] - 0.004, rim(pocket[0]) + 0.001, 0.005), LEFT, [[0, 0.0062], [0.005, 0.0062], [0.0066, 0.005], [0.0068, 0]], 12, 0);
  }
}

// ---------- the rubber around it ----------

// On the inner side of a door, around its window. It closes the gap to the pillars and the roof, so that nobody sees paint in there from the seats.
const RUBBED = [[0.0012, 0.0072], [0.0012, 0.017], [0.004, 0.0245], [0.0095, 0.0275], [0.015, 0.025], [0.0185, 0.0175], [0.019, 0.0072]]; // so far in from the edge, so deep behind the paint
function rubber(pen, ring, belt) {
  const n = ring.length, high = (p) => p[1] > belt(p[0]) + 0.002, first = ring.findIndex((p, k) => high(p) && !high(ring.at(k - 1))), run = [first - 1];
  while (high(ring[(run.at(-1) + 1) % n])) run.push(run.at(-1) + 1);
  run.push(run.at(-1) + 1);
  const kept = calm(ring, RUBBED.at(-1)[0]), some = kept.map((k) => ring[k]), sheets = RUBBED.map(([far]) => { const all = shrink(some, far), whole = shrink(ring, far); return ring.map((_, k) => all[kept.indexOf(k)] ?? whole[k]); });
  loft(pen, SEAL, run.map((k) => (k + n) % n).filter((k) => kept.includes(k)).map((k) => RUBBED.map(([, deep], q) => { const [x, y] = sheets[q][k]; return [x, y, ring[k][2] + 0.54 * (ring[k][1] - y) - deep]; })), { closed: false, out: LEFT });
}
// On the edge of the body, around both doors: a soft tube on which they press. inner: the inner edge of the frame. lower: which of its places lie below the windows, there the lining of the door lies over the tube.
const TUBE = [[-0.0016, -0.036], [-0.001, 0.0035], [0.004, 0.0058], [0.0105, 0.004], [0.0145, -0.001], [0.0145, -0.007], [0.0115, -0.0115], [0.0055, -0.0135], [0.0018, -0.0165], [0.0014, -0.0235], [-0.001, -0.024]]; // so far towards the door, so much nearer to the middle of the car. Its foot runs on along the frame, or one would see paint in the gap from the seat of the driver, and beside the windows a lip runs along the back of it to the lining
export function tube({ out, inner, lower, BONE }) {
  const kept = calm(inner, 0.0145), some = kept.map((k) => inner[k]), sheets = TUBE.map(([far]) => shrink(some, far)), was = out.dim;
  out.dim = (p, way) => (way[2] * p[2] > 0 ? 0.96 : light(p, way)); // its back is in the gap behind the door: no sky is mirrored there
  loft(new Twin(out, BONE.body), SEAL, [...kept.keys(), 0].map((i) => { const k = kept[i]; return TUBE.map(([, far], q) => { const [x, y] = sheets[q][i], deep = q || !lower[k] ? far : TUBE[1][1]; return [x, y, inner[k][2] - deep + (lower[k] ? 0.005 : 0.54 * (inner[k][1] - y))]; }); }), { closed: false });
  out.dim = was;
}
// The plate on the sill below each door, with three thin ribs along it. wall: how far the side is from the middle of the car
const PLATE = [[-0.002, 0.302], [-0.002, 0.3185], [0.0045, 0.32], [0.0062, 0.3222], [0.0082, 0.3222], [0.01, 0.32], [0.0185, 0.3195], [0.0202, 0.3217], [0.0222, 0.3217], [0.024, 0.3195], [0.0325, 0.3185], [0.0342, 0.3207], [0.0362, 0.3207], [0.038, 0.3183], [0.0462, 0.3135], [0.0515, 0.306], [0.0525, 0.2995]]; // so far in from the wall, so high
export function sills(twin, wall) {
  for (const [a, b] of [[-0.13, 0.795], [-0.7, -0.213]]) {
    const xs = [a, ...steps(a + 0.001, b - 0.001, 0.12), b];
    loft(twin, PLATED, xs.map((x, i) => PLATE.map(([far, y]) => [x, i && i < xs.length - 1 ? y : Math.min(y, 0.3), wall(x) - 0.0025 - far])), { closed: false, out: UP });
  }
}

// ---------- all of it ----------

// ring: the edge of the door. Everything here is drawn for the right door, and mirrored for the left one.
export function card({ out, bone, i, ring, belt, wall, x0, tip }) {
  const door = DOORS[i], twin = new Twin(out, bone, bone + 1), own = (dim) => { out.dim = dim; }, on = Object.assign((x, y, w = 0) => [x, y, wall(x) - w], { out: LEFT });
  own(light);
  rubber(twin, ring, belt);
  // The metal around the board, from the window in front to the window behind
  const n = ring.length, low = (k) => ring[(k + n) % n][1] <= belt(ring[(k + n) % n][0]), first = ring.findIndex((_, k) => low(k) && !low(k - 1)), run = [];
  for (let k = first; low(k); k++) run.push((k + n) % n);
  // Beside a narrow corner of the edge several places share one further in
  const within = (d) => { const kept = calm(ring, d), all = shrink(kept.map((k) => ring[k]), d), far = (k, j) => Math.min(Math.abs(k - j), n - Math.abs(k - j)); return ring.map((_, k) => all[kept.reduce((best, j, q) => (far(k, j) < far(k, kept[best]) ? q : best), 0)]); };
  const sheets = [ring, within(0.012), within(0.045)], above = ([x, y]) => y - belt(x), corner = (k, j) => { const [a, b] = [above(ring[k]), above(ring[j])]; return sheets.map((s) => s[k].map((v, q) => mix(v, s[j][q], a / (a - b)))); };
  loft(twin, VINYL, [corner(run[0], (run[0] + n - 1) % n), ...run.map((k) => sheets.map((s) => s[k])), corner(run.at(-1), (run.at(-1) + 1) % n)].map((list) => list.map(([x, y]) => on(x, y, -0.0004))), { closed: false, out: LEFT });
  board(twin, on, belt, door, tip, x0, own);
  own(light);
  rest(twin, on, door.rest, door.a, door.b);
  handle(twin, on, door.frame, own);
  own(light);
  for (const [x, y] of door.plugs ?? []) turned(twin, SOOT, on(x, y, 0.058), LEFT, [[0, 0.0102], [0.0022, 0.0102], [0.0034, 0.0088], [0.003, 0]], 16, 0);
  if (door.plug) turned(twin, SOOT, on(...door.plug, 0.003), LEFT, [[0, 0.0222], [0.0034, 0.0222], [0.005, 0.0209], [0.0046, 0.0192], [0.0036, 0.0182], [0.0042, 0.0165], [0.0044, 0]], 26, 0);
  // The button of the lock on the upper edge
  const { lock } = door;
  bar(twin, SOOT, [0.002, 0.012, 0.024, 0.031].map((h) => [lock, belt(lock) + h, wall(lock) + 0.012]), (k) => [0.0042, 0.0043, 0.0056, 0.0058][k], { n: 10, ends: true });
  if (i) return;
  // The cover behind the mirror, and the little lever that turns its glass
  const cover = plane([0.69, 0.94, 0.678], [-1, 0, 0], [0, 1, -0.583]);
  pebble(twin, SOOT, cover, arcs([[0.036, -0.0405], [0.036, 0.0365, 0.009], [-0.068, -0.0405, 0.006]], 4), [[0, -0.002], [0, 0.0026], ...edge(0.0038, 0.0072, 3)]);
  own(around(cover(0, -0.03, 0.02), 0.02));
  turned(twin, SOOT, cover(-0.03, -0.028, 0.006), cover.out, [[0, 0.0098], [0.004, 0.0092], [0.0072, 0.0062], [0.0085, 0.0034]], 14, 1);
  bar(twin, SOOT, spline([cover(-0.03, -0.028, 0.012), cover(-0.022, -0.028, 0.0175), cover(-0.002, -0.027, 0.02), cover(0.014, -0.026, 0.0205)], 2), (k) => 0.0021 + (k > 4 ? 0.0012 : 0) + (k > 5 ? 0.001 : 0), { n: 8, ends: true });
  own(light);
}
