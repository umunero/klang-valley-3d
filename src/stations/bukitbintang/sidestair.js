// The stair right behind the gates on the side of Lot 10, from the ticket hall of the MRT station Bukit Bintang down to platform 1: three
// flights with two landings, white walls around them, glass beside the lowest flight, and the board over its foot. The places are in
// plan.js (SIDE_STAIR, SIDE_OPENING), measured in films, see docs/places/bukitbintang-mrt.md. The walls that begin on the platform are
// drawn there, white() in platforms.js. Nothing here needs three.js.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { lay, stairs } from '../hall/flights.js';
import { GLASS } from '../parts.js';
import { CEILINGS, FLOORS, PLATFORM, RED, SIDE_OPENING, SIDE_STAIR } from './plan.js';

const LIT = 0.84, WHITE = 0xdcdcd8, STONE = 0xa9a7a2, LAMP = 0xfff8ea;
const HALL = FLOORS.hall, FOOT = FLOORS.upper, LOWEST = FOOT + CEILINGS.upper, ROOF = SIDE_STAIR.roof;
const [low, middle, high] = SIDE_STAIR.flights, [turn, head] = SIDE_STAIR.landings;

// The lines its walls stand on. Along the platforms: the far end of the lower landing, where that begins, the edge of the hall's floor over
// it, and both sides of the way in from the hall. Across them: the wall at the back, both sides of the wall between the two long flights,
// and the wall before the platform.
const [END, , BACK, FRONT] = turn, TOP = low.top, [[EDGE]] = SIDE_OPENING.hall, [NEAR, FAR] = head;
const BETWEEN = [middle.at + middle.wide / 2, low.at - low.wide / 2], BEGIN = SIDE_OPENING.ceiling[1][0];
export const SIDE_WALLS = { top: TOP, begin: BEGIN, between: BETWEEN[1], front: FRONT + 0.02, roof: ROOF }; // for the platform

const lie = ({ along, foot, top, at, wide, low: y0, high: y1, steps }) => ({ foot: along === 'u' ? [foot, at] : [at, foot], top: along === 'u' ? [top, at] : [at, top], y0, y1, wide, steps });
const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

