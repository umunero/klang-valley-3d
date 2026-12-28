// The red, white and blue double decker of Rapid KL, the best known bus of the city: a Volvo B8L with a body by Gemilang, three axles, 12 m long and 4.2 m high (Volvo Buses, Wikipedia).
// Measured on seven photos at once: the front with the right side (two), the front with the left side (three), the front from near, the rear with the left side. The places of the cameras and
// the measures of the bus were worked out together, until all photos agreed to about one pixel. The upper deck inside is on another photo; the doors, wheels and lamps
// were compared with two more.
// On no photo: the roof from above, the lower left corner of the rear (a car stands before it, so it is made like the right one) and the lower deck inside. They are made plain.

import { K, PART, driver, seat, steeringWheel } from '../../life/carshapes.js';
import {
  AMBER, HEAD, LEFT, METAL, RAPID, RED_LED, RIGHT, RUBBER, SILVER, STOP, TAIL, arch, beside, dark, doors, inside, lamp, line, matt, mirror, paint, plate, room, route, tinted, wheelchair, wheels, wiper,
} from './fittings.js';
import { word, wordWidth } from './letters.js';
import { Skin, at, both, grown, rect, round, stroke, whole } from './skin.js';

const FRONT = 3.74, DRIVE = -2, TAG = -3.41, R = 0.48, HALF = 1.275; // the axles (the steered one, the driven one, the last one), the wheels, half the width
const OPEN = [[3.66, 0.53], [-1.96, 0.52], [-3.466, 0.521]]; // the openings over the wheels: the middle and half the width. They do not lie right over the axles
const LOW = 0.993, SILL = 1.3, DECK = 2.3, BELT = 3.156, TOP = 4.06; // the lower edge of the red and white stripe, then the edges of the lower and of the upper windows

const { red: RED, blue: BLUE, white: WHITE } = RAPID, INK = matt(0xeceeee), RED_INK = matt(0xd5231c), BLUE_INK = matt(0x1d3390);
const BLACK = dark(), GAP = matt(0x1a1c1f), FRAME = matt(0x484b4f), CASE = matt(0x2c2e32), CLEAR = tinted(0x1a2226, 0.14), DOOR = tinted(0x141b1f, 0.26), SMOKE = tinted(0x14181a, 0.64), DIM = tinted(0x14181a, 0.72);
const SEAM = matt(0x5a5e61), CREASE = matt(0x5a1012), LINER = matt(0x34383b), LINING = inside(0xd0d6d6), GREEN = 0x2b9a62, SKY = 0x3b80b4; // the seats are green at the windows and blue beside the gangway
const WIDE = [[0.25, 1.262], [0.45, HALF], [DECK, HALF], [3.1, 1.271], [3.6, 1.248], [TOP, 1.22], [4.19, 1.15], [4.232, 1.0], [4.25, 0.6]]; // half the width at every height

// ---------- the front, as [z, y] ----------

// The black around the upper windscreen, the black below it with the display and the lower windscreen, and the glass in both.
const UPPER = whole([[0, 4.192], [0.25, 4.182], [0.5, 4.16], [0.75, 4.13], [0.94, 4.1], [1.04, 4.083], [1.085, 4.045], [1.112, 3.95], [1.133, 3.8], [1.149, 3.6], [1.157, 3.35], [1.15, 3.098], [0, 3.098]]);
const LOWER = whole([[0, 3.098], [1.15, 3.098], [1.202, 3.072], [1.235, 3.043], [1.25, 2.98], [1.262, 2.5], [1.264, 1.8], [1.254, 1.45], [1.246, 1.234], [1.183, 1.214], [1.066, 1.178], [0.94, 1.151], [0.808, 1.134], [0.629, 1.122], [0.449, 1.115], [0, 1.111]]);
const SCREEN = whole([[0, 2.262], [1.1, 2.275], [1.17, 2.25], [1.205, 2.15], [1.21, 1.6], [1.19, 1.4], [1.12, 1.345], [1.0, 1.312], [0.8, 1.282], [0.6, 1.265], [0.43, 1.256], [0, 1.25]]);
// The white panel with the name, down to the blue bumper. Its upper edge lies under the black.
const PANEL = whole([[0, 1.25], [1.246, 1.234], [1.224, 1.11], [1.203, 1.0], [1.18, 0.918], [1.15, 0.845], [1.1, 0.768], [1.04, 0.715], [0.96, 0.686], [0.75, 0.666], [0.52, 0.652], [0, 0.634]]);
// The edge around the display, from its end on one side to the middle. Its lower part is bright.
const TRAY = [[1.107, 2.898], [1.044, 2.683], [1.012, 2.6], [0.975, 2.505], [0.945, 2.463], [0.911, 2.439], [0.867, 2.422], [0.796, 2.417], [0.526, 2.407], [0, 2.404]];

// ---------- the sides, as [x, y] ----------

const JOINTS = [5.693, 4.014, 2.376, 0.702, -0.891, -2.564, -4.158, -5.838]; // between the upper windows
const DOORS = [{ from: 4.375, to: 5.725, glass: [0.615, 2.115], leaves: [[4.495, 4.95], [5.155, 5.61]] }, { from: -0.205, to: 1.199, glass: [0.553, 1.985], leaves: [[-0.065, 0.395], [0.625, 1.06]] }];
// What one sees through downstairs: [rear end, front end]. On the right the staircase stands behind a black pane, in front of it the driver has three small ones.
const PANES = {
  left: [[-4.735, -4.21], [-4.15, -2.6], [-2.53, -1.21], [-1.14, -0.25], [1.25, 2.955], [3.025, 4.33]],
  right: [[-4.735, -4.21], [-4.15, -2.6], [-2.53, -1.21], [-1.14, -0.265], [-0.195, 1.215], [1.285, 2.82]],
};
const HATCH = [[4.527, 4.83], [4.9, 5.29], [5.335, 5.685]];
const ABOVE = JOINTS.slice(1).map((x, i) => [x + 0.04, JOINTS[i] - 0.04]);

