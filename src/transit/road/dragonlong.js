// The midi bus of line 750, a Golden Dragon with a diesel engine that Rapid KL hires: one deck, two axles, white with a blue skirt and a red edge of the roof.
// Measured on two photos in daylight that show the front and the right side up to the rear corner. Both cameras were worked out together; the width of 2.5 m and the rims of the wheels
// (22.5 inch) are the scale. That gives 8.8 m of length, 4.28 m between the axles and 3.1 m of height. No source names the type.
// Seen through the windows of the photos: the leaf of the front door, two posts of the left side, the rear window, the last row of seats, the rails.
// Guessed, because no photo shows it: the place of the second door, the other windows of the left side, the rear below its window (plain, in the colours that go round the corner), the top of the roof.

import { K } from '../../life/carshapes.js';
import {
  HEAD, LEFT, METAL, RAPID, RED_LED, RIGHT, RUBBER, SILVER, STOP, TAIL, arch, beside, busCap, cockpit, dark, doorBars, doors, hatched, inside, lamp, light, line, matt, mirror, paint, plate, rapidKL, room, route, tinted, wheels,
} from './fittings.js';
import { displayWidth, word } from './letters.js';
import { Skin, rect, round, whole } from './skin.js';

const FRONT = 2.51, REAR = -1.77, R = 0.45, HALF = 1.25, L = 4.4; // the axles, the wheels, half the width, half the length
const LINE = 1.293, GLASS = 2.69, EDGE = 2.728, SKIRT = 0.603, SCREEN = 1.172; // the lower and the upper edge of the windows, the red edge of the roof, the blue skirt, the lower edge of the windscreen
const { red: RED, white: WHITE } = RAPID, BLUE = paint(0x2640a6), JOINT = matt(0x14256e), INK = matt(0xeef0f1), PRINT = matt(0x30345f);
const BLACK = dark(), GAP = matt(0x1a1c1f), FRAME = matt(0x2c2e32), CLEAR = tinted(0x1a2226, 0.14), DOOR = tinted(0x141b1f, 0.34), SMOKE = tinted(0x10161a, 0.6);

const CAP = (out) => { const cap = busCap()(out); return (tools) => { cap(tools); if (out) tools.disc(GAP, 0.15, 1.17); }; }; // the hub of the front wheels is black

// The front, its right half: [z, y]. The windscreen goes round the corner; the blue bumper hangs in the middle and has its points at the corners.
const MASK = whole([[0, 2.742], [1.115, 2.742], [1.141, 2.73], [1.163, 2.47], [1.199, 1.945], [1.218, 1.63], [1.239, 1.3], [1.223, 1.198], [1.195, 1.18], [0, SCREEN]]);
const BUMPER = whole([[0, 0.777], [0.3, 0.8], [0.5, 0.833], [0.7, 0.88], [0.85, 0.926], [1.014, 0.985], [1.124, 1.042], [1.16, 1.056], [1.206, 1.031], [1.24, 0.988], [1.242, 0.65], [1.23, 0.45], [1.2, 0.2], [0, 0.2]]);

const DOORS = [{ from: 3.1, to: 3.99, leaves: [[3.24, 3.87]] }, { from: -0.86, to: 0.4, leaves: [[-0.78, -0.27], [-0.19, 0.32]] }];
// What one sees through: [rear end, front end, lower edge]. Behind the rear axle the lower half is black.
const PANES = {
  left: [[-3.82, -2.51, 1.83], [-2.33, -1.33, 1.83], [-1.19, -0.95, 1.36], [0.5, 1.5, 1.36], [1.62, 2.95, 1.36]],
  right: [[-3.82, -2.39, 1.83], [-2.17, -0.79, 1.82], [-0.655, 0.58, 1.365], [0.745, 1.575, 1.36], [1.72, 2.445, 1.36]],
};

// The display in front: number and place run through it in one line, both red. A long text gets slimmer letters: it stays inside the black window.
function sign(skin, text) {
  const dot = Math.min(0.0128, 0.98 / displayWidth(text, 1));
  if (!skin.lod) skin.lay('front', rect(-0.46, 0.55, 2.482, 2.684), light(0x2a0606, 0.3));
  route(skin, 'front', text, '', [0.045, 2.504], { high: 0.16, dot, inks: [RED_LED, RED_LED] });
}

