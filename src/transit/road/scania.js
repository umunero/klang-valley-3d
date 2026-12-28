// The older one-deck bus of Rapid KL in cream, blue and red: a Scania K-series chassis with a Malaysian body, 12 m, two doors on the left.
// Measured on photos of buses with this body: the front, the front half of the left side and both doors on a bus seen near from the front left; the right side, its windows,
// flaps and letters and the roof unit on a bus seen from the front right (it has the maker's name of another chassis on the front, the body is the same); the shape once more on
// a bus with an advertisement. The wheelbase (5.9 m) comes from laying a camera over two photos, it is not from a source. The colours of the seats are from a photo inside.
// No photo shows the rear: it is plain, made like on other buses. The top of the roof and the far end of the left side are guessed too.

import { K } from '../../life/carshapes.js';
import {
  AMBER, HEAD, LEFT, METAL, RED_LED, RIGHT, RUBBER, STOP, TAIL, arch, busCap, cockpit, dark, doorBars, doors, hatched, inside, lamp, light, line, matt, mirror, paint, plate, rapidKL, room, route, tinted, wheelchair, wheels, wiper,
} from './fittings.js';
import { word } from './letters.js';
import { Skin, both, rect, round, whole } from './skin.js';

const FRONT = 3.22, REAR = -2.7, R = 0.48, HALF = 1.26; // the axles, the wheels and half the width
const SKIRT = 0.7, LINE = 1.37, EDGE = 2.7, ROOF = 2.86; // the top of the blue skirt, the lower and the upper edge of the windows, the lower edge of the red roof edge

const CREAM = paint(0xd9cda8), BLUE = paint(0x1b2b88), RED = paint(0xa81f08), INK = matt(0xeeefef), BLUE_INK = matt(0x25327f);
const BLACK = dark(), GAP = matt(0x1a1c1f), SEAM = matt(0x8d8468), BEZEL = { hex: 0xd3d7d8, kind: K.metal }, CLEAR = tinted(0x141b1f, 0.24), DOOR = tinted(0x12181c, 0.4), SMOKE = tinted(0x10161a, 0.62);

// The front, its right half: [z, y]. The black mask round the windscreen, the raised panel with the name under it, the housing of the lamps.
const MASK = whole([[0, 2.92], [1.1, 2.92], [1.19, 2.87], [1.23, 2.76], [1.27, 1.29], [1.12, 1.18], [0.93, 1.085], [0.6, 1.12], [0, 1.14]]);
const PANEL = [[0.93, 1.085], [0.86, 0.9], [0.74, 0.7], [0.6, 0.585], [0.4, 0.545], [0, 0.532]];
const HOUSING = [[0.84, 0.65], [0.93, 0.79], [1.03, 0.875], [1.235, 0.89], [1.235, 0.72], [1.12, 0.625], [0.92, 0.595]];

const DOORS = [{ from: 4.15, to: 5.55, leaves: [[4.27, 4.8], [4.9, 5.43]] }, { from: -1.06, to: 0.38, leaves: [[-0.94, -0.39], [-0.29, 0.26]] }];
// What one sees through: [rear end, front end, lower edge]. Behind the second door the floor is higher, there the lower part of the windows is black.
const PANES = {
  left: [[2.6, 4.02, 1.45], [1.6, 2.44, 1.45], [0.54, 1.45, 1.45], [-2.1, -1.2, 1.85], [-3.38, -2.24, 1.85], [-4.6, -3.52, 1.85], [-5.45, -4.74, 1.85]],
  right: [[4.55, 5.42, 1.42], [2.73, 4.07, 1.45], [1.62, 2.57, 1.45], [0.6, 1.5, 1.45], [-0.7, 0.45, 1.45], [-1.66, -0.92, 1.45], [-3.0, -1.82, 1.85], [-4.38, -3.12, 1.85], [-5.48, -4.52, 1.85]],
};

