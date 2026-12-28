// GoKL City Bus, the free city bus of Kuala Lumpur: the electric SKS of about 12 m. Measured on photos: the whole right side, the wheels, the roof hump and the front from a bus
// standing in daylight; the front, its lamps and name from two buses at dusk on a wet road; the doors, the left side and the front corner from a bus at a stop; the inside from one
// photo. The rear is on no photo of this body: it is made after the rear of the long (bent) GoKL bus. No photo gives the size: 12 m by 2.55 m is taken, the rest follows from that.
// Guessed: the rear half of the left side, the roof seen from above, what is under the floor.

import { K } from '../../life/carshapes.js';
import {
  AMBER, HEAD, LEFT, METAL, RED_LED, RIGHT, RUBBER, STOP, TAIL, arch, beside, cockpit, dark, doorBars, doors, hatched, inside, lamp, line, matt, mirror, paint, plate, room, route, tinted, wheelchair, wheels, wiper,
} from './fittings.js';
import { word, wordWidth } from './letters.js';
import { Skin, both, rect, round, whole } from './skin.js';

const FRONT = 3.35, REAR = -2.7, R = 0.48, HALF = 1.275, SILL = 1.4, TOP = 2.7, ROOF = 3.07; // the axles, the wheels, half the width, the edges of the windows, the flat roof
const CAP = 2.57; // the lower edge of the blue cap in front
const BLACK = dark(), GAP = matt(0x1a1c1f), CLEAR = tinted(0x1a2226, 0.12), DOOR = tinted(0x141b1f, 0.24), SMOKE = tinted(0x10161a, 0.62);
const TURQ = paint(0x22b4d2), LIME = paint(0x86c81a), PALE = paint(0xdbe6cc), CREASE = paint(0x5f9410), WHITE = matt(0xeef1ee), TEAL = paint(0x0e8fb0), PINK = paint(0xc41f62), NAVY = paint(0x1f3590);

// The front: the black round the windscreen, which goes round the corners to the side windows and comes down to a point in the middle; the window of the display in the blue
// cap above it; and the slim wedge of the lamp on the right half. [z, y]
const MASK = whole([[0, CAP], [1.31, CAP], [1.31, 1.42], [1.22, 1.4], [0.95, 1.25], [0.66, 1.07], [0.45, 1.02], [0, 1.02]]);
const SIGN = whole([[0, 2.89], [0.79, 2.89], [0.91, CAP], [0, CAP]]);
const LAMP = [[1.235, 1.02], [1.06, 0.98], [0.83, 0.9], [0.57, 0.79], [0.53, 0.74], [0.79, 0.75], [0.99, 0.79], [1.15, 0.85]];
// The leaves round the front wheel on the right: the big one that points up and forward, the one below it that points down, the smaller ones behind them, and their light veins. [x, y]
const LEAVES = [
  [[4.3, 0.81], [4.28, 0.97], [4.37, 1.14], [4.52, 1.26], [4.7, 1.3], [4.88, 1.25], [5.04, 1.14], [5.15, 1.0], [4.94, 1.06], [4.76, 1.05]],
  [[4.45, 0.93], [4.55, 1.03], [4.72, 1.09], [4.93, 1.11], [4.86, 0.99], [4.71, 0.91], [4.54, 0.88]],
  [[4.52, 0.8], [4.73, 0.83], [4.9, 0.83], [5.04, 0.76], [5.14, 0.62], [5.18, 0.46], [5.15, 0.31], [5.02, 0.32], [4.91, 0.45], [4.75, 0.53], [4.68, 0.66]],
  [[4.09, 0.99], [3.99, 0.87], [4.02, 0.74], [4.17, 0.65], [4.38, 0.6], [4.49, 0.54], [4.49, 0.7], [4.36, 0.78], [4.22, 0.85], [4.18, 0.97]],
  [[4.09, 0.68], [4.19, 0.58], [4.37, 0.52], [4.66, 0.51], [4.59, 0.44], [4.43, 0.41], [4.25, 0.4], [4.11, 0.49]],
  [[4.22, 1.02], [4.3, 0.98], [4.33, 0.8], [4.26, 0.82]],
];
const VEINS = [[[4.6, 0.77], [4.82, 0.73], [4.96, 0.62], [5.04, 0.47]], [[4.12, 0.76], [4.2, 0.64], [4.34, 0.57]]];

