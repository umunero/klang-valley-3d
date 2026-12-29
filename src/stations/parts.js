// Pieces for the files of the stations: glass entrances, posts with signs, yellow paving for blind people, bus stops,
// motorbikes, food stalls, roofs over footways, and new fronts for buildings. Nothing here needs three.js.
// t is what a file gets, see README.md. A place on the ground is [x, z].

import { GATE, gateRow } from '../../shared/station.js';
import { KIND } from '../world/build.js';
import { UP, back, flat, front, mix } from '../world/fronts.js';

export const GREY = 0xa9adb0, STEEL = 0x8d959a, GRANITE = 0x2d2e31, LAMP = 0xfff4dc, YELLOW = 0xe9b220, GLASS = 0xa9c8d0;

// Metres to a frame that stands at x, y, z and looks along `turn` (0 is east): x ahead, z to the right.
export function standing(t, x, y, z, turn, make) {
  const c = Math.cos(turn), s = Math.sin(turn), { b, g } = t, before = b.move, own = t.move, move = (a, h, r) => own(x + a * c - r * s, y + h, z + a * s + r * c);
  const at = (a, r) => [x + a * c - r * s, z + a * s + r * c];
  b.move = g.move = move;
  make({
    ...t, move, at,
    wall: (x0, z0, x1, z1, lo, hi) => t.wall(...at(x0, z0), ...at(x1, z1), y + lo, y + hi),
    floor: (corners) => t.floor(corners.map(([a, h, r]) => { const [px, pz] = at(a, r); return [px, y + h, pz]; })),
  });
  b.move = g.move = before;
}

// The metres on a wall whose panels are not 1.2 by 0.9 m, as the surface of the panels usually has them, but wide by tall: the joints of the first row
// lie at the upper edge of the black foot. ends: from where to where the wall goes.
export const sized = ([wide, tall], [from, to], high, low = 0) => [[from, low], [to, low], [to, high], [from, high]].map(([s, y]) => [(s / wide) * 1.2, ((y - 0.18) / tall) * 0.9]);

// A board: its name, the four corners as the reader sees them: bottom left, bottom right, top right, top left. dull: true for a picture on what is no sign, it has no lamp after dark.
export const board = (t, name, corners, dull) => t.signs.add(corners.map((p) => t.move(...p)), t.part(name), dull);

// A board across x, w wide and h high, with its lower middle at x, y, z. to: 1 it looks along x, -1 against x.
export function boardAcross(t, name, x, y, z, w, h, to) {
  board(t, name, [[x, y, z + (to * w) / 2], [x, y, z - (to * w) / 2], [x, y + h, z - (to * w) / 2], [x, y + h, z + (to * w) / 2]]);
}

// A flat plate: an outline of [z, y] between x0 and x1.
function plate(b, ring, x0, x1) {
  flat(b, ring.map(([z, y]) => [x0, y, z]), [-1, 0, 0]);
  flat(b, ring.map(([z, y]) => [x1, y, z]), [1, 0, 0]);
  const mz = ring.reduce((s, p) => s + p[0], 0) / ring.length, my = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], n = [0, q[0] - p[0], p[1] - q[1]], out = n[1] * ((p[1] + q[1]) / 2 - my) + n[2] * ((p[0] + q[0]) / 2 - mz) < 0 ? back(n) : n;
    flat(b, [[x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]]], out);
  });
}

