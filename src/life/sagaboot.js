// The boot of the first Proton Saga and the inner side of its lid, after a photo of a restored one from 1990, see docs/handover/saga.md. Only sagaparts.js loads this.
//
// The lid is two sheets: the outer one that one knows, and below it a frame of pressed sheet with four sunk fields, three ribs with long holes, and black mats of foam. Two arms bent like the neck
// of a goose carry it around the edge of the opening. What the photo does not show, the floor and the board behind the seats, is made the way such cars were built then.

import { ShapeUtils, Vector2 } from 'three';
import { LACQUER, feltOf } from './cabinpaint.js';
import { DEEP, K, SHADED, add, clamp01, dot, mix, mix3, soft, sub, unit } from './carshapes.js';
import { light } from './sagalight.js';
import { AHEAD, LEFT, RIGHT, TURN, Twin, UP, arcs, bar, block, bolster, bolt, dots, filled, flat, hose, loft, panel, pebble, plane, shrink, spline, strap, turned } from './shaping.js';

const DOWN = [0, -1, 0], cast = (hex) => ({ hex, kind: K.cast }), soot = (hex) => ({ hex, kind: K.vinyl });
export const SHEET = { hex: 0xffffff, kind: LACQUER, tint: 1, shady: true }; // in the colour of the car, and in the shade
const FOAM = soot(0x262524), FELT = feltOf(0x302e2c), SPONGE = feltOf(0x1b1a1a), RUBBER = soot(0x1b1a1a), CABLE = soot(0x959590), WHITE = soot(0xd9d8d2), RED = soot(0x9a3a26), BRASS = cast(0x82704c), STEEL = cast(0x8f9293);

// ---------- the lid ----------

// It turns around this place, far enough in front of its edge that it goes up over the foot of the rear window
export const HINGE = { x: -1.328, y: 0.913, max: 1.12 };
const ARM = 0.5755, THICK = 0.028; // how far from the middle its two arms are, and how deep below the skin the frame lies

