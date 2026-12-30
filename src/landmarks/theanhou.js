// Thean Hou Temple (1987) on Robson Hill. Three storeys of galleries make a platform, on top of it
// the courtyard with its lanterns, the prayer hall with a double roof and two hexagonal towers.
// Wide stairs behind a red arch gate come up from the south.

import { KIND, cross } from '../world/build.js';

// Places in the temple: u metres to the east of its middle line, s metres to the front (south).
// The building is turned 3.7 degrees from north-south.
const MID = [0.7, -0.05], EAST = [0.9979, -0.0645], SOUTH = [0.0645, 0.9979];
const place = (u, s) => [MID[0] + u * EAST[0] + s * SOUTH[0], MID[1] + u * EAST[1] + s * SOUTH[1]];
const spot = (u, y, s) => { const [x, z] = place(u, s); return [x, y, z]; };
const turn = ([u, y, s]) => [u * EAST[0] + s * SOUTH[0], y, u * EAST[1] + s * SOUTH[1]];

const T = 10; // the courtyard terrace
const LEVELS = [-2.6, 1.6, 5.8]; // floors of the three galleries below it
const HALL = T + 0.96; // the floor of the prayer hall

// The plan of the platform, from the real outline, counter-clockwise seen on a map.
const PLAN = [
  [-22, 18.5], [-11.7, 18.5], [11.7, 18.5], [22, 18.5], [26.8, 15], [26.8, 6], [24, 3], [24, -11.5], [16, -11.5], [16, -16], [10.8, -31.3],
  [5.5, -31.3], [5.5, -39.6], [-5.5, -39.6], [-5.5, -31.3], [-10.8, -31.3], [-16, -16], [-16, -11.5], [-24, -11.5], [-24, 3], [-26.8, 6], [-26.8, 15],
];
const FRONT = 1; // the edge of PLAN hidden behind the stairs

// Front stairs: two flights with a landing, between two solid wings.
const STAIR = { half: 8, top: 21.8, landing: [26.9, 28.5], middle: 7.44 };
const WING = { inner: 8, outer: 11.7, end: 33.3 };

const GATE_S = 37.4;
const TOWERS = [[-18.6, 7.5], [18.6, 7.5]];
const BAYS = [-13.4, -9.9, -6.4, -2.8, 2.8, 6.4, 9.9, 13.4]; // columns of the prayer hall
const HALL_FRONT = -5, HALL_BACK = -23;

// Own surfaces (see paint below).
const ROOF = 20, SOFFIT = 21, BEAM = 22, RAIL = 23, DRAGON = 24, LANTERN = 25, CHAIN = 26, WALL = 27,
  EDGE = 28, PAVE = 29, DOOR = 30, PLAQUE = 31;

const C = {
  roof: 0xc47c2b, ridge: 0xb4662a, green: 0x35705a, blue: 0x2d5578, red: 0x9c3024, deep: 0x742419,
  stone: 0xcec8b9, base: 0xa8a294, cream: 0xd9ceb4, gold: 0xc59a3e, paving: 0x9a9284, bronze: 0x5c4a34,
  lantern: 0xbf2c1f, bulb: 0xe8d9a8, dark: 0x2e1d18, lion: 0xbdb8aa,
};

const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const ringOf = (u, s, r, n = 6, from = 0) => Array.from({ length: n }, (_, i) => {
  const a = from - (i / n) * Math.PI * 2;
  return [u + Math.cos(a) * r, s + Math.sin(a) * r];
});
const box2 = (u0, u1, s0, s1) => [[u0, s1], [u1, s1], [u1, s0], [u0, s0]]; // counter-clockwise on the map

// Direction, length and outward side of an edge of an outline.
function side(p, q) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const d = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
  return { p, q, len, d, out: [-d[1], d[0]], at: (a, off = 0) => [p[0] + d[0] * a - d[1] * off, p[1] + d[1] * a + d[0] * off] };
}
const sidesOf = (poly) => poly.map((p, i) => side(p, poly[(i + 1) % poly.length]));

// The outline moved d metres outwards (inwards when d is negative).
function grow(poly, d) {
  const edges = sidesOf(poly);
  return poly.map((p, i) => {
    const a = edges[(i + edges.length - 1) % edges.length], b = edges[i];
    const dot = a.out[0] * b.out[0] + a.out[1] * b.out[1];
    const k = d / Math.max(0.2, 1 + dot);
    return [p[0] + (a.out[0] + b.out[0]) * k, p[1] + (a.out[1] + b.out[1]) * k];
  });
}

// A flat upright strip along an edge, seen from outside, the pattern counted from its start and foot.
function strip(b, e, a0, a1, y0, y1, off = 0, shift = 0) {
  const p = e.at(a0, off), q = e.at(a1, off);
  b.face([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], null, [[a0 + shift, 0], [a1 + shift, 0], [a1 + shift, y1 - y0], [a0 + shift, y1 - y0]]);
}

// A level piece between two offsets of an edge, looking up or down.
function level(b, e, a0, a1, y, off0, off1, up = true) {
  const pts = [e.at(a0, off1), e.at(a1, off1), e.at(a1, off0), e.at(a0, off0)].map(([u, s]) => [u, y, s]);
  b.face(up ? pts : pts.reverse());
}

// A box lying along an edge.
function block(b, e, a0, a1, y0, y1, off0, off1, faces = 'fudlr') {
  const P = (a, y, o) => { const [u, s] = e.at(a, o); return [u, y, s]; };
  if (faces.includes('f')) b.face([P(a0, y0, off1), P(a1, y0, off1), P(a1, y1, off1), P(a0, y1, off1)]);
  if (faces.includes('b')) b.face([P(a1, y0, off0), P(a0, y0, off0), P(a0, y1, off0), P(a1, y1, off0)]);
  if (faces.includes('u')) b.face([P(a0, y1, off1), P(a1, y1, off1), P(a1, y1, off0), P(a0, y1, off0)]);
  if (faces.includes('d')) b.face([P(a0, y0, off0), P(a1, y0, off0), P(a1, y0, off1), P(a0, y0, off1)]);
  if (faces.includes('l')) b.face([P(a0, y0, off0), P(a0, y0, off1), P(a0, y1, off1), P(a0, y1, off0)]);
  if (faces.includes('r')) b.face([P(a1, y0, off1), P(a1, y0, off0), P(a1, y1, off0), P(a1, y1, off1)]);
}

// ---------- roofs ----------

// The height of a roof between eave (v = 0) and top (v = 1): flat at the eave, steep at the top.
const sag = (v) => v * (0.5 + 0.5 * v);

// The points of one slope: across from corner to corner, and up from the eave to the top.
function slope(o, i) {
  const n = o.eave.length, j = (i + 1) % n;
  const E0 = o.eave[i], E1 = o.eave[j], T0 = o.top[i], T1 = o.top[j];
  const mid = o.eave.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n], [0, 0]);
  const across = o.seg, up = o.rows;
  const grid = [];
  for (let a = 0; a <= across; a++) {
    const w = (a / across) * 2 - 1;
    const t = Math.sign(w) * (1 - (1 - Math.abs(w)) ** 1.35); // closer together near the corners
    const k = (t + 1) / 2, c = Math.abs(t) ** 4;
    const corner = unit([(t < 0 ? E0 : E1)[0] - mid[0], (t < 0 ? E0 : E1)[1] - mid[1]]);
    const e = lerp(E0, E1, k), top = lerp(T0, T1, k);
    const column = [];
    for (let r = 0; r <= up; r++) {
      const v = r / up, pull = c * (1 - v) ** 2;
      const p = lerp(e, top, v);
      column.push([p[0] + corner[0] * o.flare * pull, o.y0 + (o.y1 - o.y0) * sag(v) + o.lift * pull, p[1] + corner[1] * o.flare * pull]);
    }
    grid.push(column);
  }
  return grid;
}

// Tiles on one slope, ribs running down it.
function tiles(b, grid, e) {
  const across = grid.length - 1, up = grid[0].length - 1;
  const normal = (a, r) => {
    const l = grid[Math.max(0, a - 1)][r], h = grid[Math.min(across, a + 1)][r];
    const d = grid[a][Math.max(0, r - 1)], u = grid[a][Math.min(up, r + 1)];
    return turn(unit(cross([h[0] - l[0], h[1] - l[1], h[2] - l[2]], [u[0] - d[0], u[1] - d[1], u[2] - d[2]])));
  };
  const along = (p) => (p[0] - e.p[0]) * e.d[0] + (p[2] - e.p[1]) * e.d[1];
  const run = grid.map((col) => {
    let total = 0;
    return col.map((p, r) => (r ? (total += Math.hypot(p[0] - col[r - 1][0], p[1] - col[r - 1][1], p[2] - col[r - 1][2])) : 0));
  });
  for (let a = 0; a < across; a++) {
    for (let r = 0; r < up; r++) {
      const at = [[a, r], [a + 1, r], [a + 1, r + 1], [a, r + 1]];
      b.face(at.map(([i, k]) => grid[i][k]), at.map(([i, k]) => normal(i, k)), at.map(([i, k]) => [along(grid[i][k]), run[i][k]]));
    }
  }
}

// The thick edge of the eave: tile ends, a green board, rafters underneath and a chain of bulbs.
function eaves(b, o, grid, e, i) {
  const n = o.eave.length, across = grid.length - 1;
  const edge = grid.map((col) => col[0]);
  let at = 0;
  for (let a = 0; a < across; a++) {
    const p = edge[a], q = edge[a + 1];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const band = (lo, hi, off, uv0, uv1) => {
      const P = (v, y) => [v[0] + e.out[0] * off, v[1] + y, v[2] + e.out[1] * off];
      b.face([P(p, lo), P(q, lo), P(q, hi), P(p, hi)], null, [[at, uv0], [at + len, uv0], [at + len, uv1], [at, uv1]]);
    };
    b.use(C.roof, EDGE, { night: o.night });
    band(-o.thick, 0.02, 0, 0, o.thick);
    if (o.chain) {
      b.use(C.bulb, CHAIN);
      band(-o.thick - 0.13, -o.thick + 0.01, 0.03, 0, 0.14);
    }
    if (o.under) {
      const w0 = lerp(o.under[i], o.under[(i + 1) % n], a / across), w1 = lerp(o.under[i], o.under[(i + 1) % n], (a + 1) / across);
      b.use(C.green, SOFFIT, { night: 0.34 });
      b.face([[w0[0], o.underY, w0[1]], [w1[0], o.underY, w1[1]], [q[0], q[1] - o.thick, q[2]], [p[0], p[1] - o.thick, p[2]]], null,
        [[at, 1], [at + len, 1], [at + len, 0], [at, 0]]);
    }
    at += len;
  }
}

// A rounded ridge along a list of points.
function ridge(b, pts, r, color = C.ridge, sides = 6) {
  b.use(color, KIND.gold, { night: 0.24 });
  for (let i = 1; i < pts.length; i++) b.tube(pts[i - 1], pts[i], r, r, sides, false);
}

// The curled tip that rises off a corner of a roof.
function horn(b, from, before, size) {
  const d = unit([from[0] - before[0], 0, from[2] - before[2]]);
  const P = (f, up) => [from[0] + d[0] * f * size, from[1] + 0.1 + up * size, from[2] + d[2] * f * size];
  b.use(C.green, KIND.gold, { night: 0.3 });
  b.tube(P(0, 0), P(0.5, 0.17), 0.15, 0.11, 4, false);
  b.tube(P(0.5, 0.17), P(0.78, 0.44), 0.11, 0.07, 4, false);
  b.tube(P(0.78, 0.44), P(0.8, 0.8), 0.07, 0.01, 4, false);
  b.use(C.gold, KIND.gold, { night: 0.4 });
  b.tube(P(0.36, 0.13), P(0.28, 0.46), 0.07, 0.01, 3, false);
}

