// Under the bonnet of the first Proton Saga, 1.5 litres: the bay and all that stands in it. Only sagaparts.js loads this, for the page that shows one car whose parts move.
//
// Built after the photos of a restored car, see docs/handover/saga.md: what is where, how big it is beside the rest, and which colour it has. Nobody measured it.
// The engine stands across the car, its belts on the left, the gearbox on the right. Each thing that a hand could take out is a part of its own (LOOSE in carparts.js), so that the page can take it apart.

import { K, add, clamp01, cross, dot, mix, mix3, soft, sub, unit } from './carshapes.js';
import { LACQUER, RAW } from './cabinpaint.js';
import { AHEAD, LEFT, RIGHT, TURN, Twin, UP, bar, block, bolt, dots, flat, hose, loft, panel, pebble, plane, rect, slab, spline, turned } from './shaping.js';

const cast = (hex) => ({ hex, kind: K.cast }), soot = (hex) => ({ hex, kind: K.vinyl }), lacquer = (hex) => ({ hex, kind: LACQUER, shady: true });
const SHEET = { ...lacquer(0xffffff), tint: 1 }; // the bay is painted like the car
const GLOSS = lacquer(0x101113), IRON = { hex: 0x4b4e50, kind: RAW }, ALU = { hex: 0x808486, kind: RAW }, BRIGHT = cast(0xa2a5a6), STEEL = cast(0x777a7d), PLATED = { hex: 0xa88f55, kind: RAW }, GOLD = cast(0xb3985a), ROUGH = { hex: 0x8d8377, kind: RAW }, COPPER = cast(0xa8674a), DARK = cast(0x26282a);
const BLACK = soot(0x1d1e20), RUBBER = soot(0x161719), HOSE = soot(0x222325), BROWN = soot(0x57504b), WHITE = soot(0xd6dbd5), AMBER = soot(0xa88c4a), YELLOW = soot(0xd8b218), RED = soot(0xb02420), BLUE = lacquer(0x1b86c4), PALE = soot(0x9aa08e), NIGHT = soot(0x050505), PAPER = soot(0xc9b27c);
const FINS = { hex: 0x5d6062, kind: K.weave };

// How little light gets to a place: none down between the parts
export const bay = ([, y], [, up]) => clamp01(0.02 + 0.78 * (1 - soft(0.32, 0.7, y)) - 0.35 * Math.min(0, up));

// ---------- tools for this file ----------

const over = (x, y, z) => plane([x, y, z], RIGHT, AHEAD); // places on something that is seen from above: to the right of the car, to its front, up

// Something with a flat top and slanting sides. size: half as wide (to the right), half as long (to the front). rows: [how far in at the sides, how far in at the front and the back, how high, how round its corners]
function rise(pen, mat, on, [u, v], rows, { n = 3, lid = mat } = {}) {
  const ring = ([du, dv, high, r]) => panel(du - u, u - du, dv - v, v - dv, r, { n }).map(([a, b]) => on(a, b, high)), rings = rows.map(ring), top = rows.at(-1)[2];
  if (lid) rings.push(rings[0].map(() => on(0, 0, top)));
  loft(pen, mat, rings, { of: lid && lid !== mat ? (r) => (r === rows.length - 1 ? lid : mat) : null });
}
// A pipe that changes its shape on its way. rows: [x, y, z, half as wide, half as high, how square: 2 round, 8 nearly a box]. side: where its width lies
function pipe(pen, mat, rows, side, { n = 16, between = 1, ends = 0 } = {}) {
  const line = between > 1 ? spline(rows, between) : rows, last = line.length - 1;
  // The next place on its way that is far enough to say where the way leads: at a collar several rings lie in one place
  const next = (i, step) => { let k = i; while (line[k + step] && Math.hypot(...[0, 1, 2].map((q) => line[k][q] - line[i][q])) < 0.002) k += step; return line[k].slice(0, 3); };
  let s = side;
  const rings = line.map(([x, y, z, w, h, e], i) => {
    const way = unit(sub(next(i, 1), next(i, -1)));
    s = unit(add(s, way, -dot(s, way)));
    const u = cross(way, s), pow = (v) => Math.sign(v) * Math.abs(v) ** (2 / e);
    return Array.from({ length: n }, (_, k) => { const t = ((k + 0.5) / n) * TURN; return add(add([x, y, z], s, pow(Math.cos(t)) * w), u, pow(Math.sin(t)) * h); });
  });
  const [near, far] = [0, last].map((i) => rings[i].map(() => line[i].slice(0, 3)));
  if (ends & 1) rings.unshift(near);
  if (ends & 2) rings.push(far);
  loft(pen, mat, rings);
}
// A nut on its washer, with the end of the bolt in it
function nut(pen, at, way, r = 0.0085, stud = 0.007) {
  turned(pen, GOLD, at, way, [[0, r * 1.55], [0.0022, r * 1.5, 1], [0.0022, r]], 12, 0);
  turned(pen, GOLD, add(at, unit(way), 0.0022), way, [[0, r], [r * 0.85, r, 1]], 6);
  if (stud) turned(pen, BRIGHT, add(at, unit(way), 0.002 + r * 0.85), way, [[0, r * 0.55], [stud * 0.8, r * 0.52], [stud, r * 0.35]], 8);
}
// A clip that holds a hose
const clip = (pen, at, way, r, mat = BRIGHT) => { turned(pen, mat, add(at, unit(way), -0.0055), way, [[0, r], [0, r + 0.0018, 1], [0.011, r + 0.0018, 1], [0.011, r]], 16, 0); };

// ---------- the bay: painted sheet, and what stays in it when the engine is out ----------

const TOWER = [1.19, 0.545], CAP = 0.757; // the top of a spring: x and z, and how high its cap of rubber lies