function bus(pen, lod) {
  const near = !lod;
  const skin = new Skin({
    ends: [-6, 6],
    side: [[0.27, 1.23], [0.45, 1.25], [1.0, HALF], [LINE, HALF], [2.1, 1.25], [EDGE, 1.235], [ROOF, 1.215], [2.94, 1.17], [2.985, 1.09], [3.0, 0.95]],
    nose: [[0.27, 0.09], [0.45, 0], [1.1, 0.01], [LINE, 0.045], [2.1, 0.09], [ROOF, 0.2], [2.94, 0.27], [3.0, 0.46]],
    tail: [[0.27, 0.1], [0.45, 0.02], [0.7, 0], [LINE, 0.04], [EDGE, 0.27], [ROOF, 0.31], [2.94, 0.36], [3.0, 0.5]],
    front: [[0, 0], [0.45, 0.016], [0.8, 0.055], [1.05, 0.115], [1.17, 0.17], [1.235, 0.23], [HALF, 0.34]],
    rear: [[0, 0], [0.75, 0.016], [1.08, 0.07], [1.2, 0.15], [HALF, 0.28]],
    crown: 0.035,
  }, CREAM, lod);

  // Cream all over, a blue skirt all along and a red roof edge. In front the blue lies lower, under the panel, and comes up again at the corners with the lamps.
  skin.band(0, SKIRT, BLUE);
  skin.band(ROOF, 9, RED);
  skin.cut('front', whole([...PANEL.slice(2).reverse(), [0.93, SKIRT]].reverse()), CREAM);
  skin.cut('front', both([[0.92, SKIRT - 0.005], [1.3, SKIRT - 0.005], [1.3, 0.875]]), BLUE);
  skin.cut('sides', [[5.3, SKIRT - 0.01], [5.8, SKIRT - 0.01], [5.8, 0.87], [5.62, 0.86]], BLUE);

  // All windows are one black band from end to end; the panes that one sees through are cut into it.
  skin.cut('sides', [[-5.8, LINE], [6.1, LINE], [6.1, EDGE], [-5.6, EDGE]], BLACK);
  skin.cut('right', [[5.5, LINE + 0.01], [5.75, 1.27], [6.1, 1.27], [6.1, LINE + 0.01]], BLACK);
  skin.cut('left', rect(5.55, 6.1, 1.28, LINE + 0.01), BLACK);
  skin.cut('front', MASK, BLACK);
  skin.cut('rear', whole([[0, 2.68], [1.05, 2.68], [1.12, 2.6], [1.12, 1.75], [1.04, 1.67], [0, 1.67]]), BLACK);
  if (near) {
    skin.cut('front', both([[0.012, 2.5], [1.12, 2.5], [1.19, 2.38], [1.2, 1.4], [1.1, 1.29], [0.012, 1.3]]), CLEAR);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b, low]) => rect(a, b, low, 2.6, 0.05, 2)), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.3, high: 2.58, glass: [0.46, 2.47], pane: near ? DOOR : null });
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.095, wide: 0.12, low: 0.2, steps: [14, 8, 6][lod] }), near ? null : GAP);

  // The display: the number in red and taller, the place in amber.
  route(skin, 'front', '421', '', [0.75, 2.665], { high: 0.22, dot: 0.027 });
  route(skin, 'front', '', 'TMN DAGANG', [0.16, 2.705], { high: 0.135, dot: 0.0108, inks: [RED_LED, AMBER] });
  route(skin, 'rear', '421', '', [0, 2.34], { high: 0.2, dot: 0.027 });

  // The lamps.
  const out = near ? 0.008 : 0.02;
  for (const s of [-1, 1]) {
    skin.lay('front', HOUSING.map(([a, b]) => [s * a, b]), BEZEL);
    if (lod < 2) for (const [a, b, r, mat] of [[0.975, 0.695, 0.052, HEAD], [1.09, 0.745, 0.052, HEAD], [1.19, 0.805, 0.035, s > 0 ? RIGHT : LEFT]]) lamp(skin, 'front', s * a, b, r, mat, { ring: near ? GAP : null, n: near ? 12 : 6, out });
    else skin.lay('front', round(s * 1.06, 0.745, 0.1, 6, 0.07), HEAD, { uv: 'box' });
    if (lod < 2) skin.lay('rear', s > 0 ? rect(1.05, 1.19, 0.82, 1.58, 0.05, 2) : rect(-1.19, -1.05, 0.82, 1.58, 0.05, 2), dark(0x1b1d20));
    for (const [y, mat] of [[1.47, TAIL], [1.3, STOP], [1.13, s > 0 ? RIGHT : LEFT], [0.96, METAL]]) if (lod < 2 || y > 1.2) lamp(skin, 'rear', s * 1.12, y, 0.062, mat, { ring: null, n: near ? 10 : 6, out });
    if (lod < 2) hatched(skin, ...(s > 0 ? [0.42, 1.06] : [-1.06, -0.42]), 0.46, 0.59);
  }
  skin.lay('rear', rect(-0.09, 0.09, 2.74, 2.82), STOP, { out: 0.03 });
  plate(skin, 'front', 'WA 9479 M', [0, 0.39], { high: 0.125, wide: 0.49 });
  plate(skin, 'rear', 'WA 9479 M', [0, 0.82], { high: 0.125, wide: 0.49 });

  // The name: large on the panel in front and on both sides.
  rapidKL(skin, 'front', [0.02, 0.83], 0.215);
  rapidKL(skin, 'left', [0.98, 1.08], 0.225);
  rapidKL(skin, 'right', [-0.26, 1.085], 0.225);

  if (near) {
    // The seams of the panel and of the bumper, the small lamps under the roof edge, the thin middle of the windscreen.
    for (const s of [-1, 1]) {
      line(skin, 'front', PANEL.map(([a, b]) => [s * a, b]), 0.011, SEAM);
      line(skin, 'front', [[s * 0.74, 0.7], [s * 0.76, 0.5], [s * 0.86, 0.3]], 0.009, GAP);
      skin.lay('front', round(s * 0.98, 2.965, 0.035, 6, 0.018), matt(0x2a1d1c), { out: 0.008 });
    }
    line(skin, 'front', [[-0.7, 0.66], [-0.4, 0.625], [0, 0.61], [0.4, 0.625], [0.7, 0.66]], 0.009, SEAM);
    skin.lay('front', rect(-0.008, 0.008, 1.32, 2.49), BLACK, { out: 0.006 });
    line(skin, 'front', [[-1.19, 2.565], [1.19, 2.565]], 0.02, matt(0x25292c));
    wheelchair(skin, 'front', [-1.02, 2.745], 0.225);
    wheelchair(skin, 'left', [0.72, 1.6], 0.13);
    // The white letters on the red edge: the name at both ends of both sides, the addresses in the middle.
    for (const where of ['left', 'right']) {
      rapidKL(skin, where, [where === 'left' ? 5.3 : 5.12, 2.888], 0.078, INK);
      rapidKL(skin, where, [-5.0, 2.888], 0.07, INK);
      for (const x of [-0.62, -0.02, 0.58]) {
        skin.lay(where, rect(x - 0.05, x + 0.03, 2.875, 2.96, 0.012, 1), INK);
        skin.lay(where, rect(x - 0.033, x + 0.013, 2.895, 2.94), RED, { out: 0.006 });
        const way = where === 'left' ? -1 : 1;
        line(skin, where, [[x + way * 0.08, 2.915], [x + way * 0.34, 2.915]], 0.016, INK);
      }
    }
    line(skin, 'right', [[4.72, 2.92], [4.42, 2.92]], 0.012, INK);
    line(skin, 'left', [[4.9, 2.92], [4.6, 2.92]], 0.012, INK);
    // Below the name on the sides the line of the company, and the white text with the black box low on the skirt.
    for (const [where, x, box] of [['right', -0.2, -0.26], ['left', 0.86, 1.8]]) {
      const way = where === 'left' ? -1 : 1;
      // The two lines are too small to read: a dash for every word.
      for (const [a0, a1, b] of [[-0.45, -0.02, 0.975], [0.02, 0.19, 0.975], [0.23, 0.45, 0.975], [-0.12, 0.2, 0.875], [0.23, 0.31, 0.875], [0.34, 0.42, 0.875]]) line(skin, where, [[x + way * a0, b], [x + way * a1, b]], 0.03, BLUE_INK);
      for (let i = 0; i < 4; i++) line(skin, where, [[box - 0.3 + (i === 3 ? 0.08 : 0), 0.655 - i * 0.038], [box + 0.3 - (i === 3 ? 0.1 : 0), 0.655 - i * 0.038]], 0.011, INK);
      skin.lay(where, rect(box - 0.23, box + 0.23, 0.4, 0.5), dark(0x141619));
      for (const [a, b] of [[-0.13, 0.475], [-0.13, 0.428], [0.11, 0.475], [0.11, 0.428]]) line(skin, where, [[box + a - 0.035, b], [box + a + 0.035, b]], 0.022, INK, { out: 0.006 });
    }
    // Gaps of the flaps, the round caps of the tanks, the amber lamps along the sides.
    line(skin, 'right', [[4.5, 1.24], [5.43, 1.24], [5.43, 0.76], [4.5, 0.76], [4.5, 1.24]], 0.009, SEAM);
    for (const [x0, x1] of [[4.6, 4.95], [5.05, 5.32]]) line(skin, 'right', [[x0, 0.62], [x1, 0.62], [x1, 0.37], [x0, 0.37], [x0, 0.62]], 0.008, GAP);
    line(skin, 'right', [[-4.68, LINE], [-4.68, 0.3]], 0.009, SEAM);
    line(skin, 'right', [[-5.85, 0.95], [-3.4, 0.95]], 0.008, SEAM);
    line(skin, 'right', [[-4.5, 1.26], [-4.26, 1.26], [-4.26, 1.0], [-4.5, 1.0], [-4.5, 1.26]], 0.009, SEAM);
    line(skin, 'left', [[-4.2, LINE], [-4.2, 0.3]], 0.009, SEAM);
    skin.lay('left', rect(-5.66, -4.98, 0.55, 1.12), dark(0x17191b));
    for (let y = 0.6; y < 1.09; y += 0.075) line(skin, 'left', [[-5.62, y], [-5.02, y]], 0.022, matt(0x34383b), { out: 0.006 });
    for (const [where, x, y] of [['right', 4.63, 1.26], ['left', 3.9, 1.17]]) {
      skin.lay(where, round(x, y, 0.075, 12), matt(0x17181a), { out: 0.01 });
      skin.lay(where, round(x, y, 0.035, 8), METAL, { out: 0.014 });
    }
    for (const [where, list] of [['right', [[3.95, 0.84], [3.95, 0.58], [2.35, 0.55], [0.45, 0.55], [-5.78, 0.83]]], ['left', [[3.92, 0.83], [3.92, 0.47], [1.25, 0.47], [-1.3, 0.47], [-4.4, 0.52], [-5.78, 0.83]]]]) {
      for (const [x, y] of list) skin.lay(where, rect(x - 0.045, x + 0.045, y - 0.028, y + 0.028, 0.012, 1), matt(0xd8801c), { out: 0.012 });
    }
    // The maker's name, small and white on the black before the window of the driver.
    skin.lay('right', word('right', 'SCANIA', [4.3, 1.43], 0.052, { bold: 0.16, middle: true }), INK, { out: 0.007 });
    // The light edge of the wheel arches.
    for (const x of [FRONT, REAR]) line(skin, 'sides', Array.from({ length: 11 }, (_, i) => [x + Math.cos((i / 10) * Math.PI) * (R + 0.132), R + Math.sin((i / 10) * Math.PI) * (R + 0.107)]), 0.018, BEZEL);
    // The rear: the flap of the engine with its slots.
    line(skin, 'rear', [[-0.95, 0.96], [-0.95, 1.55], [0.95, 1.55], [0.95, 0.96], [-0.95, 0.96]], 0.012, SEAM);
    for (let i = 0; i < 5; i++) skin.lay('rear', rect(-0.5, 0.5, 1.08 + i * 0.07, 1.115 + i * 0.07), GAP);
  }
  skin.draw(pen, { lining: near ? inside(0xf4e6d2) : null });

  roofUnit(pen, lod);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.3, z * 0.99]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.28, wide: 1.23, cap: busCap(0x9ea4a8), up: 0.095, low: 0.27 });
  if (lod < 2) {
    // Two large black mirrors: on the right beside the window of the driver, on the left on an arm before the door.
    mirror(pen, [[5.76, 2.52, 1.21], [5.62, 2.52, 1.4], [5.52, 2.36, 1.43]], [0.22, 0.12, 0.06], RUBBER, near);
    mirror(pen, [[5.75, 2.62, -1.21], [6.1, 2.64, -1.3], [6.18, 2.5, -1.34], [6.18, 2.34, -1.34]], [0.235, 0.13, 0.065], RUBBER, near);
  }
  if (!near) return;
  wiper(pen, skin, [0.72, 1.22], [0.28, 1.72], [0.5, 1.5], [0.06, 1.96]);
  wiper(pen, skin, [-0.6, 1.22], [-0.16, 1.72], [-0.38, 1.5], [0.06, 1.96]);
  doorBars(pen, DOORS, -1.15);
  // Inside: low in front, a step higher behind the second door.
  const seats = [[2.1, 1, 0], [1.3, 1, 0], [3.0, 1, 0.38], [2.05, -1, 0], [-4.9, 1, 0.42], [-4.9, -1, 0.42]];
  for (const x of [-1.65, -2.45, -3.25, -4.05]) for (const s of [-1, 1]) seats.push([x, s, 0.42]);
  room(pen, { from: -5.5, to: 5.3, half: HALF, floor: 0.36, ceiling: 2.64, seats, steps: [[-5.5, -1.2, 0.78]], poles: [[4.05, -0.5], [2.75, -0.55], [0.55, -0.6], [0.55, 0.45], [-1.15, -0.5], [-1.15, 0.5], [-3.1, 0.34]], straps: 9, rail: 0xbfc4c6, tone: 0xcdc0ac, seatColor: 0x983a4c });
  cockpit(pen, { x: 4.65, z: 0.62, floor: 0.5, front: 5.64, half: 1.18 });
}

