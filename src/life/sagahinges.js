// What holds the doors of the first Proton Saga, and what they shut into: the hook on the pillar with the lock in the edge of the door, both halves of the hinges, the strap that stops an open door, and the cable that goes into it.
// It follows photos of a restored one from 1990. Two of them show the pillar between the doors from two sides, so all that is on it could be measured in three directions, see docs/handover/saga.md. Not seen there: the hinges of the front door, they are like those of the rear one.
// Only sagaedge.js and sagaframe.js load this. Places are those of the car: x forward, y up, z to the right. All is drawn for the right side, and mirrored for the left one.

import { K, add, cross, dot, mix, mix3, soft, sub, unit } from './carshapes.js';
import { hardOf } from './cabinpaint.js';
import { ZINC } from './outsidepaint.js';
import { SHEET } from './sagaboot.js';
import { AHEAD, LEFT, RIGHT, TURN, UP, arcs, bar, filled, flat, loft, pebble, plane, shrink, spline, strap, turned } from './shaping.js';

const cast = (hex) => ({ hex, kind: K.cast }), DARK = cast(0x232527), INK = cast(0x20262c), ALLOY = cast(0x8f9190), GILT = { ...ZINC, hex: 0xd0a45a }, AMBER = hardOf(0xa67a35), RUST = cast(0x4a3a2c), CREAM = hardOf(0xe0dccb);
export const SOOT = hardOf(0x131415), BLACK = hardOf(0x08090a), STEEL = cast(0x7f8285);
// The sheet metal at the edges of the doors is dark while its door is shut, and has its own shade when it is open: this second number tells the shader so, see EDGES in movingcar.js
export const APART = -9;
const sheet = { across: () => APART };

// A screw with a cross in its head
export function screw(pen, o, way, r, out, mat = STEEL) {
  const { dim } = out;
  out.dim = () => 0.16;
  turned(pen, mat, o, way, [[-0.0006, r], [r * 0.16, r * 0.98], [r * 0.4, r * 0.74], [r * 0.5, r * 0.4], [r * 0.52, 0]], 14, 0);
  const up = Math.abs(way[1]) > 0.8 ? AHEAD : UP, face = plane(add(o, way, r * 0.53), cross(up, way), up);
  for (const [w, h] of [[0.52, 0.11], [0.11, 0.52]]) flat(pen, BLACK, face, 0.0001, [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [u * r, v * r]));
  out.dim = dim;
}
// A bolt with a washer under its head. fine: one that is seen from near by
function bolt(pen, o, way, out, fine = true) {
  out.dim = () => 0.1;
  turned(pen, STEEL, o, way, [[0, 0.0084], [0.0013, 0.0082], [0.0014, 0.0068]], fine ? 14 : 8, 0);
  if (fine) turned(pen, STEEL, o, way, [[0.0013, 0.0073], [0.0029, 0.0071], [0.003, 0.006]], 12, 0);
  turned(pen, STEEL, o, way, [[0.0014, 0.0066, true], [0.0078, 0.0066, true], [0.0088, 0.0056], [0.0086, 0.004], [0.0076, 0.0035], [0.0076, 0]], 6, 0);
}

// ---------- the hook ----------

// Half as long and as wide as its plate is, how far its two screws are from its middle, and how full its ends are
const OVAL = { long: 0.032, wide: 0.018, at: 0.0192, full: 2.35 };
// Around a screw: in which direction, how far it is from there to the edge of the plate, or to the line through its middle where the half of the other screw begins, and 1 where that is its edge
const HALF = (() => {
  const { long, wide, at, full } = OVAL, low = Math.atan2(-at, wide), over = (u, v) => Math.abs(u / wide) ** full + Math.abs(v / long) ** full > 1;
  const edge = (a) => { let [near, far] = [0, 0.05]; for (let k = 0; k < 30; k++) { const m = (near + far) / 2; if (over(Math.cos(a) * m, at + Math.sin(a) * m)) far = m; else near = m; } return near; };
  return [
    ...Array.from({ length: 15 }, (_, k) => { const a = mix(low, Math.PI - low, k / 14); return [a, edge(a), 1]; }),
    ...Array.from({ length: 4 }, (_, k) => { const a = mix(Math.PI - low, TURN + low, (k + 1) / 5); return [a, -at / Math.sin(a), 0]; }),
  ];
})();

