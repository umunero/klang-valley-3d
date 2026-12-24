// Masjid Jamek (1909, A. B. Hubback), the old brick mosque where the rivers Klang and Gombak meet.
// A prayer hall with three white onion domes, scalloped arches on pairs of slim columns, an open
// marble courtyard with arcades and two banded minarets.

import { KIND, triangles } from '../world/build.js';

// Places in the building: e metres from the back wall towards the courtyard (east south east),
// s metres to the right of the middle line (south south west). The floor plan is from OpenStreetMap.
const MID = [-15.2, 0.8], E = [0.952, 0.306], S = [-0.306, 0.952];
const move = (e, y, s) => [MID[0] + e * E[0] + s * S[0], y, MID[1] + e * E[1] + s * S[1]];
const turn = ([x, y, z]) => [x * E[0] + z * S[0], y, x * E[1] + z * S[1]];

// Heights.
const FLOOR = 1.2; // the platform of the hall and courtyard
const HIGH = 2.2; // the platform of the south wing, where the land rises
const ROOF = 7.6; // flat roof of the prayer hall
const SIDE = 5.8; // flat roof of the arcades beside the courtyard
const DEEP = -4.5; // the platform walls go down into the river bank

const HALL = 11.5, FRONT = 14.6, EAST = 31.5, HALF = 16.4, OUTER = 21.4;
const MINARET = [31.5, 16.2];
const DOMES = [[7.5, 0, 6, 3.3, 8.2], [7.5, -11.2, 3.8, 2.1, 5.1], [7.5, 11.2, 3.8, 2.1, 5.1]]; // e, s, radius, drum, height

// Own surfaces (see paint below).
const BRICK = 20, BANDS = 21, TRIM = 22, DOME = 23, MARBLE = 24, PANE = 25, DOOR = 26, PARAPET = 27, FARARCH = 28, DECK = 29, WATER = 30;

const C = {
  brick: 0x8d4332, trim: 0xdcd2ba, dome: 0xd9d8d1, marble: 0xc6c3ba, plinth: 0xbdb6a6, roof: 0x9b988f,
  gold: 0xb8923c, wood: 0x4d3426, pane: 0x3a4650, water: 0x3d5a55, tiles: 0x70524a, lamp: 0xf0d9a8,
};
const BRICKS = [C.brick, BRICK];

// ---------- walls and arches ----------

// A straight wall. s runs rightwards as seen from outside, y is up, d goes into the wall.
function wall([x0, z0], [x1, z1]) {
  const len = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / len, dz = (z1 - z0) / len;
  const map = (s, y, d = 0) => [x0 + dx * s + dz * d, y, z0 + dz * s - dx * d];
  map.len = len;
  return map;
}

// A flat piece of a wall from [s, y] corners, counter-clockwise seen from outside.
function sheet(b, map, pts, d = 0, shift = 0) {
  b.face(pts.map(([s, y]) => map(s, y, d)), null, pts.map(([s, y]) => [s - shift, y]));
}
const rect = (b, map, s0, s1, y0, y1, d = 0) => sheet(b, map, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], d);

// A block in wall terms (walls run along the two axes of the building).
function block(b, map, s0, s1, y0, y1, d0, d1, sides) {
  const p = map(s0, y0, d0), q = map(s1, y1, d1);
  b.box(p[0], q[0], y0, y1, p[2], q[2], sides);
}

// Half of a pointed arch, from the springing (a, 0) to the point (0, rise). Lobes make it scalloped.
function curve(a, rise, lobes = 0, bump = 0, per = 4) {
  const d = (rise * rise - a * a) / (2 * a), R = a + d, top = Math.acos(d / R);
  const n = lobes ? lobes * per : per;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, q = top * t;
    const r = R + (lobes ? bump * Math.abs(Math.sin(Math.PI * lobes * t)) ** 0.7 : 0);
    return [r * Math.cos(q) - d, r * Math.sin(q)];
  });
}

// The whole line of an opening, from the left springing over the point to the right springing.
function outline(c, hs, half) {
  const left = half.map(([x, y]) => [c - x, hs + y]);
  const right = half.slice(0, -1).reverse().map(([x, y]) => [c + x, hs + y]);
  return [...left, ...right];
}

// Fills a flat shape of any outline with triangles.
function fill(b, map, pts, d, back = false) {
  for (const t of triangles(pts)) {
    const [p, q, r] = t.map((i) => pts[i]);
    const ccw = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
    sheet(b, map, ccw !== back ? [p, q, r] : [p, r, q], d);
  }
}

// The white band that follows an arch, a little proud of the wall.
function archFrame(b, map, c, hs, a, rise, width, { lobes = 0, bump = 0, per = 4, jamb = null, d = -0.06 } = {}) {
  const inner = curve(a, rise, lobes, bump, per);
  const outer = curve(a + width, rise + width * 1.3, 0, 0, inner.length - 1);
  const p = outline(c, hs, inner), q = outline(c, hs, outer);
  for (let i = 1; i < p.length; i++) sheet(b, map, [p[i - 1], p[i], q[i], q[i - 1]], d);
  if (jamb !== null) {
    rect(b, map, c - a - width, c - a, jamb, hs, d);
    rect(b, map, c + a, c + a + width, jamb, hs, d);
  }
}

// One bay of an arcade: the wall above the springing with the arch cut into it, seen from both sides.
function arch(b, map, x0, x1, { hs, a, rise, top, thick, lobes = 0, bump = 0, per = 3, frame = 0.2, skin = [C.trim, TRIM], inside = [C.trim, TRIM] }) {
  const c = (x0 + x1) / 2;
  const line = outline(c, hs, curve(a, rise, lobes, bump, per));
  const shape = [[x0, hs], ...line, [x1, hs], [x1, top], [x0, top]];
  b.use(...skin);
  fill(b, map, shape, 0);
  b.use(...inside);
  fill(b, map, shape, thick, true);
  b.use(C.trim, TRIM);
  // The thickness seen under the arch.
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    b.face([map(p[0], p[1], 0), map(p[0], p[1], thick), map(q[0], q[1], thick), map(q[0], q[1], 0)], null,
      [[0, p[1]], [thick, p[1]], [thick, q[1]], [0, q[1]]]);
  }
  if (frame) archFrame(b, map, c, hs, a, rise, frame, { lobes, bump, per });
}

// Two slim columns side by side under one capital.
function columns(b, map, s, y0, hs, thick, sides = 7) {
  const d = thick / 2;
  b.use(C.trim, TRIM);
  block(b, map, s - 0.36, s + 0.36, y0, y0 + 0.32, 0.02, thick - 0.02, 'xXYzZ');
  for (const o of [-0.19, 0.19]) {
    const p = map(s + o, y0 + 0.32, d), q = map(s + o, hs - 0.36, d);
    b.tube(p, q, 0.12, 0.095, sides, false);
  }
  block(b, map, s - 0.34, s + 0.34, hs - 0.36, hs - 0.2, 0.04, thick - 0.04, 'xXyzZ');
  block(b, map, s - 0.42, s + 0.42, hs - 0.2, hs, -0.05, thick + 0.05, 'xXyYzZ');
}

// A striped square pier with a white base and capital, for corners.
function pier(b, x, z, y0, hs, top, r = 0.36) {
  b.use(C.trim, TRIM);
  b.box(x - r - 0.08, x + r + 0.08, y0, y0 + 0.4, z - r - 0.08, z + r + 0.08, 'xXYzZ');
  b.box(x - r - 0.08, x + r + 0.08, hs - 0.22, hs, z - r - 0.08, z + r + 0.08);
  b.use(C.brick, BANDS);
  b.box(x - r, x + r, y0 + 0.4, hs - 0.22, z - r, z + r, 'xXzZ');
  b.box(x - r + 0.02, x + r - 0.02, hs, top, z - r + 0.02, z + r - 0.02, 'xXzZ');
}

// A row of equal bays with paired columns between them.
function arcade(b, map, n, opts, from = 0, to = map.len) {
  const wide = (to - from) / n, thick = opts.thick;
  const a = wide / 2 - (opts.margin ?? 0.34);
  for (let i = 0; i < n; i++) {
    const x0 = from + i * wide;
    arch(b, map, x0, x0 + wide, { ...opts, a, rise: opts.rise ?? a * 1.25 });
    if (i) columns(b, map, x0, opts.floor, opts.hs, thick);
  }
}

// A small pointed battlement.
function merlon(b, map, s, y, w, h, d0, d1) {
  const shape = [[s - w, y], [s + w, y], [s + w, y + h * 0.55], [s, y + h], [s - w, y + h * 0.55]];
  sheet(b, map, shape, d0);
  b.face([...shape].reverse().map(([u, v]) => map(u, v, d1)), null, [...shape].reverse());
  for (const [p, q] of [[shape[2], shape[3]], [shape[3], shape[4]]]) {
    b.face([map(p[0], p[1], d0), map(p[0], p[1], d1), map(q[0], q[1], d1), map(q[0], q[1], d0)]);
  }
}

