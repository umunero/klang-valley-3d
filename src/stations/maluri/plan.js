// The shape of the ticket hall of the MRT station Maluri (KG22), for its looks (hall.js) and for the way on foot to the LRT
// (src/transit/walks/maluri.js). Only numbers, so that the planner and the lesson can use it too.
// u along the platform, it grows to the north-north-west (Jalan Jejaka, Sunway Velocity); v grows to the east-north-east (AEON). A room is
// [from, to along the platform, from, to across it]. The real hall lies under Jalan Cheras. It was measured in photos on 27 December 2026, good to
// about half a metre, see docs/places/maluri.md. No photo shows how one goes up to B and D, where the door of the toilets is, and how far the
// coloured wall goes: that is made up.

import { UPPER, WELL } from '../../../shared/station.js';

const nw = [1, 0], se = [-1, 0], east = [0, 1], long = WELL.foot - WELL.head;

// Gates and fences stand exactly where two rooms touch: 28 m by the rooms are 27.9998 m on the ground, as the direction of KG22 is a little longer
// than 1 (it has five digits). With 28 a person is in the next room for one step before the game sees them go through the gates.
const exact = (m) => m / (1 + 6.827e-6);

// The ends of the two rows of gates and the middles of their five lanes and of the machines between them, as lanesOf() in ../hall/fittings.js
// makes them: one lane of 1.3 m for wheelchairs, the others 0.87 m. The planner cannot ask it, because it would load all that is drawn.
const row = (from, wide) => {
  const posts = [0.14, 1.72, 2.87, 4.02, 5.17, 6.32], lanes = [0.93, 2.295, 3.445, 4.595, 5.745];
  return { wide: [wide], posts: posts.map((s) => from + s), lanes: lanes.map((s) => from + s) };
};
const NORTH = -2.66, SOUTH = -28.5, WIDE = 6.46;
export const LINE = NORTH + WIDE; // 3.8: where the fence stands between the hall over the platform and the free aisle beside it

// The columns, in pairs every 10.5 m. North of the gates the two rows are nearer to each other. Where one would stand in the counter there is none.
export const COLUMN = { long: 0.85, wide: 0.4, west: -4.3, east: { south: 6.2, north: 3.9 } };
export const COLUMNS = [-28.4, -17.9, -7.4, 3.1, 13.6, 24.1, 34.6, 45.1].flatMap((u, i) => [
  ...(u === 34.6 ? [] : [[u, COLUMN.west, i]]), [u, u > 28 ? COLUMN.east.north : COLUMN.east.south, i],
]);

// The counter, 2 m behind the gates, for both sides of them. Its front begins at a pillar (it ends at v = wall), looks at the platforms, turns in a round
// corner to the way through the gates and runs along it to a second corner, where a white wall goes on to the west. from, to: along the hall, front,
// back: across it, r: how round the two corners are, shelf: so far its shelf sticks out. A pane of glass closes the place between it and the gates.
const DESK = 31; // where the front begins to run along the hall: from there on the hall lies outside the gates in its whole width
export const COUNTER = { from: 30, to: 34.6, front: NORTH - 0.09, back: -12, r: [1, 0.7], shelf: 0.22, wall: -5.05 };
export const STAND = { u: 26.9, v: -3.4 }; // a board on two feet beside the wide gate: the way to Sunway Velocity
// The row of six bays in the wall at the north end, v: its middle. In the three eastern ones stand the ticket machines.
export const MACHINES = { u: 56, v: 1.33 };
const TICKETS = 3.325; // the middle one of the three
export const OFFICE = { u: 54, v0: 12, v1: 17.5 }; // the front of the station office, in the corner beside them
export const LIFT = { u0: -36, u1: -33.5, half: 1.1 }; // the lift to the platforms, before the wall at the south end
export const MAPS = { us: [-30.4, -32.7], v: 4.95 }; // two boards with maps behind the fence. They look into the hall
export const CORRIDOR = [31, 40, 17.5, 39.6], AEON = [31, 40, 39.6, 44.6]; // the way to A and AEON, and the entrance of AEON at its end

