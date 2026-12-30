// Where a street, a path or a square lies over tracks that run in an open cutting. There the cutting has a roof, as under a real street: the walls beside the tracks
// go up to a slab, the ground on it is whole, and at both ends a wall stands across. See box() in src/transit/track.js and docs/handover/tunnels.md. The map knows
// such places, but not how long the roof is. Where a street crosses an open cutting and has no entry here, it ends at the walls: tests/overtracks.test.js looks for them.
//
// from, to: where the roof begins and ends, in the middle between the two tracks. A place in a tunnel or in a half-sunken station does as well: the roof ends at its mouth.
// roof: how high its top is, where the rails lie too high for one below the ground. It stands out of the ground then: places in a line, [x, z, height in the world].
// doors: gaps in the low walls on such a roof, for a way that leads on to it: the middle of the gap [x, z] and half its width.
export const COVERS = [
  { name: 'Hang Tuah', from: [-681.3, 1938.6], to: [-655, 1958.6] }, // both sides of Jalan Hang Tuah, and the paths beside them
  { name: 'Sri Rampai, Jalan 1/27A', from: [2844.4, -4614.4], to: [2837, -4647.2] }, // a loop: it leads over the tracks twice
  { name: 'Sri Rampai, the mouth of the tunnel', from: [2893.5, -4386], to: [2890.5, -4401.5] },
  // Pasar Seni, beside the river: a path of the map runs right over the tracks up to a place where a footbridge over the river and three stairs meet. So the tunnel goes
  // on below it, and its roof comes out of the ground as a ramp. The ways on it are in shared/stations.js. No photo of it is known: this follows from the map.
  { name: 'Pasar Seni', from: [-1840, 1360], to: [-1843.74, 1378.6] },
  {
    name: 'Pasar Seni, the ramp', from: [-1843.74, 1378.6], to: [-1848.71, 1410.4],
    roof: [[-1843.74, 1378.6, 36.92], [-1845.15, 1386, 37.38], [-1846.57, 1394, 37.87], [-1847.8, 1402, 38.36], [-1848.33, 1406.9, 38.66], [-1848.71, 1410.4, 38.66]],
    doors: [[-1853.1, 1407.9, 1.1], [-1843.89, 1408.9, 1.1]],
  },
];

// How high the top of a roof is at a place, along the line between its places.
export function topAt({ roof }, x, z) {
  let i = 1;
  const f = (k) => {
    const [ax, az] = roof[k - 1], [bx, bz] = roof[k];
    return ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2);
  };
  while (i < roof.length - 1 && f(i) > 1) i++;
  return roof[i - 1][2] + (roof[i][2] - roof[i - 1][2]) * f(i);
}
