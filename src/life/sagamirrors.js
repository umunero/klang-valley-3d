// The mirrors of the first Proton Saga for the car whose parts move: the one in the middle of the cabin and those at the front doors. Only sagacabin.js loads this.

import { K, PAINT, add, cross, dot, mix, sub, unit } from './carshapes.js';
import { BEHIND, hardOf, viewOf } from './cabinpaint.js';
import { around } from './sagalight.js';
import { RIGHT, UP, arcs, bar, edge, loft, panel, pebble, plane, shrink, spline, turned } from './shaping.js';

// What carmirrors.js has to know about a glass: the part and the bone it belongs to, its middle, the way out of it, up on it and to the right, as seen by somebody who stands behind it, and how far it reaches from its middle: to the left, right, down and up.
// bent: how much it is curved, as the radius in metres. 0: flat
const glassOf = (part, bone, at, out, over, ring, bent) => { const up = unit(add(over, out, -dot(over, out))), right = unit(cross(out, up)), far = (way) => ring.map((p) => dot(sub(p, at), way)), u = far(right), v = far(up); return { part, bone, at, out, up, right, box: [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)], bent }; };
const BENT = 1.4; // those at the doors. A guess: most cars have between 1.2 and 1.4

const SOOT = hardOf(0x1c1c1e), COATED = hardOf(0x141517), VIEW = viewOf(0x9aa0a4), BLACK = { hex: 0x17181a, kind: K.vinyl };

// The one in the middle: a slim housing with a round back, a thin rim, the glass, a lever for the night, and an arm that hangs from the lining over the windscreen. It is turned so that the driver sees the rear window in it.
const REAR = [-1.19, 1.15, 0];
export function mirror(pen, eye, joints) {
  const c = [0.318, 1.205, 0], way = unit(add(unit(sub(eye, c)), unit(sub(REAR, c)))), right = unit(cross(UP, way)), on = plane(c, right, cross(way, right));
  const form = arcs([[-0.107, -0.028, 0.0165], [0.107, -0.028, 0.0165], [0.115, 0.031, 0.021], [-0.115, 0.031, 0.021]], 6, [5, 1, 5, 1]);
  const { dim } = pen;
  pen.dim = around(c, 0.05);
  const back = [[0, 0, -0.0305], [0.34, 0.3, -0.0302], [0.62, 0.58, -0.0288], [0.82, 0.8, -0.025], [0.94, 0.93, -0.0185], [0.988, 0.985, -0.011], [1, 1, -0.004]].map(([a, b, far]) => form.map(([u, v]) => on(u * a, 0.0015 + (v - 0.0015) * b, far)));
  const rim = [[0, 0.0004], [0.0008, 0.0022], [0.0024, 0.0029], [0.0038, 0.0021], [0.0043, 0.0003]].map(([d, far]) => shrink(form, d).map(([u, v]) => on(u, v, far)));
  loft(pen, SOOT, [...back, ...rim]);
  const glass = shrink(form, 0.0042).map(([u, v]) => on(u, v, 0.0004)), middle = on(0, 0.0015, 0.0004);
  loft(pen, VIEW, [glass, form.map(() => middle)], { out: way });
  joints.mirrors = [glassOf(0, 0, middle, way, cross(way, right), glass, 0)];
  pebble(pen, SOOT, on, panel(-0.0105, 0.0105, -0.0435, -0.02, 0.0045, { n: 3 }), [[0.0012, -0.0135], [0, -0.012], [0, -0.0085], [0.0012, -0.007]], { back: true });
  turned(pen, COATED, on(0, 0.004, -0.0265), way.map((v) => -v), [[0, 0.0135], [0.004, 0.0128], [0.0085, 0.0095], [0.0115, 0.005]], 14, 0);
  bar(pen, COATED, spline([on(0, 0.004, -0.035), [0.3545, 1.236, -0.0115], [0.34, 1.276, -0.004], [0.303, 1.304, 0], [0.285, 1.313, 0]], 3), (i) => 0.0058 + i * 0.0002, { n: 10 });
  pebble(pen, SOOT, plane([0.287, 1.3142, 0], RIGHT, [-0.966, 0.26, 0]), panel(-0.026, 0.026, -0.016, 0.016, 0.009, { n: 4 }), [[0, -0.003], [0, 0.004], ...edge(0.0045, 0.0095)]);
  pen.dim = dim;
}

