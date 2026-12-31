// What one sees at the edges of the open doors of the first Proton Saga: the pressed sheet of the door around its board, with the rubber stops. The body around it is in sagaframe.js, the hinges, hooks and locks are in sagahinges.js.
// It follows photos of a restored one from 1990, in which all lines were measured, see docs/handover/saga.md.
// Only sagaparts.js and sagadoors.js load this. Places are those of the car: x forward, y up, z to the right. All is drawn for the right side, and mirrored for the left one.

import { add, cross, mix, mix3, soft, sub, unit } from './carshapes.js';
import { hideOf } from './cabinpaint.js';
import { SHEET } from './sagaboot.js';
import { APART, AXES, BLACK, SOOT, cableEnd, doorHinge, latch } from './sagahinges.js';
import { LEFT, RIGHT, TURN, Twin, UP, arcs, dots, flat, loft, panel, plane, shrink, spline, thin, turned } from './shaping.js';

export { APART, SOOT, STEEL } from './sagahinges.js';
export const SEAL = hideOf(0x0c0d0e);

// Along the edge of each door, from its belt behind down, forward, and up again in front, four places x, y in each row: on that edge; where the wall of the door ends on its inner side; the edge of the flat strip there on which the seal lies; and the edge of the board.
// slot: the two rows between which the latch lies
const DOORS = [
  {
    slot: [8, 9], rows: [
      [-0.1775, 0.872, -0.152, 0.874, -0.147, 0.874, -0.1335, 0.874], [-0.1724, 0.8193, -0.139, 0.819, -0.134, 0.819, -0.12, 0.819], [-0.1685, 0.779, -0.129, 0.779, -0.1235, 0.779, -0.1085, 0.779], [-0.166, 0.753, -0.1215, 0.753, -0.1155, 0.753, -0.1035, 0.753], [-0.1638, 0.731, -0.1185, 0.731, -0.1115, 0.731, -0.1, 0.731], [-0.162, 0.71, -0.1245, 0.71, -0.1085, 0.71, -0.0965, 0.71], [-0.1595, 0.686, -0.1365, 0.688, -0.105, 0.688, -0.0925, 0.688], [-0.1575, 0.666, -0.139, 0.667, -0.101, 0.667, -0.0885, 0.667],
      [-0.1558, 0.62, -0.1355, 0.62, -0.095, 0.62, -0.0797, 0.62], [-0.1553, 0.6, -0.1315, 0.6, -0.0915, 0.6, -0.0744, 0.6], [-0.155, 0.587, -0.1265, 0.584, -0.0885, 0.584, -0.0695, 0.585], [-0.1562, 0.56, -0.1135, 0.558, -0.0845, 0.558, -0.0635, 0.559], [-0.1575, 0.5285, -0.0925, 0.535, -0.0795, 0.535, -0.0595, 0.533], [-0.159, 0.49, -0.0785, 0.495, -0.0715, 0.4945, -0.051, 0.4935], [-0.162, 0.444, -0.0675, 0.4525, -0.062, 0.4525, -0.0395, 0.4535], [-0.1665, 0.388, -0.0565, 0.412, -0.053, 0.4125, -0.0298, 0.415],
      [-0.173, 0.306, -0.039, 0.373, -0.035, 0.3755, -0.0118, 0.3815], [-0.095, 0.3058, -0.0095, 0.35, -0.008, 0.353, 0.0105, 0.359], [-0.02, 0.3055, 0.028, 0.3375, 0.029, 0.3395, 0.038, 0.349], [0.07, 0.3052, 0.09, 0.3325, 0.09, 0.3355, 0.092, 0.345], [0.25, 0.3047, 0.25, 0.3275, 0.25, 0.331, 0.25, 0.3395], [0.5, 0.304, 0.5, 0.324, 0.5, 0.328, 0.5, 0.337], [0.68, 0.3034, 0.68, 0.3235, 0.68, 0.3275, 0.68, 0.3375], [0.76, 0.3032, 0.746, 0.3255, 0.745, 0.329, 0.741, 0.34],
      [0.811, 0.303, 0.787, 0.3395, 0.7845, 0.342, 0.7745, 0.3495], [0.826, 0.343, 0.8075, 0.37, 0.8025, 0.3705, 0.7855, 0.376], [0.8367, 0.3933, 0.821, 0.405, 0.815, 0.405, 0.7895, 0.407], [0.8473, 0.4437, 0.834, 0.446, 0.8275, 0.446, 0.7905, 0.447], [0.858, 0.494, 0.8445, 0.494, 0.838, 0.494, 0.791, 0.494], [0.865, 0.56, 0.8515, 0.56, 0.845, 0.56, 0.792, 0.56], [0.862, 0.6135, 0.849, 0.6135, 0.8425, 0.6135, 0.793, 0.6135], [0.859, 0.667, 0.846, 0.667, 0.8395, 0.667, 0.793, 0.667],
      [0.853, 0.7217, 0.8405, 0.7217, 0.834, 0.7217, 0.7925, 0.7217], [0.847, 0.7763, 0.8345, 0.7763, 0.828, 0.7763, 0.7925, 0.7763], [0.841, 0.831, 0.829, 0.831, 0.8225, 0.831, 0.7925, 0.831], [0.8272, 0.872, 0.816, 0.872, 0.8095, 0.872, 0.7925, 0.872],
    ],
    rubber: [0.02, 0.77],
  },
  {
    slot: [9, 10], rows: [
      [-1.0836, 1.048, -1.0767, 1.0449, -1.071, 1.0423, -1.0578, 1.0363], [-1.111, 1.0225, -1.0914, 1.0202, -1.083, 1.0192, -1.0686, 1.0174], [-1.1385, 0.997, -1.0925, 0.9982, -1.084, 0.9984, -1.0695, 0.9987], [-1.1548, 0.976, -1.0884, 0.9772, -1.0799, 0.9774, -1.0654, 0.9777], [-1.1613, 0.9615, -1.083, 0.9628, -1.0745, 0.9629, -1.06, 0.9631], [-1.161, 0.947, -1.0762, 0.947, -1.0677, 0.947, -1.0532, 0.947],
      [-1.1536, 0.9195, -1.069, 0.9195, -1.06, 0.9195, -1.0455, 0.9195], [-1.1465, 0.898, -1.06, 0.896, -1.0505, 0.896, -1.0365, 0.897], [-1.1318, 0.8395, -1.047, 0.848, -1.0245, 0.848, -1.0165, 0.848], [-1.1222, 0.8158, -1.0423, 0.8216, -1.0179, 0.833, -1.0111, 0.8362], [-1.1138, 0.7938, -1.0339, 0.8034, -1.0102, 0.8145, -1.0025, 0.8181], [-1.1017, 0.7629, -1.027, 0.7875, -0.997, 0.788, -0.981, 0.789], [-1.0859, 0.7246, -1.008, 0.771, -0.985, 0.769, -0.966, 0.772], [-1.0692, 0.6862, -0.984, 0.759, -0.97, 0.7535, -0.944, 0.758],
      [-1.0462, 0.633, -0.956, 0.7465, -0.948, 0.7385, -0.918, 0.7465], [-1.03, 0.6239, -0.934, 0.735, -0.928, 0.728, -0.902, 0.7395], [-0.9903, 0.6218, -0.911, 0.7235, -0.906, 0.7165, -0.884, 0.73], [-0.9517, 0.6208, -0.888, 0.7105, -0.884, 0.7035, -0.863, 0.716], [-0.913, 0.6198, -0.865, 0.696, -0.861, 0.69, -0.841, 0.7015], [-0.8742, 0.6099, -0.843, 0.68, -0.838, 0.674, -0.8195, 0.685], [-0.8354, 0.5873, -0.8215, 0.6605, -0.816, 0.656, -0.8, 0.666], [-0.8159, 0.5682, -0.807, 0.6455, -0.8015, 0.642, -0.787, 0.65],
      [-0.7964, 0.5452, -0.791, 0.627, -0.7855, 0.6235, -0.772, 0.629], [-0.7768, 0.5125, -0.7735, 0.604, -0.7685, 0.6015, -0.753, 0.606], [-0.7572, 0.4662, -0.7555, 0.573, -0.7505, 0.571, -0.7315, 0.575], [-0.7396, 0.4175, -0.738, 0.5365, -0.733, 0.535, -0.7115, 0.5385], [-0.7287, 0.3768, -0.7245, 0.5035, -0.7195, 0.5025, -0.6965, 0.506], [-0.7179, 0.336, -0.712, 0.467, -0.707, 0.4665, -0.683, 0.47], [-0.703, 0.309, -0.695, 0.4235, -0.6905, 0.4245, -0.668, 0.4255], [-0.66, 0.3089, -0.669, 0.3905, -0.6665, 0.3935, -0.647, 0.399],
      [-0.61, 0.3087, -0.632, 0.37, -0.6305, 0.3735, -0.614, 0.3825], [-0.55, 0.3084, -0.575, 0.3565, -0.575, 0.3605, -0.57, 0.371], [-0.45, 0.3078, -0.46, 0.349, -0.46, 0.353, -0.46, 0.3635], [-0.32, 0.307, -0.33, 0.347, -0.33, 0.351, -0.33, 0.3605], [-0.23, 0.3064, -0.248, 0.3505, -0.249, 0.3545, -0.253, 0.364], [-0.173, 0.306, -0.212, 0.363, -0.2145, 0.3665, -0.225, 0.379], [-0.1687, 0.3607, -0.1935, 0.3905, -0.199, 0.392, -0.2165, 0.3985], [-0.1643, 0.4153, -0.184, 0.428, -0.19, 0.4285, -0.215, 0.431],
      [-0.16, 0.47, -0.1775, 0.474, -0.184, 0.474, -0.214, 0.475], [-0.1575, 0.5285, -0.1735, 0.5285, -0.18, 0.5285, -0.213, 0.5285], [-0.155, 0.587, -0.1705, 0.587, -0.177, 0.587, -0.212, 0.587], [-0.156, 0.624, -0.1715, 0.624, -0.178, 0.624, -0.2115, 0.624], [-0.1621, 0.7137, -0.1775, 0.7137, -0.184, 0.7137, -0.2115, 0.7137], [-0.1724, 0.8193, -0.188, 0.8193, -0.1945, 0.8193, -0.212, 0.8193], [-0.1775, 0.872, -0.195, 0.872, -0.2015, 0.872, -0.2135, 0.872],
    ],
    rubber: [-9, -0.3],
  },
];

