// Parts of stations that the map only has as "a building on layer 1". Drawn as houses they were flats on columns beside the platform, with
// windows and air conditioners over the road. What they really are was looked up from above in satellite pictures, 25 December 2026.
// Each is the middle of its corners, [x, z]. When the map is built anew this list has to be looked through again.

import { STYLE } from './kinds.js';

// The building of the station itself, or its stairs to the street: the game draws its own there.
const OWN = [
  [-24982.1, 10020.8], // Seksyen 7 Shah Alam: the stairs and escalators on the south side
  [3191.6, 7356.6], // Taman Mutiara: the hall
];
// Covered footbridges between a station and the other side of the road.
const BRIDGES = [
  [-28863.7, 10990.5], // Jalan Meru, below the track
  [3133.8, 7305.4], // Taman Mutiara: the long way along Jalan Mutiara Timur
  [3268.6, 7397.2], // Taman Mutiara: gate A
  [-7631.7, 3233.5], // Phileo Damansara, over the highway
  [-11508.4, -4385.3], // Sri Damansara Barat, to the car park
  [-3573.9, -4072.4], // Kentonmen: gate B
  [-5625.5, 19316.4], // Putra Permai
];
const HEIGHT = 3.9; // metres from the bottom of such a bridge to the top of its roof

export function mendLinks(tile) {
  const near = ([x, z]) => x > tile.ox - 200 && x < tile.ox + 1200 && z > tile.oz - 200 && z < tile.oz + 1200, own = OWN.filter(near), bridges = BRIDGES.filter(near);
  if (!own.length && !bridges.length) return tile;
  tile.buildings = tile.buildings.filter((b) => {
    if (b.min < 2) return true;
    const [r] = b.rings;
    let x = tile.ox, z = tile.oz;
    for (let i = 0; i < r.length; i += 2) {
      x += (r[i] * 2) / r.length;
      z += (r[i + 1] * 2) / r.length;
    }
    const here = ([px, pz]) => Math.hypot(px - x, pz - z) < 1;
    if (bridges.some(here)) Object.assign(b, { bridge: true, style: STYLE.canopy, pitched: false, h: b.min + HEIGHT });
    return !own.some(here);
  });
  return tile;
}