// Those at the front doors, as measured on photos of a real car: square boxes in the colour of the car on a black foot at the corner of the window. Each is a part that folds.
// inner: the middle of the inner edge of the opening. turn, tilt: how far that is turned towards the driver, and up, radians. more: how much further its inner side comes towards the car at the front. Places on it: along to its outer end, up, and how deep in front of the opening.
const SIDES = [{ s: 1, inner: [0.66, 0.9265, 0.736], turn: 0.29, more: 0.003, way: BEHIND.right }, { s: -1, inner: [0.652, 0.9265, -0.741], turn: 0.4625, more: 0.0145, way: BEHIND.left }], TILT = 0.052, WIDE = 0.166, CUT = 0.44;
const deep = (a) => 0.05 - 0.016 * (a / WIDE); // the box: deeper at its inner end
const rounded = (q) => { const far = Math.min(1, Math.max(0, (q * 0.034 - 0.006) / 0.028)); return 0.018 * (1 - Math.sqrt(1 - far * far)); }; // its outer end goes over into the front
const inside = (q, v, more = 0) => { const t = (q - CUT) / (1 - CUT); return t < 0 ? mix(-0.0045, -0.0075, v) * (q / CUT) : mix(-0.0045 + 0.0085 * t, -0.0075 - 0.0045 * t, v) - more * t; }; // its inner side: v from its lower to its upper edge
// The outline so far to the front, q from 0 to 1, and so much smaller all around. beside: the same at its inner side, where the front has a narrow edge beside the foot
const outline = (q, less = 0, more = 0, beside = less) => {
  const low = -0.0585 + 0.0075 * q + less, high = 0.0585 - 0.006 * q - less, end = rounded(q) + less, r = (v) => Math.max(v - less * 0.7, 0.0015);
  return arcs([[inside(q, 0, more) + beside, low, r(0.005)], [WIDE - end, low + 0.006 - 0.001 * q, r(0.024)], [WIDE + 0.0025 - end, -0.006, 0.4], [WIDE - end, high, r(0.019)], [inside(q, 1, more) + beside, high, r(0.005)]], 4);
};
const door = (x, y) => 0.7305 - 0.0425 * (x - 0.66) - 0.45 * (y - 0.87); // the black corner of the door on which the foot stands