// The sheet over a front wheel: from the edge of the wing inwards and down to the frame. x along the car, z outwards. Over the spring it swells up to its top.
const rest = (x, z) => mix(0.708, 0.672, soft(0.95, 1.6, x)) - 0.012 * (1 - soft(0.42, 0.6, z));
const ledge = (x, z) => { const r = Math.hypot(x - TOWER[0], z - TOWER[1]), low = rest(x, z); return Math.max(low, mix(CAP, low, soft(0.066, 0.17, r))) + 0.004 * Math.exp(-(((r - 0.082) / 0.012) ** 2)); };
function sides({ out, body, ring, floor, clear }) {
  const twin = new Twin(out, body), edge = ring.slice(4, 14), at = (x) => { const i = Math.max(1, edge.findIndex((p) => p[0] >= x)), [a, b] = [edge[i - 1], edge[i]], t = clamp01((x - a[0]) / (b[0] - a[0] || 1)); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  const PIT = 1.6, wide = 0.6; // ahead of the wheel the bay goes down beside the frame, as far as the lamps
  const row = (x) => {
    const [y, z] = at(x), foot = Math.max(rest(x, 0.62), y - 0.075), over = [0.622, 0.604, 0.586, 0.568, 0.548, 0.528, 0.508, 0.488, 0.468, 0.45, 0.436, 0.427];
    const slope = ledge(x, over.at(-1)); // from there it bends down to the frame, softly also where the spring is near
    return [[x, y, z], [x, Math.max(foot, ledge(x, z)) + 0.022, z - 0.002], [x, Math.max(foot, ledge(x, z - 0.006)) + 0.006, z - 0.006], [x, Math.max(foot, ledge(x, z - 0.02)), z - 0.02], ...over.map((q) => [x, Math.max(ledge(x, q), q > 0.6 ? mix(ledge(x, q), foot, (q - 0.6) / 0.03) : 0), q]), [x, slope - 0.009, 0.4185], [x, slope - 0.03, 0.4145], [x, 0.56, 0.4135], [x, floor, 0.412]];
  };
  const along = [0.84, 0.88, 0.92, 0.96, 1.0, ...Array.from({ length: 19 }, (_, i) => 1.02 + i * 0.019), 1.39, 1.44, 1.49, 1.54, 1.575, PIT];
  loft(twin, SHEET, along.map(row), { closed: false, out: [0, 1, -0.6] });
  // Beads pressed into it across the car, and the screws of the wing
  const bead = (x0, z0, x1, z1, w, h = 0.0032) => {
    const n = 8, line = Array.from({ length: n + 1 }, (_, i) => [mix(x0, x1, i / n), mix(z0, z1, i / n)]), l = Math.hypot(x1 - x0, z1 - z0), side = [(z1 - z0) / l, (x0 - x1) / l];
    loft(twin, SHEET, line.map(([x, z], i) => { const e = Math.sin(Math.min(1, Math.min(i, n - i) / 1.6) * Math.PI / 2); return [[-1.35, -0.0012], [-1, 0.0004], [-0.55, h * 0.8], [0, h], [0.55, h * 0.8], [1, 0.0004], [1.35, -0.0012]].map(([a, high]) => { const p = [x + side[0] * a * w * Math.max(0.15, e), z + side[1] * a * w * Math.max(0.15, e)]; return [p[0], ledge(...p) + 0.0008 + (i === 0 || i === n ? -0.0016 : high * e), p[1]]; }); }), { closed: false, out: UP });
  };
  for (const x of [0.945, 0.98, 1.015]) bead(x, 0.455, x + 0.004, 0.592, 0.0085);
  for (const z of [0.468, 0.508]) bead(1.375, z, 1.53, z - 0.004, 0.008);
  for (const x of [0.99, 1.2, 1.42, 1.62]) { const [y, z] = at(x); bolt(twin, BRIGHT, [x, y - 0.0005, z], UP, 0.0055, 0.004); }
  // The front end of that sheet, then the wall behind the lamps
  // Its foot leans forward, out of the way of the black sheet around the wheel: or one sees it from outside, beside the tyre
  const KNEE = 0.41, FOOT = 1.63, end = [...row(PIT).slice(3, -1).filter(([, , z]) => z <= wide + 0.005), [PIT, KNEE, 0.4126]];
  for (let i = 1; i < end.length; i++) {
    const [a, b] = [end[i - 1], end[i]], [p, q] = [a, b].map(([, , z]) => [PIT, KNEE, z]);
    twin.look(SHEET, i === end.length - 1 ? [a, b, p] : [a, b, q, p], AHEAD);
    twin.look(SHEET, [p, q, [FOOT, floor, q[2]], [FOOT, floor, p[2]]], AHEAD);
  }
  twin.look(SHEET, [[PIT, KNEE, 0.4126], [PIT, floor, 0.4126], [FOOT, floor, 0.4126]], [0, 0, -1]);
  const line = [PIT, 1.69, 1.755, 1.824, 1.862].map((x) => { const [y, z] = at(x); return [[x, y, z], [x, y - 0.03, z - 0.004], [x, y - 0.045, Math.min(z - 0.02, wide)], [x, KNEE, wide], [Math.max(x, FOOT), floor, wide]]; });
  loft(twin, SHEET, line, { closed: false, out: LEFT, of: (_, i) => (i > 2 ? BLACK : SHEET) }); // its foot is seen from the side, below the bumper
  // Black behind the grille and the lamps, or light paint would shine through them
  const front = [[1.862, at(1.862)[0], wide], ...ring.slice(13).map(([x, y, z]) => [x, y, Math.min(z, wide)])];
  for (let i = 1; i < front.length; i++) {
    const [a, b] = [front[i - 1], front[i]], down = ([x, y, z]) => [clear(x, y, z), floor, z];
    twin.look(BLACK, [a, b, down(b), down(a)], [-1, 0, 0]);
  }
  twin.look(BLACK, [[0.862, floor, 0], [0.862, floor, 0.413], [PIT, floor, 0.413], [PIT, floor, 0]], UP);
  twin.look(BLACK, [[PIT, floor, 0], [PIT, floor, wide], ...front.map(([x, y, z]) => [clear(x, y, z), floor, z])], UP);

  // The caps of rubber on the tops of the springs
  const cap = [TOWER[0], CAP - 0.0005, TOWER[1]];
  turned(twin, RUBBER, cap, UP, [[0, 0.06], [0.004, 0.0615], [0.0085, 0.059], [0.0095, 0.053, 1], [0.0065, 0.0515, 1], [0.0065, 0.047], [0.0105, 0.044], [0.0115, 0.03], [0.0125, 0.0125], [0.0185, 0.0095], [0.02, 0.004]], 22);
}

// The wall to the cabin. Its upper part is a box below the windscreen that hangs over the bay, with fields pressed into it; under that the wall stands further back.
const BACK = 0.988, BOX = 0.772;
function bulkhead({ out, body, ring }) {
  const edge = ring.slice(0, 4), at = (z) => { const i = Math.max(1, edge.findIndex((p) => p[2] >= Math.abs(z) - 1e-9)), [a, b] = [edge[i - 1], edge[i]], t = (Math.abs(z) - a[2]) / (b[2] - a[2]); return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; };
  // Its shape from above down: the face of the box, a round edge, then the wall with a bead along it
  const line = (z) => { const [x, y] = at(z), back = Math.min(BACK, x - 0.008); return [[x, y], [x + 0.002, BOX + 0.03], [x + 0.001, BOX + 0.007], [x - 0.006, BOX], [back + 0.012, BOX - 0.004], [back + 0.002, BOX - 0.012], [back, BOX - 0.03], [back + 0.006, 0.722], [back + 0.006, 0.712], [back, 0.704], [back, 0.56], [back, 0.3]].map(([p, q]) => [p, q, z]); };
  loft(new Twin(out, body), SHEET, [0, 0.06, 0.13, 0.195, 0.256, 0.3, 0.34, 0.38, 0.43].map(line), { closed: false, out: AHEAD });
  // Beside it the face of the box goes on over the sheets of the wheels
  loft(new Twin(out, body), SHEET, [0.43, 0.48, 0.512, 0.56, 0.61, 0.654].map((z) => { const [x, y] = at(z), low = ledge(x, Math.min(z, 0.62)); return [[x, y, z], [x + 0.002, mix(low, y, 0.6), z], [x + 0.006, low + 0.03, z], [x + 0.017, low + 0.011, z], [x + 0.034, low + 0.002, z], [x + 0.05, low - 0.003, z]]; }), { closed: false, out: AHEAD });
  const pen = out.part(body), twin = new Twin(out, body), wall = 1.016, face = Object.assign((u, v, c = 0) => [at(-u)[0] + 0.0022 + c, 0.826 + v, -u], { out: AHEAD }); // to the left of the car, up, to the front
  const field = (u0, u1, v0, v1, mat = SHEET, high = 0.005, r = 0.012) => pebble(pen, mat, face, panel(u0, u1, v0, v1, r, { n: 3 }), [[0, 0], [0.0015, high * 0.6], [0.004, high]]);
  field(-0.215, -0.075, 0.0, 0.03);
  field(0.035, 0.155, -0.026, 0.03);
  field(0.165, 0.245, -0.014, 0.03);
  // Small plates of metal, their words left out
  for (const [u, v, a, b, high] of [[-0.195, -0.019, 0.034, 0.0085, 0], [-0.1, -0.0185, 0.0325, 0.015, 0], [-0.045, 0.014, 0.024, 0.0135, 0], [0.095, 0.003, 0.043, 0.019, 0.005], [0.205, 0.009, 0.0325, 0.0155, 0.005]]) { flat(pen, BLACK, face, high + 0.0012, rect(u - a, u + a, v - b, v + b)); flat(pen, BRIGHT, face, high + 0.0018, rect(u - a + 0.0015, u + a - 0.0015, v - b + 0.0015, v + b - 0.0015)); }
  // Below the box the two thin pipes and the wall further back
  hose(pen, PALE, 0.0032, [[0.996, 0.745, 0.33], [1.0, 0.752, 0.15], [1.0, 0.754, -0.1], [0.996, 0.748, -0.33]], { n: 5, between: 3 });
  hose(pen, PALE, 0.0045, [[1.002, 0.66, 0.03], [1.004, 0.7, 0.015], [1.004, 0.722, -0.03], [1.004, 0.73, -0.2], [1.008, 0.722, -0.32], [1.03, 0.69, -0.39], [1.05, 0.62, -0.405]], { n: 5, between: 3 });

  // The motor of the wipers on its plate
  pebble(pen, PLATED, (u, v, c) => face(u - 0.385, v + 0.006, c), panel(-0.075, 0.075, -0.024, 0.022, 0.009, { n: 2 }), [[0, 0], [0, 0.003], [0.0015, 0.004]]);
  turned(pen, DARK, [wall + 0.022, 0.815, 0.368], [0.35, 0, -0.94], [[0, 0.03], [0.006, 0.035], [0.022, 0.035], [0.026, 0.028]], 18, true);
  turned(pen, GLOSS, [wall + 0.04, 0.814, 0.342], [0.24, 0.02, -0.97], [[0, 0.03], [0.004, 0.0335], [0.01, 0.0335, 1], [0.012, 0.0355], [0.018, 0.0355, 1], [0.02, 0.0335], [0.078, 0.033], [0.09, 0.028], [0.096, 0.017], [0.106, 0.0155], [0.111, 0.008]], 22);
  for (const u of [-0.064, 0.066]) nut(pen, face(u - 0.385, 0.009, 0.004), AHEAD, 0.0055, 0);

  // The coil in its boot of rubber
  pen.box(SHEET, 0.99, 1.05, 0.7, 0.705, 0.075, 0.105, 'XYyzZ');
  turned(pen, DARK, [1.052, 0.68, 0.09], [0.34, 0.94, 0], [[0, 0.03], [0.005, 0.0315], [0.045, 0.0315, 1]], 18, -1);
  turned(pen, RUBBER, [1.071, 0.733, 0.09], [0.34, 0.94, 0], [[-0.02, 0.0325, 1], [-0.018, 0.0345], [0.008, 0.0345], [0.014, 0.031], [0.032, 0.029], [0.044, 0.022], [0.049, 0.01]], 20);
  // The flat box on the left, on its two feet
  rise(pen, BLACK, plane([wall + 0.02, 0.808, -0.265], LEFT, [0.16, 1, 0]), [0.052, 0.06], [[0, 0, 0, 0.007], [0, 0, 0.022, 0.007], [0.0015, 0.0015, 0.026, 0.006], [0.005, 0.005, 0.0275, 0.004]], { n: 2 });
  for (const s of [-1, 1]) nut(pen, face(0.265 + s * 0.062, 0.022, 0.001), AHEAD, 0.0055, 0.004);

  // Hinges of the bonnet: two small brackets of yellow metal in the corners behind
  for (const [x, y, z] of [[0.9, 0.842, 0.668]]) {
    twin.look(GOLD, [[x - 0.03, y, z - 0.014], [x + 0.034, y, z - 0.014], [x + 0.034, y, z + 0.012], [x - 0.03, y, z + 0.012]], UP);
    pebble(twin, GOLD, plane([x, y + 0.002, z - 0.013], AHEAD, UP), panel(-0.026, 0.02, 0, 0.034, 0.009, { n: 2 }), [[0, 0], [0, 0.003], [0.001, 0.0035]], { back: true });
    for (const d of [-0.018, 0.024]) nut(twin, [x + d, y, z], UP, 0.0055, 0);
  }
}

// The bar across the front with what stands on it, and the gap in front of it down to the grille
function crossbar({ out, body, X, high }) {
  const pen = out.part(body), twin = new Twin(out, body), half = 0.6, top = over((X[0] + X[1]) / 2, high, 0);
  slab(pen, SHEET, [[X[0], high - 0.04, 0], [X[0], high, 0.008], [X[1], high, 0.008], [X[1], high - 0.052, 0], [X[1] - 0.004, high - 0.052, 0], [X[0] + 0.004, high - 0.04, 0]], -half, half, false);
  pebble(pen, SHEET, top, panel(-0.33, 0.33, -0.017, 0.013, 0.01, { n: 3 }), [[0, 0], [0.002, 0.0022], [0.006, 0.003]]);
  for (const z of [0.468]) {
    turned(twin, RUBBER, top(z, -0.002), UP, [[0, 0.0225], [0.009, 0.0215], [0.012, 0.018, 1], [0.0085, 0.0165], [0.0085, 0.0125], [0.0125, 0.0115], [0.0135, 0.007]], 18);
    for (const [u, v] of [[0.365, 0.004], [0.225, 0.008]]) bolt(twin, BRIGHT, top(u, v, 0.001), UP, 0.0085, 0.006);
  }
  for (const u of [-0.24, -0.14, -0.06, 0.08, 0.14]) flat(pen, NIGHT, top, 0.0034, dots(u, 0, 0.0035, 7));

  // The bracket of the rod: a dark strap over the front edge of the bar, held by one yellow screw
  const y = high + 0.0008, strap = [[1.7865, y, 0.004], [1.7885, y, 0.0115], [1.7935, y, 0.0168], [1.8015, y, 0.0197], [1.812, y, 0.0206], [1.831, y, 0.0197], [1.8405, y - 0.001, 0.019], [1.847, y - 0.0065, 0.0182], [1.8515, y - 0.0145, 0.0175], [1.8555, y - 0.0265, 0.0168]];
  loft(pen, cast(0x47443f), strap.map(([x, h, wide], i) => { const [a, b] = [strap[Math.max(0, i - 1)], strap[Math.min(strap.length - 1, i + 1)]], w = unit([b[0] - a[0], b[1] - a[1], 0]), up = [-w[1], w[0], 0]; return [[-1, -0.002], [-1, 0.0018], [-0.9, 0.003], [-0.5, 0.003], [-0.38, 0.0044], [0.38, 0.0044], [0.5, 0.003], [0.9, 0.003], [1, 0.0018], [1, -0.002]].map(([u, far]) => add([x, h, ROD + u * wide], up, i ? far : Math.min(far, 0.0012))); }), { closed: false, out: UP });
  turned(pen, GOLD, [1.808, y + 0.0042, ROD], UP, [[0, 0.0098], [0.0012, 0.0096], [0.0014, 0.0062], [0.0034, 0.0058], [0.0042, 0.004]], 14);
  for (const a of [0.5, 2.07]) pen.look(NIGHT, [[-0.0034, -0.0006], [0.0034, -0.0006], [0.0034, 0.0006], [-0.0034, 0.0006]].map(([p, q]) => [1.808 + Math.cos(a) * p - Math.sin(a) * q, y + 0.0086, ROD + Math.sin(a) * p + Math.cos(a) * q]), UP);

  // In front of the middle the plate with the lock, on a strut
  const lock = over(1.879, high - 0.014, 0.055);
  rise(pen, SHEET, lock, [0.082, 0.038], [[0, 0, -0.018, 0.009], [0, 0, 0, 0.009], [0.002, 0.002, 0.003, 0.008], [0.005, 0.005, 0.0038, 0.006]], { n: 2 });
  turned(pen, BRIGHT, lock(-0.014, 0.0, 0.0036), UP, [[0, 0.023], [0.004, 0.0225], [0.006, 0.02], [0.0045, 0.0145], [-0.003, 0.0135]], 20, 0);
  flat(pen, NIGHT, lock, 0.0042, dots(-0.014, 0, 0.0145, 16));
  flat(pen, NIGHT, lock, 0.0042, [[0.02, -0.013], [0.044, -0.013], [0.044, 0.014], [0.032, 0.018], [0.02, 0.012]]);
  for (const [u, v] of [[0.062, -0.021], [-0.055, 0.018], [-0.06, -0.02], [0.004, -0.027]]) nut(pen, lock(u, v, 0.0036), UP, 0.0048, 0);
  pen.box(SHEET, 1.862, 1.884, 0.36, high - 0.03, 0.035, 0.06, 'xXzZ');
  // Two thinner struts, on each a stop of rubber
  twin.box(SHEET, 1.858, 1.888, 0.36, high - 0.032, 0.372, 0.404, 'xXYzZ');
  turned(twin, RUBBER, [1.873, high - 0.032, 0.388], UP, [[0, 0.016], [0.004, 0.017], [0.012, 0.0155], [0.017, 0.011], [0.022, 0.0105], [0.025, 0.006]], 14);
  // The housings of the lamps from behind
  rise(twin, BLACK, over(1.874, high - 0.05, 0.502), [0.09, 0.028], [[0, 0, -0.2, 0.01], [0, 0, 0, 0.01], [0.002, 0.002, 0.004, 0.009], [0.006, 0.006, 0.005, 0.006]], { n: 2 });
  for (const z of [0.44, 0.505, 0.57]) twin.box(WHITE, 1.892, 1.904, high - 0.047, high - 0.0425, z - 0.006, z + 0.006, 'xXYzZ');
}

// The rod that holds the bonnet. It stands upright in its bracket, and further up it is bent back to the bonnet. Down it lies along the bar, with its bend to the back and a little up.
const ROD = -0.4, KNEE = [1.827, 1.29]; // how far to the left it stands, and where its bend is then
function bentRod(pen, foot, length, turn) {
  const [a, b] = [KNEE[0] - foot[0], KNEE[1] - foot[1]], [c, s] = [Math.cos(turn), Math.sin(turn)], knee = [a * c + b * s, b * c - a * s, 0], tip = [length, 0, 0], [from, to] = [mix3([0, 0, 0], knee, 0.78), mix3(knee, tip, 0.22)];
  const round = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return mix3(mix3(from, knee, t), mix3(knee, to, t), t); });
  bar(pen, cast(0x8d6f36), [[0, 0, 0], ...round, tip].map((p) => add(foot, p)), 0.0043, { ends: true });
  return { lie: Math.PI / 2, roll: -2 };
}

// ---------- cables and thin pipes that stay with the body ----------

