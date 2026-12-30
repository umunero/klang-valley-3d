// National Mosque (Masjid Negara, 1965). A white marble platform with verandas on thin columns,
// the prayer hall under a blue-green folded roof shaped like a half-open umbrella (16 points),
// 48 small folded roofs, the 73 m minaret in a long pool, the main hall with its zigzag roof and
// the Heroes' Mausoleum under a seven-fold roof. Plans come from OpenStreetMap.

import { KIND } from '../world/build.js';

// Everything is drawn in the building's own frame: u metres towards east-south-east, s metres
// towards south-south-west (the whole mosque is turned 22.4 degrees, so its back faces Mecca).
const C = 0.9245, S = 0.3811;
const move = (u, y, s) => [u * C - s * S, y, u * S + s * C];
const place = (u, s) => [u * C - s * S, u * S + s * C];

// Own surfaces (see paint below).
const MARBLE = 20, WHITE = 21, ROOF = 22, JALI = 23, STAINED = 24, HALL = 25, WAFFLE = 26,
  SHAFT = 27, LOWER = 28, COLONNADE = 29, DECK = 30;

const COL = {
  white: 0xe2dfd5, marble: 0xc6c3bb, stone: 0xbdb8ac, roof: 0x2c6474, ridge: 0xc3d0cc,
  dome: 0x457b84, glass: 0x2b557a, water: 0x2e5a5e, rim: 0xc9c5b8, gold: 0xb59a58,
  dark: 0x3b4042, wood: 0x57402e, steel: 0xaeb4b8, lamp: 0xefe0b8, spray: 0xbcd3d6,
};

const F = 4.6; // the main floor, the ground at the east side is well below it
const H = F + 5.4; // underside of the veranda roof
const TOP = H + 0.9; // top of the veranda roof
const LOW_H = F + 3.9; // underside of the walkway roofs

// The platform, clockwise on the plan, without the bridge over the pool.
const PLATFORM = [
  [-81.8, 60.4], [-81.8, 46.5], [-48.5, 46.5], [-48.5, 35], [-58, 35], [-58, -39.5], [-18.5, -39.5],
  [-18.5, -85.5], [-5, -85.5], [-5, -65], [29, -65], [29, -86], [42.3, -86], [42.3, -38], [55.5, -38],
  [55.5, 35], [42.2, 35], [42.2, 47.4], [70.4, 47.4], [70.4, 59.3], [44.5, 59.3], [44.5, 90],
  [29.7, 90], [29.7, 35], [-34.3, 35], [-34.3, 90], [-48.5, 90], [-48.5, 60.4],
];
// Floors as rectangles [u0, u1, s0, s1].
const MAIN = [[-58, -18.5, -39.5, 35], [-18.5, 42.3, -65, 35], [42.3, 55.5, -38, 35]];
const WALKS = [
  [-18.5, -5, -85.5, -65], [29, 42.3, -86, -65], [-48.5, -34.3, 35, 90], [29.7, 42.2, 35, 47.4],
  [29.7, 44.5, 47.4, 90], [-81.8, -48.5, 46.5, 60.4], [44.5, 70.4, 47.4, 59.3], [-34.3, 29.7, 47.4, 60.2],
];
// Outline of the veranda roof.
const MAINROOF = [[-58, -39.5], [-18.5, -39.5], [-18.5, -65], [42.3, -65], [42.3, -38], [55.5, -38], [55.5, 35], [-58, 35]];

// The prayer hall and the big roof above it.
const CU = -20, CS = -4, HALF = 22.5;
const FOLDS = 16, TIP = 33, VAL = 27.8, DRUM = 24.2, APEX = 34, TIPY = 22, VALY = 16.4, THICK = 0.6;
// Angle at the top between a ridge and a valley, for the paint of the roof.
const VALLEY_TAN = (() => {
  const a = Math.PI / FOLDS, r = [TIP, TIPY - APEX, 0], v = [VAL * Math.cos(a), VALY - APEX, VAL * Math.sin(a)];
  const dot = r[0] * v[0] + r[1] * v[1] + r[2] * v[2];
  return Math.tan(Math.acos(dot / Math.hypot(...r) / Math.hypot(...v)));
})();

const MINARET = [18.5, 41.2];
const TOMB = [-110.7, 52.4];
// Column grid of the verandas. The marble floor has darker lines on the same grid.
const GRID = { u0: -57.4, du: 4.89, s0: 34.4, ds: 4.93 };

// Openings in the edge of the platform (stairs, bridge, walkways): [u0, u1, s0, s1].
const OPEN = [
  [55, 56, -6.5, 3.5], [31, 43, 89.5, 90.5], [-47, -36, 89.5, 90.5], [30.2, 41, -86.5, -85.5],
  [-17.2, -6.4, -86, -85], [-58.5, -57.5, 4, 18], [-82.3, -81.3, 47.8, 57.6], [-34.8, -33.8, 47.4, 60.2],
  [29.2, 30.2, 47.4, 60.2], [44, 45, 47.4, 59.3], [-49, -48, 46.5, 60.4], [42, 43, 36, 46],
];

// Stairs: middle of the top edge, way down, half width.
const STAIRS = [
  { at: [55.5, -1.5], dir: [1, 0], half: 5 },
  { at: [37, 90], dir: [0, 1], half: 6 },
  { at: [-41.5, 90], dir: [0, 1], half: 5.5 },
  { at: [35.6, -86], dir: [0, -1], half: 5.4 },
  { at: [-11.8, -85.5], dir: [0, -1], half: 5.4 },
  { at: [-58, 11], dir: [-1, 0], half: 7 },
];

const POOLS = [
  // the long pool of the minaret, partly under the platform
  { water: [[-34.3, 14, 33, 47.4], [23, 29.7, 33, 47.4]], edge: [[[-34.3, 47.4], [14, 47.4]], [[23, 47.4], [29.7, 47.4]]], level: 3.4, jets: [[-28, 41], [-21, 41], [-14, 41], [-7, 41], [0, 41], [7, 41], [26.3, 41]] },
  { water: [[55.5, 68, 4, 47.4], [42.2, 55.5, 33, 47.4]], edge: [[[68, 4], [55.9, 4]], [[68, 47.4], [68, 4]], [[42.2, 47.4], [68, 47.4]]], level: -0.4, jets: [[61.8, 10], [61.8, 17], [61.8, 24], [61.8, 31], [61.8, 38], [52, 41], [46, 41]] },
  { water: [[42.3, 68, -49.7, -38], [55.5, 68, -38, -7]], edge: [[[42.3, -38], [42.3, -49.7]], [[42.3, -49.7], [68, -49.7]], [[68, -49.7], [68, -7]], [[68, -7], [55.9, -7]]], level: -1.4, jets: [[48, -44], [55, -44], [61.8, -44], [61.8, -36], [61.8, -29], [61.8, -22], [61.8, -15]] },
  { water: [[66.4, 75, 63.3, 88]], edge: [[[66.4, 63.3], [75, 63.3]], [[75, 63.3], [75, 88]], [[75, 88], [66.4, 88]], [[66.4, 88], [66.4, 63.3]]], level: 0.3, jets: [[70.7, 69], [70.7, 76], [70.7, 83]] },
  { water: [[83, 97.2, -5.4, -0.8]], edge: [[[83, -5.4], [97.2, -5.4]], [[97.2, -5.4], [97.2, -0.8]], [[97.2, -0.8], [83, -0.8]], [[83, -0.8], [83, -5.4]]], level: -3.2, jets: [[86.5, -3.1], [90, -3.1], [93.5, -3.1]] },
];

// ---------- small helpers ----------

const newell = (p) => {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], c = p[(i + 1) % p.length];
    x += (a[1] - c[1]) * (a[2] + c[2]);
    y += (a[2] - c[2]) * (a[0] + c[0]);
    z += (a[0] - c[0]) * (a[1] + c[1]);
  }
  return [x, y, z];
};

// A flat piece that looks the way `to` points, whatever order the corners are given in.
function sheet(b, pts, to, uvs = null) {
  const n = newell(pts);
  const back = n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0;
  b.face(back ? [...pts].reverse() : pts, null, uvs && back ? [...uvs].reverse() : uvs);
}
const level = (b, u0, u1, s0, s1, y, up = 1) => sheet(b, [[u0, y, s0], [u1, y, s0], [u1, y, s1], [u0, y, s1]], [0, up, 0]);
const upright = (b, p, q, y0, y1, to) => sheet(b, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [to[0], 0, to[1]]);

// The edges of a closed plan outline with the direction out of it.
function edges(poly) {
  let area = 0;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    area += p[0] * q[1] - q[0] * p[1];
  });
  const way = area > 0 ? 1 : -1;
  return poly.map((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const dir = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    return { p, q, len, dir, out: [dir[1] * way, -dir[0] * way] };
  });
}

// An outline moved outwards by d (only for outlines with square corners).
function grown(poly, d) {
  const list = edges(poly);
  return poly.map((p, i) => {
    const a = list[(i + list.length - 1) % list.length].out, c = list[i].out;
    return [p[0] + (a[0] + c[0]) * d, p[1] + (a[1] + c[1]) * d];
  });
}

const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const around = (u, s, r, a) => [u + r * Math.cos(a), s + r * Math.sin(a)];

// The parts of an edge that stay after the openings are cut out, as [from, to] distances.
function solidParts(e) {
  let parts = [[0, e.len]];
  for (const [u0, u1, s0, s1] of OPEN) {
    const inside = (t) => {
      const u = e.p[0] + e.dir[0] * t, s = e.p[1] + e.dir[1] * t;
      return u >= u0 && u <= u1 && s >= s0 && s <= s1;
    };
    let a = null, z = null;
    for (let t = 0; t <= e.len + 0.01; t += 0.1) {
      if (!inside(t)) continue;
      a ??= t;
      z = t;
    }
    if (a === null) continue;
    parts = parts.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, z), q]]).filter(([p, q]) => q - p > 0.3);
  }
  return parts;
}

// Where stairs reach the ground.
function stairFoot({ at, dir }, gnd) {
  let y = gnd(at[0], at[1]), len = 0;
  for (let i = 0; i < 6; i++) {
    len = Math.max(0.6, (F - y) * 1.7);
    y = Math.min(F - 0.3, gnd(at[0] + dir[0] * len, at[1] + dir[1] * len));
  }
  return { len: Math.max(0.6, (F - y) * 1.7), y };
}

