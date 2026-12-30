// The MRT station Bukit Bintang (KG18A) below ground: every size that more than one file needs, once. The platforms (platforms.js), the
// hall (concourse.js), the tracks, the guide and the tests read it from here. Nothing in this file needs three.js.
// What it looks like and where the sizes come from: docs/places/bukitbintang-mrt.md.
//
// Places are [u, v] in station coordinates: 0, 0 is the middle of the platforms, on the tracks. u runs along the platforms, + is
// south-west (Pintu A and C, Kwasa Damansara), - is north-east (Pintu D, E and F, Lot 10, Pavilion, Kajang). v runs across, + is north-west.
// Both platforms lie on the south-east side of the tracks, v < 0, one above the other. Heights are metres above the rails of the lower one.
//
// [H] heights in the cross-section of the engineers (SEAGS & AGSSEA Journal, Vol. 47 No. 4, 2016, figure 5A). [M] the map of the inside in
// OpenStreetMap, (c) OpenStreetMap contributors. [P] measured in photos. [E] an estimate. Where H, M and P speak of the same thing, they
// agree to about half a metre.

import { climb } from '../hall/climb.js';

// How the map lies in these coordinates: u = u of the map - 43.5, v = v of the map + 0.8. The place where the game had the station is u = -43.5.
export const MAP = { u: -43.5, v: 0.8 };

export const RAILS = { lower: 0, upper: 13.5 }; // [H]
export const FLOORS = { lower: 1.05, middle: 6.63, upper: 14.55, hall: 21 }; // [H] nobody gets into the middle one, but the stairs turn round there
export const STREET = 31; // [H] in the cross-section, at the middle of the station. The ways up end where the street is at their place, see EXITS
// How high the ceilings are over the floor. In real life about 3.1 m [P], here a little more: the camera behind the player needs room.
export const CEILINGS = { lower: 3.4, upper: 3.4, hall: 3.5 };

// The end walls of a platform [P], and its edge with the glass doors. In real life the glass stands 0.35 m further back.
export const PLATFORM = { u0: -46.4, u1: 46.4, doors: -1.65 };
// The red wall: one plane from the lower platform up to the hall. Its folded plates stand out up to 0.4 m. [H, M, P]
export const RED = -11.6;
export const EDGE = -5.5; // from the red wall to here lie the escalators and openings, from here to the tracks people walk past them [P]
export const HALL_RED = [-18.5, 20.4]; // in the hall the wall at RED is the red one from here to there, the rest of it is white [M, P]
export const HALL_WALL = 3.8; // the long wall on the other side of the hall [H, M]
export const DOORS = 5.65; // from the middle of one door of the trains to that of the next, as in network.js
// Behind the platform doors stands a row of columns, one after every second door, and in the hall right above it the same row. There it goes
// on beyond the gates, but not as evenly. u: the middle of each, v: that of the row, or [u, v] for one beside the row. [H, P]
const every = DOORS * 2, row = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => Math.round((from + i) * every * 10) / 10);
export const COLUMNS = { every, v: -2.19, long: 1.84, wide: 0.87, platform: row(-3, 3), hall: [-56.4, -48.2, ...row(-3, 3), [33.16, -12.54], [46.9, -3.9], [45.6, -12.6]] };
// The strip with grooves in the floor that leads people who cannot see: its middle on both platforms, with one across at `cross`, and in the hall. [P]
export const GUIDE = { wide: 0.3, platform: -4.07, cross: [-31.6, -30.6], hall: -3.18 }; // cross: to the lift, on platform 2 and on platform 1

