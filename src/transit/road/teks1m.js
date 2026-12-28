// The TEKS1M taxi of Kuala Lumpur: a Proton Exora with the front of the Bold, silver above and bronze below.
//
// Length, width, height and wheelbase were found by a search. All the rest was measured on eight photos whose cameras were worked out together: the taxi itself (front and left side:
// colours, lines, letters, wheel covers, sign on the roof), an older TEKS1M (front and right side: the round sign on the door, the paper in the window), three private cars with the
// same front (two from the left, one from the right), and three private cars from behind (two from the right, one from the left).
// Guessed, because no photo shows it: the rear of the taxi (shape, lamps, window and wiper are those of the private cars, in the colours of the taxi, without their spoiler), its right
// side (lines, letters and notice as on the left, the round sign and the paper as on the older one), what stands on its sign (it cannot be read), and most of the inside.
// Left out: the name of the company on the door (a bar stands there), the maker's emblem and the name of the car.

import { K } from '../../life/carshapes.js';
import { HEAD, LEFT, METAL, RIGHT, RUBBER, STOP, TAIL, cabin, dark, inside, line, matt, paint, tinted, wheels } from './fittings.js';
import { word } from './letters.js';
import { Skin, both, rect, round, stroke, whole } from './skin.js';

const FRONT = 1.37, REAR = -1.36, R = 0.305, HALF = 0.9045, LOW = 0.22;
const SILVER = paint(0x8f9398), BRONZE = paint(0x6b6150), SHINE = paint(0x968a75), SHADE = paint(0x3f382e), BLACK = dark(0x15181b), GAP = matt(0x101216), SEAM = matt(0x1f1b16), SEAM_ABOVE = matt(0x34373a);
const CLEAR = tinted(0x1a2226, 0.27), FRONT_PANE = tinted(0x12191d, 0.4), REAR_PANE = tinted(0x0d1316, 0.56), QUARTER_PANE = tinted(0x0d1316, 0.7), PLASTIC = matt(0x1b1d1f), RIB = matt(0x2b2e31);
const WHITE = matt(0xe4e6e5), INK = matt(0x17191c), BLUE = matt(0x3d4668), YELLOW = matt(0xd9b01e), RED = matt(0xa81a22), DARK_RED = matt(0x6e1f27), BAND = matt(0x33241f), BROWN = matt(0x49332b);
const GREY = { hex: 0x62686c, kind: K.metal }, BAR = { hex: 0x3f4447, kind: K.metal }, CHROME = { hex: 0x8d9296, kind: K.metal }, LENS = { hex: 0x767d81, kind: K.metal }, DIM = { hex: 0x34383b, kind: K.metal }, SMOKE = { hex: 0x3b3127, kind: K.metal }, PALE = { hex: 0x6e6352, kind: K.metal }, GLOW = { hex: 0xe8e9e4, kind: K.lamp };
const PLATE = 'HWC 7264';

// Where silver meets bronze, from the end of the chrome strip along the bonnet to the small window: x, y, z.
const EDGE = [[2.145, 0.709, 0.44], [2.1, 0.777, 0.545], [2.06, 0.806, 0.577], [1.94, 0.857, 0.633], [1.78, 0.902, 0.713], [1.43, 0.956, 0.792], [1.16, 0.999, 0.806]];
// The edge of a wheel arch, from the middle of the wheel.
const ARCH = [[0.355, 0.1], [0.355, 0.32], [0.335, 0.43], [0.28, 0.54], [0.19, 0.625], [0.07, 0.676], [-0.06, 0.682], [-0.17, 0.648], [-0.242, 0.606], [-0.3, 0.548], [-0.34, 0.475], [-0.378, 0.32], [-0.38, 0.1]];
// The windows of the doors with their black edges, the small one in front of them and the strip below: one outline, from the lower front corner upwards.
const DOORS = [
  [1.16, 0.999], [1.147, 1.028], [1.08, 1.081], [0.85, 1.219], [0.835, 1.236], [0.745, 1.277], [0.504, 1.41], [0.258, 1.511], [0.028, 1.564], [-0.097, 1.57], [-0.11, 1.545], [-0.084, 1.342], [-0.022, 1.121],
  [-0.19, 1.134], [-0.222, 1.404], [-0.232, 1.571], [-0.262, 1.584], [-0.36, 1.594], [-0.59, 1.598], [-0.98, 1.593], [-1.038, 1.428], [-1.092, 1.325], [-1.09, 1.193], [-1.08, 1.176], [-0.1, 1.103], [0.44, 1.057],
];
const QUARTER = [[-1.078, 1.602], [-1.85, 1.57], [-1.9, 1.45], [-1.94, 1.331], [-1.95, 1.225], [-1.222, 1.184], [-1.156, 1.333], [-1.078, 1.57]];
// The panes themselves, smaller than the black around them: windscreen and rear window (from the middle to the side), then those of a side from the front to the rear.
const SCREEN = [[0, 1.497], [0.3, 1.492], [0.54, 1.48], [0.58, 1.468], [0.627, 1.4], [0.678, 1.2], [0.688, 1.135], [0.68, 1.115], [0, 1.105]];
const BACK = [[0, 1.548], [0.44, 1.545], [0.48, 1.525], [0.513, 1.3], [0.5, 1.255], [0.46, 1.235], [0.35, 1.225], [0, 1.21]];
const PANES = [
  [[1.128, 1.024], [0.985, 1.118], [0.875, 1.185], [0.92, 1.034]],
  [[0.742, 1.258], [0.513, 1.4], [0.268, 1.499], [0.034, 1.553], [-0.08, 1.56], [-0.092, 1.54], [-0.07, 1.342], [-0.008, 1.126], [0.81, 1.05]],
  [[-0.25, 1.571], [-0.22, 1.199], [-0.208, 1.139], [-1.07, 1.196], [-1.075, 1.31], [-1.027, 1.436], [-0.968, 1.582], [-0.58, 1.586], [-0.28, 1.581]],
  [[-1.2, 1.548], [-1.575, 1.543], [-1.602, 1.525], [-1.705, 1.3], [-1.7, 1.272], [-1.68, 1.262], [-1.315, 1.243], [-1.29, 1.258], [-1.175, 1.515]],
];
const LAMP = [[0.407, 0.643], [0.76, 0.692], [0.784, 0.757], [0.788, 0.81], [0.772, 0.872], [0.747, 0.898], [0.715, 0.904], [0.642, 0.864], [0.53, 0.766], [0.485, 0.735]];
const OPENING = [[0, 0.42], [0.24, 0.42], [0.637, 0.463], [0.614, 0.405], [0.575, 0.335], [0.535, 0.316], [0.44, 0.302], [0, 0.284]];
const VENT = [[0.7, 0.567], [0.679, 0.52], [0.656, 0.409], [0.628, 0.291], [0.7, 0.294], [0.719, 0.411], [0.743, 0.574]];
const TAIL_LAMP = [[0.554, 1.585], [0.588, 1.437], [0.62, 1.207], [0.643, 1.07], [0.64, 0.966], [0.752, 1.011], [0.784, 1.046], [0.797, 1.09], [0.771, 1.184], [0.7245, 1.331], [0.702, 1.4], [0.624, 1.577]];
// The lip under the front bumper, from its tip to the wheel: where, how far it stands out, the heights of its upper edge, its nose and its lower edge.
const LIP = [['front', 0.5, 0.004, 0.252, 0.249, 0.236], ['front', 0.56, 0.016, 0.261, 0.253, 0.224], ['front', 0.69, 0.03, 0.28, 0.269, LOW], ['side', 2.02, 0.03, 0.313, 0.302, LOW], ['side', 1.95, 0.03, 0.322, 0.312, LOW], ['side', 1.728, 0.03, 0.32, 0.311, 0.214]];
// A mirror seen from behind: how far outwards, how high.
const MIRROR = [[0, -0.09], [0, 0.072], [0.018, 0.085], [0.142, 0.067], [0.172, 0.035], [0.184, -0.012], [0.179, -0.05], [0.155, -0.072]];