// The glass entrance of an underground station, like a crystal: x runs down the stairs, z to the right, and the stairs
// themselves are there already, from -3.3 to 3.8, between low walls that end at 4.5.
// x0, x1: from the mouth to the back. w: half the width. h0, h1: height in front and behind. slant: how much higher the right side is.
// name: the board above the stairs. frame: colour of the doorway. down: the board behind the stairs. bare: a side without glass.
// rim: colour of the metal round the mouth; edge: a colour for a lit strip along the top of it, if there is one. tint: the colour of the glass.
// inside: where the stairs go on down to the hall in one piece. It draws all that lies between the glass walls itself, from the level floor to the white wall, see
// hall/heads.js. portal: there the doorway stands then.
export function crystal(t, { x0, x1, w, h0 = 4.4, h1 = 3.4, slant = 0.35, name, down, frame = GREY, bare = 0, high, rim = GREY, edge, tint = GLASS, inside = null, portal }) {
  const { b, g, plain } = t;
  const top = (x, z) => mix(h0, h1, (x - x0) / (x1 - x0)) + (slant * z) / w, lean = 0.22, [ends, tail] = inside ? [x1, x1] : [-3.3, 4.5];
  const rise = (x) => high(x, 0), step = plain ? 3.4 : 1.7;
  const row = (from, to) => {
    const n = Math.max(1, Math.round((to - from) / step));
    return Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n));
  };
  if (inside) {
    // Its floor is level: where the street before the door lies lower, two steps of granite lead up to it.
    const out = x0 - 0.3, low = rise(out) - 0.4, wide = w - 0.05;
    b.use(GRANITE, KIND.tile, { night: 0.35 }).box(out, x0, low, 0, -wide, wide, 'xY').box(out - 0.35, out, low, -0.13, -wide, wide, 'xY');
    for (const [from, to, y] of [[out - 0.7, out, -0.3], [out, x0, 0]]) t.floor([[from, y, wide], [to, 0, wide], [to, 0, -wide], [from, y, -wide]]);
    inside();
  }
  // The floor in front of the stairs follows the ground.
  const porch = inside ? [] : row(x0, ends - 0.6);
  for (let i = 1; i < porch.length; i++) {
    const [p, q] = [porch[i - 1], porch[i]], y0 = rise(p) + 0.05, y1 = i === porch.length - 1 ? 0.035 : rise(q) + 0.05;
    b.use(0x55565a, KIND.tile, { night: 0.7 }).face([[p, y0, w], [q, y1, w], [q, y1, -w], [p, y0, -w]]);
    b.use(YELLOW, KIND.bumps, { night: 0.7 }).face([[p, y0 + 0.02, 0.2], [q, y1 + 0.02, 0.2], [q, y1 + 0.02, -0.2], [p, y0 + 0.02, -0.2]]);
  }
  for (const k of [-1, 1]) {
    const z = k * w, zt = k * (w + lean), xs = row(x0, x1);
    // Low wall of dark granite, glass above it (not on a bare side), leaning fins of steel.
    for (let i = 1; i < xs.length; i++) {
      const [u, v] = [xs[i - 1], xs[i]], mid = (u + v) / 2, sill = mid > ends && mid < tail ? 0.95 : 0.42;
      const low = Math.min(rise(u), rise(v)) - 0.4;
      b.use(GRANITE, KIND.tile, { night: 0.35 });
      if (mid < ends || mid > tail) b.box(u, v, low, sill, z - k * 0.16, z + k * 0.01, 'YzZ'); // 1 cm before the stone below it: in one place they flicker
      if (k !== bare) g.use(tint, KIND.glass, { glow: 0.07 }).face([[u, sill, z], [v, sill, z], [v, top(v, k * w), zt], [u, top(u, k * w), zt]]);
    }
    b.use(STEEL, KIND.steel, { night: 0.55 });
    for (const x of xs.slice(0, -1)) b.beam([x, 0.42, z], [Math.min(x1, x + 0.75), top(Math.min(x1, x + 0.75), k * w) - 0.05, zt], 0.09, 0.2);
    for (const [u, v] of [[x0, ends], [tail, x1]]) if (v - u > 0.1) t.wall(u, z - k * 0.08, v, z - k * 0.08, -1.2, 3);
    b.use(STEEL, KIND.steel, { night: 0.5 }).beam([x0, top(x0, k * w), zt], [x1, top(x1, k * w), zt], 0.16, 0.2);
  }
  // The roof: glass on beams, with strips of light.
  const W = w + lean, y = (x, z) => top(x, (z / W) * w);
  g.use(tint, KIND.glass, { glow: 0.08 }).face([[x0, y(x0, W) + 0.1, W], [x1, y(x1, W) + 0.1, W], [x1, y(x1, -W) + 0.1, -W], [x0, y(x0, -W) + 0.1, -W]]);
  b.use(STEEL, KIND.steel, { night: 0.6 });
  row(x0, x1).forEach((x, i) => {
    // Every other beam lies across at an angle, so that the roof is cut into facets.
    const to = Math.min(x1, x + (plain || i % 2 ? 0 : 1.2));
    b.beam([x, y(x, -W), -W], [to, y(to, W), W], 0.09, 0.18);
  });
  b.use(LAMP, 0, { glow: 0.95 });
  for (const z of plain ? [0] : [-w * 0.55, w * 0.55]) b.beam([x0 + 0.8, y(x0 + 0.8, z) - 0.12, z], [x1 - 0.4, y(x1 - 0.4, z) - 0.12, z], 0.1, 0.05);
  // Behind the stairs a white wall that says where they lead, and the closed end of glass.
  const low = rise(x1) - 0.4, back = Math.min(2.7, y(tail, 0) - 0.5);
  if (!inside) {
    b.use(0xe9ebea, KIND.panel, { night: 0.6, lit: 0.1 }).box(tail, tail + 0.14, 0.4, back, -w + 0.05, w - 0.05, 'xXY');
    boardAcross(t, down, tail - 0.012, back - 1.06, 0, 2.6, 0.72, -1);
  }
  if (x1 > tail + 0.2) b.use(0x3a3b3f, KIND.stone, { night: 0.5 }).face([[tail, 0.4, w], [x1, 0.4, w], [x1, 0.4, -w], [tail, 0.4, -w]]);
  b.use(GRANITE, KIND.tile, { night: 0.35 }).box(x1 - 0.16, x1, low, 0.42, -w, w, 'xXY');
  g.use(tint, KIND.glass, { glow: 0.07 }).face([[x1, 0.42, w], [x1, 0.42, -w], [x1, y(x1, -W), -W], [x1, y(x1, W), W]]);
  t.wall(x1, -w, x1, w, -1.2, 3);
  // The mouth: a frame of grey metal, higher on one side.
  const a = top(x0, -w), c = top(x0, w), base = rise(x0) - 0.4;
  b.use(rim, KIND.panel, { night: 0.5, lit: 0.04 });
  plate(b, [[-w - 0.62, base], [-w + 0.1, base], [-w + 0.02, a], [-w - 0.95, a + 0.35]], x0 - 0.45, x0 + 0.12);
  plate(b, [[w - 0.1, base], [w + 0.62, base], [w + 1.0, c + 0.75], [w - 0.02, c]], x0 - 0.45, x0 + 0.12);
  plate(b, [[-w + 0.02, a - 0.3], [w - 0.02, c - 0.3], [w + 1.0, c + 0.75], [-w - 0.95, a + 0.35]], x0 - 0.5, x0 + 0.16);
  if (edge) b.use(edge, 0, { glow: 0.9 }).beam([x0 - 0.47, a + 0.35, -w - 0.95], [x0 - 0.47, c + 0.75, w + 1.0], 0.06, 0.06);
  for (const k of [-1, 1]) t.wall(x0 - 0.45, k * (w - 0.1), x0 - 0.45, k * (w + 0.62), -1, 4);
  // Above the stairs a wide doorway with the name.
  const f = inside ? portal : ends + 0.1, [post, foot] = inside ? [0.25, 0] : [0.5, 0.9], lintel = Math.min(3.75, y(f, 0) - 0.35);
  b.use(frame, KIND.paint, { night: 0.7, lit: 0.06 });
  for (const k of [-1, 1]) b.box(f, f + 0.3, foot, 2.6, k * (w - post), k * w, 'xXzZ');
  b.box(f, f + 0.3, 2.6, lintel, -w, w, 'xXyYzZ');
  boardAcross(t, name, f - 0.012, 2.68, 0, Math.min(3.4, w * 1.7), Math.min(3.4, w * 1.7) / 5.6, -1);
}

