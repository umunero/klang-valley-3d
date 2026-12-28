// The pink feeder bus of Rapid KL that brings people to the LRT: a Volvo B7RLE, 12 m, one deck, two doors on the left, the engine at the rear.
// Measured on two photos in daylight: one shows the front and the left side from near (both doors open), one the front and the right side from further away. The cameras of both were
// worked out together, so the axles and the heights come from them (wheelbase 6.23 m, no source says it). Older buses of the same chassis in cream helped with doors and windows.
// Guessed, because no photo shows it: all of the rear (plain, like on other buses), the top of the roof cover, the seats, and the far end of the route's name on the display.

import {
  AMBER, HEAD, LEFT, METAL, RED_LED, RIGHT, RUBBER, SILVER, STOP, TAIL, arch, beside, busCap, cockpit, dark, doorBars, doors, hatched, inside, lamp, line, matt, mirror, paint, plate, room, route, tinted, wheels, wiper,
} from './fittings.js';
import { word, wordWidth } from './letters.js';
import { Skin, rect, round, whole } from './skin.js';

const FRONT = 3.38, REAR = -2.85, R = 0.48, HALF = 1.275; // the axles, the wheels, half the width
const LINE = 1.38, BAND = 2.65; // the lower and the upper edge of the black window band
const PINK = paint(0xb6155f), DEEP = paint(0x930f4c), PALE = paint(0xe27aab), GREY = paint(0xd2d4d6), BLUE = paint(0x1c2f78);
const BLACK = dark(), GAP = matt(0x1a1c1f), INK = matt(0xf0f1f2), BUMPER = matt(0x17191c), CLEAR = tinted(0x1a2226, 0.12), DOOR = tinted(0x141b1f, 0.22), SMOKE = tinted(0x10161a, 0.62);

// The windscreen with the display above it: [z, y].
const MASK = whole([[0, 2.9], [1.04, 2.9], [1.13, 2.85], [1.17, 2.72], [1.18, 1.38], [1.155, 1.17], [1.05, 1.1], [0, 1.08]]);
// The black corner of the bumper, the right one: it holds the lamps.
const CORNER = [[0.52, 0.27], [0.53, 0.44], [0.68, 0.59], [0.79, 0.77], [1.02, 0.86], [1.2, 0.92], [1.3, 0.94], [1.3, 0.27]];
// The edge of the flap below the windscreen, with its dip in the middle.
const FLAP = [[-0.66, 0.47], [-0.82, 0.99], [-0.3, 0.99], [-0.18, 0.91], [0.18, 0.91], [0.3, 0.99], [0.82, 0.99], [0.66, 0.47], [-0.66, 0.47]];

const DOORS = [{ from: 4.34, to: 5.64, leaves: [[4.43, 4.95], [5.09, 5.55]] }, { from: -1.1, to: 0.5, leaves: [[-1.0, -0.36], [-0.24, 0.4]] }];
// What one sees through: [rear end, front end, lower edge, upper edge].
const PANES = {
  left: [[4.03, 4.22, 1.45, 2.42], [2.8, 3.92, 1.45, 2.17], [1.36, 2.68, 1.45, 2.44], [0.58, 1.26, 1.45, 2.44], [-2.02, -1.18, 1.45, 2.44], [-3.42, -2.14, 1.45, 2.46], [-4.64, -3.54, 1.45, 2.46], [-5.66, -4.76, 1.45, 2.46]],
  right: [[4.14, 4.74, 1.66, 2.42], [2.9, 3.98, 1.45, 2.44], [1.42, 2.78, 1.45, 2.46], [0.69, 1.26, 1.45, 2.08], [-0.92, 0.48, 1.45, 2.44], [-1.83, -1.02, 1.45, 2.45], [-3.37, -1.98, 1.45, 2.46], [-4.62, -3.54, 1.45, 2.46], [-5.66, -4.74, 1.45, 2.46]],
};

