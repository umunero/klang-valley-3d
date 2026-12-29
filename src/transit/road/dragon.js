// The short electric bus of Rapid KL, a Golden Dragon XML6825JEV: 8.25 m, one deck, two doors on the left.
// Measured on one photo in daylight (RAPID 831): the front and the left side to just behind the rear wheel. The length is from news of 2026; the width, the heights and the axles were
// worked out with the camera of the photo, with the number plate as the scale (wheelbase about 4.6 m, 2.4 m wide, 3.25 m high with the box on the roof).
// Guessed, because no photo shows it: the windows of the right side, all of the rear (plain, in the same colours), the length of the low cover on the roof and its top, the seats.

import {
  HEAD, LEFT, METAL, RIGHT, RUBBER, SILVER, STOP, TAIL, arch, beside, busCap, cockpit, dark, doorBars, doors, hatched, inside, lamp, line, matt, mirror, paint, plate, rapidKL, room, route, tinted, wheelchair, wheels, wiper,
} from './fittings.js';
import { display, displayWidth, word } from './letters.js';
import { Skin, rect, round, whole } from './skin.js';

const FRONT = 2.9, REAR = -1.73, R = 0.45, HALF = 1.2, L = 4.125; // the axles, the wheels, half the width, half the length
const SILL = 1.4, BAND = 2.64, SKIRT = 0.88; // the lower and the upper edge of the black window band, the upper edge of the blue skirt
const LIGHT = paint(0x8cc96a), GREEN = paint(0x14a262), BLUE = paint(0x1b3da4), NAVY = paint(0x142470), RED = paint(0xbf161c), WHITE = paint(0xe6e7e7);
const BLACK = dark(), GAP = matt(0x1a1c1f), INK = matt(0xeef0f1), PANEL = matt(0x3b3f43), CLEAR = tinted(0x1a2226, 0.14), DOOR = tinted(0x141b1f, 0.4), SMOKE = tinted(0x10161a, 0.62);
const LED = 0xff4a1e, ORANGE = matt(0xe07a14);

// The black front with the windscreen and the display: [z, y].
const MASK = whole([[0, 2.79], [0.98, 2.79], [1.09, 2.73], [1.12, 2.6], [1.12, 1.4], [1.09, 1.3], [0, 1.3]]);
// The white panel with the name, and the blue nose below it, whose corners rise.
const PLATE = whole([[0, 1.31], [1.12, 1.31], [1.12, 1.13], [0.8, 1.04], [0, 1.02]]);
const NOSE = [[-1.155, 0.36], [-1.155, 1.15], [-1.08, 1.2], [-0.98, 1.17], [-0.82, 1.06], [-0.62, 0.97], [0.62, 0.97], [0.82, 1.06], [0.98, 1.17], [1.08, 1.2], [1.21, 1.15], [1.21, 0.36]];

const DOORS = [{ from: 1.58, to: 2.45, leaves: [[1.72, 2.33]] }, { from: -0.8, to: 0.45, leaves: [[-0.72, -0.22], [-0.13, 0.37]] }];
// What one sees through: [rear end, front end, lower edge, upper edge].
const PANES = {
  left: [[2.53, 3.74, 1.45, 2.55], [0.53, 1.51, 1.45, 2.55], [-2.2, -0.9, 1.67, 2.54], [-3.2, -2.3, 1.67, 2.54], [-3.86, -3.3, 1.67, 2.54]],
  right: [[2.55, 3.74, 1.5, 2.54], [1.3, 2.43, 1.5, 2.54], [0.05, 1.18, 1.5, 2.54], [-1.2, -0.07, 1.5, 2.54], [-2.45, -1.32, 1.5, 2.54], [-3.82, -2.57, 1.5, 2.54]],
};

// The display of the route in front: the number larger than the place. Further away one bar for each letter.
function sign(skin, z, y) {
  if (skin.lod === 2) return;
  const near = !skin.lod, ink = near ? { hex: LED, kind: matt(0).kind, glow: 0.6 } : { hex: 0x8f2c14, kind: matt(0).kind, glow: 0.4 }, big = 0.025, small = 0.015, more = { out: near ? 0.007 : 0.02 };
  skin.lay('front', display('front', '450', [z, y], 0.2, big, { plain: !near }), ink, more);
  skin.lay('front', display('front', 'G HENTIAN KAJANG', [z - displayWidth('450', big) - 0.025, y], 0.155, small, { plain: !near }), ink, more);
}