// number, to, reg: what its displays and its number plates say.
function bus(pen, lod, { number = '600', to = 'PUCHONG UTAMA', reg = 'VGN 2850' } = {}) {
  const near = !lod, says = { number, to, reg }, out = near ? 0.008 : 0.02, flat = near ? 0.1 : 0; // near there is no edge in the middle of the front and of the rear
  const skin = new Skin({
    ends: [-6.028, 6],
    side: WIDE,
    nose: [[0.25, 0.03], [0.45, 0], [DECK, 0.012], [3.1, 0.014], [3.6, 0.034], [3.85, 0.076], [TOP, 0.142], [4.19, 0.187], [4.232, 0.203], [4.25, 0.23]],
    tail: [[0.25, 0], [DECK, 0.022], [3.1, 0.038], [TOP, 0.055], [4.19, 0.071], [4.232, 0.088], [4.25, 0.113]],
    front: [[flat, 0], [0.9, 0.008], [1.03, 0.026], [1.13, 0.054], [1.2, 0.09], [1.245, 0.135], [1.268, 0.2], [HALF, 0.29]],
    rear: [[flat, 0], [1.05, 0], [1.17, 0.009], [1.23, 0.025], [1.26, 0.057], [HALF, 0.12]],
    bend: [[TOP, 1], [4.19, 0.6]],
    crown: 0.01,
  }, RED, lod);

  // The colours. Between the decks from the front: red, white with the name, then red with a short white stroke. Below the lower windows a red and a white field on blue. The corners in front are red down to the bumper.
  skin.band(-1, DECK, BLUE);
  skin.cut('sides', [[[-1.71, DECK], [4.659, DECK], [4.082, BELT], [-2.383, BELT]], [[-2.413, 2.467], [-2.063, 2.467], [-2.598, BELT], [-2.964, BELT]]], WHITE);
  skin.cut('left', [[1.982, SILL], [2.188, LOW], [3.911, LOW], [3.719, SILL]], RED);
  skin.cut('left', [[3.719, SILL], [3.911, LOW], [4.4, LOW], [4.4, SILL]], WHITE);
  skin.cut('right', [[1.847, SILL], [2.163, LOW], [3.889, LOW], [3.596, SILL]], RED);
  skin.cut('right', [[3.596, SILL], [3.889, LOW], [5.635, LOW], [5.408, SILL]], WHITE);
  skin.cut('right', [[5.408, SILL], [5.635, LOW], [5.706, LOW], [5.706, SILL]], RED);
  skin.cut('sides', [[5.706, 1.155], [5.876, 1.12], [6.2, 1.11], [6.2, DECK], [5.706, DECK]], RED);
  skin.cut('front', both([[1.1, 1.1], [1.235, 1.12], [1.268, 1.137], [1.4, 1.14], [1.4, DECK], [1.1, DECK]]), RED);
  skin.cut('front', PANEL, WHITE);

  // Black window bands, the front, and the glass that one sees through.
  skin.cut('sides', [[-5.838, BELT], [5.693, BELT], [5.693, 3.95], [5.67, 4.015], [5.62, 4.05], [5.55, TOP], [-5.75, TOP], [-5.815, 4.035], [-5.838, 3.97]], BLACK);
  skin.cut('left', [rect(-4.775, 0, SILL, DECK), rect(1, 4.4, SILL, DECK)], BLACK);
  skin.cut('right', rect(-4.775, 5.706, SILL, DECK), BLACK);
  skin.cut('front', UPPER, BLACK);
  skin.cut('front', LOWER, BLACK);
  skin.cut('rear', whole([[0, 4.12], [0.3, 4.116], [0.64, 4.1], [0.93, 4.066], [1.03, 4.035], [1.066, 3.97], [1.1, 3.47], [1.14, 2.6], [1.135, 2.11], [1.11, 2.0], [1.06, 1.945], [0.98, 1.92], [0, 1.915]]), BLACK);
  if (near) {
    skin.cut('front', grown(UPPER, -0.052), CLEAR);
    skin.cut('front', SCREEN, CLEAR);
    skin.cut('sides', ABOVE.map(([a, b]) => rect(a, b, 3.2, 4.0, 0.04, 2)), SMOKE);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b]) => rect(a, b, 1.36, 2.2, 0.03, 2)), DIM);
    skin.cut('right', HATCH.map(([a, b]) => rect(a, b, 1.47, 2.12, 0.03, 2)), CLEAR);
    skin.cut('rear', whole([[0, 3.968], [0.42, 3.95], [0.6, 3.942], [0.69, 3.92], [0.715, 3.87], [0.73, 3.472], [0, 3.472]]), SMOKE);
  }
  for (const d of DOORS) doors(skin, 'left', [d], { low: 0.24, high: DECK, glass: d.glass, pane: near ? DOOR : null, frame: FRAME, sill: null });
  for (const [x, half] of OPEN) skin.cut('sides', arch(x, R, { up: 0.093, wide: half - R, low: 0.2, steps: [14, 8, 4][lod] }), near ? null : GAP);
  // Behind the last wheels the lower edge rises.
  if (lod < 2) {
    skin.cut('sides', [[-5.05, 0.2], [-5.05, 0.262], [-5.94, 0.386], [-6.2, 0.39], [-6.2, 0.2]], null);
    skin.cut('rear', rect(-1.4, 1.4, 0.2, 0.389), null);
  }

  front(skin, near, out, says);
  rear(skin, near, out, says);
  if (lod < 2) sides(skin, near, says);
  skin.draw(pen);

  const under = [...skin.floor].reverse();
  pen.face(GAP, under.map(([x, , z]) => [Math.max(x, -5.05), 0.3, beside(z)]), [0, -1, 0]);
  pen.face(GAP, [[-5.05, 0.3, 1.24], [-5.05, 0.3, -1.24], [-5.94, 0.42, -1.24], [-5.94, 0.42, 1.24]].reverse(), [0, -1, 0]);
  wheels(pen, lod, { axles: [[FRONT, true, false], [DRIVE, false, true], [TAG, false, false]], r: R, tyre: 0.285, wide: 1.24, up: 0.11, low: 0.27, sides: 16, cap: caps, skin });
  if (lod < 2) mirrors(pen, near);
  if (!near) return hubs(pen, lod);
  wiper(pen, skin, [0.89, 2.381], [0.447, 2.224], [0.639, 2.218], [-0.175, 2.173]);
  wiper(pen, skin, [-0.096, 2.354], [-0.558, 2.215], [-0.346, 2.209], [-1.146, 2.217]);
  // The cameras above the doors, the flaps of rubber behind the wheels.
  for (const [x, y] of [[5.033, 2.372], [0.48, 2.346]]) pen.box(RUBBER, x - 0.1, x + 0.1, y - 0.03, y + 0.03, -1.335, -1.27, 'xXyYz');
  for (const x of [3.115, -4.03]) for (const s of [-1, 1]) pen.box(RUBBER, x - 0.012, x + 0.012, 0.17, 0.52, s * 1.08 - 0.14, s * 1.08 + 0.14, 'xX');
  // What stands out from the sides: the orange marker lamps, a round one of glass and chrome above each front wheel.
  for (const s of [-1, 1]) {
    for (const [x, y] of [[4.325, 0.494], [1.37, 0.494], [-1.31, 0.494], [-2.71, 0.494], s < 0 ? [-5.47, 0.48] : [-5.2, 0.375]]) knob(pen, matt(0xd0701c), x, y, s, 0.034, 0.03);
    knob(pen, { ...METAL, hex: 0x8d9296 }, s < 0 ? 3.99 : 4.12, 1.169, s, 0.046, 0.06, 0.03);
  }
  walls(pen);
  downstairs(pen);
  upstairs(pen);
}

// A small round thing that stands out from the side. r: half its width, out: how far it stands out, wall: how far it goes straight out before it closes.
function knob(pen, mat, x, y, s, r, out, wall = 0) {
  const n = 8, rim = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)]);
  rim.forEach((p, i) => {
    const pair = s > 0 ? [p, rim[(i + 1) % n]] : [rim[(i + 1) % n], p], on = (d) => pair.map(([u, v]) => [x + u * r, y + v * r, s * (HALF + d)]), round = (k) => pair.map(([u, v]) => [u * k, v * k, s * Math.sqrt(1 - k * k)]);
    if (wall) pen.face(mat, [...on(0), ...on(wall).reverse()], [...round(1), ...round(0.9).reverse()]);
    pen.face(mat, [...on(wall), [x, y, s * (HALF + out)]], [...round(0.9), [0, 0, s]]);
  });
}

