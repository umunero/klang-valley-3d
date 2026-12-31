// The boot of the first Proton Saga and the inner side of its lid, after a photo of a restored one from 1990, see docs/handover/saga.md. Only sagaparts.js loads this.
//
// The lid is two sheets: the outer one that one knows, and below it a frame of pressed sheet with four sunk fields, three ribs with long holes, and black mats of foam. Two arms bent like the neck
// of a goose carry it around the edge of the opening, and at each side a long spring helps to lift it. Three photos show the boot: the open lid, all of it from behind, and the spare wheel below its mat.

import { ShapeUtils, Vector2 } from 'three';
import { LACQUER, feltOf, hideOf } from './cabinpaint.js';
import { DEEP, K, SHADED, add, clamp01, cross, dot, mix, mix3, soft, sub, unit } from './carshapes.js';
import { light } from './sagalight.js';
import { AHEAD, LEFT, RIGHT, TURN, Twin, UP, arcs, bar, block, bolster, bolt, dots, filled, flat, hose, loft, panel, pebble, plane, shrink, spline, turned } from './shaping.js';

const DOWN = [0, -1, 0], cast = (hex) => ({ hex, kind: K.cast }), soot = (hex) => ({ hex, kind: K.vinyl });
export const SHEET = { hex: 0xffffff, kind: LACQUER, tint: 1, shady: true }; // in the colour of the car, and in the shade
const FOAM = feltOf(0x5e6064), FELT = feltOf(0x676664), SPONGE = feltOf(0x1b1a1a), RUBBER = soot(0x1b1a1a), CABLE = soot(0x959590), WHITE = soot(0xd9d8d2), RED = soot(0x9a3a26), BRASS = cast(0x82704c), STEEL = cast(0x8f9293), COIL = cast(0x7a7671);

// ---------- the lid ----------

// It turns around this place, far enough in front of its edge that it goes up over the foot of the rear window
export const HINGE = { x: -1.356, y: 0.9245, max: 1.146 };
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

