// The older one-deck bus of Rapid KL: a Scania K-series chassis with a Malaysian body, 12 m, two doors on the left. It has two looks: 'cream', its first paint in cream, blue and red,
// and 'new', the red, white and blue that many of these buses have got since.
// The body and 'cream' were measured on photos of buses with this body: the front, the front half of the left side and both doors on a bus seen near from the front left; the right side,
// its windows, flaps and letters and the roof unit on a bus seen from the front right (it has the maker's name of another chassis on the front, the body is the same); the shape once
// more on a bus with an advertisement. The wheelbase (5.9 m) comes from laying a camera over two photos, it is not from a source. The colours of the seats are from a photo inside.
// No photo shows the rear: it is plain, made like on other buses. The top of the roof and the far end of the left side are guessed too.
// 'new' was measured on one sharp photo of a bus on route 650, seen from the front left: the front, the left side and the edge of the roof. Its cooling on the roof is another one, shorter
// and further back; the photo shows only its upper left edge. Behind the last wheel the street is mirrored in the side, so the blue there follows the other buses of Rapid KL. The right
// side is the left one mirrored and the rear is made like on those buses: both are guessed. A white word below the last windows cannot be read, it is a row of bars.

import { K } from '../../life/carshapes.js';
import {
  AMBER, HEAD, LEFT, METAL, RAPID, RED_LED, RIGHT, RUBBER, SILVER, STOP, TAIL, arch, beside, busCap, cockpit, dark, doorBars, doors, hatched, inside, lamp, line, matt, mirror, paint, plate, rapidKL, room, route, tinted, wheelchair, wheels,
  wiper,
} from './fittings.js';
import { displayWidth, word, wordWidth } from './letters.js';
import { Skin, both, grown, rect, round, whole } from './skin.js';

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

