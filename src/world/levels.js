// Raised roads, ramps and stairs whose height was worked out wrongly. The map says of a road only whether it is a bridge, and which of several bridges lies on top. How high
// each one is comes from scripts/lib/roads.mjs. At a few places that went wrong, and something lay in the way of a train. They get other heights here, as soon as a tile is
// unpacked, so that what is drawn, what one bumps into, the cars in the jam and the guide all know the same. No way is added and none taken away: the streets of the jams are known by
// their number, see src/roads/pieces.js. tests/levels.test.js looks along all tracks for what is in the way of a train.
//
// How high these roads really are is not known. What is known, and what only follows from the map, stands in docs/handover/tunnels.md.

import { TILE } from '../../shared/geo.js';
import { BRIDGE, ROAD } from '../../shared/kinds.js';
import { follow } from './ends.js';

// Junctions that hung in the air: [x0, z0, x1, z1]. What is no bridge on the map lies on the ground there, except for the points below.
export const FLAT = [
  [2640, 6393, 3005, 6725], // the roundabout "Bulatan Billion" near Taman Mutiara, up to 12 m high, with ramps through the Kajang Line. It is the lowest of three levels: over it lie Jalan Cheras and the Middle Ring Road 2
  [-4115, 18180, -3945, 18345], // Jalan Putra Permai and Persiaran Lestari Perdana near Taman Equine: the Putrajaya Line goes below them, see BENDS in scripts/lib/settle.mjs
];

// Points of ways: [x, z, how high over the ground now], and where to, if it moves. Between two such points of the same way it rises evenly.
export const POINTS = [
  // Titiwangsa: Jalan Tun Razak lay right under the beams of the KL Monorail. Now it comes down in front of them, as the other half of the same flyover beside it does.
  // It lies 1 m further away from that half, so that a column of the monorail fits between the two.
  [-1440.9, -1803.4, 10.8], [-1516.8, -1779, 6, -1516.6, -1778.4], [-1528.9, -1773.9, 5.2, -1528.5, -1772.9], [-1571.7, -1755.9, 2.6, -1571.3, -1755], [-1662.8, -1717.8, 0], [-1691.6, -1706.2, 0],
  // Bulatan Billion: the ends of the flyover Jalan Cheras stay, and so does the road from the bridge in the north-east, which comes down to the junction now
  [2764, 6412, 5.8], [2771.2, 6404.8, 5.8], [2965.6, 6418.4, 1.2], [2952.4, 6428.5, 0.4], [2949.5, 6416.6, 0.4], [2934.3, 6392.5, 0], [2938.6, 6385, 0],
  // Three columns of the Kajang Line stood 1 m in these roads
  [2836.1, 6548.5, 0, 2835.7, 6549.4], [2870.7, 6578.3, 0, 2870.3, 6579.3], [2861.4, 6574.5, 0, 2861, 6575.5],
  // The ramp to the ring road begins on the ground. It goes below the train, and higher and higher in a loop over the ring road
  [2907.1, 6603.8, 0], [2896.2, 6603, 0.7, 2896.9, 6601.7], [2861.8, 6582.3, 3.1], [2816, 6577.8, 5], [2777.4, 6584.7, 7], [2742.9, 6609.2, 8.9], [2712.2, 6637.1, 10.8], [2681.5, 6665, 12.4], [2655.1, 6688.4, 13.9], [2626, 6698.7, 15.7],
  [2603.3, 6693.3, 17.5], [2592.2, 6684.4, 18.2], [2583, 6661.5, 19.3], [2591.7, 6632.4, 20.6], [2606.1, 6617.9, 20.8],
  // South of the station Taman Equine a service road over the tracks was 5 cm too low
  [-4552.1, 18915.4, 2.2], [-4545.4, 18905.4, 3.7, -4545.2, 18905.5], [-4538.7, 18895.3, 5.3, -4538.3, 18895.6], [-4532, 18885.2, 6.7], [-4525.2, 18875.1, 7.7], [-4518.5, 18865, 8.3],
  // Universiti: the ramp to the SPE Highway stood out over the Kelana Jaya Line beside it. It lies up to 1.3 m further away from it now, as high as before
  [-5263.3, 4793, 12.3, -5263.4, 4793.6], [-5257.7, 4787.4, 13.1, -5257.6, 4788.6], [-5250.4, 4786, 13.9, -5250.4, 4787.3], [-5238.8, 4786.7, 14.8, -5238.8, 4787.7], [-5227.2, 4787.4, 15.3, -5227.2, 4788],
  // Two roads over the KLIA Transit, the expressway Lembah Klang Selatan and the road from Labohan Dagang to Nilai: the beam of a column below them hung 60 cm too low over the rails
  [-1556.8, 20037.5, 6.2], [-1570.4, 20035.1, 6.7], [-1584.1, 20032.8, 7.1], [-1597.7, 20030.4, 7.1], [-1611.3, 20028.1, 6.6], [-1624.9, 20025.7, 6.1],
  [-639.7, 38967.1, 6.1], [-626.2, 38966.7, 6.6], [-612.8, 38966.3, 7.1], [-599.3, 38966, 7.1], [-585.9, 38965.6, 6.5],
];
// The same, only for ways on foot: a street that passes there stays where it is
export const WALKS = [
  // Taman Equine: the stairs of the footbridge turned back over the rails. Now the bridge goes 1.8 m further, and the stairs go straight down between the tracks and Jalan PP 31
  [-4155.2, 18425.6, 6.2, -4153.8, 18426.8], [-4158.1, 18429.5, 3.1, -4157.2, 18430.8], [-4153.7, 18433.6, 0, -4160.5, 18434.9],
  // A footbridge beside Jalan Sarawak, near Pudu: the foot of its stairs touched the trains of the Ampang and Sri Petaling lines
  [-248.9, 2252.5, 0.1, -248.2, 2251.6],
];