// Places on the lid as they were measured: [across, how far behind the corners of its hinge edge]. In the middle that edge reaches further back on the photo than here.
const CORNER = -1.447;
export const xOf = (z, v) => CORNER - v + 0.018 * Math.max(0, 1 - (z / 0.56) ** 2) * Math.max(0, 1 - v / 0.5);
const FIELDS = [
  arcs([[0.0195, 0.13, 0.045], [0.495, 0.107, 0.036], [0.0195, 0.5127, 0.0597]], 9),
  arcs([[0.0956, 0.499, 0.05], [0.57, 0.0943, 0.0722], [0.57, 0.485, 0.08]], 9),
];
const MATS = [
  [[0.041, 0.417], [0.041, 0.39], [0.05, 0.372], [0.05, 0.35], [0.041, 0.333], [0.04, 0.29], [0.041, 0.252], [0.052, 0.234], [0.052, 0.212], [0.042, 0.193], [0.046, 0.165], [0.066, 0.151], [0.098, 0.15], [0.12, 0.16], [0.15, 0.158], [0.178, 0.146], [0.24, 0.145], [0.27, 0.155],
    [0.3, 0.151], [0.32, 0.14], [0.395, 0.135], [0.413, 0.15], [0.41, 0.17], [0.388, 0.192], [0.37, 0.204], [0.345, 0.205], [0.326, 0.222], [0.32, 0.25], [0.29, 0.277], [0.25, 0.31], [0.21, 0.343], [0.18, 0.346], [0.16, 0.362], [0.152, 0.386], [0.125, 0.41], [0.1, 0.429], [0.065, 0.431]],
  [[0.213, 0.45], [0.218, 0.467], [0.242, 0.472], [0.268, 0.461], [0.3, 0.462], [0.322, 0.474], [0.388, 0.473], [0.41, 0.461], [0.447, 0.46], [0.47, 0.467], [0.49, 0.457], [0.505, 0.437], [0.511, 0.414], [0.528, 0.4], [0.546, 0.392], [0.548, 0.35], [0.545, 0.308], [0.532, 0.284],
    [0.531, 0.264], [0.542, 0.243], [0.538, 0.224], [0.52, 0.212], [0.496, 0.21], [0.46, 0.234], [0.43, 0.26], [0.4, 0.284], [0.372, 0.302], [0.35, 0.314], [0.343, 0.335], [0.33, 0.347], [0.308, 0.348], [0.28, 0.37], [0.264, 0.39], [0.258, 0.405], [0.23, 0.43]],
];
// The long holes: where their middle is, which way they lie, how long and how wide they are. The last two are round.
export const HOLES = [
  ...Array.from({ length: 6 }, (_, i) => [0.123 + 0.06784 * i, 0.45 - 0.05786 * i, -0.7062, 0.052, 0.0165]), ...[0.4347, 0.3464, 0.2599, 0.1756].map((v) => [0, v, TURN / 4, 0.049, 0.0155]),
  ...[[0.0452, 0.1126, -0.01], [0.1356, 0.1107, -0.03], [0.2262, 0.1075, -0.05], [0.3153, 0.1013, -0.08], [0.4057, 0.0925, -0.11]].map((p) => [...p, 0.0485, 0.014]),
  [0.5877, 0.3237, TURN / 4, 0.047, 0.0145], [0.5837, 0.2346, TURN / 4, 0.047, 0.0145], [0.4706, 0.1081, 0, 0.0191, 0.019], [0.5675, 0.1926, 0, 0.0191, 0.019],
];
const long = ([u, v, a, l, w], n = 5) => [1, -1].flatMap((s) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n - 0.5) * Math.PI, p = s * ((l - w) / 2 + (Math.cos(t) * w) / 2), q = (s * Math.sin(t) * w) / 2; return [u + p * Math.cos(a) - q * Math.sin(a), v + p * Math.sin(a) + q * Math.cos(a)]; }));
const both = (list, middle = () => false) => list.flatMap((ring) => (middle(ring) ? [ring] : [ring, ring.map(([u, v]) => [-u, v])]));
// How the sheet goes down into a field: [how far in, how deep below the skin]
const SLOPE = [[0, THICK], [0.0025, 0.0279], [0.0055, 0.0268], [0.0085, 0.0238], [0.0135, 0.0135], [0.016, 0.0085], [0.0185, 0.0048], [0.021, 0.0036], [0.0235, 0.0035]];
// And to its own edge: [how far in from that, how round its front corners are there, how deep]
const HEM = [[0, 0.0005, 0.0148], [0.004, 0.012, 0.0166], [0.0075, 0.02, 0.0195], [0.0105, 0.028, 0.0238], [0.0135, 0.036, 0.0268], [0.0165, 0.042, 0.0279], [0.019, 0.045, THICK]];
// Behind, the sheet goes down as far as the outer one, so there the lid is a hollow bar: places from its fold (the first four) and from its free edge, and what lies behind each of them on the skin
const BAR = [[1, 0.03, -THICK, 0.03, 0], [1, 0.0205, -0.0288, 0.02, 0], [1, 0.0135, -0.034, 0.008, -0.001], [1, 0.0085, -0.044, -0.0122, -0.03], [0, 0.0425, 0.045, 0.0183, 0.045], [0, 0.0432, 0.022, 0.009, 0.022], [0, 0.0395, 0.0115, 0.0045, 0.0115], [0, 0.033, 0.0045, 0.002, 0.0045], [0, 0.023, -0.0015, 0.001, 0], [0, 0.0156, -0.0035, 0, 0]];

// The arms, seen from the side, when the lid is shut: along the frame, down behind the edge of the opening, and below it to the place where they turn
const NECK = [[-1.594, 0.9475], [-1.565, 0.9475], [-1.54, 0.945], [-1.5225, 0.9365], [-1.5135, 0.92], [-1.5105, 0.893], [-1.502, 0.848], [-1.486, 0.803], [-1.463, 0.773], [-1.433, 0.7585], [-1.403, 0.773], [-1.373, 0.808], [-1.348, 0.858], [HINGE.x, HINGE.y]];

