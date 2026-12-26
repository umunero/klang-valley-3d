// The shape of the ticket hall of the MRT station Muzium Negara, for its looks (hall.js) and for the way on foot to the LRT station
// KL Sentral (src/transit/walks/klsentral.js). Only numbers, so that the planner and the lesson can use it too.
// u along the platform, it grows to the west; v grows to the north. Every row is [from, to along the platform, from, to across it].

import { UPPER, WELL } from '../../../shared/station.js';

const west = [1, 0], east = [-1, 0], north = [0, 1], south = [0, -1], long = WELL.foot - WELL.head;

export const PLAN = {
  y: UPPER, high: 4,
  // Paid, over the platform | unpaid, the long hall to the streets | its arms to A and to B | unpaid, where the walkway to KL Sentral begins.
  names: ['hall', 'way to A and B', 'way to A', 'way to B', 'way to KL Sentral'],
  rooms: [[-20, 22, -7, 7], [-69, -20, -7, 7], [-69, -62, -24, -7], [-48, -41, 7, 25], [22, 67.5, -7, 7]],
  // The two escalators from the platform come up through the floor.
  wells: [{ level: 0, at: [WELL.head, 0], dir: west, long, half: WELL.half, open: true }, { level: 0, at: [-WELL.head, 0], dir: east, long, half: WELL.half, open: true }],
  exits: [
    { name: 'A', at: [-65.5, -24], dir: south, board: 'pintuA' },
    { name: 'B', at: [-44.5, 25], dir: north, board: 'pintuB' },
  ],
  // To KL Sentral: no street, but it lies behind the gates.
  links: [{ name: 'C', at: [62.6, -7], dir: south, long: 1, half: 3.5, open: true }],
  // Places from which one sees into the arms.
  corners: [[-65.5, 0], [-44.5, 0], [-18, 3.6], [0, 3.6], [0, 0], [26, 0], [62.6, 0]],
  // Eight gates at each end, with a closed side at both walls.
  gates: [{ u: -20, v0: -6.6, v1: 6.6, shut: 0.8 }, { u: 22, v0: -6.6, v1: 6.6, shut: 0.8 }],
  // Where one stands to buy a ticket, before one of the machines on the south wall: see `more` in hall.js. On the side of KL Sentral there is none.
  shops: [{ at: [-40, -5.7], way: [[-44.5, 0]] }],
};