export const PLAN = {
  y: UPPER, high: 3,
  // Inside the gates: the hall over the platform, the mouth of the arm to the LRT, the arm itself, where the long escalator to the LRT begins, and the
  // place before the counter | outside: the place behind the gates, the north hall, the aisle between the fence and the coloured wall, and the ways to
  // A, AEON, B and D.
  names: ['hall', 'wing', 'way to C', 'counter', 'gates', 'north hall', 'aisle', 'way to A', 'AEON', 'way to B', 'way to D'],
  rooms: [
    [-36, 28, -12, LINE], [-36, -29, -33, -12], [-57, -36, -33, -22], [28, DESK, -12, NORTH],
    [28, DESK, NORTH, 17.5], [DESK, 56, -12, 17.5], [-36, 28, LINE, 13.4], CORRIDOR, AEON, [36.5, 45.5, -27, -12], [-29.5, -21, 13.4, 21.4],
  ],
  // The two escalators from the platform come up through the floor.
  wells: [{ level: 0, at: [WELL.head, 0], dir: nw, long, half: WELL.half, open: true }, { level: 0, at: [-WELL.head, 0], dir: se, long, half: WELL.half, open: true }],
  exits: [
    { name: 'A', at: [40, 34.5], dir: nw },
    { name: 'A2', at: [35.5, 44.6], dir: east },
    { name: 'B', at: [45.5, -20], dir: nw },
    { name: 'D', at: [-29.5, 17.4], dir: se },
  ],
  // The way to the LRT: no street, no ticket. The long escalator begins at the end of the arm and ends under the roof of the building of Entrance C.
  links: [{ name: 'C', at: [-57, -27.5], dir: se, long: 1, half: 2.4, open: true }],
  // Places from which the guide sees the next way: around the columns, before the gates, in the aisle, in the north hall and in the passages.
  corners: [
    [0, 0], [24.5, 0.6], [20.5, -1.8], [-20.5, -1.8], [-20.5, 1.9], [-25.3, 1], [-32.4, -5], [-36.4, -25.5],
    [-25.25, 9.6], [-25.25, 16.5], [0, 9.8], [31.4, 9], [40, 9.5], [41, -4], [51, 6.4], [41, -18.5], [35.5, 32.5],
  ],
  // In the north the row stands across the hall, beside the counter. In the south one stands along it, for Pintu D.
  gates: [{ u: exact(28), v0: NORTH, v1: LINE, ...row(NORTH, 'v0') }, { v: exact(LINE), u0: SOUTH, u1: SOUTH + WIDE, ...row(SOUTH, 'u0') }],
  // Beside the gates: the pane to the counter and the counter itself, and the fence of glass along the free aisle. It ends 2 m behind the northern gates.
  fences: [{ v: exact(NORTH), u0: 28, u1: DESK }, { u: exact(DESK), v0: -12, v1: NORTH }, { v: exact(LINE), u0: -36, u1: SOUTH }, { v: exact(LINE), u0: SOUTH + WIDE, u1: 30 }],
  // Where one stands to buy a ticket, before the middle one of the three machines. Who comes in by D walks along the aisle to them.
  shops: [{ at: [MACHINES.u - 1.1, TICKETS], way: [[51, 6.4]] }],
  // What stands on the floor: [u, v, half as long as it is along the hall, half as wide].
  posts: [
    ...COLUMNS.map(([u, v]) => [u, v, COLUMN.long, COLUMN.wide]),
    // The counter with its shelf, and the wall beside it: inside the gates in two blocks, because its corner is round
    ...[[COUNTER.from - COUNTER.shelf, 30.6, -3.4], [30.6, COUNTER.to + COUNTER.shelf, COUNTER.front + COUNTER.shelf]].map(([a, c, front]) => [(a + c) / 2, (front + COUNTER.back) / 2, (c - a) / 2, (front - COUNTER.back) / 2]),
    [(LIFT.u0 + LIFT.u1) / 2, 0, (LIFT.u1 - LIFT.u0) / 2, LIFT.half], [(OFFICE.u + 56) / 2, (OFFICE.v0 + OFFICE.v1) / 2, (56 - OFFICE.u) / 2, (OFFICE.v1 - OFFICE.v0) / 2],
    ...MAPS.us.map((u) => [u, MAPS.v, 0.6, 0.12]), [MACHINES.u - 0.12, TICKETS, 0.12, 2.1], [STAND.u, STAND.v, 0.22, 0.55],
  ],
};
