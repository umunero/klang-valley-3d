// What one sees on the body of the first Proton Saga around its open doors, below the windows: the wide painted frame with both pillars, and the thick black seal that goes around each opening in one piece. What is screwed on it, hooks, hinges, straps and cables, is in sagahinges.js.
// It follows photos of a restored one from 1990, see docs/handover/saga.md. Two of them show the pillar between the doors from two sides, so its lines are measured. Without photos: the pillar in front behind the hinges of the front door. It is made like the other one.
// Only sagaparts.js loads this. Places are those of the car: x forward, y up, z to the right. All is drawn for the right side, and mirrored for the left one. The tables of the lines are in sagaedge.js.

import { add, dot, mix, mix3, soft, sub, unit } from './carshapes.js';
import { feltOf } from './cabinpaint.js';
import { SHEET } from './sagaboot.js';
import { APART, SOOT, away, between, onto, placesOf, slitOf, spared, taken, to2 } from './sagaedge.js';
import { AXES, HOOKS, cable, hook, pillarHinge, stopStrap } from './sagahinges.js';
import { channel, loopOf, met, seals, upright } from './sagarubber.js';
import { AHEAD, LEFT, RIGHT, Twin, UP, arcs, loft, pebble, plane, shrink, thin, turned } from './shaping.js';

const VELOUR = feltOf(0x7c787a);

// ---------- the felt over the wheel ----------

// The cord at the edge of the rear bench beside the door, from the top to the bottom: side and wide in models/saga-bench.py. The last two are under its cushion
const CORD = [
  [-1.0938, 1.0208, 0.58], [-1.0757, 1.0055, 0.6069], [-1.057, 0.9882, 0.627], [-1.0349, 0.9658, 0.64], [-1.0168, 0.94, 0.65], [-0.998, 0.904, 0.6561], [-0.9775, 0.8685, 0.659], [-0.9542, 0.8339, 0.6607], [-0.9278, 0.8002, 0.661], [-0.8993, 0.7672, 0.661], [-0.8714, 0.734, 0.6609],
  [-0.8412, 0.7015, 0.6609], [-0.8141, 0.6681, 0.6608], [-0.7895, 0.6338, 0.6607], [-0.7658, 0.5993, 0.6605], [-0.7395, 0.5656, 0.6603], [-0.7157, 0.5312, 0.6601], [-0.6987, 0.4946, 0.6594], [-0.6854, 0.4568, 0.6566], [-0.66, 0.425, 0.62], [-0.62, 0.4, 0.6],
];
const PILLAR = [[-1.073, 0.9866, 0.633], [-1.0655, 0.9632, 0.647], [-1.0565, 0.941, 0.6495]]; // above the brown cover it begins under the lining of the pillar: places on REAR in sagaroof.js
const down = (p) => p[0] * 0.6 - p[1] * 0.8; // how far down one is along the cord
const ACROSS = [[0, 0.55, 0.8], [0.03, 0.85, 0.78], [0.1, 1, 0.72], [0.24, 0.95, 0.6], [0.42, 0.72, 0.42], [0.62, 0.42, 0.2], [0.8, 0.16, 0.06], [0.94, 0.03, 0], [1, 0.1, 0.1]]; // from the cover to the cord: how much of the hollow, and how much of the light is missing there

// It runs from the cover in to the bench, wide above and ending in a point below: beside the cover it is hollow
function felt(twin, out, places, dim) {
  const light = new Map(), from = places.filter((r) => !r.above && r.p[0] < -0.6 && r.b[1] > 0.3).map(({ p, seal: s }) => { const l = away(p, s); return [s[0] + (s[0] - p[0]) / l * 0.0225, s[1] + (s[1] - p[1]) / l * 0.0225, s[2] - 0.0125]; }); // it begins inside the padded edge
  const rows = [...PILLAR, ...from].map((a) => {
    const at = down(a), k = Math.max(1, CORD.findIndex((c, n) => n && (down(c) >= at || n === CORD.length - 1))), t = Math.max(0, Math.min(1, (at - down(CORD[k - 1])) / (down(CORD[k]) - down(CORD[k - 1])))), b = mix3(CORD[k - 1], CORD[k], t), hollow = Math.min(0.013, 0.22 * away(a, b));
    return ACROSS.map(([u, deep, dark]) => { const [x, y, z] = mix3(a, b, u), o = [x, y, z - hollow * deep - 0.001]; light.set(o, dark); return o; });
  });
  out.dim = (o, way) => 1 - (1 - (typeof dim === 'function' ? dim(o, way) : dim ?? 0)) * (1 - (light.get(o) ?? 0));
  loft(twin, VELOUR, thin(rows, 0.0006, 0.09), { closed: false, out: [0.45, 0.3, 0.85] });
  out.dim = dim;
}

