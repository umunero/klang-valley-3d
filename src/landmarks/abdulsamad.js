// Sultan Abdul Samad Building (1897) with the flagpole of Merdeka Square.
// Red brick with white plaster stripes, two floors of Moorish arcades, a clock tower with a copper
// onion dome and two round stair towers.

import { KIND } from '../world/build.js';

// Places in the building: u metres along the front (+ is south), w metres out to the front (west).
// The middle (0, 0) is the clock tower. The front is turned 12 degrees from north-south.
const MID = [-10.8, -43], ALONG = [-0.205, 0.9788], OUT = [-0.9788, -0.205];
const place = (u, w) => [MID[0] + u * ALONG[0] + w * OUT[0], MID[1] + u * ALONG[1] + w * OUT[1]];
const turn = ([x, y, z]) => [x * ALONG[0] + z * OUT[0], y, x * ALONG[1] + z * OUT[1]];
const FLAG = [119.6, 86.2]; // the flagpole platform, at the south end of the square

// Own surfaces (see paint below).
const BRICK = 20, ARCH_LOW = 21, ARCH_HIGH = 22, TILES = 23, COPPER = 24, CLOCK = 25,
  ROOM = 26, TRIM = 27, ARCADE = 28, FLAGCLOTH = 29, LAMP = 30;

const C = {
  brick: 0x8d4332, trim: 0xd8d0bd, stone: 0xa39886, tiles: 0xa85a38, ridge: 0x8f4a30,
  copper: 0x9c5a33, room: 0x8a6650, floor: 0x6e5f50, wood: 0x4d3426, dark: 0x2a201c,
  face: 0xe4e1d8, steel: 0xaeb4b8, lamp: 0xd9cdae, glass: 0x27313a,
};

// ---------- arches ----------

// Two circles that meet in a point and run on a little below their middles (a pointed horseshoe).
// a: widest half, d: how far the circle middles sit past the other side, hc: height of the middles.
function arch(a, d, hc, low = 30) {
  const R = a + d, t = (low * Math.PI) / 180;
  return { a, d, R, hc, low: t, top: Math.acos(d / R), imp: hc - R * Math.sin(t), half: R * Math.cos(t) - d, apex: hc + Math.sqrt(R * R - d * d) };
}
const LOW = arch(1.35, 0.3, 3.55); // ground floor
const HIGH = arch(0.66, 0.14, 9.4); // upper floor, always in pairs
const PAIR = 0.72; // each of a pair sits this far from the middle of its bay

// Points of the right half of an arch, from the impost up to the point, x from the middle.
function curve(A, seg, grow = 0) {
  const [low, high] = seg, R = A.R + grow, top = Math.acos(A.d / R);
  const at = (q) => [R * Math.cos(q) - A.d, A.hc + R * Math.sin(q)];
  const out = [];
  for (let i = 0; i < low; i++) out.push(at(-A.low * (1 - i / low)));
  for (let i = 0; i <= high; i++) out.push(at((top * i) / high));
  return out;
}

// ---------- walls ----------

// A flat wall from one place to another. s runs rightwards as seen from outside, depth goes inwards.
function wall([u0, w0], [u1, w1]) {
  const len = Math.hypot(u1 - u0, w1 - w0), du = (u1 - u0) / len, dw = (w1 - w0) / len;
  const map = (s, y, depth = 0) => [u0 + du * s + dw * depth, y, w0 + dw * s - du * depth];
  map.len = len;
  map.out = [-dw, 0, du];
  return map;
}

// A flat piece of a wall given as [s, y] corners, counter-clockwise seen from outside.
// shift moves the pattern sideways, round walls get soft normals.
function sheet(b, map, pts, depth = 0, shift = 0, uvs = null) {
  b.face(pts.map(([s, y]) => map(s, y, depth)), map.soft ? pts.map(([s]) => turn(map.soft(s))) : null, uvs ?? pts.map(([s, y]) => [s - shift, y]));
}
const rect = (b, map, s0, s1, y0, y1, depth = 0, shift = 0) => sheet(b, map, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], depth, shift);

// A level or sloping piece of a band or ledge. Faces out of the wall by `out`.
function ledge(b, map, s0, s1, y0, y1, out, sides = 'fud') {
  if (sides.includes('f')) rect(b, map, s0, s1, y0, y1, -out);
  if (sides.includes('u')) b.face([map(s0, y1, -out), map(s1, y1, -out), map(s1, y1, 0), map(s0, y1, 0)]);
  if (sides.includes('d')) b.face([map(s0, y0, 0), map(s1, y0, 0), map(s1, y0, -out), map(s0, y0, -out)]);
  if (sides.includes('e')) {
    b.face([map(s0, y0, 0), map(s0, y0, -out), map(s0, y1, -out), map(s0, y1, 0)]);
    b.face([map(s1, y0, -out), map(s1, y0, 0), map(s1, y1, 0), map(s1, y1, -out)]);
  }
}

// The wall around one arched opening: from x0 to x1 and y0 to y1, the arch around s = c.
// The pattern is measured from the middle of the arch.
function spandrel(b, map, A, c, x0, x1, y0, y1, { seg = [2, 4], left = true, right = true } = {}) {
  const pts = curve(A, seg), low = seg[0], last = pts.length - 1;
  const put = (list) => sheet(b, map, list, 0, c);
  if (left && A.imp > y0) put([[x0, y0], [c - A.half, y0], [c - A.half, A.imp], [x0, A.imp]]);
  if (right && A.imp > y0) put([[c + A.half, y0], [x1, y0], [x1, A.imp], [c + A.half, A.imp]]);
  for (const side of [1, -1]) {
    const edge = side > 0 ? x1 : x0;
    const each = (list) => put(side > 0 ? list : [...list].reverse());
    for (let i = 0; i < last; i++) {
      const [px, py] = pts[i], [qx, qy] = pts[i + 1], p = [c + side * px, py], q = [c + side * qx, qy];
      if (i < low) each([p, [edge, py], [edge, qy], q]);
      else each([p, [p[0], y1], [q[0], y1], q]);
    }
    each([[c + side * A.a, A.hc], [edge, A.hc], [edge, y1], [c + side * A.a, y1]]);
  }
}

// The thickness of the wall seen inside an opening.
function reveal(b, map, A, c, y0, depth, { seg = [2, 4], left = true, right = true } = {}) {
  const pts = curve(A, seg);
  const path = [];
  const strip = (p, q) => b.face([map(p[0], p[1], 0), map(q[0], q[1], 0), map(q[0], q[1], depth), map(p[0], p[1], depth)], null, [[0, p[1]], [0, q[1]], [depth, q[1]], [depth, p[1]]]);
  if (right) strip([c + A.half, y0], [c + A.half, A.imp]);
  for (const p of pts) path.push([c + p[0], p[1]]);
  for (let i = pts.length - 2; i >= 0; i--) path.push([c - pts[i][0], pts[i][1]]);
  for (let i = 1; i < path.length; i++) strip(path[i - 1], path[i]);
  if (left) strip([c - A.half, A.imp], [c - A.half, y0]);
}

// A raised white frame around an opening.
function frame(b, map, A, c, y0, width, { seg = [1, 3], depth = -0.05 } = {}) {
  const inner = curve(A, seg), outer = curve(A, seg, width);
  for (const side of [1, -1]) {
    const each = (list) => sheet(b, map, side > 0 ? list : [...list].reverse(), depth);
    const at = ([x, y]) => [c + side * x, y];
    for (let i = 1; i < inner.length; i++) each([at(inner[i - 1]), at(outer[i - 1]), at(outer[i]), at(inner[i])]);
    if (A.imp > y0) each([[c + side * A.half, y0], [c + side * (A.half + width), y0], at(outer[0]), at(inner[0])]);
  }
}

// A closed opening: frame, thickness and something behind.
function niche(b, map, A, c, y0, depth, fill, seg = [1, 3]) {
  b.use(C.trim, TRIM);
  reveal(b, map, A, c, y0, depth, { seg });
  frame(b, map, A, c, y0, 0.16, { seg });
  b.use(...fill);
  rect(b, map, c - A.a, c + A.a, y0, A.apex, depth);
}

// ---------- the arcades ----------

// Stone foot, the white string course between the floors and the cornice under the roof.
function trimmings(b, map, foot, { s0 = 0, s1 = map.len } = {}) {
  b.use(C.stone, KIND.stone, { night: 0.22 });
  ledge(b, map, s0 - 0.12, s1 + 0.12, foot, 0.5, 0.12, 'fue');
  b.use(C.trim, TRIM);
  ledge(b, map, s0 - 0.14, s1 + 0.14, 5.9, 6.3, 0.14);
  ledge(b, map, s0 - 0.3, s1 + 0.3, 11.2, 11.62, 0.3);
  ledge(b, map, s0 - 0.12, s1 + 0.12, 12.02, 12.22, 0.12);
  b.use(C.brick, BRICK);
  rect(b, map, s0, s1, 11.62, 12.02);
}

// The deep veranda behind an arcade: back wall with doors, floors and ceilings.
function veranda(b, map, deep, from, to) {
  const L = map.len;
  b.use(C.room, ROOM);
  rect(b, map, from, to, 0.5, 5.9, deep);
  rect(b, map, from, to, 6.3, 11.2, deep);
  const level = (y, up, color, kind) => {
    const pts = [map(0, y, 0.02), map(L, y, 0.02), map(to, y, deep), map(from, y, deep)];
    b.use(color, kind).face(up ? pts : pts.reverse());
  };
  level(0.5, true, C.floor, KIND.concrete);
  level(6.3, true, C.floor, KIND.concrete);
  level(5.9, false, C.room, TRIM);
  level(11.2, false, C.room, TRIM);
  // The ends of the veranda.
  b.use(C.room, KIND.concrete);
  for (const [s, flip] of [[0.02, true], [L - 0.02, false]]) {
    for (const [y0, y1] of [[0.5, 5.9], [6.3, 11.2]]) {
      const pts = [map(s, y0, deep), map(s, y0, 0.7), map(s, y1, 0.7), map(s, y1, deep)];
      b.face(flip ? pts.reverse() : pts);
    }
  }
}

