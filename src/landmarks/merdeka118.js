// Merdeka 118: a tall cut crystal of silver-blue glass with a long needle on top, 678.9 m.
// The tower is made only of flat triangles. They hang between "creases": lines that climb the
// tower and lean in and out, so neighbouring faces tilt differently and catch the sky differently.
// Plan corners come from OpenStreetMap (metres from the middle, x east, z south).

import { KIND, cross as crossV, triangles } from '../world/build.js';

// Surfaces of our own, see paint below.
const GLASS = 20, LINE = 21, LOBBY = 22, SHOP = 23, SPIRE = 24, PAVE = 25;

const GLASS_BLUE = 0x6e8294, STEEL = 0xc3c9cc, EDGE = 0xaab3ba, STEEL_DARK = 0x6d747a, GRANITE = 0x8f8a84;
const PALE = 0xc7c0b2, CONCRETE = 0xaaa69c, SOIL = 0x4a3d30;

// The creases, going round clockwise seen from above. Each is a list of [height, x, z] from the
// ground up. Each ends on a corner of the sloping crown.
const CREASES = [
  // west corner
  [[0, -22.7, -9.8], [405, -22.7, -9.8], [497, -21.8, -9.4], [522, -17.6, -6.3], [532, -9.3, -0.8]],
  // the groove beside it
  [[0, -17.6, -6.3], [125, -17.6, -8.6], [250, -17.6, -6.3], [440, -17.6, -11.5], [505, -17.6, -6.3], [532, -9.3, -0.8]],
  // north-west face
  [[0, -4.3, -15.9], [190, -4.3, -15.9], [330, -5, -17.6], [505, -4.3, -15.9], [550, -4.3, -15.9]],
  // the narrow north face where the needle stands: its two edges and the fold between them
  [[0, 8.9, -25.4], [530, 8.9, -25.4], [558, 10.1, -24.6]],
  [[0, 14.05, -21.95], [488, 14.05, -21.95], [574, 16.3, -25.3]],
  [[0, 19.2, -18.5], [522, 19.2, -18.5], [562, 17.9, -19.6]],
  // east face: folds in at the foot and near the top
  [[0, 16.3, -2.1], [150, 18.8, -2.1], [262, 18.9, -2.1], [440, 16.3, -2.1], [525, 16.3, -2.1], [548, 16.3, -2.1]],
  [[0, 13.4, 14.3], [172, 18.6, 12.6], [392, 18.6, 12.6], [478, 18.6, 12.6], [530, 16.3, -2.1], [548, 16.3, -2.1]],
  // south-east corner
  [[0, 18.5, 17.7], [440, 18.5, 17.7], [486, 17.8, 16], [515, 13.4, 14.3], [548, 16.3, -2.1]],
  // south face
  [[0, 13.4, 20.3], [118, 13.4, 14.3], [300, 13.4, 14.3], [430, 13.4, 19.5], [505, 13.4, 14.3], [532, 5.6, 9.1]],
  [[0, 0.3, 27], [142, 0.3, 24], [455, 0.3, 24], [505, -1.9, 16.9], [532, 5.6, 9.1]],
  // the big diamond-shaped hollow on the south-west
  [[0, -11.8, 33.1], [105, -10.9, 30.6], [305, -12, 17.5], [446, -9.2, 27.4], [505, -12.9, 9.9], [532, -9.3, -0.8]],
  // the sharp south-west blade
  [[0, -23.9, 39.3], [455, -18.3, 30.2], [505, -12.9, 9.9], [532, -9.3, -0.8]],
  // west face
  [[0, -23.2, 10], [128, -20.8, 10], [352, -20.5, 10], [418, -21.5, 10], [476, -20.5, 10], [515, -12.9, 9.9], [532, -9.3, -0.8]],
];
const PEAK = [13.8, 579, -21];
const SPIRE_X = 14.1, SPIRE_Z = -21.8, TIP = 678.9;
const LOBBY_TOP = 16;

// The low podium on the north and east, three floors.
const PODIUM = [[-20, -36], [-3.3, -55.3], [-10.7, -72.4], [-6.1, -78.5], [20.7, -73.5], [26.4, -71.4], [32.1, -69.2],
  [58.6, -49.3], [30.5, 21.9], [24.6, 19], [24.6, -27], [12, -34]];
// The whole paved foot of the tower (shape 41).
const PLAZA = [[3.3, 90.6], [26.9, 30.9], [58.6, -49.3], [32.1, -69.2], [26.4, -71.4], [20.7, -73.5], [-6.1, -78.5],
  [-10.7, -72.4], [-3.3, -55.3], [-37.9, -16], [-46.3, 36], [-72.7, 55.9], [-68.6, 65.3], [-45, 81.3], [-30.9, 86.6]];

// ---- small maths ----

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, t) => a + (b - a) * t;
const hashNum = (i) => { const s = Math.sin(i * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };

// Where a crease is at a height.
function at(crease, y) {
  let i = 1;
  while (i < crease.length - 1 && crease[i][0] < y) i++;
  const [y0, x0, z0] = crease[i - 1], [y1, x1, z1] = crease[i];
  const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  return [mix(x0, x1, t), y, mix(z0, z1, t)];
}

// All flat faces of the tower, from the lobby roof to the peak. Corners go counter-clockwise from outside.
function facets() {
  const lines = CREASES.map((c) => [at(c, LOBBY_TOP), ...c.filter((p) => p[0] > LOBBY_TOP).map(([y, x, z]) => [x, y, z])]);
  const tris = [];
  const put = (p, q, r) => {
    if (Math.hypot(...crossV(sub(q, p), sub(r, p))) > 0.4) tris.push([p, q, r]);
  };
  lines.forEach((a, n) => {
    const b = lines[(n + 1) % lines.length];
    // walk up both creases, always taking the lower next point
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      if (i < a.length - 1 && (j >= b.length - 1 || a[i + 1][1] <= b[j + 1][1])) { put(b[j], a[i], a[i + 1]); i++; }
      else { put(b[j], a[i], b[j + 1]); j++; }
    }
  });
  // the crown closes towards the needle
  lines.forEach((a, n) => {
    const b = lines[(n + 1) % lines.length];
    put(b[b.length - 1], a[a.length - 1], PEAK);
  });
  return tris;
}

const normalOf = ([p, q, r]) => unit(crossV(sub(q, p), sub(r, p)));