// Where one of the lines from the front of the lid to its free edge turns down, as if that edge were sharp: what lies inside knows nothing of its round form
const knee = (line) => {
  const k = line.findIndex((p, i) => i > 1 && p[1] - line[i + 1][1] > 1.7 * (p[0] - line[i + 1][0])), [a, b, c, d] = [line[1], line[2], line[k], line.at(-1)], s = (b[1] - a[1]) / (b[0] - a[0]), t = (d[0] - c[0]) / (d[1] - c[1]);
  const y = (a[1] + (c[0] - c[1] * t - a[0]) * s) / (1 - s * t);
  return [c[0] + (y - c[1]) * t, y, d[2]];
};
const OLD = [-2.045, 0.847, 0]; // the middle of the free edge of the car in the city: the lock was made for that

// high(x, z): the outer skin there. cells: its pieces from the front to the free edge, three side by side.
export function lid({ out, high, cells, BONE }) {
  const pen = out.part(BONE.lid), twin = new Twin(out, BONE.lid), on = Object.assign((z, v, far = 0) => { const x = xOf(z, v); return [x, high(x, z) - far, z]; }, { out: DOWN }), at = (far) => ([z, v]) => on(z, v, far);
  const down = [0, 1, 2, 3].map((c) => { const own = cells.filter((_, i) => i % 3 === Math.max(0, c - 1)), [near, far] = c ? [3, 2] : [0, 1]; return [...own.map((cell) => cell[near]), own.at(-1)[far]]; }), rows = [down.map(knee), down.map((line) => line.at(-1))]; // the fold and the free edge, from the middle to the right
  const edge = (row, z) => { const list = rows[row], i = Math.max(1, list.findIndex((p) => p[2] >= Math.abs(z) - 1e-9)); return mix3(list[i - 1], list[i], (Math.abs(z) - list[i - 1][2]) / (list[i][2] - list[i - 1][2])); };
  // One looks at it from below when it is open. In front, near the window, it is darker, and in its hollows
  const shade = ([x, y, z]) => clamp01(0.2 + 0.25 * clamp01((x + 1.95) / 0.5) + (x > -1.94 ? 0.3 * soft(0.027, 0.004, high(x, z) - y) : 0));
  const dark = (much, draw) => { out.dim = typeof much === 'function' ? much : () => much; draw(); out.dim = shade; };
  out.dim = shade;

  // ---- the frame ----

  const fields = both(FIELDS), holes = both(HOLES.map((h) => long(h)), (ring) => Math.abs(ring[0][0]) < 0.02), ends = rows[0][3][2];
  for (const ring of fields) {
    const rings = SLOPE.map(([d, far]) => shrink(ring, d).map(at(far)));
    loft(pen, SHEET, rings, { out: DOWN });
    flat(pen, SHEET, on, 0.0035, shrink(ring, 0.0235));
  }
  // Around each hole the sheet is bent inwards a little. Behind it is the dark
  for (const ring of holes) {
    loft(pen, SHADED, [[-0.0022, THICK], [-0.0008, 0.0277], [0, 0.0264], [0, 0.0235]].map(([d, far]) => shrink(ring, d).map(at(far))), { out: DOWN });
    dark(([x, y, z]) => mix(0.75, 1, soft(0.0235, 0.014, high(x, z) - y)), () => { loft(pen, DEEP, [0.0235, 0.012].map((far) => ring.map(at(far))), { inside: true }); flat(pen, DEEP, on, 0.012, ring); });
  }
  // Its own edge: along both sides and the hinge
  const outline = [[-1.955, 0.622], [-1.7, 0.62], [-1.447, 0.625, 1], [-1.4613, 0.55], [-1.4882, 0.275], [-1.492, 0]], whole = [...outline, ...outline.slice(0, -1).reverse().map(([x, z, r]) => [x, -z, r])];
  const hem = HEM.map(([d, round, far]) => shrink(arcs(whole.map(([x, z, r]) => [x, z, r ? round : 0]), 7), d).map(([x, z], i, list) => { const q = i && i < list.length - 1 ? x : -1.955; return [q, high(q, z) - far, z]; }));
  loft(pen, SHEET, hem, { closed: false, out: DOWN });
  // Behind the hollow bar. Its ends go over into the edge
  const last = ends - 0.0005, half = [last, 0.6165, 0.611, 0.603, 0.58, 0.5598, 0.42, 0.2799, 0.14, 0], lines = [...half, ...half.slice(0, -1).reverse().map((z) => -z)];
  const bars = BAR.map(([row, a, b, c, d]) => lines.map((z) => {
    const p = edge(1 - row, z), foot = [p[0] + c, p[1] + d, z], to = sub([p[0] + a, p[1] + b, z], foot), far = Math.hypot(...to), t = clamp01((last - Math.abs(z)) / (last - 0.603));
    return add(foot, unit(to), mix(0.0148, far, Math.sin((t * Math.PI) / 2)));
  }));
  loft(pen, SHEET, bars, { closed: false, out: unit([1, -1, 0]) });
  // The flat sheet between all these
  const rim = [...hem.at(-1), ...bars[0].filter((p) => Math.abs(p[2]) < 0.6029).reverse()], gone = [...fields, ...holes.map((ring) => shrink(ring, -0.0022))].map((ring) => ring.map(at(THICK))), all = [rim, ...gone].flat(), plan = (ring) => ring.map(([x, , z]) => new Vector2(x, z));
  for (const t of ShapeUtils.triangulateShape(plan(rim), gone.map(plan))) {
    const [a, b, c] = t.map((i) => all[i]), size = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), pts = size < 0 ? [a, b, c] : [a, c, b];
    if (Math.abs(size) > 1e-7) pen.face(SHEET, pts, [DOWN, DOWN, DOWN], pts.map((p) => [shade(p), p[1]])); // one light for all of them, or one sees where they meet
  }

  // ---- on it ----

  // Mats of black foam, cut by hand
  dark(0.12, () => {
    for (const ring of both(MATS)) {
      const round = spline(ring, 2, true);
      pebble(pen, FOAM, on, round, [[0, 0.0034], [0, 0.0072], [0.0012, 0.0092], [0.0032, 0.0098]], { lid: false });
      filled(pen, FOAM, shrink(round, 0.0032).map(at(0.0098)), DOWN);
    }
    // Rubber on which it rests
    turned(twin, RUBBER, on(0.586, 0.472, THICK), DOWN, [[0, 0.0128], [0.004, 0.0126], [0.0056, 0.0102], [0.016, 0.0092], [0.0175, 0.0108], [0.0225, 0.0102], [0.0245, 0.0078], [0.0245, 0.0042], [0.0225, 0.0036], [0.0225, 0]], 16, 0);
  });
  // The two arms, each on a plate with two bolts
  dark(0.34, () => {
    pebble(twin, SHEET, on, panel(0.534, 0.5738, 0.052, 0.149, 0.009), [[0, THICK - 0.001], [0, 0.0304], [0.0009, 0.0313]]);
    for (const [z, v] of [[0.5537, 0.1266], [0.5513, 0.0698]]) { const p = on(z, v, 0.0312); turned(twin, SHEET, p, DOWN, [[0, 0.0098], [0.0012, 0.0096], [0.0018, 0.0088], [0.0018, 0]], 16, 0); bolt(twin, SHEET, add(p, DOWN, 0.0016), DOWN, 0.0062, 0.0048); }
    const line = spline(NECK, 3), across = (i) => { const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]; return [b[1] - a[1], a[0] - b[0], 0]; };
    strap(twin, SHEET, line.map(([x, y]) => [x, y, ARM]), 0.025, 0.0034, across);
    turned(twin, SHEET, [HINGE.x, HINGE.y, ARM - 0.0026], RIGHT, [[0, 0], [0, 0.0168], [0.0004, 0.0172], [0.0048, 0.0172], [0.0052, 0.0168], [0.0052, 0]], 20, 0);
  });
  dark(0.95, () => flat(twin, DEEP, on, 0.0315, dots(0.552, 0.0975, 0.0042, 10)));
  // The cable that opens it from the seat of the driver: out of the last hole on the right, along the arm
  dark(0.2, () => {
    const beside = spline(NECK, 1).slice(1, -1).map(([x, y]) => [x, y, ARM + 0.0056]);
    hose(pen, CABLE, 0.0033, [on(0.5837, 0.262, 0.016), on(0.5835, 0.243, 0.03), on(0.583, 0.2, 0.042), ...beside], { n: 8, between: 3 });
    block(pen, RUBBER, [-1.519, -1.504], [0.866, 0.876], [ARM - 0.003, ARM + 0.0105], 0.002);
  });
  latch({ pen, dark, moved: sub(rows[1][0], OLD) });
}

