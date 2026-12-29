// What one only sees on the first Proton Saga when a door, the bonnet or the boot is open: the small things in the cabin, the linings of the doors, the engine and the boot.
// Only carparts.js loads this, for the page that shows one car whose parts move. The city never does, so nothing here makes it heavier.
//
// Nobody measured any of it, see docs/handover/saga.md: it is how such a car was built then, made to fit into the room that the body leaves.

import { CARPET, COCOA, CREAM, FAWN, GLOSSY, K, Pen, SHADED, SOOT, TWEED, add, clamp01, cross, dot, eased, mix, sagaDim, soft, sub, unit } from './carshapes.js';

const cast = (hex) => ({ hex, kind: K.cast }), soot = (hex) => ({ hex, kind: K.vinyl }), cloth = (hex) => ({ hex, kind: K.weave });
const IRON = cast(0x55585a), ALU = cast(0x8a8e8f), BRIGHT = cast(0xaeb1b1), COATED = cast(0x141516), RUST = cast(0x857a6c), BRASS = cast(0xa08a4a);
const RUBBER = soot(0x1b1c1d), BOTTLE = soot(0xc3c5b6), WHITE = soot(0xd6d6cf), YELLOW = soot(0xc79a1c), RED = soot(0x9c2018), BLUE = soot(0x27477d), AMBER = soot(0xb8691c), GREEN = soot(0x3d7a3c);
const RIBS = cloth(0x44464a), BOARD = soot(0x57483a);
const MARKS = { hex: 0xe8ecdf, kind: K.lit }, DISPLAY = { hex: 0xa9c070, kind: K.lit }; // they shine at night while the lamps are on

// ---------- how little light gets to a place ----------

const bay = ([, y], [, up]) => clamp01(0.05 + 0.75 * (1 - soft(0.36, 0.78, y)) - 0.35 * Math.min(0, up));
const trunk = ([x, y], [, up]) => clamp01(0.06 + 0.38 * (1 - soft(0.42, 0.95, y)) + 0.36 * soft(-1.5, -1, x) - 0.3 * Math.min(0, up));
const under = () => 0.32; // the inner sides of bonnet and boot lid
const door = ([, y]) => 0.06 + 0.42 * (1 - soft(0.3, 0.9, y));

// ---------- tools ----------

const TURN = Math.PI * 2, UP = [0, 1, 0], RIGHT = [0, 0, 1], LEFT = [0, 0, -1], AHEAD = [1, 0, 0];

// Draws for the right side, and the mirror image for the left one.
class Twin extends Pen {
  constructor(out, right, left = right) {
    super();
    Object.assign(this, { out, right, left });
  }

  face(mat, pts, n = null, uv = null) {
    const flip = ([x, y, z]) => [x, y, -z];
    this.out.part(this.right).face(mat, pts, n, uv);
    this.out.part(this.left).face(mat, pts.map(flip).reverse(), n && (Array.isArray(n[0]) ? n.map(flip).reverse() : flip(n)), uv && [...uv].reverse());
    return this;
  }
}

// Places on a flat piece: so far to its right, up, and out towards the eye
const plane = (o, right, up) => {
  const r = unit(right), u = unit(up), out = cross(r, u);
  return Object.assign((a, b, c = 0) => add(add(add(o, r, a), u, b), out, c), { out });
};
const flat = (pen, mat, on, far, pts) => pen.look(mat, pts.map(([u, v]) => on(u, v, far)), on.out);
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const dots = (u, v, r, n) => Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * TURN) * r, v + Math.sin((i / n) * TURN) * r]);
const hoop = (pen, mat, on, far, u, v, r0, r1, n) => {
  const [a, b] = [dots(u, v, r0, n), dots(u, v, r1, n)];
  for (let i = 0; i < n; i++) flat(pen, mat, on, far, [a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]]);
};

// Something turned: places along a way, [how far, how thick, 1 with a sharp edge there]. Going out it looks back, going in it looks ahead. cap: 1 closes its far end, -1 its near one.
function turned(pen, mat, from, way, line, n = 12, cap = 1) {
  const w = unit(way), u = unit(cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : UP, w)), v = cross(w, u);
  const out = (i) => { const t = ((i % n) / n) * TURN; return add(add([0, 0, 0], u, Math.cos(t)), v, Math.sin(t)); }, at = ([d, r], i) => add(add(from, w, d), out(i), r);
  const dirs = line.slice(1).map(([d, r], i) => unit([line[i][1] - r, d - line[i][0], 0]));
  const bent = (k, piece) => (line[k][2] || !dirs[k - 1] || !dirs[k] ? dirs[piece] : unit(add(dirs[k - 1], dirs[k])));
  for (let k = 1; k < line.length; k++) for (let i = 0; i < n; i++) {
    const corners = [[k - 1, i], [k - 1, i + 1], [k, i + 1], [k, i]].filter(([j, e]) => line[j][1] > 1e-6 || e === i), pts = corners.map(([j, e]) => at(line[j], e));
    const ns = corners.map(([j, e]) => { const [along, away] = bent(j, k - 1); return add(add([0, 0, 0], w, along), out(e), away); });
    const turn = dot(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), ns.reduce((s, q) => add(s, q), [0, 0, 0])) < 0;
    pen.face(mat, turn ? pts.reverse() : pts, turn ? ns.reverse() : ns);
  }
  const lid = (k, to) => pen.look(mat, Array.from({ length: n }, (_, i) => at(line.at(k), i)), to);
  if (cap === 1 || cap === true) lid(-1, w);
  if (cap === -1 || cap === true) lid(0, w.map((q) => -q));
}
const bolt = (pen, mat, from, way, r, high) => turned(pen, mat, from, way, [[0, r], [high, r]], 6);

// A line through some places, bent smoothly
const curve = (p, between) => p.slice(1).flatMap((b, i) => {
  const a = p[i], z = p[i - 1] ?? add(add(a, a), b, -1), c = p[i + 2] ?? add(add(b, b), a, -1);
  return Array.from({ length: between }, (_, k) => {
    const t = (k + 1) / between;
    return [0, 1, 2].map((q) => 0.5 * (2 * a[q] + (b[q] - z[q]) * t + (2 * z[q] - 5 * a[q] + 4 * b[q] - c[q]) * t * t + (3 * a[q] - z[q] - 3 * b[q] + c[q]) * t * t * t));
  });
});
// A hose or a cable through some places. r: how thick, or a function that says it for each ring. wide: wider than high by so much
function hose(pen, mat, r, places, { n = 6, between = 3, caps = false, wide = 1 } = {}) {
  const line = [places[0], ...curve(places, between)];
  let u = null;
  pen.skin(mat, line.map((p, i) => {
    const w = unit(sub(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)]));
    u = unit(u ? add(u, w, -dot(u, w)) : cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : UP, w));
    const v = cross(w, u), thick = typeof r === 'function' ? r(i) : r;
    return Array.from({ length: n }, (_, k) => { const t = ((k + 0.5) / n) * TURN; return add(add(p, u, Math.cos(t) * thick * wide), v, Math.sin(t) * thick); });
  }), { caps });
}
// Something with round edges that stands: how far from back to front, from below to above, from left to right. top: how much its upper edge is rounded
function block(pen, mat, [x0, x1], [y0, y1], [z0, z1], r = 0.01, { top = r, base = false, slim = 0 } = {}) {
  const ring = (y, d) => eased([[x0 + d, z0 + d, r], [x1 - d, z0 + d, r], [x1 - d, z1 - d, r], [x0 + d, z1 - d, r]]).map(([x, z]) => [x, y, z]);
  pen.skin(mat, [ring(y0, slim), ring(y1 - top, 0), ring(y1, top)], { caps: base ? true : 1 });
}
// The same outline [x, y, how round] from z0 to z1. caps: 1 closes the right end, -1 the left one
const slab = (pen, mat, ring, z0, z1, caps = true) => pen.skin(mat, [z0, z1].map((z) => eased(ring).map(([x, y]) => [x, y, z])), { caps });

