// The blue executive taxi of Kuala Lumpur ("Teksi Eksekutif"): a Toyota Innova as it was built after its new front of 2011.
//
// Length, width, height and wheelbase were found by a search, see docs/handover/road-vehicles.md. All the rest was measured on three photos whose cameras were worked out together:
// a blue executive taxi (front and left side: colours, sign on the roof, stickers, wheels), a brown taxi of the same kind (front and left side), and a blue executive taxi
// from before 2011 with the same body (rear and left side).
// Guessed, because no photo shows it: the right side (as the left one, without the flap of the tank), the inside, and the tail lamps from behind: the outline is that of the older car,
// the order red, clear, red is seen from the front left, where the lamps stand out.
// Left out: the name of the company on the front door, the maker's emblem, and what was added to the older car: spoiler, skirts, mouldings.

import { K } from '../../life/carshapes.js';
import { HEAD, LEFT, METAL, RIGHT, RUBBER, STOP, TAIL, cabin, dark, line, matt, mirror, paint, plate, tinted, wheels } from './fittings.js';
import { word } from './letters.js';
import { Skin, rect, round, stroke, whole } from './skin.js';

const FRONT = 1.4075, REAR = -1.3425, R = 0.32, HALF = 0.8825, LOW = 0.28;
const BLUE = paint(0x203b8a), BLACK = dark(0x14171a), GAP = matt(0x101216), SEAM = matt(0x0a1030), BOWL = matt(0x1a2c68), POST = matt(0x26292d);
const CLEAR = tinted(0x1a2226, 0.27), FRONT_PANE = tinted(0x12191d, 0.34), REAR_PANE = tinted(0x0d1316, 0.5);
const WHITE = matt(0xe4e6e5), INK = matt(0x17191c), NOTE = matt(0x1c5fa8), GREY = { hex: 0x62686c, kind: K.metal }, LENS = { hex: 0xaeb3a6, kind: K.metal }, CLEAR_REAR = { hex: 0xbdbbb2, kind: K.metal }, GLOW = { hex: 0xe8e9e4, kind: K.lamp };
const PALE = 0xbdbbb2, WHITE_LEFT = { ...LEFT, hex: PALE }, WHITE_RIGHT = { ...RIGHT, hex: PALE };
const PLATE = 'HBV 5083';
// The lip under the front bumper, from the middle to the wheel: where, how far it stands out, the heights of its upper edge, its nose and its lower edge.
const LIP = [
  ['front', 0, 0.004, 0.388, 0.372, 0.325], ['front', 0.28, 0.008, 0.393, 0.372, 0.323], ['front', 0.47, 0.022, 0.408, 0.362, 0.316], ['front', 0.6, 0.036, 0.405, 0.35, 0.308], ['front', 0.7, 0.046, 0.398, 0.338, 0.298],
  ['side', 2.03, 0.052, 0.396, 0.335, 0.292], ['side', 1.97, 0.047, 0.44, 0.339, 0.292], ['side', 1.91, 0.034, 0.485, 0.346, 0.294], ['side', 1.835, 0.02, 0.5, 0.355, 0.296], ['side', 1.763, 0.01, 0.5, 0.36, 0.298],
];

// The edge of a wheel arch, from the middle of the wheel: it reaches further back than ahead.
const ARCH = [[0.35, 0.1], [0.355, 0.44], [0.33, 0.545], [0.28, 0.63], [0.2, 0.69], [0.09, 0.73], [-0.02, 0.742], [-0.12, 0.738], [-0.21, 0.713], [-0.28, 0.67], [-0.335, 0.61], [-0.37, 0.54], [-0.395, 0.46], [-0.4, 0.37], [-0.415, 0.1]];
// All windows of a side with their black edge, from the lower front corner upwards.
const BAND = [
  [1.15, 1.139], [1.142, 1.153], [1.01, 1.233], [0.79, 1.367], [0.642, 1.445], [0.507, 1.513], [0.392, 1.569], [0.263, 1.607], [0.123, 1.634], [-0.1, 1.645], [-0.6, 1.647], [-1, 1.638], [-1.2, 1.628], [-1.4, 1.612],
  [-1.56, 1.596], [-1.635, 1.573], [-1.692, 1.52], [-1.774, 1.418], [-1.835, 1.337], [-1.854, 1.29], [-1.846, 1.265], [-1.8, 1.25], [-1.18, 1.2145], [-0.17, 1.173], [0.3, 1.153], [0.74, 1.131], [0.86, 1.135],
];
const LAMP = [[0.503, 0.731], [0.52, 0.721], [0.69, 0.738], [0.784, 0.749], [0.852, 0.758], [0.86, 0.774], [0.868, 0.832], [0.872, 0.861], [0.864, 0.91], [0.853, 0.955], [0.844, 0.972], [0.836, 0.978], [0.802, 0.96], [0.758, 0.944], [0.693, 0.917], [0.626, 0.896], [0.594, 0.875], [0.53, 0.764]];
const GRILLE = [[0, 0.88], [0.32, 0.882], [0.492, 0.879], [0.388, 0.728], [0.27, 0.712], [0.1, 0.7005], [0, 0.696]];
const TAIL_LAMP = [[0.729, 1.232], [0.69, 1.205], [0.676, 1.175], [0.665, 1.086], [0.638, 0.955], [0.61, 0.87], [0.581, 0.794], [0.7, 0.792], [0.842, 0.798], [0.824, 0.88], [0.806, 0.955], [0.786, 1.08], [0.766, 1.2]];
// A piece of an outline between two heights.
const between = (ring, low, high) => {
  const cut = (pts, y, up) => pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], a = up ? p[1] - y : y - p[1], b = up ? q[1] - y : y - q[1], t = a / (a - b); return [...(a >= 0 ? [p] : []), ...(a * b < 0 ? [[p[0] + (q[0] - p[0]) * t, y]] : [])]; });
  return cut(cut(ring, low, true), high, false);
};

