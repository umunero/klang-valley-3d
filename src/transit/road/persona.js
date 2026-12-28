// The city taxi of Kuala Lumpur: a Proton Persona of the first generation (2007 to 2016), red with a white bonnet and a white roof. Measured on four photos at once: a red one from the
// front left (its colours are these here), a red one with a blue bonnet from the front right, a green one from the left and one more in a rank.
// No photo shows it from behind. From the sides one sees how high the boot is, where the tail lamps end and the joints of the bumper; the rest of the rear is guessed and plain. So is the
// inside. The stickers are those of the green one, without names and numbers. Where the emblem of the maker is, there is a plain disc.

import { K, PART } from '../../life/carshapes.js';
import { HEAD, LEFT, METAL, RIGHT, RUBBER, SILVER, STOP, cabin, dark, lamp, line, matt, paint, plate, tinted, wheels } from './fittings.js';
import { word } from './letters.js';
import { Skin, at, both, grown, rect, round, whole } from './skin.js';

const FRONT = 1.402, REAR = -1.198, R = 0.303; // the axles and the wheels
const RED = paint(0xb8161b), WHITE = paint(0xe6e7e7), BLACK = dark(), GAP = matt(0x15171a), CLEAR = tinted(0x1a2226, 0.2), SMOKE = tinted(0x10161a, 0.42);

// ---------- the body ----------

