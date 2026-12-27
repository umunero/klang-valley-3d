// What stands in the street of Maluri, close by: the bus stops, parked motorbikes, lamps and yellow paving for blind people. Places from
// OpenStreetMap (25 December 2026): the bus stops "MRT Maluri Pintu B / AEON Maluri (Opp)", "LRT Maluri" and "LRT/MRT Maluri Pintu D".

import { busStop, motorbikes } from '../parts.js';

// x, z, the way the front of the shelter looks (0 is east, the angle runs towards south), the name of its board.
const STOPS = [[1726, 3704.8, -0.58, 'stopB'], [1797.4, 3810, -0.59, 'stopLrt'], [1853, 3819, 2.79, 'stopD']];

export const boards = {
  stopB: { text: 'MRT Maluri  Pintu B', ink: '#ffffff', back: '#2d6db5', w: 512, h: 64 },
  stopLrt: { text: 'LRT Maluri', ink: '#ffffff', back: '#2d6db5', w: 512, h: 64 },
  stopD: { text: 'LRT/MRT Maluri  Pintu D', ink: '#ffffff', back: '#2d6db5', w: 512, h: 64 },
  bus: { text: 'Rapid KL', ink: '#ffffff', back: '#2d6db5', w: 128, h: 48 },
};

export function* stops(t) {
  for (const [x, z, turn, name] of STOPS) {
    busStop(t, x, z, turn, name, { buses: 'bus' });
    yield;
  }
}

// Motorbikes parked in rows in front of the pavilions of A and B (Wikimedia Commons: they stand all along the front, on the grass and the paving).
const ROWS = [[[1704.4, 3591], [1713.2, 3585.2]], [[1701.8, 3594.6], [1710, 3589]], [[1716.6, 3703], [1722.8, 3693.8]]];

export function* parking(t) {
  for (const [a, c] of ROWS) {
    motorbikes(t, a, c);
    yield;
  }
}