// Alloy wheels: ten spokes in five pairs, a nut in each of the wide gaps, a small cap.
const alloy = ({ band, disc, piece }) => {
  const rim = { hex: 0x8f9599, kind: K.metal }, hole = matt(0x131517);
  band(rim, 0.66, 0.92, 0.625, 1);
  band(rim, 0.625, 1, 0.6, 0.84);
  disc(rim, 0.6, 0.84);
  const gap = (t, r0, w0, w1, off) => piece(hole, [[r0, t - w0, off], [0.59, t - w1, off], [0.59, t + w1, off], [r0, t + w0, off]]);
  for (let i = 0; i < 5; i++) {
    const t = ((i + 0.25) / 5) * Math.PI * 2, u = t + Math.PI / 5;
    gap(t, 0.24, 0.15, 0.245, 0.86);
    gap(u, 0.27, 0.027, 0.08, 0.86);
    piece(hole, [[0.12, t, 0.87], [0.168, t - 0.27, 0.87], [0.215, t, 0.87], [0.168, t + 0.27, 0.87]]);
    piece(rim, [[0.146, t, 0.89], [0.168, t - 0.12, 0.89], [0.19, t, 0.89], [0.168, t + 0.12, 0.89]]);
  }
  band(rim, 0.1, 0.84, 0.085, 0.96);
  disc(rim, 0.085, 0.96);
};