// The kit makes a body out of level rings, but the lines of a car rise and fall. So every ring is told here by its corners, [x, y, z] on the right half, from the middle of the front to the
// middle of the rear. The edges of the colours, the gaps of the doors and the gutter run along these rings and corners: there nothing has to be cut.
const BODY = [
  [[2.14, 0.19, 0], [2.13, 0.19, 0.27], [2.1, 0.185, 0.34], [2.04, 0.17, 0.5], [1.95, 0.16, 0.63], [1.84, 0.16, 0.735], [1.712, 0.17, 0.787], [1.39, 0.18, 0.8], [0.93, 0.183, 0.802], [0.3, 0.19, 0.81], [-0.2, 0.2, 0.812], [-0.838, 0.213, 0.805], [-1.22, 0.24, 0.8], [-1.584, 0.287, 0.795], [-1.872, 0.331, 0.715], [-2.015, 0.32, 0.595], [-2.11, 0.305, 0.33], [-2.13, 0.305, 0]],
  [[2.205, 0.25, 0], [2.195, 0.25, 0.272], [2.15, 0.245, 0.345], [2.085, 0.25, 0.505], [1.99, 0.255, 0.65], [1.875, 0.255, 0.75], [1.712, 0.26, 0.803], [1.39, 0.265, 0.828], [0.93, 0.27, 0.83], [0.3, 0.275, 0.838], [-0.18, 0.28, 0.84], [-0.838, 0.295, 0.835], [-1.22, 0.33, 0.83], [-1.584, 0.385, 0.814], [-1.9, 0.41, 0.735], [-2.06, 0.405, 0.585], [-2.185, 0.4, 0.33], [-2.205, 0.4, 0]],
  [[2.228, 0.37, 0], [2.218, 0.37, 0.272], [2.168, 0.375, 0.342], [2.113, 0.375, 0.505], [2.03, 0.37, 0.645], [1.9, 0.365, 0.752], [1.712, 0.36, 0.813], [1.39, 0.35, 0.842], [0.921, 0.338, 0.844], [0.3, 0.324, 0.852], [-0.165, 0.322, 0.853], [-0.838, 0.37, 0.85], [-1.22, 0.44, 0.846], [-1.584, 0.5, 0.829], [-1.905, 0.52, 0.755], [-2.055, 0.515, 0.615], [-2.213, 0.51, 0.33], [-2.233, 0.51, 0]],
  [[2.2385, 0.47, 0], [2.226, 0.47, 0.268], [2.172, 0.47, 0.338], [2.117, 0.47, 0.505], [2.035, 0.47, 0.645], [1.905, 0.47, 0.752], [1.72, 0.48, 0.818], [1.39, 0.51, 0.849], [0.922, 0.53, 0.851], [0.3, 0.53, 0.861], [-0.167, 0.53, 0.863], [-0.8, 0.55, 0.862], [-1.22, 0.57, 0.857], [-1.6, 0.6, 0.838], [-1.905, 0.62, 0.768], [-2.06, 0.63, 0.638], [-2.216, 0.65, 0.33], [-2.2385, 0.65, 0]],
  [[2.212, 0.53, 0], [2.2, 0.535, 0.262], [2.157, 0.55, 0.332], [2.1, 0.553, 0.49], [2.01, 0.57, 0.63], [1.9, 0.59, 0.73], [1.72, 0.61, 0.808], [1.39, 0.66, 0.848], [0.927, 0.7, 0.856], [0.3, 0.715, 0.859], [-0.172, 0.725, 0.86], [-0.8, 0.74, 0.86], [-1.22, 0.745, 0.856], [-1.6, 0.745, 0.84], [-1.92, 0.745, 0.725], [-2.06, 0.745, 0.585], [-2.18, 0.75, 0.33], [-2.2, 0.75, 0]],
  [[2.157, 0.656, 0], [2.132, 0.656, 0.286], [2.102, 0.672, 0.336], [2.063, 0.674, 0.455], [1.946, 0.716, 0.609], [1.902, 0.72, 0.668], [1.72, 0.72, 0.776], [1.39, 0.775, 0.828], [0.906, 0.81, 0.829], [0.3, 0.84, 0.843], [-0.172, 0.863, 0.847], [-0.8, 0.888, 0.84], [-1.165, 0.903, 0.826], [-1.55, 0.91, 0.815], [-1.87, 0.9, 0.745], [-2.035, 0.905, 0.605], [-2.148, 0.91, 0.33], [-2.166, 0.91, 0]],
  [[2.07, 0.745, 0], [2.055, 0.742, 0.2], [2.02, 0.735, 0.41], [1.96, 0.748, 0.5], [1.89, 0.76, 0.6], [1.82, 0.775, 0.692], [1.68, 0.79, 0.74], [1.38, 0.843, 0.772], [0.874, 0.872, 0.772], [0.3, 0.89, 0.792], [-0.185, 0.91, 0.797], [-0.8, 0.935, 0.795], [-1.168, 0.952, 0.787], [-1.57, 0.965, 0.768], [-1.885, 0.985, 0.7], [-2.012, 1, 0.572], [-2.115, 1.012, 0.32], [-2.135, 1.016, 0]],
  [[1.85, 0.835, 0], [1.835, 0.832, 0.25], [1.8, 0.817, 0.497], [1.74, 0.818, 0.57], [1.67, 0.82, 0.64], [1.6, 0.829, 0.709], [1.46, 0.846, 0.738], [1.15, 0.87, 0.759], [0.5, 0.907, 0.765], [0.2, 0.924, 0.757], [-0.208, 0.947, 0.75], [-0.8, 0.975, 0.751], [-1.15, 0.996, 0.75], [-1.55, 1, 0.72], [-1.87, 1.027, 0.658], [-2.004, 1.045, 0.563], [-2.115, 1.06, 0.31], [-2.14, 1.064, 0]],
  [[1.5, 0.907, 0], [1.49, 0.905, 0.25], [1.47, 0.898, 0.42], [1.44, 0.884, 0.604], [1.39, 0.876, 0.66], [1.33, 0.867, 0.713], [1.17, 0.878, 0.738], [0.95, 0.89, 0.759], [0.5, 0.907, 0.765], [0.2, 0.924, 0.757], [-0.208, 0.947, 0.75], [-0.8, 0.975, 0.751], [-1.15, 0.996, 0.75], [-1.5, 1.025, 0.71], [-1.72, 1.042, 0.645], [-1.8, 1.064, 0.53], [-1.86, 1.077, 0.3], [-1.88, 1.08, 0]],
  [[1.17, 0.934, 0], [1.165, 0.933, 0.25], [1.145, 0.93, 0.43], [1.095, 0.926, 0.56], [1.04, 0.923, 0.64], [0.975, 0.915, 0.701], [0.83, 0.936, 0.742], [0.7, 0.902, 0.767], [0.5, 0.907, 0.765], [0.2, 0.924, 0.757], [-0.208, 0.947, 0.75], [-0.8, 0.975, 0.751], [-1.15, 0.996, 0.75], [-1.42, 1.04, 0.71], [-1.555, 1.077, 0.635], [-1.64, 1.082, 0.565], [-1.7, 1.088, 0.3], [-1.715, 1.09, 0]],
  [[1.005, 1.02, 0], [1, 1.019, 0.22], [0.988, 1.017, 0.33], [0.962, 1.014, 0.44], [0.9, 1.011, 0.56], [0.796, 1.008, 0.67], [0.739, 1.004, 0.709], [0.643, 1.019, 0.706], [0.36, 1.12, 0.683], [0.15, 1.135, 0.687], [-0.22, 1.15, 0.684], [-0.76, 1.15, 0.693], [-1.165, 1.088, 0.71], [-1.32, 1.11, 0.694], [-1.475, 1.13, 0.59], [-1.495, 1.14, 0.553], [-1.565, 1.152, 0.29], [-1.583, 1.156, 0]],
  [[0.75, 1.15, 0], [0.744, 1.149, 0.2], [0.732, 1.147, 0.3], [0.706, 1.144, 0.4], [0.655, 1.142, 0.505], [0.57, 1.141, 0.614], [0.516, 1.15, 0.655], [0.36, 1.195, 0.641], [0.147, 1.29, 0.606], [0, 1.323, 0.598], [-0.255, 1.341, 0.582], [-0.66, 1.323, 0.597], [-0.96, 1.246, 0.66], [-1.21, 1.2, 0.647], [-1.32, 1.21, 0.583], [-1.342, 1.225, 0.515], [-1.387, 1.24, 0.27], [-1.405, 1.244, 0]],
  [[0.53, 1.243, 0], [0.527, 1.242, 0.19], [0.516, 1.241, 0.285], [0.491, 1.24, 0.38], [0.456, 1.239, 0.475], [0.416, 1.241, 0.577], [0.35, 1.249, 0.613], [0.16, 1.316, 0.575], [0, 1.352, 0.567], [-0.13, 1.367, 0.562], [-0.272, 1.372, 0.562], [-0.68, 1.348, 0.578], [-0.984, 1.259, 0.641], [-1.075, 1.27, 0.62], [-1.155, 1.285, 0.556], [-1.193, 1.3, 0.475], [-1.228, 1.316, 0.25], [-1.245, 1.32, 0]],
  [[0.303, 1.321, 0], [0.303, 1.32, 0.18], [0.303, 1.319, 0.265], [0.304, 1.318, 0.355], [0.307, 1.315, 0.45], [0.309, 1.306, 0.555], [0.18, 1.356, 0.544], [0.07, 1.379, 0.533], [-0.05, 1.396, 0.524], [-0.16, 1.403, 0.52], [-0.3, 1.406, 0.522], [-0.62, 1.398, 0.526], [-0.8, 1.382, 0.529], [-0.93, 1.36, 0.53], [-1.03, 1.338, 0.525], [-1.06, 1.345, 0.44], [-1.085, 1.362, 0.24], [-1.09, 1.372, 0]],
  [[0.17, 1.373, 0], [0.168, 1.372, 0.14], [0.165, 1.371, 0.2], [0.16, 1.369, 0.27], [0.14, 1.37, 0.34], [0.11, 1.373, 0.41], [0.06, 1.385, 0.43], [0, 1.398, 0.42], [-0.08, 1.41, 0.41], [-0.17, 1.419, 0.4], [-0.3, 1.424, 0.4], [-0.55, 1.422, 0.4], [-0.74, 1.408, 0.4], [-0.84, 1.394, 0.4], [-0.9, 1.385, 0.37], [-0.93, 1.388, 0.28], [-0.945, 1.392, 0.15], [-0.95, 1.393, 0]],
  [[-0.02, 1.411, 0], [-0.02, 1.411, 0], [-0.02, 1.411, 0], [-0.02, 1.411, 0], [-0.02, 1.411, 0], [-0.02, 1.411, 0], [-0.05, 1.415, 0], [-0.1, 1.42, 0], [-0.16, 1.427, 0], [-0.22, 1.432, 0], [-0.32, 1.436, 0], [-0.53, 1.436, 0], [-0.68, 1.431, 0], [-0.75, 1.426, 0], [-0.79, 1.423, 0], [-0.79, 1.423, 0], [-0.79, 1.423, 0], [-0.79, 1.423, 0]],
];
const BELT = 9, EDGE = 13; // rings where the light breaks: the foot of the windows and the edge of the roof
// Which corners and rings each form has, and into how many pieces the round parts between two corners are cut.
const FORMS = [
  { corners: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17], steps: { 3: 2, 4: 2, 5: 2, 13: 2, 14: 2 }, rings: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  { corners: [0, 1, 2, 4, 5, 6, 7, 8, 10, 12, 13, 14, 15, 17], steps: {}, rings: [0, 2, 3, 5, 6, 7, 9, 11, 13, 15] },
  { corners: [0, 3, 5, 7, 10, 13, 14, 15, 17], steps: {}, rings: [0, 3, 5, 7, 9, 13, 15] },
];
// Fields of the net with a colour of their own: from ring to ring, from corner to corner.
const BONNET = [5, 9, 0, 5], ROOF = [13, 15, 0, 17], SCREEN = [9, 13, 0, 5], SUNSTRIP = [12, 13, 0, 5], REARSCREEN = [9, 13, 15, 17];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], long = (a) => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const other = ([x, y, z]) => [x, y, -z];

// One half of a ring with more points where it is round: a smooth line through its corners. straight: the parts that stay straight.
function smooth(points, pieces, straight = []) {
  const all = [other(points[1]), ...points, other(points.at(-2))], part = (i) => sub(all[i + 1], all[i]);
  // The direction of the line in a corner, for one metre of it.
  const way = (i) => { const a = part(i - 1), b = part(i), l = long(a) || 1, m = long(b) || 1; return a.map((v, k) => ((v / l) * m + (b[k] / m) * l) / (l + m)); };
  return points.flatMap((p, i) => {
    const n = pieces[i] ?? 1, out = [p];
    if (n < 2) return out;
    const q = points[i + 1], d = sub(q, p), l = long(d), s = way(i + 1), t = way(i + 2);
    for (let j = 1; j < n; j++) { const u = j / n; out.push(p.map((v, k) => (straight.includes(i) ? v + d[k] * u : (2 * u ** 3 - 3 * u * u + 1) * v + (u ** 3 - 2 * u * u + u) * l * s[k] + (3 * u * u - 2 * u ** 3) * q[k] + (u ** 3 - u * u) * l * t[k]))); }
    return out;
  });
}