// "BAS PERANTARA" in two small lines, ending where the large "LRT" begins. a: the middle of all of it, b: the lower line, high: the height of "LRT".
function name(skin, where, [a, b], high, small = high * 0.42) {
  const way = where === 'left' || where === 'front' ? -1 : 1, big = { bold: 0.17, narrow: 1.05, gap: 0.08 }, tiny = { bold: 0.17, narrow: 1.05, gap: 0.09 };
  const w = wordWidth('PERANTARA', small, tiny), gap = high * 0.1, all = w + gap + wordWidth('LRT', high, big), join = a + way * (w - all / 2);
  skin.lay(where, word(where, 'LRT', [join + way * gap, b], high, big), INK, { out: [0.006, 0.02, 0.04][skin.lod] });
  if (skin.lod) { if (skin.lod === 1) skin.lay(where, rect(...[join - way * w, join].sort((p, q) => p - q), b, b + small), matt(0xd79ab8), { out: 0.02 }); return; }
  skin.lay(where, word(where, 'PERANTARA', [join, b], small, { ...tiny, end: true }), INK, { out: 0.006 });
  skin.lay(where, word(where, 'BAS', [join, b + high - small], small, { ...tiny, end: true }), INK, { out: 0.006 });
}

function bus(pen, lod) {
  const near = !lod;
  const skin = new Skin({
    ends: [-6, 6],
    side: [[0.27, 1.245], [0.45, 1.265], [1.0, HALF], [LINE, HALF], [2.2, 1.265], [BAND, 1.25], [2.87, 1.215], [2.97, 1.14], [3.035, 0.98]],
    nose: [[0.27, 0.07], [0.45, 0], [1.0, 0], [1.15, 0.02], [2.2, 0.1], [2.87, 0.18], [2.97, 0.25], [3.035, 0.42]],
    tail: [[0.27, 0.12], [0.45, 0.02], [1.0, 0], [2.2, 0.02], [2.87, 0.1], [2.97, 0.18], [3.035, 0.34]],
    front: [[0, 0], [0.45, 0.012], [0.8, 0.045], [1.05, 0.09], [1.18, 0.14], [1.245, 0.2], [HALF, 0.3]],
    rear: [[0, 0], [0.75, 0.016], [1.08, 0.07], [1.21, 0.155], [HALF, 0.3]],
    crown: 0.035,
  }, PINK, lod);

  // The colours on the sides. In front of the front wheel on the right a white stripe with soft edges, at the rear light grey, and blue low down behind the last wheel.
  if (lod < 2) skin.cut('right', rect(3.96, 4.28, 0.2, LINE), GREY);
  if (lod < 2) for (const x of [3.83, 4.28]) skin.cut('right', rect(x, x + 0.13, 0.2, LINE), PALE);
  skin.cut('right', [[-6.5, 0.2], [-0.76, 0.2], [-1.34, LINE], [-6.5, LINE]], GREY);
  skin.cut('left', rect(-6.5, -1.1, 0.2, LINE), GREY);
  skin.cut('sides', rect(-6.5, -3.9, 0.2, 0.66), BLUE);
  if (lod < 2) skin.cut('sides', rect(-6.5, -1.2, 0.92, 0.99), BUMPER);
  if (lod < 2) skin.cut('sides', rect(-5.8, -2.2, 1.06, 1.21), BUMPER);
  else skin.cut('sides', rect(-6.5, -1.2, 0.92, 1.06), BUMPER);

  // The window band. On the right the window of the driver stands alone in a pink frame.
  skin.cut('left', rect(-5.82, 5.66, LINE, BAND), BLACK);
  skin.cut('right', rect(-5.82, lod < 2 ? 4.8 : 5.68, LINE, BAND), BLACK);
  if (lod < 2) skin.cut('right', rect(4.9, 5.68, LINE, 2.42, 0.06, 2), BLACK);
  skin.cut('front', lod < 2 ? MASK : rect(-1.18, 1.18, 1.09, 2.9), BLACK);
  skin.cut('rear', lod < 2 ? whole([[0, 2.72], [1.02, 2.72], [1.12, 2.6], [1.12, 1.78], [1.02, 1.68], [0, 1.68]]) : rect(-1.12, 1.12, 1.68, 2.72), BLACK);
  for (const s of [-1, 1]) skin.cut('front', (lod < 2 ? CORNER : [[0.52, 0.27], [0.7, 0.62], [1.3, 0.93], [1.3, 0.27]]).map(([z, y]) => [s * z, y]), BUMPER);
  if (near) {
    skin.cut('front', whole([[0, 2.38], [1.1, 2.38], [1.13, 2.28], [1.13, 1.29], [1.05, 1.18], [0, 1.16]]), CLEAR);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b, low, high]) => rect(a, b, low, high, 0.05, 2)), SMOKE);
    skin.cut('right', rect(4.97, 5.6, 1.43, 2.0, 0.04, 2), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.32, high: 2.22, glass: [0.45, 2.14], pane: near ? DOOR : null, frame: dark(0x14171a) });
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.1, wide: 0.1, low: 0.2, steps: [12, 8, 6][lod] }), near ? null : GAP);

  // The thin white leaning stripes beside the name.
  if (lod < 2) {
    const thick = lod ? 0.05 : 0.036;
    for (const where of ['left', 'right']) {
      line(skin, where, [[3.03, LINE - 0.02], [3.3, 1.02]], thick, INK);
      line(skin, where, [[0.38, LINE - 0.02], [0.98, 0.29]], thick, INK);
    }
  }

  // The names.
  if (lod < 2) name(skin, 'front', [0, 0.63], 0.19, 0.085);
  name(skin, 'left', [1.68, 0.82], 0.34, 0.135);
  name(skin, 'right', [1.58, 0.84], 0.34, 0.135);

  // The display of the route.
  const out = near ? 0.008 : 0.02;
  route(skin, 'front', '640', 'BANDAR SG LONG', [0, 2.49], { high: 0.19, dot: 0.0185, inks: [RED_LED, AMBER] });
  route(skin, 'rear', '640', '', [0, 2.38], { high: 0.2, dot: 0.026, inks: [RED_LED, AMBER] });

  // The lamps in front: two round ones and the orange one, a bright strip below them.
  for (const s of [-1, 1]) {
    if (lod < 2) {
      lamp(skin, 'front', s * 0.86, 0.685, 0.052, HEAD, { ring: near ? SILVER : null, n: near ? 12 : 6, out });
      lamp(skin, 'front', s * 1.01, 0.735, 0.045, HEAD, { ring: near ? SILVER : null, n: near ? 10 : 6, out });
    } else skin.lay('front', round(s * 0.94, 0.71, 0.13, 6, 0.06), HEAD, { uv: 'box', out: 0.04 });
    if (lod < 2) lamp(skin, 'front', s * 1.13, 0.775, 0.034, s > 0 ? RIGHT : LEFT, { ring: null, n: near ? 10 : 6, out });
    if (near) line(skin, 'front', [[s * 0.7, 0.57], [s * 1.04, 0.665], [s * 1.19, 0.8]], 0.016, METAL, { out: 0.01 });
    // At the rear: round lamps on a dark strip, the boards with red and yellow stripes.
    skin.lay('rear', s > 0 ? rect(1.02, 1.17, 0.66, 1.34, 0.05, 2) : rect(-1.17, -1.02, 0.66, 1.34, 0.05, 2), dark(0x1b1d20));
    for (const [y, mat] of [[1.24, TAIL], [1.08, STOP], [0.92, s > 0 ? RIGHT : LEFT], [0.76, METAL]]) if (lod < 2 || mat === TAIL) lamp(skin, 'rear', s * 1.095, y, 0.056, mat, { ring: null, n: near ? 10 : 6, out });
    if (lod < 2) hatched(skin, ...(s > 0 ? [0.42, 0.98] : [-0.98, -0.42]), 0.42, 0.55);
  }
  if (lod < 2) skin.lay('rear', rect(-0.09, 0.09, 2.76, 2.84), STOP, { out: 0.03 });
  plate(skin, 'front', 'WPV 6605', [0, 0.38], { high: 0.13, wide: 0.5 });
  plate(skin, 'rear', 'WPV 6605', [0, 0.62], { high: 0.13, wide: 0.5 });
  if (lod < 2) {
    for (const where of ['left', 'right']) {
      skin.lay(where, word(where, 'rapidKL', [5.12, 2.715], 0.11, { bold: 0.2, slant: 0.25, narrow: 1.2, middle: true }), INK, { out: near ? 0.006 : 0.02 });
      skin.lay(where, rect(-2.15, -1.3, 0.34, 0.64), BLUE, { out: near ? 0.006 : 0.02 }); // the notice in front of the rear wheel
    }
  }

  if (near) {
    // Small white letters along the roof and the name of the maker below the windows.
    for (const where of ['left', 'right']) {
      skin.lay(where, word(where, 'BAS PERANTARA LRT', [3.05, 2.725], 0.085, { bold: 0.18, middle: true }), INK, { out: 0.006 });
      skin.lay(where, word(where, 'VOLVO', [4.12, 1.26], 0.065, { bold: 0.2, narrow: 1.3, middle: true }), matt(0xc9ccce), { out: 0.006 });
      for (let i = 0; i < 4; i++) skin.lay(where, rect(-2.07, -1.4 - (i % 2) * 0.12, 0.57 - i * 0.06, 0.59 - i * 0.06), matt(0xb9c4e0), { out: 0.009 });
      // The grille above the rear wheel.
      for (let x = -5.74; x < -2.28; x += 0.13) skin.lay(where, rect(x, x + 0.07, 1.085, 1.185), matt(0x767b80), { out: 0.005 });
    }
    // In front: the flap, the joints, the holes low in the corners, the badge (a plain disc).
    line(skin, 'front', FLAP, 0.01, GAP);
    for (const s of [-1, 1]) {
      line(skin, 'front', [[s * 0.82, 0.99], [s * 1.12, 1.09], [s * 1.23, 1.1]], 0.01, GAP);
      skin.lay('front', round(s * 0.98, 0.38, 0.062, 10), dark(0x050607), { out: 0.006 });
    }
    line(skin, 'front', [[-0.66, 0.47], [-0.52, 0.45]], 0.01, GAP);
    skin.lay('front', round(0, 1.05, 0.035, 10), SILVER, { out: 0.008 });
    // Flaps along the sides, the lips of the wheel arches, small orange lamps.
    for (const x of [FRONT, REAR]) line(skin, 'sides', arch(x, R, { up: 0.112, wide: 0.112, low: 0.3, steps: 12 }).slice(0, 13), 0.026, RUBBER);
    for (const x of [-3.9, -5.0]) line(skin, 'sides', [[x, 0.9], [x, 0.3]], 0.008, GAP);
    line(skin, 'sides', [[2.62, 0.72], [0.82, 0.72]], 0.008, DEEP);
    line(skin, 'right', [[4.8, 1.2], [4.45, 1.2], [4.45, 0.3]], 0.008, GAP);
    line(skin, 'right', [[5.62, 0.9], [4.45, 0.9]], 0.01, DEEP);
    skin.lay('right', round(5.25, 1.14, 0.045, 10), GAP);
    for (const x of [4.14, 1.7, -0.9, -4.3]) skin.lay('sides', rect(x - 0.045, x + 0.045, 0.56, 0.61), matt(0xe08a18), { out: 0.012 });
    // The black flaps above the doors, and the thin frame of the sliding window.
    for (const [x0, x1, y0] of [[4.36, 5.64, 2.24], [-0.92, 0.52, 2.3]]) line(skin, 'left', [[x0, y0], [x1, y0], [x1, BAND - 0.02], [x0, BAND - 0.02], [x0, y0]], 0.012, matt(0x24272b));
    line(skin, 'left', [[2.8, 2.2], [3.92, 2.2]], 0.02, matt(0x2c3034));
    // The rear: the flap of the engine with its slots.
    line(skin, 'rear', [[-0.95, 0.74], [-0.95, 1.55], [0.95, 1.55], [0.95, 0.74], [-0.95, 0.74]], 0.012, GAP);
    for (let i = 0; i < 6; i++) skin.lay('rear', rect(-0.55, 0.55, 0.9 + i * 0.075, 0.94 + i * 0.075), GAP);
    // Small lamps at the upper corners.
    for (const s of [-1, 1]) skin.lay('front', round(s * 1.02, 2.955, 0.028, 8), METAL, { out: 0.012 });
  }
  skin.draw(pen, { lining: near ? inside(0xd8e0e1) : null });

  roofUnit(pen, lod);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.3, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.275, wide: 1.245, up: 0.1, low: 0.27, cap: busCap(0x9a9ea2) });
  if (lod < 2) {
    // Both mirrors hang from arms at the front corners, the one on the door side further out.
    mirror(pen, [[5.66, 2.32, -1.22], [5.9, 2.31, -1.29], [5.95, 2.14, -1.28]], [0.22, 0.12, 0.065], RUBBER, near);
    mirror(pen, [[5.68, 2.24, 1.22], [5.82, 2.22, 1.39], [5.8, 2.06, 1.4]], [0.19, 0.11, 0.055], RUBBER, near);
  }
  if (!near) return;
  pen.tube(RUBBER, [5.66, 1.82, -1.24], [5.93, 1.82, -1.28], 0.016, 0.016, 5);
  wiper(pen, skin, [0.8, 1.14], [0.56, 1.72], [0.66, 1.26], [0.48, 2.08]);
  wiper(pen, skin, [-0.12, 1.14], [-0.42, 1.74], [-0.3, 1.26], [-0.5, 2.12]);
  doorBars(pen, DOORS, -1.17);
  // Inside: low in front, two steps higher behind the second door.
  const seats = [[2.1, 1, 0], [1.3, 1, 0], [2.3, -1, 0], [1.3, -1, 0], [-5.2, 1, 0.42], [-5.2, -1, 0.42]];
  for (const x of [-1.9, -2.9, -3.9]) for (const s of [-1, 1]) seats.push([x, s, 0.42]);
  room(pen, { from: -5.7, to: 5.2, half: HALF, floor: 0.36, ceiling: 2.58, seats, steps: [[-5.7, -1.15, 0.78]], poles: [[4.12, -0.5], [2.75, -0.55], [0.6, -0.6], [0.6, 0.45], [-1.15, -0.5], [-1.15, 0.5], [-3.0, 0.34]], straps: 9, rail: 0xd8b52a, seatColor: 0x2b5a9e });
  cockpit(pen, { x: 4.7, z: 0.62, floor: 0.5, front: 5.68, half: 1.2 });
}