// Every edge where two faces meet at an angle: the folds that carry the steel lines.
function folds(tris) {
  const edges = new Map();
  const key = (p) => p.map((v) => v.toFixed(2)).join(',');
  for (const tri of tris) {
    const n = normalOf(tri);
    for (let i = 0; i < 3; i++) {
      const p = tri[i], q = tri[(i + 1) % 3];
      const k = [key(p), key(q)].sort().join('|');
      if (!edges.has(k)) edges.set(k, { p, q, sides: [] });
      edges.get(k).sides.push({ n, third: tri[(i + 2) % 3] });
    }
  }
  return [...edges.values()].filter((e) => e.sides.length === 1 || dot(e.sides[0].n, e.sides[1].n) < 0.9994);
}

// A face that looks the way we want, whatever order its corners came in.
function toward(b, points, out, uvs = null) {
  const n = crossV(sub(points[1], points[0]), sub(points[2], points[0]));
  if (dot(n, out) >= 0) return b.face(points, null, uvs);
  return b.face([...points].reverse(), null, uvs && [...uvs].reverse());
}

// A low steel ridge along a fold, lying on both faces.
function ridge(b, { p, q, sides }, width, high) {
  const along = unit(sub(q, p));
  const mid = unit(sides.reduce((s, f) => add(s, f.n), [0, 0, 0]));
  const top = [add(p, mid, high), add(q, mid, high)];
  for (const { n, third } of sides) {
    let s = unit(crossV(n, along));
    if (dot(s, sub(third, p)) < 0) s = [-s[0], -s[1], -s[2]];
    const p1 = add(add(p, s, width), n, 0.05), q1 = add(add(q, s, width), n, 0.05);
    toward(b, [p1, q1, top[1], top[0]], add(n, mid));
  }
}

// The glass of the tower. Faces that lean back to the sky are brighter.
function skin(b) {
  const tris = facets();
  tris.forEach((tri) => {
    const n = normalOf(tri);
    const flat = unit([n[2], 0, -n[0]]);
    // Each way of facing gets its own strength, so the folds read from far away
    // and two triangles in one plane stay one face.
    const way = n.reduce((sum, v, a) => sum + Math.round(v * 40) * [7, 13, 29][a], 0);
    const k = Math.min(1.45, Math.max(0.55, 0.7 + hashNum(way) * 0.62 + n[1] * 1.3));
    const c = [16, 8, 0].map((s) => Math.min(255, Math.round(((GLASS_BLUE >> s) & 255) * k)));
    b.use((c[0] << 16) | (c[1] << 8) | c[2], GLASS);
    b.face(tri, null, tri.map((p) => [dot(p, flat), p[1]]));
  });
  return tris;
}

// ---- outlines near the ground ----

// The tower's outline at a height, as [x, z] going clockwise seen from above.
function outline(y) {
  return CREASES.map((c) => { const p = at(c, y); return [p[0], p[2]]; });
}

// The same outline pulled in (or pushed out, with a negative amount).
function inset(ring, by) {
  const n = ring.length;
  // inward is to the right of each edge for our clockwise-from-above order
  const inward = ring.map((p, i) => {
    const q = ring[(i + 1) % n];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
  });
  return ring.map((p, i) => {
    const a = inward[(i + n - 1) % n], c = inward[i];
    const k = by / Math.max(0.4, 1 + a[0] * c[0] + a[1] * c[1]);
    return [p[0] + (a[0] + c[0]) * k, p[1] + (a[1] + c[1]) * k];
  });
}

// An upright wall from a to b, seen from the side that out points to. u runs in metres.
function wall(b, a, c, y0, y1, out, u0 = 0) {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  toward(b, [[a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]], out,
    [[u0, y0], [u0 + l, y0], [u0 + l, y1], [u0, y1]]);
  return u0 + l;
}

// The frame of one edge of a clockwise ring: where it starts, its direction, its length, the way out.
function edge(a, c, clockwise = true) {
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const t = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  const o = clockwise ? [t[1], -t[0]] : [-t[1], t[0]];
  // a point on this edge: s metres along it, d metres out, at height y
  const p = (s, y, d = 0) => [a[0] + t[0] * s + o[0] * d, y, a[1] + t[1] * s + o[1] * d];
  return { l, t, o, p, out: [o[0], 0, o[1]] };
}

// A block standing on an edge: s0..s1 along it, d0..d1 out from it.
function block(b, e, s0, s1, y0, y1, d0, d1, sides = 'ofblr t') {
  const q = (s, y, d) => e.p(s, y, d);
  const side = [e.t[0], 0, e.t[1]];
  if (sides.includes('f')) toward(b, [q(s0, y0, d1), q(s1, y0, d1), q(s1, y1, d1), q(s0, y1, d1)], e.out);
  if (sides.includes('b')) toward(b, [q(s0, y0, d0), q(s1, y0, d0), q(s1, y1, d0), q(s0, y1, d0)], [-e.o[0], 0, -e.o[1]]);
  if (sides.includes('t')) toward(b, [q(s0, y1, d0), q(s1, y1, d0), q(s1, y1, d1), q(s0, y1, d1)], [0, 1, 0]);
  if (sides.includes('o')) toward(b, [q(s0, y0, d0), q(s1, y0, d0), q(s1, y0, d1), q(s0, y0, d1)], [0, -1, 0]);
  if (sides.includes('l')) toward(b, [q(s0, y0, d0), q(s0, y0, d1), q(s0, y1, d1), q(s0, y1, d0)], [-side[0], 0, -side[2]]);
  if (sides.includes('r')) toward(b, [q(s1, y0, d0), q(s1, y0, d1), q(s1, y1, d1), q(s1, y1, d0)], side);
}

// A flat polygon given as [x, z], with its height from a function.
function lid(b, ring, height) {
  for (const tri of triangles(ring)) {
    const pts = tri.map((i) => [ring[i][0], height(...ring[i]), ring[i][1]]);
    toward(b, pts, [0, 1, 0]);
  }
}

// ---- the foot of the tower ----