// The caps of the wheels. In front and on the last axle the plate bulges out and carries ten long nuts, on the driven one it lies deep between the twin tyres. All sizes are shares of the wheel and of half the tyre.
const caps = (out) => ({ band, disc, piece }) => {
  const plate = { hex: 0x868581, kind: K.metal }, bright = { hex: 0xc2c6c8, kind: K.metal }, face = { hex: 0x5f5c58, kind: K.metal }, deep = matt(0x141618), TAU = Math.PI * 2;
  const ring = (r, off, n) => Array.from({ length: n }, (_, i) => [r, (i / n) * TAU, off]);
  band({ hex: 0x222224, kind: K.tyre }, 0.66, 0.92, 0.625, 0.9);
  band(bright, 0.625, 0.9, 0.6, 0.86);
  if (!out) {
    band(plate, 0.6, 0.86, 0.53, -0.35);
    disc(deep, 0.53, -0.35);
    return piece(face, ring(0.25, -0.1, 8));
  }
  band(deep, 0.6, 0.86, 0.52, 0.72);
  band(plate, 0.52, 0.72, 0.41, 1.2);
  disc(face, 0.41, 1.2);
  piece(deep, ring(0.22, 1.22, 8));
  piece(face, ring(0.12, 1.36, 6));
  for (let i = 0; i < 10; i++) {
    const t = ((i + 0.5) / 10) * TAU, nut = (w, off) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [0.349 + u * w, t + 0.31 + (v * w) / 0.349, off]), [foot, end] = [nut(0.04, 1.2), nut(0.033, 1.53)];
    piece(deep, [[0.465, t - 0.09, 0.98], [0.525, t - 0.13, 0.73], [0.525, t + 0.13, 0.73], [0.465, t + 0.09, 0.98]]); // a hole at the edge of the plate
    foot.forEach((p, k) => piece(plate, [p, foot[(k + 1) % 4], end[(k + 1) % 4], end[k]]));
    piece(bright, end);
  }
};

// Further away the kit lays one bright disc on every tyre. Only its edge shall be seen, as from near: a dark disc and the plate lie on it. They steer and turn with the wheel.
function hubs(pen, lod) {
  const n = lod === 1 ? 9 : 6, [out, pivot] = lod === 1 ? [1.292, 1.1445] : [1.345, 1.1725];
  for (const [x, part, twin] of [[FRONT, PART.front, false], [DRIVE, PART.rear, true], [TAG, PART.rear, false]]) for (const s of [-1, 1]) {
    const disc = (hex, r, z) => pen.look({ hex, kind: K.metal }, Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r, R + Math.sin((i / n) * Math.PI * 2) * r, s * z]), [0, 0, s]);
    pen.part(part, x, R, s * pivot);
    disc(twin ? 0x1c1e20 : 0x34363a, 0.275, out);
    if (lod === 1) disc(0x73716c, twin ? 0.12 : 0.235, out + 0.01);
  }
  pen.part(PART.body);
}

// The name in its two colours. at: where it begins, as one reads it. Here its letters are a little wider than in the kit: 6.2 times as long as a capital letter is high.
// Every letter is trimmed to its own box, or the ends of its leaning lines would stick out of it.
const NAME = { bold: 0.26, slant: 0.25, narrow: 1.57, gap: 0.14 };
const trimmed = (ring, inside) => ring.flatMap((p, i) => {
  const q = ring[(i + 1) % ring.length], [d, e] = [inside(p), inside(q)], t = d / (d - e);
  return [...(d >= 0 ? [p] : []), ...((d < 0) === (e < 0) ? [] : [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]])];
});
function name(skin, where, [a, b], high, inks = [RED_INK, BLUE_INK]) {
  if (skin.lod === 2) return;
  const way = where === 'left' || where === 'front' ? -1 : 1;
  let x = 0;
  for (const ch of 'rapidKL') {
    if (ch === 'K') x += high * 0.06;
    const from = x, wide = wordWidth(ch, high, NAME), on = ([p, q]) => (p - a) * way - NAME.slant * (q - b) - from;
    const edges = [on, (p) => wide - on(p), ([, q]) => b + high - q, ...(ch === 'p' ? [] : [([, q]) => q - b])];
    skin.lay(where, word(where, ch, [a + way * x, b], high, NAME).map((ring) => edges.reduce(trimmed, ring)).filter((ring) => ring.length > 2), inks[ch < 'a' ? 1 : 0]);
    x += wide + high * NAME.gap;
  }
}

// The front: the display between the two windscreens, the white panel with the name and three round lamps on each side.
function front(skin, near, out, { number, to, reg }) {
  const { lod } = skin;
  skin.lay('front', rect(-0.787, 0.787, 2.572, 2.835), dark(0x191b1e), { out: near ? 0.003 : 0.01 });
  route(skin, 'front', number, to, [0.03, 2.607], { high: 0.21, dot: 0.0137, inks: [RED_LED, AMBER], gap: 11 });
  name(skin, 'front', [0.562, 0.79], 0.18);
  for (const s of [-1, 1]) {
    if (lod < 2) for (const [a, b, mat] of [[1.118, 1.141, s > 0 ? RIGHT : LEFT], [1.095, 0.991, HEAD], [1.056, 0.86, HEAD]]) {
      const low = mat === HEAD; // the two lower ones lie deeper in their holes
      if (near) skin.lay('front', round(s * a, b, low ? 0.053 : 0.049, 12), GAP, { out: 0.005 });
      lamp(skin, 'front', s * a, b, low ? 0.044 : 0.043, { ...mat, hex: low ? 0x959da1 : 0xb4b8b4 }, { ring: null, n: near ? 12 : 6, out });
    } else skin.lay('front', rect(s * 1.075 - 0.05, s * 1.075 + 0.05, 0.82, 1.04), HEAD, { uv: 'box' });
  }
  const strip = (points) => both(...stroke(points, 0.032));
  if (lod < 2) skin.lay('front', strip(TRAY.slice(4)), { ...SILVER, hex: 0x7c8489 }, { out: near ? 0.006 : 0.014 });
  if (!near) return plate(skin, 'front', '', [0, 0.371], { high: 0.15, wide: 0.558 });
  skin.lay('front', strip(TRAY.slice(0, 5)), LINER);
  skin.lay('front', rect(-0.279, 0.279, 0.296, 0.446), GAP, { out: 0.006 });
  plate(skin, 'front', reg, [0, 0.371], { high: 0.115, wide: 0.54 });
  wheelchair(skin, 'front', [-0.929, 2.709], 0.165);
  // The edges of the black part, the grooves of the white panel and of the bumper, the name of the maker, the two small lamps on the roof.
  line(skin, 'front', [[-1.13, 3.092], [1.13, 3.092]], 0.014, LINER);
  line(skin, 'front', [[-1.133, 2.984], [1.133, 2.984]], 0.012, LINER);
  line(skin, 'front', [[-1.25, 2.358], [-1.136, 2.346], [-0.973, 2.31], [0.973, 2.31], [1.136, 2.346], [1.25, 2.358]], 0.012, LINER);
  line(skin, 'front', [[-1.224, 1.112], [-1.12, 1.085], [-0.991, 1.054], [-0.898, 1.04], [-0.72, 1.022], [-0.54, 1.011], [-0.267, 1.0], [0.267, 1.0], [0.54, 1.011], [0.72, 1.022], [0.898, 1.04], [0.991, 1.054], [1.12, 1.085], [1.224, 1.112]], 0.009, SEAM);
  line(skin, 'front', [[-0.905, 0.789], [-0.845, 0.76], [-0.735, 0.752], [-0.48, 0.735], [-0.2, 0.725], [0.2, 0.725], [0.48, 0.735], [0.735, 0.752], [0.845, 0.76], [0.905, 0.789]], 0.009, SEAM);
  for (const s of [-1, 1]) {
    line(skin, 'front', [[s * 0.991, 1.05], [s * 0.905, 0.787], [s * 0.868, 0.676]], 0.009, SEAM);
    line(skin, 'front', [[s * 0.868, 0.676], [s * 0.8, 0.46], [s * 0.745, 0.29]], 0.008, GAP);
    line(skin, 'front', [[s * 1.09, 4.075], [s * 1.068, 4.2]], 0.009, CREASE);
    skin.lay('front', round(s * 0.856, 4.166, 0.045, 8, 0.016), INK, { out: 0.012 });
  }
  line(skin, 'front', [[-0.66, 0.31], [-0.59, 0.43], [-0.54, 0.455], [0.54, 0.455], [0.59, 0.43], [0.66, 0.31]], 0.01, paint(0x0a1433));
  skin.lay('front', word('front', 'VOLVO', [0, 1.032], 0.041, { bold: 0.3, narrow: 1.62, gap: 0.22, middle: true }), matt(0x202326), { out: 0.006 });
  skin.lay('front', rect(-0.048, 0.048, 0.984, 1.004), GAP, { out: 0.006 });
  // The sheet with the stops, behind the glass at the door.
  skin.lay('front', rect(-1.089, -0.79, 1.302, 1.742), matt(0xd3d8dc));
  skin.lay('front', rect(-1.07, -0.865, 1.655, 1.718), matt(0x27418c), { out: 0.006 });
  skin.lay('front', rect(-0.855, -0.805, 1.655, 1.718), matt(0xb0562c), { out: 0.006 });
  skin.lay('front', [1.6, 1.55, 1.5, 1.45, 1.4, 1.35].map((y, i) => rect(-0.85 - [0.13, 0.17, 0.14, 0.18, 0.1, 0.15][i], -0.85, y, y + 0.012)), SEAM, { out: 0.006 });
}