// A slim round column with base and capital, under the middle of a pair of arches.
function column(b, map, s) {
  const [u, , w] = map(s, 0, 0.3);
  b.use(C.trim, TRIM);
  b.tube([u, 7.0, w], [u, HIGH.imp - 0.22, w], 0.11, 0.09, 6, false);
  ledge(b, map, s - 0.17, s + 0.17, HIGH.imp - 0.22, HIGH.imp, -0.12, 'fde');
  ledge(b, map, s - 0.15, s + 0.15, 6.3, 7.0, -0.16, 'fe');
}

// Rail and balusters across one upper bay.
function balustrade(b, map, x0, x1) {
  b.use(C.trim, TRIM);
  ledge(b, map, x0, x1, 7.12, 7.28, -0.12, 'fud');
  const n = Math.max(1, Math.round((x1 - x0) / 0.34));
  for (let i = 0; i < n; i++) {
    const s = x0 + ((i + 0.5) * (x1 - x0)) / n;
    rect(b, map, s - 0.07, s + 0.07, 6.3, 7.12, 0.18);
  }
}

// One whole front: piers and arches on both floors, the veranda behind them.
function arcade(b, map, foot, { full = true, from = 0, to = 0 } = {}) {
  const n = Math.max(1, Math.round(map.len / 3.6)), wide = map.len / n;
  const deep = full ? 3.6 : 2.4, thick = full ? 0.75 : 0.5;
  const low = full ? [2, 3] : [1, 2], high = full ? [1, 3] : [1, 2];
  for (let k = 0; k < n; k++) {
    const x0 = k * wide, x1 = x0 + wide, c = x0 + wide / 2;
    b.use(C.brick, ARCH_LOW);
    spandrel(b, map, LOW, c, x0, x1, 0.5, 5.9, { seg: low });
    b.use(C.trim, TRIM);
    reveal(b, map, LOW, c, 0.5, thick, { seg: low });
    // Upper floor: two arches that share a slim column.
    for (const side of [-1, 1]) {
      const at = c + side * PAIR, inner = side < 0 ? 'right' : 'left';
      const opts = { seg: high, [inner]: !full };
      b.use(C.brick, ARCH_HIGH);
      spandrel(b, map, HIGH, at, side < 0 ? x0 : c, side < 0 ? c : x1, 6.3, 11.2, opts);
      b.use(C.trim, TRIM);
      reveal(b, map, HIGH, at, 6.3, thick * 0.7, opts);
    }
    if (!full) continue;
    column(b, map, c);
    balustrade(b, map, c - PAIR - HIGH.half, c + PAIR + HIGH.half);
    // A lamp hangs in the middle of every bay.
    for (const [y, ceiling] of [[4.9, 5.9], [10.3, 11.2]]) {
      b.use(C.lamp, LAMP);
      ledge(b, map, c - 0.11, c + 0.11, y, y + 0.3, -2.0, 'fd');
      b.use(C.dark, KIND.plain);
      rect(b, map, c - 0.012, c + 0.012, y + 0.3, ceiling, 2.0);
    }
  }
  // Mouldings on the piers and brackets under the eaves.
  if (full) {
    for (let k = 0; k <= n; k++) {
      const s = k * wide, a = Math.max(0, s - (wide / 2 - LOW.half) - 0.05), z = Math.min(map.len, s + (wide / 2 - LOW.half) + 0.05);
      b.use(C.trim, TRIM);
      ledge(b, map, a, z, LOW.imp - 0.2, LOW.imp + 0.04, 0.09, 'fude');
      b.use(C.stone, KIND.stone, { night: 0.22 });
      ledge(b, map, a, z, 0.5, 1.05, 0.08, 'fue');
      b.use(C.wood, KIND.plain);
      const bracket = [map(s, 11.62, -0.06), map(s, 12.19, -0.06), map(s, 12.19, -0.74)];
      b.face(bracket).face([...bracket].reverse());
    }
  }
  veranda(b, map, deep, from, map.len - to);
}

// Arches that are only painted, for the courtyard and other places few can see.
function painted(b, map, y0 = 0.5) {
  const n = Math.max(1, Math.round(map.len / 3.6));
  b.use(C.brick, ARCADE);
  const pts = [[0, y0], [map.len, y0], [map.len, 11.2], [0, 11.2]];
  sheet(b, map, pts, 0, 0, pts.map(([s, y]) => [(s / map.len) * n * 3.6, y]));
}

// ---------- the parts of the outline ----------

// The land falls to the north, so the building steps down in five parts, each one level.
// u from, u to, how far out the front reaches.
const PARTS = [[-72.4, -34, 3.1], [-34, -13.5, -0.8], [-13.5, 13.5, 11], [13.5, 34, -0.8], [34, 72.4, 3.1]];

// base: height of each part's floor level. foot: how far its walls go down from there.
function levels(ground) {
  return PARTS.map(([u0, u1, face]) => {
    let high = -Infinity, low = Infinity;
    for (let i = 0; i <= 8; i++) {
      for (const w of [face + 1, -1]) {
        const h = ground(...place(u0 + ((u1 - u0) * i) / 8, w));
        high = Math.max(high, h);
        low = Math.min(low, h);
      }
    }
    return { base: high - 0.35, foot: low - high - 1.6 };
  });
}

// Everything added next stands on the floor level of one part.
function stand(b, base) {
  b.move = (x, y, z) => {
    const [X, Z] = place(x, z);
    return [X, y + base, Z];
  };
}

// [u0, w0, u1, w1, kind, part, veranda cut back at the start, at the end]
// F: full arcade, L: lighter arcade (back and river side), B: plain brick, P: painted arches.
const RUNS = [
  [-72.4, 3.1, -54.4, 3.1, 'F', 0],
  [-54.4, 3.1, -54.4, -0.8, 'P', 0],
  [-54.4, -0.8, -37.4, -0.8, 'F', 0],
  [-37.4, -0.8, -34, -0.8, 'B', 0],
  [-34, -0.8, -30.6, -0.8, 'B', 1],
  [-30.6, -0.8, -13.5, -0.8, 'F', 1],
  [-13.5, -0.8, -13.5, 3, 'P', 2],
  [-13.5, 3, -3.5, 3, 'F', 2],
  [3.5, 3, 13.5, 3, 'F', 2],
  [13.5, 3, 13.5, -0.8, 'P', 2],
  [13.5, -0.8, 30.6, -0.8, 'F', 3],
  [30.6, -0.8, 34, -0.8, 'B', 3],
  [34, -0.8, 37.4, -0.8, 'B', 4],
  [37.4, -0.8, 54.4, -0.8, 'F', 4],
  [54.4, -0.8, 54.4, 3.1, 'P', 4],
  [54.4, 3.1, 72.4, 3.1, 'F', 4],
  // South end, then round the back to the north end.
  [72.4, 3.1, 72.4, -32.8, 'L', 4, 3.6, 0],
  [72.4, -32.8, 69.3, -32.8, 'B', 4],
  [69.3, -32.8, 69.3, -75, 'L', 4],
  [69.3, -75, 54, -75, 'L', 4],
  [54, -75, 54, -65, 'P', 4],
  [54, -65, 13.4, -65, 'L', 3],
  [13.4, -65, 13.4, -47.4, 'P', 3],
  [13.4, -47.4, 54.4, -47.4, 'P', 3],
  [54.4, -47.4, 54.4, -17.6, 'P', 4],
  [54.4, -17.6, 19.6, -17.6, 'P', 3],
  [19.6, -17.6, 19.6, -24.2, 'B', 2],
  [19.6, -24.2, 0.9, -24.2, 'L', 2],
  [0.9, -24.2, 0.9, -17.6, 'P', 2],
  [0.9, -17.6, -8, -17.6, 'L', 2],
  [-8, -17.6, -8, -30.4, 'P', 2],
  [-8, -30.4, -11.5, -30.4, 'B', 2],
  [-11.5, -30.4, -11.5, -36.5, 'P', 2],
  [-11.5, -36.5, -33.8, -36.5, 'L', 1],
  [-33.8, -36.5, -33.8, -38, 'B', 1],
  [-33.8, -38, -39.8, -38, 'L', 0],
  [-39.8, -38, -39.8, -17.6, 'L', 0],
  [-39.8, -17.6, -66.2, -17.6, 'L', 0],
  [-66.2, -17.6, -66.2, -13.8, 'B', 0],
  [-66.2, -13.8, -72.4, -13.8, 'P', 0],
  [-72.4, -13.8, -72.4, 3.1, 'F', 0, 0, 3.6],
];