// From afar an outline does with fewer corners: those go that change it by less than 1.8 cm in the middle form, 5 cm in the far one. What lies in the middle of the car stays.
const few = (ring, lod, much = [0, 0.018, 0.05][lod]) => {
  const list = [...ring];
  for (;;) {
    let at = -1, best = much;
    list.forEach(([a, b], i) => {
      const p = list.at(i - 1), q = list[(i + 1) % list.length], u = q[0] - p[0], v = q[1] - p[1], off = Math.abs((a - p[0]) * v - (b - p[1]) * u) / Math.hypot(u, v);
      if (a && off < best) { at = i; best = off; }
    });
    if (at < 0 || list.length < 4) return list;
    list.splice(at, 1);
  }
};

// The cover of a wheel: nine rounded openings near its edge, a flat cap without a sign.
const cover = ({ band, disc, piece }) => {
  const tone = { hex: 0x84898a, kind: K.metal }, pale = { hex: 0xb4b7b6, kind: K.metal }, hole = matt(0x121416), ring = (rad, off) => Array.from({ length: 12 }, (_, i) => [rad, (i / 6) * Math.PI, off]);
  band(tone, 0.67, 0.92, 0.61, 0.99);
  disc(tone, 0.61, 0.97);
  for (let i = 0; i < 9; i++) {
    const t = ((i + 0.3) / 9) * Math.PI * 2;
    piece(pale, [[0.4, t - 0.13, 0.985], [0.6, t - 0.235, 0.985], [0.6, t + 0.235, 0.985], [0.4, t + 0.13, 0.985]]);
    piece(hole, [[0.42, t - 0.07, 1], [0.47, t - 0.185, 1], [0.592, t - 0.185, 1], [0.592, t + 0.185, 1], [0.47, t + 0.185, 1], [0.42, t + 0.07, 1]]);
  }
  piece(pale, ring(0.2, 0.99));
  piece(tone, ring(0.185, 1.005));
};

