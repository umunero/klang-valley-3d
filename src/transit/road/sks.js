// The bus that Rapid KL hires from SKS since June 2024: Sksbus SA12-300, 12 m, two doors on the left, red roof, white sides, blue below and at the rear.
// Measured on one sharp photo from the front left, with the front door open: a camera was laid over it, so the wheelbase (5.9 m) and the heights come from that and from no source.
// Here the doors are closed. Guessed because no photo shows it: the right side (the colours and windows of the left one without doors), the rear, the top of the roof behind what
// is seen from the road, the right mirror, the inside behind the windows. The words on the display cannot be read on the photo: they are those of route 851, which this bus ran.

import { K } from '../../life/carshapes.js';
import {
  HEAD, LEFT, METAL, RED_LED, RIGHT, RUBBER, STOP, TAIL, arch, beside, busCap, cockpit, dark, doorBars, doors, hatched, inside, lamp, line, matt, mirror, paint, plate, rapidKL, room, route, tinted, wheels, wiper,
} from './fittings.js';
import { Skin, both, rect, round, stroke, whole } from './skin.js';

const FRONT = 3.35, REAR = -2.55, R = 0.485, HALF = 1.26; // the axles, the wheels and half the width
const SKIRT = 0.75, LINE = 1.47, TOP = 2.62; // the top of the blue skirt, the lower and the upper edge of the windows; above them all is red

const WHITE = paint(0xdcdfe3), BLUE = paint(0x14208c), RED = paint(0xb21708), INK = matt(0xeeefef), BLUE_INK = matt(0x25327f);
const REFLECTOR = { ...HEAD, hex: 0x4d5458 };
const BLACK = dark(), GAP = matt(0x1a1c1f), SEAM = matt(0x8e9398), CLEAR = tinted(0x141b1f, 0.26), DOOR = tinted(0x12181c, 0.42), SMOKE = tinted(0x10161a, 0.6);

// The front, its right half: [z, y]. The one big windscreen in its black edge; outside of it the thin red line, and behind that all black up to one curve; the pointed
// corner window, the blue below, the almond of dark glass with the lamps.
const MASK = [[0, 2.74], [0.6, 2.725], [0.83, 2.695], [0.945, 2.66], [0.955, 2.55], [0.94, 2.29], [0.905, 1.8], [0.865, 1.24], [0.75, 1.15], [0.4, 1.115], [0, 1.11]];
const GLASS = [[0.012, 2.67], [0.58, 2.655], [0.79, 2.6], [0.87, 2.42], [0.89, 2.05], [0.86, 1.65], [0.82, 1.32], [0.012, 1.28]];
const BEHIND = [[0.87, 1.23], [1.3, 1.23], [1.3, 2.7], [1.17, 2.7], [1.1, 2.675], [1.04, 2.59], [1.005, 2.42], [0.975, 2.15], [0.92, 1.7]];
const EDGE = [[0.87, 1.22], [0.925, 1.8], [0.96, 2.29], [0.978, 2.55], [0.984, 2.72]]; // the middle of the red line
const CORNER = [[0.92, 1.26], [1.22, 1.26], [1.18, 2.11], [1.13, 2.17], [1.02, 2.17], [0.985, 2.0], [0.95, 1.65]];
const LOW = [[0, 0.85], [0.45, 0.87], [0.9, 0.975], [1.3, 1.05]];
const HOUSING = [[0.4, 0.815], [0.52, 0.87], [0.815, 0.95], [1.155, 1.005], [1.11, 0.905], [1.0, 0.817], [0.82, 0.773], [0.52, 0.76]];

const DOORS = [{ from: 4.4, to: 5.52, leaves: [[4.49, 4.91], [5.01, 5.43]] }, { from: -1.63, to: -0.51, leaves: [[-1.54, -1.12], [-1.02, -0.6]] }];
// What one sees through: [rear end, front end, lower edge]. The first window and those at the rear have a black part below.
const PANES = {
  left: [[2.62, 4.27, 1.8], [1.1, 2.51, 1.5], [-0.42, 1.0, 1.5], [-3.02, -1.7, 1.82], [-4.45, -3.11, 1.82], [-5.55, -4.54, 1.82]],
  right: [[4.4, 5.45, 1.5], [2.62, 4.27, 1.8], [1.1, 2.51, 1.5], [-0.42, 1.0, 1.5], [-1.62, -0.52, 1.5], [-3.02, -1.7, 1.82], [-4.45, -3.11, 1.82], [-5.55, -4.54, 1.82]],
};