// Where this sheet lies in front of the dark lining of the window frames, for each door: areas without a dent, their corners x, y, around to the left
export const COVER = [
  [[[-0.3, 0.84], [-0.127, 0.84], [-0.1728, 0.9401], [-0.3, 0.9401]]],
  [[[-1.25, 0.8], [-1.0099, 0.8], [-1.0785, 0.9987], [-1.25, 0.9987]], [[-1.25, 0.9987], [-1.0785, 0.9987], [-1.043, 1.0715], [-1.25, 1.0715]], [[-0.2085, 0.84], [-0.1, 0.84], [-0.1, 0.9401], [-0.2008, 0.9401]]],
];

export const DEEP = 0.045, LEAN = 0.54; // how deep below the paint the strip for the seal lies beside the windows, and how much further out the side of the car is for each metre further down
export const BEAD = [[0.0012, 0.0072], [0.0012, 0.017], [0.004, 0.0245], [0.0095, 0.0275], [0.015, 0.025], [0.0185, 0.0175], [0.019, 0.0072]]; // the frame of a window of a door from inside, seen along it: so far in from the edge, so deep behind the paint
export const away = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), to2 = (a, b, far) => { const l = away(a, b) || 1; return [a[0] + ((b[0] - a[0]) * far) / l, a[1] + ((b[1] - a[1]) * far) / l]; };
export const between = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

