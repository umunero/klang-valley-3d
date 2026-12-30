// The mirrors of the first Proton Saga for the car whose parts move: the one in the middle of the cabin and those at the front doors. Only sagacabin.js loads this.

import { K, SAGA_MIRRORS, add, cross, mix3, sub, unit } from './carshapes.js';
import { hardOf, viewOf } from './cabinpaint.js';
import { around } from './sagalight.js';
import { AHEAD, RIGHT, TURN, Twin, UP, arcs, bar, edge, loft, panel, pebble, plane, shrink, spline, turned } from './shaping.js';

const SOOT = hardOf(0x1c1c1e), COATED = hardOf(0x141517), VIEW = viewOf(0x9aa0a4), HOUSING = { hex: 0x1d1f22, kind: K.trim };

// The one in the middle: a slim housing with a round back, a thin rim, the glass, a lever for the night, and an arm that hangs from the lining over the windscreen. It is turned so that the driver sees the rear window in it.
const REAR = [-1.19, 1.15, 0];
export function mirror(pen, eye) {
  const c = [0.318, 1.205, 0], way = unit(add(unit(sub(eye, c)), unit(sub(REAR, c)))), right = unit(cross(UP, way)), on = plane(c, right, cross(way, right));
  const form = arcs([[-0.107, -0.028, 0.0165], [0.107, -0.028, 0.0165], [0.115, 0.031, 0.021], [-0.115, 0.031, 0.021]], 6, [5, 1, 5, 1]);
  const { dim } = pen;
  pen.dim = around(c, 0.05);
  const back = [[0, 0, -0.0305], [0.34, 0.3, -0.0302], [0.62, 0.58, -0.0288], [0.82, 0.8, -0.025], [0.94, 0.93, -0.0185], [0.988, 0.985, -0.011], [1, 1, -0.004]].map(([a, b, far]) => form.map(([u, v]) => on(u * a, 0.0015 + (v - 0.0015) * b, far)));
  const rim = [[0, 0.0004], [0.0008, 0.0022], [0.0024, 0.0029], [0.0038, 0.0021], [0.0043, 0.0003]].map(([d, far]) => shrink(form, d).map(([u, v]) => on(u, v, far)));
  loft(pen, SOOT, [...back, ...rim]);
  loft(pen, VIEW, [shrink(form, 0.0042).map(([u, v]) => on(u, v, 0.0004)), form.map(() => on(0, 0.0015, 0.0004))], { out: way });
  pebble(pen, SOOT, on, panel(-0.0105, 0.0105, -0.0435, -0.02, 0.0045, { n: 3 }), [[0.0012, -0.0135], [0, -0.012], [0, -0.0085], [0.0012, -0.007]], { back: true });
  turned(pen, COATED, on(0, 0.004, -0.0265), way.map((v) => -v), [[0, 0.0135], [0.004, 0.0128], [0.0085, 0.0095], [0.0115, 0.005]], 14, 0);
  bar(pen, COATED, spline([on(0, 0.004, -0.035), [0.3545, 1.236, -0.0115], [0.34, 1.276, -0.004], [0.303, 1.304, 0], [0.285, 1.313, 0]], 3), (i) => 0.0058 + i * 0.0002, { n: 10 });
  pebble(pen, SOOT, plane([0.287, 1.3142, 0], RIGHT, [-0.966, 0.26, 0]), panel(-0.026, 0.026, -0.016, 0.016, 0.009, { n: 4 }), [[0, -0.003], [0, 0.004], ...edge(0.0045, 0.0095)]);
  pen.dim = dim;
}

// Those at the front doors, each a part that folds. rings: the shape of the simple ones, see mirrors() in carshapes.js: places along the car, how high, half the height, half the width.
export function doorMirrors({ out, BONE }) {
  const { z, rings, arm: [from, to] } = SAGA_MIRRORS, twin = new Twin(out, BONE.mirror, BONE.mirror + 1), square = (v) => Math.sign(v) * Math.abs(v) ** 0.6, n = 36, at = ([x, y, h, w], less = 0) => Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) / n) * TURN; return [x, y + square(Math.sin(t)) * (h - less), z + square(Math.cos(t)) * (w - less)]; });
  out.dim = null;
  const [first] = rings, line = spline(rings, 3), end = line.at(-1), glass = first[0] + 0.0045, shape = [glass, first[1], first[2] - 0.0085, first[3] - 0.0085];
  const lip = [[0.0045, 0.0085], [0.001, 0.0075], [-0.0008, 0.005], [-0.0004, 0.002], [0.002, 0]].map(([x, less]) => at([first[0] + x, first[1], first[2], first[3]], less));
  loft(twin, HOUSING, [...lip, ...line.slice(1).map((r) => at(r)), at([end[0] + 0.004, end[1], end[2] * 0.55, end[3] * 0.55]), at([end[0] + 0.0045, end[1], 0, 0])]);
  loft(twin, VIEW, [at(shape), at([glass, first[1], 0, 0])], { out: [-1, 0, 0] });
  // Its arm grows out of the corner of the door with a wide foot, and does not come out on the inner side
  const skin = unit([0, 0.476, 0.879]), foot = [from[0], from[1] - 0.002, 0.7125], way = unit(sub(to, foot)), long = Math.hypot(...sub(to, foot));
  loft(twin, HOUSING, [[0, 0, 0.0365], [0.0045, 0, 0.0355], [0.0085, 0.03, 0.032], [0.0125, 0.12, 0.0282], [0.02, 0.35, 0.0252], [0.034, 0.75, 0.0238], [long, 1, 0.0232]].map(([far, k, r]) => {
    const n = unit(mix3(skin, way, k)), u = unit(cross(n, AHEAD)), v = cross(n, u), c = add(mix3(add(foot, skin, far), add(foot, way, far), k), way, 0);
    return Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * TURN; return add(add(c, u, Math.cos(t) * r * 0.78), v, Math.sin(t) * r); });
  }));
}