// The lock in the middle of the free edge, and the cable that pulls at it
function latch({ pen, dark, moved }) {
  const at = (p) => add(p, moved), face = plane(at([-2.0019, 0.8795, 0]), LEFT, UP), ring = (list, n = 3) => arcs(list, n).map(([c, b]) => { const p = face(0, b, c); return [p[0], p[1]]; }); // a: to the left, b: up, c: away from the hollow bar
  dark(0.2, () => {
    // Its black plate with two screws
    pebble(pen, RUBBER, face, arcs([[-0.022, -0.012, 0.008], [0.06, -0.012, 0.012], [0.06, 0.0145, 0.012], [-0.022, 0.0145, 0.008]], 4), [[0, -0.001], [0, 0.003], [0.0012, 0.0042]]);
    for (const a of [0.0495, 0.029]) turned(pen, STEEL, face(a, 0.001, 0.004), AHEAD, [[0, 0.0058], [0.0014, 0.0054], [0.0026, 0.0038], [0.0026, 0.0018], [0.001, 0.0016], [0.001, 0]], 14, 0);
    // The hook that goes around the eye, between two cheeks of sheet
    bolster(pen, BRASS, ring([[0.0025, 0.008, 0.004], [0.0245, 0.008, 0.006], [0.0258, -0.021, 0.006], [0.0228, -0.028, 0.002], [0.0208, -0.0165, 0.001], [0.0122, -0.0165, 0.001], [0.0098, -0.026, 0.002], [0.0045, -0.022, 0.004]]), [-0.0016, 0.0016], 0.0004, { n: 1 });
    const cheek = ring([[0.002, 0.0095, 0.003], [0.0195, 0.0095, 0.006], [0.0235, -0.004, 0.005], [0.0235, -0.0195, 0.003], [0.0212, -0.0195, 0.001], [0.0212, -0.0145, 0.001], [0.0116, -0.0145, 0.001], [0.0116, -0.0195, 0.001], [0.002, -0.0165, 0.003]]);
    bolster(pen, RUBBER, cheek, [-0.0094, -0.0076], 0.0004, { n: 1 });
    bolster(pen, BRASS, cheek, [0.0068, 0.0086], 0.0004, { n: 1 });
    turned(pen, STEEL, face(0.0106, 0.001, 0.0175), RIGHT, [[0, 0], [0, 0.0034], [0.0012, 0.0042], [0.0204, 0.0042], [0.0218, 0.0034], [0.0218, 0]], 12, 0);
    block(pen, WHITE, [-1.9905, -1.9812].map((x) => x + moved[0]), [0.8762, 0.8945].map((y) => y + moved[1]), [0.0092, 0.0144], 0.0022, { base: true });
    // The wire, a cap of red rubber, a sleeve, and the cable, that goes behind the hollow bar
    const a = at([-1.9885, 0.8885, 0.0135]), b = at([-1.9903, 0.8895, 0.031]), way = unit(sub(b, a)), after = (far) => add(b, way, far);
    bar(pen, STEEL, [a, after(0.002)], 0.0011, { n: 6 });
    turned(pen, RED, b, way, [[0, 0], [0, 0.003], [0.0014, 0.0044], [0.006, 0.0044], [0.0075, 0.0034]], 12, 0);
    turned(pen, STEEL, after(0.007), way, [[0, 0.0036], [0.0125, 0.0036], [0.0135, 0.003]], 12, 0);
    hose(pen, CABLE, 0.0031, [after(0.02), after(0.04), ...[[-1.9925, 0.9, 0.105], [-1.987, 0.915, 0.15], [-1.9795, 0.9325, 0.19], [-1.978, 0.944, 0.222], [-1.982, 0.953, 0.25]].map(at)], { n: 8, between: 4 });
  });
}