function bus(pen, lod) {
  const near = !lod, out = near ? 0.008 : 0.02;
  // The front is tall and round: it lies back more and more towards the top, and its corners are wide curves.
  const skin = new Skin({
    ends: [-6, 6],
    // Further away a few heights less.
    side: (near ? [[0.35, 1.235], [0.5, 1.25], [1.0, HALF], [LINE, HALF], [2.1, 1.25], [TOP, 1.23], [2.76, 1.195], [2.86, 1.13], [2.93, 1.01], [2.965, 0.82]] : [[0.35, 1.235], [0.5, 1.25], [1.0, HALF], [2.1, 1.25], [TOP, 1.23], [2.86, 1.13], [2.965, 0.82]]),
    nose: [[0.35, 0.07], [0.45, 0], [1.1, 0.01], [LINE, 0.035], [2.1, 0.12], [2.45, 0.22], [TOP, 0.32], [2.76, 0.43], [2.86, 0.54], [2.965, 0.8]],
    tail: [[0.35, 0.22], [0.55, 0.07], [1.0, 0], [2.1, 0.02], [TOP, 0.12], [2.86, 0.27], [2.965, 0.5]],
    front: near ? [[0, 0], [0.45, 0.026], [0.8, 0.085], [1.0, 0.15], [1.13, 0.22], [1.21, 0.3], [HALF, 0.42]] : [[0, 0], [0.8, 0.08], [1.13, 0.2], [HALF, 0.38]],
    rear: [[0, 0], [0.75, 0.018], [1.08, 0.08], [1.2, 0.16], [HALF, 0.3]],
    crown: 0.02,
  }, WHITE, lod);

  // White, a blue skirt, a red roof. The blue takes the whole lower side at the rear, with a slanted edge, and in front it lies in a curve under the name.
  skin.band(0, SKIRT, BLUE);
  skin.band(TOP, 9, RED);
  for (const where of ['left', 'right']) skin.cut(where, [[-6.2, 0.2], [-2.75, 0.2], [-2.75, 1.1], [-3.24, LINE], [-6.2, LINE]], BLUE);
  skin.cut('rear', rect(-1.3, 1.3, SKIRT - 0.01, LINE), BLUE);
  skin.cut('front', whole([...LOW, [1.3, 0.2], [0, 0.2]]), BLUE);
  if (near) skin.cut('sides', [[5.45, SKIRT - 0.01], [5.7, SKIRT - 0.01], [5.7, 1.033], [5.58, 1.043], [5.45, 1.052]], BLUE);

  // The windows: one black band. Above the front door and in front of it the black goes up to the red in one line.
  skin.cut('sides', rect(-6.2, 5.45, LINE, TOP), BLACK);
  skin.cut('left', rect(4.36, 5.4, TOP - 0.01, 2.7), BLACK);
  for (const where of ['left', 'right']) skin.cut(where, [[5.3, 1.23], [6.2, 1.23], [6.2, 2.2], [5.72, 2.45], [5.55, 2.62], [5.3, 2.7]], BLACK);
  // The front corners after the sides, so that nothing paints over the red line: black behind it, the windscreen before it, the line, the corner windows.
  skin.cut('front', both(BEHIND), BLACK);
  skin.cut('front', whole(MASK), BLACK);
  skin.cut('front', [...stroke(EDGE, 0.048), ...stroke(EDGE.map(([z, y]) => [-z, y]), 0.048)], RED);
  skin.cut('front', both(CORNER), BLACK);
  skin.cut('rear', rect(-1.3, 1.3, LINE - 0.005, TOP + 0.01), BLACK);
  if (near) {
    skin.cut('front', whole(GLASS), CLEAR);
    skin.cut('front', both([[0.955, 1.29], [1.195, 1.29], [1.155, 2.09], [1.12, 2.14], [1.035, 2.14], [1.005, 1.98], [0.978, 1.66]]), SMOKE);
    for (const side of ['left', 'right']) skin.cut(side, PANES[side].map(([a, b, low]) => rect(a, b, low, 2.56, 0.05, 2)), SMOKE);
  }
  doors(skin, 'left', DOORS, { low: 0.4, high: 2.5, glass: [0.54, 2.4], pane: near ? DOOR : null });
  for (const x of [FRONT, REAR]) skin.cut('sides', arch(x, R, { up: 0.075, wide: 0.09, low: 0.3, steps: [14, 8, 6][lod] }), near ? null : GAP);

  // The white strip that leans in the red near the rear.
  for (const where of ['left', 'right']) skin.cut(where, [[-4.02, TOP], [-2.73, TOP], [-2.87, 2.9], [-4.16, 2.9]], WHITE);

  // The display high behind the glass.
  route(skin, 'front', '851', '', [0.31, 2.475], { high: 0.11, dot: 0.012 });
  route(skin, 'front', '', 'KOMP MAHKAMAH', [-0.24, 2.475], { high: 0.11, dot: 0.0108, inks: [RED_LED, RED_LED] });
  if (near) route(skin, 'rear', '851', '', [0, 2.25], { high: 0.2, dot: 0.025 });

  // The lamps: a long almond of dark glass with two tips. In it from the inside: a yellow lamp, two dark round reflectors, a small orange one.
  for (const s of [-1, 1]) {
    skin.lay('front', HOUSING.map(([a, b]) => [s * a, b]), dark(0x20252a));
    if (lod < 2) {
      for (const [a, b] of [[0.826, 0.858], [0.955, 0.872]]) lamp(skin, 'front', s * a, b, 0.054, REFLECTOR, { ring: near ? { hex: 0x5a6065, kind: K.metal } : null, n: near ? 12 : 6, out: out + 0.002 });
      lamp(skin, 'front', s * 1.085, 0.917, 0.03, s > 0 ? RIGHT : LEFT, { ring: null, n: near ? 10 : 6, out: out + 0.002 });
    } else skin.lay('front', round(s * 0.9, 0.87, 0.1, 6, 0.04), REFLECTOR, { uv: 'box', out: 0.035 });
    if (near) skin.lay('front', round(s * 0.666, 0.828, 0.045, 10), matt(0xd8b418), { out: 0.012 });
    // The rear.
    if (lod < 2) skin.lay('rear', s > 0 ? rect(1.03, 1.18, 0.8, 1.45, 0.05, 2) : rect(-1.18, -1.03, 0.8, 1.45, 0.05, 2), dark(0x1b1d20));
    for (const [y, mat] of [[1.34, TAIL], [1.18, STOP], [1.02, s > 0 ? RIGHT : LEFT], [0.88, METAL]]) if (lod < 2 || y > 1.1) lamp(skin, 'rear', s * 1.105, y, 0.058, mat, { ring: null, n: near ? 10 : 6, out });
    if (lod < 2) hatched(skin, ...(s > 0 ? [0.42, 1.04] : [-1.04, -0.42]), 0.55, 0.68);
  }
  skin.lay('rear', rect(-0.09, 0.09, 2.68, 2.76), STOP, { out: 0.03 });
  skin.lay('front', [[0.4, 0.49], [0.32, 0.61], [-0.2, 0.61], [-0.3, 0.49]], dark(0x0b0c0e), { out: 0.008 });
  plate(skin, 'front', 'JNU 6087', [0.05, 0.548], { high: 0.105, wide: 0.45, out: 0.012 });
  plate(skin, 'rear', 'JNU 6087', [0, 0.82], { high: 0.13, wide: 0.52 });

  // The name: large in front and on both sides, small and white on the red above the front door and at the rear end.
  rapidKL(skin, 'front', [0.09, 0.915], 0.175);
  rapidKL(skin, 'left', [0.36, 1.13], 0.225);
  rapidKL(skin, 'right', [0.36, 1.13], 0.225);

  if (near) {
    for (const where of ['left', 'right']) {
      const way = where === 'left' ? -1 : 1;
      rapidKL(skin, where, [4.15, 2.72], 0.1, INK);
      rapidKL(skin, where, [-5.34, 2.66], 0.07, INK);
      // The addresses in the middle of the red: a ring and a line of text each.
      for (const [x, long] of [[-0.14, 0.5], [-0.98, 0.3], [-1.55, 0.34]]) {
        skin.lay(where, round(x, 2.74, 0.055, 10), INK);
        skin.lay(where, round(x, 2.74, 0.033, 8), RED, { out: 0.006 });
        const from = way < 0 ? x - 0.09 : x + 0.09 - (where === 'right' ? 0 : long);
        line(skin, where, [[from, 2.74], [from + way * long, 2.74]], 0.035, matt(0xd8b6b8));
      }
      // The line of the company below its name, too small to read: a dash for every word.
      const at = where === 'left' ? 0.22 : 0.5;
      for (const [a0, a1, b] of [[-0.55, -0.02, 1.01], [0.03, 0.2, 1.01], [0.25, 0.52, 1.01], [0.02, 0.29, 0.915], [0.33, 0.42, 0.915], [0.46, 0.55, 0.915]]) line(skin, where, [[at + way * a0, b], [at + way * a1, b]], 0.034, BLUE_INK);
      // The white text of the owner with the black box, low on the skirt.
      const box = where === 'left' ? 2.0 : -1.2;
      for (let i = 0; i < 4; i++) line(skin, where, [[box - 0.3 + (i === 0 ? 0 : 0.05), 0.725 - i * 0.04], [box + 0.3 - (i === 3 ? 0.1 : 0.02), 0.725 - i * 0.04]], 0.013, INK);
      skin.lay(where, rect(box - 0.33, box + 0.33, 0.45, 0.57), dark(0x141619));
      for (const [a, b] of [[-0.22, 0.538], [-0.22, 0.484], [0.21, 0.538], [0.21, 0.484]]) line(skin, where, [[box + a - 0.055, b], [box + a + 0.055, b]], 0.03, INK, { out: 0.006 });
      // The seams of the white panels and the amber lamps.
      line(skin, where, [[2.51, LINE], [2.51, 0.4]], 0.009, SEAM);
      line(skin, where, [[4.3, 1.11], [2.51, 1.14]], 0.009, SEAM);
      line(skin, where, [[-1.7, 1.11], [-2.75, 1.11]], 0.009, SEAM);
      for (const [x, y] of [[3.72, 1.0], [-1.86, 0.6], [-5.75, 0.8]]) skin.lay(where, rect(x - 0.06, x + 0.06, y - 0.035, y + 0.035, 0.012, 1), matt(0xd8801c), { out: 0.012 });
      // The thin black frames that split the lower, black part of the windows.
      for (const x of [-3.06, -4.5]) line(skin, where, [[x, LINE + 0.02], [x, 1.8]], 0.016, matt(0x2c3034), { out: 0.006 });
    }
    // The display of the route that hangs inside the first window.
    skin.lay('left', rect(3.0, 4.15, 1.83, 2.06), dark(0x17191c), { out: 0.006 });
    route(skin, 'left', '851', 'MAHKAMAH', [3.575, 1.885], { high: 0.12, dot: 0.0115, inks: [RED_LED, RED_LED], gap: 6 });
    // The wheel arches have a black edge.
    for (const x of [FRONT, REAR]) line(skin, 'sides', Array.from({ length: 11 }, (_, i) => [x + Math.cos((i / 10) * Math.PI) * (R + 0.115), R + Math.sin((i / 10) * Math.PI) * (R + 0.1)]), 0.06, GAP);
    // The grille of the engine on the left, a flap on the right, the gaps of the flaps in the blue.
    skin.lay('left', rect(-5.27, -4.6, 0.62, 1.32, 0.05, 2), dark(0x10193f));
    for (let y = 0.68; y < 1.29; y += 0.068) line(skin, 'left', [[-5.22, y], [-4.65, y]], 0.022, matt(0x05070f), { out: 0.006 });
    line(skin, 'right', [[-5.4, 1.3], [-4.3, 1.3], [-4.3, 0.55], [-5.4, 0.55], [-5.4, 1.3]], 0.01, GAP);
    for (const x of [-3.55, -4.45, -5.4]) line(skin, 'left', [[x, x < -5 ? LINE : 1.05], [x, 0.45]], 0.009, GAP);
    // The warning of the blind spot at the corner before the front door.
    skin.lay('front', [[-1.12, 0.93], [-1.22, 0.93], [-1.17, 1.01]], matt(0xc81c18), { out: 0.008 });
    for (let i = 0; i < 3; i++) line(skin, 'front', [[-1.14, 0.885 - i * 0.035], [-1.21, 0.885 - i * 0.035]], 0.009, INK);
    // The two vents of the bumper.
    for (const s of [-1, 1]) line(skin, 'front', [[s * 1.12, 0.62], [s * 0.93, 0.57], [s * 0.8, 0.45]], 0.022, GAP);
    line(skin, 'front', [[-1.19, 0.73], [-0.7, 0.66], [0, 0.645], [0.7, 0.66], [1.19, 0.73]], 0.008, matt(0x0b1150));
    // The darker field of the display at the top of the windscreen, the small lamps on the red above it.
    skin.lay('front', rect(-0.73, 0.46, 2.41, 2.65, 0.02, 1), dark(0x14181c), { out: 0.004 });
    for (const s of [-1, 1]) skin.lay('front', round(s * 0.72, 2.815, 0.055, 8, 0.025), { hex: 0xaab0b4, kind: K.metal }, { out: 0.012 });
    // The rear: the flap of the engine with its slots.
    line(skin, 'rear', [[-0.92, 0.95], [-0.92, 1.45], [0.92, 1.45], [0.92, 0.95], [-0.92, 0.95]], 0.012, GAP);
    for (let i = 0; i < 4; i++) skin.lay('rear', rect(-0.5, 0.5, 1.05 + i * 0.08, 1.09 + i * 0.08), GAP);
  }
  skin.draw(pen, { lining: near ? inside(0xeef2f4) : null });

  roofBox(pen, lod);
  pen.face(GAP, [...skin.floor].reverse().map(([x, , z]) => [x, 0.37, beside(z)]), [0, -1, 0]);
  wheels(pen, lod, { skin, axles: [[FRONT, true, false], [REAR, false, true]], r: R, tyre: 0.28, wide: 1.23, cap: busCap(0x8d9296), up: 0.075, low: 0.36 });
  if (lod < 2) {
    // The mirrors: on the left it hangs low on an arm in front of the corner, on the right further back, beside the window of the driver.
    mirror(pen, [[5.66, 2.28, -1.2], [6.1, 2.29, -1.29], [6.33, 2.23, -1.31], [6.33, 2.11, -1.31]], [0.2, 0.115, 0.065], RUBBER, near);
    mirror(pen, [[5.46, 2.3, 1.2], [5.22, 2.28, 1.4], [5.15, 2.16, 1.45]], [0.21, 0.12, 0.06], RUBBER, near);
  }
  if (!near) return;
  wiper(pen, skin, [-0.62, 1.17], [0.3, 1.34], [-0.12, 1.36], [0.82, 1.33]);
  wiper(pen, skin, [0.88, 1.2], [0.6, 1.42], [0.82, 1.3], [0.36, 1.52]);
  doorBars(pen, DOORS, -1.15);
  // Inside: low in front, higher behind the second door. Seats beside a wheel stand on its box.
  const seats = [[2.1, 1, 0], [1.3, 1, 0], [3.0, 1, 0.42], [2.05, -1, 0], [1.25, -1, 0], [0.45, 1, 0], [-4.9, 1, 0.42], [-4.9, -1, 0.42]];
  for (const x of [-2.35, -3.15, -3.95]) for (const s of [-1, 1]) seats.push([x, s, 0.42]);
  room(pen, { from: -5.5, to: 5.2, half: HALF, floor: 0.42, ceiling: 2.6, seats, steps: [[-5.5, -1.75, 0.8]], poles: [[4.32, -0.6], [2.75, -0.55], [1.05, -0.6], [1.05, 0.45], [-0.43, -0.6], [-1.72, -0.55], [-3.1, 0.34]], straps: 8, rail: 0xd8b52a, tone: 0xc4c7c6, seatColor: 0x2c4a78 });
  cockpit(pen, { x: 4.6, z: 0.6, floor: 0.55, front: 5.55, half: 1.1, room: 0.42 });
}

// The long flat box on the roof, with rounded ends.
function roofBox(pen, lod) {
  if (lod === 2) { pen.box(RED, -1.0, 3.75, 2.94, 3.16, -0.78, 0.78, 'xXYzZ'); return; }
  // [x, the top, half the width]
  const all = [[-1.15, 2.98, 0.72], [-0.9, 3.15, 0.8], [3.55, 3.17, 0.8], [3.9, 2.98, 0.72]];
  pen.skin(RED, all.map(([x, y, w]) => [[x, 2.93, -w], [x, y - 0.06, -w * 0.97], [x, y, -w * 0.86], [x, y, w * 0.86], [x, y - 0.06, w * 0.97], [x, 2.93, w]]), { caps: false, closed: false });
}

export const sks = {
  id: 'sks', name: 'Rapid KL bus of SKS, Sksbus SA12-300', length: 12, width: 2.52, height: 3.17, radius: R, front: FRONT, rear: REAR, wheelbase: FRONT - REAR,
  colors: [[0xffffff, 1]], leans: false, eye: { x: 4.6, y: 1.9, z: 0.6 }, make: bus,
};