// The glass lobby, 15 m high, set back under the overhanging tower.
function lobby(b) {
  const out = outline(LOBBY_TOP), in1 = inset(out, 1.6), lip = inset(out, -0.35);
  let u = 0;
  for (let i = 0; i < out.length; i++) {
    const j = (i + 1) % out.length;
    const e = edge(out[i], out[j]);
    b.use(0x3d5360, LOBBY, { night: 0.1 });
    u = wall(b, in1[i], in1[j], -2, 15, e.out, u);
    // the steel belt between lobby and tower, and the lit ceiling under it
    b.use(STEEL, KIND.panel, { night: 0.15 });
    wall(b, lip[i], lip[j], 14.7, 16.25, e.out);
    toward(b, [[lip[i][0], 16.25, lip[i][1]], [lip[j][0], 16.25, lip[j][1]], [out[j][0], 16.02, out[j][1]], [out[i][0], 16.02, out[i][1]]], [0, 1, 0]);
    b.use(0x9a978e, KIND.panel, { night: 0.55 });
    toward(b, [[lip[i][0], 14.7, lip[i][1]], [lip[j][0], 14.7, lip[j][1]], [in1[j][0], 15, in1[j][1]], [in1[i][0], 15, in1[i][1]]], [0, -1, 0]);
    // granite kerb and steel fins along the glass
    const f = edge(in1[i], in1[j]);
    b.use(GRANITE, KIND.tile);
    block(b, f, -0.1, f.l + 0.1, -1, 0.45, 0, 0.28, 'flrt');
    b.use(STEEL_DARK, KIND.steel);
    const bays = Math.max(1, Math.round(f.l / 4));
    for (let k = 1; k < bays; k++) block(b, f, (f.l * k) / bays - 0.07, (f.l * k) / bays + 0.07, 0.45, 14.9, 0, 0.32, 'flr');
    b.use(STEEL, KIND.steel);
    block(b, f, 0, f.l, 7.6, 7.85, 0, 0.18, 'fto');
  }
  columns(b, out);
}

// Slim steel columns under the corners of the tower, leaning a little.
const COLUMN_AT = [0, 2, 3, 5, 8, 10, 12, 13];

function columnSpots() {
  const top = inset(outline(LOBBY_TOP), 0.7), foot = inset(outline(0), 0.7);
  return COLUMN_AT.map((i) => ({ foot: foot[i], top: top[i] }));
}

function columns(b) {
  for (const { foot, top } of columnSpots()) {
    b.use(STEEL, KIND.steel, { night: 0.25 });
    b.tube([foot[0], -1, foot[1]], [top[0], 14.95, top[1]], 0.55, 0.45, 12, false);
    b.use(GRANITE, KIND.tile);
    b.tube([foot[0], -1, foot[1]], [foot[0], 0.7, foot[1]], 0.8, 0.8, 12);
  }
}

// A doorway in the lobby glass: steel portal, glass doors with frames and handles.
function doors(b, e, s, wide = 7.2) {
  b.use(STEEL_DARK, KIND.steel);
  block(b, e, s - wide / 2 - 0.3, s - wide / 2, 0, 3.4, 0, 0.6, 'flrt');
  block(b, e, s + wide / 2, s + wide / 2 + 0.3, 0, 3.4, 0, 0.6, 'flrt');
  block(b, e, s - wide / 2 - 0.3, s + wide / 2 + 0.3, 3.0, 3.4, 0, 0.6, 'flrto');
  b.use(0x22343c, KIND.glass, { night: 0.7 });
  block(b, e, s - wide / 2, s + wide / 2, 0.12, 3.0, 0, 0.36, 'f');
  const leaves = Math.round(wide / 1.2);
  b.use(STEEL, KIND.steel);
  for (let i = 0; i <= leaves; i++) {
    const x = s - wide / 2 + (wide * i) / leaves;
    block(b, e, x - 0.04, x + 0.04, 0.12, 3.0, 0.36, 0.42, 'flr');
  }
  for (let i = 0; i < leaves; i++) {
    const x = s - wide / 2 + (wide * (i + 0.5)) / leaves + (i % 2 ? -0.3 : 0.3);
    block(b, e, x - 0.025, x + 0.025, 0.85, 1.55, 0.44, 0.52, 'flr');
  }
  b.use(GRANITE, KIND.tile);
  block(b, e, s - wide / 2 - 0.6, s + wide / 2 + 0.6, -0.5, 0.14, 0, 1.6, 'flrt');
}

// A folded roof over an entrance: flat triangles going up and down, like folded paper.
function canopy(b, e, mid, wide, deep) {
  const folds = 8, step = wide / folds;
  const point = (i, outer) => {
    const up = i % 2 === 0;
    const y = outer ? (up ? 9.4 : 7.0) : (up ? 7.9 : 7.3);
    const s = mid - wide / 2 + step * i + (outer ? (i - folds / 2) * 0.35 : 0);
    const d = outer ? deep + (up ? 1.6 : -0.4) : 0;
    return e.p(s, y, d);
  };
  const low = (p) => [p[0], p[1] - 0.32, p[2]];
  for (let i = 0; i < folds; i++) {
    const a = point(i, false), c = point(i + 1, false), d = point(i + 1, true), f = point(i, true);
    for (const tri of [[a, c, d], [a, d, f]]) {
      b.use(0xd2d0c8, KIND.panel);
      toward(b, tri, [0, 1, 0]);
      b.use(0xb9ab92, KIND.ribs, { night: 0.75 });
      toward(b, tri.map(low), [0, -1, 0]);
    }
    b.use(STEEL, KIND.steel, { night: 0.2 });
    toward(b, [low(f), low(d), d, f], e.out);
    b.beam(f, d, 0.16, 0.2);
  }
  b.use(STEEL, KIND.steel);
  const side = [e.t[0], 0, e.t[1]];
  for (const [i, k] of [[0, -1], [folds, 1]]) {
    const a = point(i, false), f = point(i, true);
    toward(b, [low(a), low(f), f, a], [side[0] * k, 0, side[2] * k]);
  }
}

// Where the V-shaped posts of a canopy stand.
const posts = (e, mid, wide, deep) => [-1, 1].map((k) => ({
  foot: e.p(mid + k * wide * 0.3, 0, deep - 1.5),
  tops: [-1, 1].map((j) => e.p(mid + k * wide * 0.3 + j * 2.6, 7.0, deep - 0.6)),
}));

// The two entrances: on the south and on the west side of the lobby.
function entrances() {
  const ring = inset(outline(LOBBY_TOP), 1.6);
  const south = edge(ring[8], ring[12]);
  const west = edge(ring[12], ring[0]);
  return [
    { e: south, mid: south.l * 0.5, wide: 22, deep: 11 },
    { e: west, mid: west.l * 0.48, wide: 18, deep: 9 },
  ];
}

function porches(b) {
  for (const { e, mid, wide, deep } of entrances()) {
    canopy(b, e, mid, wide, deep);
    doors(b, e, mid);
    for (const { foot, tops } of posts(e, mid, wide, deep)) {
      b.use(STEEL, KIND.steel, { night: 0.2 });
      for (const top of tops) b.tube([foot[0], -0.5, foot[2]], top, 0.2, 0.14, 8, false);
      b.use(GRANITE, KIND.tile);
      b.tube([foot[0], -0.5, foot[2]], [foot[0], 0.55, foot[2]], 0.45, 0.45, 8);
    }
  }
}

