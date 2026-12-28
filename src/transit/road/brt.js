// The electric bus of the BRT Sunway Line: a BYD K9 of 2015, 12 m, silver with dark green frames. Measured on photos: the front and the left side on two near photos of new buses (one
// outdoors on the raised road, one in a hall with the door open) and on one in service, the right side on one small photo of a bus passing a station, the inside on photos taken in the bus.
// Guessed: the rear (on no photo), the roof behind its front edge, and the finer things of the right side. No right mirror is seen on any photo, so there is none.

import { K } from '../../life/carshapes.js';
import {
  HEAD, LEFT, METAL, RIGHT, STOP, TAIL, arch, beside, cockpit, dark, doors, inside as lit, lamp, line, matt, mirror, paint, plate, rapidKL, room, tinted, wheelchair, wheels, wiper,
} from './fittings.js';
import { word } from './letters.js';
import { Skin, both, rect, round, whole } from './skin.js';

const FRONT = 3.08, REAR = -3.02, R = 0.48, HALF = 1.275; // the axles, the wheels, half the width
const SILVERY = paint(0xa3aaad), CAP = paint(0xcdd1d2), GREEN = paint(0x0b4a33), PANEL = paint(0xadb4b7), HOUSING = paint(0x899094);
const BLACK = dark(), GAP = matt(0x191c1f), DIVIDE = dark(0x262c31), WHITE = matt(0xeef0ef);
const CLEAR = tinted(0x1a2226, 0.12), SMOKE = tinted(0x0f1518, 0.74), DOOR = tinted(0x10171a, 0.5);

// The front, [z, y]: the glass with its dark rubber, and the green band below it.
const MASK = whole([[0, 2.665], [0.6, 2.65], [1.06, 2.6], [1.08, 2.0], [1.085, 1.3], [0.6, 1.2], [0, 1.165]]);
const GLASS = whole([[0, 2.615], [0.6, 2.6], [1.01, 2.55], [1.03, 2.0], [1.035, 1.36], [0.6, 1.265], [0, 1.235]]);
const BAND = whole([[0, 1.165], [0.6, 1.2], [1.16, 1.31], [1.16, 1.06], [0.87, 1.075], [0.5, 1.02], [0, 1.0]]);
// The green corner posts run from the bumper up into the roof.
const POST = [[1.07, 0.3], [1.15, 0.3], [1.16, 1.4], [1.15, 2.1], [1.125, 2.65], [1.07, 3.0], [0.96, 3.19], [0.88, 3.19], [1.0, 3.0], [1.05, 2.65], [1.075, 2.0], [1.08, 1.31]];

// The sides, [x, y]: the green loop around the windows and the glass inside it. end: how far back they run.
const loop = (end) => [[5.36, 1.25], [5.36, 1.6], [5.3, 2.2], [5.14, 2.76], [4.97, 3.03], [4.72, 3.18], [4.45, 3.2], [end + 0.3, 3.2], [end + 0.08, 3.1], [end, 2.9],
  [end, 1.05], [end + 0.08, 0.86], [end + 0.3, 0.76], [4.62, 0.76], [4.98, 0.84], [5.22, 1.0]];
const glass = (end) => [[5.17, 1.4], [5.14, 1.85], [5.07, 2.3], [4.93, 2.75], [4.72, 2.97], [end + 0.2, 2.97], [end + 0.16, 1.01], [4.75, 1.01], [4.99, 1.06], [5.12, 1.18]];
const LEFT_END = -5.82, RIGHT_END = -4.22;
// The same with fewer corners, for further away.
const PLAIN_LOOP = (end) => [[5.36, 1.4], [5.14, 2.8], [4.6, 3.2], [end + 0.2, 3.2], [end, 2.95], [end, 0.95], [end + 0.2, 0.76], [4.8, 0.76], [5.3, 1.1]];
const PLAIN_GLASS = (end) => [[5.17, 1.4], [4.9, 2.75], [end + 0.18, 2.97], [end + 0.16, 1.01], [4.85, 1.01]];
const FAR_LOOP = (end) => [[5.36, 1.4], [4.7, 3.2], [end, 3.2], [end, 0.76], [5.0, 0.76]];
const FAR_GLASS = (end) => [[5.17, 1.4], [4.75, 2.97], [end + 0.18, 2.97], [end + 0.18, 1.01], [4.85, 1.01]];

