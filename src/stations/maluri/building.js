// The building of Entrance C over the long escalator to the LRT, only numbers: for its outside (link.js), the hall of glass in it (glasshall.js), the
// covered way that begins there (bridge.js) and the planner (src/transit/walks/maluri.js). Where they are from: docs/places/maluri.md.
// It has its own axes: a runs from its north-west end to the south-east, parallel to Jalan Cheras, and c from the road side to the covered way
// (west-south-west). Metres, from its eastern corner at the road.

import { toWorld } from '../../../shared/station.js';

const ORIGIN = [1740.7, 3729.2], A = [0.5395, 0.8419], C = [-0.8419, 0.5395];
export const world = (a, c) => [ORIGIN[0] + A[0] * a + C[0] * c, ORIGIN[1] + A[1] * a + C[1] * c];
export const inverse = ([x, z]) => [(x - ORIGIN[0]) * A[0] + (z - ORIGIN[1]) * A[1], (x - ORIGIN[0]) * C[0] + (z - ORIGIN[1]) * C[1]];
export const inFrame = (f, [x, z]) => { const dx = x - f.x, dz = z - f.z; return [dx * f.tx + dz * f.tz, dz * f.tx - dx * f.tz]; }; // a place of the world, in the frame of a piece of the way

// The outline of the map: across, in the north-west part and in the south-east part. Along: where the wide part begins, where the high part with the
// dark walls ends and the glass one begins, and the south-east end.
export const NARROW = 11.1, WIDE = 15.95;
export const STEP = 33.5, TOWER = 48, END = 61.2;

// The hall of glass goes from the head of the escalator, still in the high part, to the south-east end.
export const HIGH = 4.7, ROOF = HIGH + 0.45; // its ceiling and the top of its roof, over its floor
export const BAR = 3.1; // the beam across its panes
export const LINING = 0.5; // so thick is the wall along the road: the white panels of the hall stand this far behind its dark face
export const RAIL = 0.34; // so far before the panes stand the rails
export const STAND = 0.46; // and so far from the panes of the covered way people are held by its rail

// The way out to the covered way has a white frame: so far it stands before the panes, and so high is the band over it.
export const DEEP = 0.5, BAND = 4;
// Beside it, on the side of the escalator, a column of the building leans towards it: from where to where along the wall, at the floor and at the ceiling.
export const COLUMN = { foot: [48.65, 50.05], top: [49.75, 50.75] };

// Where the covered way goes out through the wall: from where to where along it stand the panes of the covered way, the hole there is in the wall, and
// the height of the lower edge of that hole and of its upper one. held: the two places, [a, c], where its rails begin, some centimetres behind the wall.
export function opening(bridge) {
  const [a0, c0] = inverse(toWorld(bridge.frame, 0, 0)), [a1, c1] = inverse(toWorld(bridge.frame, 1, 0)), lean = (a1 - a0) / (c1 - c0);
  const reach = (more, behind = 0) => [-1, 1].map((k) => a0 + lean * (WIDE + behind - c0) + (k * (bridge.half + more)) / Math.abs(c1 - c0));
  return { way: reach(0), held: reach(-STAND, 0.08).map((a) => [a, WIDE + 0.08]), hole: reach(0.45), sill: bridge.y - 0.85, lintel: bridge.y + bridge.high + 0.55 };
}

// The rectangle in the frame of a piece of the way in which this hall lies, from the start of the piece on: [u from, to, v from, to].
export function hallBox(frame) {
  const [a0] = inverse([frame.x, frame.z]), at = [[a0, 0], [END, 0], [END, WIDE], [a0, WIDE]].map((p) => inFrame(frame, world(...p)));
  const [us, vs] = [0, 1].map((k) => at.map((p) => p[k]));
  return [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
}