// look: 'cream' or 'new', its paint and what goes with it stands below. number, to, reg: what its displays and its number plates say.
function bus(pen, lod, { look = 'cream', number = '421', to = 'TMN DAGANG', reg = look === 'new' ? 'RAPID 650' : 'WA 9479 M' } = {}) {
  const near = !lod, own = LOOKS[look], [edge, roof] = own.rows;
  const skin = new Skin({
    ends: [-6, 6],
    side: [[0.27, 1.23], [0.45, 1.25], [1.0, HALF], [LINE, HALF], [2.1, 1.25], [edge, 1.235], [roof, 1.215], [2.94, 1.17], [2.985, 1.09], [3.0, 0.95]],
    nose: [[0.27, 0.09], [0.45, 0], [1.1, 0.01], [LINE, 0.045], [2.1, 0.09], [roof, 0.2], [2.94, 0.27], [3.0, 0.46]],
    tail: [[0.27, 0.1], [0.45, 0.02], [0.7, 0], [LINE, 0.04], [edge, 0.27], [roof, 0.31], [2.94, 0.36], [3.0, 0.5]],
    front: [[0, 0], [0.45, 0.016], [0.8, 0.055], [1.05, 0.115], [1.17, 0.17], [1.235, 0.23], [HALF, 0.34]],
    rear: [[0, 0], [0.75, 0.016], [1.08, 0.07], [1.2, 0.15], [HALF, 0.28]],
    crown: 0.035,
  }, own.base, lod);

  own.colours(skin);

  // All windows are one black band from end to end; the panes that one sees through are cut into it.
  skin.cut('sides', [[-5.8, LINE], [6.1, LINE], [6.1, edge], [-5.6, edge]], BLACK);
  skin.cut('right', [[5.5, LINE + 0.01], [5.75, 1.27], [6.1, 1.27], [6.1, LINE + 0.01]], BLACK);
  skin.cut('left', rect(5.55, 6.1, 1.28, LINE + 0.01), BLACK);
  own.mask(skin);
  skin.cut('rear', whole([[0, 2.68], [1.05, 2.68], [1.12, 2.6], [1.12, 1.75], [1.04, 1.67], [0, 1.67]]), BLACK);
  if (near) {
    skin.cut('front', both([[0.012, 2.5], [1.12, 2.5], [1.19, 2.38], [1.2, 1.4], [1.1, 1.29], [0.012, 1.3]]), CLEAR);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b, low]) => rect(a, b, low, 2.6, 0.05, 2)), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.3, high: 2.58, glass: [0.46, 2.47], pane: near ? DOOR : null });
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.095, wide: 0.12, low: 0.2, steps: [14, 8, 6][lod] }), near ? null : GAP);

  // The displays: the number in red, in front the place in amber.
  own.display(skin, number, to);
  route(skin, 'rear', number, '', [0, 2.34], { high: 0.2, dot: 0.027 });

  // The lamps.
  const out = near ? 0.008 : 0.02;
  for (const s of [-1, 1]) {
    skin.lay('front', own.housing.map(([a, b]) => [s * a, b]), BEZEL);
    if (lod < 2) for (const [a, b, r, mat = s > 0 ? RIGHT : LEFT] of own.lamps) lamp(skin, 'front', s * a, b, r, mat, { ring: near ? GAP : null, n: near ? 12 : 6, out });
    else skin.lay('front', round(s * 1.06, own.lamps[1][1], 0.1, 6, 0.07), HEAD, { uv: 'box' });
    if (lod < 2) skin.lay('rear', s > 0 ? rect(1.05, 1.19, 0.82, 1.58, 0.05, 2) : rect(-1.19, -1.05, 0.82, 1.58, 0.05, 2), dark(0x1b1d20));
    for (const [y, mat] of [[1.47, TAIL], [1.3, STOP], [1.13, s > 0 ? RIGHT : LEFT], [0.96, METAL]]) if (lod < 2 || y > 1.2) lamp(skin, 'rear', s * 1.12, y, 0.062, mat, { ring: null, n: near ? 10 : 6, out });
    if (lod < 2) hatched(skin, ...(s > 0 ? [0.42, 1.06] : [-1.06, -0.42]), 0.46, 0.59);
  }
  skin.lay('rear', rect(-0.09, 0.09, 2.74, 2.82), STOP, { out: 0.03 });
  plate(skin, 'front', reg, [0, own.plate], { high: 0.125, wide: 0.49 });
  plate(skin, 'rear', reg, [0, 0.82], { high: 0.125, wide: 0.49 });
  own.names(skin);

  if (near) {
    own.details(skin, number);
    // Gaps of the flaps, the grille of the engine, the round caps of the tanks, the amber lamps along the sides.
    const { seams: [ahead, behind], grille: [x0, x1, y0, y1], caps } = own;
    line(skin, 'right', [[4.5, 1.24], [5.43, 1.24], [5.43, 0.76], [4.5, 0.76], [4.5, 1.24]], 0.009, ahead);
    for (const [a, b] of [[4.6, 4.95], [5.05, 5.32]]) line(skin, 'right', [[a, 0.62], [b, 0.62], [b, 0.37], [a, 0.37], [a, 0.62]], 0.008, GAP);
    line(skin, 'right', [[-4.68, LINE], [-4.68, 0.3]], 0.009, behind);
    line(skin, 'right', [[-5.85, 0.95], [-3.4, 0.95]], 0.008, behind);
    line(skin, 'right', [[-4.5, 1.26], [-4.26, 1.26], [-4.26, 1.0], [-4.5, 1.0], [-4.5, 1.26]], 0.009, behind);
    line(skin, 'left', [[own.flap, LINE], [own.flap, 0.3]], 0.009, behind);
    skin.lay('left', rect(x0, x1, y0, y1), dark(0x17191b));
    for (let y = y0 + 0.05; y < y1 - 0.03; y += 0.075) line(skin, 'left', [[x0 + 0.04, y], [x1 - 0.04, y]], 0.022, matt(0x34383b), { out: 0.006 });
    for (const [where, x, y] of [['right', 4.63, 1.26], ['left', 3.9, 1.17]]) caps.forEach(([mat, r, n], i) => skin.lay(where, round(x, y, r, n), mat, { out: i ? 0.014 : 0.01 }));
    for (const [where, list] of [['right', [[3.95, 0.84], [3.95, 0.58], [2.35, 0.55], [0.45, 0.55], [-5.78, 0.83]]], ['left', [[3.92, 0.83], [3.92, 0.47], [1.25, 0.47], [-1.3, 0.47], [-4.4, 0.52], [-5.78, 0.83]]]]) {
      for (const [x, y] of list) skin.lay(where, rect(x - 0.045, x + 0.045, y - 0.028, y + 0.028, 0.012, 1), matt(0xd8801c), { out: 0.012 });
    }
    // The maker's name, small and white on the black before the window of the driver.
    if (own.maker) skin.lay('right', word('right', own.maker, [4.3, 1.43], 0.052, { bold: 0.16, middle: true }), INK, { out: 0.007 });
    // The light edge of the wheel arches.
    for (const x of [FRONT, REAR]) line(skin, 'sides', Array.from({ length: 11 }, (_, i) => [x + Math.cos((i / 10) * Math.PI) * (R + 0.132), R + Math.sin((i / 10) * Math.PI) * (R + 0.107)]), 0.018, BEZEL);
    // The rear: the flap of the engine with its slots.
    line(skin, 'rear', [[-0.95, 0.96], [-0.95, 1.55], [0.95, 1.55], [0.95, 0.96], [-0.95, 0.96]], 0.012, behind);
    for (let i = 0; i < 5; i++) skin.lay('rear', rect(-0.5, 0.5, 1.08 + i * 0.07, 1.115 + i * 0.07), GAP);
  }
  skin.draw(pen, { lining: near ? inside(0xf4e6d2) : null });

  roofUnit(pen, lod, own.unit);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.3, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.28, wide: 1.23, cap: busCap(0x9ea4a8), up: 0.095, low: 0.27 });
  // Two large mirrors: on the right beside the window of the driver, on the left before the door.
  if (lod < 2) for (const [arm, size, mat] of own.mirrors) mirror(pen, arm, size, mat, near);
  if (!near) return;
  own.more?.(pen);
  for (const places of own.wipers) wiper(pen, skin, ...places);
  doorBars(pen, DOORS, -1.15);
  // Inside: low in front, a step higher behind the second door.
  const seats = [[2.1, 1, 0], [1.3, 1, 0], [3.0, 1, 0.38], [2.05, -1, 0], [-4.9, 1, 0.42], [-4.9, -1, 0.42]];
  for (const x of [-1.65, -2.45, -3.25, -4.05]) for (const s of [-1, 1]) seats.push([x, s, 0.42]);
  room(pen, { from: -5.5, to: 5.3, half: HALF, floor: 0.36, ceiling: 2.64, seats, steps: [[-5.5, -1.2, 0.78]], poles: [[4.05, -0.5], [2.75, -0.55], [0.55, -0.6], [0.55, 0.45], [-1.15, -0.5], [-1.15, 0.5], [-3.1, 0.34]], straps: 9, rail: 0xbfc4c6, tone: 0xcdc0ac, seatColor: 0x983a4c });
  cockpit(pen, { x: 4.65, z: 0.62, floor: 0.5, front: 5.64, half: 1.18 });
}

