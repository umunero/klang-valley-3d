// The stairs from one platform of the MRT station Bukit Bintang to the other, all but their steps, which are in concourse.js: the black ceiling with
// lamps below both halves, the closed space with a door where that gets too low, the landing where they turn round, on the edge of a white beam,
// railings of glass and steel, the wall between both halves, and the ceiling over the upper one, which has a lane of its own beside the red wall.
// Measured in two films, see docs/places/bukitbintang-mrt.md. Nothing here needs three.js.
//
// s: metres along a half from its foot, as in ../hall/flights.js. Heights are metres above the lower rails.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { lay } from '../hall/flights.js';
import { DOORS, GAP, HIGH, ROOM, TONE, slope } from './kit.js';
import { CEILINGS, FLOORS, OPENINGS, RED, SHAFT, STAIRS } from './plan.js';
import { BARS, down, railing } from './shaft.js';
import { FOOT, HEAD, end, joints, lamp, sheet } from './steel.js';

const BLACK = 0x1b1b1c, DARK = 0x0c0c0d, PALE = 0xb8b8b2, WHITE = 0xdedcd6, CREAM = 0xcdc9c2, STEEL = 0xa9aaa8, STONE = 0xa9a7a2, TILE = 0xa5a29c, BAND = 0x857f78;
const DEEP = 0.75, HIDE = 0.3; // from the steps to the black ceiling below them, and to where the steel at their sides begins that concourse.js does not draw
export const OVER = 1.9; // so high over the platform the black ceiling begins. There stands a wall with a door, 1.78 m high: so low it is in the film
const DOOR = 1.78, TRIM = 0.27; // TRIM: the steel edge of a floor
const { middle: MIDDLE, upper: UPPER } = FLOORS, UNDER = FLOORS.lower + CEILINGS.lower, DIM = SHAFT.dark; // the low ceiling of platform 2, and the floor of platform 1 from below

const [ONE, TWO] = STAIRS.halves;
const [one, two] = STAIRS.halves.map((h) => lay({ foot: [h.foot, h.v], top: [h.top, h.v], y0: FLOORS[h.low], y1: FLOORS[h.high], steps: h.steps, flights: h.flights, rest: STAIRS.rest }));
const last = one.ramps.at(-1), CLIMB = (last.y1 - last.y0) / (last.b - last.a);
export const STOP = last.a + (FLOORS[ONE.low] + OVER + DEEP - last.y0) / CLIMB; // that wall stands so far from the foot
const [U0, U1, , SIDE] = STAIRS.landing, [LANE, WALL] = STAIRS.wall, NEAR = TWO.v + TWO.wide / 2, FAR = TWO.v - TWO.wide / 2;
const [[OPEN]] = OPENINGS.upper[0], [[HEAD0], [HEAD1]] = OPENINGS.upper[1], INNER = SHAFT.u0 + 0.8; // the opening of the shaft, that over the head of the stairs, and where the high middle ends beside the red wall

// The black ceiling below the upper half, at u. The wall between both halves stands on the landing, and from there on it hangs down to that.
const below = (u) => two.at(TWO.foot - u) - DEEP, TURN = TWO.foot - two.ramps[0].a, BENDS = two.bends.map((s) => TWO.foot - s);
let MEETS = U0; // from here on to the east the slanted ceiling lies lower than that
while (slope(MEETS) + GAP > below(MEETS)) MEETS -= 0.01;
const between = (a, c, ...more) => [a, c, ...[...BENDS, ...more].filter((u) => u > Math.min(a, c) + 0.01 && u < Math.max(a, c) - 0.01)].sort((p, q) => q - p); // where something along the upper half is cut

export function* stairs(k) {
  yield* first(k);
  yield* second(k);
  yield* wall(k);
  yield* lane(k);
  landing(k);
  yield;
  rails(k);
  head(k);
  yield;
}