// Escalators. The slope of 30 degrees reaches from `foot` to `top`. Beyond both ends the steps run on level for a bit up to the comb, then
// comes a steel plate in the floor, and the handrail ends in between. comb, rail, plate: metres from the end of the slope. deep: so far the steel
// at their sides reaches below the steps. [P: with the 0.17 over the steps it is 1.8 high, measured in a film at three of them]
export const ESCALATOR = { wide: 1.7, steps: 1, comb: 1.9, rail: 2.9, plate: 4.5, deep: 1.63 };
// A slanted ceiling follows an escalator, so high over its steps, wherever the usual ceiling would be lower. [P: 2.3 to 2.75 m]
export const OVER = 2.65;
const SLOPE = Math.sqrt(3); // metres forward for every metre up
const LANES = { wall: -10.1, middle: -8.3, edge: -6.35 }; // [P]
const flight = (name, runs, lane, low, high, foot, to) => ({ name, runs, v: LANES[lane], low, high, foot, top: foot + to * (FLOORS[high] - FLOORS[low]) * SLOPE });
// The feet are measured in photos of both platforms, those of the pair on platform 1 in a film. The heads that follow from the slope lie within
// 0.6 m of those in the map and in the film. In the films the feet of the two single ones lie 1 to 2 m further out: that does not fit together with
// their heads, unless the hall lies higher than the engineers say. See the notes.
export const ESCALATORS = [
  flight('platform 2 to hall, single', 'up', 'edge', 'lower', 'hall', -18.4, 1), // comes up towards Pintu A and C: the one in the film
  flight('platform 2 to hall, pair', 'up', 'middle', 'lower', 'hall', 19.2, -1),
  flight('hall to platform 2', 'down', 'wall', 'lower', 'hall', 19.2, -1),
  flight('platform 1 to hall, single', 'up', 'edge', 'upper', 'hall', -20.7, 1),
  flight('platform 1 to hall, pair', 'up', 'middle', 'upper', 'hall', 22.1, -1),
  flight('hall to platform 1', 'down', 'wall', 'upper', 'hall', 22.1, -1),
];

// The stairs from one platform to the other, beside the red wall: two flights up to a landing on the middle floor, there they turn round,
// then three flights back. Between the flights lie small landings, `rest` metres long. Between both halves stands a wall, from v to v. [P: two films, the
// camera worked out at five places. In real life the first half is 1.94 wide: here the escalator beside it takes a little more room. H: the heights]
const BETWEEN = [-9.3, -9.12];
export const STAIRS = {
  step: 0.3, rest: 1.4, wall: BETWEEN,
  halves: [
    { v: -8.16, wide: 1.88, low: 'lower', high: 'middle', foot: -17.7, top: -7.3, flights: 2, steps: 32 },
    { v: -10.4, wide: 2, low: 'middle', high: 'upper', foot: -6, top: -21.7, flights: 3, steps: 46 },
  ],
  landing: [-7.3, -3.2, RED, -7.22], // u0, u1, v0, v1: up to the edge of a white beam. The second half begins at -6: from there on it is only as wide as the first
};

// One more stair leads from the hall to platform 1, right behind the gates on the side of Lot 10: from its opening to the wall, there below
// the floor of the hall towards the end of the platforms, and back beside itself to its foot. Whoever goes down always turns left. Each flight
// runs along the platforms ('u') or across them ('v'): its middle lies at `at`. Between them are two landings: u0, u1, v0, v1. [P]
export const SIDE_STAIR = {
  step: 0.3, roof: FLOORS.hall - 0.4, // the ceiling over its lower half
  flights: [ // from below: 39 steps, all equally high
    { along: 'u', foot: -38.7, top: -43.2, at: -9.35, wide: 1.9, low: FLOORS.upper, high: 17.196, steps: 16 },
    { along: 'u', foot: -42.05, top: -37.55, at: -11.925, wide: 2.35, low: 17.196, high: 19.842, steps: 16 },
    { along: 'v', foot: -10.2, top: -8.4, at: -36.775, wide: 1.55, low: 19.842, high: FLOORS.hall, steps: 7 },
  ],
  landings: [[-45.1, -43.2, -13.1, -8.4], [-37.55, -36, -13.1, -10.2]],
};