// The rear: a black panel over the whole upper deck with the window, four lamps, the display and the grille of the engine. Below it all is blue.
function rear(skin, near, out, { number, reg }) {
  const { lod } = skin;
  for (const s of [-1, 1]) {
    const orange = { ...(s > 0 ? RIGHT : LEFT), hex: 0xd8861c }, red = { ...STOP, hex: 0xb02024 }, tail = { ...TAIL, hex: 0xb02024 }, rim = matt(0x4a2c2c);
    if (lod < 2) for (const [a, b, r, mat, ring] of [[0.945, 3.217, 0.058, orange, rim], [0.681, 3.22, 0.058, red, rim], [1.12, 1.236, 0.055, tail, BLACK], [1.12, 1.042, 0.055, orange, BLACK], [1.12, 0.844, 0.055, METAL, BLACK]]) lamp(skin, 'rear', s * a, b, r, mat, { ring: near ? ring : null, n: near ? 10 : 6, out });
    else for (const [y, mat] of [[1.236, tail], [1.042, orange]]) skin.lay('rear', rect(s * 1.12 - 0.06, s * 1.12 + 0.06, y - 0.06, y + 0.06), mat, { uv: 'box' });
    // The boards with red and yellow stripes that lean towards the middle.
    if (lod < 2) {
      const [a0, a1] = s > 0 ? [0.308, 0.932] : [-0.342, -0.932], p = (t) => a0 + (a1 - a0) * t;
      skin.lay('rear', rect(Math.min(a0, a1), Math.max(a0, a1), 0.746, 0.895), matt(0xc01c18));
      skin.lay('rear', [0, 0.5].map((t) => [[p(t + 0.245), 0.746], [p(t + 0.5), 0.746], [p(t + 0.26), 0.895], [p(t), 0.895]]), matt(0xe0a010), { out: near ? 0.006 : 0.02 });
    }
  }
  skin.lay('rear', rect(-0.122, 0.122, 1.724, 1.748), STOP, { out: 0.03, uv: 'box' });
  if (lod < 2) skin.lay('rear', [[[-0.872, 1.672], [-0.774, 1.474], [-0.03, 1.474], [-0.028, 1.676]], [[0.029, 1.672], [0.03, 1.474], [0.783, 1.474], [0.87, 1.672]]], GAP);
  if (!near) return plate(skin, 'rear', '', [-0.02, 0.516], { high: 0.145, wide: 0.56 });
  skin.lay('rear', rect(-0.3, 0.26, 0.444, 0.588), GAP, { out: 0.006 });
  plate(skin, 'rear', reg, [-0.02, 0.516], { high: 0.115, wide: 0.54 });
  for (const [a, b] of [[-1.062, -0.403], [-0.35, 0.333], [0.393, 1.045]]) {
    skin.lay('rear', rect(a, b, 1.994, 2.392, 0.02, 1), matt(0x0a0b0c));
    for (let y = 2.03; y < 2.38; y += 0.045) skin.lay('rear', rect(a + 0.015, b - 0.015, y, y + 0.018), LINER, { out: 0.007 });
  }
  for (const y of [1.5, 1.54, 1.58, 1.62]) skin.lay('rear', [rect(-0.8, -0.04, y, y + 0.014), rect(0.04, 0.8, y, y + 0.014)], LINER, { out: 0.007 });
  // The display, the camera, the signs and two bolts on the black panel, two small lamps above it.
  skin.lay('rear', rect(-0.165, 0.155, 3.163, 3.426), dark(0x2c1a1a));
  route(skin, 'rear', number, '', [-0.005, 3.21], { high: 0.17, dot: 0.02, inks: [RED_LED, RED_LED] });
  skin.lay('rear', round(0, 2.985, 0.058, 10), GAP, { out: 0.012 });
  skin.lay('rear', stroke([[-0.056, 2.965], [-0.045, 3.01], [-0.012, 3.032], [0.026, 3.02], [0.052, 2.985]], 0.017), METAL, { out: 0.02 });
  wheelchair(skin, 'rear', [-0.943, 2.902], 0.235);
  name(skin, 'rear', [0.558, 3.349], 0.077, [INK, INK]);
  skin.lay('rear', both(rect(1.023, 1.041, 2.463, 2.481)), INK);
  skin.lay('rear', both(rect(0.975, 1.025, 4.16, 4.183)), matt(0x8c2a28));
  // How one leaves the bus in need: a white sheet with a red arrow.
  skin.lay('rear', rect(0.703, 1.07, 2.55, 3.02), RED_INK);
  skin.lay('rear', rect(0.717, 1.056, 2.564, 3.006), INK, { out: 0.006 });
  skin.lay('rear', [...stroke([[0.835, 2.785], [0.97, 2.88]], 0.036), [[1.03, 2.925], [0.94, 2.912], [0.995, 2.836]]], RED_INK, { out: 0.009 });
  skin.lay('rear', [rect(0.735, 0.79, 2.955, 2.968), rect(0.735, 0.87, 2.905, 2.918), rect(0.735, 0.85, 2.875, 2.888), rect(0.76, 0.86, 2.66, 2.71), rect(0.95, 1.03, 2.76, 2.772), rect(0.95, 1.03, 2.7, 2.712), rect(0.95, 1.03, 2.64, 2.652), rect(0.75, 0.88, 2.592, 2.605)], matt(0x9ba0a4), { out: 0.009 });
  // The flap of the engine with the name of the maker, the row of white signs, two notices. The small texts are bars.
  line(skin, 'rear', [[-1.029, 0.728], [-1.038, 1.161], [-1.042, 1.755], [-0.986, 1.802], [0.992, 1.802], [1.047, 1.755], [1.038, 1.161], [1.029, 0.728], [0.923, 0.69], [-0.923, 0.69], [-1.029, 0.728]], 0.01, GAP);
  for (const s of [-1, 1]) {
    line(skin, 'rear', [[s * 1.045, 1.713], [s * 1.25, 1.713]], 0.008, GAP);
    line(skin, 'rear', [[s * 0.95, 0.695], [s * 0.89, 0.4]], 0.008, GAP);
    skin.lay('rear', round(s * 1.122, 0.558, 0.042, 8), matt(0x9c2420), { out: 0.006 });
  }
  skin.lay('rear', word('rear', 'VOLVO', [-1.029, 1.844], 0.047, { bold: 0.3, narrow: 2.6, gap: 0.3 }), METAL);
  skin.lay('rear', word('rear', 'B8L', [1.008, 1.836], 0.052, { bold: 0.3, narrow: 1.7, gap: 0.26, end: true }), METAL);
  skin.lay('rear', rect(0.89, 1.0, 1.739, 1.751), METAL);
  for (const [a, sign] of [[-0.906, rect(-0.932, -0.88, 1.346, 1.386)], [-0.422, stroke([[-0.41, 1.396], [-0.435, 1.37], [-0.41, 1.34]], 0.016)], [0.13, rect(0.104, 0.156, 1.346, 1.386)]]) {
    skin.lay('rear', rect(a - 0.052, a + 0.052, 1.316, 1.42, 0.02, 1), INK);
    skin.lay('rear', rect(a - 0.037, a + 0.037, 1.331, 1.405), BLUE_INK, { out: 0.006 });
    skin.lay('rear', sign, INK, { out: 0.009 });
  }
  skin.lay('rear', word('rear', 'MyRapidKL', [-0.83, 1.34], 0.056, { bold: 0.24, narrow: 0.92 }), INK);
  skin.lay('rear', [rect(-0.34, -0.2, 1.342, 1.388), rect(-0.18, 0.05, 1.342, 1.388), rect(0.21, 0.42, 1.342, 1.38), rect(0.44, 0.91, 1.342, 1.38)], matt(0xb4bdd2));
  skin.lay('rear', [rect(-0.903, -0.457, 1.164, 1.302), rect(0.685, 0.918, 1.164, 1.302)], INK);
  skin.lay('rear', [rect(-0.88, -0.56, 1.25, 1.27), rect(-0.88, -0.6, 1.205, 1.225), rect(-0.53, -0.49, 1.24, 1.28), rect(-0.53, -0.49, 1.19, 1.23), rect(0.7, 0.9, 1.182, 1.189)], matt(0x6a6e74), { out: 0.006 });
  skin.lay('rear', [...word('rear', '80', [0.75, 1.215], 0.06, { middle: true }), ...word('rear', '90', [0.855, 1.205], 0.05, { middle: true })], matt(0x7a3038), { out: 0.006 });
  line(skin, 'rear', [[-0.44, 0.45], [-0.39, 0.58], [-0.33, 0.614], [0.29, 0.614], [0.36, 0.58], [0.44, 0.45]], 0.01, matt(0x0a1433));
}

