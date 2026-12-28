// Pandan Jaya (AG14): the long two-storey building with a barrel roof beside the car park, with blue columns and half a round balcony,
// and the covered walk, as in the photos on Wikimedia Commons (only looked at, nothing taken from them). What is measured and what is
// guessed: see ampang-louvres.js, where it is built.

import { louvred } from './ampang-louvres.js';

export default louvred('AG14', 'LRT  Pandan Jaya', {
  house: { u0: -49, u1: -22, front: -14.3, back: -8.75, column: 0x1d4e9f, balcony: true },
  // Along the covered path of the map, between the building and the car park, and from it to the foot of the stairs of exit B.
  walks: [
    [[-50, -18.3], [-41.5, -18.2], []],
    [[-41.5, -18.2], [-5.9, -17.6], [-17, -5.9]],
    [[-5.9, -17.6], [21.9, -17.2], [-5.9, -1.3]],
    [[-16.5, -16.3], [-16.5, -10], [-11.2]],
  ],
});