// The cooling on the roof: one long red hump, higher in its front part.
function roofUnit(pen, lod) {
  // [x, how high above the roof, half the width]
  const all = [[-0.3, 0.02, 0.8], [0.15, 0.2, 0.86], [3.5, 0.22, 0.86], [3.85, 0.34, 0.82], [4.95, 0.33, 0.8], [5.4, 0.04, 0.72]], y = 2.99, red = RED;
  if (lod === 2) { pen.box(red, 0.1, 5.1, 3, 3.3, -0.84, 0.84, 'xXYzZ'); return; }
  const at = lod ? [all[0], all[1], all[3], all[4], all[5]] : all;
  const rings = at.map(([x, h, w]) => [[x, y, -w], [x, y + h * 0.7, -w * 0.95], [x, y + h, -w * 0.72], [x, y + h, w * 0.72], [x, y + h * 0.7, w * 0.95], [x, y, w]]);
  pen.skin(red, rings, { caps: false, closed: false });
  if (lod) return;
  // The covers on it: two dark slots on each side.
  for (const s of [-1, 1]) for (const [x0, x1, top] of [[0.5, 1.7, 3.19], [2.0, 3.2, 3.2]]) pen.look(GAP, [[x0, top + 0.015, s * 0.66], [x1, top + 0.02, s * 0.66], [x1, top - 0.01, s * 0.76], [x0, top - 0.015, s * 0.76]], [0, 1, s * 0.5]);
}

export const scania = {
  id: 'scania', name: 'Rapid KL bus in the older cream colours, Scania K-series', length: 12, width: 2.52, height: 3.34, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR,
  colors: [[0xffffff, 1]], leans: false, eye: { x: 4.6, y: 1.9, z: 0.62 }, make: bus,
};