// ---- the podium ----

// Three floors of glass between stone piers, with planting on the roof.
function podium(b) {
  const n = PODIUM.length;
  const inner = insetAny(PODIUM, 0.55);
  for (let i = 0; i < n; i++) {
    const e = edge(PODIUM[i], PODIUM[(i + 1) % n]);
    const bays = Math.max(1, Math.round(e.l / 5.6));
    b.use(0x40586a, SHOP);
    wall(b, e.p(0, 0, -0.55).filter((_, k) => k !== 1), e.p(e.l, 0, -0.55).filter((_, k) => k !== 1), -2, 12.6, e.out);
    b.use(PALE, KIND.stone, { night: 0.12 });
    for (let k = 0; k <= bays; k++) {
      const s = Math.min(e.l - 0.45, Math.max(0.45, (e.l * k) / bays));
      block(b, e, s - 0.45, s + 0.45, -1.5, 12.6, -0.55, 0.12, 'flr');
    }
    // floor edges and the deep parapet
    b.use(0xbdb9ae, KIND.panel);
    for (const y of [4.6, 8.9]) block(b, e, 0, e.l, y, y + 0.55, -0.55, 0.35, 'fto');
    b.use(PALE, KIND.stone, { night: 0.1 });
    block(b, e, -0.2, e.l + 0.2, 12.6, 14.3, -0.55, 0.35, 'folr');
    b.use(STEEL_DARK, KIND.steel);
    block(b, e, 0, e.l, 14.3, 14.42, -0.6, 0.45, 'ftbo');
    // slim sun fins in front of the upper floors
    b.use(STEEL, KIND.steel);
    for (let s = 1.4; s < e.l - 0.6; s += 1.4) block(b, e, s - 0.04, s + 0.04, 9.6, 12.5, -0.5, 0.1, 'flr');
  }
  b.use(0x8d897f, KIND.concrete);
  lid(b, inner, () => 13.3);
  for (let i = 0; i < n; i++) {
    const e = edge(inner[i], inner[(i + 1) % n]);
    b.use(CONCRETE, KIND.concrete);
    wall(b, inner[i], inner[(i + 1) % n], 13.3, 14.3, [-e.o[0], 0, -e.o[1]]);
  }
  roofGarden(b);
  podiumDoors(b);
}

// [edge of the podium, bay along it]
const PODIUM_DOORS = [[7, 4], [7, 9], [3, 2]];

function podiumDoors(b) {
  for (const [i, bay] of PODIUM_DOORS) {
    const e = edge(PODIUM[i], PODIUM[(i + 1) % PODIUM.length]);
    const bays = Math.max(1, Math.round(e.l / 5.6)), s = (e.l * (bay + 0.5)) / bays;
    doors(b, e, s, 4.2);
    b.use(STEEL, KIND.panel, { night: 0.5 });
    block(b, e, s - 3, s + 3, 4.3, 4.6, 0, 2.8, 'flrto');
    b.use(STEEL_DARK, KIND.steel);
    for (const k of [-2.7, 2.7]) b.beam(e.p(s + k, 4.55, 2.5), e.p(s + k, 7.2, 0.15), 0.07);
  }
}

// inset() for a ring that may go either way round.
function insetAny(ring, by) {
  let area = 0;
  ring.forEach(([x, z], i) => { const [x2, z2] = ring[(i + 1) % ring.length]; area += x * z2 - x2 * z; });
  return inset(ring, area > 0 ? by : -by);
}

const ROOF_BEDS = [[6, -62, 16, -54], [28, -58, 44, -50], [34, -44, 46, -34], [30, -24, 40, -12], [-2, -50, 10, -44]];
const ROOF_PLANT = [[14, -46, 24, -40, 2.2], [32, -5, 38, 5, 1.8], [2, -68, 12, -65, 1.4]];

function roofGarden(b) {
  ROOF_BEDS.forEach(([x0, z0, x1, z1], i) => {
    b.use(PALE, KIND.stone).box(x0, x1, 13.3, 13.9, z0, z1, 'xXzZY');
    b.use(0x4f6436, KIND.cloth);
    for (let x = x0 + 1.4; x < x1 - 1; x += 2.6) bush(b, x, 14.1, (z0 + z1) / 2 + (hashNum(x * 3 + i) - 0.5) * (z1 - z0 - 3), 1.2 + hashNum(x + i) * 0.6);
  });
  for (const [x0, z0, x1, z1, h] of ROOF_PLANT) {
    b.use(0x9ca0a0, KIND.louver).box(x0, x1, 13.3, 13.3 + h, z0, z1, 'xXzZ');
    b.use(0x84888a, KIND.ribs).box(x0 - 0.2, x1 + 0.2, 13.3 + h, 13.5 + h, z0 - 0.2, z1 + 0.2);
  }
}

// ---- plaza, planting and street things ----

// Paving that follows the land, cut into small triangles.
const PAVED = 0.12; // so high lies the paving over the ground

function paving(b, ground) {
  const height = (p) => [p[0], ground(p[0], p[1]) + PAVED, p[1]];
  const half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const cut = (p, q, r, level) => {
    const long = Math.max(Math.hypot(p[0] - q[0], p[1] - q[1]), Math.hypot(q[0] - r[0], q[1] - r[1]), Math.hypot(r[0] - p[0], r[1] - p[1]));
    if (level > 0 && long > 24) {
      const a = half(p, q), c = half(q, r), d = half(r, p);
      cut(p, a, d, level - 1); cut(a, q, c, level - 1); cut(d, c, r, level - 1); cut(a, c, d, level - 1);
    } else toward(b, [height(p), height(q), height(r)], [0, 1, 0]);
  };
  b.use(0x96918a, PAVE, { night: 0.08 });
  for (const tri of triangles(PLAZA)) cut(...tri.map((i) => PLAZA[i]), 3);
  // a darker granite border round the edge
  b.use(0x6d6965, KIND.tile);
  for (let i = 0; i < PLAZA.length; i++) {
    const p = PLAZA[i], q = PLAZA[(i + 1) % PLAZA.length];
    const e = edge(p, q, false);
    const parts = Math.max(1, Math.round(e.l / 12));
    for (let k = 0; k < parts; k++) {
      const s0 = (e.l * k) / parts, s1 = (e.l * (k + 1)) / parts;
      const pt = (s, d) => { const v = e.p(s, 0, d); return [v[0], ground(v[0], v[2]) + 0.17, v[2]]; };
      toward(b, [pt(s0, 0), pt(s1, 0), pt(s1, -1), pt(s0, -1)], [0, 1, 0]);
    }
  }
}

