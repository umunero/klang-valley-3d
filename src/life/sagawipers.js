// The wipers of the first Proton Saga, for the car whose parts move. Only sagacabin.js loads this.

import { K, add, mix3 } from './carshapes.js';
import { hideOf } from './cabinpaint.js';
import { bar, turned } from './shaping.js';

const SEAL = hideOf(0x101113), HOUSING = { hex: 0x1d1f22, kind: K.trim };

// Seen from the seat of the driver they are close: a cap over the bolt, the thick part of the arm with its spring, the thin one, and a blade with its bow and its rubber.
export function wipers({ out, joints: { wipers: list, screen: [sx, sy] }, BONE }) {
  const away = [sx, sy, 0];
  list.forEach((root, i) => {
    const pen = out.part(BONE.wiper + i), { end, tip } = root, along = (t, far = 0) => add(mix3(tip, end, t), away, far), foot = add(root, [0.01, 0, 0]), hold = along(0.45, 0.013), arm = (t, far = 0) => add(mix3(foot, hold, t), away, far - 0.0025 + Math.sin(t * Math.PI) * 0.0025);
    turned(pen, HOUSING, add(foot, away, -0.012), away, [[0, 0.011], [0.014, 0.0115], [0.019, 0.0095], [0.021, 0.005], [0.0212, 0]], 14, 0);
    bar(pen, HOUSING, [arm(-0.03, 0.002), arm(0.1, 0.004), arm(0.3, 0.003), arm(0.36, 0.001)], (k) => [0.0072, 0.0078, 0.0058, 0.0042][k], { n: 8, ends: true, up: away });
    bar(pen, HOUSING, [arm(0.33), arm(0.6), arm(0.85), arm(1)], 0.0036, { n: 6, ends: true, flat: 0.5, up: away });
    bar(pen, HOUSING, [0.13, 0.24, 0.45, 0.66, 0.77].map((t, k) => along(t, [-0.003, 0.004, 0.0085, 0.004, -0.003][k])), 0.0034, { n: 6, ends: true, flat: 1.15, up: away });
    for (const t of [0.13, 0.77]) bar(pen, HOUSING, [along(t - 0.09, -0.0075), along(t, -0.003), along(t + 0.09, -0.0075)], 0.0027, { n: 5, ends: true, up: away });
    bar(pen, SEAL, [along(0, -0.0095), along(1, -0.0095)], 0.0045, { n: 5, ends: true, flat: 0.75, up: away });
  });
}