// A slim white post that shows the way to an entrance, with a board on both sides. It looks along `turn`.
export function pylon(t, x, z, turn, name, stripe, { body = 0xf2f3f2, top = 4.1 } = {}) {
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b } = o;
    b.use(0x1d1f23, KIND.paint, { night: 0.4 }).box(-0.13, 0.13, -0.3, 0.5, -0.42, 0.42, 'xXzZ');
    b.use(body, KIND.paint, { night: 0.6, lit: 0.05 }).box(-0.11, 0.11, 0.5, top, -0.4, 0.4, 'xXYzZ');
    b.use(stripe, KIND.paint, { night: 0.7, lit: 0.08 }).box(-0.125, 0.125, 0.5, top, 0.26, 0.41, 'xXYzZ');
    for (const k of [-1, 1]) boardAcross(o, name, k * 0.13, top - 1.75, -0.07, 0.64, 1.6, k);
    o.wall(-0.12, 0, 0.12, 0, -0.5, 4);
    o.wall(0, -0.4, 0, 0.4, -0.5, 4);
  });
}

// A post with arms that point to places. arms: [name of the board, direction].
export function signpost(t, x, z, arms) {
  const y = t.ground(x, z);
  standing(t, x, y, z, 0, (o) => {
    o.b.use(0x3b4046, KIND.steel, { night: 0.5 }).tube([0, -0.3, 0], [0, 3.4, 0], 0.055, 0.055, 8, true);
    o.wall(-0.06, 0, 0.06, 0, -0.5, 3);
  });
  arms.forEach(([name, turn], i) => standing(t, x, y + 2.98 - i * 0.4, z, turn, (o) => {
    o.b.use(0x1b1e22, 0, { night: 0.3 }).box(0.07, 1.87, 0, 0.36, -0.03, 0.03);
    for (const k of [-1, 1]) flat(o.b, [[1.87, 0, k * 0.03], [2.05, 0.18, k * 0.03], [1.87, 0.36, k * 0.03]], [0, 0, k]);
    board(o, name, [[0.09, 0.02, 0.035], [1.85, 0.02, 0.035], [1.85, 0.34, 0.035], [0.09, 0.34, 0.035]]);
    board(o, name, [[1.85, 0.02, -0.035], [0.09, 0.02, -0.035], [0.09, 0.34, -0.035], [1.85, 0.34, -0.035]]);
  }));
}

// A row of ticket gates across a room, from v0 to v1 at u, or along it, from u0 to u1 at v: posts with a green light, and people walk through
// between them.
export function gates(t, F, { u, v0, v1, v: along, u0, u1 }, lit, color = 0xb9c1c6) {
  if (along !== undefined) return standing(t, 0, F, along, -Math.PI / 2, (o) => gates(o, 0, { u: 0, v0: u0, v1: u1 }, lit, color));
  const { long, half } = GATE, { b, wall } = t;
  for (const v of gateRow({ v0, v1 }).posts) {
    b.use(color, KIND.steel, { lit }).box(u - long, u + long, F, F + 1.02, v - half, v + half, 'xXYzZ');
    b.use(0x0b8a43, 0, { glow: 0.7 });
    for (const k of [-1, 1]) b.box(u + k * (long + 0.01) - 0.01, u + k * (long + 0.01) + 0.01, F + 0.72, F + 0.86, v - 0.07, v + 0.07, k < 0 ? 'x' : 'X');
    for (const k of [-half, half]) wall(u - long, v + k, u + long, v + k, F - 0.2, F + 1.2);
    for (const k of [-long, long]) wall(u + k, v - half, u + k, v + half, F - 0.2, F + 1.2);
  }
}

// The ends of such a row: a closed side, so that nobody tries the narrow gap between the last gate and the wall.
export function sides({ b, wall }, F, { u, v0, v1 }, lit) {
  const { long, shut } = GATE;
  for (const [a, c] of [[v0, v0 + shut], [v1 - shut, v1]]) {
    b.use(0xb9c1c6, KIND.steel, { lit }).box(u - long, u + long, F, F + 1.02, a + 0.01, c - 0.01, 'xXYzZ'); // not in one place with the wall: that flickers
    for (const e of [a, c]) wall(u - long, e, u + long, e, F - 0.2, F + 1.2);
    for (const e of [-long, long]) wall(u + e, a, u + e, c, F - 0.2, F + 1.2);
  }
}

// A travelator from u0 to u1, with its two handrails at v0 and v1: a dark belt level with the floor, thin light stripes across it, a
// comb plate of steel at both ends, and on both sides glass with a black handrail. One walks over it: it does not move anybody.
export function* travelator(t, F, { u0, u1, v0, v1 }, lit) {
  const { b, g, wall, plain } = t, top = F + 0.92, across = (a, c, in0, y) => flat(b, [[a, y, v0 + in0], [c, y, v0 + in0], [c, y, v1 - in0], [a, y, v1 - in0]], UP);
  b.use(0x2b2e32, KIND.plain, { lit });
  across(u0, u1, 0.05, F + 0.004);
  b.use(0x939a9f, KIND.plain, { lit });
  for (let u = u0 + 0.3, n = 0; u < u1 - 0.1; u += plain ? 2.4 : 0.6) {
    across(u, u + 0.045, 0.05, F + 0.008);
    if (++n % 50 === 0) yield;
  }
  for (const [from, to, teeth] of [[u0 - 0.45, u0, u0 - 0.06], [u1, u1 + 0.45, u1]]) {
    b.use(0xb6bcc1, KIND.steel, { lit });
    across(from, to, 0.045, F + 0.01);
    b.use(0xdaa21d, KIND.paint, { lit });
    across(teeth, teeth + 0.06, 0.05, F + 0.014);
  }
  yield;
  for (const v of [v0, v1]) {
    b.use(0xb6bcc1, KIND.steel, { lit }).box(u0, u1, F, F + 0.2, v - 0.045, v + 0.045, 'YzZ');
    // Its glass is lit, so that it mirrors the lamps and not the sky.
    g.use(0x8fb9c4, KIND.glass, { glow: 0.12, lit }).face([[u0, F + 0.2, v], [u1, F + 0.2, v], [u1, top, v], [u0, top, v]]);
    b.use(0x17181a, KIND.plain, { lit }).beam([u0, top, v], [u1, top, v], 0.08, 0.06);
    // The round ends, where the handrail turns down
    for (const [u, k] of [[u0, -1], [u1, 1]]) {
      if (plain) {
        b.beam([u, F, v], [u, top, v], 0.08);
        continue;
      }
      const r = 0.36, arc = [0, 1, 2, 3, 4].map((i) => [u + k * r * Math.sin((Math.PI * i) / 4), top - r + r * Math.cos((Math.PI * i) / 4), v]);
      b.use(0xb6bcc1, KIND.steel, { lit }).box(u, u + k * r, F, F + 0.2, v - 0.045, v + 0.045, 'xXYzZ');
      g.use(0x8fb9c4, KIND.glass, { glow: 0.12, lit }).face(arc);
      b.use(0x17181a, KIND.plain, { lit });
      for (let i = 1; i < arc.length; i++) b.beam(arc[i - 1], arc[i], 0.08, 0.06);
    }
    wall(u0 - 0.36, v, u1 + 0.36, v, F + 0.6, F + 1); // the arrow looks for its way half a metre above the floor: it must not turn back here
    yield;
  }
}

