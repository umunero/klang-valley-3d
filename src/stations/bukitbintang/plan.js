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

// How the map lies in these coordinates: u = u of the map - 43.5, v = v of the map + 0.8. The place where the game had the station is u = -43.5.
export const MAP = { u: -43.5, v: 0.8 };

export const RAILS = { lower: 0, upper: 13.5 }; // [H]
export const FLOORS = { lower: 1.05, middle: 6.63, upper: 14.55, hall: 21 }; // [H] nobody gets into the middle one, but the stairs turn round there
export const STREET = 31; // [H]
// How high the ceilings are over the floor. In real life about 3.1 m [P], here a little more: the camera behind the player needs room.
export const CEILINGS = { lower: 3.4, upper: 3.4, hall: 3.5 };

// The end walls of a platform [P], and its edge with the glass doors. In real life the glass stands 0.35 m further back.
export const PLATFORM = { u0: -46.4, u1: 46.4, doors: -1.65 };
// The red wall: one plane from the lower platform up to the hall. Its folded plates stand out up to 0.4 m. [H, M, P]
export const RED = -11.6;
export const EDGE = -5.5; // from the red wall to here lie the escalators and openings, from here to the tracks people walk past them [P]
export const HALL_WALL = 3.8; // the long wall on the other side of the hall [H, M]
export const DOORS = 5.65; // from the middle of one door of the trains to that of the next, as in network.js
// Behind the platform doors and in the hall stands the same row of columns, one after every second door. u is the middle of each, v that of
// the row. [H, P]
const every = DOORS * 2, row = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => Math.round((from + i) * every * 10) / 10);
export const COLUMNS = { every, v: -2.19, long: 1.84, wide: 0.87, platform: row(-3, 3), hall: row(-5, 4) };
// The strip with grooves in the floor that leads people who cannot see: its middle on both platforms, with one across at `cross`, and in the hall. [P]
export const GUIDE = { wide: 0.3, platform: -4.07, cross: [-31.4, -30.6], hall: -3.18 }; // cross: to the lift, on platform 2 and on platform 1

// Escalators. The slope of 30 degrees reaches from `foot` to `top`. Beyond both ends the steps run on level for a bit up to the comb, then
// comes a steel plate in the floor, and the handrail ends in between.
export const ESCALATOR = { wide: 1.7, steps: 1, comb: 1.9, rail: 2.9, plate: 4 }; // the last three: metres from the end of the slope
// A slanted ceiling follows an escalator, so high over its steps, wherever the usual ceiling would be lower. [P: 2.3 to 2.75 m]
export const OVER = 2.65;
const SLOPE = Math.sqrt(3); // metres forward for every metre up
const LANES = { wall: -10.1, middle: -8.3, edge: -6.35 }; // [P]
const flight = (name, runs, lane, low, high, foot, to) => ({ name, runs, v: LANES[lane], low, high, foot, top: foot + to * (FLOORS[high] - FLOORS[low]) * SLOPE });
// The feet are measured in photos of both platforms. The heads that follow from the slope lie within 0.6 m of those in the map and in the film.
export const ESCALATORS = [
  flight('platform 2 to hall, single', 'up', 'edge', 'lower', 'hall', -18.4, 1), // comes up towards Pintu A and C: the one in the film
  flight('platform 2 to hall, pair', 'up', 'middle', 'lower', 'hall', 19.2, -1),
  flight('hall to platform 2', 'down', 'wall', 'lower', 'hall', 19.2, -1),
  flight('platform 1 to hall, single', 'up', 'edge', 'upper', 'hall', -20.7, 1),
  flight('platform 1 to hall, pair', 'up', 'middle', 'upper', 'hall', 21.5, -1),
  flight('hall to platform 1', 'down', 'wall', 'upper', 'hall', 21.5, -1),
];

