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

// Longer footbridges that were cut there, 28 December 2026. In reality they lead into the ticket hall. In the game people come and go by the stairs of the station,
// so what crosses a street comes down beside those, what stops just in front of the hall reaches its wall, and a stump that leads nowhere is gone.
// at: the loose end. off: so many points of the way go, all of them without a number. steps: from what is left (`from`, if that is not `at`) down to the street, there. to: on to
// that place, [x, z, metres over the ground], without a third number as high as before.
const ENDS = [
  // Bangsar: the bridge along the east side, cut in two by the stairs of exit A, and the stump over the street in the west
  { at: [-3610.9, 3381.6], off: 2, from: [-3621.3, 3395.2], steps: [-3614.2, 3385.9] }, { at: [-3606.3, 3375.6], off: 2, from: [-3597, 3363.5], steps: [-3604.1, 3372.8] }, { at: [-3647.2, 3378.6] },
  // Titiwangsa, LRT: three stumps, the bridge beside exit E, the bridge to the hall
  { at: [-1818.6, -1725.4] }, { at: [-1802.6, -1727.7] }, { at: [-1801.2, -1722] },
  { at: [-1799.1, -1708.6], off: 0, steps: [-1797.5, -1699.2] }, { at: [-1805.5, -1734.7], off: 0, to: [-1807.6, -1734.5, 6.4] },
  // Titiwangsa, KL Monorail: a bridge to each side of the hall, and the landing that reached beyond its end
  { at: [-1733.9, -1688.2], off: 0, to: [-1734.6, -1689.9, 6.2] }, { at: [-1727.4, -1706.5], off: 0, to: [-1726.3, -1703.5, 6.2] }, { at: [-1709.5, -1713.7], off: 1 },
  // Sultan Ismail: beside exit B
  { at: [-1925.2, -378.4], off: 0, steps: [-1926, -368.7] },
  // Ara Damansara: stairs up to 16 m with nothing there, the piece behind them, steps below the platforms, and the bridge beside exit A
  { at: [-13937.5, 5534] }, { at: [-13909.8, 5496.2] }, { at: [-13898.4, 5500.5] }, { at: [-13877.3, 5491.5], off: 1, from: [-13872.5, 5480.2], steps: [-13877.1, 5491] },
  // Kampung Batu: steps and ramps that the stairs of exit A cut. The ramp now ends where the steps begin.
  { at: [-4053.2, -5272.5] }, { at: [-4055.5, -5275.1], off: 2, from: [-4063.1, -5283.8], steps: [-4056.2, -5276] }, { at: [-4046.1, -5280.1], off: 4 }, { at: [-4047.5, -5273.3] },
  { at: [-4050.8, -5274], off: 8, to: [-4063.1, -5283.8] },
];
// In front of those steps no tree stands: strips [x, z, to x, to z, wide], from half way down to 8 m beyond their foot.
export const LANDINGS = ENDS.flatMap(({ at: [x, z], steps, from = [x, z] }) => {
  if (!steps) return [];
  const [fx, fz] = steps, l = Math.hypot(fx - from[0], fz - from[1]), q = 8 / l;
  return [[(from[0] + fx) / 2, (from[1] + fz) / 2, fx + (fx - from[0]) * q, fz + (fz - from[1]) * q, 5]];
});
// Columns that held what is gone.
const BARE = [[-4056.5, -5276.3], [-4082.3, -5306.7], [-4069.9, -5295.9]];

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

function mendEnds(tile) {
  const { ox, oz } = tile, mine = ([x, z]) => x >= ox && x < ox + 1000 && z >= oz && z < oz + 1000, is = (e, i, [x, z]) => Math.hypot(e.pts[i * 2] + ox - x, e.pts[i * 2 + 1] + oz - z) < 0.1;
  for (const { at, off = Infinity, steps, to } of ENDS.filter((q) => mine(q.at))) {
    const e = tile.roads.find((q) => q.lift && q.cls >= ROAD.plaza && (is(q, 0, at) || is(q, q.n - 1, at)));
    if (!e) continue;
    if (off >= e.n - 1) {
      tile.roads.splice(tile.roads.indexOf(e), 1);
      continue;
    }
    // Points as [x, z, height], from the end that stays to the loose one
    const first = is(e, 0, at), n = e.n - off, line = Array.from({ length: n }, (_, i) => (first ? e.n - 1 - i : i)).map((i) => [e.pts[i * 2], e.pts[i * 2 + 1], e.lift[i]]);
    const end = line[n - 1], put = (way, points) => {
      if (first) points.reverse();
      return Object.assign(way, { n: points.length, pts: Float32Array.from(points.flatMap(([x, z]) => [x, z])), lift: Float32Array.from(points, (p) => p[2]) });
    };
    if (steps) tile.roads.push(put({ ...e, cls: ROAD.steps, a: -1, b: -1, ta: 0, tb: 0 }, [end, [steps[0] - ox, steps[1] - oz, 0]]));
    if (to) line.push([to[0] - ox, to[1] - oz, to[2] ?? end[2]]);
    put(e, line);
    Object.assign(e, first ? { a: -1, ta: 0 } : { b: -1, tb: 0 });
  }
  if (!BARE.some(mine)) return;
  const c = tile.columns, list = []; // a new list: the old one belongs to the data of the map
  for (let i = 0; i < c.length; i += 6) if (!BARE.some(([x, z]) => Math.hypot(c[i] / 10 + ox - x, c[i + 1] / 10 + oz - z) < 0.15)) list.push(...c.slice(i, i + 6));
  tile.columns = list;
}

export function mendLinks(tile) {
  mendBridges(tile);
  mendEnds(tile);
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