// Yellow paving that blind people can feel, along a line of places. Where the line bends or ends lies a square of dots.
export function tactile(t, line, { wide = 0.42, high = 0.055 } = {}) {
  const { b } = t, y = (x, z) => t.ground(x, z) + high;
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], w = front(p, q), n = Math.max(1, Math.ceil(w.long / 4)), h = wide / 2;
    b.use(YELLOW, KIND.ribs, { night: 0.5 });
    for (let k = 0; k < n; k++) {
      const s0 = (w.long * k) / n, s1 = (w.long * (k + 1)) / n;
      const c = [[s0, h], [s1, h], [s1, -h], [s0, -h]].map(([s, o]) => { const [x, , z] = w.at(s, 0, o); return [x, y(x, z), z]; });
      flat(b, c, UP, [[0, s0], [0, s1], [wide, s1], [wide, s0]]);
    }
  }
  b.use(YELLOW, KIND.bumps, { night: 0.5 });
  for (const [x, z] of line) flat(b, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => [x + i * 0.45, y(x, z) + 0.012, z + k * 0.45]), UP);
}

// A shelter where buses stop. The bus side is in front (+x); it is 6 m long. name: the board, buses: the board with the lines.
export function busStop(t, x, z, turn, name, { shelter = true, buses = null } = {}) {
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b, g } = o;
    if (shelter) {
      b.use(0x4b545c, KIND.steel, { night: 0.5 });
      for (const s of [-2.7, 0, 2.7]) b.box(-0.66, -0.56, -0.4, 2.5, s - 0.05, s + 0.05, 'xXzZ');
      b.use(0x2d6db5, KIND.paint, { night: 0.5 }).box(-0.8, 1.0, 2.5, 2.62, -3, 3, 'xXYzZ');
      b.use(0xeef0ef, 0, { night: 0.7, lit: 0.1 }).box(-0.8, 1.0, 2.5, 2.62, -3, 3, 'y');
      b.use(LAMP, 0, { glow: 0.9 }).box(0, 0.12, 2.45, 2.5, -2.2, 2.2, 'yxX');
      g.use(GLASS, KIND.glass, { glow: 0.05 }).face([[-0.6, 0.4, -2.7], [-0.6, 0.4, 2.7], [-0.6, 2.2, 2.7], [-0.6, 2.2, -2.7]]);
      b.use(0x9aa3a9, KIND.steel, { night: 0.6 }).box(-0.45, -0.05, 0.42, 0.47, -2.2, 2.2);
      for (const s of [-1.8, 0, 1.8]) b.box(-0.28, -0.22, -0.3, 0.42, s - 0.04, s + 0.04, 'xXzZ');
      b.use(0x1b1e22).box(0.98, 1.03, 2.32, 2.76, -2, 2);
      boardAcross(o, name, 1.04, 2.34, 0, 3.9, 0.4, 1);
      o.wall(-0.6, -2.7, -0.6, 2.7, -0.5, 2.5);
      o.wall(-0.1, -2.2, -0.1, 2.2, -0.5, 0.6);
    }
    // The post with the board of the lines.
    b.use(0x4b545c, KIND.steel, { night: 0.5 }).tube([0.7, -0.3, 3.5], [0.7, 2.9, 3.5], 0.045, 0.045, 8);
    b.use(0x1b1e22, 0, { night: 0.3 }).box(0.68, 0.72, 2.0, 2.84, 3.54, 4.18);
    if (buses) for (const k of [-1, 1]) boardAcross(o, buses, 0.7 + k * 0.03, 2.02, 3.86, 0.6, 0.8, k);
    o.wall(0.64, 3.5, 0.76, 3.5, -0.5, 2.9);
  });
}

// Parked motorbikes in a row: they stand side by side along the line from a to c, all leaning the same way.
const BIKES = [0xb3261e, 0x1d3f8a, 0x202327, 0xd8d9d6, 0x0f6b4f, 0xe07b1a];
export function motorbikes(t, a, c, gap = 0.85) {
  const w = front(a, c), n = Math.floor(w.long / gap), turn = Math.atan2(w.out[2], w.out[0]);
  for (let i = 0; i < n; i++) {
    if ((i * 7 + 3) % 11 === 0) continue; // somebody is out for a ride
    if (t.plain && i % 2) continue;
    const [x, , z] = w.at((i + 0.5) * gap);
    standing(t, x, t.ground(x, z), z, turn + (((i * 37) % 9) - 4) * 0.025, (o) => bike(o, BIKES[(i * 5) % BIKES.length]));
  }
  const p = w.at(0), y = t.ground(p[0], p[2]);
  for (const o of [-0.8, 0.8]) t.wall(...at2(w, 0, o), ...at2(w, w.long, o), y - 1, y + 1.1);
  t.wall(...at2(w, 0, -0.8), ...at2(w, 0, 0.8), y - 1, y + 1.1);
  t.wall(...at2(w, w.long, -0.8), ...at2(w, w.long, 0.8), y - 1, y + 1.1);
}
const at2 = (w, s, o) => { const [x, , z] = w.at(s, 0, o); return [x, z]; };