// Both hooks, in front of the front and of the rear door's lock: the middle of the plate on the sheet, which way that looks, seen from the side, and how much it looks out of the car, and how far above that middle the loop is. The sheet is flat there
export const HOOKS = [{ o: [-0.1445, 0.6065, 0.7205], look: [0.987, 0.162], out: 0.298, high: 0.0035 }, { o: [-1.0508, 0.8034, 0.714], look: [0.86, 0.51], out: 0.2, high: 0.002 }];
// The loop: how thick, and how far it stands out. Where its middle is, and which way it points: on the front one straight ahead, also where the plate does not quite look there
const LOOP = { thick: 0.0029, far: [0.029, 0.0268] }, loopOf = (i) => { const { o, look: [a, b], high } = HOOKS[i]; return { mid: add(o, [-b, a, 0], high), legs: i ? unit([a, b, 0]) : AHEAD }; };

// An oval plate, pressed so that it stands higher between two round hollows, a dark screw in each of them, and a black loop with golden collars at its feet
export function hook(pen, i, out) {
  const { o, look: [a, b], out: far, high } = HOOKS[i], { mid, legs } = loopOf(i), way = unit([a, b, far]), along = [-b, a, 0];
  const { dim } = out, across = unit(cross(along, way)), face = plane(o, across, along);
  const level = (a, r) => 0.0021 + 0.0019 * soft(0.0116, 0.0148, r) * soft(-0.3, 0.3, -Math.sin(a)), at = (side, a, r, h) => face(Math.cos(a) * r, side * (OVAL.at + Math.sin(a) * r), h);
  // Under the loop and beside the screws less light gets in
  out.dim = (p) => { const q = sub(p, o), u = dot(q, across), v = dot(q, along); return 0.46 * (1 - soft(-0.018, 0.004, v)) + 0.16 * soft(-0.004, 0.014, u) + 0.4 * Math.exp(-(((v - high + 0.001) / 0.0048) ** 2)) + 0.3 * Math.exp(-(((Math.hypot(u, Math.abs(v) - OVAL.at) - 0.0098) / 0.0022) ** 2)); };
  for (const side of [1, -1]) loft(pen, ZINC, [0.0074, 0.0098, 0.0122, 0.015, 1].map((far) => HALF.map(([a, d, edge]) => { const r = Math.min(far, d - 0.0008 * edge); return at(side, a, r, level(a, r)); })), { out: way, across: (r) => [0, 0.15, 0.8, 0.3, 0.7][r] });
  const rim = (less, low) => [1, -1].flatMap((side) => { const list = HALF.filter((q) => q[2]).map(([a, d]) => at(side, a, d - less, low === null ? -0.002 : level(a, d - less) - low)); return side > 0 ? list : list.reverse().slice(1, -1); });
  loft(pen, ZINC, [rim(0.0008, 0), rim(0, 0.0009), rim(0, null)], { across: (r) => [0.7, 0.95, 1][r] });
  for (const [side, turn] of [[1, 0.35], [-1, 0.95]]) {
    const at2 = face(0, side * OVAL.at, 0.0021), [c, s] = [Math.cos(turn), Math.sin(turn)], u = add(across.map((v) => v * c), along, s), v = cross(way, u), teeth = plane(at2, u, v);
    out.dim = () => 0.25;
    pebble(pen, INK, teeth, Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * TURN, r = k % 2 ? 0.0085 : 0.0076; return [Math.cos(a) * r, Math.sin(a) * r]; }), [[0, -0.0004], [0, 0.0006], [0.0004, 0.0009]], { lid: false });
    out.dim = () => 0.12;
    turned(pen, INK, at2, way, [[0.0004, 0.0068], [0.0016, 0.0067], [0.0026, 0.0057], [0.0031, 0.0041], [0.0032, 0]], 16, 0);
    out.dim = () => 0.05;
    for (const [mat, high2, more] of [[STEEL, 0.0033, 0.00035], [BLACK, 0.0034, 0]]) for (const [w, h] of [[0.0034 + more, 0.0007 + more], [0.0007 + more, 0.0034 + more]]) flat(pen, mat, teeth, high2, [[-w, -h], [w, -h], [w, h], [-w, h]]);
  }
  const side = unit(add(across, legs, -dot(across, legs))), feet = [-1, 1].map((s) => sub(face(s * 0.0122, high, 0.003), mid)), [[a0, l0], [a1, l1]] = feet.map((p) => [dot(p, side), dot(p, legs)]);
  const line = arcs([[a0, l0], [a0, LOOP.far[i], 0.0088], [a1, LOOP.far[i], 0.0088], [a1, l1]], 5).map(([a, l]) => add(add(mid, side, a), legs, l));
  out.dim = () => 0.2;
  bar(pen, SOOT, line, LOOP.thick, { n: 9 });
  out.dim = () => 0.04;
  for (const [a, l] of [[a0, l0], [a1, l1]]) turned(pen, GILT, add(add(mid, side, a), legs, l), legs, [[-0.0035, 0.005], [0.0016, 0.0049], [0.0027, 0.0041], [0.0029, 0.0029]], 12, 0);
  out.dim = dim;
}

