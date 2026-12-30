// The flap for the petrol of the first Proton Saga, on its left side: the round hole in the wing with its rolled edge, the deep bowl behind it with the neck and the cap of the tank, and the flap itself with its folded rim, the stiffener with the catch, the arm on which it swings and the label.
// It follows a photo of a restored one from 1990 with the flap open, see docs/handover/saga.md. There one sees the neck only from the side: that its cap is round with a bar to turn it is not from the photo.
// Only sagaskin.js loads this. Places on the flap are [f, v, d]: so far forward of its middle, so far up, and so deep behind the paint.

import { PAINT, add, clamp01, cross, mix, soft, sub, unit } from './carshapes.js';
import { hardOf, hideOf } from './cabinpaint.js';
import { SHEET } from './sagaboot.js';
import { APART, SOOT, STEEL } from './sagaedge.js';
import { TURN, UP, arcs, dots, loft, panel, pebble, plane, stroke, strap, turned, write } from './shaping.js';

const X = -1.282, Y = 0.816, R = 0.0665, GAP = 0.0023, LIP = 0.0026, N = 72, POCKET = N / 24; // the middle of the flap, how big it is, the gap around it, how far out the edge of the wing begins to roll in, how many corners the circle has, and over how many of them the pocket for the arm goes to each side
const LABEL = hardOf(0xdfe2ea), GREEN = hardOf(0x1f7a38), RUBBER = hideOf(0x101113), CATCH = { ...SHEET, hex: 0x9b9ea1, tint: 0 };
export const HOLE = dots(X, Y, R + GAP + LIP, N); // what is left out of the skin of the wing
// The pin on which the arm turns lies behind the wing in front of the hole. The arm goes down into the bowl and around the edge of the wing: so the open flap stands free in front of it
const PIN = [0.0885, 0.012], WIDE = 1.66;

// The arm from the rim of the flap to its pin: [f, d, half of its width]
const ARM = [[0.0622, 0.0024, 0.0325], [0.0638, 0.0052, 0.0318], [0.0645, 0.01, 0.0285], [0.0646, 0.016, 0.0243], [0.0647, 0.022, 0.0198], [0.0649, 0.0275, 0.0165], [0.0656, 0.0318, 0.0148], [0.0676, 0.0349, 0.0143], [0.071, 0.0364, 0.0142], [0.078, 0.0362, 0.0142], [0.0836, 0.0346, 0.0142], [0.0872, 0.0308, 0.0142], [0.0885, 0.025, 0.0142], [0.0885, 0.012, 0.0142]];
// The rolled edge of the hole, and the bowl: [how far from the middle, how deep, how little light]
const BOWL = [
  [R + GAP + LIP, 0, 0.02], [R + GAP + 0.0012, 0.0003, 0.02], [R + GAP + 0.0004, 0.0011, 0.05], [R + GAP, 0.0024, 0.12], [R + GAP, 0.0062, 0.22], [R + GAP + 0.0008, 0.0072, 0.72], [R + GAP + 0.0022, 0.0078, 0.72], [R + GAP + 0.0028, 0.0088, 0.4],
  [R + GAP + 0.0026, 0.014, 0.3], [R + GAP + 0.0014, 0.022, 0.32], [R + GAP - 0.0012, 0.031, 0.36], [R + GAP - 0.004, 0.0405, 0.42], [R + GAP - 0.0085, 0.0505, 0.48], [R + GAP - 0.0135, 0.0585, 0.54], [R + GAP - 0.0185, 0.0645, 0.6], [R + GAP - 0.024, 0.0675, 0.66], [0, 0.068, 0.7],
], [FROM, TILL] = [7, 11]; // between these rings the arm goes through the front of the bowl, into a pocket behind the wing
// The rim of the flap is folded over: [how far from the middle, how deep, how little light], from its edge to the flat inner side
const RIM = [[R, 0.0008, 0.05], [R - 0.0002, 0.0019, 0.08], [R - 0.0014, 0.0027, 0.12], [R - 0.0035, 0.0027, 0.2], [R - 0.0044, 0.0024, 0.34], [R - 0.005, 0.0013, 0.42], [R - 0.0075, 0.0011, 0.3], [0.045, 0.0011, 0.26], [0.0225, 0.0011, 0.25], [0, 0.0011, 0.25]];

