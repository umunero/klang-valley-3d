// What one sees at the edges of the open doors of the first Proton Saga: the pressed sheet of the door around its board, with the latch, the rubber stops and the hinges, and on the body the wide painted frame with the seal, the striker and the pillar.
// It follows photos of a restored one from 1990, in which all lines were measured, see docs/handover/saga.md. Without photos: what the pillar in front looks like behind the hinges of the front door.
// Only sagaparts.js and sagadoors.js load this. Places are those of the car: x forward, y up, z to the right. All is drawn for the right side, and mirrored for the left one.

import { K, add, cross, dot, mix, mix3, soft, sub, unit } from './carshapes.js';
import { hardOf, hideOf } from './cabinpaint.js';
import { SHEET } from './sagaboot.js';
import { AHEAD, LEFT, RIGHT, Twin, UP, arcs, dots, flat, loft, panel, pebble, plane, shrink, spline, strap, thin, turned } from './shaping.js';

export const SEAL = hideOf(0x0c0d0e), SOOT = hardOf(0x131415), BLACK = hardOf(0x08090a);
const cast = (hex) => ({ hex, kind: K.cast }), DARK = cast(0x232527);
export const GOLD = cast(0xa8925a), STEEL = cast(0x7f8285);
// The sheet metal here is dark while its door is shut, and has its own shade when it is open: this second number tells the shader so, see EDGES in movingcar.js
export const APART = -9;

