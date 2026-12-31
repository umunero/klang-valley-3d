// The cranks that wind down the windows of the rear doors of the first Proton Saga by hand. Those of the front doors have a motor, with two switches between the seats.
// Place, length and shape follow photos of a restored one from 1990: a flat arm with a raised field, and a flat round knob with fine ribs, pointing forward and up while the window is shut. How often it turns, and which way, follows other cars of that time.
// Each crank is a part of its own that turns on its door, see uCrank in movingcar.js. Only sagacabin.js draws them. Places are those of the car, for the right door; the left one is its mirror image.

import { add, mix, soft, unit } from './carshapes.js';
import { hardOf } from './cabinpaint.js';
import { around } from './sagalight.js';
import { LEFT, TURN, Twin, loft, panel, pebble, turned } from './shaping.js';

const ARM = hardOf(0x302c2a), SOOT = hardOf(0x131415), DARK = hardOf(0x242221);

const LEAN = 0.55;
export const AXLE = [-0.3878, 0.6437], LONG = 0.082, TURNS = 3.5; // TURNS: for the whole way of the window
export const KNOB = [AXLE[0] + LONG * Math.cos(LEAN), AXLE[1] + LONG * Math.sin(LEAN)];

// The arm at some places, from its broad end over the axle to the knob: how far along, half its width, how far its back is from the door, how thick it is
const LINE = [[-0.0139, 0.0072, 0.0172, 0.0052], [-0.0131, 0.0098, 0.0155, 0.0082], [-0.0106, 0.0118, 0.0146, 0.0098], [-0.005, 0.0129, 0.0142, 0.0104], [0.006, 0.0129, 0.0145, 0.0102], [0.025, 0.0119, 0.017, 0.0094], [0.05, 0.0102, 0.0212, 0.0082], [0.072, 0.0089, 0.0242, 0.0074], [0.084, 0.0082, 0.0254, 0.007], [0.09, 0.0066, 0.0259, 0.0064], [0.0928, 0.0042, 0.0264, 0.0054]];
const FORM = [[-0.82, 0], [0.82, 0], [0.97, 0.16], [1, 0.42], [0.985, 0.74], [0.92, 0.92], [0.8, 1], [0, 1.03], [-0.8, 1], [-0.92, 0.92], [-0.985, 0.74], [-1, 0.42], [-0.97, 0.16]]; // across it: flat, with round edges
const GRIP = [[0.0026, 0.0066, 0], [0.0034, 0.0115, 0.3], [0.0048, 0.0141, 1], [0.0078, 0.0147, 1], [0.0132, 0.0146, 1], [0.0149, 0.014, 0.6], [0.0158, 0.0124, 0], [0.0161, 0.0104, 0], [0.0158, 0.0052, 0], [0.0157, 0, 0]], RIBS = 34; // the knob: how far from the arm, how thick, how deep its ribs are

export function cranks({ out, joints, wall, BONE, LOOSE }) {
  joints.crank = { axle: AXLE, turns: TURNS };
  const z = wall(AXLE[0]), way = unit([KNOB[0] - AXLE[0], KNOB[1] - AXLE[1], 0]), across = [-way[1], way[0], 0], { dim } = out;
  const at = (along, side, far) => add(add([AXLE[0], AXLE[1], z - far], way, along), across, side);
  // Around what the points of a piece turn: the axle, or for the knob its own pin
  const turning = ([x, y]) => new Twin({ get dim() { return out.dim; }, part: (kind) => out.part(kind, x, y) }, LOOSE.crankRight, LOOSE.crankLeft);
  out.dim = around(at(0.03, 0, 0.03), 0.02);
  turned(new Twin(out, BONE.door + 2, BONE.door + 3), SOOT, at(0, 0, 0.002), LEFT, [[0, 0.0176], [0.0034, 0.0176], [0.0046, 0.0166], [0.0046, 0]], 24, 0);
  const arm = turning(AXLE), rings = LINE.map(([s, wide, far, thick]) => FORM.map(([a, h]) => at(s, a * wide, far + h * thick))), end = ([s, , far, thick]) => FORM.map(() => at(s, 0, far + thick / 2));
  // The hub, thick and round, behind the broad end
  turned(arm, ARM, at(0, 0, 0.0048), LEFT, [[0, 0.0132], [0.0008, 0.0139], [0.0082, 0.0139], [0.0102, 0.0128], [0.0108, 0.0112]], 22, 0);
  loft(arm, ARM, [end(LINE[0]), ...rings, end(LINE.at(-1))]);
  // The raised field on it
  const back = (s) => { let i = 1; while (i < LINE.length - 1 && LINE[i][0] < s) i++; const [a, b] = [LINE[i - 1], LINE[i]], t = (s - a[0]) / (b[0] - a[0]); return mix(a[2] + a[3], b[2] + b[3], t); };
  pebble(arm, ARM, (s, side, h) => at(s, side * mix(1, 0.82, soft(0, 0.05, s)), back(s) + h), panel(-0.0072, 0.0535, -0.0088, 0.0088, 0.0026, { n: 2, across: 3 }), [[0, -0.0004], [0.0002, 0.0009], [0.001, 0.0016]]);
  const knob = turning(KNOB), foot = back(LONG) - 0.0022;
  turned(knob, DARK, at(LONG, 0, foot), LEFT, [[0, 0.0058], [0.005, 0.0058]], 14, 0);
  loft(knob, ARM, GRIP.map(([far, r, deep]) => Array.from({ length: RIBS }, (_, i) => { const t = (i / RIBS) * TURN, thick = r * (1 - 0.035 * deep * (i % 2)); return at(LONG + Math.cos(t) * thick, Math.sin(t) * thick, foot + far); })));
  out.dim = dim;
}