function outline(b, L) {
  for (const [u0, w0, u1, w1, kind, part, from, to] of RUNS) {
    const map = wall([u0, w0], [u1, w1]), { base, foot } = L[part];
    stand(b, base);
    if (kind === 'F' || kind === 'L') arcade(b, map, foot, { full: kind === 'F', from: from ?? 0, to: to ?? 0 });
    else if (kind === 'P') painted(b, map);
    else {
      b.use(C.brick, BRICK);
      rect(b, map, 0, map.len, 0.5, 11.2);
    }
    trimmings(b, map, foot);
  }
  // Where one part stands higher than its neighbour, the wall between them shows.
  for (const [u, a, z, from = -0.82, to = -17] of [[-34, 0, 1], [-13.5, 1, 2], [13.5, 2, 3], [34, 3, 4], [-33.8, 0, 1, -17, -36.4], [-11.5, 1, 2, -17, -30.3]]) {
    const top = [L[a].base, L[z].base];
    const high = top[0] > top[1] ? a : z, dir = high === a ? 1 : -1;
    stand(b, L[high].base);
    b.use(C.brick, BRICK);
    const map = dir > 0 ? wall([u, from], [u, to]) : wall([u, to], [u, from]);
    rect(b, map, 0, map.len, -Math.abs(top[0] - top[1]) - 1, 12.2);
  }
}

// ---------- roofs ----------

const PITCH = 0.56, OVER = 0.9, EAVE = 12.2;

// A tiled roof on a rectangle. The ridge runs along u, or along w with turned = true.
// Each end is 'hip' (slopes down), 'gable' (upright brick triangle) or 'open' (runs into another roof).
function roof(b, [u0, u1, w0, w1], { turned = false, ends = ['hip', 'hip'], over = [OVER, OVER], y = EAVE, soffit = true, pitch = PITCH } = {}) {
  // a runs along the ridge, c across it.
  const [a0, a1, c0, c1] = turned ? [w0, w1, -u1, -u0] : [u0, u1, w0, w1];
  const at = (a, h, c) => (turned ? [-c, h, a] : [a, h, c]);
  const half = (c1 - c0) / 2, mid = (c0 + c1) / 2, run = half + OVER, rise = run * pitch, slope = Math.hypot(run, rise);
  const e = [a0, a1].map((a, i) => (ends[i] === 'hip' ? a + (i ? over[i] : -over[i]) : a)); // eave corners
  const r = e.map((a, i) => (ends[i] === 'hip' ? a + (i ? -run : run) : a)); // ridge ends
  const y0 = y, y1 = y + rise;
  const tiles = (pts, uv) => b.use(C.tiles, TILES).face(pts, null, uv);
  tiles([at(e[0], y0, c1 + OVER), at(e[1], y0, c1 + OVER), at(r[1], y1, mid), at(r[0], y1, mid)], [[e[0], 0], [e[1], 0], [r[1], slope], [r[0], slope]]);
  tiles([at(e[1], y0, c0 - OVER), at(e[0], y0, c0 - OVER), at(r[0], y1, mid), at(r[1], y1, mid)], [[-e[1], 0], [-e[0], 0], [-r[0], slope], [-r[1], slope]]);
  if (ends[0] === 'hip') tiles([at(e[0], y0, c0 - OVER), at(e[0], y0, c1 + OVER), at(r[0], y1, mid)], [[c0 - OVER, 0], [c1 + OVER, 0], [mid, slope]]);
  if (ends[1] === 'hip') tiles([at(e[1], y0, c1 + OVER), at(e[1], y0, c0 - OVER), at(r[1], y1, mid)], [[-c1 - OVER, 0], [-c0 + OVER, 0], [-mid, slope]]);
  b.use(C.brick, BRICK);
  if (ends[0] === 'gable') b.face([at(a0, y0, c0 - OVER), at(a0, y0, c1 + OVER), at(a0, y1, mid)]);
  if (ends[1] === 'gable') b.face([at(a1, y0, c1 + OVER), at(a1, y0, c0 - OVER), at(a1, y1, mid)]);
  // Rounded ridge tiles.
  b.use(C.ridge, TILES);
  b.beam(at(r[0], y1 + 0.02, mid), at(r[1], y1 + 0.02, mid), 0.32, 0.26);
  for (const i of [0, 1]) {
    if (ends[i] !== 'hip') continue;
    for (const c of [c0 - OVER, c1 + OVER]) b.beam(at(e[i], y0 + 0.05, c), at(r[i], y1, mid), 0.24, 0.18);
  }
  if (!soffit) return;
  // Under the eaves: dark boards and a white edge board.
  const lip = (p, q, ip, iq) => {
    b.use(C.wood, KIND.plain).face([q, p, ip, iq]);
    b.use(C.trim, TRIM).face([[p[0], p[1] - 0.16, p[2]], [q[0], q[1] - 0.16, q[2]], q, p]);
  };
  lip(at(e[0], y0, c1 + OVER), at(e[1], y0, c1 + OVER), at(e[0], y0, c1), at(e[1], y0, c1));
  lip(at(e[1], y0, c0 - OVER), at(e[0], y0, c0 - OVER), at(e[1], y0, c0), at(e[0], y0, c0));
  if (ends[0] === 'hip' && over[0] > 0) lip(at(e[0], y0, c0 - OVER), at(e[0], y0, c1 + OVER), at(a0, y0, c0 - OVER), at(a0, y0, c1 + OVER));
  if (ends[1] === 'hip' && over[1] > 0) lip(at(e[1], y0, c1 + OVER), at(e[1], y0, c0 - OVER), at(a1, y0, c1 + OVER), at(a1, y0, c0 - OVER));
}

function flatRoof(b, u0, u1, w0, w1, y = 11.95) {
  b.use(0x8d877c, KIND.concrete).face([[u0, y, w1], [u1, y, w1], [u1, y, w0], [u0, y, w0]]);
}

function roofs(b, L, far = false) {
  const soffit = !far;
  // [part, rectangle, options]
  const list = [
    [0, [-72.4, -54.4, -17, 3.1], { turned: true, over: [OVER, 0] }],
    [0, [-56, -34, -17, -0.8], { ends: ['open', 'gable'] }],
    [1, [-34, -13.5, -17, -0.8], { ends: ['gable', 'gable'] }],
    [2, [-13.5, 13.5, -17, 3], { ends: ['gable', 'gable'] }],
    [3, [13.5, 34, -17, -0.8], { ends: ['gable', 'gable'] }],
    [4, [34, 56, -17, -0.8], { ends: ['gable', 'open'] }],
    [4, [54.4, 72.4, -33, 3.1], { turned: true, over: [OVER, 0] }],
    [4, [54, 69.3, -75, -26], { turned: true, ends: ['hip', 'open'] }],
    [3, [13.4, 58, -65, -47.4], { ends: ['hip', 'open'] }],
    [1, [-33, -12.4, -35.8, -16], { pitch: 0.32 }],
    [2, [1.6, 18.8, -23.5, -15], { pitch: 0.32 }],
  ];
  for (const [part, box, opts] of list) {
    stand(b, L[part].base);
    roof(b, box, { ...opts, soffit });
  }
  for (const [part, u0, u1, w0] of [[0, -39.8, -33.8, -38], [1, -33.8, -11.5, -36.5], [2, -11.5, -8, -30.4], [2, -8, 0.9, -17.6], [2, 0.9, 19.6, -24.2]]) {
    stand(b, L[part].base);
    flatRoof(b, u0, u1, w0, -16.9);
  }
}

// ---------- round things ----------

// A surface turned around an upright line: profile is a list of [radius, height].
function lathe(b, u, w, profile, sides) {
  const n = profile.length;
  const tilt = profile.map((_, i) => {
    const a = profile[Math.max(0, i - 1)], z = profile[Math.min(n - 1, i + 1)];
    const dr = z[0] - a[0], dy = z[1] - a[1], l = Math.hypot(dr, dy) || 1;
    return [dy / l, -dr / l];
  });
  const widest = Math.max(...profile.map((p) => p[0]));
  let up = 0;
  for (let i = 1; i < n; i++) {
    const [r0, y0] = profile[i - 1], [r1, y1] = profile[i], next = up + Math.hypot(r1 - r0, y1 - y0);
    for (let k = 0; k < sides; k++) {
      const q = [k, k + 1].map((j) => (j / sides) * Math.PI * 2);
      const p = (a, r, y) => [u + r * Math.sin(a), y, w + r * Math.cos(a)];
      const nm = (a, t) => turn([t[0] * Math.sin(a), t[1], t[0] * Math.cos(a)]);
      b.face([p(q[0], r0, y0), p(q[1], r0, y0), p(q[1], r1, y1), p(q[0], r1, y1)], [nm(q[0], tilt[i - 1]), nm(q[1], tilt[i - 1]), nm(q[1], tilt[i]), nm(q[0], tilt[i])],
        [[q[0] * widest, up], [q[1] * widest, up], [q[1] * widest, next], [q[0] * widest, next]]);
    }
    up = next;
  }
}

// Outline of an onion dome of radius 1 and height 1, from the neck to the point.
const ONION = [[0.82, 0], [0.94, 0.08], [1, 0.2], [0.98, 0.3], [0.88, 0.42], [0.7, 0.54], [0.49, 0.65], [0.31, 0.75], [0.18, 0.84], [0.09, 0.92], [0.03, 1]];
const PLAIN_ONION = [[0.82, 0], [1, 0.22], [0.75, 0.52], [0.3, 0.76], [0.03, 1]];

// An onion dome with its collar, spire and balls. top: the very tip.
function dome(b, u, w, y, r, h, top, sides, shape = ONION) {
  b.use(C.copper, COPPER);
  lathe(b, u, w, shape.map(([x, z]) => [x * r, y + z * h]), sides);
  b.use(C.trim, TRIM);
  lathe(b, u, w, [[r * 0.82, y - 0.14], [r * 0.9, y - 0.02], [r * 0.82, y + 0.08]], sides);
  b.use(C.copper, KIND.gold);
  const tip = y + h, len = top - tip;
  b.tube([u, tip - 0.1, w], [u, top, w], Math.max(0.03, r * 0.05), 0.015, 5, false);
  if (r < 1) return;
  for (const [at, size] of [[0.18, 0.13], [0.45, 0.085]]) {
    const s = Math.max(0.07, r * size), c = tip + len * at;
    lathe(b, u, w, [[0.02, c - s], [s * 0.8, c - s * 0.6], [s, c], [s * 0.8, c + s * 0.6], [0.02, c + s]], shape === ONION ? 8 : 4);
  }
}