// The arms, seen from the side, when the lid is shut: each is a sheet standing beside the plate that is bolted to the frame, with its rear edge rolled outwards. Pairs of places from the lid down around
// the edge of the opening and up to the place where they turn, first on that rolled edge, then on the other one
const NECK = [
  [-1.603, 0.956, -1.5995, 0.9575], [-1.592, 0.945, -1.565, 0.957], [-1.572, 0.92, -1.529, 0.94], [-1.551, 0.89, -1.5205, 0.912], [-1.529, 0.858, -1.506, 0.8925], [-1.507, 0.835, -1.489, 0.8715], [-1.484, 0.8165, -1.471, 0.8565], [-1.454, 0.803, -1.4535, 0.8445], [-1.424, 0.7985, -1.4335, 0.8365],
  [-1.401, 0.806, -1.4145, 0.844], [-1.379, 0.829, -1.397, 0.8545], [-1.36, 0.85, -1.3815, 0.8715], [-1.345, 0.872, -1.3725, 0.8935], [-1.339, 0.8985, -1.371, 0.912], [-1.342, 0.924, -1.366, 0.929],
];
const sideOf = (y) => mix(0.553, 0.5738, soft(0.862, 0.94, y)); // they come in a little towards the middle, past the round corner of the rubber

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
  const outline = [[-1.955, 0.622], [-1.7, 0.62], [-1.449, 0.6235, 1], [-1.4628, 0.55], [-1.4882, 0.275], [-1.492, 0]], whole = [...outline, ...outline.slice(0, -1).reverse().map(([x, z, r]) => [x, -z, r])];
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
  });
  out.dim = ([, y], [nx, ny]) => clamp01(0.3 + 0.45 * soft(0.85, 0.9, y) * soft(-1.41, -1.38, HINGE.x) - 0.12 * nx - 0.08 * ny);
  const neck = spline(NECK.map(([x, y]) => [x, y, 0]), 2).map(([x, y], i, all) => { const [u, v] = spline(NECK.map((p) => [p[2], p[3], 0]), 2)[i]; return [x, y, u, v, sideOf(Math.min(y, v))]; });
  loft(twin, SHEET, neck.map(([x, y, u, v, z]) => {
    const n = unit([u - x, v - y, 0]), at = (d, far) => [x + n[0] * d, y + n[1] * d, z + far], far = Math.hypot(u - x, v - y), r = Math.min(0.005, far * 0.6);
    return [at(far, 0), at(r, 0), at(r * 0.3, r * 0.3), at(0, r), at(0, 0.0135), at(0.002, 0.0135), at(0.002, r + 0.0005), at(r, 0.0022), at(far, 0.0022)];
  }));
  for (const [x, y] of [[-1.516, 0.893], [-1.4345, 0.8195]]) { const z = sideOf(y - 0.01) - 0.0004; dark(0.95, () => filled(twin, DEEP, dots(x, y, 0.0046, 12).map(([u, v]) => [u, v, z]), LEFT)); }
  dark(0.4, () => turned(twin, STEEL, [HINGE.x, HINGE.y, 0.5495], RIGHT, [[0, 0], [0, 0.0058], [0.0008, 0.0066], [0.0035, 0.0066], [0.0035, 0]], 14, 0));
  dark(0.95, () => flat(twin, DEEP, on, 0.0315, dots(0.552, 0.0975, 0.0042, 10)));
  // The cable that opens it from the seat of the driver: out of the last hole on the right, along the inner side of the arm, held by a black clip, and at its end around a screw
  dark(0.12, () => {
    const beside = [2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => { const [x, y, u, v] = NECK[i], t = 0.74; return [mix(x, u, t), mix(y, v, t), sideOf(mix(y, v, t)) - 0.0042]; });
    hose(pen, CABLE, 0.0033, [on(0.5837, 0.262, 0.016), on(0.5832, 0.243, 0.03), on(0.576, 0.195, 0.038), on(0.5695, 0.14, 0.036), ...beside, [-1.376, 0.862, 0.544], [-1.362, 0.878, 0.532]], { n: 8, between: 3 });
    block(pen, RUBBER, [-1.519, -1.5], [0.9, 0.914], [sideOf(0.907) - 0.0095, sideOf(0.907) + 0.004], 0.002);
    bolt(pen, STEEL, [-1.398, 0.836, 0.5525], LEFT, 0.0062, 0.0055);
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
    // The hook that goes around the eye, between two cheeks of sheet. All three stand across the car, because the eye stands along it
    const hook = arcs([[-0.0115, 0.008, 0.004], [0.0105, 0.008, 0.006], [0.0118, -0.021, 0.006], [0.0088, -0.028, 0.002], [0.0068, -0.0165, 0.001], [-0.0018, -0.0165, 0.001], [-0.0042, -0.026, 0.002], [-0.0095, -0.022, 0.004]], 3);
    const cheek = arcs([[-0.0125, 0.0095, 0.003], [0.0095, 0.0095, 0.006], [0.0135, -0.004, 0.005], [0.0135, -0.0195, 0.003], [0.0092, -0.0195, 0.001], [0.0092, -0.0145, 0.001], [-0.0044, -0.0145, 0.001], [-0.0044, -0.0195, 0.001], [-0.0125, -0.0165, 0.003]], 3);
    for (const [mat, form, c0, c1] of [[RUBBER, cheek, 0.0045, 0.0062], [BRASS, hook, 0.0105, 0.0138], [BRASS, cheek, 0.0188, 0.0206]]) pebble(pen, mat, face, form, [[0, c0], [0, c1 - 0.0004], [0.0004, c1]], { back: true });
    turned(pen, STEEL, face(0.0012, 0.001, 0.0035), AHEAD, [[0, 0], [0, 0.0034], [0.0004, 0.0042], [0.0185, 0.0042], [0.0198, 0.0034], [0.0198, 0]], 12, 0);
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

// How little light gets to a place of it. All light comes through the opening: the mat gets most of it, less gets under the shelf in front, and least to what looks down
export const trunk = ([x, y], [, up]) => clamp01(0.1 + 0.2 * (1 - soft(0.42, 0.95, y)) + 0.5 * soft(-1.36, -1, x) - 0.12 * up + 0.35 * Math.max(0, -up));
const FLOOR = 0.459, SHELF = 0.925, LOW = 0.645, LEDGE = 0.822, seat = (y) => mix(-0.981, -1.124, (y - FLOOR) / 0.47); // seat: the board behind the bench, a finger behind its back
const VINYL = { ...hideOf(0x4c4d51), satin: 5 }, GUM = { ...hideOf(0x5a5f68), satin: 3 }, RAIL = cast(0x5a5a56), PITCH = soot(0x141416);
// The outer edge of the thick rubber, from the middle in front around the right side to the middle behind. Its corners are much rounder than those of the lid, and behind it goes down with the edge of the body
const SEAL = [
  [-1.4955, 0.966, 0], [-1.4935, 0.9655, 0.14], [-1.4902, 0.9645, 0.275], [-1.479, 0.961, 0.42], [-1.466, 0.958, 0.53], [-1.4605, 0.9575, 0.565], [-1.462, 0.9585, 0.59], [-1.4705, 0.962, 0.606], [-1.486, 0.966, 0.6125], [-1.512, 0.969, 0.6135], [-1.6, 0.97, 0.6135], [-1.7, 0.97, 0.6135],
  [-1.7804, 0.967, 0.6135], [-1.808, 0.964, 0.612], [-1.8305, 0.959, 0.609], [-1.8528, 0.952, 0.6045], [-1.8734, 0.944, 0.5978], [-1.897, 0.932, 0.5869], [-1.9192, 0.919, 0.5743], [-1.9378, 0.905, 0.5612], [-1.9533, 0.891, 0.546], [-1.9685, 0.876, 0.527], [-1.9801, 0.862, 0.5062], [-1.9871, 0.853, 0.4889],
  [-1.9917, 0.8478, 0.4684], [-1.9951, 0.845, 0.4351], [-1.9978, 0.8445, 0.3695], [-2.0018, 0.8445, 0.19], [-2.0048, 0.8445, 0],
];
// The same with more places where it is bent, and with those at the fold that it has near each corner behind
const FOLD = 0.45, BEND = SEAL.findIndex((p) => p[0] < -1.75), LAST = SEAL.length - 3, ROUND = [
  ...SEAL.slice(0, 3), ...spline(SEAL.slice(3, 10), 2), ...SEAL.slice(10, BEND), ...spline(SEAL.slice(BEND, LAST), 2).filter((p) => Math.abs(p[2] - FOLD) > 0.02), ...SEAL.slice(LAST),
];
const crease = (z) => { const u = (z - FOLD) / 0.0065; return Math.exp(-u * u) - 0.35 * Math.exp(-((Math.abs(u) - 2) ** 2)); };
{
  const i = ROUND.findIndex((p, k) => k > 20 && p[2] < FOLD), [a, b] = [ROUND[i - 1], ROUND[i]];
  ROUND.splice(i, 0, ...[0.464, 0.4555, 0.45, 0.4445, 0.436].map((z) => mix3(a, b, (z - a[2]) / (b[2] - a[2]))));
}
// Across it: how far into the opening, and how high. Above it is round, then comes a groove, and below that the lip that holds the sheet
const BULB = [[0.004, -0.026], [0.0008, -0.012], [0, -0.001], [0.0018, 0.0038], [0.0056, 0.0062], [0.01, 0.0048], [0.0132, 0.0005], [0.0142, -0.0062], [0.0128, -0.0118], [0.0142, -0.0148], [0.0135, -0.021], [0.0098, -0.026]];
// Where the sheet at each side stands that carries the shelf and the spring: height, its front and its rear edge, how far from the middle
const SIDE = [[FLOOR, -1.408, -1.446, 0.712], [0.52, -1.409, -1.4515, 0.703], [0.58, -1.393, -1.459, 0.696], [0.66, -1.37, -1.481, 0.691], [0.72, -1.354, -1.497, 0.685], [0.78, -1.324, -1.514, 0.676], [0.84, -1.298, -1.541, 0.667], [0.9, -1.282, -1.575, 0.656], [0.94, -1.276, -1.588, 0.647]];
// The wall of felt behind it, up under the rubber: height, and how far from the middle
const WALL = [[FLOOR, 0.72], [0.55, 0.737], [0.65, 0.74], [0.75, 0.727], [0.82, 0.71], [0.88, 0.686], [0.92, 0.655], [0.946, 0.622]];
// The front edge of the ledge behind: x at so many places from the middle
const LIP = [[0, -1.9735], [0.068, -1.9735], [0.0735, -1.9725], [0.096, -1.9612], [0.2, -1.9612], [0.3425, -1.9615], [0.3685, -1.9597], [0.43, -1.95], [0.4624, -1.9452], [0.502, -1.9392], [0.545, -1.933], [0.574, -1.929]];
const along = (list, v, k = 1) => { const i = Math.max(1, list.findIndex((p) => p[0] >= v - 1e-9)), [a, b] = [list[i - 1], list[i] ?? list.at(-1)]; return mix(a[k], b[k], clamp01((v - a[0]) / (b[0] - a[0] || 1))); };
// A strip between two lines that need not have the same number of places, smooth from one piece to the next
function between(pen, mat, a, b, way) {
  const list = [], ways = new Map([...a, ...b].map((p) => [p, [0, 0, 0]]));
  for (let i = 0, j = 0; i < a.length - 1 || j < b.length - 1;) {
    const far = (p, q) => (p && q ? Math.hypot(...sub(p, q)) : Infinity), one = far(a[i + 1], b[j]) <= far(a[i], b[j + 1]), pts = one ? [a[i], a[i + 1], b[j]] : [a[i], b[j + 1], b[j]], n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), side = dot(n, way) < 0 ? -1 : 1;
    if (Math.hypot(...n) > 1e-9) { list.push(side < 0 ? [...pts].reverse() : pts); for (const p of pts) ways.set(p, add(ways.get(p), n, side)); }
    if (one) i++; else j++;
  }
  for (const pts of list) pen.face(mat, pts, pts.map((p) => unit(ways.get(p))));
}

// rim: the edge of the opening from its front middle round to its rear middle. mouth: the same line at the foot of its gutter. fawn: what one sees of its front wall from the cabin
export function boot({ out, both: two, rim, mouth, BONE, LOOSE, fawn }) {
  out.dim = trunk;
  const pen = out.part(BONE.body), twin = new Twin(out, BONE.body), lined = new Twin(out, LOOSE.boot), grid = (list) => list.slice(1).map((v, i) => [list[i], v]); // its lining can be taken out
  const wall = (mat, pts, to) => two(mat === FELT ? LOOSE.boot : BONE.body, mat, pts, to);

  // ---- the rubber and the paint beside it ----

  const frame = ROUND.map((p, i) => { const t = unit(sub(ROUND[i + 1] ?? [p[0] - 0.0001, p[1], -0.01], ROUND[i - 1] ?? [p[0], p[1], -0.01])), up = unit(add(UP, t, -t[1])); return { p, up, into: cross(up, t).map((v) => (dot(cross(up, t), sub([-1.7, p[1], 0], p)) < 0 ? -v : v)) }; });
  const ringAt = (i) => { const deep = i > 20 ? crease(ROUND[i][2]) : 0; return BULB.map(([d, h]) => add(add(frame[i].p, frame[i].into, d + 0.0025 * deep), frame[i].up, h - 0.0042 * deep * soft(-0.012, 0.004, h))); }, half = frame.map((_, i) => ringAt(i)), flip = ([x, y, z]) => [x, y, -z];
  out.dim = (p, n) => clamp01(0.16 - 0.1 * n[1] + 0.25 * Math.max(0, -n[1]));
  loft(pen, GUM, [...half, ...half.slice(1, -1).reverse().map((ring) => ring.map(flip)), half[0]], { closed: false, out: (r, i) => { const k = r % (2 * half.length - 2), one = k < half.length ? k : 2 * half.length - 2 - k, { up, into } = frame[one], [d, h] = BULB[i], way = add(into.map((v) => v * (d - 0.007)), up, h + 0.012); return k < half.length ? way : flip(way); } });
  // The gutter at its sides, from the foot of its wall in to the rubber
  const foot = half.map((ring) => ring[0]), from = ROUND.findIndex((p) => p[2] > 0.6), to = ROUND.findIndex((p, i) => i > from && p[2] < 0.5), corner = rim.findLast((p) => p[2] > 0.6), outer = mouth.filter((p) => p[2] > 0.6), turned_ = outer.findIndex((p) => p[1] < 0.93);
  out.dim = (p, n) => clamp01(0.42 - 0.2 * n[1]);
  between(twin, SHEET, [mix3(foot[from - 1], foot[from], 0.5), ...foot.slice(from, to + 1).filter((p) => p[1] > 0.905)], outer.slice(0, turned_), UP);
  // Behind, the edge of the body goes from the corner past the lamps, in a bow forward to the field for the plate, and along that right beside the rubber. It is bent down over the lamps
  const past = [...outer.slice(turned_ - 1, -1), corner, [-2.0132, 0.8423, 0.59], [-2.0136, 0.8423, 0.53], [-2.014, 0.8423, 0.46], [-2.0147, 0.8423, 0.39], [-2.0148, 0.8423, 0.342], [-2.0138, 0.8421, 0.327], [-2.0108, 0.8415, 0.3165], [-2.0068, 0.8403, 0.3105], [-2.0048, 0.839, 0.303], [-2.0046, 0.8375, 0.29], [-2.0056, 0.836, 0.26], [-2.0075, 0.8352, 0.2], [-2.0088, 0.835, 0.1], [-2.0088, 0.835, 0]];
  const rest = foot.slice(ROUND.findIndex((p, i) => i > from && p[1] < 0.915));
  out.dim = (p, n) => clamp01(0.5 - 0.25 * n[1]);
  between(twin, SHEET, rest, past, UP);
  const lip = past.slice(past.indexOf(corner));
  loft(twin, SHEET, lip.map((p, i) => { const b = lip[Math.min(i + 1, lip.length - 1)], a = lip[Math.max(i - 1, 0)], t = unit([b[0] - a[0], 0, b[2] - a[2]]), n = [t[2], 0, -t[0]].map((v) => (t[2] > 0 ? -v : v)); return [p, add(add(p, n, 0.0009), UP, -0.0004), add(add(p, n, 0.0012), UP, -0.0014), add(add(p, n, 0.0008), UP, -0.0034)]; }), { closed: false, out: [-1, 0.4, 0] });
  // The ledge inside: flat, with a round edge over the felt. In the middle it goes back, there stands the eye
  out.dim = (p, n) => clamp01(0.82 - 0.12 * n[1]);
  const across = [0, 0.05, 0.068, 0.0735, 0.096, 0.2, 0.3, 0.3425, 0.3685, 0.43, 0.4624, 0.502, 0.545, 0.574], inner = half.map((ring) => ring.at(-1)).filter((p, i) => i > from && p[1] < 0.88).reverse();
  const behind = (z) => { const i = Math.max(1, inner.findIndex((p) => p[2] >= z)); return mix3(inner[i - 1], inner[i], clamp01((z - inner[i - 1][2]) / (inner[i][2] - inner[i - 1][2]))); };
  loft(twin, SHEET, across.map((z) => { const x = along(LIP, z), p = behind(z); return [[p[0] - 0.003, Math.max(LEDGE, p[1]), z], [Math.min(x - 0.003, p[0] + 0.0005), LEDGE + 0.6 * Math.max(0, p[1] - LEDGE), z], [x - 0.0015, LEDGE - 0.0002, z], [x - 0.0002, LEDGE - 0.0015, z], [x, LEDGE - 0.005, z], [x - 0.0005, LEDGE - 0.02, z]]; }), { closed: false, out: unit([1, 1, 0]) });
  out.dim = () => 0.92;
  filled(twin, DEEP, dots(0, 0, 1, 18).map(([u, v]) => { const z = 0.496 + 0.05 * u, x = along(LIP, z) - 0.0135 + 0.0085 * v; return [x, LEDGE + 0.0012 + 0.6 * Math.max(0, behind(z)[1] - LEDGE) * clamp01((along(LIP, z) - x) / Math.max(0.01, along(LIP, z) - behind(z)[0])), z]; }), UP);
  // The eye for the lock: a loop of thick wire that stands along the car, on a plate with a bolt at each side
  out.dim = () => 0.12;
  const eye = add(rim.at(-1), [0.0592, 0, 0]), low = LEDGE + 0.0022, plate = plane([eye[0] + 0.001, LEDGE, 0], RIGHT, [-1, 0, 0]);
  pebble(pen, BRASS, plate, panel(-0.031, 0.031, -0.011, 0.012, 0.006), [[0, -0.001], [0, 0.0016], [0.0006, 0.0022]]);
  hose(pen, BRASS, 0.0027, [[eye[0] - 0.0145, low - 0.001, 0], [eye[0] - 0.0145, 0.843, 0], [eye[0] - 0.012, 0.8515, 0], [eye[0] - 0.005, 0.8545, 0], [eye[0] + 0.005, 0.8545, 0], [eye[0] + 0.012, 0.8515, 0], [eye[0] + 0.0145, 0.843, 0], [eye[0] + 0.0145, low - 0.001, 0]], { n: 8, between: 3 });
  for (const z of [-0.0235, 0.0235]) { turned(pen, STEEL, [eye[0], low, z], UP, [[0, 0.0072], [0.0008, 0.007], [0.0012, 0.0058]], 14, 0); bolt(pen, STEEL, [eye[0], low + 0.001, z], UP, 0.0056, 0.0046); }

  for (const [x, z] of [[-1.4655, -0.5], [-1.4825, -0.344], [-1.4862, -0.122], [-1.4865, -0.009], [-1.4863, 0.112], [-1.484, 0.246], [-1.4655, 0.5]]) turned(pen, STEEL, [x, 0.9985 - 0.03 * z * z, z], UP, [[0, 0.0032], [0.001, 0.0029], [0.0015, 0.0018], [0.0015, 0]], 8, 0); // small screws in the gap in front

  // ---- the lining ----

  out.dim = trunk;
  // At both sides a wall of felt from the floor up under the rubber, around the corner, and along the back
  const R = 0.075, BACK = -1.947, taper = (x) => 0.034 * soft(-1.72, -1.9, x), stops = [[-1.4], [-1.5], [-1.6], [-1.7], [-1.79], [BACK + R], [BACK + R, 0.25], [BACK + R, 0.5], [BACK + R, 0.75], [BACK + R, 1], [BACK, 0, 0.42], [-1.967, 0, 0.33], [-1.967, 0, 0]];
  const upTo = [0.946, 0.946, 0.946, 0.946, 0.944, 0.925, 0.9, 0.87, 0.835, 0.812, 0.812, 0.812, 0.812];
  loft(lined, FELT, stops.map(([x, turn, z0], k) => WALL.map(([h, z]) => {
    const y = mix(FLOOR, upTo[k], (h - FLOOR) / (0.946 - FLOOR)), w = along(WALL, k < 6 ? y : Math.min(y, 0.75)) - taper(x), a = ((turn ?? 0) * Math.PI) / 2;
    return z0 !== undefined ? [x, y, z0] : [x - R * Math.sin(a), y, w - R * (1 - Math.cos(a))];
  })), { closed: false, out: (r) => (r < 6 ? LEFT : r < 9 ? [1, 0, -1] : AHEAD) });
  // In front of the sheets a panel of felt hides the housings of the wheels: from the floor up to the shelf, and round the corner to the board behind the seats
  const plan = spline([[-1.408, 0.712], [-1.368, 0.634], [-1.325, 0.584], [-1.287, 0.546], [-1.255, 0.531], [-1.2, 0.531], [-1.1, 0.538], [-0.981, 0.545]], 2), ys = SIDE.map((r) => r[0]), last = plan.length - 1;
  for (const [side, ahead] of [[1, 0.032], [-1, 0]]) {
    const own = out.part(LOOSE.boot), at = ([x, y, z]) => [x, y, z * side], rows = plan.map(([x, z], i) => ys.map((y, j) => {
      const s = soft(0, 0.8, i / last), front = SIDE[j][1] + ahead * soft(0.5, 0.75, y), t = 1 - s;
      return at([x + t * (front - SIDE[0][1]) + s * (seat(y) - seat(FLOOR)), Math.min(y, SHELF), z + t * (SIDE[j][3] - SIDE[0][3]) - 0.004 * t]);
    }));
    loft(own, FELT, rows, { closed: false, out: at([-1, 0, -1]) });
  }
  for (const [y0, y1] of grid([FLOOR, 0.6, 0.76, SHELF])) for (const [a, b] of grid([0, 0.28, 0.545])) wall(FELT, [[seat(y0), y0, a], [seat(y0), y0, b], [seat(y1), y1, b], [seat(y1), y1, a]], [-1, 0, 0]);
  // On the floor a mat of black vinyl that turns up a little where it meets the felt, and at both sides a rail of metal beside it
  const edge = [[-0.981, 0.545], [-1.1, 0.538], [-1.2, 0.531], [-1.255, 0.531], [-1.287, 0.546], [-1.325, 0.584], [-1.368, 0.634], [-1.405, 0.69], [-1.45, 0.697], [-1.56, 0.698], [-1.7, 0.7], [-1.82, 0.69], [-1.9, 0.67], [-1.967, 0.62]], curl = (x) => soft(-1.42, -1.36, x) * soft(-1.1, -1.25, x);
  loft(new Twin(out, LOOSE.boot), VINYL, edge.map(([x, z]) => [[0, 0], [0.3, 0], [0.62, 0], [0.88, 0.001], [0.96, 0.004], [0.99, 0.011]].map(([t, h]) => [x, FLOOR + 0.002 + h * curl(x), z * t])), { closed: false, out: UP });
  for (const [[a, za], [b, zb]] of grid([[-1.41, 0.7212], [-1.7, 0.7212], [-1.8, 0.718], [-1.9, 0.7035], [-1.95, 0.682]])) wall(FELT, [[a, FLOOR, 0.69], [b, FLOOR, 0.66], [b, FLOOR, zb], [a, FLOOR, za]], UP); // under the edge of the mat, out to the felt of the wall
  out.dim = () => 0.16;
  loft(lined, RAIL, [[-1.414, 0.6985], [-1.62, 0.6995], [-1.83, 0.6905], [-1.925, 0.673]].map(([x, z]) => [[0, 0.001], [0.0002, 0.0044], [0.0022, 0.0052], [0.0042, 0.0036], [0.0085, 0.0032], [0.0102, 0.0046], [0.0122, 0.0046], [0.0138, 0.003], [0.018, 0.003], [0.0202, 0.0044], [0.022, 0.0038], [0.0222, 0.0005]].map(([d, h]) => [x, FLOOR + h, z + d])), { closed: false, out: UP });

  // ---- under the shelf ----

  // Its lower side, from the board behind the seats back to the opening, and the dark hollow at both sides
  out.dim = () => 0.8;
  const lane = [0.541, 0.583], [f0, f1, f2, f3] = mouth, at = (z) => { const [a, b] = z < f1[2] ? [f0, f1] : z < f2[2] ? [f1, f2] : [f2, f3]; return mix3(a, b, (z - a[2]) / (b[2] - a[2])); }, front = [f0, f1, at(lane[0]), at(lane[1]), f3];
  for (const [a, b] of grid(front)) if (a[2] !== lane[0]) { wall(PITCH, [a, b, [b[0] + 0.012, SHELF, b[2]], [a[0] + 0.012, SHELF, a[2]]], [-1, -0.3, 0]); wall(PITCH, [[seat(SHELF), SHELF, a[2]], [seat(SHELF), SHELF, b[2]], [b[0] + 0.012, SHELF, b[2]], [a[0] + 0.012, SHELF, a[2]]], DOWN); }
  // Above each arm of the lid is a channel in it, 2 cm deep: when the lid is up they lie in there
  const [near, far] = lane, [a, b] = [front[2], front[3]], end = -1.335, roof = 0.9478;
  wall(PITCH, [[end, roof, near], [end, roof, far], b, a], DOWN); wall(PITCH, [[end, SHELF, near], [end, SHELF, far], [end, roof, far], [end, roof, near]], [-1, 0, 0]);
  wall(PITCH, [[seat(SHELF), SHELF, near], [seat(SHELF), SHELF, far], [end, SHELF, far], [end, SHELF, near]], DOWN);
  wall(PITCH, [[end, SHELF, near], [end, roof, near], a, [a[0] + 0.012, SHELF, near]], RIGHT); wall(PITCH, [[end, SHELF, far], [end, roof, far], b, [b[0] + 0.012, SHELF, far]], LEFT);
  wall(PITCH, [[-1.2, SHELF, 0.625], [-1.2, SHELF, 0.7], [-1.44, SHELF, 0.7], [f3[0] + 0.012, SHELF, 0.625]], DOWN);
  carriers({ out, twin });

  // Seen from the cabin: behind the seat is a board in its colour, also at its sides
  out.dim = light;
  for (const [y0, y1] of grid([0.3, 0.5, 0.7, SHELF])) for (const [z0, z1] of [[0, 0.5], [0.5, LOW]]) wall(fawn, [[seat(y0) + 0.004, y0, z0], [seat(y0) + 0.004, y0, z1], [seat(y1) + 0.004, y1, z1], [seat(y1) + 0.004, y1, z0]], AHEAD);
  for (const [y0, y1] of grid([0.6, 0.78, SHELF + 0.012])) wall(fawn, [[seat(y0), y0, LOW + 0.002], [-1.2, y0, LOW + 0.002], [-1.2, y1, LOW + 0.002], [seat(y1), y1, LOW + 0.002]], RIGHT);
}

// What carries the lid: at each side a sheet from the floor up to the shelf, the plate with the pin around which the arm turns, and a long spring from the arm to a round step at the side
function carriers({ out, twin }) {
  const dull = (p, n) => clamp01(0.77 - 2.6 * Math.max(0, -0.5 * n[0] + 0.75 * n[1] - 0.42 * n[2] * Math.sign(p[2]) - 0.5));
  out.dim = dull;
  for (const [side, ahead] of [[1, 0.04], [-1, 0]]) {
    const pen = out.part(0), at = ([x, y, z]) => [x, y, z * side], in2 = (y, x) => { const [f, r, z] = [1, 2, 3].map((k) => along(SIDE, y, k)); return [mix(r, f, x), y, z]; };
    // Its front edge is a round bead, broad above. Behind, it is bent out in a step
    loft(pen, SHEET, SIDE.map(([y, f, r, z]) => { const w = mix(0.0048, 0.0115, soft(0.55, 0.85, y)), x = f + ahead * soft(0.5, 0.75, y); return [[x + w, y, z + 0.006], [x + w * 0.85, y, z - w * 0.4], [x + w * 0.45, y, z - w * 0.75], [x - w * 0.1, y, z - w * 0.88], [x - w * 0.6, y, z - w * 0.7], [x - w * 0.92, y, z - w * 0.3], [x - w * 1.1, y, z], [mix(x, r, 0.5), y, z + 0.0012], [r + 0.002, y, z], [r, y, z - 0.0012], [r - 0.003, y, z + 0.0015], [r - 0.0045, y, z + 0.0065], [r - 0.0145, y, z + 0.0078], [r - 0.017, y, z + 0.016]].map(at); }), { closed: false, out: at(LEFT) });
    // A rib pressed into it, and a few holes
    const rib = (list) => spline(list.map(([x, y]) => at([x, y, along(SIDE, y, 3) - 0.0004])), 3);
    bar(pen, SHEET, rib([[-1.44, 0.885], [-1.4405, 0.83], [-1.439, 0.762], [-1.4425, 0.744], [-1.4505, 0.7395]]), 0.0038, { n: 7, ends: true });
    bar(pen, SHEET, rib([[-1.4505, 0.7395], [-1.468, 0.7545], [-1.496, 0.808], [-1.514, 0.853]]), 0.0016, { n: 5, ends: true });
    out.dim = () => 0.95;
    const hole = (y, t, r, high = r) => { const [x, , z] = in2(y, t); filled(pen, DEEP, dots(0, 0, 1, 14).map(([u, v]) => at([x + u * r, y + v * high, along(SIDE, y + v * high, 3) - 0.0012])), at(LEFT)); return [x, y, z]; };
    hole(0.69, 0.42, 0.0032);
    if (side > 0) { hole(0.782, 0.98, 0.021, 0.034); hole(0.7, 0.8, 0.0026); hole(0.62, 0.35, 0.0026); }
    out.dim = dull;
  }
  // The cup for the outer end of the spring, with a turned up rim
  out.dim = (p, n) => clamp01(0.72 - 0.25 * Math.max(0, -n[0]) - 0.12 * n[1]);
  turned(twin, SHEET, [-1.6, 0.868, 0.669], unit([0.1, 0.93, -0.32]), [[-0.014, 0.01], [-0.012, 0.0165], [-0.005, 0.0215], [0.005, 0.0236], [0.0082, 0.0238], [0.0095, 0.0226], [0.0088, 0.021], [0.003, 0.0198], [-0.004, 0.017], [-0.005, 0]], 20, 0);
  // The plate with the pin, outside the arm
  out.dim = () => 0.62;
  bolster(twin, SHEET, arcs([[-1.452, 0.924], [-1.3, 0.924], [-1.312, 0.9, 0.01], [-1.338, 0.888, 0.02], [-1.372, 0.888, 0.02], [-1.402, 0.902, 0.02], [-1.452, 0.912]], 3), [0.5695, 0.5727], 0.0006, { n: 1 });
  // Twenty-seven turns of wire. The inner end is hooked into the arm, the outer one into the step
  out.dim = (p, n) => clamp01(0.42 - 0.4 * n[1] + 0.12 * n[0]);
  const [p0, p1] = [[-1.572, 0.9, 0.652], [-1.452, 0.8955, 0.5745]], way = unit(sub(p1, p0)), u = unit(cross(way, UP)), v = cross(u, way), N = 31, r = 0.0108, turn = (t, q = r) => add(add(mix3(p0, p1, t), u, Math.cos(t * N * TURN) * q), v, Math.sin(t * N * TURN) * q);
  const turns = Array.from({ length: N * 9 + 1 }, (_, i) => turn(i / (N * 9)));
  bar(twin, COIL, [[-1.6045, 0.8755, 0.6725], [-1.6, 0.887, 0.67], [-1.59, 0.8925, 0.6635], add(p0, way, -0.004), ...turns, add(p1, way, 0.004), [-1.44, 0.8925, 0.5675], [-1.434, 0.889, 0.561]], 0.0019, { n: 4 });
}