// Which places of an edge those rows are for: all below the belt, and on the rear door also the wide corner behind its window
export const taken = (i, p, belt) => p[1] <= belt(p[0]) + 0.002 || (i === 1 && p[0] < -1.07 && p[1] < 1.055);
// On the side of the hinges the wall of the door lies far behind its edge, close to the board: between it and the pillar is room for them. How far before the board the wall and the flat strip end there, and how far before it the seal runs.
const WALL = [[0.0135, 0.011], [0.0055, 0.0035]], CLOSE = 0.0075;
const deeper = (r, i) => {
  const { p, q, e, b } = r, seal = between(b, e, 0.62), by = (i ? p[0] > -0.26 : p[0] > 0.7) ? soft(0.306, 0.345, p[1]) * (1 - soft(0.8, 0.868, p[1])) : 0, [wall, strip] = WALL[i];
  return by ? { ...r, by, q: between(q, to2(b, p, wall), by), e: between(e, to2(b, p, strip), by), seal: between(seal, to2(b, p, CLOSE), by) } : { ...r, seal };
};
// Those rows as many places close to each other, each of them exactly on the edge of the door: p. q, e, b: the other three places of a row, seal: where the seal of the body lies, s: how far along the edge, w: how far from the middle of the car the flat strip is there.
// above: beside the window. up: there the strip ends in a wall up to the lining of the window, not under the board. The first and the last one lie on the narrow frame of the window, where there is neither inner side nor board. high: which way is in there.
export function placesOf(ring, i, belt, wall) {
  const { rows, slot } = DOORS[i], n = ring.length, low = (k) => taken(i, ring[(k + n) % n], belt), first = ring.findIndex((_, k) => low(k) && !low(k - 1)), own = [ring[(first + n - 1) % n]];
  for (let k = first; low(k); k++) own.push(ring[k % n]);
  own.push(ring[(first + own.length - 1) % n]);
  // Between those places the paint has corners of its own
  const path = own.flatMap((b, k) => { if (!k) return [b]; const a = own[k - 1], l = away(a, b), mids = ring.corners.map((p) => ({ p, s: ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l, off: Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / l })).filter(({ s, off }) => off < 0.0003 && s > 0.002 && s < l - 0.002).sort((p, q) => p.s - q.s); return [...mids.filter(({ s }, m) => !m || s > mids[m - 1].s + 0.002).map(({ p }) => p), b]; });
  const far = [0];
  for (let k = 1; k < path.length; k++) far.push(far[k - 1] + away(path[k - 1], path[k]));
  const nearest = (p) => { let best = [Infinity, 0]; for (let k = 1; k < path.length; k++) { const [a, b] = [path[k - 1], path[k]], l = away(a, b), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (l * l))), d = away(p, between(a, b, t)); if (d < best[0]) best = [d, far[k - 1] + l * t]; } return best[1]; };
  const at = (s) => { let k = 1; while (k < path.length - 1 && far[k] < s) k++; return mix3(path[k - 1], path[k], (s - far[k - 1]) / (far[k] - far[k - 1])); };
  const STEP = 3, fine = spline(rows, STEP).map((r, k) => ({ s: nearest(r), q: [r[2], r[3]], e: [r[4], r[5]], b: [r[6], r[7]], slot: k === slot[0] * STEP ? 1 : k === slot[1] * STEP ? 2 : k > slot[0] * STEP && k < slot[1] * STEP ? 9 : 0 })).filter((r, k, all) => r.slot < 9 && (!k || r.s > all[k - 1].s + 1e-4));
  const mid = (s) => { let k = 1; while (k < fine.length - 1 && fine[k].s < s) k++; const [a, b] = [fine[k - 1], fine[k]], t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))); return { q: between(a.q, b.q, t), e: between(a.e, b.e, t), b: between(a.b, b.b, t), slot: 0 }; };
  const all = [...fine, ...far.slice(1, -1).filter((s) => fine.every((r) => Math.abs(r.s - s) > 0.0015)).map((s) => ({ s, ...mid(s) }))].sort((a, b) => a.s - b.s);
  // A corner of the edge takes the place that is nearest to it
  for (const r of all) { const s = far.find((v) => Math.abs(v - r.s) <= 0.0015); if (s !== undefined) r.s = s; }
  const sense = Math.sign(ring.reduce((sum, [x, y], k) => { const [u, v] = ring[(k + 1) % n]; return sum + x * v - u * y; }, 0));
  // At both ends of it the bead of the window begins, square to the edge, or half way between both edges where they meet in a corner
  const inward = (a, b) => { const l = away(a, b); return [(-(b[1] - a[1]) / l) * sense, ((b[0] - a[0]) / l) * sense]; };
  const end = (s, k, step) => {
    const p = at(s); let m = k;
    while (away(ring[(m + n) % n], p) < 0.03) m += step;
    const [a, b] = [inward(...(step < 0 ? [p, path[1]] : [path.at(-2), p])), inward(...(step < 0 ? [ring[(m + n) % n], p] : [p, ring[m % n]]))], c = 1 + a[0] * b[0] + a[1] * b[1];
    return { s, p, q: p, e: p, b: p, seal: p, slot: 0, w: p[2] - DEEP, high: [(a[0] + b[0]) / c, (a[1] + b[1]) / c] };
  };
  // Beside the window the strip leans in with the glass, and further up it comes nearer to the paint, where the frame is flatter
  const deep = (r) => { const h = r.p[1] - belt(r.p[0]); return { ...r, above: h > 0.002, up: h > -0.03, w: mix(wall(r.q[0]), r.p[2] + LEAN * (r.p[1] - r.e[1]) - DEEP + 0.014 * soft(0.055, 0.135, h), soft(0, 0.06, h)) }; };
  return Object.assign([end(0, first - 1, -1), ...all.map((r) => deep(deeper({ ...r, p: at(r.s) }, i))), end(far.at(-1), first + path.length - 2, 1)], { pieces: new Set(own.slice(1).map((_, k) => (first + n - 1 + k) % n)) });
}
// The edge of a board, all around: along that line, and straight on just below the belt
export const boardOf = (places) => places.filter((r) => !r.high && !r.above).map((r) => r.b);