// The first half, from platform 2 up to the landing
function* first(k) {
  const { b } = k, f = one, F = f.y0, q = { ...k, F }, u = (s) => ONE.foot + s, v0 = ONE.v - ONE.wide / 2 - 0.005, v1 = ONE.v + ONE.wide / 2 + 0.005; // just before the sides of its steps
  const [ramp] = f.ramps, high = MIDDLE - DEEP, y = (s) => last.y0 + (s - last.a) * CLIMB - DEEP; // the black ceiling is one slope, the wall stands a little before the second flight
  end(q, [u(STOP), v1 + 0.015], [u(STOP), v0], [[0.06], [0.76, 'door', DOOR]], OVER);
  // The side of the closed space towards the red wall, up to the steel beside the steps
  const begin = (up) => ramp.a + ((up + HIDE) * (ramp.b - ramp.a)) / (ramp.y1 - ramp.y0), line = [begin(FOOT), ramp.b, STOP];
  b.use(TONE.skirt, KIND.glass, { lit: 0.6 });
  flat(b, [[u(begin(0)), F, v0], [u(STOP), F, v0], [u(STOP), F + FOOT, v0], [u(line[0]), F + FOOT, v0]], ROOM);
  for (let i = 1; i < line.length; i++) {
    const [s, e] = [line[i - 1], line[i]], ring = [[u(s), F + FOOT, v0], [u(e), F + FOOT, v0], [u(e), f.at(e) - HIDE, v0], [u(s), f.at(s) - HIDE, v0]];
    sheet(q, i === 1 ? ring.slice(0, 3) : ring, ROOM, { same: i > 1 });
  }
  for (const v of [v0, v1]) k.wall(u(ramp.b - 0.6), v, u(STOP), v, F - 0.3, F + HEAD);
  yield;
  for (const [v, to] of [[v0, ROOM], [v1, DOORS]]) for (const [s, e] of [[STOP, last.a], [last.a, last.b]]) sheet(k, [[u(s), y(s), v], [u(e), y(e), v], [u(e), f.at(e) - HIDE, v], [u(s), f.at(s) - HIDE, v]], to, { same: s > STOP });
  b.use(BLACK, KIND.paint, { lit: 0.6 });
  flat(b, [[u(STOP), y(STOP), v0], [u(last.b), y(last.b), v0], [u(last.b), y(last.b), v1], [u(STOP), y(STOP), v1]], DOWN);
  // Below the landing it goes on up to the beam.
  const beam = HIGH.beams[0][0];
  k.ceiling(u(last.b), beam, v0, v1, high).ceiling(U0, beam, NEAR, v0, high).ceiling(TURN, beam, RED, NEAR, high);
  for (const s of [STOP + 1.8, STOP + 4.2]) lamp(k, u(s), y(s), ONE.v, CLIMB);
  // The steel at the sides of the landing
  sheet(k, [[u(last.b), high, v1], [beam, high, v1], [beam, MIDDLE, v1], [u(last.b), MIDDLE, v1]], DOORS);
  sheet(k, [[U0, high, NEAR], [TURN, high, NEAR], [U0, below(U0), NEAR]], ROOM);
  sheet(k, [[U0, high, NEAR], [U0, high, v0], [U0, below(U0), v0], [U0, below(U0), NEAR]], [-1, 0, 0]);
  sheet(k, [[TURN, high, RED], [TURN, high, FAR], [TURN, MIDDLE, FAR], [TURN, MIDDLE, RED]], [-1, 0, 0]);
  yield;
}