const DOORS = [{ from: -0.45, to: 1.08, leaves: [[-0.37, 0.27], [0.36, 1.0]] }];
// What one sees through: [rear end, front end, lower edge].
const PANES = {
  left: [[4.16, 4.9, 1.66], [2.42, 3.98, 1.66], [1.22, 2.28, 1.66], [-2.0, -0.62, 1.66], [-3.34, -2.12, 1.66], [-4.84, -3.46, 1.66], [-5.56, -4.96, 1.66]],
  right: [[4.7, 5.0, 1.66], [2.92, 3.52, 1.66], [1.36, 2.76, 1.66], [0.44, 1.08, 1.46], [-0.28, 0.36, 1.46], [-1.8, -0.4, 1.66], [-3.3, -1.92, 1.66], [-5.6, -4.45, 2.05]],
};
// The thin edges between the panes of black glass.
const EDGES = { left: [4.08, 2.34, 1.16, -0.54, -2.06, -3.4, -4.9], right: [4.62, 3.6, 2.84, 1.2, -0.36, -1.86, -3.38] };

function bus(pen, lod) {
  const near = !lod;
  const shape = near ? {} : {
    side: [[0.32, 1.235], [1.0, HALF], [2.97, 1.232], [3.235, 0.92]],
    nose: [[0.32, 0.075], [0.8, 0], [2.1, 0.235], [2.97, 0.62], [3.235, 0.98]],
    tail: [[0.32, 0.15], [1.0, 0], [2.97, 0.11], [3.235, 0.42]],
    front: [[0, 0], [0.95, 0.085], [1.17, 0.22], [HALF, 0.55]],
    rear: [[0, 0], [1.1, 0.08], [HALF, 0.32]],
  };
  const skin = new Skin({
    ends: [-6, 6],
    side: [[0.32, 1.235], [0.5, 1.263], [1.0, HALF], [2.0, 1.27], [2.6, 1.255], [2.97, 1.232], [3.12, 1.19], [3.2, 1.11], [3.235, 0.92]],
    nose: [[0.32, 0.075], [0.45, 0.015], [0.8, 0], [1.2, 0.035], [1.6, 0.105], [2.1, 0.235], [2.65, 0.45], [2.97, 0.62], [3.12, 0.74], [3.235, 0.98]],
    tail: [[0.32, 0.15], [0.5, 0.02], [1.0, 0], [2.2, 0.02], [2.97, 0.11], [3.12, 0.2], [3.235, 0.42]],
    front: [[0, 0], [0.6, 0.025], [0.95, 0.085], [1.12, 0.17], [1.22, 0.3], [HALF, 0.55]],
    rear: [[0, 0], [0.8, 0.02], [1.1, 0.08], [1.22, 0.18], [HALF, 0.32]],
    crown: lod < 2 ? 0.06 : 0,
    ...shape,
    ...(lod < 2 ? {} : { nose: [[0.32, 0.075], [1.2, 0.035], [2.97, 0.62], [3.235, 0.98]], tail: [[0.32, 0.1], [1.0, 0], [3.235, 0.42]] }),
  }, SILVERY, lod);

  // The colours. The white cap over the windscreen, the edge of the roof.
  skin.band(2.6, 9, CAP);
  const [around, within] = near ? [loop, glass] : lod < 2 ? [PLAIN_LOOP, PLAIN_GLASS] : [FAR_LOOP, FAR_GLASS];
  skin.cut('left', around(LEFT_END), GREEN);
  skin.cut('right', around(RIGHT_END), GREEN);
  skin.cut('front', lod < 2 ? BAND : whole([[0, 1.165], [1.16, 1.31], [1.16, 1.06], [0, 1.0]]), GREEN);
  skin.cut('left', within(LEFT_END), BLACK);
  skin.cut('right', within(RIGHT_END), BLACK);
  // The window at each front corner, between the post and the loop.
  if (lod < 2) skin.cut('sides', [[5.82, 1.24], [5.55, 1.3], [5.37, 1.35], [5.37, 1.98], [5.19, 2.55], [5.28, 2.69], [5.35, 2.73], [5.75, 1.9]], BLACK);
  if (near) skin.cut('sides', [[5.8, 1.3], [5.55, 1.36], [5.42, 1.4], [5.42, 1.98], [5.25, 2.5], [5.32, 2.62], [5.6, 1.98]], SMOKE);
  skin.cut('front', both(near ? POST : [[1.06, 0.3], [1.17, 0.3], [1.16, 2.2], [0.98, 3.19], [0.87, 3.19], [1.06, 2.2]]), GREEN);
  // On the right behind the loop the rear end has its own window.
  skin.cut('right', rect(-5.7, -4.35, 1.98, 2.95, near ? 0.08 : 0, 2), BLACK);
  skin.cut('front', lod < 2 ? MASK : whole([[0, 2.665], [1.085, 2.6], [1.145, 1.31], [0, 1.165]]), BLACK);
  skin.cut('rear', rect(-1.06, 1.06, 1.85, 2.78, near ? 0.1 : 0, 2), BLACK);
  if (near) {
    skin.cut('front', GLASS, CLEAR);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b, low]) => rect(a, b, low, 2.72, 0.05, 2)), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.35, high: 2.68, glass: [0.5, 2.58], pane: near ? DOOR : null });
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.11, wide: 0.1, low: 0.2, steps: [14, 8, 4][lod] }), near ? null : GAP);

  front(skin, lod);
  sides(skin, lod);
  rear(skin, lod);
  skin.draw(pen, { lining: near ? lit(0xf4f6f6) : null });

  roof(pen, lod);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.34, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.28, wide: 1.245, up: 0.11, low: 0.32 });
  // One big mirror, on the left, hanging from an arm in front of the corner.
  if (lod < 2) {
    const arm = [[5.18, 2.73, -1.18], [5.6, 2.82, -1.38], [5.86, 2.74, -1.43], [5.88, 2.52, -1.43]], grey = matt(0x2b2f33);
    for (let i = 1; i < 3; i++) pen.tube(grey, arm[i - 1], arm[i], 0.072, 0.064, near ? 6 : 3);
    mirror(pen, arm.slice(2), [0.3, 0.14, 0.085], grey, near);
  }
  if (!near) return;
  wiper(pen, skin, [0.0, 1.15], [0.76, 1.72], [0.76, 1.36], [0.99, 2.22]);
  inside(pen);
}