// ---------- the boot ----------

// Closed lines side by side, with round corners at the same places. r: how far before and behind a corner of the first one they begin to turn
function bent(lines, r, n = 4) {
  const [first] = lines, many = first.length;
  return first.flatMap((p, i) => {
    const ways = [first.at(i - 1), first[(i + 1) % many]].map((q) => sub(q, p)), [a, b] = ways.map((w) => Math.min(0.45, r / Math.hypot(...w)));
    const at = (t) => lines.map((line) => { const [q0, q, q1] = [line.at(i - 1), line[i], line[(i + 1) % many]], [u, v] = [(1 - t) ** 2 * a, t * t * b]; return add(add(q, sub(q0, q), u), sub(q1, q), v); });
    return dot(...ways.map(unit)) < -0.97 ? [lines.map((line) => line[i])] : Array.from({ length: n + 1 }, (_, k) => at(k / n));
  });
}
// How little light gets to a place of it
export const trunk = ([x, y], [, up]) => clamp01(0.06 + 0.38 * (1 - soft(0.42, 0.95, y)) + 0.36 * soft(-1.5, -1, x) - 0.3 * Math.min(0, up));
const FLOOR = 0.46, REAR = -1.945, LOW = 0.645, STEP = 0.62, SHELF = 0.925, TOP = SHELF + 0.012, HUMP = 0.408, POST = -1.39, seat = (y) => mix(-0.981, -1.124, (y - FLOOR) / 0.47); // seat: the board behind the bench, a finger behind its back
// How far from the middle its side walls are. Above the humps of the wheels they go out to the skin, and at the top they lean in with it
const wide = (x, y = 0) => { const far = mix(0.672, 0.72, soft(-1.88, -1.6, x)); return mix(far, Math.min(far, 0.6945 + 0.05 * (x + 1.5)), clamp01((y - 0.8) / (TOP - 0.8))); };