function car(pen, lod) {
  // From afar the body does with fewer heights.
  const near = !lod, far = lod === 2, half = (ring) => whole(few(ring, lod)), kept = [null, [LOW, 0.57, 0.79, 0.89, 1.06, 1.16, 1.56, 1.671], [LOW, 0.79, 1.06, 1.56, 1.671]][lod], rows = (list) => (kept ? list.filter(([y]) => kept.includes(y)) : list);
  const skin = new Skin({
    ends: [-2.296, 2.296],
    side: rows([[LOW, far ? 0.825 : 0.841], [0.33, 0.86], [0.57, 0.889], [0.7, HALF], [0.79, near ? 0.89 : HALF], [0.89, 0.883], [0.98, 0.867], [1.06, 0.847], [1.16, 0.801], [1.56, 0.647], [1.62, 0.608], [1.655, 0.54], [1.671, 0.44]]),
    nose: rows([[LOW, 0], [0.33, 0], [0.57, 0.03], [0.7, 0.087], [0.79, 0.096], [0.89, 0.267], [0.98, 0.517], [1.06, 0.803], [1.16, 1.049], [1.4, 1.533], [1.56, 1.893], [1.62, 2.158], [1.655, 2.391], [1.671, 2.6]]),
    tail: rows([[LOW, near ? 0.072 : 0], [0.33, 0], [0.57, 0], [0.7, 0.07], [0.98, 0.066], [1.06, 0.087], [1.16, 0.144], [1.4, 0.276], [1.56, 0.352], [1.62, 0.367], [1.655, 0.48], [1.671, 0.8]]),
    front: far ? [[0, 0], [0.78, 0.3], [HALF, 1.6]] : [[0, 0], [0.33, 0.039], [0.6, 0.112], [0.74, 0.212], [0.82, 0.38], [0.87, 0.725], [HALF, 1.6]],
    rear: [[0, 0], [0.35, 0.01], [0.62, 0.079], [0.8, 0.158], [0.87, 0.323], [HALF, 0.9]],
    bend: [[0.7, 1], [0.98, 1.06], [1.16, 0.464], [1.4, 0.182], [1.671, 0.21]],
    crown: 0.022,
  }, SILVER, lod);

  // Bronze: the bumpers, the wings and the doors up to the black strip, the tailgate up to its window.
  skin.cut('front', half([[0, 0.7], [0.4, 0.704], ...EDGE.map(([, y, z]) => [z, y]), [0.95, 0.999], [0.95, 0.1], [0, 0.1]]), BRONZE);
  skin.cut('rear', half([[0, 1.17], [0.26, 1.186], [0.617, 1.22], [0.95, 1.22], [0.95, 0.1], [0, 0.1]]), BRONZE);
  skin.cut('sides', few([[2.4, 0.705], ...EDGE.map(([x, y]) => [x, y]), [0.93, 1.02], [-0.1, 1.112], [-1.08, 1.184], [-1.222, 1.19], [-1.95, 1.232], [-2.4, 1.22], [-2.4, 0.1], [2.4, 0.1]], lod), BRONZE);

  // Windows. The pillars between them and the frames above are silver.
  skin.cut('front', half([[0, 1.522], [0.3, 1.517], [0.55, 1.503], [0.603, 1.492], [0.65, 1.4], [0.715, 1.13], [0.716, 1.085], [0.697, 1.066], [0, 1.063]]), BLACK);
  skin.cut('rear', half([[0, 1.614], [0.4, 1.606], [0.56, 1.592], [0.6, 1.46], [0.64, 1.214], [0.26, 1.177], [0, 1.161]]), BLACK);
  skin.cut('sides', far ? [[1.16, 1.0], [0.258, 1.511], [-0.2, 1.59], [-1.85, 1.57], [-1.95, 1.225]] : [few(DOORS, lod), few(QUARTER, lod)], BLACK);
  if (near) {
    skin.cut('front', whole(SCREEN), CLEAR);
    skin.cut('rear', whole(BACK), REAR_PANE);
    PANES.forEach((ring, i) => skin.cut('sides', ring, [FRONT_PANE, FRONT_PANE, REAR_PANE, QUARTER_PANE][i]));
  }

  for (const x of [FRONT, REAR]) skin.cut('sides', few(ARCH.map(([a, y]) => [x + a, y]), lod), near ? null : GAP);
  // The rear bumper ends higher than the sills: see under().
  const rise = (x) => (far ? 0.1 : 0.25 + (-1.72 - x) * 0.13);
  if (!far) {
    skin.cut('sides', [[-1.72, 0.1], [-1.72, rise(-1.72)], [-2.4, rise(-2.4)], [-2.4, 0.1]], null);
    skin.cut('rear', whole([[0, rise(-2.296)], [0.59, rise(-2.217)], [0.763, rise(-2.138)], [0.83, rise(-1.973)], [0.9, rise(-1.8)], [0.9, 0.1], [0, 0.1]]), null);
  }

  front(pen, skin, lod);
  rear(pen, skin, lod);
  sides(pen, skin, lod);
  skin.draw(pen);
  under(pen, skin.floor, rise, far);
  if (!far) lip(pen, skin, near);
  sign(pen, lod);
  wheels(pen, lod, { axles: [[FRONT, true, false], [REAR, false, false]], r: R, tyre: 0.195, wide: 0.86, half: HALF, cap: () => cover, up: 0.09, low: LOW + 0.012, skin, cover: null });
  if (!near) return;
  walls(pen, skin);
  cabin(pen, { from: -0.9, to: 0.93, half: 0.8, floor: 0.4, dash: [0.74, 1.02], rows: [[-0.02, [[0.37, 0.5], [-0.37, 0.5]]]], rest: 1.1, sits: { x: -0.02, z: 0.37, head: 1.33 }, tone: 0x2b2d30 });
  // Behind the front seats only what one sees through the dark panes: the floor over the rear wheels with a step from the lower one, the backs of two benches and their head rests.
  const cloth = inside(0x2b2d31), mat = matt(0x26272a);
  pen.look(mat, whole([[0.8, -0.89], [0.8, -1.9], [0.58, -2.14]]).map(([z, x]) => [x, 0.76, z]), [0, 1, 0]);
  pen.box(mat, -0.93, -0.89, 0.38, 0.76, -0.8, 0.8, 'X');
  for (const [x, wide] of [[-0.92, 0.65], [-1.64, 0.53]]) {
    pen.box(cloth, x - 0.07, x + 0.07, 0.6, 1.17, -wide, wide, 'xXYzZ');
    for (const s of [-1, 1]) pen.box(cloth, x - 0.1, x, 1.2, 1.35, s * wide * 0.56 - 0.13, s * wide * 0.56 + 0.13, 'xXYzZ');
  }
}

// A smooth piece: one direction for every corner.
function soft(pen, mat, pts, ns) {
  const [a, b, c] = pts, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  if (n[0] * ns[0][0] + n[1] * ns[0][1] + n[2] * ns[0][2] < 0) { pts = [...pts].reverse(); ns = [...ns].reverse(); }
  pen.face(mat, pts, ns, pts.map((p) => [9, p[1]]));
}

function lip(pen, skin, near) {
  for (const s of [-1, 1]) {
    const rows = LIP.filter((_, i) => near || i === 0 || i === 3 || i === 5).map(([where, a, out, top, nose, low]) => {
      const { p, n } = where === 'front' ? skin.spot('front', a * s, 0.3) : skin.spot(s < 0 ? 'left' : 'right', a, 0.3), l = Math.hypot(n[0], n[2]), k = Math.hypot(top - nose, out), at = (far, y) => [p[0] + (n[0] / l) * far, y, p[2] + (n[2] / l) * far];
      return { pts: [at(0.002, top), at(out, nose), at(out - 0.004, low), at(-0.1, low + 0.004)], ledge: [(n[0] / l) * ((top - nose) / k), out / k, (n[2] / l) * ((top - nose) / k)], face: [n[0] / l, 0, n[2] / l] };
    });
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      soft(pen, SHINE, [a.pts[0], b.pts[0], b.pts[1], a.pts[1]], [a.ledge, b.ledge, b.ledge, a.ledge]);
      soft(pen, BRONZE, [a.pts[1], b.pts[1], b.pts[2], a.pts[2]], [a.face, b.face, b.face, a.face]);
      if (near) pen.look(GAP, [a.pts[2], b.pts[2], b.pts[3], a.pts[3]], [0, -1, 0]);
    }
    pen.look(GAP, rows.at(-1).pts, [-1, 0, 0]);
  }
}

// The underside: flat, behind the rear wheels it rises to the edge of the bumper.
function under(pen, floor, rise, far) {
  if (far) { pen.face(GAP, [...floor].reverse(), [0, -1, 0]); return; }
  const cut = (x, keep) => floor.flatMap((p, i) => { const q = floor[(i + 1) % floor.length], a = (p[0] - x) * keep, b = (q[0] - x) * keep, t = a / (a - b); return [...(a >= 0 ? [p] : []), ...(a * b < 0 ? [p.map((v, k) => v + (q[k] - v) * t)] : [])]; });
  pen.look(GAP, cut(-1.72, 1), [0, -1, 0]);
  pen.look(GAP, [[-1.72, LOW, -0.83], [-1.72, LOW, 0.83], [-1.72, 0.36, 0.83], [-1.72, 0.36, -0.83]], [-1, 0, 0]);
  pen.look(GAP, cut(-1.72, -1).map(([x, , z]) => [x - 0.02, rise(x), z * 1.01]), [0, -1, 0]);
}