// ---------- the painted frame ----------

// It is made of rows of fourteen places, from the edge of the paint in to the seal. There are five kinds of rows, and where one goes over into another they are mixed. With each place goes how dark it is there.
const FAR = { x: AXES[0].x - AXES[1].x, y: -0.005, z: AXES[0].z - AXES[1].z }; // so far is the front pillar from the one between the doors
// The pillar between the doors, from the top to the bottom: how high, where its corner behind is, and how far out its face lies there
const FACE = [[0.88, -0.187, 0.708], [0.8, -0.187, 0.716], [0.77, -0.187, 0.7235], [0.71, -0.187, 0.7245], [0.68, -0.1885, 0.7345], [0.64, -0.1915, 0.7375], [0.6, -0.194, 0.7385], [0.56, -0.1958, 0.739], [0.52, -0.1967, 0.736], [0.49, -0.197, 0.7315], [0.3, -0.197, 0.7305]];
// Its edge in front, where the face goes over into the band that looks ahead: x, y, z
const RIDGE = [
  [-0.1685, 0.88, 0.708], [-0.157, 0.813, 0.709], [-0.15, 0.786, 0.711], [-0.145, 0.77, 0.713], [-0.1405, 0.754, 0.716], [-0.139, 0.738, 0.718], [-0.1395, 0.723, 0.72], [-0.1415, 0.711, 0.721], [-0.145, 0.701, 0.7225], [-0.1505, 0.6895, 0.724], [-0.1545, 0.6785, 0.7275],
  [-0.1555, 0.664, 0.732], [-0.1535, 0.648, 0.7345], [-0.1515, 0.622, 0.7375], [-0.151, 0.606, 0.738], [-0.1485, 0.59, 0.738], [-0.1445, 0.576, 0.7385], [-0.1395, 0.5615, 0.739], [-0.133, 0.548, 0.739], [-0.1215, 0.529, 0.7345], [-0.1165, 0.512, 0.727], [-0.11, 0.5, 0.7245],
  [-0.1005, 0.4906, 0.725], [-0.0945, 0.48, 0.7257], [-0.0905, 0.459, 0.7262], [-0.0775, 0.4374, 0.7262], [-0.0775, 0.41, 0.727], [-0.0775, 0.385, 0.7285], [-0.068, 0.372, 0.73], [-0.0637, 0.349, 0.726], [-0.056, 0.335, 0.725], [-0.04, 0.3, 0.722],
];
// The edge between the flat face behind the rear door and the sheet over the wheel, on which the other hook sits
const CREST = [[-1.122, 0.965, 0], [-1.1, 0.913, 0], [-1.0835, 0.86, 0], [-1.0705, 0.8235, 0], [-1.058, 0.797, 0], [-1.0475, 0.772, 0], [-1.0385, 0.7475, 0], [-1.0285, 0.7295, 0], [-1.01, 0.7205, 0], [-0.991, 0.716, 0], [-0.958, 0.703, 0], [-0.924, 0.682, 0], [-0.891, 0.658, 0], [-0.862, 0.628, 0], [-0.825, 0.596, 0], [-0.796, 0.564, 0], [-0.761, 0.519, 0], [-0.7235, 0.4235, 0], [-0.701, 0.34, 0], [-0.69, 0.3, 0]];
// Where that sheet ends inside, at the strip for the seal, behind the wheel. In front of it that is close to the wall of the door
const CREASE = [[-1.085, 0.947, 0], [-1.078, 0.9195, 0], [-1.0735, 0.896, 0], [-1.0655, 0.858, 0], [-1.058, 0.834, 0], [-1.0495, 0.814, 0], [-1.037, 0.7935, 0], [-1.0235, 0.774, 0], [-1.0145, 0.763, 0], [-1, 0.7525, 0], [-0.984, 0.7485, 0]];
const SHADES = {
  sill: [0.3, 0.2, 0.14, 0.1, 0.08, 0.08, 0.09, 0.12, 0.22, 0.4, 0.55, 0.75, 0.9, 0.9], corner: [0.4, 0.3, 0.26, 0.2, 0.17, 0.15, 0.13, 0.12, 0.12, 0.13, 0.15, 0.18, 0.4, 0.8], arch: [0.4, 0.34, 0.24, 0.3, 0.32, 0.2, 0.14, 0.2, 0.32, 0.28, 0.2, 0.26, 0.34, 0.44],
  ahead: [0.74, 0.62, 0.42, 0.12, 0.08, 0.3, 0.48, 0.52, 0.42, 0.2, 0.3, 0.38, 0.42, 0.5], behind: [0.5, 0.42, 0.28, 0.14, 0.2, 0.36, 0.44, 0.46, 0.46, 0.44, 0.42, 0.42, 0.44, 0.5], front: [0.4, 0.48, 0.8, 0.85, 0.55, 0.3, 0.2, 0.17, 0.17, 0.2, 0.22, 0.22, 0.24, 0.3], post: [0.4, 0.3, 0.26, 0.2, 0.17, 0.15, 0.14, 0.14, 0.15, 0.2, 0.22, 0.22, 0.24, 0.3],
};
const SHOULDER = [[0.3, 0.02], [0.5, 0.05], [0.68, 0.14], [0.8, 0.27], [0.92, 0.58], [1, 1]];
const SHELF = [[0, 0, 0], [0.07, 0, -0.002], [0.12, 0, -0.005], [0.17, 0, -0.011], [0.25, 0.3, 0], [0.34, 0.45, 0], [0.42, 0.6, 0], [0.49, 0.72, 0], [0.55, 1, 0.013], [0.58, 1, 0.0105], [0.61, 1, 0.008], [0.66, 1, 0.005], [0.74, 1, 0.002]]; // the sill: how much of the way up to the middle of the tube, how much of the way in, and so far before that
// Beside the windows the pillar is a flat strip with round edges, and beside it runs the tube: so far from its middle, so deep
const STRIP = [[0, 0.03], [0.006, 0.03], [0.013, 0.03], [0.02, 0.03], [0.026, 0.03], [0.031, 0.03], [0.0335, 0.03], [0.0352, 0.0302], [0.0365, 0.0315], [0.0367, 0.036], [0.0369, 0.0405], [0.0371, 0.043], [0.0372, 0.044]];
// A row of it. S: the place of the tube. full: how much of its side is seen, for higher up the tube stands on the strip
const stripe = (i, [x, y, z], S, full = 1) => { const wide = (Math.abs(S[0] - x) - 0.0106 * soft(0, 0.3, full)) / 0.0372; return STRIP.map(([a, d]) => [x + (i ? -a : a) * wide, y, z - 0.03 - (d - 0.03) * full]).concat([S]); };
const HIGH = [0.895, 0.92, 0.945, 0.97, 1, 1.03, 1.07, 1.12, 1.19, 1.25, 1.3, 1.331]; // so high are its rows beside the windows

