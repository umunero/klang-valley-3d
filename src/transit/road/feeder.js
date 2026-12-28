// The MRT feeder bus of Rapid KL (routes T...): Volvo B7RLE with a body by Gemilang, 12 m, one deck, two doors on the left. Measured on photos: the whole left side with the front corner,
// the front with the right side (two buses), straight fronts of others, the rear with the left side, the left side close up, and one seen from above (roof). Wheelbase (6.13 m) and
// overhangs are worked out from the photos with a wheel radius of 0.48 m, no source gives them.
// The colours inside are from a photo too. Guessed, because no photo shows it: the underside, the lamps on the rear corners (which one is the indicator). The logo of the MRT is left out: only the letters.

import { K } from '../../life/carshapes.js';
import {
  HEAD, LEFT, METAL, RAPID, RIGHT, RUBBER, SILVER, STOP, TAIL, arch, beside, cockpit, dark, doorBars, doors, hatched, inside, lamp, line, matt, mirror, paint, plate, rapidKL, room, route, tinted, wheelchair, wheels, wiper,
} from './fittings.js';
import { word, wordWidth } from './letters.js';
import { Skin, both, rect, round, whole } from './skin.js';

const FRONT = 3.45, REAR = -2.68, R = 0.48, HALF = 1.26, L = 6.05; // the axles, the wheels, half the width, half the length
const LINE = 1.43, EDGE = 2.76, ROOF = 3.15; // the lower edge of the windows, the lower edge of the blue band, where the green of the roof begins
const BLACK = dark(), GAP = matt(0x1a1c1f), CLEAR = tinted(0x1a2226, 0.12), DOOR = tinted(0x141b1f, 0.26), SMOKE = tinted(0x10161a, 0.64);
// The lamps at the rear have pale glass, they shine in their colour only when they are on.
const pale = (mat) => ({ ...mat, hex: 0xc4cacd });
const { red: RED, blue: BLUE, white: WHITE } = RAPID, GREEN = paint(0x077a57), GREY = paint(0x8a9197), INK = matt(0xeef0f0), AMBER = matt(0xd0801c), NAVY = paint(0x14306e);

const DOORS = [{ from: 4.19, to: 5.37, leaves: [[4.3, 5.26]] }, { from: -0.65, to: 0.9, leaves: [[-0.55, 0.07], [0.19, 0.8]] }];
// What one sees through: [rear end, front end, lower edge, upper edge]. Behind the second door the floor is higher, there the lower part is black.
const PANES = {
  left: [[5.48, 5.76, 1.5, 2.55], [2.71, 4.07, 1.52, 2.62], [1.0, 2.6, 1.52, 2.62], [-1.68, -0.74, 1.86, 2.62], [-3.36, -1.76, 1.86, 2.62], [-4.6, -3.46, 1.86, 2.62], [-5.73, -4.72, 1.86, 2.62]],
  right: [[5.62, 5.86, 1.36, 2.42], [4.42, 5.5, 1.3, 2.36], [2.9, 4.28, 1.52, 2.62], [1.17, 2.8, 1.52, 2.62], [-0.47, 1.07, 1.52, 2.62], [-1.56, -0.58, 1.86, 2.62], [-3.44, -1.66, 1.86, 2.62], [-4.4, -3.55, 1.86, 2.62], [-5.73, -4.5, 1.86, 2.62]],
};

// Small print as short bars: letters this small would cost more than one can read of them. from: where one begins to read, to: where it ends. Each word begins with a little square.
function print(skin, where, from, to, y, high, mat) {
  const long = to - from;
  for (const [a, b] of [[0, 0.24], [0.29, 0.56], [0.61, 0.76], [0.81, 1]]) {
    const x = from + long * a, end = from + long * b, box = Math.sign(long) * high;
    skin.lay(where, rect(Math.min(x, x + box), Math.max(x, x + box), y, y + high), mat);
    skin.lay(where, rect(Math.min(x + box * 1.4, end), Math.max(x + box * 1.4, end), y + high * 0.25, y + high * 0.75), mat);
  }
}

