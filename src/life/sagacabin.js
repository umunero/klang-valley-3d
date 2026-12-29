// The cabin of the first Proton Saga for the car whose parts move: seats, belts, mirrors, dashboard, linings, all of them round and padded, with the light that really gets to each place.
// Only sagaparts.js loads this. The Saga in the city keeps the simple inside of carshapes.js.
//
// A slanted dashboard and a wheel with two spokes are known from texts. All the rest is how such a car was built in 1985: nobody measured it, see docs/handover/saga.md. When photos come, compare again.

import { CHROME, GLOSSY, K, PAINT, PART, SAGA_HANDLES, SAGA_MIRRORS, SHADED, add, cross, dot, driver, mix, mix3, soft, sub, unit } from './carshapes.js';
import { clothOf, feltOf, hardOf, hideOf, strapOf, viewOf } from './cabinpaint.js';
import { AHEAD, LEFT, RIGHT, TURN, Twin, UP, arcs, bar, bezel, dots, edge, flat, hoop, loft, panel, pebble, plane, rect, shrink, spline, strap, turned } from './shaping.js';

const COCOA = hideOf(0x38302b), FAWN = hideOf(0x74665a), CREAM = hideOf(0xb9b1a0), LINING = hideOf(0xa79f8e); // the dashboard, the edges of seats and doors, the pillars, the roof
const TWEED = clothOf(0x96846f), CARPET = feltOf(0x382f28), RUBBER = hardOf(0x1b1c1d), SOOT = hardOf(0x1c1c1e), COATED = hardOf(0x141517), MILK = hardOf(0xd9d7cc), RED = hardOf(0xa81f16);
const WEBBING = strapOf(0x37383c), VIEW = viewOf(0x9aa0a4), SEAL = hideOf(0x101113);
const cast = (hex) => ({ hex, kind: K.cast }), STEEL = cast(0xaeb1b1), GREY = cast(0x6f7374);
const PLAIN = () => 9; // cloth without pleats, see PLEAT in cabinpaint.js
const SEAT = { x: 0, z: 0.34 };

// ---------- how much light gets to a place ----------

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
const pair = ([a, b, c, d, z0, z1, own]) => [[a, b, c, d, SEAT.z + z0, SEAT.z + z1, own], [a, b, c, d, -SEAT.z - z1, -SEAT.z - z0, own]];
const THINGS = [
  ...pair([0.01, 0.44, 0.36, 0.455, -0.21, 0.21, 0.14]), ...pair([-0.105, -0.02, 0.45, 0.66, -0.21, 0.21, 0.14]), ...pair([-0.17, -0.09, 0.66, 0.93, -0.18, 0.18, 0.14]), ...pair([-0.23, -0.19, 1.02, 1.105, -0.1, 0.1, 0.14]),
  [-0.69, -0.25, 0.3, 0.485, -0.6, 0.6, 0.14], [-0.84, -0.745, 0.485, 0.72, -0.6, 0.6, 0.14], [-0.9, -0.825, 0.72, 0.91, -0.6, 0.6, 0.14], [-1.45, -0.9, 0.88, 0.918, -0.66, 0.66, 0.07],
  [0.605, 0.86, 0.755, 0.848, -0.66, 0.66, 0.05], [0.65, 0.86, 0.57, 0.655, -0.66, -0.15, 0.05], [0.63, 0.86, 0.55, 0.75, -0.12, 0.12, 0.05], [0.67, 0.86, 0.59, 0.74, 0.15, 0.66, 0.05],
  [0.57, 0.78, 0.903, 0.914, 0.16, 0.52, 0.05], [0.58, 0.78, 0.757, 0.903, 0.142, 0.15, 0.05], [0.58, 0.78, 0.757, 0.903, 0.53, 0.538, 0.05], [0.6, 0.78, 0.745, 0.757, 0.16, 0.52, 0.05],
  [0.26, 0.7, 0.3, 0.385, -0.075, 0.075, 0.05], [-0.68, 0.26, 0.3, 0.33, -0.075, 0.075, 0.05],
];
const RAYS = LOOKS.map((d, i) => ({ d, out: OUTSIDE[i], over: d.map((v) => 1 / v), walls: WALLS.map((w) => [w, w[0] * d[0] + w[1] * d[1] + w[2] * d[2]]).filter(([, to]) => to > 1e-5) }));
function light([x, y, z], [nx, ny, nz]) {
  const ox = x + nx * 0.006, oy = y + ny * 0.006, oz = z + nz * 0.006;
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
      const ax = (b[0] - ox) * over[0], bx = (b[1] - ox) * over[0];
      let from = Math.min(ax, bx), to = Math.max(ax, bx);
      if (to < 0 || from > far) continue;
      const ay = (b[2] - oy) * over[1], by = (b[3] - oy) * over[1], az = (b[4] - oz) * over[2], bz = (b[5] - oz) * over[2];
      from = Math.max(from, Math.min(ay, by), Math.min(az, bz));
      to = Math.min(to, Math.max(ay, by), Math.max(az, bz));
      if (from > 0 && from < to && from < far) { far = from; own = b[6]; }
    }
    if (own >= 0) got += share * own;
    else { const open = wall[5] ? wall[5](ox + d[0] * far, oy + d[1] * far, oz + d[2] * far) : 0; got += share * (wall[4] + (out - wall[4]) * open); }
  }
  return 1 - Math.min(1, 0.05 + 1.35 * (got / all));
}

// The light around a small thing: looked up once for each of the six directions, and mixed for all of its places.
const SIX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function around(c, far = 0.015) {
  const six = SIX.map((d) => light(add(c, d, far), d));
  return (_, [x, y, z]) => x * x * six[x > 0 ? 0 : 1] + y * y * six[y > 0 ? 2 : 3] + z * z * six[z > 0 ? 4 : 5];
}

// ---------- the belts ----------