// Both sides: the names, and near all the grooves, flaps, grilles and signs.
function sides(skin, near, { number, to }) {
  name(skin, 'right', [2.495, 2.739], 0.194);
  name(skin, 'left', [3.765, 2.739], 0.194);
  if (!near) {
    skin.lay('sides', rect(-5.762, -5.326, 2.146, 2.926), GAP);
    skin.lay('right', rect(-5.915, -5.125, 0.44, 1.525), matt(0x3c4149));
    return;
  }
  const SLOGAN = matt(0x2e3a5c);
  for (const [side, x] of [['right', 3.7], ['left', 2.562]]) {
    skin.lay(side, word(side, 'Menghubungkan Kita Semua', [x, 2.585], 0.062, { bold: 0.16, slant: 0.22, narrow: 0.9, gap: 0.12, end: true }), SLOGAN);
    skin.lay(side, word(side, 'CONNECTING US ALL', [x, 2.505], 0.036, { bold: 0.17, slant: 0.22, narrow: 1.0, gap: 0.16, end: true }), SLOGAN);
  }
  // The grille of the engine beside the rear window, the grooves, the orange marker lamps.
  for (const [side, low] of [['left', 2.022], ['right', 2.14]]) {
    skin.lay(side, rect(-5.79, -5.32, low, 2.93, 0.015, 1), matt(0x0a0b0c));
    for (let y = low + 0.03; y < 2.91; y += 0.0625) skin.lay(side, rect(-5.775, -5.335, y, y + 0.022), LINER, { out: 0.007 });
  }
  for (const [a, b, c, d] of [[-5.25, BELT, -5.25, DECK], [5.704, BELT, 5.704, DECK], [5.3, TOP, 5.21, 4.19]]) line(skin, 'sides', [[a, b], [c, d]], 0.009, CREASE);
  const DARK = paint(0x0c1c4c), EDGE = paint(0x3f5fb0), groove = (side, ...points) => line(skin, side, points, 0.008, DARK), edge = (side, x0, x1, y) => line(skin, side, [[x0, y], [x1, y]], 0.008, EDGE);
  groove('right', [-4.24, 0.25], [-4.24, 0.91], [-5.06, 0.91]);
  groove('left', [-4.24, 0.25], [-4.24, 0.943]);
  groove('sides', [-1.17, 0.25], [-1.17, 0.943]);
  groove('sides', [1.24, 0.25], [1.24, 0.943]);
  groove('left', [-5.158, 0.26], [-5.158, 1.878], [-5.9, 1.878]);
  groove('right', [-0.32, 0.25], [-0.32, 0.943]);
  groove('right', [-5.77, 2.02], [-5.3, 2.02], [-5.3, 1.89], [-5.77, 1.89]);
  groove('right', [-5.06, 0.91], [-5.06, 0.262]);
  groove('right', [4.44, 0.245], [4.44, 0.93], [5.706, 0.93], [5.706, 0.28]);
  edge('sides', -1.64, -0.21, 0.943);
  edge('sides', 1.24, 3.33, 0.943);
  edge('right', -0.21, 1.24, 0.943);
  edge('left', 3.99, 4.36, 0.943);
  edge('left', -3.14, -2.285, 0.943);
  edge('left', -5.158, -3.79, 0.943);
  edge('sides', 1.24, 2.96, 0.672);
  line(skin, 'right', [[4.44, 0.993], [4.44, DECK]], 0.02, GAP);
  line(skin, 'right', [[5.706, 0.993], [5.706, DECK]], 0.008, GAP);
  line(skin, 'right', [[4.42, 2.31], [5.706, 2.31]], 0.022, SILVER);
  line(skin, 'left', [[4.67, 2.306], [5.72, 2.306]], 0.012, SILVER);
  // The bright edge of the openings: over the front wheel it runs through the red.
  for (const [x, half] of OPEN) {
    const lip = arch(x, R, { up: 0.1, wide: half - R + 0.007, low: 0.26, steps: 14 }).slice(0, 15);
    for (const [part, mat] of x > 0 ? [[lip.slice(0, 6), EDGE], [lip.slice(5, 10), paint(0xe08a80)], [lip.slice(-6), EDGE]] : [[lip, EDGE]]) line(skin, 'sides', part, 0.013, mat);
  }
  const up = { out: 0.01 };
  skin.lay('left', round(3.99, 1.169, 0.053, 10), GAP);
  skin.lay('right', round(4.12, 1.169, 0.053, 10), GAP);

  // The right side: the cover of the cooler, a small flap with two slots, the filler, the lock, the warning beside the front wheel.
  skin.lay('right', [[-5.935, 0.42], [-5.125, 0.44], [-5.135, 1.53], [-5.9, 1.52]], matt(0x3c4149));
  groove('right', [-0.9, 0.59], [-0.57, 0.59], [-0.57, 0.805], [-0.9, 0.805], [-0.9, 0.59]);
  skin.lay('right', [rect(-1.02, -0.98, 0.34, 0.435), rect(-0.635, -0.595, 0.335, 0.435)], GAP);
  skin.lay('right', [rect(-0.79, -0.73, 0.675, 0.705), rect(-4.665, -4.615, 0.57, 0.6), rect(-5.56, -5.5, 1.795, 1.84)], METAL);
  line(skin, 'right', [[2.88, 1.29], [2.88, 1.133], [3.28, 1.133], [3.28, 1.29]], 0.01, CREASE);
  line(skin, 'right', [[2.89, 1.165], [3.27, 1.165]], 0.008, CREASE);
  skin.lay('right', rect(3.0, 3.11, 1.232, 1.262), matt(0x6a6e74));
  skin.lay('right', [rect(4.535, 4.84, 1.95, 2.09), rect(5.37, 5.665, 1.475, 1.603)], INK, up);
  warning(skin, 'right', 4.97, 5.168, 0.727, 0.475);
  skin.lay('right', [rect(4.874, 4.97, 0.61, 0.617), rect(5.168, 5.261, 0.61, 0.617), rect(5.066, 5.073, 0.29, 0.465)], INK);
  skin.lay('right', rect(5.48, 5.58, 0.358, 0.408), GAP);
  owner(skin, 'right', 1.98, 2.77);
  // The left side: the display behind the first window, the yellow button for the ramp, notices, signs on the doors.
  skin.lay('left', rect(3.24, 4.13, 1.955, 2.135), dark(0x191b1e));
  route(skin, 'left', number, to, [3.685, 1.975], { high: 0.14, dot: 0.0086, inks: [RED_LED, AMBER], gap: 7 });
  skin.lay('left', rect(3.758, 4.177, 1.38, 1.688), matt(0xc3cdd6), up);
  skin.lay('left', rect(4.02, 4.15, 1.44, 1.62), matt(0xb87a34), { out: 0.013 });
  skin.lay('left', [rect(3.79, 3.98, 1.635, 1.655), rect(3.79, 3.98, 1.59, 1.603), rect(3.79, 3.98, 1.545, 1.558), rect(3.79, 3.87, 1.41, 1.49)], SEAM, { out: 0.013 });
  wheelchair(skin, 'left', [1.553, 1.565], 0.145);
  lamp(skin, 'left', 4.13, 1.17, 0.06, matt(0xf0b41c), { ring: LINER, n: 10, out: 0.012 });
  skin.lay('left', round(4.13, 1.17, 0.026, 6), matt(0x5c1c12), { out: 0.017 });
  skin.lay('left', [rect(4.06, 4.19, 1.24, 1.28), rect(4.045, 4.205, 1.042, 1.1)], GAP);
  skin.lay('left', rect(3.505, 3.685, 1.253, 1.283), matt(0xb9a19a)); // small texts that no photo lets one read
  skin.lay('right', rect(3.4, 3.57, 1.245, 1.275), matt(0xb9a19a));
  lamp(skin, 'left', 1.94, 0.818, 0.036, METAL, { ring: LINER, n: 8 });
  owner(skin, 'left', 2.13, 2.92);
  warning(skin, 'left', 5.785, 5.925, 0.828, 0.648);
  skin.lay('left', [rect(-5.66, -5.349, 1.614, 1.755), rect(-5.568, -5.243, 0.687, 1.015)], matt(0x1b2a55));
  for (const [{ from, to, glass: [, high], leaves }, sign, y] of [[DOORS[0], 0x2369a8, 1.79], [DOORS[1], 0xb3262a, 1.64]]) {
    skin.lay('left', rect(from + 0.05, to - 0.05, 2.252, 2.27), matt(0x6a6e71));
    skin.lay('left', rect(from + 0.06, to - 0.07, ...(from > 0 ? [0.277, 0.317] : [0.303, 0.337])), { ...METAL, hex: 0xc4bfb2 });
    leaves.forEach(([a, b], i) => {
      const x = (a + b) / 2, w = b - a - 0.03;
      skin.lay('left', rect(a + 0.015, a + 0.015 + w, high - 0.13, high - 0.085), matt(0x2a4a94));
      skin.lay('left', round(x, y, 0.052, 8), INK);
      skin.lay('left', round(x, y, 0.045, 8), matt(sign), { out: 0.006 });
      skin.lay('left', rect(x - 0.105, x + 0.105, y - 0.3, y - 0.235, 0.03, 1), INK);
      skin.lay('left', rect(x - 0.098, x + 0.098, y - 0.293, y - 0.242, 0.025, 1), GAP, { out: 0.006 });
      skin.lay('left', [rect(x - 0.05, x + 0.05, y - 0.272, y - 0.263).map(([p, q]) => [p + (i ? -0.02 : 0.02), q]), round(x + (i ? 0.072 : -0.072), y - 0.268, 0.018, 6)], INK, { out: 0.009 });
    });
  }
  // Three white signs with small text on the last windows.
  for (const s of [-1, 1]) for (const [a, b] of [[-4.61, -3.92], [-3.88, -3.18], [-3.14, -2.8]]) {
    const x0 = s > 0 ? a : -(b + 7.41), x1 = s > 0 ? b : -(a + 7.41), first = s > 0 ? x0 : x1 - 0.05;
    skin.lay(s > 0 ? 'right' : 'left', rect(first, first + 0.05, 1.385, 1.47, 0.012, 1), INK);
    skin.lay(s > 0 ? 'right' : 'left', rect(s > 0 ? x0 + 0.075 : x0, s > 0 ? x1 : x1 - 0.075, 1.412, 1.444), matt(0xb9bdbf));
  }
}
// Keep away while it turns: a red triangle and white text under it. Nobody can read the small texts from the pavement, they are bars. x0, x1: how wide, base: of the triangle, low: of the text.
function warning(skin, side, x0, x1, base, low) {
  const w = x1 - x0, on = (u, v) => [x0 + u * w, base + v * w], step = (base - low) / 7.2;
  skin.lay(side, [on(0, 0), on(1, 0), on(0.5, 0.86)], RED_INK);
  skin.lay(side, [on(0.2, 0.12), on(0.8, 0.12), on(0.5, 0.64)], INK, { out: 0.006 });
  skin.lay(side, rect(...[on(0.45), on(0.55)].map(([x]) => x), base + 0.19 * w, base + 0.4 * w), GAP, { out: 0.009 });
  skin.lay(side, [0.8, 0.45, 0.85, 0.45, 0.8, 0.5, 0.8].map((high, i) => rect(x0, x1, base - (i + 1.1) * step, base - (i + 1.1 - high) * step)), matt(0xc3c9de));
}
// Who owns the bus, how heavy it is and how many it carries: four lines, a dark field with figures, one more line.
function owner(skin, side, x0, x1) {
  const mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
  skin.lay(side, [[0.612, 1], [0.58, 0.72], [0.548, 0.94], [0.516, 0.8], [0.385, 0.92]].map(([y, w]) => rect(mid - half * w, mid + half * w, y, y + 0.015)), matt(0xc9cfdc));
  skin.lay(side, rect(x0, x1, 0.417, 0.498), matt(0x23272d));
  skin.lay(side, [0.3, 0.52, 0.74].flatMap((t) => [0.43, 0.464].map((y) => rect(x0 + half * 2 * t - 0.045, x0 + half * 2 * t + 0.045, y, y + 0.02))), INK, { out: 0.006 });
}

