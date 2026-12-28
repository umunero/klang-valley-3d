// The Higer KLQ6129G, 12 m long: the low bus that Rapid KL bought last, and the same body in the colours of Smart Selangor. Measured on photos: the front on RAPID 478, the left side and
// its colours on RAPID 454 and 431, the doors and windows on two buses of Smart Selangor, the roof and the upper half of the rear on buses of route T722 seen from above.
// The lower half of the rear is on no photo: it is made like on other buses.

import { K } from '../../life/carshapes.js';
import {
  HEAD, LEFT, METAL, RAPID, RIGHT, RUBBER, SILVER, STOP, TAIL, arch, beside, cockpit, dark, doorBars, doors, hatched, inside, lamp, line, matt, mirror, paint, plate, rapidKL, room, route, tinted, wheelchair, wheels, wiper,
} from './fittings.js';
import { word } from './letters.js';
import { Skin, both, rect, round, whole } from './skin.js';

export const LINE = 1.34, EDGE = 2.84; // the lower edge of the windows, the edge of the roof
const FRONT = 3.35, REAR = -2.75, R = 0.47, HALF = 1.275; // the axles, the wheels, half the width
const BLACK = dark(), GAP = matt(0x1a1c1f), CLEAR = tinted(0x1a2226, 0.12), DOOR = tinted(0x141b1f, 0.26), SMOKE = tinted(0x10161a, 0.64);

// The front, its right half: [z, y].
const MASK = whole([[0, 2.855], [1.08, 2.855], [1.17, 2.82], [1.22, 2.74], [1.245, 2.6], [1.255, LINE], [1.2, 1.1], [1.1, 0.955], [0.86, 1.08], [0, 1.08]]);
export const PANEL = whole([[0, 1.08], [0.86, 1.08], [1.1, 0.955], [0.84, 0.71], [0.61, 0.6], [0.3, 0.543], [0.28, 0.507], [0, 0.507]]);
export const CORNER = [[1.1, 0.955], [1.2, 1.1], [1.255, LINE], [1.3, LINE], [1.3, 0.72], [1.215, 0.755], [1.079, 0.735], [0.83, 0.65], [0.84, 0.71]];
const HOUSING = [[1.215, 0.755], [1.079, 0.735], [0.827, 0.651], [0.679, 0.519], [0.744, 0.46], [0.935, 0.471], [1.103, 0.531], [1.205, 0.64]];

const DOORS = [{ from: 4.22, to: 5.56, leaves: [[4.33, 4.84], [4.94, 5.45]] }, { from: -0.88, to: 0.57, leaves: [[-0.79, -0.25], [-0.09, 0.45]] }];
// What one sees through on both sides: [rear end, front end, lower edge]. Behind the second door the floor is higher, there the lower part is black.
const PANES = {
  left: [[2.6, 4.08, 1.46], [1.57, 2.49, 1.46], [0.68, 1.45, 1.46], [-1.74, -1.0, 1.8], [-3.37, -1.9, 1.8], [-4.83, -3.54, 1.8]],
  right: [[4.42, 5.5, 1.42], [2.62, 4.28, 1.46], [1.1, 2.5, 1.46], [-0.44, 0.98, 1.6], [-1.98, -0.56, 1.8], [-3.46, -2.1, 1.8], [-4.83, -3.58, 1.8]],
};

