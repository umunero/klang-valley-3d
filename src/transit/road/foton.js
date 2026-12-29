// The Foton AUV C12, the newest electric bus of Rapid KL, 12 m long. Measured on one photo taken at dusk: it shows the front straight and the left side at a flat angle. The camera
// was fitted with the sizes of the sister type BJ6123EVCA (2.55 m wide, wheelbase 5.9 m, 2.65 m in front of the front axle). The colours of the sides were checked on a bus of
// another maker in the same new paint.
// Guessed: the right side (the colours of the left one, without doors), the whole rear, the roof seen from above, the depth of the boxes on the roof, the places of the windows
// behind the first ones, the graphic behind the second door, and the inside.

import { K } from '../../life/carshapes.js';
import {
  HEAD, LEFT, RAPID, RIGHT, RUBBER, STOP, TAIL, arch, beside, cockpit, dark, doorBars, doors, hatched, inside, lamp, line, matt, mirror, paint, plate, rapidKL, room, route, tinted, wheelchair, wheels, wiper,
} from './fittings.js';
import { word, wordWidth } from './letters.js';
import { Skin, rect, round, whole } from './skin.js';

const FRONT = 3.35, REAR = -2.55, R = 0.48, HALF = 1.275, SILL = 1.35, TOP = 2.9, ROOF = 3.07; // the axles, the wheels, half the width, the edges of the windows, the roof
const POST = 1.17, SKIRT = 0.85, BEND = 5.5; // half the width of the black front, the upper edge of the blue skirt, where the sides begin to turn into the front
const BLACK = dark(), GAP = matt(0x1a1c1f), CLEAR = tinted(0x1a2226, 0.14), DOOR = tinted(0x141b1f, 0.4), SMOKE = tinted(0x10161a, 0.62);
const LIGHT = paint(0x93cf5e), GREEN = paint(0x0f9f4e), BLUE = paint(0x1d2f8f), WHITE = paint(0xe6e7e7), INK = matt(0xeef0f1), RED = RAPID.red, GREY = { hex: 0xaab0b4, kind: K.metal };
const LETTERS = [0xffa894, 0xffa894]; // the lamps of the display are white with a red glow

// The front, its right half: [z, y]. The white panel ends low in the middle, the lamp slants up to the corner.
const PANEL = whole([[0, 1.1], [POST, 1.1], [POST, 0.95], [1.03, 0.9], [0.55, 0.715], [0.35, 0.69], [0, 0.69]]);
const LAMP = [[1.17, 0.95], [1.03, 0.9], [0.55, 0.715], [0.7, 0.668], [1.0, 0.71], [1.16, 0.775]];

const DOORS = [{ from: 4.1, to: 5.45, leaves: [[4.2, 4.73], [4.82, 5.35]] }, { from: -1.4, to: 0.05, leaves: [[-1.3, -0.72], [-0.63, -0.05]] }];
// What one sees through between the pillars: [rear end, front end].
const PANES = {
  left: [[2.55, 3.98], [1.35, 2.43], [0.17, 1.23], [-2.9, -1.52], [-4.45, -3.02]],
  right: [[3.95, 5.36], [2.45, 3.83], [0.95, 2.33], [-0.55, 0.83], [-2.05, -0.67], [-3.55, -2.17], [-4.9, -3.67]],
};

const fit = (text, high, long, bold = 0.19) => long / wordWidth(text, high, { bold });
const say = (skin, where, text, x, y, high, long, mat, more = {}) => skin.lay(where, word(where, text, [x, y], high, { bold: 0.19, narrow: fit(text, high, long), middle: true, ...more }), mat, { out: 0.008 });