function front(skin, lod) {
  const near = !lod;
  // The silver lid with the name, the two lamp houses, the flap for the number plate.
  skin.cut('front', whole([[0, 1.0], [0.5, 1.02], [0.87, 1.075], [0.84, 0.76], [0.74, 0.62], [0.45, 0.54], [0, 0.515]]), PANEL);
  if (lod < 2) line(skin, 'front', [[-0.87, 1.075], [-0.84, 0.76], [-0.74, 0.62], [-0.45, 0.54], [0, 0.515], [0.45, 0.54], [0.74, 0.62], [0.84, 0.76], [0.87, 1.075]], 0.009, GAP);
  for (const s of [-1, 1]) {
    skin.lay('front', [[s * 0.9, 1.035], [s * 0.93, 1.055], [s * 1.05, 1.055], [s * 1.075, 1.01], [s * 1.075, 0.57], [s * 1.04, 0.535], [s * 0.96, 0.55], [s * 0.9, 0.61]], HOUSING);
    if (lod < 2) lamp(skin, 'front', s * 1.015, 0.955, 0.05, s > 0 ? RIGHT : LEFT, { ring: null, n: near ? 10 : 6, out: near ? 0.008 : 0.025 });
    if (lod < 2) for (const y of [0.8, 0.65]) lamp(skin, 'front', s * 1.015, y, 0.052, HEAD, { ring: near ? METAL : null, n: near ? 12 : 6, out: near ? 0.008 : 0.025 });
    if (!near) continue;
    for (let i = 0; i < 5; i++) skin.lay('front', round(s * (0.8 + i * 0.012), 0.6 + i * 0.058, 0.02, 6), HEAD, { out: 0.009, uv: 'box' });
    skin.lay('front', round(s * 0.83, 3.06, 0.055, 8, 0.022), METAL, { out: 0.008 });
  }
  rapidKL(skin, 'front', [-0.06, 0.745], 0.23);
  plate(skin, 'front', 'BNG 4110', [0, 0.405], { high: 0.14, wide: 0.54 });
  if (lod === 2) return;
  // The maker's emblem as a plain oval.
  skin.lay('front', round(0, 0.635, 0.082, near ? 14 : 6, 0.052), METAL, { out: 0.009 });
  skin.lay('front', round(0, 0.635, 0.068, near ? 14 : 6, 0.04), dark(0x17191c), { out: 0.012 });
  if (!near) return;
  wheelchair(skin, 'front', [-0.8, 2.84], 0.23);
}