// Where the belt hangs over the loop at the pillar. Nobody wears it: it comes from its reel at the foot of the pillar, goes over that bar and down again to a bolt at the sill.
const LOOP = [-0.2125, 1.128, 0.524];
function belts(out, BONE) {
  const twin = new Twin(out, BONE.body), [lx, ly, lz] = LOOP, thick = 0.0046, off = thick + 0.0008, wide = 0.047;
  const slot = [-0.1665, 0.4905, 0.64], from = [lx, ly, lz + off], tight = Array.from({ length: 8 }, (_, k) => [0, 1, 2].map((q) => mix(slot[q] - (q === 1 ? 0.004 : 0), from[q], k / 7)));
  const over = Array.from({ length: 7 }, (_, k) => (k + 1) / 8).map((t) => [lx, ly + Math.sin(t * Math.PI) * off, lz + Math.cos(t * Math.PI) * off]);
  const loose = spline([[lx, ly, lz - off, 0], [-0.2122, 1.1, 0.5188, 0.01], [-0.2104, 1.04, 0.5255, 0.05], [-0.207, 0.97, 0.54, 0.11], [-0.2025, 0.9, 0.5565, 0.16], [-0.1965, 0.8, 0.57, 0.17], [-0.1905, 0.7, 0.5825, 0.13], [-0.1835, 0.58, 0.5955, 0.06], [-0.1785, 0.47, 0.6045, 0.01], [-0.1765, 0.4, 0.614, 0], [-0.1757, 0.355, 0.6305, 0]], 2);
  strap(twin, WEBBING, [...tight, ...over, ...loose], wide, 0.0013, [1, 0, 0]);

  // The loop: a bar bent to a ring, its plate, and a round cap over the bolt
  out.dim = around([lx + 0.01, ly + 0.03, lz], 0.03);
  const hang = plane(LOOP, [-1, 0, 0], [0, 1, -0.146]), ring = arcs([[-0.0315, 0, 0.0085], [0.0315, 0, 0.0085], [0.026, 0.031, 0.012], [-0.026, 0.031, 0.012]], 4);
  bar(twin, COATED, ring.map(([u, v]) => hang(u, v)), thick, { closed: true, n: 8 });
  pebble(twin, COATED, hang, arcs([[-0.0205, 0.025], [0.0205, 0.025], [0.0155, 0.061, 0.015], [-0.0155, 0.061, 0.015]], 5), [[0.0008, -0.003], [0, -0.0015], [0, 0.0015], [0.0008, 0.003]], { back: true });
  turned(twin, SOOT, hang(0, 0.0465, 0.0028), hang.out, [[0, 0.0165], [0.004, 0.0165], [0.0072, 0.015], [0.0094, 0.0108], [0.0103, 0.0055], [0.0105, 0]], 20, 0);
  turned(twin, COATED, hang(0, 0.0465, -0.002), hang.out.map((v) => -v), [[0, 0.011], [0.016, 0.0125]], 12, 0);

  // The reel under its cover, with the slot through which the belt comes out
  const foot = plane([-0.163, 0.43, 0.664], [-1, 0, 0], UP);
  out.dim = light;
  pebble(twin, SOOT, foot, panel(-0.039, 0.039, -0.062, 0.0605, 0.014), [[0, 0], ...edge(0.013, 0.046)]);
  flat(twin, { hex: 0x030303, kind: K.trim }, plane(slot, [1, 0, 0], [0, 0, -1]), 0.0004, panel(-0.0262, 0.0262, -0.003, 0.003, 0.0029, { n: 3 }));
  // The lower end: a plate with its bolt
  out.dim = around([-0.19, 0.342, 0.63]);
  const end = plane([-0.1757, 0.342, 0.643], [-1, 0, 0], [0, 0.045, -0.03]);
  pebble(twin, GREY, end, panel(-0.029, 0.029, -0.026, 0.016, 0.009), [[0, -0.0015], [0, 0.0008], [0.0008, 0.0016]]);
  turned(twin, GREY, end(0, -0.012, 0.0014), end.out, [[0, 0.0145], [0.002, 0.014, 1], [0.002, 0.0098, 1], [0.0075, 0.0095], [0.009, 0.0078]], 12);

  // The tongue rests on a button that keeps it from sliding down
  out.dim = around([-0.21, 0.79, 0.56]);
  const turn = 0.17, grip = plane([-0.1965, 0.8, 0.57], [-Math.cos(turn), 0, -Math.sin(turn)], [-0.06, 1, -0.128]);
  pebble(twin, SOOT, grip, panel(-0.0315, 0.0315, -0.013, 0.013, 0.0085), [[0.003, -0.0056], [0, -0.0024], [0, 0.0026], [0.0012, 0.0052], [0.0036, 0.0063]], { back: true });
  const outer = panel(-0.0128, 0.0128, -0.055, -0.008, 0.006, { n: 3 }), hole = panel(-0.0068, 0.0068, -0.047, -0.0325, 0.002, { n: 3 }), at = (list, c) => list.map(([u, v]) => grip(u, v, c));
  loft(twin, STEEL, [at(outer, 0.004), at(hole, 0.004)], { out: grip.out });
  loft(twin, STEEL, [at(outer, 0.0018), at(outer, 0.004)]);
  loft(twin, STEEL, [at(outer, 0.0018), at(hole, 0.0018)], { out: grip.out.map((v) => -v) });
  loft(twin, STEEL, [at(hole, 0.0018), at(hole, 0.004)], { inside: true });
  turned(twin, SOOT, grip(0, -0.066, 0.0005), grip.out, [[0, 0.0068], [0.0018, 0.0066], [0.0028, 0.005]], 12);

  // The buckles between the seats, each on its stalk, with a red button
  for (const s of [-1, 1]) {
    out.dim = around([0.012, 0.46, s * 0.0885], 0.03);
    const pen = out.part(BONE.body), way = unit([0.32, 1, -0.05 * s]), top = plane([-0.004, 0.432, s * 0.09], RIGHT, cross(way, RIGHT));
    bar(pen, COATED, spline([[-0.062, 0.328, s * 0.1], [-0.045, 0.362, s * 0.0965], [-0.022, 0.402, s * 0.0925], [0, 0.445, s * 0.0895]], 2), 0.0125, { flat: 0.34, up: RIGHT, n: 8 });
    pebble(pen, SOOT, top, panel(-0.0108, 0.0108, -0.0195, 0.0195, 0.006, { n: 3 }), [[0.004, 0], [0, 0.004], [0, 0.0545], [0.0012, 0.0582], [0.0036, 0.0596]]);
    flat(pen, { hex: 0x030303, kind: K.trim }, top, 0.0599, panel(-0.0068, -0.0034, -0.0138, 0.0138, 0.0015, { n: 2 }).map(([u, v]) => [u * s, v]));
    pebble(pen, RED, top, panel(-0.0018, 0.0068, -0.0138, 0.0138, 0.0022, { n: 3 }).map(([u, v]) => [u * s, v]), [[0, 0.0588], [0.0002, 0.0604], [0.001, 0.0612]]);
  }
}

// ---------- the pillar between the doors ----------

// Painted outside, then a rubber seal on each edge, and inside a smooth cover that goes around to both seals. line: its middle on the skin of the car, from the roof down to the sill.
function post({ out, line, BONE }) {
  out.dim = light;
  const twin = new Twin(out, BONE.body), rows = [1.331, 1.3, 1.25, 1.19, 1.12, 1.05, 0.99, 0.94, 0.9, 0.87, 0.83, 0.77, 0.68, 0.58, 0.48, 0.39, 0.33, line.at(-1)[1]];
  const at = (y) => { let i = 1; while (i < line.length - 1 && line[i][1] > y) i++; const [a, b] = [line[i - 1], line[i]], t = (a[1] - y) / (a[1] - b[1]); return [mix(a[0], b[0], t), y, mix(a[2], b[2], t) - 0.03]; };
  // Places on it at each height: so far forward, and so deep from its painted face
  const sheet = (mat, list, way, from = 0) => loft(twin, mat, rows.slice(from).map((y) => { const [x, , z] = at(y); return list(y, z).map(([dx, deep]) => [x + dx, y, z - deep]); }), { closed: false, out: way });
  sheet(PAINT, () => [[-0.034, 0], [0.036, 0]], RIGHT, 1);
  for (const s of [-1, 1]) {
    const e = s < 0 ? -0.034 : 0.036;
    sheet(PAINT, () => [[e, 0], [e, 0.013]], [s, 0, 0], 1);
    sheet(SEAL, () => [[e - s * 0.001, 0.0015], [e + s * 0.0045, 0.004], [e + s * 0.0068, 0.0105], [e + s * 0.006, 0.0175], [e + s * 0.002, 0.0225]], [s, 0, 0]);
  }
  const round = Array.from({ length: 5 }, (_, k) => (k / 4) * (Math.PI / 2)), r = 0.0135;
  sheet(CREAM, (y, z) => {
    const deep = z - Math.min(z - 0.036, 0.6605 + 0.02 * soft(0.86, 0.98, y)), wide = 0.0385 + 0.0045 * (1 - soft(0.84, 0.99, y)), half = [[wide, 0.017], ...round.map((t) => [wide - r * (1 - Math.cos(t)), deep - r + r * Math.sin(t)]), [wide * 0.35, deep + 0.0009], [0, deep + 0.0011]];
    return [...half, ...half.slice(0, -1).reverse().map(([a, b]) => [-a, b])].map(([a, b]) => [a + 0.001, b]);
  }, LEFT);
}

// ---------- the mirrors ----------