// ---------- the cabin ----------

function cabin({ out, ways, joints, spec, on, BONE }) {
  out.dim = sagaDim;
  const pen = out.part(BONE.body), twin = new Twin(out, BONE.body), { wall } = ways, sz = spec.seatZ, hub = joints.wheel, z = wall(0.6), floor = 0.3;

  // The instruments: two round ones with marks and a needle, small lamps between them
  const dial = plane([0.6175, 0.845, sz], [0, 0, 1], [-0.012, 0.11, 0]);
  for (const s of [-1, 1]) {
    const u = s * 0.079;
    flat(pen, SOOT, dial, 0.001, dots(u, 0, 0.049, 18));
    hoop(pen, MARKS, dial, 0.002, u, 0, 0.0475, 0.0455, 18);
    for (let i = 0; i <= 8; i++) { const t = (225 - i * 33.75) * (Math.PI / 180), [c, k] = [Math.cos(t), Math.sin(t)], w = 0.0011, long = i % 2 ? 0.0365 : 0.034; flat(pen, MARKS, dial, 0.002, [[long, -w], [0.042, -w], [0.042, w], [long, w]].map(([a, b]) => [u + c * a - k * b, k * a + c * b])); }
    const t = (s < 0 ? 215 : 150) * (Math.PI / 180), [c, k] = [Math.cos(t), Math.sin(t)];
    flat(pen, AMBER, dial, 0.003, [[-0.008, -0.0016], [0.036, -0.0006], [0.036, 0.0006], [-0.008, 0.0016]].map(([a, b]) => [u + c * a - k * b, k * a + c * b]));
    flat(pen, GLOSSY, dial, 0.004, dots(u, 0, 0.0065, 8));
  }
  for (const [i, mat] of [RED, AMBER, GREEN, BLUE].entries()) flat(pen, mat, dial, 0.0015, rect(-0.007, 0.007, 0.022 - i * 0.016, 0.03 - i * 0.016));

  // Slats in the vents
  const vent = plane([0.577, 0.7745, 0], [0, 0, 1], [-0.026, 0.055, 0]);
  for (const [a, b] of [[-0.112, -0.006], [0.006, 0.112], [-z + 0.025, -z + 0.125], [z - 0.125, z - 0.025]]) {
    for (let i = 0; i < 4; i++) { const v = -0.0165 + i * 0.011, [p, q] = [[a + 0.003, v], [b - 0.003, v]]; pen.look(COCOA, [vent(...p, 0.0025), vent(...q, 0.0025), vent(q[0], q[1] + 0.0045, 0.0052), vent(p[0], p[1] + 0.0045, 0.0052)], [-0.7, 0.7, 0]); }
    flat(pen, COCOA, vent, 0.0055, rect((a + b) / 2 - 0.003, (a + b) / 2 + 0.003, -0.012, 0.012));
  }
  // The levers of the heater, the radio with its two knobs, the ashtray
  const stack = plane([0.599, 0.646, 0], [0, 0, 1], [-0.026, 0.192, 0]), knob = (u, v, r, high, mat = SOOT) => turned(pen, mat, stack(u, v), stack.out, [[0, r], [high, r * 0.92, 1]], 9);
  for (const [i, u] of [-0.06, 0.03, 0.075].entries()) {
    const v = 0.075 - i * 0.0135;
    flat(pen, soot(0x6d6e6a), stack, 0.003, rect(-0.098, 0.098, v, v + 0.0018));
    pen.skin(SOOT, [0.002, 0.012].map((w) => rect(u - 0.009, u + 0.009, v - 0.004, v + 0.006).map(([a, b]) => stack(a, b, w))));
  }
  for (const s of [-1, 1]) knob(s * 0.077, 0.002, 0.0105, 0.016);
  flat(pen, DISPLAY, stack, 0.003, rect(-0.052, 0.052, 0.008, 0.02));
  flat(pen, soot(0x050505), stack, 0.003, rect(-0.052, 0.052, -0.012, -0.002));
  for (let i = 0; i < 5; i++) flat(pen, BRIGHT, stack, 0.003, rect(-0.05 + i * 0.021, -0.034 + i * 0.021, -0.0215, -0.0155));
  flat(pen, soot(0x2c2c2d), stack, 0.004, rect(-0.066, 0.066, -0.077, -0.042));
  pen.skin(BRIGHT, [0.004, 0.009].map((w) => rect(-0.03, 0.03, -0.0475, -0.044).map(([a, b]) => stack(a, b, w))));

  // The lid of the glove box with its lock
  const box = plane([0.631, 0.606, (-z - 0.14) / 2], [0, 0, 1], [-0.048, 0.122, 0]), half = (z - 0.14) / 2 - 0.03;
  flat(pen, soot(0x0c0b0a), box, 0.0008, rect(-half - 0.004, half + 0.004, -0.05, 0.05));
  flat(pen, COCOA, box, 0.0024, rect(-half, half, -0.0465, 0.0465));
  pen.skin(SOOT, [0.002, 0.009].map((w) => rect(-0.03, 0.03, 0.024, 0.04).map(([a, b]) => box(a, b, w))));

  // Left of the steering column a round switch and a row of buttons, on it two levers
  const lower = plane([0.647, 0.6565, 0], [0, 0, 1], [-0.042, 0.163, 0]);
  turned(pen, SOOT, lower(0.185, 0.045), lower.out, [[0, 0.021], [0.004, 0.021, 1], [0.004, 0.015], [0.018, 0.0135, 1]], 12);
  flat(pen, WHITE, lower, 0.0185, rect(0.1842, 0.1858, 0.048, 0.058));
  for (let i = 0; i < 3; i++) {
    pen.skin(SOOT, [0.001, 0.007].map((w) => rect(0.166, 0.204, 0.005 - i * 0.021, 0.021 - i * 0.021).map(([a, b]) => lower(a, b, w))));
    flat(pen, [AMBER, WHITE, GREEN][i], lower, 0.0075, rect(0.17, 0.176, 0.011 - i * 0.021, 0.015 - i * 0.021));
  }
  for (const s of [-1, 1]) hose(pen, SOOT, (i) => (i > 1 ? 0.0065 : 0.005), [add(hub, [0.06, -0.012, s * 0.035]), add(hub, [0.045, 0.004, s * 0.095]), add(hub, [0.035, 0.016, s * 0.158])], { n: 5, between: 1, caps: 1 });
  turned(pen, SOOT, add(hub, [0.03, -0.012, 0]), [0.9, -0.43, 0], [[0, 0.047], [0.11, 0.05, 1]], 10, -1);

  // Between the seats: the tunnel, the gear lever in its bellows, the hand brake
  pen.skin(CARPET, [-0.7, 0.28].map((x) => [[-0.13, 0.301], [-0.085, 0.345], [0.085, 0.345], [0.13, 0.301]].map(([w, y]) => [x, y, w])), { caps: 1, closed: false });
  block(pen, COCOA, [0.24, 0.72], [floor, 0.405], [-0.095, 0.095], 0.022);
  turned(pen, SOOT, [0.37, 0.404, 0], [-0.12, 1, 0], [[0, 0.056], [0.014, 0.05], [0.022, 0.036], [0.034, 0.034], [0.044, 0.021], [0.056, 0.019], [0.072, 0.01]], 10, 0);
  pen.tube(BRIGHT, [0.362, 0.47, 0], [0.34, 0.625, 0], 0.0055, 0.0055, 6, false);
  turned(pen, SOOT, [0.3425, 0.61, 0], [-0.14, 1, 0], [[0, 0.01], [0.012, 0.02], [0.034, 0.023], [0.047, 0.016]], 10);
  block(pen, COCOA, [-0.2, 0.17], [0.34, 0.362], [-0.045, 0.045], 0.02, { top: 0.008 });
  hose(pen, BRIGHT, 0.009, [[-0.13, 0.36, 0], [-0.03, 0.405, 0], [0.04, 0.432, 0]], { between: 1 });
  hose(pen, SOOT, (i) => [0.012, 0.0155, 0.0145, 0.012][i], [[0.02, 0.425, 0], [0.05, 0.436, 0], [0.12, 0.46, 0], [0.145, 0.469, 0]], { n: 8, between: 1, caps: true });
  pen.tube(BRIGHT, [0.145, 0.469, 0], [0.155, 0.472, 0], 0.006, 0.006, 6, 1);
  // The pedals and the mats
  for (const [w, wide, y] of [[-0.12, 0.028, 0.43], [0, 0.034, 0.43], [0.115, 0.022, 0.4]]) {
    const pad = plane([0.69, y, sz + w], [0, 0, 1], [0.45, 0.9, 0]), tall = w > 0.1 ? 0.055 : 0.026;
    pen.skin(RUBBER, [0, 0.009].map((far) => rect(-wide, wide, -tall, tall).map(([a, b]) => pad(a, b, far))));
    hose(pen, COATED, 0.007, [[0.7, y, sz + w], [0.74, y + 0.09, sz + w], [0.755, 0.6, sz + w]], { n: 4, between: 1 });
  }
  for (const s of [-1, 1]) pen.look(RIBS, [[0.24, 0.305, s * 0.15], [0.72, 0.305, s * 0.15], [0.72, 0.305, s * 0.57], [0.24, 0.305, s * 0.57]], UP);

  // The belts on the pillars and their buckles, a grip over three doors, the lamp in the roof
  const post = (y) => [-0.19, y, Math.min(on([-0.19, y])[2] - 0.062, wall(-0.19) - 0.012)], strap = [1.16, 1.03, 0.9, 0.62, 0.36].map(post);
  for (let i = 1; i < strap.length; i++) twin.look(SOOT, [add(strap[i - 1], [-0.023, 0, 0]), add(strap[i - 1], [0.023, 0, 0]), add(strap[i], [0.023, 0, 0]), add(strap[i], [-0.023, 0, 0])], [0, 0, -1]);
  const high = strap[0], tongue = post(0.78);
  twin.box(COATED, high[0] - 0.026, high[0] + 0.026, high[1] - 0.004, high[1] + 0.012, high[2] - 0.007, high[2] + 0.02, 'xXyYz');
  twin.box(BRIGHT, tongue[0] - 0.03, tongue[0] + 0.03, 0.745, 0.8, tongue[2] - 0.007, tongue[2] - 0.001, 'xXyYz');
  twin.box(SOOT, -0.235, -0.145, 0.3, 0.4, 0.61, 0.65, 'xXYz');
  for (const s of [-1, 1]) {
    pen.tube(COATED, [-0.03, 0.33, s * 0.088], [0.0, 0.43, s * 0.094], 0.006, 0.006, 4, false);
    block(pen, SOOT, [-0.018, 0.022], [0.42, 0.475], [s * 0.094 - 0.012, s * 0.094 + 0.012], 0.006);
    flat(pen, RED, plane([0.002, 0.4755, s * 0.094], [1, 0, 0], [0, 0, -1]), 0, rect(-0.011, 0.011, -0.006, 0.006));
  }
  // Its ends are in the lining of the roof, right above the door
  const grip = (x, s) => { const at = (dx, down, inside) => [x + dx, 1.2968 - 0.0192 * (x - 0.02) - down, s * (0.4608 - 0.0125 * (x - 0.02) - inside)]; hose(pen, CREAM, 0.008, [at(-0.085, 0, 0), at(-0.07, 0.021, 0.013), at(0.07, 0.021, 0.013), at(0.085, 0, 0)], { n: 6, between: 1 }); };
  grip(0.02, -1);
  for (const s of [-1, 1]) grip(-0.5, s);
  pen.skin(CREAM, [[1.312, 0], [1.3, 0.004], [1.296, 0.012]].map(([y, d]) => rect(-0.2 + d, -0.1 - d, -0.05 + d, 0.05 - d).map(([x, w]) => [x, y, w])), { caps: false });
  pen.look(WHITE, rect(-0.188, -0.112, -0.038, 0.038).map(([x, w]) => [x, 1.296, w]), [0, -1, 0]);
}