// Openings in the floors: their corners, all the way round. Glass railings stand there, but for the sides where one steps on or off. Those of the
// hall end in the west where the ceiling of platform 1 has risen beside the pair of escalators, one of them right at the end of the red wall. [P, M]
const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const comb = (i) => ESCALATORS[i].top + Math.sign(ESCALATORS[i].top - ESCALATORS[i].foot) * ESCALATOR.comb;
export const OPENINGS = {
  hall: [
    [[comb(1), RED], [-5.7, RED], [-5.7, -7.3], [comb(3), -7.3], [comb(3), EDGE], [comb(1), EDGE]], // north-east: from platform 1 (single), to and from platform 2
    [[comb(4), RED], [HALL_RED[1], RED], [HALL_RED[1], -7.3], [comb(0), -7.3], [comb(0), EDGE], [comb(4), EDGE]], // south-west: to and from platform 1, from platform 2 (single)
  ],
  upper: [box(-5.8, 5.6, RED, EDGE), box(-21.7, -14.8, RED, BETWEEN[0])], // the open shaft, and the stairs
};
// The opening of the stair at the gates in the floor of the hall, and the one in the ceiling of platform 1 over its lowest flight.
export const SIDE_OPENING = {
  hall: [[-42, -13.1], [-36, -13.1], [-36, -8.4], [-37.55, -8.4], [-37.55, -10.75], [-42, -10.75]],
  ceiling: [[-45.1, RED], [-39.2, RED], [-39.2, -8.4], [-45.1, -8.4]],
};
// Over the lower platform the middle floor is open too: from u0 to u1 one looks up to the floor of platform 1, 2.6 m of white wall hang from
// its edge. Over the way past the escalators the ceiling lies flat at `high`, and so it does over the second half of the stairs, up to `lane`; behind
// that it is dark up to the floor of platform 1, at `dark`. Over the escalators it is slanted and follows them down. [P]
export const SHAFT = { u0: -17.3, u1: 17.3, high: FLOORS.upper - 2.6, lane: -10.4, dark: FLOORS.upper - 0.8 };

// Black polished stone lies round the escalators, light stone everywhere else: u0, u1, v0, v1. [P]
export const BLACK = { lower: [-27.1, 26.9, RED, -4.75], upper: [-27.5, 27.7, RED, -4.75], hall: [-22.5, 23, RED, -4.7] };

// The lift from the hall to both platforms: its door in the hall looks towards the tracks. On the platforms: BEHIND. [M, P]
export const LIFT = { u0: -33.2, u1: -30, v0: -14.2, v1: RED };

// The wall behind the platforms, corner by corner, from the end wall at Lot 10 to where the red one begins. The lift stands back in a niche
// there. On platform 2 a slanted wall with doors leads to it, behind that wall nobody walks. On platform 1 the walls of the stair to the gates
// stand before it: between the second corner and the third its lowest flight comes out. [P: three films, measured with the doors]
const NICHE = [[-33.3, -13.1], [-30.65, -13.1], [-30.65, RED]];
const [{ top: TURN, at, wide }] = SIDE_STAIR.flights, FRONT = SIDE_STAIR.landings[0][3] + 0.02, BESIDE = at - wide / 2, BEGIN = SIDE_OPENING.ceiling[1][0];
export const BEHIND = {
  lower: [[PLATFORM.u0, -6.6], [-40.8, -6.6], [-35.1, -10.9], [-34.8, -10.9], [-34.8, -11.15], [-33.85, -11.15], [-33.85, -11], [-33.3, -11], ...NICHE],
  upper: [[PLATFORM.u0, FRONT], [TURN, FRONT], [TURN, BESIDE], [BEGIN, BESIDE], [BEGIN, RED], [-33.3, RED], ...NICHE],
};
export const CLOSED = [[PLATFORM.u0, RED], [-33.3, RED], ...BEHIND.lower.slice(0, 8).reverse()]; // what lies behind the slanted wall
export const LIFTDOOR = -31.65; // the middle of its door on both platforms, in the back wall of the niche