function looms({ out, body, high }) {
  const pen = out.part(body), ribbed = (mat, r, line, between = 5) => hose(pen, mat, (i) => (i % 2 ? r * 0.88 : r * 1.06), line, { n: 7, between });
  // On the left a thick one runs from the bulkhead along the wing to the front corner, beside it two pipes of aluminium
  ribbed(HOSE, 0.0085, [[0.95, 0.745, -0.31], [0.985, 0.765, -0.37], [1.0, 0.79, -0.45], [1.005, 0.795, -0.53], [1.05, 0.785, -0.6], [1.2, 0.765, -0.634], [1.4, 0.752, -0.632], [1.6, 0.728, -0.622], [1.7, 0.7, -0.6], [1.75, 0.65, -0.57], [1.755, 0.55, -0.55]], 9);
  hose(pen, BRIGHT, 0.0042, [[0.99, 0.69, -0.36], [1.02, 0.705, -0.4], [1.03, 0.745, -0.45], [1.036, 0.768, -0.52], [1.07, 0.77, -0.592], [1.14, 0.766, -0.618], [1.3, 0.748, -0.617], [1.45, 0.732, -0.612], [1.6, 0.712, -0.603], [1.68, 0.69, -0.585], [1.71, 0.63, -0.57], [1.715, 0.5, -0.565]], { n: 6, between: 3 });
  for (const [x, y, z, l] of [[1.02, 0.79, -0.545, 0.05], [1.29, 0.763, -0.633, 0.035]]) block(pen, BLACK, [x - (l > 0.04 ? 0.012 : l), x + (l > 0.04 ? 0.012 : l)], [y - 0.008, y + 0.012], [z - (l > 0.04 ? l : 0.012), z + (l > 0.04 ? l : 0.012)], 0.006, { top: 0.005 });
  // The thick one for the cooling, in its black sleeve with an end of metal
  hose(pen, HOSE, 0.0135, [[0.98, 0.688, -0.2], [1.03, 0.712, -0.225], [1.09, 0.735, -0.27], [1.13, 0.75, -0.315], [1.22, 0.745, -0.39], [1.34, 0.725, -0.46], [1.46, 0.705, -0.525], [1.525, 0.695, -0.55]], { n: 10, between: 4 });
  hose(pen, BRIGHT, (i) => (i > 0 && i < 6 && i % 2 ? 0.0125 : 0.0105), [[1.52, 0.6955, -0.548], [1.545, 0.693, -0.558], [1.58, 0.69, -0.57]], { n: 9, between: 4 });
  hose(pen, BRIGHT, 0.0075, [[1.575, 0.69, -0.569], [1.62, 0.68, -0.58], [1.655, 0.65, -0.583], [1.67, 0.58, -0.575]], { n: 7, between: 3 });
  // Behind the engine
  ribbed(HOSE, 0.0065, [[1.0, 0.73, 0.34], [1.012, 0.748, 0.2], [1.012, 0.744, 0.06], [1.008, 0.74, -0.1], [1.0, 0.735, -0.24]], 7);
  hose(pen, RUBBER, 0.0045, [[1.0, 0.752, 0.24], [1.012, 0.762, 0.14], [1.012, 0.758, 0.0], [1.0, 0.75, -0.16]], { n: 5, between: 3 });
  // For the gauge of the speed: out of the bulkhead with a red ring, then down to the gearbox
  hose(pen, BRIGHT, 0.0062, [[1.036, 0.79, 0.192], [1.06, 0.788, 0.192], [1.09, 0.782, 0.192]], { n: 8, between: 2 });
  turned(pen, RED, [1.09, 0.782, 0.192], [1, -0.18, 0.02], [[0, 0.0072], [0.012, 0.0072, 1]], 9, true);
  hose(pen, RUBBER, 0.0048, [[1.1, 0.78, 0.192], [1.17, 0.768, 0.2], [1.26, 0.745, 0.224], [1.36, 0.7, 0.252], [1.43, 0.62, 0.262], [1.45, 0.53, 0.255]], { n: 6, between: 4 });
  // Along the right wing to the lamps
  hose(pen, RUBBER, 0.006, [[1.0, 0.8, 0.47], [1.03, 0.785, 0.45], [1.07, 0.755, 0.425], [1.13, 0.725, 0.405], [1.2, 0.69, 0.398], [1.3, 0.64, 0.4], [1.38, 0.56, 0.402]], { n: 6, between: 3 });
  // Over the bar on the left lies a pipe in rubber, as long as half the car is wide
  hose(pen, RUBBER, 0.0075, [[1.758, high - 0.018, -0.03], [1.757, high - 0.012, -0.15], [1.757, high - 0.012, -0.33], [1.752, high - 0.02, -0.45]], { n: 7, between: 2 });
  for (const [z, l] of [[-0.015, 0.02], [-0.452, 0.03]]) hose(pen, BRIGHT, 0.0052, [[1.758, high - 0.018, z], [1.757, high - 0.02, z + (z < -0.2 ? -l : l)]], { n: 7, between: 1, caps: true });
}

// ---------- the engine ----------

const E = { x0: 1.4, x1: 1.55, z0: -0.285, z1: 0.087, mid: 1.475 }, CAM = [1.473, 0.664]; // from its back to its front, from its left end to its right one
const PLUGS = [0.0255, -0.0565, -0.1385, -0.2205], BORE = 0.0365;

function engineBlock(pen) {
  block(pen, IRON, [E.x0 + 0.006, E.x1 - 0.01], [0.352, 0.553], [E.z0, E.z1 - 0.002], 0.016, { top: null, base: true });
  // Its upper edge, and the four holes in which the pistons go up and down
  const on = over(E.mid - 0.001, 0.555, 0), [u0, u1, v] = [E.z0 - 0.001, E.z1, 0.074];
  loft(pen, IRON, [[0.003, -0.023], [0, -0.02], [0, -0.0015], [0.0015, 0]].map(([d, high]) => panel(u0 + d, u1 - d, d - v, v - d, 0.0015, { n: 1 }).map(([a, b]) => on(a, b, high))));
  for (const z of PLUGS) {
    const u = z - 0.001, side = [u === PLUGS[0] - 0.001 ? u1 - 0.0015 : u + 0.041, z === PLUGS[3] ? u0 + 0.0015 : u - 0.041], edge = [];
    // From a square to a circle: the places on the square lie in the same directions as those on the circle
    const turns = [...Array.from({ length: 28 }, (_, i) => (i / 28) * TURN), ...[0, 1].flatMap((i) => [v - 0.0015, 0.0015 - v].map((q) => (Math.atan2(q, side[i] - u) + TURN) % TURN))].sort((a, b) => a - b).filter((a, i, all) => !i || a - all[i - 1] > 1e-3);
    for (const a of turns) { const [c, s] = [Math.cos(a), Math.sin(a)], far = Math.min(Math.abs(c) < 1e-6 ? 9 : ((c > 0 ? side[0] : side[1]) - u) / c, Math.abs(s) < 1e-6 ? 9 : (v - 0.0015) / Math.abs(s)); edge.push([u + c * far, s * far]); }
    const ring = (r, high) => turns.map((a) => on(u + Math.cos(a) * r, Math.sin(a) * r, high));
    loft(pen, IRON, [edge.map(([a, b]) => on(a, b)), ring(BORE + 0.0022, 0)], { out: UP });
    loft(pen, BRIGHT, [ring(BORE + 0.0022, 0), ring(BORE, 0.0002)], { out: UP });
    loft(pen, BRIGHT, [ring(BORE, 0.0002), ring(BORE, -0.03)], { inside: true });
    loft(pen, DARK, [ring(BORE, -0.03), ring(BORE, -0.1), ring(0, -0.1)], { inside: true });
  }
  for (const z of [0.0665, -0.0155, -0.0975, -0.1795, -0.2615]) for (const w of [-0.055, 0.055]) flat(pen, NIGHT, on, 0.0006, dots(z, w, 0.0052, 8)); // where its screws were
  const front = plane([E.x1 - 0.0102, 0.46, 0], LEFT, UP), back = plane([E.x0 + 0.0062, 0.46, 0], RIGHT, UP);
  for (const [on, s] of [[front, -1], [back, 1]]) {
    for (const z of [0.045, -0.055, -0.155]) turned(pen, DARK, on(z * s, 0.022), on.out, [[0, 0.0215], [0.004, 0.0205], [0.005, 0.018, 1], [0.001, 0.0165]], 16);
    for (const y of [-0.028, -0.06]) pebble(pen, IRON, on, panel(-0.27 * (s < 0 ? -1 : 1) + (s < 0 ? -0.18 : 0), 0.08 + (s < 0 ? 0.18 : 0), y - 0.004, y + 0.004, 0.003, { n: 1 }), [[0, 0], [0.001, 0.005], [0.002, 0.006]]);
  }
  // The filter for the oil at its front, the pan below
  turned(pen, WHITE, [E.x1 - 0.01, 0.4, -0.205], [1, -0.12, 0], [[0, 0.026], [0.006, 0.036], [0.05, 0.037], [0.058, 0.034], [0.062, 0.022]], 18);
  block(pen, GLOSS, [E.x0 + 0.002, E.x1 - 0.006], [0.344, 0.353], [E.z0, E.z1], 0.016, { top: 0.001, base: true });
  block(pen, GLOSS, [E.x0 + 0.012, E.x1 - 0.016], [0.304, 0.345], [E.z0 + 0.015, E.z1 - 0.015], 0.03, { top: 0, base: true, slim: 0.014 });
  hose(pen, GOLD, 0.0028, [[E.x1 + 0.004, 0.5, -0.243], [E.x1 + 0.01, 0.6, -0.243], [E.x1 + 0.018, 0.668, -0.243], [E.x1 + 0.018, 0.69, -0.243], [E.x1 + 0.01, 0.694, -0.243], [E.x1 + 0.006, 0.68, -0.243]], { n: 5, between: 2 }); // the stick for its level
}

function cylinderHead(pen) {
  block(pen, ALU, [E.x0 + 0.004, E.x1 - 0.004], [0.5565, 0.664], [E.z0 + 0.002, E.z1 - 0.002], 0.012, { top: 0.003, base: true });
  for (const z of PLUGS) {
    // At the back the four openings for the mixture, at the front those for the smoke
    const back = plane([E.x0 + 0.004, 0.612, z], RIGHT, UP), front = plane([E.x1 - 0.004, 0.598, z], LEFT, UP);
    pebble(pen, ALU, back, panel(-0.03, 0.03, -0.022, 0.022, 0.012, { n: 2 }), [[0, 0], [0, 0.005], [0.001, 0.006]]);
    flat(pen, NIGHT, back, 0.0064, dots(0, 0, 0.014, 12));
    pebble(pen, ALU, front, panel(-0.028, 0.028, -0.02, 0.02, 0.011, { n: 2 }), [[0, 0], [0, 0.005], [0.001, 0.006]]);
    flat(pen, NIGHT, front, 0.0064, dots(0, 0, 0.0125, 12));
  }
  // On top the bed of the camshaft, and the springs of the valves: two behind for the mixture, one in front for the smoke
  const top = over(CAM[0], 0.664, 0);
  for (const [from, to] of [[0.079, -0.017], [-0.017, -0.099], [-0.099, -0.181], [-0.181, -0.281]]) flat(pen, NIGHT, top, 0.0005, rect(to + 0.007, from - 0.007, -0.0235, 0.0235));
  for (const z of [0.074, -0.017, -0.099, -0.181, -0.275]) pebble(pen, ALU, top, panel(z - 0.007, z + 0.007, -0.034, 0.034, 0.003, { n: 1 }), [[0, 0], [0, 0.008], [0.0015, 0.0095]]);
  for (const z of PLUGS) for (const [u, w] of [[z - 0.0165, -0.05], [z + 0.0165, -0.05], [z, 0.05]]) turned(pen, BRIGHT, top(u, w, 0), UP, [[0, 0.0118], [0.009, 0.0118, 1], [0.0105, 0.0085], [0.0145, 0.0068], [0.0165, 0.0035]], 9);
  // The hanger to lift it out
  pebble(pen, GOLD, plane([E.x0 + 0.03, 0.655, E.z1], AHEAD, UP), panel(-0.014, 0.014, -0.02, 0.03, 0.01, { n: 2 }), [[0, 0], [0, 0.003]], { back: true });
}

// ---------- what one sees only when the engine is open ----------

// The photo does not show these three. Known is: four cylinders in a row, one camshaft on top, twelve valves. How they look is how such parts look in most engines.

// The pistons with their rods: the outer two are up, the inner two down
function pistons(pen) {
  PLUGS.forEach((z, i) => {
    const y = i % 3 ? 0.452 : 0.5, at = [E.mid - 0.001, y, z], r = BORE - 0.0006, pin = y + 0.018, low = pin - 0.112;
    turned(pen, ALU, at, UP, [[0.004, r - 0.004], [0, r - 0.0015, 1], [0, r], [0.031, r], [0.051, r], [0.0525, r - 0.0015, 1], [0.0525, r - 0.009, 1], [0.0505, r - 0.0125], [0.05, 0]], 22, 0);
    for (const far of [0.0325, 0.0385, 0.0445]) turned(pen, DARK, at, UP, [[far, r + 0.0002], [far + 0.0024, r + 0.0002]], 22, 0);
    for (const s of [-1, 1]) turned(pen, DARK, [at[0] + s * (r - 0.0035), pin, z], [s, 0, 0], [[0, 0.0098], [0.004, 0.0098, 1], [0.0042, 0.006]], 12);
    // The rod: narrow above, wide below, where it holds the crankshaft in a ring of two halves
    for (const s of [-1, 1]) pebble(pen, ALU, plane([at[0], pin, z], [0, 0, -s], UP), [[0.008, 0.006], [-0.008, 0.006], [-0.0095, -0.03], [-0.013, low - pin + 0.032], [0.013, low - pin + 0.032], [0.0095, -0.03]], [[0, 0], [0, 0.005], [0.0015, 0.0065], [0.004, 0.0065], [0.0055, 0.004]]);
    turned(pen, ALU, [at[0] - 0.0095, low, z], AHEAD, [[0, 0.0215, 1], [0, 0.03, 1], [0.019, 0.03, 1], [0.019, 0.0215, 1], [0, 0.0215]], 22, 0);
    for (const s of [-1, 1]) { turned(pen, ALU, [at[0], low - 0.012, z + s * 0.029], UP, [[0, 0.0078], [0.026, 0.0078, 1]], 8); bolt(pen, GOLD, [at[0], low - 0.012, z + s * 0.029], [0, -1, 0], 0.006, 0.005); }
  });
}

