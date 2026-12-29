// The cabin of the first Proton Saga for the car whose parts move: belts, mirrors, floor, pedals, roof, pillars and wipers. The big pieces have files of their own: sagaseats.js, sagadash.js, sagaconsole.js, sagadoors.js.
// All of them are round and padded, with the light that really gets to each place. Only sagaparts.js loads this. The Saga in the city keeps the simple inside of carshapes.js.
//
// It follows photos of a restored one from 1990, see docs/handover/saga.md: there stands too what they do not show, and what the restorers changed.

import { CHROME, DEEP, K, PAINT, SAGA_HANDLES, SAGA_MIRRORS, SHADED, add, cross, dot, driver, mix, mix3, soft, sub, unit } from './carshapes.js';
import { feltOf, hardOf, hideOf, strapOf, viewOf } from './cabinpaint.js';
import { buckles, middle } from './sagaconsole.js';
import { HUB, TILT, dash, wheel } from './sagadash.js';
import { VINYL, card, sills, tube } from './sagadoors.js';
import { around, light } from './sagalight.js';
import { SEAT_X, SEAT_Z, bench, seat } from './sagaseats.js';
import { AHEAD, LEFT, RIGHT, TURN, Twin, UP, arcs, bar, edge, flat, loft, panel, pebble, plane, rect, shrink, spline, strap, turned } from './shaping.js';

const COCOA = hideOf(0x34322f), DARK = hideOf(0x292827), CREAM = hideOf(0xaeaeac), LINING = hideOf(0x9f9f9d); // the shelf behind the seats, the pillars, the sun visors, the roof
const CARPET = feltOf(0x33312e), MAT = feltOf(0x1a1a1b), RUBBER = hardOf(0x1b1c1d), SOOT = hardOf(0x1c1c1e), COATED = hardOf(0x141517), MILK = hardOf(0xd9d7cc);
const WEBBING = strapOf(0x6b5955), VIEW = viewOf(0x9aa0a4), SEAL = hideOf(0x101113);
const cast = (hex) => ({ hex, kind: K.cast }), STEEL = cast(0xaeb1b1), GREY = cast(0x6f7374);
const SEAT = { x: 0, z: SEAT_Z };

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
  buckles(out.part(BONE.body));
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
  sheet(DARK, (y, z) => {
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
// painted: on the car of 1990 the flap has the colour of the car too, and the hollow below it is black.
function handles({ out, side, BONE }, painted) {
  const on = (x, y) => { const o = side([x, y]); return plane(o, sub(side([x + 0.03, y]), side([x - 0.03, y])), sub(side([x, y + 0.03]), side([x, y - 0.03]))); };
  SAGA_HANDLES.at.forEach(([x, y], i) => {
    const place = on(x + WIDE / 2, y + TALL / 2), twin = new Twin(out, BONE.door + 2 - i * 2, BONE.door + 3 - i * 2), form = panel(-WIDE / 2, WIDE / 2, -TALL / 2, TALL / 2, 0.009);
    out.dim = () => 1; // for paint: far from any gap
    pebble(twin, PAINT, place, form, [[0, -0.004], [0, 0.0016], [0.0008, 0.0034], [0.0026, 0.0047], [0.005, 0.005], [0.0068, 0.0046]], { lid: false });
    // Its hollow: the directions are those of a deep one
    const flatter = Object.create(twin, { face: { value: (mat, pts, n, uv) => twin.face(mat, pts.map((p) => { const far = dot(sub(p, place(0, 0)), place.out); return add(p, place.out, 0.0046 + (far - 0.0046) * 0.13 - far); }), n, uv) } });
    out.dim = (p, way) => { const v = dot(sub(p, place(0, 0)), unit(sub(place(0, 1), place(0, 0)))); return Math.min(0.92, 0.25 + 0.6 * soft(-0.026, 0.002, v) + 0.25 * Math.max(0, -way[1])); };
    const ring = (d, far, k = 1) => panel(d - WIDE / 2, WIDE / 2 - d, d - TALL / 2, TALL / 2 - d, Math.max(0.003, 0.009 - d)).map(([u, v]) => place(u, v * k, far));
    loft(flatter, painted ? DEEP : SHADED, [ring(0.0068, 0.0046), ring(0.0082, 0.002), ring(0.0108, -0.003), ring(0.0148, -0.0072), ring(0.0193, -0.0092), ring(0.0248, -0.0098), ring(0.0248, -0.0098, 0)], { out: place.out });
    out.dim = painted ? () => 9 : null;
    pebble(twin, painted ? PAINT : HOUSING, place, painted ? panel(-0.0595, 0.0595, -0.0045, 0.0265, 0.005) : panel(-0.0705, 0.0705, -0.003, 0.0295, 0.006), [[0.002, 0.001], [0, 0.0024], [0, 0.0058], ...edge(0.0032, 0.0088)]);
  });
  const lock = on(...LOCK_AT), twin = new Twin(out, BONE.door, BONE.door + 1);
  turned(twin, CHROME, lock(0, 0, -0.003), lock.out, [[0, 0.0116], [0.0046, 0.0116], [0.0064, 0.0108], [0.007, 0.0092], [0.0066, 0.0078], [0.0066, 0]], 22, 0);
  flat(twin, HOUSING, lock, 0.0038, rect(-0.0007, 0.0007, -0.0045, 0.0045));
}

// ---------- floor, gear lever, pedals ----------

const across = (a, b, step) => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); };