// ---------- floors, lower storey, railings ----------

function floors(b) {
  b.use(COL.marble, MARBLE, { night: 0.22 });
  for (const [u0, u1, s0, s1] of [...MAIN, ...WALKS]) level(b, u0, u1, s0, s1, F);
}

// The white edge of the floor slab, and under it a recessed wall behind thin columns.
function lowerStorey(b, gnd, detail) {
  const list = edges(PLATFORM), inner = grown(PLATFORM, -2.2);
  list.forEach((e, i) => {
    const a = inner[i], z = inner[(i + 1) % inner.length];
    b.use(COL.white, WHITE, { night: 0.18 });
    upright(b, e.p, e.q, F - 0.75, F + 0.02, e.out);
    const low = Math.min(gnd(...e.p), gnd(...e.q), gnd(...lerp(e.p, e.q, 0.5))) - 2;
    // seen from far off the thin columns are painted on the wall
    b.use(COL.stone, LOWER, { night: 0.15, tint: detail === 'near' ? 0 : 1 });
    upright(b, a, z, Math.min(low, F - 3), F - 0.75, e.out);
    b.use(COL.white, WHITE);
    sheet(b, [[e.p[0], F - 0.75, e.p[1]], [e.q[0], F - 0.75, e.q[1]], [z[0], F - 0.75, z[1]], [a[0], F - 0.75, a[1]]], [0, -1, 0]);
    if (detail !== 'near') return;
    const n = Math.max(1, Math.round(e.len / 4.9));
    for (let k = 0; k <= n; k++) {
      const p = lerp(e.p, e.q, k / n);
      const u = p[0] - e.out[0] * 0.4, s = p[1] - e.out[1] * 0.4, g = gnd(u, s);
      if (g > F - 1.3) continue;
      b.use(COL.white, WHITE, { night: 0.45 }).box(u - 0.27, u + 0.27, g - 1, F - 0.75, s - 0.27, s + 0.27, 'xXzZ');
      b.use(COL.dark, KIND.tile).box(u - 0.33, u + 0.33, g - 0.5, g + 0.45, s - 0.33, s + 0.33, 'xXzZY');
    }
  });
  // under the bridge over the pool
  b.use(COL.white, WHITE, { night: 0.2 });
  upright(b, [-34.3, 47.4], [29.7, 47.4], F - 0.75, F + 0.02, [0, -1]);
  upright(b, [-34.3, 60.2], [29.7, 60.2], F - 0.75, F + 0.02, [0, 1]);
  level(b, -34.3, 29.7, 47.4, 60.2, F - 0.75, -1);
  for (let u = -29.4; u < 29; u += 9.8) {
    for (const s of [48, 59.6]) b.use(COL.white, WHITE).box(u - 0.3, u + 0.3, gnd(u, s) - 2, F - 0.75, s - 0.3, s + 0.3, 'xXzZ');
  }
}

// A low pierced wall with a marble rail on top.
function parapet(b, p, q, out, y0 = F) {
  const dir = [(q[0] - p[0]), (q[1] - p[1])], len = Math.hypot(...dir);
  if (len < 0.2) return;
  const off = (pt, d) => [pt[0] + out[0] * d, pt[1] + out[1] * d];
  b.use(COL.white, JALI, { night: 0.4 });
  upright(b, off(p, -0.1), off(q, -0.1), y0, y0 + 0.98, out);
  upright(b, off(p, -0.24), off(q, -0.24), y0, y0 + 0.98, [-out[0], -out[1]]);
  b.use(COL.marble, KIND.tile, { night: 0.25 });
  const a = off(p, 0), c = off(q, -0.34);
  b.box(Math.min(a[0], c[0]), Math.max(a[0], c[0]), y0 + 0.98, y0 + 1.1, Math.min(a[1], c[1]), Math.max(a[1], c[1]));
}

function railings(b, gnd) {
  for (const e of edges(PLATFORM)) {
    for (const [from, to] of solidParts(e)) {
      const p = lerp(e.p, e.q, from / e.len), q = lerp(e.p, e.q, to / e.len);
      if (Math.min(gnd(...p), gnd(...q), gnd(...lerp(p, q, 0.5))) < F - 0.9) parapet(b, p, q, e.out);
    }
  }
  parapet(b, [-34.3, 47.4], [14, 47.4], [0, -1]);
  parapet(b, [14, 47.4], [29.7, 47.4], [0, -1]);
  parapet(b, [-34.3, 60.2], [29.7, 60.2], [0, 1]);
}

function stairs(b, gnd) {
  for (const st of STAIRS) {
    const { len, y } = stairFoot(st, gnd);
    const [du, ds] = st.dir, side = [-ds, du];
    const P = (d, w, h) => [st.at[0] + du * d + side[0] * w, h, st.at[1] + ds * d + side[1] * w];
    const n = Math.max(1, Math.round((F - y) / 0.165)), step = len / n, rise = (F - y) / n;
    for (let i = 0; i < n; i++) {
      const top = F - rise * (i + 1), d0 = step * i, d1 = step * (i + 1);
      b.use(COL.marble, KIND.tile, { night: 0.22 });
      sheet(b, [P(d0, -st.half, top), P(d1, -st.half, top), P(d1, st.half, top), P(d0, st.half, top)], [0, 1, 0]);
      b.use(0xb5b2aa, KIND.tile, { night: 0.2 });
      sheet(b, [P(d0, -st.half, top), P(d0, st.half, top), P(d0, st.half, top + rise), P(d0, -st.half, top + rise)], [du, 0, ds]);
    }
    for (const w of [-st.half / 3, st.half / 3]) handrail(b, P, w, len, y);
    // solid white sides with a sloping top
    for (const w of [-1, 1]) {
      const a = w * st.half, z = w * (st.half + 0.55);
      const base = Math.min(y, gnd(...st.at)) - 2;
      b.use(COL.stone, KIND.stone, { night: 0.3 });
      const wallAt = (off, out) => sheet(b, [P(0, off, base), P(len + 0.5, off, base), P(len + 0.5, off, y + 0.55), P(0, off, F + 0.55)], [side[0] * out, 0, side[1] * out]);
      wallAt(z, w);
      wallAt(a, -w);
      b.use(COL.marble, KIND.tile, { night: 0.3 });
      sheet(b, [P(0, a, F + 0.55), P(len + 0.5, a, y + 0.55), P(len + 0.5, z, y + 0.55), P(0, z, F + 0.55)], [0, 1, 0]);
      sheet(b, [P(len + 0.5, a, base), P(len + 0.5, z, base), P(len + 0.5, z, y + 0.55), P(len + 0.5, a, y + 0.55)], [du, 0, ds]);
      sheet(b, [P(0, a, F), P(0, z, F), P(0, z, F + 0.55), P(0, a, F + 0.55)], [-du, 0, -ds]);
      lampPost(b, ...[P(len + 0.25, w * (st.half + 0.27), 0)].map((p) => [p[0], y + 0.55, p[2]]), 1.3);
    }
  }
}

// A steel rail on posts running down a flight of stairs.
function handrail(b, P, w, len, foot) {
  const posts = Math.max(1, Math.round(len / 2.4));
  const at = (k) => [(len * k) / posts, F + ((foot - F) * k) / posts];
  b.use(COL.steel, KIND.steel, { night: 0.3 });
  for (let k = 0; k <= posts; k++) {
    const [d, h] = at(k);
    b.beam(P(d, w, h - 0.15), P(d, w, h + 0.95), 0.06);
  }
  b.beam(P(0, w, F + 0.95), P(len, w, foot + 0.95), 0.08);
}

// A slim post with a round lamp.
function lampPost(b, [u, y, s], tall) {
  b.use(COL.dark, KIND.steel).tube([u, y, s], [u, y + tall, s], 0.07, 0.05, 6, false);
  b.use(COL.lamp, KIND.plain, { glow: 0, night: 1 }).tube([u, y + tall, s], [u, y + tall + 0.32, s], 0.15, 0.15, 8);
  b.use(COL.gold, KIND.gold).tube([u, y + tall + 0.32, s], [u, y + tall + 0.46, s], 0.18, 0.02, 8, false);
}

// ---------- verandas ----------

function column(b, u, s, y0, y1) {
  b.use(COL.white, KIND.tile, { night: 0.38 }).box(u - 0.19, u + 0.19, y0 + 0.45, y1 - 0.5, s - 0.19, s + 0.19, 'xXzZ');
  b.use(COL.dark, KIND.tile, { night: 0.2 }).box(u - 0.25, u + 0.25, y0, y0 + 0.45, s - 0.25, s + 0.25, 'xXzZY');
  b.use(COL.gold, KIND.gold, { night: 0.2 }).box(u - 0.23, u + 0.23, y1 - 0.5, y1 - 0.32, s - 0.23, s + 0.23, 'xXzZy');
  b.use(COL.white, KIND.tile, { night: 0.35 }).box(u - 0.34, u + 0.34, y1 - 0.32, y1, s - 0.34, s + 0.34, 'xXzZy');
}

// Where the columns stand: [u, s, height of the roof].
function columnSpots() {
  const list = [];
  for (let i = 0; i <= 23; i++) {
    for (let j = 0; j <= 20; j++) {
      const u = GRID.u0 + i * GRID.du, s = GRID.s0 - j * GRID.ds;
      if (!MAIN.some(([u0, u1, s0, s1]) => u > u0 - 0.01 && u < u1 - 0.3 && s > s0 + 0.3 && s < s1)) continue;
      if (Math.abs(u - CU) < HALF + 1.5 && Math.abs(s - CS) < HALF + 1.5) continue;
      list.push([u, s, H]);
    }
  }
  // walkways: a row along each long side
  for (const [u0, u1, s0, s1] of WALKS) {
    const alongS = s1 - s0 > u1 - u0;
    const [a0, a1] = alongS ? [s0, s1] : [u0, u1], [c0, c1] = alongS ? [u0, u1] : [s0, s1];
    const n = Math.max(1, Math.round((a1 - a0 - 1) / 4.8));
    for (let k = 0; k <= n; k++) {
      const a = a0 + 0.5 + ((a1 - a0 - 1) * k) / n;
      for (const c of [c0 + 0.5, c1 - 0.5]) list.push(alongS ? [c, a, LOW_H] : [a, c, LOW_H]);
    }
  }
  return list;
}