// rim: the edge of the opening from its front middle round to its rear middle. mouth: the same line at the foot of its gutter. fawn: what one sees of its front wall from the cabin
export function boot({ out, both: two, rim, mouth, BONE, LOOSE, fawn }) {
  out.dim = trunk;
  const pen = out.part(BONE.body), twin = new Twin(out, BONE.body), lined = new Twin(out, LOOSE.boot); // its lining can be taken out
  const wall = (mat, pts, to) => two(mat === FELT ? LOOSE.boot : BONE.body, mat, pts, to), grid = (list) => list.slice(1).map((v, i) => [list[i], v]);
  // From the opening to the walls: a gutter at both sides, a ledge at the back that takes the lock, and in front the edge of the shelf
  const last = mouth.slice(-4), start = mouth.findIndex((p) => p[1] > 0.9 && p[2] > 0.6), sides = mouth.slice(start, -3), front = mouth.slice(0, start + 1), over = ([x, y]) => { const q = Math.max(x, REAR), h = x > REAR ? TOP : Math.min(TOP, y); return [q, h, wide(q, h)]; };
  for (const [a, b] of grid(sides)) wall(FELT, [a, b, over(b), over(a)], a[0] > REAR ? [0, -1, -0.4] : LEFT);
  for (const [a, b] of grid(last)) wall(SHEET, [a, b, [REAR, b[1], b[2]], [REAR, a[1], a[2]]], UP);
  for (const [a, b] of grid(front)) wall(FELT, [a, b, [b[0] + 0.012, SHELF, b[2]], [a[0] + 0.012, SHELF, a[2]]], [-1, -0.3, 0]);
  // Walls of black felt. Above the humps of the wheels there is more room at both sides, but only behind the sheets that carry the lid
  const along = [POST, -1.6, -1.7, -1.8, REAR];
  for (const [y0, y1] of [[FLOOR, 0.54], [0.54, STEP]]) for (const [a, b] of grid([null, -1.47, -1.7, REAR])) wall(FELT, [[a ?? seat(y0), y0, LOW], [b, y0, LOW], [b, y1, LOW], [a ?? seat(y1), y1, LOW]], LEFT);
  for (const [y0, y1] of grid([STEP, 0.7, 0.8, TOP])) {
    wall(FELT, [[seat(y0), y0, LOW], [POST, y0, LOW], [POST, y1, LOW], [seat(y1), y1, LOW]], LEFT);
    wall(FELT, [[POST, y0, LOW], [POST, y0, wide(POST, y0)], [POST, y1, wide(POST, y1)], [POST, y1, LOW]], [-1, 0, 0]);
    for (const [a, b] of grid(along)) wall(FELT, [[a, y0, wide(a, y0)], [b, y0, wide(b, y0)], [b, y1, wide(b, y1)], [a, y1, wide(a, y1)]], LEFT);
  }
  for (const [a, b] of grid(along)) wall(FELT, [[a, STEP, LOW], [b, STEP, LOW], [b, STEP, wide(b)], [a, STEP, wide(a)]], UP);
  for (const [y0, y1, z] of [[FLOOR, 0.54, LOW], [0.54, STEP, LOW], [STEP, 0.7, wide(REAR)], [0.7, last[0][1], wide(REAR)]]) for (const [a, b] of grid([0, 0.35, z])) wall(FELT, [[REAR, y0, a], [REAR, y0, b], [REAR, y1, b], [REAR, y1, a]], AHEAD);
  // Below the shelf, and the board behind the seats
  for (const [a, b] of grid([0, 0.3, 0.55, 0.64, 0.7])) wall(RUBBER, [[a > 0.6 ? -1.175 : seat(SHELF), SHELF, a], [a > 0.6 ? -1.175 : seat(SHELF), SHELF, b], [-1.445, SHELF, b], [-1.445 - (b > 0.6 ? 0 : 0.033), SHELF, a]], DOWN);
  for (const [y0, y1] of grid([FLOOR, 0.54, 0.62, 0.7, 0.8, SHELF])) for (const [a, b] of grid([0, 0.35, LOW])) wall(FELT, [[seat(y0), y0, a], [seat(y0), y0, b], [seat(y1), y1, b], [seat(y1), y1, a]], [-1, 0, 0]);
  // The mat, and the humps over the wheels
  for (const [a, b] of grid([seat(FLOOR), -1.2, -1.45, -1.7, REAR])) for (const [c, d] of grid([0, 0.3, LOW])) wall(FELT, [[a, FLOOR, c], [a, FLOOR, d], [b, FLOOR, d], [b, FLOOR, c]], UP);
  const arch = [[-0.983, FLOOR], ...spline([[-1.0045, 0.53], [-1.0185, 0.585], [-1.0265, 0.611], [-1.05, 0.621], [-1.1, 0.6245], [-1.2, 0.6235], [-1.305, 0.6195], [-1.352, 0.586], [-1.392, 0.52]], 2), [-1.42, FLOOR]], inner = arch.map(([x, y]) => [x, y, HUMP + 0.012]);
  loft(lined, FELT, [arch.map(([x, y]) => [x, y - 0.012 * soft(0.5, 0.6, y), HUMP]), inner, arch.map(([x, y]) => [x, y, LOW])], { closed: false, out: UP });
  filled(lined, FELT, arch.map(([x, y]) => [x, y - 0.012 * soft(0.5, 0.6, y), HUMP]), LEFT);
  // At the back the eye for the lock
  const y = last.at(-1)[1], eye = add(rim.at(-1), [0.06, 0.0067, 0]);
  hose(pen, STEEL, 0.0042, [[eye[0], y, -0.017], add(eye, RIGHT, -0.016), add(eye, RIGHT, 0.016), [eye[0], y, 0.017]], { n: 8, between: 2 });
  // Thick rubber all around the opening, from a little below its edge down to the gutter: [how far into the opening, how far down]. Its corners are rounder than those of the sheet
  const [top, foot] = [rim, mouth].map((line) => [...line.slice(0, 5), knee(line.slice(3, -3)), ...line.slice(-4)]);
  const seal = [[0.0012, 0.016], [0.0035, 0.0112], [0.0085, 0.0088], [0.0142, 0.0102], [0.0182, 0.0148], [0.0192, 0.0215], [0.0168, 0.0275], [0.0172, 0.0325], [0.0202, 0.0368], [0.0205, 0.0425], [0.0172, 0.0465]].map(([into, deep]) => {
    const half = foot.map((p, i) => { const down = unit(sub(p, top[i])), to = sub([-1.75, 0.93, 0], top[i]); return add(add(top[i], down, deep), unit(add(to, down, -dot(to, down))), into); });
    return [...half, ...half.slice(1, -1).reverse().map(([a, b, c]) => [a, b, -c])];
  });
  const rings = bent(seal, 0.055);
  loft(pen, SPONGE, [...rings, rings[0]], { closed: false, out: UP });
  carriers({ out, pen, twin });

  // Seen from the cabin: behind the seat is a board in its colour, also at its sides
  out.dim = light;
  for (const [y0, y1] of grid([0.3, 0.5, 0.7, SHELF])) for (const [z0, z1] of [[0, 0.5], [0.5, LOW]]) wall(fawn, [[seat(y0) + 0.004, y0, z0], [seat(y0) + 0.004, y0, z1], [seat(y1) + 0.004, y1, z1], [seat(y1) + 0.004, y1, z0]], AHEAD);
  for (const [y0, y1] of grid([0.6, 0.78, TOP])) wall(fawn, [[seat(y0), y0, LOW + 0.002], [-1.2, y0, LOW + 0.002], [-1.2, y1, LOW + 0.002], [seat(y1), y1, LOW + 0.002]], RIGHT);
}