// The upper half is black below as well, up to where the high middle ends. Beside it one sees the lower side of the wall between both halves.
function* second(k) {
  const { b } = k, v0 = FAR - 0.005, cuts = between(TURN, INNER, U0, MEETS), parts = cuts.slice(1).map((q, i) => [cuts[i], q]), up = (u) => below(u) + DEEP - HIDE;
  const piece = (p, q, a, c) => [[p, below(p), a], [q, below(q), a], [q, below(q), c], [p, below(p), c]];
  b.use(BLACK, KIND.paint, { lit: 0.6 });
  for (const [p, q] of parts) flat(b, piece(p, q, v0, NEAR), DOWN);
  parts.forEach(([p, q], i) => sheet(k, [[p, below(p), v0], [q, below(q), v0], [q, up(q), v0], [p, up(p), v0]], ROOM, { same: i > 0 }));
  parts.filter(([, q]) => q < U0).forEach(([p, q], i) => sheet(k, piece(p, q, NEAR, p > MEETS ? WALL : LANE), DOWN, { same: i > 0 }));
  for (const u of [-7.9, -10.9, -13.9]) lamp(k, u, below(u), TWO.v, (below(u + 0.1) - below(u - 0.1)) / 0.2);
  yield;
}

// The wall between both halves goes up to the ceilings: steel towards the lower one and the escalator beside that, white towards the upper one.
function* wall(k) {
  const { b, lit } = k, foot = (u, on) => (on ? MIDDLE : below(u)), top = (u) => slope(u) + GAP, face = (p, q, v, y0, y1, to) => [[p, y0[0], v], [q, y0[1], v], [q, y1[1], v], [p, y1[0], v]];
  const seams = [-7.7, -9.57], steel = between(OPEN, MEETS, U0, ...seams);
  for (let i = 1; i < steel.length; i++) {
    const [p, q] = [steel[i - 1], steel[i]], on = q >= U0;
    sheet(k, face(p, q, WALL, [foot(p, on), foot(q, on)], [top(p), top(q)]), DOORS, { same: i > 1 && !seams.includes(p) });
  }
  joints(k, () => { for (const u of seams) flat(b, face(u - 0.006, u + 0.006, WALL + 0.002, [below(u), below(u)], [top(u - 0.006), top(u + 0.006)]), DOORS); });
  b.use(PALE, KIND.paint, { lit });
  k.across(OPEN, MIDDLE, SHAFT.high, LANE, WALL, 1);
  k.wall(U0, WALL, OPEN, WALL, MIDDLE - 0.3, MIDDLE + HEAD);
  k.wall(OPEN, WALL, OPEN, LANE, MIDDLE - 0.3, MIDDLE + HEAD);
  k.wall(OPEN, LANE, U0, LANE, MIDDLE - 0.3, MIDDLE + HEAD);
  yield;
  b.use(WHITE, KIND.paint, { lit });
  const white = between(OPEN, SHAFT.u0, U0, MEETS, SHAFT.lane, HEAD1);
  for (let i = 1; i < white.length; i++) {
    const [p, q] = [white[i - 1], white[i]], y = q >= SHAFT.lane ? SHAFT.high + GAP : q >= HEAD1 ? DIM : UPPER - TRIM, low = p <= MEETS ? [top(p), top(q)] : [foot(p, q >= U0), foot(q, q >= U0)];
    flat(b, face(p, q, LANE, low, [y, y]), ROOM);
  }
  k.along(HEAD0, SHAFT.u0, UPPER - 3.2, UPPER - TRIM, LANE, ROOM);
  // Nobody looks down between the walls and the steps.
  b.use(STEEL, KIND.steel, { lit });
  const steps = between(TURN, HEAD0), y = (u) => below(u) + DEEP + 0.13;
  for (let i = 1; i < steps.length; i++) for (const [v0, v1] of [[NEAR - 0.01, LANE], [RED, FAR + 0.01]]) { const [p, q] = [steps[i - 1], steps[i]]; flat(b, [[p, y(p), v0], [q, y(q), v0], [q, y(q), v1], [p, y(p), v1]], UP); }
  yield;
}