// What one sees of the inside through the windows: plain walls behind the paint, pale above and dark below, a frame around each pane, the top of the dashboard and a ceiling.
// Walls and frames share their corners, so that no strip of sky shows between them.
function walls(pen, skin) {
  const cloth = matt(0x7d796e), door = matt(0x3b3c3d), on = (where, a, b, deep = 0.045) => { const { p, n } = skin.spot(where, a, b); return p.map((v, i) => v - n[i] * deep); };
  const middle = (list) => [0, 1, 2].map((k) => list.reduce((sum, p) => sum + p[k] / list.length, 0)), mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
  // A wall between two rows of corners; a corner that is named twice makes a triangle.
  const strip = (mat, one, two) => { for (let i = 1; i < one.length; i++) { const q = [one[i - 1], one[i], two[i], two[i - 1]].filter((p, k, all) => p !== all[(k + 1) % 4]), c = middle(q); pen.look(mat, q, [-0.4 - c[0], 1.25 - c[1], -c[2]]); } };
  // The frame of a pane, from the glass to the walls. Gives back the corners at the walls.
  const frame = (where, ring) => {
    const [out, back] = [0.003, 0.045].map((deep) => ring.map(([a, b]) => on(where, a, b, deep))), c = middle(out);
    out.forEach((p, i) => { const j = (i + 1) % ring.length; pen.look(PLASTIC, [p, out[j], back[j], back[i]], c.map((v, k) => v - p[k])); });
    return back;
  };
  frame('front', whole(SCREEN));
  frame('rear', whole(BACK));
  // The ceiling sinks towards the windscreen as the roof does. It reaches 1.5 cm beyond the upper edge of the walls.
  const [fore, bend, aft] = [[0.16, 1.55, 0.54], [-0.12, 1.6, 0.57], [-1.86, 1.6, 0.52]], above = (x) => (x > bend[0] ? mix(bend, fore, (x - bend[0]) / 0.28) : mix(bend, aft, (bend[0] - x) / 1.74));
  for (const [a, b] of [[[0.175, 1.547, 0.555], [-0.12, 1.6, 0.585]], [[-0.12, 1.6, 0.585], [-1.875, 1.6, 0.535]]]) pen.look(cloth, [a, [a[0], a[1], -a[2]], [b[0], b[1], -b[2]], b], [0, -1, 0]);
  for (const s of [-1, 1]) {
    const where = s < 0 ? 'left' : 'right', low = (x, y) => on(where, x, y, 0.085), end = (name, list) => list.map(([z, y]) => on(name, z * s, y)), own = ([x, y, z]) => [x, y, z * s];
    const [small, first, second, last] = PANES.map((ring) => frame(where, ring)), w = end('front', SCREEN), r = end('rear', BACK), step = mix(second[2], second[3], 0.8);
    // The doors down to the floor, which is lower ahead of the rear wheels, and the tailgate.
    strip(door, [small[0], small[3], first[8], first[7], second[2], step], [low(1.128, 0.96), low(0.92, 0.38), low(0.81, 0.38), low(-0.008, 0.38), low(-0.208, 0.38), low(-0.9, 0.38)]);
    strip(door, [step, second[3], last[6], last[5], r[5], r[6], r[7]], [low(-0.9, 0.74), low(-1.07, 0.74), low(-1.315, 0.74), low(-1.68, 0.74), ...end('rear', [[0.46, 0.65], [0.35, 0.65], [0, 0.65]])]);
    strip(door, [small[3], small[2]], [first[8], first[0]]);
    // From the dashboard to the windscreen.
    strip(door, [w[8], w[7], w[7]], [[0.925, 1.015, 0], [0.925, 1.015, 0.8 * s], small[0]]);
    // The pillars from the front to the rear, then what lies above the windows, from the middle of the windscreen to the middle of the rear window.
    strip(cloth, [w[7], w[6], w[6], w[5], w[5], w[4], w[3]], [small[0], small[0], small[1], small[2], first[0], first[1], first[2]]);
    strip(cloth, [first[7], first[6], first[5], first[4]], [second[2], second[1], second[0], second[0]]);
    strip(cloth, second.slice(3, 7), [last[6], last[7], last[8], last[0]]);
    strip(cloth, last.slice(1, 6), r.slice(1, 6));
    const top = [first[3], first[4], second[0], second[8], second[7], second[6], last[0], last[1]], [a, b] = [own(fore), own(aft)];
    strip(cloth, [w[0], w[1], w[2], w[3], first[2], ...top, r[1], r[0]], [[fore[0], fore[1], 0], a, a, a, a, ...top.map((p) => own(above(p[0]))), b, [aft[0], aft[1], 0]]);
  }
}

