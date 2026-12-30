// Masjid Putra (1999) beside Putrajaya Lake: rose granite, a patterned pink dome on a drum, eight
// small domed turrets, a courtyard with slim arcades, a tall gate to the square and a 116 m minaret
// in five tiers. The hall is closed, the courtyard is open to walk in through the gate.

import { KIND } from '../world/build.js';

// The mosque is turned 22.5 degrees towards Mecca. u runs from the hall to the gate (east-south-east),
// v to the right of it (south-south-west). (0, 0) is the middle of the main dome.
const COS = Math.cos(Math.PI / 8), SIN = Math.sin(Math.PI / 8);
const MID = [2, -0.3];
const toWorld = (u, v) => [MID[0] + u * COS - v * SIN, MID[1] + u * SIN + v * COS];
const move = (u, y, v) => [MID[0] + u * COS - v * SIN, y, MID[1] + u * SIN + v * COS];

// Levels, in metres above the ground under the dome.
const F = 5.5; // floor of the courtyard and the hall, a little above the square
const ARC = F + 9.5; // roof of the arcades and of the galleries round the hall
const LOW = F + 6; // roof of the outer galleries
const ROOF = 27.5; // roof of the prayer hall
const SPRING = 40.5, APEX = 63.5; // main dome

// Own surfaces (see paint below).
const GRANITE = 20, DOME = 21, CALLI = 22, SCREEN = 23, FLOOR = 24, DOOR = 25, BLIND = 26, CEILING = 27;

const C = {
  rose: 0xbd8a85, deep: 0x9d6866, pale: 0xcaa29c, white: 0xdbd3c8, trim: 0xc9bdb1, roof: 0xab948d,
  dome: 0xb57170, gold: 0xc2a05a, glass: 0x2d3a46, blue: 0x2f4a70, floor: 0xa9978d,
  wood: 0x5a3d2c, lamp: 0xe8ddc0, dark: 0x4a3a38,
};

const rose = (b, hex = C.rose, night = 0.3) => b.use(hex, GRANITE, { night });
const white = (b, night = 0.34) => b.use(C.white, GRANITE, { night });

// ---------- flat walls ----------

// A wall from one place to another, [u, v]. s runs rightwards as seen from outside, d goes inwards.
function wall([u0, v0], [u1, v1]) {
  const len = Math.hypot(u1 - u0, v1 - v0), du = (u1 - u0) / len, dv = (v1 - v0) / len;
  const map = (s, y, d = 0) => [u0 + du * s + dv * d, y, v0 + dv * s - du * d];
  map.len = len;
  return map;
}

// A flat piece of a wall given as [s, y] corners, counter-clockwise seen from outside.
function sheet(b, map, pts, d = 0) {
  b.face(pts.map(([s, y]) => map(s, y, d)), null, pts);
}
const rect = (b, map, s0, s1, y0, y1, d = 0) => sheet(b, map, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], d);

// A band or cornice that sticks out of a wall.
function ledge(b, map, s0, s1, y0, y1, out, ends = true) {
  rect(b, map, s0, s1, y0, y1, -out);
  b.face([map(s0, y1, -out), map(s1, y1, -out), map(s1, y1, 0), map(s0, y1, 0)]);
  b.face([map(s0, y0, 0), map(s1, y0, 0), map(s1, y0, -out), map(s0, y0, -out)]);
  if (!ends) return;
  b.face([map(s0, y0, 0), map(s0, y0, -out), map(s0, y1, -out), map(s0, y1, 0)]);
  b.face([map(s1, y0, -out), map(s1, y0, 0), map(s1, y1, 0), map(s1, y1, -out)]);
}

// ---------- pointed arches ----------

// The right half of a Persian arch, from the spring up to the point.
function curve(a, rise, n) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, k = 1 - t;
    return [k * k * k * a + 3 * k * k * t * a + 3 * k * t * t * 0.52 * a, 3 * k * k * t * 0.6 * rise + 3 * k * t * t * 0.82 * rise + t * t * t * rise];
  });
}

// The whole opening as a loop: up the right side, over the point, down the left.
function loop(c, a, y0, ys, rise, n) {
  const half = curve(a, rise, n);
  const pts = [[c - a, y0], [c + a, y0]];
  for (const [x, y] of half) pts.push([c + x, ys + y]);
  for (let i = n - 1; i >= 0; i--) pts.push([c - half[i][0], ys + half[i][1]]);
  return pts;
}

// The wall between an arch and the box x0..x1, up to top. Below the spring only with jambs.
function spandrel(b, map, c, a, ys, rise, x0, x1, top, { n = 6, y0 = ys, d = 0 } = {}) {
  const half = curve(a, rise, n);
  for (const side of [1, -1]) {
    for (let i = 0; i < n; i++) {
      const [px, py] = half[i], [qx, qy] = half[i + 1];
      const quad = [[c + side * px, ys + py], [c + side * px, top], [c + side * qx, top], [c + side * qx, ys + qy]];
      sheet(b, map, side > 0 ? quad : quad.reverse(), d);
    }
  }
  if (x1 - c - a > 0.01) rect(b, map, c + a, x1, ys, top, d);
  if (c - a - x0 > 0.01) rect(b, map, x0, c - a, ys, top, d);
  if (ys - y0 > 0.01) {
    if (x1 - c - a > 0.01) rect(b, map, c + a, x1, y0, ys, d);
    if (c - a - x0 > 0.01) rect(b, map, x0, c - a, y0, ys, d);
  }
}

// The thickness of the wall seen inside an arch.
function reveal(b, map, c, a, y0, ys, rise, depth, n = 6, d0 = 0) {
  const pts = loop(c, a, y0, ys, rise, n).slice(1);
  pts.push([c - a, y0]);
  let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 0.01) continue;
    b.face([map(p[0], p[1], d0), map(q[0], q[1], d0), map(q[0], q[1], d0 + depth), map(p[0], p[1], d0 + depth)], null, [[0, run], [0, run + l], [depth, run + l], [depth, run]]);
    run += l;
  }
}

// A sunk arched window or door: white edge, sides and something behind.
function niche(b, map, c, a, y0, ys, rise, depth, fill = [C.glass, SCREEN], { n = 4, edge = 0.25 } = {}) {
  if (edge) {
    white(b);
    const inner = curve(a, rise, n), outer = curve(a + edge, rise + edge, n);
    for (const side of [1, -1]) {
      const put = (list) => sheet(b, map, side > 0 ? list : list.reverse(), -0.06);
      for (let i = 0; i < n; i++) {
        put([[c + side * inner[i][0], ys + inner[i][1]], [c + side * outer[i][0], ys + outer[i][1]], [c + side * outer[i + 1][0], ys + outer[i + 1][1]], [c + side * inner[i + 1][0], ys + inner[i + 1][1]]]);
      }
      put([[c + side * a, y0], [c + side * (a + edge), y0], [c + side * (a + edge), ys], [c + side * a, ys]]);
    }
  }
  rose(b, C.deep);
  reveal(b, map, c, a, y0, ys, rise, depth, n);
  b.use(fill[0], fill[1]);
  sheet(b, map, loop(c, a, y0, ys, rise, n), depth);
}

// A wall with a row of sunk arches in it.
function arched(b, map, y0, y1, count, { wide = 0.6, sill = 0.6, head = 1.2, depth = 0.6, color = C.rose, fill, n = 4, edge = 0.22, s0 = 0, s1 = map.len } = {}) {
  const w = (s1 - s0) / count;
  for (let k = 0; k < count; k++) {
    const x0 = s0 + k * w, x1 = x0 + w, c = x0 + w / 2, a = (w * wide) / 2;
    const rise = Math.min(a * 1.15, (y1 - head - y0 - sill) * 0.55), ys = y1 - head - rise;
    rose(b, color);
    spandrel(b, map, c, a, ys, rise, x0, x1, y1, { n, y0: y0 + sill });
    rect(b, map, x0, x1, y0, y0 + sill);
    niche(b, map, c, a, y0 + sill, ys, rise, depth, fill, { n, edge });
  }
}

// A wall with painted arched windows (see paint): for the parts people do not get close to.
function blind(b, map, y0, y1, count, hex = C.rose) {
  b.use(hex, BLIND, { night: 0.3 });
  b.face([map(0, y0), map(map.len, y0), map(map.len, y1), map(0, y1)], null, [[0, 0], [count, 0], [count, 1], [0, 1]]);
}

// ---------- round things ----------

// Turns a flat direction into the mosque's own turn, for soft normals.
const turned = (x, y, z) => [x * COS - z * SIN, y, x * SIN + z * COS];

// Spins a side view [[radius, y], ...] round the point (u, v). cells: the pattern repeats round it.
function spin(b, u, v, prof, sides, { soft = true, cells = 0 } = {}) {
  const tilt = prof.map((_, j) => {
    let nr = 0, ny = 0;
    for (const k of [j - 1, j]) {
      if (k < 0 || k >= prof.length - 1) continue;
      const dr = prof[k + 1][0] - prof[k][0], dy = prof[k + 1][1] - prof[k][1], l = Math.hypot(dr, dy) || 1;
      nr += dy / l;
      ny -= dr / l;
    }
    const l = Math.hypot(nr, ny) || 1;
    return [nr / l, ny / l];
  });
  // How high the pattern is at each ring: cells stay the same shape as the dome closes in.
  const lift = [0];
  for (let j = 1; j < prof.length; j++) {
    const r = Math.max(0.6, (prof[j][0] + prof[j - 1][0]) / 2);
    const ds = Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]);
    lift.push(lift[j - 1] + (cells ? (ds / r) * (cells / (Math.PI * 2)) : ds));
  }
  const at = (i, j) => {
    const q = (i / sides) * Math.PI * 2;
    return [u + Math.cos(q) * prof[j][0], prof[j][1], v + Math.sin(q) * prof[j][0]];
  };
  const normal = (i, j) => {
    const q = (i / sides) * Math.PI * 2;
    return turned(Math.cos(q) * tilt[j][0], tilt[j][1], Math.sin(q) * tilt[j][0]);
  };
  const around = cells || Math.PI * 2 * prof[0][0];
  for (let j = 0; j < prof.length - 1; j++) {
    for (let i = 0; i < sides; i++) {
      const s0 = (-i / sides) * around, s1 = (-(i + 1) / sides) * around;
      b.face([at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1)],
        soft ? [normal(i + 1, j), normal(i, j), normal(i, j + 1), normal(i + 1, j + 1)] : null,
        [[s1, lift[j]], [s0, lift[j]], [s0, lift[j + 1]], [s1, lift[j + 1]]]);
    }
  }
}