// A curved hip roof over any outline, from the eave up to a smaller outline.
function roof(b, spec) {
  const o = { seg: 10, rows: 5, lift: 0.9, flare: 0.5, thick: 0.2, chain: true, hips: true, night: 0.2, hipSides: 5, under: null, underY: spec.y0 - 0.1, skip: [], hipR: 0.17, horn: 1, ...spec };
  const edges = sidesOf(o.eave);
  for (let i = 0; i < o.eave.length; i++) {
    if (o.skip.includes(i)) continue;
    const grid = slope(o, i);
    b.use(C.roof, ROOF, { night: o.night });
    tiles(b, grid, edges[i]);
    eaves(b, o, grid, edges[i], i);
    if (o.hips) {
      const line = grid[0].map((p) => [p[0], p[1] + o.hipR * 0.6, p[2]]);
      ridge(b, o.rows > 3 ? line.filter((_, r) => r === 0 || r === 1 || r === 3 || r === o.rows) : line, o.hipR, C.ridge, o.hipSides);
      if (o.horn) horn(b, line[0], line[1], o.horn);
    }
  }
}

// A dragon lying on a ridge, head up, looking towards dir (+1 or -1 along u).
function dragon(b, u, y, s, dir, size) {
  const P = (f, up, off = 0) => [u + dir * f * size, y + up * size, s + off * size];
  const spine = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    spine.push(P(-2.4 + t * 2.4, 0.22 + Math.sin(t * Math.PI * 2.6) * 0.24 + t * t * 0.35, Math.sin(t * Math.PI * 3) * 0.08));
  }
  b.use(C.green, KIND.gold, { night: 0.45 });
  for (let i = 1; i < spine.length; i++) {
    const r = (k) => (0.04 + 0.14 * Math.sin((k / 10) * Math.PI * 0.8 + 0.25)) * size;
    b.tube(spine[i - 1], spine[i], r(i - 1), r(i), 6, false);
  }
  // fins along the back, legs, tail
  b.use(C.gold, KIND.gold, { night: 0.5 });
  for (let i = 1; i < 10; i++) {
    const [p, q] = [spine[i], spine[i + 1]];
    const top = [(p[0] + q[0]) / 2 - dir * 0.08 * size, (p[1] + q[1]) / 2 + 0.34 * size, (p[2] + q[2]) / 2];
    b.face([p, q, top]).face([q, p, top]);
  }
  for (const i of [3, 8]) for (const off of [-0.2, 0.2]) b.beam(spine[i], [spine[i][0] + dir * 0.16 * size, y, spine[i][2] + off * size], 0.08 * size);
  b.tube(spine[0], P(-2.8, 0.75), 0.07 * size, 0.01, 5, false);
  // head
  const h = spine[10];
  const H = (f, up) => [h[0] + dir * f * size, h[1] + up * size, h[2]];
  b.use(C.green, KIND.gold, { night: 0.45 });
  b.tube(H(0, 0), H(0.18, 0.28), 0.16 * size, 0.17 * size, 6, false);
  b.tube(H(0.14, 0.3), H(0.62, 0.3), 0.19 * size, 0.09 * size, 6);
  b.use(C.red, KIND.paint, { night: 0.4 });
  b.tube(H(0.18, 0.17), H(0.54, 0.02), 0.1 * size, 0.04 * size, 5);
  b.use(C.gold, KIND.gold, { night: 0.5 });
  for (const off of [-0.14, 0.14]) {
    b.tube([h[0] + dir * 0.2 * size, h[1] + 0.42 * size, h[2] + off * size], [h[0] - dir * 0.22 * size, h[1] + 0.82 * size, h[2] + off * 2 * size], 0.05 * size, 0.008, 4, false);
    b.tube([h[0] + dir * 0.55 * size, h[1] + 0.34 * size, h[2] + off * 0.6 * size], [h[0] + dir * 0.82 * size, h[1] + 0.62 * size, h[2] + off * 2.6 * size], 0.02 * size, 0.008, 3, false);
  }
}

// A round thing of stacked rings, such as a pearl, a finial or a pot. rings: [y, radius].
function turned(b, u, s, rings, n = 10) {
  for (let i = 1; i < rings.length; i++) {
    const [y0, r0] = rings[i - 1], [y1, r1] = rings[i];
    b.tube([u, y0, s], [u, Math.max(y1, y0 + 0.004), s], r0, r1, n, false);
  }
}

// The long ridge at the top of a roof: a deep band with raised ends and two dragons around a pearl.
function topRidge(b, u, s, y, half, size = 1, dragons = true) {
  const rise = (t) => y + Math.abs(t) ** 4 * 1.1 * size;
  const n = dragons ? 14 : 8, pts = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1;
    pts.push([u + t * half, rise(t)]);
  }
  for (let i = 1; i <= n; i++) {
    const [u0, y0] = pts[i - 1], [u1, y1] = pts[i];
    b.use(C.green, BEAM, { night: 0.4 });
    for (const f of [1, -1]) {
      const at = s + f * 0.2;
      const quad = [[u0, y0 - 0.15, at], [u1, y1 - 0.15, at], [u1, y1 + 0.45 * size, at], [u0, y0 + 0.45 * size, at]];
      const uv = [[u0 + 40, 0], [u1 + 40, 0], [u1 + 40, 0.6 * size], [u0 + 40, 0.6 * size]];
      b.face(f > 0 ? quad : quad.reverse(), null, f > 0 ? uv : uv.reverse());
    }
  }
  ridge(b, pts.map(([x, h]) => [x, h + 0.5 * size, s]), 0.24 * size);
  ridge(b, pts.map(([x, h]) => [x, h - 0.12, s]), 0.27 * size, C.roof);
  for (const f of [-1, 1]) {
    horn(b, [u + f * half, rise(1) + 0.4 * size, s], [u + f * (half - 1), rise(1), s], 1.3 * size);
    if (dragons) dragon(b, u + f * 1.1 * size, rise(0) + 0.66 * size, s, -f, size);
  }
  if (!dragons) return;
  b.use(C.gold, KIND.gold, { night: 0.5 });
  turned(b, u, s, [[y + 0.6 * size, 0.45 * size], [y + 0.95 * size, 0.18 * size], [y + 1.2 * size, 0.2 * size]], 8);
  b.use(C.red, KIND.gold, { night: 0.7 });
  turned(b, u, s, [[y + 1.2 * size, 0.18 * size], [y + 1.36 * size, 0.4 * size], [y + 1.66 * size, 0.44 * size], [y + 1.96 * size, 0.3 * size], [y + 2.1 * size, 0.03]], 10);
}

// The upper part of the main roof: two curved slopes and a gable at each end.
function gable(b, u, s, y0, y1, half, deep, { size = 1, dragons = true, rows = 5, board = true } = {}) {
  const at = (f, v) => [y0 + (y1 - y0) * sag(v), s + f * deep * (1 - v)];
  for (const f of [1, -1]) {
    const col = (x) => Array.from({ length: rows + 1 }, (_, r) => { const [y, z] = at(f, r / rows); return [x, y, z]; });
    const grid = [-half, -half / 3, half / 3, half].map((x) => col(u + f * x));
    b.use(C.roof, ROOF, { night: 0.2 });
    tiles(b, grid, side([u - f * half, s + f * deep], [u + f * half, s + f * deep]));
  }
  for (const end of [-1, 1]) {
    const x = u + end * (half - 0.25);
    const pts = [];
    for (let r = 0; r <= rows; r++) { const [y, z] = at(1, r / rows); pts.push([x, y - 0.18, z]); }
    for (let r = rows - 1; r >= 0; r--) { const [y, z] = at(-1, r / rows); pts.push([x, y - 0.18, z]); }
    b.use(C.red, PLAQUE, { night: 0.45 });
    b.face(end > 0 ? pts : [...pts].reverse(), null, (end > 0 ? pts : [...pts].reverse()).map((p) => [p[2] - s, p[1] - y0]));
    for (const f of [1, -1]) {
      const verge = [];
      for (let r = 0; r <= rows; r++) { const [y, z] = at(f, r / rows); verge.push([u + end * half, y + 0.08, z]); }
      ridge(b, verge, 0.2);
      if (board) {
        b.use(C.green, BEAM, { night: 0.35 });
        for (let r = 1; r <= rows; r++) {
          const [p, q] = [verge[r - 1], verge[r]];
          const quad = [[p[0], p[1] - 0.55, p[2]], [q[0], q[1] - 0.55, q[2]], [q[0], q[1] - 0.05, q[2]], [p[0], p[1] - 0.05, p[2]]];
          if (end * f < 0) quad.reverse();
          b.face(quad, null, quad.map((v) => [v[2] + 40, v[1] - y0]));
        }
      }
      horn(b, verge[0], verge[1], 0.9 * size);
    }
    // a gold boss in the gable
    b.use(C.gold, KIND.gold, { night: 0.55 });
    b.tube([x, y0 + (y1 - y0) * 0.42, s], [x + end * 0.14, y0 + (y1 - y0) * 0.42, s], 0.65 * size, 0.55 * size, 12);
  }
  topRidge(b, u, s, y1, half + 0.1, size, dragons);
}

// ---------- small parts ----------

// A round paper lantern. The paint draws the gold bands at its ends.
function lantern(b, u, y, s, r, sides = 8) {
  const profile = [[-0.8, 0.45], [-0.44, 0.93], [0.44, 0.93], [0.8, 0.45]];
  b.use(C.lantern, LANTERN);
  const zero = turn([0, 0, 0]);
  const at = (k, i) => {
    const a = (i / sides) * Math.PI * 2, [h, w] = profile[k];
    return [u + Math.cos(a) * w * r, y + h * r, s - Math.sin(a) * w * r];
  };
  const normal = (k, i) => {
    const a = (i / sides) * Math.PI * 2, h = profile[k][0];
    return turn(unit([Math.cos(a), h * 1.2, -Math.sin(a)])).map((v, j) => v - zero[j]);
  };
  for (let k = 1; k < profile.length; k++) {
    for (let i = 0; i < sides; i++) {
      const list = [[k - 1, i], [k - 1, i + 1], [k, i + 1], [k, i]];
      b.face(list.map((p) => at(...p)), list.map((p) => normal(...p)), list.map(([row, col]) => [col / sides, profile[row][0]]));
    }
  }
  b.use(C.gold, KIND.gold, { night: 0.5 });
  const w = r * 0.16, low = y - r * 1.65, high = y - r * 0.8;
  b.face([[u - w, low, s], [u + w, low, s], [u + w * 0.3, high, s], [u - w * 0.3, high, s]]);
  b.face([[u + w, low, s], [u - w, low, s], [u - w * 0.3, high, s], [u + w * 0.3, high, s]]);
}

// White stone railing along an edge: posts with knobs, carved panels and a rail.
function balustrade(b, e, y, a0 = 0, a1 = e.len, off = -0.16, step = 2) {
  const n = Math.max(1, Math.round((a1 - a0) / step)), w = (a1 - a0) / n;
  for (let i = 0; i <= n; i++) {
    const a = a0 + i * w;
    b.use(C.stone, KIND.plain, { night: 0.36 });
    block(b, e, a - 0.11, a + 0.11, y, y + 1.14, off - 0.11, off + 0.11, 'fblr');
    const [u, s] = e.at(a, off);
    turned(b, u, s, [[y + 1.14, 0.17], [y + 1.42, 0.02]], 4);
    if (i === n) break;
    b.use(C.stone, RAIL, { night: 0.36 });
    strip(b, e, a + 0.11, a + w - 0.11, y, y + 0.86, off + 0.05);
    const back = side(e.q, e.p);
    strip(b, back, e.len - a - w + 0.11, e.len - a - 0.11, y, y + 0.86, -off + 0.05);
    b.use(C.stone, KIND.plain, { night: 0.36 });
    block(b, e, a + 0.11, a + w - 0.11, y + 0.92, y + 1.05, off - 0.09, off + 0.09, 'fbu');
  }
}