function colours(skin) {
  const { lod } = skin;
  skin.band(EDGE, 9, RED);
  skin.cut('rear', rect(-1.3, 1.3, 0.2, 1.86), BLUE);
  skin.cut('rear', rect(-1.3, 1.3, 1.86, 3.1), RED);
  skin.cut('sides', rect(-4.5, -4, 1.3, 1.86), BLUE);
  skin.cut('sides', rect(-4.5, -4, 1.86, 3.1), RED);
  // The blue rear ends in a slanted edge over the wheel.
  skin.cut('sides', [[-4.5, 0.2], [-1.171, 0.2], [-2.066, 1.305], [-4.5, 1.305]], BLUE);
  skin.cut('sides', rect(-4.5, 4.35, 0.2, SKIRT), BLUE);
  // A white field on the red edge.
  skin.cut('sides', [[-3.29, EDGE], [-1.8, EDGE], [-1.852, 2.786], [-1.95, 2.83], [-2.07, 2.87], [-3.45, 2.87], [-3.4, 2.815], [-3.323, 2.776]], WHITE);
  if (lod < 2) for (const s of [-1, 1]) skin.cut('top', s > 0 ? rect(-3.45, -2.07, 0.8, 1.095) : rect(-3.45, -2.07, -1.095, -0.8), WHITE);

  // The black band of the windows, over it a gutter; the red post in front; the windscreen; the bumper.
  skin.cut('sides', rect(-4, 4.018, LINE, lod < 2 ? GLASS : EDGE), BLACK);
  if (lod < 2) skin.cut('sides', rect(-4.3, 4.018, GLASS, EDGE), GAP);
  skin.cut('sides', rect(4.018, 4.25, LINE, EDGE), RED);
  skin.cut('front', lod < 2 ? MASK : whole([[0, 2.742], [1.137, 2.742], [1.239, LINE], [1.2, SCREEN], [0, SCREEN]]), BLACK);
  skin.cut('front', lod < 2 ? BUMPER : whole([[0, 0.777], [0.85, 0.926], [1.16, 1.056], [1.24, 0.988], [1.22, 0.2], [0, 0.2]]), BLUE);
}