function front(pen, skin, lod) {
  const near = !lod, far = lod === 2, up = { out: [0.007, 0.022, 0.05][lod] }, across = (half) => [...[...half].reverse().map(([z, y]) => [-z, y]), ...half.filter(([z]) => z)], half = (ring) => whole(few(ring, lod));
  // Below the bonnet a dark gap, a strip of chrome, and the grille: a flat V with three bars between two grey pieces. An oval without a sign.
  skin.lay('front', half([[0, 0.711], [0.452, 0.718], [0.46, 0.708], [0.372, 0.609], [0.302, 0.6], [0, 0.546]]), GAP);
  skin.lay('front', half([[0, 0.695], [0.3, 0.703], [0.452, 0.711], [0.433, 0.682], [0.2, 0.675], [0, 0.674]]), METAL, up);
  if (!far) {
    for (const [y, z, mid] of near ? [[0.65, 0.33, 0.648], [0.622, 0.31, 0.619], [0.592, 0.21, 0.59]] : [[0.645, 0.33, 0.642], [0.61, 0.28, 0.606]]) skin.lay('front', stroke(across([[0, mid], [z, y]]), near ? 0.008 : 0.012), BAR, up);
    skin.lay('front', round(0, 0.647, 0.044, near ? 12 : 6, 0.047), near ? METAL : GREY, { out: near ? 0.016 : 0.03 });
  }
  if (near) {
    skin.lay('front', both([[0.354, 0.677], [0.43, 0.68], [0.37, 0.611], [0.306, 0.605]]), PLASTIC, up);
    skin.lay('front', stroke(across([[0, 0.557], [0.296, 0.608], [0.35, 0.674]]), 0.007), GREY, up);
    skin.lay('front', round(0, 0.647, 0.035, 10, 0.038), matt(0x24282c), { out: 0.019 });
  }
  // The head lamps: a grey lens, in it a dark chamber with the reflector, and outside a small dark one with a bulb and the amber one.
  for (const s of [-1, 1]) {
    const own = (ring) => few(ring, lod).map(([z, y]) => [z * s, y]);
    if (far) { skin.lay('front', own(LAMP), HEAD, { uv: 'box' }); continue; }
    skin.lay('front', own(LAMP), LENS, { out: near ? 0.004 : 0.012 });
    if (near) skin.lay('front', own([[0.443, 0.662], [0.464, 0.706], [0.501, 0.752], [0.565, 0.795], [0.61, 0.819], [0.65, 0.828], [0.685, 0.822], [0.725, 0.784], [0.73, 0.737], [0.722, 0.692], [0.6, 0.672]]), DIM, { out: 0.0055 });
    skin.lay('front', own([[0.577, 0.682], [0.573, 0.732], [0.589, 0.766], [0.617, 0.797], [0.646, 0.811], [0.675, 0.809], [0.713, 0.777], [0.718, 0.737], [0.711, 0.697]]), HEAD, { ...up, uv: 'box' });
    if (near) line(skin, 'front', own([[0.407, 0.643], [0.76, 0.692], [0.784, 0.757], [0.788, 0.81], [0.766, 0.885]]), 0.012, GAP, { out: 0.002 });
    skin.lay('front', own([[0.712, 0.823], [0.736, 0.842], [0.757, 0.829], [0.778, 0.784], [0.768, 0.754], [0.742, 0.744]]), DIM, up);
    if (near) skin.lay('front', own([[0.738, 0.79], [0.748, 0.805], [0.767, 0.788], [0.765, 0.757], [0.745, 0.751]]), HEAD, { out: 0.01, uv: 'box' });
    skin.lay('front', own([[0.742, 0.823], [0.754, 0.829], [0.768, 0.803], [0.757, 0.798]]), { ...(s < 0 ? LEFT : RIGHT), hex: 0x9a4a24 }, { out: near ? 0.012 : 0.034 });
  }
  // The bumper: a dark opening, round covers instead of fog lamps, an air vent at each end.
  skin.lay('front', half(OPENING), GAP);
  skin.lay('front', both(few(VENT, lod)), GAP);
  if (near) {
    skin.lay('front', both([[0.38, 0.434], [0.632, 0.46], [0.608, 0.402], [0.572, 0.338], [0.533, 0.32], [0.44, 0.306], [0.324, 0.298], [0.344, 0.34]]), PLASTIC, { out: 0.005 });
    skin.lay('front', both(round(0.474, 0.374, 0.047, 10, 0.047)), GAP, { out: 0.007 });
    skin.lay('front', stroke(across([[0, 0.352], [0.342, 0.354]]), 0.01), RIB, up);
    // Bright edges under the grille, under the opening and beside the vents, a shadow over them.
    skin.lay('front', stroke(across([[0, 0.536], [0.374, 0.603], [0.41, 0.63], [0.6, 0.655]]), 0.012), SHINE);
    skin.lay('front', stroke(across([[0, 0.276], [0.44, 0.293], [0.54, 0.308], [0.584, 0.336]]), 0.01), SHINE);
    for (const s of [-1, 1]) line(skin, 'front', [[0.748 * s, 0.59], [0.735 * s, 0.511], [0.71 * s, 0.343], [0.703 * s, 0.293]], 0.007, SHINE);
    skin.lay('front', both([[0.594, 0.563], [0.681, 0.584], [0.743, 0.598], [0.741, 0.586], [0.696, 0.577]]), SHADE);
  }
  // The plate stands on a black holder.
  if (!far) {
    pen.box(GAP, 2.2, 2.306, 0.392, 0.526, -0.244, 0.244, near ? 'XyYzZ' : 'zZ');
    for (const [mat, x, wide, high] of near ? [[GREY, 2.308, 0.24, 0.062], [WHITE, 2.3095, 0.23, 0.053]] : [[WHITE, 2.31, 0.24, 0.062]]) pen.look(mat, [[x, 0.459 - high, -wide], [x, 0.459 - high, wide], [x, 0.459 + high, wide], [x, 0.459 + high, -wide]], [1, 0, 0]);
  }
  if (!near) return;
  for (const r of word('front', PLATE, [0, 0.422], 0.074, { bold: 0.15, middle: true, narrow: 0.84 })) pen.look(INK, r.map(([z, y]) => [2.311, y, z]), [1, 0, 0]);
  // The name on the bonnet is read from the front.
  skin.lay('top', word('top', 'TEKS1M', [0, 0], 0.102, { bold: 0.19, narrow: 1.42, gap: 0.16, middle: true }).map((r) => r.map(([x, z]) => [2.108 - x, -0.033 - z])), BLUE);
  // The gap around the bonnet, laid from the front where the skin is steep; the washers, the wipers, papers behind the glass.
  for (const s of [-1, 1]) {
    line(skin, 'front', EDGE.slice(0, 3).map(([, y, z]) => [z * s, y]), 0.009, SEAM);
    line(skin, 'top', [...EDGE.slice(2, -2).map(([x, , z]) => [x, z]), [1.56, 0.757], [1.46, 0.781], [1.404, 0.773], [1.34, 0.729], [1.298, 0.684]].map(([x, z]) => [x, z * s]), 0.008, SEAM);
    skin.lay('front', rect(s * 0.28 - 0.013, s * 0.28 + 0.013, 1.02, 1.03), GAP, { out: 0.012 });
  }
  const on = ([z, y], far) => { const { p, n } = skin.spot('front', z, y); return p.map((v, i) => v + n[i] * far); };
  for (const [foot, joint, from, to] of [[[0.505, 1.066], [0.41, 1.104], [0.234, 1.107], [-0.333, 1.107]], [[0.064, 1.073], [-0.03, 1.107], [-0.367, 1.108], [-0.685, 1.115]]]) {
    pen.tube(RUBBER, on(foot, 0.012), on(joint, 0.03), 0.013, 0.01, 4, false);
    pen.tube(RUBBER, on(joint, 0.03), on([(from[0] + to[0]) / 2, from[1]], 0.034), 0.009, 0.007, 4, false);
    pen.tube(RUBBER, on(from, 0.02), on(to, 0.02), 0.011, 0.01, 4, false);
  }
  skin.lay('front', [[-0.505, 1.404], [-0.62, 1.397], [-0.636, 1.327], [-0.519, 1.337]], matt(0xd6cf9a));
  skin.lay('front', [round(-0.585, 1.3, 0.045, 8, 0.028), rect(-0.63, -0.545, 1.232, 1.256)], WHITE);
}