// The camshaft: its lobes push the short arms on both sides, and these open the valves
function camshaft(pen) {
  const on = plane([CAM[0], CAM[1], 0], AHEAD, UP), egg = (z, turn, high, wide) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TURN, r = 0.0145 + high * Math.max(0, Math.cos(a - turn)) ** 2.4; return on(Math.cos(a) * r, Math.sin(a) * r, 0).map((v, k) => (k === 2 ? z + wide : v)); });
  turned(pen, BRIGHT, [CAM[0], CAM[1], E.z1 - 0.006], LEFT, [[0, 0.011], [E.z1 - E.z0 - 0.004, 0.011]], 14, true);
  for (const z of [0.074, -0.017, -0.099, -0.181, -0.275]) turned(pen, BRIGHT, [CAM[0], CAM[1], z + 0.0065], LEFT, [[0, 0.018, 1], [0.013, 0.018]], 18, true);
  PLUGS.forEach((z, i) => {
    for (const [d, turn] of [[-0.0165, 2.6], [0.0165, 2.6], [0, 0.5]]) {
      const way = turn + [0, 1.57, 4.71, 3.14][i], rings = [-0.0048, 0.0048].map((w) => egg(z + d, way, 0.0075, w)), mid = [-0.0048, 0.0048].map((w) => rings[0].map(() => [CAM[0], CAM[1], z + d + w]));
      loft(pen, BRIGHT, rings);
      for (const [k, side] of [[0, LEFT], [1, RIGHT]]) loft(pen, BRIGHT, [mid[k], rings[k]], { out: side });
    }
  });
  // The two rods that carry the arms, and the arms
  for (const s of [-1, 1]) {
    turned(pen, PLATED, [CAM[0] + s * 0.0315, CAM[1] + 0.0225, E.z1 - 0.01], LEFT, [[0, 0.0066], [E.z1 - E.z0 - 0.018, 0.0066]], 12, true);
    for (const z of [0.074, -0.017, -0.099, -0.181, -0.275]) { block(pen, ALU, [CAM[0] + s * 0.0315 - 0.0115, CAM[0] + s * 0.0315 + 0.0115], [CAM[1] + 0.004, CAM[1] + 0.031], [z - 0.0068, z + 0.0068], 0.004, { top: 0.003, base: true }); bolt(pen, GOLD, [CAM[0] + s * 0.0315, CAM[1] + 0.031, z], UP, 0.0052, 0.005); }
    for (const z of PLUGS) for (const d of s < 0 ? [-0.0165, 0.0165] : [0]) {
      const arm = plane([CAM[0] + s * 0.0315, CAM[1] + 0.0225, z + d], [0, 0, s], [s, 0, 0]);
      pebble(pen, ALU, arm, [[-0.0045, -0.029], [0.0045, -0.029], [0.0072, -0.008], [0.0072, 0.008], [0.004, 0.024], [-0.004, 0.024], [-0.0072, 0.008], [-0.0072, -0.008]], [[0, -0.005], [0, 0.0065], [0.002, 0.0092]], { back: true });
      turned(pen, GOLD, arm(0, 0.019, 0.0075), UP, [[0, 0.0042], [0.0055, 0.0042, 1]], 6);
    }
  }
}

// What joins the engine to the gearbox: a heavy wheel with teeth for the starter, on it the clutch under its cover of sheet
function clutch(pen) {
  const c = [E.mid, 0.44, E.z1 + 0.004], n = 66, teeth = (far, r) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n / 2) * TURN, d = r - (i % 2 ? 0.0032 : 0); return add(c, [Math.cos(a) * d, Math.sin(a) * d, far]); });
  turned(pen, IRON, c, RIGHT, [[0, 0.03], [0, 0.1165, 1]], 44, -1);
  loft(pen, STEEL, [teeth(0, 0.1165), teeth(0, 0.121), teeth(0.0095, 0.121), teeth(0.0095, 0.1165)]);
  turned(pen, STEEL, c, RIGHT, [[0.0095, 0.1185, 1], [0.0095, 0.1165], [0.013, 0.1145, 1], [0.013, 0.1]], 44, 0);
  turned(pen, DARK, c, RIGHT, [[0.013, 0.1025, 1], [0.0165, 0.1025, 1], [0.0165, 0.0965], [0.03, 0.0925], [0.0345, 0.0865], [0.035, 0.0735], [0.0345, 0.071, 1]], 36, 0);
  turned(pen, BRIGHT, c, RIGHT, [[0.0315, 0.0725, 1], [0.0335, 0.068], [0.0385, 0.036], [0.0395, 0.0275], [0.038, 0.024, 1], [0.03, 0.0225]], 36);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TURN, at = (r, d, far) => add(c, [Math.cos(a + d / r) * r, Math.sin(a + d / r) * r, far]); pen.look(NIGHT, [at(0.063, 0.0024, 0.0351), at(0.063, -0.0024, 0.0351), at(0.026, -0.0007, 0.0402), at(0.026, 0.0007, 0.0402)], RIGHT); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TURN + 0.26; bolt(pen, GOLD, add(c, [Math.cos(a) * 0.0985, Math.sin(a) * 0.0985, 0.0165]), RIGHT, 0.0058, 0.005); }
}

// The cover of the valves: black paint with a deep shine, on it bundles of ribs, the cap for the oil, and bolts of yellow metal around it
function valveCover(pen) {
  const mid = (E.z0 + E.z1) / 2, half = (E.z1 - E.z0) / 2, on = over(E.mid, 0.664, mid);
  rise(pen, GLOSS, on, [half, 0.0805], [[0, 0, 0, 0.014], [0, 0, 0.0065, 0.014], [0.0015, 0.0015, 0.0085, 0.013], [0.005, 0.0055, 0.0088, 0.012], [0.0075, 0.0085, 0.014, 0.014], [0.009, 0.0125, 0.046, 0.016], [0.011, 0.016, 0.061, 0.017], [0.0155, 0.022, 0.0695, 0.018], [0.022, 0.03, 0.0725, 0.016], [0.03, 0.038, 0.073, 0.014]], { n: 4 });
  // Bundles of three ribs each along the engine
  for (const [a, b] of [[0.1385, 0.169], [-0.058, 0.0455], [-0.169, -0.086]]) for (const v of [-0.0395, -0.0165, 0.0065]) {
    pebble(pen, GLOSS, on, panel(a, b, v - 0.0082, v + 0.0082, 0.0055, { n: 2 }), [[0, 0.0675], [0.0006, 0.0745], [0.0022, 0.0768], [0.0045, 0.0775]]);
  }
  for (const [u, v] of [[0.17, -0.0725], [0.17, 0.0725], [0.008, 0.0735], [-0.168, 0.0735], [-0.16, -0.0725], [0.03, -0.0735]]) {
    turned(pen, GLOSS, on(u, v, 0.006), UP, [[0, 0.0115], [0.0065, 0.0105], [0.008, 0.0095, 1]], 14);
    turned(pen, GOLD, on(u, v, 0.014), UP, [[0, 0.0082], [0.0015, 0.0082, 1], [0.0015, 0.0062]], 12, 0);
    turned(pen, GOLD, on(u, v, 0.0155), UP, [[0, 0.0062], [0.005, 0.0062, 1]], 6);
  }
  // The cap for the oil: its edge is made for fingers
  const [u, v] = [0.094, -0.008], wave = (r, deep, high) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * TURN, d = r - deep * (0.5 + 0.5 * Math.cos(t * 10)) ** 2; return on(u + Math.cos(t) * d, v + Math.sin(t) * d, high); });
  turned(pen, GLOSS, on(u, v, 0.069), UP, [[0, 0.0425], [0.0045, 0.0415], [0.007, 0.0385], [0.0075, 0.034]], 28, 0);
  loft(pen, BLACK, [wave(0.0365, 0, 0.076), wave(0.0368, 0.0026, 0.079), wave(0.0366, 0.0028, 0.085), wave(0.0352, 0.0022, 0.0885), wave(0.031, 0.0006, 0.0898), wave(0.027, 0, 0.0893), wave(0.012, 0, 0.0893), wave(0, 0, 0.0893)]);
  turned(pen, GOLD, on(u, v, 0.0892), UP, [[0, 0.0036], [0.001, 0.0032], [0.0014, 0.002]], 10);
  // The stub for its breath, behind
  turned(pen, GLOSS, on(0.05, -0.066, 0.045), [-0.6, 0.8, 0], [[0, 0.009], [0.03, 0.009, 1]], 12);
}

// The toothed belt that turns the camshaft. One sees it only when its cover is off.
function toothedBelt(pen) {
  const z = E.z0 - 0.004, cam = [...CAM, 0.049], crank = [E.mid - 0.014, 0.4, 0.027], roller = [E.x0 + 0.042, 0.52, 0.021];
  for (const [x, y, r] of [cam, crank]) {
    const teeth = r > 0.04 ? 36 : 20, ring = (far, deep) => Array.from({ length: teeth * 2 }, (_, i) => { const t = (i / teeth / 2) * TURN, d = r - (i % 2 ? 0 : deep); return [x + Math.cos(t) * d, y + Math.sin(t) * d, z - far]; });
    loft(pen, BRIGHT, [ring(0.002, 0.0022), ring(0.024, 0.0022)]);
    turned(pen, r > 0.04 ? DARK : BRIGHT, [x, y, z - 0.024], LEFT, [[0, r - 0.001, 1], [0.001, r - 0.003], [0.001, r * 0.78], [-0.006, r * 0.72], [-0.006, r * 0.34], [0.002, r * 0.3], [0.003, 0]], teeth);
    nut(pen, [x, y, z - 0.026], LEFT, 0.0075, 0);
  }
  turned(pen, BRIGHT, [roller[0], roller[1], z], LEFT, [[0, roller[2]], [0.024, roller[2], 1], [0.024, 0.012], [0.028, 0.0105, 1]], 18);
  // The belt around all three
  const all = [cam, crank, roller].flatMap(([x, y, r], k) => dots(x, y, r + (k === 2 ? -0.003 : 0.0015), 40)), hull = [], side = [...all].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  for (const list of [side, [...side].reverse()]) { const from = hull.length; for (const p of list) { while (hull.length > from + 1) { const [a, b] = hull.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; hull.pop(); } hull.push(p); } hull.pop(); }
  const loop = (far, d) => { const c = hull.reduce((s, p) => [s[0] + p[0] / hull.length, s[1] + p[1] / hull.length], [0, 0]); return hull.map(([x, y]) => { const l = Math.hypot(x - c[0], y - c[1]); return [x + ((x - c[0]) / l) * d, y + ((y - c[1]) / l) * d, z - far]; }); };
  loft(pen, RUBBER, [loop(0.004, 0), loop(0.004, 0.003), loop(0.022, 0.003), loop(0.022, 0)]);
}
// Its cover: round above, where the wheel of the camshaft is
function beltCover(pen) {
  turned(pen, BLACK, [E.mid - 0.002, 0.664, E.z0 - 0.0015], LEFT, [[0, 0.0725, 1], [0.03, 0.0725], [0.042, 0.071], [0.049, 0.066], [0.0515, 0.057], [0.0518, 0.03]], 30);
  const on = plane([E.mid - 0.008, 0.49, E.z0 - 0.0015], [-1, 0, 0], UP);
  pebble(pen, BLACK, on, [[-0.05, -0.15], [0.045, -0.15], [0.062, -0.13], [0.066, -0.05], [0.07, 0.05], [0.066, 0.16], [-0.076, 0.16], [-0.074, 0.05], [-0.062, -0.05], [-0.06, -0.13]], [[0, 0], [0, 0.034], [0.0025, 0.0405], [0.008, 0.0435]]);
  for (const [u, v] of [[-0.058, 0.09], [0.055, 0.09], [-0.045, -0.1], [0.045, -0.1]]) { turned(pen, BLACK, on(u, v, 0.034), LEFT, [[0, 0.013], [0.012, 0.011, 1]], 12); bolt(pen, GOLD, on(u, v, 0.046), LEFT, 0.006, 0.005); }
}

// What holds the engine on the left: a strong bent arm with two nuts at each end
function mounting(pen) {
  const on = over(0, 0.652, 0), arm = [[1.386, -0.316], [1.386, -0.35], [1.39, -0.39], [1.42, -0.421], [1.48, -0.428], [1.54, -0.422], [1.578, -0.398], [1.592, -0.355], [1.592, -0.292]];
  pipe(pen, GLOSS, arm.map(([x, z], i) => [x, 0.67, z, i === 4 ? 0.0225 : 0.0275, 0.0185, 9]), AHEAD, { n: 20, between: 3, ends: 3 });
  for (const [z, x] of [[-0.356, 1.374], [-0.366, 1.4], [-0.31, 1.592], [-0.352, 1.592]]) nut(pen, on(z, x, 0.0365), UP, 0.0092, 0.009);
  // The block of rubber on the frame that it stands on
  turned(pen, RUBBER, [1.47, 0.62, -0.425], UP, [[-0.03, 0.03], [-0.02, 0.036], [0.02, 0.036], [0.034, 0.028]], 18, 0);
}