// Along the edge of each door, from its belt behind down, forward, and up again in front, four places x, y in each row: on that edge; where the wall of the door ends on its inner side; the edge of the flat strip there on which the seal lies; and the edge of the board.
// slot: the two rows between which the latch lies
const DOORS = [
  {
    slot: [8, 9], rows: [
      [-0.1775, 0.872, -0.152, 0.874, -0.147, 0.874, -0.1335, 0.874], [-0.1724, 0.8193, -0.139, 0.819, -0.134, 0.819, -0.12, 0.819], [-0.1685, 0.779, -0.129, 0.779, -0.1235, 0.779, -0.1085, 0.779], [-0.166, 0.753, -0.1215, 0.753, -0.1155, 0.753, -0.1035, 0.753], [-0.1638, 0.731, -0.1185, 0.731, -0.1115, 0.731, -0.1, 0.731], [-0.162, 0.71, -0.1245, 0.71, -0.1085, 0.71, -0.0965, 0.71], [-0.1595, 0.686, -0.1365, 0.688, -0.105, 0.688, -0.0925, 0.688], [-0.1575, 0.666, -0.139, 0.667, -0.101, 0.667, -0.0885, 0.667],
      [-0.156, 0.6295, -0.1365, 0.6295, -0.096, 0.6295, -0.0815, 0.6295], [-0.1555, 0.6095, -0.134, 0.6095, -0.0935, 0.6095, -0.0775, 0.6095], [-0.155, 0.587, -0.1265, 0.584, -0.0885, 0.584, -0.0695, 0.585], [-0.1562, 0.56, -0.1135, 0.558, -0.0845, 0.558, -0.0635, 0.559], [-0.1575, 0.5285, -0.0925, 0.535, -0.0795, 0.535, -0.0595, 0.533], [-0.159, 0.49, -0.0785, 0.495, -0.0715, 0.4945, -0.051, 0.4935], [-0.162, 0.444, -0.0675, 0.4525, -0.062, 0.4525, -0.0395, 0.4535], [-0.1665, 0.388, -0.0565, 0.412, -0.053, 0.4125, -0.0298, 0.415],
      [-0.173, 0.306, -0.039, 0.373, -0.035, 0.3755, -0.0118, 0.3815], [-0.095, 0.3058, -0.0095, 0.35, -0.008, 0.353, 0.0105, 0.359], [-0.02, 0.3055, 0.028, 0.3375, 0.029, 0.3395, 0.038, 0.349], [0.07, 0.3052, 0.09, 0.3325, 0.09, 0.3355, 0.092, 0.345], [0.25, 0.3047, 0.25, 0.3275, 0.25, 0.331, 0.25, 0.3395], [0.5, 0.304, 0.5, 0.324, 0.5, 0.328, 0.5, 0.337], [0.68, 0.3034, 0.68, 0.3235, 0.68, 0.3275, 0.68, 0.3375], [0.76, 0.3032, 0.746, 0.3255, 0.745, 0.329, 0.741, 0.34],
      [0.811, 0.303, 0.787, 0.3395, 0.7845, 0.342, 0.7745, 0.3495], [0.826, 0.343, 0.8075, 0.37, 0.8025, 0.3705, 0.7855, 0.376], [0.8367, 0.3933, 0.821, 0.405, 0.815, 0.405, 0.7895, 0.407], [0.8473, 0.4437, 0.834, 0.446, 0.8275, 0.446, 0.7905, 0.447], [0.858, 0.494, 0.8445, 0.494, 0.838, 0.494, 0.791, 0.494], [0.865, 0.56, 0.8515, 0.56, 0.845, 0.56, 0.792, 0.56], [0.862, 0.6135, 0.849, 0.6135, 0.8425, 0.6135, 0.793, 0.6135], [0.859, 0.667, 0.846, 0.667, 0.8395, 0.667, 0.793, 0.667],
      [0.853, 0.7217, 0.8405, 0.7217, 0.834, 0.7217, 0.7925, 0.7217], [0.847, 0.7763, 0.8345, 0.7763, 0.828, 0.7763, 0.7925, 0.7763], [0.841, 0.831, 0.829, 0.831, 0.8225, 0.831, 0.7925, 0.831], [0.8272, 0.872, 0.816, 0.872, 0.8095, 0.872, 0.7925, 0.872],
    ],
    rubber: [0.02, 0.77], hinges: [0.752, 0.448], strap: 0.62,
  },
  {
    slot: [9, 10], rows: [
      [-1.0836, 1.048, -1.0767, 1.0449, -1.071, 1.0423, -1.0578, 1.0363], [-1.111, 1.0225, -1.0914, 1.0202, -1.083, 1.0192, -1.0686, 1.0174], [-1.1385, 0.997, -1.0925, 0.9982, -1.084, 0.9984, -1.0695, 0.9987], [-1.1548, 0.976, -1.0884, 0.9772, -1.0799, 0.9774, -1.0654, 0.9777], [-1.1613, 0.9615, -1.083, 0.9628, -1.0745, 0.9629, -1.06, 0.9631], [-1.161, 0.947, -1.0762, 0.947, -1.0677, 0.947, -1.0532, 0.947],
      [-1.1536, 0.9195, -1.069, 0.9195, -1.06, 0.9195, -1.0455, 0.9195], [-1.1465, 0.898, -1.06, 0.896, -1.0505, 0.896, -1.0365, 0.897], [-1.1318, 0.8395, -1.047, 0.848, -1.0245, 0.848, -1.0165, 0.848], [-1.1255, 0.8238, -1.0445, 0.8295, -1.0168, 0.8295, -1.008, 0.8285], [-1.1167, 0.8012, -1.0385, 0.81, -1.0078, 0.81, -0.995, 0.809], [-1.1017, 0.7629, -1.027, 0.7875, -0.997, 0.788, -0.981, 0.789], [-1.0859, 0.7246, -1.008, 0.771, -0.985, 0.769, -0.966, 0.772], [-1.0692, 0.6862, -0.984, 0.759, -0.97, 0.7535, -0.944, 0.758],
      [-1.0462, 0.633, -0.956, 0.7465, -0.948, 0.7385, -0.918, 0.7465], [-1.03, 0.6239, -0.934, 0.735, -0.928, 0.728, -0.902, 0.7395], [-0.9903, 0.6218, -0.911, 0.7235, -0.906, 0.7165, -0.884, 0.73], [-0.9517, 0.6208, -0.888, 0.7105, -0.884, 0.7035, -0.863, 0.716], [-0.913, 0.6198, -0.865, 0.696, -0.861, 0.69, -0.841, 0.7015], [-0.8742, 0.6099, -0.843, 0.68, -0.838, 0.674, -0.8195, 0.685], [-0.8354, 0.5873, -0.8215, 0.6605, -0.816, 0.656, -0.8, 0.666], [-0.8159, 0.5682, -0.807, 0.6455, -0.8015, 0.642, -0.787, 0.65],
      [-0.7964, 0.5452, -0.791, 0.627, -0.7855, 0.6235, -0.772, 0.629], [-0.7768, 0.5125, -0.7735, 0.604, -0.7685, 0.6015, -0.753, 0.606], [-0.7572, 0.4662, -0.7555, 0.573, -0.7505, 0.571, -0.7315, 0.575], [-0.7396, 0.4175, -0.738, 0.5365, -0.733, 0.535, -0.7115, 0.5385], [-0.7287, 0.3768, -0.7245, 0.5035, -0.7195, 0.5025, -0.6965, 0.506], [-0.7179, 0.336, -0.712, 0.467, -0.707, 0.4665, -0.683, 0.47], [-0.703, 0.309, -0.695, 0.4235, -0.6905, 0.4245, -0.668, 0.4255], [-0.66, 0.3089, -0.669, 0.3905, -0.6665, 0.3935, -0.647, 0.399],
      [-0.61, 0.3087, -0.632, 0.37, -0.6305, 0.3735, -0.614, 0.3825], [-0.55, 0.3084, -0.575, 0.3565, -0.575, 0.3605, -0.57, 0.371], [-0.45, 0.3078, -0.46, 0.349, -0.46, 0.353, -0.46, 0.3635], [-0.32, 0.307, -0.33, 0.347, -0.33, 0.351, -0.33, 0.3605], [-0.23, 0.3064, -0.248, 0.3505, -0.249, 0.3545, -0.253, 0.364], [-0.173, 0.306, -0.212, 0.363, -0.2145, 0.3665, -0.225, 0.379], [-0.1687, 0.3607, -0.1935, 0.3905, -0.199, 0.392, -0.2165, 0.3985], [-0.1643, 0.4153, -0.184, 0.428, -0.19, 0.4285, -0.215, 0.431],
      [-0.16, 0.47, -0.1775, 0.474, -0.184, 0.474, -0.214, 0.475], [-0.1575, 0.5285, -0.1735, 0.5285, -0.18, 0.5285, -0.213, 0.5285], [-0.155, 0.587, -0.1705, 0.587, -0.177, 0.587, -0.212, 0.587], [-0.156, 0.624, -0.1715, 0.624, -0.178, 0.624, -0.2115, 0.624], [-0.1621, 0.7137, -0.1775, 0.7137, -0.184, 0.7137, -0.2115, 0.7137], [-0.1724, 0.8193, -0.188, 0.8193, -0.1945, 0.8193, -0.212, 0.8193], [-0.1775, 0.872, -0.195, 0.872, -0.2015, 0.872, -0.2135, 0.872],
    ],
    rubber: [-9, -0.3], hinges: [0.757, 0.452], strap: 0.62,
  },
];