// The skin of the car, with these rings in place of the kit's own.
class Shell extends Skin {
  // bend: pieces that meet at a smaller angle look the same way at their common corners.
  constructor(mat, lod, bend = [0.82, 0.7, 0.4][lod]) {
    super({ ends: [-1, 1], side: [[0, 1], [1, 1]], front: [[0, 0], [1, 0]], rear: [[0, 0], [1, 0]] }, mat, lod);
    const { corners, steps, rings } = FORMS[lod], half = rings.map((r) => smooth(corners.map((c) => BODY[r][c]), corners.map((c) => steps[c]), r < BELT ? [] : [5, 14])), m = half[0].length;
    const from = corners.flatMap((c, i) => Array(i < corners.length - 1 ? steps[c] ?? 1 : 1).fill(i)); // the corner before every point of a ring
    // Once around it: the right side forwards, the left side backwards.
    const grid = half.map((ring) => [...[...ring].reverse(), ...ring.slice(1, -1).map(other)]), n = grid[0].length;
    const cells = [], meet = new Map(), place = (p, above) => `${p.map((v) => Math.round(v * 2e4)).join()}${above ? '+' : ''}`;
    for (let k = 1; k < grid.length; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, above = rings[k - 1] === BELT || rings[k - 1] === EDGE, at = [[k - 1, i], [k - 1, j], [k, j], [k, i]].map(([r, c], e) => ({ p: grid[r][c], key: place(grid[r][c], above && e < 2) }));
      const real = at.filter((v, e) => long(sub(v.p, at[(e + 1) % 4].p)) > 1e-4), column = from[i < m - 1 ? m - 2 - i : i - m + 1];
      if (real.length < 3) continue;
      let parts = [real];
      if (real.length === 4) {
        // Two triangles, folded outwards.
        const [a, b, c, d] = real.map((v) => v.p), to = cross(sub(c, a), sub(d, b)), bulge = dot(to, a.map((v, e) => v + c[e] - b[e] - d[e])) / long(to);
        if (Math.abs(bulge) > 4e-4) parts = bulge > 0 ? [[real[0], real[1], real[2]], [real[0], real[2], real[3]]] : [[real[0], real[1], real[3]], [real[1], real[2], real[3]]];
      }
      for (const part of parts) {
        const [a, b, c, d] = part.map((v) => v.p), size = d ? cross(sub(c, a), sub(d, b)) : cross(sub(b, a), sub(c, a));
        if (long(size) < 1e-8) continue;
        const cell = { part, size, to: unit(size), field: [rings[k - 1], rings[k], corners[column], corners[column + 1]] };
        cells.push(cell);
        for (const { key } of part) { if (!meet.has(key)) meet.set(key, []); meet.get(key).push(cell); }
      }
    }
    this.base = cells.map(({ part, to, field }, cell) => {
      const ring = part.map(({ p, key }) => ({ p, n: unit(meet.get(key).reduce((s, o) => (dot(o.to, to) > bend ? s.map((v, e) => v + o.size[e]) : s), [0, 0, 0])) }));
      return { ring, to, mat, cell, field, box: [0, 1, 2].flatMap((e) => [Math.min(...part.map(({ p }) => p[e])), Math.max(...part.map(({ p }) => p[e]))]) };
    });
    this.faces = [...this.base];
    this.inner = []; // room() makes the inside
    this.floor = half[0];
    // Every point of the right half with the direction in which the skin looks there, for the seams.
    Object.assign(this, { rings, corners, from, net: half.map((ring) => ring.map((p) => ({ p, n: unit([...(meet.get(place(p, false)) ?? []), ...(meet.get(place(p, true)) ?? [])].reduce((v, { size }) => v.map((w, e) => w + size[e]), [0, 0, 0])) }))) });
  }

  // Gives a field of the net another colour. What was cut out of it before is filled again.
  fill([r0, r1, c0, c1], mat) {
    const has = ({ field: [a, b, c, d] }) => a >= r0 && b <= r1 && c >= c0 && d <= c1;
    this.faces = [...this.faces.filter((f) => !has(this.base[f.cell])), ...this.base.filter(has).map((f) => ({ ...f, mat }))];
    if (mat.see) this.inner = this.inner.filter((f) => !has(this.base[f.cell]));
    return this;
  }

  // A strip along lines of the net, on both sides of the car. path: places in the net, [ring, corner]; from one to the next it follows the ring or the corner. wide: how far it reaches to both sides.
  seam(path, wide, mat, out = 0.003) {
    const column = (c) => this.from.indexOf(this.corners.indexOf(c)), points = [], add = (r, c) => { const at = this.net[r][c]; if (!points.length || long(sub(at.p, points.at(-1).p)) > 1e-3) points.push(at); };
    path.forEach(([ring, corner], i) => {
      const r = this.rings.indexOf(ring), c = column(corner), [q, b] = i ? [this.rings.indexOf(path[i - 1][0]), column(path[i - 1][1])] : [r, c];
      for (let k = q === r ? b : q, to = q === r ? c : r, step = Math.sign(to - k); ; k += step) { if (q === r) add(r, k); else add(k, c); if (k === to) break; }
    });
    const edge = points.map(({ p, n }, i) => { const b = unit(cross(n, sub(points[Math.min(i + 1, points.length - 1)].p, points[Math.max(i - 1, 0)].p))); return [-1, 1].map((e) => p.map((v, k) => v + b[k] * e * wide + n[k] * out)); });
    for (let i = 1; i < points.length; i++) {
      const pts = [edge[i - 1][0], edge[i][0], edge[i][1], edge[i - 1][1]], ns = [points[i - 1].n, points[i].n, points[i].n, points[i - 1].n];
      const ahead = dot(cross(sub(pts[2], pts[0]), sub(pts[3], pts[1])), ns[0]) > 0, [a, b] = ahead ? [pts, ns] : [pts.reverse(), ns.reverse()];
      this.laid.push({ mat, pts: a, ns: b, uv: null }, { mat, pts: a.map(other).reverse(), ns: b.map(other).reverse(), uv: null });
    }
  }

  // Lays things on one of its corners, as seen from there: for this the whole car is turned.
  corner(turn, work) {
    const c = Math.cos(turn), s = Math.sin(turn), way = ([x, y, z], k) => [x * c - z * s * k, y, x * s * k + z * c], { base } = this, first = this.laid.length;
    this.base = base.map((f) => {
      const ring = f.ring.map(({ p, n }) => ({ p: way(p, 1), n: way(n, 1) }));
      return { ...f, ring, to: way(f.to, 1), box: [0, 1, 2].flatMap((e) => [Math.min(...ring.map(({ p }) => p[e])), Math.max(...ring.map(({ p }) => p[e]))]) };
    });
    work();
    this.base = base;
    this.laid = this.laid.map((l, i) => (i < first ? l : { ...l, pts: l.pts.map((p) => way(p, -1)), ns: l.ns.map((n) => way(n, -1)) }));
  }
}