function car(pen, lod) {
  const near = !lod, far = lod === 2, skin = new Skin({
    ends: [-2.2925, 2.2925],
    side: [[LOW, 0.79], [0.4, 0.85], [0.66, HALF], [0.8, HALF], [0.98, 0.852], [1.1, 0.833], [1.17, 0.803], [1.205, 0.79], [1.63, 0.652], [1.68, 0.592], [1.71, 0.47]],
    nose: [[LOW, 0.085], [0.4, 0], [0.62, 0], [0.72, 0.02], [0.86, 0.075], [0.93, 0.123], [0.98, 0.238], [1.1, 0.615], [1.17, 0.86], [1.205, 0.975], [1.42, 1.38], [1.63, 1.8], [1.68, 2.01], [1.71, 2.25]],
    tail: [[LOW, 0.065], [0.4, 0], [0.6, 0], [0.64, 0.055], [1.1, 0.06], [1.17, 0.095], [1.57, 0.31], [1.63, 0.345], [1.68, 0.46], [1.71, 0.8]],
    front: [[0, 0], [0.25, 0.015], [0.45, 0.052], [0.6, 0.114], [0.76, 0.212], [0.855, 0.3], [HALF, 0.43]],
    rear: [[0, 0], [0.35, 0.015], [0.57, 0.045], [0.7, 0.07], [0.8, 0.1], [0.86, 0.195], [HALF, 0.32]],
    bend: [[0.93, 1], [1.2, 0.55], [1.7, 0.53]],
    crown: 0.024,
  }, BLUE, lod);

  // Windows. In front they begin with a small one before the door, its frame is black too; the pillars behind it are blue. Dark shields against wind and rain cover the upper edges of the doors.
  skin.cut('front', whole([[0, 1.619], [0.33, 1.615], [0.59, 1.607], [0.612, 1.594], [0.738, 1.24], [0.733, 1.2], [0.722, 1.181], [0.53, 1.177], [0, 1.176]]), BLACK);
  skin.cut('rear', whole([[0, 1.59], [0.55, 1.58], [0.587, 1.566], [0.665, 1.412], [0.722, 1.25], [0.682, 1.178], [0.26, 1.174], [0, 1.173]]), BLACK);
  skin.cut('sides', BAND, BLACK);
  if (!far) skin.cut('sides', [[[-0.08, 1.187], [-0.173, 1.551], [-0.263, 1.551], [-0.222, 1.194]], [[-1.107, 1.234], [-0.998, 1.551], [-1.034, 1.551], [-1.146, 1.235]]], BLUE);
  if (near) {
    skin.cut('front', whole([[0, 1.6], [0.33, 1.596], [0.565, 1.588], [0.585, 1.575], [0.703, 1.245], [0.7, 1.225], [0, 1.215]]), CLEAR);
    skin.cut('rear', whole([[0, 1.565], [0.52, 1.555], [0.548, 1.535], [0.632, 1.29], [0.615, 1.235], [0, 1.225]]), REAR_PANE);
    skin.cut('sides', [[0.857, 1.14], [0.79, 1.367], [0.648, 1.441], [0.642, 1.41], [0.715, 1.16], [0.73, 1.133]], POST);
    skin.cut('sides', [[[1.054, 1.157], [0.897, 1.159], [0.831, 1.285], [0.858, 1.293], [1.004, 1.197]], [[0.706, 1.16], [0.64, 1.415], [0.6, 1.434], [0.47, 1.465], [0.3, 1.5], [0.1, 1.526], [-0.157, 1.549], [-0.07, 1.19]]], FRONT_PANE);
    skin.cut('sides', [[[-0.228, 1.2], [-0.27, 1.551], [-0.882, 1.551], [-0.838, 1.228]], [[-0.872, 1.23], [-0.916, 1.551], [-0.995, 1.551], [-1.103, 1.24]], [[-1.055, 1.585], [-1.225, 1.279], [-1.27, 1.258], [-1.735, 1.273], [-1.778, 1.3], [-1.66, 1.507], [-1.58, 1.573]]], REAR_PANE);
  }

  for (const x of [FRONT, REAR]) skin.cut('sides', ARCH.map(([a, y]) => [x + a, y]), near ? null : GAP);
  // The rear bumper ends higher than the sills: see under().
  const rise = (x) => (far ? 0.1 : 0.342 + (-1.72 - x) * 0.105);
  if (!far) {
    skin.cut('sides', [[-1.72, 0.1], [-1.72, rise(-1.72)], [-2.4, rise(-2.4)], [-2.4, 0.1]], null);
    skin.cut('rear', whole([[0, rise(-2.2925)], [0.57, rise(-2.248)], [0.8, rise(-2.19)], [0.9, rise(-1.97)], [0.9, 0.1], [0, 0.1]]), null);
    for (const where of ['front', 'sides']) skin.cut(where, where === 'front' ? rect(-0.9, 0.9, 0.1, 0.335) : rect(1.7, 2.4, 0.1, 0.335), GAP);
  }

  front(pen, skin, lod);
  rear(pen, skin, lod);
  sides(pen, skin, lod);
  skin.draw(pen);
  under(pen, skin.floor, rise, far);
  if (!far) lip(pen, skin, near);
  sign(pen, lod);
  wheels(pen, lod, { axles: [[FRONT, true, false], [REAR, false, false]], r: R, tyre: 0.205, wide: 0.86, half: HALF, cap: () => alloy, up: 0.14, low: LOW + 0.012, skin, cover: null });
  if (!near) return;
  walls(pen, skin);
  pen.box(matt(0x2c2d2f), -2.15, -0.84, 0.6, 0.83, -0.75, 0.75, 'Y');
  // The shelf from the dashboard to the windscreen: without it one looks through the bonnet.
  const shelf = matt(0x26282b), foot = [-0.7, -0.4, 0, 0.4, 0.7].map((z) => { const { p } = skin.spot('front', z, 1.165); return [p[0] - 0.03, 1.155, p[2]]; });
  pen.look(shelf, [[0.93, 1.1, -0.82], [0.93, 1.1, 0.82], [1.22, 1.155, 0.785], [1.22, 1.155, -0.785]], [0, 1, 0]);
  pen.look(shelf, [[1.22, 1.155, -0.785], ...foot, [1.22, 1.155, 0.785]], [0, 1, 0]);
  for (let i = 1; i < foot.length; i++) { const [a, b] = [foot[i - 1], foot[i]], [c, d] = [b, a].map((p) => { const { p: q } = skin.spot('front', p[2], 1.22); return [q[0] - 0.004, q[1], q[2]]; }); pen.look(shelf, [a, b, c, d], [-1, 0.6, 0]); }
  cabin(pen, { from: -0.84, to: 0.96, half: 0.82, floor: 0.45, dash: [0.93, 1.1], rows: [[0.2, [[0.37, 0.5], [-0.37, 0.5]]], [-0.62, [[0, 1.32]]], [-1.4, [[0, 1.14]]]], rest: 1.14, sits: { x: 0.22, z: 0.37, head: 1.37 }, tone: 0x3a3c3f });
}

// A smooth piece: one direction for every corner.
function soft(pen, mat, pts, ns) {
  const [a, b, c] = pts, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  if (n[0] * ns[0][0] + n[1] * ns[0][1] + n[2] * ns[0][2] < 0) { pts = [...pts].reverse(); ns = [...ns].reverse(); }
  pen.face(mat, pts, ns, pts.map((p) => [9, p[1]]));
}