// The ends of the dashboard, seen with a door open: behind it the wall to the engine
function ends({ both, body, fire, ground, y1, z1, dz }) {
  both(body, SOOT, [[0.795, ground, dz], [fire, ground, z1], [fire, y1, z1], [0.795, y1, dz]], [0, 0, 1]);
}

// The lining of a door: a panel of cloth in the middle, an arm rest, the handle, the crank for the window, a loudspeaker in front.
const CARDS = [
  { cloth: [-0.115, 0.735, 0.585, 0.795], rest: [0.0, 0.42, 0.65], handle: 0.6, crank: [0.55, 0.655], low: [-0.115, 0.76, 0.355, 0.5], voice: [0.665, 0.45] },
  { cloth: [-0.985, -0.235, 0.7, 0.815], rest: [-0.8, -0.42, 0.695], handle: -0.33, crank: [-0.33, 0.655], low: [-0.655, -0.225, 0.36, 0.5], voice: null },
];
function card({ out, bone, i, belt, wall }) {
  out.dim = door;
  const pen = new Twin(out, bone, bone + 1), { cloth: [a, b, y0, y1], rest: [r0, r1, ry], handle, crank: [cx, cy], low, voice } = CARDS[i], at = (x, y, w = 0) => [x, y, wall(x) - w];
  // Pieces that stand off by w and have slanting edges. The lining bends a little, so they are cut along the car.
  const panel = (mat, x0, x1, low0, top0, w, edge, cuts = 4) => {
    for (let k = 0; k < cuts; k++) {
      const [p, q] = [k, k + 1].map((n) => mix(x0 + edge, x1 - edge, n / cuts)), [po, qo] = [k ? p : x0, k + 1 < cuts ? q : x1];
      pen.look(mat, [at(p, low0 + edge, w), at(q, low0 + edge, w), at(q, top0 - edge, w), at(p, top0 - edge, w)], [0, 0, -1]);
      pen.look(FAWN, [at(po, low0), at(qo, low0), at(q, low0 + edge, w), at(p, low0 + edge, w)], [0, -1, -1]);
      pen.look(FAWN, [at(p, top0 - edge, w), at(q, top0 - edge, w), at(qo, top0), at(po, top0)], [0, 1, -1]);
    }
    pen.look(FAWN, [at(x0, low0), at(x0 + edge, low0 + edge, w), at(x0 + edge, top0 - edge, w), at(x0, top0)], [-1, 0, -1]);
    pen.look(FAWN, [at(x1, low0), at(x1 - edge, low0 + edge, w), at(x1 - edge, top0 - edge, w), at(x1, top0)], [1, 0, -1]);
  };
  panel(TWEED, a, b, y0, y1, 0.009, 0.012);
  panel(CARPET, low[0], low[1], low[2], low[3], 0.005, 0.006, 3);
  // The arm rest, thickest where the hand pulls the door shut
  pen.skin(COCOA, [[r0, 0.4], [r0 + 0.035, 0.95], [r1 - 0.05, 0.9], [r1, 0.3]].map(([x, k]) => [[0, 0.03], [-0.6, 0.032], [-0.95, 0.022], [-1, 0.0], [-0.85, -0.022], [0, -0.04]].map(([w, y]) => at(x, ry + y * (0.55 + 0.45 * k), -w * 0.056 * k + (w ? 0 : -0.002)))), { caps: true });
  // The handle in its hollow
  const hollow = belt(handle) - 0.078;
  pen.skin(SOOT, [[0.052, 0.021, 0], [0.047, 0.017, 0.007]].map(([w, h, far]) => rect(-w, w, -h, h).map(([u, v]) => at(handle + u, hollow + v, far))), { caps: 1 });
  pen.skin(BRIGHT, [[0.03, 0.007, 0.012], [0.012, 0.0085, 0.016], [-0.034, 0.0075, 0.013]].map(([u, h, w]) => [[-1, 0], [0, 1], [1, 0], [0, -1]].map(([e, f]) => at(handle + u, hollow + e * h, w + f * 0.0035))));
  // The crank: a round foot, a bent arm and a knob that turns
  const foot = at(cx, cy, 0.008), turnedOut = [0, 0, -1];
  turned(pen, SOOT, foot, turnedOut, [[0, 0.029], [0.005, 0.025], [0.02, 0.013]], 10);
  hose(pen, BRIGHT, 0.0062, [add(foot, [0, 0, -0.018]), add(foot, [-0.045, -0.02, -0.026]), add(foot, [-0.092, -0.028, -0.026])], { n: 5, between: 1, caps: 1 });
  turned(pen, SOOT, add(foot, [-0.088, -0.0275, -0.03]), turnedOut, [[0, 0.0095], [0.02, 0.0115], [0.026, 0.0075]], 7);
  // The button of the lock on the upper edge
  const lock = i ? -0.93 : -0.08;
  pen.tube(SOOT, [lock, belt(lock) - 0.004, wall(lock) + 0.012], [lock, belt(lock) + 0.03, wall(lock) + 0.012], 0.0045, 0.006, 6, 1);
  if (voice) {
    turned(pen, SOOT, at(...voice, 0.004), turnedOut, [[0, 0.066], [0.007, 0.06, 1], [0.003, 0.05]], 14, 0);
    flat(pen, RIBS, plane(at(...voice, 0.0065), [-1, 0, 0], UP), 0, dots(0, 0, 0.0505, 14));
  }
  out.dim = sagaDim;
}

