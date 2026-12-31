// How much light gets to a place in the cabin of the first Proton Saga whose parts move: worked out once for every corner of its shape, from the windows and from what stands in the way.
// Only the files of that cabin load this. It knows them as boxes: whoever moves the dashboard, the console or a seat has to move its box here too.

import { add, mix, soft } from './carshapes.js';
import { SEAT_X, SEAT_Z } from './sagaseats.js';

// 96 looks all around, evenly spread, and how bright it is outside there: the ground gives back less than half of what the sky gives.
const MANY = 96, LOOKS = Array.from({ length: MANY }, (_, i) => { const y = 1 - (2 * i + 1) / MANY, r = Math.sqrt(1 - y * y), t = i * 2.399963; return [Math.cos(t) * r, y, Math.sin(t) * r]; });
const OUTSIDE = LOOKS.map(([, y]) => mix(0.42, 1, soft(-0.08, 0.08, y)));
// The windows, told by a place on their plane: 1 where one looks out, 0 where there is a pillar or a frame
const within = (v, a, b) => soft(a - 0.015, a + 0.015, v) * (1 - soft(b - 0.015, b + 0.015, v));
const beside = (x, y) => {
  if (y < 0.86 || y > 1.31) return 0;
  const post = -0.172 - (y - 0.872) * 0.15;
  return within(y, 0.89, 1.287) * Math.max(within(x, post + 0.038, 0.67 - (y - 0.9) * 1.27), within(x, -1.05 + (y - 0.95) * 0.45, post - 0.038));
};
const ahead = (_, y, z) => within(y, 0.915, 1.295) * within(Math.abs(z), -1, 0.66 - (y - 0.9) * 0.42), behind = (_, y, z) => within(y, 1.01, 1.295) * within(Math.abs(z), -1, 0.57 - (y - 1) * 0.3);
// The cabin as planes: which way each looks, how far out it is, how much light its lining throws back, and its windows. The windscreen is bent: the last number says how much nearer it is beside the middle
const WALLS = [
  [0, -1, 0, -0.3, 0.05], [0, 1, 0, 1.345, 0.05], [1, 0, 0, 0.86, 0.05], [-1, 0, 0, 1.45, 0.05], [0, 0, 1, 0.68, 0.1], [0, 0, -1, 0.68, 0.1],
  [0, 0.438, 0.899, 1.0236, 0.16, beside], [0, 0.438, -0.899, 1.0236, 0.16, beside], [0.58, 0.8146, 0, 1.2577, 0.2, ahead, 0.13], [-0.5737, 0.8193, 0, 1.6523, 0.2, behind],
];
// What stands in there, as boxes a little smaller than the real things, and how much light each throws back
// The last number: in which frame the box stands. 0 is straight, in 1 and 2 it leans back like the front seats and the back seat: x is then how far a place is in front of that, y how far up along it.
const LEANS = [[1, 0], [0.9659, 0.2588], [0.9546, 0.298]];
const pair = ([a, b, c, d, z0, z1, own, frame]) => [[a, b, c, d, SEAT_Z + z0, SEAT_Z + z1, own, frame], [a, b, c, d, -SEAT_Z - z1, -SEAT_Z - z0, own, frame]];
const THINGS = [
  ...pair([SEAT_X - 0.04, SEAT_X + 0.44, 0.345, 0.405, -0.215, 0.215, 0.1]), ...pair([SEAT_X + 0.17, SEAT_X + 0.43, 0.405, 0.452, -0.215, 0.215, 0.1]),
  ...pair([0.053 + SEAT_X * 0.9659, 0.125 + SEAT_X * 0.9659, 0.43 - SEAT_X * 0.2588, 0.92 - SEAT_X * 0.2588, -0.205, 0.205, 0.1, 1]), ...pair([SEAT_X - 0.2, SEAT_X - 0.115, 0.985, 1.125, -0.105, 0.105, 0.1]),
  [-0.86, -0.375, 0.33, 0.455, -0.62, 0.62, 0.12], [-0.57, -0.38, 0.455, 0.5, -0.55, 0.55, 0.12], [-0.765, -0.7, 0.68, 1.27, -0.59, 0.59, 0.12, 2], [-0.765, -0.57, 0.7, 0.8, 0.575, 0.6, 0.12, 2], [-0.765, -0.57, 0.7, 0.8, -0.6, -0.575, 0.12, 2], [-1.45, -1.1, 0.88, 0.918, -0.66, 0.66, 0.07],
  // The dashboard: its upper pad, the beam below it, the box with the vents, the glove box, heater and radio, the panel below the wheel, and the hood over the instruments
  [0.762, 0.9, 0.887, 0.928, -0.61, 0.61, 0.05], [0.69, 0.86, 0.765, 0.845, -0.64, -0.155, 0.05], [0.645, 0.86, 0.775, 0.845, -0.15, 0.09, 0.05], [0.645, 0.86, 0.775, 0.852, 0.53, 0.645, 0.05], [0.645, 0.86, 0.775, 0.795, 0.09, 0.53, 0.05],
  [0.735, 0.86, 0.57, 0.75, -0.64, -0.155, 0.05], [0.647, 0.86, 0.605, 0.77, -0.13, 0.115, 0.05], [0.665, 0.8, 0.715, 0.765, 0.395, 0.65, 0.05], [0.71, 0.79, 0.585, 0.71, 0.395, 0.65, 0.05],
  [0.625, 0.7, 0.948, 0.957, 0.13, 0.482, 0.05], [0.7, 0.82, 0.925, 0.942, 0.13, 0.482, 0.05], [0.65, 0.8, 0.8, 0.935, 0.107, 0.143, 0.05], [0.65, 0.8, 0.8, 0.935, 0.469, 0.505, 0.05], [0.755, 0.86, 0.79, 0.905, 0.11, 0.5, 0.05],
  // Between the seats: the tray, the flat top in front and behind, and the box at its end
  [0.58, 0.655, 0.3, 0.42, -0.084, 0.084, 0.05], [0.2, 0.535, 0.3, 0.397, -0.069, 0.069, 0.05], [0.01, 0.2, 0.3, 0.397, -0.058, 0.058, 0.05], [-0.115, -0.012, 0.3, 0.41, -0.046, 0.046, 0.05],
];
// 40,000 corners ask for their light while the page starts, so all that depends only on the look is ready before, in flat lists. Of each box: along x, y and z of its frame the near side, the far side and how fast one gets there, then how much light it throws back, and its frame
const RAYS = LOOKS.map((d, i) => {
  const over = LEANS.map(([c, s]) => [1 / (d[0] * c + d[1] * s), 1 / (d[1] * c - d[0] * s), 1 / d[2]]);
  const boxes = THINGS.flatMap((b) => { const frame = b[7] ?? 0; return [...over[frame].flatMap((k, n) => (k < 0 ? [b[2 * n + 1], b[2 * n], k] : [b[2 * n], b[2 * n + 1], k])), b[6], frame]; });
  return { d, out: OUTSIDE[i], boxes: Float64Array.from(boxes), walls: WALLS.map((w) => [w, w[0] * d[0] + w[1] * d[1] + w[2] * d[2]]).filter(([, to]) => to > 1e-5) };
}), EACH = 11, LAST = THINGS.length * EACH, FROM = new Float64Array(2 * LEANS.length);
export function light([x, y, z], [nx, ny, nz]) {
  const ox = x + nx * 0.006, oy = y + ny * 0.006, oz = z + nz * 0.006;
  for (let f = 0; f < LEANS.length; f++) { const c = LEANS[f][0], s = LEANS[f][1]; FROM[2 * f] = ox * c + oy * s; FROM[2 * f + 1] = oy * c - ox * s; }
  let got = 0, all = 0;
  for (let r = 0; r < MANY; r++) {
    const { d, out, boxes, walls } = RAYS[r], share = d[0] * nx + d[1] * ny + d[2] * nz;
    if (share < 0.02) continue;
    all += share * out;
    let far = Infinity, wall = null, own = -1;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i][0], t = Math.max(0, (w[3] - (w[6] ?? 0) * oz * oz - w[0] * ox - w[1] * oy - w[2] * oz) / walls[i][1]);
      if (t < far) { far = t; wall = w; }
    }
    for (let i = 0; i < LAST; i += EACH) {
      const f = 2 * boxes[i + 10], px = FROM[f], kx = boxes[i + 2];
      let from = (boxes[i] - px) * kx, to = (boxes[i + 1] - px) * kx;
      if (to < 0 || from >= far) continue;
      const py = FROM[f + 1], ky = boxes[i + 5], y0 = (boxes[i + 3] - py) * ky, y1 = (boxes[i + 4] - py) * ky;
      if (y0 > from) from = y0;
      if (y1 < to) to = y1;
      if (from >= to || from >= far) continue;
      const kz = boxes[i + 8], z0 = (boxes[i + 6] - oz) * kz, z1 = (boxes[i + 7] - oz) * kz;
      if (z0 > from) from = z0;
      if (z1 < to) to = z1;
      if (from > 0 && from < to && from < far) { far = from; own = boxes[i + 9]; }
    }
    if (own >= 0) got += share * own;
    else { const open = wall[5] ? wall[5](ox + d[0] * far, oy + d[1] * far, oz + d[2] * far) : 0; got += share * (wall[4] + (out - wall[4]) * open); }
  }
  return 1 - Math.min(1, 0.07 + 1.5 * (got / all) ** 0.7); // light that is thrown back more than once helps the dark places most
}

// The light around a small thing: looked up once for each of the six directions, and mixed for all of its places.
const SIX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export function around(c, far = 0.015) {
  const six = SIX.map((d) => light(add(c, d, far), d));
  return (_, [x, y, z]) => x * x * six[x > 0 ? 0 : 1] + y * y * six[y > 0 ? 2 : 3] + z * z * six[z > 0 ? 4 : 5];
}