// Tall pierced screens between the outer columns of the veranda.
function screens() {
  const list = [];
  const bay = (p, q, out) => list.push({ p, q, out });
  for (let j = 0; j < 15; j++) {
    const s = GRID.s0 - j * GRID.ds, t = s - GRID.ds;
    if (j % 2 === 0 && !(t < 18.5 && s > 3.5)) bay([-57.4, s], [-57.4, t], [-1, 0]);
    if (j % 2 === 0 && !(t < 4 && s > -7)) bay([54.9, s], [54.9, t], [1, 0]);
  }
  for (let i = 0; i < 8; i++) {
    const u = GRID.u0 + i * GRID.du;
    if (i % 2 === 0) bay([u, -39], [u + GRID.du, -39], [0, -1]);
  }
  for (let i = 5; i < 18; i += 2) {
    const u = GRID.u0 + i * GRID.du;
    bay([u, GRID.s0], [u + GRID.du, GRID.s0], [0, 1]);
  }
  return list;
}

function screen(b, { p, q, out }) {
  const off = (pt, d) => [pt[0] + out[0] * d, pt[1] + out[1] * d];
  const a = lerp(p, q, 0.06), z = lerp(p, q, 0.94);
  b.use(COL.white, JALI, { night: 0.32 });
  upright(b, off(a, 0.08), off(z, 0.08), F + 0.28, H - 0.45, out);
  upright(b, off(a, -0.08), off(z, -0.08), F + 0.28, H - 0.45, [-out[0], -out[1]]);
  b.use(COL.white, KIND.tile, { night: 0.32 });
  for (const y of [F, H - 0.45]) {
    const c = off(a, 0.14), d = off(z, -0.14);
    b.box(Math.min(c[0], d[0]), Math.max(c[0], d[0]), y, y + 0.28, Math.min(c[1], d[1]), Math.max(c[1], d[1]));
  }
}

// What stands on the flat roof: skylights over the north wing and a kerb around the big roof.
function roofFittings(b) {
  const y = TOP - 0.28;
  for (let i = 0; i < 5; i++) {
    for (const s of [-58, -47]) {
      const u = -10 + i * 10.5;
      b.use(COL.white, WHITE, { night: 0.25 }).box(u - 3.4, u + 3.4, y, y + 0.55, s - 3.4, s + 3.4, 'xXzZ');
      const apex = [u, y + 1.7, s];
      const c = [[u - 3.4, s - 3.4], [u + 3.4, s - 3.4], [u + 3.4, s + 3.4], [u - 3.4, s + 3.4]].map(([a, z]) => [a, y + 0.55, z]);
      for (let k = 0; k < 4; k++) {
        const p = c[k], q = c[(k + 1) % 4];
        b.use(COL.glass, STAINED, { night: 0.3 });
        sheet(b, [p, q, apex], [(p[0] + q[0]) / 2 - u, 3, (p[2] + q[2]) / 2 - s], [[0, 0], [6.8, 0], [3.4, 3.6]]);
        b.use(COL.white, WHITE, { night: 0.4 }).beam(p, apex, 0.2);
      }
    }
  }
  b.use(COL.white, WHITE, { night: 0.35 });
  const sides = FOLDS * 2;
  for (let k = 0; k < sides; k++) {
    const a = (k / sides) * Math.PI * 2, c = ((k + 1) / sides) * Math.PI * 2, m = (a + c) / 2;
    const p = around(CU, CS, DRUM + 1.3, a), q = around(CU, CS, DRUM + 1.3, c);
    const i = around(CU, CS, DRUM, a), j = around(CU, CS, DRUM, c);
    upright(b, p, q, y, y + 0.6, [Math.cos(m), Math.sin(m)]);
    sheet(b, [[p[0], y + 0.6, p[1]], [q[0], y + 0.6, q[1]], [j[0], y + 0.6, j[1]], [i[0], y + 0.6, i[1]]], [0, 1, 0]);
  }
}

// The thick white edge of a flat roof, with a shadow line below and a low lip above.
function roofRim(b, poly, y, deep) {
  const out = grown(poly, 0.9), lip = grown(poly, 0.55);
  edges(out).forEach((e, i) => {
    const n = out.length, a = poly[i], z = poly[(i + 1) % n];
    b.use(COL.white, WHITE, { night: 0.34 });
    upright(b, e.p, e.q, y, y + deep, e.out);
    // underside of the overhang and top of the lip
    sheet(b, [[e.p[0], y, e.p[1]], [e.q[0], y, e.q[1]], [z[0], y, z[1]], [a[0], y, a[1]]], [0, -1, 0]);
    const c = lip[i], d = lip[(i + 1) % n];
    sheet(b, [[e.p[0], y + deep, e.p[1]], [e.q[0], y + deep, e.q[1]], [d[0], y + deep, d[1]], [c[0], y + deep, c[1]]], [0, 1, 0]);
    upright(b, c, d, y + deep - 0.3, y + deep, [-e.out[0], -e.out[1]]);
  });
}

function verandas(b) {
  for (const [u, s, y] of columnSpots()) column(b, u, s, F, y);
  for (const sc of screens()) screen(b, sc);
  for (const [u0, u1, s0, s1] of MAIN) {
    b.use(0xdde1e3, WAFFLE, { night: 0.3 });
    level(b, u0, u1, s0, s1, H, -1);
    b.use(0x9f9d95, DECK);
    level(b, u0, u1, s0, s1, TOP - 0.28);
  }
  roofRim(b, MAINROOF, H, 0.9);
  for (const [u0, u1, s0, s1] of WALKS) {
    b.use(0xdde1e3, WAFFLE, { night: 0.3 });
    level(b, u0, u1, s0, s1, LOW_H, -1);
    walkRoof(b, u0, u1, s0, s1);
  }
}

// A thick white edge around grey roofing, kept inside the rectangle because the walkways meet.
function walkRoof(b, u0, u1, s0, s1) {
  b.use(COL.white, WHITE, { night: 0.25 });
  b.box(u0, u1, LOW_H, LOW_H + 0.65, s0, s1, 'xXzZ');
  level(b, u0, u1, s0, s0 + 0.7, LOW_H + 0.65);
  level(b, u0, u1, s1 - 0.7, s1, LOW_H + 0.65);
  level(b, u0, u0 + 0.7, s0 + 0.7, s1 - 0.7, LOW_H + 0.65);
  level(b, u1 - 0.7, u1, s0 + 0.7, s1 - 0.7, LOW_H + 0.65);
  b.use(0x97958d, DECK);
  level(b, u0 + 0.7, u1 - 0.7, s0 + 0.7, s1 - 0.7, LOW_H + 0.52);
}

// One of the 48 small folded roofs.
function smallRoof(b, u, s, sides = 8) {
  const y = TOP - 0.28;
  b.use(COL.white, WHITE, { night: 0.25 });
  for (let k = 0; k < sides; k++) {
    const a = (k / sides) * Math.PI * 2, c = ((k + 1) / sides) * Math.PI * 2;
    upright(b, around(u, s, 1.65, a), around(u, s, 1.65, c), y, y + 0.75, [Math.cos((a + c) / 2), Math.sin((a + c) / 2)]);
  }
  const apex = [u, y + 2.45, s];
  for (let k = 0; k < sides; k++) {
    const a = (k / sides) * Math.PI * 2, m = a + Math.PI / sides, z = m + Math.PI / sides, p = a - Math.PI / sides;
    const tip = around(u, s, 2.5, a), v0 = around(u, s, 1.9, p), v1 = around(u, s, 1.9, m);
    const T = [tip[0], y + 1.25, tip[1]], A = [v0[0], y + 0.72, v0[1]], B = [v1[0], y + 0.72, v1[1]];
    b.use(COL.dome, KIND.tile, { night: 0.28 });
    sheet(b, [apex, A, T], [Math.cos(p), 1, Math.sin(p)]);
    b.use(0x608d92, KIND.tile, { night: 0.28 });
    sheet(b, [apex, T, B], [Math.cos(z - Math.PI / sides), 1, Math.sin(z - Math.PI / sides)]);
    b.use(COL.white, WHITE, { night: 0.3 });
    sheet(b, [[A[0], A[1] - 0.2, A[2]], [T[0], T[1] - 0.2, T[2]], T, A], [Math.cos(p), 0, Math.sin(p)]);
    sheet(b, [[T[0], T[1] - 0.2, T[2]], [B[0], B[1] - 0.2, B[2]], B, T], [Math.cos(m), 0, Math.sin(m)]);
  }
  b.use(COL.gold, KIND.gold, { night: 0.3 }).tube(apex, [u, y + 3.1, s], 0.09, 0.02, 5, false);
}
const smallRoofSpots = () => {
  const list = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) list.push([17 + i * 7, -31.5 + j * 8.7]);
  return list;
};

// ---------- the big folded roof ----------

const foldAt = (r, y, a, drop = 0) => [CU + r * Math.cos(a), y - drop, CS + r * Math.sin(a)];