// A bush or tree crown: a lumpy ball with soft light on it.
const BALLS = (() => {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
  const f = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  const rough = [], fine = [];
  const half = (p, q) => unit(p.map((x, k) => x + q[k]));
  for (let i = 0; i < f.length; i += 3) {
    const [p, q, r] = [v[f[i]], v[f[i + 1]], v[f[i + 2]]], a = half(p, q), c = half(q, r), d = half(r, p);
    rough.push(...p, ...q, ...r);
    fine.push(...p, ...a, ...d, ...a, ...q, ...c, ...d, ...c, ...r, ...a, ...c, ...d);
  }
  return [rough, fine];
})();

function bush(b, x, y, z, r, tall = 0.75, detail = 0) {
  const ball = BALLS[detail], pts = [], normals = [];
  for (let i = 0; i < ball.length; i += 3) {
    const v = [ball[i], ball[i + 1], ball[i + 2]];
    const k = r * (0.76 + hashNum(Math.round(v[0] * 70 + v[1] * 130 + v[2] * 190) * 0.013 + x + z) * 0.46);
    pts.push([x + v[0] * k, y + v[1] * k * tall, z + v[2] * k]);
    normals.push(unit([v[0], v[1] / tall + 0.25, v[2]]));
  }
  for (let i = 0; i < pts.length; i += 3) b.face(pts.slice(i, i + 3), normals.slice(i, i + 3));
}

function tree(b, x, y, z, size) {
  b.use(0x6b5a45, KIND.concrete).tube([x, y - 0.2, z], [x + 0.1, y + size * 1.1, z], 0.16 * size * 0.5 + 0.06, 0.08, 6, false);
  const green = [0x4d6233, 0x5a6e38, 0x44592f][Math.floor(hashNum(x * 5 + z) * 3)];
  b.use(green, KIND.cloth);
  bush(b, x, y + size * 1.35, z, size * 0.6, 0.7, 1);
  bush(b, x + size * 0.34, y + size * 1.12, z + size * 0.14, size * 0.42, 0.7, 1);
  bush(b, x - size * 0.3, y + size * 1.18, z - size * 0.2, size * 0.45, 0.7, 1);
  bush(b, x + size * 0.04, y + size * 1.72, z - size * 0.05, size * 0.38, 0.8, 1);
}

// Stone planters with trees: [x0, z0, x1, z1]
const PLANTERS = [[-52, 46, -44, 51], [-45, 72, -37, 77], [-27, 72, -18, 77], [-4, 60, 2, 69], [6, 42, 12, 51],
  [13, 26, 19, 35], [-42, 22, -37, 34], [-38, -2, -33, 10], [27, 24, 31, 28]];

function planters(b, ground) {
  PLANTERS.forEach(([x0, z0, x1, z1], i) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = ground(cx, cz);
    b.use(GRANITE, KIND.tile).box(x0, x1, y - 0.5, y + 0.55, z0, z1, 'xXzZ');
    // the stone lip, wide enough to sit on
    b.use(PALE, KIND.stone);
    b.box(x0 - 0.12, x1 + 0.12, y + 0.55, y + 0.68, z0 - 0.12, z0 + 0.45);
    b.box(x0 - 0.12, x1 + 0.12, y + 0.55, y + 0.68, z1 - 0.45, z1 + 0.12);
    b.box(x0 - 0.12, x0 + 0.45, y + 0.55, y + 0.68, z0 + 0.45, z1 - 0.45, 'xXyY');
    b.box(x1 - 0.45, x1 + 0.12, y + 0.55, y + 0.68, z0 + 0.45, z1 - 0.45, 'xXyY');
    b.use(SOIL, KIND.concrete).box(x0 + 0.45, x1 - 0.45, y + 0.4, y + 0.6, z0 + 0.45, z1 - 0.45, 'Y');
    b.use(0x56703a, KIND.cloth);
    for (let k = 0; k < 4; k++) {
      bush(b, mix(x0 + 1, x1 - 1, hashNum(i * 9 + k)), y + 0.75, mix(z0 + 1, z1 - 1, hashNum(i * 5 + k + 0.5)), 0.55 + hashNum(k + i) * 0.3);
    }
    const long = x1 - x0 > z1 - z0;
    for (const t of [0.28, 0.74]) {
      tree(b, long ? mix(x0, x1, t) : cx, y + 0.55, long ? cz : mix(z0, z1, t), 3.2 + hashNum(i * 3 + t * 7) * 1.4);
    }
  });
}

const LAMPS = [[-52, 66], [-35, 76], [-14, 70], [2, 52], [16, 40], [-40, 40], [-42, 8], [-30, 60], [-12, 52], [22, 30]];

function lamps(b, ground) {
  for (const [x, z] of LAMPS) {
    const y = ground(x, z);
    b.use(STEEL_DARK, KIND.steel).tube([x, y, z], [x, y + 4.6, z], 0.09, 0.06, 8, false);
    b.use(0xfff0d0, KIND.paint, { glow: 0.5 }).tube([x, y + 4.6, z], [x, y + 5.0, z], 0.2, 0.2, 8);
    b.use(STEEL_DARK, KIND.steel).tube([x, y + 5.0, z], [x, y + 5.08, z], 0.34, 0.3, 8);
  }
}

// Steel bollards along the street side of the plaza.
function bollards(b, ground) {
  const line = [[-70, 57], [-67, 64], [-45, 79.5], [-31, 84.5], [2, 88]];
  b.use(STEEL, KIND.steel);
  for (let i = 1; i < line.length; i++) {
    const e = edge(line[i - 1], line[i]);
    const n = Math.max(1, Math.floor(e.l / 2.4));
    for (let k = 0; k < n; k++) {
      const p = e.p((e.l * k) / n, 0);
      const y = ground(p[0], p[2]);
      b.tube([p[0], y - 0.1, p[2]], [p[0], y + 0.9, p[2]], 0.11, 0.11, 8);
    }
  }
}

// The name on a low stone wall, in letters of small blocks.
const LETTERS = {
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  N: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
};
const SIGN = { a: [-57, 57.5], c: [-44, 63.5] };