// Pintu C has stairs beside its escalators, outside the gates. They begin 9 m further on, with 13 steps up to a landing, then they go on through the
// ceiling. side: the one towards the gates, mouth: there they begin, before the first step. [P: measured in eight pictures of two films]
export const STAIR_C = { side: -9.6, wide: 2.9, mouth: 27.4, foot: 0.3, first: 13, rest: 1.6 };
const MOUTH_C = 31.83; // of the escalators. They stand 2.15 m out into the hall, before this wall [P]
// The hall: its walls, corner by corner, from the way to Pintu A along the long wall to Lot 10 and back. [M, simplified] At the far end the map counts
// rooms to it that lie behind walls: one behind the roller shutter beside Pintu E, and the shaft of the lift to the street. There it is as in a film. [P]
export const HALL = [
  [67.1, 9.9], [67.1, 5.6], [64.3, 3], [57, HALL_WALL], [-66.7, HALL_WALL], [-68.8, 5.2], // the long wall
  [-69.39, 9.547], [-74.5, 7.8], [-75, 5.9], // the way to Pintu F: 0.7 m wider than on the map, for its house up in the street stands beside the road
  [-99.4, 6.2], [-120.9, 6.4], [-120.9, -3.2], // the way to Pintu E, whose stairs begin in the last wall
  [-135.2, -3.2], [-135.2, -4.8], [-138.7, -4.8], [-138.7, -11.1], [-135.2, -11.1], [-135.2, -14.7], // the end: the bay with the tea shop, the lift to the street
  [-100.5, -15], [-89.6, -3.9], [-68.8, -4.4], // Pintu D, and the narrow part below the crossing
  [-66.8, -11.2], [-65.7, -13.2], [-63.8, -13.2], [-63.8, -15], [-58, -15], [-57.9, -13.5], [-56.6, -9.4], // the bay with the shop. Behind its counter nobody gets
  [-48.6, -9.5], [-42.4, -9.5], [-42, -9.85], // the office with the round desk before it [P]
  [-42, -10.75], [-42, -13.1], [-36, -13.1], [-33.2, -13.1], [-33.2, RED], // the stair to platform 1, and a door [P]
  [HALL_RED[0], RED], [HALL_RED[1], RED], // the lift, the red wall
  [21.1, RED], [21.1, STAIR_C.side], [STAIR_C.mouth, STAIR_C.side], [STAIR_C.mouth, -13.63], // the stairs of Pintu C: one looks at their side. Under their upper flight the red wall ends
  [MOUTH_C, -13.63], [MOUTH_C, -18.4], [52.6, -18.4], [52.6, -12.4], [51.1, -11.8], [51.3, -3.6], [54, -1.3], // its escalators, the lift to the street
  [65.9, -1.4], [71.1, 3.7], [71.6, 9.9], // the way to Pintu A
];

// The way up to Pintu D stands in the hall as a white box, open to the west.
export const BOX = [[-123, -14.75], [-110.151, -14.9], [-110.223, -8.8], [-123, -9.8]];

// What else stands in the way in the hall, outside the gates towards Pavilion: the red ropes round the blue carpet, post by post up to the
// long wall, and the corner of the white block with the ticket machines: u0, u1, v0, v1.
export const ROPES = [[-80.8, 5.6], [-80.8, 3], [-83.7, 3], [-86.6, 3], [-86.6, 5.6]];
export const MACHINES = [-68.8, -65.47, -12.54, -3.98];
// Where people stand to buy a ticket, a step before each ticket machine: the five in that block, from its corner on, and the three in the wall
// towards Low Yat. The machines themselves are TICKETS in concourse.js, a test compares both.
export const SHOPS = [...[0, 1, 2, 3, 4].map((i) => [-64.7, -5.13 - i * 1.33]), ...[0, 1, 2].map((i) => [50.2, -7.67 + i * 1.33])];

// The ticket gates: rows across the hall, from v0 to v1. Between them one has paid. aisles: the middles of the lanes one walks through, wide:
// at which ends of a row lies a wide one, for wheelchairs. counter: the half round desk beside it, with its back at a wall. fences: railings
// from there to the walls, to the desk and to the column. In the south-west one more wide lane stands alone before the desk. [P]
export const GATES = [
  { name: 'north-east', u: -41, v0: -5.6, v1: 2.86, wide: ['v0', 'v1'], aisles: [-4.67, -3.25, -2, -0.74, 0.51, 1.93], counter: { u: -45.3, v: -9.5, r: 3.2 },
    fences: [[[-41, 2.86], [-41, HALL_WALL]], [[-41, -5.6], [-42.93, -7.35]]] },
  { name: 'south-west', u: 32.2, v0: -8.7, v1: -3.1, wide: ['v0'], aisles: [-7.77, -6.36, -5.11, -3.86], counter: { u: 30.3, v: HALL_WALL, r: 3.2 },
    fences: [[[32.2, -9], [HALL_RED[1], -9]], [[32.2, -3.1], [32.2, -2.2]]] }, // the first one parts the way to the stairs of Pintu C from the hall
  { name: 'beside the desk', u: 27.4, v0: -1.96, v1: -0.1, wide: ['v0'], aisles: [-1.03],
    fences: [[[32.98, -2.2], [27.7, -2.2], [27.7, -1.96]], [[27.4, -0.1], [27.4, 2.45]]] },
];
export const SHOP = { u0: -63.8, u1: -58, v: -13.2 }; // its front, open to the hall [M, P]