function bigRoof(b, detail) {
  const apex = [CU, APEX, CS], under = [CU, APEX - THICK - 0.1, CS];
  const half = Math.PI / FOLDS;
  for (let k = 0; k < FOLDS; k++) {
    const a = (k / FOLDS) * Math.PI * 2;
    const T = foldAt(TIP, TIPY, a);
    for (const side of [-1, 1]) {
      const va = a + side * half, V = foldAt(VAL, VALY, va);
      const out = [Math.cos(a + side * half * 0.5), 1, Math.sin(a + side * half * 0.5)];
      // pattern: metres away from the ridge and metres down from the top
      const dir = [T[0] - apex[0], T[1] - apex[1], T[2] - apex[2]], len = Math.hypot(...dir);
      const uv = (p) => {
        const d = [p[0] - apex[0], p[1] - apex[1], p[2] - apex[2]];
        const t = (d[0] * dir[0] + d[1] * dir[1] + d[2] * dir[2]) / len;
        return [Math.sqrt(Math.max(0, d[0] * d[0] + d[1] * d[1] + d[2] * d[2] - t * t)), t];
      };
      b.use(COL.roof, ROOF, { night: 0.3, tint: side > 0 ? 1 : 0 });
      sheet(b, [apex, V, T], out, [uv(apex), uv(V), uv(T)]);
      // white edge along the zigzag and the underside
      const down = (p) => [p[0], p[1] - THICK, p[2]];
      b.use(COL.white, WHITE, { night: 0.45 });
      sheet(b, [down(V), down(T), T, V], [out[0], 0, out[2]]);
      b.use(COL.white, WHITE, { night: 0.55 });
      sheet(b, [under, down(T), down(V)], [out[0], -3, out[2]]);
    }
    if (detail !== 'near') continue;
    // the ridge stands a little proud of the folds
    b.use(COL.ridge, KIND.tile, { night: 0.45 });
    b.beam(foldAt(0.9, APEX - (APEX - TIPY) * (0.9 / TIP) + 0.05, a), foldAt(TIP, TIPY + 0.05, a), 0.34, 0.2);
  }
  // the crown at the top
  b.use(COL.white, WHITE, { night: 0.5 }).tube([CU, APEX - 0.55, CS], [CU, APEX + 0.35, CS], 1.5, 0.75, 16);
  b.use(COL.gold, KIND.gold, { night: 0.5 }).tube([CU, APEX + 0.35, CS], [CU, APEX + 1.3, CS], 0.6, 0.22, 10, false);
  b.tube([CU, APEX + 1.3, CS], [CU, APEX + 4, CS], 0.1, 0.03, 6, false);
  b.tube([CU, APEX + 2, CS], [CU, APEX + 2.45, CS], 0.32, 0.12, 8);
}

// The wall under the big roof: windows below, pointed stained glass up into every fold.
function drum(b, detail) {
  const half = Math.PI / FOLDS, foot = TOP - 0.28, sill = 15.3;
  const ridgeY = APEX - (APEX - TIPY) * (DRUM / TIP) - THICK;
  const valleyY = APEX - (APEX - VALY) * (DRUM / VAL) - THICK;
  for (let k = 0; k < FOLDS * 2; k++) {
    const a = k * half, c = a + half, ridge = k % 2 === 0;
    const p = around(CU, CS, DRUM, a), q = around(CU, CS, DRUM, c);
    const out = [Math.cos(a + half / 2), Math.sin(a + half / 2)];
    const yp = ridge ? ridgeY : valleyY, yq = ridge ? valleyY : ridgeY;
    const w = Math.hypot(q[0] - p[0], q[1] - p[1]);
    b.use(COL.white, HALL, { night: 0.3 });
    sheet(b, [[p[0], foot, p[1]], [q[0], foot, q[1]], [q[0], sill, q[1]], [p[0], sill, p[1]]], [out[0], 0, out[1]], [[0, 0], [w, 0], [w, sill - foot], [0, sill - foot]]);
    // glass pattern measured from the ridge, so both halves of a gable match
    b.use(COL.glass, STAINED, { night: 0.3 });
    const xp = ridge ? 0 : w, xq = ridge ? w : 0;
    sheet(b, [[p[0], sill, p[1]], [q[0], sill, q[1]], [q[0], yq, q[1]], [p[0], yp, p[1]]], [out[0], 0, out[1]], [[xp, 0], [xq, 0], [xq, yq - sill], [xp, yp - sill]]);
    if (detail !== 'near') continue;
    b.use(COL.white, WHITE, { night: 0.45 });
    const m = around(CU, CS, DRUM + 0.08, a);
    b.beam([m[0], foot, m[1]], [m[0], yp + 0.1, m[1]], ridge ? 0.34 : 0.55, 0.3);
    const n = around(CU, CS, DRUM + 0.08, c);
    b.beam([m[0], sill, m[1]], [n[0], sill, n[1]], 0.3, 0.3);
  }
}

// ---------- prayer hall ----------

function prayerHall(b) {
  const u0 = CU - HALF, u1 = CU + HALF, s0 = CS - HALF, s1 = CS + HALF;
  b.use(COL.white, HALL, { night: 0.35, tint: 1 });
  upright(b, [u0, s0], [u1, s0], F, H, [0, -1]);
  upright(b, [u1, s0], [u1, s1], F, H, [1, 0]);
  upright(b, [u1, s1], [u0, s1], F, H, [0, 1]);
  upright(b, [u0, s1], [u0, s0], F, H, [-1, 0]);
  // nine doors: three each on the north, east and south sides
  const sides = [[[CU, s0], [1, 0], [0, -1]], [[u1, CS], [0, 1], [1, 0]], [[CU, s1], [1, 0], [0, 1]]];
  for (const [mid, along, out] of sides) {
    for (const d of [-11, 0, 11]) door(b, [mid[0] + along[0] * d, mid[1] + along[1] * d], along, out);
  }
  // the prayer niche bulges out of the back wall
  const n = 6;
  for (let k = 0; k < n; k++) {
    const a = Math.PI / 2 + (k / n) * Math.PI, c = Math.PI / 2 + ((k + 1) / n) * Math.PI;
    const p = around(u0, CS, 3.4, a), q = around(u0, CS, 3.4, c), m = (a + c) / 2;
    b.use(COL.white, WHITE, { night: 0.3 });
    upright(b, p, q, F, F + 4.6, [Math.cos(m), Math.sin(m)]);
    b.use(COL.roof, KIND.tile, { night: 0.3 });
    sheet(b, [[p[0], F + 4.6, p[1]], [q[0], F + 4.6, q[1]], [u0, H - 0.2, CS]], [Math.cos(m), 1, Math.sin(m)]);
  }
}

function door(b, [u, s], along, out) {
  const P = (x, y, d) => [u + along[0] * x + out[0] * d, y, s + along[1] * x + out[1] * d];
  const to = [out[0], 0, out[1]];
  b.use(COL.wood, KIND.plain, { night: 0.2 });
  sheet(b, [P(-1.5, F, 0.07), P(1.5, F, 0.07), P(1.5, F + 3.1, 0.07), P(-1.5, F + 3.1, 0.07)], to);
  b.use(0x36505a, KIND.glass, { night: 0.8 });
  for (const x of [-0.7, 0.7]) sheet(b, [P(x - 0.55, F + 0.25, 0.11), P(x + 0.55, F + 0.25, 0.11), P(x + 0.55, F + 2.5, 0.11), P(x - 0.55, F + 2.5, 0.11)], to);
  b.use(COL.gold, KIND.gold, { night: 0.3 });
  b.beam(P(-1.65, F + 3.2, 0.2), P(1.65, F + 3.2, 0.2), 0.16, 0.22);
  b.beam(P(-1.58, F, 0.2), P(-1.58, F + 3.2, 0.2), 0.16, 0.2);
  b.beam(P(1.58, F, 0.2), P(1.58, F + 3.2, 0.2), 0.16, 0.2);
  // a low shoe rack beside the door
  b.use(COL.wood, KIND.louver);
  for (const x of [-3.3, 3.3]) {
    const a = P(x - 1, F, 0.5), c = P(x + 1, F, 0.9);
    b.box(Math.min(a[0], c[0]), Math.max(a[0], c[0]), F, F + 0.75, Math.min(a[2], c[2]), Math.max(a[2], c[2]), 'xXzZY');
  }
}

// ---------- minaret ----------

// A square with cut corners.
const chamfer = (h, c) => [[h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c], [-h + c, -h]];

function minaret(b, gnd, detail) {
  const [u, s] = MINARET;
  const base = F + 0.3;
  // marble base standing in the pool
  b.use(COL.white, WHITE, { night: 0.3 }).box(u - 4.5, u + 4.5, gnd(u, s) - 2, base, s - 6.2, s + 6.2, 'xXzZ');
  b.use(COL.marble, KIND.tile, { night: 0.3 }).box(u - 4.8, u + 4.8, base, base + 0.35, s - 6.2, s + 6.5);
  b.use(COL.white, WHITE, { night: 0.3 }).box(u - 3.3, u + 3.3, base + 0.35, base + 1.8, s - 3.3, s + 3.3, 'xXzZY');

  const foot = base + 1.8, head = 57.5;
  const ring = (y, h, c) => chamfer(h, c).map(([x, z]) => [u + x, y, s + z]);
  const size = (y) => 2.55 - ((y - foot) / (head - foot)) * 0.75;
  const low = ring(foot, size(foot), 0.45), high = ring(head, size(head), 0.35);
  b.use(COL.white, SHAFT, { night: 0.5 });
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const w0 = Math.hypot(low[j][0] - low[i][0], low[j][2] - low[i][2]) / 2, w1 = Math.hypot(high[j][0] - high[i][0], high[j][2] - high[i][2]) / 2;
    const out = [(low[i][0] + low[j][0]) / 2 - u, 0, (low[i][2] + low[j][2]) / 2 - s];
    // wide faces have slots, the cut corners stay plain
    const shift = w0 > 1 ? 0 : 20;
    sheet(b, [low[i], low[j], high[j], high[i]], out, [[shift - w0, foot], [shift + w0, foot], [shift + w1, head], [shift - w1, head]]);
  }
  if (detail === 'near') {
    b.use(COL.white, WHITE, { night: 0.55 });
    for (let i = 0; i < 8; i++) b.beam(low[i], high[i], 0.18, 0.18);
    // door at the foot of the shaft
    b.use(COL.wood, KIND.plain).box(u - 0.7, u + 0.7, base + 0.35, foot + 1.1, s + 3.32, s + 3.36, 'Z');
  }

  // balcony on stepped brackets
  b.use(COL.white, WHITE, { night: 0.55 });
  const step = (y0, y1, h0, h1) => b.skin([ring(y0, h0, h0 * 0.22), ring(y1, h1, h1 * 0.22)]);
  const flip = (y, h, up) => sheet(b, ring(y, h, h * 0.22), [0, up, 0]);
  step(head - 1.6, head - 0.2, size(head) + 0.05, 3.05);
  step(head - 0.2, head + 0.35, 3.3, 3.3);
  flip(head - 0.2, 3.3, -1);
  flip(head + 0.35, 3.3, 1);
  if (detail === 'near') {
    const rail = ring(head + 0.35, 3.15, 0.69);
    for (let i = 0; i < 8; i++) {
      const p = rail[i], q = rail[(i + 1) % 8], mid = [(p[0] + q[0]) / 2 - u, 0, (p[2] + q[2]) / 2 - s];
      const uvs = [[0, 0], [Math.hypot(q[0] - p[0], q[2] - p[2]), 0]];
      b.use(COL.white, JALI, { night: 0.55 });
      sheet(b, [p, q, [q[0], q[1] + 1, q[2]], [p[0], p[1] + 1, p[2]]], mid, [...uvs, [uvs[1][0], 1], [0, 1]]);
      sheet(b, [p, q, [q[0], q[1] + 1, q[2]], [p[0], p[1] + 1, p[2]]], [-mid[0], 0, -mid[2]], [...uvs, [uvs[1][0], 1], [0, 1]]);
      b.use(COL.marble, KIND.tile, { night: 0.55 }).beam([p[0], p[1] + 1.05, p[2]], [q[0], q[1] + 1.05, q[2]], 0.16, 0.12);
    }
  }
  // lantern under the cap: posts around a lit core
  if (detail === 'near') b.use(0x54646a, KIND.glass, { night: 1 }).tube([u, head + 0.35, s], [u, 62, s], 1.15, 1.15, 16, false);
  else b.use(COL.white, WHITE, { night: 0.6 }).tube([u, head + 0.35, s], [u, 61.5, s], 1.7, 1.7, 8, false);
  if (detail === 'near') {
    b.use(COL.white, WHITE, { night: 0.6 });
    for (let k = 0; k < 8; k++) {
      const [x, z] = around(u, s, 1.55, (k / 8) * Math.PI * 2 + 0.39);
      b.tube([x, head + 0.35, z], [x, 61.4, z], 0.17, 0.17, 6, false);
    }
  }
  b.use(COL.white, WHITE, { night: 0.6 }).tube([u, 61.2, s], [u, 61.8, s], 1.9, 1.9, 16);
  umbrella(b, u, s, detail);
}