// ---------- what is cut into it and laid on it ----------

// The front: [z, y], the right half or the right one of two.
const LAMP = [[0.697, 0.672], [0.693, 0.688], [0.682, 0.704], [0.667, 0.713], [0.588, 0.714], [0.539, 0.708], [0.47, 0.688], [0.426, 0.654], [0.384, 0.597], [0.383, 0.58], [0.394, 0.574], [0.53, 0.578], [0.569, 0.562], [0.604, 0.557], [0.631, 0.565], [0.669, 0.6], [0.692, 0.633]];
const BOWL = [[0.567, 0.686], [0.567, 0.663], [0.576, 0.637], [0.601, 0.601], [0.628, 0.581], [0.642, 0.58], [0.668, 0.603], [0.685, 0.622], [0.684, 0.642], [0.668, 0.681], [0.636, 0.696], [0.585, 0.701]]; // of the main lamp
const TIP = [[0.384, 0.581], [0.385, 0.597], [0.404, 0.626], [0.426, 0.652], [0.436, 0.617], [0.442, 0.578]]; // the inner end of the lamp: here it blinks
const GRILLE = whole([[0, 0.656], [0.283, 0.652], [0.272, 0.625], [0.253, 0.59], [0.222, 0.552], [0.183, 0.527], [0.12, 0.516], [0, 0.511]]);
const WING = whole([[0, 0.634], [0.069, 0.63], [0.166, 0.636], [0.276, 0.641], [0.262, 0.621], [0.166, 0.619], [0.069, 0.614], [0.038, 0.604], [0, 0.6]]); // the chrome bar of the grille
const FOG = [[0.341, 0.378], [0.348, 0.234], [0.443, 0.247], [0.547, 0.27], [0.586, 0.295], [0.621, 0.337], [0.64, 0.372], [0.625, 0.381]];
const INTAKE = whole([[0, 0.378], [0.268, 0.378], [0.268, 0.268], [0.252, 0.25], [0.225, 0.241], [0, 0.238]]);
const PANE = whole([[0, 1.27], [0.523, 1.27], [0.553, 1.196], [0.577, 1.141], [0.606, 1.087], [0.638, 1.033], [0.66, 0.986], [0.645, 0.963], [0.5, 0.958], [0.25, 0.963], [0, 0.965]]);
const PANEREAR = whole([[0, 1.345], [0.24, 1.338], [0.4, 1.322], [0.436, 1.3], [0.49, 1.2], [0.52, 1.135], [0.505, 1.12], [0.25, 1.125], [0, 1.127]]);
// The sides: [x, y]. The black round the windows, and the glass in it.
const FRAMES = [
  [[-0.127, 0.9424], [-0.146, 1.03], [-0.177, 1.18], [-0.208, 1.3345], [0, 1.32], [0.146, 1.2865], [0.358, 1.1925], [0.64, 1.0175], [0.691, 0.988], [0.735, 0.957], [0.764, 0.933], [0.773, 0.9135], [0.76, 0.904], [0.7, 0.902], [0.5, 0.907], [0.2, 0.924]],
  [[-0.261, 0.9495], [-0.287, 1.13], [-0.308, 1.3355], [-0.66, 1.3198], [-0.958, 1.2435], [-1.03, 1.208], [-1.1, 1.163], [-1.122, 1.135], [-1.133, 1.102], [-1.118, 1.045], [-1.095, 1.016], [-1.05, 0.99], [-0.8, 0.975]],
];
const PANES = [
  [[-0.142, 0.965], [-0.162, 1.05], [-0.213, 1.315], [0, 1.299], [0.135, 1.269], [0.35, 1.175], [0.6, 1.021], [0.6, 0.925], [0.3, 0.936], [0.1, 0.948]],
  [[-0.28, 0.971], [-0.325, 1.315], [-0.65, 1.299], [-0.822, 1.258], [-0.822, 0.997]],
  [[-0.84, 0.999], [-0.872, 1.085], [-0.897, 1.238], [-0.95, 1.223], [-1.015, 1.188], [-1.075, 1.145], [-1.1, 1.1], [-1.097, 1.055], [-1.075, 1.017], [-1.04, 1.008]],
];
// The same from inside, simpler, and a little smaller: so no light falls past the edges of the glass.
const INSIDE = {
  front: whole([[0, 1.312], [0.5, 1.3], [0.505, 1.27], [0.535, 1.19], [0.6, 1.07], [0.643, 0.986], [0.63, 0.972], [0, 0.974]]),
  rear: whole([[0, 1.336], [0.24, 1.33], [0.392, 1.314], [0.48, 1.2], [0.51, 1.14], [0.5, 1.13], [0, 1.136]]),
  sides: [
    [[-0.134, 0.973], [-0.203, 1.305], [0, 1.289], [0.13, 1.259], [0.345, 1.166], [0.59, 1.016], [0.59, 0.933]],
    [[-0.288, 0.98], [-0.331, 1.305], [-0.65, 1.289], [-0.81, 1.249], [-0.81, 1.006]],
    [[-0.85, 1.008], [-0.903, 1.226], [-1.01, 1.18], [-1.088, 1.1], [-1.068, 1.024]],
  ],
};
const ARCHES = [
  [[1.79, 0.1], [1.79, 0.15], [1.757, 0.19], [1.745, 0.223], [1.73, 0.29], [1.712, 0.365], [1.686, 0.435], [1.626, 0.535], [1.565, 0.59], [1.48, 0.628], [1.385, 0.643], [1.29, 0.634], [1.2, 0.602], [1.11, 0.525], [1.05, 0.42], [1.015, 0.335], [0.978, 0.18], [0.97, 0.1]],
  [[-0.838, 0.1], [-0.842, 0.256], [-0.866, 0.366], [-0.927, 0.483], [-1.024, 0.586], [-1.126, 0.632], [-1.225, 0.645], [-1.325, 0.632], [-1.421, 0.587], [-1.507, 0.513], [-1.553, 0.46], [-1.572, 0.4], [-1.572, 0.355], [-1.557, 0.325], [-1.546, 0.285], [-1.54, 0.1]],
];
// The gaps round the front door, between the doors and beside the lid of the boot, along the net; those under the front door and behind the rear door are told by [x, y].
const DOORS = [[3, 8], [6, 8]], PILLAR = [[9, 6], [12, 6], [12, 11]], BETWEEN = [[12, 10], [2, 10]], LID = [[9, 15], [6, 15]];
const UNDERDOOR = [[0.922, 0.533], [0.9185, 0.345], [0.908, 0.32], [0.885, 0.301], [0.85, 0.2945], [0.7, 0.296], [0.42, 0.303], [0.1, 0.3125], [-0.165, 0.3215]];
const REARDOOR = [[-0.68, 1.3495], [-0.79, 1.335], [-0.86, 1.316], [-0.93, 1.289], [-1.0, 1.254], [-1.06, 1.226], [-1.119, 1.195], [-1.158, 1.142], [-1.17, 1.087], [-1.163, 1.042], [-1.15, 1.0], [-1.136, 0.948], [-1.119, 0.917], [-1.091, 0.874], [-1.052, 0.818], [-0.986, 0.737], [-0.895, 0.614], [-0.809, 0.497], [-0.716, 0.373], [-0.662, 0.342], [-0.607, 0.326], [-0.165, 0.321]];
// The tail lamp as seen from the corner of the car: only its front end is on a photo.
const TAILLAMP = [[-0.94, 1.0], [-0.857, 0.985], [-0.735, 0.955], [-0.685, 0.93], [-0.666, 0.896], [-0.754, 0.849], [-0.858, 0.815], [-0.95, 0.797], [-1.09, 0.79], [-1.115, 0.81], [-1.105, 0.99], [-1.085, 1.004]];