const around = (u, w, r, n, from = 0) => Array.from({ length: n }, (_, k) => {
  const a = from + (k / n) * Math.PI * 2;
  return [u + r * Math.sin(a), w + r * Math.cos(a)];
});

// The walls of a many-sided tower, with soft light so it looks round.
function facets(u, w, r, n, from = -Math.PI / n) {
  const pts = around(u, w, r, n, from);
  return pts.map((p, k) => {
    const map = wall(p, pts[(k + 1) % n]);
    const a = from + (k / n) * Math.PI * 2, step = (Math.PI * 2) / n;
    if (n > 8) map.soft = (s) => { const q = a + (s / map.len) * step; return [Math.sin(q), 0, Math.cos(q)]; };
    return map;
  });
}

// A round band or ledge.
function collar(b, u, w, r, y0, y1, sides, color = C.trim, kind = TRIM) {
  b.use(color, kind);
  lathe(b, u, w, [[r - 0.3, y0], [r, y0 + 0.001]], sides);
  lathe(b, u, w, [[r, y0], [r, y1]], sides);
  lathe(b, u, w, [[r, y1], [r - 0.4, y1 + 0.001]], sides);
}

// A slim eight-sided turret with a small copper dome, at corners.
function turret(b, u, w, r, foot, high, top, rings = []) {
  b.use(C.brick, BRICK);
  for (const map of facets(u, w, r, 8)) rect(b, map, 0, map.len, 0, high);
  b.use(C.stone, KIND.stone).tube([u, foot, w], [u, 0.5, w], r + 0.12, r + 0.12, 8, false);
  for (const y of [...rings, high]) collar(b, u, w, r + 0.16, y - 0.22, y + 0.14, 8);
  b.use(C.trim, TRIM).tube([u, high, w], [u, high + 0.55, w], r * 0.8, r * 0.8, 8, false);
  dome(b, u, w, high + 0.6, r * 1.15, r * 2.1, top, 8, PLAIN_ONION);
}

// ---------- the round stair towers ----------

const SLIT = (sill) => arch(0.46, 0.1, sill + 1.45, 30);

function stairTower(b, u, L) {
  const w = 2.9, r = 3.6, n = 14, pitch = 4.2;
  stand(b, L.base);
  const sides = facets(u, w, r, n);
  sides.forEach((map, k) => {
    let y = 0.5;
    // The openings climb round the tower like the stairs inside.
    for (let sill = 0.9 + (k * pitch) / n; sill + 2.25 < 16.2; sill += pitch) {
      const A = SLIT(sill), c = map.len / 2;
      b.use(C.brick, BRICK);
      rect(b, map, 0, map.len, y, sill);
      spandrel(b, map, A, c, 0, map.len, sill, sill + 2.25, { seg: [1, 2] });
      niche(b, map, A, c, sill, 0.4, [C.dark, KIND.plain], [1, 2]);
      // The sloping sill that follows the stairs.
      b.use(C.trim, TRIM);
      sheet(b, map, [[0, sill - 0.34], [map.len, sill - 0.04], [map.len, sill + 0.12], [0, sill - 0.18]], -0.05);
      y = sill + 2.25;
    }
    b.use(C.brick, BRICK);
    rect(b, map, 0, map.len, y, 16.4);
  });
  b.use(C.stone, KIND.stone).tube([u, L.foot, w], [u, 0.5, w], r + 0.15, r + 0.15, n, false);
  collar(b, u, w, r + 0.16, 0.45, 0.75, 20);
  collar(b, u, w, r + 0.45, 16.4, 17.1, 20);
  // Balcony wall, then an open eight-sided pavilion.
  for (const map of facets(u, w, r + 0.15, n)) {
    b.use(C.brick, BRICK);
    rect(b, map, 0, map.len, 17.1, 18.0);
    b.use(C.trim, TRIM);
    ledge(b, map, 0, map.len, 18.0, 18.18, 0.08, 'fu');
  }
  b.use(C.floor, KIND.concrete).face(around(u, w, r, n).map(([x, z]) => [x, 17.15, z]));
  const A = arch(0.72, 0.16, 20.5, 28);
  for (const map of facets(u, w, 2.8, 8)) {
    const c = map.len / 2;
    b.use(C.brick, BRICK);
    spandrel(b, map, A, c, 0, map.len, 17.1, 22.1, { seg: [1, 3] });
    // The inside of the far wall is seen through the arches.
    const inner = wall([map(map.len, 0, 0.4)[0], map(map.len, 0, 0.4)[2]], [map(0, 0, 0.4)[0], map(0, 0, 0.4)[2]]);
    spandrel(b, inner, A, inner.len / 2, 0, inner.len, 17.1, 22.1, { seg: [1, 2] });
    b.use(C.trim, TRIM);
    reveal(b, map, A, c, 17.1, 0.4, { seg: [1, 3] });
    frame(b, map, A, c, 17.1, 0.18);
  }
  for (const [x, z] of around(u, w, 2.86, 8, -Math.PI / 8)) {
    b.use(C.trim, TRIM).tube([x, 17.1, z], [x, 22.1, z], 0.27, 0.22, 6, false);
  }
  b.use(C.room, ROOM).face(around(u, w, 2.5, 8, -Math.PI / 8).map(([x, z]) => [x, 22.0, z]).reverse());
  collar(b, u, w, 3.35, 22.1, 22.75, 16);
  b.use(C.brick, BRICK);
  for (const map of facets(u, w, 2.55, 8)) rect(b, map, 0, map.len, 22.7, 23.7);
  dome(b, u, w, 23.8, 3.0, 5.0, 31, 24);
  for (const [x, z] of around(u, w, 2.95, 8, -Math.PI / 8)) {
    b.use(C.trim, TRIM).tube([x, 22.7, z], [x, 23.55, z], 0.25, 0.2, 6, false);
    b.use(C.copper, COPPER);
    lathe(b, x, z, [[0.2, 23.55], [0.3, 23.8], [0.17, 24.1], [0.01, 24.45]], 6);
  }
}

// ---------- the clock tower ----------

const TOWER = 3.5; // half its width
const SIDES = () => [
  wall([-TOWER, TOWER], [TOWER, TOWER]), wall([TOWER, TOWER], [TOWER, -TOWER]),
  wall([TOWER, -TOWER], [-TOWER, -TOWER]), wall([-TOWER, -TOWER], [-TOWER, TOWER]),
];

function clockFace(b, map, y) {
  const c = map.len / 2, n = 28, R = 1.5;
  const ring = (r) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [c + r * Math.cos(a), y + r * Math.sin(a)];
  });
  b.use(C.face, CLOCK);
  const pts = ring(R);
  sheet(b, map, pts, -0.06, 0, pts.map(([s, t]) => [s - c, t - y]));
  b.use(C.trim, TRIM);
  const inner = ring(R), outer = ring(R + 0.34);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    sheet(b, map, [inner[i], outer[i], outer[j], inner[j]], -0.18);
    b.face([map(...inner[i], -0.18), map(...inner[j], -0.18), map(...inner[j], 0), map(...inner[i], 0)]);
    b.face([map(...outer[j], -0.18), map(...outer[i], -0.18), map(...outer[i], 0), map(...outer[j], 0)]);
  }
}

function clockTower(b, L) {
  stand(b, L.base);
  const sides = SIDES(), [front] = sides;
  // Ground floor: the doorway under the porch. Above the porch a tall window.
  const door = arch(1.7, 0.35, 3.1), window_ = arch(1.9, 0.4, 9.4);
  b.use(C.brick, BRICK);
  spandrel(b, front, door, 3.5, 0, 7, 0.5, 6.3);
  niche(b, front, door, 3.5, 0.5, 0.6, [C.wood, KIND.louver], [2, 4]);
  b.use(C.brick, BRICK);
  spandrel(b, front, window_, 3.5, 0, 7, 6.3, 12.2);
  niche(b, front, window_, 3.5, 6.3, 0.6, [C.room, ROOM], [2, 4]);
  b.use(C.brick, BRICK);
  for (const map of sides.slice(1)) rect(b, map, 0, 7, -1, 12.2);
  // Three tall narrow arches on every side.
  const tall = arch(0.56, 0.14, 17.2);
  for (const map of sides) {
    for (let k = 0; k < 3; k++) {
      const x0 = (k * 7) / 3, x1 = ((k + 1) * 7) / 3, c = (x0 + x1) / 2;
      b.use(C.brick, BRICK);
      rect(b, map, x0, x1, 12.2, 13.5);
      spandrel(b, map, tall, c, x0, x1, 13.5, 19.4, { seg: [1, 3] });
      niche(b, map, tall, c, 13.5, 0.45, [C.wood, KIND.louver]);
    }
    b.use(C.trim, TRIM);
    ledge(b, map, -0.15, 7.15, 12.2, 12.6, 0.15, 'fude');
    ledge(b, map, -0.4, 7.4, 19.4, 20.1, 0.4, 'fude');
    // Clock stage.
    b.use(C.brick, BRICK);
    rect(b, map, 0, 7, 20.1, 26.5);
    clockFace(b, map, 23.3);
    b.use(C.trim, TRIM);
    for (const x of [1.0, 5.85]) ledge(b, map, x, x + 0.15, 20.6, 26.0, 0.09, 'fe');
    ledge(b, map, 1.0, 6.0, 26.0, 26.16, 0.09, 'fude');
    ledge(b, map, -0.45, 7.45, 26.5, 27.15, 0.45, 'fude');
    b.use(C.wood, KIND.plain);
    for (let x = 0.9; x < 7; x += 1.04) {
      const [u0, , w0] = map(x, 0, 0), [u1, , w1] = map(x, 0, -0.4);
      b.beam([u0, 26.05, w0], [u1, 26.45, w1], 0.14, 0.14);
    }
  }
  belvedere(b);
  for (const [x, z] of [[-3.5, 3.5], [3.5, 3.5], [3.5, -3.5], [-3.5, -3.5]]) {
    turret(b, x, z, 0.66, L.foot, 32.9, 36.6, [12.4, 19.75, 26.8]);
  }
}