// ---------- under the bonnet ----------

// The bulkhead. The panel below the windscreen ends in a box that hangs over the bay; under it the wall stands further back.
function scuttle({ both, body, ring }) {
  const edge = ring.slice(0, 4), low = 0.8, back = 0.862, down = (p, y) => [p[0], y, p[2]], far = (p, y) => [Math.min(p[0], back), y, p[2]];
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = [edge[i - 1], edge[i]];
    both(body, SHADED, [a, b, down(b, low), down(a, low)], [1, 0, b[0] < a[0] ? 0.5 : 0]);
    both(body, SHADED, [down(a, low), down(b, low), far(b, low), far(a, low)], [0, -1, 0]);
  }
  const w = edge.at(-1)[2];
  both(body, SHADED, [[back, 0.3, 0], [back, 0.3, w], [back, 0.56, w], [back, 0.56, 0]], [1, 0, 0]);
  both(body, SHADED, [[back, 0.56, 0], [back, 0.56, w], [back, low, w], [back, low, 0]], [1, 0, 0]);
}

// The engine stands across the car, its belts on the right, the gearbox on the left: 1.3 litres, one camshaft, a carburettor with a round air cleaner on it.
function engine({ out, joints, roof, bar, rod, BONE }) {
  out.dim = bay;
  const pen = out.part(BONE.body), twin = new Twin(out, BONE.body);

  // Block, head, the black cover of the valves with its two nuts and the cap for the oil
  block(pen, IRON, [1.235, 1.43], [0.3, 0.57], [-0.14, 0.29], 0.015);
  for (let i = 0; i < 4; i++) turned(pen, IRON, [1.428, 0.47, -0.08 + i * 0.1], AHEAD, [[0, 0.022], [0.008, 0.02]], 8);
  block(pen, ALU, [1.225, 1.428], [0.565, 0.674], [-0.145, 0.3], 0.012);
  block(pen, COATED, [1.257, 1.418], [0.67, 0.684], [-0.135, 0.303], 0.03, { top: 0.003 });
  block(pen, COATED, [1.27, 1.406], [0.68, 0.738], [-0.122, 0.29], 0.036, { top: 0.022 });
  for (const z of [-0.055, 0.12]) turned(pen, BRIGHT, [1.35, 0.737, z], UP, [[0, 0.016], [0.004, 0.0155, 1], [0.004, 0.0085], [0.014, 0.008, 1]], 8);
  turned(pen, SOOT, [1.348, 0.736, 0.225], UP, [[0, 0.031], [0.011, 0.031], [0.016, 0.027, 1], [0.016, 0.014], [0.025, 0.012]], 12);
  for (let i = 0; i < 6; i++) bolt(pen, BRIGHT, [1.4125, 0.683, -0.11 + i * 0.078], UP, 0.0055, 0.006);
  hose(pen, YELLOW, 0.0035, [[1.45, 0.6, 0.262], [1.452, 0.7, 0.262], [1.447, 0.722, 0.262], [1.436, 0.722, 0.262], [1.432, 0.708, 0.262]], { n: 4, between: 1 });

  // The cover of the timing belt, and in front of it the pulleys with their belt
  slab(pen, SOOT, [[1.25, 0.31, 0.02], [1.46, 0.31, 0.02], [1.435, 0.52, 0.05], [1.415, 0.72, 0.055], [1.262, 0.72, 0.055], [1.24, 0.52, 0.05]], 0.3, 0.352, 1);
  for (const [x, y] of [[1.29, 0.69], [1.39, 0.69], [1.268, 0.54], [1.415, 0.54]]) bolt(pen, BRIGHT, [x, y, 0.352], RIGHT, 0.0055, 0.005);
  const wheels = [[1.34, 0.39, 0.062], [1.395, 0.53, 0.05], [1.545, 0.52, 0.032]];
  for (const [x, y, r] of wheels) turned(pen, IRON, [x, y, 0.35], RIGHT, [[0, r], [0.022, r, 1], [0.022, r * 0.8, 1], [0.012, r * 0.66]], 10);
  const all = wheels.flatMap(([x, y, r]) => dots(x, y, r + 0.004, 12)).sort((p, q) => p[0] - q[0] || p[1] - q[1]), hull = [];
  for (const list of [all, [...all].reverse()]) { const from = hull.length; for (const p of list) { while (hull.length > from + 1) { const [a, b] = hull.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break; hull.pop(); } hull.push(p); } hull.pop(); }
  pen.skin(RUBBER, [0.357, 0.367].map((z) => hull.map(([x, y]) => [x, y, z])), { caps: false });

  // The alternator in front on the right
  turned(pen, ALU, [1.545, 0.52, 0.175], RIGHT, [[0, 0.034], [0.018, 0.056], [0.05, 0.061, 1], [0.05, 0.056, 1], [0.085, 0.056, 1], [0.085, 0.061, 1], [0.12, 0.06], [0.142, 0.036], [0.175, 0.014]], 12, -1);
  slab(pen, IRON, [[1.44, 0.6, 0.012], [1.56, 0.6, 0.012], [1.562, 0.57, 0.01], [1.44, 0.565, 0.01]], 0.29, 0.303);

  // Exhaust: four short pipes that go below a pressed shield
  for (const z of [-0.075, 0.025, 0.125, 0.225]) hose(pen, RUST, 0.019, [[1.424, 0.6, z], [1.455, 0.6, z], [1.49, 0.575, z]], { n: 7, between: 1 });
  const shield = eased([[1.448, 0.612, 0], [1.475, 0.632, 0.014], [1.55, 0.606, 0.03], [1.572, 0.47, 0.01], [1.566, 0.44, 0]]);
  pen.skin(RUST, [-0.135, -0.125, 0.14, 0.15].map((z, i) => shield.map(([x, y]) => [mix(1.5, x, i % 3 ? 1 : 0.92), mix(0.44, y, i % 3 ? 1 : 0.95), z])), { caps: false, closed: false });
  for (const [x, y, z] of [[1.512, 0.622, -0.08], [1.512, 0.622, 0.09]]) turned(pen, BRIGHT, [x, y - 0.002, z], [0.34, 1, 0], [[0, 0.011], [0.003, 0.011, 1], [0.003, 0.006], [0.01, 0.006, 1]], 7);

  // The distributor at the left end of the head. From it a lead runs to each plug, and one to the coil.
  const spark = [1.335, 0.655, -0.145];
  turned(pen, ALU, spark, LEFT, [[0, 0.03], [0.02, 0.036], [0.058, 0.038, 1]], 12, 0);
  turned(pen, soot(0x2a1d15), add(spark, [0, 0, -0.056]), LEFT, [[0, 0.043], [0.022, 0.042], [0.036, 0.03, 1]], 12);
  const socket = (i) => add(spark, [Math.cos(i * 1.57 + 0.6) * 0.022, Math.sin(i * 1.57 + 0.6) * 0.022, -0.092]);
  for (let i = 0; i < 5; i++) turned(pen, soot(0x2a1d15), i < 4 ? socket(i) : add(spark, [0, 0, -0.092]), LEFT, [[0, 0.008], [0.017, 0.007, 1]], 6);
  for (const [i, z] of [-0.09, 0.01, 0.11, 0.21].entries()) {
    const y = 0.7 + i * 0.007, x = 1.436 + (i % 2) * 0.009;
    turned(pen, RUBBER, [1.42, 0.642, z], [0.5, 0.86, 0], [[0, 0.0095], [0.036, 0.009], [0.044, 0.006]], 6, 0);
    hose(pen, RUBBER, 0.0042, [[1.44, 0.676, z], [1.449, 0.692, z - 0.01], [x + 0.004, y, z - 0.04], ...(i ? [[x, y, -0.13]] : []), [x - 0.012, y + 0.006, -0.185], [1.408, y + 0.002, -0.24], add(socket(i), [0.036, 0.012, -0.046]), add(socket(i), [0.007, 0.002, -0.048]), add(socket(i), [0, 0, -0.016])], { n: 5, between: 1 });
  }
  const coil = [1.02, 0.722, -0.53];
  turned(pen, COATED, coil, AHEAD, [[0, 0.024], [0.004, 0.027], [0.09, 0.027, 1]], 12, -1);
  turned(pen, SOOT, add(coil, [0.09, 0, 0]), AHEAD, [[0, 0.027], [0.012, 0.024], [0.02, 0.01], [0.036, 0.009, 1]], 12);
  turned(pen, BRIGHT, add(coil, [0.036, 0, 0]), AHEAD, [[0, 0.0285, 1], [0.022, 0.0285, 1]], 12, 0);
  pen.box(BRIGHT, 1.056, 1.078, 0.672, 0.698, -0.548, -0.512, 'xXzZ');
  hose(pen, RUBBER, 0.0045, [add(coil, [0.12, 0, 0]), [1.2, 0.75, -0.47], [1.29, 0.735, -0.33], add(spark, [0, 0.01, -0.145]), add(spark, [0, 0, -0.105])], { n: 5, between: 2 });

  // Behind the engine the inlet pipes and the carburettor, on it the round air cleaner with its snout
  for (const z of [-0.09, 0.01, 0.11, 0.21]) hose(pen, ALU, 0.021, [[1.232, 0.625, z], [1.2, 0.625, z], [1.165, 0.6, mix(z, 0.06, 0.45)]], { n: 7, between: 1 });
  block(pen, ALU, [1.1, 1.215], [0.57, 0.735], [0.005, 0.13], 0.014);
  const pan = [1.158, 0.742, 0.075];
  turned(pen, COATED, pan, UP, [[0, 0.09, 1], [0, 0.128], [0.01, 0.139], [0.036, 0.14, 1], [0.036, 0.146, 1], [0.044, 0.145], [0.05, 0.126], [0.046, 0.112], [0.0465, 0.05], [0.052, 0.036], [0.052, 0]], 22, 0);
  turned(pen, BRIGHT, add(pan, [0, 0.052, 0]), UP, [[0, 0.015], [0.002, 0.0145, 1], [0.002, 0.007], [0.013, 0.0055, 1]], 8);
  for (const s of [-1, 1]) for (const way of [-1, 1]) pen.look(BRIGHT, [[0.004, 0.056], [0.02, 0.063], [0.019, 0.074], [0.004, 0.066]].map(([d, y]) => add(pan, [s * d * 0.6, y, s * d * 0.8])), [way * 0.8, 0, -way * 0.6]);
  for (let i = 0; i < 4; i++) { const t = i * 1.57 + 0.5, way = [Math.cos(t), 0, Math.sin(t)], clip = plane(add(add(pan, way, 0.1405), [0, 0.022, 0]), cross(UP, way), UP); pen.skin(BRIGHT, [0, 0.004].map((far) => rect(-0.0075, 0.0075, -0.012, 0.024).map(([a, b]) => clip(a, b, far + (b > 0 ? 0.005 : 0))))); }
  flat(pen, soot(0x9aa3a8), plane(add(pan, [0.02, 0.0472, -0.082]), [0, 0, 1], AHEAD.map((v) => -v)), 0, rect(-0.036, 0.036, -0.013, 0.013));
  const snout = [[1.14, 0.768, -0.02], [1.15, 0.764, -0.13], [1.2, 0.752, -0.27], [1.31, 0.735, -0.345], [1.42, 0.717, -0.36], [1.515, 0.702, -0.36]];
  hose(pen, COATED, (i) => (i > 9 ? 0.0235 : 0.0195), snout, { n: 9, between: 2, wide: 1.5 });
  hose(pen, soot(0x050505), 0.022, [[1.514, 0.7025, -0.36], [1.5145, 0.7024, -0.36]], { n: 9, between: 1, wide: 1.45, caps: 1 });
  turned(pen, COATED, [1.3, 0.752, -0.342], [0.05, 1, 0.1], [[0, 0.018], [0.006, 0.022], [0.014, 0.021], [0.018, 0.008]], 10);
  hose(pen, cast(0xa9a79f), (i) => (i % 2 ? 0.0165 : 0.0195), [[1.45, 0.697, -0.35], [1.47, 0.63, -0.335], [1.5, 0.578, -0.25], [1.505, 0.565, -0.13]], { n: 7, between: 4 });
  hose(pen, RUBBER, 0.0085, [[1.29, 0.725, 0.2], [1.28, 0.757, 0.195], [1.262, 0.768, 0.165]], { n: 6, between: 2 });

  // The gearbox on the left, with the cable of the clutch and the starter in front of it
  turned(pen, ALU, [1.33, 0.44, -0.14], LEFT, [[0, 0.15], [0.02, 0.15], [0.09, 0.118], [0.11, 0.1, 1], [0.24, 0.092], [0.252, 0.07, 1]], 14);
  for (let i = 0; i < 5; i++) { const t = 0.5 + i * 0.55; bolt(pen, BRIGHT, [1.33 + Math.cos(t) * 0.137, 0.44 + Math.sin(t) * 0.137, -0.16], LEFT, 0.007, 0.012); }
  turned(pen, COATED, [1.49, 0.41, -0.12], LEFT, [[0, 0.036], [0.13, 0.036, 1], [0.13, 0.02], [0.14, 0.018, 1]], 10);

  // Radiator, fan and hoses. Its upper hose ends in the housing on the left of the head
  const { x: front, by, half } = bar(), top = Math.min(by - 0.006, 0.664), w = 0.31;
  pen.box(RIBS, front - 0.05, front - 0.012, 0.32, top - 0.03, -w, w, 'x');
  for (const s of [-1, 1]) block(pen, COATED, [front - 0.056, front - 0.008], [0.32, top - 0.004], [s * w - 0.012, s * w + 0.012], 0.004);
  block(pen, COATED, [front - 0.06, front - 0.006], [top - 0.034, top], [-w, w], 0.01);
  turned(pen, BRIGHT, [front - 0.034, top - 0.002, 0.17], UP, [[0, 0.018], [0.004, 0.0245], [0.011, 0.0245, 1], [0.011, 0.012], [0.015, 0.01]], 12);
  const fan = [front - 0.062, 0.485, 0.03];
  turned(pen, SOOT, fan, [-1, 0, 0], [[0, 0.158, 1], [0.028, 0.152, 1], [0.028, 0.145, 1], [0.002, 0.145]], 18, 0);
  turned(pen, COATED, add(fan, [-0.012, 0, 0]), [-1, 0, 0], [[0, 0.04], [0.008, 0.042], [0.055, 0.04], [0.066, 0.026]], 12);
  for (let i = 0; i < 4; i++) { const t = i * 1.57 + 0.78, p = (r) => add(fan, [-0.026, Math.sin(t) * r, Math.cos(t) * r]); pen.tube(SOOT, p(0.035), p(0.15), 0.006, 0.006, 4, false); }
  for (let i = 0; i < 6; i++) { const t = i * 1.047, c = (r, d) => add(fan, [-0.012 + d * 0.03, Math.sin(t + d) * r, Math.cos(t + d) * r]); for (const way of [-1, 1]) pen.look(soot(0x2d2e30), [c(0.035, -0.32), c(0.138, -0.2), c(0.138, 0.24), c(0.035, 0.32)], [way, 0, 0]); }
  turned(pen, ALU, [1.41, 0.635, -0.145], [0.55, 0.2, -0.82], [[0, 0.026], [0.02, 0.028], [0.034, 0.02], [0.05, 0.019]], 9, 0);
  hose(pen, RUBBER, 0.0205, [[1.432, 0.643, -0.178], [1.52, 0.668, -0.232], [1.66, 0.672, -0.235], [1.77, 0.655, -0.225], [front - 0.052, 0.647, -0.215]], { n: 8, between: 2 });
  for (const [p, way] of [[[1.44, 0.646, -0.183], [0.86, 0.22, -0.45]], [[front - 0.075, 0.6485, -0.2175], [1, -0.05, 0.1]]]) turned(pen, BRIGHT, p, way, [[0, 0.0225], [0.009, 0.0225]], 9, 0);

  // The bar over the radiator with the lock, on it two rubber feet for the bonnet
  const deep = 0.034, [low0, high0] = [by - deep, by].map((y) => [[front + 0.012, y, -half], [front + 0.012, y, half], [front - 0.008, y, half + 0.03], [front - 0.008, y, -half - 0.03]]);
  pen.look(SHADED, high0, UP);
  low0.forEach((p, i) => { const q = (i + 1) % 4; pen.look(SHADED, [p, low0[q], high0[q], high0[i]], [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]][i]); });
  block(pen, BRIGHT, [front - 0.024, front + 0.008], [by - 0.03, by + 0.01], [-0.032, 0.032], 0.006, { top: 0.003 });
  flat(pen, soot(0x050505), plane([front - 0.008, by + 0.0105, 0], [0, 0, 1], [-1, 0, 0]), 0, rect(-0.006, 0.006, -0.012, 0.012));
  for (const s of [-1, 1]) turned(pen, RUBBER, [front + 0.001, by, s * (half - 0.075)], UP, [[0, 0.011], [0.009, 0.01], [0.012, 0.005]], 8);

  // The battery on the left with its clamp and cables
  const [b0, b1] = [1.585, 1.775], [bz0, bz1] = [-0.408, -0.285], cover = Math.min(0.652, roof(b1, bz0));
  block(pen, WHITE, [b0, b1], [cover - 0.19, cover - 0.018], [bz0, bz1], 0.008, { top: 0.001 });
  block(pen, SOOT, [b0 - 0.003, b1 + 0.003], [cover - 0.026, cover], [bz0 - 0.003, bz1 + 0.003], 0.009, { top: 0.004 });
  for (let i = 0; i < 6; i++) turned(pen, YELLOW, [b0 + 0.035 + i * 0.024, cover - 0.001, bz1 - 0.032], UP, [[0, 0.0085], [0.006, 0.0085, 1]], 7);
  for (const [x, mat] of [[b0 + 0.022, RED], [b1 - 0.022, RUBBER]]) {
    turned(pen, cast(0x8f9091), [x, cover, bz0 + 0.026], UP, [[0, 0.013], [0.013, 0.013, 1], [0.013, 0.008], [0.019, 0.0075, 1]], 8);
    pen.box(cast(0x8f9091), x - 0.009, x + 0.009, cover + 0.002, cover + 0.012, bz0 - 0.002, bz0 + 0.02, 'xXYz');
    hose(pen, mat, 0.0065, x < 1.7 ? [[x, cover + 0.007, bz0 + 0.004], [x - 0.03, cover + 0.004, bz0 - 0.01], [x - 0.06, cover - 0.06, bz0 + 0.03], [1.5, 0.46, -0.27]] : [[x, cover + 0.008, bz0 + 0.012], [x, 0.691, bz0 - 0.012], [x - 0.012, 0.69, bz0 - 0.05], [x - 0.045, 0.678, bz0 - 0.085]], { n: 6 });
  }
  turned(pen, BRIGHT, [b1 - 0.067, 0.671, bz0 - 0.085], UP, [[0, 0.013, 1], [0.006, 0.013, 1], [0.006, 0.008], [0.013, 0.0075, 1]], 8);
  slab(pen, COATED, [[1.67, cover - 0.003, 0], [1.69, cover - 0.003, 0], [1.69, cover + 0.005, 0], [1.67, cover + 0.005, 0]], bz0 - 0.012, bz1 + 0.012);
  for (const z of [bz0 - 0.008, bz1 + 0.008]) pen.tube(BRIGHT, [1.68, 0.47, z], [1.68, cover + 0.016, z], 0.003, 0.003, 5, 1);
  pen.box(COATED, b0 - 0.012, b1 + 0.012, cover - 0.205, cover - 0.19, bz0 - 0.004, bz1 + 0.014, 'xXYzZ');

  // Two bottles on the right: for the windscreen, and the spare one of the radiator
  for (const [x0, x1, z0, z1, y, cap] of [[1.635, 1.735, 0.285, 0.402, 0.66, BLUE], [1.755, 1.82, 0.325, 0.405, 0.652, SOOT]]) {
    block(pen, BOTTLE, [x0, x1], [y - 0.17, y - 0.024], [z0, z1], 0.02, { top: 0.014, slim: 0.006 });
    turned(pen, cap, [(x0 + x1) / 2, y - 0.026, (z0 + z1) / 2], UP, [[0, 0.021], [0.014, 0.021], [0.018, 0.017, 1]], 11);
  }
  hose(pen, RUBBER, 0.0035, [[1.685, 0.648, 0.34], [1.672, 0.688, 0.42], [1.63, 0.69, 0.53], [1.565, 0.689, 0.621]], { n: 4 }); // on to the windscreen in the loom
  hose(pen, RUBBER, 0.004, [[1.79, 0.642, 0.365], [1.83, 0.655, 0.3], [front - 0.034, top - 0.006, 0.2]], { n: 5 });

  // The brake on the right: the round servo at the bulkhead, in front of it the cylinder with its bottle, from there thin pipes
  const servo = [0.868, 0.7, 0.375];
  turned(pen, COATED, servo, AHEAD, [[0, 0.084], [0.05, 0.094, 1], [0.054, 0.099], [0.066, 0.098, 1], [0.07, 0.092], [0.105, 0.073], [0.116, 0.034], [0.13, 0.032]], 16, 0);
  turned(pen, ALU, add(servo, [0.128, 0, 0]), AHEAD, [[0, 0.028], [0.012, 0.028, 1], [0.012, 0.0185], [0.12, 0.0185], [0.128, 0.013]], 11);
  block(pen, BOTTLE, [1.02, 1.1], [0.718, 0.762], [0.352, 0.398], 0.01, { top: 0.005 });
  block(pen, SOOT, [1.018, 1.102], [0.758, 0.776], [0.35, 0.4], 0.01, { top: 0.005 });
  for (const [x, z] of [[1.035, 0.415], [1.08, 0.418]]) hose(pen, BRASS, 0.0026, [[x, 0.7, 0.392], [x, 0.7, z], [x - 0.02, 0.684, 0.46], [0.9, 0.684, 0.5]], { n: 4, between: 2 });

  // The tops of the springs: a dome on the wheel arch, three nuts, the end of the rod
  const dome = [1.262, 0.668, 0.53];
  turned(twin, SHADED, dome, UP, [[0, 0.112], [0.012, 0.1], [0.055, 0.088], [0.074, 0.07], [0.0735, 0.04]], 14, 1);
  turned(twin, RUBBER, add(dome, [0, 0.073, 0]), UP, [[0, 0.028], [0.009, 0.024, 1]], 9);
  bolt(twin, BRIGHT, add(dome, [0, 0.082, 0]), UP, 0.0095, 0.008);
  for (let i = 0; i < 3; i++) { const t = i * 2.094 + 0.5; bolt(twin, BRIGHT, add(dome, [Math.cos(t) * 0.058, 0.074, Math.sin(t) * 0.058]), UP, 0.0065, 0.009); }

  // On the bulkhead: the motor of the wipers, the plate of the maker, two hoses to the heater
  const wall = 1.016;
  turned(pen, COATED, [0.988, 0.838, -0.378], [0.36, 0, -1], [[0, 0.019], [0.006, 0.0235], [0.07, 0.0235], [0.078, 0.017]], 11);
  turned(pen, ALU, [1.0, 0.838, -0.348], [0.95, 0, 0.3], [[-0.03, 0.027], [0.006, 0.026], [0.013, 0.018, 1], [0.013, 0.009], [0.02, 0.008]], 10);
  const plate = plane([wall + 0.0175, 0.838, 0.08], [0, 0, -1], UP);
  flat(pen, BRIGHT, plate, 0.0015, rect(-0.045, 0.045, -0.019, 0.019));
  for (const v of [0.007, -0.001, -0.009]) flat(pen, soot(0x5b5e60), plate, 0.002, rect(-0.037, 0.037, v, v + 0.0025));
  for (const [z, to] of [[-0.03, 0.0], [-0.085, -0.05]]) hose(pen, RUBBER, 0.0115, [[0.862, 0.69, z], [0.94, 0.7, z], [1.08, 0.69, z - 0.05], [1.2, 0.655, to - 0.08], [1.235, 0.64, to - 0.06]], { n: 6, between: 2 });

  // Cables and thin hoses, as many as such an engine has
  hose(pen, RUBBER, 0.0055, [[0.9, 0.735, 0.19], [1.0, 0.768, 0.14], [1.06, 0.752, -0.13], [1.14, 0.7, -0.27], [1.24, 0.56, -0.29]], { n: 5, between: 2 }); // the clutch
  hose(pen, RUBBER, 0.0045, [[0.9, 0.75, 0.25], [1.0, 0.778, 0.24], [1.085, 0.75, 0.2], [1.12, 0.71, 0.13]], { n: 5, between: 2 }); // the throttle
  hose(pen, RUBBER, 0.004, [[1.02, 0.77, 0.03], [0.985, 0.76, -0.05], [1.03, 0.745, -0.12], [1.12, 0.73, -0.1]], { n: 4 });
  hose(pen, RUBBER, 0.004, [[1.32, 0.768, -0.34], [1.26, 0.782, -0.24], [1.2, 0.735, -0.11], [1.19, 0.7, -0.02]], { n: 4 });
  hose(pen, soot(0x4a4d4f), 0.0042, [[1.13, 0.69, 0.13], [1.2, 0.7, 0.24], [1.3, 0.655, 0.33], [1.3, 0.62, 0.4]], { n: 4 });
  turned(pen, BOTTLE, [1.12, 0.7, 0.24], [0.1, 1, 0.2], [[0, 0.008], [0.006, 0.019], [0.046, 0.019], [0.052, 0.008]], 9); // the filter for the petrol
  hose(pen, RUBBER, 0.0045, [[1.122, 0.75, 0.25], [1.14, 0.768, 0.262], [1.19, 0.745, 0.31], [1.17, 0.66, 0.42]], { n: 4 });
  // The loom along the right and the left side, and what it goes to
  hose(pen, RUBBER, 0.0085, [[0.95, 0.8, -0.44], [1.08, 0.705, -0.6], [1.3, 0.69, -0.645], [1.55, 0.686, -0.625], [1.74, 0.684, -0.565], [1.82, 0.684, -0.47], [1.85, 0.66, -0.4]], { n: 5, between: 2 });
  hose(pen, RUBBER, 0.0075, [[0.93, 0.79, 0.5], [1.08, 0.69, 0.61], [1.3, 0.688, 0.648], [1.55, 0.684, 0.625], [1.76, 0.683, 0.57], [1.83, 0.683, 0.47], [1.86, 0.66, 0.4]], { n: 5, between: 2 });
  hose(pen, RUBBER, 0.005, [[1.5, 0.682, 0.626], [1.505, 0.682, 0.5], [1.51, 0.68, 0.42], [1.53, 0.62, 0.37], [1.54, 0.56, 0.33]], { n: 4, between: 2 });
  block(pen, SOOT, [1.43, 1.52], [0.67, 0.742], [-0.6, -0.53], 0.008);
  for (const [i, z] of [-0.585, -0.555].entries()) block(pen, cast(0x7d8082), [1.545, 1.575], [0.67, 0.722 - i * 0.004], [z - 0.0125, z + 0.0125], 0.004);

  rod([front - 0.01, by + 0.008, -(half - 0.03)]);
}