// ---------- the lock ----------

// The slot in the edge of the door: dark inside, a block of plastic in which a groove is left for the hook, and the black claw that closes around that. a, b: the rings of the sheet above and below it. i: which door
export function latch(pen, a, b, out, i) {
  const back = (ring) => [ring[12][0], ring[12][1], ring[8][2]], [A, B] = [back(a), back(b)], way = unit(sub(a[8], A)), down = unit(sub(b[8], a[8])), up = unit(sub(A, B)), deep = a[8][2] - a[12][2];
  out.dim = () => 0.62;
  pen.look(DARK, [a[8], b[8], B, A], LEFT);
  pen.look(DARK, [A, B, b[12], a[12]], way);
  // The two cut edges of the sheet are light, behind them it is dark
  for (const [ring, corner, to] of [[a, A, down], [b, B, down.map((v) => -v)]]) pen.look(SHEET, [ring[8], ring[9], ring[10], ring[11], ring[12], corner], to, [0.6, 0.3, 0.3, 0.3, 0.3, 0.7].map((v) => [v, APART]));
  // From the end near the board to the wall, and up from its middle
  const o = mix3(A, B, 0.5), long = Math.min(...[[a, A], [b, B]].map(([ring, q]) => dot(sub(ring[8], q), way))), half = Math.hypot(...sub(A, B)) / 2, face = plane(o, way, sub(up, way.map((v) => v * dot(up, way)))), block = i ? CREAM : AMBER;
  const piece = (mat, pts, h, shade) => { out.dim = () => shade; pebble(pen, mat, face, pts, [[0, 0], [0, h - 0.001], [0.0008, h]]); };
  // The loop comes in from the wall as far as tip, between low and high: there all is left free for it
  const { mid, legs } = loopOf(i), upright = unit(sub(up, way.map((v) => v * dot(up, way)))), tipAt = add(mid, legs, LOOP.far[i] + LOOP.thick), spot2 = (p) => { const q = sub(p, o); return [dot(q, way), dot(q, upright)]; }, [tip, y0] = spot2(tipAt), y1 = spot2(add(tipAt, legs, tip - long))[1], room = LOOP.thick + 0.0011;
  const [foot, top, end, under, over, step] = [-half + 0.0006, half - 0.0006, long - 0.0065, Math.min(y0, y1) - room, Math.max(y0, y1) + room, tip - 0.0015];
  piece(block, [[0.0006, foot], [end, foot], [end, under - 0.0014], [step, under - 0.001], [step - 0.002, 0.0002], [0.0006, 0.0006]], deep - 0.0085, 0.2);
  piece(i ? BLACK : block, [[0.0006, 0.001], [step - 0.002, 0.001], [step - 0.002, top], [0.0006, top]], deep - 0.018, 0.62);
  // The claw is open and waits for the hook: a jaw above and one below its groove
  piece(BLACK, arcs([[step, over, 0.001], [end * 0.98, over, 0.001], [end * 0.98, top, 0.0006], [step, top, 0.0006]], 2), deep - 0.0135, 0.55);
  piece(BLACK, [[step + 0.001, under - 0.001], [end * 0.96, under - 0.0014], [end * 0.94, under], [step + 0.0018, under]], deep - 0.0115, 0.55);
  // The steel plate behind the wall has the same opening
  for (const [from, to] of [[foot, under - 0.001], [over + 0.001, top]]) if (to > from) piece(RUST, [[end + 0.0012, from], [end + 0.0038, from], [end + 0.0038, to], [end + 0.0012, to]], deep - 0.0045, 0.15);
  // Its corners are round at the end near the board
  out.dim = () => 0.1;
  for (const [ring, to] of [[a, down], [b, down.map((v) => -v)]]) { const c = add(ring[12], LEFT, 0.0002), round = Array.from({ length: 5 }, (_, k) => { const t = (k / 4) * (Math.PI / 2); return add(add(c, way, 0.0036 * (1 - Math.sin(t))), to, 0.0036 * (1 - Math.cos(t))); }); for (let k = 1; k < 5; k++) pen.look(SHEET, [c, round[k - 1], round[k]], LEFT, [0.1, 0.1, 0.1].map((v) => [v, APART])); }
  // Three screws hold it on the wall
  const wallOut = unit(cross(sub(a[8], b[8]), sub(a[9], a[8]))), out2 = dot(wallOut, way) > 0 ? wallOut : wallOut.map((v) => -v), spot = (t, h) => add(mix3(mix3(a[7], b[7], t), mix3(a[9], b[9], t), h), out2, 0.0003);
  for (const [t, h] of [[-0.55, 0.62], [1.5, 0.72], [1.62, 0.36]]) screw(pen, spot(t, h), out2, 0.0052, out);
}

