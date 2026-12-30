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
// The cabin as planes: which way each looks, how far out it is, how much light its lining throws back, and its windows
const WALLS = [
  [0, -1, 0, -0.3, 0.05], [0, 1, 0, 1.345, 0.26], [1, 0, 0, 0.86, 0.05], [-1, 0, 0, 1.45, 0.05], [0, 0, 1, 0.68, 0.1], [0, 0, -1, 0.68, 0.1],
  [0, 0.438, 0.899, 1.0236, 0.16, beside], [0, 0.438, -0.899, 1.0236, 0.16, beside], [0.618, 0.786, 0, 1.2018, 0.2, ahead], [-0.5737, 0.8193, 0, 1.6523, 0.2, behind],
];
// What stands in there, as boxes a little smaller than the real things, and how much light each throws back
// The last number: in which frame the box stands. 0 is straight, in 1 and 2 it leans back like the front seats and the back seat: x is then how far a place is in front of that, y how far up along it.
const LEANS = [[1, 0], [0.9291, 0.3697], [0.9546, 0.298]];
const pair = ([a, b, c, d, z0, z1, own, frame]) => [[a, b, c, d, SEAT_Z + z0, SEAT_Z + z1, own, frame], [a, b, c, d, -SEAT_Z - z1, -SEAT_Z - z0, own, frame]];
const THINGS = [
  ...pair([SEAT_X, SEAT_X + 0.455, 0.345, 0.44, -0.215, 0.215, 0.1]), ...pair([0.102 + SEAT_X * 0.9291, 0.2 + SEAT_X * 0.9291, 0.4 - SEAT_X * 0.3697, 0.92 - SEAT_X * 0.3697, -0.19, 0.19, 0.1, 1]), ...pair([SEAT_X - 0.265, SEAT_X - 0.18, 0.975, 1.13, -0.1, 0.1, 0.1]),
  [-0.86, -0.375, 0.33, 0.455, -0.62, 0.62, 0.12], [-0.57, -0.38, 0.455, 0.5, -0.55, 0.55, 0.12], [-0.765, -0.7, 0.68, 1.27, -0.59, 0.59, 0.12, 2], [-0.765, -0.57, 0.7, 0.8, 0.575, 0.6, 0.12, 2], [-0.765, -0.57, 0.7, 0.8, -0.6, -0.575, 0.12, 2], [-1.45, -1.1, 0.88, 0.918, -0.66, 0.66, 0.07],
  // The dashboard: its upper pad, the beam below it, the box with the vents, the glove box, heater and radio, the panel below the wheel, and the hood over the instruments
  [0.8, 0.9, 0.872, 0.9, -0.655, 0.655, 0.05], [0.65, 0.86, 0.75, 0.843, -0.66, 0.09, 0.05], [0.65, 0.86, 0.75, 0.843, 0.55, 0.66, 0.05], [0.66, 0.86, 0.745, 0.778, 0.09, 0.55, 0.05], [0.592, 0.7, 0.782, 0.85, -0.112, 0.112, 0.05],
  [0.725, 0.86, 0.57, 0.735, -0.64, -0.16, 0.05], [0.645, 0.86, 0.597, 0.74, -0.12, 0.12, 0.05], [0.735, 0.86, 0.545, 0.735, 0.145, 0.65, 0.05],
  [0.7, 0.86, 0.938, 0.952, 0.14, 0.51, 0.05], [0.67, 0.83, 0.82, 0.93, 0.106, 0.122, 0.05], [0.67, 0.83, 0.82, 0.93, 0.52, 0.536, 0.05], [0.66, 0.82, 0.794, 0.81, 0.11, 0.53, 0.05], [0.835, 0.86, 0.79, 0.93, 0.11, 0.53, 0.05],
  // Between the seats: the tray, the flat top, the box behind it, and the tunnel
  [0.57, 0.655, 0.3, 0.415, -0.09, 0.09, 0.05], [-0.01, 0.53, 0.3, 0.366, -0.083, 0.083, 0.05], [-0.245, -0.045, 0.3, 0.34, -0.083, 0.083, 0.05], [-0.68, -0.25, 0.3, 0.33, -0.075, 0.075, 0.05],
];
const RAYS = LOOKS.map((d, i) => ({ d, out: OUTSIDE[i], over: LEANS.map(([c, s]) => [1 / (d[0] * c + d[1] * s), 1 / (d[1] * c - d[0] * s), 1 / d[2]]), walls: WALLS.map((w) => [w, w[0] * d[0] + w[1] * d[1] + w[2] * d[2]]).filter(([, to]) => to > 1e-5) }));
export function light([x, y, z], [nx, ny, nz]) {
  const ox = x + nx * 0.006, oy = y + ny * 0.006, oz = z + nz * 0.006;
  const from0 = LEANS.map(([c, s]) => [ox * c + oy * s, oy * c - ox * s]);
  let got = 0, all = 0;
  for (const { d, out, over, walls } of RAYS) {
    const share = d[0] * nx + d[1] * ny + d[2] * nz;
    if (share < 0.02) continue;
    all += share * out;
    let far = Infinity, wall = null, own = -1;
    for (const [w, to] of walls) {
      const t = Math.max(0, (w[3] - w[0] * ox - w[1] * oy - w[2] * oz) / to);
      if (t < far) { far = t; wall = w; }
    }
    for (const b of THINGS) {
      const frame = b[7] ?? 0, [px, py] = from0[frame], [kx, ky, kz] = over[frame], ax = (b[0] - px) * kx, bx = (b[1] - px) * kx;
      let from = Math.min(ax, bx), to = Math.max(ax, bx);
      if (to < 0 || from > far) continue;
      const ay = (b[2] - py) * ky, by = (b[3] - py) * ky, az = (b[4] - oz) * kz, bz = (b[5] - oz) * kz;
      from = Math.max(from, Math.min(ay, by), Math.min(az, bz));
      to = Math.min(to, Math.max(ay, by), Math.max(az, bz));
      if (from > 0 && from < to && from < far) { far = from; own = b[6]; }
    }
    if (own >= 0) got += share * own;
    else { const open = wall[5] ? wall[5](ox + d[0] * far, oy + d[1] * far, oz + d[2] * far) : 0; got += share * (wall[4] + (out - wall[4]) * open); }
  }
  return 1 - Math.min(1, 0.06 + 1.5 * (got / all) ** 0.87); // light that is thrown back more than once helps the dark places most
}

// The light around a small thing: looked up once for each of the six directions, and mixed for all of its places.
const SIX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export function around(c, far = 0.015) {
  const six = SIX.map((d) => light(add(c, d, far), d));
  return (_, [x, y, z]) => x * x * six[x > 0 ? 0 : 1] + y * y * six[y > 0 ? 2 : 3] + z * z * six[z > 0 ? 4 : 5];
}
