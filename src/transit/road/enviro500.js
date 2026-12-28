// The first double decker of Rapid KL (2015): an Alexander Dennis Enviro500 MMC in the older cream colours, three axles, 12 m long and 4.2 m high (carlist.my).
// Measured on three photos, laid over each other: the front and the whole left side, the front and the whole right side with the display lit, and the front right from further away.
// No photo shows the rear or the roof: they are made plain, like on other buses. The inside is guessed: only the seats behind the windows are seen.

import { K } from '../../life/carshapes.js';
import {
  AMBER, HEAD, LEFT, METAL, RAPID, RED_LED, RIGHT, RUBBER, SILVER, STOP, TAIL, arch, beside, cockpit, dark, doorBars, doors, hatched, inside, lamp, line, matt, mirror, paint, plate, rapidKL, room, route, tinted, wheelchair, wheels, wiper,
} from './fittings.js';
import { Skin, rect, round, whole } from './skin.js';

const FRONT = 3.56, DRIVE = -2.27, TAG = -3.71, R = 0.48, HALF = 1.275; // the axles (the steered one, the driven one, the last one), the wheels, half the width
const LOW = [1.22, 2.17], UP = [3.09, 3.97], ROOF = 3.98, SKIRT = 0.73; // the windows of both decks, the lower edge of the red roof, the upper edge of the blue skirt

const { red: RED, blue: BLUE } = RAPID, CREAM = paint(0xe2d5aa), WHITE = matt(0xe9ebea);
const RAIL = { hex: 0xd9dde0, kind: K.metal };
const BLACK = dark(), GAP = matt(0x1a1c1f), CLEAR = tinted(0x1a2226, 0.2), DOOR = tinted(0x141b1f, 0.28), SMOKE = tinted(0x10161a, 0.68);

// The front, as [z, y]: the black around both windscreens, the glass in it, the cream panel below and the dark housings of the lamps (the one on the right side of the bus).
const MASK = whole([[0, 4.09], [0.98, 4.09], [1.11, 4.03], [1.16, 3.9], [1.17, 1.38], [1.1, 1.27], [0.7, 1.2], [0, 1.19]]);
const UPPER = whole([[0, 4.05], [0.97, 4.05], [1.08, 3.99], [1.12, 3.86], [1.12, 3.06], [1.05, 3.03], [0, 3.03]]);
const LOWER = whole([[0, 2.33], [1.1, 2.33], [1.12, 2.27], [1.11, 1.38], [1.04, 1.32], [0.7, 1.25], [0, 1.23]]);
const PANEL = whole([[0, 1.19], [0.7, 1.2], [1.1, 1.27], [1.2, 1.26], [1.2, 1.09], [0.9, 0.82], [0.66, 0.58], [0.5, 0.55], [0, 0.55]]);
const HOUSING = [[1.21, 1.07], [1.0, 1.06], [0.73, 0.8], [0.62, 0.62], [0.86, 0.64], [1.19, 0.9]];

// The doors on the left, both with two leaves.
const DOORS = [{ from: 4.33, to: 5.72, high: 2.27, leaves: [[4.41, 4.98], [5.07, 5.64]] }, { from: 0.0, to: 1.25, high: 2.2, leaves: [[0.07, 0.58], [0.67, 1.18]] }];
// What one sees through: [rear end, front end]. On the right the staircase stands behind a black pane.
const PANES = {
  upper: [[-5.76, -4.18], [-4.1, -2.83], [-2.75, -1.37], [-1.29, -0.11], [-0.03, 1.3], [1.38, 2.86], [2.94, 4.34], [4.42, 5.56]],
  left: [[-5.06, -4.34], [-4.26, -2.99], [-2.91, -1.47], [-1.39, -0.1], [1.34, 2.76], [2.84, 4.22]],
  right: [[-5.06, -4.34], [-4.26, -2.97], [-2.89, -1.47], [-1.39, -0.18], [-0.1, 1.3]],
};