// A red column with a stone foot.
function column(b, u, s, y0, y1, r, sides = 10, { carved = false, gilt = true, foot = true } = {}) {
  b.use(C.stone, KIND.plain, { night: 0.4 });
  if (foot) b.tube([u, y0, s], [u, y0 + 0.34, s], r * 1.6, r * 1.1, sides, false);
  b.use(carved ? C.stone : C.red, carved ? DRAGON : KIND.paint, { night: carved ? 0.42 : 0.4 });
  b.tube([u, y0 + (foot ? 0.34 : 0), s], [u, y1, s], r, r * 0.9, sides, false);
  if (!gilt) return;
  b.use(C.gold, KIND.gold, { night: 0.4 });
  b.tube([u, y1 - 0.3, s], [u, y1 - 0.08, s], r * 1.07, r * 1.07, sides, false);
}

// The stacked wooden brackets that carry an eave.
function brackets(b, e, y, step = 1.3, deep = 0.75, skipEnds = 0.5) {
  const n = Math.max(1, Math.round((e.len - skipEnds * 2) / step));
  for (let i = 0; i <= n; i++) {
    const a = skipEnds + ((e.len - skipEnds * 2) * i) / n;
    b.use(C.blue, KIND.paint, { night: 0.45 });
    block(b, e, a - 0.14, a + 0.14, y, y + 0.28, 0, deep * 0.55, 'fdlr');
    b.use(C.green, KIND.paint, { night: 0.45 });
    block(b, e, a - 0.32, a + 0.32, y + 0.28, y + 0.54, 0, deep, 'fdlr');
  }
}

// A painted beam around an outline.
function beams(b, poly, y0, y1, off = 0, color = C.green) {
  for (const e of sidesOf(poly)) {
    b.use(color, BEAM, { night: 0.4 });
    strip(b, e, -off, e.len + off, y0, y1, off);
    b.use(C.deep, KIND.paint, { night: 0.3 });
    level(b, e, -off, e.len + off, y0, off - 0.3, off, false);
  }
}

// ---------- platform ----------

const PLATFORM = sidesOf(PLAN);
const INNER = sidesOf(grow(PLAN, -1.7));

// The lowest ground along an edge and the highest.
function land(e, gnd) {
  const list = [0, 0.25, 0.5, 0.75, 1].map((t) => gnd(...e.at(e.len * t)));
  return [Math.min(...list), Math.max(...list)];
}

function platform(b, gnd) {
  PLATFORM.forEach((e, i) => {
    if (i === FRONT) return;
    const [low, high] = land(e, gnd);
    const inner = INNER[i];
    // stone foot under the lowest gallery
    if (low < LEVELS[0] + 0.3) {
      b.use(C.base, KIND.stone, { night: 0.22 });
      strip(b, e, -0.2, e.len + 0.2, low - 2, LEVELS[0] - 0.2, 0.2);
      level(b, e, -0.2, e.len + 0.2, LEVELS[0] - 0.2, -0.1, 0.2);
    }
    LEVELS.forEach((y, k) => {
      const top = y + 4.2;
      if (top < low + 0.6) return;
      // back wall with doors and windows
      b.use(C.cream, WALL, { night: 0.3 });
      strip(b, inner, 0, inner.len, y, top - 0.45, 0, i * 3.6);
      // floor of the gallery and its white edge
      b.use(C.paving, PAVE, { night: 0.2 });
      level(b, e, 0, e.len, y, -1.75, 0.02);
      b.use(C.stone, KIND.plain, { night: 0.36 });
      strip(b, e, -0.06, e.len + 0.06, y - 0.2, y + 0.02, 0.06);
      // ceiling and painted beam
      b.use(C.deep, KIND.paint, { night: 0.4 });
      level(b, e, 0, e.len, top - 0.75, -1.75, -0.2, false);
      b.use(k % 2 ? C.blue : C.green, BEAM, { night: 0.4 });
      strip(b, e, 0, e.len, top - 0.75, top - 0.2, -0.12);
      // red columns
      const n = Math.max(1, Math.round(e.len / 3.7));
      for (let j = 0; j < n; j++) {
        const a = (e.len * j) / n + 0.02;
        const [u, s] = e.at(a, -0.3);
        if (gnd(u, s) > top - 1.2) continue;
        column(b, u, s, y, top - 0.6, 0.2, 6, { gilt: false, foot: gnd(u, s) > y - 1.5 });
        if (j && gnd(u, s) < y + 0.5) {
          b.use(C.green, KIND.paint, { night: 0.4 });
          block(b, e, a - 0.55, a + 0.55, top - 0.98, top - 0.75, -0.42, -0.2, 'fbdlr');
        }
      }
      if (k && high < y + 0.3) balustrade(b, e, y, 0.25, e.len - 0.25, -0.12, 2.2);
    });
    if (high < T - 1) balustrade(b, e, T, 0.2, e.len - 0.2);
    else balustrade(b, e, T);
  });
  // tiled skirts between the tiers
  for (const [y, k] of [[LEVELS[1], 0], [LEVELS[2], 1], [T, 2]]) skirt(b, gnd, y, k);
}

// A small sloping roof round the platform, under each floor.
function skirt(b, gnd, y, k) {
  const inner = grow(PLAN, -0.05), outer = grow(PLAN, 1.15);
  const skip = PLATFORM.map((e, i) => (i === FRONT || land(e, gnd)[1] > y - 1.1 ? i : -1)).filter((i) => i >= 0);
  roof(b, { eave: outer, top: inner, y0: y - 0.85, y1: y - 0.14, lift: 0.3, flare: 0.1, seg: 3, rows: 2, thick: 0.14, hips: false, skip, chain: k > 0 });
  // little ridges at the corners
  outer.forEach((p, i) => {
    if (skip.includes(i) || skip.includes((i + outer.length - 1) % outer.length)) return;
    ridge(b, [[p[0], y - 0.55, p[1]], [inner[i][0], y - 0.06, inner[i][1]]], 0.1, C.ridge, 4);
  });
}

// ---------- terrace and stairs ----------

// The flat pieces of the terrace, as [u0, u1, s0, u2, u3, s1]: width at the back s0 and front s1.
const DECK = [
  [-26.8, 26.8, 15, -22, 22, 18.5], [-26.8, 26.8, 6, -26.8, 26.8, 15], [-24, 24, 3, -26.8, 26.8, 6], [-24, 24, -11.5, -24, 24, 3],
  [-16, 16, -16, -16, 16, -11.5], [-10.8, 10.8, -31.3, -16, 16, -16], [-5.5, 5.5, -39.6, -5.5, 5.5, -31.3], [-11.7, 11.7, 18.5, -11.7, 11.7, STAIR.top],
  [-WING.outer, -WING.inner, STAIR.top, -WING.outer, -WING.inner, WING.end], [WING.inner, WING.outer, STAIR.top, WING.inner, WING.outer, WING.end],
];
const deckPoints = ([u0, u1, s0, u2, u3, s1]) => [[u2, s1], [u3, s1], [u1, s0], [u0, s0]];

function terrace(b) {
  b.use(C.paving, PAVE, { night: 0.55 });
  for (const d of DECK) b.face(deckPoints(d).map(([u, s]) => [u, T, s]));
}

// The height of the stairs at s.
function stairAt(s) {
  if (s <= STAIR.landing[0]) return T - ((s - STAIR.top) / (STAIR.landing[0] - STAIR.top)) * (T - STAIR.middle);
  if (s <= STAIR.landing[1]) return STAIR.middle;
  return STAIR.middle - (s - STAIR.landing[1]) * 0.5;
}
// Where the lower flight reaches the ground.
function stairEnd(gnd) {
  let s = STAIR.landing[1];
  while (s < 42 && stairAt(s) > gnd(0, s) + 0.02) s += 0.32;
  return s;
}

// Steps going down towards the south from (s0, y0).
function flight(b, u0, u1, s0, y0, s1, y1) {
  const n = Math.max(1, Math.round((y0 - y1) / 0.16)), run = (s1 - s0) / n, rise = (y0 - y1) / n;
  for (let i = 0; i < n; i++) {
    const s = s0 + i * run, y = y0 - i * rise;
    b.use(C.base, KIND.stone, { night: 0.36 });
    b.face([[u0, y - rise, s + run], [u1, y - rise, s + run], [u1, y, s + run], [u0, y, s + run]]);
    b.use(C.stone, KIND.plain, { night: 0.5 });
    b.face([[u0, y, s + run], [u1, y, s + run], [u1, y, s], [u0, y, s]]);
  }
}

function stairs(b, gnd) {
  const end = stairEnd(gnd), foot = stairAt(end), H = STAIR.half;
  flight(b, -H, H, STAIR.top, T, STAIR.landing[0], STAIR.middle);
  b.use(C.paving, PAVE, { night: 0.25 });
  b.face([[-H, STAIR.middle, STAIR.landing[1]], [H, STAIR.middle, STAIR.landing[1]], [H, STAIR.middle, STAIR.landing[0]], [-H, STAIR.middle, STAIR.landing[0]]]);
  flight(b, -H, H, STAIR.landing[1], STAIR.middle, end, foot);
  // the carved ramp up the middle and the rails at both sides
  const pieces = [[STAIR.top, STAIR.landing[0]], [STAIR.landing[1], end]];
  for (const [s0, s1] of pieces) {
    const [y0, y1] = [stairAt(s0), stairAt(s1)];
    b.use(C.stone, DRAGON, { night: 0.4 });
    b.face([[-1.3, y1 + 0.2, s1], [1.3, y1 + 0.2, s1], [1.3, y0 + 0.2, s0], [-1.3, y0 + 0.2, s0]]);
    b.use(C.stone, KIND.plain, { night: 0.36 });
    for (const u of [-1.45, 1.45, -4.7, 4.7]) b.beam([u, y0 + 0.14, s0], [u, y1 + 0.14, s1], 0.24, 0.3);
    for (const u of [-4.7, 4.7]) {
      const n = Math.round((s1 - s0) / 1.3);
      for (let i = 0; i <= n; i++) {
        const s = s0 + ((s1 - s0) * i) / n, y = stairAt(s);
        b.box(u - 0.09, u + 0.09, y - 0.1, y + 1.05, s - 0.09, s + 0.09, 'xXzZY');
      }
      b.beam([u, y0 + 1.0, s0], [u, y1 + 1.0, s1], 0.14, 0.12);
    }
  }
  wings(b, gnd, end);
}

// The solid blocks at both sides of the stairs, with stone lions on their feet.
function wings(b, gnd, end) {
  for (const f of [-1, 1]) {
    const poly = box2(Math.min(f * WING.inner, f * WING.outer), Math.max(f * WING.inner, f * WING.outer), 18.5, WING.end);
    const edges = sidesOf(poly);
    edges.forEach((e, i) => {
      if (i === 2) return; // the back is inside the platform
      const [low] = land(e, gnd);
      const inner = (f < 0 && i === 1) || (f > 0 && i === 3);
      b.use(C.base, KIND.stone, { night: 0.3 });
      strip(b, e, 0, e.len, low - 2, inner ? T : Math.min(T, low + 1.3));
      if (!inner && low + 1.3 < T) {
        b.use(C.red, KIND.concrete, { night: 0.45 });
        strip(b, e, 0, e.len, low + 1.3, T - 0.75);
        b.use(C.green, BEAM, { night: 0.4 });
        strip(b, e, 0, e.len, T - 0.75, T - 0.2);
        b.use(C.stone, KIND.plain, { night: 0.36 });
        strip(b, e, -0.06, e.len + 0.06, T - 0.2, T + 0.02, 0.06);
        // round windows of carved stone
        const [u, s] = e.at(e.len / 2, 0.02);
        const y = (low + 1.3 + T - 0.75) / 2 + 0.2;
        if (T - low > 4) roundel(b, e, u, y, s, Math.min(1.25, (T - low - 2.4) / 2.4));
      }
      balustrade(b, e, T, 0.1, e.len - 0.1);
    });
    lion(b, f * 9.3, gnd(f * 9.3, end + 0.4), end + 0.4);
    // a lamp on each wing
    post(b, f * 9.85, T, 31.2);
  }
}

