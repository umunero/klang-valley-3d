// What makes people know the crossing of Jalan Bukit Bintang and Jalan Sultan Ismail at once: yellow stripes from corner to
// corner, the round house with giant screens above McDonald's, the dark tower of WOLO, Lot 10 with its green band, the boards
// along the monorail and the cube on the pavement. Then the malls to the east, with the fountain of Pavilion, and Jalan Alor.
// Looked up on 24 December 2026 in Google Street View of 2024 and in photos of Starhill Global REIT, Wikipedia, iStock,
// Alamy, Dreamstime and McDonald's Malaysia. Simplified, and the pictures on the screens are made up.
//
// Every place has a file of its own in this folder, and this file puts them together:
//   lot10.js  sungeiwang.js  fahrenheit.js  starhill.js  pavilion.js  crossing.js  (the houses)
//   corners.js (what stands on the corners and islands of the crossing)  track.js (along the monorail)  street.js (hedges, railings, lamps, Jalan Alor)
//   helpers.js (what they share)  bridges.js  pictures.js. The crossing itself, its kerbs and its paint: shared/crossing.js

import { PICTURES as AT_BRIDGES } from './bridges.js';
import { PICTURES as AT_CROSSING, plaza, redTower, wolo, yayasan } from './crossing.js';
import { PICTURES as AT_FAHRENHEIT, fahrenheit, fahrenheitNear } from './fahrenheit.js';
import { PICTURES as AT_LOT10, lot10 } from './lot10.js';
import { PICTURES as AT_PAVILION, pavilion, pavilionNear } from './pavilion.js';
import { PICTURES as AT_STARHILL, starhill, starhillNear } from './starhill.js';
import { PICTURES as AT_SUNGEI, sungei, sungeiNear } from './sungeiwang.js';
import { ribbons } from './track.js';

// The second sheet of the station: the pictures of all fronts. Empty as long as no place has one.
export const FRONTS = { ...AT_LOT10, ...AT_SUNGEI, ...AT_FAHRENHEIT, ...AT_STARHILL, ...AT_PAVILION, ...AT_CROSSING, ...AT_BRIDGES };

export { screen } from './helpers.js';
export { LIGHTS, lights } from './crossing.js';
export { FANS, GATE, STUBS, TUBS, corners } from './corners.js';
export { CORNER_FOOT, POSTS, ROYAL, WAVES, cube, lot10Near } from './lot10.js';
export { crystalFountain } from './pavilion.js';
export { fahrenheitNear, pavilionNear };
export { starhillNear, sungeiNear };
export { COLUMNS, wraps } from './track.js';
export { ALOR, ALOR_STALLS, HEDGES, RAILINGS, alor, hedgePieces, hedges, lantern, railings } from './street.js';

// street(ring): the height of the street there, as the houses of the map have it.
export function* fronts(t, street) {
  lot10(t, street);
  yield;
  plaza(t, street);
  yield;
  wolo(t, street);
  yield;
  yayasan(t, street);
  yield;
  sungei(t, street);
  yield;
  fahrenheit(t, street);
  yield;
  starhill(t, street);
  pavilion(t, street);
  yield;
  redTower(t, street);
  yield;
  ribbons(t);
}