function sign(b, ground) {
  const e = edge(SIGN.c, SIGN.a); // looks south-west, towards the street
  // From the paving at its highest place along the wall: the ground rises, and the lower line would sink into it.
  const y = Math.max(...[0, 0.5, 1].map((k) => ground(SIGN.a[0] + (SIGN.c[0] - SIGN.a[0]) * k, SIGN.a[1] + (SIGN.c[1] - SIGN.a[1]) * k))) + PAVED;
  b.use(0x55514e, KIND.tile, { night: 0.12 });
  block(b, e, 0, e.l, y - 0.6, y + 1.78, -0.6, 0, 'fblrt');
  b.use(PALE, KIND.stone);
  block(b, e, -0.2, e.l + 0.2, y + 1.78, y + 1.93, -0.8, 0.2, 'fblrto');
  b.use(0xd9d4c6, KIND.steel, { night: 0.7 });
  // Both names: the first large, the newer one smaller below it. top: of the letters above y, cell: the size of one of their blocks.
  for (const [text, top, cell] of [['MERDEKA 118', 1.66, 0.13], ['MENARA MERDEKA MAYBANK', 0.64, 0.074]]) {
    let s = (e.l - (text.length * 6 - 1) * cell) / 2;
    // e runs from right to left for someone reading, so count from the far end
    for (const letter of text) {
      (LETTERS[letter] ?? []).forEach((row, r) => {
        for (const run of row.matchAll(/1+/g)) {
          const from = e.l - s - (run.index + run[0].length) * cell, high = y + top - r * cell;
          block(b, e, from, from + run[0].length * cell, high - cell, high, 0, 0.07, 'flrto');
        }
      });
      s += 6 * cell;
    }
  }
}

// ---- the needle ----

// [height, radius] of the many-sided needle.
const NEEDLE = [[556, 1.4], [574, 4.5], [592, 4.1], [614, 3.6], [636, 2.9], [654, 1.95], [667, 1.1], [TIP - 1, 0.25]];

const needleRadius = (y) => {
  let i = 1;
  while (i < NEEDLE.length - 1 && NEEDLE[i][0] < y) i++;
  const [y0, r0] = NEEDLE[i - 1], [y1, r1] = NEEDLE[i];
  return mix(r0, r1, (y - y0) / (y1 - y0));
};

const round = (y, r, sides) => Array.from({ length: sides }, (_, i) => {
  const a = (i / sides) * Math.PI * 2;
  return [SPIRE_X + Math.cos(a) * r, y, SPIRE_Z + Math.sin(a) * r];
});

function needle(b, sides, detail) {
  for (let k = 1; k < NEEDLE.length; k++) {
    const [y0, r0] = NEEDLE[k - 1], [y1, r1] = NEEDLE[k];
    const low = round(y0, r0, sides), high = round(y1, r1, sides);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      b.use(i % 2 ? 0x9fb0bd : 0xc2c9ce, SPIRE);
      const c = (Math.PI * 2 * r0) / sides;
      b.face([low[j], low[i], high[i], high[j]], null, [[(i + 1) * c, y0], [i * c, y0], [i * c, y1], [(i + 1) * c, y1]]);
      // lines of light up every second edge (every edge of the six-sided far one)
      if (detail && i % 2) continue;
      b.use(STEEL, LINE);
      const out = unit([low[i][0] - SPIRE_X, 0, low[i][2] - SPIRE_Z]);
      if (detail) b.beam(add(low[i], out, 0.04), add(high[i], out, 0.04), Math.max(0.12, r1 * 0.14));
      else {
        const side = [-out[2], 0, out[0]];
        toward(b, [add(add(low[i], out, 0.3), side, -0.4), add(add(low[i], out, 0.3), side, 0.4),
          add(add(high[i], out, 0.3), side, 0.2), add(add(high[i], out, 0.3), side, -0.2)], out);
      }
    }
  }
  // collars round the needle
  for (const y of detail ? [582, 592, 603, 614, 625, 636, 645, 654, 661, 667] : [614, 654]) {
    const r = needleRadius(y) + 0.22;
    b.use(STEEL, LINE).tube([SPIRE_X, y - 0.35, SPIRE_Z], [SPIRE_X, y + 0.35, SPIRE_Z], r, r, sides, detail);
  }
  b.use(STEEL, KIND.steel).tube([SPIRE_X, TIP - 1.4, SPIRE_Z], [SPIRE_X, TIP - 0.4, SPIRE_Z], 0.2, 0.12, 6);
  b.use(0xff4030, KIND.paint, { glow: 0.8 }).tube([SPIRE_X, TIP - 0.4, SPIRE_Z], [SPIRE_X, TIP, SPIRE_Z], 0.22, 0.05, 6);
}

// ---- the model ----