// The one in the middle: a slim housing with a round back, a thin rim, the glass, a lever for the night, and an arm that hangs from the lining over the windscreen. It is turned so that the driver sees the rear window in it.
const REAR = [-1.19, 1.15, 0];
function mirror(pen, eye) {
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
function doorMirrors({ out, BONE }) {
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
const HOUSING = { hex: 0x1d1f22, kind: K.trim };

// ---------- the handles outside ----------

// Which pieces of the simple shape are the handles and the lock: they are left out, and made anew here.
const LOCK_AT = SAGA_HANDLES.lock, WIDE = 0.148, TALL = 0.079;
const anew = ({ mat, pts }) => (mat === CHROME ? pts.every(([x, y]) => Math.hypot(x - LOCK_AT[0], y - LOCK_AT[1]) < 0.013) : pts.every((p) => Math.abs(p[2]) > 0.6) && SAGA_HANDLES.at.some(([a, b]) => pts.every(([x, y]) => x > a - 0.002 && x < a + WIDE + 0.002 && y > b - 0.002 && y < b + TALL + 0.002)));
// A frame in the colour of the car with a hollow for the fingers, and over that a dark flap that one pulls. The hollow is lit as if it were 14 mm deep, but it lies in the 5 mm of the frame: the door behind it has no hole.
function handles({ out, side, BONE }) {
  const on = (x, y) => { const o = side([x, y]); return plane(o, sub(side([x + 0.03, y]), side([x - 0.03, y])), sub(side([x, y + 0.03]), side([x, y - 0.03]))); };
  SAGA_HANDLES.at.forEach(([x, y], i) => {
    const place = on(x + WIDE / 2, y + TALL / 2), twin = new Twin(out, BONE.door + 2 - i * 2, BONE.door + 3 - i * 2), form = panel(-WIDE / 2, WIDE / 2, -TALL / 2, TALL / 2, 0.009);
    out.dim = () => 1; // for paint: far from any gap
    pebble(twin, PAINT, place, form, [[0, -0.004], [0, 0.0016], [0.0008, 0.0034], [0.0026, 0.0047], [0.005, 0.005], [0.0068, 0.0046]], { lid: false });
    // Its hollow: the directions are those of a deep one
    const flatter = Object.create(twin, { face: { value: (mat, pts, n, uv) => twin.face(mat, pts.map((p) => { const far = dot(sub(p, place(0, 0)), place.out); return add(p, place.out, 0.0046 + (far - 0.0046) * 0.13 - far); }), n, uv) } });
    out.dim = (p, way) => { const v = dot(sub(p, place(0, 0)), unit(sub(place(0, 1), place(0, 0)))); return Math.min(0.92, 0.25 + 0.6 * soft(-0.026, 0.002, v) + 0.25 * Math.max(0, -way[1])); };
    const ring = (d, far, k = 1) => panel(d - WIDE / 2, WIDE / 2 - d, d - TALL / 2, TALL / 2 - d, Math.max(0.003, 0.009 - d)).map(([u, v]) => place(u, v * k, far));
    loft(flatter, SHADED, [ring(0.0068, 0.0046), ring(0.0082, 0.002), ring(0.0108, -0.003), ring(0.0148, -0.0072), ring(0.0193, -0.0092), ring(0.0248, -0.0098), ring(0.0248, -0.0098, 0)], { out: place.out });
    out.dim = null;
    pebble(twin, HOUSING, place, panel(-0.0705, 0.0705, -0.003, 0.0295, 0.006), [[0.002, 0.001], [0, 0.0024], [0, 0.0058], ...edge(0.0032, 0.0088)]);
  });
  const lock = on(...LOCK_AT), twin = new Twin(out, BONE.door, BONE.door + 1);
  turned(twin, CHROME, lock(0, 0, -0.003), lock.out, [[0, 0.0116], [0.0046, 0.0116], [0.0064, 0.0108], [0.007, 0.0092], [0.0066, 0.0078], [0.0066, 0]], 22, 0);
  flat(twin, HOUSING, lock, 0.0038, rect(-0.0007, 0.0007, -0.0045, 0.0045));
}

// ---------- the seats ----------

// Half of the cross-section of a cushion, from its middle outwards and around to its back. Of each place: how far out as a share of half the width, its height as shares of the heights of the middle, of the edge and of
// the back, and a little more in metres. The seam between the cloth and the edge lies in a hollow.
const FRONT = [[0, 1.08], [0.26, 1.065], [0.46, 1.02], [0.555, 0.985], [0.592, 0.97, 0, 0, -0.0035], [0.612, 0.96, 0, 0, -0.0078], [0.634, 0.7, 0.26, 0, -0.0035], [0.69, 0.22, 0.75], [0.775, 0, 0.98], [0.86, 0, 0.985], [0.935, 0, 0.8], [0.982, 0, 0.45], [1, 0, 0.06], [0.996, 0, 0, 0.4], [0.965, 0, 0, 0.8], [0.9, 0, 0, 0.98], [0.6, 0, 0, 1.02], [0, 0, 0, 1.03]];
const BENCH = [[0, 1, 0, 0, 0.001], [0.045, 1], [0.062, 0.99, 0, 0, -0.0035], [0.07, 0.98, 0, 0, -0.0078], [0.08, 1, 0, 0, -0.0035], [0.12, 1.03], [0.26, 1.08], [0.43, 1.1], [0.6, 1.08], [0.72, 1.03], [0.776, 0.99, 0, 0, -0.0035], [0.788, 0.98, 0, 0, -0.0078], [0.802, 0.6, 0.38, 0, -0.0035], [0.84, 0.15, 0.84], [0.885, 0, 0.99], [0.93, 0, 0.97], [0.966, 0, 0.74], [0.99, 0, 0.4], [1, 0, 0.02], [0.995, 0, 0, 0.45], [0.97, 0, 0, 0.9], [0.9, 0, 0, 1], [0, 0, 0, 1]];
// rows: along the cushion, [x, y of its middle, half its width, how high its edge, its middle and its back are]. way: where its front looks. cloth: from which share of the width to which one, and where the middle of its pleats is.
function cushion(pen, z, way, half, rows, between, { from, to, middle = 0 }) {
  const list = half.map(([u, m = 0, e = 0, b = 0, more = 0]) => [u, m, e, b, more]), ring = [...list, ...list.slice(1, -1).reverse().map(([u, ...rest]) => [-u, ...rest])], line = spline(rows, between);
  const places = line.map(([x, y, w, e, m, b]) => ring.map(([u, km, ke, kb, more]) => { const far = m * km + e * ke - b * kb + more * Math.min(1, m / 0.04); return [x + way[0] * far, y + way[1] * far, z + u * w]; }));
  const middleOf = (r) => { const c = places[r].reduce((s, p) => add(s, p, 1 / ring.length), [0, 0, 0]); return ring.map(() => c); };
  const soft2 = (u) => Math.abs(u) > from - 1e-6 && Math.abs(u) < to + 1e-6, ends = [2, line.length - 3];
  loft(pen, FAWN, [middleOf(0), ...places, middleOf(places.length - 1)], {
    of: (r, i) => { const [a, b] = [ring[i], ring[(i + 1) % ring.length]]; return r > ends[0] && r <= ends[1] && a[3] === 0 && b[3] === 0 && soft2(a[0]) && soft2(b[0]) ? TWEED : FAWN; },
    across: (r, i) => { const u = ring[i][0], w = line[Math.max(0, Math.min(line.length - 1, r - 1))][2]; return (Math.abs(u) - middle) * w; },
  });
}
const FLAT = unit([-0.12, 1, 0]), LEAN = unit([0.93, 0.36, 0]);
// A front seat. z: its middle
function seat(pen, z) {
    cushion(pen, z, FLAT, FRONT, [[-0.035, 0.405, 0.198, 0.012, 0.01, 0.03], [-0.02, 0.405, 0.222, 0.05, 0.036, 0.05], [0.03, 0.408, 0.235, 0.08, 0.05, 0.055], [0.16, 0.415, 0.2385, 0.088, 0.054, 0.058], [0.3, 0.424, 0.24, 0.087, 0.062, 0.06], [0.39, 0.428, 0.24, 0.076, 0.064, 0.062], [0.44, 0.424, 0.2365, 0.053, 0.049, 0.062], [0.467, 0.412, 0.227, 0.024, 0.024, 0.053], [0.478, 0.4, 0.21, 0.004, 0.004, 0.036]], 2, { from: 0, to: 0.612 });
    cushion(pen, z, LEAN, FRONT, [[0.008, 0.432, 0.185, 0.012, 0.01, 0.022], [0.003, 0.455, 0.212, 0.048, 0.034, 0.042], [-0.012, 0.5, 0.232, 0.084, 0.046, 0.052], [-0.048, 0.595, 0.24, 0.093, 0.056, 0.056], [-0.082, 0.685, 0.2405, 0.09, 0.062, 0.056], [-0.118, 0.79, 0.232, 0.074, 0.056, 0.052], [-0.148, 0.875, 0.216, 0.057, 0.046, 0.045], [-0.166, 0.935, 0.199, 0.04, 0.036, 0.036], [-0.1745, 0.965, 0.182, 0.02, 0.02, 0.022], [-0.178, 0.978, 0.162, 0.003, 0.003, 0.008]], 2, { from: 0, to: 0.612 });
    // The head rest: a pillow on two posts that go down into the seat
    const on = plane([-0.2085, 1.063, z], LEFT, [-0.22, 0.975, 0]), form = arcs([[-0.127, -0.058, 0.034], [0.127, -0.058, 0.034], [0.119, 0.063, 0.042], [-0.119, 0.063, 0.042]], 5, [4, 1, 4, 1]);
    const pillow = [[0, -0.0385], [0.55, -0.0378], [0.8, -0.034], [0.93, -0.026], [0.99, -0.014], [1, 0], [0.99, 0.015], [0.93, 0.0285], [0.8, 0.0375], [0.55, 0.0418], [0, 0.0425]];
    loft(pen, FAWN, pillow.map(([k, far]) => form.map(([u, v]) => on(u * k, 0.0025 + (v - 0.0025) * k, far))), { of: (r) => (r > 6 ? TWEED : FAWN), across: PLAIN });
    for (const w of [-0.056, 0.056]) {
      bar(pen, STEEL, [[-0.167, 0.95, z + w], [-0.1955, 1.018, z + w]], 0.005, { n: 9 });
      turned(pen, SOOT, [-0.1728, 0.9665, z + w], [-0.37, 0.93, 0], [[0, 0.0125], [0.007, 0.0118], [0.0095, 0.009], [0.0098, 0.005]], 12, 0);
    }
    // The rails on which it slides, and the hinge of its back
    for (const w of [-0.165, 0.165]) pebble(pen, COATED, plane([0.21, 0.3, z + w], RIGHT, AHEAD), panel(-0.014, 0.014, -0.24, 0.23, 0.006, { n: 2 }), [[0, 0], [0, 0.045]], { lid: false });
    for (const w of [-1, 1]) turned(pen, SOOT, [0.004, 0.437, z + w * 0.206], [0, 0, w], [[0, 0.033], [0.034, 0.033], [0.0385, 0.03], [0.041, 0.024], [0.042, 0]], 18, 0);
}
function bench(pen, wide) {
  cushion(pen, 0, FLAT, BENCH, [[-0.735, 0.4, wide - 0.03, 0.012, 0.012, 0.05], [-0.72, 0.402, wide - 0.012, 0.052, 0.05, 0.09], [-0.66, 0.41, wide, 0.094, 0.08, 0.11], [-0.48, 0.425, wide, 0.1, 0.086, 0.12], [-0.33, 0.437, wide, 0.098, 0.09, 0.13], [-0.26, 0.435, wide - 0.002, 0.08, 0.078, 0.13], [-0.222, 0.423, wide - 0.008, 0.052, 0.052, 0.125], [-0.203, 0.408, wide - 0.018, 0.022, 0.022, 0.11], [-0.196, 0.392, wide - 0.03, 0.004, 0.004, 0.09]], 2, { from: 0.07, to: 0.788, middle: 0.429 });
  cushion(pen, 0, LEAN, BENCH, [[-0.695, 0.452, wide - 0.03, 0.012, 0.012, 0.015], [-0.702, 0.475, wide - 0.012, 0.052, 0.042, 0.028], [-0.72, 0.53, wide, 0.086, 0.066, 0.038], [-0.765, 0.64, wide, 0.09, 0.072, 0.04], [-0.815, 0.765, wide, 0.084, 0.07, 0.04], [-0.85, 0.855, wide - 0.006, 0.062, 0.056, 0.036], [-0.868, 0.91, wide - 0.02, 0.038, 0.036, 0.028], [-0.876, 0.938, wide - 0.036, 0.016, 0.016, 0.016], [-0.879, 0.95, wide - 0.055, 0.002, 0.002, 0.006]], 2, { from: 0.07, to: 0.788, middle: 0.429 });
}

// ---------- the dashboard ----------

const across = (a, b, step) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };
// What has the same outline all the way from z0 to z1: an open line of places [x, y, how round], from its rear end over its front and back
const beam = (pen, mat, line, z0, z1, { step = 0.055, n = 4, out = [-1, 0.2, 0] } = {}) => { const ring = arcs(line, n); loft(pen, mat, across(z0, z1, step).map((z) => ring.map(([x, y]) => [x, y, z])), { closed: false, out }); };

// x: how far forward the front of the instruments is at a height. It leans back.
const face = (y) => 0.545 + (0.918 - y) * 0.18, dialAt = (y) => 0.6175 - (y - 0.845) * 0.109;
function dash(pen, { wall, sill }) {
  const z = wall(0.6), sz = SEAT.z, [a, b] = [sz - 0.205, sz + 0.205];
  // A padded beam from door to door. Only the instruments interrupt it: their hood is a box of its own with round edges.
  const pad = [[0.8, 0.868], [0.7, 0.867, 0], [0.583, 0.864, 0.03], [0.562, 0.8, 0.02], [0.588, 0.742, 0.015], [0.8, 0.736]];
  beam(pen, COCOA, pad, -z, a + 0.012, { n: 5 });
  beam(pen, COCOA, pad, b - 0.012, z, { n: 5, step: 0.035 });
  // Its ends, and those of what lies below it. One only sees them with a door open, so they get the light that comes in there.
  const { dim } = pen;
  pen.dim = (p) => 0.3 + 0.35 * soft(0.75, 0.55, p[1]);
  for (const [s, low] of [[-1, [[0.607, 0.691], [0.612, 0.667], [0.652, 0.545, 0.024], [0.8, 0.54]]], [1, [[0.626, 0.7365], [0.666, 0.575, 0.034], [0.8, 0.562]]]]) {
    pen.look(COCOA, arcs([[0.8, 0.8675], [0.583, 0.8635, 0.03], [0.5625, 0.8, 0.02], [0.588, 0.7425, 0.015], ...low], 5).map(([x, y]) => [x, y, s * (z - 0.0015)]), [0, 0, s]);
  }
  pen.dim = dim;
  const shell = (w, y0, y1, r, x) => panel(-w, w, y0, y1, 0.012, { top: r, n: 5, across: 6, up: 3 }).map(([u, y]) => [x(y), y, sz + u]), w = (b - a) / 2;
  const inner = [[0.021, dialAt], [0.019, (y) => face(y) + 0.014], [0.0155, (y) => face(y) + 0.0045], [0.0105, (y) => face(y) + 0.0002], [0.005, (y) => face(y) + 0.0012], [0.0012, (y) => face(y) + 0.0055]];
  const hood = [[0, 0.06, 0.918], [0, 0.22, 0.9235], [0, 0.42, 0.9265], [0.001, 0.62, 0.92], [0.003, 0.78, 0.906], [0.006, 0.9, 0.889], [0.01, 1, 0.866]];
  loft(pen, COCOA, [...inner.map(([d, x]) => shell(w - d, 0.7505 + d, 0.918 - d, 0.04 - d, x)), ...hood.map(([d, s, top]) => shell(w - d, 0.7505 - Math.min(0.012, s * 0.03), top, 0.04, (y) => mix(face(y), 0.8, s)))], { of: (r) => (r < 2 ? SOOT : COCOA) });
  const plate = shell(w - 0.021, 0.7715, 0.897, 0.019, dialAt);
  loft(pen, { ...GLOSSY, hex: 0x0b0c0d }, [plate, plate.map(() => [dialAt(0.835), 0.835, sz])], { out: [-1, 0, 0] });

  // From its rear edge to the windscreen, with two slots for the warm air
  const glass = lineOf(sill), side = glass.half, slope = [0, 0.34, 0.68, 1];
  loft(pen, COCOA, slope.map((s) => across(-side, side, 0.09).map((v) => { const [x, y] = glass(v); return [mix(0.796, x, s), mix(0.868, y, s) - Math.sin(s * Math.PI) * 0.004, v]; })), { closed: false, out: UP });
  for (const [v0, v1] of [[-0.52, -0.09], [0.09, 0.5]]) flat(pen, SOOT, plane([0.833, 0.8805, (v0 + v1) / 2], RIGHT, [0.93, 0.37, 0]), 0.0022, panel(-(v1 - v0) / 2, (v1 - v0) / 2, -0.0065, 0.0065, 0.006, { n: 3, across: 5 }));

  // On the left an open tray with a round lip, below it the glove box. In the middle what stands between both seats, on the right the panel below the wheel
  beam(pen, SOOT, [[0.79, 0.742], [0.79, 0.668, 0.012], [0.612, 0.668]], -z, -0.136, { step: 0.1, out: [-0.6, 1, 0] });
  beam(pen, COCOA, [[0.645, 0.667], [0.6335, 0.692, 0.009], [0.6065, 0.692, 0.011], [0.607, 0.667, 0], [0.652, 0.545, 0.024], [0.8, 0.54]], -z, -0.136, { n: 5 });
  beam(pen, COCOA, [[0.8, 0.738], [0.625, 0.738, 0.01], [0.666, 0.575, 0.034], [0.8, 0.562]], 0.136, z, { n: 5 });
  const stack = [[0.742, 0.586], [0.7, 0.5917], [0.65, 0.5985], [0.6, 0.6053], [0.566, 0.6105], [0.546, 0.618], [0.531, 0.634], [0.522, 0.658], [0.518, 0.69], [0.517, 0.79]];
  loft(pen, COCOA, stack.map(([y, x]) => arcs([[0.8, -0.142], [x, -0.142, 0.016], [x, 0.142, 0.016], [0.8, 0.142]], 5, [1, 6, 1, 1]).map(([p, v]) => [p, y, v])), { closed: false, out: [-1, 0, 0] });

  // The vents: a rim, slats and a lever in the middle
  const vent = plane([0.5735, 0.7735, 0], RIGHT, [-0.026, 0.058, 0]);
  for (const [v0, v1] of [[-0.118, -0.004], [0.004, 0.118], [-z + 0.02, -z + 0.134], [z - 0.134, z - 0.02]]) {
    bezel(pen, SOOT, vent, panel(v0, v1, -0.0255, 0.0255, 0.007, { n: 3 }), 0.005, 0.003, 0.016, { hex: 0x030303, kind: K.trim }, { foot: -0.002 });
    for (let i = 0; i < 4; i++) { const v = -0.0145 + i * 0.0097; pebble(pen, SOOT, (u, h, c) => vent(u, v + h * 0.55 - c * 0.7, -0.0075 + c * 0.75 + h * 0.85), rect(v0 + 0.004, v1 - 0.004, -0.0045, 0.0045), [[0, -0.0008], [0, 0.0004], [0.0008, 0.0012]]); }
    bar(pen, SOOT, [vent((v0 + v1) / 2, -0.019, -0.0015), vent((v0 + v1) / 2, 0.019, -0.0015)], 0.0022, { n: 6, ends: true });
  }
  // The levers of the heater, the radio with its two knobs, the ashtray
  const on = plane([0.5975, 0.646, 0], RIGHT, [-0.026, 0.192, 0]), knob = (u, v, r, high, mat = SOOT) => turned(pen, mat, on(u, v), on.out, [[0, r * 1.06], [high * 0.35, r], [high * 0.86, r * 0.9], [high * 0.97, r * 0.8], [high, r * 0.62], [high, 0]], 16, 0);
  bezel(pen, SOOT, on, panel(-0.119, 0.119, 0.038, 0.086, 0.007), 0.004, 0.0026, 0.0012, SOOT);
  for (const [i, u] of [-0.06, 0.03, 0.075].entries()) {
    const v = 0.074 - i * 0.013;
    flat(pen, { hex: 0x030303, kind: K.trim }, on, -0.0006, panel(-0.099, 0.099, v - 0.0016, v + 0.0016, 0.0015, { n: 2 }));
    pebble(pen, SOOT, on, panel(u - 0.0085, u + 0.0085, v - 0.0046, v + 0.0046, 0.0022, { n: 2 }), [[0.001, -0.001], [0, 0.0065], ...edge(0.002, 0.0125, 2)]);
    flat(pen, MILK, on, 0.0127, rect(u - 0.0006, u + 0.0006, v - 0.0028, v + 0.0028));
  }
  bezel(pen, SOOT, on, panel(-0.093, 0.093, -0.025, 0.029, 0.005), 0.003, 0.003, 0.0006, { ...GLOSSY, hex: 0x0b0c0d });
  for (const s of [-1, 1]) { knob(s * 0.076, 0.002, 0.0115, 0.0165); turned(pen, STEEL, on(s * 0.076, 0.002, 0.0164), on.out, [[0, 0.0062], [0.0006, 0.006], [0.0007, 0]], 14, 0); }
  flat(pen, DISPLAY, on, 0.0006, panel(-0.05, 0.05, 0.008, 0.0205, 0.0025, { n: 2 }));
  pebble(pen, { hex: 0x050505, kind: K.dark }, on, panel(-0.05, 0.05, -0.0115, -0.002, 0.0015, { n: 2 }), [[0, 0], [0.0006, 0.0014]]);
  for (let i = 0; i < 5; i++) pebble(pen, STEEL, on, panel(-0.05 + i * 0.0205, -0.0325 + i * 0.0205, -0.0215, -0.015, 0.0014, { n: 2 }), [[0, 0], [0, 0.0032], [0.0012, 0.0044]]);
  pebble(pen, SOOT, on, panel(-0.067, 0.067, -0.077, -0.0415, 0.006, { n: 4 }), [[0, 0], [0, 0.003], ...edge(0.0025, 0.0062, 2)]);
  bar(pen, STEEL, [on(-0.028, -0.0475, 0.0072), on(0.028, -0.0475, 0.0072)], 0.0026, { n: 7, ends: true });

  // The lid of the glove box: a thin gap all around, and its lock
  const box = plane([0.6295, 0.606, (-z - 0.14) / 2], RIGHT, [-0.045, 0.122, 0]), half = (z - 0.14) / 2 - 0.028;
  flat(pen, { hex: 0x050505, kind: K.trim }, box, 0.0008, panel(-half - 0.0035, half + 0.0035, -0.0485, 0.05, 0.012, { across: 6 }));
  pebble(pen, COCOA, box, panel(-half, half, -0.045, 0.0465, 0.01, { across: 8 }), [[0, 0], [0, 0.0014], [0.0012, 0.0032], [0.0038, 0.0042], [0.0085, 0.0046]]);
  pebble(pen, SOOT, box, panel(-0.031, 0.031, 0.0225, 0.0395, 0.006), [[0, 0.003], [0, 0.008], ...edge(0.003, 0.0115, 2)]);
  turned(pen, STEEL, box(0.018, 0.031, 0.0113), box.out, [[0, 0.0052], [0.0009, 0.0048], [0.001, 0]], 14, 0);

  // Left of the steering column a round switch and a row of buttons
  const low = plane([0.6455, 0.6565, 0], RIGHT, [-0.041, 0.163, 0]);
  turned(pen, SOOT, low(0.185, 0.045), low.out, [[0, 0.0215], [0.003, 0.021], [0.0045, 0.0185], [0.005, 0.0155], [0.016, 0.0138], [0.0182, 0.0118], [0.0186, 0]], 20, 0);
  pebble(pen, MILK, low, panel(0.1842, 0.1858, 0.0485, 0.057, 0.0006, { n: 1 }), [[0, 0.0182], [0, 0.0189]]);
  for (let i = 0; i < 3; i++) {
    pebble(pen, SOOT, low, panel(0.1655, 0.2045, 0.0045 - i * 0.021, 0.0215 - i * 0.021, 0.003, { n: 3 }), [[0, 0], [0, 0.004], ...edge(0.002, 0.0072, 2)]);
    flat(pen, [AMBER, MILK, GREEN][i], low, 0.0074, rect(0.17, 0.176, 0.011 - i * 0.021, 0.015 - i * 0.021));
  }
}
const AMBER = hardOf(0xb8691c), GREEN = hardOf(0x3d7a3c), BLUE = hardOf(0x27477d), MARKS = { hex: 0xe8ecdf, kind: K.lit }, DISPLAY = { hex: 0xa9c070, kind: K.lit }; // the last two shine at night while the lamps are on

// The instruments: two round ones with marks and a needle, small lamps between them
function dials(pen) {
  const on = plane([dialAt(0.845), 0.845, SEAT.z], RIGHT, [-0.012, 0.11, 0]), line = (mat, far, u, t, list) => { const c = Math.cos(t), k = Math.sin(t); flat(pen, mat, on, far, list.map(([a, b]) => [u + c * a - k * b, k * a + c * b])); };
  for (const s of [-1, 1]) {
    const u = s * 0.079;
    bezel(pen, SOOT, on, dots(u, 0, 0.0515, 32), 0.0035, 0.003, 0.0004, SOOT);
    hoop(pen, MARKS, on, 0.0008, u, 0, 0.0462, 0.0453, 32);
    for (let i = 0; i <= 16; i++) { const long = i % 4 ? (i % 2 ? 0.0415 : 0.0385) : 0.0355, w = i % 2 ? 0.0004 : 0.0008; line(MARKS, 0.0008, u, (225 - i * 16.875) * (Math.PI / 180), [[long, -w], [0.0445, -w], [0.0445, w], [long, w]]); }
    line(AMBER, 0.0026, u, (s < 0 ? 215 : 150) * (Math.PI / 180), [[-0.009, -0.0014], [0.036, -0.0005], [0.036, 0.0005], [-0.009, 0.0014]]);
    turned(pen, SOOT, on(u, 0, 0.0014), on.out, [[0, 0.0068], [0.0022, 0.0064], [0.003, 0.0045], [0.0031, 0]], 16, 0);
  }
  for (const [i, mat] of [RED, AMBER, GREEN, BLUE].entries()) flat(pen, mat, on, 0.0015, panel(-0.0065, 0.0065, 0.022 - i * 0.016, 0.03 - i * 0.016, 0.0015, { n: 2 }));
}

// The steering wheel: a thin rim, a padded middle and two broad spokes, at about eight and four o'clock. Places on it: to the right, up, and towards the driver.
function wheel(pen, c) {
  const tilt = 0.42, r = 0.183, on = (u, v, w = 0) => [c[0] + Math.sin(tilt) * v - Math.cos(tilt) * w, c[1] + Math.cos(tilt) * v + Math.sin(tilt) * w, c[2] + u];
  pen.part(PART.steering, ...c);
  bar(pen, SOOT, Array.from({ length: 52 }, (_, i) => (i / 52) * TURN).map((t) => on(Math.cos(t) * r, Math.sin(t) * r)), 0.0118, { closed: true, n: 10, up: [-Math.cos(tilt), Math.sin(tilt), 0] });
  const form = arcs([[-0.095, -0.062, 0.024], [0.095, -0.062, 0.024], [0.079, 0.043, 0.024], [-0.079, 0.043, 0.024]], 5, [5, 2, 4, 2]), ring = (k, d, w) => shrink(form, d).map(([u, v]) => on(u * k, -0.009 + (v + 0.009) * k, w));
  loft(pen, COCOA, [ring(0, 0, -0.016), ring(0.7, 0, -0.0155), ring(0.92, 0, -0.012), ring(1, 0, -0.004), ring(1, 0, 0.009), ring(1, 0.002, 0.0165), ring(1, 0.007, 0.0225), ring(1, 0.015, 0.0262), ring(0.55, 0.012, 0.0285), ring(0, 0, 0.029)]);
  for (const s of [-1, 1]) {
    const rows = spline([[0.05, -0.022, 0.034, 0.0062, 0.0095], [0.085, -0.043, 0.0315, 0.007, 0.0088], [0.12, -0.0655, 0.0235, 0.0045, 0.0078], [0.15, -0.0855, 0.0195, 0.0012, 0.0072], [0.176, -0.101, 0.0225, 0, 0.0078]], 2);
    loft(pen, COCOA, rows.map(([u, v, wide, w, thick]) => Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * TURN, p = Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.6 * wide, q = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.8 * thick; return on(s * (u + p * 0.5), v + p * 0.87, w + q); })));
  }
  pen.part(PART.body);
  bar(pen, SOOT, spline([on(0, 0, -0.012), add(c, [0.06, -0.03, 0]), add(c, [0.13, -0.063, 0]), add(c, [0.21, -0.1, 0])], 2), (i) => 0.034 + i * 0.0022, { n: 18, up: RIGHT });
  for (const s of [-1, 1]) bar(pen, SOOT, spline([[0.06, -0.012, s * 0.03], [0.047, 0.002, s * 0.085], [0.038, 0.012, s * 0.128], [0.032, 0.018, s * 0.162]].map((d) => add(c, d)), 2), (i) => [0.0042, 0.0042, 0.0045, 0.005, 0.0068, 0.0078, 0.0072][i], { n: 9, ends: true, flat: 0.7, up: [0.6, 0.8, 0] });
}