// Rings that are not needed are left out, but not those on both sides of the latch.
export function spared(rings, places, off = 0.0004, most = 0.06) {
  const cuts = [0, ...places.flatMap((r, k) => (r.slot ? [k] : [])), rings.length - 1];
  return cuts.slice(1).flatMap((k, i) => { const part = rings.slice(cuts[i], k + 1), kept = part.length > 2 ? thin(part, off, most) : part; return i ? kept.slice(1) : kept; });
}
const shaded = (r, i) => APART;

// ---------- the door ----------

const LATCH = [0.0595, 0.0655], REACH = [0.0105, 0.0055], STEP = 0.0065; // the slot of the latch: how deep from the inner side, and how far from the flat strip. And how much lower the sheet lies beside that strip where there is room for the latch

// The bead at a place p of the edge, way: which way is in
export const beadAt = (p, way) => BEAD.map(([far, deep]) => [p[0] + way[0] * far, p[1] + way[1] * far, p[2] - LEAN * way[1] * far - deep]);

// The sheet from the edge to under the board, each place as x, y, z: the hem of the outer skin, the flat rim, a soft bend, the wall, another bend, the sheet around the latch, and the strip on which the seal lies.
const TONE = [0.42, 0.3, 0.2, 0.12, 0.62, 0.16, 0.24, 0.26, 0.2, 0.14, 0.08, 0.06, 0.06, 0.1, 0.05, 0.05, 0.3], GAP = [0.42, 0.3, 0.24, 0.3, 0.7, 0.45, 0.6, 0.66, 0.66, 0.5];
const TO_BEAD = [0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 5, 6]; // which place of the bead each of them becomes, where that begins
function section({ p, q, e, b, w, up, high }, i) {
  if (high) { const bead = beadAt(p, high); return TONE.map((_, k) => (k ? [...bead[TO_BEAD[k]]] : p)); }
  const [x, y, z] = p, L = away(p, q), M = away(q, e), W = away(e, b), D = z - w, hem = Math.min(0.0105, L * 0.5), sunk = (t) => z - 0.0042 - Math.min(0.13 * t, 0.22 * D), bend = Math.min(0.009, (L - hem) * 0.45), foot = L - Math.min(0.008, (L - hem) * 0.3), top = Math.min(0.0065, M * 0.9), F = w + 0.0006, low = F + STEP * soft(0.01, 0.02, M);
  const on = (t, h) => [...to2(p, q, t), h], over = (t) => to2(q, e, t), near = Math.max(top, M - 0.0034);
  return [
    p, on(0.0007, z - 0.0012), on(0.0024, z - 0.002), on(hem - 0.0006, z - 0.0021), on(hem + 0.0004, z - 0.0042), on(foot - bend, sunk(foot - bend)), on(foot - bend * 0.3, sunk(foot) - bend * 0.3), on(foot, sunk(foot) - bend),
    on(mix(foot, L, 0.6), Math.min(F + LATCH[i], sunk(foot) - bend * 1.6)), [...q, low + top], [...over(top * 0.3), low + top * 0.3], [...over(top), low], [...over(mix(top, near, soft(0.012, 0.022, M) * ((M - REACH[i] - top) / Math.max(1e-6, near - top)))), low], [...over(near), mix(low, F, 0.05)], [...e, mix(low, F, 0.8)],
    ...(up ? [[...b, F], [...b, z - LEAN * (b[1] - y) - 0.005]] : [[...to2(e, b, Math.min(0.0028, W * 0.3)), F], [...to2(e, b, W + 0.006), F]]), // under the board, or beside the window up through its dark lining: between them one would see the back of the paint
  ];
}

