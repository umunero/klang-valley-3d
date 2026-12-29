// The "Teksi Madani", the new taxi of 2026: a Proton S70 in plain red, without a sign on its roof. Measured on two photos of a private black one: its front and left side from near,
// its rear and left side. Both cameras were worked out from the wheels, the plates and what is alike on both sides; then the photos were laid on this body and the lines read there.
// No photo shows a red one, or the car straight from the side. Guessed: the shade of the red, where the small sign "TEKSI" stands behind the windscreen and that it is amber, the lower
// edge of both bumpers and the sills (the car on the photos wears extra parts there), how far the open mirrors reach (on the photos they are folded), the number, the inside.

import { K, PART, wheel } from '../../life/carshapes.js';
import { AMBER, HEAD, LEFT, RIGHT, RUBBER, SILVER, STOP, TAIL, cabin, dark, lamp, light, line, matt, paint, tinted, wheels } from './fittings.js';
import { display, word } from './letters.js';
import { Skin, both, rect, round, whole } from './skin.js';

const FRONT = 1.33, REAR = -1.297, R = 0.3195, HALF = 0.9045, NUMBER = 'GET 7070';
const RED = paint(0x9a1016), BLACK = dark(), GAP = matt(0x121416), CLEAR = tinted(0x1a2226, 0.2), SMOKE = tinted(0x10161a, 0.45), PLATE = matt(0xe9ebe9), TAG = matt(0x868b8f), INK = matt(0xc4161c);
const CHROME = { hex: 0xd3d8db, kind: K.metal }, GREY = { hex: 0x5f676c, kind: K.metal }, SLAT = { hex: 0x2c3135, kind: K.metal }, LENS = { hex: 0x474e53, kind: K.metal }, SHADE = dark(0x111416), SMOKED = matt(0x3a0a0b), REFLECTOR = { hex: 0x9c211c, kind: K.metal };

// ---------- the body ----------