// A word that fills a given length on a side. from: where one begins to read, to: where it ends.
function across(skin, where, text, from, to, y, high, mat, how = {}) {
  // Only the letters get narrower, not the gaps between them: two widths tell how much of a word is letters. The lean of the last letter is part of the length.
  const none = wordWidth(text, high, { ...how, narrow: 0 }), letters = wordWidth(text, high, { ...how, narrow: 1 }) - none, narrow = (Math.abs(to - from) - high * (how.slant ?? 0) - none) / letters;
  skin.lay(where, word(where, text, [from, y], high, { ...how, narrow }), mat);
}

function bus(pen, lod) {
  const near = !lod;
  const skin = new Skin({
    ends: [-L, L],
    side: [[0.32, 1.235], [0.48, 1.255], [1.0, HALF], [LINE, HALF], [2.2, 1.252], [EDGE, 1.238], [ROOF, 1.196], [3.22, 1.12], [3.26, 0.98]],
    nose: [[0.32, 0.09], [0.48, 0.02], [0.85, 0], [1.34, 0.05], [2.0, 0.085], [2.65, 0.17], [ROOF, 0.27], [3.22, 0.37], [3.26, 0.57]],
    tail: [[0.32, 0.12], [0.75, 0.01], [1.8, 0], [2.7, 0.05], [ROOF, 0.11], [3.26, 0.34]],
    front: [[0, 0], [0.45, 0.022], [0.8, 0.075], [1.05, 0.125], [1.18, 0.195], [HALF, 0.42]],
    rear: [[0, 0], [0.75, 0.016], [1.08, 0.07], [1.2, 0.16], [HALF, 0.3]],
    crown: 0.035,
  }, WHITE, lod);

  // ---------- the colours ----------
  // The blue band over the windows, the green roof. Low down white-grey. The front corners are blue, behind each a white slanting stripe and a red field.
  skin.band(EDGE, ROOF, BLUE);
  skin.band(ROOF, 9, GREEN);
  skin.cut('left', [[4.0, LINE], [6.4, LINE], [6.4, 0.2], [4.19, 0.2], [4.19, 1.22]], BLUE);
  skin.cut('left', [[3.86, LINE], [4.0, LINE], [4.19, 1.22], [4.19, 1.05]], WHITE);
  skin.cut('left', [[2.19, LINE], [3.86, LINE], [4.19, 1.05], [4.19, 0.2], [3.3, 0.2], [2.9, 0.75]], RED);
  skin.cut('right', [[4.02, LINE], [6.4, LINE], [6.4, 0.2], [5.57, 0.2]], BLUE);
  skin.cut('right', [[3.89, LINE], [4.02, LINE], [5.57, 0.2], [5.44, 0.2]], WHITE);
  skin.cut('right', [[2.27, LINE], [3.89, LINE], [5.44, 0.2], [3.35, 0.2], [2.92, 0.77]], RED);
  skin.cut('front', rect(-1.3, 1.3, 0.25, 1.34), BLUE);
  skin.cut('front', whole([[0, 1.34], [1.23, 1.34], [1.12, 1.16], [0.96, 0.82], [0.74, 0.56], [0.52, 0.38], [0.45, 0.26], [0, 0.26]]), WHITE);
  // The rounded corners beside the rear window: blue above, white below, the red hanging down.
  skin.cut('sides', rect(-6.4, -5.8, 2.11, EDGE), BLUE);
  skin.cut('sides', [[-6.4, 1.95], [-5.8, 1.95], [-5.8, 1.82], [-6.4, 1.45]], RED);
  skin.cut('rear', rect(-1.3, 1.3, 2.11, 3.0), BLUE);
  skin.cut('rear', rect(-1.3, 1.3, 3.0, 3.4), GREEN);
  skin.cut('rear', rect(-1.14, 1.14, 1.4, 1.95), WHITE);
  skin.cut('rear', [[-1.3, 1.95], [1.3, 1.95], [1.3, 1.5], [1.05, 1.85], [-1.05, 1.85], [-1.3, 1.5]], RED);
  // The lower edge rises behind the rear wheel.
  skin.cut('sides', [[-3.5, 0.2], [-6.4, 0.2], [-6.4, 0.5], [-6.0, 0.5]], GAP);
  // The rear half of the roof is white.
  skin.cut('top', rect(-5.55, -1.0, -0.94, 0.94), WHITE);

  // ---------- windows ----------
  skin.cut('left', rect(-5.8, 5.82, LINE, EDGE), BLACK);
  skin.cut('right', rect(-5.8, 4.34, LINE, EDGE), BLACK);
  skin.cut('right', rect(4.3, 5.92, 1.25, EDGE), BLACK); // the window of the driver is lower
  // The green runs down the corners beside the windscreen.
  skin.cut('sides', [[5.6, ROOF], [6.4, ROOF], [6.4, 1.95], [5.98, 1.95], [5.9, 2.6]], GREEN);
  skin.cut('front', [rect(-1.3, 1.3, 3.05, 3.4), ...both([[1.07, 3.1], [1.3, 3.1], [1.3, 1.95], [1.17, 2.55]])], GREEN);
  skin.cut('front', whole([[0, 3.05], [1.07, 3.05], [1.15, 2.98], [1.18, 2.82], [1.19, 1.5], [1.16, 1.34], [0, 1.34]]), BLACK);
  skin.cut('rear', rect(-1.02, 1.02, 2.37, 2.95, 0.09, 1), BLACK);
  if (near) {
    skin.cut('front', both([[0.035, 1.41], [1.11, 1.41], [1.12, 2.5], [1.07, 2.55], [0.035, 2.55]]), CLEAR);
    skin.cut('rear', rect(-0.68, 0.68, 2.45, 2.88), SMOKE);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b, low, high]) => rect(a, b, low, high)), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.33, high: 2.72, glass: [0.55, 2.62], pane: near ? DOOR : null });
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.12, wide: 0.11, low: 0.2, steps: [8, 4, 4][lod] }), near ? null : GAP);

  // ---------- the front ----------
  if (lod < 2) route(skin, 'front', 'T801', 'KWASA', [0.14, 2.71], { high: near ? 0.2 : 0.19, dot: 0.0165, gap: 6, inks: [0xff2d1c, 0xffa126] });
  for (const s of [-1, 1]) {
    skin.lay('front', [[1.19, 1.34], [1.06, 1.34], [0.83, 0.86], [0.61, 0.57], [0.94, 0.85]].map(([a, b]) => [s * a, b]), RED);
    if (lod < 2) for (const [a, b, r, mat] of [[1.175, 1.08, 0.042, s > 0 ? RIGHT : LEFT], [1.095, 0.965, 0.05, HEAD], [0.995, 0.845, 0.052, HEAD]]) lamp(skin, 'front', s * a, b, r, mat, { ring: null, n: near ? 8 : 5, out: near ? 0.008 : 0.02 });
    else lamp(skin, 'front', s * 1.09, 0.96, 0.09, HEAD, { ring: null, n: 6 });
    if (near) for (const [a, b] of [[1.14, 0.74], [1.02, 0.62]]) skin.lay('front', round(s * a, b, 0.016, 6), INK, { out: 0.008 });
  }
  plate(skin, 'front', 'VH 4925', [0, 0.6], { high: 0.15, wide: 0.6 });

  // ---------- the rear ----------
  for (const s of [-1, 1]) {
    const n = near ? 8 : 5, out = near ? 0.008 : 0.02;
    for (const [y, mat] of [[1.53, pale(s > 0 ? RIGHT : LEFT)], [1.31, pale(TAIL)], [1.09, METAL]]) if (lod < 2 || y === 1.31) lamp(skin, 'rear', s * 1.11, y, lod < 2 ? 0.08 : 0.1, mat, { ring: near ? SILVER : null, n, out });
    for (const [y, mat] of [[2.75, pale(STOP)], [2.58, pale(TAIL)]]) if (near || mat.kind === STOP.kind) lamp(skin, 'rear', s * 0.89, y, 0.065, mat, { ring: null, n, out: out + 0.004 });
    if (near) hatched(skin, ...(s > 0 ? [0.45, 1.11] : [-1.11, -0.45]), 0.44, 0.62, 3);
  }
  if (near) route(skin, 'rear', 'T801', '', [0, 2.65], { high: 0.17, dot: 0.02, inks: [0xff2d1c, 0xffa126] });
  plate(skin, 'rear', 'VH 4925', [0, 0.6], { high: 0.14, wide: 0.6 });

  // ---------- the sides ----------
  skin.lay('sides', rect(-6.05, 5.6, 2.855, 2.905), RED);
  if (near) {
    // The grey drawing of an MRT train low down, its nose ahead, interrupted by the rear wheel and the door.
    for (const [where, list] of [['left', [[0.95, 2.62], [-2.04, -0.68], [-4.45, -3.32]]], ['right', [[-2.04, 2.62], [-4.5, -3.32]]]]) {
      for (const [a, b] of list) {
        const nose = b > 2, top = nose ? b - 0.22 : b;
        skin.lay(where, [[a, 0.75], [b, 0.75], [top, 1.04], [a, 1.04]], GREY);
        if (near) for (let x = a + 0.08; x < top - 0.22; x += 0.36) skin.lay(where, rect(x, x + (Math.round(x * 7) % 2 ? 0.17 : 0.11), 0.83, 0.98), WHITE, { out: 0.006 });
      }
    }
  }
  if (lod < 2) {
    // The large words. On the left one reads from the front to the rear, on the right the other way.
    for (const [where, from, way] of [['left', -0.77, -1], ['right', -1.61, 1]]) {
      across(skin, where, 'JOM NAIK', from, from + way * 2.28, 1.12, 0.29, NAVY, { bold: 0.32, slant: 0.22, gap: 0.08 });
      across(skin, where, 'MRT', from + way * 2.31, from + way * 3.72, 1.085, 0.35, paint(0xc3181d), { bold: 0.31, slant: 0.22, gap: 0.07 });
    }
  }
  // Further away the name of the bus is a white dash.
  for (const [where, from, to] of [['left', 4.7, 2.8], ['right', 2.62, 4.52]]) {
    if (near) across(skin, where, 'BAS PERANTARA', from, to, 2.975, 0.16, INK, { bold: 0.27, gap: 0.11 });
    else if (lod === 1) skin.lay(where, rect(Math.min(from, to), Math.max(from, to), 3.0, 3.1), INK);
  }
  if (near) {
    across(skin, 'left', 'FEEDER BUS', 2.71, 1.99, 2.98, 0.095, INK, { bold: 0.13 });
    across(skin, 'right', 'FEEDER BUS', 1.83, 2.55, 2.98, 0.095, INK, { bold: 0.13 });
    across(skin, 'left', 'MRT', 5.0, 4.79, 3.01, 0.08, INK, { bold: 0.22 });
    across(skin, 'right', 'MRT', 4.58, 4.79, 3.01, 0.08, INK, { bold: 0.22 });
    print(skin, 'left', -2.1, -5.2, 2.98, 0.075, INK);
    print(skin, 'right', -5.35, -1.8, 2.98, 0.075, INK);
  }
  if (lod < 2) {
    // The engine breathes through a grille on the left.
    skin.lay('left', rect(-5.56, -4.86, 0.52, 1.4, 0.03, 1), dark(0x26292b));
    if (near) for (let x = -5.51; x < -4.89; x += 0.075) skin.lay('left', rect(x, x + 0.022, 0.55, 1.37), SILVER, { out: 0.006 });
  }
  if (near) {
    // The warning of the blind spot: a triangle and lines of small text.
    for (const [where, x] of [['left', 5.6], ['right', 4.78]]) {
      skin.lay(where, [[[x - 0.1, 1.17], [x + 0.1, 1.17], [x, 1.34]]], RED, { out: 0.006 });
      skin.lay(where, [[[x - 0.05, 1.2], [x + 0.05, 1.2], [x, 1.285]]], INK, { out: 0.009 });
      for (let i = 0; i < 4; i++) skin.lay(where, rect(x - 0.12 + (i % 2) * 0.02, x + 0.12 - (i % 3) * 0.02, 1.08 - i * 0.085, 1.12 - i * 0.085), INK);
    }
    for (const [where, x] of [['left', 1.72], ['right', 2.3]]) for (let i = 0; i < 5; i++) skin.lay(where, rect(x - 0.3 + (i % 2) * 0.04, x + 0.3 - (i % 3) * 0.03, 0.66 - i * 0.045, 0.678 - i * 0.045), GAP);
    for (const x of [4.11, 2.3, -0.85, -4.2]) skin.lay('left', rect(x - 0.035, x + 0.035, 0.52, 0.58), AMBER, { out: 0.01 });
    for (const x of [4.2, 2.55, -0.9, -4.3]) skin.lay('right', rect(x - 0.035, x + 0.035, 0.52, 0.58), AMBER, { out: 0.01 });
    wheelchair(skin, 'left', [1.12, 1.66], 0.17);
    // Flaps and joints.
    line(skin, 'sides', [[-3.3, 1.08], [-3.3, 0.33]], 0.01, GAP);
    line(skin, 'sides', [[-4.66, 1.08], [-4.66, 0.4]], 0.01, GAP);
    line(skin, 'sides', [[-4.66, 1.08], [-3.3, 1.08]], 0.008, GAP);
    line(skin, 'left', [[1.0, 0.72], [2.75, 0.72]], 0.008, GAP);
    line(skin, 'right', [[-0.2, 0.72], [2.75, 0.72]], 0.008, GAP);
    // The front: the maker's name, the sign of the train in letters, the joints of the bumper.
    skin.lay('front', word('front', 'VOLVO', [0, 1.215], 0.055, { bold: 0.2, narrow: 1.4, gap: 0.2, middle: true }), matt(0x33373a), { out: 0.008 });
    skin.lay('front', word('front', 'MRT', [0, 0.965], 0.11, { bold: 0.26, slant: 0.22, narrow: 1.2, middle: true }), paint(0xc3181d), { out: 0.008 });
    rapidKL(skin, 'front', [0, 0.835], 0.07);
    line(skin, 'front', [[-1.17, 1.19], [-0.6, 1.19], [0.6, 1.19], [1.17, 1.19]], 0.008, GAP);
    line(skin, 'front', [[-0.9, 0.78], [-0.6, 0.75], [0.6, 0.75], [0.9, 0.78]], 0.009, GAP);
    skin.lay('front', rect(-0.72, 0.72, 3.175, 3.205, 0.015, 1), dark(0x0d2a22), { out: 0.008 });
    for (const s of [-1, 1]) skin.lay('front', round(s * 0.98, 3.16, 0.04, 6, 0.018), INK, { out: 0.01 });
    wheelchair(skin, 'front', [-0.99, 2.88], 0.24);
    // The rear: the flap of the engine with what stands on it, the telephone numbers above.
    line(skin, 'rear', [[-1.01, 0.86], [-1.01, 1.82], [1.01, 1.82], [1.01, 0.86], [-1.01, 0.86]], 0.012, GAP);
    skin.lay('rear', word('rear', 'MRT', [0.07, 1.21], 0.25, { bold: 0.26, slant: 0.22, narrow: 1.15, middle: true }), paint(0xc3181d));
    skin.lay('rear', word('rear', 'operated by', [0.07, 1.085], 0.072, { bold: 0.15, slant: 0.2, middle: true }), GAP);
    rapidKL(skin, 'rear', [0.07, 0.925], 0.13);
    skin.lay('rear', word('rear', 'VOLVO', [-0.79, 1.08], 0.065, { bold: 0.18, narrow: 1.3, middle: true }), matt(0x4a5054));
    skin.lay('rear', word('rear', 'B7R', [0.73, 1.1], 0.07, { bold: 0.2, slant: 0.25, middle: true }), matt(0x4a5054));
    print(skin, 'rear', -1.04, 0.97, 2.185, 0.065, INK);
    skin.lay('rear', rect(-1.02, -0.55, 1.985, 2.085), INK);
    for (const y of [2.008, 2.048]) skin.lay('rear', rect(-0.97, -0.6, y, y + 0.022), GAP, { out: 0.006 });
    lamp(skin, 'rear', -1.13, 0.68, 0.045, matt(0xa81a14), { ring: null, n: 6 });
    skin.lay('rear', rect(-1.05, 1.05, 0.815, 0.83), GAP);
  }
  if (near) {
    // Seen from above: the words and the lines on the white roof.
    skin.lay('top', word('top', 'MRT', [-4.3, 0], 0.55, { bold: 0.24, slant: 0.25, narrow: 1.3, middle: true }), paint(0xc3181d));
    skin.lay('top', word('top', 'JOM NAIK', [-5.0, 0], 0.3, { bold: 0.24, slant: 0.25, middle: true }), NAVY);
    for (const s of [-1, 1]) {
      skin.lay('top', rect(-5.55, -1.0, s * 0.78 - 0.035, s * 0.78 + 0.035), RED);
      skin.lay('top', rect(-5.55, -1.0, s * 0.89 - 0.02, s * 0.89 + 0.02), BLUE);
    }
  }
  skin.draw(pen, { lining: near ? inside(0xeee4c8) : null });

  roof(pen, lod);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.36, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.28, wide: 1.22, up: 0.12, low: 0.33, sides: 18 });
  if (lod < 2) {
    // Both mirrors hang from arms high at the corners.
    mirror(pen, [[5.82, 2.72, 1.14], [6.2, 2.7, 1.33], [6.24, 2.55, 1.38]], [0.23, 0.11, 0.05], RUBBER, near);
    mirror(pen, [[5.82, 2.72, -1.14], [6.2, 2.7, -1.31], [6.24, 2.55, -1.36]], [0.23, 0.11, 0.05], RUBBER, near);
  }
  if (!near) return;
  wiper(pen, skin, [0.68, 1.28], [0.14, 1.88], [0.1, 1.5], [0.06, 2.22]);
  wiper(pen, skin, [-0.56, 1.28], [-0.08, 1.9], [-0.06, 1.52], [-0.12, 2.24]);
  // The camera above the rear window.
  pen.box(GREEN, -6.04, -5.9, 2.96, 3.07, -0.11, 0.11, 'xYyzZ');
  doorBars(pen, DOORS, -1.16);
  // Inside: low in front, higher behind the second door.
  const seats = [[2.4, 1, 0], [2.4, -1, 0], [-5.1, 1, 0.42], [-5.1, -1, 0.42]];
  for (const x of [-1.8, -3.5]) for (const s of [-1, 1]) seats.push([x, s, 0.42]);
  room(pen, { from: -5.85, to: 5.45, half: HALF, floor: 0.38, ceiling: 2.74, seats, steps: [[-5.85, -0.75, 0.8]], poles: [[4.05, -0.5], [2.85, -0.5], [1.05, -0.6], [1.05, 0.45], [-0.8, -0.5], [-0.8, 0.5], [-3.2, 0.34]], straps: 7, rail: 0xc2c7ca, tone: 0xd9cfb2, ground: 0x4a4f55, seatColor: 0x2c4f86 });
  cockpit(pen, { x: 4.85, z: 0.62, floor: 0.52, front: 5.82, half: 1.18, tone: 0xb8ae92, signs: true, ground: 0x4a4f55 });
}