// Where a sheet is at a place x, y: what is pressed into it or screwed on it follows its bends. rings: those of the sheet, tones: the light on each of their places, from, till: which strips to look at
export const onto = (rings, tones, from, till) => (x, y) => {
  for (let r = 1; r < rings.length; r++) for (let k = from; k < till; k++) for (const [m, three] of [[rings[r - 1][k], rings[r - 1][k + 1], rings[r][k + 1]], [rings[r - 1][k], rings[r][k + 1], rings[r][k]]].entries()) {
    const [a, b, c] = three, l = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]), u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / l, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / l;
    if (Math.abs(l) > 1e-10 && u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return Object.assign([x, y, u * a[2] + v * b[2] + (1 - u - v) * c[2]], { tone: [k, m ? k + 1 : k + 1, m ? k : k + 1].reduce((sum, at, n) => sum + tones[at] * [u, v, 1 - u - v][n], 0) });
  }
  return null;
};

// All sheets, one behind the other, and how far each of them has the light of the wide ones. From the narrow frame of a window it goes over into them softly, on a way that begins and ends flat: so one sees one band from the roof down to the sill.
function sheets(places, i) {
  const rows = places.map((r) => ({ ring: section(r, i), slot: r.slot, by: r.by ?? 0, share: r.high ? 0 : 1 }));
  const between = (a, b, n) => Array.from({ length: n }, (_, k) => { const t = (k + 1) / (n + 1), s = soft(0, 1, t), p = mix3(a.ring[0], b.ring[0], t); return { ring: a.ring.map((v, k) => (k ? add(p, mix3(sub(v, a.ring[0]), sub(b.ring[k], b.ring[0]), s)) : p)), slot: 0, by: b.by * s, share: s }; });
  return [rows[0], ...between(rows[0], rows[1], i ? 4 : 7), ...rows.slice(1, -1), ...between(rows.at(-1), rows.at(-2), 2).reverse(), rows.at(-1)]; // on the side of the hinges nobody sees it from near
}