// The open lookout on top, the drum and the big dome.
function belvedere(b) {
  const h = 3.05, A = arch(0.7, 0.14, 29.6);
  const pts = [[-h, h], [h, h], [h, -h], [-h, -h]];
  const inner = [[-h + 0.5, h - 0.5], [h - 0.5, h - 0.5], [h - 0.5, -h + 0.5], [-h + 0.5, -h + 0.5]];
  for (let i = 0; i < 4; i++) {
    const map = wall(pts[i], pts[(i + 1) % 4]), back = wall(inner[(i + 1) % 4], inner[i]);
    for (let k = 0; k < 3; k++) {
      const x0 = (k * map.len) / 3, x1 = ((k + 1) * map.len) / 3, c = (x0 + x1) / 2;
      b.use(C.brick, BRICK);
      spandrel(b, map, A, c, x0, x1, 27.15, 31.3, { seg: [1, 3] });
      const bc = back.len / 2 + ((1 - k) * map.len) / 3;
      spandrel(b, back, A, bc, k === 2 ? 0 : bc - map.len / 6, k === 0 ? back.len : bc + map.len / 6, 27.15, 31.3, { seg: [1, 2] });
      b.use(C.trim, TRIM);
      reveal(b, map, A, c, 27.15, 0.5, { seg: [1, 3] });
      frame(b, map, A, c, 27.15, 0.15);
      // Low railing in every arch.
      ledge(b, map, c - A.half, c + A.half, 28.05, 28.2, -0.15, 'fud');
      for (const x of [-0.3, 0, 0.3]) rect(b, map, c + x - 0.06, c + x + 0.06, 27.15, 28.05, 0.2);
    }
    b.use(C.trim, TRIM);
    ledge(b, map, -0.35, map.len + 0.35, 31.3, 32.0, 0.35, 'fude');
    // Little pointed battlements.
    for (let k = 0; k < 7; k++) {
      const s = 0.55 + (k * (map.len - 1.1)) / 6;
      sheet(b, map, [[s - 0.3, 32.0], [s + 0.3, 32.0], [s + 0.3, 32.35], [s, 32.75], [s - 0.3, 32.35]], -0.15);
    }
  }
  b.use(C.floor, KIND.concrete).face([[-h, 27.18, h], [h, 27.18, h], [h, 27.18, -h], [-h, 27.18, -h]]);
  b.use(C.room, ROOM).face([[-h, 31.28, -h], [h, 31.28, -h], [h, 31.28, h], [-h, 31.28, h]]);
  b.use(0x8d877c, KIND.concrete).face([[-h, 32.0, h], [h, 32.0, h], [h, 32.0, -h], [-h, 32.0, -h]]);
  b.use(C.brick, BRICK);
  for (const map of facets(0, 0, 2.55, 8)) {
    rect(b, map, 0, map.len, 32.0, 33.7);
  }
  for (const map of facets(0, 0, 2.57, 8)) {
    niche(b, map, arch(0.3, 0.06, 33.0), map.len / 2, 32.3, -0.01, [C.dark, KIND.plain], [1, 2]);
  }
  collar(b, 0, 0, 2.8, 33.55, 33.85, 24);
  dome(b, 0, 0, 33.95, 3.0, 4.9, 41.4, 32);
}

// ---------- front pieces ----------

// The entrance porch under the clock tower.
function porch(b, L) {
  stand(b, L.base);
  const front = wall([-7.7, 11], [7.7, 11]), big = arch(2.25, 0.5, 3.0, 18);
  b.use(C.brick, ARCH_LOW);
  spandrel(b, front, LOW, 2.1, 0, 4.2, 0.5, 5.9);
  spandrel(b, front, LOW, 13.3, 11.2, 15.4, 0.5, 5.9);
  b.use(C.brick, BRICK);
  spandrel(b, front, big, 7.7, 4.2, 11.2, 0.5, 5.9);
  b.use(C.trim, TRIM);
  for (const c of [2.1, 13.3]) reveal(b, front, LOW, c, 0.5, 0.8);
  reveal(b, front, big, 7.7, 0.5, 0.8);
  frame(b, front, big, 7.7, 0.5, 0.32, { seg: [2, 4] });
  const runs = [front, wall([7.7, 11], [7.7, 3]), wall([-7.7, 3], [-7.7, 11])];
  for (const map of runs.slice(1)) {
    for (let k = 0; k < 2; k++) {
      const x0 = (k * map.len) / 2, c = x0 + map.len / 4;
      b.use(C.brick, ARCH_LOW);
      spandrel(b, map, LOW, c, x0, x0 + map.len / 2, 0.5, 5.9);
      b.use(C.trim, TRIM);
      reveal(b, map, LOW, c, 0.5, 0.6);
    }
  }
  for (const map of runs) {
    b.use(C.stone, KIND.stone);
    ledge(b, map, -0.12, map.len + 0.12, L.foot, 0.5, 0.12, 'fu');
    b.use(C.trim, TRIM);
    ledge(b, map, -0.3, map.len + 0.3, 5.9, 6.45, 0.3, 'fude');
    b.use(C.brick, BRICK);
    rect(b, map, 0, map.len, 6.45, 7.25);
    rect(b, wall([map(map.len, 0, 0.35)[0], map(map.len, 0, 0.35)[2]], [map(0, 0, 0.35)[0], map(0, 0, 0.35)[2]]), 0, map.len, 6.3, 7.25);
    b.use(C.trim, TRIM);
    ledge(b, map, -0.12, map.len + 0.12, 7.25, 7.45, 0.12);
    b.face([map(-0.12, 7.45, -0.12), map(map.len + 0.12, 7.45, -0.12), map(map.len - 0.3, 7.45, 0.45), map(0.3, 7.45, 0.45)]);
  }
  b.use(C.floor, KIND.concrete).face([[-7.7, 0.5, 10.98], [7.7, 0.5, 10.98], [7.7, 0.5, 3], [-7.7, 0.5, 3]]);
  b.use(C.room, TRIM).face([[-7.7, 5.9, 3], [7.7, 5.9, 3], [7.7, 5.9, 10.98], [-7.7, 5.9, 10.98]]);
  b.use(0x8d877c, KIND.concrete).face([[-7.7, 6.35, 10.7], [7.7, 6.35, 10.7], [7.7, 6.35, 3.4], [-7.7, 6.35, 3.4]]);
  b.use(C.lamp, LAMP);
  for (const x of [-5.6, 0, 5.6]) b.box(x - 0.25, x + 0.25, 4.9, 5.4, 7.0, 7.5);
  // Slim pinnacles with little domes.
  for (const [u, w] of [[-7.7, 11], [7.7, 11], [-3.35, 11.1], [3.35, 11.1]]) turret(b, u, w, 0.45, L.foot, 8.7, 11.6);
}

// The stepped walls with white edges on both sides of the clock tower.
function screens(b, L) {
  stand(b, L.base);
  for (const side of [-1, 1]) {
    for (const [a, z, top] of [[3.5, 8.6, 17.6], [8.6, 13.5, 15.2]]) {
      const u0 = side > 0 ? a : -z, u1 = side > 0 ? z : -a, map = wall([u0, 3.02], [u1, 3.02]);
      b.use(C.brick, BRICK).box(u0, u1, 12.2, top, 2.2, 3.02, 'zZxX');
      b.use(C.trim, TRIM);
      b.box(u0 - 0.1, u1 + 0.1, top, top + 0.3, 2.1, 3.14);
      const A = arch(0.55, 0.12, top - 1.6), n = 3;
      for (let k = 0; k < n; k++) {
        const c = ((k + 0.5) * map.len) / n;
        niche(b, map, A, c, 12.7, -0.03, [C.glass, KIND.glass], [1, 2]);
      }
      for (let k = 0; k <= 4; k++) {
        const u = u0 + ((u1 - u0) * k) / 4;
        b.use(C.trim, TRIM).tube([u, top + 0.3, 2.62], [u, top + (k % 4 ? 0.75 : 1.3), 2.62], k % 4 ? 0.09 : 0.2, 0.02, 4, false);
      }
    }
    turret(b, side * 13.5, 3, 0.55, L.foot, 15.6, 18.6, [12.4]);
  }
}