function bus(pen, lod) {
  const near = !lod;
  const skin = new Skin({
    ends: [-L, L],
    side: [[0.36, 1.175], [0.5, 1.19], [1.0, HALF], [SILL, HALF], [2.2, 1.192], [BAND, 1.178], [2.82, 1.145], [2.91, 1.08], [2.955, 0.94]],
    nose: [[0.36, 0.06], [0.5, 0], [1.0, 0], [1.4, 0.04], [2.2, 0.11], [2.82, 0.17], [2.91, 0.23], [2.955, 0.36]],
    tail: [[0.36, 0.1], [0.5, 0.01], [1.0, 0], [2.2, 0.02], [2.82, 0.09], [2.91, 0.16], [2.955, 0.3]],
    front: [[0, 0], [0.45, 0.012], [0.8, 0.035], [1.0, 0.065], [1.11, 0.11], [1.17, 0.165], [HALF, 0.26]],
    rear: [[0, 0], [0.7, 0.015], [1.02, 0.06], [1.13, 0.13], [HALF, 0.27]],
    crown: 0.025,
  }, LIGHT, lod);

  // The colours on the sides: dark green along the roof, the blue skirt, behind it a slanted red band and dark blue. The corners in front stay light green.
  skin.cut('sides', rect(-4.3, 3.86, BAND, 3.1), GREEN);
  skin.cut('top', rect(-4.3, 3.8, -1.3, 1.3), GREEN);
  skin.cut('rear', rect(-1.3, 1.3, 2.55, 3.1), GREEN);
  skin.cut('rear', rect(-1.3, 1.3, 0.3, SKIRT), BLUE);
  skin.cut('sides', rect(-4.3, 3.9, 0.3, SKIRT), BLUE);
  skin.cut('sides', [[-4.3, 0.3], [-0.98, 0.3], [-1.72, SILL], [-4.3, SILL]], NAVY);
  skin.cut('sides', [[-0.98, 0.3], [-0.72, 0.3], [-1.12, SILL], [-1.72, SILL]], RED);

  // The window band, the front and the rear window.
  skin.cut('sides', rect(-3.95, 3.8, SILL, BAND), BLACK);
  skin.cut('front', lod < 2 ? MASK : rect(-1.12, 1.12, 1.3, 2.79), BLACK);
  skin.cut('rear', rect(-1.05, 1.05, 1.62, 2.5, lod < 2 ? 0.1 : 0, 2), BLACK);
  skin.cut('front', lod < 2 ? PLATE : rect(-1.14, 1.14, 1.0, 1.31), WHITE);
  skin.cut('front', lod < 2 ? NOSE : rect(-1.14, 1.14, 0.36, 1.08), BLUE);
  if (near) {
    skin.cut('front', whole([[0, 2.42], [1.04, 2.42], [1.06, 2.34], [1.06, 1.44], [1.0, 1.38], [0, 1.38]]), CLEAR);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b, low, high]) => rect(a, b, low, high, 0.05, 2)), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.38, high: 2.43, glass: [0.88, 2.28], pane: near ? DOOR : null, frame: dark(0x15181b) });
  if (lod < 2) for (const { from, to } of DOORS) skin.cut('left', rect(from + 0.06, to - 0.06, 0.44, 0.83), PANEL);
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.1, wide: 0.07, low: 0.3, steps: [12, 8, 6][lod] }), near ? null : GAP);

  // The names and the display.
  if (lod < 2) {
    rapidKL(skin, 'front', [-0.02, 1.13], 0.19);
    rapidKL(skin, 'left', [1.01, 0.99], 0.17);
    rapidKL(skin, 'right', [1.01, 0.99], 0.17);
  }
  sign(skin, 0.83, 2.5);
  route(skin, 'rear', '450G', '', [0, 2.28], { high: 0.16, dot: 0.02, inks: [LED, LED] });

  // The chrome strip with the name of the maker.
  skin.lay('front', whole([[0, 1.04], [0.77, 1.045], [0.6, 0.955], [0, 0.95]]), METAL, { out: [0.006, 0.02, 0.035][lod] });

  // The lamps: three round ones on each side in a rising row, a fog lamp below them.
  for (const s of [-1, 1]) {
    if (lod < 2) {
      for (const [z, y] of [[0.71, 0.715], [0.875, 0.775], [1.05, 0.845]]) lamp(skin, 'front', s * z, y, 0.04, HEAD, { ring: near ? SILVER : null, n: near ? 8 : 6, out: near ? 0.008 : 0.02 });
      lamp(skin, 'front', s * 0.9, 0.5, 0.043, HEAD, { ring: null, n: near ? 8 : 6, out: near ? 0.008 : 0.02 });
    } else skin.lay('front', round(s * 0.9, 0.77, 0.19, 6, 0.06), HEAD, { uv: 'box', out: 0.04 });
    // At the rear (no photo): a column of round lamps, boards with red and yellow stripes.
    skin.lay('rear', s > 0 ? rect(0.95, 1.1, 0.9, 1.54, 0.05, 2) : rect(-1.1, -0.95, 0.9, 1.54, 0.05, 2), dark(0x1b1d20));
    for (const [y, mat] of [[1.45, TAIL], [1.3, STOP], [1.15, s > 0 ? RIGHT : LEFT], [1.0, METAL]]) if (lod < 2 || mat === TAIL) lamp(skin, 'rear', s * 1.025, y, 0.055, mat, { ring: null, n: near ? 10 : 6 });
    if (lod < 2) hatched(skin, ...(s > 0 ? [0.42, 1.0] : [-1.0, -0.42]), 0.5, 0.63);
  }
  plate(skin, 'front', 'RAPID 831', [0, 0.495], { high: 0.13, wide: 0.52 });
  plate(skin, 'rear', 'RAPID 831', [0, 0.77], { high: 0.13, wide: 0.52 });

  // The small orange lamps on the sides; the front ones blink.
  for (const [where, s] of [['left', LEFT], ['right', RIGHT]]) if (lod < 2) skin.lay(where, rect(3.29, 3.42, 0.96, 1.04), s, { out: 0.012 });

  if (near) {
    for (const where of ['left', 'right']) {
      // The words along the roof and on the band.
      skin.lay(where, word(where, 'rapidKL', [3.58, 2.71], 0.085, { bold: 0.2, slant: 0.25, narrow: 1.1, middle: true }), INK, { out: 0.006 });
      skin.lay(where, word(where, 'MEMACU PERUBAHAN DENGAN SETIAP PERJALANAN', [1.5, 2.695], 0.105, { bold: 0.19, narrow: 0.98, middle: true }), INK, { out: 0.006 });
      skin.lay(where, word(where, '#JOMNAIKBAS', [-1.57, 1.45], 0.155, { bold: 0.22, narrow: 1.2, middle: true }), INK, { out: 0.008 });
      for (const x of [-1.33, -3.3]) skin.lay(where, round(x, 1.14, 0.045, 8), matt(0xe0a818), { out: 0.01 });
      // The white ring behind the rear wheel: only its edge is on the photo.
      const ring = round(-2.72, 1.04, 0.21, 10);
      line(skin, where, [...ring, ring[0]], 0.05, INK, { out: 0.008 });
    }
    skin.lay('left', word('left', 'Lestari Bersama', [1.22, 1.285], 0.065, { bold: 0.16, narrow: 0.9, middle: true }), NAVY, { out: 0.006 });
    // Left of the front door: the warning, two drawn trees. Between the doors: the small white print.
    skin.lay('left', [[3.6, 1.15], [3.75, 1.15], [3.675, 1.28]], RED, { out: 0.006 });
    skin.lay('left', [[3.645, 1.17], [3.705, 1.17], [3.675, 1.235]], INK, { out: 0.008 });
    for (let i = 0; i < 4; i++) skin.lay('left', rect(3.61 + (i % 2) * 0.02, 3.74 - (i % 2) * 0.02, 1.09 - i * 0.04, 1.105 - i * 0.04), GAP, { out: 0.006 });
    for (const [x, y] of [[3.1, 1.08], [2.93, 1.19]]) {
      const tree = matt(0x2f8f8a);
      line(skin, 'left', [[x, 0.92], [x, y + 0.05]], 0.008, tree);
      const crown = round(x, y, 0.085, 8, 0.11);
      line(skin, 'left', [...crown, crown[0]], 0.008, tree);
    }
    for (let i = 0; i < 4; i++) skin.lay('left', rect(0.62 + (i % 2) * 0.1, 1.36 - (i % 3) * 0.04, 0.79 - i * 0.055, 0.81 - i * 0.055), matt(0xaab6dd), { out: 0.006 });
    skin.lay('left', rect(0.6, 1.2, 0.47, 0.57), GAP, { out: 0.006 });
    // The poster and the small display behind the glass of the front window.
    skin.lay('left', rect(2.72, 3.12, 1.77, 2.12), matt(0x9fc4cf), { out: 0.006 });
    skin.lay('left', rect(2.95, 3.07, 1.8, 2.02), matt(0xc98a20), { out: 0.008 });
    skin.lay('left', rect(2.73, 3.71, 1.49, 1.71), GAP, { out: 0.003 });
    route(skin, 'left', '450', 'HENTIAN', [3.22, 1.525], { high: 0.15, dot: 0.012, inks: [LED, LED] });
    wheelchair(skin, 'front', [-0.95, 2.53], 0.17);
    for (const y of [1.5, 1.66]) skin.lay('front', rect(-1.08, -0.99, y, y + 0.11), INK, { out: 0.006 });
    // In front: the maker's name, the joints of the blue nose, the small sensors, the camera over the screen.
    skin.lay('front', word('front', 'GOLDEN DRAGON', [0, 0.968], 0.062, { bold: 0.15, gap: 0.3, middle: true }), matt(0x202326), { out: 0.01 });
    for (const s of [-1, 1]) {
      line(skin, 'front', [[s * 0.8, 1.04], [s * 0.6, 0.66], [s * 0.45, 0.37]], 0.012, matt(0x0c1c55));
      line(skin, 'front', [[s * 1.13, 0.97], [s * 0.8, 0.84], [s * 0.62, 0.67]], 0.01, matt(0x0c1c55));
      line(skin, 'front', [[s * 1.1, 0.6], [s * 0.82, 0.585], [s * 0.72, 0.45]], 0.01, matt(0x0c1c55));
      for (const [z, y] of [[0.5, 0.655], [1.04, 0.645]]) skin.lay('front', round(s * z, y, 0.018, 6), BLACK, { out: 0.008 });
    }
    // The white post inside the screen, beside the frame.
    skin.lay('front', rect(0.97, 1.03, 1.42, 2.38), matt(0xc9ccce), { out: 0.004 });
    skin.lay('front', rect(-0.05, 0.05, 2.85, 2.9), GAP, { out: 0.02 });
    // The lips of the wheel arches, the joints of the flaps, the dark headers over the doors.
    for (const x of [FRONT, REAR]) line(skin, 'sides', arch(x, R, { up: 0.115, wide: 0.08, low: 0.36, steps: 10 }).slice(0, 11), 0.022, RUBBER);
    for (const x of [-2.55, -3.35]) line(skin, 'sides', [[x, 1.3], [x, 0.42]], 0.008, GAP);
    for (const { from, to } of DOORS) line(skin, 'left', [[from - 0.02, 2.48], [to + 0.02, 2.48]], 0.04, matt(0x23272a));
    // The rear (no photo): a flap with slots, a brake lamp high up.
    line(skin, 'rear', [[-0.85, 0.9], [-0.85, 1.52], [0.85, 1.52], [0.85, 0.9], [-0.85, 0.9]], 0.012, GAP);
    for (let i = 0; i < 4; i++) skin.lay('rear', rect(-0.5, 0.5, 1.02 + i * 0.09, 1.06 + i * 0.09), GAP);
    skin.lay('rear', rect(-0.09, 0.09, 2.7, 2.77), STOP, { out: 0.02 });
  }
  skin.draw(pen, { lining: near ? inside(0xe6eaea) : null });

  roof(pen, lod);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.4, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.26, wide: 1.17, up: 0.1, low: 0.36, cap: busCap() });
  if (lod < 2) {
    // The mirrors hang from arms at the front corners.
    mirror(pen, [[3.93, 2.62, -1.12], [4.23, 2.62, -1.14], [4.27, 2.39, -1.14]], [0.2, 0.12, 0.065], RUBBER, near);
    mirror(pen, [[3.93, 2.56, 1.12], [4.2, 2.54, 1.12], [4.2, 2.33, 1.11]], [0.2, 0.11, 0.06], RUBBER, near);
  }
  if (!near) return;
  // The small round mirror on the door side, the two black domes on the roof edge.
  pen.tube(RUBBER, [4.25, 2.36, -1.1], [4.3, 2.37, -0.86], 0.012, 0.012, 4, false);
  pen.pod(RUBBER, -0.82, [[4.27, 2.37, 0.075, 0.075], [4.32, 2.37, 0.075, 0.075]], 8, 1);
  for (const s of [-1, 1]) pen.pod(RUBBER, s * 1.14, [[3.78, 2.775, 0.02, 0.03], [3.86, 2.78, 0.045, 0.05], [3.93, 2.775, 0.015, 0.02]], 6, 1);
  wiper(pen, skin, [0.86, 1.24], [0.42, 1.46], [0.82, 1.37], [0.02, 1.47]);
  wiper(pen, skin, [-0.82, 1.24], [-0.36, 1.44], [-0.72, 1.45], [0.03, 1.38]);
  doorBars(pen, DOORS, -1.09, 1.0);
  // Inside: low in front, higher behind the second door. Over the wheels the seats stand higher.
  const seats = [[2.9, -1, 0.7], [1.7, 1, 0], [1.0, -1, 0], [-1.75, 1, 0.72], [-1.75, -1, 0.72], [-2.7, 1, 0.42], [-2.7, -1, 0.42], [-3.5, -1, 0.42]];
  room(pen, { from: -3.85, to: 3.6, half: HALF, floor: 0.4, ceiling: 2.58, seats, steps: [[-3.85, -0.85, 0.78]], poles: [[2.5, -0.45], [1.5, -0.5], [0.5, -0.5], [0.5, 0.4], [-0.85, -0.45], [-0.85, 0.45]], straps: 6, rail: 0xd8b52a, seatColor: 0x2b5a9e });
  cockpit(pen, { x: 3.25, z: 0.6, floor: 0.66, front: 3.93, half: 1.13, dash: 1.42, wheelAt: 0.42, room: 0.4 });
}