const GLASS = { hex: 0x6f1013, kind: K.tail }, REFLECTOR = { hex: 0x7c1a17, kind: K.metal }, DEEP = paint(0x74090d), BRIGHT = paint(0xdc5257);
const GREY = matt(0x3c4145), LENS = dark(0x81898e), FRAME = matt(0x2b2e31), NOTE = matt(0xe4e6e4), INK = matt(0x131517), SHADE = paint(0xc3c6c8), YELLOW = matt(0xe0ad12), NOTICE = matt(0xa8231f);
const ALLOY = { hex: 0xb0b2b3, kind: K.metal }, SHADED = { hex: 0x7d8184, kind: K.metal }, CLOTH = { hex: 0x33363a, kind: K.inside }, CEILING = { hex: 0x9a9b98, kind: K.inside }, LINING = matt(0x5a5c5e);

function taxi(pen, lod) {
  const near = !lod, skin = new Shell(RED, lod), out = near ? 0.006 : 0.018, over = near ? 0.009 : 0.03;
  skin.fill(BONNET, WHITE).fill(ROOF, WHITE).fill(SCREEN, BLACK).fill(REARSCREEN, BLACK);
  skin.cut('sides', FRAMES, BLACK);
  if (near) {
    skin.cut('front', PANE, CLEAR);
    skin.fill(SUNSTRIP, tinted(0x10161a, 0.72));
    skin.cut('rear', PANEREAR, SMOKE);
    skin.cut('sides', PANES, SMOKE);
  }
  skin.cut('sides', lod < 2 ? ARCHES : [FRONT, REAR].map((x) => [[0.37, 0.1], [0.34, 0.42], [0.2, 0.62], [-0.2, 0.62], [-0.34, 0.42], [-0.37, 0.1]].map(([a, y]) => [x + a, y])), near ? null : GAP);

  // The front.
  if (near) skin.lay('front', both(grown(LAMP, 0.012)), GAP, { out: 0.003 });
  skin.lay('front', both(LAMP), near ? LENS : HEAD, { out, uv: 'box' });
  skin.lay('front', GRILLE, GAP, { out });
  skin.lay('front', INTAKE, GAP, { out });
  if (lod < 2) {
    skin.lay('front', both(FOG), GAP, { out });
    skin.lay('front', WING, METAL, { out: over });
  }
  if (near) {
    for (const s of [-1, 1]) {
      const at = (ring) => ring.map(([z, y]) => [s * z, y]), row = (points, wide, mat, high = over) => line(skin, 'front', at(points), wide, mat, { out: high });
      skin.lay('front', at(grown(BOWL, 0.004)), METAL, { out: 0.008 });
      skin.lay('front', at(BOWL), HEAD, { out: 0.01, uv: 'box' });
      lamp(skin, 'front', s * 0.498, 0.634, 0.036, HEAD, { ring: METAL, n: 10, out: 0.008 });
      skin.lay('front', at(TIP), { hex: 0xb1b8bb, kind: s > 0 ? K.right : K.left }, { out: 0.008 });
      // The fog lamps stand in black panels with a few slots.
      row([[0.345, 0.303], [0.462, 0.306]], 0.012, FRAME);
      skin.lay('front', round(s * 0.516, 0.315, 0.057, 12), FRAME, { out: 0.012 });
      skin.lay('front', round(s * 0.516, 0.315, 0.045, 12), dark(), { out: 0.014 });
      for (const y of [0.33, 0.348, 0.364]) row([[0.578, y], [0.598 + (y - 0.33) * 0.9, y]], 0.006, GREY);
      row([[0.375, 0.668], [0.34, 0.638], [0.312, 0.61], [0.284, 0.56], [0.274, 0.5], [0.276, 0.4], [0.279, 0.24]], 0.005, DEEP, 0.003);
      // The soft fold in the bonnet.
      line(skin, 'top', [[2.08, 0.375], [1.99, 0.427], [1.88, 0.476], [1.76, 0.508], [1.53, 0.573], [1.41, 0.614], [1.25, 0.665]].map(([x, z]) => [x, s * z]), 0.007, SHADE);
      skin.lay('top', round(1.37, s * 0.295, 0.014, 6), GAP);
    }
    skin.seam([[5, 1], [5, 3]], 0.004, GAP);
    skin.seam([[5, 5], [9, 5]], 0.0045, GAP);
    line(skin, 'front', [[-0.29, 0.673], [-0.03, 0.678], [0, 0.684], [0.03, 0.678], [0.29, 0.673]], 0.005, SHADE);
    for (const [half, y, sag] of [[0.234, 0.59, 0.008], [0.19, 0.541, 0.002]]) line(skin, 'front', [[-half, y], [0, y - sag], [half, y]], 0.013, GREY, { out: 0.009 });
    // Where the emblem is: a plain disc.
    skin.lay('front', round(0, 0.613, 0.041, 12), METAL, { out: 0.013 });
    skin.lay('front', round(0, 0.613, 0.035, 12), GREY, { out: 0.015 });
    line(skin, 'front', [[-0.262, 0.307], [0.262, 0.307]], 0.012, FRAME, { out: 0.009 });
    for (let i = -2; i <= 2; i++) line(skin, 'front', [[i * 0.09, 0.245], [i * 0.09, 0.36]], 0.007, FRAME, { out: 0.009 });
    line(skin, 'front', [[-0.483, 0.415], [-0.531, 0.415], [-0.531, 0.463], [-0.483, 0.463]], 0.004, DEEP, { closed: true });
    skin.lay('front', rect(-0.263, 0.263, 0.355, 0.485, 0.008, 1), FRAME, { out: 0.014 });
    // The lower corners of the windscreen are round. Papers behind it.
    skin.lay('front', both([[0.699, 0.917], [0.684, 0.978], [0.668, 0.95], [0.645, 0.9345], [0.605, 0.9265], [0.64, 0.9245]]), RED);
    skin.lay('front', [[-0.582, 1.127], [-0.453, 1.137], [-0.421, 1.191], [-0.552, 1.186]], matt(0xa3262a));
    skin.lay('front', [[[-0.552, 1.14], [-0.473, 1.146], [-0.45, 1.182], [-0.532, 1.178]], [[-0.581, 1.086], [-0.507, 1.092], [-0.49, 1.119], [-0.567, 1.113]]], NOTE, { out: 0.005 });
  }
  plate(skin, 'front', PLATE, [0, 0.42], { high: 0.111, wide: 0.506, back: NOTE, ink: INK, out: near ? 0.018 : 0.03 });

  // The sides.
  if (near) {
    for (const path of [DOORS, PILLAR, BETWEEN, LID]) skin.seam(path, 0.0035, GAP);
    line(skin, 'sides', [[0.874, 0.872], [0.859, 0.897], [0.844, 0.919], [0.83, 0.936]], 0.007, GAP);
    for (const gap of [UNDERDOOR, REARDOOR]) line(skin, 'sides', gap, 0.007, GAP);
    line(skin, 'sides', [[-0.716, 0.374], [-0.848, 0.376]], 0.006, GAP);
    line(skin, 'sides', [[1.01, 0.346], [0.922, 0.346]], 0.006, GAP);
    line(skin, 'sides', [[0.875, 0.966], [0.861, 0.957], [0.815, 0.954]], 0.006, GAP);
    line(skin, 'sides', [[1.96, 0.612], [1.925, 0.588], [1.88, 0.578], [1.8, 0.581], [1.57, 0.582]], 0.007, GAP);
    line(skin, 'sides', [[2.03, 0.31], [1.96, 0.305], [1.865, 0.308], [1.71, 0.32]], 0.005, GAP);
    line(skin, 'sides', [[-1.363, 0.628], [-1.485, 0.658], [-1.591, 0.683], [-1.657, 0.717], [-1.744, 0.76], [-1.829, 0.802], [-1.926, 0.816]], 0.007, GAP);
    line(skin, 'sides', [[-1.585, 0.392], [-1.714, 0.403], [-1.862, 0.415]], 0.005, GAP);
    gutter(skin);
    // Strips along the doors, the hollows behind the handles, the flap of the tank.
    skin.lay('sides', [[0.79, 0.536], [0.81, 0.543], [0.82, 0.56], [0.8, 0.567], [-0.162, 0.596], [-0.162, 0.565]], RED, { out: 0.014 });
    skin.lay('sides', [[-0.176, 0.564], [-0.176, 0.5945], [-0.778, 0.621], [-0.765, 0.605], [-0.716, 0.591]], RED, { out: 0.014 });
    line(skin, 'sides', [[0.816, 0.561], [0.811, 0.544], [0.79, 0.535], [-0.162, 0.563]], 0.006, DEEP, { out: 0.015 });
    line(skin, 'sides', [[-0.176, 0.562], [-0.716, 0.589]], 0.006, DEEP, { out: 0.015 });
    line(skin, 'sides', [[0.8, 0.5655], [-0.162, 0.5945]], 0.005, BRIGHT, { out: 0.015 });
    line(skin, 'sides', [[-0.176, 0.593], [-0.775, 0.6195]], 0.005, BRIGHT, { out: 0.015 });
    for (const [x, y] of HANDLES) skin.lay('sides', round(x + 0.008, y - 0.001, 0.054, 10, 0.04), DEEP);
    line(skin, 'right', [[-1.4, 0.745], [-1.4, 0.88], [-1.53, 0.888], [-1.53, 0.748]], 0.005, GAP, { closed: true });
    lips(pen, skin);
  }
  if (lod < 2) stickers(skin, near);

  // The rear.
  for (const s of [-1, 1]) {
    skin.corner((s * Math.PI) / 4, () => {
      const at = (ring) => ring.map(([a, y]) => [s * a, y]), small = { ring: null, n: near ? 8 : 4, out: over };
      if (near) skin.lay('rear', at(grown(TAILLAMP, 0.008)), GAP);
      skin.lay('rear', at(TAILLAMP), GLASS, { out });
      if (lod === 2) return;
      lamp(skin, 'rear', s * -0.985, 0.92, 0.058, STOP, { ...small, n: near ? 12 : 6 });
      lamp(skin, 'rear', s * -0.885, 0.858, 0.03, s > 0 ? RIGHT : LEFT, small);
      lamp(skin, 'rear', s * -1.055, 0.838, 0.03, METAL, small);
    });
  }
  if (near) {
    skin.lay('rear', rect(-0.263, 0.263, 0.795, 0.925, 0.008, 1), FRAME, { out: 0.008 });
    line(skin, 'rear', [[-0.32, 0.943], [0.32, 0.943]], 0.018, DEEP);
    for (const s of [-1, 1]) line(skin, 'rear', [[s * 0.505, 1.0], [s * 0.505, 0.8], [s * 0.47, 0.755], [0, 0.752]], 0.007, GAP);
    skin.lay('rear', both(rect(0.5, 0.66, 0.468, 0.496, 0.006, 1)), REFLECTOR);
    line(skin, 'rear', [[-0.752, 0.415], [-0.6, 0.42], [0.6, 0.42], [0.752, 0.415]], 0.005, GAP);
  }
  plate(skin, 'rear', PLATE, [0, 0.86], { high: 0.111, wide: 0.506, back: NOTE, ink: INK, out: near ? 0.012 : 0.03 });

  skin.draw(pen);
  // The underside, a little above the lower edge.
  const under = skin.floor.filter((_, i, { length }) => !(i % 3) || i === length - 1).map(([x, y, z]) => [x, y + 0.03, z * 0.98]);
  for (let i = 1; i < under.length; i++) pen.look(GAP, [under[i - 1], under[i], other(under[i]), other(under[i - 1])], [0, -1, 0]);
  wheels(pen, lod, { axles: [[FRONT, true, false]], r: R, tyre: 0.195, wide: 0.838, half: 0.862, cap: alloy, up: 0.05, low: 0.18, skin, cover: null });
  wheels(pen, lod, { axles: [[REAR, false, false]], r: R, tyre: 0.195, wide: 0.838, half: 0.862, cap: alloy, up: 0.05, low: 0.3, deep: 0.26, skin, cover: null });
  if (lod === 1) for (const s of [-1, 1]) { rim(pen, FRONT, PART.front, s); rim(pen, REAR, PART.rear, s); }
  sign(pen, lod);
  if (lod < 2) for (const s of [-1, 1]) mirror(pen, near, s);
  if (!near) return;
  for (const [x, y, z] of HANDLES) for (const s of [-1, 1]) pen.pod(SILVER, s * z, [[x - 0.107, y + 0.004, 0.015, 0.009], [x - 0.05, y + 0.003, 0.016, 0.014], [x + 0.107, y - 0.006, 0.008, 0.005]], 4, 0.8);
  pen.tube(RUBBER, [-0.93, 1.392, 0], [-1.02, 1.5, 0], 0.005, 0.004, 4, false);
  rest(pen, skin, [0.5, 0.94], [0.1, 0.985], [0.3, 0.966], [-0.16, 0.972]);
  rest(pen, skin, [0, 0.94], [-0.4, 0.98], [-0.21, 0.962], [-0.64, 0.95]);
  cabin(pen, { from: -1.5, to: 0.94, half: 0.72, floor: 0.28, dash: [0.52, 0.92], rows: [[-0.2, [[0.36, 0.5], [-0.36, 0.5]]], [-1.02, [[0, 1.24]]]], rest: 0.9, sits: { x: -0.16, z: 0.36, head: 1.16 } });
  room(pen);
}
const PLATE = 'HWK 3816'; // invented
const HANDLES = [[-0.006, 0.824, 0.857], [-0.915, 0.87, 0.849]];