// An ornamental gable above an end pavilion, stepped and edged in white.
function gable(b, u, L, far = false) {
  stand(b, L.base);
  const half = [[5.4, 12.2], [5.4, 13.9], [4.2, 13.9], [4.2, 15.4], [3.0, 15.4], [0, 18.8]];
  const w1 = 3.25, w0 = 2.6;
  b.use(C.brick, BRICK);
  for (const [x0, y0, x1, y1] of [[5.4, 12.2, 5.4, 13.9], [4.2, 13.9, 4.2, 15.4], [3.0, 15.4, 0, 18.8]]) {
    b.face([[u - x0, y0, w1], [u + x0, y0, w1], [u + x1, y1, w1], [u - x1, y1, w1]]);
    b.face([[u + x0, y0, w0], [u - x0, y0, w0], [u - x1, y1, w0], [u + x1, y1, w0]]);
  }
  b.use(C.trim, TRIM);
  for (const side of [-1, 1]) {
    for (let i = 1; i < half.length; i++) {
      const [ax, ay] = half[i - 1], [bx, by] = half[i];
      b.beam([u + side * ax, ay, 2.93], [u + side * bx, by, 2.93], 0.82, 0.24);
    }
  }
  if (far) return;
  ledge(b, wall([u - 5.4, w1], [u + 5.4, w1]), 0, 10.8, 12.2, 12.55, 0.12, 'fude');
  const map = wall([u - 3, w1], [u + 3, w1]);
  for (const [c, a, hc, sill] of [[3, 0.75, 15.2, 13.2], [1.1, 0.4, 14.2, 13.2], [4.9, 0.4, 14.2, 13.2]]) {
    niche(b, map, arch(a, a * 0.22, hc), c, sill, -0.03, [C.glass, KIND.glass], [1, 2]);
  }
  for (const [x, y] of [[-5.3, 13.9], [5.3, 13.9], [-4.1, 15.4], [4.1, 15.4], [0, 18.8]]) {
    b.use(C.trim, TRIM).tube([u + x, y, 2.93], [u + x, y + 0.9, 2.93], 0.2, 0.16, 8, false);
    dome(b, u + x, 2.93, y + 0.95, 0.27, 0.6, y + 2.1, 8, PLAIN_ONION);
  }
}

// Steps down from a floor level to the street, outwards from the front at w.
function steps(b, ground, L, u, wide, w) {
  stand(b, L.base);
  const down = L.base + 0.5 - Math.min(...[-wide / 2, 0, wide / 2].map((x) => ground(...place(u + x, w + 1.5))));
  const n = Math.max(0, Math.ceil(down / 0.17));
  b.use(C.stone, KIND.stone, { night: 0.18 });
  for (let i = 0; i < n; i++) b.box(u - wide / 2, u + wide / 2, L.foot, 0.5 - (i * down) / n - 0.001 * i, w + 0.1 + i * 0.32, w + 0.42 + i * 0.32, 'YZxX');
}

// ---------- the flagpole ----------

function flagpole(b, ground, far = false) {
  const [u, w] = FLAG, base = ground(...place(u, w));
  stand(b, base);
  if (!far) {
    b.use(C.stone, KIND.stone);
    for (let i = 0; i < 3; i++) {
      const h = 5.6 - i * 0.7;
      b.box(u - h, u + h, -1.5, 0.18 * (i + 1), w - h, w + h, 'YzZxX');
    }
    b.use(0x3a3836, KIND.tile).tube([u, 0.5, w], [u, 1.8, w], 1.5, 1.3, 16);
    b.use(C.trim, TRIM).tube([u, 1.8, w], [u, 2.1, w], 1.05, 0.9, 16);
  }
  const sides = far ? 5 : 14;
  b.use(C.steel, KIND.steel, { night: 0.25 });
  b.tube([u, far ? -1 : 2.1, w], [u, 34, w], 0.62, 0.48, sides, false);
  b.tube([u, 34, w], [u, 64, w], 0.48, 0.34, sides, false);
  b.tube([u, 64, w], [u, 95, w], 0.34, 0.17, sides, false);
  b.use(0xc9a94a, KIND.gold);
  lathe(b, u, w, [[0.05, 94.9], [0.42, 95.2], [0.45, 95.45], [0.05, 95.9]], far ? 5 : 12);
  // The flag, 18 by 9 metres, waving a little. Both sides.
  const nx = far ? 4 : 24, ny = far ? 1 : 6;
  const at = (i, j, off) => {
    const s = (i / nx) * 18, v = (j / ny) * 9, k = s / 18;
    return [u + 0.25 + s * (1 - 0.03 * k), 85.2 + v - 2.4 * k * k, w + Math.sin(s * 0.62 - v * 0.12) * 1.1 * Math.sqrt(k) + off];
  };
  b.use(0xffffff, FLAGCLOTH);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const uv = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => [(x / nx) * 18, (y / ny) * 9]);
      const pts = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      b.face(pts.map(([x, y]) => at(x, y, 0.02)), null, uv);
      b.face(pts.map(([x, y]) => at(x, y, -0.02)).reverse(), null, [...uv].reverse());
    }
  }
}

// ---------- the model ----------

// Round bays at the back: [part, u, w, radius]
const BACK_BAYS = [[4, 69.3, -74.8, 4.6], [3, 11.3, -56.2, 4.8]];

function backBays(b, L, sides) {
  for (const [part, u, w, r] of BACK_BAYS) {
    const { base, foot } = L[part];
    stand(b, base);
    for (const map of facets(u, w, r, sides)) {
      painted(b, map);
      b.use(C.brick, BRICK);
      rect(b, map, 0, map.len, 11.2, 12.4);
      b.use(C.stone, KIND.stone);
      rect(b, map, 0, map.len, foot, 0.5);
    }
    if (sides > 8) collar(b, u, w, r + 0.2, 11.2, 11.6, sides);
    dome(b, u, w, 12.45, r * 0.9, r * 0.85, 12.45 + r * 1.3, sides, sides > 8 ? ONION : PLAIN_ONION);
  }
}

function near(b, { ground }) {
  const L = levels(ground);
  outline(b, L);
  roofs(b, L);
  backBays(b, L, 14);
  porch(b, L[2]);
  screens(b, L[2]);
  clockTower(b, L[2]);
  stairTower(b, -34.1, L[1]);
  stairTower(b, 34.1, L[3]);
  gable(b, -63.4, L[0]);
  gable(b, 63.4, L[4]);
  // Turrets at the corners of the end pavilions.
  for (const [part, u, w] of [[0, -72.4, 3.1], [0, -54.4, 3.1], [4, 54.4, 3.1], [4, 72.4, 3.1], [0, -72.4, -13.8], [4, 72.4, -32.8]]) {
    stand(b, L[part].base);
    turret(b, u, w, 0.75, L[part].foot, 14.2, 17.8, [6.1, 11.4]);
  }
  steps(b, ground, L[2], 0, 9, 11);
  for (const [part, u, w] of [[0, -63.4, 3.1], [1, -22, -0.8], [3, 22, -0.8], [4, 63.4, 3.1]]) steps(b, ground, L[part], u, 3.2, w);
  flagpole(b, ground);
  b.move = null;
}

// ---------- far away ----------

// The same outline with painted arches, plain roofs and simple towers.
function far(b, { ground }) {
  const L = levels(ground);
  const blocks = [
    [0, -72.4, -54.4, -17, 3.1], [0, -54.4, -34, -17, -0.8], [1, -34, -13.5, -17, -0.8], [2, -13.5, 13.5, -17, 3],
    [3, 13.5, 34, -17, -0.8], [4, 34, 54.4, -17, -0.8], [4, 54.4, 72.4, -33, 3.1], [4, 54, 69.3, -75, -33],
    [3, 13.4, 54, -65, -47.4], [0, -39.8, -33.8, -38, -17], [1, -33.8, -11.5, -36.5, -17], [2, 0.9, 19.6, -24.2, -17],
  ];
  for (const [part, u0, u1, w0, w1] of blocks) {
    const { base, foot } = L[part];
    stand(b, base);
    const pts = [[u0, w1], [u1, w1], [u1, w0], [u0, w0]];
    for (let i = 0; i < 4; i++) {
      const map = wall(pts[i], pts[(i + 1) % 4]);
      painted(b, map, foot);
      b.use(C.trim, TRIM);
      rect(b, map, 0, map.len, 11.2, 11.62);
      b.use(C.brick, BRICK);
      rect(b, map, 0, map.len, 11.62, 12.2);
    }
    flatRoof(b, u0, u1, w0, w1, 12.15);
  }
  roofs(b, L, true);
  farTower(b, L[2]);
  for (const [u, part] of [[-34.1, 1], [34.1, 3]]) {
    stand(b, L[part].base);
    b.use(C.brick, BRICK);
    for (const map of facets(u, 2.9, 3.6, 10)) rect(b, map, 0, map.len, L[part].foot, 17.1);
    for (const map of facets(u, 2.9, 2.7, 8)) {
      rect(b, map, 0, map.len, 17.1, 23.7);
      b.use(C.dark, KIND.plain);
      rect(b, map, map.len / 2 - 0.55, map.len / 2 + 0.55, 17.6, 21.6, -0.03);
      b.use(C.brick, BRICK);
    }
    collar(b, u, 2.9, 3.95, 16.4, 17.3, 10);
    collar(b, u, 2.9, 3.3, 22.1, 22.75, 10);
    dome(b, u, 2.9, 23.8, 3.0, 5.0, 31, 10, PLAIN_ONION);
  }
  gable(b, -63.4, L[0], true);
  gable(b, 63.4, L[4], true);
  stand(b, L[2].base);
  b.use(C.brick, ARCADE).box(-7.7, 7.7, L[2].foot, 6.4, 3, 11, 'xXZ');
  b.use(C.trim, TRIM).box(-7.8, 7.8, 6.4, 7.4, 3, 11.1, 'xXZY');
  b.use(C.brick, BRICK).box(-13.5, -3.5, 12.2, 16, 2.2, 3);
  b.box(3.5, 13.5, 12.2, 16, 2.2, 3);
  flagpole(b, ground, true);
  b.move = null;
}