// A smooth line through a few points.
function smooth(pts, parts) {
  const out = [], get = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < parts; k++) {
      const t = k / parts, p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      out.push(p1.map((_, j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t * t * t)));
    }
  }
  out.push(pts.at(-1));
  return out;
}

// Side view of a Persian dome: swells a little over its foot and ends in a sharp point.
const BULB = [[0.955, 0], [1, 0.11], [0.995, 0.23], [0.945, 0.37], [0.835, 0.52], [0.675, 0.66], [0.48, 0.775], [0.29, 0.86], [0.14, 0.93], [0.045, 1]];
const bulb = (r, y0, y1, parts) => smooth(BULB, parts).map(([k, h]) => [k * r, y0 + h * (y1 - y0)]);

// Corners of a round shape with n sides, going so that wall(p[i], p[i + 1]) looks outwards.
function corners(u, v, r, n, turn = 0) {
  return Array.from({ length: n }, (_, i) => {
    const q = turn - (i / n) * Math.PI * 2;
    return [u + Math.cos(q) * r, v + Math.sin(q) * r];
  });
}

// An upright many-sided block. each(map, i) draws one side, by default plain.
function prism(b, pts, y0, y1, each = null) {
  pts.forEach((p, i) => {
    const map = wall(p, pts[(i + 1) % pts.length]);
    if (each) each(map, i);
    else rect(b, map, 0, map.len, y0, y1);
  });
}
const lid = (b, pts, y) => b.face(pts.map(([u, v]) => [u, y, v]).reverse());

// The gold spike on top of a dome: balls on a rod and, on the big ones, a crescent.
function finial(b, u, v, y, h) {
  b.use(C.gold, KIND.gold, { night: 0.35 });
  b.tube([u, y - h * 0.05, v], [u, y + h * 0.75, v], h * 0.035, h * 0.016, 5, false);
  for (const [at, r] of [[0.1, 0.11], [0.33, 0.072], [0.5, 0.048]]) {
    const c = y + h * at;
    b.tube([u, c - h * r, v], [u, c, v], h * 0.012, h * r, 6, false);
    b.tube([u, c, v], [u, c + h * r, v], h * r, h * 0.012, 6, false);
  }
  if (h < 3) return;
  // The crescent, open at the top.
  const c = y + h * 0.86, R = h * 0.13;
  let last = null;
  for (let i = 0; i <= 6; i++) {
    const q = Math.PI * (0.72 + (i / 6) * 1.56), w = h * 0.035 * Math.sin((i / 6) * Math.PI) + 0.03;
    const p = [u, c + Math.sin(q) * R, v + Math.cos(q) * R];
    if (last) b.beam(last, p, w, w);
    last = p;
  }
}

// ---------- turrets and pinnacles ----------

// A corner turret: an eight-sided shaft, a wide gallery, an open lantern and a small pink dome.
function turret(b, u, v, base, deck) {
  const shaft = corners(u, v, 3.9, 8, Math.PI / 8);
  if (deck > base + 0.2) {
    rose(b);
    prism(b, shaft, base, deck - 0.9);
  }
  white(b);
  spin(b, u, v, [[3.9, deck - 0.9], [4.5, deck - 0.6], [4.5, deck - 0.35], [5.7, deck], [5.7, deck + 0.45], [3.9, deck + 0.45]], 12, { soft: false });
  rose(b, C.pale);
  spin(b, u, v, [[5.25, deck + 0.45], [5.25, deck + 1.3], [5.05, deck + 1.3], [5.05, deck + 0.45]], 12, { soft: false });
  // The lantern: eight slim posts with pointed arches round a dark core.
  const ring = corners(u, v, 3.45, 8, Math.PI / 8), spring = deck + 2.5, top = deck + 3.55;
  for (const [pu, pv] of ring) {
    white(b);
    b.tube([pu, deck + 0.45, pv], [pu, spring, pv], 0.26, 0.22, 4, false);
  }
  prism(b, ring, spring, top, (map) => {
    rose(b, C.pale);
    spandrel(b, map, map.len / 2, map.len / 2 - 0.25, spring, 0.8, 0, map.len, top, { n: 3 });
  });
  b.use(C.glass, SCREEN);
  prism(b, corners(u, v, 2.3, 8, Math.PI / 8), deck + 0.45, top);
  white(b);
  spin(b, u, v, [[3.45, top], [4.1, top + 0.25], [4.1, top + 0.55], [3.55, top + 0.65], [3.55, top + 0.95]], 12, { soft: false });
  b.use(C.dome, DOME, { night: 0.45 });
  spin(b, u, v, bulb(3.75, top + 0.95, deck + 8.1, 1), 16, { cells: 10 });
  finial(b, u, v, deck + 8.05, 2.6);
}

// A small square post with a pointed cap, for parapets and corners.
function pinnacle(b, u, v, y, h, r = 0.45) {
  white(b);
  b.tube([u, y, v], [u, y + h * 0.62, v], r, r * 0.9, 4, false);
  b.tube([u, y + h * 0.62, v], [u, y + h * 0.7, v], r * 1.3, r * 1.3, 4);
  b.use(C.dome, KIND.paint, { night: 0.35 });
  b.tube([u, y + h * 0.7, v], [u, y + h, v], r * 1.05, 0.02, 4, false);
}

// A cornice, a low parapet and little pointed merlons along the top of a wall.
function parapet(b, map, y, { s0 = 0, s1 = map.len, step = 3.4 } = {}) {
  white(b);
  ledge(b, map, s0, s1, y - 0.45, y, 0.35);
  rose(b, C.pale);
  rect(b, map, s0, s1, y, y + 0.6, -0.12);
  rect(b, wall([map(s1, y, 0.14)[0], map(s1, y, 0.14)[2]], [map(s0, y, 0.14)[0], map(s0, y, 0.14)[2]]), 0, s1 - s0, y, y + 0.6);
  b.face([map(s0, y + 0.6, -0.12), map(s1, y + 0.6, -0.12), map(s1, y + 0.6, 0.14), map(s0, y + 0.6, 0.14)]);
  if (!step) return;
  const n = Math.max(1, Math.round((s1 - s0) / step));
  white(b);
  for (let i = 0; i < n; i++) {
    const c = s0 + ((i + 0.5) * (s1 - s0)) / n;
    sheet(b, map, [[c - 0.32, y + 0.6], [c + 0.32, y + 0.6], [c + 0.3, y + 0.95], [c, y + 1.4], [c - 0.3, y + 0.95]], -0.12);
    sheet(b, map, [[c, y + 1.4], [c + 0.3, y + 0.95], [c + 0.32, y + 0.6], [c - 0.32, y + 0.6], [c - 0.3, y + 0.95]], 0.02); // its back
  }
}

// ---------- the terrace ----------

// Its edge, going round so that every side looks outwards.
const EDGE = [[-50.3, 49.8], [-41.8, 49.8], [-42.2, 59.9], [-28.9, 59.9], [-28.9, 65.6], [50, 65.4], [53.6, 73.8], [58.9, 71.5], [61, 76.3], [78.8, 68.5], [76.7, 63.7], [82, 61.4], [119.4, 60.6], [119.4, 14.9], [135, 14.9], [135, -12.2], [119.4, -12.3], [119.5, -60.2], [80.4, -60.7], [75, -62.9], [77.1, -67.8], [59.4, -75.4], [57.3, -70.6], [51.9, -72.9], [48.3, -65.8], [-30.6, -64.2], [-30.6, -58.3], [-43.8, -58.3], [-43.8, -47], [-50.1, -46.9], [-50.1, -36.5], [-58.6, -36.4], [-58.7, -24.4], [-64.7, -24.3], [-64.8, 25.4], [-59.2, 25.2], [-58.9, 37.7], [-50.2, 37.7]];

const lowest = (ground, p, q) => Math.min(...[0, 0.25, 0.5, 0.75, 1].map((t) => ground(...toWorld(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))));

// The granite base the mosque stands on. Where the ground falls to the lake it has tall arches.
function base(b, ground) {
  EDGE.forEach((p, i) => {
    const q = EDGE[(i + 1) % EDGE.length], map = wall(p, q), g = lowest(ground, p, q);
    if (p[0] === 135 && q[0] === 135) return; // the front steps
    const foot = g - 2, deep = F - g;
    white(b, 0.25);
    ledge(b, map, -0.25, map.len + 0.25, F - 0.5, F + 0.05, 0.3);
    if (deep > 6.5 && map.len > 6) {
      const y0 = Math.max(g + 0.2, F - 13);
      rose(b, C.deep, 0.2);
      rect(b, map, 0, map.len, foot, y0);
      arched(b, map, y0, F - 0.5, Math.max(1, Math.round(map.len / 7.5)), { sill: 0.5, head: 1, depth: 0.9, n: 3, edge: 0 });
    } else {
      rose(b, C.rose, 0.25);
      rect(b, map, 0, map.len, foot, F - 0.5);
    }
    rose(b, C.deep, 0.2);
    ledge(b, map, -0.15, map.len + 0.15, F - 1.35, F - 1.05, 0.15);
  });
}

// ---------- the outer galleries ----------