function lip(pen, skin, near) {
  for (const s of [-1, 1]) {
    const rows = LIP.filter((_, i) => near || i % 3 === 0).map(([where, a, out, top, nose, low]) => {
      const { p, n } = where === 'front' ? skin.spot('front', a * s, 0.42) : skin.spot(s < 0 ? 'left' : 'right', a, 0.42), l = Math.hypot(n[0], n[2]), k = Math.hypot(top - nose, out), at = (far, y) => [p[0] + (n[0] / l) * far, y, p[2] + (n[2] / l) * far];
      return { pts: [at(0.002, top), at(out, nose), at(out - 0.006, low), at(-0.12, low + 0.01)], ledge: [(n[0] / l) * ((top - nose) / k), out / k, (n[2] / l) * ((top - nose) / k)], face: [n[0] / l, 0, n[2] / l] };
    });
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      soft(pen, BLUE, [a.pts[0], b.pts[0], b.pts[1], a.pts[1]], [a.ledge, b.ledge, b.ledge, a.ledge]);
      soft(pen, BLUE, [a.pts[1], b.pts[1], b.pts[2], a.pts[2]], [a.face, b.face, b.face, a.face]);
      if (near) pen.look(GAP, [a.pts[2], b.pts[2], b.pts[3], a.pts[3]], [0, -1, 0]);
    }
  }
}

// The underside: flat, behind the rear wheels it rises to the edge of the bumper.
function under(pen, floor, rise, far) {
  if (far) { pen.face(GAP, [...floor].reverse(), [0, -1, 0]); return; }
  const cut = (x, keep) => floor.flatMap((p, i) => { const q = floor[(i + 1) % floor.length], a = (p[0] - x) * keep, b = (q[0] - x) * keep, t = a / (a - b); return [...(a >= 0 ? [p] : []), ...(a * b < 0 ? [p.map((v, k) => v + (q[k] - v) * t)] : [])]; });
  pen.look(GAP, cut(-1.72, 1), [0, -1, 0]);
  pen.look(GAP, [[-1.72, LOW, -0.8], [-1.72, LOW, 0.8], [-1.72, 0.44, 0.8], [-1.72, 0.44, -0.8]], [-1, 0, 0]);
  pen.look(GAP, cut(-1.72, -1).map(([x, , z]) => [x, rise(x), z * 1.05]), [0, -1, 0]);
}