function bus(pen, lod, { number = '750', to = 'SEKSYEN 2', reg = 'RAPID 750' } = {}) {
  const near = !lod;
  const skin = new Skin({
    ends: [-L, L],
    side: [[0.32, 1.222], [0.47, 1.243], [0.65, HALF], [1.3, HALF], [2.2, 1.205], [GLASS, 1.178], [2.775, 1.158], [2.835, 1.095], [2.862, 0.93]],
    nose: [[0.32, 0.045], [0.47, 0.01], [0.65, 0], [1.3, 0.008], [2.2, 0.055], [GLASS, 0.085], [2.775, 0.097], [2.835, 0.135], [2.862, 0.25]],
    tail: [[0.32, 0.5], [0.38, 0.21], [0.47, 0.045], [0.65, 0], [1.3, 0.01], [2.2, 0.035], [GLASS, 0.06], [2.775, 0.085], [2.835, 0.14], [2.862, 0.28]],
    front: [[0, 0], [0.45, 0.015], [0.8, 0.048], [0.97, 0.075], [1.11, 0.14], [1.2, 0.21], [HALF, 0.31]],
    rear: [[0, 0], [1, 0.016], [1.14, 0.045], [1.19, 0.078], [1.225, 0.125], [HALF, 0.225]],
    crown: 0.025,
  }, WHITE, lod);

  colours(skin);
  skin.cut('rear', rect(-1.02, 1.02, 1.8, 2.54, lod < 2 ? 0.09 : 0, 2), BLACK);
  // The window of the driver has a frame of its own.
  if (lod < 2) skin.cut('right', rect(2.915, 4.018, 1.46, 2.527), FRAME);
  if (near) {
    skin.cut('front', whole([[0, 2.39], [1.05, 2.39], [1.1, 2.3], [1.15, 1.42], [1.1, 1.36], [0, 1.36]]), CLEAR);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b, low]) => rect(a, b, low, 2.47, 0.035, 1)), SMOKE);
    skin.cut('right', rect(2.972, 3.024, 1.51, 2.468), BLACK);
    skin.cut('right', [rect(3.024, 3.454, 1.517, 2.463), rect(3.488, 3.985, 1.517, 2.463)], CLEAR);
    skin.cut('rear', rect(-0.85, 0.85, 1.9, 2.36, 0.05, 2), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.36, high: 2.44, glass: [0.86, 2.29], pane: near ? DOOR : null, frame: dark(0x15181b) });
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.14, wide: 0.07, low: 0.2, steps: [12, 8, 6][lod] }), near ? null : GAP);

  // The names and the displays.
  rapidKL(skin, 'front', [0.012, 1.018], 0.132);
  rapidKL(skin, 'right', [0.283, 0.995], 0.2);
  rapidKL(skin, 'left', [1.2, 0.995], 0.2);
  sign(skin, `${number} ${to}`);
  route(skin, 'rear', number, '', [0, 2.392], { high: 0.115, dot: 0.017, inks: [RED_LED, RED_LED] });

  // The lamps: three round ones on each side in a rising row, a fog lamp below them.
  for (const s of [-1, 1]) {
    if (lod < 2) {
      const out = near ? 0.008 : 0.02;
      for (const [z, y] of [[0.76, 0.637], [0.925, 0.688], [1.1, 0.737]]) lamp(skin, 'front', s * z, y, 0.037, HEAD, { ring: near ? SILVER : null, n: near ? 10 : 6, out });
      lamp(skin, 'front', s * 0.95, 0.436, 0.037, HEAD, { ring: near ? SILVER : null, n: near ? 8 : 6, out });
      hatched(skin, ...(s > 0 ? [0.42, 0.98] : [-0.98, -0.42]), 0.46, 0.58);
    } else skin.lay('front', round(s * 0.93, 0.69, 0.19, 6, 0.055), HEAD, { uv: 'box', out: 0.04 });
    // On the rear corners three round lamps stand out one over the other, in blue cups: from the side one sees three bulges.
    for (const [y, mat] of [[1.14, TAIL], [0.975, STOP], [0.81, s > 0 ? RIGHT : LEFT]]) {
      if (lod === 2) { if (mat !== STOP) skin.lay('rear', rect(s * 1.06 - 0.075, s * 1.06 + 0.075, y - 0.08, y + 0.08), mat, { out: 0.03 }); continue; }
      pen.pod(BLUE, s * 1.125, [[-4.25, y, 0.078, 0.078], [-4.394, y, 0.066, 0.066]], near ? 9 : 6, 1);
      pen.look(mat, round(s * 1.125, y, near ? 0.05 : 0.06, near ? 9 : 6).map(([z, h]) => [-4.4, h, z]), [-1, 0, 0]);
    }
    if (lod === 2) skin.lay('rear', rect(s * 0.8 - 0.07, s * 0.8 + 0.07, 0.9, 1.04), STOP, { out: 0.03 });
  }
  skin.lay('rear', rect(-0.1, 0.1, 2.6, 2.66), STOP, { out: 0.02 });
  plate(skin, 'front', reg, [0.006, 0.426], { high: 0.105, wide: 0.49 });
  plate(skin, 'rear', reg, [0, 0.76], { high: 0.105, wide: 0.49 });
  // The oval lamps over the front wheels blink.
  for (const [where, s] of [['left', LEFT], ['right', RIGHT]]) if (lod < 2) skin.lay(where, round(2.977, 1.03, 0.075, near ? 10 : 6, 0.033), s, { out: near ? 0.012 : 0.02 });
  if (lod < 2) skin.lay('front', round(0, 0.642, 0.09, near ? 14 : 8), METAL, { out: near ? 0.008 : 0.02 });
  if (near) prints(skin);
  skin.draw(pen, { lining: near ? inside(0xdfe4e4) : null });

  roofUnit(pen, lod);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.4, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.26, wide: 1.215, up: 0.14, low: 0.34, cap: CAP });
  if (lod < 2) {
    // On the right the mirror hangs from a box on the red post, on the left from two arms at the corner of the windscreen.
    mirror(pen, [[4.07, 2.45, 1.32], [4.06, 2.46, 1.43], [4.1, 2.41, 1.5], [4.15, 2.185, 1.51]], [0.195, 0.1, 0.06], RUBBER, near);
    pen.box(RUBBER, 4.03, 4.11, 2.35, 2.49, 1.17, 1.36);
    mirror(pen, [[4.2, 2.6, -1.05], [4.68, 2.6, -1.19], [4.73, 2.52, -1.25], [4.75, 2.29, -1.275]], [0.18, 0.095, 0.06], RUBBER, near);
  }
  if (!near) return;
  pen.tube(RUBBER, [4.2, 2.47, -1.05], [4.73, 2.51, -1.25], 0.016, 0.016, 4, false);
  pen.tube(RUBBER, [4.36, 2.48, -1.11], [4.36, 2.6, -1.1], 0.014, 0.014, 4, false);
  pen.tube(RUBBER, [4.52, 2.49, -1.17], [4.62, 2.6, -1.17], 0.014, 0.014, 4, false);
  pen.tube(RUBBER, [4.74, 2.4, -1.26], [4.69, 2.36, -1.17], 0.012, 0.012, 4, false);
  const n = [-0.6, -0.35, 0.72], a = [0.767, 0, 0.64], b = [-0.224, 0.936, 0.268]; // where the round mirror looks, and across it
  pen.skin(RUBBER, [[0, 0.105], [-0.02, 0.09]].map(([d, r]) => round(0, 0, r, 10).map(([u, v]) => [4.69, 2.35, -1.15].map((c, k) => c + n[k] * d + a[k] * u + b[k] * v))));
  pen.tube(RUBBER, [4.07, 2.36, 1.34], [4.11, 2.36, 1.5], 0.014, 0.014, 4, false);
  wiper(pen, skin, [0.885, 1.09], [0.366, 1.33], [0.715, 1.329], [-0.244, 1.327]);
  wiper(pen, skin, [-0.938, 1.09], [-0.438, 1.239], [0.364, 1.24], [-0.635, 1.236]);
  for (const s of [-1, 1]) {
    // Small black cameras on the edge of the roof, rubber flaps behind the wheels.
    pen.pod(RUBBER, s * 1.125, [[-4.035, 2.8, 0.015, 0.02], [-3.975, 2.805, 0.035, 0.045], [-3.91, 2.8, 0.015, 0.02]], 6, 1);
    for (const x of [1.965, -2.3]) pen.box(RUBBER, x, x + 0.015, 0.19, 0.5, ...(s > 0 ? [0.8, 1.2] : [-1.2, -0.8]), 'xXzZ');
  }
  doorBars(pen, [{ leaves: [[3.87, 3.24]] }, DOORS[1]], -1.13, 0.98); // the bars of the front door fall towards the front
  // Inside: low in front. From the second door on the floor rises, the seats stand on steps beside it; the last row is over the engine.
  const step = inside(0x4c5054);
  for (const s of [-1, 1]) pen.box(step, -3.4, -1.05, 0.7, 1.1, ...(s > 0 ? [0.28, 1.16] : [-1.16, -0.28]), 'xXYzZ');
  pen.box(step, -4.05, -3.4, 0.7, 1.18, -1.15, 1.15, 'XY');
  pen.box(step, -0.55, 1.25, 0.4, 0.74, 0.28, 1.16, 'xXYz');
  const seats = [[2.03, 1, 0.34], [0.72, 1, 0.34], [-0.33, 1, 0.34], [2.03, -1, 0.34], [1.1, -1, 0], [-3.8, 1, 0.78], [-3.8, -1, 0.78]];
  for (const x of [-1.95, -2.85]) for (const s of [-1, 1]) seats.push([x, s, 0.7]);
  room(pen, { from: -4.05, to: 3.75, half: HALF - 0.03, floor: 0.4, ceiling: 2.58, seats, steps: [[-4.05, -1.0, 0.78]], poles: [[2.95, -0.45], [1.6, 0.25], [0.5, -0.5], [0.45, 0.3], [-0.95, -0.35], [-0.95, 0.3]], straps: 5, rail: 0xd8b52a, seatColor: 0x26407e });
  // Behind the windscreen: a red card reader on a post, a rail from there to the left wall.
  const rail = inside(0xd8b52a);
  pen.tube(rail, [3.87, 1.2, -0.04], [3.86, 1.95, -0.04], 0.018, 0.018, 4, false);
  pen.tube(rail, [3.87, 1.545, -0.04], [3.93, 1.54, -1.16], 0.018, 0.018, 4, false);
  pen.box(inside(0xb8402a), 3.88, 3.94, 1.69, 1.87, -0.13, 0.06, 'xXyYzZ');
  cockpit(pen, { x: 3.2, z: 0.62, floor: 0.56, front: 4.1, half: 1.18, dash: 1.37, wheelAt: 0.44, room: 0.4 });
}