export function doorMirrors({ out, joints, eye, BONE }) {
  const { dim } = out, dark = () => 0, light = () => 9;
  joints.mirror = [0.664, 0.9265, 0.747]; // close to the inner edge of the opening, so that this stays off the door
  SIDES.forEach(({ s, inner, turn, more, way }, i) => {
    const ahead = [Math.cos(turn), 0, Math.sin(turn) * s], along = [-Math.sin(turn), 0, Math.cos(turn) * s], up = unit(add([0, Math.cos(TILT), 0], ahead, Math.sin(TILT))), back = unit(add([0, Math.sin(TILT), 0], ahead, -Math.cos(TILT)));
    const on = (a, b, far) => add(add(add(inner, along, a), up, b), back, -far), opening = outline(0), rim = (less, far) => outline(0, less).map(([a, b]) => on(a, b, far)), last = opening.length - 1;

    // The box: a round lip, the walls, and a front with round edges. Its inner side is painted only as far as the foot
    const pen = out.part(BONE.mirror + i), walls = [[0.14, 0], [0.3, 0], [CUT, 0], [0.56, 0], [0.69, 0], [0.796, 0.0008], [0.889, 0.003, 0.0005], [0.953, 0.0061, 0.0018], [0.988, 0.0094, 0.0034], [1, 0.013, 0.0058]]; // 13 mm round to the front
    const shell = [...[[0.0034, 0.0018], [0.003, 0.0005], [0.002, -0.0002], [0.0009, 0.0003], [0.0002, 0.0013], [0, 0.0028]].map(([less, far]) => rim(less, far)), ...walls.map(([q, less, beside]) => outline(q, less, more, beside ?? 0).map(([a, b]) => on(a, b, q * deep(a))))];
    shell.push(outline(1, 0.022, more).map(([a, b]) => on(a, b, deep(a) + 0.0008)), opening.map(() => on(0.07, -0.002, deep(0.07) + 0.0014)));
    // The front is a little round all over: each place on it looks where that takes it, or its paint would show the rays that run to its middle
    const flat = shell.length - 3, bulge = (r, k) => { if (r < flat) return null; const d = sub(shell[r][k], on(0.07, -0.002, deep(0.07))); return unit(add(add(add(add([0, 0, 0], back, -1), along, 0.016 / WIDE), along, dot(d, along) * 1.4), up, dot(d, up) * 1.8)); };
    out.dim = light;
    loft(pen, PAINT, shell, { seen: bulge, of: (r, k) => (k === last && r >= 8 && r < 15 ? BLACK : PAINT) });
    out.dim = dark;
    // What holds the glass lies in a dark hollow, and it is turned a little more than the box, so that the driver sees the road behind in it
    loft(pen, BLACK, [rim(0.0034, 0.0018), rim(0.0037, 0.005), rim(0.0044, 0.016), opening.map(() => on(WIDE / 2, 0, 0.016))], { out: back });
    const c = on(WIDE / 2, 0, 0.0075), look = unit(add(unit(sub([eye.x, eye.y, eye.z], c)), unit(way))), plate = (less, high) => outline(0, less).map(([a, b]) => { const p = on(a, b, 0.0075); return add(add(p, back, dot(sub(c, p), look) / dot(back, look)), look, high); });
    loft(pen, BLACK, [plate(0.0082, -0.003), plate(0.0078, 0), plate(0.0081, 0.0009), plate(0.0087, 0.0012), plate(0.0094, 0.0009), plate(0.0098, -0.0002)], { out: look });
    out.dim = null;
    const glass = plate(0.0096, 0);
    loft(pen, VIEW, [glass, opening.map(() => c)], { out: look });
    joints.mirrors.splice(i, 0, glassOf(BONE.mirror + i, BONE.mirror + i, c, look, up, glass, BENT)); // the right one, the left one, and then that of the cabin
    out.dim = dark;
    // The arm on which it folds: it turns in the foot, and one sees it only when the mirror is folded
    const start = Math.atan2(Math.sin(turn) * 0.03 - 0.0065 - more * 0.26 + Math.abs(inner[2]) - joints.mirror[2], Math.cos(turn) * 0.03 + inner[0] - joints.mirror[0]), bend = [8, -10, -28, -48, -68].map((g) => start + (g * Math.PI) / 180);
    loft(pen, BLACK, [bend[0], ...bend, bend.at(-1)].map((g, k) => arcs([[0.0195, -0.013, 0.003], [0.0285, -0.013, 0.003], [0.0285, 0.013, 0.003], [0.0195, 0.013, 0.003]], 1).map(([r, h]) => (k && k < 6 ? [joints.mirror[0] + Math.cos(g) * r, inner[1] + h, (joints.mirror[2] + Math.sin(g) * r) * s] : [joints.mirror[0] + Math.cos(g) * 0.024, inner[1], (joints.mirror[2] + Math.sin(g) * 0.024) * s]))));

    // The foot: wide on the corner of the door, and as high as the box where they meet
    const foot = out.part(BONE.door + i), wide = arcs([[0.664, 0.846, 0.008], [0.728, 0.846, 0.008], [0.72, 0.913, 0.012], [0.669, 0.94, 0.012]], 4).map(([x, y]) => [x, y, (door(x, y) - 0.002) * s]);
    const meet = arcs([[0.0236, -0.0535, 0.007], [0.0468, -0.0505, 0.009], [0.0468, 0.0512, 0.009], [0.0236, 0.0542, 0.007]], 4).map(([far, b]) => [inside(far / 0.05, (b + 0.055) / 0.105, more) - 0.0017, b, far]), ends = meet.map(([a, b, far]) => on(a, b, far));
    const rows = [0, 0.05, 0.13, 0.26, 0.45, 0.7, 0.94].map((t) => wide.map((p, k) => { const q = ends[k], fast = t ** 0.42; return [mix(p[0], q[0], fast), mix(p[1], q[1], fast), mix(p[2], q[2], t)]; }));
    const small = shrink(meet.map(([, b, far]) => [far, b]), 0.0016), c2 = meet.reduce((v, p) => add(v, p, 1 / meet.length), [0, 0, 0]);
    loft(foot, BLACK, [...rows, meet.map(([a], k) => on(a, small[k][1], small[k][0])), meet.map(() => on(...c2))]);
  });
  out.dim = dim;
}