// What one sees of the inside through the windows: plain walls behind the paint and a ceiling.
function walls(pen, skin) {
  const cloth = matt(0x55585b), light = matt(0xa9a79e), high = 1.645, on = (where, a, b, deep = 0.045) => { const { p, n } = skin.spot(where, a, b); return p.map((v, i) => v - n[i] * deep); };
  const strip = (one, two, mat = cloth) => { for (let i = 1; i < one.length; i++) { const q = [one[i - 1], one[i], two[i], two[i - 1]].filter((p, k, all) => p !== all[(k + 1) % all.length]), c = [0, 1, 2].map((k) => q.reduce((sum, p) => sum + p[k] / q.length, 0)); pen.look(mat, q, [-0.4 - c[0], 1.3 - c[1], -c[2]]); } };
  const ahead = [0.3, high, 0.585], behind = [-1.72, high, 0.585], mirrored = ([x, y, z]) => [x, y, -z];
  pen.look(light, [ahead, mirrored(ahead), mirrored(behind), behind], [0, -1, 0]);
  // The windscreen is round, so its upper edge has five points.
  const across = [-0.585, -0.33, 0, 0.33, 0.585], brow = across.map((z) => on('front', z, 1.575));
  strip(brow, [mirrored(ahead), mirrored(ahead), ahead, ahead, ahead], light);
  strip(brow, across.map((z) => on('front', z, 1.6 - Math.abs(z) * 0.015, 0.003)), light);
  // The frames of the panes are as thick as the wall: without them one looks past the pillars. middle: of the pane, that is where they look to.
  const frame = (where, middle, list) => {
    const m = on(where, ...middle);
    for (let i = 1; i < list.length; i++) { const [a, b, c, d] = [on(where, ...list[i - 1]), on(where, ...list[i]), on(where, ...list[i], 0.003), on(where, ...list[i - 1], 0.003)]; pen.look(light, [a, b, c, d], m.map((v, k) => v - (a[k] + b[k]) / 2)); }
  };
  strip([on('rear', -0.545, 1.54), on('rear', 0.545, 1.54)], [mirrored(behind), behind], light);
  const sill = [[-0.63, 1.235], [0.63, 1.235]], board = sill.map(([z, y]) => on('rear', z, y));
  strip(board, sill.map(([z]) => on('rear', z, 0.65)));
  strip(board, sill.map(([z, y]) => on('rear', z, y, 0.003)));
  for (const s of [-1, 1]) {
    const side = (list, deep) => list.map(([x, y]) => on(s < 0 ? 'left' : 'right', x, y, deep)), end = (where, list) => list.map(([z, y]) => on(where, z * s, y)), top = (x) => [x, high, s * 0.585];
    // The doors, lower ahead of the rear wheels than above them.
    for (const [low, belt] of [[0.44, [[0.98, 1.16], [0.3, 1.165], [-0.17, 1.185], [-0.94, 1.22]]], [0.84, [[-0.94, 1.22], [-1.8, 1.275]]]]) {
      strip(side(belt), side(belt.map(([x]) => [x, low])));
      strip(side(belt), side(belt, 0.003));
    }
    strip(side([[-1.8, 1.275], [-1.8, 0.84]]), end('rear', [[0.63, 1.235], [0.63, 0.65]]));
    const wing = s < 0 ? 'left' : 'right';
    frame('front', [0, 1.4], [[0.705 * s, 1.22], [0.68 * s, 1.31], [0.64 * s, 1.42], [0.585 * s, 1.575]]);
    frame('rear', [0, 1.4], [[0.63 * s, 1.235], [0.632 * s, 1.29], [0.565 * s, 1.5], [0.545 * s, 1.54]]);
    frame(wing, [0.3, 1.33], [[0.71, 1.16], [0.64, 1.43], [0.47, 1.465], [0.1, 1.522], [-0.16, 1.55], [-0.07, 1.18]]);
    frame(wing, [-0.62, 1.38], [[-0.228, 1.19], [-0.27, 1.56], [-0.99, 1.56], [-1.1, 1.23]]);
    frame(wing, [-1.4, 1.4], [[-1.235, 1.26], [-1.055, 1.59], [-1.58, 1.573], [-1.665, 1.507], [-1.785, 1.3], [-1.79, 1.27]]);
    frame(wing, [0.93, 1.2], [[1.04, 1.17], [0.84, 1.285], [0.87, 1.15]]);
    // The pillars from the front to the rear, then what lies above the windows.
    strip(end('front', [[0.705, 1.22], [0.68, 1.31], [0.64, 1.42], [0.585, 1.575]]), side([[1.04, 1.17], [0.84, 1.29], [0.645, 1.44], [0.47, 1.465]]), light);
    strip(side([[0.87, 1.15], [0.84, 1.285]]), side([[0.71, 1.16], [0.64, 1.43]]), light);
    strip(side([[-0.07, 1.18], [-0.16, 1.56]]), side([[-0.228, 1.19], [-0.27, 1.56]]), light);
    strip(side([[-1.1, 1.23], [-0.99, 1.56]]), side([[-1.235, 1.26], [-1.055, 1.59]]), light);
    strip(side([[-1.79, 1.27], [-1.785, 1.3], [-1.665, 1.507], [-1.585, 1.573]]), end('rear', [[0.63, 1.235], [0.632, 1.29], [0.565, 1.5], [0.545, 1.54]]), light);
    strip([end('front', [[0.585, 1.575]])[0], ...side([[0.47, 1.465], [0.1, 1.522], [-0.16, 1.545], [-1, 1.545], [-1.06, 1.58], [-1.58, 1.573]]), end('rear', [[0.545, 1.54]])[0]], [top(0.3), top(0.3), top(0.1), top(-0.16), top(-1), top(-1.06), top(-1.58), top(-1.72)], light);
  }
}