// Cornice, low white wall with sunk panels and battlements along the top of a wall.
function parapet(b, map, y, s0 = 0, s1 = map.len, { teeth = true, step = 0.72 } = {}) {
  b.use(C.trim, TRIM);
  block(b, map, s0 - 0.001, s1 + 0.001, y - 0.42, y - 0.3, -0.12, 0, 'xXyYzZ');
  block(b, map, s0, s1, y - 0.14, y + 0.04, -0.3, 0.06);
  b.use(C.trim, PARAPET);
  // Both faces count their height from the foot of the wall, for the painted panels.
  const panel = [[s0, y + 0.04], [s1, y + 0.04], [s1, y + 0.62], [s0, y + 0.62]], uv = panel.map(([u, v]) => [u, v - y - 0.04]);
  b.face(panel.map(([u, v]) => map(u, v, -0.06)), null, uv);
  b.face([...panel].reverse().map(([u, v]) => map(u, v, 0.24)), null, [...uv].reverse());
  b.use(C.trim, TRIM);
  block(b, map, s0, s1, y + 0.04, y + 0.62, -0.06, 0.24, 'Y');
  block(b, map, s0, s0 + 0.001, y + 0.04, y + 0.62, -0.06, 0.24, 'xXzZ');
  block(b, map, s1 - 0.001, s1, y + 0.04, y + 0.62, -0.06, 0.24, 'xXzZ');
  if (!teeth) return;
  b.use(C.trim, TRIM);
  const n = Math.max(1, Math.round((s1 - s0) / step));
  for (let i = 0; i < n; i++) merlon(b, map, s0 + ((i + 0.5) * (s1 - s0)) / n, y + 0.62, step * 0.3, 0.42, -0.02, 0.18);
}

// ---------- windows and doors ----------

// A pointed window of coloured glass in a white frame, or a pair of wooden doors.
function opening(b, map, c, sill, a, hs, rise, { kind = PANE, color = C.pane, per = 4, ledge = true } = {}) {
  const line = outline(c, hs, curve(a, rise, 0, 0, per));
  const pts = [[c - a, sill], [c + a, sill], ...line.slice().reverse()];
  b.use(color, kind);
  b.face(pts.map(([s, y]) => map(s, y, -0.035)), null, pts.map(([s, y]) => [(s - c) / a, y - sill]));
  b.use(C.trim, TRIM);
  archFrame(b, map, c, hs, a, rise, 0.17, { per, jamb: sill, d: -0.075 });
  if (ledge) block(b, map, c - a - 0.25, c + a + 0.25, sill - 0.14, sill, -0.16, 0, 'xXyYz');
}

// ---------- round things ----------

// A straight piece with flat sides around an upright line. The pattern follows the true height.
function prism(b, x, z, y0, y1, r0, r1 = r0, n = 8, caps = '') {
  const at = (i, r, y) => {
    const q = ((i + 0.5) / n) * Math.PI * 2;
    return [x + Math.cos(q) * r, y, z + Math.sin(q) * r];
  };
  const side = 2 * r0 * Math.sin(Math.PI / n);
  for (let i = 0; i < n; i++) {
    b.face([at(i + 1, r0, y0), at(i, r0, y0), at(i, r1, y1), at(i + 1, r1, y1)], null,
      [[(i + 1) * side, y0], [i * side, y0], [i * side, y1], [(i + 1) * side, y1]]);
  }
  if (caps.includes('y')) b.face(Array.from({ length: n }, (_, i) => at(i, r0, y0)));
  if (caps.includes('Y')) b.face(Array.from({ length: n }, (_, i) => at(n - 1 - i, r1, y1)));
}

// Onion shape: [share of the radius, share of the height].
const ONION = [[0.9, 0], [0.99, 0.08], [1.045, 0.18], [1.045, 0.28], [1.0, 0.39], [0.9, 0.5], [0.75, 0.61], [0.56, 0.72], [0.37, 0.81], [0.22, 0.88], [0.12, 0.94], [0.07, 1]];
const SMALL = [ONION[0], ONION[2], ONION[4], ONION[6], ONION[8], ONION[10], ONION[11]];

// A ribbed onion dome with smooth sides. parts: pieces of the circle for each rib.
function dome(b, x, z, y0, R, H, ribs, { parts = 4, bulge = 0.045, shape = ONION } = {}) {
  const n = ribs * parts;
  const tilt = (v) => ((v / parts) * 2 - 1) * 0.34; // the normal leans away from the middle of a rib
  const long = [0];
  for (let j = 1; j < shape.length; j++) long.push(long[j - 1] + Math.hypot((shape[j][0] - shape[j - 1][0]) * R, (shape[j][1] - shape[j - 1][1]) * H));
  const point = (i, j) => {
    const q = (i / n) * Math.PI * 2;
    const r = R * shape[j][0] * (1 + (parts > 1 ? bulge * Math.sqrt(Math.abs(Math.sin((q * ribs) / 2))) : 0));
    return [x + Math.cos(q) * r, y0 + shape[j][1] * H, z + Math.sin(q) * r];
  };
  const normal = (i, j, lean) => {
    const a = shape[Math.max(0, j - 1)], c = shape[Math.min(shape.length - 1, j + 1)];
    const out = (c[1] - a[1]) * H, up = -(c[0] - a[0]) * R, l = Math.hypot(out, up);
    const q = (i / n) * Math.PI * 2 + (parts > 1 ? lean : 0);
    return turn([(Math.cos(q) * out) / l, up / l, (Math.sin(q) * out) / l]);
  };
  for (let j = 1; j < shape.length; j++) {
    for (let i = 0; i < n; i++) {
      const k = i % parts;
      b.face([point(i + 1, j - 1), point(i, j - 1), point(i, j), point(i + 1, j)],
        [normal(i + 1, j - 1, tilt(k + 1)), normal(i, j - 1, tilt(k)), normal(i, j, tilt(k)), normal(i + 1, j, tilt(k + 1))],
        [[(i + 1) / parts, long[j - 1]], [i / parts, long[j - 1]], [i / parts, long[j]], [(i + 1) / parts, long[j]]]);
    }
  }
}

// The golden point on top of a dome: lotus cup, two balls and a spike.
function finial(b, x, z, y, h, sides = 8) {
  const at = (v) => [x, y + h * v, z];
  if (sides < 6) {
    // On the little turrets a ball and a spike are enough.
    b.use(C.gold, KIND.gold, { night: 0.35 });
    b.tube(at(0), at(0.32), h * 0.05, h * 0.13, 5, false);
    b.tube(at(0.32), at(1), h * 0.13, 0.01, 5, false);
    return;
  }
  b.use(C.trim, TRIM);
  b.tube(at(-0.03), at(0.14), h * 0.07, h * 0.16, sides, false);
  b.tube(at(0.14), at(0.17), h * 0.16, h * 0.05, sides, false);
  b.use(C.gold, KIND.gold, { night: 0.35 });
  const ball = (v, r) => {
    b.tube(at(v - r), at(v), h * r * 0.45, h * r, sides, false);
    b.tube(at(v), at(v + r), h * r, h * r * 0.45, sides, false);
  };
  b.tube(at(0.15), at(0.62), h * 0.028, h * 0.022, 5, false);
  ball(0.3, 0.11);
  ball(0.52, 0.075);
  ball(0.66, 0.045);
  b.tube(at(0.7), at(1), h * 0.022, 0.01, 5, false);
}

// A little corner turret: banded shaft, open kiosk and a small dome.
function turret(b, x, z, y, k = 1) {
  b.use(C.brick, BANDS);
  prism(b, x, z, y, y + 1.35 * k, 0.44 * k, 0.4 * k);
  b.use(C.trim, TRIM);
  prism(b, x, z, y + 1.35 * k, y + 1.5 * k, 0.46 * k, 0.6 * k, 8, 'Y');
  for (let i = 0; i < 6; i++) {
    const q = (i / 6) * Math.PI * 2, px = x + Math.cos(q) * 0.4 * k, pz = z + Math.sin(q) * 0.4 * k;
    b.tube([px, y + 1.5 * k, pz], [px, y + 2.2 * k, pz], 0.06 * k, 0.05 * k, 4, false);
  }
  prism(b, x, z, y + 2.18 * k, y + 2.34 * k, 0.62 * k, 0.5 * k, 8, 'yY');
  b.use(C.dome, DOME);
  dome(b, x, z, y + 2.32 * k, 0.45 * k, 0.72 * k, 8, { parts: 1, shape: SMALL });
  finial(b, x, z, y + 3.0 * k, 0.75 * k, 5);
}

// A lantern that lights up after dark.
function lantern(b, x, y, z, hang) {
  b.use(0x5a4a30, KIND.steel);
  b.tube([x, y + 0.3, z], [x, y + hang, z], 0.015, 0.015, 3, false);
  b.tube([x, y + 0.18, z], [x, y + 0.34, z], 0.19, 0.04, 6, false);
  b.use(C.lamp, KIND.paint, { night: 1, glow: 0.06 });
  b.tube([x, y - 0.18, z], [x, y + 0.18, z], 0.1, 0.17, 6, true);
}

// ---------- the parts of the mosque ----------

// The platform. Its walls go deep, so no gap shows at the river bank.
function platform(b) {
  const slab = (x0, x1, z0, z1, y, sides) => {
    b.use(C.plinth, TRIM);
    b.box(x0, x1, DEEP, y - 0.04, z0, z1, sides);
    b.use(C.trim, TRIM);
    b.box(x0 - (sides.includes('x') ? 0.14 : 0), x1 + (sides.includes('X') ? 0.14 : 0), y - 0.26, y,
      z0 - (sides.includes('z') ? 0.14 : 0), z1 + (sides.includes('Z') ? 0.14 : 0), sides + 'y');
  };
  slab(-1.6, 32.7, -21.6, 21.5, FLOOR, 'xX');
  slab(0.2, 35.5, -39.4, -21.6, FLOOR, 'xXz');
  slab(0.2, 36, 21.5, 39, HIGH, 'xXzZ');
  // The ends of the middle part that stick out past the wings.
  b.use(C.plinth, TRIM);
  b.box(-1.6, 0.2, DEEP, FLOOR - 0.04, -21.6, 21.5, 'zZ');
  // Marble floors.
  b.use(C.marble, MARBLE);
  b.face([[-1.6, FLOOR, 21.5], [32.7, FLOOR, 21.5], [32.7, FLOOR, -21.6], [-1.6, FLOOR, -21.6]]);
  b.face([[0.2, FLOOR, -21.6], [35.5, FLOOR, -21.6], [35.5, FLOOR, -39.4], [0.2, FLOOR, -39.4]]);
  b.face([[0.2, HIGH, 39], [36, HIGH, 39], [36, HIGH, 21.5], [0.2, HIGH, 21.5]]);
}