// The folded cap of the minaret, like a closed umbrella with 16 points hanging down.
function umbrella(b, u, s, detail) {
  const folds = 16, half = Math.PI / folds;
  // height, radius of the ridges and of the valleys
  const all = [[61, 3.45, 2.6], [63.6, 3.1, 2.35], [67.2, 1.95, 1.45], [72, 0.16, 0.12]];
  const rows = detail === 'near' ? all : [all[0], all[1], all[3]];
  const rings = rows.map(([y, r, v], n) => Array.from({ length: folds * 2 }, (_, k) => {
    const [x, z] = around(u, s, k % 2 ? v : r, k * half);
    return [x, n === 0 ? y + (k % 2 ? 1 : -0.6) : y, z];
  }));
  for (let n = 1; n < rings.length; n++) {
    for (let k = 0; k < folds * 2; k++) {
      const j = (k + 1) % (folds * 2), a = (k + 0.5) * half;
      b.use(k % 2 ? COL.roof : 0x41818b, KIND.tile, { night: 0.55 });
      sheet(b, [rings[n - 1][k], rings[n - 1][j], rings[n][j], rings[n][k]], [Math.cos(a), 0.3, Math.sin(a)]);
    }
  }
  b.use(0x2c545c, KIND.plain, { night: 0.3 });
  for (let k = 0; k < folds * 2; k++) sheet(b, [[u, 61.7, s], rings[0][k], rings[0][(k + 1) % (folds * 2)]], [0, -1, 0]);
  b.use(COL.gold, KIND.gold, { night: 0.6 }).tube([u, 71.8, s], [u, 73.6, s], 0.16, 0.03, 8, false);
  b.tube([u, 72.3, s], [u, 72.65, s], 0.32, 0.2, 8);
}

// ---------- main hall with the zigzag roof ----------

// Two lengths of folded roof: [s from, s to, west edge, east edge].
const DEWAN = [[76.5, 109.3, -25.2, 0.5], [60.4, 76.5, -21.8, -2.1]];
const RIDGE_U = -12.2;
// A service road runs through under the hall.
const PASS = [92.8, 100.2];

function dewan(b, gnd, pitch) {
  for (const [s0, s1, west, east] of DEWAN) {
    const n = Math.round((s1 - s0) / pitch), d = (s1 - s0) / n / 2;
    const north = s0 < 70;
    const rise = north ? -0.35 : 0;
    // k even: a ridge of the fold, odd: a valley
    const at = (k) => {
      const ridge = k % 2 === 0, s = s0 + k * d;
      return {
        w: [west + (ridge ? 0 : 2.5), F + rise + (ridge ? 6.9 : 4.3), s],
        m: [RIDGE_U, F + rise + (ridge ? 10.2 : 7.6), s],
        e: [east - (ridge ? 0 : 2.5), F + rise + (ridge ? 6.9 : 4.3), s],
      };
    };
    for (let k = 0; k < n * 2; k++) {
      const a = at(k), c = at(k + 1), lean = k % 2 ? -0.6 : 0.6;
      // one slope of every fold is a shade darker
      b.use(k % 2 ? 0x27596a : 0x3b808a, KIND.tile, { night: 0.25 });
      sheet(b, [a.w, c.w, c.m, a.m], [-0.4, 1, lean]);
      sheet(b, [a.m, c.m, c.e, a.e], [0.4, 1, lean]);
      if (k % 2 === 0 && pitch < 4) {
        b.use(COL.ridge, KIND.tile, { night: 0.35 });
        b.beam([a.w[0], a.w[1] + 0.05, a.w[2]], [a.m[0], a.m[1] + 0.05, a.m[2]], 0.22, 0.14);
        b.beam([a.m[0], a.m[1] + 0.05, a.m[2]], [a.e[0], a.e[1] + 0.05, a.e[2]], 0.22, 0.14);
      }
      const down = (p) => [p[0], p[1] - 0.4, p[2]];
      for (const [p, q, x] of [[a.w, c.w, -1], [a.e, c.e, 1]]) {
        b.use(COL.white, WHITE, { night: 0.35 });
        sheet(b, [down(p), down(q), q, p], [x, 0, 0]);
      }
      b.use(COL.white, WHITE, { night: 0.35 });
      sheet(b, [down(a.w), down(c.w), down(c.m), down(a.m)], [0.4, -1, 0]);
      sheet(b, [down(a.m), down(c.m), down(c.e), down(a.e)], [-0.4, -1, 0]);
      // glass in the pointed gaps between the wall and the roof
      for (const [p, q, wall, x] of [[a.w, c.w, west + 3, -1], [a.e, c.e, east - 3, 1]]) {
        const t = (p[0] - wall) / (p[0] - RIDGE_U);
        const high = (e, m) => e[1] + (m[1] - e[1]) * t - 0.4;
        const y0 = F + rise + 3.9, yp = high(p, a.m), yq = high(q, c.m);
        b.use(COL.glass, STAINED, { night: 0.45 });
        sheet(b, [[wall, y0, p[2]], [wall, y0, q[2]], [wall, yq, q[2]], [wall, yp, p[2]]], [x, 0, 0], [[p[2], 0], [q[2], 0], [q[2], yq - y0], [p[2], yp - y0]]);
      }
    }
    // walls and end gables
    const y0 = F + rise + 3.9;
    for (const [wall, x] of [[west + 3, -1], [east - 3, 1]]) {
      b.use(COL.white, HALL, { night: 0.25 });
      const g = Math.min(gnd(wall, s0), gnd(wall, s1)) - 2;
      const part = (a, z, from) => sheet(b, [[wall, from, a], [wall, from, z], [wall, y0, z], [wall, y0, a]], [x, 0, 0], [[a, from - F], [z, from - F], [z, y0 - F], [a, y0 - F]]);
      if (north || pitch > 4) part(s0, s1, g);
      else {
        part(s0, PASS[0], g);
        part(PASS[0], PASS[1], lintel(gnd));
        part(PASS[1], s1, g);
      }
    }
    if (!north && pitch < 4) passage(b, gnd, west + 3, east - 3);
    for (const [s, out] of [[s0 + 0.12, -1], [s1 - 0.12, 1]]) {
      const g = gnd(RIDGE_U, s) - 2;
      b.use(COL.white, HALL, { night: 0.25 });
      sheet(b, [[west + 3, g, s], [east - 3, g, s], [east - 3, y0, s], [west + 3, y0, s]], [0, 0, out], [[west + 3, g - F], [east - 3, g - F], [east - 3, y0 - F], [west + 3, y0 - F]]);
      b.use(COL.glass, STAINED, { night: 0.45 });
      const top = F + rise + 9.7;
      sheet(b, [[west + 3, y0, s], [east - 3, y0, s], [RIDGE_U, top, s]], [0, 0, out], [[west + 3, 0], [east - 3, 0], [RIDGE_U, top - y0]]);
    }
  }
}

const lintel = (gnd) => gnd(RIDGE_U, (PASS[0] + PASS[1]) / 2) + 4.2;

// The sides and ceiling of the way through, with a granite frame at both mouths.
function passage(b, gnd, u0, u1) {
  const top = lintel(gnd), [a, z] = PASS;
  const low = Math.min(gnd(u0, a), gnd(u1, z)) - 2;
  b.use(COL.stone, KIND.stone, { night: 0.45 });
  upright(b, [u0, a], [u1, a], low, top, [0, 1]);
  upright(b, [u0, z], [u1, z], low, top, [0, -1]);
  b.use(COL.white, WAFFLE, { night: 0.5 });
  level(b, u0, u1, a, z, top, -1);
  b.use(COL.dark, KIND.tile, { night: 0.3 });
  for (const u of [u0, u1]) {
    b.box(u - 0.25, u + 0.25, top, top + 0.45, a - 0.4, z + 0.4);
    for (const s of [a - 0.2, z + 0.2]) b.box(u - 0.25, u + 0.25, gnd(u, s) - 1, top, s - 0.2, s + 0.2, 'xXzZ');
  }
}

// ---------- Heroes' Mausoleum ----------