// ---------- floor, gear lever, pedals ----------

function floor(pen, { wall, belt, sill }) {
  // Carpet over the hump of the tunnel, up the slope where the feet stand, and on to the wall behind the dashboard
  const line = [[-0.74, 0.3], [-0.6, 0.3], [-0.42, 0.3], [-0.24, 0.3], [-0.05, 0.3], [0.15, 0.3], [0.34, 0.3], [0.5, 0.3], [0.57, 0.304], [0.63, 0.327], [0.7, 0.372], [0.77, 0.43], [0.812, 0.49], [0.822, 0.58], [0.824, 0.75]], half = [0, 0.045, 0.075, 0.092, 0.108, 0.122, 0.14, 0.18, 0.3, 0.44, 0.58, 0.672];
  const hump = (z, x) => 0.044 * (1 - soft(0.07, 0.145, z)) * (1 + 0.5 * soft(0.1, 0.7, x));
  loft(pen, CARPET, line.map(([x, y]) => [...half.slice(1).reverse().map((z) => -z), ...half].map((z) => [x - (x > 0.6 ? hump(Math.abs(z), x) * 0.8 : 0), y + hump(Math.abs(z), x) * (1 - soft(0.7, 0.8, x)), z])), { closed: false, out: UP });
  for (const s of [-1, 1]) pebble(pen, RUBBER, plane([0.37, 0.3, s * 0.36], RIGHT, AHEAD), panel(-0.2, 0.2, -0.13, 0.18, 0.03, { across: 4, up: 3 }), [[0, 0], [0, 0.004], [0.002, 0.0062], [0.006, 0.0068], [0.01, 0.005], [0.02, 0.0048]]);

  pedals(pen);
  // The shelf behind the seats, from their back to the rear window
  const wide = wall(-1.2) + 0.04, end = lineOf(sill), high = belt(-1.375) - 0.004, rows = [[-0.865, 0.905], [-0.868, 0.925], [-0.882, 0.934], [-0.95, 0.936], [-1.08, 0.938], [-1.23, 0.94], [-1.34, high - 0.002]];
  loft(pen, COCOA, [...rows.map(([x, y]) => across(-wide, wide, 0.11).map((z) => [x, y, z])), ...[0.3, 0.65, 1].map((s) => across(-wide, wide, 0.11).map((z) => { const [x, y] = end(z); return [mix(-1.34, x, s), mix(high - 0.002, y, s), z * mix(1, Math.min(1, end.half / wide), s)]; }))], { closed: false, out: UP });
}
// The box over the tunnel, the gear lever in its bellows
function lever(pen) {
  pebble(pen, COCOA, plane([0.475, 0.3, 0], RIGHT, AHEAD), panel(-0.094, 0.094, -0.236, 0.245, 0.034, { n: 5, up: 5 }), [[-0.004, 0], [0, 0.05], [0, 0.088], ...edge(0.016, 0.108, 4), [0.026, 0.1082]]);
  turned(pen, SOOT, [0.37, 0.407, 0], [-0.12, 1, 0], [[0, 0.063], [0.004, 0.0625], [0.007, 0.0585], [0.0085, 0.052], [0.014, 0.05], [0.018, 0.046], [0.02, 0.0405], [0.0255, 0.0405], [0.031, 0.037], [0.0335, 0.0315], [0.039, 0.0315], [0.0445, 0.028], [0.047, 0.0235], [0.0525, 0.0235], [0.058, 0.02], [0.0605, 0.0155], [0.068, 0.013], [0.075, 0.0075]], 20, 0);
  bar(pen, STEEL, [[0.3625, 0.47, 0], [0.3425, 0.615, 0]], 0.0056, { n: 10 });
  turned(pen, SOOT, [0.3435, 0.607, 0], [-0.14, 1, 0], [[0, 0.0095], [0.004, 0.0115], [0.012, 0.017], [0.022, 0.0215], [0.032, 0.0232], [0.041, 0.0218], [0.0475, 0.0172], [0.051, 0.0095], [0.052, 0]], 20, 0);
  // The hand brake in its cover
  pebble(pen, COCOA, plane([-0.015, 0.335, 0], RIGHT, AHEAD), panel(-0.046, 0.046, -0.185, 0.185, 0.03, { n: 5, up: 4 }), [[-0.003, 0], [0, 0.014], ...edge(0.012, 0.031, 3)]);
  bar(pen, STEEL, spline([[-0.13, 0.36, 0], [-0.06, 0.39, 0], [0.03, 0.4275, 0]], 2), 0.0085, { n: 10 });
  bar(pen, SOOT, spline([[0.014, 0.4215, 0], [0.05, 0.436, 0], [0.095, 0.452, 0], [0.138, 0.4665, 0]], 3), (i) => [0.0108, 0.0128, 0.0142, 0.015, 0.0148, 0.014, 0.0148, 0.0152, 0.0146, 0.0132][i], { n: 12, ends: true });
  turned(pen, STEEL, [0.15, 0.4705, 0], [0.945, 0.326, 0], [[0, 0.0055], [0.008, 0.0055], [0.0095, 0.0045], [0.01, 0]], 12, 0);
}
function pedals(pen) {
  for (const [w, wide, y] of [[-0.12, 0.028, 0.43], [0, 0.034, 0.43], [0.115, 0.021, 0.402]]) {
    const gas = w > 0.1, pad = plane([0.688, y, SEAT.z + w], RIGHT, [0.45, 0.9, 0]), tall = gas ? 0.056 : 0.0265;
    pebble(pen, RUBBER, pad, panel(-wide, wide, -tall, tall, 0.007, { n: 3 }), [[0.001, -0.002], [0, 0], [0, 0.005], [0.0012, 0.0078], [0.004, 0.0088]], { back: true });
    for (let i = -2; i < 3; i++) { const v = i * (gas ? 0.018 : 0.0088); pebble(pen, RUBBER, pad, panel(-wide + 0.006, wide - 0.006, v - 0.0016, v + 0.0016, 0.0014, { n: 1 }), [[0, 0.0084], [0.0004, 0.0102]]); }
    bar(pen, COATED, spline([[0.695, y, SEAT.z + w], [0.725, y + 0.055, SEAT.z + w], [0.748, y + 0.13, SEAT.z + w], [0.755, 0.64, SEAT.z + w]], 2), 0.0068, { n: 8 });
  }

}
// The lower edge of the glass in front or behind: x and y by how far one is from the middle of the car
const lineOf = (sill) => Object.assign((z) => {
  const s = Math.abs(z);
  let i = 1;
  while (i < sill.length - 1 && sill[i][2] < s) i++;
  const t = Math.min(1, (s - sill[i - 1][2]) / (sill[i][2] - sill[i - 1][2]));
  return [mix(sill[i - 1][0], sill[i][0], t), mix(sill[i - 1][1], sill[i][1], t)];
}, { half: sill.at(-1)[2] });