// The closed walls of the prayer hall: banded brick, coloured windows, three double doors.
function hallWalls(b) {
  const sides = [
    [wall([0, -HALF], [0, HALF]), [2.3, 5.8, 9.3, 23.5, 27, 30.5]], // back
    [wall([HALL, -HALF], [0, -HALF]), [2.2, 5.75, 9.3]], // north
    [wall([0, HALF], [HALL, HALF]), [2.2, 5.75, 9.3]], // south
  ];
  for (const [map, windows] of sides) {
    b.use(C.brick, BRICK);
    rect(b, map, 0, map.len, FLOOR, ROOF);
    for (const c of windows) {
      opening(b, map, c, FLOOR + 0.9, 0.7, FLOOR + 2.7, 1.0);
      opening(b, map, c, SIDE + 0.5, 0.36, SIDE + 0.95, 0.5, { per: 3 });
    }
    b.use(C.trim, TRIM);
    block(b, map, 0, map.len, FLOOR, FLOOR + 0.55, -0.08, 0, 'xXYzZ');
  }
  // Front wall behind the arches.
  const front = wall([HALL, HALF], [HALL, -HALF]);
  b.use(C.brick, BRICK);
  rect(b, front, 0, front.len, FLOOR, ROOF);
  for (const c of [HALF - 8.2, HALF, HALF + 8.2]) opening(b, front, c, FLOOR + 0.02, 1.1, FLOOR + 3.2, 1.5, { kind: DOOR, color: C.wood });
  for (const c of [2.6, 4.9, HALF - 4.4, HALF + 4.4, 27.9, 30.2]) opening(b, front, c, FLOOR + 1.0, 0.6, FLOOR + 2.8, 0.9);
  b.use(C.trim, TRIM);
  block(b, front, 0, front.len, FLOOR + 4.9, FLOOR + 5.1, -0.1, 0, 'xXyYzZ');
}

// The niche that shows the way to Mecca, on the outside of the back wall.
function mihrab(b) {
  const pts = [[0, -2.6], [-1.3, -1.6], [-1.3, 1.6], [0, 2.6]];
  for (let i = 1; i < pts.length; i++) {
    const map = wall(pts[i - 1], pts[i]);
    b.use(C.brick, BRICK);
    rect(b, map, 0, map.len, FLOOR, ROOF - 0.9);
    if (i === 2) opening(b, map, map.len / 2, FLOOR + 1.6, 0.55, FLOOR + 3.4, 0.8);
    b.use(C.trim, TRIM);
    block(b, wall(pts[i - 1], pts[i]), 0, map.len, FLOOR, FLOOR + 0.55, -0.08, 0, i === 2 ? 'xXYzZ' : 'xXzZ');
  }
  b.use(C.trim, TRIM);
  const cap = (y, grow) => pts.map(([x, z]) => [x - (x < 0 ? grow : 0), y, z * (1 + grow * 0.1)]);
  b.skin([cap(ROOF - 0.9, 0.25), cap(ROOF - 0.55, 0.25)], { closed: false });
  b.face(cap(ROOF - 0.55, 0.25).reverse());
  b.face(cap(ROOF - 0.9, 0.25));
  turret(b, -1.25, -1.9, ROOF - 0.6, 0.6);
  turret(b, -1.25, 1.9, ROOF - 0.6, 0.6);
}

// The front of the hall: five-metre arch in the middle, four scalloped arches on each side.
function hallFront(b) {
  const map = wall([FRONT, HALF], [FRONT, -HALF]), mid = HALF, T = 0.6;
  const opts = { floor: FLOOR, hs: FLOOR + 3.1, top: ROOF, thick: T, lobes: 4, bump: 0.13, rise: 1.75, frame: 0.26, skin: BRICKS };
  arcade(b, map, 4, opts, 0.02, mid - 3.5);
  arcade(b, map, 4, opts, mid + 3.5, map.len - 0.02);
  // The middle bay stands taller, in a square frame.
  const top = FLOOR + 8.4;
  arch(b, map, mid - 3.5, mid + 3.5, { hs: FLOOR + 3.9, a: 2.55, rise: 3.1, top, thick: T, lobes: 5, bump: 0.2, per: 4, frame: 0.34, skin: BRICKS });
  for (const s of [mid - 3.5, mid + 3.5]) {
    columns(b, map, s, FLOOR, FLOOR + 3.1, T);
    b.use(C.brick, BANDS);
    block(b, map, s - 0.36, s + 0.36, FLOOR + 3.1, top + 0.55, -0.2, T + 0.1, 'xXzZ');
    const p = map(s, 0, T / 2 - 0.05);
    turret(b, p[0], p[2], top + 0.55, 1.15);
    b.use(C.trim, TRIM);
    block(b, map, s - 0.45, s + 0.45, top + 0.4, top + 0.62, -0.3, T + 0.2);
  }
  // The raised frame round the middle arch.
  b.use(C.trim, TRIM);
  block(b, map, mid - 3.14, mid + 3.14, top - 0.75, top - 0.6, -0.1, 0, 'yYzZxX');
  for (const s of [mid - 3.06, mid + 2.96]) block(b, map, s, s + 0.1, FLOOR + 3.9, top - 0.75, -0.08, 0, 'xXzZ');
  parapet(b, map, top, mid - 3.14, mid + 3.14, { step: 0.56 });
  b.use(C.brick, BRICK);
  // Back of the raised part, seen from the roof.
  for (const [s0, s1] of [[mid - 3.5, mid + 3.5]]) rect(b, wall([FRONT - T, HALF - s1], [FRONT - T, HALF - s0]), 0, s1 - s0, ROOF, top);
  // Inside the tall arch: a second wall above the ceiling, with a row of small windows.
  const back = wall([FRONT - 1.2, 3.4], [FRONT - 1.2, -3.4]), under = ROOF - 0.55, lid = top - 0.5;
  b.use(C.brick, BRICK);
  rect(b, back, 0, back.len, under, lid);
  for (const s of [1.5, 2.45, 3.4, 4.35, 5.3]) opening(b, back, s, under + 0.3, 0.27, under + 0.85, 0.42, { per: 3, ledge: false });
  b.use(C.trim, TRIM);
  b.face([[FRONT - 1.2, lid, -3.4], [FRONT - T, lid, -3.4], [FRONT - T, lid, 3.4], [FRONT - 1.2, lid, 3.4]]);
  for (const z of [-3.4, 3.4]) {
    const cheek = z < 0 ? wall([FRONT - T, z], [FRONT - 1.2, z]) : wall([FRONT - 1.2, z], [FRONT - T, z]);
    rect(b, cheek, 0, cheek.len, under, lid);
  }
  // The open ends of the veranda.
  for (const [side, z] of [[-1, -HALF], [1, HALF]]) {
    const end = side < 0 ? wall([FRONT, z], [HALL, z]) : wall([HALL, z], [FRONT, z]);
    arch(b, end, 0, end.len, { hs: FLOOR + 3.1, a: end.len / 2 - 0.4, rise: 1.65, top: ROOF, thick: T, lobes: 4, bump: 0.12, skin: BRICKS });
    pier(b, FRONT - 0.34, z - side * 0.34, FLOOR, FLOOR + 3.1, ROOF - 0.45);
    pier(b, HALL + 0.2, z - side * 0.34, FLOOR, FLOOR + 3.1, ROOF - 0.45, 0.3);
  }
  // Lanterns in the arches and the ceiling of the veranda.
  const wide = (mid - 3.52) / 4;
  for (let i = 0; i < 4; i++) {
    for (const s of [0.02 + (i + 0.5) * wide, mid + 3.5 + (i + 0.5) * wide]) {
      const p = map(s, 0, 1.5);
      lantern(b, p[0], FLOOR + 3.7, p[2], ROOF - FLOOR - 4.25);
    }
  }
  lantern(b, FRONT - 1.5, FLOOR + 5.0, 0, ROOF - FLOOR - 5.55);
  b.use(C.trim, TRIM);
  b.face([[HALL, ROOF - 0.55, -HALF], [FRONT - 0.3, ROOF - 0.55, -HALF], [FRONT - 0.3, ROOF - 0.55, HALF], [HALL, ROOF - 0.55, HALF]]);
}

// The flat roof of the hall with its parapets and corner turrets.
function hallRoof(b) {
  b.use(C.roof, DECK);
  b.face([[0, ROOF, HALF], [FRONT, ROOF, HALF], [FRONT, ROOF, -HALF], [0, ROOF, -HALF]]);
  const front = wall([FRONT, HALF], [FRONT, -HALF]);
  parapet(b, front, ROOF, 0, HALF - 3.86);
  parapet(b, front, ROOF, HALF + 3.86, front.len);
  parapet(b, wall([0, -HALF], [0, HALF]), ROOF);
  parapet(b, wall([FRONT - 0.25, -HALF], [0.25, -HALF]), ROOF);
  parapet(b, wall([0.25, HALF], [FRONT - 0.25, HALF]), ROOF);
  for (const x of [0.15, FRONT - 0.15]) {
    for (const z of [-HALF + 0.15, HALF - 0.15]) turret(b, x, z, ROOF + 0.05, 1.25);
  }
  for (const z of [-5.6, 5.6]) turret(b, 0.15, z, ROOF + 0.05, 0.9);
}