// Low wings round the hall, with sunk arches and a flat roof.
function galleries(b) {
  const runs = [
    // west, towards the lake
    [[-64.8, -24.3], [-64.8, 25.4]], [[-64.8, 25.4], [-59.2, 25.2]], [[-59.2, 25.2], [-58.9, 37.7]], [[-58.9, 37.7], [-50.2, 37.7]],
    [[-50.1, -36.5], [-58.6, -36.4]], [[-58.6, -36.4], [-58.7, -24.4]], [[-58.7, -24.4], [-64.8, -24.3]],
    // south
    [[-50.3, 49.8], [-41.8, 49.8]], [[-41.8, 49.8], [-42.2, 59.9]], [[-42.2, 59.9], [-28.9, 59.9]], [[-28.9, 59.9], [-28.9, 65.6]],
    [[-28.9, 65.6], [50, 65.4]], [[50, 65.4], [53.6, 73.8]], [[53.6, 73.8], [58.9, 71.5]], [[58.9, 71.5], [61, 76.3]], [[61, 76.3], [78.8, 68.5]], [[78.8, 68.5], [76.7, 63.7]], [[76.7, 63.7], [82, 61.4]],
    // north
    [[80.4, -60.7], [75, -62.9]], [[75, -62.9], [77.1, -67.8]], [[77.1, -67.8], [59.4, -75.4]], [[59.4, -75.4], [57.3, -70.6]], [[57.3, -70.6], [51.9, -72.9]], [[51.9, -72.9], [48.3, -65.8]],
    [[48.3, -65.8], [-30.6, -64.2]], [[-30.6, -64.2], [-30.6, -58.3]], [[-30.6, -58.3], [-43.8, -58.3]], [[-43.8, -58.3], [-43.8, -47]], [[-43.8, -47], [-50.1, -46.9]], [[-50.1, -46.9], [-50.1, -36.5]],
    [[-50.3, 49.8], [-50.2, 37.7]].reverse(),
  ];
  for (const [p, q] of runs) {
    const map = wall(p, q);
    if (map.len > 4) blind(b, map, F, LOW - 0.45, Math.round(map.len / 4.4));
    else {
      rose(b);
      rect(b, map, 0, map.len, F, LOW - 0.5);
    }
    parapet(b, map, LOW, { step: 0 });
  }
  // Their roofs.
  rose(b, C.roof, 0.12);
  const top = (pts) => lid(b, pts, LOW);
  top([[-64.8, 25.4], [-64.8, -24.3], [-50.2, -24.3], [-50.2, 25.3]]);
  top([[-58.9, 37.7], [-59.2, 25.3], [-50.2, 25.3], [-50.2, 37.7]]);
  top([[-58.7, -24.3], [-58.6, -36.4], [-50.2, -36.4], [-50.2, -24.3]]);
  top([[-50.2, -36.5], [-50.1, -46.9], [-43.8, -47], [-43.8, -36.5]]);
  top([[-43.8, -47], [-43.8, -58.3], [22.5, -60], [22.5, -47]]);
  top([[-30.6, -58.3], [-30.6, -64.2], [22.5, -65.2], [22.5, -59.4]]);
  top([[22.5, -60], [22.5, -65.2], [48.3, -65.8], [80.4, -60.7]]);
  top([[48.3, -65.8], [51.9, -72.9], [59.4, -75.4], [77.1, -67.8], [75, -62.9], [80.4, -60.7]]);
  top([[-41.8, 49.8], [24.3, 49.8], [24.3, 65.5], [-28.9, 65.6]]);
  top([[-42.2, 59.9], [-41.8, 49.8], [-28.9, 49.8], [-28.9, 59.9]]);
  top([[24.3, 65.5], [24.3, 60.7], [82, 61.3], [50, 65.4]]);
  top([[50, 65.4], [82, 61.4], [78.8, 68.5], [61, 76.3], [53.6, 73.8]]);
}

// The two H-shaped side pavilions.
const PAVILIONS = [
  [[57.6, -85.7], [51.9, -72.9], [57.3, -70.6], [59.4, -75.4], [77.1, -67.8], [75, -62.9], [80.4, -60.7], [86, -73.4], [80.7, -75.7], [78.5, -71], [60.8, -78.5], [62.9, -83.4]],
  [[59.2, 86.5], [53.6, 73.8], [58.9, 71.5], [61, 76.3], [78.8, 68.5], [76.7, 63.7], [82, 61.4], [87.6, 74], [82.3, 76.3], [80.2, 71.7], [62.5, 79.4], [64.5, 84.2]],
];

function pavilions(b, ground) {
  for (const [k, pts] of PAVILIONS.entries()) {
    // Going round the other way on one side, so both look outwards.
    const ring = k ? [...pts].reverse() : pts;
    const area = ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
    const out = area < 0 ? ring : [...ring].reverse();
    out.forEach((p, i) => {
      const map = wall(p, out[(i + 1) % out.length]), g = lowest(ground, p, out[(i + 1) % out.length]);
      // Below the floor: a row of windows where the ground has fallen away.
      rose(b, C.rose, 0.25);
      if (F - g > 4 && map.len > 4.5) {
        rect(b, map, 0, map.len, g - 2, g);
        blind(b, map, g, F - 0.4, Math.max(1, Math.round(map.len / 5.5)), C.deep);
        rose(b, C.white, 0.25);
        ledge(b, map, 0, map.len, F - 0.4, F, 0.2);
      } else rect(b, map, 0, map.len, g - 2, F);
      if (map.len > 4.5) blind(b, map, F, F + 5.2, Math.max(1, Math.round(map.len / 5.5)));
      else {
        rose(b);
        rect(b, map, 0, map.len, F, F + 5.2);
      }
      parapet(b, map, F + 5.7, { step: 0 });
      rose(b);
      rect(b, map, 0, map.len, F + 5.2, F + 5.25);
    });
    // Roof in two pieces: the bar and the ends.
    rose(b, C.roof, 0.12);
    const s = k ? 1 : -1;
    const piece = (list) => lid(b, s > 0 ? list : [...list].reverse(), F + 5.7);
    piece(k ? [[61, 76.3], [78.8, 68.5], [80.2, 71.7], [62.5, 79.4]] : [[60.8, -78.5], [78.5, -71], [77.1, -67.8], [59.4, -75.4]]);
    piece(k ? [[53.6, 73.8], [58.9, 71.5], [64.5, 84.2], [59.2, 86.5]] : [[57.6, -85.7], [62.9, -83.4], [57.3, -70.6], [51.9, -72.9]]);
    piece(k ? [[76.7, 63.7], [82, 61.4], [87.6, 74], [82.3, 76.3]] : [[80.7, -75.7], [86, -73.4], [80.4, -60.7], [75, -62.9]]);
    // A small dome over the middle of the bar.
    const u = 70, v = k ? 74 : -73.2;
    white(b);
    prism(b, corners(u, v, 3.4, 8, Math.PI / 8), F + 5.7, F + 7.2);
    b.use(C.dome, DOME, { night: 0.45 });
    spin(b, u, v, bulb(3.5, F + 7.2, F + 11.4, 1), 16, { cells: 10 });
    finial(b, u, v, F + 11.35, 2.2);
  }
}

// ---------- the courtyard arcades ----------

// A slim round column with a base and a flared capital.
function column(b, u, v, top, r = 0.3) {
  white(b);
  b.box(u - r - 0.12, u + r + 0.12, F, F + 0.4, v - r - 0.12, v + r + 0.12, 'xXzZ');
  b.tube([u, F + 0.4, v], [u, top - 0.55, v], r, r * 0.82, 6, false);
  b.tube([u, top - 0.55, v], [u, top - 0.15, v], r * 0.85, r * 1.55, 6, false);
}

const SPRINGS = F + 4.3, CEIL = F + 8.4, THICK = 0.7;

// The bays of one run of arcade, the same for drawing and for bumping into.
function bays(map) {
  const n = Math.max(1, Math.round(map.len / 6));
  return { n, w: map.len / n };
}

// One front of an arcade: columns, pointed arches, frieze and parapet.
function arcade(b, p, q, { first = true, last = true, rim = false } = {}) {
  const map = wall(p, q), { n, w } = bays(map);
  const back = wall([map(map.len, 0, THICK)[0], map(map.len, 0, THICK)[2]], [map(0, 0, THICK)[0], map(0, 0, THICK)[2]]);
  for (let k = 0; k <= n; k++) {
    if ((k === 0 && !first) || (k === n && !last)) continue;
    const [u, , v] = map(Math.max(0.35, Math.min(map.len - 0.35, k * w)), 0, THICK / 2);
    column(b, u, v, SPRINGS);
  }
  for (let k = 0; k < n; k++) {
    const x0 = k * w, c = x0 + w / 2, a = w / 2 - 0.36, rise = 2.9;
    rose(b, C.pale);
    spandrel(b, map, c, a, SPRINGS, rise, x0, x0 + w, CEIL, { n: 4 });
    spandrel(b, back, map.len - c, a, SPRINGS, rise, map.len - x0 - w, map.len - x0, CEIL, { n: 4 });
    white(b);
    reveal(b, map, c, a, SPRINGS, SPRINGS, rise, THICK, 4);
    b.face([map(x0 + w - 0.36, SPRINGS, 0), map(x0 + w - 0.36, SPRINGS, THICK), map(x0 + w, SPRINGS, THICK), map(x0 + w, SPRINGS, 0)].reverse());
    b.face([map(x0, SPRINGS, 0), map(x0, SPRINGS, THICK), map(x0 + 0.36, SPRINGS, THICK), map(x0 + 0.36, SPRINGS, 0)].reverse());
    if (!rim) continue;
    // A thin white rim round the arch, on the courtyard side.
    const inner = curve(a, rise, 4), outer = curve(a + 0.22, rise + 0.22, 4);
    for (const side of [1, -1]) {
      for (let i = 0; i < 4; i++) {
        const quad = [[c + side * inner[i][0], SPRINGS + inner[i][1]], [c + side * outer[i][0], SPRINGS + outer[i][1]], [c + side * outer[i + 1][0], SPRINGS + outer[i + 1][1]], [c + side * inner[i + 1][0], SPRINGS + inner[i + 1][1]]];
        sheet(b, map, side > 0 ? quad : quad.reverse(), -0.05);
      }
    }
  }
  rose(b, C.deep);
  rect(b, map, 0, map.len, CEIL, ARC - 0.45);
  rect(b, back, 0, map.len, CEIL, ARC);
  b.use(C.blue, CALLI, { night: 0.25 });
  b.face([map(0, CEIL + 0.12, -0.04), map(map.len, CEIL + 0.12, -0.04), map(map.len, CEIL + 0.62, -0.04), map(0, CEIL + 0.62, -0.04)], null, [[0, 0], [map.len / 0.5, 0], [map.len / 0.5, 1], [0, 1]]);
  parapet(b, map, ARC);
}