// The ways up to the street, each in one go from its mouth in the wall of the hall to the level floor of its glass house: nothing parts them. Until 29 December
// 2026 the picture went dark between the two. ../hall/climb.js works out from these numbers where every step lies: CLIMBS.
//   at: the middle of the mouth, dir: the way up, half: half as wide as it is. Pintu B is not open. [M]
//   lanes: what lies side by side, from left to right for somebody who goes up: 'up' and 'down' are escalators. [M; at Pintu C and F: P, from a film]
//   foot: from the mouth to the first step. Where it is less than the handrail of an escalator reaches, they stand out into the hall. plate: see escalator().
//   steps: how many each flight of the stairs has, no more than 16 in one go. tread, rest: how deep a step and a landing are. [E, but for those of Pintu C]
//   turn: stairs that go on beside themselves, behind a landing that is `long`: from there on q metres to the right and `wide`. [E]
//   street: the level floor in the house, over the lower rails: as high as the street there [terrain of the game], at Pintu D 0.6 m over it.
//   drop: so far below that floor the slanted ceiling ends, and one sees the glass house.
//   place: where the middle of the mouth lies for the house: metres down the stairs from the point in shared/stations.js, and to the right of whoever goes down.
//   door, w: in the same numbers, where the house begins and half as wide as its floor is.
//   porch: the way in through its long side: from the foot of some steps, `up` metres high and `steps` metres long, onto a floor (from x to x, from z to z) before the opening.
export const EXITS = [
  { name: 'A', at: [69.2, 9.9], dir: [0, 1], half: 1.85, lanes: ['up', 'stairs'], foot: 2.9, steps: [15, 15, 15, 15, 14], tread: 0.3, rest: 1.125, street: 33.35, place: [26, 0.6], door: -5.3, w: 2.65 },
  { name: 'C', at: [MOUTH_C, -15.4], dir: [-1, 0], half: 1.75, lanes: ['down', 'up'], foot: 0.6, plate: 4.6, street: 30.97, place: [18.4, -1.15], door: -8.2, w: 3.08 },
  { name: 'C', at: [STAIR_C.mouth, STAIR_C.side - STAIR_C.wide / 2], dir: [-1, 0], half: STAIR_C.wide / 2, lanes: ['stairs'], foot: STAIR_C.foot, steps: [STAIR_C.first, 16], tread: 0.3, rest: STAIR_C.rest,
    turn: { long: 1.2, q: 1.33, wide: 2.04, steps: [16, 15], tread: 0.28, rest: 1.2 }, street: 30.97, place: [13.97, 3.2] }, // a way of its own into the same house
  { name: 'D', at: [-110.18, -12.466], dir: [-0.99993, -0.01175], half: 1.85, lanes: ['stairs', 'up'], foot: 0.6, steps: [13, 13, 13, 13], tread: 0.28, rest: 1.08, street: 29.96, drop: 0.87, place: [14, 0], door: -10.78, w: 2.1,
    porch: { foot: [-10.08, -3.05], front: [-5.7, -3.05], floor: [-8.2, -2.6], z: [-3.8, -2.1], up: 0.6, steps: 1.28 } },
  { name: 'E', at: [-120.9, 4.9], dir: [-1, 0], half: 1.4, lanes: ['stairs'], foot: 2.9, steps: [13, 13, 13, 12], tread: 0.3, rest: 3.1 / 3, street: 29.56, place: [18, 0], door: -5.4, w: 1.9 },
  { name: 'F', at: [-71.065, 8.974], dir: [-0.3235, 0.9462], half: 1.7, lanes: ['stairs', 'up'], foot: 2.9, steps: [14, 14, 14, 14], tread: 0.28, rest: 1.08, street: 30.73, place: [18.6, 0], door: -6.5, w: 1.9 },
];
export const CLIMBS = EXITS.map((row) => climb(row, { y: FLOORS.hall, high: CEILINGS.hall }));

// How high the steps of an escalator are at u, with the level parts at both ends, or null beside it.
export function stepsAt({ low, high, foot, top }, u) {
  const to = Math.sign(top - foot), along = (u - foot) * to, long = Math.abs(top - foot);
  if (along < -ESCALATOR.comb || along > long + ESCALATOR.comb) return null;
  return FLOORS[low] + (FLOORS[high] - FLOORS[low]) * Math.min(1, Math.max(0, along / long));
}