// side(p): where the skin lies there, on the right. look(p): which way it looks
export function petrolOf({ out, side, look, joints, BONE }) {
  const skin = (x, y) => -side([x, y])[2], z0 = skin(X, Y), lean = (skin(X, Y + 0.03) - skin(X, Y - 0.03)) / 0.06, up = unit([0, 1, lean]), slant = (skin(X + 0.03, Y) - skin(X - 0.03, Y)) / 0.06, ahead = unit([1, 0, slant]), inward = unit(cross(ahead, up));
  // Near the paint it follows the round wing, deeper in it is even
  const at = (f, v, d) => { const [x, y] = [X + f, Y + v], even = z0 + slant * f + lean * v; return add([x, y, mix(skin(x, y), even, soft(0.006, 0.026, d))], inward, d); };
  const round = (r, d, n = N) => dots(0, 0, r, n).map(([f, v]) => at(f, v, d)), pen = out.part(BONE.body), before = out.dim, tone = (list) => { let k = 0; return () => list[k++]; };
  const mark = { across: () => APART }; // no light gets there while it is shut, see EDGES in movingcar.js

  // ---- the hole ----
  const front = (i) => i < POCKET || i >= N - POCKET; // the part of the bowl where the pocket is
  // Above it lies in the shade of the wing, below the light falls on it
  out.dim = tone(BOWL.flatMap(([, d, s]) => dots(0, 0, 1, N).map(([, v]) => clamp01(s + (0.3 * v + 0.06) * soft(0.004, 0.02, d)))));
  loft(pen, SHEET, BOWL.map(([r, d]) => round(r, d)), { inside: true, seen: (r, i) => { if (r) return null; const [f, v] = dots(0, 0, R + GAP + LIP, N)[i], [a, b, c] = look([X + f, Y + v]); return [a, b, -c]; }, of: (r, i) => (r >= FROM && r < TILL && front(i) ? null : SHEET), across: (r) => (r < 3 ? Y : APART) });
  const rows = BOWL.slice(FROM, TILL + 1), corner = (s, [r, d]) => [r * Math.cos((POCKET / N) * TURN), s * r * Math.sin((POCKET / N) * TURN), d];
  out.dim = () => 0.86;
  for (const s of [-1, 1]) loft(pen, SHEET, rows.map((row) => { const [f, v, d] = corner(s, row); return [at(f, v, d), at(0.112, v, d)]; }), { closed: false, out: [0, -s, 0], ...mark });
  for (const [row, way] of [[rows[0], 1], [rows.at(-1), -1]]) loft(pen, SHEET, Array.from({ length: POCKET * 2 + 1 }, (_, k) => k - POCKET).map((k) => { const a = (k / N) * TURN; return [at(row[0] * Math.cos(a), row[0] * Math.sin(a), row[1]), at(0.112, row[0] * Math.sin(a), row[1])]; }), { closed: false, out: inward.map((q) => q * way), ...mark });
  pen.look(SHEET, [-1, 1].flatMap((s) => (s < 0 ? rows : [...rows].reverse()).map((row) => { const [, v, d] = corner(s, row); return at(0.112, v, d); })), [-1, 0, 0], rows.concat(rows).map(() => [0.9, APART]));

  // The neck looks a little to the back: around it a boot of rubber with rings, in it the cap
  out.dim = (p) => 0.35 + 0.3 * soft(0.036, 0.07, sub(p, [X, Y, z0]).reduce((s, q, i) => s + q * inward[i], 0));
  const way = unit(add(add([0, 0, 0], inward, -0.96), ahead, -0.28)), foot = at(0.004, 0.002, 0.062);
  turned(pen, RUBBER, foot, way, [[-0.02, 0.0432], [0.006, 0.043], [0.0095, 0.0415], [0.011, 0.0395], [0.011, 0.0375], [0.0096, 0.0362], [0.0096, 0.0348], [0.0122, 0.0338], [0.0134, 0.0322], [0.0128, 0.0306], [0.0104, 0.0298], [0.0092, 0.0285]], 40, 0);
  const right = unit(cross(UP, way)), cap = plane(add(foot, way, 0.0245), right, cross(way, right)), SIDE = 0.0268;
  turned(pen, SOOT, foot, way, [[0.004, SIDE], [0.0205, SIDE], [0.0226, SIDE - 0.0006], [0.024, SIDE - 0.002], [0.0245, SIDE - 0.0042], [0.0245, SIDE - 0.0062], [0.0236, SIDE - 0.0072], [0.0236, 0]], 40, 0);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * TURN, o = add(add(add(foot, way, 0.006), right, Math.cos(a) * SIDE), cross(way, right), Math.sin(a) * SIDE); turned(pen, SOOT, o, way, [[0, 0.0009], [0.0142, 0.0009], [0.0152, 0.0002]], 5, 0); }
  pebble(pen, SOOT, cap, panel(-0.0208, 0.0208, -0.0056, 0.0056, 0.0052, { n: 3 }), [[-0.0012, -0.001], [0, 0.0006], [0.0004, 0.006], [0.0012, 0.0084], [0.0026, 0.0094]]);

  // ---- the flap ----
  // Outside it is painted and lit like the wing around it. Its edge is dark, as if one looked into the gap
  out.part(BONE.flap);
  const seen = (f, v) => { const [a, b, c] = look([X + f, Y + v]); return [a, b, -c]; };
  out.dim = null;
  [0, 0.024, 0.046, R - 0.0009].forEach((far, k, all) => {
    if (k) for (let i = 0; i < N; i++) {
      const place = (r, q) => { const a = (q / N) * TURN; return [Math.cos(a) * r, Math.sin(a) * r, r]; }, draw = (list) => pen.face(PAINT, list.map(([f, v]) => at(f, v, 0)), list.map(([f, v]) => seen(f, v)), list.map(([, v, r]) => [-1.45 * (R - 0.0009 - r) - 1e-5, Y + v]));
      const [a, b, c, d] = [place(all[k - 1], i), place(far, i), place(far, i + 1), place(all[k - 1], i + 1)];
      draw([c, b, a]);
      if (k > 1) draw([d, c, a]);
    }
  });
  const edge = dots(0, 0, 1, N);
  out.dim = tone([0.04, ...RIM.map((r) => r[2])].flatMap((s) => Array(N).fill(s)));
  loft(pen, SHEET, [round(R - 0.0009, 0), ...RIM.map(([r, d]) => round(r, d))], { out: inward, seen: (r, i) => (r > 1 ? null : unit(add(add(add([0, 0, 0], ahead, edge[i][0]), up, edge[i][1]), inward, r ? 0.1 : -1))), ...mark });
  // The inner side as a plane: to its right is the front, from there one reads the label. The wing is round, so long straight edges are cut into short ones
  const cut = (line) => line.flatMap(([f, v], i) => { const [g, w] = line[(i + 1) % line.length], n = Math.ceil(Math.hypot(g - f, w - v) / 0.007); return Array.from({ length: n }, (_, k) => [mix(f, g, k / n), mix(v, w, k / n)]); });
  const on = (f, v, h = 0) => at(f, v, 0.0011 + h);
  on.out = inward;
  out.dim = () => 0.24;
  // The stiffener on its free side: a thin plate with an upright bead
  const far = R - 0.0062, bow = (a, b, n) => Array.from({ length: n + 1 }, (_, k) => { const t = mix(a, b, k / n); return [Math.cos(t) * far, Math.sin(t) * far]; });
  pebble(pen, SHEET, on, cut([[-0.0348, -0.0425], [-0.0348, 0.0425], ...bow(2.18, TURN - 2.18, 18)]), [[0, -0.0002], [0.0001, 0.0007], [0.0006, 0.0011]], mark);
  pebble(pen, SHEET, on, cut(panel(-0.0447, -0.0361, -0.0375, 0.0375, 0.0043, { n: 5 })), [[-0.0012, 0.001], [-0.0003, 0.0014], [0.0004, 0.0026], [0.0012, 0.0036], [0.0024, 0.0043], [0.0036, 0.0045]], mark);
  // The catch: a tongue from the bead to the rim, held by a rivet, and on it a bent plate of steel
  out.dim = () => 0.2;
  strap(pen, SHEET, [[-0.0405, 0.0052], [-0.0475, 0.0054], [-0.0515, 0.0062], [-0.0538, 0.0088], [-0.0546, 0.0118]].map(([f, d]) => at(f, 0, d)), 0.0125, 0.0016, up);
  turned(pen, SHEET, at(-0.0468, 0, 0.0058), inward, [[0, 0.0036], [0.0012, 0.0032], [0.0019, 0.0018], [0.0021, 0]], 14, 0);
  out.dim = () => 0.06;
  pebble(pen, CATCH, plane(at(-0.0586, 0, 0.0112), ahead, up), panel(-0.0046, 0.0046, -0.0107, 0.0107, 0.0014, { n: 2 }), [[0, 0], [0, 0.0012], [0.0004, 0.0016]], { back: true, ...mark });
  // The arm. Its root follows the round rim, then it gets narrower
  const FACE = [-1, -0.985, -0.93, -0.62, -0.31, 0, 0.31, 0.62, 0.93, 0.985, 1], THICK = 0.0009, line = ARM.map(([f, d]) => [f, d]);
  const station = ([f, d, half], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], bent = (v) => (Math.sqrt(Math.max(0, f * f - v * v)) - f) * (1 - soft(0, 0.03, d));
    const one = (k, s) => { const v = k * half, h = THICK * s * (Math.abs(k) === 1 ? 0 : Math.abs(k) > 0.98 ? 0.75 : 1); return add(at(f + bent(v) + n[0] * h, v, 0.02), inward, d + n[1] * h - 0.02); };
    return [...FACE.map((k) => one(k, 1)), ...FACE.slice(1, -1).reverse().map((k) => one(k, -1))];
  };
  out.dim = () => 0.16;
  loft(pen, SHEET, ARM.map(station), mark);
  for (const s of [-1, 1]) pebble(pen, SHEET, on, arcs([[0.0462, s * 0.0315, 0.0018], [0.0562, s * 0.0288, 0.001], [0.0562, s * 0.0352, 0.001], [0.0478, s * 0.0362, 0.002]], 3), [[0, -0.0002], [0.0002, 0.0012], [0.001, 0.0019]], mark); // both corners of the arm, clenched into the rim
  out.dim = () => 0.8;
  turned(pen, STEEL, add(at(PIN[0], -0.0168, 0.02), inward, PIN[1] - 0.02), up, [[0, 0.0028], [0.0336, 0.0028]], 8, true);
  // The label, white with a green line around it. It follows the sheet
  out.dim = () => 0.16;
  const W = 0.0385, H = 0.0091, face = Object.assign((u, v, h = 0) => on(0.0112 + u, 0.0062 + v, 0.0003 + h), { out: inward }), inside = (d) => cut(panel(-W + d, W - d, -H + d, H - d, 0.0006, { n: 1 }));
  loft(pen, LABEL, [-H, -0.0045, 0, 0.0045, H].map((v) => [-W, -W / 2, 0, W / 2, W].map((u) => face(u, v))), { closed: false, out: inward });
  stroke(pen, GREEN, face, 0.0002, inside(0.0012), 0.0006, true);
  write(pen, GREEN, face, 0.0002, -0.0262, 0.0018, 0.0068, '97', 0.0011);
  write(pen, GREEN, face, 0.0002, -0.0142, 0.0004, 0.005, '+', 0.0011);
  write(pen, GREEN, face, 0.0002, 0.0119, 0.0018, 0.0068, 'OKTANA', 0.0011);
  write(pen, GREEN, face, 0.0002, 0.0112, -0.0052, 0.0036, '(OCTANE)', 0.0006);
  out.dim = before;

  const pin = add(at(PIN[0], 0, 0.03), inward, PIN[1] - 0.03);
  joints.flap = { x: pin[0], y: pin[1], z: pin[2], side: -1, axis: up, wide: WIDE };
}