function front(pen, skin, lod) {
  const near = !lod, far = lod === 2, up = { out: [0.007, 0.022, 0.05][lod] };
  // The grille with three bars and a grey frame, a strip of chrome above it, an oval without a sign.
  skin.lay('front', whole(GRILLE), GAP);
  skin.lay('front', whole([[0, 0.93], [0.12, 0.926], [0.19, 0.914], [0.255, 0.909], [0.505, 0.908], [0.515, 0.9], [0.49, 0.878], [0.32, 0.88], [0.225, 0.873], [0, 0.87]]), METAL, up);
  if (!far) {
    const bars = [[[0, 0.839], [0.12, 0.833], [0.38, 0.843], [0.455, 0.858]], [[0, 0.786], [0.11, 0.789], [0.37, 0.804], [0.432, 0.82]], [[0, 0.745], [0.1, 0.748], [0.355, 0.766], [0.407, 0.781]]];
    for (const b of bars) skin.lay('front', stroke([...[...b].reverse().map(([z, y]) => [-z, y]), ...b.slice(1)], 0.017), GREY, up);
    skin.lay('front', stroke([...[[0.486, 0.876], [0.385, 0.735], [0.27, 0.719], [0.1, 0.708]].map(([z, y]) => [-z, y]), [0, 0.704], [0.1, 0.708], [0.27, 0.719], [0.385, 0.735], [0.486, 0.876]], 0.016), GREY, up);
    skin.lay('front', round(0, 0.84, 0.073, near ? 14 : 8, 0.05), near ? METAL : GREY, { out: near ? 0.014 : 0.03 });
    if (near) skin.lay('front', round(0, 0.84, 0.058, 14, 0.036), matt(0x24282c), { out: 0.017 });
  }
  // The head lamps: a pale lens with a large and a small round reflector, the indicator outside.
  for (const s of [-1, 1]) {
    const own = (ring) => ring.map(([z, y]) => [z * s, y]);
    if (near) skin.lay('front', stroke(own(LAMP), 0.016, { closed: true }), GAP, { out: 0.002 });
    skin.lay('front', own(LAMP), far ? HEAD : LENS, far ? { uv: 'box' } : { out: near ? 0.004 : 0.012 });
    if (far) continue;
    skin.lay('front', round(s * 0.678, 0.817, 0.082, near ? 14 : 8, 0.07), HEAD, { ...up, uv: 'box' });
    skin.lay('front', round(s * 0.802, 0.86, 0.044, near ? 10 : 6, 0.05), HEAD, { ...up, uv: 'box' });
    skin.lay('front', own([[0.8, 0.945], [0.835, 0.962], [0.848, 0.92], [0.85, 0.895]]), s < 0 ? WHITE_LEFT : WHITE_RIGHT, up);
  }
  // The bumper: the lower grille with two bars, round covers instead of fog lamps, the plate.
  const low = [[0, 0.549], [0.465, 0.548], [0.557, 0.42], [0.36, 0.402], [0.155, 0.397], [0, 0.391]];
  skin.lay('front', whole(low), GAP);
  for (const s of [-1, 1]) {
    skin.lay('front', [[0.627, 0.512], [0.845, 0.528], [0.846, 0.505], [0.792, 0.402], [0.734, 0.402], [0.692, 0.424]].map(([z, y]) => [z * s, y]), GAP);
    if (!near) continue;
    skin.lay('front', round(s * 0.762, 0.464, 0.05, 12, 0.052), matt(0x2b2e32), { out: 0.006 });
    skin.lay('front', round(s * 0.762, 0.464, 0.038, 12, 0.04), matt(0x0c0d0f), { out: 0.008 });
    for (const y of [0.446, 0.464, 0.482]) skin.lay('front', rect(s * 0.762 - 0.034, s * 0.762 + 0.034, y - 0.004, y + 0.004), matt(0x3a3e43), { out: 0.01 });
  }
  if (near) {
    for (const b of [[[0.504, 0.501], [0.258, 0.486], [0, 0.48]], [[0.535, 0.456], [0.25, 0.436], [0, 0.431]]]) skin.lay('front', stroke([...b.map(([z, y]) => [-z, y]), ...[...b].reverse().slice(1)], 0.012), matt(0x33373c), up);
    skin.lay('front', rect(-0.268, 0.268, 0.51, 0.636), GAP, { out: 0.012 });
  }
  if (!far) plate(skin, 'front', PLATE, [0, 0.573], { high: 0.102, wide: 0.514, back: WHITE, ink: INK, out: near ? 0.015 : 0.03 });
  if (!near) return;
  // Gaps: bonnet, wings and bumper. Where the washers spray, the wipers, two papers behind the glass.
  for (const s of [-1, 1]) {
    line(skin, 'top', [[1.914, 0.758], [1.85, 0.747], [1.77, 0.739], [1.632, 0.744], [1.438, 0.726], [1.349, 0.717], [1.254, 0.721]].map(([x, z]) => [x, z * s]), 0.01, SEAM);
    line(skin, 'front', [[0.503, 0.893], [0.594, 0.886]].map(([z, y]) => [z * s, y]), 0.008, SEAM);
    line(skin, 'front', [[0.5, 0.726], [0.467, 0.692]].map(([z, y]) => [z * s, y]), 0.01, SEAM);
    skin.lay('front', rect(s * 0.255 - 0.014, s * 0.255 + 0.014, 1.155, 1.163), GAP, { out: 0.012 });
  }
  const on = ([z, y], far) => { const { p, n } = skin.spot('front', z, y); return p.map((v, i) => v + n[i] * far); };
  for (const [foot, joint, from, to] of [[[0.505, 1.186], [0.05, 1.234], [0.336, 1.234], [-0.27, 1.206]], [[0.093, 1.184], [-0.505, 1.218], [-0.36, 1.196], [-0.672, 1.229]]]) {
    pen.tube(RUBBER, on(foot, 0.012), on(joint, 0.034), 0.012, 0.009, 4, false);
    pen.tube(RUBBER, on(from, 0.024), on(to, 0.024), 0.01, 0.009, 4, false);
  }
  // A car that drives on gas says so.
  skin.lay('front', [[0.351, 0.59], [0.4, 0.642], [0.351, 0.694], [0.302, 0.642]], WHITE);
  skin.lay('front', word('front', 'NGV', [0.351, 0.63], 0.024, { middle: true }), INK, { out: 0.006 });
  skin.lay('front', [rect(-0.62, -0.5, 1.4, 1.435), rect(-0.6, -0.53, 1.46, 1.5)], WHITE);
}