export default {
  id: 'merdeka118',
  surfaces: ['tile', 'ribs', 'concrete', 'steel', 'panel', 'louver', 'glass', 'cloth', 'paint', 'stone'],

  near(b, { ground }) {
    const tris = skin(b);
    b.use(EDGE, LINE);
    for (const f of folds(tris)) ridge(b, f, 0.4, 0.24);
    needle(b, 12, true);
    lobby(b);
    porches(b);
    podium(b);
    paving(b, ground);
    planters(b, ground);
    lamps(b, ground);
    bollards(b, ground);
    sign(b, ground);
  },

  far(b) {
    const tris = skin(b);
    b.use(STEEL, LINE);
    // one flat strip per fold is enough from kilometres away
    for (const { p, q, sides } of folds(tris)) {
      const n = unit(sides.reduce((s, f) => add(s, f.n), [0, 0, 0]));
      const side = unit(crossV(n, sub(q, p)));
      const lift = (v, k) => add(add(v, side, k), n, 0.5);
      toward(b, [lift(p, -0.45), lift(q, -0.45), lift(q, 0.45), lift(p, 0.45)], n);
    }
    needle(b, 6, false);
    const out = outline(LOBBY_TOP);
    for (let i = 0; i < out.length; i++) {
      const p = out[i], q = out[(i + 1) % out.length];
      b.use(0x3d5360, LOBBY, { night: 0.1 });
      wall(b, p, q, -2, LOBBY_TOP, edge(p, q).out);
    }
    for (let i = 0; i < PODIUM.length; i++) {
      const p = PODIUM[i], q = PODIUM[(i + 1) % PODIUM.length];
      b.use(0x8f918c, SHOP);
      wall(b, p, q, -2, 12.6, edge(p, q).out);
      b.use(PALE, KIND.stone);
      wall(b, p, q, 12.6, 14.3, edge(p, q).out);
    }
    b.use(0x8d897f, KIND.concrete);
    lid(b, PODIUM, () => 14.3);
  },

  solids({ wall, floor, ground }) {
    wall(inset(outline(LOBBY_TOP), 1.3), -3, 16);
    wall(PODIUM, -3, 14.3);
    const ring = (x, z, r) => wall([[x - r, z], [x, z - r], [x + r, z], [x, z + r]], -3, 5);
    for (const { foot } of columnSpots()) ring(foot[0], foot[1], 0.7);
    for (const { e, mid, wide, deep } of entrances()) {
      for (const { foot } of posts(e, mid, wide, deep)) ring(foot[0], foot[2], 0.45);
    }
    for (const [x0, z0, x1, z1] of PLANTERS) {
      const y = ground((x0 + x1) / 2, (z0 + z1) / 2);
      wall([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y - 1, y + 0.68);
      floor([[x0, y + 0.68, z0], [x1, y + 0.68, z0], [x1, y + 0.68, z1], [x0, y + 0.68, z1]]);
    }
    for (const [x, z] of LAMPS) ring(x, z, 0.15);
    const e = edge(SIGN.c, SIGN.a);
    const at2 = (s, d) => { const p = e.p(s, 0, d); return [p[0], p[2]]; };
    wall([at2(0, 0), at2(e.l, 0), at2(e.l, -0.6), at2(0, -0.6)], -3, 2);
  },

  paint: /* glsl */ `
  int own = int(vInfo.x + 0.5);
  vec2 w2 = max(fwidth(vM), 0.0004);
  if (own == 25) {
    // granite paving with big diamonds like the tower's, drawn in darker stone
    float pw = max(fwidth(at.x), fwidth(at.z));
    vec2 g = vec2(at.x + at.z, at.x - at.z) / 9.0, gw = vec2(pw * 2.0) / 9.0;
    float dark = max(band(g.x, 0.0, 0.07, gw.x), band(g.y, 0.0, 0.07, gw.y));
    vec2 t = vM / 0.9, tw = w2 / 0.9;
    float joint = 1.0 - band(t.x, 0.012, 1.0, tw.x) * band(t.y, 0.012, 1.0, tw.y);
    float grain = texture2D(uNoise, vM * 0.9).r, patch1 = texture2D(uNoise, vM * 0.03).b;
    diffuseColor.rgb = lin(vPaint.rgb) * (0.86 + 0.18 * grain + 0.2 * (patch1 - 0.5)) * (1.0 - 0.45 * dark) * (1.0 - 0.3 * joint);
    gloss = 0.18;
  }
  if (own >= 20 && own <= 24) {
    vec2 w = max(fwidth(vM), 0.0004);
    vec3 base = lin(vPaint.rgb);
    vec3 dir = normalize(vFar);
    vec3 nw = normalize(transpose(mat3(viewMatrix)) * normalize(vNormal));
    vec3 r = reflect(dir, nw);
    // what the glass mirrors: the sky above, darker town and trees below
    vec3 sky = skyLight(vec3(r.x, max(r.y, 0.02), r.z));
    sky *= mix(0.4, 1.0, smoothstep(-0.12, 0.2, r.y));
    sky = mix(sky, vec3(dot(sky, vec3(0.3, 0.55, 0.15))), 0.3);
    float soft = textureLod(uNoise, vec2(atan(r.x, r.z) * 0.11, r.y * 0.2) + 0.21, 3.0).g;
    float sheen = 0.45 + 1.1 * smoothstep(0.3, 0.7, soft);
    if (own == 20) {
      // one floor is 4.2 m, one pane 1.5 m wide
      float fl = vM.y / 4.2, wf = w.y / 4.2, u = vM.x / 1.5, wu = w.x / 1.5;
      float far = smoothstep(0.35, 1.1, max(wf, wu));
      float slab = band(fl, 0.0, 0.085, wf);
      float spandrel = band(fl, 0.085, 0.27, wf);
      float mullion = band(u, 0.0, 0.055, wu);
      // songket: steel lines on both slants make diamonds, with a smaller diamond in every other one
      float d1 = (vM.y + vM.x * 1.9) / 33.6, d2 = (vM.y - vM.x * 1.9) / 33.6;
      float wd = (w.y + w.x * 1.9) / 33.6;
      float diag = max(band(d1, 0.0, 0.032, wd), band(d2, 0.0, 0.032, wd));
      float thin = max(band(d1 * 4.0, 0.0, 0.035, wd * 4.0), band(d2 * 4.0, 0.0, 0.035, wd * 4.0));
      float check = mod(floor(d1) + floor(d2), 2.0);
      vec2 q = abs(fract(vec2(d1, d2)) - 0.5);
      float motif = step(max(q.x, q.y), 0.25);
      float tone = 0.84 + 0.3 * check + (motif * 0.2) * (1.0 - 2.0 * check);
      float pane = mix(hash(vec3(floor(u), floor(fl), 3.0)), 0.5, far);
      vec3 glass = base * tone * (0.88 + 0.24 * pane) * 0.62;
      vec3 steel = lin(vec3(0.68, 0.72, 0.75));
      vec3 col = mix(glass, glass * 1.45, spandrel);
      col = mix(col, steel * 0.62, slab * 0.75);
      col = mix(col, steel * 0.5, mullion * 0.55);
      col = mix(col, steel * 0.75, thin * 0.35);
      col = mix(col, steel * 0.9, diag * 0.7);
      float metal = max(diag, slab * 0.6);
      diffuseColor.rgb = col;
      gloss = mix(0.72, 0.42, metal);
      glow += sky * sheen * (base * base * 2.6 + 0.02) * tone * (1.0 - 0.55 * metal) * (1.0 - 0.25 * spandrel - 0.2 * mullion);
      // night: offices lit here and there, and the lookout floors near the top all lit
      vec2 room = vec2(floor(vM.x / 4.5), floor(fl));
      float story = hash(vec3(floor(fl), 2.0, 9.0));
      float lit = mix(step(hash(vec3(room, 7.0)), 0.14 + 0.42 * step(0.78, story)), 0.07 + 0.12 * step(0.78, story), far);
      vec3 lamp = mix(vec3(1.0, 0.84, 0.6), vec3(0.82, 0.9, 1.0), mix(step(0.55, hash(vec3(room, 4.0))), 0.45, far));
      float lookout = once(vM.y, 504.0, 516.6, w.y);
      float window = (1.0 - slab) * (1.0 - spandrel) * (1.0 - mullion) * (1.0 - diag);
      glow += uNight * window * lamp * max(lit * 0.5, lookout * 0.55);
      glow += uNight * vec3(0.05, 0.09, 0.16) * (0.2 + 0.25 * check);
    } else if (own == 21) {
      // steel along the folds; at night thin lines of white light
      diffuseColor.rgb = base * (0.95 + 0.1 * soft);
      gloss = 0.5;
      glow += sky * base * 0.22;
      glow += uNight * vec3(0.82, 0.9, 1.0) * 1.0;
    } else if (own == 22) {
      // tall clear lobby glass on a fine frame, with floors and columns seen inside at night
      vec2 g = vec2(vM.x / 2.0, (vM.y - 0.45) / 4.75), gw = w / vec2(2.0, 4.75);
      float frame = max(band(g.x, 0.0, 0.035, gw.x), band(g.y, 0.0, 0.022, gw.y));
      float far = smoothstep(0.35, 1.2, max(gw.x, gw.y));
      float n = mix(hash(vec3(floor(g), 4.0)), 0.5, far);
      float inner = band(vM.x / 8.0, 0.0, 0.1, w.x / 8.0);
      float shade = textureLod(uNoise, vec2(vM.x * 0.006, vM.y * 0.011), 2.0).g;
      vec3 pane = base * (0.45 + 0.35 * n + 0.5 * shade) * (1.0 - 0.3 * inner);
      // inside: floor edges, round columns, a darker ceiling under each floor
      float up = fract((vM.y - 0.4) / 7.4), uw = w.y / 7.4;
      pane *= 1.0 - 0.45 * band(up, 0.62, 0.9, uw);
      pane = mix(pane, lin(vec3(0.55, 0.53, 0.48)), 0.4 * band(up, 0.9, 0.97, uw) + 0.22 * inner);
      pane = mix(pane, lin(vec3(0.36, 0.33, 0.28)), 0.35 * (1.0 - smoothstep(0.02, 0.45, vM.y / 7.4)));
      diffuseColor.rgb = mix(pane, lin(vec3(0.62, 0.65, 0.67)), frame);
      gloss = mix(0.75, 0.4, frame);
      glow += sky * sheen * 0.09 * (1.0 - frame);
      // inside at night: two tall floors with downlights, a stone core, columns, an escalator
      float storey = fract((vM.y - 0.4) / 7.4), sw = w.y / 7.4;
      float ceiling = smoothstep(0.55, 0.9, storey) * (1.0 - step(0.9, storey));
      float slabEdge = band(storey, 0.9, 1.0, sw);
      vec2 spot = vec2(fract(vM.x / 2.4) - 0.5, (storey - 0.82) * 7.4 / 2.4);
      float lamps = mix((1.0 - smoothstep(0.03, 0.1, length(spot))), 0.02, far);
      float core = smoothstep(0.55, 0.62, texture2D(uNoise, vec2(floor(vM.x / 6.0) * 0.137, 0.4)).g);
      float stone = core * (1.0 - step(0.55, storey)) * (0.75 + 0.25 * band(vM.x / 1.2, 0.0, 0.93, w.x / 1.2));
      float rise = fract(vM.x / 26.0) * 26.0 - 6.0;
      float climb = vM.y - 0.45 - clamp(rise, 0.0, 12.6) * 0.585, run = step(0.0, rise) * step(rise, 12.6);
      float stair = once(climb, -0.5, 0.35, w.y) * run, hand = once(climb, 0.85, 0.93, w.y) * run;
      float rail = band(fract((vM.y - 0.4) / 7.4) * 7.4, 0.95, 1.05, w.y) * step(7.4, vM.y);
      vec3 warmth = vec3(1.0, 0.78, 0.5);
      vec3 room = warmth * (0.035 + 0.1 * ceiling + 0.2 * stone + 0.08 * (1.0 - smoothstep(0.0, 0.16, storey)));
      room += warmth * (0.5 * slabEdge + 1.6 * lamps + 0.12 * rail);
      room *= (1.0 - 0.85 * inner) * (1.0 - 0.5 * stair);
      room += warmth * 0.3 * hand;
      glow += uNight * (1.0 - frame) * room * (0.8 + 0.4 * n);
    } else if (own == 23) {
      // shop windows of the podium, three floors
      vec2 g = vec2(vM.x / 1.4, vM.y / 4.45), gw = w / vec2(1.4, 4.45);
      float frame = max(band(g.x, 0.0, 0.05, gw.x), band(g.y, 0.0, 0.03, gw.y));
      float far = smoothstep(0.35, 1.2, max(gw.x, gw.y));
      vec2 bay = vec2(floor(vM.x / 5.6), floor(g.y));
      float n = mix(hash(vec3(bay, 6.0)), 0.5, far);
      float inside = texture2D(uNoise, vec2(vM.x * 0.09, vM.y * 0.07)).g;
      vec3 pane = base * (0.35 + 0.35 * n + 0.6 * inside);
      diffuseColor.rgb = mix(pane, lin(vec3(0.5, 0.52, 0.53)), frame);
      gloss = mix(0.7, 0.3, frame);
      glow += sky * sheen * 0.05 * (1.0 - frame);
      float up = fract(g.y);
      vec3 lamp = mix(vec3(1.0, 0.76, 0.46), vec3(0.95, 0.95, 1.0), step(0.7, n));
      float ceiling = 0.2 + 0.5 * smoothstep(0.62, 0.9, up) + 0.3 * inside;
      glow += uNight * (1.0 - frame) * lamp * ceiling * mix(step(0.2, n), 0.8, far) * 0.55;
    } else {
      // the needle: glass and steel rings below, plain steel at the top
      float ringH = band(vM.y / 4.2, 0.0, 0.14, w.y / 4.2);
      float solid = smoothstep(625.0, 634.0, vM.y);
      float bw = (w.y + w.x * 2.4) / 8.4;
      float brace = max(band((vM.y + vM.x * 2.4) / 8.4, 0.0, 0.07, bw), band((vM.y - vM.x * 2.4) / 8.4, 0.0, 0.07, bw));
      vec3 pane = lin(vec3(0.36, 0.46, 0.55)) * (0.8 + 0.4 * soft);
      vec3 col = mix(pane, base, max(max(ringH, brace), solid));
      diffuseColor.rgb = col;
      gloss = 0.6;
      glow += sky * sheen * col * 0.45;
      glow += uNight * vec3(0.55, 0.68, 0.9) * (0.035 + 0.08 * max(ringH, brace));
    }
  }
  `,
};