// Its lines, each a list of places [x, y, z] on the right side of the car, from the front to the rear.
// The top, from the middle outwards: the middle, the inner crease of the bonnet, halfway from there, the edge of the bonnet, of the windscreen, the rear window and the boot lid, and the round edge of the roof.
const TOP = [
  [[2.261, 0.792, 0], [2.25, 0.794, 0.207], [2.233, 0.795, 0.37], [2.209, 0.798, 0.513], [2.209, 0.798, 0.513]],
  [[2.121, 0.861, 0], [2.104, 0.857, 0.265], [2.103, 0.843, 0.419], [2.103, 0.841, 0.564], [2.103, 0.841, 0.564]],
  [[1.973, 0.902, 0], [1.96, 0.899, 0.32], [1.96, 0.881, 0.474], [1.96, 0.887, 0.618], [1.96, 0.887, 0.618]],
  [[1.831, 0.934, 0], [1.818, 0.932, 0.365], [1.817, 0.913, 0.51], [1.817, 0.922, 0.644], [1.817, 0.922, 0.644]],
  [[1.689, 0.957, 0], [1.685, 0.957, 0.395], [1.685, 0.939, 0.535], [1.685, 0.949, 0.668], [1.685, 0.949, 0.668]],
  [[1.486, 0.983, 0], [1.483, 0.984, 0.411], [1.483, 0.967, 0.556], [1.483, 0.98, 0.696], [1.483, 0.98, 0.696]],
  [[1.234, 0.998, 0], [1.232, 0.999, 0.402], [1.232, 0.987, 0.558], [1.232, 0.998, 0.705], [1.232, 0.998, 0.705]],
  [[1.054, 1, 0], [1.037, 1, 0.374], [1.006, 1.003, 0.534], [0.966, 1.01, 0.687], [0.966, 1.01, 0.687]],
  [[1.018, 0.998, 0], [0.996, 1.004, 0.374], [0.966, 1.013, 0.554], [0.927, 1.019, 0.713], [0.887, 1.028, 0.73]],
  [[0.678, 1.205, 0], [0.667, 1.206, 0.322], [0.646, 1.204, 0.5], [0.608, 1.197, 0.652], [0.599, 1.221, 0.673]],
  [[0.344, 1.401, 0], [0.335, 1.399, 0.282], [0.318, 1.394, 0.44], [0.288, 1.386, 0.583], [0.303, 1.366, 0.63]],
  [[0.13, 1.455, 0], [0.12, 1.453, 0.272], [0.095, 1.448, 0.42], [0.05, 1.443, 0.549], [0.021, 1.435, 0.601]],
  [[-0.3, 1.466, 0], [-0.3, 1.464, 0.272], [-0.309, 1.458, 0.42], [-0.319, 1.45, 0.543], [-0.339, 1.441, 0.6]],
  [[-0.751, 1.45, 0], [-0.746, 1.448, 0.271], [-0.737, 1.443, 0.419], [-0.732, 1.436, 0.538], [-0.727, 1.428, 0.6]],
  [[-1.18, 1.394, 0], [-1.17, 1.394, 0.266], [-1.146, 1.39, 0.404], [-1.107, 1.382, 0.527], [-1.047, 1.38, 0.608]],
  [[-1.489, 1.262, 0], [-1.477, 1.264, 0.283], [-1.452, 1.262, 0.431], [-1.411, 1.254, 0.563], [-1.293, 1.258, 0.645]],
  [[-1.787, 1.121, 0], [-1.782, 1.12, 0.301], [-1.764, 1.115, 0.458], [-1.733, 1.105, 0.594], [-1.59, 1.101, 0.678]],
  [[-1.947, 1.109, 0], [-1.935, 1.106, 0.308], [-1.896, 1.089, 0.486], [-1.817, 1.061, 0.626], [-1.749, 1.05, 0.691]],
  [[-2.096, 1.105, 0], [-2.084, 1.099, 0.316], [-2.024, 1.077, 0.494], [-1.902, 1.033, 0.648], [-1.892, 1.021, 0.685]],
  [[-2.248, 1.105, 0], [-2.233, 1.092, 0.324], [-2.193, 1.069, 0.482], [-2.075, 1.038, 0.608], [-2.006, 1.021, 0.654]],
];
// The side from the top down: the edge above the windows, the lower edge of the windows, halfway to the shoulder, the shoulder, the widest line, the lower half, the sill, the bottom.
const SIDE = [
  [[1.685, 0.949, 0.668], [1.483, 0.98, 0.696], [1.232, 0.998, 0.705], [0.99, 1.009, 0.696], [0.92, 0.978, 0.785], [0.825, 1.047, 0.757], [0.6, 1.186, 0.712], [0.45, 1.267, 0.683], [0.33, 1.319, 0.664], [0.2, 1.358, 0.65], [0.02, 1.394, 0.638], [-0.2, 1.412, 0.632],
    [-0.506, 1.412, 0.632], [-0.703, 1.398, 0.636], [-0.963, 1.363, 0.635], [-1.18, 1.277, 0.648], [-1.363, 1.195, 0.667], [-1.5, 1.092, 0.698], [-1.71, 1.036, 0.722], [-1.888, 1.01, 0.712]],
  [[1.685, 0.949, 0.668], [1.483, 0.98, 0.696], [1.232, 0.998, 0.705], [0.99, 1.009, 0.696], [0.92, 0.962, 0.796], [0.6, 0.98, 0.796], [0.33, 0.995, 0.791], [0.02, 1.009, 0.785], [-0.35, 1.027, 0.777], [-0.72, 1.039, 0.767], [-1.02, 1.046, 0.752], [-1.26, 1.051, 0.737], [-1.5, 1.076, 0.706], [-1.71, 1.036, 0.722], [-1.888, 1.01, 0.712]],
  [[1.687, 0.884, 0.763], [1.485, 0.908, 0.78], [1.233, 0.936, 0.79], [0.99, 0.95, 0.791], [0.92, 0.926, 0.827], [0.6, 0.94, 0.834], [0.33, 0.953, 0.835], [0.02, 0.968, 0.833], [-0.357, 0.982, 0.829], [-0.723, 0.994, 0.824], [-1.019, 1.008, 0.813], [-1.256, 1.018, 0.796], [-1.493, 1.026, 0.772], [-1.71, 1.011, 0.762], [-1.888, 0.993, 0.743]],
  [[1.689, 0.813, 0.843], [1.487, 0.829, 0.848], [1.366, 0.844, 0.853], [1.245, 0.866, 0.858], [1.114, 0.878, 0.859], [0.964, 0.888, 0.859], [0.634, 0.896, 0.863], [0.346, 0.909, 0.866], [-0.011, 0.925, 0.87], [-0.159, 0.932, 0.871], [-0.525, 0.935, 0.871], [-0.792, 0.942, 0.869], [-1.079, 0.967, 0.86], [-1.257, 0.977, 0.85], [-1.493, 0.982, 0.826], [-1.711, 0.979, 0.799], [-1.888, 0.976, 0.769]],
  [[1.692, 0.695, 0.868], [1.489, 0.74, 0.884], [1.317, 0.755, 0.895], [1.086, 0.784, 0.895], [0.785, 0.791, 0.897], [0.288, 0.79, 0.899], [-0.307, 0.789, 0.901], [-0.9, 0.787, 0.899], [-1.099, 0.777, 0.895], [-1.297, 0.752, 0.892], [-1.495, 0.726, 0.88], [-1.713, 0.685, 0.862], [-1.891, 0.684, 0.834]],
  [[1.696, 0.495, 0.875], [1.322, 0.524, 0.898], [0.99, 0.553, 0.888], [0.589, 0.563, 0.886], [-0.008, 0.562, 0.886], [-0.603, 0.561, 0.887], [-1, 0.55, 0.889], [-1.298, 0.54, 0.898], [-1.497, 0.51, 0.885], [-1.715, 0.538, 0.866], [-1.893, 0.586, 0.842]],
  [[1.7, 0.325, 0.866], [1.325, 0.344, 0.887], [0.993, 0.384, 0.892], [0.592, 0.395, 0.897], [-0.603, 0.393, 0.896], [-1, 0.382, 0.892], [-1.299, 0.343, 0.886], [-1.716, 0.321, 0.86], [-1.895, 0.32, 0.838]],
  [[1.701, 0.198, 0.836], [1.328, 0.199, 0.849], [-1.299, 0.198, 0.848], [-1.598, 0.206, 0.839], [-1.896, 0.234, 0.805]],
];
const PLACES = [1.7, 1.5, 1.25, 0.99, 0.92, 0.6, 0.33, 0.02, -0.35, -0.72, -1.02, -1.26, -1.5, -1.72, -1.9];
// The front from the middle to the wheel: the edge of the bonnet, (halfway, the shoulder,) the widest line and so on, as on the side.
const NOSE = [
  [[2.261, 0.792, 0], [2.291, 0.667, 0], [2.301, 0.498, 0], [2.289, 0.329, 0], [2.243, 0.197, 0]],
  [[2.25, 0.794, 0.207], [2.28, 0.667, 0.209], [2.293, 0.497, 0.211], [2.281, 0.327, 0.214], [2.234, 0.197, 0.211]],
  [[2.233, 0.795, 0.37], [2.256, 0.666, 0.372], [2.276, 0.496, 0.374], [2.262, 0.326, 0.377], [2.217, 0.197, 0.37]],
  [[2.209, 0.798, 0.513], [2.228, 0.666, 0.516], [2.245, 0.495, 0.534], [2.23, 0.326, 0.526], [2.187, 0.197, 0.504]],
  [[2.103, 0.841, 0.564], [2.12, 0.82, 0.605], [2.138, 0.8, 0.651], [2.161, 0.671, 0.652], [2.18, 0.495, 0.66], [2.164, 0.325, 0.652], [2.121, 0.197, 0.626]],
  [[1.96, 0.887, 0.618], [1.992, 0.857, 0.686], [2.028, 0.826, 0.752], [2.052, 0.666, 0.759], [2.081, 0.495, 0.766], [2.069, 0.325, 0.758], [2.025, 0.198, 0.732]],
  [[1.817, 0.922, 0.644], [1.856, 0.882, 0.732], [1.896, 0.838, 0.808], [1.93, 0.676, 0.817], [1.965, 0.495, 0.827], [1.948, 0.325, 0.819], [1.903, 0.198, 0.794]],
];
// The rear from the middle to the wheel: the lip, its lower edge, the upper edge of the lamps, the lower edge of the lid, the bumper, the sill, the bottom.
const STERN = [
  [[-2.248, 1.105, 0], [-2.226, 1.073, 0], [-2.254, 0.991, 0], [-2.265, 0.679, 0], [-2.301, 0.625, 0], [-2.268, 0.405, 0], [-2.189, 0.307, 0]],
  [[-2.233, 1.092, 0.324], [-2.213, 1.06, 0.324], [-2.233, 0.989, 0.345], [-2.25, 0.68, 0.35], [-2.28, 0.62, 0.35], [-2.255, 0.394, 0.354], [-2.178, 0.297, 0.347]],
  [[-2.193, 1.069, 0.482], [-2.168, 1.042, 0.483], [-2.177, 0.987, 0.488], [-2.191, 0.68, 0.493], [-2.243, 0.619, 0.498], [-2.223, 0.365, 0.502], [-2.154, 0.27, 0.477]],
  [[-2.075, 1.038, 0.608], [-2.065, 1.015, 0.615], [-2.107, 0.984, 0.623], [-2.122, 0.681, 0.627], [-2.173, 0.617, 0.647], [-2.16, 0.337, 0.647], [-2.095, 0.247, 0.619]],
  [[-1.917, 1.002, 0.698], [-1.952, 0.99, 0.709], [-2.041, 0.979, 0.725], [-2.028, 0.683, 0.757], [-2.08, 0.614, 0.78], [-2.068, 0.328, 0.77], [-2.006, 0.243, 0.737]],
];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
// The place of such a line at x; beyond its ends the last one.
function on(way, x) {
  const i = Math.max(1, way.findIndex((p, k) => p[0] <= x || k === way.length - 1)), [a, b] = [way[i - 1], way[i]], t = Math.min(1, Math.max(0, (a[0] - x) / (a[0] - b[0])));
  return [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// The skin made of these lines. Unlike other vehicles it gets narrower to both ends and has creases, so it has its own pieces; everything else works as in Skin.
// soft: all pieces look the same way at their common corners, also across an edge. The lining needs that: it lies a little further in and would get gaps there.
function hull(lod, soft = false) {
  const across = [[0, 1, 2, 3, 4], [0, 1, 3], [0, 3]][lod], keep = [null, [1.7, 1.25, 0.92, 0.6, 0.33, -0.35, -1.02, -1.5, -1.9], [1.7, 0.92, 0.33, -0.35, -1.02, -1.5]][lod], levels = [[0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 3, 4, 5, 7], [0, 1, 3, 5, 7]][lod];
  const full = (p) => [...Array(8 - p.length).fill(p[0]), ...p], pick = (p) => levels.map((i) => p[i]), ends = across.filter((i) => i < 4);
  const rows = lod ? [2] : [1, 2, 3], sides = PLACES.map((x, i) => [x, i]).filter(([x]) => !keep || keep.includes(x));
  // Once along the right side, from the middle of the front to the middle of the rear.
  const wall = [...ends.map((i) => full(NOSE[i])), ...rows.map((i) => full(NOSE[i + 3])), ...sides.map(([x]) => SIDE.map((way) => on(way, x))), full(STERN[4]), ...[...ends].reverse().map((i) => full(STERN[i]))].map(pick);
  const deck = [0, ...rows, ...sides.map(([, i]) => i + 4), 19].map((r, i) => [...across.map((k) => TOP[r][k]), wall[ends.length - 1 + i][0]]);
  const cells = [], cell = (pts, zone, mat = RED) => { for (const s of [1, -1]) cells.push({ pts: pts.map(([x, y, z]) => [x, y, z * s]), zone, mat }); };
  for (let i = 1; i < wall.length; i++) for (let k = 1; k < levels.length; k++) {
    const what = ['', wall[i][0][0] < -1.51 ? 'roof' : 'panes', 'shoulder', 'shoulder'][levels[k]] ?? 'side';
    cell([wall[i - 1][k - 1], wall[i][k - 1], wall[i][k], wall[i - 1][k]], what, what === 'panes' ? BLACK : RED);
  }
  for (let i = 1; i < deck.length; i++) for (let k = 1; k < deck[i].length; k++) {
    // Which part of the top this is: bonnet, the black strip with the wipers, windscreen, roof, rear window, boot. The pillars belong to the roof.
    const row = [0, ...rows, ...sides.map(([, n]) => n + 4), 19][i], glass = across[k] < 4 && k < across.length;
    const zone = row < 8 ? (across[k] === 1 ? 'middle' : 'bonnet') : row === 8 && !lod ? (glass ? 'cowl' : 'roof') : glass && row > 8 && row < 11 ? 'screen' : glass && row > 14 && row < 17 ? 'back' : row > 16 ? 'boot' : 'roof';
    cell([deck[i - 1][k - 1], deck[i][k - 1], deck[i][k], deck[i - 1][k]], zone, { cowl: GAP, screen: BLACK, back: BLACK }[zone] ?? RED);
  }
  return Object.assign(build(cells, lod, soft), { floor: wall.map((c) => c.at(-1)) });
}

// Pieces that belong together and meet at a small angle look the same way at their common corners. The other half of the car is a mirror image of the first.
function build(cells, lod, soft) {
  const round = new Map(), id = ({ zone }, p) => (soft ? '' : zone) + p.map((v) => Math.round(v * 5000)).join();
  for (const c of cells) {
    const n = c.pts.slice(2).reduce((s, p, i) => { const e = cross(sub(c.pts[i + 1], c.pts[0]), sub(p, c.pts[0])); return s.map((v, k) => v + e[k]); }, [0, 0, 0]), m = c.pts.reduce((s, p) => s.map((v, k) => v + p[k] / c.pts.length), [0, 0, 0]);
    // It has to look away from the middle of the car.
    if (dot(n, [m[0] * 0.35, m[1] - 0.75, m[2]]) < 0) { c.pts.reverse(); n.forEach((v, k) => { n[k] = -v; }); }
    c.n = n;
    c.to = unit(n);
    for (const p of c.pts) { const key = id(c, p); round.set(key, [...(round.get(key) ?? []), c]); }
  }
  const base = [], add = (ring, mat) => {
    const real = ring.filter(({ p }, i) => Math.hypot(...sub(p, ring[(i + 1) % ring.length].p)) > 1e-4);
    if (real.length < 3) return;
    const n = real.slice(2).reduce((s, { p }, i) => { const e = cross(sub(real[i + 1].p, real[0].p), sub(p, real[0].p)); return s.map((v, k) => v + e[k]); }, [0, 0, 0]);
    if (Math.hypot(...n) < 1e-7) return;
    const reach = (k) => [Math.min(...real.map(({ p }) => p[k])), Math.max(...real.map(({ p }) => p[k]))];
    base.push({ ring: real, to: unit(n), mat, cell: base.length, box: [...reach(0), ...reach(1), ...reach(2)] });
  };
  for (const c of cells) {
    if (Math.hypot(...c.n) < 1e-7) continue;
    const ring = c.pts.map((p) => ({ p, n: unit(round.get(id(c, p)).reduce((s, o) => (soft || dot(o.to, c.to) > 0.5 ? s.map((v, k) => v + o.n[k]) : s), [0, 0, 0])) }));
    if (Math.abs(dot(c.to, sub(c.pts[3], c.pts[0]))) < 4e-4 && Math.abs(dot(c.to, sub(c.pts[1], c.pts[0]))) < 4e-4) add(ring, c.mat);
    else { add([ring[0], ring[1], ring[2]], c.mat); add([ring[0], ring[2], ring[3]], c.mat); }
  }
  return Object.assign(Object.create(Skin.prototype), { lod, mat: RED, base, faces: [...base], inner: [], laid: [] });
}

// ---------- what is cut into it and laid on it ----------

// Outlines as seen straight from the front and the rear [z, y], from the side [x, y]. Those of the front and the rear are the right half, the left one is the same.
const SCREEN = [[0, 1.37], [0.296, 1.369], [0.496, 1.357], [0.544, 1.334], [0.601, 1.195], [0.635, 1.114], [0.647, 1.069], [0.624, 1.051], [0.344, 1.034], [0, 1.026]];
const BACK = [[0, 1.369], [0.413, 1.362], [0.47, 1.353], [0.494, 1.303], [0.509, 1.237], [0.522, 1.162], [0.488, 1.145], [0.291, 1.153], [0, 1.155]];
const PANES = [
  [[0.8, 0.992], [0.72, 1.062], [0.6, 1.147], [0.5, 1.203], [0.4, 1.252], [0.3, 1.294], [0.2, 1.327], [0.1, 1.351], [0, 1.366], [-0.13, 1.377], [-0.146, 1.376], [-0.099, 1.233], [-0.056, 1.037], [0.33, 1.018], [0.6, 1.003]],
  [[-0.262, 1.046], [-0.294, 1.232], [-0.294, 1.382], [-0.447, 1.381], [-0.604, 1.377], [-0.801, 1.364], [-0.924, 1.349], [-0.944, 1.299], [-0.964, 1.23], [-0.971, 1.151], [-0.971, 1.069], [-0.65, 1.061]],
  [[-1.016, 1.33], [-1.114, 1.277], [-1.239, 1.215], [-1.338, 1.157], [-1.403, 1.115], [-1.393, 1.095], [-1.161, 1.073], [-1.122, 1.135], [-1.082, 1.209], [-1.042, 1.283]],
];
const ARCH = [[0.335, 0.1], [0.335, 0.42], [0.3, 0.55], [0.24, 0.628], [0.15, 0.688], [0.05, 0.712], [-0.05, 0.712], [-0.15, 0.688], [-0.24, 0.628], [-0.3, 0.55], [-0.335, 0.42], [-0.335, 0.1]];
const RIM_OUT = [[0.502, 0.666], [0.481, 0.639], [0.453, 0.617], [0.425, 0.595], [0.404, 0.58], [0.371, 0.567], [0.316, 0.558], [0.262, 0.552], [0.153, 0.543], [0, 0.534]]; // the bright frame under the grille
const RIM_IN = [[0, 0.555], [0.136, 0.557], [0.184, 0.582], [0.261, 0.588], [0.371, 0.598], [0.403, 0.609], [0.425, 0.623], [0.459, 0.659]];
const GRILLE = [[0, 0.757], [0.52, 0.755], [0.518, 0.672], ...RIM_OUT];
const STRIP = [[0, 0.782], [0.291, 0.779], [0.52, 0.776], [0.525, 0.769], [0.52, 0.753], [0.291, 0.755], [0, 0.759]];
const INTAKE = [[0, 0.409], [0.495, 0.406], [0.546, 0.395], [0.678, 0.3], [0.597, 0.293], [0.397, 0.274], [0.2, 0.256], [0, 0.248]];
const HOLLOW = [[0.545, 0.408], [0.686, 0.458], [0.67, 0.475], [0.76, 0.557], [0.781, 0.568], [0.799, 0.565], [0.812, 0.545], [0.826, 0.495], [0.834, 0.415], [0.834, 0.34], [0.819, 0.307], [0.678, 0.299], [0.546, 0.395]];
// The lamps reach round the corners: one part is seen from the front or the rear, the other one from the side. They overlap a little.
const LAMP = [[0.52, 0.774], [0.59, 0.782], [0.647, 0.791], [0.691, 0.8], [0.736, 0.81], [0.767, 0.819], [0.769, 0.674], [0.738, 0.683], [0.715, 0.687], [0.693, 0.685], [0.648, 0.679], [0.592, 0.675], [0.521, 0.672]];
const LAMP_SIDE = [[2.079, 0.805], [2.03, 0.815], [1.993, 0.822], [1.892, 0.832], [1.79, 0.836], [1.709, 0.824], [1.709, 0.818], [1.745, 0.791], [1.782, 0.764], [1.823, 0.731], [1.874, 0.701], [1.915, 0.686], [1.966, 0.674], [2.051, 0.675], [2.082, 0.684]];
const TAILS = [[0.335, 0.959], [0.335, 0.981], [0.5, 0.979], [0.64, 0.9765], [0.745, 0.974], [0.752, 0.868], [0.705, 0.867], [0.585, 0.879], [0.455, 0.896], [0.39, 0.917]];
const TAILS_SIDE = [[-2.076, 0.967], [-2.041, 0.972], [-1.95, 0.972], [-1.83, 0.97], [-1.813, 0.96], [-1.881, 0.916], [-1.939, 0.873], [-2.077, 0.871]];
const INSERT = [[0, 0.509], [0.49, 0.507], [0.519, 0.555], [0.589, 0.56], [0.752, 0.56], [0.777, 0.515], [0.797, 0.449], [0.812, 0.381], [0.808, 0.29], [0.76, 0.1], [0, 0.1]]; // the black part of the rear bumper

// The same for further away: [near, middle, far].
const OUTLINES = {
  grille: [GRILLE, [[0, 0.757], [0.52, 0.755], [0.518, 0.672], [0.502, 0.666], [0.425, 0.595], [0.316, 0.558], [0, 0.534]], [[0, 0.782], [0.52, 0.777], [0.492, 0.651], [0.334, 0.561], [0, 0.534]]],
  frame: [[...RIM_OUT, ...RIM_IN], [[0.502, 0.666], [0.425, 0.595], [0.316, 0.558], [0, 0.534], [0, 0.556], [0.294, 0.59], [0.396, 0.605], [0.459, 0.661]], [[0.506, 0.676], [0.353, 0.556], [0, 0.528], [0, 0.568], [0.323, 0.601], [0.456, 0.676]]],
  // Far away the intake and the black corners are one piece.
  intake: [INTAKE, INTAKE.filter((_, i) => i !== 5), [[0, 0.409], [0.545, 0.407], [0.781, 0.568], [0.834, 0.34], [0.799, 0.303], [0, 0.25]]],
  hollow: [HOLLOW, [[0.545, 0.408], [0.686, 0.458], [0.67, 0.475], [0.781, 0.568], [0.806, 0.56], [0.834, 0.415], [0.819, 0.307], [0.658, 0.293], [0.526, 0.381]]],
  lamp: [LAMP, [[0.52, 0.774], [0.647, 0.791], [0.767, 0.819], [0.769, 0.674], [0.723, 0.686], [0.521, 0.672]], [[0.52, 0.774], [0.767, 0.819], [0.769, 0.674], [0.521, 0.672]]],
  lampSide: [LAMP_SIDE, [[2.079, 0.805], [1.892, 0.832], [1.79, 0.836], [1.709, 0.821], [1.823, 0.731], [1.915, 0.686], [2.082, 0.684]], [[2.08, 0.793], [1.892, 0.817], [1.74, 0.806], [1.895, 0.691], [2.082, 0.684]]],
  tails: [TAILS, [[0.34, 0.96], [0.34, 0.985], [0.736, 0.978], [0.745, 0.868], [0.585, 0.879], [0.425, 0.903]], [[0.345, 0.976], [0.736, 0.978], [0.745, 0.868], [0.435, 0.898]]],
  tailsSide: [TAILS_SIDE, [[-2.076, 0.975], [-1.823, 0.97], [-1.939, 0.873], [-2.077, 0.871]], [[-2.076, 0.975], [-1.823, 0.97], [-1.939, 0.873], [-2.077, 0.871]]],
  insert: [INSERT, [[0, 0.509], [0.49, 0.507], [0.524, 0.558], [0.752, 0.56], [0.812, 0.381], [0.76, 0.1], [0, 0.1]], [[0, 0.509], [0.754, 0.535], [0.79, 0.381], [0.75, 0.1], [0, 0.1]]],
  arch: [ARCH, ARCH.filter((_, i) => ![2, 9].includes(i)), [[0.335, 0.1], [0.335, 0.42], [0.2, 0.67], [-0.2, 0.67], [-0.335, 0.42], [-0.335, 0.1]]],
};

// Paint takes the first value of a corner for its distance to the gap of a door and draws a dark line there. 9: no gap. The skin does that itself; this is for what the pen draws.
const plain = (pen) => Object.assign(Object.create(pen), { face(mat, pts, n, uv) { return pen.face.call(this, mat, pts, n, uv ?? (mat.kind === K.paint ? pts.map((p) => [9, p[1]]) : null)); } });

function car(brush, lod) {
  const pen = plain(brush), near = !lod, skin = hull(lod), shape = (name) => OUTLINES[name][lod];
  // What lies on something else lies a little higher.
  const up = (k, more) => ({ out: [0.003, 0.012, 0.03][lod] + k * [0.0022, 0.007, 0.012][lod], ...more });
  if (near) {
    skin.cut('front', whole(SCREEN), CLEAR);
    skin.cut('rear', whole(BACK), SMOKE);
    skin.cut('sides', PANES, SMOKE);
  }
  for (const x of [FRONT, REAR]) skin.cut('sides', shape('arch').map(([a, b]) => [x + a, b]), near ? null : GAP);
  front(pen, skin, up, shape);
  rear(pen, skin, up, shape);
  if (near) sides(pen, skin, up);
  else if (lod === 1) line(skin, 'sides', [[0.893, 0.97], [0.02, 1.016], [-0.65, 1.045], [-1.26, 1.058], [-1.445, 1.077]], 0.014, CHROME);

  skin.draw(pen);
  // The floor. It climbs behind the rear wheels.
  const low = skin.floor.filter((p, i, all) => !i || i === all.length - 1 || Math.abs(p[1] - all[i - 1][1]) + Math.abs(p[1] - all[i + 1][1]) > 1e-3 || p[0] > 1.6), other = ([x, y, z]) => [x, y, -z];
  const flat = low.filter((p) => p[1] < 0.201);
  pen.look(GAP, [...flat, ...[...flat].reverse().map(other)], [0, -1, 0]);
  for (let i = flat.length; i < low.length; i++) pen.look(GAP, [low[i - 1], low[i], other(low[i]), other(low[i - 1])], [0, -1, 0]);
  wheelsOf(pen, lod, skin);
  if (lod < 2) mirrors(pen, near);
  if (near) insideOf(pen);
}

// Things that hang flat before the skin: [z, y] on a plane that may lean. at: its x for a height. way: 1 looks ahead, -1 back.
const flatly = (pen, mat, rings, at, way) => { for (const ring of rings) pen.look(mat, ring.map(([z, y]) => [at(y), y, z]), [way, 0, 0]); };

function front(pen, skin, up, shape) {
  const { lod } = skin, near = !lod, put = lod === 2 ? 'lay' : 'cut'; // far away it takes fewer pieces to lay them on
  skin[put]('front', whole(shape('grille')), GAP);
  skin[put]('front', whole(shape('intake')), GAP);
  const glass = lod === 2 ? { hex: 0xa3abb0, kind: K.head } : LENS;
  skin[put]('front', both(shape('lamp')), glass);
  skin[put]('sides', shape('lampSide'), glass);
  skin.lay('front', both(shape('frame')), CHROME, up(1));
  if (lod === 2) { skin.lay('front', rect(-0.26, 0.26, 0.38, 0.504), PLATE); return; }
  skin.cut('front', both(shape('hollow')), near ? BLACK : GAP);
  skin.lay('front', whole(near ? STRIP : [[0, 0.783], [0.52, 0.777], [0.52, 0.753], [0, 0.758]]), CHROME, up(1));

  // The daytime light, a band in two parts along the upper edge of the lamps.
  skin.lay('front', both([[0.543, 0.769], [0.647, 0.786], [0.691, 0.794], [0.747, 0.801], [0.749, 0.783], [0.692, 0.772], [0.647, 0.765], [0.545, 0.748]], [[0.759, 0.803], [0.816, 0.816], [0.817, 0.798], [0.76, 0.786]]), HEAD, up(1));
  // The hook in the corner of the bumper.
  const hook = near ? [[0.761, 0.517], [0.774, 0.559], [0.793, 0.56], [0.81, 0.513], [0.819, 0.435], [0.823, 0.34], [0.828, 0.34], [0.824, 0.435], [0.815, 0.515], [0.8, 0.567], [0.779, 0.569], [0.768, 0.561], [0.748, 0.517]]
    : [[0.764, 0.517], [0.778, 0.557], [0.791, 0.558], [0.809, 0.513], [0.821, 0.34], [0.831, 0.34], [0.819, 0.515], [0.8, 0.569], [0.77, 0.569], [0.746, 0.517]];
  skin.lay('front', both(hook, [[0.768, 0.469], [0.783, 0.471], [0.822, 0.38], [0.822, 0.345]]), CHROME, up(1));
  if (lod) {
    skin.lay('front', both([[0.561, 0.741], [0.702, 0.759], [0.703, 0.704], [0.561, 0.699]], [[0.763, 0.764], [0.809, 0.764], [0.81, 0.701], [0.764, 0.701]]), SHADE, up(1));
    skin.lay('front', rect(-0.26, 0.26, 0.38, 0.504), PLATE, up(1));
    // The sign behind the windscreen is painted on the black glass.
    skin.lay('front', display('front', 'TEKSI', [-0.314, 1.076], 0.065, 0.0112, { middle: true, plain: true }), light(0x7a4c14, 0.3), up(1));
    return;
  }
  // Behind the glass of the lamps: two dark rooms with a reflector and a lens, and bright edges.
  skin.lay('front', both([[0.552, 0.742], [0.591, 0.749], [0.647, 0.759], [0.692, 0.763], [0.719, 0.748], [0.699, 0.707], [0.591, 0.7], [0.553, 0.696]], round(0.787, 0.731, 0.037, 12)), SHADE);
  skin.lay('front', both([[0.597, 0.744], [0.647, 0.753], [0.686, 0.756], [0.708, 0.746], [0.692, 0.712], [0.603, 0.707]]), HEAD, up(1, { uv: 'box' }));
  skin.lay('front', both([[0.561, 0.74], [0.585, 0.744], [0.588, 0.706], [0.561, 0.703]]), SILVER, up(1));
  for (const s of [-1, 1]) {
    line(skin, 'front', [[0.543, 0.746], [0.692, 0.768], [0.75, 0.779], [0.817, 0.795]].map(([a, b]) => [a * s, b]), 0.004, SHADE, up(1));
    line(skin, 'front', [[0.541, 0.69], [0.693, 0.699], [0.719, 0.738], [0.743, 0.754]].map(([a, b]) => [a * s, b]), 0.005, CHROME, up(1));
    lamp(skin, 'front', s * 0.787, 0.731, 0.025, HEAD, { ring: GREY, n: 12, out: up(1).out });
    line(skin, 'front', [[0.526, 0.678], [0.648, 0.685], [0.713, 0.692], [0.761, 0.679]].map(([a, b]) => [a * s, b]), 0.006, CHROME, up(1));
  }
  skin.lay('sides', [[2.047, 0.677], [1.966, 0.678], [1.925, 0.69], [1.884, 0.712], [1.843, 0.742], [1.802, 0.776], [1.773, 0.776], [1.782, 0.764], [1.823, 0.731], [1.874, 0.701], [1.915, 0.686], [1.966, 0.672], [2.047, 0.671]], CHROME, up(1));

  // The pattern of the grille: rows of flat rhombs on thin bars, and slanted lines that run to the emblem above its middle and away from it below.
  const bars = [], slants = [], gems = [];
  [[0.739, 0.065, 7], [0.708, 0.101, 7], [0.679, 0.136, 6], [0.646, 0.11, 6], [0.612, 0.081, 6]].forEach(([y, z0, n], row) => {
    const rise = (z) => [-0.004, 0.012, 0.042, 0.062, 0.07][row] * (z - 0.25);
    for (let i = 0; i < n; i++) {
      const z = z0 + i * 0.0573, b = y + rise(z), w = 0.0135 + z * 0.019, h = 0.0045 + z * 0.0072;
      gems.push([[z - w, b], [z, b - h], [z + w, b], [z, b + h]]);
      const [from, to, d] = row < 2 ? [z + 0.013, z - 0.007, 0.024] : [z + 0.019, z + 0.034, row < 4 ? 0.026 : 0.022];
      if (to < 0.45 && (row < 4 || z < 0.15)) slants.push([[from - 0.0022, b - 0.003], [to - 0.0022, b - 0.003 - d], [to + 0.0022, b - 0.003 - d], [from + 0.0022, b - 0.003]]);
    }
    const a = z0 - 0.02, e = [0.466, 0.466, 0.46, 0.44, 0.402][row];
    bars.push([[a, y + rise(a) - 0.001], [e, y + rise(e) - 0.001], [e, y + rise(e) + 0.0035], [a, y + rise(a) + 0.0035]]);
  });
  skin.lay('front', both(...bars, ...slants), GREY, up(1));
  skin.lay('front', both(...gems), CHROME, up(2));
  // The place of the emblem: a plain disc in a ring.
  lamp(skin, 'front', 0, 0.663, 0.05, GAP, { ring: CHROME, n: 16, out: up(3).out });
  lamp(skin, 'front', 0, 0.663, 0.043, SILVER, { ring: null, n: 16, out: up(4).out });
  // Bars in the lower intake, the slat beside the hook, the joint of the bonnet above grille and lamps.
  for (const [y, w, h, mat] of [[0.39, 0.516, 0.007, SLAT], [0.36, 0.551, 0.007, SLAT], [0.331, 0.607, 0.012, GREY]]) skin.lay('front', rect(-w, w, y - h / 2, y + h / 2), mat);
  skin.lay('front', both([[0.671, 0.473], [0.797, 0.507], [0.797, 0.483], [0.686, 0.459]]), GAP, up(2));
  skin.lay('front', both([[0.68, 0.475], [0.797, 0.507], [0.797, 0.501], [0.68, 0.469]]), GREY, up(3));
  const joint = [[0, 0.787], [0.291, 0.784], [0.52, 0.78], [0.59, 0.787], [0.647, 0.796], [0.691, 0.805], [0.736, 0.815], [0.752, 0.82]];
  for (const s of [-1, 1]) line(skin, 'front', joint.map(([a, b]) => [a * s, b]), 0.006, GAP);

  // The number plate on its holder, a little before the bumper.
  pen.box(GAP, 2.24, 2.341, 0.373, 0.511, -0.27, 0.27, 'XyYzZ');
  flatly(pen, PLATE, [rect(-0.263, 0.263, 0.38, 0.504)], () => 2.343, 1);
  flatly(pen, TAG, [rect(0.217, 0.263, 0.38, 0.504)], () => 2.344, 1); // on these plates a grey strip stands on the left, where that of an electric car is green
  flatly(pen, INK, word('front', NUMBER, [-0.023, 0.402], 0.079, { bold: 0.16, narrow: 1.12, middle: true }), () => 2.345, 1);
  // The wipers rest at the foot of the glass, their tips to the left: an arm and a blade each.
  const over = ([z, y, far]) => { const { p, n } = skin.spot('front', z, y); return p.map((v, i) => v + n[i] * far); };
  for (const [foot, mid, from, to] of [[[0.6, 1.02, 0.02], [0.2, 1.042, 0.034], [0.48, 1.036, 0.016], [-0.135, 1.04, 0.016]], [[-0.06, 1.01, 0.02], [-0.4, 1.034, 0.034], [-0.13, 1.026, 0.016], [-0.67, 1.047, 0.016]]]) {
    pen.tube(RUBBER, over(foot), over(mid), 0.011, 0.007, 4, false);
    pen.tube(RUBBER, over(from), over(to), 0.009, 0.008, 3, false);
  }
}

function rear(pen, skin, up, shape) {
  const { lod } = skin, near = !lod, put = lod === 2 ? 'lay' : 'cut', glass = lod === 2 ? { hex: 0x5e1412, kind: K.tail } : SMOKED;
  skin[put]('rear', whole(shape('insert')), GAP);
  skin[put]('rear', both(shape('tails')), glass);
  skin[put]('sides', shape('tailsSide'), glass);
  skin.lay('rear', rect(-0.345, 0.345, 0.957, 0.982), glass);
  if (!near) skin.lay('rear', rect(-0.26, 0.26, 0.772, 0.895), PLATE, up(1));
  if (lod === 2) return;

  // One bright line from lamp to lamp; it turns round at their ends. Near by both parts overlap at the corner; further away they stand out too much for that.
  const [across, along] = near ? [0.746, -2.065] : [0.726, -2.041];
  skin.lay('rear', whole([[0, 0.978], [0.345, 0.979], [across, 0.97], [across, 0.959], [0.345, 0.967], [0, 0.967]]), TAIL, up(1));
  skin.lay('sides', [[along, 0.97], [-1.853, 0.966], [-1.835, 0.957], [-1.949, 0.88], [-1.965, 0.884], [-1.874, 0.953], [along, 0.959]], TAIL, up(0));
  skin.lay('rear', both([[0.484, 0.931], [0.604, 0.924], [0.732, 0.898], [0.734, 0.883], [0.604, 0.907], [0.484, 0.915]]), STOP, up(1));
  for (const s of [-1, 1]) {
    skin.lay('rear', [[s * 0.584, 0.901], [s * 0.705, 0.881], [s * 0.705, 0.872], [s * 0.584, 0.887]], { hex: 0x6b2a14, kind: s > 0 ? RIGHT.kind : LEFT.kind }, up(1));
    skin.lay('rear', [[s * 0.521, 0.548], [s * 0.534, 0.555], [s * 0.739, 0.547], [s * 0.741, 0.519], [s * 0.589, 0.529], [s * 0.534, 0.535]], REFLECTOR, up(1));
  }
  // The bright line of the bumper runs on to both sides.
  const bow = [[0, 0.502], [0.362, 0.498], [0.494, 0.494], [0.58, 0.483], [0.64, 0.48], [0.79, 0.48]];
  for (const s of [-1, 1]) line(skin, 'rear', bow.map(([a, b]) => [a * s, b]), near ? 0.011 : 0.016, CHROME, up(1));
  line(skin, 'sides', [[-1.781, 0.448], [-1.913, 0.462], [-2.032, 0.475], [-2.1, 0.48]], near ? 0.011 : 0.016, CHROME, up(1));
  if (lod) return;

  skin.lay('rear', both([[0.455, 0.909], [0.549, 0.896], [0.55, 0.886], [0.455, 0.899]]), SILVER, up(1)); // the lamps for going back
  line(skin, 'rear', [[-0.722, 0.378], [-0.5, 0.387], [0.5, 0.387], [0.722, 0.378]], 0.006, GREY);
  for (const y of [0.363, 0.377, 0.391]) skin.lay('rear', both(rect(0.722, 0.798, y - 0.0025, y + 0.0025)), GREY);
  skin.lay('rear', word('rear', 'PROTON', [0.006, 0.931], 0.0255, { bold: 0.26, narrow: 2.3, gap: 2.1, middle: true }), CHROME, up(1));
  skin.lay('rear', word('rear', 'S70', [0.408, 0.76], 0.0345, { bold: 0.24, narrow: 2.9, gap: 0.08, middle: true }), CHROME, up(1));
  // The boot lid: its gap below and beside the lamps, and on top from the lamps to the rear window.
  for (const s of [-1, 1]) {
    line(skin, 'rear', [[0, 0.657], [0.488, 0.66], [0.587, 0.691], [0.607, 0.726], [0.57, 0.859], [0.558, 0.98]].map(([a, b]) => [a * s, b]), 0.006, GAP, up(2));
    line(skin, 'top', [[-1.927, 0.721], [-1.912, 0.7], [-1.919, 0.679], [-1.912, 0.653], [-1.887, 0.644], [-1.819, 0.628], [-1.748, 0.617]].map(([a, b]) => [a, b * s]), 0.006, GAP);
  }

  // The number plate stands in a hollow of the lid that gets flat to its lower edge.
  const top = 0.91, foot = 0.738, on = (z, y) => skin.spot('rear', z, y).p, deep = (y) => -2.227 + ((y - foot) / (top - foot)) * 0.032, wall = (z, y) => [deep(y), y, z];
  skin.cut('rear', whole([[0.418, top], [0.384, foot]]), null);
  pen.look(RED, [wall(-0.389, top), wall(0.389, top), wall(0.355, foot), wall(-0.355, foot)], [-1, 0, 0]);
  pen.look(RED, [...[-0.418, -0.345, 0, 0.345, 0.418].map((z) => on(z, top)), wall(0.389, top), wall(-0.389, top)], [0, -1, 0]);
  pen.look(RED, [...[-0.384, -0.345, 0, 0.345, 0.384].map((z) => on(z, foot)), wall(0.355, foot), wall(-0.355, foot)], [0, 1, 0]);
  for (const s of [-1, 1]) pen.look(RED, [on(s * 0.418, top), on(s * 0.384, foot), wall(s * 0.355, foot), wall(s * 0.389, top)], [-0.3, 0, -s]);
  const lean = (y) => -2.262 + ((y - 0.766) / 0.132) * 0.033, more = (far) => (y) => lean(y) - far;
  for (const [far, mat, rings] of [[-0.004, GAP, [rect(-0.268, 0.268, 0.764, 0.901)]], [0, PLATE, [rect(-0.26, 0.26, 0.77, 0.895)]], [0.001, TAG, [rect(-0.26, -0.215, 0.77, 0.895)]], [0.002, INK, word('rear', NUMBER, [0.023, 0.794], 0.076, { bold: 0.16, narrow: 1.12, middle: true })]]) flatly(pen, mat, rings, more(far), -1);
}

// What only the near form has on its sides: the bright line below the windows, the joints of the doors, their handles, the flap of the petrol tank on the left.
function sides(pen, skin, up) {
  line(skin, 'sides', [[0.893, 0.97], [0.6, 0.987], [0.33, 1.002], [0.02, 1.016], [-0.35, 1.034], [-0.65, 1.045], [-1.02, 1.053], [-1.26, 1.058], [-1.385, 1.068], [-1.445, 1.077]], 0.012, CHROME, up(1));
  for (const gap of [
    [[1.709, 0.824], [1.587, 0.861], [1.486, 0.884], [1.385, 0.897], [1.304, 0.907], [1.254, 0.92], [1.203, 0.945], [1.132, 0.969], [1.032, 0.999]], // the bonnet
    [[1.786, 0.756], [1.767, 0.713], [1.743, 0.683], [1.715, 0.64], [1.653, 0.617], [1.574, 0.61]], [[-1.533, 0.615], [-1.936, 0.871]], // the bumpers
    [[0.918, 0.972], [0.926, 0.925], [0.952, 0.872], [0.963, 0.81], [0.953, 0.745], [0.932, 0.665], [0.921, 0.57], [0.915, 0.237]], [[-0.16, 1.02], [-0.144, 0.927], [-0.158, 0.789], [-0.16, 0.236]], // the doors
    [[-1.206, 1.042], [-1.271, 0.98], [-1.276, 0.947], [-1.247, 0.848], [-1.129, 0.759], [-1.029, 0.693]],
  ]) line(skin, 'sides', gap, 0.007, GAP);
  line(skin, 'left', [[-1.418, 0.799], [-1.458, 0.898], [-1.5, 0.931], [-1.614, 0.928], [-1.634, 0.891], [-1.608, 0.817]], 0.005, GAP, { closed: true });
  // The joint between the roof and its edge.
  for (const s of [-1, 1]) line(skin, 'top', [[0.273, 0.591], [0.036, 0.555], [-0.319, 0.549], [-0.732, 0.544], [-1.096, 0.533]].map(([a, b]) => [a, b * s]), 0.006, GAP);
  for (const [x, y] of [[0.034, 0.876], [-1.034, 0.91]]) for (const [side, s] of [['left', -1], ['right', 1]]) {
    skin.lay(side, rect(x - 0.055, x + 0.045, y - 0.027, y + 0.024, 0.02, 2), GAP);
    const ring = (a, far, high, thick) => { const { p } = skin.spot(side, a, y); return [[p[0], y - high, p[2] + s * far], [p[0], y + high, p[2] + s * far], [p[0], y + high * 0.7, p[2] + s * (far + thick)], [p[0], y - high * 0.7, p[2] + s * (far + thick)]]; };
    pen.skin(RED, [ring(x + 0.1, 0, 0.011, 0.012), ring(x + 0.07, 0.014, 0.016, 0.018), ring(x - 0.07, 0.014, 0.016, 0.018), ring(x - 0.1, 0, 0.011, 0.012)], { caps: false });
  }
}

// The mirrors: the upper part of their shell is red, the lower part, the foot and the frame of the glass are black.
function mirrors(pen, near) {
  // From the car outwards: z, where its rear and its front are, its lower and upper edge, and the height where the colours meet.
  const rows = near ? [[0.795, 0.6, 0.685, 1.06, 1.132, 1.088], [0.835, 0.596, 0.703, 1.05, 1.152, 1.088], [0.915, 0.594, 0.7, 1.051, 1.147, 1.089], [0.985, 0.594, 0.682, 1.058, 1.127, 1.091], [1.04, 0.602, 0.645, 1.074, 1.1, 1.09]]
    : [[0.795, 0.6, 0.69, 1.054, 1.144, 1.088], [0.915, 0.594, 0.7, 1.05, 1.147, 1.089], [1.04, 0.602, 0.645, 1.072, 1.1, 1.09]];
  for (const s of [-1, 1]) {
    const at = ([z, x0, x1, y0, y1, ym], list) => list.map(([u, v]) => [x0 + (x1 - x0) * u, v < 0 ? ym + (ym - y0) * v : ym + (y1 - ym) * v, z * s]);
    const upper = near ? [[0, 0], [0, 0.9], [0.35, 1], [0.8, 0.72], [1, 0]] : [[0, 0], [0, 1], [0.6, 0.95], [1, 0]], lower = near ? [[1, 0], [0.86, -0.75], [0.4, -1], [0, -0.9], [0, 0]] : [[1, 0], [0.6, -1], [0, -1], [0, 0]];
    pen.skin(RED, rows.map((r) => at(r, upper)), { closed: false, caps: false });
    pen.skin(GAP, rows.map((r) => at(r, lower)), { closed: false, caps: false });
    pen.look(GAP, at(rows[0], [[0, -1], [0, 1], [0.6, 0.9], [1, 0], [0.6, -1]]), [0, 0, -s]);
    pen.look(RED, at(rows.at(-1), upper), [0, 0, s]);
    pen.look(GAP, at(rows.at(-1), lower), [0, 0, s]);
    // The foot: a wedge that begins at the front corner of the window and rises a little outwards.
    const [low, high] = [[0.968, 1.004, 0.985], [1.039, 1.046, 1.044]].map((y) => [[0.84, 0.77], [0.63, 0.89], [0.57, 0.77]].map(([x, z], i) => [x, y[i], z * s]));
    pen.look(GAP, high, [0, 1, 0]);
    for (const i of [0, 1]) pen.look(GAP, [low[i], low[i + 1], high[i + 1], high[i]], [i ? -1 : 0.4, 0, s]);
    if (near) pen.look({ hex: 0x66737a, kind: K.dark }, rows.slice(0, 4).map((r) => at(r, [[0, 0.78]])[0]).concat(rows.slice(0, 4).reverse().map((r) => at(r, [[0, -0.75]])[0])).map(([x, y, z]) => [x - 0.003, y, z]), [-1, 0, 0]);
  }
}

// ---------- wheels ----------

// Two colours: five bright spokes that are split in two, five thin dark ones between them. Everything is a share of the radius and of half the tyre.
const BRIGHT = { hex: 0xc9ced1, kind: K.metal }, IRON = { hex: 0x3b4045, kind: K.metal }, DEPTH = matt(0x0f1012);
const turn = (r, t, aside, off) => [Math.hypot(r, aside), t + Math.atan2(aside, r), off];
const alloy = () => ({ band, disc, piece }) => {
  band(BRIGHT, 0.737, 0.96, 0.7, 1);
  band(IRON, 0.7, 1, 0.66, 0.3);
  disc(DEPTH, 0.66, 0.3);
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * Math.PI * 2 + 0.31, m = t + Math.PI / 5;
    piece(IRON, [turn(0.1, m, -0.03, 0.6), turn(0.7, m, -0.022, 0.86), turn(0.7, m, 0.022, 0.86), turn(0.1, m, 0.03, 0.6)]);
    for (const s of [-1, 1]) {
      const inner = [[0.08, 0, 0.9], [0.3, 0.007, 0.94], [0.705, 0.026, 0.99]], outer = [[0.08, 0.062, 0.9], [0.3, 0.06, 0.94], [0.705, 0.095, 0.99]];
      for (let k = 1; k < 3; k++) {
        piece(BRIGHT, [...[inner[k - 1], inner[k], outer[k], outer[k - 1]].map(([r, d, off]) => turn(r, t, s * d, off))]);
        piece(IRON, [outer[k - 1], outer[k], [outer[k][0], outer[k][1] + 0.028, 0.45], [outer[k - 1][0], outer[k - 1][1] + 0.028, 0.45]].map(([r, d, off]) => turn(r, t, s * d, off)));
      }
    }
  }
  disc(BRIGHT, 0.12, 1);
  disc(IRON, 0.085, 1.02);
};

function wheelsOf(pen, lod, skin) {
  if (!lod) {
    for (const [axle, low, deep] of [[[FRONT, true, false], 0.2, 0.45], [[REAR, false, false], 0.235, 0.27]]) wheels(pen, 0, { axles: [axle], r: R, tyre: 0.215, wide: 0.88, half: HALF, cap: alloy, up: 0.073, low, skin, deep, cover: null });
    return;
  }
  // Further away they stand out a little from the painted arches, with a dark ground and five spokes.
  for (const [x, steers] of [[FRONT, true], [REAR, false]]) for (const s of [-1, 1]) {
    const out = HALF + [0, 0.012, 0.04][lod], n = lod === 1 ? 9 : 6, face = (r, far, k = n) => Array.from({ length: k }, (_, i) => [x + Math.cos(((i + 0.5) / k) * Math.PI * 2) * r, R + Math.sin(((i + 0.5) / k) * Math.PI * 2) * r, s * (out + far)]);
    wheel(pen, lod, x, s * (out - 0.1075), R, 0.215, s, steers);
    pen.part(steers ? PART.front : PART.rear, x, R, s * (out - 0.1075));
    if (lod === 2) pen.look({ hex: 0x6c7276, kind: K.metal }, face(R * 0.68, 0.015), [0, 0, s]);
    else {
      pen.look(BRIGHT, face(R * 0.72, 0.002), [0, 0, s]);
      pen.look(DEPTH, face(R * 0.66, 0.006), [0, 0, s]);
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * Math.PI * 2 + 0.31, at = (r, d) => [x + Math.cos(t) * r - Math.sin(t) * d, R + Math.sin(t) * r + Math.cos(t) * d, s * (out + 0.01)];
        pen.look(BRIGHT, [at(-0.02, 0.014), at(-0.02, -0.014), at(0.215, -0.024), at(0.215, 0.024)], [0, 0, s]);
      }
    }
    pen.part(PART.body);
  }
}