// Floors, ceilings, columns inside and the fronts all round the courtyard.
const ARCADES = [
  // towards the courtyard
  [[47.7, -35.4], [96.1, -35.4]].reverse(), [[96.1, 36.4], [47.7, 36.4]].reverse(),
  [[96.1, -35.4], [96.1, -12.3]].reverse(), [[96.1, 14.9], [96.1, 36.4]].reverse(),
  // towards outside
  [[24.3, 60.7], [119.4, 60.6]], [[119.4, -60.2], [22.5, -60]], [[119.4, 60.6], [119.4, 14.9]], [[119.4, -12.3], [119.4, -60.2]],
];
// Rows of columns inside: [from, to].
const INNER = [[[47.7, -47.8], [108, -47.8]], [[47.7, 48.6], [108, 48.6]], [[108, -47.8], [108, -14.5]], [[108, 17], [108, 48.6]]];

function arcades(b) {
  ARCADES.forEach(([p, q], i) => arcade(b, p, q, { rim: i < 4 }));
  // Short ends at the hall side.
  arcade(b, [22.5, -60], [22.5, -47.2], { first: false });
  arcade(b, [24.3, 49.8], [24.3, 60.7], { last: false });
  for (const [p, q] of INNER) {
    const map = wall(p, q), { n, w } = bays(map);
    for (let k = 0; k <= n; k += 2) {
      const [u, , v] = map(k * w, 0);
      column(b, u, v, CEIL, 0.34);
      b.use(C.lamp, KIND.paint, { glow: 0.45 });
      b.tube([u, CEIL - 1.3, v + 1.4], [u, CEIL - 0.9, v + 1.4], 0.22, 0.3, 5);
    }
    // Beams along the row.
    rose(b, C.trim, 0.3);
    b.beam([p[0], CEIL - 0.2, p[1]], [q[0], CEIL - 0.2, q[1]], 0.5, 0.4);
  }
  // Ceiling and roof over the walks.
  for (const [u0, u1, v0, v1] of [[22.5, 119.4, -60.1, -47.2], [47.7, 119.4, -47.2, -35.4], [24.3, 119.4, 49.8, 60.6], [47.7, 119.4, 36.4, 49.8], [96.1, 119.4, -35.4, -12.3], [96.1, 119.4, 14.9, 36.4]]) {
    b.use(C.white, CEILING, { night: 0.4 });
    b.box(u0, u1, CEIL, ARC, v0, v1, 'y');
    rose(b, C.roof, 0.12);
    b.box(u0, u1, CEIL, ARC, v0, v1, 'Y');
  }
}

// The floor of the courtyard and the walks, with a great star in the middle.
function courtyard(b) {
  b.use(C.floor, FLOOR, { night: 0.22 });
  b.box(22.5, 119.45, F - 1, F, -60.2, 60.7, 'Y');
  b.box(119.45, 135, F - 1, F, -12.25, 14.9, 'Y');
  // Lamps and low stone planters in the open courtyard.
  for (const u of [52, 66, 80, 92]) {
    for (const v of [-31, 32]) {
      b.use(C.dark, KIND.steel);
      b.tube([u, F, v], [u, F + 3, v], 0.09, 0.07, 6, false);
      b.use(C.lamp, KIND.paint, { glow: 0.8 });
      b.tube([u, F + 3, v], [u, F + 3.45, v], 0.24, 0.16, 8);
    }
  }
}

// ---------- galleries round the hall ----------

function ringWalls(b) {
  // East, on the courtyard: a taller arcade of deep arches with doors.
  const inset = { fill: [C.wood, DOOR], wide: 0.66, sill: 0.1, head: 1.6, depth: 1.4 };
  arched(b, wall([47.7, 49.6], [47.7, 12]), F, ARC - 0.45, 6, inset);
  arched(b, wall([47.7, -11], [47.7, -47.3]), F, ARC - 0.45, 6, inset);
  parapet(b, wall([47.7, 49.6], [47.7, 12]), ARC);
  parapet(b, wall([47.7, -11], [47.7, -47.3]), ARC);
  // North, south and west: a row of small arches above the low galleries.
  const sides = [[[24.3, 49.8], [47.7, 49.6]], [[-50.3, 49.8], [24.3, 49.8]], [[-50.1, -46.9], [-50.3, 49.8]], [[22.5, -47.2], [-50.1, -46.9]], [[47.7, -47.3], [22.5, -47.2]]];
  for (const [p, q] of sides) {
    const map = wall(p, q);
    blind(b, map, LOW, ARC - 0.45, Math.round(map.len / 4));
    parapet(b, map, ARC, { step: 0 });
  }
  // Under them on the courtyard side of the north and south ends.
  for (const [p, q] of [[[24.3, 49.8], [47.7, 49.6]], [[47.7, -47.3], [22.5, -47.2]]]) {
    const map = wall(p, q);
    arched(b, map, F, LOW, Math.round(map.len / 6), { fill: [C.wood, DOOR], wide: 0.55, sill: 0.1, head: 0.6, depth: 0.8, n: 3 });
  }
  // Roof of the ring.
  rose(b, C.roof, 0.12);
  b.box(-50.2, -31.5, F, ARC, -47, 49.8, 'Y');
  b.box(31.6, 47.7, F, ARC, -47.2, 49.6, 'Y');
  b.box(-31.5, 31.6, F, ARC, 30, 49.8, 'Y');
  b.box(-31.5, 31.6, F, ARC, -46.95, -30.1, 'Y');
}

// A tall square gate face with a deep pointed niche, used for the hall door.
function hallPortal(b) {
  const top = F + 17, u = 50.2;
  const map = wall([u, 12], [u, -11]), mid = map.len / 2;
  rose(b, C.pale);
  spandrel(b, map, mid, 6, F + 8, 6, 2.4, map.len - 2.4, top - 1.6, { n: 8, y0: F });
  rect(b, map, 0, 2.4, F, top);
  rect(b, map, map.len - 2.4, map.len, F, top);
  rect(b, map, 2.4, map.len - 2.4, top - 1.6, top);
  reveal(b, map, mid, 6, F, F + 8, 6, 2.6, 8);
  calliFrame(b, map, mid, 7.5, F, top - 0.5, 0.9);
  // The back of the niche with the great wooden doors.
  const back = wall([u - 2.6, 7.35], [u - 2.6, -6.35]);
  rose(b, C.deep);
  spandrel(b, back, back.len / 2, 3, F + 5, 3, 0.4, back.len - 0.4, F + 15, { y0: F });
  niche(b, back, back.len / 2, 3, F, F + 5, 3, 0.5, [C.wood, DOOR], { n: 6, edge: 0.35 });
  // Sides, back and top of the portal block.
  rose(b);
  for (const [p, q] of [[[47.7, 12], [u, 12]], [[u, -11], [47.7, -11]]]) rect(b, wall(p, q), 0, 2.5, F, top);
  rect(b, wall([47.7, -11], [47.7, 12]), 0, 23, ARC, top);
  b.box(47.7, u, top - 1, top, -11, 12, 'Y');
  parapet(b, map, top);
  for (const v of [-11, 12]) pinnacle(b, u - 0.3, v, top - 2, 7, 0.55);
}

// A blue and white band of writing round an arch, as a square frame.
function calliFrame(b, map, c, half, y0, y1, w) {
  b.use(C.blue, CALLI, { night: 0.3 });
  const band = (pts, uvs) => b.face(pts.map(([s, y]) => map(s, y, -0.07)), null, uvs);
  const up = (y1 - y0) / w, over = (half * 2) / w;
  band([[c - half, y0 + 1], [c - half + w, y0 + 1], [c - half + w, y1 - w], [c - half, y1 - w]], [[0, 1], [0, 0], [up - 2, 0], [up - 2, 1]]);
  band([[c + half - w, y0 + 1], [c + half, y0 + 1], [c + half, y1 - w], [c + half - w, y1 - w]], [[0, 0], [0, 1], [up - 2, 1], [up - 2, 0]]);
  band([[c - half, y1 - w], [c + half, y1 - w], [c + half, y1], [c - half, y1]], [[0, 0], [over, 0], [over, 1], [0, 1]]);
}

// ---------- the prayer hall ----------

function hall(b) {
  const faces = [wall([31.6, 30.1], [31.6, -30.1]), wall([31.6, -30.1], [-31.5, -30.1]), wall([-31.5, -30.1], [-31.5, 30.1]), wall([-31.5, 30.1], [31.6, 30.1])];
  for (const map of faces) {
    const L = map.len, pier = 3.2;
    // A row of tall pointed windows between two corner piers.
    arched(b, map, ARC, ROOF - 2.6, 9, { s0: pier, s1: L - pier, wide: 0.66, sill: 1.1, head: 0.5, depth: 0.9, n: 4, edge: 0.28 });
    rose(b);
    rect(b, map, 0, pier, ARC, ROOF - 2.6);
    rect(b, map, L - pier, L, ARC, ROOF - 2.6);
    // Dark band, writing, pale band.
    rose(b, C.deep);
    ledge(b, map, 0, L, ROOF - 2.6, ROOF - 2.1, 0.2);
    rect(b, map, 0, L, ROOF - 2.1, ROOF - 0.45);
    b.use(C.blue, CALLI, { night: 0.3 });
    b.face([map(pier, ROOF - 1.95, -0.05), map(L - pier, ROOF - 1.95, -0.05), map(L - pier, ROOF - 0.7, -0.05), map(pier, ROOF - 0.7, -0.05)], null, [[0, 0], [(L - 2 * pier) / 1.25, 0], [(L - 2 * pier) / 1.25, 1], [0, 1]]);
    parapet(b, map, ROOF, { step: 2.2 });
    for (const s of [0.45, pier - 0.3, L - pier + 0.3, L - 0.45]) {
      white(b);
      ledge(b, map, s - 0.22, s + 0.22, ARC, ROOF - 2.6, 0.22);
    }
  }
  rose(b, C.roof, 0.12);
  b.box(-31.5, 31.6, ARC, ROOF, -30.1, 30.1, 'Y');
}

// ---------- the drum and the main dome ----------