// A dome on its eight-sided drum with a ring of arched windows.
function crown(b, x, z, R, drum, H) {
  const r = R * 0.97, y1 = ROOF + drum;
  const at = (i) => [x + Math.cos(((i + 0.5) / 8) * Math.PI * 2) * r, z + Math.sin(((i + 0.5) / 8) * Math.PI * 2) * r];
  for (let i = 0; i < 8; i++) {
    const map = wall(at(i + 1), at(i)), n = R > 5 ? 2 : 1;
    b.use(C.trim, TRIM);
    rect(b, map, 0, map.len, ROOF, y1);
    block(b, map, -0.1, 0.1, ROOF, y1 - 0.25, -0.1, 0, 'xXz');
    for (let k = 0; k < n; k++) {
      const c = ((k + 0.5) * map.len) / n, a = Math.min((map.len / n) * 0.27, 0.5);
      opening(b, map, c, ROOF + drum * 0.3, a, ROOF + drum * 0.3 + drum * 0.3, a * 1.35, { per: 3, ledge: false });
    }
    // Battlements like petals around the foot of the dome.
    b.use(C.trim, TRIM);
    const teeth = R > 5 ? 6 : 4;
    for (let k = 0; k < teeth; k++) merlon(b, map, ((k + 0.5) * map.len) / teeth, y1 + 0.28, (map.len / teeth) * 0.36, R * 0.11, -0.12, 0.06);
  }
  b.use(C.trim, TRIM);
  prism(b, x, z, ROOF, ROOF + 0.3, r + 0.22, r + 0.22, 8, 'Y');
  prism(b, x, z, y1 - 0.22, y1 + 0.02, r + 0.02, r + 0.32, 8);
  prism(b, x, z, y1 + 0.02, y1 + 0.3, r + 0.32, r + 0.32, 8, 'Y');
  prism(b, x, z, y1 + 0.3, y1 + 0.55, R * 0.93, R * 0.9, 32);
  b.use(C.dome, DOME);
  dome(b, x, z, y1 + 0.5, R, H, R > 5 ? 20 : 14);
  finial(b, x, z, y1 + 0.5 + H - 0.05, R > 5 ? 2.45 : 1.8);
}

// The arcades along the north and south of the hall and courtyard.
function sideArcades(b) {
  const T = 0.5, hs = FLOOR + 2.55;
  for (const side of [-1, 1]) {
    const inner = side * HALF, outer = side * OUTER;
    const outMap = side < 0 ? wall([27.7, outer], [4, outer]) : wall([4, outer], [27.7, outer]);
    const inMap = side < 0 ? wall([FRONT, inner], [27.7, inner]) : wall([27.7, inner], [FRONT, inner]);
    const opts = { floor: FLOOR, hs, top: SIDE, thick: T, lobes: 3, bump: 0.12, rise: 1.6, skin: BRICKS };
    arcade(b, outMap, 7, { ...opts, lobes: 0, per: 5 });
    arcade(b, inMap, 4, opts);
    for (const x of [4.3, 27.4]) {
      pier(b, x, outer - side * 0.3, FLOOR, hs, SIDE - 0.45, 0.3);
    }
    pier(b, FRONT + 0.3, inner + side * 0.3, FLOOR, hs, SIDE - 0.45, 0.3);
    pier(b, 27.4, inner + side * 0.3, FLOOR, hs, SIDE - 0.45, 0.3);
    // East end: one wide arch. West end: a wall with a window.
    const east = side < 0 ? wall([27.7, inner], [27.7, outer]) : wall([27.7, outer], [27.7, inner]);
    arch(b, east, 0, east.len, { hs, a: 1.9, rise: 2.0, top: SIDE, thick: T, lobes: 4, bump: 0.13, skin: BRICKS });
    const west = side < 0 ? wall([4, outer], [4, inner]) : wall([4, inner], [4, outer]);
    b.use(C.brick, BRICK);
    rect(b, west, 0, west.len, FLOOR, SIDE);
    opening(b, west, west.len / 2, FLOOR + 0.9, 0.8, FLOOR + 2.5, 1.1);
    // Roof, ceiling, parapet.
    const [z0, z1] = [Math.min(inner, outer), Math.max(inner, outer)];
    b.use(C.roof, DECK);
    b.face([[4, SIDE, z1], [27.7, SIDE, z1], [27.7, SIDE, z0], [4, SIDE, z0]]);
    b.use(C.trim, TRIM);
    b.face([[4, SIDE - 0.5, z0], [27.7, SIDE - 0.5, z0], [27.7, SIDE - 0.5, z1], [4, SIDE - 0.5, z1]]);
    for (let i = 1; i < 7; i++) {
      const x = 4 + (23.7 * i) / 7;
      b.box(x - 0.16, x + 0.16, SIDE - 0.72, SIDE - 0.5, z0 + 0.5, z1 - 0.5, 'xXy');
    }
    parapet(b, outMap, SIDE, 0, outMap.len, { step: 0.86 });
    parapet(b, inMap, SIDE, 0, inMap.len, { step: 0.82 });
    parapet(b, east, SIDE, 0.26, east.len - 0.26);
    parapet(b, west, SIDE, 0.26, west.len - 0.26);
    for (const x of [4.15, 27.55]) turret(b, x, outer - side * 0.15, SIDE + 0.05, 0.85);
    turret(b, 27.55, inner + side * 0.15, SIDE + 0.05, 0.85);
    // Low walls between the outer columns, except at the middle bay.
    const wide = outMap.len / 7;
    if (side < 0) for (let i = 0; i < 7; i++) if (i !== 3) balustrade(b, outMap, i * wide + 0.36, (i + 1) * wide - 0.36, FLOOR, 0.25);
    if (side > 0) for (let i = 0; i < 7; i++) if (i !== 3) balustrade(b, outMap, i * wide + 0.36, (i + 1) * wide - 0.36, HIGH, 0.25);
    for (let i = 0; i < 4; i++) lantern(b, FRONT + (i + 0.5) * 3.27, FLOOR + 3.2, side * (HALF + 2.5), SIDE - FLOOR - 3.7);
  }
  // Steps from the south arcade up to the south wing.
  const wide = 23.7 / 7, x0 = 4 + wide * 3 + 0.36, x1 = 4 + wide * 4 - 0.36;
  b.use(C.marble, MARBLE);
  const n = 6, tread = 0.3;
  for (let i = 0; i < n; i++) {
    const z = 21.5 - (n - i) * tread, y = FLOOR + ((HIGH - FLOOR) * (i + 1)) / n;
    b.box(x0, x1, FLOOR, y, z, z + tread, 'xXYz');
  }
}

// A rail on little posts, standing on the floor of a wall line.
function balustrade(b, map, s0, s1, y, d) {
  b.use(C.trim, TRIM);
  block(b, map, s0, s1, y, y + 0.12, d - 0.1, d + 0.1, 'YzZ');
  block(b, map, s0, s1, y + 0.82, y + 0.96, d - 0.09, d + 0.09, 'xXyYzZ');
  const n = Math.max(2, Math.round((s1 - s0) / 0.42));
  for (let i = 0; i < n; i++) {
    const s = s0 + ((i + 0.5) * (s1 - s0)) / n;
    block(b, map, s - 0.075, s + 0.075, y + 0.12, y + 0.82, d - 0.05, d + 0.05, 'xXzZ');
  }
}

// The open wall that closes the courtyard on the east, with the gate in the middle.
function eastWall(b) {
  const map = wall([EAST, 13.9], [EAST, -13.9]), mid = 13.9, T = 0.55;
  const hs = FLOOR + 2.0, top = FLOOR + 3.9;
  const opts = { floor: FLOOR, hs, top, thick: T, lobes: 3, bump: 0.11, rise: 1.35, skin: BRICKS };
  arcade(b, map, 4, opts, 0, mid - 2.4);
  arcade(b, map, 4, opts, mid + 2.4, map.len);
  const gate = FLOOR + 5.7;
  arch(b, map, mid - 2.4, mid + 2.4, { hs: FLOOR + 2.7, a: 1.7, rise: 2.0, top: gate, thick: T, lobes: 4, bump: 0.15, frame: 0.26, skin: BRICKS });
  for (const s of [mid - 2.4, mid + 2.4]) {
    columns(b, map, s, FLOOR, hs, T);
    b.use(C.brick, BANDS);
    block(b, map, s - 0.34, s + 0.34, hs, gate + 0.35, -0.16, T + 0.08, 'xXzZ');
    const p = map(s, 0, T / 2);
    b.use(C.trim, TRIM);
    block(b, map, s - 0.43, s + 0.43, gate + 0.25, gate + 0.45, -0.26, T + 0.18);
    turret(b, p[0], p[2], gate + 0.42, 0.95);
  }
  parapet(b, map, gate, mid - 2.06, mid + 2.06, { step: 0.52 });
  b.use(C.trim, TRIM);
  rect(b, wall([EAST - T, -2.4], [EAST - T, 2.4]), 0, 4.8, top, gate);
  for (const [s0, s1] of [[0, mid - 2.74], [mid + 2.74, map.len]]) {
    b.use(C.trim, TRIM);
    block(b, map, s0, s1, top - 0.02, top, 0, T, 'Y');
    parapet(b, map, top, s0, s1);
    const wide = (s1 - s0 + 0.34) / 4;
    for (let i = 0; i < 4; i++) {
      const c = s0 + i * wide;
      balustrade(b, map, (s0 < 1 ? c : c + 0.34) + 0.36, (s0 < 1 ? c : c + 0.34) + wide - 0.36, FLOOR, T / 2);
    }
  }
}