function bike({ b, plain }, color) {
  const lean = (y) => y * 0.12, rim = plain ? 6 : 12;
  b.use(0x17181a, KIND.plain, { night: 0.4 });
  for (const x of [-0.62, 0.62]) b.tube([x, 0.29, lean(0.29) - 0.05], [x, 0.29, lean(0.29) + 0.05], 0.29, 0.29, rim);
  b.use(color, KIND.paint, { night: 0.5 });
  const body = (ring, z) => { // a side view [x, y], drawn on both sides and closed around
    const s = (k) => ring.map(([x, y]) => [x, y, lean(y) + k * z]);
    const l = s(-1), r = s(1);
    flat(b, r, [0, 0, 1]);
    flat(b, l, [0, 0, -1]);
    const mx = ring.reduce((v, p) => v + p[0], 0) / ring.length, my = ring.reduce((v, p) => v + p[1], 0) / ring.length;
    ring.forEach((p, i) => {
      const k = (i + 1) % ring.length, q = ring[k], n = [q[1] - p[1], p[0] - q[0], 0];
      flat(b, [l[i], r[i], r[k], l[k]], n[0] * ((p[0] + q[0]) / 2 - mx) + n[1] * ((p[1] + q[1]) / 2 - my) < 0 ? back(n) : n);
    });
  };
  body([[-0.75, 0.56], [0.1, 0.36], [0.34, 0.62], [0.12, 0.6], [-0.2, 0.7], [-0.82, 0.76]], 0.1); // tail and engine cover
  body([[0.34, 0.36], [0.5, 0.42], [0.42, 0.94], [0.3, 0.96]], 0.17); // leg shield
  b.use(0x1a1b1d, KIND.cloth, { night: 0.4 });
  body([[-0.72, 0.76], [0.1, 0.68], [0.12, 0.76], [-0.74, 0.84]], 0.13); // seat
  if (plain) return;
  b.use(0x3c4146, KIND.steel, { night: 0.5 });
  b.beam([0.62, 0.3, lean(0.3)], [0.4, 0.92, lean(0.92)], 0.07); // fork
  b.beam([0.32, 1.0, lean(1) - 0.33], [0.32, 1.0, lean(1) + 0.33], 0.035); // handlebar
  b.beam([-0.62, 0.3, lean(0.3) + 0.12], [0.02, 0.32, lean(0.3) + 0.12], 0.07); // exhaust
  b.beam([-0.1, 0.02, 0.2], [-0.1, 0.34, lean(0.34)], 0.03); // stand
  b.use(0xe8e9e6, KIND.paint, { night: 0.5 }).box(0.42, 0.46, 0.86, 0.98, lean(0.9) - 0.07, lean(0.9) + 0.07);
}

// A food stall under a striped roof, with a counter, a lamp, a board, and tables with stools behind it.
// It is sold from in front (+x).
export function stall(t, x, z, turn, name, colors = [0xc8372d, 0xf3efe2], { tables = 1 } = {}) {
  standing(t, x, t.ground(x, z), z, turn, (o) => {
    const { b, plain } = o;
    b.use(0xb9bec2, KIND.steel, { night: 0.7 }).box(-0.1, 0.65, 0, 0.95, -1.2, 1.2);
    b.use(0x6b4a2f, KIND.plain, { night: 0.6 }).box(-0.18, 0.75, 0.95, 1.0, -1.3, 1.3);
    b.use(0x4b4f54, KIND.steel, { night: 0.6 });
    for (const [i, k] of [[-1.0, -1.25], [-1.0, 1.25], [0.7, -1.25], [0.7, 1.25]]) b.box(i - 0.03, i + 0.03, -0.3, i < 0 ? 2.75 : 2.4, k - 0.03, k + 0.03, 'xXzZ');
    const n = plain ? 2 : 8;
    for (let i = 0; i < n; i++) {
      const z0 = mix(-1.55, 1.55, i / n), z1 = mix(-1.55, 1.55, (i + 1) / n), c = [[-1.25, 2.85], [1.25, 2.28], [1.25, 2.02]];
      b.use(colors[i % 2], KIND.cloth, { night: 0.55, lit: 0.04 });
      for (let k = 1; k < 3; k++) {
        const p = [[c[k - 1][0], c[k - 1][1], z0], [c[k][0], c[k][1], z0], [c[k][0], c[k][1], z1], [c[k - 1][0], c[k - 1][1], z1]];
        flat(b, p, [0.3, 1, 0]);
        flat(b, p, [-0.3, -1, 0]);
      }
    }
    b.use(LAMP, 0, { glow: 1 }).box(0.05, 0.13, 2.28, 2.36, -0.7, 0.7);
    b.use(0x1b1e22).box(0.655, 0.69, 0.18, 0.78, -1.1, 1.1);
    boardAcross(o, name, 0.7, 0.2, 0, 2.15, 0.55, 1);
    if (!plain) {
      // What is on offer: pots, a glass box and fruit.
      b.use(0x9aa1a6, KIND.steel, { night: 0.7 });
      for (const k of [-0.95, -0.5]) b.tube([0.25, 1.0, k], [0.25, 1.24, k], 0.17, 0.17, 10);
      b.use(0xf0b429, KIND.plain, { night: 0.7 }).tube([0.3, 1.0, 0.1], [0.3, 1.16, 0.1], 0.2, 0.12, 9);
      b.use(0x2f8a3c, KIND.plain, { night: 0.7 }).tube([0.2, 1.0, 0.55], [0.2, 1.2, 0.55], 0.15, 0.1, 8);
      b.use(0xc7372f, KIND.plain, { night: 0.7 }).tube([0.42, 1.0, 0.95], [0.42, 1.14, 0.95], 0.14, 0.09, 8);
    }
    for (const [p, q] of [[[-0.18, -1.3], [0.75, -1.3]], [[0.75, -1.3], [0.75, 1.3]], [[0.75, 1.3], [-0.18, 1.3]], [[-0.18, 1.3], [-0.18, -1.3]]]) o.wall(...p, ...q, -0.5, 1.6);
    for (let i = 0; i < (plain ? Math.min(1, tables) : tables); i++) table(o, -2.4, (i - (tables - 1) / 2) * 2.3, i % 2 ? 0x2d6db5 : 0xc8372d);
  });
}