function sides(skin, lod) {
  if (lod === 2) return;
  const near = !lod;
  // The name in white on the green above the windows, with the short line of the route beside it.
  for (const where of ['left', 'right']) rapidKL(skin, where, [3.95, 3.04], 0.095, WHITE);
  if (!near) return;
  for (const where of ['left', 'right']) {
    line(skin, where, [[3.5, 3.075], [3.0, 3.075]], 0.014, WHITE);
    skin.lay(where, rect(3.21, 3.29, 3.045, 3.11), WHITE, { out: 0.006 });
    for (const x of EDGES[where]) line(skin, where, [[x, 1.03], [x, 2.95]], 0.016, DIVIDE, { out: 0.002 });
  }
  // The edge between the upper and the lower panes, and beside the door the big framed pane with the sign of the BRT.
  line(skin, 'left', [[4.95, 1.62], [1.12, 1.62]], 0.012, DIVIDE);
  line(skin, 'left', [[-0.5, 1.62], [-5.6, 1.62]], 0.012, DIVIDE);
  line(skin, 'left', [[2.38, 2.76], [4.04, 2.76]], 0.02, DIVIDE);
  line(skin, 'right', [[5.1, 1.62], [1.1, 1.62]], 0.012, DIVIDE);
  line(skin, 'right', [[-0.4, 1.62], [-4.0, 1.62]], 0.012, DIVIDE);
  // The pale rounded strip behind the front post.
  skin.lay('sides', rect(4.99, 5.06, 1.15, 2.15, 0.033, 3), dark(0x4a555a));
  // The sign: a white bus on green.
  const out = { out: 0.014 };
  skin.lay('left', rect(3.03, 3.37, 1.96, 2.42, 0.025, 2), paint(0x14703f), { out: 0.01 });
  skin.lay('left', rect(3.11, 3.29, 2.13, 2.37, 0.04, 2), WHITE, out);
  skin.lay('left', rect(3.13, 3.27, 2.22, 2.32), paint(0x14703f), { out: 0.017 });
  skin.lay('left', [rect(3.11, 3.15, 2.1, 2.13), rect(3.25, 3.29, 2.1, 2.13)], WHITE, out);
  skin.lay('left', word('left', 'BRT', [3.2, 2.0], 0.065, { bold: 0.2, middle: true }), WHITE, out);
  // Small white signs on the green above the door.
  for (const x of [1.2, 0.72, 0.24]) skin.lay('left', rect(x - 0.035, x + 0.035, 3.04, 3.13), WHITE);
  for (const x of [0.96, 0.48]) line(skin, 'left', [[x + 0.16, 3.07], [x - 0.16, 3.07]], 0.014, WHITE);
  // The joints of the skirt and the small orange lamps.
  for (const x of [4.5, -1.1, -4.3]) line(skin, 'left', [[x, 0.76], [x, 0.34]], 0.01, GAP);
  for (const x of [4.5, 1.2, -1.1, -4.3]) line(skin, 'right', [[x, 0.76], [x, 0.34]], 0.01, GAP);
  for (const x of [3.95, -1.5, -4.6]) skin.lay('sides', round(x, 0.68, 0.032, 6), matt(0xd8731c), { out: 0.01 });
}