function dome(b) {
  // A low sixteen-sided base.
  const low = corners(0, 0, 24.4, 16, Math.PI / 16);
  prism(b, low, ROOF, ROOF + 2.7, (map) => {
    rose(b, C.rose, 0.3);
    rect(b, map, 0, map.len, ROOF, ROOF + 2.3);
    white(b);
    ledge(b, map, -0.15, map.len + 0.15, ROOF + 2.3, ROOF + 2.7, 0.35, false);
  });
  rose(b, C.roof, 0.25);
  lid(b, low, ROOF + 2.7);
  // The drum: 32 pointed windows.
  const drum = corners(0, 0, 20.3, 32, 0);
  const y0 = ROOF + 2.7, y1 = 39;
  prism(b, drum, y0, y1, (map) => {
    arched(b, map, y0, y1, 1, { wide: 0.6, sill: 1.1, head: 1.4, depth: 0.7, color: C.pale, n: 3, edge: 0 });
    white(b);
    ledge(b, map, -0.05, 0.42, y0, y1, 0.3);
  });
  prism(b, drum, y1, SPRING, (map) => {
    b.use(C.blue, CALLI, { night: 0.35 });
    b.face([map(0, y1, -0.04), map(map.len, y1, -0.04), map(map.len, y1 + 0.7, -0.04), map(0, y1 + 0.7, -0.04)], null, [[0, 0], [map.len / 0.7, 0], [map.len / 0.7, 1], [0, 1]]);
    white(b, 0.4);
    ledge(b, map, -0.1, map.len + 0.1, y1 + 0.7, SPRING - 0.2, 0.55, false);
    rect(b, map, 0, map.len, SPRING - 0.2, SPRING + 0.35, -0.1);
  });
  // Sixteen piers with pointed caps round the drum.
  for (let i = 0; i < 16; i++) {
    const q = (i / 16) * Math.PI * 2;
    const pu = Math.cos(q) * 22.4, pv = Math.sin(q) * 22.4;
    const pier = corners(pu, pv, 1.5, 4, q + Math.PI / 4);
    rose(b, C.pale);
    prism(b, pier, ROOF + 2.7, 35.4);
    white(b);
    prism(b, corners(pu, pv, 1.85, 4, q + Math.PI / 4), 35.4, 36);
    lid(b, corners(pu, pv, 1.85, 4, q + Math.PI / 4), 36);
    b.use(C.dome, KIND.paint, { night: 0.4 });
    spin(b, pu, pv, [[1.05, 36], [1.1, 36.9], [0.75, 37.9], [0.25, 38.7], [0.05, 39.2]], 8);
    b.use(C.gold, KIND.gold, { night: 0.35 });
    b.tube([pu, 39.1, pv], [pu, 40.3, pv], 0.1, 0.02, 4, false);
  }
  // The dome itself.
  b.use(C.dome, DOME, { night: 0.5 });
  spin(b, 0, 0, bulb(19.6, SPRING + 0.3, APEX, 2), 52, { cells: 28 });
  white(b, 0.5);
  spin(b, 0, 0, [[19.0, SPRING + 0.25], [19.2, SPRING + 0.95], [18.85, SPRING + 1.15]], 56, { soft: false });
  // The gold cap and spire.
  b.use(C.gold, KIND.gold, { night: 0.4 });
  spin(b, 0, 0, [[1.5, APEX - 0.75], [1.55, APEX - 0.2], [0.7, APEX + 0.5], [0.35, APEX + 1.6]], 12);
  finial(b, 0, 0, APEX + 1.2, 11.6);
}

// ---------- the minaret ----------

const MINARET = [78.3, 23.7];

// A balcony: stepped brackets like a honeycomb, a deck and a rail.
function balcony(b, y, r) {
  const [u, v] = MINARET;
  white(b, 0.4);
  spin(b, u, v, [[r, y - 1.8], [r + 0.45, y - 1.45], [r + 0.4, y - 1.2], [r + 1, y - 0.8], [r + 0.95, y - 0.55], [r + 1.6, y - 0.1], [r + 1.6, y + 0.2], [r, y + 0.2]], 12, { soft: false });
  rose(b, C.pale, 0.4);
  spin(b, u, v, [[r + 1.5, y + 0.2], [r + 1.5, y + 1.25], [r + 1.28, y + 1.25], [r + 1.28, y + 0.2]], 12, { soft: false });
  for (const [pu, pv] of corners(u, v, r + 1.4, 4)) pinnacle(b, pu, pv, y + 1.2, 1.3, 0.2);
}

function minaret(b) {
  const [u, v] = MINARET;
  const foot = corners(u, v, 5.6, 8, Math.PI / 8);
  prism(b, foot, F, F + 3.6, (map) => {
    arched(b, map, F, F + 3.2, 1, { wide: 0.5, sill: 0.1, head: 0.35, depth: 0.4, fill: [C.wood, DOOR] });
    white(b);
    ledge(b, map, -0.1, map.len + 0.1, F + 3.2, F + 3.6, 0.3, false);
  });
  lid(b, foot, F + 3.6);
  const tiers = [[F + 3.6, 40, 4.5], [40.2, 61, 3.75], [61.2, 79.5, 3.05], [79.7, 95, 2.45]];
  tiers.forEach(([y0, y1, r], t) => {
    const shaft = corners(u, v, r, 8, Math.PI / 8);
    prism(b, shaft, y0, y1, (map) => {
      // Tall sunk arches near the top of every tier.
      const win = Math.min(y1 - y0 - 3, 8.5), top = y1 - 1.8;
      rose(b, C.rose, 0.4);
      rect(b, map, 0, map.len, y0, top - win);
      arched(b, map, top - win, y1, 1, { wide: 0.56, sill: 0, head: 1.8, depth: 0.35, n: 3, edge: 0 });
      // White bands.
      white(b, 0.4);
      for (const y of [y0 + 1.4, top - win - 0.9]) if (y > y0 + 0.5) ledge(b, map, -0.05, map.len + 0.05, y, y + 0.35, 0.12, false);
    });
    // Slim ribs on the corners give the star shape of the plan.
    white(b, 0.4);
    for (const [pu, pv] of shaft) b.tube([pu, y0, pv], [pu, y1 - 1.8, pv], r * 0.12, r * 0.11, 4, false);
    balcony(b, y1, r - 0.05);
  });
  // The lantern on top with its small pointed dome.
  const ring = corners(u, v, 2.05, 8, Math.PI / 8);
  for (const [pu, pv] of ring) {
    white(b, 0.45);
    b.tube([pu, 95.2, pv], [pu, 101.4, pv], 0.24, 0.2, 6, false);
  }
  prism(b, ring, 101.4, 102.6, (map) => {
    rose(b, C.pale, 0.45);
    spandrel(b, map, map.len / 2, map.len / 2 - 0.2, 101.4, 0.75, 0, map.len, 102.6, { n: 3 });
  });
  b.use(C.glass, SCREEN);
  prism(b, corners(u, v, 1.2, 8, Math.PI / 8), 95.2, 102.6);
  white(b, 0.45);
  spin(b, u, v, [[2.05, 102.6], [2.6, 102.9], [2.6, 103.3], [2.1, 103.5], [2.1, 104]], 16, { soft: false });
  b.use(C.dome, DOME, { night: 0.55 });
  spin(b, u, v, bulb(2.4, 104, 110.2, 1), 16, { cells: 8 });
  finial(b, u, v, 110.15, 6.2);
}

// ---------- the gate to the square ----------

const GATE = { u: 135, back: 127, v: 1.35, half: 13.55, top: F + 21 };
const DOORWAY = [-2.15, 4.85]; // the way through, between these v

// Rows of little pointed niches, one over the other, filling the top of the great arch.
function honeycomb(b, v0) {
  for (let k = 0; k < 5; k++) {
    const y = F + 9.6 + k * 1.35, u = 129.7 + k * 0.95;
    // How wide the great arch is at this height.
    const half = curve(7.5, 7.5, 24);
    const rel = y + 1.3 - (F + 10);
    const fit = half.reduce((a, [x, h]) => (h <= Math.max(0, rel) ? Math.min(a, x) : a), 7.5) - 0.05;
    if (fit < 0.5) break;
    const map = wall([u, v0 + fit], [u, v0 - fit]), n = Math.max(1, Math.round((fit * 2) / 1.45));
    const w = map.len / n;
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * w;
      if (k % 2) white(b, 0.3);
      else rose(b, C.pale);
      spandrel(b, map, c, w * 0.4, y, 0.85, i * w, (i + 1) * w, y + 1.35, { n: 2, y0: y - 0.12 });
      b.use(k % 2 ? C.deep : C.blue, GRANITE, { night: 0.25 });
      sheet(b, map, loop(c, w * 0.4, y - 0.12, y, 0.8, 2), 0.55);
    }
    rose(b, C.deep);
    b.face([map(0, y - 0.12, 0), map(0, y - 0.12, 0.85), map(map.len, y - 0.12, 0.85), map(map.len, y - 0.12, 0)].reverse());
  }
}