function table({ b, wall, plain }, x, z, stool) {
  b.use(0xeceae2, KIND.plain, { night: 0.6 }).tube([x, 0.7, z], [x, 0.74, z], 0.48, 0.48, plain ? 6 : 14);
  b.use(0x5a5f64, KIND.steel, { night: 0.5 }).tube([x, 0, z], [x, 0.7, z], 0.04, 0.04, 6, false);
  b.use(stool, KIND.paint, { night: 0.6 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6, u = x + Math.cos(a) * 0.8, v = z + Math.sin(a) * 0.8;
    b.tube([u, 0, v], [u, 0.44, v], 0.17, 0.13, plain ? 4 : 8);
  }
  for (const [p, q] of [[-0.7, 0], [0, -0.7]]) wall(x + p, z + q, x - p, z - q, -0.5, 0.75);
}

// A roof over a footway. line: places with the height of the floor, [x, z, y].
export function covered(t, line, { half = 1.42, color = 0x2f9e4f, roof = 0xdfe5e4, high = 2.75, step = 0 } = {}) {
  const { b, plain } = t;
  for (let i = 1; i < line.length; i++) {
    const [ax, az, ay] = line[i - 1], [cx, cz, cy] = line[i], w = front([ax, az], [cx, cz]), n = Math.max(1, Math.round(w.long / (step || (plain ? 7 : 3.5))));
    const p = (s, o, h) => { const q = w.at(s, 0, o); return [q[0], mix(ay, cy, s / w.long) + h, q[2]]; };
    b.use(color, KIND.paint, { night: 0.5 });
    for (let k = 0; k <= n; k++) {
      const s = (w.long * k) / n;
      for (const o of [-half, half]) b.beam(p(s, o, 0.2), p(s, o, high), 0.11);
      b.beam(p(s, -half, high), p(s, 0, high + 0.35), 0.09, 0.12).beam(p(s, 0, high + 0.35), p(s, half, high), 0.09, 0.12);
    }
    for (const o of [-half, half]) b.beam(p(0, o, high), p(w.long, o, high), 0.1, 0.16);
    const o = half + 0.3;
    for (const k of [-1, 1]) {
      const c = [p(0, k * o, high), p(w.long, k * o, high), p(w.long, 0, high + 0.42), p(0, 0, high + 0.42)], uv = [[0, 0], [0, w.long], [o, w.long], [o, 0]];
      b.use(roof, KIND.ribs, { night: 0.1 });
      flat(b, c, UP, uv);
      b.use(0xeef0ef, 0, { night: 0.5, lit: 0.12 });
      flat(b, c.map(([x, y, z]) => [x, y - 0.03, z]), [0, -1, 0], uv);
    }
    b.use(LAMP, 0, { glow: 0.9 });
    for (let s = 1.5; s < w.long - 1; s += step || (plain ? 7 : 3.5)) b.beam(p(s, 0, high + 0.2), p(s + 1.2, 0, high + 0.2), 0.12, 0.05);
  }
}

// A new front in front of the walls of a building. line: its corners [x, z], inside: a place in the building,
// bands: from the bottom to the top, { to, color, kind, night, lit, glow, out } with heights above the street.
// color can be a function of the number of the panel. panel: about how wide each one is.
export function clad(t, line, inside, from, bands, { panel = 0, off = 0.45 } = {}) {
  const { b } = t;
  const sides = line.slice(1).map((q, i) => { const w = front(line[i], q), m = w.at(w.long / 2); return w.out[0] * (m[0] - inside[0]) + w.out[2] * (m[2] - inside[1]) < 0 ? { ...w, out: back(w.out) } : w; });
  const corner = (i, o) => { // pushed out along both walls that meet there
    const n0 = sides[Math.max(0, i - 1)].out, n1 = sides[Math.min(sides.length - 1, i)].out, x = n0[0] + n1[0], z = n0[2] + n1[2], l = x * x + z * z || 1;
    return [line[i][0] + (x * 2 * o) / l, line[i][1] + (z * 2 * o) / l];
  };
  let along = 0, number = 0;
  sides.forEach((w, i) => {
    const n = panel ? Math.max(1, Math.round(w.long / (t.plain ? panel * 3 : panel))) : 1;
    for (let k = 0; k < n; k++, number++) {
      let low = from;
      for (const { to, color, kind = KIND.panel, night = 0.25, lit = 0, glow = 0, out = 0 } of bands) {
        const o = off + out, p = corner(i, o), q = corner(i + 1, o), at = (s, y) => [mix(p[0], q[0], s), y, mix(p[1], q[1], s)], s0 = k / n, s1 = (k + 1) / n;
        b.use(typeof color === 'function' ? color(number) : color, kind, { night, lit, glow });
        flat(b, [at(s0, low), at(s1, low), at(s1, to), at(s0, to)], w.out, [[along + s0 * w.long, low], [along + s1 * w.long, low], [along + s1 * w.long, to], [along + s0 * w.long, to]]);
        // The edges of bands that stand out, and the top of all.
        if (out > 0.02 || to === bands.at(-1).to) {
          for (const [y, dir] of [[to, 1], [low, -1]]) flat(b, [at(s0, y), at(s1, y), inward(at(s1, y), w, o), inward(at(s0, y), w, o)], [0, dir, 0]);
        }
        low = to;
      }
    }
    along += w.long;
  });
  // The two open ends.
  for (const [i, w, k] of [[0, sides[0], -1], [line.length - 1, sides.at(-1), 1]]) {
    let low = from;
    for (const { to, color, kind = KIND.panel, night = 0.25, lit = 0, glow = 0, out = 0 } of bands) {
      const p = corner(i, off + out), q = line[i];
      b.use(typeof color === 'function' ? color(0) : color, kind, { night, lit, glow });
      flat(b, [[q[0], low, q[1]], [p[0], low, p[1]], [p[0], to, p[1]], [q[0], to, q[1]]], [w.along[0] * k, 0, w.along[2] * k]);
      low = to;
    }
  }
}
const inward = ([x, y, z], w, o) => [x - w.out[0] * o, y, z - w.out[2] * o];

// A large name on a wall. from, to: the wall, inside: a place in the building. s: where its middle is, from 0 to 1.
export function nameOn(t, name, from, to, inside, y, w, h, { s = 0.5, off = 0.9, color = 0x22262b } = {}) {
  let f = front(from, to), at = s;
  const m = f.at(f.long / 2);
  if (f.out[0] * (m[0] - inside[0]) + f.out[2] * (m[2] - inside[1]) < 0) [f, at] = [front(to, from), 1 - s];
  const c = f.long * at, p = (a, k, o) => f.at(c + a, y + k, o);
  t.b.use(color, KIND.paint, { night: 0.3 });
  for (const [k, dir] of [[h + 0.12, UP], [-0.12, [0, -1, 0]]]) flat(t.b, [p(-w / 2 - 0.12, k, 0), p(w / 2 + 0.12, k, 0), p(w / 2 + 0.12, k, off), p(-w / 2 - 0.12, k, off)], dir);
  for (const k of [-1, 1]) flat(t.b, [p(k * (w / 2 + 0.12), -0.12, 0), p(k * (w / 2 + 0.12), -0.12, off), p(k * (w / 2 + 0.12), h + 0.12, off), p(k * (w / 2 + 0.12), h + 0.12, 0)], f.along.map((v) => v * k));
  flat(t.b, [p(-w / 2 - 0.12, -0.12, off), p(w / 2 + 0.12, -0.12, off), p(w / 2 + 0.12, h + 0.12, off), p(-w / 2 - 0.12, h + 0.12, off)], f.out);
  // Out is to the left of the way, so the reader sees its beginning on the right.
  board(t, name, [p(w / 2, 0, off + 0.03), p(-w / 2, 0, off + 0.03), p(-w / 2, h, off + 0.03), p(w / 2, h, off + 0.03)]);
}

// The sign of a shop, over the made-up one that the walls of the city have at the same place.
export function shopSign(t, name, [, x, z, turn, y, w, h], back) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (d, k, up) => [x + c * d - s * k, y + up, z + s * d + c * k];
  const W = w / 2 + 0.06, top = h + 0.04, out = 0.16;
  t.b.use(back, KIND.paint, { night: 0.5 });
  flat(t.b, [at(0, -W, top), at(0, W, top), at(out, W, top), at(out, -W, top)], UP);
  flat(t.b, [at(0, -W, -0.04), at(0, W, -0.04), at(out, W, -0.04), at(out, -W, -0.04)], [0, -1, 0]);
  for (const k of [-1, 1]) flat(t.b, [at(0, k * W, -0.04), at(out, k * W, -0.04), at(out, k * W, top), at(0, k * W, top)], [-s * k, 0, c * k]);
  board(t, name, [at(out, W, -0.04), at(out, -W, -0.04), at(out, -W, top), at(out, W, top)]);
}