// What a table from the top to the bottom says at a height
const read = (table, y, k) => { const n = Math.max(1, table.findIndex((r, m) => m && (r[0] <= y || m === table.length - 1))), [a, b] = [table[n - 1], table[n]]; return mix(a[k], b[k], Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])))); };
// Where the way from a to b meets a line of places: that place, or nothing
const crossing = (a, b, line) => {
  const u = [b[0] - a[0], b[1] - a[1]];
  for (let k = 1; k < line.length; k++) {
    const [p, q] = [line[k - 1], line[k]], d = [q[0] - p[0], q[1] - p[1]], turn = u[0] * d[1] - u[1] * d[0], [x, y] = [p[0] - a[0], p[1] - a[1]], t = (x * d[1] - y * d[0]) / turn, s = (x * u[1] - y * u[0]) / turn;
    if (t > 0 && t < 1 && s >= 0 && s <= 1) return mix3(p, q, s);
  }
  return null;
};
// n places of a round corner at r, on the way from a to b. d: how far before and behind it that begins
const corner = (a, r, b, d, n) => { const [p, q] = [a, b].map((o) => mix3(r, o, Math.min(0.46, d / Math.hypot(...sub(o, r))))); return Array.from({ length: n }, (_, k) => { const s = k / (n - 1); return mix3(mix3(p, r, s), mix3(r, q, s), s); }); };
// Around a hook some places of a row are moved along it until they lie in its plane
const level = (row, from, till, { o, look: [a, b], out }) => row.map((p, k) => {
  const [x, y] = [p[0] - o[0], p[1] - o[1]], g = k < from || k > till ? 0 : 1 - soft(0.034, 0.066, Math.abs(y * a - x * b)), go = (o[2] - p[2]) * out - (x * a + y * b);
  return g ? [p[0] + a * go * g, p[1] + b * go * g, p[2]] : p;
});