// What carries the lid: at each side a sheet from the hump up to the shelf, and in it the pin around which the arm turns. On the left a spring that helps to lift
function carriers({ out, pen, twin }) {
  out.dim = (p, n) => clamp01(trunk(p, n) + 0.3);
  const stand = -1.425, up = (list) => list.map(([z, y]) => [stand, y, z]);
  const out1 = [[0.72, 0.832], [0.705, 0.818], [0.692, 0.79], [0.684, 0.74], [0.679, 0.68], [0.676, STEP]], in1 = [[0.5945, 0.874], [0.597, 0.843], [0.605, 0.81], [0.616, 0.768], [0.6285, 0.7], [0.636, STEP]], [left, right] = [out1, in1].map((l) => spline(l, 2));
  filled(twin, SHEET, up([[0.72, 0.892], ...left, ...[...right].reverse(), [0.5925, 0.892]]), [-1, 0, 0]);
  for (const l of [left, right]) bar(twin, SHEET, up(l).map(([x, y, z]) => [x - 0.001, y, z]), 0.0042, { n: 8 });
  bar(twin, SHEET, up([[0.655, 0.868], [0.655, 0.8], [0.6555, 0.782], [0.661, 0.775], [0.668, 0.774]]).map(([x, y, z]) => [x + 0.0005, y, z]), 0.0036, { n: 8, ends: true });
  bolster(twin, SHEET, arcs([[-1.4255, 0.93], [-1.268, 0.93], [-1.284, 0.897, 0.01], [-1.312, 0.884, 0.02], [-1.344, 0.886, 0.02], [-1.372, 0.9, 0.02], [-1.4255, 0.884]], 3), [0.5895, 0.5927], 0.0006, { n: 1 });
  turned(twin, STEEL, [HINGE.x, HINGE.y, 0.597], LEFT, [[0, 0], [0, 0.0062], [0.0012, 0.0072], [0.004, 0.0072], [0.004, 0.0044], [0.0265, 0.0044], [0.0275, 0.0034], [0.0275, 0]], 14, 0);
  // Thirty turns of wire, and a hook at each end
  const N = 20, [z0, z1] = [-0.7, -0.6], r = 0.0122, at = (t) => [-1.4408 + Math.cos(t) * r, 0.8725 + Math.sin(t) * r];
  const turns = Array.from({ length: N * 8 + 1 }, (_, i) => { const t = (i / 8) * TURN; return [...at(t), mix(z0, z1, i / (N * 8))]; });
  bar(pen, STEEL, [[-1.4262, 0.876, -0.7135], [-1.4285, 0.8755, -0.707], ...turns, [-1.4275, 0.8765, -0.5965], [-1.402, 0.89, -0.5945], [-1.366, 0.9, -0.594]], 0.0014, { n: 4 });
}