function roundel(b, e, u, y, s, r) {
  const ring = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return [u + e.d[0] * Math.cos(a) * r, y + Math.sin(a) * r, s + e.d[1] * Math.cos(a) * r];
  });
  b.use(C.green, RAIL, { night: 0.4 });
  b.face(ring, null, ring.map((p, i) => [Math.cos((i / 16) * Math.PI * 2) * r + 3, Math.sin((i / 16) * Math.PI * 2) * r + 0.45]));
  b.use(C.stone, KIND.plain, { night: 0.4 });
  for (let i = 0; i < 16; i++) b.beam(ring[i], ring[(i + 1) % 16], 0.16);
}

// A stone lion on a plinth, looking south.
function lion(b, u, y, s) {
  b.use(C.base, KIND.stone, { night: 0.4 });
  b.box(u - 0.8, u + 0.8, y - 1, y + 0.9, s - 0.9, s + 0.9, 'xXzZY');
  b.box(u - 0.9, u + 0.9, y + 0.9, y + 1.05, s - 1, s + 1, 'xXzZYy');
  b.use(C.lion, KIND.concrete, { night: 0.45 });
  turned(b, u, s - 0.25, [[y + 1.05, 0.55], [y + 1.5, 0.5], [y + 2, 0.34]], 8); // haunches and back
  b.tube([u, y + 1.4, s - 0.1], [u, y + 2.25, s + 0.35], 0.42, 0.36, 8);
  turned(b, u, s + 0.42, [[y + 2.05, 0.28], [y + 2.3, 0.5], [y + 2.65, 0.46], [y + 2.92, 0.2]], 10); // mane and head
  b.box(u - 0.2, u + 0.2, y + 2.25, y + 2.52, s + 0.7, s + 0.98, 'xXZYy');
  for (const f of [-1, 1]) {
    b.tube([u + f * 0.28, y + 2.0, s + 0.4], [u + f * 0.3, y + 1.05, s + 0.62], 0.16, 0.13, 6);
    b.tube([u + f * 0.3, y + 2.82, s + 0.38], [u + f * 0.4, y + 3.05, s + 0.36], 0.1, 0.01, 4, false);
  }
}

// A lamp post with a lantern on top.
function post(b, u, y, s) {
  b.use(C.stone, KIND.plain, { night: 0.4 });
  turned(b, u, s, [[y, 0.3], [y + 0.5, 0.2], [y + 2.2, 0.11]], 8);
  lantern(b, u, y + 2.65, s, 0.45);
}

// ---------- prayer hall ----------

const HALL_POLY = box2(-13.4, 13.4, HALL_BACK, HALL_FRONT);

function hall(b) {
  const top = HALL + 5.9;
  // the raised floor and the steps up to it
  b.use(C.base, KIND.stone, { night: 0.35 });
  const base = sidesOf(box2(-14.4, 14.4, -24, -3.9));
  for (const e of base) strip(b, e, 0, e.len, T, HALL - 0.14);
  b.use(C.stone, KIND.plain, { night: 0.36 });
  for (const e of sidesOf(box2(-14.5, 14.5, -24.1, -3.8))) strip(b, e, 0, e.len, HALL - 0.14, HALL);
  b.use(C.paving, PAVE, { night: 0.3 });
  b.face(box2(-14.5, 14.5, -24.1, -3.8).map(([u, s]) => [u, HALL, s]));
  flight(b, -9.9, 9.9, -3.8, HALL, -1.9, T);
  for (const f of [-1, 1]) {
    b.use(C.stone, KIND.plain, { night: 0.36 });
    b.beam([f * 10.05, HALL + 0.08, -3.9], [f * 10.05, T + 0.08, -1.8], 0.3, 0.3);
    b.beam([f * 2.8, HALL + 0.08, -3.9], [f * 2.8, T + 0.08, -1.8], 0.2, 0.24);
    balustrade(b, side([f < 0 ? -14.4 : 10.2, -3.9], [f < 0 ? -10.2 : 14.4, -3.9]), HALL, 0, 4.2, -0.1, 1.4);
  }
  hallWalls(b, top);
  // columns: carved white ones by the middle door, red ones elsewhere
  for (const u of BAYS) {
    column(b, u, HALL_FRONT, HALL, top, 0.36, 14, { carved: Math.abs(u) < 7 });
    column(b, u, HALL_BACK, HALL, top, 0.34, 6, { gilt: false });
  }
  for (const s of [-9.5, -14, -18.5]) for (const u of [-13.4, 13.4]) column(b, u, s, HALL, top, 0.34, 10);
  beams(b, HALL_POLY, top - 0.02, top + 1.05, 0.34);
  beams(b, HALL_POLY, top - 0.85, top - 0.45, 0.06, C.blue);
  for (const e of sidesOf(HALL_POLY)) brackets(b, { ...e, at: (a, o = 0) => e.at(a, o + 0.34) }, top + 1.05, 1.45, 1.0, 0.1);
  // name board over the middle door
  b.use(C.dark, PLAQUE, { night: 0.7 });
  board(b, 0, top + 0.55, HALL_FRONT + 0.75, 4.4, 1.5);
  hallRoofs(b, top);
  // lanterns under the front eave
  for (let i = 0; i < BAYS.length - 1; i++) {
    const u = (BAYS[i] + BAYS[i + 1]) / 2;
    lantern(b, u, top - 1.45, HALL_FRONT + 0.25, i === 3 ? 0.66 : 0.52);
    b.use(C.dark, KIND.plain);
    b.box(u - 0.02, u + 0.02, top - 1.0, top - 0.45, HALL_FRONT + 0.23, HALL_FRONT + 0.27, 'xXzZ');
  }
}

// An upright board that leans a little forward, with a gold frame.
function board(b, u, y, s, w, h) {
  b.face([[u - w / 2, y - h / 2, s], [u + w / 2, y - h / 2, s], [u + w / 2, y + h / 2, s + 0.25], [u - w / 2, y + h / 2, s + 0.25]], null,
    [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]);
  b.use(C.gold, KIND.gold, { night: 0.5 });
  for (const f of [-1, 1]) {
    b.beam([u - w / 2, y + (f * h) / 2, s + (f + 1) * 0.125], [u + w / 2, y + (f * h) / 2, s + (f + 1) * 0.125], 0.14);
    b.beam([(u + (f * w) / 2), y - h / 2, s], [u + (f * w) / 2, y + h / 2, s + 0.25], 0.14);
  }
}

// Set back behind the columns: doors in front, windows at the sides.
function hallWalls(b, top) {
  const walls = sidesOf(box2(-11.6, 11.6, HALL_BACK + 1.5, HALL_FRONT - 2.6));
  walls.forEach((e, i) => {
    b.use(C.red, DOOR, { night: 0.4 });
    strip(b, e, 0, e.len, HALL, top + 0.1, 0, i ? 1.75 : -11.6);
  });
  // ceiling of the porch
  b.use(C.deep, SOFFIT, { night: 0.45 });
  b.face([[-13.4, top, HALL_BACK], [13.4, top, HALL_BACK], [13.4, top, HALL_FRONT], [-13.4, top, HALL_FRONT]], null,
    [[-13.4, 0], [13.4, 0], [13.4, 1], [-13.4, 1]]);
}

function hallRoofs(b, top) {
  const y0 = top + 1.6;
  // lower roof all round
  const eave = box2(-16.6, 16.6, -25.6, -2.2), inner = box2(-10.4, 10.4, -20, -8);
  roof(b, { eave, top: inner, y0, y1: y0 + 3.4, lift: 1.5, flare: 0.7, seg: 12, rows: 5, under: grow(HALL_POLY, 0.34), underY: top + 1.05, hipR: 0.22, horn: 1.4 });
  // the storey between the two roofs, with lattice windows
  const y1 = y0 + 3.2;
  for (const [i, e] of sidesOf(inner).entries()) {
    b.use(C.red, DOOR, { night: 0.5 });
    strip(b, e, 0, e.len, y1 - 0.4, y1 + 1.9, 0, i % 2 ? 0.6 : 0.35);
  }
  beams(b, inner, y1 + 1.9, y1 + 2.6, 0.12);
  for (const e of sidesOf(inner)) brackets(b, { ...e, at: (a, o = 0) => e.at(a, o + 0.12) }, y1 + 2.45, 1.3, 1.0, 0.2);
  for (const u of [-10.4, -3.5, 3.5, 10.4]) column(b, u, -7.9, y1 - 0.3, y1 + 1.9, 0.2, 10);
  b.use(C.dark, PLAQUE, { night: 0.7 });
  board(b, 0, y1 + 1.6, -7.45, 3.0, 1.5);
  // upper roof: a hip skirt and a gabled top
  const y2 = y1 + 2.9, mid = box2(-9.2, 9.2, -18, -10);
  roof(b, { eave: box2(-13.6, 13.6, -22.8, -5.2), top: mid, y0: y2, y1: y2 + 2.3, lift: 1.55, flare: 0.75, seg: 12, rows: 4, under: grow(inner, 0.1), underY: y1 + 2.6, hipR: 0.22, horn: 1.4 });
  gable(b, 0, -14, y2 + 2.25, y2 + 5.9, 9.2, 4.05, { size: 1.55 });
}

// Lower side halls left and right of the prayer hall.
function sideHalls(b) {
  for (const f of [-1, 1]) {
    const u0 = Math.min(f * 14.6, f * 21.6), u1 = Math.max(f * 14.6, f * 21.6);
    const poly = box2(u0, u1, -10.6, -5);
    for (const e of sidesOf(poly)) {
      b.use(C.red, DOOR, { night: 0.4 });
      strip(b, e, 0.0, e.len, T, T + 4.2, -0.9, 0);
    }
    const front = box2(u0 + 0.2, u1 - 0.2, -10.4, -4.6);
    for (const u of [u0 + 0.2, (u0 + u1) / 2, u1 - 0.2]) column(b, u, -4.7, T, T + 3.6, 0.24, 10);
    beams(b, front, T + 3.6, T + 4.3, 0.1, C.blue);
    for (const e of sidesOf(front)) brackets(b, e, T + 4.3, 1.4, 0.7, 0.3);
    const eave = box2(u0 - 1.2, u1 + 1.2, -12, -3.2);
    const cu = (u0 + u1) / 2;
    roof(b, { eave, top: box2(cu - 2.4, cu + 2.4, -7.9, -7.3), y0: T + 4.85, y1: T + 7.4, lift: 0.9, flare: 0.4, seg: 8, rows: 4, under: grow(front, 0.1), underY: T + 4.55 });
    topRidge(b, cu, -7.6, T + 7.45, 2.5, 0.55, false);
    for (const u of [cu - 1.8, cu + 1.8]) lantern(b, u, T + 3.1, -3.9, 0.38);
  }
  // a small shrine hall at the back of the terrace
  const rear = box2(-3, 3, -36.8, -32.4);
  for (const e of sidesOf(rear)) {
    b.use(C.red, DOOR, { night: 0.4 });
    strip(b, e, 0, e.len, T, T + 3.3, 0, 1.75);
  }
  beams(b, rear, T + 3.3, T + 3.9, 0.08);
  roof(b, { eave: grow(rear, 1.3), top: box2(-1.2, 1.2, -34.9, -34.3), y0: T + 4, y1: T + 6.2, lift: 0.7, flare: 0.35, seg: 6, rows: 4, under: rear, underY: T + 3.9 });
  topRidge(b, 0, -34.6, T + 6.2, 1.4, 0.45, false);
}

// ---------- towers ----------