export const DEEP = 0.045, LEAN = 0.54; // how deep below the paint the strip for the seal lies beside the windows, and how much further out the side of the car is for each metre further down
export const BEAD = [[0.0012, 0.0072], [0.0012, 0.017], [0.004, 0.0245], [0.0095, 0.0275], [0.015, 0.025], [0.0185, 0.0175], [0.019, 0.0072]]; // the frame of a window of a door from inside, seen along it: so far in from the edge, so deep behind the paint
export const away = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), to2 = (a, b, far) => { const l = away(a, b) || 1; return [a[0] + ((b[0] - a[0]) * far) / l, a[1] + ((b[1] - a[1]) * far) / l]; };
export const between = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

// Which places of an edge those rows are for: all below the belt, and on the rear door also the wide corner behind its window
export const taken = (i, p, belt) => p[1] <= belt(p[0]) + 0.002 || (i === 1 && p[0] < -1.07 && p[1] < 1.055);
// Those rows as many places close to each other, each of them exactly on the edge of the door: p. q, e, b: the other three places of a row, s: how far along the edge, w: how far from the middle of the car the flat strip is there.
// above: beside the window. The first and the last one lie on the narrow frame of the window, where there is neither inner side nor board. high: which way is in there.
export function placesOf(ring, i, belt, wall) {
  const { rows, slot } = DOORS[i], n = ring.length, low = (k) => taken(i, ring[(k + n) % n], belt), first = ring.findIndex((_, k) => low(k) && !low(k - 1)), path = [ring[(first + n - 1) % n]];
  for (let k = first; low(k); k++) path.push(ring[k % n]);
  path.push(ring[(first + path.length - 1) % n]);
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
    return { s, p, q: p, e: p, b: p, slot: 0, w: p[2] - DEEP, high: [(a[0] + b[0]) / c, (a[1] + b[1]) / c] };
  };
  // Beside the window the strip leans in with the glass
  const deep = (r) => { const h = r.p[1] - belt(r.p[0]); return { ...r, above: h > 0.002, w: mix(wall(r.q[0]), r.p[2] + LEAN * (r.p[1] - r.e[1]) - DEEP, soft(0, 0.06, h)) }; };
  return Object.assign([end(0, first - 1, -1), ...all.map((r) => deep({ ...r, p: at(r.s) })), end(far.at(-1), first + path.length - 2, 1)], { pieces: new Set(path.slice(1).map((_, k) => (first + n - 1 + k) % n)) });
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