// ---------- the inside ----------

// The walls and the ceiling as one sees them from the seats: the body of the middle form, a little smaller. Its openings for the windows end a little before the edge of the glass,
// so that one does not see past them.
const OPEN = {
  front: whole([[0, 1.358], [0.493, 1.345], [0.531, 1.322], [0.625, 1.077], [0.612, 1.064], [0, 1.039]]),
  rear: whole([[0, 1.357], [0.458, 1.341], [0.479, 1.299], [0.499, 1.18], [0.482, 1.167], [0, 1.176]]),
  sides: [
    [[0.755, 1.015], [0.595, 1.139], [0.396, 1.243], [0.197, 1.317], [-0.125, 1.367], [-0.052, 1.057]],
    [[-0.284, 1.067], [-0.312, 1.231], [-0.312, 1.372], [-0.603, 1.367], [-0.917, 1.34], [-0.954, 1.228], [-0.96, 1.09]],
    [[-1.04, 1.306], [-1.234, 1.206], [-1.38, 1.114], [-1.17, 1.095], [-1.091, 1.214]],
  ],
};
function lining(pen) {
  const room = hull(1, true), walls = matt(0x55585a), ceiling = matt(0x8e9090); // without light: after dark the lamps inside are off
  for (const side in OPEN) room.cut(side, OPEN[side], null);
  room.cut('sides', [rect(-9, -0.957, 0, 0.73), rect(0.9, 9, 0, 0.9), rect(0.94, 9, 0.8, 1.1)], null); // none at the wheels and before the dashboard
  room.inner = room.faces.filter(({ box: [x0, x1] }) => x1 < 1.3 && x0 > -1.95).map((f) => ({ ...f, mat: f.to[1] > 0.8 && f.box[2] > 1.15 ? ceiling : walls }));
  room.faces = [];
  room.draw(pen, { lining: walls, deep: 0.012, up: 2 });
  // Beside the rear seat: the box over the wheel, and the wall behind it.
  for (const s of [-1, 1]) {
    const [low, high] = [[0.29, 0.87, 0.85], [0.75, 0.886, 0.862]].map(([y, a, b]) => [[-0.945, 0.6], [-0.945, a], [-1.4, b], [-1.4, 0.6]].map(([x, z]) => [x, y, s * z]));
    pen.look(walls, high, [0, 1, 0]);
    pen.look(walls, [low[0], low[1], high[1], high[0]], [1, 0, 0]);
    pen.look(walls, [low[0], low[3], high[3], high[0]], [0, 0, -s]);
    pen.look(walls, [[-1.22, 0.75, s * 0.55], [-1.22, 0.75, s * 0.87], [-1.22, 1, s * 0.8], [-1.22, 1, s * 0.55]], [1, 0, 0]);
  }
}