// What one sees through the windows, or from a seat: their frames, the doors, the shelves behind the seats and under the windscreen, the ceiling.
const DOOR = [[0.985, 0.958, 0.685], [0.6, 0.92, 0.755], [-0.22, 0.96, 0.74], [-0.8, 0.985, 0.741], [-1.15, 1.005, 0.738], [-1.42, 1.05, 0.7]]; // its upper edge
function room(pen) {
  const frames = new Shell(LINING, 1, -1), half = (ring, corners, down) => corners.map((c) => { const [x, y, z] = BODY[ring][c]; return [x, y - down, z]; }), around = (list) => [...list, ...list.slice(0, -1).map(other).reverse()];
  frames.inner = frames.base.filter(({ field: [r] }) => r >= BELT && r < EDGE);
  for (const [where, rings] of Object.entries(INSIDE)) frames.cut(where, rings, null);
  frames.faces = [];
  frames.inner = frames.inner.map((f) => ({ ...f, to: [0, 0, 1] })); // the kit leaves out what lies flat, here that is the frame of the windscreen
  frames.draw(pen, { lining: LINING, deep: 0.015 });
  for (const s of [-1, 1]) {
    for (let i = 1; i < DOOR.length; i++) {
      const [a, b] = [DOOR[i - 1], DOOR[i]], foot = b[0] < -0.8 ? [0.66, 0.729] : [0.28, 0.715];
      pen.look(LINING, [a, b, [b[0], ...foot], [a[0], ...foot]].map(([x, y, z]) => [x, y, s * z]), [0, 0, -s]);
    }
    pen.box(CLOTH, -1.42, -0.8, 0.28, 0.66, s > 0 ? 0.57 : -0.729, s > 0 ? 0.729 : -0.57, s > 0 ? 'XYz' : 'XYZ'); // over the rear wheel
  }
  pen.look(CLOTH, [[-1.08, 0.95, -0.735], [-1.08, 0.95, 0.735], ...around(half(BELT, [13, 15, 17], 0.012))], [0, 1, 0]);
  pen.look(CLOTH, [[0.9, 0.915, -0.7], [0.9, 0.915, 0.7], ...around(half(BELT, [5, 3, 0], 0.004))], [0, 1, 0]);
  half(EDGE, [5, 7, 10, 12, 14], 0.014).forEach((a, i, all) => { if (i) pen.look(CEILING, [all[i - 1], other(all[i - 1]), other(a), a], [0, -1, 0]); });
}