function rear(pen, skin, lod) {
  const near = !lod, far = lod === 2, up = { out: [0.007, 0.022, 0.05][lod] }, half = (ring) => whole(few(ring, lod));
  // The tail lamps reach around the corner to the side window. By day they are smoky: above the indicator in a pale frame, then a pale field with round lamps, below a grey one.
  for (const s of [-1, 1]) {
    const own = (ring) => few(ring, lod).map(([z, y]) => [z * s, y]), blink = s < 0 ? LEFT : RIGHT;
    skin.lay('rear', own(TAIL_LAMP), far ? { ...TAIL, hex: 0x3f3936 } : SMOKE, { out: [0.004, 0.012, 0.025][lod] });
    if (!far) skin.lay(s < 0 ? 'left' : 'right', few([[-1.882, 1.4], [-1.912, 1.282], [-1.928, 1.184], [-1.953, 1.136], [-1.985, 1.092], [-2.005, 1.14], [-1.987, 1.25], [-1.961, 1.4]], lod), SMOKE, { out: near ? 0.004 : 0.012 });
    if (near) skin.lay('rear', own([[0.574, 1.527], [0.633, 1.523], [0.649, 1.49], [0.693, 1.356], [0.679, 1.293], [0.624, 1.243], [0.612, 1.294]]), PALE, up);
    skin.lay('rear', own([[0.589, 1.479], [0.642, 1.481], [0.68, 1.4], [0.681, 1.361], [0.655, 1.315], [0.62, 1.306]]), { ...blink, hex: 0x43372f }, near ? { out: 0.01 } : up);
    skin.lay('rear', own([[0.629, 1.207], [0.676, 1.259], [0.712, 1.29], [0.72, 1.283], [0.76, 1.167], [0.761, 1.134], [0.647, 1.133]]), { ...STOP, hex: near ? 0x7a736a : 0x645e58 }, up);
    if (!far) skin.lay('rear', own([[0.644, 1.109], [0.765, 1.119], [0.768, 1.091], [0.751, 1.05], [0.65, 1.027]]), near ? { hex: 0x54493a, kind: K.metal } : { ...TAIL, hex: 0x54493a }, up);
    if (near) for (const [z, y] of [[0.711, 1.261], [0.689, 1.243], [0.665, 1.222], [0.726, 1.22], [0.705, 1.211], [0.683, 1.198], [0.65, 1.196], [0.74, 1.185], [0.717, 1.179], [0.689, 1.173], [0.656, 1.169], [0.75, 1.154], [0.725, 1.151], [0.697, 1.147], [0.661, 1.143]]) skin.lay('rear', round(z * s, y, 0.0125, 6), { ...TAIL, hex: 0x2f2b29 }, { out: 0.01 });
  }
  // A strip of chrome over the plate, which lies in a hollow; below the bumper a black part with two red reflectors.
  skin.lay('rear', half([[0, 1.01], [0.637, 1.014], [0.637, 0.967], [0.38, 0.957], [0, 0.952]]), CHROME, up);
  skin.lay('rear', half([[0, 0.467], [0.61, 0.467], [0.7, 0.452], [0.76, 0.416], [0.79, 0.35], [0.79, 0.29], [0.52, 0.317], [0, 0.325]]), PLASTIC);
  if (far) { skin.lay('rear', rect(-0.257, 0.257, 0.806, 0.93), WHITE); return; }
  if (near) skin.lay('rear', whole([[0, 0.952], [0.36, 0.956], [0.33, 0.84], [0.297, 0.766], [0.265, 0.748], [0, 0.728]]), paint(0x564d3f));
  skin.lay('rear', rect(-0.257, 0.257, 0.806, 0.93), near ? GREY : WHITE, { out: 0.012 });
  skin.lay('rear', both([[0.528, 0.419], [0.665, 0.417], [0.645, 0.383], [0.535, 0.382]]), { hex: 0x9a201b, kind: K.metal }, up);
  if (!near) return;
  skin.lay('rear', rect(-0.247, 0.247, 0.815, 0.921), WHITE, { out: 0.014 });
  skin.lay('rear', word('rear', PLATE, [0, 0.831], 0.074, { bold: 0.15, middle: true, narrow: 0.84 }), INK, { out: 0.016 });
  skin.lay('rear', whole([[0, 0.744], [0.26, 0.763], [0.292, 0.776], [0.294, 0.762], [0.265, 0.744], [0, 0.724]]), SHINE, { out: 0.005 });
  skin.lay('rear', round(0, 1.086, 0.042, 12, 0.044), METAL, up);
  skin.lay('rear', round(0, 1.086, 0.034, 10, 0.036), matt(0x24282c), { out: 0.01 });
  skin.lay('rear', rect(-0.12, 0.12, 1.555, 1.572), { ...STOP, hex: 0x5c1b18 });
  // The gaps of the tailgate and of the bumper, the wiper.
  line(skin, 'rear', [[-0.64, 0.96], [-0.637, 0.736], [-0.613, 0.683], [-0.586, 0.65], [-0.5, 0.647], [0.5, 0.647], [0.586, 0.65], [0.613, 0.683], [0.637, 0.736], [0.64, 0.96]], 0.006, SEAM);
  for (const s of [-1, 1]) {
    line(skin, 'rear', [[s * 0.749, 1.0], [s * 0.749, 0.735]], 0.005, SEAM);
    line(skin, 'rear', [[s * 0.64, 0.736], [s * 0.845, 0.733]], 0.005, SEAM);
    line(skin, 'rear', [[s * 0.505, 0.475], [s * 0.525, 0.509], [s * 0.845, 0.496]], 0.007, SHINE);
  }
  const on = ([z, y], far) => { const { p, n } = skin.spot('rear', z, y); return p.map((v, i) => v + n[i] * far); };
  pen.tube(RUBBER, on([-0.165, 1.082], 0.005), on([-0.17, 1.086], 0.035), 0.022, 0.018, 6);
  pen.tube(RUBBER, on([-0.17, 1.086], 0.03), on([-0.09, 1.176], 0.035), 0.013, 0.012, 4, false);
  pen.tube(RUBBER, on([-0.09, 1.176], 0.035), on([0.15, 1.2], 0.034), 0.012, 0.008, 4, false);
  pen.tube(RUBBER, on([-0.1, 1.17], 0.018), on([0.37, 1.202], 0.018), 0.012, 0.01, 4, false);
}

