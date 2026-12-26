// The shape of the ticket hall of the MRT station Pasar Seni, for its looks (hall.js) and for the way on foot to the LRT
// (src/transit/walks/pasarseni.js). Only numbers, so that the planner and the lesson can use it too.
// u along the platform, it grows to the west; v grows to the north. Every row is [from, to along the platform, from, to across it].

import { UPPER, WELL } from '../../../shared/station.js';

const east = [-1, 0], west = [1, 0], long = WELL.foot - WELL.head;

export const PLAN = {
  y: UPPER, high: 4.2,
  // Unpaid, to A | the paid hall over the platform | unpaid, the long way to B | paid, the arm to C | and its end, where the long
  // escalator to the LRT begins.
  names: ['way to A', 'hall', 'way to B', 'way to C', 'end of C'],
  rooms: [[-51, -24, 1, 11], [-24, 20, -10, 12], [20, 87, -10, 0], [20, 56, 3, 12], [46, 56, 12, 22]],
  // The two escalators from the platform come up through the floor.
  wells: [{ level: 0, at: [WELL.head, 0], dir: west, long, half: WELL.half, open: true }, { level: 0, at: [-WELL.head, 0], dir: east, long, half: WELL.half, open: true }],
  exits: [
    { name: 'A', at: [-51, 6], dir: east, board: 'pintuA' },
    { name: 'B', at: [87, -5], dir: west, board: 'pintuB' },
  ],
  // The way to the LRT: no street, no ticket.
  links: [{ name: 'C', at: [56, 17.5], dir: west, long: 1, half: 2.4, open: true }],
  // Places from which one sees into the wings and the arm.
  corners: [[-17, 6], [-30, 6], [0, 0], [18, -5], [26, -5], [30, 7.5], [51, 7.5], [51, 17.5]],
  // Six gates at each end, with a closed side at both walls.
  gates: [{ u: -24, v0: 1, v1: 11, shut: 0.8 }, { u: 20, v0: -10, v1: 0, shut: 0.8 }],
  // Where one stands to buy a ticket, before the middle one of the three machines in each wing: see `more` in hall.js.
  shops: [{ at: [-33.7, 9.7], way: [[-30, 6]] }, { at: [24.3, -8.7], way: [[26, -5]] }],
  // The white columns, near both long walls and in the arm: [u, v, half as wide as they are].
  posts: [[-18, -8.4], [-10, -8.4], [9, -8.4], [-18, 9.6], [-10, 9.6], [0, 9.6], [9, 9.6], [28, 4.4], [40, 4.4], [28, 10.6], [40, 10.6]].map(([u, v]) => [u, v, 0.35]),
};