function farTower(b, L) {
  stand(b, L.base);
  for (const map of SIDES()) {
    b.use(C.brick, BRICK);
    rect(b, map, 0, 7, 0, 26.5);
    for (const c of [1.17, 3.5, 5.83]) {
      b.use(C.wood, KIND.plain);
      rect(b, map, c - 0.55, c + 0.55, 13.5, 18.2, -0.03);
    }
    b.use(C.trim, TRIM);
    rect(b, map, -0.4, 7.4, 19.4, 20.1, -0.4);
    rect(b, map, -0.45, 7.45, 26.5, 27.15, -0.45);
    const dial = (r) => Array.from({ length: 10 }, (_, i) => [3.5 + r * Math.cos((i * Math.PI) / 5), 23.3 + r * Math.sin((i * Math.PI) / 5)]);
    sheet(b, map, dial(1.85), -0.05);
    b.use(C.face, CLOCK);
    sheet(b, map, dial(1.5), -0.1, 0, dial(1.5).map(([s, y]) => [s - 3.5, y - 23.3]));
    b.use(C.brick, BRICK);
    const top = wall([map(0.45, 0, 0.45)[0], map(0.45, 0, 0.45)[2]], [map(6.55, 0, 0.45)[0], map(6.55, 0, 0.45)[2]]);
    rect(b, top, 0, top.len, 27.15, 32);
    b.use(C.dark, KIND.plain);
    for (const c of [1.02, 3.05, 5.08]) rect(b, top, c - 0.62, c + 0.62, 27.2, 30.6, -0.03);
    b.use(C.trim, TRIM);
    rect(b, top, -0.35, top.len + 0.35, 31.3, 32.2, -0.35);
  }
  b.use(C.brick, BRICK);
  for (const map of facets(0, 0, 2.55, 8)) rect(b, map, 0, map.len, 32, 33.8);
  dome(b, 0, 0, 33.95, 3.0, 4.9, 41.4, 12, PLAIN_ONION);
  for (const [x, z] of [[-3.5, 3.5], [3.5, 3.5], [3.5, -3.5], [-3.5, -3.5]]) {
    b.use(C.brick, BRICK).tube([x, L.foot, z], [x, 32.9, z], 0.66, 0.66, 6, false);
    b.use(C.copper, COPPER);
    lathe(b, x, z, PLAIN_ONION.map(([r, h]) => [r * 0.8, 33.2 + h * 1.5]), 6);
  }
}

// ---------- what people bump into ----------

function solids({ wall: block, floor, ground }) {
  const L = levels(ground);
  const ring = (pts, part, top, closed = true) => block(pts.map(([u, w]) => place(u, w)), L[part].base + L[part].foot, L[part].base + top, closed);
  for (const [u0, w0, u1, w1, , part] of RUNS) ring([[u0, w0], [u1, w1]], part, 12.2, false);
  ring([[-3.5, 3], [-3.5, 3.5], [3.5, 3.5], [3.5, 3]], 2, 30, false);
  ring([[-7.7, 3], [-7.7, 11], [7.7, 11], [7.7, 3]], 2, 7.4, false);
  ring(around(-34.1, 2.9, 3.7, 10), 1, 23);
  ring(around(34.1, 2.9, 3.7, 10), 3, 23);
  for (const [part, u, w, r] of BACK_BAYS) ring(around(u, w, r, 8), part, 12);
  // Steps are one slope each.
  for (const [part, u, wide, w] of [[2, 0, 9, 11], [0, -63.4, 3.2, 3.1], [1, -22, 3.2, -0.8], [3, 22, 3.2, -0.8], [4, 63.4, 3.2, 3.1]]) {
    const top = L[part].base + 0.5;
    const low = Math.min(...[-wide / 2, 0, wide / 2].map((x) => ground(...place(u + x, w + 1.5))));
    const n = Math.max(0, Math.ceil((top - low) / 0.17));
    if (!n) continue;
    const p = (x, out, y) => { const [X, Z] = place(u + x, w + out); return [X, y, Z]; };
    floor([p(-wide / 2, 0.1, top), p(wide / 2, 0.1, top), p(wide / 2, 0.1 + n * 0.32, low), p(-wide / 2, 0.1 + n * 0.32, low)]);
  }
  // The flagpole and its platform.
  const [fu, fw] = FLAG, y = ground(...place(fu, fw));
  for (let i = 0; i < 3; i++) {
    const h = 5.6 - i * 0.7;
    floor([[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, c]) => { const [X, Z] = place(fu + a, fw + c); return [X, y + 0.18 * (i + 1), Z]; }));
  }
  block(around(fu, fw, 1.5, 8).map(([u, w]) => place(u, w)), y - 1, y + 10);
}

// ---------- surfaces ----------

const num = (x) => x.toFixed(4);
const shape = (A) => `vec4(${num(A.d)}, ${num(A.R)}, ${num(A.hc)}, ${num(A.imp)}), ${num(A.half)}`;

const paintTop = /* glsl */ `
// Light of floodlights: at the street and again on every ledge above it.
float asLamp(float y, float from, float fall) {
  return smoothstep(from - 0.2, from + 0.2, y) * exp(-max(y - from, 0.0) / fall);
}
float asFlood(float y) {
  return 0.24 + 0.85 * exp(-max(y, 0.0) / 4.0) + 0.55 * asLamp(y, 6.3, 2.6) + 0.6 * asLamp(y, 12.6, 5.0) + 0.45 * asLamp(y, 20.1, 4.0) + 0.55 * asLamp(y, 27.2, 4.0);
}
// Red bricks with white plaster stripes. p: metres along the wall and height.
vec3 asBrick(vec3 base, vec2 p, vec2 w) {
  float row = floor(p.y / 0.075);
  float x = p.x / 0.23 + 0.5 * mod(row, 2.0);
  float fine = 1.0 - smoothstep(0.2, 0.7, max(w.x / 0.23, w.y / 0.075));
  float joint = 1.0 - band(x, 0.05, 1.0, w.x / 0.23) * band(p.y / 0.075, 0.15, 1.0, w.y / 0.075);
  float tone = hash(vec3(floor(x), row, 7.0)) - 0.5;
  vec3 c = base * (1.0 + tone * 0.42 * fine);
  c = mix(c, lin(vec3(0.68, 0.58, 0.50)), mix(0.08, joint * 0.55, fine));
  float stripe = band((p.y + 0.02) / 0.9, 0.0, 0.165, w.y / 0.9);
  float edge = band((p.y + 0.05) / 0.9, 0.0, 0.035, w.y / 0.9);
  c = mix(c, lin(vec3(0.84, 0.80, 0.72)), stripe);
  c *= 1.0 - edge * 0.25;
  vec4 n = texture2D(uNoise, p * vec2(0.07, 0.11)), s = texture2D(uNoise, vec2(p.x * 0.21, p.y * 0.022));
  c *= 0.84 + n.g * 0.2 + s.g * 0.14;
  // Rain dirt at the foot of the wall.
  c *= 1.0 - 0.22 * (1.0 - smoothstep(0.4, 1.8, p.y + (n.b - 0.5) * 1.2)) * step(-0.5, p.y);
  return c;
}
// The white frame round an arch. s: d, R, height of the middles, impost. half: opening at the impost.
vec3 asFrame(vec3 c, vec2 p, vec2 w, vec4 s, float half_) {
  float aw = max(w.x, w.y);
  vec3 white = lin(vec3(0.85, 0.81, 0.73));
  float x = abs(p.x);
  vec2 q = vec2(x + s.x, p.y - s.z);
  float d = length(q) - s.y;
  float above_ = step(s.w, p.y);
  float ang = atan(q.y, q.x);
  float stone = step(0.5, fract(ang / 0.26));
  float ring = once(d, -0.05, 0.27, aw) * above_;
  float inset = stone * once(d, 0.05, 0.20, aw) * (1.0 - smoothstep(0.02, 0.08, aw));
  c = mix(c, mix(white, c * 0.95, inset * 0.85), ring);
  c = mix(c, white * 0.92, once(d, 0.34, 0.40, aw) * step(s.z + 0.35, p.y) * step(x, s.y - s.x - 0.05));
  c = mix(c, white, once(x - half_, -0.05, 0.1, w.x) * (1.0 - above_));
  c = mix(c, white, once(x, -0.13, 0.13, w.x) * once(p.y - s.z - s.y, -0.3, 0.34, w.y));
  return c;
}
// Is a place inside an arched opening? 1 inside.
float asInside(vec2 p, vec2 w, vec4 s, float half_) {
  float x = abs(p.x);
  float d = length(vec2(x + s.x, p.y - s.z)) - s.y;
  return p.y > s.w ? once(d, -9.0, 0.0, max(w.x, w.y)) : once(x, -9.0, half_, w.x);
}
float asHand(vec2 p, float a, float len, float wide, float soft) {
  vec2 d = vec2(sin(a), cos(a));
  float t = clamp(dot(p, d), -0.22, len);
  return 1.0 - smoothstep(wide, wide + soft, length(p - d * t));
}
`;