function rear(pen, skin, lod) {
  const near = !lod, far = lod === 2, up = { out: [0.007, 0.022, 0.05][lod] };
  // The lamps go around the corner: red, clear with the indicator, red. The clear part bulges out, so one sees it from the front too.
  for (const s of [-1, 1]) {
    const part = (low, high, mat, out, more) => {
      const ring = between(TAIL_LAMP, low, high).map(([z, y]) => [z * s, y]), on = ([z, y], far) => { const { p, n } = skin.spot('rear', z, y); return p.map((v, i) => v + n[i] * far); };
      skin.lay('rear', ring, mat, { ...more, out });
      if (!far) ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (Math.min(a[0] * s, b[0] * s) > 0.76) pen.look(mat, [on(a, 0), on(b, 0), on(b, out), on(a, out)], [0.7, 0, s]); });
    };
    part(1.105, 2, TAIL, [0.01, 0.014, 0.03][lod], { uv: 'box' });
    part(0.92, 1.105, CLEAR_REAR, [0.026, 0.028, 0.03][lod]);
    part(0.5, 0.92, STOP, [0.01, 0.014, 0.03][lod], { uv: 'box' });
    if (far) continue;
    if (near) skin.lay('rear', between(TAIL_LAMP, 0.965, 0.974).map(([z, y]) => [z * s, y]), LENS, { out: 0.029 });
    skin.lay('rear', between(TAIL_LAMP, 1.02, 1.095).map(([z, y]) => [z * s, y]), s < 0 ? WHITE_LEFT : WHITE_RIGHT, { out: near ? 0.03 : 0.04 });
  }
  // A strip of chrome over the plate, and the plate on a white board.
  skin.lay('rear', whole([[0, 1.055], [0.3, 1.052], [0.45, 1.044], [0.46, 1.034], [0.3, 1.008], [0, 1]]), METAL, up);
  if (far) { skin.lay('rear', rect(-0.27, 0.27, 0.81, 0.985), WHITE); return; }
  skin.lay('rear', whole([[0, 1], [0.32, 1], [0.27, 0.8], [0.235, 0.768], [0, 0.765]]), BOWL);
  skin.lay('rear', whole([[0, 0.992], [0.276, 0.992], [0.272, 0.86], [0.235, 0.808], [0.205, 0.797], [0, 0.795]]), WHITE, up);
  if (!near) return;
  skin.lay('rear', word('rear', PLATE, [0, 0.86], 0.066, { bold: 0.17, middle: true }), INK, { out: 0.01 });
  skin.lay('rear', round(0, 1.116, 0.05, 12, 0.037), METAL, up);
  skin.lay('rear', round(0, 1.116, 0.039, 10, 0.026), BOWL, { out: 0.01 });
  // The gap of the tailgate, the wiper.
  line(skin, 'rear', [[-0.581, 0.79], [-0.563, 0.745], [-0.54, 0.668], [-0.495, 0.64], [0, 0.628], [0.495, 0.64], [0.54, 0.668], [0.563, 0.745], [0.581, 0.79]], 0.009, SEAM);
  line(skin, 'rear', [[-0.36, 1.222], [0.001, 1.232], [0.09, 1.15]], 0.022, RUBBER, { out: 0.02 });
}