// ---------- the hinges ----------

// Where the doors turn, see joints.doors in carparts.js. All hinges are listed for the right rear door: from there to the front door it is so far
export const AXES = [{ x: 0.8145, z: 0.745 }, { x: -0.198, z: 0.77 }];
const PIN = AXES[1], moved = (i, k) => (i ? [0, 0, 0] : [AXES[0].x - PIN.x, k ? -0.004 : -0.005, AXES[0].z - PIN.z]), THICK = 0.0026;
// The half on the pillar is one pressed plate, z: how far out it lies. Its upper and its lower rim are bent out, and run on as two arms to the pin: places x, y from the corner in front back to where the arm begins, and how far out the rim goes there.
// arms: how high both arms are. side: the edge in front. bolts, rib: a pressed channel, from its round end back, and how wide it is. hole: one more, without a bolt
const PLATES = [
  {
    z: 0.7258, arms: [0.7845, 0.74], bolts: [[-0.1562, 0.7827], [-0.1552, 0.7265]], rib: [-0.1492, 0.7567, 0.011],
    top: [[-0.1447, 0.7925, 0.004], [-0.1462, 0.7985, 0.0055], [-0.1515, 0.8012, 0.0075], [-0.1605, 0.8025, 0.009], [-0.1662, 0.8, 0.0105], [-0.1705, 0.7935, 0.0125], [-0.1745, 0.787, 0.0155]],
    low: [[-0.1475, 0.7177, 0.0045], [-0.152, 0.7152, 0.008], [-0.162, 0.715, 0.0088], [-0.168, 0.718, 0.0095], [-0.1715, 0.726, 0.0115], [-0.1742, 0.735, 0.0155], [-0.178, 0.7394, 0.0185]],
    side: [[-0.1475, 0.7177], [-0.1456, 0.7266], [-0.1425, 0.7441], [-0.1414, 0.7561], [-0.1412, 0.7697], [-0.1447, 0.7925]],
  },
  {
    z: 0.7328, arms: [0.4715, 0.435], bolts: [[-0.1572, 0.4752], [-0.1638, 0.4186]], rib: [-0.1512, 0.4508, 0.0084], hole: [-0.1337, 0.4493],
    top: [[-0.129, 0.487, 0.0035], [-0.1312, 0.4925, 0.005], [-0.137, 0.4947, 0.0068], [-0.148, 0.4955, 0.0082], [-0.164, 0.496, 0.0094], [-0.1708, 0.4935, 0.0105], [-0.1765, 0.4855, 0.0125], [-0.1812, 0.4765, 0.0155]],
    low: [[-0.1341, 0.4072, 0.0045], [-0.1385, 0.405, 0.0085], [-0.148, 0.406, 0.0105], [-0.159, 0.4072, 0.0115], [-0.168, 0.4105, 0.012], [-0.1732, 0.419, 0.0135], [-0.1778, 0.429, 0.0165], [-0.1822, 0.4342, 0.019]],
    side: [[-0.1341, 0.4072], [-0.1324, 0.4132], [-0.1212, 0.4295], [-0.12, 0.4557], [-0.1204, 0.4728], [-0.129, 0.487]],
  },
];
// An arm, seen from above: how far from the pin to the front, and from where to where it reaches out there
const ARM = [[0.0122, -0.0245, -0.004], [0.0072, -0.0175, 0.0062], [0, -0.0105, 0.0095], [-0.0065, -0.007, 0.0072], [-0.0095, -0.003, 0.003]];