function mausoleum(b, gnd, detail) {
  const [u, s] = TOMB;
  const gc = gnd(u, s), y = gc + 0.9;
  const sides = detail === 'near' ? 40 : 14;
  const ring = (r, h) => Array.from({ length: sides }, (_, k) => {
    const [x, z] = around(u, s, r, (k / sides) * Math.PI * 2);
    return [x, h, z];
  });
  const band = (r0, y0, r1, y1, to) => {
    const a = ring(r0, y0), c = ring(r1, y1);
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides, m = ((k + 0.5) / sides) * Math.PI * 2;
      sheet(b, [a[k], a[j], c[j], c[k]], to === 0 ? [0, 1, 0] : [Math.cos(m) * to, 0, Math.sin(m) * to]);
    }
  };
  // round marble plinth with a moat
  b.use(COL.white, WHITE, { night: 0.25 });
  band(19.5, gc - 3.5, 19.5, y, 1);
  b.use(COL.marble, MARBLE, { night: 0.25 });
  band(19.5, y, 12.6, y, 0);
  sheet(b, ring(10.2, y), [0, 1, 0]);
  b.use(COL.water, KIND.glass, { night: 0.25 });
  band(12.6, y - 0.2, 10.2, y - 0.2, 0);
  if (detail === 'near') {
    b.use(COL.rim, KIND.tile);
    band(12.6, y - 0.4, 12.6, y, -1);
    band(10.2, y - 0.4, 10.2, y, 1);
    // bridges over the moat and the graves of the leaders
    for (const a of [0, Math.PI]) {
      const p = around(u, s, 9.9, a), q = around(u, s, 12.9, a);
      b.use(COL.marble, KIND.tile).box(Math.min(p[0], q[0]), Math.max(p[0], q[0]), y - 0.15, y + 0.03, p[1] - 1.6, p[1] + 1.6);
    }
    for (let i = -2; i <= 2; i++) {
      for (const j of [-1, 1]) {
        const gu = u + j * 2.6, gs = s + i * 2.5;
        b.use(0xd6d3ca, KIND.tile, { night: 0.3 }).box(gu - 1.1, gu + 1.1, y, y + 0.32, gs - 0.55, gs + 0.55, 'xXzZY');
        b.use(COL.rim, KIND.stone).box(gu - 0.85, gu + 0.85, y + 0.32, y + 0.46, gs - 0.3, gs + 0.3, 'xXzZY');
        for (const e of [-0.8, 0.8]) b.use(COL.white, KIND.tile).tube([gu + e, y + 0.46, gs], [gu + e, y + 1, gs], 0.12, 0.05, 8);
      }
    }
  }
  // the seven-fold roof: it stands on its low points, pointed openings between them
  const apex = [u, y + 11.5, s], half = Math.PI / 7;
  for (let k = 0; k < 7; k++) {
    const a = k * half * 2 + half;
    const tipAt = around(u, s, 18.5, a), T = [tipAt[0], y + 7.4, tipAt[1]];
    for (const side of [-1, 1]) {
      const va = a + side * half, at = around(u, s, 16.5, va), V = [at[0], y + 0.15, at[1]];
      // the inner edge of the white rim lies in the same plane as the whole fold
      const part = (p) => apex.map((v, n) => v + (p[n] - v) * 0.86);
      const I = part(V), M = part(T);
      const out = [Math.cos(a + side * half * 0.5), 1, Math.sin(a + side * half * 0.5)];
      b.use(side > 0 ? COL.roof : 0x3d757f, KIND.tile, { night: 0.3 });
      sheet(b, [apex, I, M], out);
      // a broad white rim along every opening
      b.use(COL.white, WHITE, { night: 0.45 });
      sheet(b, [I, V, T, M], out);
      const down = (p) => [p[0], p[1] - 0.45, p[2]];
      sheet(b, [down(V), down(T), T, V], [out[0], 0, out[2]]);
      sheet(b, [[u, apex[1] - 0.5, s], down(T), down(V)], [out[0], -3, out[2]]);
    }
  }
  b.use(COL.gold, KIND.gold, { night: 0.5 }).tube([u, y + 11.3, s], [u, y + 13.4, s], 0.3, 0.03, 8, false);
  // covered way from the mosque
  const u0 = -91.6, u1 = -81.8, s0 = 47.8, s1 = 57.6;
  b.use(COL.marble, MARBLE, { night: 0.22 });
  sheet(b, [[u0, y, s0], [u1, F, s0], [u1, F, s1], [u0, y, s1]], [0, 1, 0]);
  b.use(COL.white, WHITE, { night: 0.25 });
  for (const [side, out] of [[s0, -1], [s1, 1]]) sheet(b, [[u0, gc - 3, side], [u1, gc - 3, side], [u1, F, side], [u0, y, side]], [0, 0, out]);
  b.box(u0, u1, y + 3.3, y + 3.8, s0, s1);
  if (detail === 'near') {
    for (const k of [u0 + 0.5, (u0 + u1) / 2, u1 - 0.5]) {
      for (const side of [s0 + 0.4, s1 - 0.4]) column(b, k, side, (k < -86.5 ? y : F) - 0.05, y + 3.3);
    }
    // lamps around the plinth
    for (let k = 0; k < 14; k++) {
      const [x, z] = around(u, s, 18.9, (k / 14) * Math.PI * 2 + 0.22);
      lampPost(b, [x, y, z], 1);
    }
  }
}

// ---------- pools ----------

function pools(b, glass, gnd, detail) {
  for (const pool of POOLS) {
    const y = pool.level;
    b.use(COL.water, KIND.glass, { night: 0.2 });
    for (const [u0, u1, s0, s1] of pool.water) level(b, u0, u1, s0, s1, y);
    for (const [p, q] of pool.edge) {
      const low = Math.min(gnd(...p), gnd(...q), gnd(...lerp(p, q, 0.5)), y) - 2;
      const [u0, u1] = [Math.min(p[0], q[0]) - 0.3, Math.max(p[0], q[0]) + 0.3];
      const [s0, s1] = [Math.min(p[1], q[1]) - 0.3, Math.max(p[1], q[1]) + 0.3];
      // basin wall with a pale rim
      const thin = u1 - u0 > s1 - s0;
      b.use(0xaaa598, KIND.stone, { night: 0.2 }).box(u0 + (thin ? 0 : 0.08), u1 - (thin ? 0 : 0.08), low, y + 0.2, s0 + (thin ? 0.08 : 0), s1 - (thin ? 0.08 : 0), 'xXzZ');
      b.use(COL.rim, KIND.tile, { night: 0.3 }).box(u0, u1, y + 0.2, y + 0.36, s0, s1);
    }
    if (detail !== 'near') continue;
    for (const [u, s] of pool.jets) {
      b.use(COL.steel, KIND.steel).tube([u, y - 0.1, s], [u, y + 0.22, s], 0.16, 0.12, 8);
      b.use(0xfff0c8, KIND.plain, { night: 1 }).tube([u + 0.55, y, s], [u + 0.55, y + 0.06, s], 0.14, 0.14, 8);
      glass.use(COL.spray, KIND.plain, { tint: 0.35 }).tube([u, y + 0.2, s], [u, y + 2.1, s], 0.07, 0.025, 4, false);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2, [mu, ms] = around(u, s, 0.3, a), [eu, es] = around(u, s, 0.75, a);
        glass.tube([u, y + 1.2, s], [mu, y + 1.45, ms], 0.03, 0.025, 3, false);
        glass.tube([mu, y + 1.45, ms], [eu, y, es], 0.025, 0.05, 3, false);
      }
    }
  }
}

// Lamps along the open terraces and beside the pools.
function lamps(b, gnd) {
  for (let u = -30; u <= 28; u += 9.6) lampPost(b, [u, F, 59.4], 2.6);
  for (const [u, s] of [[68.9, 10], [68.9, 24], [68.9, 38], [68.9, -18], [68.9, -34], [-60, -24], [-60, -6], [-60, 26]]) {
    b.use(COL.stone, KIND.stone).box(u - 0.35, u + 0.35, gnd(u, s) - 0.5, gnd(u, s) + 0.5, s - 0.35, s + 0.35, 'xXzZY');
    lampPost(b, [u, gnd(u, s) + 0.5, s], 2.4);
  }
}

// ---------- the simple version ----------

function farVerandas(b) {
  for (const e of edges(grown(MAINROOF, -0.6))) {
    b.use(COL.white, COLONNADE, { night: 0.35 });
    upright(b, e.p, e.q, F, H, e.out);
  }
  b.use(0x9f9d95, DECK);
  for (const [u0, u1, s0, s1] of MAIN) level(b, u0, u1, s0, s1, TOP - 0.28);
  roofRim(b, MAINROOF, H, 0.9);
  for (const [u0, u1, s0, s1] of WALKS) {
    b.use(COL.white, COLONNADE, { night: 0.35 });
    b.box(u0 + 0.5, u1 - 0.5, F, LOW_H, s0 + 0.5, s1 - 0.5, 'xXzZ');
    walkRoof(b, u0, u1, s0, s1);
  }
  for (let i = 0; i < 5; i++) {
    for (const s of [-58, -47]) {
      const u = -10 + i * 10.5, y = TOP + 0.27;
      const c = [[u - 3.4, s - 3.4], [u + 3.4, s - 3.4], [u + 3.4, s + 3.4], [u - 3.4, s + 3.4]].map(([a, z]) => [a, y, z]);
      for (let k = 0; k < 4; k++) {
        const p = c[k], q = c[(k + 1) % 4];
        b.use(0x8fa3b0, KIND.glass, { night: 0.3 });
        sheet(b, [p, q, [u, y + 1.4, s]], [(p[0] + q[0]) / 2 - u, 3, (p[2] + q[2]) / 2 - s]);
      }
    }
  }
  for (const [u, s] of smallRoofSpots()) {
    const apex = [u, TOP + 2.1, s];
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2, c = a + Math.PI / 2;
      const p = around(u, s, 2.8, a), q = around(u, s, 2.8, c);
      b.use(COL.dome, KIND.tile, { night: 0.28 });
      sheet(b, [apex, [p[0], TOP + 0.3, p[1]], [q[0], TOP + 0.3, q[1]]], [Math.cos(a + 0.8), 1, Math.sin(a + 0.8)]);
    }
  }
}

