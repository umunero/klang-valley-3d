// The passage between Pintu D and Lot 10, 7.3 m from wall to wall: its floor of pink granite in slabs of 0.6 m, with dark stone along the house of the
// entrance, before its high floor and between its steps and its ramp. As the owner approved it in plan 6 (26 December 2026), measured in two photos of
// 2017 and in two of the owner, see chapter 13 of docs/handover/bukitbintang.md. The floor goes on into the bay before the door of Lot 10, without a
// step (lot10door.js). In the frame of the entrance, as in pintud.js: x towards the monorail, z towards the road.

import { KIND } from '../../world/build.js';
import { DOWN, UP, area, flat, mix } from '../../world/fronts.js';
import { standing } from '../parts.js';
import { TURN } from './lot10.js';
import { AT, BAY, DOOR } from './lot10door.js';

export { AT };
const PINK = 0xe3bfa8, SHADED = 0x967e6f, DARK = 0x6a6865, STUDS = 0x8f9392, MATT = { night: 0.3, lit: 0.03 }; // with a little light of its own a floor does not mirror the blue sky
const SIDE = -2.28, FACE = -3.8; // the long wall of the house, the front of its high floor
const LONG = [-26.1, 14.6], UPTO = 0.025; // from the end of Lot 10 to the end of the house, and how high the slabs lie over the ground
// Dark stone, [x, x, z, z]: two strips, one slab wide, along the house and before the high floor and the ramp. And at the foot of the steps.
const NEAR = -3, FAR = -4.6, STRIPS = [[-1, LONG[1], NEAR, SIDE], [-22, -1, FAR, FACE]], FIELDS = [[-1.7, -1, FACE, SIDE], [-13.8, -9.4, FACE, SIDE]];
const FEET = [[-1.25, -0.95], [-9.85, -9.55]]; // studs of steel at the foot of the steps

// The wall of Lot 10 from its end towards Pavilion to the end of the passage, in the frame of the entrance.
export const WALL = (() => {
  const c = Math.cos(AT.a), s = Math.sin(AT.a), all = TURN.map(([x, z]) => [c * (x - AT.x) + s * (z - AT.z), c * (z - AT.z) - s * (x - AT.x)]), end = LONG[1], out = [];
  for (const [i, p] of all.entries()) {
    if (p[0] > end) { const [x, z] = all[i - 1]; return [...out, [end, z + ((p[1] - z) * (end - x)) / (p[0] - x)]]; }
    out.push(p);
  }
  return out;
})();

// The house of the map is open there, from x to x and back to z: `through` in shared/stations.js. And where the way in begins behind the door.
const HOLE = [-13.4, 3.7, -24], IN = BAY.door - 1;
const wallAt = (x) => { const i = WALL.findIndex((p) => p[0] > x), [a, c] = [WALL[i - 1], WALL[i]]; return [x, mix(a[1], c[1], (x - a[0]) / (c[0] - a[0]))]; };

export function passage(t) {
  standing(t, AT.x, 0, AT.z, AT.a, ({ b, at }) => {
    const high = (up) => (x, z) => t.ground(...at(x, z)) + up, floor = high(UPTO);
    const lay = (ring) => area(b, ring, floor, UP), piece = (x0, x1, z0, z1) => lay([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
    b.use(PINK, KIND.tile, MATT);
    // The bay has the same corners along the wall: otherwise the dark ground would shine through in a fine line.
    const [x0, x1] = LONG, [d0, d1] = DOOR, edge = [wallAt(HOLE[0]), WALL[1], WALL[2], wallAt(HOLE[1])];
    lay([[x0, FAR], WALL[0], ...edge, ...WALL.slice(3), [x1, NEAR], [-1, NEAR], [-1, FAR]]);
    piece(x0, -22, FAR, SIDE);
    piece(-22, -20, FACE, SIDE);
    // Weak devices draw no shadows. There the stone in the bay and behind the door is darker, with as much light of its own.
    if (t.plain) b.use(SHADED, KIND.tile, { night: 0.75, lit: 0.075 });
    lay([...edge, [HOLE[1], IN], [d1, IN], [d0, IN], [HOLE[0], IN]]);
    // Behind the door of Lot 10 the lamps are always on. The floor mirrors them in lines across the second number of a place on it: along the way.
    b.roofed = true;
    b.use(...(t.plain ? [SHADED, KIND.tile, { night: 1, lit: 0.75 }] : [PINK, KIND.tile, { night: 0.5, lit: 0.3 }]));
    b.face([[d0, HOLE[2]], [d0, IN], [d1, IN], [d1, HOLE[2]]].map(([x, z]) => [x, floor(x, z), z]), null, [[HOLE[2], d0], [IN, d0], [IN, d1], [HOLE[2], d1]].map(([z, x]) => [z, x + 4.8]));
    b.roofed = false;
    b.use(DARK, KIND.tile, MATT);
    for (const [a, c, d, e] of STRIPS) b.face([[a, d], [a, e], [c, e], [c, d]].map(([x, z]) => [x, floor(x, z), z]), null, [[a, 0], [a, 0.6], [c, 0.6], [c, 0]]);
    for (const f of FIELDS) piece(...f);
    b.use(STUDS, KIND.bumps, { night: 0.7 });
    for (const [a, c] of FEET) b.face([[a, -3.4], [a, -2.45], [c, -2.45], [c, -3.4]].map(([x, z]) => [x, high(UPTO + 0.006)(x, z), z]));
    // Plates inside Lot 10 that nobody sees, beside the bay and behind it. Their shadow keeps a line of sun from shining through the foot of the wall onto the slabs.
    b.use(DARK);
    for (const line of [[WALL[0], wallAt(HOLE[0])], [wallAt(HOLE[1]), ...WALL.slice(3)], [[HOLE[0], HOLE[2]], [HOLE[1], HOLE[2]]]]) {
      for (let i = 1; i < line.length; i++) flat(b, [line[i - 1], line[i], [line[i][0], line[i][1] - 3], [line[i - 1][0], line[i - 1][1] - 3]].map(([x, z]) => [x, high(1.5)(x, z), z]), DOWN);
    }
  });
}