// One minaret: eight banded sides, two galleries, a top gallery with a kiosk and a small dome.
function minaret(b, x, z) {
  b.use(C.plinth, TRIM);
  prism(b, x, z, DEEP, FLOOR + 0.35, 2.75, 2.75, 8, 'Y');
  b.use(C.trim, TRIM);
  prism(b, x, z, FLOOR + 0.35, FLOOR + 0.75, 2.55, 2.45, 8, 'Y');
  const shafts = [[FLOOR + 0.75, 6.6, 2.3], [7.0, 12.0, 1.92], [12.55, 17.9, 1.62], [18.4, 20.9, 1.4]];
  for (const [y0, y1, r] of shafts) {
    b.use(C.brick, BANDS);
    prism(b, x, z, y0, y1, r, r * 0.95);
    // A thin white roll on each corner.
    b.use(C.trim, TRIM);
    for (let i = 0; i < 8; i++) {
      const q = ((i + 0.5) / 8) * Math.PI * 2, c = Math.cos(q), s = Math.sin(q);
      b.tube([x + c * r, y0, z + s * r], [x + c * r * 0.95, y1, z + s * r * 0.95], 0.08, 0.075, 4, false);
    }
  }
  b.use(C.trim, TRIM);
  prism(b, x, z, 6.6, 6.75, 2.2, 2.45);
  prism(b, x, z, 6.75, 7.0, 2.45, 2.45, 8, 'Y');
  // Door at the foot and small arched windows up the shaft, on the sides seen from outside.
  for (let i = 0; i < 8; i++) {
    const q = (i / 8) * Math.PI * 2;
    for (const [y, h, r] of [[FLOOR + 1.0, 2.3, 2.3], [8.3, 1.7, 1.92], [13.9, 1.6, 1.62]]) {
      if (i % 2 && y > 3) continue;
      const k = r * Math.cos(Math.PI / 8) * 0.985, t = r * 0.3;
      const map = wall([x + Math.cos(q) * k - Math.sin(q) * -t, z + Math.sin(q) * k + Math.cos(q) * -t],
        [x + Math.cos(q) * k - Math.sin(q) * t, z + Math.sin(q) * k + Math.cos(q) * t]);
      const door = y < 3 && i === 4;
      opening(b, outward(map, q), t, door ? FLOOR + 0.78 : y, t * 0.62, y + h * 0.62, t * 0.9,
        door ? { kind: DOOR, color: C.wood, per: 3 } : { per: 3 });
    }
  }
  gallery(b, x, z, 12.3, 1.85, 2.62);
  gallery(b, x, z, 18.1, 1.55, 2.3);
  gallery(b, x, z, 21.0, 1.38, 2.05);
  kiosk(b, x, z, 21.3);
}

// A wall that looks away from the middle, whichever way its two ends were given.
function outward(map, q) {
  const o = map(0, 0, 0), i = map(0, 0, 1);
  const away = (o[0] - i[0]) * Math.cos(q) + (o[2] - i[2]) * Math.sin(q) > 0;
  return away ? map : wall([map(map.len, 0)[0], map(map.len, 0)[2]], [o[0], o[2]]);
}

// A round balcony on stepped supports, with a rail.
function gallery(b, x, z, y, r, R) {
  b.use(C.trim, TRIM);
  prism(b, x, z, y - 0.8, y - 0.62, r, r + 0.2);
  b.use(C.brick, BANDS);
  prism(b, x, z, y - 0.62, y - 0.28, r + 0.1, r + 0.3);
  b.use(C.trim, TRIM);
  prism(b, x, z, y - 0.28, y, r + 0.3, R);
  prism(b, x, z, y, y + 0.24, R + 0.08, R + 0.08, 8, 'yY');
  const corner = (i, k) => {
    const q = ((i + 0.5) / 8) * Math.PI * 2;
    return [x + Math.cos(q) * k, z + Math.sin(q) * k];
  };
  for (let i = 0; i < 8; i++) {
    const [px, pz] = corner(i, R - 0.08), [qx, qz] = corner(i + 1, R - 0.08);
    b.beam([px, y + 1.18, pz], [qx, y + 1.18, qz], 0.14, 0.11);
    b.tube([px, y + 0.24, pz], [px, y + 1.38, pz], 0.1, 0.09, 6, false);
    b.tube([px, y + 1.38, pz], [px, y + 1.6, pz], 0.1, 0.01, 6, false);
    for (let k = 1; k < 4; k++) {
      const bx = px + ((qx - px) * k) / 4, bz = pz + ((qz - pz) * k) / 4;
      b.tube([bx, y + 0.24, bz], [bx, y + 1.14, bz], 0.05, 0.05, 4, false);
    }
  }
}

// The open pavilion on top of a minaret.
function kiosk(b, x, z, y) {
  const r = 1.32;
  const at = (i) => [x + Math.cos(((i + 0.5) / 8) * Math.PI * 2) * r, z + Math.sin(((i + 0.5) / 8) * Math.PI * 2) * r];
  for (let i = 0; i < 8; i++) {
    const [px, pz] = at(i);
    b.use(C.trim, TRIM);
    b.tube([px, y, pz], [px, y + 1.5, pz], 0.11, 0.095, 6, false);
    const map = wall(at(i + 1), at(i));
    arch(b, map, 0, map.len, { hs: y + 1.5, a: map.len / 2 - 0.1, rise: 0.62, top: y + 2.35, thick: 0.14, lobes: 2, bump: 0.05, per: 3, frame: 0 });
  }
  b.use(C.trim, TRIM);
  prism(b, x, z, y + 2.35, y + 2.5, 1.4, 1.82, 8);
  prism(b, x, z, y + 2.5, y + 2.62, 1.82, 1.82, 8, 'Y');
  for (let i = 0; i < 8; i++) {
    const map = wall(at(i + 1), at(i));
    for (const s of [0.25, 0.75]) merlon(b, map, map.len * s, y + 2.62, 0.17, 0.34, -0.14, -0.02);
  }
  b.face(Array.from({ length: 8 }, (_, i) => [at(i)[0], y + 2.34, at(i)[1]]));
  prism(b, x, z, y + 2.6, y + 2.9, 1.2, 1.15, 16, 'Y');
  b.use(C.dome, DOME);
  dome(b, x, z, y + 2.88, 1.38, 2.0, 10, { parts: 3 });
  finial(b, x, z, y + 4.84, 1.35, 6);
  lantern(b, x, y + 1.5, z, 0.85);
}

// The newer prayer wings: plain white arches, a flat roof and small domes.
function wing(b, x0, x1, z0, z1, floor, domes) {
  const top = floor + 4.6, T = 0.45;
  const runs = [
    [wall([x0, z1], [x1, z1]), 9], [wall([x1, z1], [x1, z0]), 4],
    [wall([x1, z0], [x0, z0]), 9], [wall([x0, z0], [x0, z1]), 4],
  ];
  for (const [map, n] of runs) {
    const wide = (map.len - 0.5) / n;
    for (let i = 0; i < n; i++) {
      const s = 0.25 + i * wide;
      arch(b, map, s, s + wide, { hs: floor + 2.6, a: wide / 2 - 0.3, rise: 1.35, top, thick: T, per: 5, frame: 0.16 });
      if (!i) continue;
      b.use(C.trim, TRIM);
      block(b, map, s - 0.3, s + 0.3, floor + 2.4, floor + 2.6, -0.04, T + 0.04);
      block(b, map, s - 0.19, s + 0.19, floor, floor + 2.4, 0.04, T - 0.04, 'xXzZ');
      block(b, map, s - 0.27, s + 0.27, floor, floor + 0.36, -0.02, T + 0.02, 'xXYzZ');
    }
    parapet(b, map, top, 0.25, map.len - 0.25, { teeth: false });
  }
  for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) {
    const cx = x + (x === x0 ? 0.3 : -0.3), cz = z + (z === z0 ? 0.3 : -0.3);
    pier(b, cx, cz, floor, floor + 2.6, top - 0.1, 0.33);
    if (Math.abs(z) > 30) turret(b, cx, cz, top + 0.05, 0.75);
  }
  // A row of columns inside, roof and ceiling.
  const zm = (z0 + z1) / 2;
  for (let i = 1; i < 6; i++) {
    const x = x0 + ((x1 - x0) * i) / 6;
    b.use(C.trim, TRIM);
    b.tube([x, floor, zm], [x, top - 0.45, zm], 0.18, 0.15, 8, false);
    lantern(b, x + 2.6, floor + 3.2, zm, top - floor - 3.7);
  }
  b.use(C.roof, DECK);
  b.face([[x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0]]);
  b.use(C.trim, TRIM);
  b.face([[x0, top - 0.45, z0], [x1, top - 0.45, z0], [x1, top - 0.45, z1], [x0, top - 0.45, z1]]);
  for (const x of domes) {
    b.use(C.trim, TRIM);
    prism(b, x, zm, top, top + 0.85, 2.15, 2.15, 8, 'Y');
    b.use(C.dome, DOME);
    dome(b, x, zm, top + 0.82, 2.0, 2.3, 10, { parts: 2, shape: SMALL });
    finial(b, x, zm, top + 3.08, 1.1, 6);
  }
}