// The black gutter along the roof: it begins broad at the windscreen.
function gutter(skin) {
  const from = skin.from.indexOf(5), to = skin.from.indexOf(14) + 1, ring = skin.rings.indexOf(EDGE), below = skin.net[ring - 1].slice(from, to);
  const rim = skin.net[ring].slice(from, to).map(({ p, n }, i) => {
    const wide = 0.011 + 0.02 * Math.min(1, Math.max(0, (p[0] + 0.05) / 0.3)), { p: q, n: m } = skin.spot('top', p[0], p[2] - wide);
    const down = unit(sub(below[i].p, p));
    return [{ p: p.map((v, k) => v + down[k] * 0.006 + n[k] * 0.003), n }, { p: q.map((v, k) => v + m[k] * 0.006), n: m }];
  });
  for (let i = 1; i < rim.length; i++) {
    const part = [rim[i - 1][0], rim[i][0], rim[i][1], rim[i - 1][1]], own = cross(sub(part[2].p, part[0].p), sub(part[3].p, part[1].p))[1] > 0 ? part : part.reverse();
    skin.laid.push({ mat: RUBBER, pts: own.map(({ p }) => p), ns: own.map(({ n }) => n), uv: null }, { mat: RUBBER, pts: own.map(({ p }) => other(p)).reverse(), ns: own.map(({ n }) => other(n)).reverse(), uv: null });
  }
}

// Stickers as other taxis of this kind have them: the name of the company on a round field, the words about the meter. Only lines, no real names.
function stickers(skin, near) {
  // Fields that follow the slope of the car: from x to x, y at its front end, how high, how much it rises towards the rear.
  const field = (ring, mat, out = 0.003) => skin.lay('sides', ring, mat, { out: near ? out : out * 2 }), slant = (rise, a, b, y, high) => [[a, 0], [b, 0], [b, high], [a, high]].map(([x, up]) => [x, y + up + (a - x) * rise]);
  const words = (rise, x, y, high, mat, ...parts) => skin.lay('sides', parts.map(([a, b]) => slant(rise, a, b, y + (x - a) * rise, high)), mat, { out: 0.007 });
  field(round(0.368, 0.773, 0.105, near ? 14 : 6, 0.112), YELLOW);
  field(slant(0.048, 0.615, 0.13, 0.722, 0.1), NOTE, 0.005);
  field(slant(0.05, -0.366, -0.73, 0.803, 0.075), NOTE);
  field(slant(0.05, -0.366, -0.73, 0.758, 0.045), NOTICE);
  field([[-0.639, 1.131], [-0.78, 1.136], [-0.805, 1.014], [-0.65, 1.008]], YELLOW);
  if (!near) return;
  words(0.048, 0.545, 0.766, 0.018, INK, [0.545, 0.43], [0.415, 0.3], [0.285, 0.195]);
  words(0.048, 0.47, 0.744, 0.008, GREY, [0.47, 0.27]);
  for (const y of [0.846, 0.819]) words(0.05, -0.385, y, 0.012, NOTICE, [-0.385, -0.5], [-0.515, -0.71]);
  words(0.05, -0.385, 0.775, 0.01, NOTE, [-0.385, -0.71]);
  for (const y of [1.085, 1.045]) words(0.02, -0.66, y, 0.018, NOTICE, [-0.66, -0.775]);
}

// The edges of the wheel arches stand out a little and catch the light. HEMS: where they are folded inwards, or one could look past the wheel house there.
const HEMS = [[[1.11, 0.525], [1.05, 0.42], [1.015, 0.335], [0.98, 0.19]], [[-1.507, 0.513], [-1.553, 0.46], [-1.572, 0.4], [-1.572, 0.355], [-1.557, 0.325], [-1.547, 0.292]]];
function lips(pen, skin) {
  for (const hem of HEMS) for (const s of [-1, 1]) {
    const fold = hem.map(([x, y]) => { const p = skin.spot(s > 0 ? 'right' : 'left', x, y).p; return [p, [p[0] - 0.015, p[1] + 0.004, p[2] - s * 0.06]]; });
    for (let k = 1; k < fold.length; k++) pen.look(GAP, [fold[k - 1][0], fold[k][0], fold[k][1], fold[k - 1][1]], [1, 0, 0]);
  }
  ARCHES.forEach((arch, i) => {
    for (const s of [-1, 1]) {
      const rim = arch.filter(([, y]) => y > 0.33).map(([x, y]) => {
        const away = unit([x - (i ? REAR : FRONT), y - R, 0]), on = (far, out, lean) => { const { p, n } = skin.spot(s > 0 ? 'right' : 'left', x + away[0] * far, y + away[1] * far); return { p: p.map((v, k) => v + n[k] * out), n: unit(n.map((v, k) => v + away[k] * lean)) }; };
        return [on(0.002, 0.009, 0.1), on(0.036, 0.001, 0.6)];
      });
      for (let k = 1; k < rim.length; k++) {
        const ring = [rim[k - 1][0], rim[k - 1][1], rim[k][1], rim[k][0]], own = cross(sub(ring[2].p, ring[0].p), sub(ring[3].p, ring[1].p))[2] * s > 0 ? ring : ring.reverse();
        pen.face(RED, own.map(({ p }) => p), own.map(({ n }) => n), own.map(({ p }) => [9, p[1]]));
      }
    }
  });
}