// The stairs from one platform to the other, beside the red wall: two flights up to a landing on the middle floor, there they turn round,
// then three flights back. Between the flights lie small landings, `rest` metres long. [P, H]
export const STAIRS = {
  step: 0.3, rest: 1.4,
  halves: [
    { v: -8.1, wide: 1.6, low: 'lower', high: 'middle', foot: -19.2, top: -8.8, flights: 2, steps: 32 },
    { v: -10.4, wide: 2, low: 'middle', high: 'upper', foot: -6, top: -21.7, flights: 3, steps: 46 },
  ],
  landing: [-8.8, -4, RED, -7.3], // u0, u1, v0, v1. The second half begins at -6: from there on the landing is only as wide as the first
};

// Openings in the floors: their corners, all the way round. Glass railings stand there, but for the sides where one steps on or off.
const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const comb = (i) => ESCALATORS[i].top + Math.sign(ESCALATORS[i].top - ESCALATORS[i].foot) * ESCALATOR.comb;
export const OPENINGS = {
  hall: [
    [[comb(1), RED], [-6.6, RED], [-6.6, -7.3], [comb(3), -7.3], [comb(3), EDGE], [comb(1), EDGE]], // north-east: from platform 1 (single), to and from platform 2
    [[comb(4), RED], [19.5, RED], [19.5, -7.3], [comb(0), -7.3], [comb(0), EDGE], [comb(4), EDGE]], // south-west: to and from platform 1, from platform 2 (single)
  ],
  upper: [box(-5.8, 5.6, RED, EDGE), box(-21.7, -14.8, RED, -9.3)], // the open shaft, and the stairs
};
// Over the lower platform the middle floor is open too: from u0 to u1 one looks up to the floor of platform 1, 2.9 m of white wall hang from
// its edge. Over the way past the escalators the ceiling lies flat at `high`. Over the escalators it is slanted and follows them down. [P]
export const SHAFT = { u0: -17.3, u1: 17.3, high: FLOORS.upper - 2.9 };

// Black polished stone lies round the escalators, light stone everywhere else: u0, u1, v0, v1. [P]
export const BLACK = { lower: [-26.5, 26.9, RED, -4.75], upper: [-27.5, 27.6, RED, -4.75], hall: [-22.5, 23, RED, -4.7] };

// The lift from the hall to both platforms: its door in the hall looks towards the tracks. On the platforms: BEHIND. [M, P]
export const LIFT = { u0: -33.2, u1: -30, v0: -14.2, v1: RED };

// The wall behind the platforms, corner by corner, from the end wall at Lot 10 to where the red one begins. The lift stands back in a niche
// there. On platform 2 a slanted wall with doors leads to it, behind that wall nobody walks. [P: three films, measured with the doors]
const NICHE = [[-33.3, -13.1], [-30.65, -13.1], [-30.65, RED]];
export const BEHIND = {
  lower: [[PLATFORM.u0, -6.6], [-40.8, -6.6], [-35.1, -10.9], [-34.8, -10.9], [-34.8, -11.15], [-33.85, -11.15], [-33.85, -11], [-33.3, -11], ...NICHE],
  upper: [[PLATFORM.u0, RED], [-33.3, RED], ...NICHE],
};
export const CLOSED = [[PLATFORM.u0, RED], [-33.3, RED], ...BEHIND.lower.slice(0, 8).reverse()]; // what lies behind the slanted wall
export const LIFTDOOR = -31.65; // the middle of its door on both platforms, in the back wall of the niche