// The covered walks east of the courtyard, on either side of the way in.
function shelters(b, ground) {
  const at = (x, z) => {
    const p = move(x, 0, z);
    return ground(p[0], p[2]);
  };
  for (const side of [-1, 1]) {
    for (const [x0, x1, z0, z1] of [[35.6, 42.1, 11.5, 18.4], [42.1, 49, 5, 18.4]]) {
      const [a, c] = [side * z0, side * z1].sort((p, q) => p - q);
      const base = Math.max(at(x0, a), at(x1, a), at(x0, c), at(x1, c), at((x0 + x1) / 2, (a + c) / 2));
      const y = base + 2.8;
      for (const x of [x0 + 0.25, x1 - 0.25]) {
        for (const z of [a + 0.25, (a + c) / 2, c - 0.25]) {
          b.use(C.trim, TRIM);
          b.tube([x, at(x, z) - 0.3, z], [x, y, z], 0.11, 0.09, 6, false);
        }
      }
      b.use(C.trim, TRIM);
      b.box(x0, x1, y, y + 0.22, a, c, 'xXyzZ');
      // A low hipped tile roof.
      const low = [[x0 - 0.2, y + 0.22, a - 0.2], [x1 + 0.2, y + 0.22, a - 0.2], [x1 + 0.2, y + 0.22, c + 0.2], [x0 - 0.2, y + 0.22, c + 0.2]];
      const w = (x1 - x0) / 2 - 0.3, mx = (x0 + x1) / 2;
      const p = [mx, y + 1.5, a + w], q = [mx, y + 1.5, c - w];
      b.use(C.tiles, KIND.ribs);
      b.face([low[0], low[3], q, p]);
      b.face([low[2], low[1], p, q]);
      b.face([low[1], low[0], p]);
      b.face([low[3], low[2], q]);
    }
  }
}

// Steps up to the gate, with side walls and two lamp posts.
function gateSteps(b, ground) {
  const foot = move(35.6, 0, 0);
  const low = ground(foot[0], foot[2]) - 0.05;
  const n = Math.max(3, Math.round((FLOOR - low) / 0.165)), run = n * 0.32, x = 32.7;
  b.use(C.marble, MARBLE);
  b.steps(x + run, x, low, FLOOR, -3.4, 3.4, (FLOOR - low) / n);
  for (const side of [-1, 1]) {
    const z0 = side * 3.4, z1 = side * 3.9, [a, c] = [Math.min(z0, z1), Math.max(z0, z1)];
    b.use(C.plinth, TRIM);
    b.box(x, x + run + 0.15, low - 1.5, low + 0.3, a, c, 'XzZ');
    const top = [[x, FLOOR + 0.3, a], [x + run + 0.15, low + 0.3, a], [x + run + 0.15, low + 0.3, c], [x, FLOOR + 0.3, c]];
    b.use(C.trim, TRIM);
    b.face([top[0], top[3], top[2], top[1]]);
    b.face([[x, low + 0.3, a], [x, FLOOR + 0.3, a], [x + run + 0.15, low + 0.3, a]]);
    b.face([[x, low + 0.3, c], [x + run + 0.15, low + 0.3, c], [x, FLOOR + 0.3, c]]);
    const px = x + run + 0.45, pz = side * 3.65;
    b.box(px - 0.3, px + 0.3, low - 1.5, low + 0.8, pz - 0.3, pz + 0.3, 'xXYzZ');
    b.use(0x3f4440, KIND.steel);
    b.tube([px, low + 0.8, pz], [px, low + 3.0, pz], 0.07, 0.05, 6, false);
    lantern(b, px, low + 3.2, pz, 0.35);
  }
}

// The washing pool in the middle of the courtyard.
function pool(b) {
  const [x0, x1, z] = [20.2, 25.6, 3.1];
  b.use(C.trim, TRIM);
  for (const [a, c, d, e] of [[x0, x1, -z, -z + 0.4], [x0, x1, z - 0.4, z], [x0, x0 + 0.4, -z + 0.4, z - 0.4], [x1 - 0.4, x1, -z + 0.4, z - 0.4]]) {
    b.box(a, c, FLOOR, FLOOR + 0.42, d, e, 'xXYzZ');
  }
  b.use(C.water, WATER);
  b.face([[x0 + 0.4, FLOOR + 0.27, z - 0.4], [x1 - 0.4, FLOOR + 0.27, z - 0.4], [x1 - 0.4, FLOOR + 0.27, -z + 0.4], [x0 + 0.4, FLOOR + 0.27, -z + 0.4]]);
  // Lamps at the corners of the courtyard.
  for (const [x, s] of [[17, -13.5], [17, 13.5], [28.6, -12], [28.6, 12]]) {
    b.use(0x3f4440, KIND.steel);
    b.tube([x, FLOOR, s], [x, FLOOR + 2.7, s], 0.07, 0.05, 6, false);
    lantern(b, x, FLOOR + 2.9, s, 0.35);
  }
}

// ---------- the simple version ----------

function farDome(b, x, z, y, R, H, n = 12) {
  b.use(C.dome, DOME);
  dome(b, x, z, y, R, H, n, { parts: 1, shape: [ONION[0], ONION[2], ONION[4], ONION[6], ONION[8], ONION[11]] });
}

// A block whose four walls have painted arches, with a white band on top.
function farBlock(b, x0, x1, z0, z1, y0, y1) {
  b.use(C.trim, FARARCH);
  for (const map of [wall([x0, z1], [x1, z1]), wall([x1, z1], [x1, z0]), wall([x1, z0], [x0, z0]), wall([x0, z0], [x0, z1])]) {
    const h = y1 - y0 - 0.1, pts = [[0, y0], [map.len, y0], [map.len, y0 + h], [0, y0 + h]];
    b.face(pts.map(([s, y]) => map(s, y)), null, pts.map(([s, y]) => [s, y - y0]));
    b.use(C.trim, TRIM);
    block(b, map, -0.2, map.len + 0.2, y1 - 0.1, y1 + 0.75, -0.2, 0.2, 'zxX');
    b.use(C.trim, FARARCH);
  }
  b.use(C.roof, DECK);
  b.face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
}

function farModel(b) {
  b.use(C.plinth, TRIM);
  b.box(-1.6, 32.7, DEEP, FLOOR, -21.6, 21.5, 'xXYzZ');
  b.box(0.2, 35.5, DEEP, FLOOR, -39.4, -21.6, 'xXYz');
  b.box(0.2, 36, DEEP, HIGH, 21.5, 39, 'xXYzZ');
  // The hall: brick at the back and sides, white arches at the front.
  b.use(C.brick, BRICK);
  b.box(0, FRONT - 0.1, FLOOR, ROOF, -HALF, HALF, 'xzZ');
  const front = wall([FRONT, HALF], [FRONT, -HALF]);
  b.use(C.trim, FARARCH);
  b.face([[0, FLOOR], [front.len, FLOOR], [front.len, ROOF], [0, ROOF]].map(([s, y]) => front(s, y)), null, [[0, 0], [front.len, 0], [front.len, ROOF - FLOOR], [0, ROOF - FLOOR]]);
  b.use(C.roof, DECK);
  b.face([[0, ROOF, HALF], [FRONT, ROOF, HALF], [FRONT, ROOF, -HALF], [0, ROOF, -HALF]]);
  b.use(C.trim, TRIM);
  for (const map of [front, wall([0, -HALF], [0, HALF]), wall([FRONT, -HALF], [0, -HALF]), wall([0, HALF], [FRONT, HALF])]) block(b, map, 0, map.len, ROOF - 0.2, ROOF + 0.8, -0.2, 0.2, 'zYZ');
  b.box(FRONT - 0.6, FRONT + 0.05, ROOF + 0.8, FLOOR + 9.2, -3.2, 3.2, 'xXYzZ');
  for (const [x, z, R, drum, H] of DOMES) {
    b.use(C.trim, TRIM);
    prism(b, x, z, ROOF, ROOF + drum + 0.55, R * 0.98, R * 0.98, 8, 'Y');
    farDome(b, x, z, ROOF + drum + 0.5, R, H, R > 5 ? 16 : 12);
    b.use(C.gold, KIND.gold, { night: 0.3 });
    b.tube([x, ROOF + drum + 0.4 + H, z], [x, ROOF + drum + 0.4 + H + (R > 5 ? 2.4 : 1.8), z], 0.22, 0.02, 4, false);
  }
  // Turrets.
  const spots = [[0.15, -16.2], [0.15, 16.2], [14.4, -16.2], [14.4, 16.2], [14.3, -3.5], [14.3, 3.5], [31.2, -2.4], [31.2, 2.4], [27.5, -21.2], [27.5, 21.2]];
  for (const [x, z] of spots) {
    const y = Math.abs(z) > 20 ? SIDE : x > 30 ? FLOOR + 6.1 : Math.abs(z) < 4 ? FLOOR + 9 : ROOF;
    b.use(C.brick, BANDS);
    prism(b, x, z, y, y + 1.7, 0.45, 0.45, 4);
    b.use(C.dome, DOME);
    prism(b, x, z, y + 1.7, y + 3.4, 0.65, 0.02, 4);
  }
  for (const side of [-1, 1]) {
    const [a, c] = [side * HALF, side * OUTER].sort((p, q) => p - q);
    farBlock(b, 4, 27.7, a, c, FLOOR, SIDE);
    const x = MINARET[0], z = side * MINARET[1];
    b.use(C.brick, BANDS);
    prism(b, x, z, FLOOR, 7, 2.3, 2.2);
    prism(b, x, z, 7, 12.3, 1.9, 1.85);
    prism(b, x, z, 12.3, 18.1, 1.6, 1.55);
    prism(b, x, z, 18.1, 21, 1.4, 1.35);
    prism(b, x, z, 21.3, 23.7, 1.1, 1.1);
    b.use(C.trim, TRIM);
    for (const [y, r] of [[12.3, 2.65], [18.1, 2.35], [21.0, 2.1], [23.65, 1.8]]) prism(b, x, z, y - 0.3, y + 0.35, r, r, 8, 'Y');
    farDome(b, x, z, 24.1, 1.38, 2.0, 8);
    b.use(C.gold, KIND.gold, { night: 0.3 });
    b.tube([x, 26, z], [x, 27.3, z], 0.12, 0.02, 3, false);
  }
  const east = wall([EAST, 13.9], [EAST, -13.9]);
  b.use(C.trim, FARARCH);
  for (const map of [east, wall([EAST - 0.55, -13.9], [EAST - 0.55, 13.9])]) {
    b.face([[0, FLOOR], [map.len, FLOOR], [map.len, FLOOR + 4.5], [0, FLOOR + 4.5]].map(([s, y]) => map(s, y)), null, [[0, 0], [map.len, 0], [map.len, 4.5], [0, 4.5]]);
  }
  b.use(C.trim, TRIM);
  b.box(EAST - 0.6, EAST + 0.05, FLOOR + 4.5, FLOOR + 6.3, -2.6, 2.6, 'xXYzZ');
  farBlock(b, 0.4, 35.3, -39.2, -21.7, FLOOR, FLOOR + 4.6);
  farBlock(b, 0.4, 35.8, 21.6, 38.8, HIGH, HIGH + 4.6);
  for (const x of [8, 18, 28]) {
    farDome(b, x, -30.45, FLOOR + 4.6, 2.0, 3.0, 8);
    farDome(b, x, 30.2, HIGH + 4.6, 2.0, 3.0, 8);
  }
}