// A wiper: a round foot under the glass, a thick arm that lies nearly level, the blade. All points as [z, y].
function wiper(pen, skin, foot, tip, from, to) {
  const at = ([z, y], far) => { const { p, n } = skin.spot('front', z, y); return p.map((v, i) => v + n[i] * far); }, [x, y, z] = at(foot, 0);
  pen.pod(RUBBER, z, [[x - 0.02, y, 0.047, 0.05], [x + 0.045, y, 0.04, 0.043]], 8, 1);
  pen.tube(RUBBER, [x + 0.03, y, z], at(tip, 0.045), 0.024, 0.012, 5, false);
  pen.tube(RUBBER, at(from, 0.03), at(to, 0.03), 0.012, 0.012, 4, false);
}

// The small things that one sees only from near.
function prints(skin) {
  for (const where of ['left', 'right']) {
    const right = where === 'right', way = right ? 1 : -1;
    // On the red edge: the name twice, between them the addresses in the net, each behind a ring.
    rapidKL(skin, where, [2.91, 2.732], 0.055, INK);
    rapidKL(skin, where, [-3.665, 2.732], 0.055, INK);
    // (the first in letters, the others as white strips: they are too small to be read)
    const c = right ? 0 : 0.224; // the same row, read from the other side
    skin.lay(where, word(where, 'myrapid.com.my', [c + way * (-0.457 - c), 2.74], 0.041, { bold: 0.17, slant: 0.15 }), INK, { out: 0.006 });
    for (const [x, long] of [[0.125, 0.205], [0.525, 0.275]]) skin.lay(where, rect(c + way * (x - c), c + way * (x + long - c), 2.746, 2.77), INK, { out: 0.006 });
    for (const x of [-0.535, 0.033, 0.447]) skin.lay(where, round(c + way * (x - c), 2.76, 0.032, 8), INK, { out: 0.006 });
    // The words below the name.
    const end = right ? 0.88 : 0.64;
    skin.lay(where, word(where, 'Menghubungkan Kita Semua', [end, 0.81], 0.062, { bold: 0.17, slant: 0.2, narrow: 0.95, end: true }), PRINT, { out: 0.006 });
    skin.lay(where, word(where, 'CONNECTING US ALL', [end, 0.728], 0.04, { bold: 0.17, slant: 0.2, end: true }), PRINT, { out: 0.006 });
    // The fine grille on the red corner, the small stickers at the upper edge of the panes.
    for (let i = 0; i < 10; i++) skin.lay(where, rect(-4.2, -4.105, 2.16 + i * 0.039, 2.177 + i * 0.039), matt(0x6f100f));
    for (const x of right ? [-3.09, -1.53, -0.03, 1.18] : [-3.09, -1.8, 1.0]) skin.lay(where, rect(x - 0.075, x + 0.075, 2.415, 2.462), matt(0xb9c6cc), { out: 0.004 });
    // Orange lamps low down, the lips of the arches.
    for (const x of right ? [-3.55, -1.03, 1.74] : [-3.55, -1.03, 1.74, 0.55]) skin.lay(where, rect(x - 0.065, x + 0.065, 0.487, 0.517), matt(0xd0701c), { out: 0.012 });
    for (const x of [FRONT, REAR]) line(skin, where, arch(x, R, { up: 0.148, wide: 0.078, low: 0.33, steps: 12 }).slice(0, 13), 0.036, RUBBER);
    // The flaps behind the rear wheel and their small white locks.
    line(skin, where, [[-4.007, 0.36], [-4.007, 1.232], [-3.25, 1.232], [-3.25, 0.33]], 0.009, JOINT);
    line(skin, where, [[-3.22, 1.236], [-2.335, 1.236], [-2.335, 0.33]], 0.009, JOINT);
    for (const [x, y] of [[-3.915, 0.482], [-3.392, 0.458], [-3.077, 0.458], [-2.483, 0.459]]) skin.lay(where, rect(x - 0.024, x + 0.024, y - 0.042, y + 0.042), INK, { out: 0.01 });
    // The joint of the bumper in front.
    line(skin, where, [[4.106, 0.33], [4.106, 0.99], [4.172, 1.035], [4.21, 1.06]], 0.012, JOINT);
  }

  // Only on the right: the grille of the engine, two hatches, the flap in front, the joints of the glass, the warning for those who stand in the blind spot, a white paper.
  for (let i = 0; i < 12; i++) { const x = -3.905 + i * 0.0463; skin.lay('right', rect(x, x + 0.029, i > 1 && i < 10 ? 0.518 : 0.588, 1.166), dark(0x0b0d12)); }
  for (const [a, b, c, d] of [[-3.09, -2.905, 0.69, 0.876], [-2.679, -2.49, 0.771, 0.96]]) {
    line(skin, 'right', [[a, c], [b, c], [b, d], [a, d], [a, c]], 0.007, JOINT);
    skin.lay('right', rect(a + 0.02, b - 0.03, d - 0.05, d - 0.022), INK);
    skin.lay('right', rect(a + 0.035, a + 0.08, d - 0.108, d - 0.082), GAP);
  }
  line(skin, 'right', [[3.183, 0.33], [3.183, 0.752], [4.022, 0.752], [4.022, 0.33]], 0.009, matt(0x5b6070));
  for (const x of [3.305, 3.892]) skin.lay('right', rect(x - 0.024, x + 0.024, 0.4, 0.485), INK, { out: 0.01 });
  for (const x of [-2.305, -0.74, 0.655, 1.65, 2.93]) line(skin, 'right', [[x, LINE], [x, GLASS]], 0.008, matt(0x4a4b50), { out: 0.004 });
  skin.lay('right', [[3.54, 1.086], [3.694, 1.086], [3.617, 1.216]], RED);
  skin.lay('right', [[3.567, 1.101], [3.667, 1.101], [3.617, 1.186]], INK, { out: 0.007 });
  skin.lay('right', round(3.617, 1.13, 0.012, 6), GAP, { out: 0.01 });
  for (const [text, y] of [['AWAS', 1.03], ['WARNING', 0.895]]) skin.lay('right', word('right', text, [3.617, y], 0.032, { bold: 0.18, middle: true }), GAP);
  for (const [y, w, h] of [[1.008, 0.095, 0.009], [0.974, 0.055, 0.004], [0.956, 0.065, 0.004], [0.939, 0.115, 0.003], [0.87, 0.107, 0.009], [0.838, 0.065, 0.004], [0.818, 0.05, 0.004]]) skin.lay('right', rect(3.617 - w, 3.617 + w, y - h, y + h), GAP);
  skin.lay('right', rect(1.22, 1.665, 0.392, 0.602), matt(0xc9ced3), { out: 0.004 });
  for (let i = 0; i < 6; i++) skin.lay('right', rect(1.24, 1.64 - (i % 3) * 0.09, 0.575 - i * 0.03, 0.584 - i * 0.03), matt(0x6a7078), { out: 0.007 });

  // In front: the joints of the bumper, the folds around the lamps, the strips beside the windscreen, the small lamps on the edge of the roof.
  line(skin, 'front', [[-0.84, 0.94], [0.84, 0.94]], 0.005, matt(0xb4b6b8));
  line(skin, 'front', [[-0.57, 0.545], [-0.3, 0.515], [0, 0.505], [0.3, 0.515], [0.55, 0.532]], 0.007, JOINT);
  const fold = paint(0x4a64c4);
  for (const s of [-1, 1]) {
    line(skin, 'front', [[s * 0.84, 0.925], [s * 0.77, 0.79], [s * 0.7, 0.69], [s * 0.607, 0.56], [s * 0.55, 0.53], [s * 0.465, 0.33]], 0.01, JOINT);
    line(skin, 'front', [[s * 0.39, 0.53], [s * 0.3, 0.365]], 0.008, JOINT);
    line(skin, 'front', [[s * 1.2, SCREEN], [s * 1.17, 1.1], [s * 1.127, 1.054], [s * 1.09, 1.025]], 0.007, matt(0x8d9096));
    line(skin, 'front', [[s * 1.17, 0.83], [s * 0.99, 0.768], [s * 0.8, 0.716], [s * 0.7, 0.69]], 0.008, fold);
    line(skin, 'front', [[s * 1.18, 0.65], [s * 0.96, 0.58], [s * 0.66, 0.552]], 0.008, fold);
    line(skin, 'front', [[s * 1.12, 0.4], [s * 0.95, 0.37], [s * 0.7, 0.366]], 0.008, fold);
    skin.lay('front', rect(s * 0.895 - 0.03, s * 0.895 + 0.03, 2.797, 2.828), matt(0xbfc5c7), { out: 0.015 });
  }
  // The rear (no photo): the flap of the engine with slots.
  line(skin, 'rear', [[-0.88, 0.9], [-0.88, 1.6], [0.88, 1.6], [0.88, 0.9], [-0.88, 0.9]], 0.012, JOINT);
  for (let i = 0; i < 5; i++) skin.lay('rear', rect(-0.5, 0.5, 1.05 + i * 0.09, 1.09 + i * 0.09), GAP);
}