function sides(pen, skin, lod) {
  const near = !lod, far = lod === 2;
  for (const s of [-1, 1]) {
    const where = s < 0 ? 'left' : 'right';
    // Lines swing from the front arch back over the doors: a thin one, a dark band that ends in a line, below it a brown one.
    skin.lay(where, few([
      [1.725, 0.624], [1.675, 0.693], [1.581, 0.757], [1.53, 0.784], [1.456, 0.809], [1.371, 0.828], [1.271, 0.839], [1.161, 0.84], [0.76, 0.815], [0.45, 0.811], [-0.246, 0.842],
      [-0.248, 0.833], [-0.11, 0.822], [0.057, 0.798], [0.292, 0.779], [0.578, 0.766], [0.959, 0.759], [1.267, 0.785], [1.376, 0.784], [1.453, 0.776], [1.525, 0.756], [1.647, 0.692], [1.691, 0.657],
    ], lod), BAND);
    if (!far) {
      skin.lay(where, few([
        [1.609, 0.605], [1.577, 0.66], [1.513, 0.712], [1.415, 0.748], [1.267, 0.77], [1.153, 0.766], [0.962, 0.743], [0.462, 0.719], [0.127, 0.727], [-0.236, 0.749],
        [-0.231, 0.724], [0.13, 0.695], [0.461, 0.683], [0.854, 0.694], [1.2, 0.727], [1.309, 0.728], [1.42, 0.714], [1.54, 0.668],
      ], lod), BROWN);
      mirror(pen, s, near);
      // The notice on the rear door: drive by the meter, ask for a receipt. a runs with the letters, b upwards.
      const at = ([a, b]) => { const k = s < 0 ? a : 1 - a; return [-0.51 - k * 0.39, 1.012 + k * 0.032 + b * 0.112]; }, field = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(at);
      skin.lay(where, field(0, 1, 0, 1), WHITE);
      skin.lay(where, field(0, 1, 0, 0.36), RED, { out: near ? 0.005 : 0.018 });
      if (near) {
        const words = (row, high, list) => list.map(([a0, a1]) => field(a0, a1, row, row + high));
        skin.lay(where, [...words(0.77, 0.12, [[0.1, 0.24], [0.28, 0.41], [0.45, 0.7], [0.74, 0.9]]), ...words(0.5, 0.15, [[0.07, 0.43], [0.48, 0.54], [0.59, 0.94]])], DARK_RED, { out: 0.006 });
        skin.lay(where, words(0.1, 0.17, [[0.07, 0.34], [0.38, 0.65], [0.69, 0.93]]), WHITE, { out: 0.007 });
      }
    }
    if (s > 0 && !far) {
      // Only on the right: a round yellow sign with the board of the company, whose name is left out, and the flap of the tank.
      const tilt = ([a, b]) => [0.475 + a, 0.828 - a * 0.106 + b], board = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(tilt), bar = (a, b, y, high) => [[a, y - high], [b, y - high], [b, y + high], [a, y + high]].map(tilt);
      if (near) skin.lay(where, round(0.475, 0.826, 0.108, 16, 0.119), INK);
      skin.lay(where, round(0.475, 0.826, 0.103, near ? 16 : 8, 0.114), YELLOW, { out: near ? 0.005 : 0.016 });
      skin.lay(where, board(0.25, 0.054), near ? INK : WHITE, { out: near ? 0.007 : 0.02 });
      if (near) {
        skin.lay(where, board(0.246, 0.05), WHITE, { out: 0.009 });
        skin.lay(where, [bar(-0.185, -0.12, 0, 0.014), bar(-0.095, 0.04, 0, 0.014), bar(0.065, 0.115, 0, 0.014), bar(0.14, 0.19, 0, 0.014)], INK, { out: 0.011 });
        skin.lay(where, [bar(-0.042, 0.055, 0.081, 0.011), bar(-0.065, -0.013, -0.077, 0.009), bar(0, 0.06, -0.077, 0.009)], INK, { out: 0.007 });
        line(skin, where, rect(-1.774, -1.572, 0.833, 0.996, 0.036, 2), 0.005, SEAM, { closed: true });
        skin.lay(where, [[-1.035, 1.316], [-0.868, 1.301], [-0.863, 1.186], [-1.03, 1.198]], YELLOW);
        skin.lay(where, [[[-1.01, 1.292], [-0.89, 1.281], [-0.89, 1.261], [-1.01, 1.271]], [[-1.0, 1.234], [-0.9, 1.226], [-0.9, 1.206], [-1.0, 1.213]]], RED, { out: 0.005 });
      }
    }
    if (!near) continue;
    line(skin, where, [[1.741, 0.618], [1.703, 0.693], [1.598, 0.775], [1.533, 0.808], [1.457, 0.836], [1.375, 0.852], [1.181, 0.86], [0.623, 0.829], [0.449, 0.828], [0.113, 0.838], [-0.257, 0.86], [-1.235, 0.962]], 0.006, BAND);
    line(skin, where, [[-0.24, 0.8375], [-0.522, 0.868], [-1.235, 0.943]], 0.008, BAND);
    line(skin, where, [[-0.231, 0.736], [-1.17, 0.83]], 0.007, BROWN);
    // Behind the rear door the name again, over a dark board with a line of small letters.
    skin.lay(where, word(where, 'TEKS1M', [-1.56, 1.143], 0.049, { bold: 0.17, narrow: 1.32, gap: 0.12, middle: true }).map((r) => r.map(([x, y]) => [x, y - (x + 1.577) * 0.032])), RIB);
    const bar = (a, b, y0, y1) => [[a, y0], [b, y0], [b, y1], [a, y1]].map(([x, y]) => [x, y - (x + 1.59) * 0.042]);
    skin.lay(where, bar(-1.815, -1.37, 1.0955, 1.1415), matt(0x4a4c4d));
    skin.lay(where, [[-1.79, -1.68], [-1.665, -1.6], [-1.585, -1.545], [-1.53, -1.4]].map(([a, b]) => bar(a, b, 1.111, 1.127)), matt(0x8e908f), { out: 0.005 });
    // Gaps of the doors, the frames above, the pillar in the middle, the bumpers and the skirts.
    line(skin, where, [[0.936, 1.01], [0.957, 0.8], [0.942, 0.445], [0.921, 0.333], [0.865, 0.284], [-0.854, 0.338], [-0.92, 0.352], [-0.963, 0.4], [-1.01, 0.524], [-1.075, 0.61], [-1.213, 0.722], [-1.256, 0.843], [-1.264, 0.95], [-1.247, 1.09], [-1.215, 1.185]], 0.006, SEAM);
    line(skin, where, [[-0.108, 1.1], [-0.113, 1.006], [-0.116, 0.669], [-0.137, 0.313]], 0.006, SEAM);
    line(skin, where, [[-0.178, 1.615], [-0.171, 1.45], [-0.112, 1.11]], 0.005, SEAM_ABOVE);
    line(skin, where, [[0.846, 1.225], [0.813, 1.276], [0.609, 1.385], [0.316, 1.518], [0.13, 1.569], [-0.125, 1.611], [-0.36, 1.628], [-1.055, 1.636], [-1.078, 1.602]], 0.006, SEAM_ABOVE);
    line(skin, where, [[1.12, 1.13], [1.086, 1.079]], 0.006, SEAM_ABOVE);
    line(skin, where, [[1.934, 0.7], [1.743, 0.617], [1.62, 0.568]], 0.007, SEAM);
    line(skin, where, [[-1.6, 0.614], [-1.69, 0.691], [-1.797, 0.716], [-2.0, 0.733]], 0.005, SEAM);
    line(skin, where, [[0.86, 0.268], [-0.85, 0.32], [-0.93, 0.334], [-0.985, 0.39]], 0.009, SHINE);
    line(skin, where, [[1.01, 0.334], [0.925, 0.337]], 0.006, SEAM);
    line(skin, where, [[-1.7, 0.468], [-2.0, 0.496]], 0.007, SHINE);
    for (const [x, y, z] of [[0.067, 0.924, 0.886], [-1.1, 1.011, 0.873]]) {
      skin.lay(where, round(x + 0.012, y + 0.012, 0.055, 8, 0.028), GAP);
      pen.tube(RUBBER, [x + 0.106, y - 0.015, s * z], [x - 0.106, y + 0.011, s * z], 0.017, 0.017, 5);
    }
    // The edge of the roof.
    line(skin, 'top', [[0.36, 0.59], [-0.042, 0.517], [-0.6, 0.505], [-1.64, 0.481]].map(([x, z]) => [x, z * s]), 0.007, SEAM_ABOVE);
  }
}