// The cooling on the roof: one long red hump.
//   rows   [x, how high above the roof, half the width] from the rear to the front. more: the row that only the near form has
//   edge   its outline on one side, from the foot to the top: [share of half the width, share of the height]
//   far    [x of the rear, x of the front, half the width] of the box that it is from far away
//   slots  the slots on one side of its covers, gap: what they are made of
function roofUnit(pen, lod, { red, rows, more, edge, far: [x0, x1, w], slots, gap }) {
  const y = 2.99;
  if (lod === 2) { pen.box(red, x0, x1, 3, 3.3, -w, w, 'xXYzZ'); return; }
  const rings = rows.filter((_, i) => !lod || i !== more).map(([x, h, w]) => [...edge.map(([k, up]) => [x, y + h * up, -w * k]), ...[...edge].reverse().map(([k, up]) => [x, y + h * up, w * k])]);
  pen.skin(red, rings, { caps: false, closed: false });
  if (lod) return;
  for (const s of [-1, 1]) for (const slot of slots) pen.look(gap, slot.map(([x, y, z]) => [x, y, s * z]), [0, 1, s * 0.5]);
}

// ---------- the look 'cream' ----------

const cream = {
  base: CREAM, rows: [EDGE, ROOF], maker: 'SCANIA', housing: HOUSING, lamps: [[0.975, 0.695, 0.052, HEAD], [1.09, 0.745, 0.052, HEAD], [1.19, 0.805, 0.035]], plate: 0.39,
  seams: [SEAM, SEAM], flap: -4.2, grille: [-5.66, -4.98, 0.55, 1.12], caps: [[matt(0x17181a), 0.075, 12], [METAL, 0.035, 8]],
  mirrors: [
    [[[5.76, 2.52, 1.21], [5.62, 2.52, 1.4], [5.52, 2.36, 1.43]], [0.22, 0.12, 0.06], RUBBER],
    [[[5.75, 2.62, -1.21], [6.1, 2.64, -1.3], [6.18, 2.5, -1.34], [6.18, 2.34, -1.34]], [0.235, 0.13, 0.065], RUBBER],
  ],
  wipers: [[[0.72, 1.22], [0.28, 1.72], [0.5, 1.5], [0.06, 1.96]], [[-0.6, 1.22], [-0.16, 1.72], [-0.38, 1.5], [0.06, 1.96]]],
  // Higher in its front part, with two slots on each side.
  unit: {
    red: RED, rows: [[-0.3, 0.02, 0.8], [0.15, 0.2, 0.86], [3.5, 0.22, 0.86], [3.85, 0.34, 0.82], [4.95, 0.33, 0.8], [5.4, 0.04, 0.72]], more: 2, edge: [[1, 0], [0.95, 0.7], [0.72, 1]], far: [0.1, 5.1, 0.84], gap: GAP,
    slots: [[0.5, 1.7, 3.19], [2.0, 3.2, 3.2]].map(([a, b, y]) => [[a, y + 0.015, 0.66], [b, y + 0.02, 0.66], [b, y - 0.01, 0.76], [a, y - 0.015, 0.76]]),
  },
  colours(skin) {
    // Cream all over, a blue skirt all along and a red roof edge. In front the blue lies lower, under the panel, and comes up again at the corners with the lamps.
    skin.band(0, SKIRT, BLUE);
    skin.band(ROOF, 9, RED);
    skin.cut('front', whole([...PANEL.slice(2).reverse(), [0.93, SKIRT]].reverse()), CREAM);
    skin.cut('front', both([[0.92, SKIRT - 0.005], [1.3, SKIRT - 0.005], [1.3, 0.875]]), BLUE);
    skin.cut('sides', [[5.3, SKIRT - 0.01], [5.8, SKIRT - 0.01], [5.8, 0.87], [5.62, 0.86]], BLUE);
  },
  mask(skin) {
    skin.cut('front', MASK, BLACK);
  },
  display(skin, number, to) {
    // The number is taller. The place begins where TMN DAGANG begins. A long one goes on towards the sign with the wheelchair, a very long one gets narrower dots.
    const dot = Math.min(0.0108, 1.32 / displayWidth(to, 1)), longer = displayWidth(to, dot) - displayWidth('TMN DAGANG', 0.0108);
    route(skin, 'front', number, '', [0.75, 2.665], { high: 0.22, dot: Math.min(0.027, 0.46 / displayWidth(number, 1)) });
    route(skin, 'front', '', to, [0.16 - longer / 2, 2.705], { high: 0.135, dot, inks: [RED_LED, AMBER] });
  },
  names(skin) {
    // The name: large on the panel in front and on both sides.
    rapidKL(skin, 'front', [0.02, 0.83], 0.215);
    rapidKL(skin, 'left', [0.98, 1.08], 0.225);
    rapidKL(skin, 'right', [-0.26, 1.085], 0.225);
  },
  details(skin) {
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
  },
};