// A wiper at rest: arm and blade lie low over the glass. The kit's own has a second rod above it, as buses have.
function rest(pen, skin, foot, joint, from, to) {
  const p = ([z, y], out) => { const at = skin.spot('front', z, y); return at.p.map((v, i) => v + at.n[i] * out); }, top = p(joint, 0.024);
  pen.tube(RUBBER, p(foot, 0.012), top, 0.012, 0.008, 4, false);
  pen.tube(RUBBER, p(from, 0.014), top, 0.007, 0.012, 4, false);
  pen.tube(RUBBER, top, p(to, 0.014), 0.012, 0.007, 4, false);
}

// Light alloy wheels with seven broad spokes, each a little twisted.
const alloy = () => ({ band, disc, piece }) => {
  const deep = matt(0x1c1e20), n = 7;
  band(ALLOY, 0.71, 0.965, 0.645, 0.935);
  band(deep, 0.645, 0.935, 0.6, 0.15);
  disc(deep, 0.6, 0.15);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2 + 0.25;
    piece(ALLOY, [[0.1, t - 0.9, 0.72], [0.65, t - 0.22, 0.93], [0.65, t + 0.02, 0.93], [0.1, t + 0.5, 0.84]]);
    piece(SHADED, [[0.1, t + 0.5, 0.84], [0.65, t + 0.02, 0.93], [0.65, t + 0.24, 0.75], [0.12, t + 1, 0.6]]);
  }
  for (let t = 0.4; t < 6; t += Math.PI / 2) piece(deep, [[0.165, t - 0.16, 0.9], [0.225, t - 0.12, 0.9], [0.225, t + 0.12, 0.9], [0.165, t + 0.16, 0.9]]); // the four nuts lie deep
  disc(SHADED, 0.125, 0.92);
};

// The same from further away: a bright ring and seven spokes on a dark ground. The kit makes only a small plain disc there.
function rim(pen, x, part, s) {
  const flat = (mat, z, points) => pen.look(mat, points.map(([r, t]) => [x + Math.cos(t) * r * R, R + Math.sin(t) * r * R, s * z]), [0, 0, s]), disc = (r) => Array.from({ length: 10 }, (_, i) => [r, (i * Math.PI) / 5]);
  pen.part(part, x, R, s * 0.7765);
  flat(ALLOY, 0.883, disc(0.72));
  flat(matt(0x1c1e20), 0.888, disc(0.64));
  for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2 + 0.25; flat(ALLOY, 0.893, [[0.12, t - 0.9], [0.66, t - 0.2], [0.66, t + 0.12], [0.12, t + 0.9]]); }
  pen.part(PART.body);
}

// The sign on the roof: a white box on a black foot, lit after dark. FACE: [height, how far its front lies from its middle].
const FACE = [[0.018, 0.078], [0.05, 0.068], [0.1, 0.05], [0.122, 0.038], [0.13, 0.02]], WIDE = [0.16, 0.152, 0.138, 0.122, 0.1];
function sign(pen, lod) {
  const near = !lod, X = 0.055, Y = 1.397, place = (d, v, z) => [X + d, Y + v - d * 0.15, z];
  const ring = ([v, d, w], n = near ? 3 : 1) => rect(-d, d, -w, w, n > 1 ? 0.03 * Math.min(1, d / 0.05) : 0, 2).map(([a, z]) => place(a, v, z));
  const box = { hex: 0xeceeec, kind: K.lamp };
  if (lod === 2) { pen.skin(box, [[-0.02, 0.085, 0.165], [0.13, 0.035, 0.115]].map((r) => ring(r))); return; }
  pen.skin(RUBBER, [[-0.02, 0.085, 0.168], [0.018, 0.085, 0.168], [0.022, 0.076, 0.16]].map((r) => ring(r)));
  pen.skin(box, FACE.map(([v, d], i) => [v, d, WIDE[i]]).filter((_, i) => near || i !== 1 && i !== 3).map((r) => ring(r)));
  // The words lie on the leaning faces.
  for (const [where, s] of [['front', 1], ['rear', -1]]) {
    const on = ([z, v]) => place(s * (at(FACE, v) + (near ? 0.003 : 0.006)), v, z);
    const text = (what, v, high, look, mat) => { for (const piece of near ? word(where, what, [0, v], high, look) : [rect(-0.09, 0.09, v, v + high)]) pen.look(mat, piece.map(on), [s, 0.3, 0]); };
    text('TEKSI', 0.079, 0.032, { bold: 0.17, narrow: 1.25, gap: 0.16, middle: true }, INK);
    text('BERMETER', 0.036, 0.032, { bold: 0.17, narrow: 1, gap: 0.13, middle: true }, matt(0xa3191c));
  }
}

// The outside mirrors: a red shell with a clear strip that blinks, on a black foot.
function mirror(pen, near, s) {
  const loop = ([z, x0, x1, y0, y1, r = 0]) => rect(x0, x1, y0, y1, r, 1).map(([x, y]) => [x, y, s * z]), side = (points) => points.map(([x, y, z]) => [x, y, s * z]);
  if (!near) { pen.skin(RED, [[0.76, 0.585, 0.672, 0.915, 1.04], [0.95, 0.525, 0.58, 0.94, 1.04]].map(loop)); return; }
  pen.skin(RED, [[0.762, 0.605, 0.656, 0.955, 1.02, 0.015], [0.78, 0.582, 0.674, 0.94, 1.04, 0.025], [0.86, 0.553, 0.655, 0.943, 1.05, 0.025], [0.93, 0.528, 0.608, 0.948, 1.044, 0.025], [0.958, 0.53, 0.566, 0.963, 1.018, 0.012]].map(loop));
  pen.skin(RUBBER, [[0.735, 0.68, 0.768, 0.897, 0.948], [0.785, 0.6, 0.693, 0.898, 0.946], [0.86, 0.572, 0.664, 0.91, 0.948], [0.945, 0.532, 0.582, 0.935, 0.952]].map(loop));
  pen.look({ hex: 0x5d6970, kind: K.dark }, side([[0.576, 0.952, 0.79], [0.576, 1.03, 0.79], [0.525, 1.034, 0.925], [0.525, 0.957, 0.925]]), [-1, 0, 0]);
  const strip = { hex: 0xc3cacd, kind: s > 0 ? K.right : K.left };
  pen.look(strip, side([[0.662, 0.946, 0.85], [0.659, 0.97, 0.866], [0.612, 0.98, 0.932], [0.612, 0.957, 0.932]]), [1, 0, 0]);
  pen.look(strip, side([[0.612, 0.957, 0.932], [0.612, 0.98, 0.932], [0.565, 0.984, 0.962], [0.565, 0.966, 0.962]]), [1, 0, s]);
}

export const persona = {
  id: 'persona', name: 'City taxi, Proton Persona', length: 4.477, width: 1.725, height: 1.525, radius: R, front: FRONT, rear: REAR, wheelbase: 2.6, colors: [[0xffffff, 1]], leans: false,
  eye: { x: 0.05, y: 1.16, z: 0.36 }, make: taxi,
};