// A black mirror: three outlines one before the other, smaller and further ahead. In front a clear strip that blinks.
function mirror(pen, s, near) {
  const ring = (fore, size, list = MIRROR) => list.map(([a, b]) => { const z = 0.079 + (a - 0.079) * size - (1 - size) * 0.08; return [0.734 + fore - 0.2 * z, 1.127 + b * size, (0.835 + z) * s]; });
  if (!near) { const plain = [MIRROR[0], MIRROR[2], MIRROR[3], MIRROR[5], MIRROR[7]]; pen.skin(GAP, [ring(0, 1, plain), ring(0.11, 0.75, plain)]); return; }
  pen.skin(RUBBER, [ring(0, 1), ring(0.1, 0.845), ring(0.12, 0.5)]);
  pen.look({ hex: 0x5d6970, kind: K.dark }, ring(-0.003, 0.87), [-1, 0, 0]);
  pen.tube(RUBBER, [0.87, 1.05, s * 0.8], [0.8, 1.05, s * 0.89], 0.032, 0.028, 5, false);
  const strip = [[0.844, 0.925, 1.094, 1.105], [0.839, 0.939, 1.089, 1.111], [0.807, 0.995, 1.09, 1.112], [0.71, 1.022, 1.092, 1.115]];
  for (let i = 1; i < strip.length; i++) { const [a, b] = [strip[i - 1], strip[i]]; pen.look({ ...(s < 0 ? LEFT : RIGHT), hex: 0xb3b6b4 }, [[a[0], a[2], a[1] * s], [b[0], b[2], b[1] * s], [b[0], b[3], b[1] * s], [a[0], a[3], a[1] * s]], [1, 0, s * i]); }
}

// The sign on the roof: a white loaf on a black foot, with a dark front and a dark wedge of glass at each side. It shines after dark. The aerial stands before it.
function sign(pen, lod) {
  const low = (x) => 1.66 - x * 0.145, high = (y, x) => (y instanceof Function ? y(x) : y);
  if (lod === 2) { pen.skin(GLOW, [[(x) => low(x) - 0.06, -0.04, 0.35, 0.095], [1.733, 0, 0.28, 0.07]].map(([y, x0, x1, z]) => [[x1, z], [x0, z], [x0, -z], [x1, -z]].map(([x, w]) => [x, high(y, x), w]))); return; }
  const ring = (y, x0, x1, z, c) => [[x1, z - c], [x1 - c, z], [x0 + c, z], [x0, z - c], [x0, c - z], [x0 + c, -z], [x1 - c, -z], [x1, c - z]].map(([x, w]) => [x, high(y, x), w]);
  if (!lod) pen.skin(GAP, [ring((x) => low(x) - 0.06, -0.055, 0.364, 0.105, 0.03), ring(low, -0.052, 0.362, 0.104, 0.03)]);
  const shell = [ring((x) => low(x) - (lod ? 0.05 : 0), -0.037, 0.347, 0.095, 0.025), ring(1.684, -0.027, 0.345, 0.093, 0.025), ring(1.717, -0.017, 0.32, 0.084, 0.03), ring(1.733, 0, 0.275, 0.06, 0.025)];
  pen.skin(GLOW, lod ? [shell[0], shell[2], shell[3]] : shell);
  const glass = dark(0x2b2f35);
  pen.look(glass, lod ? [[0.349, 1.63, -0.066], [0.349, 1.63, 0.066], [0.325, 1.714, 0.052], [0.325, 1.714, -0.052]] : [[0.3488, 1.629, -0.067], [0.3488, 1.629, 0.067], [0.347, 1.684, 0.065], [0.347, 1.684, -0.065]], [1, 0, 0]);
  if (!lod) pen.look(glass, [[0.347, 1.684, -0.065], [0.347, 1.684, 0.065], [0.3245, 1.7135, 0.053], [0.3245, 1.7135, -0.053]], [1, 0.5, 0]);
  for (const s of [-1, 1]) {
    pen.look(glass, [[0.318, 1.629, 0.097], [0.169, 1.684, 0.095], [0.077, 1.684, 0.095], [0.07, 1.659, 0.096]].map(([x, y, z]) => [x, y, z * s]), [0, 0, s]);
    if (!lod) pen.look(glass, [[0.169, 1.684, 0.095], [0.115, 1.705, 0.0893], [0.085, 1.704, 0.0896], [0.077, 1.684, 0.095]].map(([x, y, z]) => [x, y, z * s]), [0, 0.3, s]);
  }
  if (lod) return;
  for (const r of word('front', 'TEKS1M', [0, 1.638], 0.038, { bold: 0.19, narrow: 0.86, middle: true })) pen.look(GLOW, r.map(([z, y]) => [0.351, y, z]), [1, 0, 0]);
  pen.tube(RUBBER, [0.452, 1.54, 0], [0.425, 1.578, 0], 0.016, 0.008, 5, false);
  pen.tube(RUBBER, [0.425, 1.578, 0], [0.205, 1.81, 0], 0.005, 0.003, 4);
}

export const teks1m = {
  id: 'teks1m', name: 'TEKS1M taxi, Proton Exora', length: 4.592, width: 1.809, height: 1.76, radius: R, front: FRONT, rear: REAR, wheelbase: 2.73, colors: [[0xffffff, 1]], leans: false,
  eye: { x: 0.22, y: 1.37, z: 0.37 }, make: car,
};