function bus(pen, lod) {
  const near = !lod;
  const skin = new Skin({
    ends: [-6, 6],
    side: [[0.34, 1.25], [0.55, 1.275], [SILL, HALF], [2.2, 1.268], [TOP, 1.248], [3.0, 1.19], [ROOF, 1.03]],
    nose: [[0.34, 0.04], [0.52, 0], [1.1, 0], [SILL, 0.02], [2.5, 0.09], [TOP, 0.14], [3.0, 0.2], [ROOF, 0.4]],
    tail: [[0.34, 0.16], [0.55, 0.03], [1.0, 0], [2.0, 0.01], [TOP, 0.07], [ROOF, 0.32]],
    front: [[0, 0], [0.7, 0.02], [1.0, 0.06], [1.15, 0.11], [1.23, 0.19], [HALF, 0.34]],
    rear: [[0, 0], [0.8, 0.02], [1.1, 0.08], [1.21, 0.16], [HALF, 0.3]],
    crown: 0.03,
  }, LIGHT, lod);

  // ---- the colours: light green all over, a blue skirt, a green roof. The corner posts in front are what stays of the light green. ----
  skin.band(2.99, 9, GREEN);
  skin.cut('sides', rect(-6.3, BEND, 0.2, SKIRT), BLUE);
  // Behind the second door: a leaning red stripe, then blue.
  skin.cut('sides', [[-2.9, SKIRT], [-2.0, SKIRT], [-2.9, SILL], [-3.8, SILL]], RED);
  skin.cut('sides', [[-6.3, SKIRT], [-2.9, SKIRT], [-3.8, SILL], [-6.3, SILL]], BLUE);
  skin.cut('front', rect(-POST, POST, 0.2, 1.1), BLUE);
  skin.cut('front', PANEL, WHITE);
  skin.cut('rear', rect(-1.15, 1.15, 0.2, SILL), BLUE);

  // ---- the black: windows, the front up to the roof, the rear window ----
  // Near, the post is as thin as on the photo, with a round end below; further away such a shape would become teeth on the round corner.
  for (const side of ['left', 'right']) skin.cut(side, near ? [[-5.75, SILL], [BEND, SILL], [BEND + 0.06, 1.14], [BEND + 0.2, 1.1], [BEND + 0.2, TOP], [-5.75, TOP]] : rect(-5.75, BEND + 0.05, SILL, TOP), BLACK);
  skin.cut('front', rect(-POST, POST, 1.1, 3.04), BLACK);
  skin.cut('rear', rect(-1.02, 1.02, 1.55, 2.72, 0.08, 2), BLACK);
  if (near) {
    skin.cut('front', rect(-1.11, 1.11, 1.37, 2.5, 0.06, 2), CLEAR);
    skin.cut('rear', rect(-0.9, 0.9, 1.65, 2.45, 0.07, 1), SMOKE);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b]) => rect(a, b, 1.45, 2.58, 0.05, 1)), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.36, high: 2.6, glass: [0.5, 2.48], pane: near ? DOOR : null });
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.09, wide: 0.11, low: 0.2, steps: [14, 8, 6][lod] }), near ? null : GAP);

  // ---- the front: the display, the lamps, the names, the plate ----
  route(skin, 'front', 'SH01', 'BRT SHUTTLE', [0.04, 2.62], { high: 0.2, dot: 0.018, gap: 5, inks: LETTERS });
  for (const s of [-1, 1]) {
    skin.lay('front', LAMP.map(([a, b]) => [s * a, b]), GREY, { out: [0.004, 0.015, 0.034][lod] });
    for (const [a, b, r] of [[1.06, 0.845, 0.062], [0.92, 0.79, 0.05], [0.775, 0.75, 0.047]]) {
      if (lod < 2 || a > 1) lamp(skin, 'front', s * a, b, r, HEAD, { ring: near && a < 1 ? GAP : null, n: near ? 10 : 6, out: [0.012, 0.025, 0.044][lod] });
    }
    // The small lamps low down, four in a row.
    if (near) for (let i = 0; i < 4; i++) skin.lay('front', rect(s * (0.79 + i * 0.062) - 0.025, s * (0.79 + i * 0.062) + 0.025, 0.5, 0.555), GREY, { out: 0.008 });
    
  }
  rapidKL(skin, 'front', [0.02, 0.83], 0.205);
  plate(skin, 'front', 'RAPID 733', [0, 0.505], { high: 0.12, wide: 0.54 });
  if (near) say(skin, 'front', 'FOTON', 0, 1.14, 0.085, 0.56, matt(0xc4c8cc), { bold: 0.2, gap: 0.22 });

  // ---- the rear, plain ----
  for (const s of [-1, 1]) {
    skin.lay('rear', rect(s * 1.12 - 0.06, s * 1.12 + 0.06, 0.75, 1.3, 0.04, 1), TAIL, { out: [0.008, 0.02, 0.04][lod], uv: 'box' });
    if (lod < 2) {
      lamp(skin, 'rear', s * 1.12, 0.66, 0.05, s > 0 ? RIGHT : LEFT, { ring: null, n: 6, out: [0.012, 0.025, 0.045][lod] });
      lamp(skin, 'rear', s * 1.12, 1.42, 0.05, STOP, { ring: null, n: 6, out: [0.012, 0.025, 0.045][lod] });
      if (near) hatched(skin, ...(s > 0 ? [0.5, 0.98] : [-0.98, -0.5]), 0.48, 0.64);
    }
  }
  if (near) rapidKL(skin, 'rear', [0, 1.02], 0.19, INK);
  plate(skin, 'rear', 'RAPID 733', [0, 0.72], { high: 0.12, wide: 0.54 });

  // ---- the sides ----
  rapidKL(skin, 'left', [1.3, 0.92], 0.21);
  rapidKL(skin, 'right', [1.2, 0.92], 0.21);
  if (near) {
    for (const where of ['left', 'right']) {
      say(skin, where, 'MEMACU PERUBAHAN DENGAN SETIAP PERJALANAN', 0.5, 2.69, 0.13, 5.6, INK);
      say(skin, where, 'rapidKL', 4.6, 2.69, 0.14, 0.62, INK, { slant: 0.25 });
      say(skin, where, '#JOMNAIKBAS', -4.45, 1.56, 0.2, 1.9, INK);
      // The graphic at the rear: a white ring with a dot.
      line(skin, where, round(-4.9, 0.95, 0.25, 10).concat([round(-4.9, 0.95, 0.25, 10)[0]]), 0.06, INK, { out: 0.008 });
      skin.lay(where, round(-4.9, 0.95, 0.09, 8), INK, { out: 0.008 });
    }
    // Panes of the roof edge, flaps, small lamps.
    line(skin, 'sides', [[-3.6, 0.82], [-3.6, 0.4]], 0.01, GAP);
    line(skin, 'sides', [[1.0, 0.84], [1.0, 0.36]], 0.01, GAP);
    line(skin, 'right', [[5.2, 1.3], [5.2, 0.36]], 0.01, GAP);
    for (const x of [-1.75, 0.5]) skin.lay('sides', round(x, 0.6, 0.035, 6), matt(0xd0701c), { out: 0.012 });
    skin.lay('left', round(2.5, 1.0, 0.05, 8), matt(0xd8471c), { out: 0.012 });
    // The warning beside the first door.
    skin.lay('left', [[5.58, 0.98], [5.5, 0.85], [5.66, 0.85]], matt(0x3b4a3c), { out: 0.008 });
    wheelchair(skin, 'front', [-0.95, 2.62], 0.19);
    wheelchair(skin, 'left', [-1.62, 1.6], 0.17);
    // The route on the side, behind the window over the front wheel.
    route(skin, 'left', 'SH01', 'BRT', [3.3, 2.3], { high: 0.19, dot: 0.0145, inks: LETTERS });
    line(skin, 'front', [[-POST, 1.1], [POST, 1.1]], 0.012, GAP);
    skin.lay('front', round(-0.13, 2.3, 0.14, 12), matt(0xaeb2b0), { out: 0.01 });
    skin.lay('front', round(-0.13, 2.3, 0.035, 6), matt(0xd8dad6), { out: 0.014 });
  }

  skin.draw(pen, { lining: near ? inside(0xf6f8f7) : null });

  roof(pen, lod);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.36, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.28, wide: 1.245, up: 0.09, low: 0.34, sides: 16 });
  if (lod < 2) {
    // The big mirror on the left with two round ones beside it, the slim one on the right.
    mirror(pen, [[5.6, 2.78, -1.18], [5.98, 2.76, -1.42], [6.02, 2.53, -1.52]], [0.25, 0.12, 0.08], RUBBER, near);
    mirror(pen, [[5.6, 2.68, 1.18], [5.86, 2.66, 1.3], [5.9, 2.42, 1.31]], [0.23, 0.065, 0.06], RUBBER, near);
    if (near) for (const [z, y, r] of [[-1.33, 2.43, 0.095], [-1.7, 2.38, 0.11]]) {
      pen.tube(RUBBER, [5.98, 2.74, -1.45], [6.04, y + r * 0.8, z], 0.012, 0.012, 3, false);
      pen.pod(RUBBER, z, [[6.02, y, r * 0.75, r * 0.75], [6.07, y, r, r]], 8, 1);
    }
  }
  if (!near) return;
  wiper(pen, skin, [0.55, 1.22], [0.3, 1.36], [0.9, 1.3], [0.05, 1.62]);
  wiper(pen, skin, [-0.2, 1.3], [-0.45, 1.42], [0.15, 1.55], [-0.95, 1.3]);
  doorBars(pen, DOORS, -1.17, 0.95, 0xd8b52a);
  // Inside: a low floor, the back higher; green seats. None stand where the wheels are.
  const seats = [[1.95, 1, 0], [1.15, 1, 0], [0.35, 1, 0], [-0.9, 1, 0], [1.95, -1, 0], [1.15, -1, 0]];
  for (const x of [-3.85, -4.65]) for (const s of [-1, 1]) seats.push([x, s, 0.4]);
  room(pen, { from: -5.55, to: 5.3, half: HALF, floor: 0.38, ceiling: 2.74, seats, steps: [[-5.55, -3.25, 0.78]], poles: [[4.0, -0.5], [2.65, -0.55], [0.15, -0.55], [0.15, 0.45], [-1.5, -0.5], [-1.5, 0.5], [-3.3, 0.34]], straps: 7, rail: 0xc9ced2, seatColor: 0x17683f, ground: 0x3a4046, tone: 0xdadcda });
  cockpit(pen, { x: 4.6, z: 0.62, floor: 0.52, front: 5.6, half: 1.2, ground: 0x3a4046 });
}