// The pattern between the decks, the same on both sides, [x, y]: two rows of squares, three strokes that come out of them to the front and three arcs that fall towards the rear.
const SQUARES = [
  [BLUE, [[-1.08, 3.055], [-0.1, 3.055], [0.07, 2.94], [-0.87, 2.94]]], [RED, [[0.24, 3.055], [1.14, 3.055], [1.39, 2.945], [0.47, 2.945]]], [BLUE, [[1.49, 3.06], [2.4, 3.06], [2.65, 2.95], [1.75, 2.95]]],
  [BLUE, [[-0.62, 2.87], [0.39, 2.87], [0.84, 2.715], [-0.1, 2.715]]], [RED, [[0.75, 2.87], [1.73, 2.87], [2.2, 2.715], [1.26, 2.715]]], [BLUE, [[2.02, 2.875], [2.93, 2.875], [3.49, 2.72], [2.54, 2.72]]],
];
const stroke3 = (x, wide) => [[x, 2.645], [x + wide, 2.645], [x + 2.15, 2.52], [x + 3.3, 2.465], [x + 2.25, 2.44], [x + 1.05, 2.5], [x + 0.35, 2.58]];
const STROKES = [[BLUE, stroke3(0.3, 0.9)], [RED, stroke3(1.72, 0.9)], [BLUE, [[3.03, 2.645], [3.95, 2.645], [4.86, 2.54], [5.68, 2.48], [5.0, 2.455], [4.05, 2.5], [3.38, 2.58]]]];
const ARCS = [
  [RED, [[-3.62, 2.18], [-3.1, 2.33], [-2.4, 2.42], [-1.5, 2.47], [-0.4, 2.47], [-1.3, 2.41], [-1.95, 2.32], [-2.55, 2.18]]],
  [BLUE, [[-2.2, 2.18], [-1.65, 2.33], [-0.95, 2.42], [-0.2, 2.46], [0.68, 2.465], [-0.1, 2.41], [-0.65, 2.31], [-0.97, 2.18]]],
  [RED, [[-0.85, 2.18], [-0.3, 2.35], [0.35, 2.43], [1.1, 2.465], [2.2, 2.465], [1.4, 2.41], [0.65, 2.31], [0.17, 2.18]]],
];
// The red and blue fields low down behind the last wheels.
const CORNER = [
  [RED, [[-5.85, 1.2], [-5.15, 1.2], [-5.15, 1.72]]], [RED, [[-6.2, 1.07], [-5.2, 1.07], [-5.48, 0.75], [-6.2, 0.75]]], [BLUE, [[-4.66, 1.08], [-3.93, 1.08], [-4.18, 0.73], [-5.18, 0.73], [-4.8, 0.8]]],
  [RED, [[-3.36, 1.09], [-2.58, 1.09], [-2.84, 0.73], [-3.3, 0.9]]], [RED, [[-4.6, 1.14], [-3.78, 1.14], [-3.78, 1.18], [-4.6, 1.18]]], [RED, [[-3.4, 1.14], [-2.49, 1.14], [-2.49, 1.18], [-3.4, 1.18]]],
];