// Not on any photo: made plain.
function rear(skin, lod) {
  const near = !lod;
  for (const s of [-1, 1]) {
    skin.lay('rear', s > 0 ? rect(0.9, 1.14, 0.62, 1.4, near ? 0.07 : 0, 2) : rect(-1.14, -0.9, 0.62, 1.4, near ? 0.07 : 0, 2), HOUSING);
    for (const [y, mat] of [[1.27, TAIL], [1.09, STOP], [0.91, s > 0 ? RIGHT : LEFT], [0.73, METAL]]) if (lod < 2 || y > 1) lamp(skin, 'rear', s * 1.02, y, 0.062, mat, { ring: null, n: near ? 10 : 6, out: near ? 0.008 : 0.025 });
  }
  skin.lay('rear', rect(-0.14, 0.14, 2.86, 2.93), STOP, { out: 0.03 });
  if (lod < 2) plate(skin, 'rear', 'BNG 4110', [0, 0.8], { high: 0.14, wide: 0.54 });
  rapidKL(skin, 'rear', [0, 1.5], 0.2);
  if (!near) return;
  line(skin, 'rear', [[-0.8, 0.55], [-0.8, 1.38], [0.8, 1.38], [0.8, 0.55], [-0.8, 0.55]], 0.012, GAP);
  for (let i = 0; i < 4; i++) skin.lay('rear', rect(-0.55, 0.55, 1.03 + i * 0.075, 1.065 + i * 0.075), GAP);
}

// The roof: the long white fairings of the batteries along both edges with a flat cover between them, and a rail outside each.
function roof(pen, lod) {
  if (lod === 2) return;
  const near = !lod;
  for (const s of [-1, 1]) {
    pen.skin(CAP, [[-5.5, 0], [-5.3, 1], [3.6, 1], [4.0, 0]].map(([x, k]) => [[x, 3.22, s * 0.62], [x, 3.24 + 0.056 * k, s * 0.68], [x, 3.23 + 0.05 * k, s * 0.9], [x, 3.19, s * 0.98]]), { caps: false, closed: false });
    pen.tube(METAL, [3.9, 3.2, s * 1.12], [-5.5, 3.2, s * 1.12], 0.028, 0.028, near ? 6 : 3, false);
    if (near) for (const x of [3.9, 1.6, -0.8, -3.2, -5.5]) pen.tube(METAL, [x, 3.14, s * 1.1], [x, 3.2, s * 1.12], 0.018, 0.018, 4, false);
  }
  pen.box(PANEL, -4.6, 2.6, 3.2, 3.295, -0.52, 0.52, 'xXYzZ');
  if (!near) return;
  for (const x of [-3.1, -1.1, 0.9]) pen.box(GAP, x - 0.012, x + 0.012, 3.295, 3.297, -0.52, 0.52, 'Y');
  // The hatch in the front of the roof.
  pen.look(dark(0x3a4045), rect(4.0, 4.55, -0.45, 0.45, 0.2, 3).map(([x, z]) => [x, 3.285, z]), [0, 1, 0]);
}

// Inside: a low floor up to behind the door, higher at the rear. Raspberry red seats, bright steel poles and rails, grey hanging grips.
function inside(pen) {
  const RED = 0x8c2440, seats = [[2.05, -1, 0], [2.05, 1, 0], [2.95, 1, 0.34], [1.35, 1, 0], [-0.3, 1, 0], [-1.3, 1, 0.3], [-1.3, -1, 0.3]];
  for (const x of [-2.2, -3.0, -3.8, -4.6]) for (const s of [-1, 1]) seats.push([x, s, 0.5]);
  room(pen, {
    from: -5.65, to: 5.0, half: HALF - 0.02, floor: 0.4, ceiling: 2.78, seats, steps: [[-5.65, -1.0, 0.9]], tone: 0xc9ccca,
    poles: [[3.6, -0.5], [1.65, -0.52], [1.1, -0.85], [0.3, -0.35], [-0.5, -0.85], [-0.5, 0.45], [-2.6, 0.36], [-2.6, -0.36]], straps: 9, rail: 0xc2c8ca, seatColor: RED,
  });
  // The striped pole in the doorway.
  pen.tube({ hex: 0xd8b41c, kind: K.lit }, [0.31, 0.4, -1.12], [0.31, 2.6, -1.12], 0.022, 0.022, 5, false);
  cockpit(pen, { x: 4.5, z: 0.62, floor: 0.45, front: 5.42, half: 1.18, dash: 1.2, room: 0.4 });
}

export const brt = {
  id: 'brt', name: 'BRT Sunway electric bus, BYD K9', length: 12, width: 2.55, height: 3.3, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR, colors: [[0xffffff, 1]], leans: false, eye: { x: 4.5, y: 1.95, z: 0.62 },
  make: (pen, lod) => bus(pen, lod),
};