// Where the smoke goes: four pipes into one, over them a shield as it came out of the mould, not painted
function exhaust(pen) {
  for (const z of PLUGS) {
    pebble(pen, ROUGH, plane([E.x1 + 0.0025, 0.598, z], LEFT, UP), panel(-0.029, 0.029, -0.021, 0.021, 0.011, { n: 2 }), [[0, 0], [0, 0.007], [0.001, 0.008]], { back: true });
    hose(pen, ROUGH, 0.0175, [[E.x1 + 0.006, 0.598, z], [E.x1 + 0.036, 0.592, z], [E.x1 + 0.062, 0.555, mix(z, -0.0975, 0.35)], [E.x1 + 0.062, 0.5, mix(z, -0.0975, 0.75)]], { n: 10, between: 3 });
  }
  hose(pen, ROUGH, (i) => 0.034 - 0.0012 * i, [[E.x1 + 0.062, 0.525, -0.0975], [E.x1 + 0.06, 0.46, -0.0975], [E.x1 + 0.05, 0.4, -0.0975], [E.x1 + 0.04, 0.312, -0.0975]], { n: 14, between: 3 });
  turned(pen, ROUGH, [E.x1 + 0.046, 0.366, -0.0975], [0.15, 1, 0], [[0, 0.03], [0, 0.046], [0.01, 0.046, 1], [0.01, 0.03]], 16, 0);
  // The shield. a: along the engine, b: from its upper edge behind down to its lower one in front. Two shoulders with a valley between them
  const M = 14, line = spline([[E.x1 + 0.013, 0.634], [E.x1 + 0.03, 0.645], [E.x1 + 0.062, 0.633], [E.x1 + 0.088, 0.598], [E.x1 + 0.1, 0.545], [E.x1 + 0.099, 0.49], [E.x1 + 0.092, 0.452]], 2), rows = [];
  for (let i = 0; i <= M; i++) {
    const a = i / M, z = mix(0.016, -0.2, a), hump = Math.exp(-(((a - 0.2) / 0.13) ** 2)) + Math.exp(-(((a - 0.8) / 0.13) ** 2)), end = Math.min(1, Math.min(a, 1 - a) / 0.07);
    rows.push(line.map(([x, y], k) => {
      const b = k / (line.length - 1), up = (0.016 * hump - 0.02 * (1 - hump) * (1 - soft(0.4, 0.85, b))) * (1 - 0.45 * b), rim = (1 - end) * 0.02;
      return [x + up * b * 0.9 - rim * soft(0.2, 0.7, b), y + up * (1 - b * 0.6) - rim * (1 - soft(0.4, 0.9, b)), z + (0.5 - a) * 0.02 * soft(0.5, 1, b)];
    }));
  }
  loft(pen, ROUGH, rows, { closed: false, out: [0.6, 0.8, 0] });
  for (const [z, x, y] of [[-0.028, 0.107, 0.52], [-0.052, 0.103, 0.462], [-0.142, 0.107, 0.52]]) { turned(pen, ROUGH, [E.x1 + x - 0.03, y + 0.006, z], [1, 0.22, 0], [[0, 0.0135], [0.024, 0.0115], [0.03, 0.0085, 1]], 12); bolt(pen, BRIGHT, [E.x1 + x, y + 0.0125, z], [1, 0.22, 0], 0.006, 0.006); }
}

// Where the mixture comes from: four arms of light metal into one block, on it the carburettor
function intake(pen) {
  const root = [1.292, 0.598, -0.1];
  for (const z of PLUGS) {
    pebble(pen, ALU, plane([E.x0 - 0.0025, 0.612, z], RIGHT, UP), panel(-0.031, 0.031, -0.023, 0.023, 0.012, { n: 2 }), [[0, 0], [0, 0.007], [0.001, 0.008]], { back: true });
    pipe(pen, ALU, [[E.x0 - 0.004, 0.612, z, 0.022, 0.0175, 2.4], [E.x0 - 0.04, 0.622, mix(z, root[2], 0.08), 0.023, 0.018, 2.4], [E.x0 - 0.075, 0.616, mix(z, root[2], 0.4), 0.026, 0.02, 2.4], [E.x0 - 0.115, 0.602, mix(z, root[2], 0.72), 0.03, 0.022, 2.4]], RIGHT, { n: 12, between: 3 });
  }
  rise(pen, ALU, over(1.262, 0.578, -0.1), [0.085, 0.056], [[0.01, 0.01, 0, 0.02], [0, 0, 0.014, 0.026], [0, 0, 0.036, 0.026], [0.006, 0.006, 0.047, 0.024], [0.02, 0.016, 0.05, 0.018]], { n: 4 });
  // The housing for the water at its right end, with the plug on it
  pipe(pen, ALU, [[1.29, 0.61, -0.03, 0.02, 0.022, 2.6], [1.29, 0.62, 0.02, 0.022, 0.026, 2.6], [1.284, 0.634, 0.064, 0.026, 0.03, 2.4], [1.286, 0.642, 0.094, 0.024, 0.026, 2.2]], AHEAD, { n: 14, between: 3, ends: 2 });
  turned(pen, ALU, [1.278, 0.64, 0.052], [0.04, 1, 0], [[0, 0.03], [0.02, 0.029], [0.032, 0.026], [0.037, 0.02], [0.038, 0.012, 1], [0.034, 0.011]], 20);
  turned(pen, ALU, [1.288, 0.655, 0.074], [0.62, 0.3, 0.72], [[0, 0.02], [0.03, 0.019], [0.034, 0.0205], [0.04, 0.019, 1]], 16);
  // The carburettor
  block(pen, ALU, [1.2, 1.3], [0.628, 0.65], [-0.152, -0.05], 0.012, { top: 0.002 });
  block(pen, BRIGHT, [1.208, 1.292], [0.65, 0.712], [-0.146, -0.056], 0.014, { top: 0.004 });
  turned(pen, BRIGHT, [1.25, 0.71, -0.1], UP, [[0, 0.043], [0.02, 0.041]], 20, 0);
  turned(pen, GOLD, [1.294, 0.672, -0.122], AHEAD, [[0, 0.0125], [0.012, 0.0125], [0.016, 0.009, 1]], 12);
  turned(pen, DARK, [1.25, 0.678, -0.055], RIGHT, [[0, 0.02], [0.018, 0.021], [0.026, 0.015]], 16);
  for (const [y, z] of [[0.664, -0.075], [0.694, -0.135], [0.694, -0.075]]) bolt(pen, GOLD, [1.292, y, z], AHEAD, 0.0045, 0.005);
  // The round pump for the petrol beside it, of bright metal
  const pump = [1.352, 0.655, -0.232], up = [0.12, 0.97, -0.05];
  turned(pen, BRIGHT, pump, up, [[-0.03, 0.022], [-0.004, 0.024], [0, 0.0355], [0.003, 0.0365, 1], [0.0035, 0.0335], [0.009, 0.0335], [0.0095, 0.0365, 1], [0.0125, 0.0355], [0.015, 0.031], [0.03, 0.027], [0.036, 0.022], [0.038, 0.012]], 26);
  hose(pen, BRIGHT, 0.0045, [add(pump, [0, 0.034, -0.012]), add(pump, [-0.012, 0.04, -0.03]), add(pump, [-0.018, 0.04, -0.046])], { n: 7, between: 2, caps: true });
  hose(pen, BRIGHT, 0.0045, [add(pump, [-0.018, 0.034, 0.008]), add(pump, [-0.034, 0.046, 0.012]), add(pump, [-0.048, 0.048, 0.014])], { n: 7, between: 2, caps: true });
}

// The air filter: a pan, a ring of folded paper in it, and a lid with fourteen ribs
const A = [1.169, 0.748, -0.1], LEAN = unit([0.045, 1, 0]); // the middle of its floor, and which way it looks: a little to the front
const disc = plane(A, RIGHT, cross(LEAN, RIGHT)); // to the right, to the front, up
const round = (r, high, n, wave = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * TURN, d = r - (i % 2 ? wave : 0); return disc(Math.sin(t) * d, Math.cos(t) * d, high); });
function airPan(pen) {
  const n = 56;
  loft(pen, BLACK, [round(0.03, -0.004, n), round(0.118, -0.004, n), round(0.128, -0.001, n), round(0.134, 0.006, n), round(0.137, 0.028, n), round(0.1375, 0.0295, n)]);
  loft(pen, BLACK, [round(0.1375, 0.029, n), round(0.1475, 0.0295, n, 0.0022), round(0.1475, 0.0365, n, 0.0022), round(0.136, 0.037, n)]);
  loft(pen, BLACK, [round(0.1335, 0.036, n), round(0.131, 0.008, n), round(0.11, 0, n), round(0.045, 0, n)], { inside: true });
  turned(pen, BLACK, disc(0, 0, 0), LEAN, [[-0.012, 0.046], [0.004, 0.046, 1], [0.004, 0.04]], 24, 0);
}
function airPaper(pen) {
  const n = 96;
  loft(pen, PAPER, [round(0.112, 0.006, n, 0.007), round(0.112, 0.036, n, 0.007)]);
  loft(pen, PAPER, [round(0.081, 0.036, n, 0.007), round(0.081, 0.006, n, 0.007)], { inside: true });
  for (const [a, b] of [[0.002, 0.007], [0.035, 0.04]]) loft(pen, AMBER, [round(0.078, a, 48), round(0.115, a, 48), round(0.1165, (a + b) / 2, 48), round(0.115, b, 48), round(0.078, b, 48), round(0.0765, (a + b) / 2, 48), round(0.078, a, 48)], { out: null });
}
function airLid(pen) {
  const n = 56, top = 0.062;
  loft(pen, BLACK, [round(0.1375, 0.0375, n), round(0.1378, 0.044, n), round(0.1355, 0.051, n), round(0.13, 0.0565, n), round(0.122, 0.0592, n), round(0.1165, 0.0592, n), round(0.1145, 0.0608, n), round(0.112, 0.0612, n), round(0.0645, top + 0.0006, n), round(0.0625, top + 0.0022, n), round(0.06, top + 0.0024, n), round(0.0415, top + 0.0032, n), round(0.0385, top + 0.0022, n), round(0.031, top - 0.0075, n), round(0.0205, top - 0.0165, n), round(0.0145, top - 0.0185, n), round(0, top - 0.0185, n)], { out: LEAN });
  // The ribs from the middle to the edge
  for (let i = 0; i < 14; i++) {
    const t = ((i + 0.5) / 14) * TURN, way = [Math.sin(t), Math.cos(t)], at = (r, w, h) => disc(way[0] * r + way[1] * w, way[1] * r - way[0] * w, h);
    const rib = [[0.04, 0.0022, top + 0.003, 0.0006], [0.0425, 0.0024, top + 0.0032, 0.004], [0.064, 0.0023, top + 0.0024, 0.0042], [0.112, 0.0022, 0.0612, 0.0042], [0.121, 0.0022, 0.0585, 0.0058], [0.1285, 0.002, 0.056, 0.0048], [0.131, 0.0012, 0.0545, 0.0012]];
    loft(pen, BLACK, rib.map(([r, w, low, high]) => [[-1.7, -0.0006], [-1, high * 0.72], [-0.4, high], [0.4, high], [1, high * 0.72], [1.7, -0.0006]].map(([a, h]) => at(r, w * a, low + h))), { closed: false, out: LEAN });
  }
  // The nut with its two wings
  turned(pen, GOLD, disc(0, 0, top - 0.0185), LEAN, [[0, 0.0135], [0.0018, 0.0132, 1], [0.0018, 0.0075], [0.008, 0.0062], [0.0105, 0.0055, 1]], 16);
  turned(pen, COPPER, disc(0, 0, top - 0.009), LEAN, [[0, 0.0036], [0.0095, 0.0036], [0.0105, 0.0026, 1]], 10);
  for (const s of [-1, 1]) {
    const wing = plane(disc(0, 0, top - 0.0145), unit(sub(disc(0.6 * s, 0.8 * s), disc(0, 0))), LEAN);
    pebble(pen, GOLD, (u, v, c) => wing(u, v, c - 0.0009), [[0.0045, -0.001], [0.0105, 0.0035], [0.0165, 0.0085], [0.018, 0.0125], [0.0165, 0.0155], [0.0125, 0.0145], [0.0085, 0.009], [0.0045, 0.0055]], [[0, 0], [0, 0.0018]], { back: true });
  }
  // Four clips hold it down
  for (const t of [0.72, 2.42, 3.86, 5.56]) {
    const way = [Math.sin(t), Math.cos(t)], at = (r, w, h) => disc(way[0] * r + way[1] * w, way[1] * r - way[0] * w, h);
    for (const w of [-0.006, 0.006]) hose(pen, DARK, 0.0015, [at(0.146, w, 0.022), at(0.151, w, 0.032), at(0.1475, w, 0.049), at(0.1385, w * 0.8, 0.057), at(0.133, w * 0.5, 0.0575)], { n: 4, between: 2 });
    hose(pen, DARK, 0.0018, [at(0.148, -0.0085, 0.033), at(0.1505, 0, 0.036), at(0.148, 0.0085, 0.033)], { n: 4, between: 2 });
  }
}
// The wide flat pipe over the engine that brings the air, down in front of it and to the left corner
function airDuct(pen) {
  pipe(pen, BLACK, [[1.268, 0.7875, -0.106, 0.069, 0.0175, 9], [1.335, 0.7815, -0.114, 0.0655, 0.0165, 9]], RIGHT, { n: 24 });
  pipe(pen, BLACK, [[1.334, 0.7816, -0.114, 0.0655, 0.0165, 9], [1.334, 0.7816, -0.114, 0.069, 0.0195, 9], [1.342, 0.7806, -0.1155, 0.069, 0.0195, 9], [1.3425, 0.7805, -0.1155, 0.067, 0.0175, 9]], RIGHT, { n: 24 });
  for (const u of [-0.036, 0.022]) { // two shallow ovals
    const on = plane([1.312, 0.8007, -0.111], RIGHT, [1, -0.09, 0]);
    pebble(pen, BLACK, on, dots(u, 0, 0.0085, 14).map(([a, b]) => [a, b * 1.25]), [[0, -0.001], [0.0008, 0.0012], [0.002, 0.0014], [0.003, 0.0002], [0.004, -0.0008]], { lid: NIGHT });
  }
  const rows = [
    [1.342, 0.7805, -0.1155, 0.067, 0.0175, 9], [1.39, 0.7735, -0.1285, 0.0655, 0.0165, 9], [1.45, 0.7645, -0.151, 0.0585, 0.0155, 8], [1.505, 0.758, -0.176, 0.0495, 0.0155, 7], [1.555, 0.75, -0.198, 0.0425, 0.017, 6],
    [1.6, 0.733, -0.2125, 0.0405, 0.0205, 5], [1.638, 0.7, -0.229, 0.0395, 0.0265, 3.6], [1.659, 0.662, -0.2585, 0.0375, 0.031, 2.6], [1.666, 0.638, -0.295, 0.0355, 0.0335, 2.1], [1.667, 0.6275, -0.335, 0.0345, 0.034, 2],
  ];
  pipe(pen, BLACK, rows, RIGHT, { n: 24, between: 3 });
  // A seam along both its edges
  for (const s of [-1, 1]) hose(pen, BLACK, 0.0022, rows.slice(0, 6).map(([x, y, z, w]) => [x, y + 0.001, z + s * (w + 0.0012)]), { n: 4, between: 3 });
  turned(pen, GOLD, [1.6665, 0.6345, -0.303], [0.03, -0.24, -0.97], [[0, 0.0345], [0, 0.0368, 1], [0.0045, 0.0368, 1], [0.0045, 0.0345]], 28, 0);
  pipe(pen, BLACK, [[1.667, 0.629, -0.328, 0.0365, 0.036, 2], [1.667, 0.6225, -0.37, 0.036, 0.0355, 2], [1.667, 0.617, -0.43, 0.036, 0.036, 2]], UP, { n: 24, between: 2 });
  const bellows = Array.from({ length: 23 }, (_, i) => { const t = i / 22, r = i % 2 ? 0.0385 : 0.0315; return [1.667 + 0.012 * t * t, 0.617 - 0.004 * t, mix(-0.43, -0.548, t), r, r, 2]; });
  pipe(pen, BLACK, bellows, UP, { n: 22 });
  pipe(pen, BLACK, [[1.679, 0.613, -0.547, 0.034, 0.034, 2], [1.69, 0.61, -0.575, 0.034, 0.034, 2.4], [1.715, 0.605, -0.589, 0.036, 0.022, 4]], UP, { n: 22, between: 2, ends: 2 });
}