// hall: the walls of the hall over it, { color, lit, joint }.
export function* sideStair(t, hall) {
  const { b, own = b } = t;
  for (const [i, flight] of [low, middle, high].entries()) yield* stairs(t, { ...lie(flight), shut: !i });
  glass(t, low);
  // The landings, the lower one round the end of the wall between the flights.
  b.use(STONE, KIND.stone, { lit: LIT });
  for (const [y, ...ring] of [[low.high, ...box(...turn)], [low.high, ...box(TOP, middle.foot, BACK, BETWEEN[0])], [middle.high, ...box(...head)]]) {
    flat(b, ring.map(([u, v]) => [u, y, v]), UP);
    t.floor(ring.map(([u, v]) => [u, y, v]));
  }
  yield;
  // White panels from a to c, both [u, v], between two heights, that look towards `to`. Their joints go on from those in the hall above.
  const s = 0.9 / hall.joint, wall = ([u0, v0], [u1, v1], y0, y1, [du, dv], off = 0) => {
    const along = ([u, v]) => (dv ? u - EDGE : BETWEEN[0] - v), ends = [[u0, v0], [u1, v1]];
    const at = ([u, v], y) => [u + du * off, y, v + dv * off];
    flat(own, [at(ends[0], y0), at(ends[1], y0), at(ends[1], y1), at(ends[0], y1)], [du, 0, dv], [[ends[0], y0], [ends[1], y0], [ends[1], y1], [ends[0], y1]].map(([p, y]) => [along(p), (y - HALL) * s]));
  };
  const down = low.high - 0.1, over = LOWEST + 0.4, inner = FRONT - 0.05, SOUTH = [0, -1], NORTH = [0, 1], WEST = [1, 0], EAST = [-1, 0];
  own.use(WHITE, KIND.panel, { lit: LIT });
  wall([END, BACK], [EDGE, BACK], down, ROOF, NORTH);
  wall([EDGE, BACK], [FAR, BACK], down, HALL, NORTH);
  wall([END, BACK], [END, FRONT], down, ROOF, WEST);
  wall([END, inner], [TOP, inner], down, ROOF, SOUTH);
  wall([TOP, inner], [BEGIN, inner], LOWEST, ROOF, SOUTH);
  wall([BEGIN, BETWEEN[1]], [BEGIN, inner], LOWEST, ROOF, EAST);
  wall([TOP, inner], [TOP, SIDE_WALLS.front], down, LOWEST, WEST);
  wall([TOP, BETWEEN[0]], [EDGE, BETWEEN[0]], down, ROOF, SOUTH);
  wall([EDGE, BETWEEN[0]], [BEGIN, BETWEEN[0]], down, HALL, SOUTH);
  wall([BEGIN, BETWEEN[0]], [NEAR, BETWEEN[0]], over, HALL, SOUTH);
  wall([TOP, BETWEEN[0]], [TOP, BETWEEN[1]], down, ROOF, EAST);
  wall([FAR, BACK], [FAR, FRONT], middle.high - 0.1, HALL, EAST);
  wall([NEAR, BETWEEN[0]], [NEAR, FRONT], middle.high - 0.1, HALL, WEST);
  // The walls of the hall go on over the opening without their black foot: a strip before it. Below the long wall one sees the edge of the floor.
  own.use(hall.color, KIND.panel, { lit: hall.lit });
  wall([EDGE, BACK], [FAR, BACK], HALL - 0.03, HALL + 0.26, NORTH, 0.02);
  wall([EDGE, BACK], [EDGE, BETWEEN[0]], HALL - 0.03, HALL + 0.26, WEST, 0.02);
  own.use(WHITE, KIND.panel, { lit: LIT });
  wall([EDGE, BACK], [EDGE, BETWEEN[0]], ROOF, HALL, WEST, 0.01);
  // The ceiling below the floor of the hall, with a line of light over the landing.
  b.use(0xc9c7c1, KIND.panel, { lit: 0.6 });
  for (const ring of [box(END, EDGE + 0.02, BACK, FRONT), box(EDGE + 0.02, BEGIN, BETWEEN[1], FRONT)]) flat(b, ring.map(([u, v]) => [u, ROOF, v]), DOWN);
  b.use(LAMP, 0, { glow: 0.95 }).box((END + TOP) / 2 - 0.05, (END + TOP) / 2 + 0.05, ROOF - 0.03, ROOF, BACK + 0.6, FRONT - 0.6, 'yxXzZ');
  yield;
  // What stops people, and the camera behind them.
  for (const [u0, v0, u1, v1, lo, hi] of [
    [END, BACK, FAR, BACK, down, HALL], [END, BACK, END, FRONT, down, ROOF], [EDGE, BACK, EDGE, BETWEEN[0], ROOF, HALL],
    [PLATFORM.u0, FRONT, TOP, FRONT, FOOT, ROOF], [TOP, FRONT, BEGIN, FRONT, LOWEST, ROOF], [BEGIN, BETWEEN[1], BEGIN, FRONT, LOWEST, ROOF],
    [TOP, BETWEEN[1], BEGIN, BETWEEN[1], FOOT, ROOF], [BEGIN, BETWEEN[1], BEGIN, RED, FOOT, LOWEST],
    [TOP, BETWEEN[0], BEGIN, BETWEEN[0], down, HALL], [BEGIN, BETWEEN[0], NEAR, BETWEEN[0], over, HALL], [TOP, BETWEEN[0], TOP, BETWEEN[1], down, ROOF],
    [FAR, BACK, FAR, FRONT, middle.high, HALL], [NEAR, BETWEEN[0], NEAR, FRONT, middle.high, HALL],
  ]) t.wall(u0, v0, u1, v1, lo - 0.3, hi);
}

// Glass below the handrail, on the side where one looks out over the platform.
function glass({ g }, flight) {
  const f = lay(lie(flight)), q = 0.09 - flight.wide / 2, n = 3, from = -f.deep / 2, to = f.long + f.deep / 2, on = (s, h) => { const [u, v] = f.place(s, q); return [u, f.at(s) + h, v]; };
  g.use(GLASS, KIND.glass, { glow: 0.03, lit: LIT });
  for (let i = 0; i < n; i++) { const [s, e] = [i, i + 1].map((k) => from + ((to - from) * k) / n); g.face([on(s + 0.03, 0.2), on(e - 0.03, 0.2), on(e - 0.03, 0.88), on(s + 0.03, 0.88)]); }
}