function gate(b) {
  const { u, back, v, half, top } = GATE;
  const map = wall([u, v + half], [u, v - half]), mid = half;
  // The square front.
  rose(b, C.pale);
  spandrel(b, map, mid, 7.5, F + 10, 7.5, mid - 8, mid + 8, top - 2.6, { n: 7, y0: F });
  rect(b, map, mid - 8, mid + 8, top - 2.6, top - 0.45);
  white(b);
  const inner = curve(7.5, 7.5, 7), outer = curve(8, 8, 7);
  for (const side of [1, -1]) {
    for (let i = 0; i < 7; i++) {
      const quad = [[mid + side * inner[i][0], F + 10 + inner[i][1]], [mid + side * outer[i][0], F + 10 + outer[i][1]], [mid + side * outer[i + 1][0], F + 10 + outer[i + 1][1]], [mid + side * inner[i + 1][0], F + 10 + inner[i + 1][1]]];
      sheet(b, map, side > 0 ? quad : quad.reverse(), -0.12);
    }
    const jamb = [[mid + side * 7.5, F], [mid + side * 8, F], [mid + side * 8, F + 10], [mid + side * 7.5, F + 10]];
    sheet(b, map, side > 0 ? jamb : jamb.reverse(), -0.12);
  }
  calliFrame(b, map, mid, 9.6, F, top - 0.9, 1.35);
  // Outer strips with two blind arches each.
  for (const s0 of [0, mid + 8]) {
    const strip = { s0, s1: s0 + mid - 8 };
    for (const [y0, y1] of [[F, F + 9], [F + 9, F + 16]]) arched(b, map, y0, y1, 1, { ...strip, wide: 0.55, sill: 0.8, head: 0.9, depth: 0.5 });
    rose(b, C.pale);
    rect(b, map, strip.s0, strip.s1, F + 16, top - 0.45);
  }
  // The deep niche, its doorway and the honeycomb vault.
  rose(b, C.rose, 0.35);
  reveal(b, map, mid, 7.5, F, F + 10, 7.5, 5.5, 7);
  const rear = wall([129.5, v + 7.5], [129.5, v - 7.5]);
  rose(b, C.pale, 0.35);
  spandrel(b, rear, 7.5, 3.5, F + 5.4, 3.3, 0, 15, F + 9.6, { n: 5, y0: F });
  rect(b, rear, 0, 15, F + 9.6, F + 18); // closes the whole back of the vault
  calliFrame(b, rear, 7.5, 4.8, F, F + 9.6, 0.8);
  honeycomb(b, v);
  // Top, sides and back of the gate block.
  for (const [p, q] of [[[back, v + half], [u, v + half]], [[u, v - half], [back, v - half]], [[back, v - half], [back, v + half]]]) {
    const side = wall(p, q);
    if (side.len < 10) arched(b, side, F, F + 13, 1, { wide: 0.55, sill: 0.5, head: 1.4, depth: 0.6 });
    else {
      rose(b);
      rect(b, side, 0, side.len, F, F + 13);
    }
    rose(b, C.pale);
    rect(b, side, 0, side.len, F + 13, top - 0.45);
    parapet(b, side, top);
  }
  parapet(b, map, top, { step: 1.8 });
  rose(b, C.trim, 0.12);
  b.box(back, u, top - 1, top, v - half, v + half, 'Y');
  // Slim turrets on the four corners.
  for (const [pu, pv] of [[u - 0.2, v + half - 0.2], [u - 0.2, v - half + 0.2], [back + 0.2, v + half - 0.2], [back + 0.2, v - half + 0.2]]) {
    rose(b, C.pale);
    prism(b, corners(pu, pv, 0.95, 8, Math.PI / 8), F, top + 2.4);
    white(b);
    for (const y of [F + 16, top + 0.4]) spin(b, pu, pv, [[0.9, y], [1.25, y + 0.15], [1.25, y + 0.35], [0.9, y + 0.5]], 8, { soft: false });
    spin(b, pu, pv, [[0.95, top + 2.4], [1.35, top + 2.7], [1.0, top + 3]], 8, { soft: false });
    b.use(C.dome, DOME, { night: 0.45 });
    spin(b, pu, pv, [[1.15, top + 3], [1.2, top + 3.6], [0.8, top + 4.3], [0.05, top + 5]], 10, { cells: 6 });
    finial(b, pu, pv, top + 4.95, 1.6);
  }
  vestibule(b);
}

// The hall behind the gate, with the way through into the courtyard.
function vestibule(b) {
  const { back, v, half } = GATE;
  const top = F + 12, [d0, d1] = DOORWAY;
  // Outer sides.
  for (const [p, q] of [[[106.4, v + half], [back, v + half]], [[back, v - half], [106.4, v - half]]]) {
    const map = wall(p, q);
    arched(b, map, F, top - 0.45, 4, { sill: 0.4, head: 0.9, depth: 0.6, wide: 0.55 });
    parapet(b, map, top);
  }
  // The face towards the courtyard.
  const west = wall([106.4, v - half], [106.4, v + half]);
  rose(b, C.pale);
  spandrel(b, west, half, 3.5, F + 5.4, 3.3, half - 4.5, half + 4.5, top - 0.45, { n: 8, y0: F });
  arched(b, west, F, top - 0.45, 2, { s0: 0, s1: half - 4.5, sill: 0.3, head: 1, depth: 0.5 });
  arched(b, west, F, top - 0.45, 2, { s0: half + 4.5, s1: half * 2, sill: 0.3, head: 1, depth: 0.5 });
  calliFrame(b, west, half, 4.4, F, F + 10.6, 0.7);
  parapet(b, west, top);
  // The passage.
  rose(b, C.pale, 0.55);
  for (const [p, q] of [[[106.4, d0], [129.5, d0]], [[129.5, d1], [106.4, d1]]]) {
    const map = wall(p, q);
    arched(b, map, F, F + 8.7, 4, { sill: 0.3, head: 1.2, depth: 0.45, wide: 0.55, color: C.pale });
  }
  b.use(C.white, CEILING, { night: 0.55 });
  b.box(106.4, 129.5, F + 8.7, F + 9, d0, d1, 'y');
  for (const pu of [112, 118, 124]) {
    b.use(C.lamp, KIND.paint, { glow: 0.55 });
    b.tube([pu, F + 7.6, v], [pu, F + 8.2, v], 0.3, 0.45, 8);
    b.use(C.gold, KIND.gold);
    b.tube([pu, F + 8.2, v], [pu, F + 8.7, v], 0.05, 0.05, 4, false);
  }
  rose(b, C.trim, 0.12);
  b.box(106.4, back, F, top, v - half, v + half, 'Y');
  // A small dome over the middle of the hall.
  white(b);
  prism(b, corners(117, v, 6, 16, 0), top, top + 2.4);
  b.use(C.dome, DOME, { night: 0.45 });
  spin(b, 117, v, bulb(6.2, top + 2.4, top + 9.6, 1), 24, { cells: 14 });
  finial(b, 117, v, top + 9.5, 3.6);
}

// The inner gate is open: drawn apart so nothing fills the arch.
function innerGate(b) {
  const top = F + 12, map = wall([96.1, -12.3], [96.1, 14.9]), mid = 13.65;
  const behind = wall([96.9, 14.9], [96.9, -12.3]);
  rose(b, C.pale);
  spandrel(b, map, mid, 4.6, F + 5.4, 4.3, 0, map.len, top - 0.45, { n: 8, y0: F });
  spandrel(b, behind, map.len - mid, 4.6, F + 5.4, 4.3, 0, map.len, top - 0.45, { n: 8, y0: F });
  white(b);
  reveal(b, map, mid, 4.6, F, F + 5.4, 4.3, 0.8, 8);
  calliFrame(b, map, mid, 6, F, top - 0.7, 0.8);
  for (const s0 of [0.6, map.len - 7]) arched(b, map, F + 0.02, top - 2, 1, { s0, s1: s0 + 6.4, wide: 0.5, sill: 0.6, head: 1, depth: 0.35 });
  parapet(b, map, top);
  parapet(b, behind, top);
  rose(b, C.trim, 0.2);
  b.box(96.1, 96.9, top - 1, top, -12.3, 14.9, 'YzZ');
  b.use(C.white, CEILING, { night: 0.55 });
  b.box(96.9, 106.4, F + 10.2, top, -12.3, 14.9, 'y');
  rose(b, C.roof, 0.12);
  b.box(96.9, 106.4, F + 10.2, top, -12.3, 14.9, 'Y');
  rose(b);
  b.box(96.9, 106.4, F + 8.4, top, -12.3, 14.9, 'zZ');
  for (const v of [-12.3, 14.9]) pinnacle(b, 96.5, v, top, 4, 0.5);
}

// The steps from the square up into the gate.
function steps(ground) {
  const g = ground(...toWorld(137, GATE.v));
  const n = Math.max(1, Math.ceil((F - g) / 0.155));
  return { g: F - n * 0.155, n, run: n * 0.36 };
}

function frontSteps(b, ground) {
  const { g, run } = steps(ground);
  b.use(C.floor, KIND.stone, { night: 0.2 });
  b.steps(135 + run, 135, g, F, -12.2, 14.9, 0.155);
  for (const [v, side] of [[-12.2, 1], [14.9, -1]]) {
    const pts = [[135, g - 2, v], [135 + run, g - 2, v], [135 + run, g, v], [135, F, v]];
    b.face(side > 0 ? pts.reverse() : pts);
  }
}

// ---------- near, far and solids ----------

function near(b, { ground }) {
  b.move = move;
  base(b, ground);
  courtyard(b);
  galleries(b);
  pavilions(b, ground);
  arcades(b);
  ringWalls(b);
  hallPortal(b);
  hall(b);
  dome(b);
  for (const su of [-1, 1]) {
    for (const sv of [-1, 1]) {
      turret(b, su * 24.5, sv * 23, ROOF, 28.4);
      turret(b, su * 36.4, sv * 35.3, ARC, 17.3);
    }
  }
  minaret(b);
  gate(b);
  innerGate(b);
  frontSteps(b, ground);
  b.move = null;
}

// A plain wall with a row of dark pointed windows painted on as flat shapes.
function farWindows(b, map, y0, y1, count, color = C.rose) {
  rose(b, color);
  rect(b, map, 0, map.len, y0, y1);
  b.use(C.dark, KIND.paint, { night: 0.1 });
  const w = map.len / count;
  for (let k = 0; k < count; k++) {
    const c = (k + 0.5) * w, a = w * 0.27, h = y1 - y0;
    sheet(b, map, [[c - a, y0 + h * 0.15], [c + a, y0 + h * 0.15], [c + a, y0 + h * 0.62], [c, y0 + h * 0.82], [c - a, y0 + h * 0.62]], -0.3);
  }
}

// A block in the mosque's own directions, with a window row on the sides asked for.
function farBlock(b, u0, u1, v0, v1, y0, y1, bay = 6, color = C.rose) {
  for (const [p, q] of [[[u0, v1], [u1, v1]], [[u1, v1], [u1, v0]], [[u1, v0], [u0, v0]], [[u0, v0], [u0, v1]]]) {
    const map = wall(p, q);
    if (bay) farWindows(b, map, y0, y1, Math.max(1, Math.round(map.len / bay)), color);
    else {
      rose(b, color);
      rect(b, map, 0, map.len, y0, y1);
    }
  }
  rose(b, C.roof, 0.12);
  lid(b, [[u0, v1], [u0, v0], [u1, v0], [u1, v1]], y1);
}