// The long cover of the cooling on the front half of the roof, painted like the bus, with two slots in front.
function roofUnit(pen, lod) {
  const y = 3.03, top = 0.15;
  if (lod === 2) { pen.box(PINK, 1.6, 5.1, y - 0.03, y + top, -0.94, 0.94, 'xXYzZ'); return; }
  const ends = [[1.5, 0.04], [1.72, 1], [4.75, 1], [5.02, 0.75], [5.2, 0.1]], across = [[-1.01, -0.04], [-0.94, 0.14], [-0.8, top], [0.8, top], [0.94, 0.14], [1.01, -0.04]];
  pen.skin(PINK, ends.map(([x, k]) => across.map(([z, h]) => [x, y + h * k, z])), { caps: false, closed: false });
  if (lod) return;
  for (const s of [-1, 1]) {
    pen.look(GAP, [[5.035, 3.142, s * 0.25], [5.035, 3.142, s * 0.68], [5.145, 3.08, s * 0.68], [5.145, 3.08, s * 0.25]].map(([a, b, c]) => [a + 0.012, b + 0.008, c]), [0.6, 0.8, 0]);
    pen.box(DEEP, 1.9, 4.55, y + top, y + top + 0.012, s * 0.66 - 0.04, s * 0.66 + 0.04, 'xXYzZ');
  }
  pen.look(matt(0x8a2a58), [[2.2, y + top + 0.004, -0.45], [3.7, y + top + 0.004, -0.45], [3.7, y + top + 0.004, 0.45], [2.2, y + top + 0.004, 0.45]], [0, 1, 0]);
}

const like = { length: 12, width: 2.55, height: 3.2, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR, colors: [[0xffffff, 1]], leans: false, eye: { x: 4.7, y: 1.9, z: 0.62 } };

export const lrtfeeder = { id: 'lrtfeeder', name: 'LRT feeder bus of Rapid KL, Volvo B7RLE', ...like, make: bus };