// What is over the upper half, between that wall and the red one. At its foot the ceiling is flat: three rows of pale panels, a black gap at both sides,
// two lamps. Behind that it is dark, up to the floor of platform 1.
function* lane(k) {
  const { b, lit } = k, { high, lane: ends, u0 } = SHAFT, far = RED + 0.23, near = LANE - 0.1;
  b.use(CREAM, KIND.paint, { lit });
  k.ceiling(ends, OPEN, far, near, high);
  k.joints(CREAM, KIND.paint, 0.1, () => {
    for (const s of [1, 2]) { const v = far + ((near - far) * s) / 3; k.ceiling(ends, OPEN, v - 0.005, v + 0.005, high - 0.003); }
    k.ceiling(-7.665, -7.655, far, near, high - 0.003);
  });
  for (const u of [-7.1, -9.9]) down(k, u, high, (far + near) / 2);
  b.use(DARK, KIND.plain, { lit: 0.3 });
  k.ceiling(ends, OPEN, RED, far, high + GAP).along(ends, OPEN, high, high + GAP, far, ROOM);
  k.ceiling(ends, OPEN, near, LANE, high + GAP).along(ends, OPEN, high, high + GAP, near, DOORS);
  k.across(OPEN - 0.002, high, high + GAP, RED, LANE, -1).across(ends + 0.002, high, high + GAP, RED, LANE, 1);
  k.across(ends, high, DIM, RED, LANE, -1).ceiling(HEAD1, ends, RED, LANE, DIM);
  yield;
  // At its eastern end stands a wall of the grey tiles of the slanted ceilings, below it a slanted band leads down to the low ceiling.
  const y = UNDER + 1.25, top = high - 0.1, sides = [RED + 0.4, RED + 1.3];
  b.use(TILE, KIND.paint, { lit });
  k.across(INNER, y, top, RED, LANE, 1);
  k.joints(TILE, KIND.paint, 1.4, () => {
    for (let h = y + 1; h < top - 0.2; h += 1) k.across(INNER + 0.003, h - 0.01, h + 0.01, RED, LANE, 1);
    for (const v of sides) k.across(INNER + 0.003, y, top, v - 0.025, v + 0.025, 1);
  });
  b.use(BAND, KIND.paint, { lit });
  const band = (v0, v1, off = 0) => flat(b, [[u0 + off, UNDER, v0], [u0 + off, UNDER, v1], [INNER + off, y, v1], [INNER + off, y, v0]], [1, -0.6, 0]);
  band(RED, LANE);
  k.joints(BAND, KIND.paint, 0.3, () => { for (const v of sides) band(v - 0.005, v + 0.005, 0.004); });
  down(k, u0 + 0.4, UNDER + 0.625, (RED + LANE) / 2);
  b.use(WHITE, KIND.paint, { lit });
  k.across(HEAD1, DIM, UPPER - TRIM, RED, LANE, -1);
  // The edge of the floor of platform 1 round the opening
  b.use(STEEL, KIND.steel, { lit });
  k.along(HEAD0, HEAD1, UPPER - TRIM, UPPER, LANE, ROOM).across(HEAD1, UPPER - TRIM, UPPER, RED, LANE, -1);
  k.across(HEAD0 - 0.005, UPPER - TRIM, UPPER, RED, LANE, 1); // just behind the last step
  yield;
}

// Half way up the stairs turn round. From the foot of the second half on the landing is only as wide as the first one.
function landing(k) {
  const { b, lit } = k;
  b.use(STONE, KIND.stone, { lit });
  for (const place of [[TWO.foot, U1, RED, SIDE + 0.007], [U0, TWO.foot, NEAR, SIDE + 0.007]]) { // over the edge of the steel beside it
    k.floor(...place, MIDDLE);
    k.stand(...place, MIDDLE);
  }
  k.wall(TWO.foot, RED, U1, RED, MIDDLE - 0.3, MIDDLE + HEAD); // the red wall, up to the first step of the second half
}