// What makes the sparks: the distributor with its blue cap, and a lead to each plug
function ignition(pen) {
  const d = [1.448, 0.628, E.z1 + 0.021];
  turned(pen, ALU, d, RIGHT, [[-0.02, 0.03], [-0.006, 0.0315], [0.004, 0.026], [0.026, 0.0275], [0.036, 0.0375], [0.06, 0.0395], [0.064, 0.041, 1]], 24, 0);
  turned(pen, BLUE, add(d, RIGHT, 0.064), RIGHT, [[0, 0.041], [0.004, 0.0425], [0.022, 0.0415], [0.03, 0.037], [0.036, 0.031], [0.0375, 0.018], [0.0375, 0]], 24, 0);
  for (const s of [-1, 1]) turned(pen, BLUE, add(d, [s * 0.041, -0.012 * s, 0.064]), RIGHT, [[0, 0.008], [0.013, 0.008], [0.015, 0.0065, 1]], 10);
  for (const s of [-1, 1]) turned(pen, BRIGHT, add(d, [s * 0.041, -0.012 * s, 0.079]), RIGHT, [[0, 0.0045], [0.002, 0.004]], 8);
  // The bright can that shifts the spark, on a bent plate
  turned(pen, BRIGHT, add(d, [0.036, 0.012, 0.04]), [0.9, 0.3, -0.25], [[0, 0.008], [0.014, 0.008], [0.015, 0.024], [0.018, 0.0265], [0.02, 0.0265, 1], [0.021, 0.0245], [0.026, 0.023], [0.034, 0.014], [0.036, 0.007], [0.046, 0.0045, 1]], 20);
  pen.look(BRIGHT, [[0.0, 0.0385, 0.03], [0.036, 0.034, 0.03], [0.036, 0.034, 0.056], [0.0, 0.0385, 0.056]].map((p) => add(d, p)), UP);
  // Towers for the leads, on each a boot that bends to the front
  const tower = (i) => { const t = 0.35 + i * 1.257; return add(d, [Math.cos(t) * 0.0245, Math.sin(t) * 0.0245, 0.097]); };
  const route = [[1.566, 0.703], [1.5735, 0.697], [1.5665, 0.6945], [1.574, 0.688]]; // how they lie beside each other along the cover: x and y
  const drop = [...PLUGS];
  for (let i = 0; i < 5; i++) {
    const p = tower(i), out = [0, 0, 1], bend = add(p, [0.004, 0, 0.021]), next = add(bend, [0.024, -0.002, 0.004]);
    turned(pen, BLUE, p, out, [[0, 0.0105], [0.012, 0.0095, 1]], 12);
    bar(pen, RUBBER, [add(p, out, 0.009), add(p, out, 0.016), bend, add(bend, [0.01, -0.001, 0.003]), next], (k) => (k < 2 ? 0.0088 : 0.0074), { n: 10, ends: true });
    if (i === 4) { hose(pen, RUBBER, 0.0036, [next, add(next, [0.02, -0.01, 0.0]), add(next, [0.03, -0.004, 0.03]), [1.42, 0.7, 0.236], [1.26, 0.735, 0.19], [1.12, 0.76, 0.13], [1.03, 0.77, 0.098]], { n: 6, between: 5 }); continue; }
    const [x, y] = route[i], z = drop[i];
    const way = [next, add(next, [0.03, -0.006, -0.012]), [mix(next[0] + 0.05, x, 0.6), y - 0.012, 0.165 - i * 0.006], [x + 0.004, y - 0.004, 0.108 - i * 0.004]];
    for (let q = 0.06; q > z + 0.045; q -= 0.05) way.push([x, y, q]);
    way.push([x + 0.004, y - 0.004, z + 0.022], [x + 0.002, y - 0.03, z + 0.004], [1.5535, 0.6515, z]);
    hose(pen, RUBBER, 0.0036, way, { n: 6, between: 4 });
    bar(pen, RUBBER, [[1.538, 0.622, z], [1.546, 0.636, z], [1.556, 0.6545, z + 0.001], [1.56, 0.664, z + 0.003]], (k) => [0.0088, 0.0088, 0.0072, 0.006][k], { n: 10, ends: true });
  }
  // The clip that keeps them together
  rise(pen, BLACK, over(1.57, 0.684, -0.047), [0.004, 0.011], [[0, 0, 0, 0.002], [0, 0, 0.0245, 0.002], [0.0008, 0.0008, 0.0255, 0.001]], { n: 1 });
}

// The gearbox: a bell on the end of the engine, then a ribbed case of light metal; in front of it the starter
function gearbox(pen) {
  const c = [E.mid, 0.44, E.z1 + 0.0015];
  // Its bell is hollow: the clutch turns in there, and slides on the shaft in the middle
  turned(pen, ALU, c, RIGHT, [[0.0825, 0], [0.0825, 0.0815, 1], [0.034, 0.119], [0, 0.1285, 1], [0, 0.139, 1], [0.011, 0.139], [0.013, 0.134], [0.034, 0.128], [0.066, 0.108], [0.086, 0.094]], 32);
  turned(pen, BRIGHT, add(c, [0, 0, 0.082]), LEFT, [[0, 0.03], [0.012, 0.028], [0.014, 0.0165, 1], [0.03, 0.0165, 1], [0.03, 0.0085, 1], [0.07, 0.0085, 1], [0.074, 0.006]], 16);
  for (let i = 0; i < 9; i++) { const t = (i / 9) * TURN + 0.2; turned(pen, ALU, add(c, [Math.cos(t) * 0.133, Math.sin(t) * 0.133, 0]), RIGHT, [[0, 0.013], [0.018, 0.0115, 1]], 10, true); bolt(pen, GOLD, add(c, [Math.cos(t) * 0.133, Math.sin(t) * 0.133, 0.018]), RIGHT, 0.0062, 0.006); }
  for (let i = 0; i < 10; i++) { const t = (i / 10) * TURN, r = (a, d, z) => add(c, [Math.cos(t + d) * a, Math.sin(t + d) * a, z]); for (const s of [-1, 1]) pen.look(ALU, [r(0.13, 0, 0.022), r(0.132, 0, 0.036), r(0.112, 0, 0.068), r(0.098, 0, 0.086)], [-Math.sin(t) * s, Math.cos(t) * s, 0]); }
  pipe(pen, ALU, [[c[0], 0.452, 0.165, 0.092, 0.088, 3], [c[0], 0.452, 0.2, 0.09, 0.086, 3.4], [c[0] - 0.004, 0.45, 0.3, 0.082, 0.08, 3.4], [c[0] - 0.004, 0.45, 0.352, 0.078, 0.076, 3.4]], AHEAD, { n: 24 });
  for (let i = 0; i < 5; i++) { const z = 0.19 + i * 0.03, k = 1 - i * 0.022; pipe(pen, ALU, [[c[0] - 0.002, 0.451, z, 0.0915 * k, 0.087 * k, 3.4], [c[0] - 0.002, 0.451, z, 0.0965 * k, 0.092 * k, 3.4], [c[0] - 0.002, 0.451, z + 0.005, 0.0965 * k, 0.092 * k, 3.4], [c[0] - 0.002, 0.451, z + 0.005, 0.0915 * k, 0.087 * k, 3.4]], AHEAD, { n: 24 }); }
  // Its end cover
  pipe(pen, ALU, [[c[0] - 0.004, 0.45, 0.35, 0.084, 0.082, 3.2], [c[0] - 0.004, 0.45, 0.358, 0.084, 0.082, 3.2], [c[0] - 0.004, 0.45, 0.361, 0.08, 0.078, 3.2], [c[0] - 0.004, 0.45, 0.384, 0.074, 0.072, 3], [c[0] - 0.004, 0.45, 0.39, 0.066, 0.064, 3]], AHEAD, { n: 24, ends: 2 });
  for (let i = 0; i < 6; i++) { const t = (i / 6) * TURN + 0.4; bolt(pen, GOLD, [c[0] - 0.004 + Math.cos(t) * 0.0785, 0.45 + Math.sin(t) * 0.0765, 0.36], RIGHT, 0.0055, 0.006); }
  // The lever that the cable of the clutch pulls
  turned(pen, BRIGHT, [c[0] - 0.062, 0.535, 0.14], UP, [[0, 0.009], [0.018, 0.009, 1]], 10);
  bar(pen, BRIGHT, [[c[0] - 0.062, 0.551, 0.14], [c[0] - 0.04, 0.5515, 0.156], [c[0] - 0.008, 0.551, 0.178]], 0.0048, { n: 8, ends: true, flat: 0.6 });
  // The starter
  turned(pen, DARK, [E.x1 + 0.062, 0.455, 0.1], LEFT, [[0, 0.03], [0.012, 0.0335], [0.115, 0.0335, 1], [0.116, 0.035], [0.13, 0.034], [0.138, 0.026], [0.142, 0.012]], 20, true);
  turned(pen, STEEL, [E.x1 + 0.055, 0.506, 0.092], LEFT, [[0, 0.017], [0.055, 0.017, 1], [0.055, 0.014], [0.064, 0.013], [0.066, 0.005]], 14, true);
}

// What the engine drives with a belt at its left end: the dynamo in front, low down, and the pump for the water
function dynamo(pen) {
  const a = [E.x1 + 0.062, 0.5, -0.215], z = E.z0 - 0.052;
  turned(pen, ALU, a, LEFT, [[0, 0.02], [0.004, 0.042], [0.012, 0.051], [0.03, 0.0525, 1], [0.031, 0.0495], [0.056, 0.0495, 1], [0.057, 0.0525], [0.078, 0.051], [0.088, 0.04], [0.093, 0.018]], 26, true);
  for (let i = 0; i < 14; i++) for (const [far0, r0, far1, r1, w0, w1] of [[0.0915, 0.0255, 0.0884, 0.0385, 0.0028, 0.0042], [0.0802, 0.0492, 0.0862, 0.0426, 0.0062, 0.005]]) {
    const t = (i / 14) * TURN, c = Math.cos(t), s = Math.sin(t), at = (far, r, w) => [a[0] + c * r - s * w, a[1] + s * r + c * w, a[2] - far - 0.0006];
    pen.look(NIGHT, [at(far0, r0, -w0), at(far0, r0, w0), at(far1, r1, w1), at(far1, r1, -w1)], LEFT);
  }
  bar(pen, ALU, [[a[0] - 0.02, a[1] + 0.048, a[2] - 0.045], [a[0] - 0.045, a[1] + 0.074, a[2] - 0.045], [E.x1 - 0.004, a[1] + 0.088, a[2] - 0.045]], 0.008, { n: 8, ends: true, flat: 0.7 });
  const wheels = [[a[0], a[1], 0.032], [E.mid - 0.012, 0.4, 0.06], [E.mid - 0.045, 0.545, 0.044]];
  for (const [x, y, r] of wheels) {
    turned(pen, r > 0.035 ? DARK : BRIGHT, [x, y, z + 0.008], LEFT, [[0, r - 0.004], [0.004, r + 0.002], [0.006, r + 0.002, 1], [0.011, r - 0.004], [0.016, r + 0.002, 1], [0.018, r + 0.002], [0.0185, r - 0.004, 1], [0.0185, r * 0.72, 1], [0.01, r * 0.62], [0.01, r * 0.3], [0.02, r * 0.26, 1]], 28, true);
    nut(pen, [x, y, z - 0.012], LEFT, Math.min(0.0085, r * 0.24), 0);
  }
  turned(pen, BRIGHT, [a[0], a[1], a[2] - 0.09], LEFT, [[0, 0.0085], [a[2] - 0.098 - z, 0.0085]], 10, 0);
  const side = wheels.flatMap(([x, y, r]) => dots(x, y, r - 0.001, 48)).sort((p, q) => p[0] - q[0] || p[1] - q[1]), hull = [];
  for (const list of [side, [...side].reverse()]) { const from = hull.length; for (const p of list) { while (hull.length > from + 1) { const [q, w] = hull.slice(-2); if ((w[0] - q[0]) * (p[1] - q[1]) - (w[1] - q[1]) * (p[0] - q[0]) > 0) break; hull.pop(); } hull.push(p); } hull.pop(); }
  const m = hull.reduce((s, p) => [s[0] + p[0] / hull.length, s[1] + p[1] / hull.length], [0, 0]), loop = (far, d) => hull.map(([x, y]) => { const l = Math.hypot(x - m[0], y - m[1]); return [x + ((x - m[0]) / l) * d, y + ((y - m[1]) / l) * d, z - far]; });
  loft(pen, RUBBER, [loop(-0.0005, -0.003), loop(-0.003, 0.0035), loop(0.0065, 0.0035), loop(0.004, -0.003)]);
}