export const HALL_RED = [-18.5, 20.4]; // so far the wall at RED is the red one. The rest of the hall is white. [M, P]
// The hall: its walls, corner by corner, from the way to Pintu A along the long wall to Lot 10 and back. [M, simplified]
export const HALL = [
  [67.1, 9.9], [67.1, 5.6], [64.3, 3], [57, HALL_WALL], [-66.7, HALL_WALL], [-68.8, 5.2], // the long wall
  [-70.1, 9.6], [-74.5, 7.8], [-75, 5.9], // the way to Pintu F
  [-99.4, 6.2], [-120.9, 6.4], [-120.9, 3.4], // the way to Pintu E
  [-126.4, 3.2], [-126.5, -2.7], [-135.2, -2.7], [-135.2, -4.8], [-143.6, -5], [-146.1, -7.3], [-146.1, -11.1], [-140.9, -11.2], [-140.9, -14.7], // the end, with the lift to the street
  [-100.5, -15], [-89.6, -3.9], [-68.8, -4.4], // Pintu D, and the narrow part below the crossing
  [-66.8, -11.2], [-65.7, -13.2], [-63.8, -18.1], [-58, -18.2], [-57.9, -13.5], [-56.6, -9.4], // the shop
  [-48.6, -9.5], [-47.2, -8.3], [-44.4, -12], [-33.2, RED], [HALL_RED[0], RED], [HALL_RED[1], RED], // the counter, the lift, the red wall
  [HALL_RED[1], -10.4], [36.8, -10.4], [36.8, -15.4], [53.2, -15.4], [56.5, -15.9], [56.6, -12.3], [51.1, -11.8], [51.3, -3.6], [54, -1.3], // Pintu C
  [65.9, -1.4], [71.1, 3.7], [71.6, 9.9], // the way to Pintu A
];

// The ticket gates, two rows across the hall: between them one has paid. aisles: the middles of the lanes one walks through, on both sides
// of a column; the wide one for wheelchairs is the first in the north-east and the last in the south-west. [M, P]
export const GATES = [
  { name: 'north-east', u: -43.6, v0: -8, v1: HALL_WALL, aisles: [-7.07, -5.7, -4.55, -3.4, -0.9, 0.4, 1.7, 3.01], counter: { u: -52.6, v: -9.46, r: 2.6 } }, // the round white counter stands 9 m behind it, at the wall [P]
  { name: 'south-west', u: 34.5, v0: -10.4, v1: HALL_WALL, aisles: [-9.64, -8.4, -7.16, -5.92, -4.68, -3.44, -0.55], office: { u0: 32, u1: 39, v0: 0.6, v1: HALL_WALL } }, // the office with a window beside it [P, its size E]
];
export const SHOP = { u0: -63.8, u1: -58, v: -13.2 }; // its front, open to the hall [M, P]
export const MACHINES = [{ u: -66.4, v: -7.2, faces: 1 }, { u: 50.6, v: -7.7, faces: -1 }]; // ticket machines, and to which side along u they look [M]

// The ways up to the street: where the escalator (up, or down for a second one that runs down) and the stairs begin in the hall, and the
// way they lead. Pintu B is not open. [M] Which one stands to the left and to the right at Pintu C and F: [P], from a film.
export const EXITS = [
  { name: 'A', dir: [0, 1], up: [70.1, 9.9], stairs: [68.3, 9.9] },
  { name: 'C', dir: [-1, 0], up: [36.8, -13.5], down: [36.8, -11.7] }, // side by side, a steel deck of 0.45 m between them
  { name: 'D', dir: [-1, 0], up: [-110.2, -13.6], stairs: [-110.2, -11.4] },
  { name: 'E', dir: [-1, 0], stairs: [-120.9, 4.9] },
  { name: 'F', dir: [-0.385, 0.923], up: [-72.6, 8.6], stairs: [-70.9, 9.3] },
];

// How high the steps of an escalator are at u, with the level parts at both ends, or null beside it.
export function stepsAt({ low, high, foot, top }, u) {
  const to = Math.sign(top - foot), along = (u - foot) * to, long = Math.abs(top - foot);
  if (along < -ESCALATOR.comb || along > long + ESCALATOR.comb) return null;
  return FLOORS[low] + (FLOORS[high] - FLOORS[low]) * Math.min(1, Math.max(0, along / long));
}