// The roof: right behind the front edge a tall green box with round edges, behind it a low one with slots on top.
function roof(pen, lod) {
  const box = (ends, across, base) => pen.skin(GREEN, ends.map(([x, k]) => across.map(([z, h]) => [x, base + h * k, z])), { caps: false, closed: false });
  if (lod === 2) {
    pen.box(GREEN, 2.36, 3.62, 2.93, 3.25, -0.88, 0.88, 'xXYzZ');
    pen.box(GREEN, -1.2, 2.36, 2.93, 3.07, -0.9, 0.9, 'xYzZ');
    return;
  }
  box([[2.36, 0.06], [2.42, 0.9], [2.52, 1], [3.46, 1], [3.59, 0.88], [3.66, 0.06]], [[-0.91, -0.02], [-0.87, 0.25], [-0.77, 0.32], [0.77, 0.32], [0.87, 0.25], [0.91, -0.02]], 2.93);
  box([[-1.25, 0.04], [-1.0, 1], [2.36, 1], [2.4, 1]], [[-0.93, -0.02], [-0.86, 0.11], [-0.72, 0.14], [0.72, 0.14], [0.86, 0.11], [0.93, -0.02]], 2.93);
  if (lod) return;
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) pen.box(GAP, -0.7 + i * 0.55, -0.35 + i * 0.55, 3.07, 3.076, s * 0.6 - 0.09, s * 0.6 + 0.09, 'xXYzZ');
}

const like = { length: 8.25, width: 2.4, height: 3.25, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR, colors: [[0xffffff, 1]], leans: false, eye: { x: 3.25, y: 1.95, z: 0.6 } };

export const dragon = { id: 'dragon', name: 'Rapid KL electric bus, Golden Dragon XML6825JEV', ...like, make: bus };