// ---------- the roof ----------

function roof(pen) {
  // The sun visors lie at the lining, each on a rod at its front edge
  for (const s of [-1, 1]) {
    const on = plane([0.2, 1.2975, s * 0.2475], RIGHT, [-0.147, 0.028, 0]);
    pebble(pen, CREAM, on, panel(-0.15, 0.15, -0.075, 0.075, 0.024, { n: 5, across: 4, up: 2 }), [[0.016, -0.0068], [0.005, -0.0062], [0.0012, -0.0036], [0, 0], [0.0012, 0.0036], [0.005, 0.0062], [0.016, 0.0068]], { back: true });
    bar(pen, STEEL, [on(-0.158, -0.0695, 0), on(0.158, -0.0695, 0)], 0.0036, { n: 8, ends: true });
    for (const u of [-0.159, 0.159]) pebble(pen, SOOT, on, panel(u - 0.008, u + 0.008, -0.081, -0.058, 0.004, { n: 3 }), [[0, -0.022], [0, 0.002], ...edge(0.0025, 0.006, 2)]);
  }
  // The lamp
  const at = plane([-0.15, 1.3505, 0], RIGHT, [-1, 0, 0]);
  pebble(pen, CREAM, at, panel(-0.056, 0.056, -0.034, 0.034, 0.012, { n: 4 }), [[0, 0], [0, 0.006], ...edge(0.004, 0.0125, 2)]);
  pebble(pen, MILK, at, panel(-0.042, 0.042, -0.0245, 0.0245, 0.009, { n: 4 }), [[0, 0.011], [0, 0.0165], ...edge(0.005, 0.0225, 3)]);
  // A grip over three doors. Its ends are in the lining, right above the door
  const grip = (x, s) => {
    const to = (dx, down, inside) => [x + dx, 1.2985 - 0.0192 * (x - 0.02) - down, s * (0.462 - 0.0125 * (x - 0.02) - inside)];
    bar(pen, CREAM, spline([to(-0.092, 0, 0), to(-0.084, 0.012, 0.007), to(-0.062, 0.0225, 0.014), to(0, 0.0245, 0.0155), to(0.062, 0.0225, 0.014), to(0.084, 0.012, 0.007), to(0.092, 0, 0)], 2), (i) => 0.0074 + 0.0016 * Math.sin((i / 12) * Math.PI), { n: 10 });
  };
  grip(0.02, -1);
  for (const s of [-1, 1]) grip(-0.5, s);
}