// On the roof: a long green cover along each edge, between them in front the white cooling with three fans and slots.
function roof(pen, lod) {
  const white = paint(0xdfe2e3), y = 3.22;
  if (lod === 2) {
    pen.box(GREEN, 4.5, 5.35, y, 3.33, -0.85, 0.85, 'xXYzZ');
    pen.box(white, -0.5, 3.9, y, 3.46, -0.8, 0.8, 'xXYzZ');
    for (const s of [-1, 1]) pen.box(GREEN, -2.2, 4.2, y, 3.37, s * 1.02 - 0.09, s * 1.02 + 0.09, 'xXYzZ');
    return;
  }
  // The cap of the roof above the display.
  pen.skin(GREEN, [[4.25, 0.02], [4.6, 0.15], [5.35, 0.15], [5.66, 0.02]].map(([x, h]) => [[-0.98, 0], [-0.8, 1], [0, 1.15], [0.8, 1], [0.98, 0]].map(([z, k]) => [x, y + h * k, z])), { caps: false, closed: false });
  for (const s of [-1, 1]) {
    const ends = [[-2.3, 0.02], [-2.1, 0.17], [4.05, 0.17], [4.4, 0.01]], across = [[0.9, 0], [0.94, 1], [1.08, 0.9], [1.17, -0.3]];
    pen.skin(GREEN, ends.map(([x, h]) => across.map(([z, k]) => [x, y + h * k, s * z])), { caps: false, closed: false });
  }
  // The cooling: [x, how high], across it [z, share of the height].
  const unit = (list, wide) => {
    const rows = list.map(([x, h]) => [-1, -0.86, -0.45, 0.45, 0.86, 1].map((k) => [x, y + h * (Math.abs(k) === 1 ? 0 : Math.abs(k) > 0.8 ? 0.75 : 1), k * wide]));
    pen.skin(white, rows, { caps: false, closed: false });
  };
  unit([[0.35, 0.02], [0.55, 0.22], [2.2, 0.22], [2.3, 0.26], [3.6, 0.26], [3.85, 0.17], [4.02, 0.02]], 0.84);
  unit([[-0.75, 0.02], [-0.6, 0.13], [0.45, 0.13]], 0.72);
  if (lod) return;
  for (const [x, z] of [[3.45, 0.2], [3.0, -0.16], [3.45, -0.3]]) {
    pen.look(GAP, round(x, z, 0.17, 10).map(([a, b]) => [a, y + 0.266, b]), [0, 1, 0]);
    pen.look(matt(0x55595c), round(x, z, 0.06, 6).map(([a, b]) => [a, y + 0.269, b]), [0, 1, 0]);
  }
  for (const s of [-1, 1]) for (const x of [2.4, 2.72]) pen.look(GAP, [[x, y + 0.265, s * 0.42], [x + 0.26, y + 0.265, s * 0.42], [x + 0.26, y + 0.222, s * 0.69], [x, y + 0.222, s * 0.69]], [0, 1, 0]);
}

export const feeder = {
  id: 'feeder', name: 'MRT feeder bus of Rapid KL, Volvo B7RLE', length: 2 * L, width: 2 * HALF, height: 3.46, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR,
  colors: [[0xffffff, 1]], leans: false, eye: { x: 4.85, y: 1.95, z: 0.62 },
  make: (pen, lod) => bus(pen, lod),
};