function bus(pen, lod) {
  const near = !lod;
  const skin = new Skin({
    ends: [-6, 6],
    side: [[0.3, 1.245], [0.5, HALF], [1.22, HALF], [2.3, HALF], [3.09, 1.268], [3.97, 1.232], [4.09, 1.19], [4.16, 1.1], [4.19, 0.9]],
    nose: [[0.3, 0.05], [0.5, 0], [1.22, 0.02], [2.3, 0.06], [3.09, 0.11], [3.97, 0.24], [4.09, 0.3], [4.19, 0.5]],
    tail: [[0.3, 0.05], [0.5, 0], [3.09, 0.01], [3.97, 0.08], [4.09, 0.14], [4.19, 0.34]],
    front: [[0, 0], [0.6, 0.015], [0.95, 0.045], [1.13, 0.095], [1.22, 0.16], [HALF, 0.28]],
    rear: [[0, 0], [0.8, 0.012], [1.1, 0.06], [1.21, 0.14], [HALF, 0.26]],
    crown: 0.015,
  }, CREAM, lod);

  // The colours: blue low down, a red roof, red posts at the front corners, blue bumpers.
  skin.band(-1, SKIRT, BLUE);
  skin.band(ROOF, 9, RED);
  skin.cut('sides', rect(5.64, 6.3, 1.1, ROOF), RED);
  skin.cut('sides', rect(5.72, 6.3, 0.2, 1.1), BLUE);
  skin.cut('front', rect(-1.4, 1.4, 1.1, ROOF), RED);
  skin.cut('front', rect(-1.4, 1.4, 0.2, 1.1), BLUE);
  skin.cut('front', PANEL, CREAM);
  skin.cut('rear', [rect(-1.4, -1.12, 0.9, ROOF), rect(1.12, 1.4, 0.9, ROOF)], RED);
  skin.cut('rear', rect(-1.4, 1.4, 0.2, 0.9), BLUE);

  // Black window bands, the front, and the glass one sees through.
  skin.cut('sides', rect(-5.9, 5.64, ...UP, 0.06, 2), BLACK);
  skin.cut('left', rect(-5.15, 4.33, ...LOW), BLACK);
  skin.cut('right', rect(-5.15, 5.76, ...LOW), BLACK);
  skin.cut('front', MASK, BLACK);
  skin.cut('rear', rect(-1.02, 1.02, 3.1, 3.93, 0.08, 2), BLACK);
  if (near) {
    skin.cut('front', UPPER, CLEAR);
    skin.cut('front', LOWER, CLEAR);
    skin.cut('sides', PANES.upper.map(([a, b]) => rect(a, b, 3.15, 3.91, 0.05, 2)), SMOKE);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b]) => rect(a, b, 1.3, 2.1, 0.05, 2)), SMOKE);
    skin.cut('right', rect(4.66, 5.68, 1.38, 2.11, 0.04, 2), CLEAR); // the window of the driver
    skin.cut('rear', rect(-0.94, 0.94, 3.17, 3.87, 0.06, 2), SMOKE);
  }
  for (const d of DOORS) doors(skin, 'left', [d], { low: 0.32, high: d.high, glass: [0.46, d.high - 0.1], pane: near ? DOOR : null });
  for (const x of [FRONT, DRIVE, TAG]) skin.cut('sides', arch(x, R, { up: 0.11, wide: 0.11, low: 0.25, steps: [12, 8, 4][lod] }), near ? null : GAP);

  // The pattern between the decks and low down at the rear. Far away two patches stand for it.
  if (lod < 2) {
    for (const [mat, shape] of [...SQUARES, ...STROKES, ...ARCS]) skin.lay('sides', shape, mat);
    for (const [mat, shape] of CORNER.slice(0, lod ? 4 : 6)) skin.lay('sides', shape, mat);
  } else {
    skin.lay('sides', rect(-1, 2.8, 2.75, 3.04), BLUE);
    skin.lay('sides', [[-3.6, 2.2], [-1.5, 2.45], [5.6, 2.47], [-0.9, 2.3]], RED);
  }

  // The front: display, lamps, plate. The rear: the same, plain.
  skin.lay('front', rect(-0.84, 0.84, 2.53, 2.87), dark(0x191b1e), { out: lod ? 0.008 : 0.003 });
  route(skin, 'front', '420', 'MENARA MAYBANK', [0.02, 2.61], { high: 0.18, dot: 0.0135, inks: [RED_LED, AMBER], gap: 7 });
  skin.lay('rear', rect(-0.5, 0.5, 2.52, 2.89, 0.04, 2), BLACK, { out: lod ? 0.008 : 0.003 });
  route(skin, 'rear', '420', '', [0, 2.6], { high: 0.2, dot: 0.022, inks: [AMBER, AMBER] });
  const out = near ? 0.008 : 0.02;
  for (const s of [-1, 1]) {
    skin.lay('front', HOUSING.map(([a, b]) => [s * a, b]), BLACK);
    if (lod < 2) for (const [a, b] of [[1.09, 0.975], [0.96, 0.915], [0.84, 0.855]]) lamp(skin, 'front', s * a, b, 0.052, HEAD, { ring: near ? SILVER : null, n: near ? 10 : 6, out });
    else skin.lay('front', round(s * 0.97, 0.915, 0.13, 6, 0.07), HEAD, { uv: 'box' });
    skin.lay('front', rect(Math.min(s * 0.66, s * 0.82), Math.max(s * 0.66, s * 0.82), 0.66, 0.7), s > 0 ? RIGHT : LEFT, { out: out + 0.004 });
    skin.lay('rear', s > 0 ? rect(0.99, 1.11, 0.96, 1.66, 0.05, 2) : rect(-1.11, -0.99, 0.96, 1.66, 0.05, 2), dark(0x1b1d20));
    for (const [y, mat] of [[1.56, TAIL], [1.39, STOP], [1.22, s > 0 ? RIGHT : LEFT], [1.05, METAL]]) if (lod < 2 || y > 1.1) lamp(skin, 'rear', s * 1.05, y, 0.055, mat, { ring: null, n: near ? 10 : 4, out });
    if (lod < 2) hatched(skin, ...(s > 0 ? [0.36, 0.94] : [-0.94, -0.36]), 0.5, 0.63);
  }
  skin.lay('rear', rect(-0.09, 0.09, 3.99, 4.06), STOP, { out: 0.03 });
  plate(skin, 'front', 'WB 5634 U', [0, 0.42], { high: 0.13, wide: 0.54 });
  plate(skin, 'rear', 'WB 5634 U', [0, 0.82], { high: 0.13, wide: 0.54 });
  rapidKL(skin, 'front', [0.01, 0.9], 0.215);
  for (const side of ['left', 'right']) rapidKL(skin, side, [-4.48, 2.66], 0.23);

  if (near) {
    skin.lay('front', round(0, 0.645, 0.065, 10, 0.036), SILVER, { out: 0.012 }); // where the maker has its emblem
    // The light board that hangs behind the upper windscreen, on two posts before a rail.
    skin.lay('front', rect(-0.36, 0.34, 3.5, 4.03, 0.07, 2), matt(0xb9bfbc), { out: 0.008 });
    for (const z of [-0.17, 0.15]) line(skin, 'front', [[z, 3.5], [z, 3.22]], 0.03, METAL, { out: 0.008 });
    line(skin, 'front', [[-1.1, 3.24], [1.1, 3.24]], 0.035, METAL, { out: 0.006 });
    wheelchair(skin, 'front', [-0.98, 2.72]);
    // The small white lamps in a row under the three big ones, the crease of the bumper, the camera behind the windscreen.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) skin.lay('front', round(s * (0.99 - i * 0.065), 0.83 - i * 0.04, 0.018, 6), HEAD, { out: 0.012, uv: 'box' });
    line(skin, 'front', [[-0.64, 0.77], [-0.45, 0.81], [0.45, 0.81], [0.64, 0.77]], 0.012, matt(0xb7ab86));
    skin.lay('front', rect(-0.22, 0.2, 2.17, 2.31, 0.05, 2), matt(0xd9dcda), { out: 0.009 });
    skin.lay('front', round(0.0, 2.21, 0.06, 10), BLACK, { out: 0.012 });
    // The two round signs on the corner by the door.
    for (const y of [0.83, 0.64]) {
      skin.lay('front', round(-1.19, y, 0.065, 10), WHITE, { out: 0.006 });
      skin.lay('front', round(-1.19, y, 0.052, 10), BLUE, { out: 0.009 });
      skin.lay('front', round(-1.19, y + 0.028, 0.012, 6), WHITE, { out: 0.012 });
      skin.lay('front', rect(-1.205, -1.175, y - 0.035, y + 0.012), WHITE, { out: 0.012 });
    }
    // The small name on the red roof, and the two lines of small text under the big one: bars, too small to read.
    for (const side of ['left', 'right']) for (const x of [4.9, -5.45]) rapidKL(skin, side, [x, 4.03], 0.075, WHITE);
    for (const [a, b, y] of [[-5.02, -3.95, 2.52], [-4.72, -3.95, 2.43]]) for (let x = a; x < b - 0.1; x += 0.27) skin.lay('sides', rect(x, Math.min(b, x + 0.22), y, y + 0.045), matt(0x56608a));
    // Behind the last window a narrow dark one, low down the grille of the engine on the right and a small one on the left.
    skin.lay('sides', rect(-5.85, -5.38, 1.96, 2.84, 0.05, 2), BLACK);
    skin.lay('right', rect(-5.85, -5.35, 0.45, 1.3, 0.04, 2), dark(0x191b1d), { out: 0.008 });
    for (let y = 0.52; y < 1.25; y += 0.09) skin.lay('right', rect(-5.8, -5.4, y, y + 0.025), matt(0x34383b), { out: 0.012 });
    skin.lay('left', rect(-5.76, -5.46, 1.1, 1.38, 0.04, 2), GAP);
    // The window of the driver has a bar, the pane beside the staircase a hatch.
    line(skin, 'right', [[4.62, 1.62], [5.72, 1.62]], 0.03);
    line(skin, 'right', [[4.6, 1.3], [4.6, 2.17]], 0.035);
    line(skin, 'right', [[2.0, 1.5], [2.3, 1.5], [2.3, 1.85], [2.0, 1.85], [2.0, 1.5]], 0.018, matt(0x3a3e42));
    // Gaps of flaps, small orange lamps, the white block of text on the skirt, buttons by the wheel and the doors.
    for (const x of [4.3, 1.34, -1.25]) line(skin, 'right', [[x, 1.2], [x, 0.32]], 0.008, GAP);
    for (const x of [-1.25, -4.4]) line(skin, 'left', [[x, 1.2], [x, 0.32]], 0.008, GAP);
    line(skin, 'sides', [[-5.3, 1.2], [-5.3, 0.32]], 0.008, GAP);
    for (let i = 0; i < 4; i++) skin.lay('left', rect(-5.7 + i * 0.02, -4.45, 0.57 + i * 0.05, 0.595 + i * 0.05), GAP);
    for (const x of [4.45, 1.55, -0.6, -4.55]) skin.lay('sides', round(x, 0.77, 0.035, 6), matt(0xd0701c), { out: 0.01 });
    for (let i = 0; i < 4; i++) skin.lay('sides', rect(1.75 + (i % 2) * 0.07, 2.45 - (i % 2) * 0.07, 0.66 - i * 0.055, 0.685 - i * 0.055), WHITE);
    for (const [x, y] of [[1.95, 1.05], [1.95, 0.9]]) skin.lay('left', round(x, y, 0.05, 8), paint(0x1f4fae), { out: 0.008 });
    // The rear: the flap of the engine with its slots.
    line(skin, 'rear', [[-0.92, 0.95], [-0.92, 2.15], [0.92, 2.15], [0.92, 0.95], [-0.92, 0.95]], 0.012, GAP);
    for (let i = 0; i < 5; i++) skin.lay('rear', rect(-0.55, 0.55, 1.15 + i * 0.09, 1.19 + i * 0.09), GAP);
  }
  skin.draw(pen, { lining: near ? inside(0xd8e0e1) : null });

  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.33, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [DRIVE, false, true], [TAG, false, false]], r: R, tyre: 0.28, wide: 1.24, up: 0.13, low: 0.32, sides: 18 });
  if (lod < 2) {
    // The mirror of the driver hangs beside the window, the other one far out in front of the door.
    mirror(pen, [[5.66, 2.5, 1.22], [5.68, 2.48, 1.4], [5.7, 2.36, 1.44]], [0.2, 0.11, 0.06], RUBBER, near);
    mirror(pen, [[5.66, 2.52, -1.22], [6.14, 2.56, -1.34], [6.3, 2.44, -1.4]], [0.18, 0.11, 0.06], RUBBER, near);
    // The bright rails up both front corners.
    for (const s of [-1, 1]) {
      const rail = [[2.42, 0.02], [2.6, 0.06], [3.3, 0.065], [3.9, 0.065], [4.07, 0.02]].map(([y, far]) => { const at = skin.spot('front', s * 1.155, y); return at.p.map((v, i) => v + at.n[i] * far); });
      for (let i = 1; i < rail.length; i++) pen.tube(RAIL, rail[i - 1], rail[i], 0.03, 0.03, near ? 5 : 3, false);
    }
  }
  if (!near) return;
  wiper(pen, skin, [0.12, 2.33], [0.72, 2.2], [0.3, 2.27], [1.02, 2.12]);
  wiper(pen, skin, [-0.85, 2.33], [-0.3, 2.2], [-0.72, 2.27], [-0.02, 2.14]);
  doorBars(pen, DOORS, -1.19);
  // Downstairs: the floor is higher behind the second door.
  const seats = [[2.4, -1, 0], [1.6, -1, 0], [3.35, 1, 0.4], [-5.0, -1, 0.36], [-5.0, 1, 0.36]];
  for (const x of [-0.8, -1.8, -3.0, -4.0]) for (const s of [-1, 1]) seats.push([x, s, 0.36]);
  room(pen, { from: -5.7, to: 5.3, half: HALF, floor: 0.36, ceiling: 2.28, seats, steps: [[-5.7, -0.15, 0.72]], poles: [[4.2, -0.55], [1.4, -0.55], [1.4, 0.4], [-0.1, -0.5]], seatColor: 0x2f3f66 });
  cockpit(pen, { x: 4.75, z: 0.65, floor: 0.42, front: 5.72, half: 1.18, room: 0.36 });
  // Upstairs: rows of two on each side, up to the windscreen.
  const rows = [];
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) if (!(s > 0 && (i === 1 || i === 2))) rows.push([4.85 - i * 0.95, s, 0]);
  room(pen, { from: -5.72, to: 5.62, half: 1.23, floor: 2.42, ceiling: 4.04, seats: rows, poles: [[2.3, 0.3], [-0.6, -0.3], [-3.5, 0.3]], seatColor: 0x2f3f66, rails: [], panel: 0 });
  // The staircase behind its black pane, and the front rail upstairs.
  pen.box(matt(0x3a3d40), 1.9, 4.1, 0.36, 1.5, 0.45, 1.15, 'xXYz');
  pen.tube(METAL, [5.6, 3.22, -1.08], [5.6, 3.22, 1.08], 0.018, 0.018, 4, false);
}

const like = { length: 12, width: 2.55, height: 4.2, radius: R, front: FRONT, rear: DRIVE, wheelbase: FRONT - DRIVE, colors: [[0xffffff, 1]], leans: false, eye: { x: 4.75, y: 1.85, z: 0.65 } };

export const enviro500 = { id: 'enviro500', name: 'Rapid KL double decker in the older cream colours, Enviro500', ...like, make: bus };