// ---------- covered bridges ----------
// A covered bridge made of straight pieces, as at Abdullah Hukum and Bandar Utama: a wall up to the waist, glass above, posts, a floor
// frame, a ceiling and a roof with a ridge, lamps, and a wall with two glass doors and a board where it ends.
// lines: the pieces of each bridge, [x, z, metres above the ground], as `links` in shared/stations.js has them.

// look: dark (frames), panel (the KIND of the wall), ceiling ([colour, look of b.use]), silver (the roof), brace (the colour of the cross
// bracing under the floor, or none), chain (the lines are one bridge: it opens only at its first and closes only at its last),
// board (the board at the end of line n, or none), half (so far the glass stands from the middle).
export function* coveredLinks(t, lines, { dark, panel = KIND.panel, ceiling, silver = 0xc6ccd0, glass = GLASS, lamp = LAMP, brace = null, chain = false, board = () => null, half = 1.75 }) {
  const { b, g, plain } = t;
  for (const [n, line] of lines.entries()) {
    yield;
    for (let i = 1; i < line.length; i++) {
      const [from, to] = [line[i - 1], line[i]], w = front([from[0], from[1]], [to[0], to[1]]);
      const y0 = t.ground(from[0], from[1]) + from[2], y1 = t.ground(to[0], to[1]) + to[2];
      const first = i === 1, last = i === line.length - 1;
      const p = (s, o, h) => { const q = w.at(s, 0, o); return [q[0], mix(y0, y1, s / w.long) + h, q[2]]; };
      const a = first && (!chain || n === 0) ? 0.3 : -0.25, e = last && (!chain || n === lines.length - 1) ? w.long : w.long + 0.25;
      // The wall below the glass, and glass above, on both sides.
      for (const k of [-1, 1]) {
        b.use(dark, panel, { night: 0.35 });
        const low = [p(a, k * half, -0.45), p(e, k * half, -0.45), p(e, k * half, 0.95), p(a, k * half, 0.95)];
        flat(b, low, [w.out[0] * k, 0, w.out[2] * k]);
        flat(b, low, [-w.out[0] * k, 0, -w.out[2] * k]);
        g.use(glass, KIND.glass, { glow: 0.03 });
        g.face(k > 0 ? [p(a, k * half, 0.95), p(e, k * half, 0.95), p(e, k * half, 2.75), p(a, k * half, 2.75)] : [p(e, k * half, 0.95), p(a, k * half, 0.95), p(a, k * half, 2.75), p(e, k * half, 2.75)]);
      }
      // Posts of dark steel every 2.6 m (5.2 m on weak devices), with a rail on top of the wall.
      b.use(dark, KIND.steel, { night: 0.3 });
      const step = plain ? 5.2 : 2.6, count = Math.max(1, Math.round(w.long / step));
      for (let q = 0; q <= count; q++) {
        const s = (w.long * q) / count;
        for (const k of [-1, 1]) b.beam(p(s, k * half, -0.45), p(s, k * half, 2.85), 0.1, 0.14);
        if (!plain) b.beam(p(s, -half, 2.85), p(s, half, 2.85), 0.09, 0.12);
      }
      // Cross bracing under the floor: two diagonals in every bay of 3 m.
      if (brace !== null && !plain) {
        b.use(brace, KIND.steel, { night: 0.2 });
        const bays = Math.max(1, Math.round(w.long / 3));
        for (let q = 0; q < bays; q++) {
          const s0 = (w.long * q) / bays, s1 = (w.long * (q + 1)) / bays;
          b.beam(p(s0, -half, -0.5), p(s1, half, -0.5), 0.07, 0.12);
          b.beam(p(s0, half, -0.5), p(s1, -half, -0.5), 0.07, 0.12);
        }
      }
      // The floor frame below, the ceiling and the roof.
      b.use(dark, KIND.paint, { night: 0.2 });
      flat(b, [p(a, -half - 0.12, -0.5), p(e, -half - 0.12, -0.5), p(e, half + 0.12, -0.5), p(a, half + 0.12, -0.5)], [0, -1, 0]);
      b.use(ceiling[0], KIND.paint, ceiling[1]);
      flat(b, [p(a, -half, 2.8), p(e, -half, 2.8), p(e, half, 2.8), p(a, half, 2.8)], [0, -1, 0]);
      b.use(silver, KIND.ribs, { night: 0.08 });
      const ridge = [p(a, -half - 0.2, 2.92), p(e, -half - 0.2, 2.92), p(e, 0, 3.25), p(a, 0, 3.25)], ridge2 = [p(a, 0, 3.25), p(e, 0, 3.25), p(e, half + 0.2, 2.92), p(a, half + 0.2, 2.92)];
      flat(b, ridge, UP);
      flat(b, ridge2, UP);
      b.use(dark, KIND.paint, { night: 0.2 });
      for (const k of [-1, 1]) flat(b, [p(a, k * (half + 0.2), 2.8), p(e, k * (half + 0.2), 2.8), p(e, k * (half + 0.2), 2.92), p(a, k * (half + 0.2), 2.92)], [w.out[0] * k, 0, w.out[2] * k]);
      b.use(lamp, 0, { glow: 0.9 });
      for (let s = 1.2; s < w.long - 1.6; s += plain ? 8 : 4) flat(b, [p(s, -0.12, 2.78), p(s + 1.4, -0.12, 2.78), p(s + 1.4, 0.12, 2.78), p(s, 0.12, 2.78)], [0, -1, 0]);
      const name = last && board(n);
      if (name) linkEnd(t, w, p, y1, name, { dark, glass, half });
    }
  }
}