// A two-roofed hexagonal pavilion.
function tower(b, u, s) {
  const hex = (r) => ringOf(u, s, r, 6, Math.PI / 2 + Math.PI / 6);
  const floor = T + 0.8;
  b.use(C.base, KIND.stone, { night: 0.35 });
  for (const e of sidesOf(hex(5))) strip(b, e, 0, e.len, T, floor - 0.12);
  b.use(C.stone, KIND.plain, { night: 0.36 });
  for (const e of sidesOf(hex(5.1))) strip(b, e, 0, e.len, floor - 0.12, floor);
  b.use(C.paving, PAVE, { night: 0.3 });
  b.face(hex(5.1).map(([x, z]) => [x, floor, z]));
  const cols = hex(3.8);
  for (const [x, z] of cols) column(b, x, z, floor, floor + 4.1, 0.24, 9);
  sidesOf(cols).forEach((e, i) => {
    // railings between the columns, open towards the courtyard
    if (i !== (u < 0 ? 1 : 5)) balustrade(b, e, floor, 0.28, e.len - 0.28, 0, 1.6);
  });
  beams(b, cols, floor + 4.1, floor + 4.85, 0.16);
  beams(b, cols, floor + 3.5, floor + 3.78, 0.02, C.blue);
  for (const e of sidesOf(cols)) brackets(b, e, floor + 4.85, 1.25, 0.8, 0.45);
  b.use(C.deep, SOFFIT, { night: 0.45 });
  b.face(cols.map(([x, z]) => [x, floor + 4.1, z]).reverse(), null, cols.map((p, i) => [p[0], i % 2]).reverse());
  const y0 = floor + 5.45;
  roof(b, { eave: hex(5.9), top: hex(2.6), y0, y1: y0 + 2.1, lift: 1.0, flare: 0.55, seg: 6, rows: 4, hipSides: 4, under: hex(3.95), underY: floor + 4.95 });
  // upper storey
  const y1 = y0 + 1.9;
  for (const e of sidesOf(hex(2.55))) {
    b.use(C.red, DOOR, { night: 0.55 });
    strip(b, e, 0, e.len, y1, y1 + 2, 0, 0.6);
  }
  for (const [x, z] of hex(2.62)) column(b, x, z, y1, y1 + 2, 0.15, 6, { gilt: false });
  beams(b, hex(2.6), y1 + 2, y1 + 2.55, 0.1);
  const y2 = y1 + 3.0;
  roof(b, { eave: hex(4.3), top: hex(0.35), y0: y2, y1: y2 + 3, lift: 0.95, flare: 0.5, seg: 6, rows: 4, hipSides: 4, under: hex(2.7), underY: y1 + 2.5, horn: 0.9 });
  b.use(C.gold, KIND.gold, { night: 0.55 });
  turned(b, u, s, [[y2 + 2.8, 0.55], [y2 + 3.1, 0.3], [y2 + 3.35, 0.52], [y2 + 3.75, 0.2], [y2 + 4.0, 0.34], [y2 + 4.25, 0.12], [y2 + 4.9, 0.02]], 10);
  // a bell hanging in the lower storey
  b.use(C.bronze, KIND.gold, { night: 0.4 });
  turned(b, u, s, [[floor + 1.9, 0.85], [floor + 2.2, 0.7], [floor + 3.0, 0.55], [floor + 3.3, 0.2]], 12);
  b.box(u - 0.05, u + 0.05, floor + 3.3, floor + 4.1, s - 0.05, s + 0.05, 'xXzZ');
  for (const [x, z] of hex(4.6)) lantern(b, x, floor + 3.9, z, 0.36, 6);
}

// ---------- front gate ----------

// Half a round arch over an opening, the wall around it, on both faces of the gate.
function archWall(b, c, half, y0, spring, y1, x0, x1, s0, s1) {
  const n = 8;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI - (i / n) * Math.PI;
    return [c + Math.cos(a) * half, spring + Math.sin(a) * half * 0.75];
  });
  for (const [s, f] of [[s1, 1], [s0, -1]]) {
    const put = (list, out = 0) => {
      const p = list.map(([x, y]) => [x, y, s + f * out]);
      b.face(f > 0 ? p : p.reverse());
    };
    b.use(C.red, KIND.concrete, { night: 0.5 });
    put([[x0, y0], [c - half, y0], [c - half, spring], [x0, spring]]);
    put([[c + half, y0], [x1, y0], [x1, spring], [c + half, spring]]);
    for (let i = 0; i < n; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
      put([p, q, [q[0], y1], [p[0], y1]]);
    }
    put([[x0, spring], [c - half, spring], [c - half, y1], [x0, y1]]);
    put([[c + half, spring], [x1, spring], [x1, y1], [c + half, y1]]);
    // gold frame round the arch
    b.use(C.gold, KIND.gold, { night: 0.55 });
    const frame = [[c - half, y0], ...pts, [c + half, y0]];
    const wide = [[c - half - 0.2, y0], ...pts.map(([x, y]) => [c + (x - c) * (1 + 0.2 / half), spring + (y - spring) * (1 + 0.26 / half)]), [c + half + 0.2, y0]];
    for (let i = 1; i < frame.length; i++) put([frame[i - 1], wide[i - 1], wide[i], frame[i]].map(([x, y]) => [x, y]), 0.04);
  }
  // inside of the opening
  b.use(C.deep, KIND.concrete, { night: 0.6 });
  const path = [[c - half, y0], ...pts, [c + half, y0]];
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]];
    b.face([[p[0], p[1], s1], [p[0], p[1], s0], [q[0], q[1], s0], [q[0], q[1], s1]]);
  }
}

const PIERS = [[-8.3, -6.8], [-4.1, -2.7], [2.7, 4.1], [6.8, 8.3]]; // feet of the gate

function gate(b, gnd) {
  const y = gnd(0, GATE_S) - 0.05, s0 = GATE_S - 0.65, s1 = GATE_S + 0.65;
  const low = Math.min(gnd(-8, GATE_S), gnd(8, GATE_S)) - 1.5;
  // three arches
  archWall(b, 0, 2.7, low, y + 3.3, y + 6.1, -3.4, 3.4, s0, s1);
  for (const f of [-1, 1]) archWall(b, f * 5.45, 1.35, low, y + 2.9, y + 4.6, Math.min(f * 3.4, f * 8.3), Math.max(f * 3.4, f * 8.3), s0, s1);
  // stone feet of the piers
  for (const [a, c] of PIERS) {
    b.use(C.stone, KIND.stone, { night: 0.45 });
    b.box(a - 0.12, c + 0.12, low, y + 0.9, s0 - 0.14, s1 + 0.14, 'xXzZY');
    const mid = (a + c) / 2;
    lantern(b, mid, y + 3.45, s1 + 0.55, 0.4);
    b.use(C.dark, PLAQUE, { night: 0.8 });
    b.face([[mid - 0.34, y + 1.05, s1 + 0.04], [mid + 0.34, y + 1.05, s1 + 0.04], [mid + 0.34, y + 2.8, s1 + 0.04], [mid - 0.34, y + 2.8, s1 + 0.04]], null,
      [[0.875, -0.34], [0.875, 0.34], [-0.875, 0.34], [-0.875, -0.34]]);
    b.use(C.gold, KIND.gold, { night: 0.6 });
    for (const x of [mid - 0.37, mid + 0.37]) b.box(x - 0.03, x + 0.03, y + 1.02, y + 2.83, s1, s1 + 0.07, 'xXZ');
    b.use(C.dark, KIND.plain);
    b.box(mid - 0.02, mid + 0.02, y + 3.75, y + 4.2, s1, s1 + 0.57, 'xXzZY');
  }
  // ends and tops
  b.use(C.red, KIND.concrete, { night: 0.5 });
  b.box(-8.3, -8.29, low, y + 4.6, s0, s1, 'x');
  b.box(8.29, 8.3, low, y + 4.6, s0, s1, 'X');
  b.box(-3.4, -3.39, y + 4.6, y + 6.1, s0, s1, 'x');
  b.box(3.39, 3.4, y + 4.6, y + 6.1, s0, s1, 'X');
  // painted beams, name board, roofs
  const centre = box2(-3.6, 3.6, s0, s1);
  beams(b, centre, y + 6.1, y + 6.8, 0.08);
  for (const e of sidesOf(centre)) brackets(b, e, y + 6.8, 1.2, 0.55, 0.3);
  b.use(C.dark, PLAQUE, { night: 0.8 });
  board(b, 0, y + 5.55, s1 + 0.12, 3.2, 0.95);
  roof(b, { eave: box2(-5, 5, s0 - 1.4, s1 + 1.4), top: box2(-2.8, 2.8, GATE_S - 0.15, GATE_S + 0.15), y0: y + 7.3, y1: y + 9, lift: 0.8, flare: 0.35, seg: 7, rows: 3, under: grow(centre, 0.1), underY: y + 7.2, horn: 0.75 });
  topRidge(b, 0, GATE_S, y + 9.05, 2.85, 0.55);
  for (const f of [-1, 1]) {
    const wing = box2(Math.min(f * 3.6, f * 8.4), Math.max(f * 3.6, f * 8.4), s0, s1);
    beams(b, wing, y + 4.6, y + 5.15, 0.08, C.blue);
    for (const e of sidesOf(wing)) brackets(b, e, y + 5.15, 1.2, 0.45, 0.3);
    const cu = f * 6;
    roof(b, { eave: box2(cu - 3.1, cu + 3.1, s0 - 1.15, s1 + 1.15), top: box2(cu - 1.5, cu + 1.5, GATE_S - 0.12, GATE_S + 0.12), y0: y + 5.6, y1: y + 6.95, lift: 0.65, flare: 0.3, seg: 6, rows: 3, under: grow(wing, 0.1), underY: y + 5.55, horn: 0.6 });
    topRidge(b, cu, GATE_S, y + 7, 1.55, 0.4, false);
  }
}

// ---------- courtyard ----------

const STRINGS = [-10.8, -7.2, -3.6, 0, 3.6, 7.2, 10.8];
const STRING_FROM = [-2.1, HALL + 6.95], STRING_TO = [20.2, T + 5.3];
const stringAt = (t) => [STRING_FROM[0] + (STRING_TO[0] - STRING_FROM[0]) * t, STRING_FROM[1] + (STRING_TO[1] - STRING_FROM[1]) * t - Math.sin(Math.PI * t) * 1.15];

// Red posts at the front of the courtyard and strings of lanterns from there to the hall.
function canopy(b) {
  const top = STRING_TO[1];
  for (const u of [-12.6, -5.4, 5.4, 12.6]) column(b, u, STRING_TO[0], T, top, 0.22, 10);
  const line = side([-13.2, STRING_TO[0]], [13.2, STRING_TO[0]]);
  b.use(C.red, KIND.paint, { night: 0.4 });
  block(b, line, 0, line.len, top, top + 0.3, -0.14, 0.14, 'fbudlr');
  b.use(C.green, BEAM, { night: 0.4 });
  strip(b, line, 0.4, line.len - 0.4, top - 0.55, top - 0.02, 0.02);
  const back = side(line.q, line.p);
  strip(b, back, 0.4, back.len - 0.4, top - 0.55, top - 0.02, 0.02);
  STRINGS.forEach((u, k) => {
    b.use(C.dark, KIND.plain);
    for (let i = 0; i < 8; i++) {
      const [s, y] = stringAt(i / 8), [s2, y2] = stringAt((i + 1) / 8);
      const cord = [[u - 0.02, y, s], [u + 0.02, y, s], [u + 0.02, y2, s2], [u - 0.02, y2, s2]];
      b.face(cord).face([...cord].reverse());
    }
    for (let i = 0; i < 13; i++) {
      const [s, y] = stringAt((i + 0.7 + (k % 2) * 0.25) / 14.1);
      lantern(b, u, y - 0.4, s, 0.37, i > 9 ? 8 : 6);
    }
  });
}