// ---------- the inner sides of bonnet and boot lid ----------

// Bare painted metal with a frame of pressed sheet on it. places: lines [x, z] on the right side. high(x, z): the outer skin there.
function frame(pen, places, high, wide, deep = 0.014) {
  const skin = 0.0165;
  for (const line of places) {
    const way = line.map((_, i) => unit(sub([...line[Math.min(i + 1, line.length - 1)], 0], [...line[Math.max(i - 1, 0)], 0])));
    const at = (i, side, down) => { const [x, z] = [line[i][0] - way[i][1] * side, line[i][1] + way[i][0] * side]; return [x, high(x, z) - skin - down, z]; };
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [i - 1, i], q = (side, down) => [at(a, side, down), at(b, side, down)];
      const [l0, l1] = q(-wide, -0.001), [m0, m1] = q(-wide * 0.62, deep), [n0, n1] = q(wide * 0.62, deep), [r0, r1] = q(wide, -0.001);
      pen.look(SHADED, [m0, m1, n1, n0], [0, -1, 0], [0.08, 0.08, 0.08, 0.08].map((v) => [v, 0.8]));
      for (const [p, o, s] of [[[m0, m1], [l0, l1], -1], [[n0, n1], [r0, r1], 1]]) pen.look(SHADED, [p[0], p[1], o[1], o[0]], [-way[i][1] * s, -0.6, way[i][0] * s], [0.3, 0.3, 0.5, 0.5].map((v) => [v, 0.8]));
    }
  }
}
function lids({ out, high, BONE }) {
  out.dim = under;
  const over = new Twin(out, BONE.bonnet), behind = new Twin(out, BONE.lid);
  frame(over, [
    [[1.862, 0], [1.858, 0.2], [1.848, 0.39], [1.812, 0.575]], [[1.835, 0.585], [1.7, 0.603], [1.5, 0.622], [1.3, 0.638], [1.1, 0.648], [0.945, 0.612]],
    [[0.93, 0.592], [1.0, 0.45], [1.062, 0.25], [1.08, 0]], [[1.838, 0.34], [1.6, 0.285], [1.35, 0.25], [1.085, 0.225]], [[1.42, 0], [1.42, 0.13], [1.42, 0.245]],
  ], high.bonnet, 0.036);
  frame(behind, [[[-1.55, 0], [-1.545, 0.3], [-1.527, 0.545]], [[-1.52, 0.558], [-1.7, 0.562], [-1.915, 0.562]], [[-1.905, 0.56], [-1.91, 0.3], [-1.912, 0]], [[-1.57, 0.06], [-1.73, 0.27], [-1.885, 0.475]]], high.lid, 0.03, 0.012);
}