// One row at a place of the edge
function frameOf(place, i) {
  const { p, q, w, seal } = place, [x, y, z] = p, L = away(p, q), D = z - w, clear = Math.max(0.001, L - 0.002), S = [seal[0], seal[1], w + 0.002], on = (t, d) => [...to2(p, q, t), z - d], strip = (from, ...ts) => ts.map((t) => [...between(from, S, t), w + 0.002]);
  // The usual one: a step behind the edge, and a slope in to the tube. On the sill it is a flat shelf that rises a little and ends below the tube
  const sill = y > 0.312 ? 0 : i ? soft(-0.68, -0.56, x) * (1 - soft(-0.36, -0.25, x)) : soft(-0.09, 0.03, x) * (1 - soft(0.66, 0.78, x)), top = y < 0.312 ? Math.min(0.046, D * 0.5) : Math.min(0.03, D * 0.5), H = Math.max(0.004, Math.min(0.042, D - top - 0.02)), start = Math.min(clear * 0.4, 0.012);
  const edge = [[0, 0], [0.0007, 0.0028], [Math.min(0.003, clear * 0.2), top - Math.min(0.012, top * 0.4)], [Math.max(0.0035, start * 0.6), top - 0.002]], last = on(clear, D - 0.012);
  let row = [...[...edge, ...SHOULDER.map(([a, h]) => [a * clear, top + h * H])].map(([t, d]) => on(t, d)), ...[[0.25, D - 0.006], [0.5, D - 0.002], [0.75, D - 0.001]].map(([t, d]) => [...between(last, S, t), z - d]), S], tone = SHADES.corner;
  const blend = (other, shades, by) => { if (by) { row = row.map((o, k) => mix3(o, other[k], by)); tone = tone.map((v, k) => mix(v, shades[k], by)); } };
  const rise = away(p, S);
  blend(SHELF.map(([t, part, less]) => [...to2(p, S, t * rise), z - D * part + less]).concat([S]), SHADES.sill, sill);
  if (i && x < -0.68) {
    // Over the rear wheel: a flat face, its crest, and a broad sheet in to the seal
    const deep = Math.min(0.024, D * 0.4), at = crossing(p, q, CREST), t = Math.min(at ? away(p, at) : Infinity, clear * 0.6), R = on(t, deep), bent = crossing(p, q, CREASE), K = on(bent ? away(p, bent) : Math.max(clear * 0.8, L - 0.0085), D - 0.003), A = on(0.012, deep);
    const over = [...edge.slice(0, 2), [Math.min(0.0026, t * 0.2), deep * 0.55], [Math.min(0.0065, t * 0.4), deep - 0.0015]].map(([a, d]) => on(a, d)).concat(corner(t > 0.014 ? A : p, R, K, 0.009, 4), [mix3(R, K, 0.5)], corner(R, K, S, 0.009, 3), strip(K, 0.6), [S]);
    blend(level(over, 7, 9, HOOKS[1]), SHADES.arch, 1 - soft(-0.74, -0.68, x));
  } else if (i ? x > -0.24 : x < -0.1) {
    const back = read(FACE, y, 1), out = read(FACE, y, 2), M = [back + 0.002, y, out - 0.0015];
    if (i) { // the side of it that looks back
      const R = [back - 0.0003, y, out], K = [...to2(q, p, 0.006), w + 0.003];
      blend([[back + 0.012, y, out - 0.0015], ...corner([back + 0.02, y, out], R, K, 0.0055, 4), ...[0.3, 0.55, 0.78].map((t) => mix3(R, K, t)), ...corner(R, K, S, 0.004, 3), ...strip(K, 0.5, 0.8), S], SHADES.behind, soft(0.312, 0.36, y));
    } else { // its face, and the band with the hook
      const R = add(crossing(M, q, RIDGE) ?? [...between(M, q, 0.6), out - 0.002], RIGHT, 0.001), K = [...to2(q, M, 0.002), w + 0.003], hollow = [-0.002, 0, -0.0006];
      const over = [M, add(mix3(M, R, Math.min(0.5, 0.008 / away(M, R))), RIGHT, 0.0015), ...corner(M, R, K, 0.008, 4), add(mix3(R, K, 0.4), hollow), add(mix3(R, K, 0.64), hollow), ...corner(R, K, S, 0.008, 3), ...strip(K, 0.5, 0.8), S];
      blend(level(over, 5, 8, HOOKS[0]), SHADES.ahead, soft(0.312, 0.36, y));
    }
    blend(stripe(i, p, S), SHADES.post, soft(0.8, 0.868, y));
  } else if (!i && x > 0.6) {
    // The front pillar: from the edge of the wing in under that, and back along the face with the hinges to its corner
    const back = read(FACE, y - FAR.y, 1) + FAR.x, out = read(FACE, y - FAR.y, 2) + FAR.z, R = [back, y, out], K = [q[0] + 0.0025, y, w + 0.003];
    blend([p, [x - 0.0007, y, z - 0.0025], [x + 0.046, y, z - 0.0125], [0.915, y, out + 0.009], [0.904, y, out], ...corner([0.9, y, out], R, K, 0.0055, 4), mix3(R, K, 0.55), ...corner(R, K, S, 0.004, 3), S], SHADES.front, soft(0.35, 0.44, y) * (1 - soft(0.8, 0.868, y)));
  }
  return { row, tone };
}