// Glass with a flat rail on it, and two round ones to hold on to on the side of the steps. On the landing it is higher and stands on the edge of the beam. The
// upper half has walls at both sides and only the round ones.
const HOLD = [[0.93, 0.1, 0.021], [0.6, 0.1, 0.021]], AROUND = [[0.97, 0.09, 0.021], [0.67, 0.09, 0.021]], BARE = HOLD.map(([h, , r]) => [h, 0, r]);
function rails(k) {
  const run = (h, f, v, side, how) => {
    const to = Math.sign(h.top - h.foot), from = f.ramps[0].a, till = f.ramps.at(-1).b, line = [from, ...f.bends.filter((s) => s > from + 0.01 && s < till - 0.01), till];
    for (let i = 1; i < line.length; i++) railing(k, [h.foot + to * line[i - 1], v], [h.foot + to * line[i], v], f.at(line[i - 1]), side, { ...how, to: f.at(line[i]), inset: 0.05, last: i === line.length - 1, wall: false });
  };
  const glass = { glass: [0.16, 1.24], bars: HOLD, high: 1.16 }, bare = { glass: null, bars: BARE, high: 0.93 };
  run(ONE, one, ONE.v - ONE.wide / 2 + 0.06, 1, glass);
  run(ONE, one, SIDE - 0.06, -1, glass);
  run(TWO, two, NEAR - 0.1, 1, bare);
  run(TWO, two, FAR + 0.2, 1, bare); // before the plates of the red wall that stand out
  const front = HIGH.beams[0][1] - 0.07, parapet = HIGH.beam[1] - MIDDLE;
  railing(k, [front, RED + 0.33], [front, SIDE - 0.06], MIDDLE, 1, { glass: [parapet, 1.34], bars: AROUND, foot: parapet, high: 1.26, every: 1.3, turn: [0, -1] });
  railing(k, [front, SIDE - 0.06], [ONE.foot + one.ramps.at(-1).b, SIDE - 0.06], MIDDLE, 1, { glass: [0.02, 1.34], bars: AROUND, high: 1.26, every: 1.3, turn: [-1, 0] });
}

// At the head of the stairs the round rails go on round the end of the glass to those of the platform. At the red wall they end in a loop. [P]
function head(k) {
  const { b, g, plain, lit } = k, pane = STAIRS.wall[0] + 0.06, out = pane + BARS[0][1], u = HEAD0 - BARS[0][1], till = TWO.foot - two.ramps.at(-1).b, inner = NEAR - 0.1, loop = FAR + 0.2;
  const pipe = (from, to, r = 0.021) => b.tube(from, to, r, r, plain ? 4 : 8, !plain);
  b.use(STEEL, KIND.steel, { lit });
  for (const [h] of plain ? BARE.slice(0, 1) : BARE) {
    pipe([u - 0.021, UPPER + h, inner], [till, UPPER + h, inner]);
    pipe([u, UPPER + h, inner - 0.021], [u, UPPER + h, out + 0.021]);
    if (!plain) pipe([u - 0.021, UPPER + h, loop], [till, UPPER + h, loop]);
  }
  if (plain) return;
  pipe([u - 0.021, UPPER + BARE[1][0], out], [HEAD0 + 0.35, UPPER + BARE[1][0], out]);
  pipe([u, UPPER + BARE[1][0], loop], [u, UPPER + BARE[0][0], loop]);
  pipe([u, UPPER + BARS[1][0], inner], [u, UPPER + BARS[1][0], out + 0.016], BARS[1][2]);
  b.beam([HEAD0, UPPER + 1.189, NEAR], [HEAD0, UPPER + 1.189, pane], 0.03, 0.018);
  g.use(0x9fb4b4, KIND.glass, { glow: 0.03, lit: 0.6 });
  flat(g, [[HEAD0, UPPER + 0.02, NEAR], [HEAD0, UPPER + 0.02, pane], [HEAD0, UPPER + 1.18, pane], [HEAD0, UPPER + 1.18, NEAR]], [-1, 0, 0]);
}