// The big bronze incense burner on three legs, with two candle stands.
function censer(b) {
  b.use(C.base, KIND.stone, { night: 0.45 });
  turned(b, 0, 8, [[T, 1.6], [T + 0.22, 1.6], [T + 0.22, 1.25], [T + 0.42, 1.25], [T + 0.42, 0.02]], 8);
  b.use(C.bronze, KIND.gold, { night: 0.55 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a), z = Math.sin(a);
    b.tube([x * 0.95, T + 0.42, 8 + z * 0.95], [x * 0.6, T + 1.25, 8 + z * 0.6], 0.13, 0.25, 6, false);
  }
  turned(b, 0, 8, [[T + 1.05, 0.35], [T + 1.2, 0.85], [T + 1.55, 1.02], [T + 1.95, 0.86], [T + 2.05, 1.06], [T + 2.22, 1.08], [T + 2.22, 0.9], [T + 2.12, 0.02]], 14);
  for (const f of [-1, 1]) {
    for (const z of [7.72, 8.28]) b.beam([f * 1.0, T + 2.1, z], [f * 1.12, T + 2.72, z], 0.1);
    b.beam([f * 1.12, T + 2.72, 7.66], [f * 1.12, T + 2.72, 8.34], 0.12);
  }
  b.use(C.red, KIND.paint, { night: 0.6 });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.1 + (i % 4) * 0.14, x = Math.cos(a) * r, z = 8 + Math.sin(a) * r, high = T + 2.75 + (i % 3) * 0.22;
    b.tube([x, T + 2.12, z], [x * 1.25, high, z], 0.022, 0.022, 3, false);
  }
  for (const f of [-1, 1]) {
    post(b, f * 12.4, T, 0.6);
    post(b, f * 12.4, T, 15.5);
    candles(b, f * 5.2, 8);
  }
}

// An iron table full of red candles.
function candles(b, u, s) {
  b.use(C.bronze, KIND.gold, { night: 0.45 });
  for (const x of [-0.95, 0.95]) for (const z of [-0.3, 0.3]) b.beam([u + x, T, s + z], [u + x, T + 0.9, s + z], 0.08);
  b.box(u - 1.1, u + 1.1, T + 0.88, T + 0.98, s - 0.42, s + 0.42, 'xXzZYy');
  for (let i = 0; i < 14; i++) {
    const x = u - 0.9 + (i % 7) * 0.3, z = s - 0.18 + Math.floor(i / 7) * 0.36, high = T + 1.3 + ((i * 5) % 4) * 0.07;
    b.use(C.red, KIND.paint, { night: 0.5 });
    b.tube([x, T + 0.98, z], [x, high, z], 0.045, 0.045, 4, false);
    b.use(0xffc766, KIND.paint, { night: 1 });
    b.tube([x, high, z], [x, high + 0.11, z], 0.03, 0.002, 3, false);
  }
}

// ---------- the small house at the east side ----------

const ANNEX = box2(27.6, 35.4, 8, 25);
function annex(b, gnd) {
  const list = ANNEX.map(([u, s]) => gnd(u, s));
  const low = Math.min(...list), y = Math.max(...list);
  for (const e of sidesOf(ANNEX)) {
    b.use(C.base, KIND.stone, { night: 0.22 });
    strip(b, e, 0, e.len, low - 2, y + 0.3);
    b.use(C.cream, WALL, { night: 0.3 });
    strip(b, e, 0, e.len, y + 0.3, y + 3.6, 0, 1.3);
  }
  beams(b, ANNEX, y + 3.6, y + 4.1, 0.08);
  roof(b, { eave: grow(ANNEX, 1.1), top: box2(31.3, 31.7, 12, 21), y0: y + 4.2, y1: y + 6.8, lift: 0.7, flare: 0.3, seg: 8, rows: 4, under: ANNEX, underY: y + 4.1 });
  ridge(b, [[31.5, y + 6.9, 12], [31.5, y + 6.9, 21]], 0.28);
}

// ---------- far away ----------

function farModel(b, gnd) {
  // platform with a band for every storey
  for (let i = 0; i < PLATFORM.length; i++) {
    const e = PLATFORM[i];
    const [low] = land(e, gnd);
    b.use(C.base, KIND.stone, { night: 0.22 });
    strip(b, e, 0, e.len, low - 2, LEVELS[0]);
    LEVELS.forEach((y) => {
      b.use(C.cream, WALL, { night: 0.45 });
      strip(b, e, 0, e.len, y, y + 3.45, -0.3);
      b.use(C.red, KIND.paint, { night: 0.4 });
      strip(b, e, 0, e.len, y + 3.3, y + 3.55, -0.2);
    });
    b.use(C.stone, KIND.plain, { night: 0.36 });
    strip(b, e, 0, e.len, T - 0.1, T + 1);
    const n = Math.max(1, Math.round(e.len / 8));
    b.use(C.red, KIND.paint, { night: 0.4 });
    for (let j = 0; j < n; j++) strip(b, e, (e.len * j) / n, (e.len * j) / n + 0.45, Math.max(low, LEVELS[0]), T - 0.8);
  }
  terrace(b);
  for (const [y, k] of [[LEVELS[1], 0], [LEVELS[2], 1], [T, 2]]) {
    roof(b, { eave: grow(PLAN, 1.15), top: PLAN, y0: y - 0.85, y1: y - 0.14, lift: 0, flare: 0, seg: 1, rows: 1, hips: false, chain: k === 2, thick: 0.18, skip: [FRONT] });
  }
  // wings and stairs
  for (const f of [-1, 1]) {
    b.use(C.red, KIND.concrete, { night: 0.45 });
    b.box(Math.min(f * 8, f * 11.7), Math.max(f * 8, f * 11.7), 0, T, 18.5, WING.end, 'xXZ');
  }
  const end = stairEnd(gnd);
  b.use(C.stone, KIND.stone, { night: 0.3 });
  b.face([[-8, stairAt(end), end], [8, stairAt(end), end], [8, T, STAIR.top], [-8, T, STAIR.top]]);
  // prayer hall
  const top = HALL + 5.9;
  for (const e of sidesOf(box2(-11.6, 11.6, HALL_BACK + 1.5, HALL_FRONT - 2.6))) {
    b.use(C.red, DOOR, { night: 0.45 });
    strip(b, e, 0, e.len, T, top + 0.1, 0, 1.75);
  }
  b.use(C.red, KIND.paint, { night: 0.4 });
  for (const u of BAYS) for (const s of [HALL_FRONT, HALL_BACK]) b.tube([u, T, s], [u, top, s], 0.36, 0.36, 4, false);
  for (const e of sidesOf(HALL_POLY)) {
    b.use(C.green, BEAM, { night: 0.4 });
    strip(b, e, -0.3, e.len + 0.3, top, top + 1.6, 0.34);
  }
  const y0 = top + 1.6, y1 = y0 + 3.2, y2 = y1 + 2.9;
  const flat = { seg: 4, rows: 2, hips: true, horn: 0, hipR: 0.25, hipSides: 3 };
  roof(b, { ...flat, eave: box2(-16.6, 16.6, -25.6, -2.2), top: box2(-10.4, 10.4, -20, -8), y0, y1: y0 + 3.4, lift: 1.5, flare: 0.7, under: HALL_POLY });
  for (const e of sidesOf(box2(-10.4, 10.4, -20, -8))) {
    b.use(C.red, DOOR, { night: 0.5 });
    strip(b, e, 0, e.len, y1 - 0.4, y1 + 2.6, 0, 0.6);
  }
  roof(b, { ...flat, eave: box2(-13.6, 13.6, -22.8, -5.2), top: box2(-9.2, 9.2, -18, -10), y0: y2, y1: y2 + 2.3, lift: 1.55, flare: 0.75, under: box2(-10.4, 10.4, -20, -8) });
  farGable(b, 0, -14, y2 + 2.25, y2 + 5.9, 9.2, 4.05);
  // side halls
  for (const f of [-1, 1]) {
    const u0 = Math.min(f * 14.6, f * 21.6), u1 = Math.max(f * 14.6, f * 21.6), cu = (u0 + u1) / 2;
    b.use(C.red, KIND.concrete, { night: 0.45 });
    b.box(u0, u1, T, T + 4.8, -10.4, -5.4, 'xXzZ');
    roof(b, { ...flat, seg: 2, rows: 1, hips: false, eave: box2(u0 - 1.2, u1 + 1.2, -12, -3.2), top: box2(cu - 2.4, cu + 2.4, -7.9, -7.3), y0: T + 4.85, y1: T + 7.6, lift: 0.9, flare: 0.4 });
  }
  // towers
  for (const [u, s] of TOWERS) {
    const hex = (r) => ringOf(u, s, r, 6, Math.PI / 2 + Math.PI / 6);
    const floor = T + 0.8;
    b.use(C.red, KIND.paint, { night: 0.4 });
    for (const [x, z] of hex(3.8)) b.tube([x, T, z], [x, floor + 4.9, z], 0.28, 0.28, 3, false);
    for (const [r, a, c] of [[1.6, T, floor + 5], [2.55, floor + 7, floor + 10]]) for (const e of sidesOf(hex(r))) strip(b, e, 0, e.len, a, c);
    roof(b, { ...flat, seg: 2, rows: 1, hips: false, eave: hex(5.9), top: hex(2.6), y0: floor + 5.45, y1: floor + 7.55, lift: 1, flare: 0.55 });
    roof(b, { ...flat, seg: 2, hips: false, eave: hex(4.3), top: hex(0.35), y0: floor + 10.35, y1: floor + 13.35, lift: 0.95, flare: 0.5 });
    b.use(C.gold, KIND.gold, { night: 0.5 });
    b.tube([u, floor + 13.2, s], [u, floor + 15.2, s], 0.45, 0.05, 4, false);
  }
  // gate
  const g = gnd(0, GATE_S);
  b.use(C.red, KIND.concrete, { night: 0.5 });
  for (const [a, c] of PIERS) b.box(a, c, g - 1.5, g + 4.6, GATE_S - 0.65, GATE_S + 0.65, 'xXzZ');
  b.box(-3.4, 3.4, g + 5.3, g + 6.8, GATE_S - 0.65, GATE_S + 0.65, 'xXzZy');
  for (const f of [-1, 1]) b.box(Math.min(f * 2.7, f * 8.3), Math.max(f * 2.7, f * 8.3), g + 4, g + 5.3, GATE_S - 0.65, GATE_S + 0.65, 'xXzZy');
  for (const [cu, half, y, high] of [[0, 5, g + 7.3, 1.7], [-6, 3.1, g + 5.6, 1.35], [6, 3.1, g + 5.6, 1.35]]) {
    roof(b, { ...flat, seg: 2, rows: 1, hips: false, chain: cu === 0, eave: box2(cu - half, cu + half, GATE_S - 1.9, GATE_S + 1.9), top: box2(cu - half * 0.5, cu + half * 0.5, GATE_S - 0.15, GATE_S + 0.15), y0: y, y1: y + high, lift: 0.7, flare: 0.3 });
  }
  // lantern strings as red bands
  b.use(C.lantern, LANTERN);
  for (const u of STRINGS) {
    for (let i = 0; i < 3; i++) {
      const [s, y] = stringAt(i / 3), [s2, y2b] = stringAt((i + 1) / 3);
      const band = [[u - 0.22, y - 0.4, s], [u + 0.22, y - 0.4, s], [u + 0.22, y2b - 0.4, s2], [u - 0.22, y2b - 0.4, s2]];
      b.face(band, null, [[0, 0], [0.4, 0], [0.4, 0], [0, 0]]).face([...band].reverse(), null, [[0, 0], [0.4, 0], [0.4, 0], [0, 0]]);
    }
  }
}

function farGable(b, u, s, y0, y1, half, deep) {
  b.use(C.roof, ROOF, { night: 0.2 });
  b.face([[u - half, y0, s + deep], [u + half, y0, s + deep], [u + half, y1, s], [u - half, y1, s]], null, [[-half, 0], [half, 0], [half, 5], [-half, 5]]);
  b.face([[u + half, y0, s - deep], [u - half, y0, s - deep], [u - half, y1, s], [u + half, y1, s]], null, [[-half, 0], [half, 0], [half, 5], [-half, 5]]);
  b.use(C.red, KIND.paint, { night: 0.45 });
  b.face([[u + half, y0, s + deep], [u + half, y0, s - deep], [u + half, y1, s]]);
  b.face([[u - half, y0, s - deep], [u - half, y0, s + deep], [u - half, y1, s]]);
  ridge(b, [[u - half - 0.8, y1 + 1.1, s], [u - half * 0.6, y1 + 0.35, s], [u + half * 0.6, y1 + 0.35, s], [u + half + 0.8, y1 + 1.1, s]], 0.5, C.ridge, 4);
  ridge(b, [[u - 2, y1 + 1.2, s], [u + 2, y1 + 1.2, s]], 0.45, C.green, 4);
}