// ---------- what is pressed into the front pillar ----------

// A dent with sloping sides, a round mark beside it, and below both a step across the sheet. They are drawn a hair above it and look the way their sides would, as the marks over the rear wheel do
const DENT = [[0.7715, 0.853, 0.004], [0.793, 0.81, 0.008], [0.798, 0.764, 0.009], [0.7835, 0.7315, 0.005], [0.7735, 0.765, 0.008], [0.7705, 0.81, 0.008]];
function pressed(twin, out, at) {
  const { dim } = out, way = ([x, y]) => { const d = 0.008, [a, b, c, e] = [at(x + d, y), at(x - d, y), at(x, y + d), at(x, y - d)]; return a && b && c && e ? unit([-(a[2] - b[2]) / (2 * d), -(c[2] - e[2]) / (2 * d), 1]) : RIGHT; }, on = ([x, y], far = 0.0005) => { const o = at(x, y); return o && [x, y, o[2] + far]; };
  const all = arcs(DENT, 3), n = all.length, rings = [-0.0012, 0.0004, 0.0026, 0.005, 0.0068].map((d) => shrink(all, d));
  // Which way the sheet looks there, and how much its side leans in
  const ways = rings.map((ring, r) => ring.map((p, k) => { const [a, b] = [ring[(k + n - 1) % n], ring[(k + 1) % n]], l = away(a, b) || 1, m = way(p), lean = [0, 0.45, 1.25, 0.8, 0][r]; let q = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if ((0.782 - p[0]) * q[0] + (0.785 - p[1]) * q[1] < 0) q = [-q[0], -q[1]]; return unit([m[0] + q[0] * lean, m[1] + q[1] * lean, m[2]]); }));
  const spots = rings.map((ring) => ring.map((p) => on(p)));
  if (spots.flat().some((p) => !p)) return;
  const shade = [0.2, 0.2, 0.34, 0.5, 0.56], piece = (list) => twin.face(SHEET, list.map(([r, k]) => spots[r][k]), list.map(([r, k]) => ways[r][k]), list.map(([r]) => [shade[r], APART]));
  for (let r = 1; r < rings.length; r++) for (let k = 0; k < n; k++) piece([[r - 1, k], [r - 1, (k + 1) % n], [r, (k + 1) % n], [r, k]]);
  piece(all.map((_, k) => [rings.length - 1, k]));
  out.dim = () => 0.2;
  const mark = [0.7995, 0.8175], o = on(mark, 0);
  if (o) turned(twin, SHEET, o, way(mark), [[-0.0002, 0.0062], [0.0009, 0.0054], [0.0011, 0.0046], [0.0002, 0.0036], [0.0002, 0]], 14, 0);
  // The step: its edge catches the light, below it lies its shadow
  const line = [0.7755, 0.785, 0.795, 0.805, 0.813].map((x) => [x, 0.7135]), across = [[0.0022, 0, 0.2], [0.0008, 0.55, 0.12], [-0.0002, -0.5, 0.6], [-0.0014, -0.7, 0.92], [-0.0028, 0, 0.25]];
  for (let k = 1; k < line.length; k++) for (let r = 1; r < across.length; r++) {
    const list = [[r - 1, k - 1], [r - 1, k], [r, k], [r, k - 1]], pts = list.map(([a, b]) => on([line[b][0], line[b][1] + across[a][0]]));
    if (pts.every(Boolean)) twin.face(SHEET, pts, list.map(([a, b]) => { const m = way(line[b]); return unit([m[0], m[1] + across[a][1], m[2]]); }), list.map(([a]) => [across[a][2], APART]));
  }
  out.dim = dim;
}