// The radiator stands on the right half, its tank of black plastic has a toothed rim of bright metal
const RAD = { x: 1.7155, z0: -0.014, z1: 0.488, top: 0.642 };
function radiator(pen) {
  const { x, z0, z1, top } = RAD, mid = (z0 + z1) / 2, half = (z1 - z0) / 2;
  for (const s of [-1, 1]) pen.look(FINS, [[x + s * 0.0145, 0.345, z0 + 0.012], [x + s * 0.0145, 0.345, z1 - 0.012], [x + s * 0.0145, top - 0.028, z1 - 0.012], [x + s * 0.0145, top - 0.028, z0 + 0.012]], [s, 0, 0]);
  for (const z of [z0, z1]) block(pen, DARK, [x - 0.018, x + 0.018], [0.34, top - 0.02], [z - 0.0135, z + 0.0135], 0.003, { top: 0.001 });
  for (const [y, up, s] of [[top - 0.034, UP, 1], [0.345, [0, -1, 0], -1]]) {
    const on = plane([x, y, mid], s > 0 ? RIGHT : LEFT, AHEAD);
    rise(pen, BLACK, on, [half - 0.004, 0.0175], [[0, 0, 0.004, 0.006], [0, 0, 0.018, 0.006], [0.001, 0.0015, 0.024, 0.006], [0.004, 0.0055, 0.0285, 0.005], [0.01, 0.01, 0.03, 0.004]], { n: 3 });
    rise(pen, BRIGHT, on, [half, 0.0235], [[0, 0, 0, 0.004], [0, 0, 0.0055, 0.004], [0.004, 0.005, 0.006, 0.003]], { n: 1, lid: null });
    // The teeth
    for (let i = 0; i < 40; i++) for (const v of [-1, 1]) { const u = mix(-half + 0.008, half - 0.008, i / 39), q = [[u - 0.0034, v * 0.0238, 0.0052], [u + 0.0034, v * 0.0238, 0.0052], [u + 0.0034, v * 0.0183, 0.0098], [u - 0.0034, v * 0.0183, 0.0098]].map((p) => on(...p)); pen.look(BRIGHT, q, s > 0 ? [v * 0.4, 0.9, 0] : [v * 0.4, -0.9, 0]); }
  }
  // Two fields on the tank, and the cap: yellow, with two bright ears
  const lid = over(x, top - 0.0042, 0);
  for (const [a, b] of [[0.3, 0.46], [0.01, 0.075]]) pebble(pen, BLACK, lid, panel(a, b, -0.009, 0.009, 0.003, { n: 1 }), [[0, 0], [0.0006, 0.0018], [0.0016, 0.0024]]);
  const cap = [x, top - 0.004, 0.139];
  turned(pen, BLACK, cap, UP, [[-0.006, 0.024], [0.004, 0.0225]], 22, 0);
  const ears = Array.from({ length: 32 }, (_, i) => { const t = (i / 32) * TURN, r = 0.0265 + 0.0135 * Math.max(0, Math.cos(t * 2)) ** 5; return [Math.cos(t) * r, Math.sin(t) * r]; });
  pebble(pen, BRIGHT, over(cap[0], cap[1] + 0.004, cap[2]), ears, [[0, 0], [0, 0.0045], [0.0012, 0.0065], [0.003, 0.0072]], { back: true });
  turned(pen, YELLOW, add(cap, [0, 0.011, 0]), UP, [[0, 0.0235], [0.0012, 0.0225], [0.0014, 0.02]], 26);
  turned(pen, WHITE, add(cap, [0, 0.0124, 0]), UP, [[0, 0.0075], [0.0002, 0.007]], 16);
}

// Behind it the fan in its frame
function fan(pen) {
  const c = [1.662, 0.478, 0.236], R = 0.148, back = plane(c, RIGHT, UP); // seen from the engine: out is to the back
  const hood = (r, x, square) => Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * TURN, p = (v) => Math.sign(v) * Math.abs(v) ** (2 / square); return [c[0] + x, c[1] + p(Math.sin(t)) * r * 0.985, c[2] + p(Math.cos(t)) * r * 1.12]; });
  loft(pen, BLACK, [hood(R + 0.008, 0.034, 6), hood(R + 0.008, 0.02, 5), hood(R + 0.002, 0.008, 2.6), hood(R + 0.001, -0.022, 2.05), hood(R - 0.003, -0.025, 2.05), hood(R - 0.005, -0.022, 2.05), hood(R - 0.005, 0.012, 2.05)], { of: null });
  // The bow over it that one sees from above
  hose(pen, BLACK, 0.0068, [[0.585, 0.17], [0.607, 0.167], [0.6245, 0.1555], [0.6345, 0.138], [0.6375, 0.115], [0.6375, 0.085], [0.6375, 0.02], [0.6375, -0.02], [0.6375, -0.085], [0.6375, -0.115], [0.6345, -0.138], [0.6245, -0.1555], [0.607, -0.167], [0.585, -0.17]].map(([y, z]) => [c[0] - 0.012, y, c[2] + z]), { n: 8, between: 2 });
  for (const s of [-1, 1]) pen.box(BLACK, c[0] - 0.014, c[0] + 0.04, 0.626, 0.6345, c[2] + s * 0.148 - 0.009, c[2] + s * 0.148 + 0.009, 'xXyYzZ');
  // Motor, arms and five blades
  turned(pen, DARK, add(c, [0.02, 0, 0]), [-1, 0, 0], [[0, 0.03], [0.006, 0.036], [0.05, 0.036], [0.062, 0.03], [0.066, 0.012]], 22, true);
  for (let i = 0; i < 3; i++) { const t = i * 2.094 + 0.52; pen.tube(BLACK, back(Math.cos(t) * 0.03, Math.sin(t) * 0.03, 0.03), back(Math.cos(t) * (R - 0.004), Math.sin(t) * (R - 0.004), 0.014), 0.0055, 0.0055, 6, false); }
  turned(pen, BLACK, add(c, [0.012, 0, 0]), AHEAD, [[0, 0.04], [0.016, 0.042], [0.02, 0.036, 1]], 22, true);
  for (let i = 0; i < 5; i++) {
    const t0 = (i / 5) * TURN, blade = [0.04, 0.075, 0.11, R - 0.009].map((r, k) => Array.from({ length: 5 }, (_, q) => { const a = t0 + (q / 4 - 0.5) * (0.95 - 0.06 * k) + 0.09 * k, twist = (q / 4 - 0.5) * (0.03 - 0.004 * k); return [c[0] + 0.02 + twist, c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r]; }));
    for (const s of [-1, 1]) loft(pen, soot(0x2b2d2f), blade.map((ring) => ring.map((p) => add(p, AHEAD, s * 0.0012))), { closed: false, out: [s, 0, 0] });
  }
}

// The hoses for the water, and thinner ones
function hoses(pen) {
  // The thick upper one: from the housing beside the air filter over the distributor to the tank of the radiator
  const long = [[1.309, 0.6665, 0.0985], [1.342, 0.683, 0.12], [1.394, 0.7, 0.137], [1.45, 0.7055, 0.147], [1.51, 0.703, 0.166], [1.572, 0.6955, 0.203], [1.626, 0.684, 0.241], [1.665, 0.665, 0.26], [1.692, 0.6405, 0.2645]];
  hose(pen, HOSE, 0.0215, long, { n: 18, between: 4 });
  clip(pen, [1.323, 0.6735, 0.1085], sub(long[1], long[0]), 0.0218);
  clip(pen, [1.681, 0.652, 0.2628], sub(long[8], long[7]), 0.0218);
  turned(pen, BLACK, [1.699, 0.632, 0.265], [-0.72, 0.68, 0.02], [[-0.012, 0.0195], [0.012, 0.0185]], 16, 0);
  // The lower one, back to the engine
  hose(pen, HOSE, 0.019, [[1.7, 0.378, 0.03], [1.668, 0.375, 0.03], [1.61, 0.39, 0.02], [1.57, 0.41, 0.0], [1.545, 0.425, -0.02]], { n: 14, between: 3 });
  // For the brake: grey and brown, from the servo to the arms of the inlet
  hose(pen, BROWN, 0.0085, [[1.05, 0.752, 0.232], [1.085, 0.768, 0.222], [1.15, 0.758, 0.198], [1.2, 0.742, 0.165], [1.25, 0.738, 0.115], [1.285, 0.735, 0.062], [1.32, 0.715, 0.036], [1.352, 0.682, 0.024], [1.363, 0.652, 0.022]], { n: 10, between: 4 });
  for (const y of [0.662, 0.669]) turned(pen, GOLD, [1.3605, y, 0.0225], [-0.25, 1, 0], [[-0.0012, 0.0086], [-0.0012, 0.0102, 1], [0.0012, 0.0102, 1], [0.0012, 0.0086]], 16, 0);
  // To the heater: a bow of ribbed rubber up from the water housing
  hose(pen, HOSE, 0.0125, [[1.262, 0.67, 0.058], [1.245, 0.712, 0.06], [1.21, 0.74, 0.066], [1.17, 0.735, 0.084], [1.14, 0.7, 0.07], [1.1, 0.675, 0.03], [1.04, 0.665, 0.02], [0.985, 0.665, 0.02]], { n: 12, between: 4 });
  hose(pen, HOSE, 0.0125, [[1.235, 0.63, 0.02], [1.18, 0.64, 0.01], [1.1, 0.632, -0.01], [1.04, 0.63, -0.02], [0.985, 0.63, -0.02]], { n: 10, between: 3 });
  // To and from the petrol pump
  hose(pen, HOSE, 0.0062, [[1.302, 0.703, -0.218], [1.26, 0.712, -0.226], [1.19, 0.716, -0.258], [1.1, 0.71, -0.285], [1.0, 0.7, -0.3]], { n: 8, between: 4 });
  hose(pen, HOSE, 0.0062, [[1.334, 0.695, -0.278], [1.3, 0.7, -0.3], [1.23, 0.7, -0.318], [1.12, 0.692, -0.325], [1.0, 0.684, -0.335]], { n: 8, between: 4 });
  // The breath of the engine up to the air filter, the cable of the throttle around it
  hose(pen, HOSE, 0.0092, [[1.4, 0.733, -0.047], [1.372, 0.755, -0.046], [1.33, 0.7555, -0.045], [1.29, 0.755, -0.05]], { n: 10, between: 3 });
  hose(pen, RUBBER, 0.0042, [[1.0, 0.74, 0.35], [1.06, 0.775, 0.345], [1.14, 0.79, 0.325], [1.24, 0.775, 0.268], [1.32, 0.755, 0.2], [1.362, 0.75, 0.11], [1.335, 0.752, 0.03], [1.295, 0.748, -0.01]], { n: 6, between: 5 });
  hose(pen, BRIGHT, 0.0052, [[1.3, 0.749, -0.006], [1.285, 0.746, -0.02], [1.272, 0.742, -0.034]], { n: 8, between: 2, caps: true });
  // From the neck of the radiator along its tank to the spare water
  hose(pen, RUBBER, 0.0052, [[RAD.x + 0.002, RAD.top + 0.004, 0.17], [RAD.x + 0.012, RAD.top + 0.008, 0.21], [RAD.x + 0.03, RAD.top + 0.006, 0.3], [RAD.x + 0.036, RAD.top + 0.002, 0.42], [RAD.x + 0.028, RAD.top, 0.51], [RAD.x - 0.02, RAD.top + 0.012, 0.568], [1.62, 0.69, 0.608], [1.52, 0.72, 0.612], [1.42, 0.742, 0.612], [1.358, 0.762, 0.602], [1.334, 0.77, 0.582], [1.336, 0.754, 0.562]], { n: 7, between: 4 });
}