// ---------- what people bump into ----------

function solidModel({ wall: ring, floor, ground }) {
  const P = (x, z) => {
    const p = move(x, 0, z);
    return [p[0], p[2]];
  };
  const line = (pts, y0, y1) => ring(pts.map(([x, z]) => P(x, z)), y0, y1, false);
  const closed = (pts, y0, y1) => ring(pts.map(([x, z]) => P(x, z)), y0, y1);
  const box = (x0, x1, z0, z1, y0, y1) => closed([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1);
  const flat = (x0, x1, z0, z1, y) => floor([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => move(x, y, z)));
  flat(-1.6, 32.7, -21.6, 21.5, FLOOR);
  flat(0.2, 35.5, -39.4, -21.6, FLOOR);
  flat(0.2, 36, 21.5, 39, HIGH);
  // Platform edges, open at the gate.
  line([[32.7, 3.4], [32.7, 21.5], [36, 21.5]], DEEP, FLOOR - 0.35);
  line([[36, 21.5], [36, 39], [0.2, 39], [0.2, 21.5]], DEEP, HIGH - 0.35);
  line([[0.2, 21.5], [-1.6, 21.5], [-1.6, -21.6], [0.2, -21.6], [0.2, -39.4], [35.5, -39.4], [35.5, -21.6], [32.7, -21.6], [32.7, -3.4]], DEEP, FLOOR - 0.35);
  // The hall is closed.
  closed([[0, -HALF], [HALL, -HALF], [HALL, HALF], [0, HALF], [0, 2.6], [-1.3, 1.6], [-1.3, -1.6], [0, -2.6]], FLOOR - 1, ROOF);
  // Columns of the front, the side arcades and the east wall.
  const post = (x, z, r, y0 = FLOOR) => box(x - r, x + r, z - r, z + r, y0, y0 + 3);
  const wide = (HALF - 3.52) / 4;
  for (let i = 0; i <= 4; i++) {
    for (const side of [-1, 1]) post(FRONT - 0.3, side * (3.5 + i * wide), 0.3);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 4; i++) post(FRONT + 0.3 + i * 3.2, side * (HALF + 0.25), 0.28);
    post(HALL + 0.2, side * (HALF - 0.3), 0.3);
    box(3.8, 4.1, Math.min(side * HALF, side * OUTER), Math.max(side * HALF, side * OUTER), FLOOR, SIDE);
    // Outer columns and low walls, open in the middle bay.
    const w = 23.7 / 7, floorOut = side < 0 ? FLOOR : HIGH;
    line([[4, side * (OUTER - 0.25)], [4 + 3 * w + 0.3, side * (OUTER - 0.25)]], FLOOR, floorOut + 1);
    line([[4 + 4 * w - 0.3, side * (OUTER - 0.25)], [27.7, side * (OUTER - 0.25)]], FLOOR, floorOut + 1);
    post(4 + 3 * w, side * (OUTER - 0.25), 0.3);
    post(4 + 4 * w, side * (OUTER - 0.25), 0.3);
    // Minarets.
    closed(Array.from({ length: 8 }, (_, i) => {
      const q = ((i + 0.5) / 8) * Math.PI * 2;
      return [MINARET[0] + Math.cos(q) * 2.6, side * MINARET[1] + Math.sin(q) * 2.6];
    }), DEEP, 27);
    for (let i = 1; i < 4; i++) post(EAST - 0.27, side * (2.4 + i * 2.875), 0.3);
    post(EAST - 0.27, side * 2.4, 0.38);
    line([[EAST - 0.27, side * 2.6], [EAST - 0.27, side * 13.9]], FLOOR, FLOOR + 1);
  }
  // The south wing: a step up, only by the stairs.
  const w = 23.7 / 7, x0 = 4 + 3 * w + 0.3, x1 = 4 + 4 * w - 0.3;
  line([[0.2, 21.5], [x0, 21.5]], FLOOR - 0.5, HIGH + 1);
  line([[x1, 21.5], [36, 21.5]], FLOOR - 0.5, HIGH + 1);
  floor([[x0, FLOOR, 19.7], [x1, FLOOR, 19.7], [x1, HIGH, 21.5], [x0, HIGH, 21.5]].map(([x, y, z]) => move(x, y, z)));
  // Steps up to the gate.
  const foot = P(35.6, 0), low = ground(...foot) - 0.05;
  const n = Math.max(3, Math.round((FLOOR - low) / 0.165)), run = n * 0.32;
  floor([[32.7, FLOOR, -3.4], [32.7 + run + 0.3, low, -3.4], [32.7 + run + 0.3, low, 3.4], [32.7, FLOOR, 3.4]].map(([x, y, z]) => move(x, y, z)));
  for (const side of [-1, 1]) line([[32.7, side * 3.65], [32.7 + run + 0.6, side * 3.65]], DEEP, FLOOR + 0.3);
  // Columns of the wings, pool.
  for (const [zm, y] of [[-30.5, FLOOR], [30.3, HIGH]]) {
    for (let i = 1; i < 6; i++) post(0.4 + (34.9 * i) / 6, zm, 0.18, y);
  }
  box(20.2, 25.6, -3.1, 3.1, FLOOR - 0.5, FLOOR + 0.6);
}

// ---------- own surfaces ----------

const paintTop = /* glsl */ `
// Floodlights stand on the floor and on the ledges above it.
float mjLamp(float y, float from, float fall) {
  return smoothstep(from - 0.25, from + 0.25, y) * exp(-max(y - from, 0.0) / fall);
}
float mjFlood(float y) {
  return 0.1 + 0.62 * exp(-max(y - 1.2, 0.0) / 3.2) + 0.42 * mjLamp(y, 7.6, 3.0) + 0.45 * mjLamp(y, 12.3, 3.5)
    + 0.45 * mjLamp(y, 18.1, 3.0) + 0.6 * mjLamp(y, 21.2, 3.0);
}
// Red brick with white plaster bands. p: metres along the wall and height, share: how much of a band is white.
vec3 mjBrick(vec3 base, vec2 p, vec2 w, float period, float share) {
  float row = floor(p.y / 0.075);
  float x = p.x / 0.23 + 0.5 * mod(row, 2.0);
  float fine = 1.0 - smoothstep(0.2, 0.7, max(w.x / 0.23, w.y / 0.075));
  float joint = 1.0 - band(x, 0.05, 1.0, w.x / 0.23) * band(p.y / 0.075, 0.15, 1.0, w.y / 0.075);
  float tone = hash(vec3(floor(x), row, 7.0)) - 0.5;
  vec3 c = base * (1.0 + tone * 0.42 * fine);
  c = mix(c, lin(vec3(0.68, 0.58, 0.50)), mix(0.08, joint * 0.55, fine));
  float v = (p.y + 0.11) / period, wv = w.y / period;
  float stripe = band(v, 0.0, share, wv);
  float edge = band(v, 0.0, 0.04, wv);
  c = mix(c, lin(vec3(0.84, 0.80, 0.72)), stripe);
  c *= 1.0 - edge * 0.22;
  return c;
}
`;

