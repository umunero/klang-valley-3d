// The cranks that wind down the windows of the rear doors of the first Proton Saga by hand. Those of the front doors have a motor, with two switches between the seats.
// On the photos only the near end of one is seen, low beside the front seat: dark plastic with ridges, pointing forward and a little up while the window is shut. Its length, its knob and the way it turns follow other cars of that time.
// Each crank is a part of its own that turns on its door, see uCrank in movingcar.js. Only sagacabin.js draws them. Places are those of the car, for the right door; the left one is its mirror image.

import { add, unit } from './carshapes.js';
import { hardOf } from './cabinpaint.js';
import { around } from './sagalight.js';
import { LEFT, TURN, Twin, loft, turned } from './shaping.js';

const ARM = hardOf(0x332f2c), SOOT = hardOf(0x1c1d1f), DARK = hardOf(0x242221);

export const AXLE = [-0.302, 0.69], LONG = 0.09, TURNS = 3.5; // TURNS: for the whole way of the window
export const KNOB = [AXLE[0] + LONG * Math.cos(0.35), AXLE[1] + LONG * Math.sin(0.35)];

// The arm at some places, from its broad end over the axle to the knob: how far along, half its width, how far its back is from the door, how thick it is. It bends a little towards the seats.
const LINE = [[-0.0172, 0.0098, 0.0118, 0.0052], [-0.016, 0.0121, 0.0104, 0.0076], [-0.012, 0.013, 0.0098, 0.0086], [0.006, 0.0131, 0.0098, 0.0086], [0.024, 0.0121, 0.012, 0.0082], [0.046, 0.0107, 0.0166, 0.0076], [0.068, 0.0098, 0.02, 0.0072], [0.088, 0.0093, 0.0212, 0.007], [0.0965, 0.0078, 0.0214, 0.0067], [0.1012, 0.0048, 0.0218, 0.0056]];
const FORM = [[-0.86, 0], [0.86, 0], [1, 0.24], [1, 0.64], [0.9, 0.92], [0.72, 1], [0.52, 1], [0.36, 0.76], [0, 0.7], [-0.36, 0.76], [-0.52, 1], [-0.72, 1], [-0.9, 0.92], [-1, 0.64], [-1, 0.24]]; // across it: two ridges with a hollow between them
const GRIP = [[0.0032, 0.0074, 0], [0.0044, 0.0096, 0.4], [0.0072, 0.011, 1], [0.0145, 0.0115, 1], [0.021, 0.0108, 1], [0.0246, 0.0092, 0.5], [0.0262, 0.0064, 0], [0.0267, 0, 0]], FLUTES = 22; // the knob: how far from the arm, how thick, how deep its flutes are

export function cranks({ out, joints, wall, BONE, LOOSE }) {
  joints.crank = { axle: AXLE, turns: TURNS };
  const z = wall(AXLE[0]), way = unit([KNOB[0] - AXLE[0], KNOB[1] - AXLE[1], 0]), across = [-way[1], way[0], 0], { dim } = out;
  const at = (along, side, far) => add(add([AXLE[0], AXLE[1], z - far], way, along), across, side);
  // Around what the points of a piece turn: the axle, or for the knob its own pin
  const turning = ([x, y]) => new Twin({ get dim() { return out.dim; }, part: (kind) => out.part(kind, x, y) }, LOOSE.crankRight, LOOSE.crankLeft);
  out.dim = around(at(0.03, 0, 0.03), 0.02);
  turned(new Twin(out, BONE.door + 2, BONE.door + 3), SOOT, at(0, 0, 0.002), LEFT, [[0, 0.0238], [0.0024, 0.0238], [0.0042, 0.0226], [0.0054, 0.0196], [0.0056, 0.0145], [0.0042, 0.0132], [0.0042, 0]], 26, 0);
  const arm = turning(AXLE), rings = LINE.map(([s, wide, far, thick]) => FORM.map(([a, h]) => at(s, a * wide, far + h * thick))), end = ([s, , far, thick]) => FORM.map(() => at(s, 0, far + thick / 2));
  turned(arm, DARK, at(0, 0, 0.004), LEFT, [[0, 0.0112], [0.008, 0.0112]], 16, 0);
  loft(arm, ARM, [end(LINE[0]), ...rings, end(LINE.at(-1))]);
  const knob = turning(KNOB), foot = LINE.at(-3)[2] + LINE.at(-3)[3] * 0.72;
  turned(knob, DARK, at(LONG, 0, foot), LEFT, [[0, 0.0056], [0.004, 0.0056]], 12, 0);
  loft(knob, ARM, GRIP.map(([far, r, deep]) => Array.from({ length: FLUTES }, (_, i) => { const t = (i / FLUTES) * TURN, thick = r * (1 - 0.055 * deep * (i % 2)); return at(LONG + Math.cos(t) * thick, Math.sin(t) * thick, foot + far); })));
  out.dim = dim;
}