// ---------- the look 'new' ----------

// The front once more, measured on a sharper photo: the right half as [z, y]. The black round the windscreen, above it the window of the display in a red frame, the white panel from its
// upper corner to the middle, the housing of the lamps. BRIM: the red edge of the roof comes a little further down than on the cream bus, TOP: up to here its side is flat.
const BRIM = 2.66, TOP = 2.885;
const SCREEN = whole([[0, 2.545], [1.3, 2.545], [1.3, 1.305], [1.25, 1.262], [1.178, 1.223], [1.015, 1.156], [0.893, 1.097], [0.6, 1.13], [0, 1.155]]);
const WINDOW = whole([[0, TOP], [1.05, TOP], [1.1, 2.862], [1.14, 2.79], [1.167, 2.6], [1.15, 2.574], [0, 2.572]]);
const SHIELD = [[0.893, 1.097], [0.828, 0.988], [0.738, 0.831], [0.69, 0.743], [0.655, 0.69], [0.61, 0.648], [0.55, 0.618], [0.4, 0.6], [0, 0.586]];
const CASE = [[0.834, 0.668], [0.871, 0.751], [0.909, 0.807], [0.956, 0.841], [1.05, 0.867], [1.246, 0.897], [1.243, 0.805], [1.222, 0.732], [1.168, 0.693], [0.985, 0.65], [0.908, 0.673]];
const PAPER = matt(0xb7d3d4), WRITING = matt(0x5d6a72), SHINE = paint(0x4f6fc4), DEEP = paint(0x0c1c4c), CREASE = paint(0x8f1216), PRINT = matt(0xc3c9de);