// ---------- the boot ----------

// Painted sheet with the humps of the wheels, a ribbed mat, the board behind the back seat, the backs of the lamps. mouth: the inner edge of the opening, from its front middle round to its rear middle.
function boot({ out, both, mouth, belt, BONE }) {
  out.dim = trunk;
  const pen = out.part(BONE.body), twin = new Twin(out, BONE.body), body = BONE.body, floor = 0.46, rear = -1.945, side = 0.645, shelf = 0.925, seat = (y) => mix(-0.775, -0.94, (y - floor) / 0.47), hump = 0.408;
  // From the opening to the walls: a gutter at both sides, a ledge at the back that takes the lock
  const sides = mouth.filter((p) => p[1] > 0.9 && p[2] > 0.6), last = mouth.filter((p) => p[1] < 0.9);
  for (let i = 1; i < sides.length; i++) both(body, SHADED, [sides[i - 1], sides[i], [Math.max(sides[i][0], rear), shelf + 0.012, side], [sides[i - 1][0], shelf + 0.012, side]], [0, -1, -0.4]);
  both(body, SHADED, [sides.at(-1), last[0], [rear, last[0][1], side], [rear, shelf + 0.012, side]], [0, 0, -1]);
  for (let i = 1; i < last.length; i++) both(body, SHADED, [last[i - 1], last[i], [rear, last[i][1], last[i][2]], [rear, last[i - 1][1], last[i - 1][2]]], UP);
  // The walls, seen from the boot. Beside the back seat one sees them with a rear door open too
  const top = shelf + 0.012;
  for (const [y0, y1] of [[floor, 0.7], [0.7, top]]) for (const [a, b] of [[null, -1.47], [-1.47, rear]]) both(body, SHADED, [[a ?? seat(y0), y0, side], [b, y0, side], [b, y1, side], [a ?? seat(y1), y1, side]], [0, 0, -1]);
  both(body, FAWN, [[seat(0.6), 0.6, side + 0.002], [-1.2, 0.6, side + 0.002], [-1.2, top, side + 0.002], [seat(top), top, side + 0.002]], [0, 0, 1]);
  for (const [y0, y1] of [[floor, 0.65], [0.65, last[0][1]]]) both(body, SHADED, [[rear, y0, 0], [rear, y0, side], [rear, y1, side], [rear, y1, 0]], [1, 0, 0]);
  // Below the shelf, and the board behind the seat with the seat's own colour on its other side
  both(body, SOOT, [[seat(shelf), shelf, 0], [seat(shelf), shelf, side], [-1.47, shelf + 0.004, side], [-1.49, shelf + 0.004, 0]], [0, -1, 0]);
  for (const [y0, y1] of [[floor, 0.7], [0.7, shelf]]) pen.look(BOARD, [[seat(y0), y0, -side], [seat(y0), y0, side], [seat(y1), y1, side], [seat(y1), y1, -side]], [-1, 0, 0]);
  both(body, FAWN, [[seat(0.3) + 0.004, 0.3, 0], [seat(0.3) + 0.004, 0.3, side], [seat(shelf) + 0.004, shelf, side], [seat(shelf) + 0.004, shelf, 0]], [1, 0, 0]);
  for (const z of [-0.3, 0.3]) for (const y of [0.62, 0.84]) flat(pen, soot(0x2e261f), plane([seat(y), y, z], [0, 0, 1], [-0.33, 0.94, 0]), 0.002, dots(0, 0, 0.012, 6));
  // The mat with its ribs, and the humps over the wheels
  pen.look(RIBS, [[seat(floor), floor, -side], [seat(floor), floor, side], [rear, floor, side], [rear, floor, -side]], UP);
  const arch = [[-0.79, floor], [-0.8, 0.53], [-0.836, 0.578], [-0.9, 0.608], [-1.1, 0.618], [-1.305, 0.62], [-1.35, 0.585], [-1.392, 0.52], [-1.42, floor]], inner = arch.map(([x, y]) => [x, y, hump]);
  twin.look(SHADED, inner, LEFT);
  for (let i = 1; i < arch.length; i++) { const [a, b] = [arch[i - 1], arch[i]]; twin.look(SHADED, [[...a, hump], [...b, hump], [...b, side], [...a, side]], [a[1] - b[1] ? (b[1] > a[1] ? 1 : -1) : 0, 1, 0]); }
  // At the back the eye for the lock
  hose(pen, BRIGHT, 0.0042, [[-1.985, last.at(-1)[1], -0.017], [-1.985, last.at(-1)[1] + 0.022, -0.016], [-1.985, last.at(-1)[1] + 0.022, 0.016], [-1.985, last.at(-1)[1], 0.017]], { n: 5, between: 1 });
  // The two rods whose spring lifts the lid, below the shelf
  for (const s of [-1, 1]) pen.tube(IRON, [-1.4 + s * 0.012, 0.905, -0.6 * s], [-1.415 - s * 0.012, 0.9, 0.6 * s], 0.005, 0.005, 5, false);
  // From the shelf behind the seats to the rear window, seen from the cabin
  out.dim = sagaDim;
  const edge = mouth.slice(0, 4).map((p) => [p[0] + 0.02, p[1] + 0.005, p[2]]), end = -1.375, from = (p) => [end, belt(end) - 0.004, p[2]];
  for (let i = 1; i < edge.length; i++) both(body, COCOA, [from(edge[i - 1]), from(edge[i]), edge[i], edge[i - 1]], UP);

  // On the lid: its two arms like the neck of a goose, and the lock
  out.dim = trunk;
  const arms = new Twin(out, BONE.lid);
  hose(arms, SHADED, 0.011, [[-1.437, 0.95, 0.5], [-1.47, 0.9, 0.5], [-1.55, 0.893, 0.5], [-1.62, 0.925, 0.5], [-1.66, 0.958, 0.5]], { n: 6, between: 2 });
  block(out.part(BONE.lid), BRIGHT, [-2.0, -1.966], [0.862, 0.905], [-0.035, 0.035], 0.006, { base: true });
}

export const SAGA_PARTS = { dim: sagaDim, bay, lining: FAWN, roof: CREAM, metal: SHADED, ends, card, cabin, scuttle, engine, lids, boot };
