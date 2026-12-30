// The roof of the first Proton Saga from inside, for the car whose parts move: its lining, the sun visors, the lamp and the grips over the doors. Only sagacabin.js loads this.

import { K } from './carshapes.js';
import { hardOf, hideOf } from './cabinpaint.js';
import { RIGHT, bar, edge, panel, pebble, plane, spline } from './shaping.js';

const DARK = hideOf(0x292827), CREAM = hideOf(0xaeaeac), LINING = hideOf(0x9f9f9d); // the pillars, the sun visors, the roof
const SOOT = hardOf(0x1c1c1e), MILK = hardOf(0xd9d7cc), STEEL = { hex: 0xaeb1b1, kind: K.cast };

export function roof(pen) {
  // The sun visors lie at the lining, each on a rod at its front edge
  for (const s of [-1, 1]) {
    const on = plane([0.2, 1.2975, s * 0.2475], RIGHT, [-0.147, 0.028, 0]);
    pebble(pen, CREAM, on, panel(-0.15, 0.15, -0.075, 0.075, 0.024, { n: 5, across: 4, up: 2 }), [[0.016, -0.0068], [0.005, -0.0062], [0.0012, -0.0036], [0, 0], [0.0012, 0.0036], [0.005, 0.0062], [0.016, 0.0068]], { back: true });
    bar(pen, STEEL, [on(-0.158, -0.0695, 0), on(0.158, -0.0695, 0)], 0.0036, { n: 8, ends: true });
    for (const u of [-0.159, 0.159]) pebble(pen, SOOT, on, panel(u - 0.008, u + 0.008, -0.081, -0.058, 0.004, { n: 3 }), [[0, -0.022], [0, 0.002], ...edge(0.0025, 0.006, 2)]);
  }
  // The lamp
  const at = plane([-0.15, 1.3505, 0], RIGHT, [-1, 0, 0]);
  pebble(pen, CREAM, at, panel(-0.056, 0.056, -0.034, 0.034, 0.012, { n: 4 }), [[0, 0], [0, 0.006], ...edge(0.004, 0.0125, 2)]);
  pebble(pen, MILK, at, panel(-0.042, 0.042, -0.0245, 0.0245, 0.009, { n: 4 }), [[0, 0.011], [0, 0.0165], ...edge(0.005, 0.0225, 3)]);
  // A grip over three doors. Its ends are in the lining, right beside the seal of the opening. high, lean: where they are, and how the edge of the roof goes there
  const grip = (x, s, high, lean) => {
    const to = (dx, down, inside) => [x + dx, high + lean * dx - down, s * (0.4125 - inside)];
    bar(pen, CREAM, spline([to(-0.092, 0, 0), to(-0.084, 0.012, 0.007), to(-0.062, 0.0225, 0.014), to(0, 0.0245, 0.0155), to(0.062, 0.0225, 0.014), to(0.084, 0.012, 0.007), to(0.092, 0, 0)], 2), (i) => 0.0074 + 0.0016 * Math.sin((i / 12) * Math.PI), { n: 10 });
  };
  grip(0.02, -1, 1.3255, -0.05);
  for (const s of [-1, 1]) grip(-0.5, s, 1.3325, 0.003);
}

// ---------- around the windows ----------

// What lies between the windows on the inside. m: the middle of a piece of it. Only the roof has its light lining; the pillars and the frames of the doors are dark.
export const ROOF = 1.285, border = (m, bone, BONE) => (bone >= BONE.door && bone < BONE.door + 2 && m[0] > 0.1 && (m[0] > 0.76 || m[1] > 0.862) ? SOOT : bone >= BONE.door && bone < BONE.door + 4 ? DARK : m[1] < ROOF ? DARK : LINING);