// ---------- the model ----------

export default {
  id: 'theanhou',
  surfaces: ['concrete', 'paint', 'stone', 'gold'],

  near(b, { ground }) {
    b.move = spot;
    const gnd = (u, s) => ground(...place(u, s));
    platform(b, gnd);
    terrace(b);
    stairs(b, gnd);
    hall(b);
    sideHalls(b);
    for (const [u, s] of TOWERS) tower(b, u, s);
    canopy(b);
    censer(b);
    gate(b, gnd);
    annex(b, gnd);
    b.move = null;
  },

  far(b, { ground }) {
    b.move = spot;
    const gnd = (u, s) => ground(...place(u, s));
    farModel(b, gnd);
    b.move = null;
  },

  solids({ wall, floor, ground }) {
    const gnd = (u, s) => ground(...place(u, s));
    const ring = (list, bottom, top) => wall(list.map(([u, s]) => place(u, s)), bottom, top);
    const line = (p, q, bottom, top) => wall([place(...p), place(...q)], bottom, top, false);
    const flat = (pts) => floor(pts.map(([u, y, s]) => spot(u, y, s)));
    // the terrace and the sides of the platform
    for (const d of DECK) flat(deckPoints(d).map(([u, s]) => [u, T, s]));
    PLATFORM.forEach((e, i) => {
      if (i === FRONT) return;
      line(e.p, e.q, -14, T - 0.3);
      line(e.at(0, -0.15), e.at(e.len, -0.15), T, T + 1.1);
    });
    // stairs and the wings beside them
    const end = stairEnd(gnd), H = STAIR.half;
    const run = [[STAIR.top, T], [STAIR.landing[0], STAIR.middle], [STAIR.landing[1], STAIR.middle], [end, stairAt(end)]];
    for (let i = 1; i < run.length; i++) {
      const [s0, y0] = run[i - 1], [s1, y1] = run[i];
      flat([[-H, y0, s0], [H, y0, s0], [H, y1, s1], [-H, y1, s1]]);
    }
    for (const f of [-1, 1]) {
      line([f * WING.inner, STAIR.top], [f * WING.inner, WING.end], -5, T - 0.3);
      line([f * (WING.inner + 0.15), STAIR.top], [f * (WING.inner + 0.15), WING.end], T, T + 1.1);
      line([f * WING.inner, WING.end], [f * WING.outer, WING.end], -5, T - 0.3);
      line([f * WING.outer, WING.end], [f * WING.outer, 18.5], -5, T - 0.3);
      line([f * WING.inner, WING.end - 0.15], [f * WING.outer, WING.end - 0.15], T, T + 1.1);
      line([f * (WING.outer - 0.15), WING.end], [f * (WING.outer - 0.15), 18.5], T, T + 1.1);
      for (const u of [1.45, 4.7]) {
        for (const [s0, s1] of [[STAIR.top, STAIR.landing[0]], [STAIR.landing[1], end]]) {
          if (u > 2) line([f * u, s0 + 0.2], [f * u, s1 - 0.2], Math.min(stairAt(s0), stairAt(s1)), Math.max(stairAt(s0), stairAt(s1)) + 1);
        }
      }
      ring(box2(f * 9.3 - 0.9, f * 9.3 + 0.9, end - 0.6, end + 1.4), -5, gnd(f * 9.3, end) + 3);
    }
    // prayer hall: raised floor, steps, walls and columns
    const porch = box2(-14.5, 14.5, -24.1, -3.8);
    flat(porch.map(([u, s]) => [u, HALL, s]));
    flat([[-9.9, HALL, -3.8], [9.9, HALL, -3.8], [9.9, T, -1.7], [-9.9, T, -1.7]]);
    ring(box2(-11.6, 11.6, HALL_BACK + 1.5, HALL_FRONT - 2.6), T, HALL + 8);
    for (const u of BAYS) ring(box2(u - 0.4, u + 0.4, HALL_FRONT - 0.4, HALL_FRONT + 0.4), T, HALL + 5);
    for (const f of [-1, 1]) {
      line([f * 14.3, -3.9], [f * 10.2, -3.9], HALL, HALL + 1.1);
      ring(box2(Math.min(f * 15.5, f * 20.7), Math.max(f * 15.5, f * 20.7), -9.7, -5.9), T, T + 5);
      for (const u of [f * 14.8, f * 18.1, f * 21.4]) ring(box2(u - 0.28, u + 0.28, -4.98, -4.42), T, T + 4);
    }
    ring(box2(-3, 3, -36.8, -32.4), T, T + 5);
    // towers: raised floor with a ramp round it, columns and bell
    for (const [u, s] of TOWERS) {
      const hex = (r) => ringOf(u, s, r, 6, Math.PI / 2 + Math.PI / 6);
      const inner = hex(5.1), outer = hex(6);
      flat(inner.map(([x, z]) => [x, T + 0.8, z]));
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        flat([[outer[i][0], T, outer[i][1]], [outer[j][0], T, outer[j][1]], [inner[j][0], T + 0.8, inner[j][1]], [inner[i][0], T + 0.8, inner[i][1]]]);
      }
      for (const [x, z] of hex(3.8)) ring(box2(x - 0.26, x + 0.26, z - 0.26, z + 0.26), T, T + 5);
      sidesOf(hex(3.8)).forEach((e, i) => { if (i !== (u < 0 ? 1 : 5)) line(e.at(0.3), e.at(e.len - 0.3), T + 0.8, T + 1.9); });
    }
    ring(ringOf(0, 8, 1.5, 8), T, T + 2.5);
    for (const f of [-1, 1]) ring(box2(f * 5 - 1.1, f * 5 + 1.1, 7.5, 8.5), T, T + 1.1);
    for (const u of [-12.6, -5.4, 5.4, 12.6]) ring(box2(u - 0.3, u + 0.3, STRING_TO[0] - 0.3, STRING_TO[0] + 0.3), T, T + 5);
    // gate piers and the small house
    const g = gnd(0, GATE_S);
    for (const [a, c] of PIERS) ring(box2(a - 0.1, c + 0.1, GATE_S - 0.75, GATE_S + 0.75), g - 3, g + 4);
    ring(ANNEX, -6, 8);
  },

  paint: /* glsl */ `
  int own = int(vInfo.x + 0.5);
  // the whole temple is floodlit warm after dark
  float flood = uNight * (vInfo.y / 255.0);
  if (own >= 20) {
    vec2 w = max(fwidth(vM), vec2(0.0004));
    vec3 base = lin(vPaint.rgb);
    vec4 nz = texture2D(uNoise, vM * 0.11), fine = texture2D(uNoise, vM * 1.3);
    if (own == 20) {
      // glazed tiles: round cover tiles in rows down the slope, flat pans between them
      vec2 g = vM / vec2(0.36, 0.34), gw = w / vec2(0.36, 0.34);
      float far = smoothstep(0.22, 0.65, gw.x);
      float fy = smoothstep(0.25, 0.8, gw.y);
      float f = fract(g.x);
      float cover = band(g.x, 0.16, 0.70, gw.x);
      float bulge = sin(clamp((f - 0.16) / 0.54, 0.0, 1.0) * 3.14159);
      float shade = cover * (0.82 + 0.38 * bulge) + (1.0 - cover) * 0.52;
      float lap = 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.22 + gw.y, fract(g.y + cover * 0.5))) * (1.0 - fy);
      float tone = mix(hash(vec3(floor(g.x), floor(g.y + cover * 0.5), 3.0)), 0.5, max(far, fy));
      vec3 col = base * mix(shade * lap, 0.83, far) * (0.86 + tone * 0.28) * (0.88 + nz.g * 0.24);
      // rain keeps the lower courses darker here and there
      col *= 0.93 + 0.14 * texture2D(uNoise, vM * vec2(0.13, 0.03)).b;
      diffuseColor.rgb = col;
      gloss = 0.1 + 0.3 * cover * bulge * (1.0 - far);
      glow += flood * col * vec3(1.0, 0.76, 0.42) * 5.5;
    } else if (own == 21) {
      // rafters under the eaves: green on red, gold at the outer ends. y: 0 outside, 1 at the wall
      float x = vM.x / 0.42, wx = w.x / 0.42;
      float rafter = band(x, 0.18, 0.72, wx);
      vec3 col = mix(lin(vec3(0.50, 0.13, 0.09)), lin(vec3(0.16, 0.40, 0.33)), rafter);
      float tip = rafter * (1.0 - smoothstep(0.08, 0.1 + w.y, vM.y));
      float rail = band(vM.y, 0.52, 0.62, w.y);
      col = mix(col, lin(vec3(0.82, 0.62, 0.22)), max(tip, rail));
      col = mix(col, lin(vec3(0.14, 0.27, 0.45)), band(vM.y, 0.66, 0.9, w.y) * (1.0 - rafter));
      diffuseColor.rgb = col * (0.9 + nz.g * 0.2);
      gloss = 0.05;
      glow += flood * diffuseColor.rgb * vec3(1.0, 0.72, 0.4) * 1.4;
    } else if (own == 22) {
      // painted beams: gold lines, blue and green fields and a pale panel with flowers
      float h = vM.y, x = vM.x / 2.6, wx = w.x / 2.6;
      float fx = fract(x), k = floor(x);
      float far = smoothstep(0.02, 0.09, w.y);
      vec3 gold = lin(vec3(0.83, 0.64, 0.24)), blue = lin(vec3(0.13, 0.29, 0.52)), green = lin(vec3(0.14, 0.43, 0.33));
      vec3 pale = lin(vec3(0.84, 0.80, 0.66)), red = lin(vec3(0.62, 0.16, 0.11));
      vec3 col = mod(k, 2.0) < 1.0 ? mix(base, blue, 0.6) : mix(base, green, 0.6);
      float mid = h - 0.29;
      float zig = abs(fract(fx * 6.0 + abs(mid) * 2.2) - 0.5);
      col = mix(col, blue + green - col, band(zig, 0.0, 0.16, w.x * 2.4) * 0.55 * (1.0 - far));
      // a panel with pointed ends, its picture changes from panel to panel
      float ex = abs(fx - 0.5) * 2.6 + abs(mid) * 0.9;
      float rim = once(ex, -1.0, 0.82, w.x * 2.6) * once(mid, -0.2, 0.2, w.y);
      float field = once(ex, -1.0, 0.76, w.x * 2.6) * once(mid, -0.155, 0.155, w.y);
      col = mix(col, gold, rim);
      vec3 ground = mod(k, 3.0) < 1.0 ? pale : mod(k, 3.0) < 2.0 ? red : blue * 0.8;
      float cloud = smoothstep(0.5, 0.66, texture2D(uNoise, vM * vec2(1.1, 2.3) + k * 0.37).g);
      vec3 paintOn = mod(k, 3.0) < 1.0 ? mix(green, red, step(0.5, fract(fx * 7.0))) : mix(pale, gold, step(0.5, fract(fx * 5.0)));
      col = mix(col, mix(ground, paintOn, cloud * (1.0 - far)), field);
      col = mix(col, gold, band(fx, 0.0, 0.035, wx));
      col = mix(col, gold, (1.0 - smoothstep(0.05, 0.05 + w.y, h)) + once(h, 0.49, 0.545, w.y));
      col = mix(col, red, smoothstep(0.62, 0.62 + w.y, h));
      col = mix(col, gold, once(h, 0.93, 0.99, w.y));
      diffuseColor.rgb = col * (0.9 + nz.g * 0.2);
      gloss = 0.1;
      glow += flood * diffuseColor.rgb * vec3(1.0, 0.75, 0.42) * 0.9;
    } else if (own == 23) {
      // carved stone panel: frame, and vase-shaped holes to see through
      vec2 q = vec2(fract(vM.x / 0.42) - 0.5, (vM.y - 0.45) / 0.62);
      float waist = 0.2 + 0.13 * cos(q.y * 9.0);
      float hole = step(abs(q.x), waist) * step(abs(q.y), 0.4);
      float far = smoothstep(0.04, 0.12, max(w.x, w.y));
      if (hole > 0.5 && far < 0.5) discard;
      float rim = step(abs(q.x), waist + 0.09) * step(abs(q.y), 0.47) * (1.0 - hole);
      vec3 col = base * (0.93 + (nz.b - 0.5) * 0.18 + (fine.r - 0.5) * 0.1);
      col *= mix(1.0 - rim * 0.14, 0.78, far);
      col *= 0.92 + 0.08 * smoothstep(0.0, 0.3, vM.y);
      diffuseColor.rgb = col;
      gloss = 0.08;
    } else if (own == 24) {
      // white stone with a dragon and clouds carved round it
      float turnAt = vM.x / 1.13 + vM.y / 1.5;
      float body = abs(fract(turnAt + 0.06 * sin(vM.y * 5.0)) - 0.5);
      float aw = w.x / 1.13 + w.y / 1.5;
      float coil = 1.0 - smoothstep(0.17, 0.17 + aw, body);
      vec2 sc = vec2(vM.x / 0.11, vM.y / 0.11 + floor(vM.x / 0.11) * 0.5);
      float scale = smoothstep(0.25, 0.5, length(fract(sc) - 0.5)) * (1.0 - smoothstep(0.02, 0.06, w.x));
      float cloud = smoothstep(0.55, 0.7, texture2D(uNoise, vM * 0.8).g);
      float edge = 1.0 - smoothstep(0.0, 0.045 + aw, abs(body - 0.185));
      vec3 col = base * (0.86 + coil * 0.12 - coil * scale * 0.3 + (1.0 - coil) * cloud * 0.12);
      col *= (1.0 - edge * 0.42) * (0.93 + nz.g * 0.14);
      diffuseColor.rgb = col;
      gloss = 0.14;
    } else if (own == 25) {
      // silk lantern: seams down the sides, gold at top and bottom. x: once round, y: -1 to 1
      float seam = 1.0 - band(vM.x * 16.0, 0.1, 1.0, w.x * 16.0);
      float far = smoothstep(0.015, 0.06, w.x);
      float cap = smoothstep(0.62, 0.7, abs(vM.y));
      vec3 col = base * mix(1.0 - seam * 0.3, 0.92, far);
      col = mix(col, lin(vec3(0.85, 0.62, 0.2)), max(cap, once(vM.y, -0.06, 0.06, w.y) * 0.8));
      diffuseColor.rgb = col;
      gloss = 0.12;
      float belly = 1.0 - abs(vM.y);
      glow += col * (0.06 + uNight * (0.6 + 1.5 * belly) * vec3(1.0, 0.75, 0.55));
    } else if (own == 26) {
      // a chain of little bulbs, dark wire between them
      float d = length(vec2((fract(vM.x / 0.3) - 0.5) * 0.3, vM.y - 0.07));
      float far = smoothstep(0.03, 0.1, w.x);
      float bulb = 1.0 - smoothstep(0.06, 0.06 + max(w.x, w.y), d);
      float wire = band(vM.y, 0.09, 0.11, w.y);
      if (far < 0.5 && bulb < 0.4 && wire < 0.4) discard;
      if (far > 0.5 && (vM.y < 0.04 || vM.y > 0.11)) discard;
      float lit = mix(bulb, 0.5, far);
      diffuseColor.rgb = mix(lin(vec3(0.2, 0.17, 0.12)), base, lit);
      glow += uNight * lit * vec3(1.0, 0.74, 0.34) * 4.5;
    } else if (own == 27) {
      // cream wall, every 3.6 m a lattice window or a red double door. y: up from the floor
      float x = vM.x / 3.6, k = floor(x), q = (fract(x) - 0.5) * 3.6;
      float door = step(hash(vec3(k, 7.0, 1.0)), 0.34);
      float low = mix(0.95, 0.0, door), wide = mix(0.9, 0.98, door), spring = 2.05;
      // how far outside the round headed opening
      float out1 = vM.y > spring ? length(vec2(q, (vM.y - spring) * 1.25)) - wide : abs(q) - wide;
      float aa = max(w.x, w.y);
      float inside = (1.0 - smoothstep(0.0, aa, out1)) * smoothstep(low - aa, low, vM.y);
      float frame = max(0.0, (1.0 - smoothstep(0.17, 0.17 + aa, out1)) * smoothstep(low - 0.17 - aa, low - 0.17, vM.y) - inside);
      vec3 wallCol = base * (0.9 + nz.g * 0.14 + (fine.r - 0.5) * 0.08);
      wallCol *= 1.0 - 0.14 * (1.0 - smoothstep(0.0, 0.5, vM.y));
      wallCol = mix(wallCol, lin(vec3(0.56, 0.17, 0.12)), once(vM.y, -0.1, 0.55, w.y));
      wallCol = mix(wallCol, lin(vec3(0.16, 0.38, 0.32)), once(vM.y, 3.05, 3.3, w.y));
      float far = smoothstep(0.04, 0.16, max(w.x, w.y));
      float bars = max(band(q / 0.21, 0.0, 0.22, w.x / 0.21), band(vM.y / 0.21, 0.0, 0.22, w.y / 0.21));
      vec3 red = lin(vec3(0.52, 0.13, 0.09));
      vec3 pane = mix(lin(vec3(0.20, 0.16, 0.13)), red, mix(bars, 0.35, far));
      float panels = max(once(abs(q), 0.0, 0.035, w.x), max(once(vM.y, 0.9, 1.0, w.y), once(vM.y, 1.9, 1.98, w.y)));
      vec3 leaf = mix(red * 0.8, lin(vec3(0.8, 0.6, 0.2)), panels * 0.8);
      vec3 col = mix(wallCol, mix(pane, leaf, door), inside);
      col = mix(col, mix(red, lin(vec3(0.75, 0.56, 0.2)), 0.25), frame);
      diffuseColor.rgb = col;
      gloss = 0.05 + inside * 0.25 * (1.0 - bars) * (1.0 - door);
      float on = step(hash(vec3(k, 2.0, floor(vInfo.w))), 0.75);
      glow += uNight * inside * (1.0 - door) * on * (1.0 - mix(bars, 0.35, far)) * vec3(1.0, 0.62, 0.28) * 0.55;
    } else if (own == 28) {
      // the edge of the eave: round tile ends over a green board with a gold line
      float fx = (fract(vM.x / 0.36 + 0.07) - 0.5) * 0.36;
      float far = smoothstep(0.04, 0.14, w.x);
      float disc = 1.0 - smoothstep(0.1, 0.1 + w.x + w.y, length(vec2(fx, (vM.y - 0.12) * 1.1)));
      float boss = 1.0 - smoothstep(0.035, 0.035 + w.x + w.y, length(vec2(fx, vM.y - 0.12)));
      vec3 board = mix(lin(vec3(0.14, 0.37, 0.30)), lin(vec3(0.78, 0.58, 0.2)), once(vM.y, 0.015, 0.045, w.y));
      vec3 col = mix(board, base * (0.95 + boss * 0.3), mix(disc, 0.55, far));
      diffuseColor.rgb = col * (0.9 + nz.g * 0.2);
      gloss = 0.25 * disc;
      glow += flood * diffuseColor.rgb * vec3(1.0, 0.75, 0.45) * 0.9;
    } else if (own == 29) {
      // stone paving with a darker band every 3.6 m
      vec2 g = vM / 0.9, gw = w / 0.9;
      float far = smoothstep(0.25, 0.9, max(gw.x, gw.y));
      float joint = (1.0 - band(g.x, 0.012, 1.0, gw.x) * band(g.y, 0.012, 1.0, gw.y)) * (1.0 - far);
      float tone = mix(hash(vec3(floor(g), 6.0)), 0.5, far);
      vec2 q = vM / 3.6, qw = w / 3.6;
      float lines = max(band(q.x, 0.0, 0.07, qw.x), band(q.y, 0.0, 0.07, qw.y));
      vec3 col = base * (0.86 + tone * 0.18 + (nz.g - 0.5) * 0.16 + (fine.r - 0.5) * 0.12) * (1.0 - joint * 0.3);
      col = mix(col, lin(vec3(0.48, 0.34, 0.29)) * (0.85 + tone * 0.2), lines * 0.6);
      diffuseColor.rgb = col;
      gloss = 0.12;
    } else if (own == 30) {
      // red timber front: every 3.5 m a pair of doors with lattice above and gold studs below
      float x = vM.x / 3.5 + 0.5, k = floor(x), q = (fract(x) - 0.5) * 3.5;
      float open = once(q, -1.35, 1.35, w.x) * once(vM.y, 0.12, 4.0, w.y);
      float far = smoothstep(0.04, 0.16, max(w.x, w.y));
      float lattice = once(abs(q), 0.14, 1.22, w.x) * once(vM.y, 1.65, 3.8, w.y);
      vec2 d = vec2(abs(q), vM.y);
      float bars = max(band((d.x + d.y) / 0.24, 0.0, 0.18, (w.x + w.y) / 0.24), band((d.x - d.y) / 0.24, 0.0, 0.18, (w.x + w.y) / 0.24));
      bars = mix(bars, 0.34, far);
      vec3 gold = lin(vec3(0.82, 0.62, 0.22));
      vec3 wood = base * (0.9 + nz.g * 0.2);
      vec3 col = mix(wood * 0.78, wood, open);
      col = mix(col, lin(vec3(0.26, 0.13, 0.08)), lattice);
      col = mix(col, mix(gold, wood, 0.45), lattice * bars);
      float stud = 1.0 - smoothstep(0.045, 0.045 + w.x, length(vec2(fract(q / 0.3) - 0.5, fract(vM.y / 0.3) - 0.5) * 0.3));
      col = mix(col, gold, stud * once(vM.y, 0.3, 1.45, w.y) * once(abs(q), 0.15, 1.2, w.x) * (1.0 - far));
      col = mix(col, gold, once(abs(q), 0.0, 0.04, w.x) * open);
      col = mix(col, gold, once(abs(q), 1.35, 1.45, w.x) * once(vM.y, 0.0, 4.1, w.y));
      col = mix(col, gold, once(vM.y, 4.0, 4.1, w.y));
      // carved frieze over the doors
      float frieze = once(vM.y, 4.3, 5.4, w.y);
      float curl = smoothstep(0.52, 0.64, texture2D(uNoise, vM * 0.9).g);
      col = mix(col, mix(lin(vec3(0.13, 0.30, 0.45)), gold, curl * (1.0 - far) + far * 0.3), frieze);
      diffuseColor.rgb = col;
      gloss = 0.14;
      glow += uNight * lattice * (1.0 - bars) * vec3(1.0, 0.6, 0.22) * 0.75;
    } else if (own == 31) {
      // name board: gold strokes like brush writing on a dark field
      float k = floor(vM.x / 0.72 + 0.5);
      vec2 q = vec2(vM.x - k * 0.72, vM.y);
      float cell = step(abs(q.x), 0.27) * step(abs(q.y), 0.33) * step(abs(vM.x), 1.8);
      vec2 g = floor((q + vec2(0.27, 0.33)) / vec2(0.108, 0.11));
      float across = step(hash(vec3(g.y, k, 4.0)), 0.55) * step(abs(fract((q.y + 0.33) / 0.11) - 0.5), 0.24);
      float down = step(hash(vec3(g.x, k, 9.0)), 0.45) * step(abs(fract((q.x + 0.27) / 0.108) - 0.5), 0.22);
      float ink = cell * max(across, down);
      ink = mix(ink, cell * 0.4, smoothstep(0.015, 0.06, w.x));
      vec3 field = vPaint.r > 0.4 ? base * (0.9 + nz.g * 0.2) : base;
      vec3 col = mix(field, lin(vec3(0.9, 0.7, 0.26)), ink);
      diffuseColor.rgb = col;
      gloss = 0.2;
    }
  }
  glow += flood * diffuseColor.rgb * vec3(1.0, 0.72, 0.44) * 2.2;
  `,
};