// The mirror of the driver hangs beside the post, the one at the door far out in front of it. Both arms run down in front of the glass to a knob in its middle.
function mirrors(pen, near) {
  const bar = (r, ...points) => { for (let i = 1; i < points.length; i++) pen.tube(CASE, points[i - 1], points[i], r, r, near ? 5 : 3, false); };
  pen.box(CASE, 5.76, 5.87, 2.38, 2.53, 1.24, 1.3, near ? 'xXyYZ' : 'xXZ');
  bar(0.017, [5.815, 2.5, 1.28], [5.785, 2.51, 1.45], [5.77, 2.485, 1.485], [5.762, 2.02, 1.484]);
  mirror(pen, [[5.712, 2.022 + 0.143, 1.445]], [0.19, 0.105, 0.045], CASE, near);
  pen.box(CASE, 5.78, 5.89, 2.38, 2.53, -1.31, -1.22, near ? 'xXyYz' : 'xXz');
  bar(0.017, [5.84, 2.5, -1.28], [6.2, 2.505, -1.415], [6.25, 2.48, -1.435], [6.296, 2.11, -1.456]);
  mirror(pen, [[6.232, 2.1 + 0.143, -1.42]], [0.19, 0.095, 0.045], CASE, near);
  if (!near) return;
  bar(0.013, [5.815, 2.4, 1.28], [5.772, 2.392, 1.485]);
  bar(0.013, [5.84, 2.41, -1.28], [6.1, 2.4, -1.38], [6.256, 2.435, -1.438]);
}