// ---------- all of it ----------

// rings: the edges of both doors. belt, wall: how high the windows begin, and how far from the middle the inner side is. post: the middle of the pillar between the doors on the skin of the car, from the top to the bottom.
// Gives back where the tubes run beside that pillar
export function frames({ out, BONE, WIDE, rings, belt, wall, post }) {
  const { dim } = out, tubes = [], mid = (y) => { let k = 1; while (k < post.length - 1 && post[k][1] > y) k++; const [a, b] = [post[k - 1], post[k]]; return mix3(a, b, (a[1] - y) / (a[1] - b[1])); };
  rings.forEach((ring, i) => {
    // Where the tube runs is measured on its own, see sagarubber.js. There each row ends, and its wall beside it
    const twin = new Twin(out, BONE.body), line = loopOf(i, ring, belt, wall), places = placesOf(ring, i, belt, wall).filter((r) => !r.high).map((r) => { const s = met(line, r.p, r.seal), room = away(r.p, s) - 0.0096; return { ...r, seal: s, w: s[2] - 0.002, q: away(r.p, r.q) < room ? r.q : to2(r.p, s, Math.max(0.0012, room)) }; });
    const rows = places.map((r) => frameOf(r, i)), light = new Map(rows.flatMap(({ row, tone }) => row.map((o, k) => [o, tone[k]])));
    // At the front pillar the sheet runs on smoothly to that beside the windscreen, which lies deeper
    if (!i) rows.forEach(({ row }, r) => { const [x, y] = places[r].p, by = x > 0.6 ? soft(0.775, 0.868, y) : 0; if (by) row.slice(3, -1).forEach((o) => { o[2] = mix(o[2], Math.min(o[2], 0.6732), by); }); });
    const kept = spared(rows.map((r) => r.row), places.map((r) => ({ ...r, slot: 0 })));
    // Beside the windows the pillar goes on to the roof
    const tube = tubes[i] = upright(line, i), high = HIGH.map((y) => { const p = mid(y), s = tube(y), full = Math.max(0, Math.min(1, (p[2] - 0.026 - s[2]) / 0.0334)), row = stripe(i, p, [s[0], y, Math.min(s[2], p[2] - 0.031)], full); row.forEach((o, k) => light.set(o, SHADES.post[k])); return row; });
    if (i) kept.push(...high); else kept.unshift(...high.reverse());
    out.dim = (o) => light.get(o) ?? 0.14;
    loft(twin, SHEET, kept, { closed: false, out: RIGHT, across: () => APART });
    // Below the tube the sheet goes on, flat, to under the plate on the sill, and down to the carpet
    out.dim = () => 0.4;
    loft(twin, SHEET, thin(places.filter(({ p }) => p[1] < 0.312).map(({ p: [x, y, z], w }) => [[x, y + 0.0004, z - 0.006], [x, y + 0.0015, w - 0.004], [x, 0.297, w - 0.005]]), 0.0005, 0.15), { closed: false, out: [0, 1, -0.3], across: () => APART });
    // Beside the windows, but not on the pillar between the doors
    const n = ring.length, low = (k) => taken(i, ring[(k + n) % n], belt), first = ring.findIndex((_, k) => !low(k) && low(k - 1)), edge = [];
    for (let k = first; !low(k); k++) edge.push(ring[k % n]);
    channel(twin, out, line, edge.filter(([x, y]) => (i ? x < -0.241 : x > -0.241) && y > (i ? 0 : 0.9)).filter(([x, y]) => i || x > -0.18 || y > 1.33), i ? { after: kept[0] } : { before: kept.at(-1) });
    out.dim = dim;
    seals(twin, out, i, line);
    out.dim = dim;
    if (i) felt(twin, out, places, dim);
    // Each opening has its hook in front of the lock, and on the pillar with the hinges their halves, the strap and the cable
    hook(twin, i, out);
    for (const k of [0, 1]) pillarHinge(twin, i, k, out);
    cable(twin, i, unit([0.12, 0, 1]), out);
    const slit = slitOf(places, i), y = slit[0][1], closer = i ? 0 : FAR.z, back = [0.714, 0.7].map((z) => { const at = places.reduce((best, r) => ((i ? r.p[0] > -0.24 : r.p[0] > 0.7) && Math.abs(r.p[1] - y) < Math.abs(best.p[1] - y) ? r : best), places[0]), row = rows[places.indexOf(at)].row, k = row.findIndex((q, m) => m > 5 && q[2] < z + closer); return mix3(row[k - 1], row[k], (z + closer - row[k - 1][2]) / (row[k][2] - row[k - 1][2])); }), along = unit(sub(back[1], back[0]));
    const [dx, , dz] = sub(mix3(...slit, 0.5), [AXES[i].x, 0, AXES[i].z]), [c, s] = [Math.cos(WIDE[i]), Math.sin(WIDE[i])]; // the slit goes with the door, and so far that is when it is open
    stopStrap(twin, [back[0][0], y, back[0][2]], unit([along[2], 0, -along[0]]), [AXES[i].x + dx * c + dz * s, y, AXES[i].z - dx * s + dz * c], out);
    if (!i) pressed(twin, out, onto(kept, SHADES.front, 0, 12));
    // At the foot of the pillar between the doors the front door shuts against a stop of black rubber, on a raised box of the sheet
    if (!i) {
      const on = plane([-0.1017, 0.3118, 0.7105], AHEAD, UP), square = (a, b, c) => arcs([[-a, -b, c], [a, -b, c], [a, b, c], [-a, b, c]], 3);
      out.dim = (o) => 0.12 + 20 * Math.max(0, 0.72 - o[2]);
      pebble(twin, SHEET, on, square(0.024, 0.0128, 0.005), [[-0.006, -0.002], [0, 0.0102], [0.0014, 0.0113]], { across: () => APART });
      out.dim = () => 0.2;
      pebble(twin, SOOT, plane(on(0.009, 0.0002, 0.0112), AHEAD, UP), square(0.0175, 0.0115, 0.005), [[0, -0.001], [0, 0.0028], [0.0012, 0.0038]]);
      turned(twin, SOOT, on(0.0075, 0.0004, 0.0148), RIGHT, [[0, 0.0094], [0.0028, 0.009], [0.0034, 0.0078], [0.0034, 0.0064], [0.0062, 0.006], [0.0068, 0.005], [0.0068, 0.0034], [0.0092, 0.003], [0.0095, 0]], 14, 0);
    }
    // Two small pips and a round mark are pressed into the flat face over the wheel
    const at = onto(kept, SHADES.arch, 0, 9), wayAt = (x, y2) => { const d = 0.006, [e, f, g, h] = [at(x + d, y2), at(x - d, y2), at(x, y2 + d), at(x, y2 - d)]; return e && f && g && h ? unit([-(e[2] - f[2]) / (2 * d), -(g[2] - h[2]) / (2 * d), 1]) : RIGHT; };
    out.dim = () => 0.14;
    if (i) for (const [x, y2, r] of [[-0.954, 0.641, 0.0042], [-0.94, 0.661, 0.0042], [-1.017, 0.663, 0.0085]]) { const spot = at(x, y2); if (spot) turned(twin, SHEET, spot, wayAt(x, y2), r > 0.005 ? [[-0.0002, r], [0.0007, r * 0.9], [0.0002, r * 0.74], [0.0002, 0]] : [[-0.0002, r], [0.0009, r * 0.62], [0.0012, 0]], 12, 0); }
    out.dim = dim;
  });
  return tubes;
}