// Gives the ways of a tile these heights, and their columns the right length.
export function level(tile, { flat = FLAT, points: high = POINTS, walks: foot = WALKS } = {}) {
  const { ox, oz } = tile, squares = flat.filter(([x0, z0, x1, z1]) => x0 <= ox + TILE && x1 >= ox && z0 <= oz + TILE && z1 >= oz);
  const near = ([x, z]) => x > ox - 1 && x < ox + TILE + 1 && z > oz - 1 && z < oz + TILE + 1, all = high.filter(near), walks = [...all, ...foot.filter(near)];
  if (!squares.length && !walks.length) return tile;
  for (const e of tile.roads) {
    const points = e.cls >= ROAD.path ? walks : all;
    const { n, flags } = e, old = { n, pts: e.pts, lift: e.lift ?? new Float32Array(n) }, lift = old.lift.slice(), pts = old.pts.slice(), low = e.lift && !(flags & BRIDGE);
    let before = -1;
    for (let i = 0; i < n; i++) {
      const x = ox + pts[i * 2], z = oz + pts[i * 2 + 1], point = points.find(([px, pz]) => Math.hypot(px - x, pz - z) < 0.15);
      if (!point) {
        if (low && squares.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1)) lift[i] = 0;
        continue;
      }
      const [, , up, tx = x, tz = z] = point;
      lift[i] = up;
      if (before >= 0) between(old, lift, before, i);
      before = i;
      pts.set([tx - ox, tz - oz], i * 2);
    }
    if (lift.every((h, i) => h === old.lift[i]) && pts.every((v, i) => v === old.pts[i])) continue;
    Object.assign(e, { pts, lift: lift.some((h) => h > 0) ? lift : null });
    if (!e.lift && e.cls === ROAD.steps && e.width < STAIRS) e.cls = ROAD.path; // it was a path, until it had to get up here
    follow(tile, old, e);
  }
  return tile;
}

const STAIRS = 2.3; // metres: stairs of the map are wider. What is narrower is a path that was too steep, see emit() in scripts/lib/roads.mjs

// From the point a of a way up to its point b
function between({ pts }, lift, a, b) {
  const s = [0];
  for (let i = a + 1; i <= b; i++) s.push(s.at(-1) + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]));
  for (let i = a + 1; i < b; i++) lift[i] = lift[a] + ((lift[b] - lift[a]) * s[i - a]) / s.at(-1);
}