// ---------- the inside ----------

// The walls as one sees them through the windows on the other side: pieces below, above and between the panes. The lining of the kit would follow every round corner, that takes eight times as many triangles.
function walls(pen) {
  let mat = LINING;
  const wall = (s, x0, x1, y0, y1) => { const [a, b] = [y0, y1].map((y) => s * (at(WIDE, y) - 0.045)); pen.look(mat, [[x0, y0, a], [x1, y0, a], [x1, y1, b], [x0, y1, b]], [0, 0, -s]); };
  // holes: [rear end, front end, lower, upper edge], from the rear to the front.
  const row = (s, from, to, low, high, holes) => {
    let x = from, last = null;
    // The wall is bent. So a post between two panes has joints at the same heights as what lies beside it, or one looks through the slit between them.
    const post = (x0, x1, y0, y1) => [low, y0, y1, high].slice(1).forEach((y, i) => { const under = [low, y0, y1][i]; if (y - under > 0.02) wall(s, x0, x1, under, y); });
    for (const [a, b, y0, y1] of holes.filter(([a, b]) => a > from && b < to)) {
      post(x, a, y0, y1);
      last = [y0, y1];
      if (y0 > low) wall(s, a, b, low, y0);
      if (y1 < high) wall(s, a, b, y1, high);
      x = b;
    }
    if (last) post(x, to, ...last); else wall(s, x, to, low, high);
  };
  const holes = (list, y0, y1) => list.map(([a, b]) => [a + 0.01, b - 0.01, y0 + 0.01, y1 - 0.01]), sorted = (list) => list.sort((p, q) => p[0] - q[0]);
  const left = sorted([...holes(PANES.left, 1.36, 2.2), ...DOORS.flatMap((d) => holes(d.leaves, ...d.glass))]), right = sorted([...holes(PANES.right, 1.36, 2.2), ...holes(HATCH, 1.47, 2.12)]);
  for (const [s, list] of [[-1, left], [1, right]]) {
    // Behind a door it is dark. Beside the wheels it begins above them.
    for (const [x0, x1, door] of s < 0 ? [[-4.88, -0.2], [-0.2, 1.2, true], [1.2, 4.38], [4.38, 5.72, true]] : [[-4.88, 5.7]]) {
      mat = door ? inside(0x23262a) : LINING;
      row(s, x0, x1, 1.12, 2.28, list);
      for (const [a, b] of [[-1.34, 3.08], [4.38, 5.72]]) if (Math.max(a, x0) < Math.min(b, x1)) row(s, Math.max(a, x0), Math.min(b, x1), 0.3, 1.12, list.filter(([, , y]) => y < 1));
    }
    mat = LINING;
    row(s, -5.93, 5.68, 2.4, 4.14, sorted(holes(ABOVE, 3.2, 4.0)));
    // The upper floor reaches the walls.
    pen.look(inside(0x4c5054), [[-5.93, 2.4, s * 1.16], [5.68, 2.4, s * 1.16], [5.68, 2.4, s * (at(WIDE, 2.4) - 0.045)], [-5.93, 2.4, s * (at(WIDE, 2.4) - 0.045)]], [0, 1, 0]);
    // The posts beside the windscreens.
    pen.look(LINING, [[5.92, 3.1, s * 1.1], [5.68, 3.1, s * 1.226], [5.6, 4.14, s * 1.142], [5.78, 4.14, s * 1.06]], [-1, 0, -s]);
    pen.look(LINING, [[5.9, 1.2, s * 1.19], [5.7, 1.2, s * 1.23], [5.7, 2.28, s * 1.23], [5.89, 2.28, s * 1.19]], [-1, 0, -s]);
    pen.box(LINING, -5.95, -5.93, 2.4, 4.14, Math.min(s * 0.72, s * 1.18), Math.max(s * 0.72, s * 1.18), 'X');
  }
  for (const [x, y0, y1, w, way] of [[5.86, 2.2, 3.16, 1.2, 'x'], [5.86, 0.3, 1.26, 1.2, 'x'], [-5.93, 2.4, 3.48, 0.72, 'X'], [-5.93, 3.96, 4.14, 0.72, 'X'], [-4.88, 0.3, 2.28, 1.23, 'X']]) pen.box(LINING, x, x, y0, y1, -w, w, way);
}

// A seat for one: the back with a black grip on top, and the cushion. It takes half as many triangles as the bench of the kit, for here are 74 seats.
function chair(pen, x, floor, z, color, grip = true) {
  const cloth = inside(color), shell = inside(0x4a4f54), black = inside(0x15171a), foot = [x + 0.03, floor + 0.44, 0.2], top = [x - 0.1, floor + 0.99, 0.172], t = 0.03;
  const at = ([px, y, w], side, d) => [px + d, y, z + side * w];
  for (const [d, mat, way] of [[t, cloth, 1], [-t, shell, -1]]) {
    pen.look(mat, [at(foot, -1, d), at(foot, 1, d), at(top, 1, d), at(top, -1, d)], [way, 0, 0]);
    // The grip: up, across, down.
    if (grip) for (const [[a, p], [b, q]] of [[[-0.15, 0], [-0.1, 0.07]], [[-0.1, 0.07], [0.1, 0.07]], [[0.1, 0.07], [0.15, 0]]]) {
      const on = (w, y) => [top[0] - 0.015 + d * 0.4, top[1] + y, z + w];
      pen.look(black, [on(a, p - 0.014), on(b, q - 0.014), on(b, q + 0.014), on(a, p + 0.014)], [way, 0, 0]);
    }
  }
  for (const s of [-1, 1]) pen.look(shell, [at(foot, s, -t), at(foot, s, t), at(top, s, t), at(top, s, -t)], [0, 0, s]);
  pen.box(cloth, x, x + 0.42, floor + 0.38, floor + 0.46, z - 0.2, z + 0.2, 'XY');
}

