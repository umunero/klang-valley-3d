// Ampang Park (KJ9) is the one station below the ground with warm colours: peach walls, a deep orange strip over the platform doors,
// white square columns with a dark brown foot, and a pale floor. The rest is as at the other older stations of the line.
//
// What was looked at: photos of its concourse and platform on Wikimedia Commons (only looked at, nothing taken from them).

import KJ from './kelanajaya.js';

export default {
  codes: ['KJ9'],
  signs: KJ.signs,
  room: {
    ...KJ.room,
    wall: 0xe6a77a, floor: 0xcfcfc9, edge: 0xc95f1f,
    column: { wide: 1, color: 0xefece6, foot: 0x4a3426 },
  },
};