function farStairs(b, gnd) {
  for (const st of STAIRS) {
    const { len, y } = stairFoot(st, gnd), [du, ds] = st.dir;
    const P = (d, w, h) => [st.at[0] + du * d - ds * w, h, st.at[1] + ds * d + du * w];
    b.use(0xaaa79f, KIND.tile, { night: 0.2 });
    sheet(b, [P(0, -st.half - 0.5, F), P(len, -st.half - 0.5, y), P(len, st.half + 0.5, y), P(0, st.half + 0.5, F)], [0, 1, 0]);
  }
}

// ---------- the model ----------

export default {
  id: 'negara',
  surfaces: ['tile', 'steel', 'louver', 'glass', 'stone', 'gold'],

  near(b, { ground, glass }) {
    b.move = move;
    glass.move = move;
    const gnd = (u, s) => ground(...place(u, s));
    floors(b);
    lowerStorey(b, gnd, 'near');
    railings(b, gnd);
    stairs(b, gnd);
    verandas(b);
    for (const [u, s] of smallRoofSpots()) smallRoof(b, u, s);
    roofFittings(b);
    prayerHall(b);
    drum(b, 'near');
    bigRoof(b, 'near');
    pools(b, glass, gnd, 'near');
    minaret(b, gnd, 'near');
    dewan(b, gnd, 3.25);
    mausoleum(b, gnd, 'near');
    lamps(b, gnd);
  },

  far(b, { ground }) {
    b.move = move;
    const gnd = (u, s) => ground(...place(u, s));
    floors(b);
    lowerStorey(b, gnd, 'far');
    farStairs(b, gnd);
    farVerandas(b);
    drum(b, 'far');
    bigRoof(b, 'far');
    pools(b, null, gnd, 'far');
    minaret(b, gnd, 'far');
    dewan(b, gnd, 5.4);
    mausoleum(b, gnd, 'far');
  },

  solids({ wall, floor, ground }) {
    const gnd = (u, s) => ground(...place(u, s));
    const ring = (list, bottom, top) => wall(list.map(([u, s]) => place(u, s)), bottom, top);
    const line = (p, q, bottom, top) => wall([place(...p), place(...q)], bottom, top, false);
    const rect = (u0, u1, s0, s1) => [[u0, s0], [u1, s0], [u1, s1], [u0, s1]];
    const flat = (pts) => floor(pts.map(([u, y, s]) => {
      const [x, z] = place(u, s);
      return [x, y, z];
    }));
    for (const [u0, u1, s0, s1] of [...MAIN, ...WALKS]) flat([[u0, F, s0], [u1, F, s0], [u1, F, s1], [u0, F, s1]]);
    // the sides of the platform, and railings where it is high
    for (const e of edges(PLATFORM)) {
      line(e.p, e.q, -12, F - 0.1);
      for (const [from, to] of solidParts(e)) {
        const p = lerp(e.p, e.q, from / e.len), q = lerp(e.p, e.q, to / e.len);
        if (Math.min(gnd(...p), gnd(...q), gnd(...lerp(p, q, 0.5))) < F - 0.9) line(p, q, F, F + 1.1);
      }
    }
    line([-34.3, 47.4], [29.7, 47.4], F, F + 1.1);
    line([-34.3, 60.2], [29.7, 60.2], F, F + 1.1);
    for (const st of STAIRS) {
      const { len, y } = stairFoot(st, gnd), [du, ds] = st.dir;
      const P = (d, w) => [st.at[0] + du * d - ds * w, st.at[1] + ds * d + du * w];
      const at = (d, w, h) => [P(d, w)[0], h, P(d, w)[1]];
      flat([at(-0.3, -st.half, F), at(len, -st.half, y), at(len, st.half, y), at(-0.3, st.half, F)]);
      for (const w of [-st.half - 0.3, st.half + 0.3]) line(P(0.4, w), P(len + 0.5, w), y - 1, F + 0.5);
    }
    for (const [u, s] of columnSpots()) line([u - 0.15, s - 0.15], [u + 0.15, s + 0.15], F, F + 4);
    for (const { p, q } of screens()) line(p, q, F, F + 4);
    ring(rect(CU - HALF, CU + HALF, CS - HALF, CS + HALF), F, F + 8);
    ring(rect(CU - HALF - 3.4, CU - HALF, CS - 3.4, CS + 3.4), F, F + 4);
    const [mu, ms] = MINARET;
    ring(rect(mu - 4.6, mu + 4.6, ms - 6.3, ms + 6.3), -8, F + 8);
    for (const pool of POOLS) for (const [p, q] of pool.edge) line(p, q, -12, Math.min(pool.level + 0.6, F - 0.6));
    const [[, south, west, east], [n0, n1, nw, ne]] = DEWAN;
    ring(rect(nw + 3, ne - 3, n0, n1), -8, F + 4);
    ring(rect(west + 3, east - 3, n1, PASS[0]), -8, F + 4);
    ring(rect(west + 3, east - 3, PASS[1], south), -8, F + 4);
    // mausoleum: round plinth, covered way, the feet of the roof
    const [tu, ts] = TOMB;
    const y = gnd(tu, ts) + 0.9;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2, c = ((k + 1) / 24) * Math.PI * 2;
      const p = around(tu, ts, 19.5, a), q = around(tu, ts, 19.5, c);
      flat([[tu, y, ts], [p[0], y, p[1]], [q[0], y, q[1]]]);
    }
    flat([[-91.8, y, 47.8], [-81.8, F, 47.8], [-81.8, F, 57.6], [-91.8, y, 57.6]]);
    line([-91.6, 47.8], [-81.8, 47.8], y - 2, y + 1.1);
    line([-91.6, 57.6], [-81.8, 57.6], y - 2, y + 1.1);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      line(around(tu, ts, 14.4, a), around(tu, ts, 16.5, a), y, y + 3);
    }
  },

  paint: /* glsl */ `
  int own = int(vInfo.x + 0.5);
  if (own >= 20) {
    vec2 w = max(fwidth(vM), 0.0004);
    vec3 base = lin(vPaint.rgb);
    vec4 nz = texture2D(uNoise, vM * 0.09), fine = texture2D(uNoise, vM * 0.9);
    if (own == 20) {
      // grey-white marble slabs with soft veins and darker lines on the column grid
      vec2 g = vM / 1.2, gw = w / 1.2;
      float far = smoothstep(0.3, 1.0, max(gw.x, gw.y));
      float joint = 1.0 - band(g.x, 0.01, 1.0, gw.x) * band(g.y, 0.01, 1.0, gw.y);
      float tone = mix(hash(vec3(floor(g), 2.0)), 0.5, far);
      vec4 v = texture2D(uNoise, vM * 0.23 + tone);
      float vein = (1.0 - smoothstep(0.0, 0.035, abs(v.g - 0.5))) * (1.0 - far);
      vec3 col = base * (0.84 + tone * 0.14 + (nz.g - 0.5) * 0.16) * (1.0 - vein * 0.16) * (1.0 - joint * 0.3 * (1.0 - far));
      vec2 q = vec2((vM.x + 57.4) / 4.89, (vM.y - 34.4) / 4.93), qw = w / 4.9;
      float line = max(band(q.x, -0.04, 0.04, qw.x), band(q.y, -0.04, 0.04, qw.y));
      diffuseColor.rgb = mix(col, lin(vec3(0.42, 0.43, 0.43)) * (0.9 + 0.2 * fine.r), line * 0.8);
      gloss = 0.3 * (1.0 - line * 0.5);
    } else if (own == 21) {
      // white stone: large slabs, faint streaks of rain
      vec2 g = vM / vec2(1.6, 0.9), gw = w / vec2(1.6, 0.9);
      float far = smoothstep(0.3, 1.0, max(gw.x, gw.y));
      float joint = (1.0 - band(g.x, 0.006, 1.0, gw.x) * band(g.y, 0.012, 1.0, gw.y)) * (1.0 - far);
      float streak = texture2D(uNoise, vec2(vM.x * 0.21, vM.y * 0.03)).g;
      diffuseColor.rgb = base * (0.9 + streak * 0.14 + (nz.b - 0.5) * 0.1 + (fine.r - 0.5) * 0.06) * (1.0 - joint * 0.2);
      gloss = 0.1;
      // floodlights wash the white stone after dark
      glow += uNight * diffuseColor.rgb * vec3(1.0, 0.95, 0.85) * (vInfo.y / 255.0) * 0.45;
    } else if (own == 22) {
      // blue-green mosaic in courses that bend with the folds. x: from the ridge, y: down from the top
      vec2 g = vM / 0.42, gw = w / 0.42;
      float far = smoothstep(0.3, 1.0, max(gw.x, gw.y));
      float joint = (1.0 - band(g.x, 0.06, 1.0, gw.x) * band(g.y, 0.06, 1.0, gw.y)) * (1.0 - far);
      float tone = mix(hash(vec3(floor(g), 4.0)), 0.5, far);
      float course = band((vM.y + vM.x * 0.8) / 3.4, 0.0, 0.5, (w.y + w.x) / 3.4);
      vec3 col = base * (0.82 + tone * 0.34) * (0.93 + course * 0.14) * (0.9 + nz.g * 0.2);
      // the two sides of a fold take the light differently
      col *= vInfo.w > 127.0 ? 1.1 : 0.9;
      col = mix(col, vec3(0.30, 0.42, 0.40), joint * 0.45);
      // pale strip beside the ridge, gutter in the valley
      float ridge = 1.0 - smoothstep(0.55, 0.55 + w.x * 1.5, vM.x);
      float gutter = 1.0 - smoothstep(0.3, 0.3 + w.x * 1.5, vM.y * ${VALLEY_TAN.toFixed(4)} - vM.x);
      col = mix(col, lin(vec3(0.72, 0.79, 0.77)), ridge);
      col = mix(col, lin(vec3(0.62, 0.68, 0.68)), gutter * 0.75);
      diffuseColor.rgb = col;
      gloss = 0.22 + 0.12 * tone * (1.0 - far);
      // lamps at the foot of the folds light them after dark
      glow += uNight * col * vec3(0.8, 0.95, 1.05) * (0.28 + 0.5 * smoothstep(6.0, 34.0, vM.y));
    } else if (own == 23) {
      // pierced screen: eight-pointed stars with small diamonds between
      float cell = 0.62;
      vec2 q = fract(vM / cell) - 0.5, a = abs(q), c = 0.5 - a;
      float star = min(max(a.x, a.y), (a.x + a.y) * 0.7071);
      float hole = max(step(star, 0.29), step(c.x + c.y, 0.17));
      float ringIn = step(star, 0.12);
      hole *= 1.0 - ringIn;
      float far = smoothstep(0.07, 0.22, max(w.x, w.y) / cell);
      if (hole > 0.5 && far < 0.5) discard;
      float edge = (1.0 - smoothstep(0.29, 0.36, star)) * (1.0 - far);
      diffuseColor.rgb = base * (0.94 + (nz.g - 0.5) * 0.12) * mix(1.0 - edge * 0.16, 0.72, far);
      gloss = 0.06;
      glow += uNight * diffuseColor.rgb * vec3(1.0, 0.92, 0.75) * (vInfo.y / 255.0) * 0.35;
    } else if (own == 24) {
      // blue stained glass in triangles held by white stone
      float cx = vM.x / 1.1, cy = vM.y / 0.95;
      vec3 t = vec3(cy, cx - cy * 0.5, cx + cy * 0.5);
      vec3 tw = vec3(w.y / 0.95, w.x / 1.1 + w.y / 1.9, w.x / 1.1 + w.y / 1.9);
      float bar = max(max(band(t.x, 0.0, 0.085, tw.x), band(t.y, 0.0, 0.085, tw.y)), band(t.z, 0.0, 0.085, tw.z));
      float far = smoothstep(0.3, 1.0, max(tw.x, tw.y));
      float r = mix(hash(floor(t)), 0.5, far);
      vec3 pane = base * (0.55 + r * 0.8) + lin(vec3(0.04, 0.13, 0.13)) * step(0.7, r);
      vec3 frame = lin(vec3(0.80, 0.79, 0.75));
      diffuseColor.rgb = mix(pane, frame, bar);
      gloss = mix(0.7, 0.06, bar);
      glow += uNight * (1.0 - bar) * mix(vec3(0.25, 0.55, 1.0), vec3(1.0, 0.82, 0.5), step(0.62, r)) * (0.25 + 0.3 * r);
    } else if (own == 25) {
      // hall wall: tall narrow windows of blue glass, a gold frieze on top
      float y = vInfo.w > 127.0 ? vM.y - ${F.toFixed(2)} : vM.y;
      float x = vM.x / 2.3, wx = w.x / 2.3;
      float far = smoothstep(0.25, 0.9, max(wx, w.y));
      float win = band(x, 0.34, 0.66, wx) * once(y, 0.55, 2.9, w.y);
      float high = vInfo.w > 127.0 ? once(y, 3.8, 4.75, w.y) : 0.0;
      float cross = max(band(y / 0.55, 0.0, 0.09, w.y / 0.55), band(x * 6.25, 0.0, 0.08, wx * 6.25));
      vec3 wall = base * (0.93 + (nz.g - 0.5) * 0.1) * (1.0 - 0.14 * band(x, 0.98, 1.02, wx));
      vec3 pane = lin(vec3(0.17, 0.32, 0.46)) * (0.7 + 0.6 * mix(hash(vec3(floor(x), floor(y / 0.55), 6.0)), 0.5, far));
      vec3 col = mix(wall, mix(pane, wall, cross * (1.0 - far)), win);
      vec2 f = vec2(vM.x / 0.5, y / 0.5);
      float lace = step(0.5, abs(fract(f.x + f.y) - 0.5) * 2.0) * step(0.5, abs(fract(f.x - f.y) - 0.5) * 2.0);
      col = mix(col, lin(vec3(0.66, 0.56, 0.34)) * (0.7 + 0.5 * mix(lace, 0.25, far)), high);
      diffuseColor.rgb = col;
      gloss = mix(0.08, 0.7, win * (1.0 - cross));
      glow += uNight * win * (1.0 - cross) * vec3(1.0, 0.8, 0.5) * 0.5;
    } else if (own == 26) {
      // waffle ceiling with a lamp in every few squares
      vec2 g = vM / 0.96, gw = w / 0.96;
      float far = smoothstep(0.3, 1.0, max(gw.x, gw.y));
      float hollow = band(g.x, 0.14, 0.86, gw.x) * band(g.y, 0.14, 0.86, gw.y);
      vec2 q = fract(g) - 0.5;
      diffuseColor.rgb = base * (1.0 - hollow * (0.22 + 0.2 * smoothstep(0.1, 0.36, q.y)));
      vec2 cell = floor(g);
      float lamp = step(mod(cell.x, 5.0), 0.5) * step(mod(cell.y, 5.0), 0.5) * (1.0 - smoothstep(0.14, 0.2, length(q)));
      lamp = mix(lamp, 0.004, far);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.76, 0.66), lamp);
      glow += vec3(1.0, 0.82, 0.55) * lamp * (uNight * 3.0 + 0.1) + uNight * base * vec3(1.0, 0.8, 0.55) * 0.18;
    } else if (own == 27) {
      // minaret: two long slots on every side and rows of small openings; x from the middle of a side
      float x = vM.x, y = vM.y;
      float face = 1.0 - step(10.0, x);
      float slot = band(abs(x), 0.42, 0.66, w.x) * once(fract((y - 9.0) / 6.0) * 6.0, 0.6, 5.3, w.y) * once(y, 9.0, 51.0, w.y);
      float eye = band((x + 0.19) / 0.38, 0.14, 0.86, w.x / 0.38) * once(abs(x), -1.0, 0.95, w.x) * band(y / 0.62, 0.2, 0.8, w.y / 0.62) * once(y, 51.6, 54.8, w.y);
      float course = band(y / 6.0, 0.0, 0.012, w.y / 6.0);
      vec2 g = vM / vec2(0.9, 1.2), gw = w / vec2(0.9, 1.2);
      float joint = (1.0 - band(g.x, 0.008, 1.0, gw.x) * band(g.y, 0.008, 1.0, gw.y)) * (1.0 - smoothstep(0.2, 0.8, max(gw.x, gw.y)));
      float dark = face * max(slot, eye);
      vec3 col = base * (0.92 + (texture2D(uNoise, vec2(x * 0.2, y * 0.02)).g - 0.5) * 0.18) * (1.0 - joint * 0.14) * (1.0 - course * 0.2);
      diffuseColor.rgb = mix(col, lin(vec3(0.24, 0.30, 0.34)), dark);
      gloss = mix(0.16, 0.6, dark);
      glow += uNight * dark * vec3(1.0, 0.82, 0.55) * 0.45;
      glow += uNight * (1.0 - dark) * diffuseColor.rgb * (0.38 + 0.25 * exp(-max(y - 6.0, 0.0) / 14.0) + 0.3 * smoothstep(44.0, 57.0, y));
    } else if (own == 30) {
      // flat roofs: screed in square bays with drain lines and weather stains
      vec2 g = vM / 3.2, gw = w / 3.2;
      float far = smoothstep(0.3, 1.0, max(gw.x, gw.y));
      float joint = (1.0 - band(g.x, 0.012, 1.0, gw.x) * band(g.y, 0.012, 1.0, gw.y)) * (1.0 - far);
      float tone = mix(hash(vec3(floor(g), 8.0)), 0.5, far);
      float stain = texture2D(uNoise, vM * 0.031).g;
      diffuseColor.rgb = base * (0.86 + tone * 0.1 + (stain - 0.5) * 0.45 + (fine.r - 0.5) * 0.1) * (1.0 - joint * 0.3);
      gloss = 0.05;
    } else if (own == 28) {
      // ground storey: rows of windows in the recessed wall, a dark plinth of granite below
      float x = vM.x / 4.9, wx = w.x / 4.9;
      float far = smoothstep(0.25, 0.9, max(wx, w.y / 3.0));
      float rows = once(vM.y, 1.0, 3.1, w.y) + once(vM.y, -2.6, -0.5, w.y);
      float win = band(x, 0.2, 0.8, wx) * min(rows, 1.0);
      float bar = max(band(x * 8.0, 0.0, 0.1, wx * 8.0), band(vM.y / 1.1, 0.0, 0.06, w.y / 1.1));
      vec3 wall = base * (0.9 + (nz.g - 0.5) * 0.2);
      float sur = band(x, 0.17, 0.83, wx) * min(once(vM.y, 0.8, 3.3, w.y) + once(vM.y, -2.8, -0.3, w.y), 1.0);
      wall = mix(wall, lin(vec3(0.84, 0.83, 0.79)), sur);
      wall *= 1.0 - 0.1 * band(vM.y / 0.6, 0.0, 0.05, w.y / 0.6) * (1.0 - sur);
      float r = mix(hash(vec3(floor(x), floor(vM.y / 3.6), 12.0)), 0.5, far);
      vec3 pane = lin(vec3(0.15, 0.2, 0.23)) * (0.7 + 0.6 * r);
      diffuseColor.rgb = mix(wall, mix(pane, lin(vec3(0.55, 0.56, 0.54)), bar * (1.0 - far)), win);
      if (vInfo.w > 127.0) diffuseColor.rgb = mix(diffuseColor.rgb, lin(vec3(0.86, 0.85, 0.82)), band(x, 0.0, 0.11, wx));
      gloss = 0.6 * win * (1.0 - bar);
      glow += uNight * win * (1.0 - bar) * step(r, 0.45) * vec3(1.0, 0.84, 0.6) * 0.3;
    } else {
      // the veranda seen from far off: white columns before a shaded space
      float x = vM.x / 4.9, wx = w.x / 4.9;
      float post = max(band(x, 0.0, 0.1, wx), once(vM.y, ${F.toFixed(2)}, ${(F + 1.1).toFixed(2)}, w.y) * 0.85);
      float shade = mix(0.34, 0.5, band(x, 0.3, 0.7, wx));
      diffuseColor.rgb = base * mix(shade, 0.95, post);
      glow += uNight * (1.0 - post) * vec3(1.0, 0.8, 0.52) * 0.1;
    }
  }
  `,
};
