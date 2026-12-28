// Parts of stations that the map only has as "a building on layer 1". Drawn as houses they were flats on columns beside the platform, with
// windows and air conditioners over the road. What they really are was looked up from above in satellite pictures, 25 December 2026.
// Each is the middle of its corners, [x, z]. When the map is built anew this list has to be looked through again.

import { ROAD, STYLE } from './kinds.js';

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

// Where the map was built, footbridges were cut where they ran through a station or its stairs. What was left hanging in the air right at the
// stairs was looked for on 27 December 2026. Each is the first point of a footbridge or of steps.
const SCRAPS = [ // short pieces that lead nowhere
  [1408.8, -749.5], [1406.2, -740.2], // Damai
  [2648.3, -1001.5], [2648.4, -1011.1], // Jelatek
  [-1805.1, -1712.5], [-1744.4, -1712.4], // Titiwangsa
  [-30095.4, 15722.6], // Seri Andalas
  [-29998.6, 16884.3, 3], // Klang Jaya, the piece of 3 m
  [-1389.6, 2066.6], // Maharajalela
];
// Steps that ended up to two metres over the street. They go down to it: [x, z, which point, 0 is the first and -1 the last].
const FEET = [
  [-13082.7, 938.3, 0], // Surian
  [-15483.8, -2090.5, -1], // Kwasa Damansara
  [-9222.7, -5538.1, 0], // Sri Damansara Timur
  [-29998.6, 16884.3, 0], // Klang Jaya
  [-30102.6, 15748.7, -1], // Seri Andalas
];
// A hole of 7 m in the long footbridge at Bukit Dukung: [the first point of the piece, the place it goes on to].
const HOLES = [[6614.6, 14482.9, 6626.4, 14509.7]];

const lengthOf = (p) => {
  let sum = 0;
  for (let i = 2; i < p.length; i += 2) sum += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
  return sum;
};

function mendBridges(tile) {
  const { ox, oz } = tile, near = ([x, z]) => x > ox - 200 && x < ox + 1200 && z > oz - 200 && z < oz + 1200;
  const scraps = SCRAPS.filter(near), feet = FEET.filter(near), holes = HOLES.filter(near);
  if (!scraps.length && !feet.length && !holes.length) return;
  tile.roads = tile.roads.filter((e) => {
    if (!e.lift || e.cls < ROAD.plaza) return true;
    const here = ([x, z]) => Math.hypot(e.pts[0] + ox - x, e.pts[1] + oz - z) < 0.3;
    if (scraps.some((s) => here(s) && lengthOf(e.pts) < (s[2] ?? 12) + 0.5)) return false;
    const foot = feet.find(here), hole = holes.find((h) => here(h) && e.lift.at(-1) > 5);
    if (foot && Math.max(...e.lift) < 1) e.lift = null; // a path, not a bridge
    else if (foot) e.lift[foot[2] < 0 ? e.lift.length - 1 : 0] = 0;
    if (hole) Object.assign(e, { pts: Float32Array.of(...e.pts, hole[2] - ox, hole[3] - oz), lift: Float32Array.of(...e.lift, e.lift.at(-1)), n: e.n + 1 });
    return true;
  });
}

export function mendLinks(tile) {
  mendBridges(tile);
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