// ---------- the linings of the doors ----------

const CARDS = [
  { cloth: [-0.115, 0.735, 0.585, 0.795], rest: [0.0, 0.42, 0.65], handle: 0.6, crank: [0.55, 0.655], low: [-0.115, 0.76, 0.355, 0.5], voice: [0.665, 0.45], lock: -0.08 },
  { cloth: [-0.985, -0.235, 0.7, 0.815], rest: [-0.8, -0.42, 0.695], handle: -0.33, crank: [-0.33, 0.655], low: [-0.655, -0.225, 0.36, 0.5], voice: null, lock: -0.93 },
];
// What lies around the windows on the inside. m: the middle of a piece of it. In front of the window of a front door it is black, as the cover behind the mirror and the rubber beside it.
const border = (m, bone, BONE) => (bone >= BONE.door && bone < BONE.door + 2 && m[0] > 0.1 && (m[0] > 0.76 || m[1] > 0.862) ? SOOT : LINING);
// The rubber on the inner side of a door, around its window. It closes the gap to the pillars and the roof, so that nobody sees paint in there from the seats.
const RUBBED = [[0.0012, 0.0072], [0.0012, 0.017], [0.004, 0.0245], [0.0095, 0.0275], [0.015, 0.025], [0.0185, 0.0175], [0.019, 0.0072]]; // so far in from the edge, so deep behind the paint
function rubber(twin, ring, belt) {
  const n = ring.length, high = (p) => p[1] > belt(p[0]) + 0.002, first = ring.findIndex((p, k) => high(p) && !high(ring.at(k - 1))), run = [first - 1];
  while (high(ring[(run.at(-1) + 1) % n])) run.push(run.at(-1) + 1);
  run.push(run.at(-1) + 1);
  const sheets = RUBBED.map(([far]) => shrink(ring, far));
  loft(twin, SEAL, run.map((k) => (k + n) % n).map((k) => RUBBED.map(([, deep], q) => { const [x, y] = sheets[q][k]; return [x, y, ring[k][2] + 0.54 * (ring[k][1] - y) - deep]; })), { closed: false, out: LEFT });
}
// The rubber on the edge of the body, around both doors: a soft tube on which they press. inner: the inner edge of the frame. lower: which of its places lie below the windows, there the lining of the door lies over the tube.
const TUBE = [[-0.001, 0.0035], [0.004, 0.0058], [0.0105, 0.004], [0.0145, -0.001], [0.0145, -0.007], [0.0115, -0.0115], [0.0055, -0.0135], [0.0018, -0.0165], [0.0014, -0.0235], [-0.001, -0.024]]; // so far towards the door, so much nearer to the middle of the car. Its foot runs on along the frame, or one would see paint in the gap from the seat of the driver
function seal({ out, inner, lower, BONE }) {
  const sheets = TUBE.map(([far]) => shrink(inner, far)), was = out.dim;
  out.dim = (p, way) => (way[2] * p[2] > 0 ? 0.96 : light(p, way)); // its back is in the gap behind the door: no sky is mirrored there
  loft(new Twin(out, BONE.body), SEAL, [...inner.keys(), 0].map((k) => TUBE.map(([, deep], q) => { const [x, y] = sheets[q][k]; return [x, y, inner[k][2] - deep + (lower[k] ? 0.005 : 0.54 * (inner[k][1] - y))]; })), { closed: false });
  out.dim = was;
}
function card({ out, bone, i, ring, belt, wall, x0, tip }) {
  out.dim = light;
  const twin = new Twin(out, bone, bone + 1), { cloth, rest: [r0, r1, ry], handle, crank, low, voice, lock } = CARDS[i], on = Object.assign((x, y, w = 0) => [x, y, wall(x) - w], { out: LEFT });
  rubber(twin, ring, belt);
  // Its padded upper edge, where an elbow rests
  const roll = [[-0.03, 0.0025], [-0.012, 0.0045], [0.0005, 0.004], [0.008, -0.0005], [0.0118, -0.0085], [0.0122, -0.019], [0.0095, -0.031], [0.0045, -0.0405], [0.0005, -0.045]], tips = [x0 + 0.004, x0 + 0.007, x0 + 0.016], all = [...tips, ...across(x0 + 0.05, tip - 0.05, 0.13), tip - 0.012, tip - 0.003, tip];
  loft(twin, FAWN, all.map((x, k) => { const far = Math.min(k, all.length - 1 - k), thick = [0.12, 0.6, 1][Math.min(2, far)]; return roll.map(([w, h]) => on(x, belt(x) + 0.0005 + (h - 0.0025) * (h > 0 ? thick : mix(0.8, 1, thick)), w > 0 ? w * thick : w)); }), { closed: false, out: [0, 0.6, -1] });
  // Padded panels: cloth above, carpet below
  const padded = (mat, [a, b, y0, y1], high, r) => pebble(twin, mat, on, panel(a, b, y0, y1, r, { across: 7, up: 2 }), [[-0.001, 0], [0, high * 0.42], [high * 0.3, high * 0.82], [high * 1, high], [r * 0.95, high * 1.06]], { across: PLAIN });
  padded(TWEED, cloth, 0.0115, 0.026);
  padded(CARPET, low, 0.006, 0.02);
  // The arm rest: it swells out from the panel, and has a hollow for the hand that pulls the door shut
  const half = spline([[0, 0.036], [0.42, 0.0365], [0.74, 0.0325], [0.93, 0.019], [1, 0], [0.95, -0.017], [0.76, -0.031], [0.42, -0.04], [0, -0.045]], 2), ends = [[0, 0.02], [0.008, 0.3], [0.024, 0.62], [0.055, 0.88], [0.1, 1]];
  const rows = [...ends.map(([d, k]) => [r0 + d, k]), [(r0 + r1) / 2, 1], ...ends.map(([d, k]) => [r1 - d, k]).reverse()];
  loft(twin, COCOA, rows.map(([x, k]) => half.map(([w, y]) => on(x, ry + y * (0.35 + 0.65 * k), 0.004 + w * 0.057 * k))), { closed: false, out: LEFT });
  const top = (r0 + r1) / 2 + 0.07, cup = plane([top, ry + 0.0367, wall(top) - 0.0275], [-1, 0, 0], [0, 0, -1]);
  bezel(twin, SOOT, cup, panel(-0.052, 0.052, -0.0135, 0.0135, 0.01, { n: 3 }), 0.003, 0.002, 0.014, SOOT, { foot: -0.003 });
  // The handle in its hollow
  const y = belt(handle) - 0.083;
  bezel(twin, SOOT, on, panel(handle - 0.056, handle + 0.052, y - 0.023, y + 0.023, 0.011), 0.007, 0.0062, 0.0005, SOOT);
  pebble(twin, STEEL, (u, v, c) => on(u, v, 0.004 + c + 0.006 * soft(handle - 0.036, handle + 0.02, u)), panel(handle - 0.038, handle + 0.034, y - 0.0082, y + 0.0082, 0.0068, { n: 4, across: 4 }), [[0.0012, -0.002], [0, 0.0012], ...edge(0.0035, 0.0068, 2)]);
  // The crank: a round foot, a bent arm and a knob that turns
  const foot = on(...crank, 0.004), way = (a, b, c) => add(foot, [a, b, -c]);
  turned(twin, SOOT, foot, LEFT, [[0, 0.0305], [0.003, 0.03], [0.0052, 0.027], [0.0068, 0.0215], [0.013, 0.0165], [0.0195, 0.0145], [0.0225, 0.0115], [0.0232, 0]], 18, 0);
  bar(twin, STEEL, spline([way(0.004, 0.001, 0.0195), way(-0.028, -0.01, 0.0265), way(-0.06, -0.0215, 0.0285), way(-0.094, -0.0285, 0.0285)], 3), (k) => 0.0082 - k * 0.0002, { n: 9, ends: true, flat: 0.55, up: LEFT });
  turned(twin, SOOT, way(-0.0885, -0.0275, 0.031), LEFT, [[0, 0.0078], [0.003, 0.0095], [0.012, 0.0112], [0.0215, 0.0118], [0.0265, 0.0104], [0.0292, 0.0065], [0.0296, 0]], 16, 0);
  // The button of the lock on the upper edge
  bar(twin, SOOT, [0.004, 0.012, 0.024, 0.031].map((h) => [lock, belt(lock) + h, wall(lock) + 0.012]), (k) => [0.0042, 0.0043, 0.0056, 0.0058][k], { n: 10, ends: true });
  // The cover behind the mirror
  if (!i) pebble(twin, SOOT, plane([0.69, 0.94, 0.678], [-1, 0, 0], [0, 1, -0.583]), arcs([[0.036, -0.0405], [0.036, 0.0365, 0.009], [-0.068, -0.0405, 0.006]], 4), [[0, -0.002], [0, 0.0026], ...edge(0.0038, 0.0072, 3)]);
  if (voice) turned(twin, SOOT, on(...voice, 0.001), LEFT, [[0, 0.0675], [0.0045, 0.067], [0.0078, 0.0635], [0.0072, 0.0595], [0.004, 0.0565], ...Array.from({ length: 4 }, (_, k) => [[0.0064, 0.0515 - k * 0.0118], [0.0042, 0.0455 - k * 0.0118]]).flat(), [0.0062, 0.0048], [0.0064, 0]], 24, 0);
}