// On the roof two tall green boxes: a big one that begins well behind the front, a smaller one towards the rear. Their upper edges are bevelled.
function roof(pen, lod) {
  const y = ROOF - 0.04;
  for (const [x0, x1, half, high] of [[0.3, 4.05, 1.06, 0.36], [-4.6, -1.5, 0.98, 0.3]]) {
    if (lod === 2) { pen.box(GREEN, x0, x1, y, y + high, -half + 0.06, half - 0.06, 'xXYzZ'); continue; }
    const ring = (x, h, w) => [[x, y, -w], [x, y + h * 0.78, -w], [x, y + h, -w + 0.12], [x, y + h, w - 0.12], [x, y + h * 0.78, w], [x, y, w]];
    pen.skin(GREEN, [ring(x0, high * 0.8, half - 0.04), ring(x0 + 0.14, high, half), ring(x1 - 0.18, high, half), ring(x1, high * 0.8, half - 0.04)], { caps: true, closed: false });
    if (!lod) for (const s of [-1, 1]) pen.box(matt(0x0b7a3a), x0 + 0.1, x1 - 0.14, y + high * 0.5, y + high * 0.55, s * half - 0.004, s * half + 0.004, s > 0 ? 'Z' : 'z');
  }
  if (!lod) pen.box(matt(0x1b1d20), 5.68, 5.8, 2.99, 3.07, -0.05, 0.11, 'xXYzZ'); // the camera over the display
}

export const foton = {
  id: 'foton', name: 'Rapid KL bus, Foton AUV C12', length: 12, width: 2.55, height: 3.39, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR,
  colors: [[0xffffff, 1]], leans: false, eye: { x: 4.6, y: 1.9, z: 0.62 }, make: bus,
};