export function bus(pen, lod, look) {
  const near = !lod;
  const skin = new Skin({
    ends: [-6, 6],
    side: [[0.25, 1.24], [0.45, 1.265], [1.0, HALF], [LINE, HALF], [2.1, 1.262], [EDGE, 1.236], [2.94, 1.19], [2.985, 1.11], [3.0, 0.98]],
    nose: [[0.25, 0.08], [0.45, 0], [1.0, 0.005], [LINE, 0.045], [2.1, 0.08], [EDGE, 0.16], [2.94, 0.23], [3.0, 0.42]],
    tail: [[0.25, 0.12], [0.45, 0.02], [1.0, 0], [2.1, 0.02], [EDGE, 0.09], [2.94, 0.16], [3.0, 0.34]],
    front: [[0, 0], [0.45, 0.016], [0.8, 0.06], [1.05, 0.125], [1.18, 0.185], [1.245, 0.245], [HALF, 0.36]],
    rear: [[0, 0], [0.75, 0.016], [1.08, 0.07], [1.21, 0.155], [HALF, 0.3]],
    crown: 0.035,
  }, look.base, lod);

  look.colours(skin);

  // All windows are one black band; the panes that one sees through are cut into it. The rear window has a dent for the lamp above it.
  skin.cut('left', look.band?.left ?? rect(-5.86, 5.5, LINE, EDGE), BLACK);
  skin.cut('right', look.band?.right ?? rect(-5.86, 5.72, LINE, EDGE), BLACK);
  skin.cut('front', MASK, BLACK);
  skin.cut('rear', whole([[0, 2.62], [0.32, 2.62], [0.46, 2.72], [0.98, 2.72], [1.08, 2.62], [1.08, 1.86], [1.0, 1.78], [0, 1.78]]), BLACK);
  if (near) {
    skin.cut('front', both([[0.015, 2.46], [1.13, 2.46], [1.2, 2.3], [1.2, 1.42], [1.13, 1.23], [0.015, 1.2]]), CLEAR);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b, low]) => rect(a, b, low, 2.56, 0.05, 2)), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.31, high: 2.62, pane: near ? DOOR : null });
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.115, wide: 0.105, low: 0.2, steps: [14, 8, 6][lod] }), near ? null : GAP);

  // The front and the rear.
  const [number, place] = look.route, out = near ? 0.008 : 0.02;
  route(skin, 'front', number, place, [0.03, 2.555], { high: 0.215, dot: 0.0235, inks: look.inks });
  route(skin, 'rear', number, place, [0, 2.36], { high: 0.17, dot: 0.018, inks: look.inks });
  for (const s of [-1, 1]) {
    skin.lay('front', HOUSING.map(([a, b]) => [s * a, b]), { ...SILVER, hex: 0x474d52 });
    if (lod < 2) for (const [a, b, r] of [[1.12, 0.65, 0.052], [0.985, 0.586, 0.062], [0.834, 0.531, 0.056]]) lamp(skin, 'front', s * a, b, r, HEAD, { ring: near ? SILVER : null, n: near ? 12 : 6, out });
    skin.lay('front', round(s * 1.0, 0.32, 0.148, near ? 12 : 6, 0.048), HEAD, { uv: 'box' });
    skin.lay('rear', s > 0 ? rect(1.05, 1.18, 0.66, 1.34, 0.05, 2) : rect(-1.18, -1.05, 0.66, 1.34, 0.05, 2), dark(0x1b1d20));
    for (const [y, mat] of [[1.24, TAIL], [1.08, STOP], [0.92, s > 0 ? RIGHT : LEFT], [0.76, METAL]]) if (lod < 2 || y > 1) lamp(skin, 'rear', s * 1.115, y, 0.056, mat, { ring: null, n: near ? 10 : 6, out });
    if (lod < 2) hatched(skin, ...(s > 0 ? [0.42, 1.06] : [-1.06, -0.42]), 0.42, 0.55);
  }
  skin.lay('rear', rect(-0.09, 0.09, 2.7, 2.78), STOP, { out: 0.03 });
  plate(skin, 'front', look.plate, [0, 0.373], { high: 0.13, wide: 0.52 });
  plate(skin, 'rear', look.plate, [0, 0.62], { high: 0.13, wide: 0.52 });

  if (near) {
    // Along the front: the strip of the maker, the joints of the bumper.
    skin.lay('front', word('front', 'HIGER', [0, 1.005], 0.055, { bold: 0.2, narrow: 1.5, gap: 0.2, middle: true }), matt(0x202326), { out: 0.008 });
    for (const s of [-1, 1]) line(skin, 'front', [[s * 0.61, 0.25], [s * 0.6, 0.42], [s * 0.68, 0.5]], 0.008, GAP);
    wheelchair(skin, 'front', [-1.015, 2.575]);
    wheelchair(skin, 'rear', [-0.93, 2.0]);
    route(skin, 'left', number, place, [3.5, 2.3], { high: 0.16, dot: 0.0125, inks: look.inks });
    // The rear: the flap of the engine with its slots.
    line(skin, 'rear', [[-0.95, 0.74], [-0.95, 1.6], [0.95, 1.6], [0.95, 0.74], [-0.95, 0.74]], 0.012, GAP);
    for (let i = 0; i < 5; i++) skin.lay('rear', rect(-0.5, 0.5, 0.92 + i * 0.07, 0.955 + i * 0.07), GAP);
    // Flaps, grilles of the engine, buttons beside the doors, the small lamps along the sides.
    line(skin, 'right', [[5.5, 1.2], [4.32, 1.2], [4.32, 0.27]], 0.01, GAP);
    line(skin, 'sides', [[-3.55, LINE], [-3.55, 0.27]], 0.01, GAP);
    line(skin, 'sides', [[-1.35, 1.2], [-1.35, 0.27]], 0.01, GAP);
    for (const [a, b, c, d] of [[-5.62, -4.85, 0.92, 1.18], [-5.62, -4.85, 0.46, 0.84], [-4.55, -3.95, 0.46, 0.68]]) {
      const where = a < -5 ? 'sides' : 'right';
      skin.lay(where, rect(a, b, c, d), dark(0x17191b));
      for (let y = c + 0.05; y < d - 0.02; y += 0.075) skin.lay(where, rect(a + 0.02, b - 0.02, y, y + 0.024), matt(0x34383b), { out: 0.006 });
    }
    for (const x of [4.05, -1.02]) skin.lay('left', round(x, 1.1, 0.055, 10), matt(0xe0a818), { out: 0.012 });
    for (const x of [4.1, 1.75, -0.55, -4.4]) skin.lay('sides', round(x, 0.52, 0.035, 6), matt(0xd0701c), { out: 0.01 });
    skin.lay('sides', round(4.1, 0.9, 0.06, 8, 0.03), matt(0xd0701c), { out: 0.02 });
  }
  look.letters(skin);
  skin.draw(pen, { lining: near ? inside(0xd8e0e1) : null });

  roofUnit(pen, lod, look);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.3, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.275, wide: 1.24, up: 0.115, low: 0.27 });
  if (lod < 2) {
    // On the right the mirror hangs from a box beside the window, on the left from an arm in front of the door.
    mirror(pen, [[5.62, 2.5, 1.24], [5.82, 2.5, 1.43], [5.85, 2.36, 1.44]], [0.26, 0.13, 0.05], RUBBER, near);
    mirror(pen, [[5.62, 2.62, -1.22], [6.2, 2.64, -1.3], [6.41, 2.56, -1.36], [6.41, 2.3, -1.38]], [0.185, 0.105, 0.055], RUBBER, near);
  }
  if (!near) return;
  wiper(pen, skin, [0.74, 1.17], [0.2, 1.78], [0.18, 1.36], [0.09, 2.2]);
  wiper(pen, skin, [-0.74, 1.17], [-0.24, 1.78], [-0.2, 1.36], [-0.13, 2.2]);
  doorBars(pen, DOORS, -1.17);
  // Inside: low in front, two steps higher behind the second door.
  const seats = [[2.1, 1, 0], [1.3, 1, 0], [2.1, -1, 0], [-4.9, 1, 0.42], [-4.9, -1, 0.42]];
  for (const x of [-1.55, -2.35, -3.15, -3.95]) for (const s of [-1, 1]) seats.push([x, s, 0.42]);
  room(pen, { from: -5.6, to: 5.2, half: HALF, floor: 0.36, ceiling: 2.62, seats, steps: [[-5.6, -1.05, 0.78]], poles: [[4.05, -0.5], [2.75, -0.55], [0.72, -0.6], [0.72, 0.45], [-0.95, -0.5], [-0.95, 0.5], [-3.1, 0.34]], straps: 9, rail: 0xd8b52a, seatColor: look.seats });
  cockpit(pen, { x: 4.62, z: 0.62, floor: 0.5, front: 5.62, half: 1.2 });
}

