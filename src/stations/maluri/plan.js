// The shape of the ticket hall of the MRT station Maluri (KG22), for its looks (hall.js) and for the way on foot to the LRT
// (src/transit/walks/maluri.js). Only numbers, so that the planner and the lesson can use it too.
// u along the platform, it grows to the north-north-west (Jalan Jejaka); v grows to the east-north-east (AEON). Every row is
// [from, to along the platform, from, to across it]. The real hall is under Jalan Cheras; where the rooms lie is described in docs/places/maluri.md.

import { UPPER, WELL } from '../../../shared/station.js';

const nw = [1, 0], se = [-1, 0], east = [0, 1], west = [0, -1], long = WELL.foot - WELL.head;

const GATES = 28 / (1 + 6.827e-6);

export const PLAN = {
  y: UPPER, high: 4.4,
  // Outside the gates: the NW hall with the ways to A, AEON and B | inside: the hall over the platform | outside: the SE hall, to D |
  // inside: the wing and the arm to Entrance C, where the long escalator to the LRT begins.
  names: ['way to A', 'hall', 'way to D', 'wing', 'way to C'],
  rooms: [[28, 62, -12, 14], [-28, 28, -9, 9], [-62, -28, -3, 9], [-28, -18, -27, -9], [-57, -28, -33, -21]],
  // The two escalators from the platform come up through the floor.
  wells: [{ level: 0, at: [WELL.head, 0], dir: nw, long, half: WELL.half, open: true }, { level: 0, at: [-WELL.head, 0], dir: se, long, half: WELL.half, open: true }],
  exits: [
    { name: 'A', at: [62, 1], dir: nw, board: 'pintuA' },
    { name: 'A2', at: [46, 14], dir: east, board: 'pintuAeon' },
    { name: 'B', at: [40, -12], dir: west, board: 'pintuB' },
    { name: 'D', at: [-62, 3], dir: se, board: 'pintuD' },
  ],
  // The way to the LRT: no street, no ticket. The long escalator begins at the end of the arm and ends under the roof of the building of Entrance C.
  links: [{ name: 'C', at: [-57, -27.5], dir: se, long: 1, half: 2.4, open: true }],
  // Places from which the guide sees the next stairs. The heads of the two wells lie on the middle line, 8.4 m from the middle, and the ways to
  // them run around the openings at 4 m to the side.
  corners: [[44, 0], [34, 0], [20, 4], [6, 4], [0, 0], [-6, 4], [-20, 4], [-23, -5], [-34, 3], [-23, -14], [-34, -27]],
  // Six lanes at each end of the hall over the platform. The SE hall is narrower, so the wall closes the rest.
  // The rows stand exactly where the rooms meet: 28 m by the rooms are 27.9998 m on the ground, as the direction of KG22 is a little longer
  // than 1 (it has five digits). With 28 a person is in the next room for one step before the game sees them go through the gates.
  gates: [{ u: GATES, v0: -9, v1: 9, shut: 0.8 }, { u: -GATES, v0: -3, v1: 9, shut: 0.8 }],
  // Where one stands to buy a ticket, before the middle one of the three machines in each free hall: see `more` in hall.js.
  shops: [{ at: [36.1, 12.8], way: [[34, 0]] }, { at: [-54.1, 7.8], way: [[-34, 3]] }],
  // The white columns, near both long walls and in the arm: [u, v, half as wide as they are].
  posts: [[-18, -8.4], [-6, -8.4], [6, -8.4], [18, -8.4], [-18, 8.4], [-6, 8.4], [6, 8.4], [18, 8.4], [-37, -23.4], [-49, -23.4]].map(([u, v]) => [u, v, 0.35]),
};