// The battery stands askew on the right: black, with the brake cylinder behind it and the tank for water beside it
function battery(pen) {
  const a = 0.36, along = [Math.cos(a), 0, Math.sin(a)], side = [Math.sin(a), 0, -Math.cos(a)], foot = [1.4, 0.545, 0.425], on = plane(foot, side, along).out[1] > 0 ? plane(foot, side, along) : plane(foot, side.map((v) => -v), along); // u across it, v along it to the front, up
  const s = on(1, 0)[2] > on(0, 0)[2] ? 1 : -1, at = (u, v, h = 0) => on(u * s, v, h), half = [0.0635, 0.104]; // u: outwards
  const box = (mat, [u, v], rows, opts) => rise(pen, mat, (p, q, h) => on(p, q, h), [u, v], rows, opts);
  box(BLACK, [half[0] + 0.012, half[1] + 0.012], [[0, 0, -0.02, 0.008], [0, 0, 0.012, 0.008], [0.0015, 0.0015, 0.012, 0.007]], { lid: null }); // the tray
  box(BLACK, half, [[0.002, 0.002, -0.012, 0.007], [0, 0, 0.0, 0.008], [0, 0, 0.148, 0.008], [-0.0015, -0.0015, 0.15, 0.008], [-0.0015, -0.0015, 0.163, 0.008], [0.0005, 0.0005, 0.1675, 0.007], [0.004, 0.004, 0.169, 0.005]], { n: 3 });
  const top = 0.169;
  pebble(pen, soot(0x2a2b2d), at, panel(-0.044, 0.02, -0.092, 0.092, 0.005, { n: 2 }), [[0, top - 0.001], [0.0008, top + 0.0022], [0.002, top + 0.0028]], { across: null });
  for (let i = 0; i < 6; i++) {
    const p = at(-0.012, -0.078 + i * 0.0312, top + 0.0026);
    turned(pen, soot(0x232426), p, UP, [[0, 0.0098], [0.0012, 0.0098, 1], [0.0014, 0.0085], [0.0008, 0.0078]], 16);
    flat(pen, NIGHT, plane(add(p, UP, 0.0012), RIGHT, AHEAD), 0, rect(-0.0065, 0.0065, -0.0011, 0.0011));
  }
  // Its sticker, without words: red with a yellow stripe
  const face = plane(at(-half[0] - 0.0012, 0.03, 0.082), unit(sub(at(0, 1), at(0, 0))), UP), front = dot(face.out, sub(at(-1, 0), at(0, 0))) > 0 ? face : plane(at(-half[0] - 0.0012, 0.03, 0.082), unit(sub(at(0, 0), at(0, 1))), UP);
  flat(pen, RED, front, 0, rect(-0.066, 0.066, -0.03, 0.028));
  flat(pen, YELLOW, front, 0.0006, rect(-0.066, 0.066, -0.03, -0.008));
  flat(pen, YELLOW, front, 0.0006, dots(-0.006, 0.012, 0.012, 20).map(([x, y]) => [x * 3.4 + 0.012, y]));
  // The poles with their covers of clear dark plastic, and the cables
  for (const [v, cable] of [[-0.08, [[1.262, 0.735, 0.372], [1.235, 0.7, 0.345], [1.2, 0.62, 0.33], [1.24, 0.55, 0.31]]], [0.08, [[1.525, 0.738, 0.535], [1.553, 0.725, 0.49], [1.575, 0.695, 0.45], [1.607, 0.655, 0.425], [1.64, 0.6, 0.415], [1.65, 0.5, 0.41]]]]) {
    const p = at(0.038, v, top);
    turned(pen, BRIGHT, p, UP, [[0, 0.0095], [0.016, 0.0085, 1]], 12);
    rise(pen, soot(0x35383a), (x, y, h) => add(p, [y * along[0] + x * side[0], h, y * along[2] + x * side[2]]), [0.0245, 0.026], [[0, 0, -0.004, 0.008], [0, 0, 0.012, 0.008], [0.0015, 0.0015, 0.019, 0.008], [0.006, 0.006, 0.0235, 0.007], [0.0085, 0.0085, 0.024, 0.005]], { n: 3 });
    hose(pen, RUBBER, 0.0062, [add(p, UP, 0.008), ...cable], { n: 8, between: 4 });
  }
  // The clamp across its middle, held by two long bolts
  const clamp = [-1, -0.62, -0.3, 0, 0.3, 0.62, 1].map((q) => { const w = 0.0085 + 0.0125 * Math.min(1, Math.abs(q) ** 2 * 1.5); return [q * 0.083, w]; });
  loft(pen, RED, clamp.map(([u, w]) => { const h = top + 0.0045; return [[-w, h], [-w, h + 0.0065], [-w + 0.0018, h + 0.008], [w - 0.0018, h + 0.008], [w, h + 0.0065], [w, h]].map(([v, y]) => at(u, v, y)); }));
  for (const u of [-0.083, 0.083]) {
    const w = 0.021, ring = [[-w, 0.0045], [-w, 0.011], [-w + 0.0018, 0.0125], [w - 0.0018, 0.0125], [w, 0.011], [w, 0.0045]].map(([v, y]) => at(u, v, top + y)), q = Math.sign(u), tip = [[-w, 0.0045], [-w, 0.011], [-w + 0.0018, 0.0125], [w - 0.0018, 0.0125], [w, 0.011], [w, 0.0045]].map(([v, y]) => at(u + q * 0.011, v * 0.55, top + y - 0.001));
    loft(pen, RED, [ring, tip, tip.map(() => at(u + q * 0.0115, 0, top + 0.007))]);
    turned(pen, GOLD, at(u + q * 0.001, 0, -0.012), UP, [[0, 0.0032], [top + 0.034, 0.0032], [top + 0.036, 0.002, 1]], 8);
    nut(pen, at(u + q * 0.001, 0, top + 0.012), UP, 0.0062, 0);
  }
}

// The tank for the water of the windscreen: milky plastic that fills the corner in front of the right wheel
function waterTank(pen) {
  const milky = { ...WHITE, hex: 0xd3dcd6 };
  rise(pen, milky, over(1.633, 0.44, 0.516), [0.079, 0.052], [[0.014, 0.012, 0, 0.02], [0, 0, 0.02, 0.026], [0, 0, 0.168, 0.026], [0.003, 0.003, 0.186, 0.024], [0.011, 0.011, 0.196, 0.018], [0.022, 0.02, 0.199, 0.012]], { n: 4 });
  rise(pen, milky, over(1.512, 0.62, 0.5475), [0.057, 0.088], [[0, 0, 0, 0.018], [0, 0, 0.062, 0.022], [0.003, 0.003, 0.078, 0.022], [0.011, 0.011, 0.088, 0.017], [0.022, 0.024, 0.091, 0.012]], { n: 4 });
  rise(pen, milky, over(1.38, 0.62, 0.5615), [0.043, 0.066], [[0, 0, 0, 0.014], [0, 0, 0.1, 0.02], [0.003, 0.003, 0.118, 0.02], [0.011, 0.011, 0.1285, 0.016], [0.02, 0.024, 0.131, 0.011]], { n: 4 });
  turned(pen, milky, [1.355, 0.747, 0.545], UP, [[0, 0.021], [0.006, 0.0195], [0.01, 0.0165], [0.02, 0.0155, 1]], 20);
  hose(pen, AMBER, 0.0092, [[1.355, 0.763, 0.545], [1.343, 0.777, 0.533], [1.315, 0.782, 0.503], [1.285, 0.775, 0.458], [1.262, 0.758, 0.42], [1.25, 0.73, 0.395]], { n: 10, between: 4 });
  // Ears with which it is screwed on
  for (const [x, y, z] of [[1.302, 0.7, 0.6], [1.662, 0.61, 0.424]]) { rise(pen, milky, over(x, y, z), [0.013, 0.015], [[0, 0, 0, 0.006], [0, 0, 0.004, 0.006], [0.001, 0.001, 0.005, 0.005]], { n: 2 }); nut(pen, [x, y + 0.005, z], UP, 0.0055, 0); }
}

// The brake: the round servo at the bulkhead, in front of it the cylinder with its bottle under a white cap
function brake(pen) {
  const s = [1.005, 0.69, 0.262], way = unit([1, 0.03, 0.05]);
  turned(pen, GLOSS, add(s, [-0.044, 0, 0]), way, [[0, 0.034], [0.05, 0.036, 1], [0.052, 0.07], [0.062, 0.089], [0.078, 0.0945], [0.09, 0.0945], [0.0905, 0.0985], [0.099, 0.0985, 1], [0.1, 0.093], [0.112, 0.0865], [0.124, 0.07], [0.129, 0.046], [0.1295, 0.034, 1], [0.142, 0.032], [0.143, 0.02]], 36, true);
  turned(pen, BRIGHT, add(s, [-0.044, 0, 0]), way.map((v) => -v), [[0, 0.0055], [0.075, 0.0055, 1]], 8);
  for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.785; turned(pen, BRIGHT, add(s, [0.008, Math.sin(t) * 0.05, Math.cos(t) * 0.05]), way.map((v) => -v), [[0, 0.0042], [0.03, 0.0042, 1]], 6); }
  for (let i = 0; i < 4; i++) { const t = i * 1.571 + 0.785; nut(pen, add(s, [0.0815, Math.sin(t) * 0.058, Math.cos(t) * 0.058]), way, 0.005, 0); }
  const m = add(s, way, 0.098);
  turned(pen, ALU, m, way, [[0, 0.03], [0.009, 0.03, 1], [0.009, 0.0205], [0.105, 0.0205], [0.112, 0.016], [0.118, 0.0155], [0.121, 0.009]], 18);
  for (const d of [0.036, 0.075]) { turned(pen, ALU, add(m, [d, 0.012, 0]), UP, [[0, 0.0145], [0.012, 0.0135]], 14, 0); }
  const cup = add(m, [0.056, 0.024, 0.002]);
  turned(pen, soot(0xc9b796), cup, UP, [[0, 0.022], [0.004, 0.03], [0.012, 0.033], [0.046, 0.034]], 26, -1);
  turned(pen, WHITE, add(cup, [0, 0.046, 0]), UP, [[-0.002, 0.036], [0, 0.0395], [0.004, 0.0405], [0.018, 0.0405], [0.0215, 0.0395], [0.023, 0.0365], [0.0232, 0.031], [0.0225, 0.029], [0.0225, 0.012]], 30);
  // Thin pipes with loops, so that they can give way
  for (const [d, z] of [[0.05, 0.03], [0.085, 0.024]]) hose(pen, PALE, 0.0026, [add(m, [d, -0.004, -0.019]), add(m, [d + 0.004, -0.006, -0.032]), add(m, [d + 0.02, 0.0, -0.05]), add(m, [d + 0.03, 0.012, -0.042]), add(m, [d + 0.018, 0.016, -0.03]), add(m, [d, 0.0, -0.045]), add(m, [d - 0.03, -0.05, -0.07 - z]), [0.995, 0.6, 0.12]], { n: 5, between: 4 });
}

// The tank for the oil of the steering at the left front corner, with the thick pipe that leaves the pump
function steering(pen) {
  const t = [1.572, 0.586, -0.53];
  turned(pen, GLOSS, t, UP, [[-0.03, 0.03], [-0.024, 0.0385], [0, 0.04], [0.074, 0.04], [0.077, 0.0418], [0.0815, 0.0418], [0.084, 0.039], [0.0905, 0.034], [0.0925, 0.024]], 30, true);
  const cap = add(t, [0.004, 0.0925, -0.006]);
  turned(pen, GLOSS, cap, UP, [[-0.002, 0.0205], [0.004, 0.0205, 1]], 22);
  const lid = (r, h) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TURN, d = r * (1 + 0.07 * Math.max(0, Math.cos(a * 3)) ** 3); return add(cap, [Math.cos(a) * d, h, Math.sin(a) * d]); });
  loft(pen, soot(0xb9a674), [lid(0.0215, 0.004), lid(0.0225, 0.0055), lid(0.0222, 0.0105), lid(0.0205, 0.013), lid(0.009, 0.0135), lid(0.007, 0.0165), lid(0.005, 0.0172), lid(0, 0.0172)]);
  hose(pen, HOSE, 0.0118, [[1.372, 0.64, -0.36], [1.352, 0.668, -0.385], [1.366, 0.69, -0.43], [1.42, 0.695, -0.458], [1.49, 0.688, -0.466], [1.545, 0.665, -0.462], [1.575, 0.625, -0.445], [1.585, 0.57, -0.42], [1.6, 0.52, -0.38]], { n: 12, between: 4 });
  clip(pen, [1.361, 0.655, -0.372], [-0.6, 0.75, -0.5], 0.0122, BLACK);
}

// What stays in the car when all that is taken out. ring: the inner edge of the opening, from the middle at the back round to the middle in front. clear(x, y, z): how far forward the wall may stand there.
export function walls({ out, body, ring, floor, clear }) {
  bulkhead({ out, body, ring });
  sides({ out, body, ring, floor, clear });
}
export function engine({ out, rod, BONE, LOOSE }) {
  out.dim = bay;
  const body = BONE.body, X = [1.772, 1.838], high = 0.686;
  crossbar({ out, body, X, high });
  looms({ out, body, high });
  // The cooler of the air condition, in front of the bar on the left
  block(out.part(body), BRIGHT, [1.856, 1.884], [0.36, 0.52], [-0.345, -0.05], 0.004, { top: 0.002 });
  rise(out.part(body), BRIGHT, over(1.87, 0.52, -0.1975), [0.13, 0.009], [[0, 0, 0, 0.002], [0, 0, 0.01, 0.002], [0.001, 0.001, 0.012, 0.002]], { n: 1 });
  for (const [part, make] of Object.entries({ block: engineBlock, pistons, clutch, camshaft, head: cylinderHead, cover: valveCover, belt: toothedBelt, timing: beltCover, mount: mounting, exhaust, intake, pan: airPan, paper: airPaper, lid: airLid, duct: airDuct, ignition, gearbox, dynamo, radiator, fan, hoses, battery, tank: waterTank, brake, steering })) make(out.part(LOOSE[part]));
  rod([1.8545, high - 0.012, ROD], null, { tip: 1.82, bent: bentRod });
}