function floor(pen, { wall, belt, sill }) {
  // Carpet over the hump of the tunnel, up the slope where the feet stand, and on to the wall behind the dashboard
  const line = [[-0.9, 0.3], [-0.74, 0.3], [-0.58, 0.3], [-0.42, 0.3], [-0.24, 0.3], [-0.05, 0.3], [0.15, 0.3], [0.34, 0.3], [0.5, 0.3], [0.57, 0.304], [0.63, 0.327], [0.7, 0.372], [0.77, 0.43], [0.812, 0.49], [0.822, 0.58], [0.824, 0.75]], half = [0, 0.045, 0.075, 0.092, 0.108, 0.122, 0.14, 0.18, 0.3, 0.44, 0.58, 0.672];
  const hump = (z, x) => 0.044 * (1 - soft(0.07, 0.145, z)) * (1 + 0.5 * soft(0.1, 0.7, x));
  loft(pen, CARPET, line.map(([x, y]) => [...half.slice(1).reverse().map((z) => -z), ...half].map((z) => [x - (x > 0.6 ? hump(Math.abs(z), x) * 0.8 : 0), y + hump(Math.abs(z), x) * (1 - soft(0.7, 0.8, x)), z])), { closed: false, out: UP });
  for (const s of [-1, 1]) pebble(pen, MAT, plane([0.37, 0.3, s * 0.36], RIGHT, AHEAD), panel(-0.2, 0.2, -0.13, 0.18, 0.03, { across: 4, up: 3 }), [[0, 0], [0, 0.004], [0.002, 0.0062], [0.006, 0.0068], [0.01, 0.005], [0.02, 0.0048]]);

  pedals(pen);
  // The shelf behind the seats, from their back to the rear window
  const wide = wall(-1.2) + 0.04, end = lineOf(sill), high = belt(-1.375) - 0.004, rows = [[-1.062, 0.905], [-1.065, 0.925], [-1.078, 0.934], [-1.15, 0.937], [-1.25, 0.94], [-1.34, high - 0.002]];
  loft(pen, COCOA, [...rows.map(([x, y]) => across(-wide, wide, 0.11).map((z) => [x, y, z])), ...[0.3, 0.65, 1].map((s) => across(-wide, wide, 0.11).map((z) => { const [x, y] = end(z); return [mix(-1.34, x, s), mix(high - 0.002, y, s), z * mix(1, Math.min(1, end.half / wide), s)]; }))], { closed: false, out: UP });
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

// ---------- around the windows ----------

// What lies between the windows on the inside. m: the middle of a piece of it. Only the roof has its light lining; the pillars and the frames of the doors are dark.
const ROOF = 1.285, border = (m, bone, BONE) => (bone >= BONE.door && bone < BONE.door + 2 && m[0] > 0.1 && (m[0] > 0.76 || m[1] > 0.862) ? SOOT : bone >= BONE.door && bone < BONE.door + 4 ? DARK : m[1] < ROOF ? DARK : LINING);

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
  const { seatZ: sz, cabin: { head } } = spec;
  pen.name('inside');
  pen.dim = light;
  wheel(pen);
  pen.dim = null;
  driver(pen, SEAT_X + 0.08, 0.505, head, sz, HUB); // the real seat is lower and stands further back than the one in the city
  pen.name();
}

function cabin({ out, ways, parts, joints, eye, side, BONE, LOOSE }) {
  const pen = out.part(BONE.body), { belt, wall } = ways, { rows, foot, low, body } = parts, sill = (row) => rows[row].map((p) => add(p, body.way(p), -0.008));
  out.dim = light;
  floor(pen, { belt, wall, sill: sill(low) });
  middle(out.part(LOOSE.console));
  for (const s of [-1, 1]) seat(out.part(s > 0 ? LOOSE.seatRight : LOOSE.seatLeft), s);
  bench(out.part(LOOSE.bench));
  sills(new Twin(out, BONE.body), wall);
  belts(out, BONE);
  dash(out.part(LOOSE.dash), wall(0.6) - 0.0015, lineOf(sill(foot)));
  out.part(BONE.body);
  roof(pen);
  mirror(pen, [eye.x, eye.y, eye.z]);
  doorMirrors({ out, BONE });
  wipers({ out, joints, BONE });
  handles({ out, side, BONE }, parts.spec.dressed);
  out.dim = light;
}

export const SAGA_CABIN = { inside, cabin, tilt: TILT, post, card, tube, anew, border, roof: ROOF, lining: VINYL };