const paint = /* glsl */ `
int k = int(vInfo.x + 0.5);
if (k >= 20) {
  vec2 p = vM, w = max(fwidth(vM), vec2(0.0005));
  float aw = max(w.x, w.y);
  vec3 base = lin(vPaint.rgb);
  vec3 across = cross(dFdx(at), dFdy(at));
  float level = step(0.7, abs(normalize(across).y)); // floors and ceilings
  float flood = mix(asFlood(p.y), 0.45, level) * uNight;
  vec3 warm = vec3(1.0, 0.66, 0.34);
  vec4 n = texture2D(uNoise, p * 0.13), m = texture2D(uNoise, p * 0.9);
  gloss = 0.02;
  if (k == ${BRICK} || k == ${ARCH_LOW} || k == ${ARCH_HIGH}) {
    vec3 c = asBrick(base, p, w);
    if (k == ${ARCH_LOW}) {
      c = asFrame(c, p, w, ${shape(LOW)});
      c = mix(c, lin(vec3(0.85, 0.81, 0.73)), once(p.y, 5.55, 5.66, w.y));
    }
    if (k == ${ARCH_HIGH}) {
      c = asFrame(c, p, w, ${shape(HIGH)});
      c = mix(c, lin(vec3(0.85, 0.81, 0.73)), once(p.y, 10.75, 10.85, w.y));
    }
    diffuseColor.rgb = c;
    glow += c * warm * flood * 1.1;
  } else if (k == ${TRIM}) {
    float streak = texture2D(uNoise, vec2(p.x * 0.3, p.y * 0.04)).g;
    vec3 c = base * (0.82 + streak * 0.22 + (m.r - 0.5) * 0.1 + (n.b - 0.5) * 0.16);
    diffuseColor.rgb = c;
    glow += c * warm * flood * 0.95;
  } else if (k == ${TILES}) {
    float row = floor(p.y / 0.3), f = fract(p.y / 0.3);
    float x = p.x / 0.22 + 0.5 * mod(row, 2.0);
    float fine = 1.0 - smoothstep(0.2, 0.7, max(w.x / 0.22, w.y / 0.3));
    float tone = hash(vec3(floor(x), row, 4.0)) - 0.5;
    float lap = 1.0 - band(p.y / 0.3, 0.2, 1.0, w.y / 0.3);
    float seam = 1.0 - band(x, 0.09, 1.0, w.x / 0.22);
    float round_ = sin(fract(x) * 3.14159);
    vec3 c = base * (1.0 + (tone * 0.5 + (f - 0.5) * 0.25 + (round_ - 0.64) * 0.5) * fine);
    c *= 1.0 - (lap * 0.45 + seam * 0.3) * fine - 0.1 * (1.0 - fine);
    vec4 moss = texture2D(uNoise, p * vec2(0.045, 0.08));
    c = mix(c, lin(vec3(0.30, 0.24, 0.18)), smoothstep(0.52, 0.78, moss.g) * 0.55);
    c *= 0.86 + n.g * 0.28;
    diffuseColor.rgb = c;
    glow += c * warm * uNight * 0.16;
  } else if (k == ${COPPER}) {
    float seam = 1.0 - band(p.x / 0.55, 0.05, 1.0, w.x / 0.55);
    float lapRow = floor(p.y / 0.6 + 0.5 * mod(floor(p.x / 0.55), 2.0));
    float lap = 1.0 - band(p.y / 0.6 + 0.5 * mod(floor(p.x / 0.55), 2.0), 0.05, 1.0, w.y / 0.6);
    float tone = hash(vec3(floor(p.x / 0.55), lapRow, 2.0)) - 0.5;
    float streak = texture2D(uNoise, vec2(p.x * 0.35, p.y * 0.05)).g;
    vec3 c = base * (0.82 + streak * 0.34 + tone * 0.2 * (1.0 - smoothstep(0.2, 0.6, aw)));
    c *= 1.0 - seam * 0.35 - lap * 0.22;
    diffuseColor.rgb = c;
    gloss = 0.3 * (1.0 - seam);
    glow += c * vec3(1.0, 0.72, 0.4) * uNight * (0.45 + 0.9 * exp(-p.y / 2.0));
  } else if (k == ${CLOCK}) {
    float r = length(p), a = atan(p.x, p.y);
    float soft = aw + 0.004;
    float dark = once(r, 1.36, 1.43, aw) + once(r, 0.93, 0.955, aw);
    float hour = 1.0 - smoothstep(0.045, 0.045 + soft, abs(fract(a / 0.5236 + 0.5) - 0.5) * 0.5236 * r);
    float minute = 1.0 - smoothstep(0.009, 0.009 + soft, abs(fract(a / 0.10472 + 0.5) - 0.5) * 0.10472 * r);
    dark += hour * once(r, 1.02, 1.3, aw) + minute * once(r, 1.26, 1.32, aw) * (1.0 - smoothstep(0.01, 0.04, aw));
    dark += asHand(p, 5.323, 0.74, 0.07, soft) + asHand(p, 1.047, 1.18, 0.045, soft) + (1.0 - smoothstep(0.1, 0.1 + soft, r));
    dark = clamp(dark, 0.0, 1.0);
    vec3 c = mix(base * (0.93 + n.g * 0.12), lin(vec3(0.09, 0.08, 0.08)), dark);
    diffuseColor.rgb = c;
    gloss = 0.15;
    glow += c * vec3(1.0, 0.93, 0.76) * uNight * 1.25;
  } else if (k == ${ROOM}) {
    // Plaster with tall shuttered doors and fanlights, one in every bay.
    float x = mod(p.x, 3.6) - 1.8, bay = floor(p.x / 3.6);
    float y = p.y > 6.0 ? p.y - 6.3 : p.y - 0.5;
    vec3 c = base * (0.86 + n.g * 0.24);
    float door = once(x, -0.72, 0.72, w.x) * once(y, -1.0, 2.7, w.y);
    float fan = once(length(vec2(x, y - 2.85)), -1.0, 0.72, aw) * step(2.85, y);
    float framing = once(abs(x), 0.72, 0.86, w.x) * once(y, -1.0, 2.85, w.y) + once(length(vec2(x, y - 2.85)), 0.72, 0.86, aw) * step(2.85, y);
    float slat = 0.75 + 0.25 * band(y / 0.11, 0.0, 0.6, w.y / 0.11);
    float leaf = once(abs(x), 0.06, 0.62, w.x) * once(y, 0.15, 2.5, w.y);
    c = mix(c, lin(vec3(0.20, 0.27, 0.22)) * mix(1.0, slat, leaf), door);
    float bars = 1.0 - band(atan(y - 2.85, x) / 0.5236, 0.1, 1.0, 0.08) * once(abs(x), 0.03, 9.0, w.x);
    vec3 pane = mix(lin(vec3(0.12, 0.16, 0.19)), lin(vec3(0.7, 0.66, 0.58)), bars);
    c = mix(c, pane, fan);
    c = mix(c, lin(vec3(0.80, 0.76, 0.68)), min(framing, 1.0));
    c = mix(c, c * 0.7, once(y, -1.0, 0.25, w.y));
    diffuseColor.rgb = c;
    float on = step(0.3, hash(vec3(bay, step(6.0, p.y), 11.0)));
    glow += c * warm * uNight * (0.55 + 0.6 * smoothstep(1.0, 4.6, y));
    glow += vec3(1.0, 0.7, 0.36) * fan * (1.0 - bars) * on * uNight * 0.9;
  } else if (k == ${ARCADE}) {
    float x = mod(p.x, 3.6) - 1.8;
    vec2 at_ = vec2(x, p.y);
    vec2 twin = vec2(abs(x) - ${num(PAIR)}, p.y);
    vec3 c = asBrick(base, p, w);
    c = asFrame(c, at_, w, ${shape(LOW)});
    c = mix(c, asFrame(c, twin, w, ${shape(HIGH)}), step(6.3, p.y));
    float open = asInside(at_, w, ${shape(LOW)}) * once(p.y, 0.5, 5.9, w.y);
    float high = asInside(twin, w, ${shape(HIGH)});
    high = max(high, once(abs(x), 0.12, ${num(PAIR)}, w.x) * once(p.y, -9.0, ${num(HIGH.imp)}, w.y));
    open = max(open, high * once(p.y, 6.3, 11.0, w.y));
    vec3 inside = lin(vec3(0.21, 0.16, 0.13)) * (0.7 + n.g * 0.5);
    float rail = once(p.y, 6.3, 7.28, w.y) * max(band(p.x / 0.34, 0.0, 0.42, w.x / 0.34), once(p.y, 7.12, 7.28, w.y));
    inside = mix(inside, lin(vec3(0.66, 0.63, 0.57)), rail);
    c = mix(c, inside, open);
    c = mix(c, lin(vec3(0.85, 0.81, 0.73)), once(p.y, 5.9, 6.3, w.y));
    diffuseColor.rgb = c;
    glow += c * warm * flood * 1.1 + open * vec3(1.0, 0.66, 0.34) * uNight * 0.22;
  } else if (k == ${FLAGCLOTH}) {
    float red = step(0.5, fract(floor((9.0 - p.y) / 9.0 * 14.0) * 0.5 + 0.75));
    vec3 c = mix(lin(vec3(0.88, 0.87, 0.84)), lin(vec3(0.74, 0.08, 0.10)), red);
    float canton = once(p.x, -1.0, 9.0, w.x) * once(p.y, 3.857, 10.0, w.y);
    c = mix(c, lin(vec3(0.05, 0.09, 0.36)), canton);
    vec2 q = p - vec2(3.55, 6.43);
    float moon = once(length(q), -1.0, 1.95, aw) * once(length(q - vec2(0.62, 0.0)), 1.68, 9.0, aw);
    vec2 s = p - vec2(5.55, 6.43);
    float spoke = abs(fract(atan(s.x, s.y) * 14.0 / 6.28318) - 0.5) * 2.0;
    float star = once(length(s), -1.0, mix(0.72, 1.55, spoke), aw);
    c = mix(c, lin(vec3(0.95, 0.76, 0.10)), max(moon, star) * canton);
    diffuseColor.rgb = c * (0.92 + n.g * 0.14);
    glow += c * uNight * 0.55;
  } else if (k == ${LAMP}) {
    diffuseColor.rgb = base * 0.8;
    glow += vec3(1.0, 0.72, 0.38) * uNight * 2.2;
  }
}
`;

export default {
  id: 'abdulsamad',
  surfaces: ['tile', 'concrete', 'steel', 'louver', 'glass', 'stone', 'gold'],
  near,
  far,
  solids,
  paint,
  paintTop,
};