function downstairs(pen) {
  // The yellow rails on the doors: a bow for each leaf, from its outer edge down to the middle of the door.
  for (const { leaves } of DOORS) leaves.forEach(([a, b], i) => {
    const on = (t, y) => [i ? b - (b - a) * t : a + (b - a) * t, y, -1.19], bow = [on(0, 1.64), on(0.45, 1.56), on(0.8, 1.36), on(1, 1.05)];
    for (let k = 1; k < 4; k++) pen.tube(inside(0xe89c1a), bow[k - 1], bow[k], 0.016, 0.016, 4, false);
  });
  // The kit lays one floor through the wells of the wheels. So its floor is hidden between the decks here, and there is one in pieces beside the wells: low at both doors, higher over the rear axles.
  room(pen, { from: -4.88, to: 5.86, half: HALF, floor: 2.28, ceiling: 2.27, panel: 0, rail: 0xb9bfc2, straps: 3 });
  // The ceiling goes on to the windscreen, or one would look past it into the upper deck.
  const above = inside(0x2c2f32);
  pen.look(above, [[5.8, 1.2], [5.88, 1.2], [5.93, 1.11], [5.965, 0.95], [5.965, -0.95], [5.93, -1.11], [5.88, -1.2], [5.8, -1.2]].map(([x, z]) => [x, 2.279, z]), [0, -1, 0]);
  for (const s of [-1, 1]) pen.look(above, [[5.86, 2.27, s * 0.79], [5.86, 2.19, s * 1.215], [5.86, 2.279, s * 1.215]], [1, 0, 0]);
  const ground = inside(0x4c5054);
  for (const [x0, x1, y, z] of [[4.4, 5.86, 0.36, 1.215], [3.08, 4.4, 0.36, 0.6], [-0.3, 3.08, 0.36, 1.215], [-1.34, -0.3, 0.72, 1.215], [-4.07, -1.34, 0.72, 0.6], [-4.88, -4.07, 0.72, 1.215]]) pen.box(ground, x0, x1, y, y, -z, z, 'Y');
  pen.box(ground, -0.3, -0.3, 0.36, 0.72, -1.215, 1.215, 'X');
  // The poles, three of them with a button to stop.
  [[4.2, -0.5], [1.35, -0.55], [1.35, 0.42], [-0.3, -0.5], [-0.3, 0.5]].forEach(([x, z], i) => {
    pen.tube(inside(0xb9bfc2), [x, 0.36, z], [x, 2.27, z], 0.017, 0.017, 5, false);
    if (i < 3) pen.box(inside(0xe0b21a), x - 0.035, x + 0.035, 1.48, 1.66, z - 0.03, z + 0.03, 'xXzZ');
  });
  // The seats. The staircase goes up behind the driver.
  for (const [x, side] of [[1.84, -1], [2.64, -1], [1.75, 1], [0.95, 1]]) for (const z of [0.95, 0.5]) chair(pen, x, 0.36, side * z, SKY);
  for (const x of [-0.95, -1.75, -2.55, -3.35, -4.15]) for (const s of [-1, 1]) for (const z of [0.95, 0.5]) chair(pen, x, 0.72, s * z, x < -3 ? GREEN : SKY, false); // behind the dark panes nobody sees the grips
  pen.box(inside(0xaeb3b3), 2.45, 4.2, 0.36, 2.27, 0.42, 1.2, 'xz');
  pen.box(inside(0x4a4e52), 4.2, 4.2, 0.36, 2.27, 0.42, 1.2, 'X'); // behind the driver it is dark
  // The driver. The dashboard reaches only a little beyond the middle: beside it one steps in.
  const board = matt(0x6d7478), hub = [5.04, 1.53, 0.61];
  pen.box(board, 5.3, 5.86, 0.36, 1.447, -0.23, 0.03, 'xXYz');
  pen.box(board, 5.3, 5.84, 0.36, 1.555, 0.03, 1.17, 'xXYz');
  seat(pen, 4.7, 0.84, 1.58, 0.62, 0.5);
  steeringWheel(pen, hub, 0.23, 0.95);
  driver(pen, 4.72, 1.13, 1.92, 0.62, hub, 0.23);
}

function upstairs(pen) {
  const floor = 2.4, chrome = { hex: 0xc6cbce, kind: K.metal };
  room(pen, { from: -5.93, to: 5.72, half: 1.23, floor, ceiling: 4.14, rails: [], panel: 0, stops: 2, poles: [[4.35, 0.2], [1.95, 0.2], [0.3, -0.24], [-1.6, 0.24], [-3.5, -0.24]], rail: 0xb9bfc2 });
  pen.box(inside(0xc3c5c2), 5.7, 5.72, 4.12, 4.225, -1.02, 1.02, 'X'); // no sky above the ceiling
  // Rows of four; on the right the staircase takes the place of three rows behind the first one.
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) if (s < 0 || i < 1 || i > 3) for (const [z, color] of [[0.96, GREEN], [0.52, SKY]]) chair(pen, 4.95 - i * 0.815, floor, s * z, color);
  pen.box(inside(0xaeb3b3), 1.95, 4.3, floor, 3.2, 0.24, 0.28, 'zZY');
  // Behind the windscreen: a rail on two posts, and the white board of the maker that hangs before it.
  pen.tube(chrome, [5.81, 3.38, -1.1], [5.81, 3.38, 1.1], 0.017, 0.017, 5, false);
  for (const [z, y0, y1] of [[0.286, 3.1, 3.38], [-0.252, 3.1, 3.38], [0.016, 3.38, 3.58]]) pen.tube(chrome, [5.81, y0, z], [5.81, y1, z], 0.015, 0.015, 4, false);
  const board = [[-0.27, 3.954], [0.27, 3.954], [0.3, 3.93], [0.312, 3.78], [0.29, 3.6], [0.25, 3.575], [0, 3.56], [-0.25, 3.575], [-0.29, 3.6], [-0.31, 3.78], [-0.3, 3.93]];
  pen.look(matt(0xd3d8d4), board.map(([z, y]) => [5.79, y, z]), [1, 0, 0]);
  pen.look(matt(0x9aa09d), [[-0.13, 3.865], [0.13, 3.865], [0.13, 3.835], [-0.13, 3.835]].map(([z, y]) => [5.794, y, z]), [1, 0, 0]);
  pen.look(matt(0x8b918e), board.map(([z, y]) => [5.76, y, z]), [-1, 0, 0]);
}

export const b8l = {
  id: 'b8l', name: 'Rapid KL double decker, Volvo B8L', make: bus, length: 12, width: 2.55, height: 4.2, radius: R, front: FRONT, rear: DRIVE, wheelbase: FRONT - DRIVE,
  colors: [[0xffffff, 1]], leans: false, eye: { x: 4.72, y: 1.93, z: 0.62 },
};