const DOORS = [{ from: 4.22, to: 5.38, leaves: [[4.31, 4.76], [4.84, 5.29]] }, { from: -1.68, to: -0.36, leaves: [[-1.59, -1.06], [-0.98, -0.45]] }];
// What one sees through between the pillars: [rear end, front end].
const PANES = {
  left: [[2.55, 4.06], [1.0, 2.43], [-0.26, 0.88], [-3.2, -1.82], [-4.55, -3.34]],
  right: [[4.17, 5.34], [2.49, 4.02], [0.66, 2.33], [-0.78, 0.5], [-1.68, -0.92], [-3.62, -1.82], [-4.74, -3.76]],
};

const fit = (text, high, long, bold = 0.19) => long / wordWidth(text, high, { bold }); // how slim the letters are so that the text is that long
const say = (skin, where, text, x, y, high, long, mat, more = {}) => skin.lay(where, word(where, text, [x, y], high, { bold: 0.19, narrow: fit(text, high, long), middle: true, ...more }), mat, { out: 0.008 });

function bus(pen, lod) {
  const near = !lod;
  const skin = new Skin({
    ends: [-6, 6],
    side: [[0.31, 1.245], [0.52, 1.272], [SILL, HALF], [2.1, 1.264], [TOP, 1.25], [2.93, 1.22], [3.02, 1.155], [ROOF, 1.0]],
    nose: [[0.31, 0.08], [0.52, 0], [1.0, 0], [SILL, 0.04], [2.58, 0.15], [2.93, 0.23], [ROOF, 0.48]],
    tail: [[0.31, 0.3], [0.55, 0.04], [1.0, 0], [2.1, 0.02], [TOP, 0.07], [2.93, 0.14], [ROOF, 0.34]],
    front: [[0, 0], [0.45, 0.018], [0.8, 0.06], [1.05, 0.13], [1.18, 0.21], [1.245, 0.29], [HALF, 0.44]],
    rear: [[0, 0], [0.75, 0.015], [1.08, 0.07], [1.21, 0.16], [HALF, 0.31]],
    crown: 0.03,
  }, PALE, lod);

  // ---- the colours: pale sides with lime below, a turquoise roof with lime ends, a lime front ----
  skin.band(TOP, 9, TURQ);
  skin.band(1.31, SILL, LIME);
  skin.cut('sides', [[-6.3, 0.2], [6.3, 0.2], [6.3, 1.35], [5.08, 1.35], [4.42, 0.6], [3.9, 0.42], [-1.05, 0.42], [-1.4, 0.52], [-4.72, 0.54], [-5.15, 0.82], [-6.3, 0.84]], LIME);
  skin.cut('sides', [[2.5, TOP], [5.38, TOP], [5.38, 2.9], [5.22, 2.99], [3.1, 2.99]], LIME);
  skin.cut('sides', [[-6.3, TOP], [-2.6, TOP], [-3.2, 2.99], [-6.3, 2.99]], LIME);
  if (near) skin.cut('sides', rect(-3, 2.8, TOP, TOP + 0.045), LIME);
  skin.cut('front', rect(-1.3, 1.3, 0.2, CAP), LIME);
  skin.cut('front', rect(-1.31, 1.31, CAP, 2.97), TURQ);
  skin.cut('rear', rect(-1.3, 1.3, 0.2, 2.93), LIME);

  // ---- the black window band, the windscreen, the rear window ----
  skin.cut('left', rect(-5.82, 5.42, SILL, TOP), BLACK);
  skin.cut('right', rect(-5.9, 5.44, SILL, TOP), BLACK);
  skin.cut('sides', rect(5.3, 6.3, SILL, CAP), BLACK); // the glass goes round the corners, without a post
  skin.cut('sides', rect(5.38, 6.3, CAP, TOP), TURQ);
  skin.cut('front', MASK, BLACK);
  skin.cut('front', SIGN, BLACK);
  skin.cut('rear', rect(-1.07, 1.07, 1.46, 2.9, 0.08, 2), BLACK);
  if (near) {
    skin.cut('front', whole([[0, 2.5], [1.13, 2.5], [1.18, 2.36], [1.19, 1.52], [1.1, 1.4], [0.7, 1.22], [0, 1.2]]), CLEAR);
    skin.cut('rear', rect(-0.96, 0.96, 1.57, 2.45, 0.07, 2), SMOKE);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b]) => rect(a, b, 1.47, 2.63, near ? 0.05 : 0, 1)), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.33, high: 2.62, glass: [0.46, 2.5], pane: near ? DOOR : null });
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.09, wide: 0.1, low: 0.2, steps: [14, 8, 6][lod] }), near ? null : GAP);

  // ---- the displays: the route in red and amber ----
  route(skin, 'front', '06', 'UNIVERSITI', [0, 2.625], { high: 0.2, dot: 0.019, inks: [RED_LED, AMBER] });
  route(skin, 'rear', '06', 'UNIVERSITI', [0, 2.56], { high: 0.16, dot: 0.014, inks: [RED_LED, AMBER] });

  // ---- the front: slim lamps that rise to the corners, the slot between them, the plate, the name ----
  for (const s of [-1, 1]) {
    skin.lay('front', LAMP.map(([a, b]) => [s * a, b]), dark(0x15181b), { out: [0.004, 0.014, 0.032][lod] });
    for (const [a, b, r] of [[1.02, 0.875, 0.032], [0.84, 0.82, 0.027], [0.68, 0.775, 0.021]]) if (lod < 2 || r > 0.03) lamp(skin, 'front', s * a, b, r, HEAD, { ring: null, n: near ? 8 : 6, out: [0.01, 0.022, 0.042][lod] });
  }
  plate(skin, 'front', 'BQM 6423', [0, 0.5], { high: 0.14, wide: 0.58 });
  if (lod < 2) {
    skin.lay('front', rect(-0.5, 0.5, 0.71, 0.755, 0.02, 1), GAP, { out: 0.008 });
    skin.lay('front', word('front', 'GOKL', [0, 0.79], 0.12, { bold: 0.19, slant: 0.35, narrow: fit('GOKL', 0.12, 0.62), middle: true }), WHITE, { out: 0.012 });
  }

  // ---- the rear: a white cover of the motor room, tall lamps in the corners ----
  skin.lay('rear', rect(-1.02, 1.02, 0.7, 1.42, 0.07, 2), paint(0xdfe2df), { out: [0.004, 0.015, 0.035][lod] });
  for (const s of [-1, 1]) {
    const shape = [[1.09, 0.42], [1.2, 0.48], [1.225, 0.8], [1.21, 1.2], [1.15, 1.16], [1.12, 0.75]];
    skin.lay('rear', shape.map(([a, b]) => [s * a, b]), TAIL, { out: [0.012, 0.024, 0.045][lod], uv: 'box' });
    if (lod < 2) {
      lamp(skin, 'rear', s * 1.165, 0.66, 0.035, s > 0 ? RIGHT : LEFT, { ring: null, n: 6, out: [0.02, 0.035, 0.05][lod] });
      lamp(skin, 'rear', s * 0.93, 2.68, 0.042, STOP, { ring: null, n: 8, out: [0.012, 0.024, 0.04][lod] });
      hatched(skin, ...(s > 0 ? [0.45, 0.95] : [-0.95, -0.45]), 0.75, 0.91, near ? 4 : 3);
    }
  }
  plate(skin, 'rear', 'BQM 6423', [0, 0.5], { high: 0.13, wide: 0.52 });

  // ---- what is painted and written on the sides ----
  if (lod < 2) {
    // The big name: GO pink, KL blue, leaning. As long as on the photo.
    for (const [where, x] of [['right', 0.46], ['left', 1.93]]) {
      const high = 0.29, way = where === 'left' ? -1 : 1, half = where === 'left' ? 0.87 : 1.14, lean = { bold: 0.22, slant: 0.3, gap: 0.14 }, long = (narrow) => wordWidth('GOKL', high, { ...lean, narrow });
      const more = { ...lean, narrow: (half * 2 - long(0)) / (long(1) - long(0)) }, second = wordWidth('GO', high, more) + high * lean.gap;
      skin.lay(where, word(where, 'GO', [x - way * half, 0.94], high, more), PINK, { out: 0.008 });
      skin.lay(where, word(where, 'KL', [x + way * (second - half), 0.94], high, more), NAVY, { out: 0.008 });
    }
    // The name on the lime ends of the roof.
    for (const where of ['left', 'right']) say(skin, where, 'GOKL', 4.42, 2.765, 0.17, 1.05, WHITE, { slant: 0.35 });
    // The leaves, and the cable with its plug. On the left the cable runs the other way, to a plug beside the second door.
    for (const leaf of near ? LEAVES : LEAVES.slice(0, 4)) skin.lay('right', near ? leaf : leaf.filter((_, i) => !(i % 2)), TEAL, { out: 0.007 });
    if (near) for (const vein of VEINS) line(skin, 'right', vein, 0.028, PALE, { out: 0.01 });
    line(skin, 'right', [[-0.85, 0.72], [-0.34, 0.56], [0.15, 0.47], [0.73, 0.45], [1.28, 0.53], [1.81, 0.68], [2.31, 0.9], [2.7, 1.11], [3.08, 1.24], [3.4, 1.28], [3.75, 1.26], [4.02, 1.17], [4.24, 1.01]], 0.04, TEAL, { out: 0.007 });
    line(skin, 'left', [[0, 0.72], [0.6, 0.55], [1.4, 0.45], [2.2, 0.45], [2.75, 0.66], [3.05, 1.08], [3.5, 1.2], [3.95, 1.1], [4.18, 0.9]], 0.04, TEAL, { out: 0.007 });
    if (near) for (const [where, x] of [['right', (u) => u], ['left', (u) => -0.85 - u]]) {
      for (const part of [[[-0.85, 0.72], [-1.11, 0.76], [-1.38, 0.72], [-1.6, 0.81], [-1.51, 0.97], [-1.35, 1.14], [-1.11, 0.87], [-0.85, 0.72]], [[-1.42, 1.08], [-1.62, 1.24]], [[-1.55, 0.93], [-1.82, 1.04]]]) {
        line(skin, where, part.map(([u, v]) => [x(u), v]), 0.035, TEAL, { out: 0.008 });
      }
    }
    // The round sign at the rear end: a turquoise disc, a white bow, a leaf, KL 2030.
    for (const [where, x] of [['right', -4.6], ['left', -5.12]]) {
      const way = where === 'left' ? -1 : 1, p = ([u, v]) => [x + way * u, 1.34 + v], out = (n) => ({ out: n });
      skin.lay(where, round(x, 1.34, 0.57, near ? 16 : 10), TEAL, out(0.012));
      if (!near) continue;
      line(skin, where, Array.from({ length: 8 }, (_, i) => { const t = ((170 + i * 27) * Math.PI) / 180; return p([Math.cos(t) * 0.45, Math.sin(t) * 0.45]); }), 0.055, WHITE, out(0.015));
      skin.lay(where, [[0.04, -0.01], [-0.03, 0.18], [0.15, 0.42], [0.2, 0.18]].map(p), WHITE, out(0.016));
      skin.lay(where, word(where, 'KL', p([-0.17, -0.2]), 0.27, { bold: 0.24, narrow: 0.95, middle: true }), WHITE, out(0.016));
      if (where === 'right') skin.lay(where, word(where, '2030', p([0.2, -0.17]), 0.09, { bold: 0.2, middle: true }), WHITE, out(0.016));
    }
  }

  if (near) {
    for (const where of ['left', 'right']) {
      say(skin, where, 'PERKHIDMATAN BAS PERCUMA', -0.1, 2.775, 0.155, 3.5, WHITE);
    }
    say(skin, 'right', 'FREE BUS SERVICE', -4.72, 2.775, 0.155, 2.1, WHITE);
    // On the windows: 100% clean energy, and on the right a row of small round signs of the sponsors.
    for (const [where, x] of [['right', -3.32], ['left', -3.95]]) {
      const way = where === 'left' ? -1 : 1;
      say(skin, where, '100', x - way * 0.11, 1.47, 0.23, 0.46, WHITE);
      for (const [u, v] of [[0.18, 1.65], [0.33, 1.52]]) skin.lay(where, round(x + way * u, v, 0.05, 6), WHITE, { out: 0.008 });
      line(skin, where, [[x + way * 0.18, 1.48], [x + way * 0.33, 1.7]], 0.032, WHITE, { out: 0.008 });
      if (where === 'left') continue;
      say(skin, where, 'CLEAN', x + way * 0.63, 1.6, 0.085, 0.42, TEAL);
      say(skin, where, 'ENERGY', x + way * 0.66, 1.47, 0.085, 0.48, TEAL);
    }
    for (let i = 0; i < 6; i++) skin.lay('right', round(1.0 + i * 0.25, 1.52, 0.082, 6), WHITE, { out: 0.008 });
    // ELECTRICBUS in one word, bold, in two colours.
    for (const [where, x] of [['right', 0.23], ['left', 1.95]]) {
      const high = 0.135, way = where === 'left' ? -1 : 1, half = where === 'left' ? 0.66 : 0.8, bold = { bold: 0.25, gap: 0.1 }, long = (narrow) => wordWidth('ELECTRICBUS', high, { ...bold, narrow });
      const more = { ...bold, narrow: (half * 2 - long(0)) / (long(1) - long(0)) }, second = wordWidth('ELECTRIC', high, more) + high * bold.gap;
      skin.lay(where, word(where, 'ELECTRIC', [x - way * half, 0.715], high, more), TEAL, { out: 0.008 });
      skin.lay(where, word(where, 'BUS', [x + way * (second - half), 0.715], high, more), LIME, { out: 0.008 });
    }
    // The display of the route behind the window over the front wheel.
    route(skin, 'left', '06', 'UNIV', [3.3, 1.56], { high: 0.13, dot: 0.0115, inks: [RED_LED, AMBER] });
    wheelchair(skin, 'front', [-0.98, 2.27]);
    // The front: the red badge of the maker on the black, the crease in the lime, the gap of the bumper, the white dots of the lamps.
    skin.lay('front', [[-0.19, 1.17], [-0.15, 1.08], [0.15, 1.08], [0.19, 1.17]], paint(0xc4174a), { out: 0.008 });
    skin.lay('front', rect(-0.11, 0.11, 1.11, 1.14), WHITE, { out: 0.012 });
    line(skin, 'front', both([[0, 0.935], [0.62, 0.935], [0.95, 1.01], [1.23, 1.2]])[0], 0.022, CREASE);
    line(skin, 'front', both([[0, 0.935], [0.62, 0.935], [0.95, 1.01], [1.23, 1.2]])[1], 0.022, CREASE);
    for (const s of [-1, 1]) {
      line(skin, 'front', [[s * 0.5, 0.72], [s * 0.66, 0.705], [s * 1.0, 0.71]], 0.01, GAP);
      for (let i = 0; i < 3; i++) skin.lay('front', round(s * (1.19 - i * 0.008), 0.965 - i * 0.04, 0.011, 4), dot(), { out: 0.02 });
      skin.lay('front', rect(s * 1.14 - 0.018, s * 1.14 + 0.018, 1.07, 1.15), GAP);
    }
    // Flaps of the sides, the slots of the motor room at the rear, the small lamps.
    line(skin, 'sides', [[-4.85, 1.31], [-4.85, 0.55]], 0.01, GAP);
    line(skin, 'sides', [[-3.55, 1.31], [-3.55, 0.52]], 0.01, GAP);
    line(skin, 'right', [[5.3, 1.31], [5.3, 0.33]], 0.01, GAP);
    for (let r = 0; r < 3; r++) skin.lay('sides', rect(-4.14, -3.56, 0.61 + r * 0.11, 0.65 + r * 0.11), GAP);
    for (const x of [4.05]) { skin.lay('right', round(x, 0.93, 0.032, 6), matt(0xd0701c), { out: 0.012 }); skin.lay('right', round(x, 0.53, 0.032, 6), matt(0xb02018), { out: 0.012 }); }
    for (const x of [4.05, -1.9]) skin.lay('left', round(x, 1.14, 0.055, 10), matt(0xe0a818), { out: 0.012 });
    // The rear: the trim over the cover, its slots, the words, a plain disc for the crest.
    line(skin, 'rear', [[-0.95, 1.26], [-0.6, 1.2], [0.6, 1.2], [0.95, 1.26]], 0.022, matt(0x6c747a), { out: 0.01 });
    say(skin, 'rear', 'BAS PERCUMA OLEH', 0, 1.27, 0.08, 0.95, GAP);
    skin.lay('rear', round(0, 0.98, 0.1, 12, 0.13), paint(0x8e959a), { out: 0.01 });
    say(skin, 'rear', 'DBKL', 0, 0.945, 0.07, 0.17, WHITE, { bold: 0.2 });
    for (const s of [-1, 1]) for (const y of [0.96, 1.03, 1.1]) skin.lay('rear', rect(s * 0.34 - 0.1, s * 0.34 + 0.1, y, y + 0.022), GAP, { out: 0.008 });
  }

  skin.draw(pen, { lining: near ? inside(0xf6f8f7) : null });

  roof(pen, lod);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.34, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.28, wide: 1.245, up: 0.09, low: 0.31, sides: 16 });
  if (lod < 2) {
    mirror(pen, [[5.45, 2.56, -1.2], [5.82, 2.56, -1.36], [5.92, 2.4, -1.4]], [0.23, 0.12, 0.06], RUBBER, near);
    mirror(pen, [[5.45, 2.2, 1.2], [5.8, 2.18, 1.38], [5.9, 2.02, 1.42]], [0.19, 0.11, 0.055], RUBBER, near);
  }
  if (!near) return;
  wiper(pen, skin, [0.42, 1.15], [0.02, 1.52], [0.5, 1.3], [-0.12, 1.86]);
  wiper(pen, skin, [-0.08, 1.13], [-0.42, 1.48], [0.0, 1.27], [-0.72, 1.82]);
  doorBars(pen, DOORS, -1.17, 0.95, 0xc6ccd0);
  // Inside: a low floor, the back higher; red seats in front for those who need them, turquoise ones behind.
  const red = { color: 0xc4341c }, teal = { color: 0x1c8189 };
  const seats = [[2.3, 1, 0, red], [1.45, 1, 0, red], [1.6, -1, 0, red]];
  for (const x of [-2.6, -3.6]) for (const s of [-1, 1]) seats.push([x, s, 0.4, teal]);
  room(pen, { from: -5.55, to: 5.25, half: HALF, floor: 0.36, ceiling: 2.66, seats, steps: [[-5.55, -2.0, 0.76]], poles: [[4.0, -0.5], [2.75, -0.55], [0.5, -0.55], [0.5, 0.45], [-1.85, -0.5], [-1.85, 0.5], [-3.55, 0.34]], straps: 6, rail: 0xc9ced2, ground: 0x333e4a, tone: 0xdadcda });
  cockpit(pen, { x: 4.6, z: 0.62, floor: 0.5, front: 5.6, half: 1.2, ground: 0x333e4a });
}