// Where the wall of a door is on the side of its hinges, at a height and so far out
const sideOf = (places, i) => {
  const rows = places.filter((r) => !r.high && (i ? r.p[0] > -0.24 : r.p[0] > 0.7) && r.p[1] > 0.37).map((r) => { const ring = section(r, i); return [ring[7], ring[9]]; }).sort((a, b) => a[0][1] - b[0][1]);
  return (y, z) => {
    const k = Math.min(rows.length - 1, Math.max(1, rows.findIndex(([a]) => a[1] >= y))), [x, x1] = [rows[k - 1], rows[k]].map(([a, b]) => mix(b[0], a[0], (z - b[2]) / (a[2] - b[2]))), [from, to] = [rows[k - 1][0][1], rows[k][0][1]];
    return [mix(x, x1, (y - from) / (to - from)), y, z];
  };
};

// The strap that stops an open door goes into that wall through a slit. The answer: its two ends while the door is shut. In the front door it is as much closer to the middle of the car as the hinges are
export const slitOf = (places, i) => { const side = sideOf(places, i); return [-0.02, 0.02].map((d) => side(i ? 0.604 : 0.599, 0.713 + d + AXES[i].z - AXES[1].z)); };

// The answer: which pieces of the ring it has taken the place of
export function rim({ out, bone, i, ring, belt, wall }) {
  const places = placesOf(ring, i, belt, wall);
  const twin = new Twin(out, bone, bone + 1), door = DOORS[i], all = sheets(places, i), of = new Map(all.map((r) => [r.ring, r])), kept = spared(all.map((r) => r.ring), all), { dim } = out;
  // The wall on the side of the hinges lies in the narrow gap beside the pillar, where it is darker
  const at = new Map(kept.flatMap((ring) => ring.map((p, k) => { const { by, share } = of.get(ring); return [p, mix(k ? 0.2 : TONE[0], mix(TONE[k], GAP[k] ?? TONE[k], by), share)]; })));
  out.dim = (p) => at.get(p) ?? 0.12;
  const [first, last] = [1, 2].map((s) => kept.findIndex((ring) => of.get(ring).slot === s));
  // Where it begins it looks where the frame of the window looks, which ends there
  const joint = (r, k) => {
    if (!k || (r && r < kept.length - 1)) return null;
    const ring = kept[r], along = sub(kept[Math.min(r + 1, kept.length - 1)][0], kept[Math.max(r - 1, 0)][0]), way = (from, to) => cross(sub(ring[TO_BEAD.indexOf(to, 1)], ring[TO_BEAD.indexOf(from, 1)]), along);
    const j = TO_BEAD[k], s = way(2, 4)[2] > 0 ? -1 : 1; // its crest looks into the car
    return unit(way(Math.max(0, j - 1), Math.min(6, j + 1)).map((v) => v * s));
  };
  loft(twin, SHEET, kept, { closed: false, out: LEFT, across: shaded, seen: joint, of: (r, k) => (r >= first && r < last && k >= 8 && k < 12 ? null : SHEET) }); // the hole of the latch
  latch(twin, kept[first], kept[last], out, i);
  const on = onto(kept, TONE, 2, 9);
  // Its foot looks where the sheet looks there, and has the same light: so one sees no edge
  const level = (x, y) => { const d = 0.004, [a, b, c, e] = [on(x + d, y), on(x - d, y), on(x, y + d), on(x, y - d)]; return a && b && c && e ? unit([(a[2] - b[2]) / (2 * d), (c[2] - e[2]) / (2 * d), -1]) : null; };
  const pressed = (x, y, outline, form) => {
    const o = on(x, y), tones = new Map(), at = (u, v, h) => { const p = on(x + u, y + v), q = [x + u, y + v, (p ?? o)[2] - h]; tones.set(q, (p ?? o).tone); return q; };
    const rings = [...form.map(([d, h]) => shrink(outline, d).map(([u, v]) => at(u, v, h))), outline.map(() => at(0, 0, form.at(-1)[1]))];
    out.dim = (p) => tones.get(p) ?? 0.14;
    loft(twin, SHEET, rings, { out: LEFT, across: shaded, seen: (r, k) => (r < 2 ? level(rings[r][k][0], rings[r][k][1]) : r > rings.length - 3 ? level(x, y) : null) });
  };
  const bump = (x, y, r, high, hole = 0) => {
    pressed(x, y, dots(0, 0, r, 22), [[-0.0008, -0.0005], [r * 0.05, high * 0.02], [r * 0.16, high * 0.22], [r * 0.28, high * 0.6], [r * 0.4, high * 0.88], [r * 0.54, high * 0.99], [r * 0.72, high]]);
    if (hole) flat(twin, BLACK, plane(add(on(x, y), LEFT, high + 0.0003), [-1, 0, 0], UP), 0, dots(0, 0, hole, 12));
  };
  const stop = (x, y, r, foot, high) => { const o = add(on(x, y), LEFT, foot); out.dim = () => 0.3; turned(twin, SOOT, o, LEFT, [[-0.001, r * 1.18], [0.002, r * 1.16], [0.0034, r], [high - 0.0018, r * 0.94], [high, r * 0.78], [high - 0.0006, r * 0.5], [high - 0.0022, r * 0.42], [high - 0.0022, 0]], 18, 0); };
  out.dim = () => 0.12;
  if (!i) {
    bump(-0.0394, 0.339, 0.0205, 0.0042); bump(-0.078, 0.353, 0.0225, 0.0062, 0.0032);
    pressed(-0.119, 0.357, arcs([[-0.0205, -0.035, 0.009], [0.0205, -0.035, 0.009], [0.0185, 0.0355, 0.016], [-0.0185, 0.0355, 0.014]], 4), [[-0.0008, -0.0005], [0.0006, 0.0002], [0.0022, 0.0028], [0.004, 0.0064], [0.0058, 0.0086], [0.0082, 0.0094]]);
    flat(twin, BLACK, plane(add(on(-0.1195, 0.327), LEFT, 0.0068), [-1, 0, 0], [0, 1, -0.55]), 0, panel(-0.0068, 0.0068, -0.0024, 0.0024, 0.0023, { n: 3 }));
    stop(-0.0394, 0.339, 0.0088, 0.0034, 0.0165);
  } else {
    bump(-1.012, 0.7, 0.03, 0.005); stop(-1.012, 0.7, 0.0125, 0.0045, 0.0095);
    stop(-0.6905, 0.342, 0.0095, 0, 0.012);
  }
  // The rubber on the wall: of the rear door all along it, outside the way of the hook, of the front one only below
  const [from, till] = door.rubber, soft2 = places.filter(({ p, high, above }) => !high && !above && p[0] >= from && p[0] <= till && (i ? true : p[1] < 0.31)), r = i ? 0.0082 : 0.0052;
  out.dim = () => 0.35;
  const around = ({ p, q }, n) => { const g = r * Math.min(1, 0.35 + 0.35 * n), o = to2(q, p, r * 0.62), u = unit([o[0] - q[0], o[1] - q[1], 0]), z = Math.min(wall(q[0]) + (i ? LATCH[i] + r * 1.25 + 0.001 : 0.009), p[2] - r * 1.25 - 0.012); return Array.from({ length: 9 }, (_, k) => { const t = (k / 9) * TURN; return add(add([...o, z], u, Math.cos(t) * g), RIGHT, Math.sin(t) * g * 1.25); }); };
  const tubes = thin(soft2.map(around), 0.0005, 0.07), mid = (list) => list.map(() => list.reduce((s, p) => add(s, p, 1 / list.length), [0, 0, 0]));
  loft(twin, SEAL, [mid(tubes[0]), ...tubes, mid(tubes.at(-1))]);
  // The halves of the hinges that go with it, the end of the cable, and the slit for the strap
  const side = sideOf(places, i), [a, b] = slitOf(places, i), slit = plane(add(mix3(a, b, 0.5), RIGHT, 0), sub(a, b), UP);
  for (const k of [0, 1]) doorHinge(twin, i, k, side, out);
  cableEnd(twin, i, side, out);
  out.dim = () => 0.5;
  flat(twin, BLACK, slit, 0.0006, panel(-0.02, 0.02, -0.0095, 0.0095, 0.006, { n: 3 }));
  out.dim = dim;
  return places.pieces;
}