function far(b, { ground }) {
  b.move = move;
  // Base, galleries and arcades.
  const g = ground(...toWorld(-60, 0)) - 8;
  farBlock(b, -64.8, 22.5, -58, 58, g, F, 0, C.deep);
  farBlock(b, 22.5, 119.4, -60.2, 60.7, -4, F, 0, C.deep);
  farBlock(b, -64.8, -50.2, -30, 32, F, LOW, 5);
  farBlock(b, -50.2, 24.3, -62, 65, F, LOW, 0);
  farBlock(b, -50.2, 47.7, -47, 49.8, LOW, ARC, 8);
  for (const [u0, u1, v0, v1] of [[24.3, 119.4, -60.2, -35.4], [24.3, 119.4, 36.4, 60.7], [96.1, 119.4, -35.4, 36.4]]) farBlock(b, u0, u1, v0, v1, F, ARC, 7, C.pale);
  farBlock(b, 47.7, 50.2, -11, 12, F, F + 17, 0, C.pale);
  farBlock(b, 127, 135, -12.2, 14.9, F, F + 21, 0, C.pale);
  b.use(C.dark, KIND.paint);
  sheet(b, wall([135, 14.9], [135, -12.2]), loop(13.55, 7.5, F, F + 10, 7.5, 4), -0.2);
  farBlock(b, 119.4, 127, -12.2, 14.9, F, F + 12, 0, C.pale);
  // Hall, drum and dome.
  farBlock(b, -31.5, 31.6, -30.1, 30.1, ARC, ROOF, 6.5);
  rose(b);
  prism(b, corners(0, 0, 24.4, 16, Math.PI / 16), ROOF, ROOF + 2.7);
  lid(b, corners(0, 0, 24.4, 16, Math.PI / 16), ROOF + 2.7);
  prism(b, corners(0, 0, 20.4, 16, Math.PI / 16), ROOF + 2.7, SPRING, (map) => farWindows(b, map, ROOF + 2.7, SPRING, 1, C.pale));
  white(b, 0.4);
  spin(b, 0, 0, [[20.4, SPRING - 1], [21, SPRING - 0.5], [19, SPRING + 0.3]], 24, { soft: false });
  b.use(C.dome, DOME, { night: 0.5 });
  spin(b, 0, 0, bulb(19.6, SPRING + 0.3, APEX, 1), 24, { cells: 28 });
  b.use(C.gold, KIND.gold, { night: 0.4 });
  b.tube([0, APEX - 0.5, 0], [0, APEX + 6, 0], 0.8, 0.3, 4, false);
  b.tube([0, APEX + 6, 0], [0, APEX + 12.6, 0], 0.3, 0.1, 4, false);
  // Corner turrets.
  for (const su of [-1, 1]) {
    for (const sv of [-1, 1]) {
      for (const [u, v, y0, deck] of [[su * 24.5, sv * 23, ROOF, 28.4], [su * 36.4, sv * 35.3, ARC, 17.3]]) {
        rose(b, C.pale);
        prism(b, corners(u, v, 3.8, 6), y0, deck + 4.4);
        white(b);
        b.tube([u, deck - 0.4, v], [u, deck + 0.5, v], 5.6, 5.6, 8, false);
        b.use(C.dome, DOME, { night: 0.45 });
        spin(b, u, v, [[3.8, deck + 4.4], [3.6, deck + 5.8], [2.2, deck + 7.2], [0.2, deck + 8.1]], 8, { cells: 10 });
      }
    }
  }
  // Minaret.
  const [mu, mv] = MINARET;
  for (const [y0, y1, r] of [[F, 40, 4.5], [40, 61, 3.75], [61, 79.5, 3.05], [79.5, 95, 2.45], [95, 104, 2]]) {
    rose(b);
    b.tube([mu, y0, mv], [mu, y1, mv], r, r, 8, false);
    white(b, 0.4);
    b.tube([mu, y1 - 1.2, mv], [mu, y1 + 0.8, mv], r, r + 1.5, 8, false);
  }
  b.use(C.dome, DOME, { night: 0.55 });
  spin(b, mu, mv, [[2.4, 104], [2.3, 106], [1.2, 108.5], [0.15, 110.2]], 8, { cells: 8 });
  b.use(C.gold, KIND.gold, { night: 0.4 });
  b.tube([mu, 110, mv], [mu, 116.3, mv], 0.3, 0.08, 4, false);
  b.move = null;
}

function solids({ wall: block, floor, ground }) {
  const ring = (pts, y0, y1, closed = true) => block(pts.map(([u, v]) => toWorld(u, v)), y0, y1, closed);
  const slab = (u0, u1, v0, v1, y) => floor([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const [x, z] = toWorld(u, v); return [x, y, z]; }));
  const [d0, d1] = DOORWAY;
  slab(22.5, 119.45, -60.2, 60.7, F);
  slab(119.45, 135, -12.25, 14.9, F);
  const { g, run } = steps(ground);
  floor([[135, F, -12.2], [135 + run, g, -12.2], [135 + run, g, 14.9], [135, F, 14.9]].map(([u, y, v]) => { const [x, z] = toWorld(u, v); return [x, y, z]; }));
  // The edge of the walks, open at the gate.
  const top = F + 1.3;
  ring([[106.4, d0], [129.5, d0], [129.5, -6.15], [135, -6.15], [135, -12.2], [119.4, -12.3], [119.5, -60.2], [22.5, -60], [22.5, -47.2], [47.7, -47.3], [47.7, -11], [50.2, -11], [50.2, 12], [47.7, 12], [47.7, 49.6], [24.3, 49.8], [24.3, 60.7], [119.4, 60.6], [119.4, 14.9], [135, 14.9], [135, 8.85], [129.5, 8.85], [129.5, d1], [106.4, d1]], -20, top, false);
  ring([[106.4, d0], [106.4, -12.3], [119.4, -12.3]], F, top, false);
  ring([[106.4, d1], [106.4, 14.9], [119.4, 14.9]], F, top, false);
  ring([[96.1, -12.3], [96.9, -12.3], [96.9, -3.3], [96.1, -3.3]], F, top);
  ring([[96.1, 6], [96.9, 6], [96.9, 14.9], [96.1, 14.9]], F, top);
  // The galleries behind, towards the lake.
  ring([[22.5, -60], [22.5, -65.2], [-30.6, -64.2], [-30.6, -58.3], [-43.8, -58.3], [-43.8, -47], [-50.1, -46.9], [-50.1, -36.5], [-58.6, -36.4], [-58.7, -24.4], [-64.7, -24.3], [-64.8, 25.4], [-59.2, 25.2], [-58.9, 37.7], [-50.2, 37.7], [-50.3, 49.8], [-41.8, 49.8], [-42.2, 59.9], [-28.9, 59.9], [-28.9, 65.6], [24.3, 65.5], [24.3, 60.7]], -20, top, false);
  ring([[22.5, -60.2], [80.4, -60.7], [48.3, -65.8], [22.5, -65.2]], -12, F);
  ring([[24.3, 60.9], [82, 61.4], [50, 65.4], [24.3, 65.5]], -16, F);
  for (const pts of PAVILIONS) ring(pts, -16, F + 5);
  // Columns, lamps and the minaret.
  const post = (u, v, r) => ring([[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]], F, F + 3);
  for (const [p, q] of ARCADES) {
    const map = wall(p, q), { n, w } = bays(map);
    for (let k = 0; k <= n; k++) {
      const [u, , v] = map(Math.max(0.35, Math.min(map.len - 0.35, k * w)), 0, THICK / 2);
      post(u, v, 0.32);
    }
  }
  for (const [p, q] of INNER) {
    const map = wall(p, q), { n, w } = bays(map);
    for (let k = 0; k <= n; k += 2) {
      const [u, , v] = map(k * w, 0);
      post(u, v, 0.34);
    }
  }
  ring(corners(...MINARET, 5.6, 8, Math.PI / 8), F, F + 4);
}

// ---------- the surfaces of its own ----------