function sides(pen, skin, lod) {
  const near = !lod, far = lod === 2;
  for (const s of [-1, 1]) {
    const where = s < 0 ? 'left' : 'right';
    // What stands on the doors: a round sign with a field for the name of the company, which is left empty here, and a note about the meter.
    if (!far) {
      skin.lay(where, round(0.362, 0.97, 0.12, near ? 20 : 8), WHITE);
      skin.lay(where, rect(0.097, 0.606, 0.919, 1.019), WHITE, { out: near ? 0.006 : 0.016 });
      skin.lay(where, rect(-0.805, -0.44, 0.965, 1.085), WHITE);
      skin.lay(where, rect(-0.805, -0.44, 0.965, 1.007), NOTE, { out: near ? 0.005 : 0.016 });
      mirror(pen, [[0.68, 1.325, s * 0.925]], [0.076, 0.112, 0.085], BLUE, near);
    }
    if (!near) continue;
    pen.tube(RUBBER, [0.75, 1.165, s * 0.785], [0.7, 1.215, s * 0.86], 0.034, 0.026, 5, false);
    pen.look(LENS, [[0.628, 1.222, 1.028], [0.604, 1.222, 1.024], [0.604, 1.315, 1.024], [0.628, 1.315, 1.028]].map(([x, y, z]) => [x, y, z * s]), [0, 0, s]);
    for (const [a, b] of [[0.193, 0.073], [0.053, -0.042], [-0.062, -0.117], [-0.137, -0.193]]) skin.lay(where, rect(0.352 + Math.min(-s * a, -s * b), 0.352 + Math.max(-s * a, -s * b), 0.957, 0.981), INK, { out: 0.009 });
    skin.lay(where, word(where, 'TEKSI', [0.362, 1.04], 0.03, { middle: true }), INK, { out: 0.006 });
    skin.lay(where, word(where, 'EKSEKUTIF', [0.362, 0.872], 0.026, { middle: true, narrow: 0.85 }), INK, { out: 0.006 });
    skin.lay(where, [rect(-0.78, -0.465, 1.053, 1.065), rect(-0.78, -0.465, 1.025, 1.037)], NOTE, { out: 0.006 });
    skin.lay(where, rect(-0.78, -0.465, 0.98, 0.992), WHITE, { out: 0.007 });
    skin.lay(where, rect(-0.828, -0.664, 1.239, 1.362), NOTE);
    skin.lay(where, [rect(-0.812, -0.68, 1.312, 1.342), rect(-0.812, -0.68, 1.258, 1.286)], WHITE, { out: 0.005 });
    // Gaps of the doors, the frame of the small window, the handles, the small lamp on the wing.
    line(skin, where, [[0.86, 1.137], [0.878, 1.1], [0.896, 0.94], [0.902, 0.6], [0.918, 0.44], [0.9, 0.39], [0.845, 0.372], [-0.146, 0.379], [-0.79, 0.381], [-0.862, 0.4], [-0.918, 0.45], [-1.08, 0.71], [-1.2, 0.82], [-1.224, 0.97], [-1.17, 1.21]], 0.008, SEAM);
    line(skin, where, [[-0.146, 0.379], [-0.12, 0.41], [-0.133, 0.57], [-0.139, 0.82], [-0.167, 1.173]], 0.008, SEAM);
    line(skin, where, [[-0.154, 1.19], [-0.217, 1.551]], 0.007, SEAM);
    line(skin, where, [[1.093, 1.197], [1.13, 1.235]], 0.007, SEAM);
    line(skin, where, [[1.94, 0.76], [1.862, 0.6935], [1.65, 0.695]], 0.008, SEAM);
    line(skin, where, [[-1.63, 0.655], [-1.96, 0.688], [-2.02, 0.71], [-2.06, 0.79]], 0.008, SEAM);
    for (const [x, y] of [[0.0035, 1.0215], [-1.031, 1.059]]) {
      skin.lay(where, round(x + 0.01, y, 0.062, 10, 0.042), BOWL);
      pen.tube(RUBBER, [x + 0.12, y - 0.002, s * 0.866], [x - 0.12, y + 0.004, s * 0.86], 0.017, 0.017, 6);
    }
    skin.lay(where, rect(1.074, 1.122, 0.974, 1.01), s < 0 ? WHITE_LEFT : WHITE_RIGHT, { out: 0.008 });
    // The edge of the roof.
    line(skin, 'top', [[0.4, 0.598], [0.19, 0.585], [-0.5, 0.58], [-1.76, 0.57]].map(([x, z]) => [x, z * s]), 0.012, SEAM);
  }
  // Only on the left: the flap of the tank.
  if (near) line(skin, 'left', rect(-1.765, -1.597, 0.957, 1.112, 0.03, 2), 0.007, SEAM, { closed: true });
}

// The white sign on the roof: a flat front that leans back, on a dark foot. It shines after dark.
function sign(pen, lod) {
  const ring = (y, x0, x1, z, c) => [[x1, y, z - c], [x1 - c, y, z], [x0 + c, y, z], [x0, y, z - c], [x0, y, c - z], [x0 + c, y, -z], [x1 - c, y, -z], [x1, y, c - z]];
  if (lod === 2) { pen.skin(GLOW, [[1.68, -0.01, 0.29, 0.15], [1.82, 0.03, 0.14, 0.12]].map(([y, x0, x1, z]) => [[x1, y, z], [x0, y, z], [x0, y, -z], [x1, y, -z]])); return; }
  pen.skin(matt(0x2c2d31), [ring(1.66, -0.02, 0.295, 0.158, 0.02), ring(1.703, -0.015, 0.288, 0.153, 0.02)]);
  pen.skin(GLOW, [ring(1.703, -0.01, 0.28, 0.148, 0.02), ring(1.724, -0.01, 0.279, 0.147, 0.02)]);
  pen.skin(GLOW, [ring(1.724, 0, 0.27, 0.14, 0.03), ring(1.802, 0.012, 0.176, 0.133, 0.04), ring(1.826, 0.028, 0.138, 0.12, 0.04), ring(1.835, 0.05, 0.11, 0.095, 0.03)]);
  if (lod) return;
  // Letters on the leaning front.
  const foot = [0.27, 1.724], top = [0.176, 1.802], long = Math.hypot(top[0] - foot[0], top[1] - foot[1]), up = [(top[0] - foot[0]) / long, (top[1] - foot[1]) / long];
  for (const [text, y, high, narrow] of [['TEKSI', 0.064, 0.05, 1.22], ['EKSEKUTIF', 0.014, 0.041, 0.76]]) {
    for (const r of word('front', text, [0, y], high, { bold: 0.2, slant: 0.12, narrow, middle: true })) pen.look(INK, r.map(([z, b]) => [foot[0] + up[0] * b + up[1] * 0.003, foot[1] + up[1] * b - up[0] * 0.003, z]), [1, 1, 0]);
  }
}

export const innova = {
  id: 'innova', name: 'Executive taxi, Toyota Innova', length: 4.585, width: 1.765, height: 1.84, radius: R, front: FRONT, rear: REAR, wheelbase: 2.75, colors: [[0xffffff, 1]], leans: false,
  eye: { x: 0.46, y: 1.36, z: 0.37 }, make: car,
};