// ---------- the wipers ----------

// Seen from the seat of the driver they are close: a cap over the bolt, the thick part of the arm with its spring, the thin one, and a blade with its bow and its rubber.
function wipers({ out, joints: { wipers: list, screen: [sx, sy] }, BONE }) {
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

// ---------- all of it ----------

// What belongs to the wheel and to the driver, see movingShape(): the rest is drawn by cabin(), right where it stands.
function inside(pen, { spec }) {
  const { seat: sx, seatZ: sz, cabin: { wheel: hubY, hips, head } } = spec, hub = [sx + 0.42, hubY, sz];
  pen.name('inside');
  pen.dim = light;
  wheel(pen, hub);
  pen.dim = null;
  driver(pen, sx + 0.02, hips, head, sz, hub);
  pen.name();
}

function cabin({ out, ways, parts, joints, eye, side, BONE, LOOSE }) {
  const pen = out.part(BONE.body), { belt, wall } = ways, { rows, foot, low, body } = parts, sill = (row) => rows[row].map((p) => add(p, body.way(p), -0.008));
  out.dim = light;
  floor(pen, { belt, wall, sill: sill(low) });
  lever(out.part(LOOSE.console));
  for (const s of [-1, 1]) seat(out.part(s > 0 ? LOOSE.seatRight : LOOSE.seatLeft), s * SEAT.z);
  bench(out.part(LOOSE.bench), wall(-0.7) - 0.045);
  belts(out, BONE);
  dash(out.part(LOOSE.dash), { wall, sill: sill(foot) });
  dials(pen);
  out.part(BONE.body);
  roof(pen);
  mirror(pen, [eye.x, eye.y, eye.z]);
  doorMirrors({ out, BONE });
  wipers({ out, joints, BONE });
  handles({ out, side, BONE });
  out.dim = light;
}

export const SAGA_CABIN = { inside, cabin, post, card, seal, anew, border, lining: FAWN, roof: CREAM };
export { light };