function insideOf(pen) {
  lining(pen);
  cabin(pen, { from: -1.5, to: 0.8, half: 0.79, floor: 0.3, dash: [0.42, 0.98], rows: [[-0.28, [[0.36, 0.5], [-0.36, 0.5]]], [-1.1, [[0, 1.19]]]], rest: 0.92, sits: { x: -0.24, z: 0.36, head: 1.2 } });
  const dull = { hex: 0x2a2c30, kind: K.inside };
  const shelf = [[-1.2, 0.99, 0.81], [-1.5, 1.046, 0.705], [-1.7, 1.084, 0.605], [-1.8, 1.11, 0.42]];
  pen.look(dull, [...shelf, ...[...shelf].reverse().map(([x, y, z]) => [x, y, -z])], [0, 1, 0]); // the shelf behind the seats rises to the rear window
  pen.look({ hex: 0x1b1d20, kind: K.inside }, [[0.76, 0.977, -0.785], [0.76, 0.977, 0.785], [0.92, 0.986, 0.765], [1.03, 0.992, 0.7], [1.03, 0.992, -0.7], [0.92, 0.986, -0.765]], [0, 1, 0]); // the dashboard goes on to the glass, narrower
  pen.box(GAP, 0.4, 0.43, 1.275, 1.335, -0.12, 0.12, 'xXyzZ'); // the mirror
  // The sign that makes it a taxi: lamps on a black board, on the dashboard left of the middle.
  pen.box(GAP, 0.695, 0.717, 1.01, 1.15, -0.48, -0.15, 'xXYzZ');
  flatly(pen, light(AMBER, 0.6), display('front', 'TEKSI', [-0.315, 1.067], 0.068, 0.0112, { middle: true }), () => 0.72, 1);
}

export const madani = {
  id: 'madani', name: 'Teksi Madani, Proton S70', length: 4.602, width: 1.809, height: 1.466, radius: R, front: FRONT, rear: REAR, wheelbase: 2.627, colors: [[0xffffff, 1]], leans: false,
  eye: { x: 0.02, y: 1.18, z: 0.36 }, make: car,
};