// The end of a covered bridge: a wall of dark panels with two glass doors shuts it, and a board says where it leads. People walking
// along the bridge see it from the front.
function linkEnd({ b, g, signs, part, move, wall }, w, p, floor, name, { dark, glass, half }) {
  const E = w.long - 0.05, back = [-w.along[0], 0, -w.along[2]];
  b.use(dark, KIND.panel, { night: 0.35 });
  flat(b, [p(E, -half, -0.45), p(E, half, -0.45), p(E, half, 2.85), p(E, -half, 2.85)], back);
  b.use(dark, KIND.steel, { night: 0.3 });
  for (const o of [-1.3, 0, 1.3]) b.beam(p(E - 0.03, o, 0), p(E - 0.03, o, 2.4), 0.1, 0.1);
  b.beam(p(E - 0.03, -1.3, 2.4), p(E - 0.03, 1.3, 2.4), 0.1, 0.1);
  g.use(glass, KIND.glass, { glow: 0.03 });
  for (const [o0, o1] of [[-1.25, -0.05], [0.05, 1.25]]) flat(g, [p(E - 0.02, o0, 0), p(E - 0.02, o1, 0), p(E - 0.02, o1, 2.35), p(E - 0.02, o0, 2.35)], back);
  const q = (o, h) => move(...p(E - 0.06, o, h));
  signs.add([q(1.25, 2.45), q(-1.25, 2.45), q(-1.25, 2.83), q(1.25, 2.83)], part(name));
  const [a, c] = [w.at(E, 0, half + 0.1), w.at(E, 0, -half - 0.1)];
  wall(a[0], a[2], c[0], c[2], floor - 0.6, floor + 3.4);
}

// Piers under covered bridges at these places [x, z]: a column with a cap across the bridge. radius of the column, cap: half as long
// as the cap, stop: so far from its middle people bump into it.
export function linkPiers(t, lines, places, { radius = 0.5, cap = 1.9, stop = 0.42, color = 0xb9b6ae } = {}) {
  const { b, plain, wall } = t;
  for (const [x, z] of places) {
    // How high the floor of the bridge is here, and the way it runs.
    let best = null;
    for (const line of lines) for (let i = 1; i < line.length; i++) {
      const [a, c] = [line[i - 1], line[i]], dx = c[0] - a[0], dz = c[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z);
      if (!best || d < best.d) best = { d, y: mix(t.ground(a[0], a[1]) + a[2], t.ground(c[0], c[1]) + c[2], k), dir: [dx, dz] };
    }
    const { y, dir } = best, g = t.ground(x, z), l = Math.hypot(...dir), ax = dir[0] / l, az = dir[1] / l;
    b.use(color, KIND.concrete, { night: 0.25 }).tube([x, g - 0.4, z], [x, y - 0.75, z], radius, radius, plain ? 6 : 12, false);
    b.beam([x - az * cap, y - 0.5, z + ax * cap], [x + az * cap, y - 0.5, z - ax * cap], 0.9, 0.5);
    for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) wall(x + p * stop, z + q * stop, x + q * stop, z - p * stop, g - 0.4, y - 0.7);
  }
}