// The half that is bolted to the pillar. i: which door, k: 0 the upper one, 1 the lower one
export function pillarHinge(pen, i, k, out) {
  const { z, arms, bolts, rib, hole, top, low, side } = PLATES[k], by = moved(i, k), at = (x, y, far) => [x + by[0], y + by[1], far + by[2]], ways = (line, s) => line.map((_, n) => { const [a, b] = [line[Math.max(n - 1, 0)], line[Math.min(n + 1, line.length - 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [((a[1] - b[1]) / l) * s, ((b[0] - a[0]) / l) * s, 0]; });
  out.dim = () => 0.1;
  for (const [rim, y, s] of [[top, arms[0], -1], [low, arms[1], 1]]) {
    const line = [...rim.map(([x, h, far], n) => [x, h, n < rim.length - 1 ? z : z + 0.004, z + far]), ...ARM.map(([ahead, a, b]) => [PIN.x + ahead, y, PIN.z + a, PIN.z + b])], n = ways(line, s), e = 0.0007;
    const row = ([x, h], r, places) => places.map(([off, far]) => at(x + n[r][0] * off, h + n[r][1] * off, far));
    loft(pen, SHEET, line.map((p, r) => row(p, r, [[0, p[2]], [0, p[3] - e], [e, p[3]], [THICK - e, p[3]], [THICK, p[3] - e], [THICK, p[2]]])), {
      ...sheet, closed: false, seen: (r, q) => unit(add(RIGHT.map((v) => v * [0, 0.35, 1, 1, 0.35, 0][q]), n[r], [-1, -1, -0.35, 0.35, 1, 1][q])),
    });
    loft(pen, SHEET, line.map((p, r) => row(p, r, [[0, p[2]], [THICK, p[2]]])).slice(rim.length - 1), { ...sheet, closed: false, out: LEFT }); // its edge towards the middle of the car, where it does not lie on the pillar
  }
  // The plate between both rims, with the edge that one sees in front
  const back = [top, low].map((rim) => rim.at(-1));
  filled(pen, SHEET, [...side, ...top.slice(1), ...[...low].reverse().slice(0, -1)].map(([x, y]) => at(x, y, z)), RIGHT);
  loft(pen, SHEET, [[0.0007, 0.0004], [0, -0.0004], [0, -0.0032]].map(([less, far]) => side.map(([x, y]) => at(x - less, y, z + far))), { ...sheet, closed: false, out: AHEAD });
  const [x, y, half] = rib, end = Math.min(...back.map((p) => p[0])) - 0.002, arch = [[-1, 0], [-0.93, 0.36], [-0.66, 0.78], [0, 1], [0.66, 0.78], [0.93, 0.36], [1, 0]];
  loft(pen, SHEET, [[0, 0.02], [0.0011, 0.42], [0.0036, 0.73], [0.0085, 0.95], [0.014, 1], [x - end, 1.03]].map(([far, big]) => arch.map(([v, h]) => at(x - far, y + v * half * big, z + 0.0002 + h * 0.0062 * Math.min(1, big)))), { ...sheet, closed: false, out: RIGHT });
  for (const [bx, by2] of bolts) bolt(pen, at(bx, by2, z), RIGHT, out, !!i);
  if (hole) {
    out.dim = () => 0.1;
    const o = at(hole[0], hole[1], z);
    turned(pen, SHEET, o, RIGHT, [[-0.0002, 0.0064], [0.0004, 0.0058], [0.0002, 0.0052]], 14, 0);
    out.dim = () => 0.7;
    turned(pen, DARK, o, RIGHT, [[0.0003, 0.0053], [0.0003, 0]], 14, 0);
  }
  out.dim = () => 0.14;
  const head = [[-0.0004, 0.0076], [0.0009, 0.0072], [0.0016, 0.0048], [0.0018, 0]];
  turned(pen, SHEET, at(PIN.x, arms[0] + THICK, PIN.z), UP, head, i ? 14 : 10, 0);
  turned(pen, SHEET, at(PIN.x, arms[1] - THICK, PIN.z), [0, -1, 0], head, 10, 0);
  turned(pen, STEEL, at(PIN.x, arms[1], PIN.z), UP, [[0, 0.0045], [arms[0] - arms[1], 0.0045]], 8, 0);
}

// The half that goes with the door: a pressed box around the pin between both arms, and a plate with two bolts on the wall of the door. wallAt: where that is, at a height and so far out
const BOX = [[-0.206, 0.7762], [-0.1905, 0.7772], [-0.1808, 0.7766], [-0.1785, 0.775], [-0.1714, 0.7684], [-0.17, 0.766], [-0.171, 0.7636], [-0.1722, 0.7602], [-0.1706, 0.754], [-0.1735, 0.7482], [-0.18, 0.7465], [-0.19, 0.749], [-0.206, 0.753]];
export function doorHinge(pen, i, k, wallAt, out) {
  const { arms: [high, low] } = PLATES[k], by = moved(i, k), at = (x, y, far) => [x + by[0], y + by[1], far + by[2]], [top, foot] = [high - 0.0005, low + 0.0005];
  out.dim = () => 0.12;
  const rings = [[0.0024, top], [0.0007, top - 0.0008], [0, top - 0.0028], [0, foot + 0.0028], [0.002, foot]].map(([less, y]) => shrink(BOX, less).map(([x, far]) => at(x, y, far)));
  loft(pen, SHEET, rings, sheet);
  filled(pen, SHEET, rings[0], UP); filled(pen, SHEET, rings.at(-1), [0, -1, 0]);
  const half = 0.048, y = (high + low) / 2 + by[1] - (k ? 0 : 0.008), far = PIN.z - 0.0115 + by[2], middle = wallAt(y, far), face = plane(middle, LEFT, UP); // the upper one lies a little lower, where the door is wide enough for it
  out.dim = () => 0.2;
  pebble(pen, SHEET, face, arcs([[-0.012, -half, 0.006], [0.012, -half, 0.006], [0.012, half, 0.006], [-0.012, half, 0.006]], 3), [[0, -0.003], [0, 0.0022], [0.0008, 0.003]], sheet);
  for (const s of [-1, 1]) bolt(pen, face(0, s * (half - 0.0095), 0.003), AHEAD, out, false);
}

// ---------- the strap and the cable ----------

// The strap stops an open door. It is held by a small bracket with an upright pin on the back of the pillar. It is drawn where it is when the door is open: while it is shut all but its beginning lies inside the door.
// o: the middle of the bracket on the sheet, way: which way that looks, to: where it goes into the open door
export function stopStrap(pen, o, way, to, out) {
  const u = unit(cross(UP, way)), face = plane(o, u, UP);
  out.dim = () => 0.3;
  pebble(pen, ALLOY, face, [[-0.0158, -0.0086], [0.0158, -0.0086], [0.0158, 0.0086], [-0.0158, 0.0086]], [[0, -0.003], [0, 0.0012]]);
  // From its upper and its lower edge the same sheet runs out to the pin, and gets narrower there
  const bow = arcs([[-0.0158, 0], [-0.015, 0.0045, 0.003], [-0.0075, 0.0178, 0.0055], [0.0075, 0.0178, 0.0055], [0.015, 0.0045, 0.003], [0.0158, 0]], 3);
  for (const v of [-0.0086, 0.0068]) { const pts = bow.map(([a, h]) => face(a, v, h)), over = pts.map((p) => add(p, UP, 0.0018)); filled(pen, ALLOY, over, UP); filled(pen, ALLOY, pts, [0, -1, 0]); loft(pen, ALLOY, [over, pts], { closed: false, out: way }); }
  turned(pen, STEEL, face(0, -0.0135, 0.0085), UP, [[0, 0.0022], [0.0008, 0.0031], [0.0225, 0.0031], [0.0233, 0.0046], [0.0245, 0.004], [0.0249, 0]], 9, -1);
  out.dim = () => 0.3;
  const from = face(0, 0, 0.0085), dir = unit(sub(to, from)), side = cross(UP, dir), eye = Array.from({ length: 7 }, (_, k) => { const t = mix(0.36, 1.64, k / 6) * Math.PI; return add(add(from, dir, Math.cos(t) * 0.0056), side, Math.sin(t) * 0.0056); });
  strap(pen, SOOT, eye, 0.0125, 0.0032, UP);
  strap(pen, SOOT, [add(from, dir, 0.0045), mix3(from, to, 0.5), add(to, dir, 0.009)], 0.0145, 0.0058, UP); // not longer, or it comes through the paint of the shut door
}

// The cable to the lights and switches of the door, in a rubber hose. It leaves the pillar through a thick ring, runs down along the line around which the door turns, and there its other half goes on with the door
const RING = Array.from({ length: 18 }, (_, k) => { const t = (k / 18) * TURN, [a, b] = [Math.cos(t) * 0.0213, Math.sin(t) * 0.0185], turn = -0.5; return [a * Math.cos(turn) - b * Math.sin(turn), a * Math.sin(turn) + b * Math.cos(turn)]; });
const HOSE = [[-0.166, 0.6735, 0.735], [-0.1685, 0.6692, 0.7465], [-0.1755, 0.6575, 0.7585], [-0.1855, 0.638, 0.7665], [-0.1945, 0.613, 0.7696], [-0.198, 0.588, 0.77]], TAIL = [[-0.198, 0.588, 0.77], [-0.1985, 0.566, 0.7698], [-0.2015, 0.546, 0.7678], [-0.2065, 0.531, 0.764], [-0.2125, 0.522, 0.7595]];
export function cable(pen, i, way, out) {
  const by = moved(i, 0), at = (p) => add(p, by), face = plane(at([-0.1695, 0.6775, 0.7362]), unit(sub(AHEAD, way.map((v) => v * way[0]))), UP);
  out.dim = () => 0.2;
  pebble(pen, SOOT, face, RING, [[0, -0.004], [0, 0.0022], [0.0016, 0.005], [0.0045, 0.0062], [0.0075, 0.0046], [0.0092, 0.0005]], { lid: BLACK });
  bar(pen, SOOT, spline(HOSE, 3).map(at), 0.0044, { n: 7 });
}
export function cableEnd(pen, i, wallAt, out) {
  const by = moved(i, 0), end = add(TAIL[3], by), o = wallAt(end[1], end[2]), face = plane(o, LEFT, UP);
  out.dim = () => 0.2;
  pebble(pen, SOOT, face, Array.from({ length: 12 }, (_, k) => [Math.cos((k / 12) * TURN) * 0.0105, Math.sin((k / 12) * TURN) * 0.0135]), [[0, -0.002], [0, 0.0018], [0.0018, 0.0036], [0.005, 0.0044]]);
  bar(pen, SOOT, spline(TAIL, 3).map((p) => add(p, by)), 0.0044, { n: 7 });
}