export const AXES = [{ x: 0.865, z: 0.7237 }, { x: -0.155, z: 0.7368 }]; // where the doors turn, see joints.doors in carparts.js
const LATCH = 0.036, REACH = 0.0105, STEP = 0.0065; // the slot of the latch: how deep from the inner side, and how far from the flat strip. And how much lower the sheet lies beside that strip where there is room for the latch

// The bead at a place p of the edge, way: which way is in
export const beadAt = (p, way) => BEAD.map(([far, deep]) => [p[0] + way[0] * far, p[1] + way[1] * far, p[2] - LEAN * way[1] * far - deep]);

// The sheet from the edge to under the board, each place as x, y, z: the hem of the outer skin, the flat rim, a soft bend, the wall, another bend, the sheet around the latch, and the strip on which the seal lies.
const TONE = [0.42, 0.3, 0.2, 0.12, 0.62, 0.16, 0.24, 0.26, 0.2, 0.14, 0.08, 0.06, 0.06, 0.1, 0.05, 0.05, 0.3];
function section({ p, q, e, b, w, above, high }) {
  if (high) { const bead = beadAt(p, high); return TONE.map((_, k) => (k ? [...bead[Math.min(6, ((k - 1) * 7) >> 4)]] : p)); }
  const [x, y, z] = p, L = away(p, q), M = away(q, e), W = away(e, b), D = z - w, hem = Math.min(0.0105, L * 0.5), sunk = (t) => z - 0.0042 - Math.min(0.13 * t, 0.22 * D), bend = Math.min(0.009, (L - hem) * 0.45), foot = L - Math.min(0.008, (L - hem) * 0.3), top = Math.min(0.0065, M * 0.9), F = w + 0.0006, low = F + STEP * soft(0.01, 0.02, M);
  const on = (t, h) => [...to2(p, q, t), h], over = (t) => to2(q, e, t), near = Math.max(top, M - 0.0034);
  return [
    p, on(0.0007, z - 0.0012), on(0.0024, z - 0.002), on(hem - 0.0006, z - 0.0021), on(hem + 0.0004, z - 0.0042), on(foot - bend, sunk(foot - bend)), on(foot - bend * 0.3, sunk(foot) - bend * 0.3), on(foot, sunk(foot) - bend),
    on(mix(foot, L, 0.6), F + LATCH), [...q, low + top], [...over(top * 0.3), low + top * 0.3], [...over(top), low], [...over(mix(top, near, soft(0.012, 0.022, M) * ((M - REACH - top) / Math.max(1e-6, near - top)))), low], [...over(near), mix(low, F, 0.05)], [...e, mix(low, F, 0.8)],
    ...(above ? [[...b, F], [...b, F + 0.024]] : [[...to2(e, b, Math.min(0.0028, W * 0.3)), F], [...to2(e, b, W + 0.006), F]]), // under the board, or to the frame of the window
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

// The answer: which pieces of the ring it has taken the place of
export function rim({ out, bone, i, ring, belt, wall, axis = AXES[i] }) {
  const places = placesOf(ring, i, belt, wall);
  const twin = new Twin(out, bone, bone + 1), door = DOORS[i], rings = places.map((r) => section(r)), mark = new Map(rings.map((ring, k) => [ring, places[k].slot])), kept = spared(rings, places), { dim } = out;
  const at = new Map(kept.flatMap((ring, r) => ring.map((p, k) => [p, k && (r === 0 || r === kept.length - 1) ? 0.2 : TONE[k]])));
  out.dim = (p) => at.get(p) ?? 0.12;
  const [first, last] = [1, 2].map((s) => kept.findIndex((ring) => mark.get(ring) === s));
  loft(twin, SHEET, kept, { closed: false, out: LEFT, across: shaded, of: (r, k) => (r >= first && r < last && k >= 8 && k < 12 ? null : SHEET) }); // the hole of the latch
  latch(twin, kept[first], kept[last], out);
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
  // The rubber along the inner side: of the rear door from its foot up to the latch, of the front one only below
  const [from, till] = door.rubber, soft2 = places.filter(({ p, high, above }) => !high && !above && p[0] >= from && p[0] <= till && (i ? true : p[1] < 0.31)), r = i ? 0.0082 : 0.0052;
  out.dim = () => 0.35;
  const around = ({ p, q }) => { const o = to2(q, p, r * 0.62), u = unit([o[0] - q[0], o[1] - q[1], 0]), z = wall(q[0]) + (i ? 0.0125 : 0.009); return Array.from({ length: 9 }, (_, k) => { const t = (k / 9) * Math.PI * 2; return add(add([...o, z], u, Math.cos(t) * r), RIGHT, Math.sin(t) * r * 1.25); }); };
  const tubes = thin(soft2.map(around), 0.0005, 0.07), mid = (list) => list.map(() => list.reduce((s, p) => add(s, p, 1 / list.length), [0, 0, 0]));
  loft(twin, SEAL, [mid(tubes[0]), ...tubes, mid(tubes.at(-1))]);
  leaves({ twin, out, places, wall, axis, i });
  out.dim = dim;
  return places.pieces;
}

// The slot in the edge: dark inside, a gold plate behind it, and the claw that closes around the striker. a, b: the rings above and below it
function latch(pen, a, b, out) {
  const back = (ring) => [ring[12][0], ring[12][1], ring[8][2]], [A, B] = [back(a), back(b)], way = unit(sub(a[8], A)), down = unit(sub(b[8], a[8]));
  out.dim = () => 0.62;
  pen.look(DARK, [a[8], b[8], B, A], LEFT);
  pen.look(DARK, [A, B, b[12], a[12]], way);
  for (const [ring, corner, to] of [[a, A, down], [b, B, down.map((v) => -v)]]) pen.look(SHEET, [ring[8], ring[9], ring[10], ring[11], ring[12], corner], to, [0.35, 0.12, 0.1, 0.1, 0.1, 0.5].map((v) => [v, APART]));
  const o = mix3(A, B, 0.5), high = away(a[12], b[12]) / 2, face = plane(add(o, LEFT, 0.012), way, down);
  out.dim = () => 0.18;
  pebble(pen, GOLD, face, panel(0.0005, 0.0165, -high + 0.0012, high - 0.0012, 0.002, { n: 2 }), [[0, -0.01], [0, 0], [0.001, 0.0012]]);
  pebble(pen, BLACK, face, arcs([[0.018, -high + 0.002, 0.002], [0.032, -high + 0.001, 0.003], [0.029, -0.001, 0.002], [0.022, 0.0005, 0.002], [0.0225, high - 0.002, 0.001], [0.018, high - 0.002, 0.001]], 2), [[0, -0.012], [0, 0.001], [0.0012, 0.0022]]);
  // Three screws hold it on the wall
  const wallOut = unit(cross(sub(a[8], b[8]), sub(a[9], a[8])));
  const out2 = dot(wallOut, way) > 0 ? wallOut : wallOut.map((v) => -v), spot = (t, h) => add(mix3(mix3(a[7], b[7], t), mix3(a[9], b[9], t), h), out2, 0.0003);
  for (const [t, h] of [[-0.55, 0.62], [1.5, 0.72], [1.62, 0.36]]) screw(pen, spot(t, h), out2, 0.0052, out);
}
// A screw with a cross in its head
export function screw(pen, o, way, r, out, mat = STEEL) {
  const { dim } = out;
  out.dim = () => 0.16;
  turned(pen, mat, o, way, [[-0.0006, r], [r * 0.16, r * 0.98], [r * 0.4, r * 0.74], [r * 0.5, r * 0.4], [r * 0.52, 0]], 14, 0);
  const up = Math.abs(way[1]) > 0.8 ? AHEAD : UP, face = plane(add(o, way, r * 0.53), cross(up, way), up);
  for (const [w, h] of [[0.52, 0.11], [0.11, 0.52]]) flat(pen, BLACK, face, 0.0001, [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [u * r, v * r]));
  out.dim = dim;
}

// ---------- the hinges ----------

// The half that goes with the door: an arm from the pin to the wall of the door, with a plate and two bolts on it. And the strap that holds the open door, between both.
function leaves({ twin, out, places, wall, axis, i }) {
  const door = DOORS[i], { x, z } = axis, front = (y) => places.reduce((best, r) => (!r.high && (i ? r.p[0] > -0.4 : r.p[0] > 0.6) && Math.abs(r.p[1] - y) < Math.abs(best.p[1] - y) && r.p[1] > 0.34 ? r : best), { p: [0, 9] });
  for (const y of door.hinges) {
    const { p, q } = front(y), s = Math.sign(p[0] - q[0]), wide = 0.024, at = q[0] + s * 0.003;
    out.dim = () => 0.2;
    turned(twin, SHEET, [x, y - 0.0155, z], UP, [[0, 0.0078], [0.031, 0.0078]], 14, true);
    // The arm bends from the pin to the wall
    const line = spline([[x - s * 0.004, y, z - 0.004], [mix(x, at, 0.45), y, z - 0.012], [at, y, z - 0.021], [at - s * 0.001, y, z - 0.044]], 3);
    loft(twin, SHEET, line.map((o, k) => { const w = unit(sub(line[Math.min(k + 1, line.length - 1)], line[Math.max(k - 1, 0)])), v = unit(cross(UP, w)), half = mix(0.0145, wide, soft(0.2, 0.9, k / (line.length - 1))); return [[-half, 0], [-half + 0.0035, 0.0032], [-half * 0.45, 0.0036], [-half * 0.3, 0.0066], [half * 0.3, 0.0066], [half * 0.45, 0.0036], [half - 0.0035, 0.0032], [half, 0]].map(([u, h]) => add(add(o, UP, u), v, h * s)); }), { closed: false, out: [s, 0, 0.5], across: shaded });
    for (const v of [-0.0165, 0.0165]) turned(twin, SHEET, [at + s * 0.0028, y + v, z - 0.034], [s, 0, 0], [[0, 0.0062], [0.0036, 0.0062]], 6);
  }
  const y = door.strap, { q } = front(y);
  out.dim = () => 0.4;
  strap(twin, SOOT, spline([[q[0] - 0.004, y, z - 0.026, 0], [mix(q[0], x, 0.5), y + 0.001, z - 0.022, 0], [x - 0.002, y + 0.002, z - 0.017, 0]], 3), 0.017, 0.0055, UP);
}