const paint = /* glsl */ `
int k = int(vInfo.x + 0.5);
if (k >= 20) {
  vec2 p = vM, w = max(fwidth(vM), vec2(0.0005));
  float aw = max(w.x, w.y);
  vec3 base = lin(vPaint.rgb);
  vec3 up = cross(dFdx(at), dFdy(at));
  float level = step(0.7, abs(normalize(up).y)); // floors, roofs and ceilings
  vec3 white = vec3(1.0, 0.9, 0.76);
  vec4 n = texture2D(uNoise, p * 0.13), m = texture2D(uNoise, p * 0.9);
  float high = at.y - cameraPosition.y - vFar.y + p.y; // the same as p.y on walls
  float flood = mix(mjFlood(high), 0.14, level) * uNight;
  float streak = texture2D(uNoise, vec2(p.x * 0.23, p.y * 0.025)).g;
  gloss = 0.02;
  if (k == ${BRICK} || k == ${BANDS}) {
    vec3 c = k == ${BRICK} ? mjBrick(base, p, w, 0.9, 0.2) : mjBrick(base, p, w, 0.62, 0.37);
    c *= 0.85 + n.g * 0.18 + streak * 0.13;
    c *= 1.0 - 0.2 * (1.0 - smoothstep(1.3, 2.3, p.y + (n.b - 0.5) * 1.1)) * (1.0 - level);
    diffuseColor.rgb = c;
    glow += c * white * flood * 0.85;
  } else if (k == ${TRIM}) {
    vec3 c = base * (0.83 + streak * 0.2 + (m.r - 0.5) * 0.1 + (n.b - 0.5) * 0.16);
    // Rain marks and green damp low down.
    c *= 1.0 - 0.18 * (1.0 - smoothstep(-0.2, 1.3, p.y + (n.r - 0.5) * 1.4)) * (1.0 - level);
    diffuseColor.rgb = c;
    glow += c * white * flood * 0.8;
  } else if (k == ${PARAPET}) {
    vec3 c = base * (0.84 + streak * 0.2 + (n.b - 0.5) * 0.14);
    // Sunk panels with a pointed head.
    float x = abs(mod(p.x, 0.72) - 0.36);
    float fine = (1.0 - smoothstep(0.03, 0.09, aw)) * (1.0 - level);
    float wide = 0.19 * clamp((0.47 - p.y) / 0.16, 0.0, 1.0);
    float hole = once(x, -1.0, wide, w.x) * once(p.y, 0.09, 0.47, w.y);
    c *= 1.0 - hole * 0.26 * fine;
    diffuseColor.rgb = c;
    glow += c * white * flood * 0.85;
  } else if (k == ${DOME}) {
    // p.x counts the ribs, p.y is metres up the curve.
    float groove = 1.0 - band(p.x + 0.04, 0.08, 1.0, w.x);
    float ridge = band(p.x + 0.515, 0.0, 0.03, w.x);
    float seam = band(p.y / 1.25, 0.0, 0.025, w.y / 1.25);
    float run = texture2D(uNoise, vec2(p.x * 0.55, p.y * 0.045)).g;
    vec3 c = base * (0.8 + run * 0.28 + (n.b - 0.5) * 0.16);
    c *= 1.0 - groove * 0.25 - seam * 0.12 * (1.0 - smoothstep(0.02, 0.08, w.y));
    c *= 1.0 + ridge * 0.05;
    diffuseColor.rgb = c;
    gloss = 0.14;
    glow += c * vec3(0.62, 0.76, 1.0) * uNight * (0.34 + 0.34 * exp(-p.y / 2.6));
  } else if (k == ${DECK}) {
    // Flat roof: screed slabs with dark joints and old rain marks.
    vec2 g = p / 2.4, gw = w / 2.4;
    float joint = 1.0 - band(g.x, 0.012, 1.0, gw.x) * band(g.y, 0.012, 1.0, gw.y);
    float tone = mix(hash(vec3(floor(g), 2.0)), 0.5, smoothstep(0.3, 1.0, max(gw.x, gw.y)));
    float damp = smoothstep(0.45, 0.8, texture2D(uNoise, p * 0.045).b);
    diffuseColor.rgb = base * (0.86 + tone * 0.1 + (n.g - 0.5) * 0.14 - damp * 0.16) * (1.0 - joint * 0.3);
    glow += diffuseColor.rgb * white * uNight * 0.05;
  } else if (k == ${WATER}) {
    vec4 a = texture2D(uNoise, p * 0.55 + vec2(0.13, 0.07)), c2 = texture2D(uNoise, p * 1.7 - vec2(0.13, 0.07));
    diffuseColor.rgb = base * (0.45 + a.g * 0.35 + (c2.r - 0.5) * 0.25);
    gloss = 0.32 + (a.r - 0.5) * 0.2;
    glow += base * white * uNight * 0.1;
  } else if (k == ${MARBLE}) {
    // p is the place on the floor, x from the back wall towards the gate.
    vec2 g = p / 0.9, gw = w / 0.9;
    float joint = 1.0 - band(g.x, 0.012, 1.0, gw.x) * band(g.y, 0.012, 1.0, gw.y);
    float tone = mix(hash(vec3(floor(g), 4.0)), 0.5, smoothstep(0.3, 1.0, max(gw.x, gw.y)));
    float vein = smoothstep(0.55, 0.75, texture2D(uNoise, p * vec2(0.19, 0.31) + n.r * 0.3).g);
    vec3 c = base * (0.9 + tone * 0.12 - vein * 0.08 + (m.b - 0.5) * 0.06) * (1.0 - joint * 0.3);
    // Rows of prayer mats in darker stone, pointing back towards Mecca.
    float court = once(p.x, 15.6, 30.2, w.x) * once(p.y, -14.7, 14.7, w.y);
    float mx = fract((p.x - 15.6) / 1.46) * 1.46, my = mod(p.y + 14.7, 0.84) - 0.42;
    float wide = mx > 0.42 ? 0.31 : 0.31 * clamp((mx - 0.1) / 0.32, 0.0, 1.0);
    float mat = once(mx, 0.1, 1.34, w.x) * once(my, -wide, wide, w.y);
    float inner = once(mx, 0.19, 1.25, w.x) * once(my, -max(wide - 0.07, 0.0), max(wide - 0.07, 0.0), w.y);
    c = mix(c, c * vec3(0.72, 0.6, 0.56), court * (mat - inner * 0.75));
    // Dark borders around the courtyard.
    float frame = once(p.x, 14.9, 15.3, w.x) + once(p.x, 30.5, 30.9, w.x);
    frame += (once(p.y, -15.6, -15.2, w.y) + once(p.y, 15.2, 15.6, w.y)) * once(p.x, 14.9, 30.9, w.x);
    c = mix(c, c * vec3(0.5, 0.52, 0.55), min(frame, 1.0) * once(p.y, -15.6, 15.6, w.y));
    diffuseColor.rgb = c;
    gloss = 0.22 * (1.0 - joint);
    glow += c * white * uNight * 0.12;
  } else if (k == ${PANE}) {
    // Coloured glass between wooden bars. p.x is -1 to 1 across, p.y metres above the sill.
    vec2 g = vec2(p.x * 2.0 + 2.0, p.y / 0.3), gw = w * vec2(2.0, 1.0 / 0.3);
    float bar = 1.0 - band(g.x, 0.09, 1.0, gw.x) * band(g.y, 0.09, 1.0, gw.y);
    float pick = hash(vec3(floor(g), 6.0));
    vec3 tint = pick < 0.34 ? vec3(0.17, 0.32, 0.36) : pick < 0.6 ? vec3(0.42, 0.33, 0.14) : pick < 0.8 ? vec3(0.14, 0.33, 0.21) : vec3(0.19, 0.22, 0.28);
    tint = mix(tint, vec3(0.22, 0.29, 0.3), smoothstep(0.25, 0.8, max(gw.x, gw.y)));
    vec3 c = mix(lin(tint) * 0.55, lin(vec3(0.56, 0.52, 0.44)), bar);
    diffuseColor.rgb = c;
    gloss = 0.6 * (1.0 - bar);
    glow += (1.0 - bar) * lin(mix(vec3(0.86, 0.62, 0.3), tint * 1.8, 0.28)) * uNight * 1.05 + c * white * uNight * 0.12;
  } else if (k == ${DOOR}) {
    // Two leaves with sunk panels, and a fan of bars over them.
    float x = abs(p.x);
    vec3 c = base * (0.85 + texture2D(uNoise, p * vec2(3.0, 0.25)).g * 0.34);
    float panel = once(x, 0.16, 0.82, w.x) * (once(p.y, 0.25, 1.0, w.y) + once(p.y, 1.2, 2.9, w.y));
    float rim = once(x, 0.23, 0.75, w.x) * (once(p.y, 0.33, 0.92, w.y) + once(p.y, 1.28, 2.82, w.y));
    c *= 1.0 - (panel - rim) * 0.4;
    c *= 1.0 - once(x, -0.03, 0.03, w.x) * 0.6;
    float fan = step(3.2, p.y) * (1.0 - level);
    vec2 q = vec2(p.x * 1.1, p.y - 3.2);
    float spokes = 1.0 - band(atan(q.y, q.x) / 0.3927, 0.1, 1.0, 0.1);
    c = mix(c, mix(lin(vec3(0.13, 0.19, 0.22)), lin(vec3(0.6, 0.55, 0.45)), spokes), fan);
    c = mix(c, lin(vec3(0.72, 0.67, 0.56)), once(p.y, 3.1, 3.22, w.y));
    diffuseColor.rgb = c;
    gloss = 0.08;
    glow += c * white * uNight * 0.16 + fan * (1.0 - spokes) * vec3(1.0, 0.7, 0.36) * uNight * 0.5;
  } else if (k == ${FARARCH}) {
    // Pointed arches painted on a wall, for far away. p.y counts from the floor.
    float x = mod(p.x, 3.3) - 1.65;
    float d = length(vec2(abs(x) + 0.35, max(p.y - 2.9, 0.0))) - 1.65;
    float open = p.y > 2.9 ? once(d, -9.0, 0.0, aw) : once(x, -1.3, 1.3, w.x);
    vec3 c = base * (0.86 + n.g * 0.2);
    c = mix(c, lin(vec3(0.27, 0.19, 0.15)), open * 0.9);
    diffuseColor.rgb = c;
    glow += c * white * uNight * (0.55 - open * 0.2) + open * vec3(1.0, 0.66, 0.34) * uNight * 0.12;
  }
}
`;

export default {
  id: 'jamek',
  near(b, { ground }) {
    b.move = move;
    platform(b);
    hallWalls(b);
    mihrab(b);
    hallFront(b);
    hallRoof(b);
    for (const [x, z, R, drum, H] of DOMES) crown(b, x, z, R, drum, H);
    sideArcades(b);
    eastWall(b);
    for (const side of [-1, 1]) minaret(b, MINARET[0], side * MINARET[1]);
    wing(b, 0.4, 35.3, -39.2, -21.7, FLOOR, [8, 18, 28]);
    wing(b, 0.4, 35.8, 21.6, 38.8, HIGH, [8, 18, 28]);
    shelters(b, ground);
    gateSteps(b, ground);
    pool(b);
    b.move = null;
  },
  far(b) {
    b.move = move;
    farModel(b);
    b.move = null;
  },
  solids: solidModel,
  paint,
  paintTop,
};