const paint = /* glsl */ `
  int kind = int(vInfo.x + 0.5);
  vec2 w2 = fwidth(vM);
  float wide2 = max(w2.x, w2.y);
  if (kind == ${GRANITE}) {
    // Rose granite in large blocks, with a fine grain close by.
    vec2 g = vec2(vM.x / 1.5 + mod(floor(vM.y / 0.75), 2.0) * 0.5, vM.y / 0.75), gw = w2 / vec2(1.5, 0.75);
    float fade = smoothstep(0.25, 0.9, max(gw.x, gw.y));
    float joint = 1.0 - band(g.x, 0.008, 1.0, gw.x) * band(g.y, 0.016, 1.0, gw.y);
    float tone = mix(hash(vec3(floor(g), 4.0)), 0.5, fade);
    float grain = (texture2D(uNoise, vM * 2.6).r - 0.5) * (1.0 - smoothstep(0.008, 0.04, wide2));
    float cloud = texture2D(uNoise, vM * 0.035).b - 0.5;
    diffuseColor.rgb = lin(vPaint.rgb) * (0.91 + tone * 0.16 + grain * 0.3 + cloud * 0.14) * (1.0 - joint * 0.2);
    gloss = 0.14 * (1.0 - joint);
  } else if (kind == ${DOME}) {
    // Interlocking lozenges, white lines on two tones of rose. x counts them round the dome, y up it.
    vec2 q = vec2(vM.x, vM.y / 1.45);
    vec2 d = vec2(q.x + q.y, q.x - q.y), dw = fwidth(d);
    float fade = smoothstep(0.18, 0.55, max(dw.x, dw.y));
    vec2 f = fract(d) - 0.5;
    float edge = max(abs(f.x), abs(f.y));
    float line = once(edge, 0.385, 0.6, max(dw.x, dw.y));
    float groove = once(edge, 0.47, 0.6, max(dw.x, dw.y));
    float ring = once(edge, 0.2, 0.27, max(dw.x, dw.y));
    float heart = once(abs(f.x) + abs(f.y), -1.0, 0.13, max(dw.x, dw.y));
    float odd = mod(floor(d.x) + floor(d.y), 2.0);
    vec3 pink = lin(vPaint.rgb) * (0.86 + odd * 0.2);
    vec3 pale = lin(vec3(0.88, 0.83, 0.79));
    vec3 col = mix(pink, pale, clamp(line + ring * 0.85 + heart, 0.0, 1.0));
    col = mix(col, pink * 0.8, groove);
    col = mix(col, lin(vPaint.rgb) * 1.24, fade);
    float tile = texture2D(uNoise, vM * 0.43).g - 0.5;
    diffuseColor.rgb = col * (0.95 + tile * 0.12);
    gloss = 0.3;
    glow += diffuseColor.rgb * vec3(1.0, 0.82, 0.82) * uNight * 0.07;
  } else if (kind == ${CALLI}) {
    // White writing on blue: tall strokes, loops and a running line. x counts in band heights.
    float x = vM.x, y = vM.y, xw = w2.x, yw = w2.y;
    float cell = floor(x * 3.0);
    float r = hash(vec3(cell, 2.0, 7.0)), r2 = hash(vec3(cell, 9.0, 1.0));
    float fx = fract(x * 3.0) - 0.5;
    float tall = once(fx, -0.09, 0.09, xw * 3.0) * once(y, 0.3, 0.45 + r * 0.38, yw) * step(0.35, r2);
    float loopy = once(length(vec2(fx / 3.0 - (r - 0.5) * 0.1, y - 0.42 - r2 * 0.12)), 0.075, 0.125, max(yw, xw)) * step(r2, 0.6);
    float run = once(y - sin(x * 11.0) * 0.05, 0.27, 0.36, yw);
    float dots = once(length(vec2(fx / 3.0, y - 0.68 - r * 0.1)), -1.0, 0.045, max(yw, xw)) * step(0.7, r);
    float ink = clamp(tall + loopy + run + dots, 0.0, 1.0);
    ink = mix(ink, 0.32, smoothstep(0.06, 0.2, max(xw, yw)));
    float border = 1.0 - once(y, 0.12, 0.88, yw);
    float rim = once(y, 0.04, 0.09, yw) + once(y, 0.91, 0.96, yw);
    vec3 blue = lin(vPaint.rgb);
    diffuseColor.rgb = mix(mix(blue, blue * 0.6, border), lin(vec3(0.87, 0.85, 0.79)), clamp(ink * (1.0 - border) + rim, 0.0, 1.0));
    gloss = 0.25;
  } else if (kind == ${SCREEN}) {
    // A stone lattice of stars and diamonds in front of dark glass.
    vec2 q = vM / 0.62, qw = w2 / 0.62;
    float wq = max(qw.x, qw.y);
    vec2 f = fract(q) - 0.5;
    float a = once(abs(f.x) + abs(f.y), 0.4, 0.52, wq);
    float c = once(max(abs(f.x), abs(f.y)), 0.27, 0.34, wq);
    float axes = 1.0 - once(min(abs(f.x), abs(f.y)), 0.035, 9.0, wq);
    float lattice = clamp(a + c + axes * step(0.3, max(abs(f.x), abs(f.y))), 0.0, 1.0);
    lattice = mix(lattice, 0.34, smoothstep(0.15, 0.5, wq));
    vec3 pane = lin(vPaint.rgb) * (0.7 + texture2D(uNoise, vM * 0.13).g * 0.5);
    diffuseColor.rgb = mix(pane, lin(vec3(0.78, 0.66, 0.61)), lattice);
    gloss = mix(0.7, 0.08, lattice);
    glow += (1.0 - lattice) * uNight * vec3(1.0, 0.7, 0.42) * 0.22;
  } else if (kind == ${BLIND}) {
    // Sunk arched windows drawn on the wall. x counts the bays, y goes from foot to top (0 to 1).
    float x = abs(fract(vM.x) - 0.5), y = vM.y, xw = w2.x, yw = w2.y;
    float half_ = 0.27, spring = 0.6, rise = 0.24;
    float up = clamp((y - spring) / rise, 0.0, 1.0);
    float side = half_ * (1.0 - up * up * (0.55 + 0.45 * up));
    float open = once(x, -1.0, side, xw) * once(y, 0.1, spring + rise, yw);
    float rim = once(x, -1.0, side + 0.05, xw) * once(y, 0.07, spring + rise + 0.05, yw) - open;
    vec2 q = vec2(vM.x * 9.0, y * 11.0), qw = w2 * vec2(9.0, 11.0);
    float bars = 1.0 - band(q.x, 0.14, 1.0, qw.x) * band(q.y, 0.14, 1.0, qw.y);
    bars = mix(bars, 0.3, smoothstep(0.3, 0.9, max(qw.x, qw.y)));
    float shade = 1.0 - 0.55 * once(y - side * 0.5, 0.56, 2.0, yw);
    vec3 pane = mix(lin(vec3(0.18, 0.23, 0.28)), lin(vec3(0.72, 0.58, 0.55)), bars) * shade;
    float grain = texture2D(uNoise, vM * vec2(1.7, 0.6)).g - 0.5;
    vec3 stone = lin(vPaint.rgb) * (0.97 + grain * 0.14);
    float row = 1.0 - band(y * 9.0, 0.05, 1.0, yw * 9.0);
    stone *= 1.0 - row * 0.14;
    diffuseColor.rgb = mix(mix(stone, lin(vec3(0.84, 0.79, 0.74)), clamp(rim, 0.0, 1.0)), pane, open);
    gloss = mix(0.1, 0.5, open * (1.0 - bars));
    float lamp = step(0.45, hash(vec3(floor(vM.x), 3.0, 1.0)));
    glow += open * (1.0 - bars) * uNight * lamp * vec3(1.0, 0.72, 0.45) * 0.16;
  } else if (kind == ${CEILING}) {
    // Coffers with a star in each, between painted beams.
    vec2 q = vM / 3.0, qw = w2 / 3.0;
    float wq = max(qw.x, qw.y);
    vec2 f = fract(q) - 0.5;
    float m = max(abs(f.x), abs(f.y));
    float beam_ = once(m, 0.42, 0.6, wq);
    float line = once(m, 0.33, 0.37, wq);
    float star = once(min(max(abs(f.x), abs(f.y)), (abs(f.x) + abs(f.y)) * 0.707), -1.0, 0.17, wq);
    float eye = once(length(f), -1.0, 0.065, wq);
    vec3 col = lin(vPaint.rgb) * vec3(0.9, 0.95, 1.05) * (0.84 - 0.06 * once(m, -1.0, 0.33, wq));
    col = mix(col, lin(vec3(0.68, 0.55, 0.57)), clamp(line + star - eye, 0.0, 1.0));
    col = mix(col, lin(vec3(0.70, 0.66, 0.69)), beam_);
    col = mix(col, lin(vec3(0.42, 0.49, 0.60)), eye);
    diffuseColor.rgb = col;
    gloss = 0.05;
  } else if (kind == ${DOOR}) {
    // Carved wooden doors: two leaves of panels.
    vec2 g = vM / vec2(0.75, 1.1), gw = w2 / vec2(0.75, 1.1);
    float frame_ = 1.0 - band(g.x, 0.1, 1.0, gw.x) * band(g.y, 0.08, 1.0, gw.y);
    vec2 f = fract(g) - 0.5;
    float carve = once(abs(f.x) + abs(f.y), 0.22, 0.3, max(gw.x, gw.y));
    float grain = texture2D(uNoise, vM * vec2(2.3, 0.2)).r - 0.5;
    diffuseColor.rgb = lin(vPaint.rgb) * (1.0 + grain * 0.4 + frame_ * 0.35) * (1.0 - carve * 0.35);
    gloss = 0.2;
  } else if (kind == ${FLOOR}) {
    // Polished granite: tiles, dark borders and a many-pointed star in the courtyard. vM = (u, v).
    vec2 g = vM / 1.2, gw = w2 / 1.2;
    float fade = smoothstep(0.3, 1.0, max(gw.x, gw.y));
    float joint = 1.0 - band(g.x, 0.012, 1.0, gw.x) * band(g.y, 0.012, 1.0, gw.y);
    float tone = mix(hash(vec3(floor(g), 6.0)), 0.5, fade);
    vec3 col = lin(vPaint.rgb) * (0.88 + tone * 0.14) * (1.0 - joint * 0.25);
    vec2 cell = (vM - vec2(71.9, 0.5)) / 6.0, cw = w2 / 6.0;
    float border = 1.0 - band(cell.x, 0.07, 1.0, cw.x) * band(cell.y, 0.07, 1.0, cw.y);
    col = mix(col, lin(vec3(0.50, 0.36, 0.34)), border * 0.6);
    vec2 p = vM - vec2(71.9, 0.5);
    float rad = length(p), aw = max(length(w2), 0.02);
    if (rad < 19.0) {
      float ang = atan(p.y, p.x);
      float star = rad / (1.0 + 0.3 * abs(fract(ang * 12.0 / 6.2832) - 0.5) * 2.0);
      col = mix(col, lin(vec3(0.72, 0.64, 0.58)), once(rad, -1.0, 17.5, aw));
      col = mix(col, lin(vec3(0.60, 0.42, 0.40)), once(star, -1.0, 12.5, aw));
      col = mix(col, lin(vec3(0.74, 0.67, 0.60)), once(star, -1.0, 9.0, aw));
      col = mix(col, lin(vec3(0.44, 0.48, 0.49)), once(star, -1.0, 5.5, aw));
      col = mix(col, lin(vec3(0.74, 0.67, 0.60)), once(star, -1.0, 2.6, aw));
      col = mix(col, lin(vec3(0.60, 0.42, 0.40)), once(rad, 17.5, 18.4, aw) + once(rad, 15.6, 16.0, aw) + once(star, 10.6, 10.9, aw) + once(star, 7.1, 7.35, aw));
      col *= 1.0 - joint * 0.2;
    }
    diffuseColor.rgb = col * (0.95 + (texture2D(uNoise, vM * 1.7).r - 0.5) * 0.14);
    gloss = 0.42 * (1.0 - joint);
  }
  // Soft pink floodlight from below.
  if (kind != ${FLOOR} && kind != ${SCREEN}) glow += diffuseColor.rgb * vec3(0.26, 0.18, 0.18) * uNight * clamp(vInfo.y / 90.0, 0.0, 1.3);
`;

export default { id: 'putra', near, far, solids, paint, surfaces: ['steel', 'paint', 'stone', 'gold'] };