// The cooling on the roof: a red hump on each side with slots in its rear half, between them a bare grey cover that comes down in front. Before it a flat red hatch.
function roofUnit(pen, lod) {
  const y = 2.865, grey = { hex: 0x8a8881, kind: K.metal };
  if (lod === 2) { pen.box(RED, -2.2, 1.9, y, 3.09, -0.76, 0.76, 'xXYzZ'); return; }
  const ends = [[-2.3, 0.03], [-2.27, 0.45], [-2.2, 0.78], [-2.02, 1], [1.4, 1], [1.62, 0.93], [1.74, 0.72], [1.79, 0.03]], across = [[0.41, 0.232], [0.52, 0.226], [0.74, 0.1], [0.79, 0.078], [0.8, -0.01]];
  const steps = lod ? [0, 2, 3, 4, 6, 7].map((i) => ends[i]) : ends;
  for (const s of [-1, 1]) pen.skin(RED, steps.map(([x, k]) => across.map(([z, h]) => [x, y + h * k, s * z])), { caps: false, closed: false });
  const flat = [[-2.25, y], [-2.05, 3.05], [1.55, 3.085], [1.64, 3], [1.78, y]];
  for (let i = 1; i < flat.length; i++) { const [a, b] = flat[i - 1], [c, d] = flat[i]; pen.look(grey, [[a, b, -0.43], [a, b, 0.43], [c, d, 0.43], [c, d, -0.43]], [b - d, 1, 0]); }
  pen.box(RED, 2.2, 3.1, 2.86, 2.922, -0.62, 0.62, 'xXYzZ');
  if (lod) return;
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = -2.12 + i * 0.335; pen.look(GAP, [[x, 3.047, s * 0.608], [x + 0.2, 3.047, s * 0.608], [x + 0.26, 3.089, s * 0.537], [x + 0.06, 3.089, s * 0.537]], [0, 1, s * 0.6]); }
}

const like = { length: 2 * L, width: 2 * HALF, height: 3.1, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR, colors: [[0xffffff, 1]], leans: false, eye: { x: 3.2, y: 1.86, z: 0.62 } };

export const dragonlong = { id: 'dragonlong', name: 'Rapid KL bus on hire, Golden Dragon', ...like, make: bus };