// The cooling on the roof: a painted hump on each side with slots at the rear, between them a grey cover in front and four fans behind.
function roofUnit(pen, lod, { unit, cover }) {
  const ends = [[-0.71, 0.03], [-0.5, 0.17], [-0.2, 0.2], [2.9, 0.2], [3.2, 0.16], [3.46, 0.02]], across = [[0.26, 0.8], [0.45, 1], [0.75, 0.86], [0.92, 0]], paintOf = paint(unit), grey = { hex: cover, kind: K.metal }, y = 2.99;
  if (lod === 2) { pen.box(paintOf, -0.6, 3.3, 3, 3.18, -0.88, 0.88, 'xXYzZ'); return; }
  const steps = lod ? [ends[0], ends[2], ends[3], ends[5]] : ends;
  for (const s of [-1, 1]) pen.skin(paintOf, steps.map(([x, h]) => across.map(([z, k]) => [x, y + h * k, s * z])), { caps: false, closed: false });
  pen.look(grey, [[-0.62, 3.0, -0.26], [-0.5, 3.14, -0.26], [-0.5, 3.14, 0.26], [-0.62, 3.0, 0.26]], [-1, 0.5, 0]);
  pen.look(grey, [[-0.5, 3.14, -0.26], [1.3, 3.14, -0.26], [1.3, 3.14, 0.26], [-0.5, 3.14, 0.26]], [0, 1, 0]);
  pen.look(grey, [[1.3, 3.2, -0.42], [2.95, 3.2, -0.42], [2.95, 3.2, 0.42], [1.3, 3.2, 0.42]], [0, 1, 0]);
  pen.look(grey, [[2.95, 3.2, -0.42], [3.42, 3.0, -0.42], [3.42, 3.0, 0.42], [2.95, 3.2, 0.42]], [1, 0.5, 0]);
  if (lod) return;
  for (let i = 0; i < 4; i++) pen.look(GAP, round(-0.18 + i * 0.41, 0, 0.17, 10).map(([x, z]) => [x, 3.146, z]), [0, 1, 0]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pen.look(GAP, [[-0.15 + i * 0.36, 3.194, s * 0.5], [0.12 + i * 0.36, 3.194, s * 0.5], [0.12 + i * 0.36, 3.172, s * 0.72], [-0.15 + i * 0.36, 3.172, s * 0.72]], [0, 1, 0]);
}

// ---------- the colours ----------

const { red: RED, blue: BLUE, white: WHITE } = RAPID, INK = matt(0xeeefef);

export const like = { length: 12, width: 2.55, height: 3.2, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR, colors: [[0xffffff, 1]], leans: false, eye: { x: 4.6, y: 1.9, z: 0.62 } };

export const higer = {
  id: 'higer', name: 'Rapid KL bus, Higer KLQ6129G', ...like,
  // number, to, reg: what its displays and its number plates say.
  make: (pen, lod, { number = '751', to = 'PASAR SENI', reg = 'RAPID 478' } = {}) => bus(pen, lod, {
    base: BLUE, plate: reg, route: [number, to], unit: RED.hex, cover: 0xa9adad, seats: 0x2f4a7a,
    colours(skin) {
      // The roof, the corners in front and the frame of the rear window are red. On the sides from the front: red, white with the name, on the right a leaning red stripe, then blue. Low down all is blue.
      const LOW = 0.765, lean = (x) => [[x, LINE], [x + 0.53, LOW]], field = (a, b) => [lean(a)[0], lean(a)[1], lean(b)[1], lean(b)[0]];
      skin.band(EDGE, 9, RED);
      skin.cut('rear', rect(-1.3, 1.3, 1.62, EDGE), RED);
      skin.cut('left', [[...lean(2.8), [5.95, LOW], [5.95, EDGE], [5.4, EDGE], [5.4, LINE]]], RED);
      skin.cut('left', [lean(2.8)[0], lean(2.8)[1], [0, LOW], [0, LINE]], WHITE);
      skin.cut('right', [[...lean(2.8), [5.95, LOW], [5.95, LINE]]], RED);
      skin.cut('right', field(-0.13, 2.8), WHITE);
      skin.cut('right', field(-1.1, -0.13), RED);
      skin.cut('front', both(CORNER), RED);
      skin.cut('front', PANEL, WHITE);
      skin.cut('front', whole([[0, 1.075], [0.79, 1.075], [0.72, 0.985], [0.6, 0.96], [0, 0.955]]), METAL);
    },
    letters(skin) {
      rapidKL(skin, 'front', [0.02, 0.712], 0.205);
      rapidKL(skin, 'left', [1.72, 0.92], 0.27);
      rapidKL(skin, 'right', [1.45, 0.92], 0.27);
      if (skin.lod) return;
      rapidKL(skin, 'top', [-5.5, 0], 0.32, INK);
      for (const where of ['left', 'right']) rapidKL(skin, where, [4.85, 2.875], 0.085, INK);
      skin.lay('sides', [[-1.3, 2.85], [1.62, 2.85], [1.52, 2.925], [-1.3, 2.925]], WHITE);
      line(skin, 'top', [[-2.95, -0.42], [-2.95, 0.42], [-2.3, 0.42], [-2.3, -0.42], [-2.95, -0.42]], 0.02, paint(0x8f1216));
    },
  }),
};