// The name. Its letters are a little wider than in the kit: 6.2 times as long as a capital letter is high. at: the middle of the line it stands on.
const NAME = { bold: 0.25, slant: 0.25, narrow: 1.57, gap: 0.14 };
function name(skin, where, [a, b], high, [red, blue] = [matt(0xd5231c), matt(0x1d3390)]) {
  if (skin.lod === 2) return;
  const way = where === 'left' || where === 'front' ? -1 : 1, first = wordWidth('rapid', high, NAME) + high * 0.2, half = (first + wordWidth('KL', high, NAME)) / 2;
  skin.lay(where, word(where, 'rapid', [a - way * half, b], high, NAME), red);
  skin.lay(where, word(where, 'KL', [a + way * (first - half), b], high, NAME), blue);
}

const fresh = {
  base: RAPID.blue, rows: [BRIM, TOP], housing: CASE, lamps: [[0.972, 0.747, 0.037, HEAD], [1.1, 0.779, 0.038, HEAD], [1.19, 0.813, 0.026]], plate: 0.43,
  seams: [CREASE, DEEP], flap: -4.48, grille: [-5.66, -4.74, 0.45, 1.14], caps: [[INK, 0.052, 10], [matt(0x17181a), 0.026, 8]],
  // The left one is large and grey and hangs right at the corner.
  mirrors: [
    [[[5.52, 2.32, 1.22], [5.5, 2.29, 1.37], [5.48, 2.1, 1.49]], [0.21, 0.115, 0.06], RUBBER],
    [[[5.62, 2.55, -1.23], [5.83, 2.55, -1.335], [5.85, 2.29, -1.36]], [0.175, 0.1, 0.05], matt(0x2c2f39)],
  ],
  wipers: [[[0.6, 1.24], [0.13, 1.775], [0.15, 1.425], [0.06, 2.12]], [[-0.64, 1.24], [-0.08, 1.76], [-0.17, 1.425], [-0.12, 2.27]]],
  // Shorter than on the cream bus and lower in front. Along its sides run thin grooves, one joint goes across.
  unit: {
    red: RAPID.red, rows: [[-0.75, 0.02, 0.92], [-0.05, 0.335, 0.95], [3.35, 0.335, 0.95], [3.85, 0.02, 0.88]], edge: [[1, 0], [0.93, 0.45], [0.78, 1]], far: [-0.5, 3.65, 0.84], gap: matt(0x7d161a),
    slots: [[0, 3.05, 0.2, 0.26], [0, 3.05, 0.45, 0.51], [0, 3.05, 0.7, 0.76], [3.15, 3.17, 0.04, 0.96]].map(([a, b, low, high]) => {
      const on = (x, t) => [x, 3.143 + 0.184 * t, 0.887 - 0.1425 * t]; // t: from the lower to the upper edge of the slope
      return [on(a, high), on(b, high), on(b, low), on(a, low)];
    }),
  },
  colours(skin) {
    // Red from the edge of the roof on, around the rear window and at the corners in front. The sides from the front: red, white with the name, red, blue; the joints lean back. On the left the
    // second door lies between white and red. The skirt and the bumper are blue, and the blue comes up behind the lamps.
    const lean = (x) => [[x, LINE], [x + 0.63, SKIRT]], field = ([a, b], [c, d]) => [a, b, d, c], front = [[5.7, LINE], [5.7, SKIRT]], door = [[-0.3, LINE], [-0.3, SKIRT]];
    skin.band(BRIM, 9, RAPID.red);
    skin.cut('rear', rect(-1.3, 1.3, 1.6, BRIM), RAPID.red);
    skin.cut('sides', field(lean(3.1), front), RAPID.red);
    skin.cut('left', field(door, lean(3.1)), RAPID.white);
    skin.cut('left', field(lean(-2.82), door), RAPID.red);
    skin.cut('right', field(lean(-0.65), lean(3.1)), RAPID.white);
    skin.cut('right', field(lean(-2.82), lean(-0.65)), RAPID.red);
    skin.cut('left', rect(5.5, 5.75, SKIRT - 0.01, 0.9), RAPID.blue);
    skin.cut('right', [[5.25, SKIRT - 0.01], [5.75, SKIRT - 0.01], [5.75, 0.9], [5.6, 0.9]], RAPID.blue);
    skin.cut('front', both([[0.6, 0.741], [0.871, 0.746], [0.95, 0.8], [1.1, 0.865], [1.22, 0.885], [1.4, 0.9], [1.4, 1.35], [0.6, 1.35]]), RAPID.red);
    skin.cut('front', whole([[0, 1.2], [0.893, 1.2], ...SHIELD]), RAPID.white);
    // A white stroke on the red edge.
    skin.cut('sides', [[1.24, BRIM], [-1.94, BRIM], [-2.17, 2.812], [1.0, 2.812]], RAPID.white);
  },
  mask(skin) {
    skin.cut('front', SCREEN, BLACK);
    skin.cut('front', rect(-1.213, 1.213, 2.545, BRIM + 0.02), RAPID.red);
    skin.cut('front', WINDOW, BLACK);
  },
  display(skin, number, to) {
    // Both are small and stand in one row, the place further to the left as one reads it than its middle. Long ones get narrower dots.
    route(skin, 'front', number, '', [0.61, 2.655], { high: 0.1, dot: Math.min(0.0185, 0.4 / displayWidth(number, 1)) });
    route(skin, 'front', '', to, [-0.235, 2.655], { high: 0.1, dot: Math.min(0.0136, 1.1 / displayWidth(to, 1)), inks: [RED_LED, AMBER] });
  },
  names(skin) {
    name(skin, 'front', [-0.01, 0.846], 0.175);
    name(skin, 'left', [1.5, 1.013], 0.235);
    name(skin, 'right', [1.5, 1.013], 0.235);
  },
  details(skin, number) {
    const box = (...edges) => [edges]; // from, to, lower and upper edge of a small flat thing
    const flat = (where, list, mat, out = 0.003) => skin.lay(where, list.map(([a, b, y0, y1]) => rect(Math.min(a, b), Math.max(a, b), y0, y1)), mat, { out });
    // The front. The gap under the panel, the joints of the bumper and its edges, the rim of the lamps, the small lamps on the roof edge.
    for (const s of [-1, 1]) {
      const on = (points) => points.map(([a, b]) => [s * a, b]);
      line(skin, 'front', on(SHIELD.slice(3)), 0.015, GAP);
      line(skin, 'front', on([[0.834, 0.668], [0.767, 0.55], [0.7, 0.3]]), 0.009, GAP);
      line(skin, 'front', on([[0.74, 0.39], [0.916, 0.42], [1.064, 0.441], [1.1, 0.437], [1.15, 0.398]]), 0.011, SHINE);
      line(skin, 'front', on([[0.77, 0.494], [1.063, 0.535], [1.171, 0.56]]), 0.011, DEEP);
      line(skin, 'front', on([[0.6, 0.705], [0.52, 0.665], [0.4, 0.645], [0, 0.63]]), 0.008, matt(0xa4a8af));
      skin.lay('front', on(grown(CASE, -0.014)), { ...SILVER, hex: 0xa6aaa9 }, { out: 0.005 });
      skin.lay('front', round(s, 2.92, 0.055, 6, 0.02), GAP, { out: 0.008 });
      skin.lay('front', round(s, 2.92, 0.036, 6, 0.011), matt(0xb9b4a8), { out: 0.012 });
    }
    line(skin, 'front', [[-0.42, 0.368], [0.42, 0.368]], 0.01, SHINE);
    skin.lay('front', [[-0.62, 0.757], [0.62, 0.757], [0.54, 0.738], [-0.54, 0.738]], matt(0x9da1a8));
    skin.lay('front', [[-0.055, 1.158], [-0.035, 1.14], [0.035, 1.14], [0.055, 1.158]], GAP);
    skin.lay('front', rect(-0.008, 0.008, 1.32, 2.49), BLACK, { out: 0.006 });
    // The blue sign in its white frame.
    line(skin, 'front', rect(-1.075, -0.865, 2.63, 2.84), 0.014, INK, { closed: true });
    wheelchair(skin, 'front', [-0.97, 2.735], 0.196);
    // Behind the windscreen: the sheet with the stops, two notices and three round ones.
    flat('front', [[-0.838, -0.56, 1.35, 1.75], [-1.15, -1.035, 1.4, 1.6], [0.8, 1.115, 1.37, 1.515]], PAPER);
    flat('front', box(-0.825, -0.62, 1.67, 1.732), matt(0x2a5fae), 0.006);
    flat('front', box(-0.61, -0.57, 1.67, 1.732), matt(0xb0562c), 0.006);
    skin.lay('front', word('front', number, [-0.635, 1.682], 0.037, { bold: 0.2 }), INK, { out: 0.009 });
    flat('front', [[1.625, 0.1], [1.585, 0.17], [1.545, 0.19], [1.505, 0.11], [1.465, 0.15], [1.425, 0.16], [1.385, 0.1]].map(([y, w]) => [-0.61 - w, -0.61, y, y + 0.009]), WRITING, 0.006);
    for (const y of [1.555, 1.478, 1.402]) skin.lay('front', round(-1.182, y, 0.026, 7), INK, { out: 0.006 });

    // Both sides. On the red edge the name and three addresses, each behind a small frame. The kit has no @: a ring with a point in it.
    for (const where of ['left', 'right']) {
      const way = where === 'left' ? -1 : 1, x = (d) => (where === 'left' ? 4.24 : 2.15) + way * d;
      name(skin, where, [5.2, 2.725], 0.107, [INK, INK]);
      for (const [d, at, text] of [[0, 0, 'myrapid.com.my'], [0.85, 0.065, 'myrapid'], [1.43, 0.065, 'AskRapidKL']]) {
        flat(where, box(x(d), x(d + 0.14), 2.724, 2.844), INK);
        flat(where, box(x(d + 0.02), x(d + 0.12), 2.737, 2.831), RAPID.red, 0.006);
        flat(where, box(x(d + 0.05), x(d + 0.09), 2.754, 2.814), INK, 0.009);
        // On the right, where nobody waits, only a bar for each letter.
        if (where === 'right') {
          flat(where, [...(at ? `@${text}` : text)].map((c, i) => [x(d + 0.165 + i * 0.046), x(d + 0.198 + i * 0.046), /[py]/.test(c) ? 2.738 : 2.752, c === '.' ? 2.765 : /[@AKLRdik]/.test(c) ? 2.81 : 2.794]), INK);
          continue;
        }
        if (at) [[0.026, INK, 0.003], [0.017, RAPID.red, 0.006], [0.01, INK, 0.009]].forEach(([r, mat, out]) => skin.lay(where, round(x(d + 0.19), 2.776, r, 6), mat, { out }));
        skin.lay(where, word(where, text, [x(d + 0.16 + at), 2.752], 0.06, { bold: 0.21, narrow: 1.38 }), INK);
      }
      // The fold along the side.
      line(skin, where, [[2.76, 1.012], [where === 'left' ? 0.4 : -0.3, 1.012]], 0.007, matt(0x9a9da3));
    }
    // Low on the skirt: who owns the bus, three black plates with figures, one more line. Nobody can read them, they are bars.
    for (const [where, at] of [['left', 1.79], ['right', -0.26]]) {
      flat(where, [[0.655, 0.33], [0.622, 0.17], [0.59, 0.29], [0.556, 0.345], [0.52, 0.28], [0.367, 0.35]].map(([y, w]) => [at - w, at + w, y - 0.01, y + 0.01]), PRINT);
      flat(where, box(at - 0.36, at + 0.36, 0.4, 0.495), dark(0x2a2d30));
      flat(where, [-0.2, 0.01, 0.22].flatMap((a) => [0.42, 0.464].map((y) => [at + a - 0.06, at + a + 0.06, y - 0.013, y + 0.013])), INK, 0.006);
    }
    // Behind the lamps the warning of the dead corner: a white triangle and white text under it.
    skin.lay('sides', [[5.675, 1.12], [5.745, 1.12], [5.71, 1.182]], INK);
    flat('sides', [[1.085, 1.108, 0.035], [1.05, 1.075, 0.06], [1.024, 1.04, 0.04], [0.99, 1.01, 0.058], [0.968, 0.982, 0.03]].map(([y0, y1, w]) => [5.71 - w, 5.71 + w, y0, y1]), INK);

    // Only on the left: the rails over the doors, the signs on their glass, the number behind the first window, notices, the locks, the white word.
    flat('left', [[4.2, 5.58, 2.628, 2.646], [-1.08, 0.42, 2.628, 2.646]], METAL);
    DOORS.forEach(({ leaves }, i) => leaves.forEach(([a, b]) => {
      const x = (a + b) / 2;
      flat('left', box(x - 0.15, x + 0.15, 2.3, 2.338), matt(0x2a4a94));
      flat('left', box(x - 0.12, x + 0.12, 2.312, 2.326), INK, 0.006);
      skin.lay('left', round(x, 1.94, 0.056, 8), INK);
      skin.lay('left', round(x, 1.94, 0.045, 8), matt(i ? 0xb3262a : 0x2369a8), { out: 0.006 });
      if (i) flat('left', box(x - 0.03, x + 0.03, 1.931, 1.949), INK, 0.009);
    }));
    flat('left', box(2.82, 3.8, 2.265, 2.51), dark(0x191b1e));
    route(skin, 'left', number, '', [3.69, 2.29], { high: 0.075, dot: Math.min(0.0165, 0.21 / displayWidth(number, 1)) });
    flat('left', [[3.31, 3.71, 1.7, 1.995], [2.84, 3.25, 1.875, 1.98], [1.03, 1.38, 1.79, 2.05], [0.86, 1.43, 1.6, 1.7]], PAPER);
    flat('left', [[3.55, 3.66, 1.77, 1.94], [1.21, 1.35, 1.82, 2.02]], matt(0x9a6a45), 0.006);
    flat('left', [[3.35, 3.5, 1.93, 1.945], [3.35, 3.5, 1.88, 1.895], [3.35, 3.46, 1.81, 1.825], [2.95, 3.2, 1.92, 1.94], [1.06, 1.17, 1.95, 1.965], [1.06, 1.17, 1.9, 1.915], [0.92, 1.36, 1.642, 1.657]], WRITING, 0.006);
    wheelchair(skin, 'left', [-1.155, 1.7], 0.15);
    skin.lay('left', round(1.31, 0.83, 0.037, 8), matt(0x4a5057));
    skin.lay('left', round(-4.08, 0.85, 0.028, 6), GAP);
    flat('left', Array.from({ length: 9 }, (_, i) => [-3.23 + i * 0.128, -3.13 + i * 0.128, 1.515, 1.612]), matt(0xc4c8ca));
    line(skin, 'left', [[4.13, 1.012], [3.74, 1.012]], 0.007, CREASE);
    line(skin, 'left', [[-1.08, 1.012], [-2.4, 1.012]], 0.007, CREASE);
    line(skin, 'left', [[-3.36, 0.96], [-4.48, 0.96]], 0.008, DEEP);
  },
  // The left mirror hangs with a grey neck on a bright post; beside the post a small round one that shows the driver the ground before the bus.
  more(pen) {
    pen.tube(matt(0x55595e), [5.85, 2.3, -1.36], [5.85, 2.375, -1.36], 0.075, 0.036, 6, false);
    pen.tube(METAL, [5.872, 2.37, -1.368], [5.865, 2.54, -1.352], 0.013, 0.013, 4, false);
    pen.pod(RUBBER, -1.288, [[5.9, 2.43, 0.05, 0.066], [5.918, 2.43, 0.05, 0.066]], 8, 0.9);
    pen.look(matt(0x5b6d84), round(-1.288, 2.43, 0.057, 8, 0.042).map(([z, y]) => [5.921, y, z]), [1, 0.3, 0]);
  },
};
const LOOKS = { cream, new: fresh };

export const scania = {
  id: 'scania', name: 'Rapid KL bus in the older cream colours, Scania K-series', length: 12, width: 2.52, height: 3.34, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR,
  colors: [[0xffffff, 1]], leans: false, eye: { x: 4.6, y: 1.9, z: 0.62 }, make: bus,
};

// The same bus with the paint and the front of 2026.
export const scanianew = { ...scania, id: 'scanianew', name: 'Rapid KL bus in the newer colours, Scania K-series', make: (pen, lod, how) => bus(pen, lod, { look: 'new', ...how }) };