const dot = () => ({ hex: 0xdfe8ee, kind: K.head });

// On the roof the long turquoise hood over the batteries and the cooling, higher in front, and the two small white lamps at the front corners.
function roof(pen, lod) {
  const paintOf = TURQ, y = ROOF - 0.04;
  if (lod === 2) pen.box(paintOf, -1.0, 4.4, y, y + 0.27, -0.9, 0.9, 'xXYzZ');
  else {
    const ends = [[-1.15, 0.03], [-0.9, 0.17], [1.7, 0.21], [2.3, 0.31], [3.5, 0.3], [4.25, 0.19], [4.75, 0.02]], across = [[-0.98, 0], [-0.86, 0.72], [-0.6, 1], [0.6, 1], [0.86, 0.72], [0.98, 0]];
    const steps = lod ? [ends[0], ends[1], ends[3], ends[4], ends[6]] : ends;
    pen.skin(paintOf, steps.map(([x, h]) => across.map(([z, k]) => [x, y + h * k, z])), { caps: false, closed: false });
  }
  if (lod) return;
  for (const s of [-1, 1]) pen.pod({ hex: 0xe8ecee, kind: K.metal }, s * 0.87, [[5.4, 3.035, 0.024, 0.03], [5.45, 3.045, 0.033, 0.036], [5.49, 3.035, 0.02, 0.022]], 6, 1);
  pen.box(matt(0x1b1d20), -5.75, -5.62, 2.98, 3.14, -0.1, 0.1, 'xXYzZ');
  for (const x of [-4.4, -3.0]) pen.box(METAL, x - 0.35, x + 0.35, ROOF, ROOF + 0.05, -0.45, 0.45, 'xXYzZ');
}

export const gokl = {
  id: 'gokl', name: 'GoKL City Bus, SKS electric bus', length: 12, width: 2.55, height: 3.34, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR,
  colors: [[0xffffff, 1]], leans: false, eye: { x: 4.6, y: 1.9, z: 0.62 }, make: bus,
};
