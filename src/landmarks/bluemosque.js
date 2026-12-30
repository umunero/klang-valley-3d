// Sultan Salahuddin Abdul Aziz Mosque, Shah Alam (1988): the Blue Mosque. A blue enamel dome 51 m
// wide with its tip 107 m up, four slim white minarets of 142 m, a white hall with tall blue lattice
// screens and wide flat roofs, blue pyramids over the side wings, on a broad terrace with steps.

import { KIND } from '../world/build.js';

// The building is turned 44 degrees. u runs along its long side (north-east), w out to the front
// (south-east), where the great steps are. (0, 0) is the middle of the dome.
const MID = [-14.2, 2.2];
const COS = Math.cos(-0.763), SIN = Math.sin(-0.763);
const toWorld = (u, w) => [MID[0] + u * COS - w * SIN, MID[1] + u * SIN + w * COS];
const move = (u, y, w) => [MID[0] + u * COS - w * SIN, y, MID[1] + u * SIN + w * COS];
const turned = (x, y, z) => [x * COS - z * SIN, y, x * SIN + z * COS];

// Half the terrace, and levels in metres above the ground under the dome.
const HU = 62.2, HW = 39.8;
const F = 4.6; // the terrace and the floor of the prayer hall
const EAVE = 30.5; // under the wide roof of the hall
const TIER = EAVE + 2.2; // top of that roof
const DRUM = 42.5, SPRING = 55.5, APEX = 98.5, TIP = 107.5, SPIRE = 143;
const MINARETS = [[-56.5, -34.5], [56.5, -34.5], [-56.5, 34.5], [56.5, 34.5]];

// Own surfaces (see paint below).
const WHITE = 20, DOME = 21, SCREEN = 22, ROOF = 23, PAVE = 24, BAND = 25, DOOR = 26;

const C = {
  white: 0xd8d6cf, warm: 0xcbc8bf, shade: 0xb6b5ae, blue: 0x35679c,
  screen: 0x22405f, gold: 0xc2a55e, pave: 0xaaa69c, wood: 0x4c382c, dark: 0x3a4048, lamp: 0xdce6ee,
};

const white = (b, hex = C.white, night = 0.12) => b.use(hex, WHITE, { night });

// ---------- flat walls and pointed arches ----------

// A wall from one place to another, [u, w]. s runs rightwards as seen from outside, d goes inwards.
function wall([u0, w0], [u1, w1]) {
  const len = Math.hypot(u1 - u0, w1 - w0), du = (u1 - u0) / len, dw = (w1 - w0) / len;
  const map = (s, y, d = 0) => [u0 + du * s + dw * d, y, w0 + dw * s - du * d];
  map.len = len;
  return map;
}

// The four walls of a block, looking outwards: front (+w), right (+u), back, left.
const sidesOf = (u0, u1, w0, w1) => [wall([u0, w1], [u1, w1]), wall([u1, w1], [u1, w0]), wall([u1, w0], [u0, w0]), wall([u0, w0], [u0, w1])];

function sheet(b, map, pts, d = 0) {
  b.face(pts.map(([s, y]) => map(s, y, d)), null, pts);
}
const rect = (b, map, s0, s1, y0, y1, d = 0) => sheet(b, map, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], d);

// A band or fin that sticks out of a wall.
function ledge(b, map, s0, s1, y0, y1, out, sides = 'fude') {
  if (sides.includes('f')) rect(b, map, s0, s1, y0, y1, -out);
  if (sides.includes('u')) b.face([map(s0, y1, -out), map(s1, y1, -out), map(s1, y1, 0), map(s0, y1, 0)]);
  if (sides.includes('d')) b.face([map(s0, y0, 0), map(s1, y0, 0), map(s1, y0, -out), map(s0, y0, -out)]);
  if (sides.includes('e')) {
    b.face([map(s0, y0, 0), map(s0, y0, -out), map(s0, y1, -out), map(s0, y1, 0)]);
    b.face([map(s1, y0, -out), map(s1, y0, 0), map(s1, y1, 0), map(s1, y1, -out)]);
  }
}

// The right half of a pointed arch, from the spring up to the point.
function curve(a, rise, n) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, k = 1 - t;
    return [k * k * k * a + 3 * k * k * t * a + 3 * k * t * t * 0.55 * a, 3 * k * k * t * 0.55 * rise + 3 * k * t * t * 0.82 * rise + t * t * t * rise];
  });
}

// The whole opening as a loop.
function loop(c, a, y0, ys, rise, n) {
  const half = curve(a, rise, n);
  const pts = [[c - a, y0], [c + a, y0]];
  for (const [x, y] of half) pts.push([c + x, ys + y]);
  for (let i = n - 1; i >= 0; i--) pts.push([c - half[i][0], ys + half[i][1]]);
  return pts;
}

// The wall between an arch and the box x0..x1, up to top; below the spring down to y0.
function spandrel(b, map, c, a, ys, rise, x0, x1, top, { n = 5, y0 = ys } = {}) {
  const half = curve(a, rise, n);
  for (const side of [1, -1]) {
    for (let i = 0; i < n; i++) {
      const [px, py] = half[i], [qx, qy] = half[i + 1];
      const quad = [[c + side * px, ys + py], [c + side * px, top], [c + side * qx, top], [c + side * qx, ys + qy]];
      sheet(b, map, side > 0 ? quad : quad.reverse());
    }
  }
  for (const [s0, s1] of [[c + a, x1], [x0, c - a]]) {
    if (s1 - s0 < 0.01) continue;
    rect(b, map, s0, s1, ys, top);
    if (ys - y0 > 0.01) rect(b, map, s0, s1, y0, ys);
  }
}

// The thickness of the wall seen inside an arch.
function reveal(b, map, c, a, y0, ys, rise, depth, n = 5) {
  const pts = loop(c, a, y0, ys, rise, n).slice(1);
  pts.push([c - a, y0]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i];
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01) continue;
    b.face([map(p[0], p[1], 0), map(q[0], q[1], 0), map(q[0], q[1], depth), map(p[0], p[1], depth)]);
  }
}

// A raised rim round an arch.
function rim(b, map, c, a, y0, ys, rise, width, out, n = 5) {
  const inner = curve(a, rise, n), outer = curve(a + width, rise + width, n);
  for (const side of [1, -1]) {
    const put = (list) => sheet(b, map, side > 0 ? list : list.reverse(), -out);
    for (let i = 0; i < n; i++) {
      put([[c + side * inner[i][0], ys + inner[i][1]], [c + side * outer[i][0], ys + outer[i][1]], [c + side * outer[i + 1][0], ys + outer[i + 1][1]], [c + side * inner[i + 1][0], ys + inner[i + 1][1]]]);
    }
    if (ys - y0 > 0.01) put([[c + side * a, y0], [c + side * (a + width), y0], [c + side * (a + width), ys], [c + side * a, ys]]);
  }
}

// A wall from y0 to y1 with a row of sunk arches, each filled with a lattice.
function arched(b, map, y0, y1, count, { wide = 0.7, sill = 0.6, head = 1, depth = 0.6, n = 5, edge = 0.25, color = C.white, night = 0.12, fill = [C.screen, SCREEN], s0 = 0, s1 = map.len, point = 1.2 } = {}) {
  const w = (s1 - s0) / count;
  for (let k = 0; k < count; k++) {
    const x0 = s0 + k * w, c = x0 + w / 2, a = (w * wide) / 2;
    const rise = Math.min(a * point, (y1 - y0 - sill - head) * 0.5), ys = y1 - head - rise, foot = y0 + sill;
    white(b, color, night);
    spandrel(b, map, c, a, ys, rise, x0, x0 + w, y1, { n, y0: foot });
    if (sill > 0.01) rect(b, map, x0, x0 + w, y0, foot);
    white(b, C.warm, night);
    reveal(b, map, c, a, foot, ys, rise, depth, n);
    if (edge) {
      white(b, C.white, night + 0.05);
      rim(b, map, c, a, foot, ys, rise, edge, 0.08, n);
    }
    b.use(fill[0], fill[1], { night });
    sheet(b, map, loop(c, a, foot, ys, rise, n), depth);
  }
}

// ---------- round things ----------

// Spins a side view [[radius, y], ...] round the point (u, w). cells: the pattern repeats round it.
function spin(b, u, w, prof, sides, { soft = true, cells = 0, star = 0 } = {}) {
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
  const lift = liftOf(prof, cells);
  // star: every other corner sits further in, which makes flutes.
  const at = (i, j) => {
    const q = (i / sides) * Math.PI * 2, r = prof[j][0] * (i % 2 ? 1 - star : 1);
    return [u + Math.cos(q) * r, prof[j][1], w + Math.sin(q) * r];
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

// How high the pattern is at each ring: cells keep their shape as the dome closes in.
function liftOf(prof, cells) {
  const lift = [0];
  for (let j = 1; j < prof.length; j++) {
    const r = Math.max(1.2, (prof[j][0] + prof[j - 1][0]) / 2);
    const ds = Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]);
    lift.push(lift[j - 1] + (cells ? (ds / r) * (cells / (Math.PI * 2)) : ds));
  }
  return lift;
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

// Side view of the great dome: a little swelling over the foot, then up to a soft point.
const PROFILE = [[0.962, 0], [0.994, 0.09], [1, 0.19], [0.976, 0.32], [0.908, 0.47], [0.79, 0.61], [0.635, 0.73], [0.455, 0.83], [0.275, 0.91], [0.12, 0.965], [0.04, 1]];
const bulb = (r, y0, y1, parts) => smooth(PROFILE, parts).map(([k, h]) => [k * r, y0 + h * (y1 - y0)]);
const CELLS = 36; // white diamonds round the great dome
const GREAT = bulb(25.6, SPRING, APEX, 3);
// Where on the dome pattern the star round the tip begins.
const CROWN = liftOf(GREAT, CELLS)[GREAT.findIndex((p) => p[1] > SPRING + (APEX - SPRING) * 0.87)];

// Corners of a round shape with n sides, going so that wall(p[i], p[i + 1]) looks outwards.
function corners(u, w, r, n, turn = 0) {
  return Array.from({ length: n }, (_, i) => {
    const q = turn - (i / n) * Math.PI * 2;
    return [u + Math.cos(q) * r, w + Math.sin(q) * r];
  });
}
function prism(b, pts, each) {
  pts.forEach((p, i) => each(wall(p, pts[(i + 1) % pts.length]), i));
}
const lid = (b, pts, y) => b.face(pts.map(([u, w]) => [u, y, w]).reverse());

// A blue pyramid on a low white kerb.
function pyramid(b, u, w, half, y, h, kerb = 0.6) {
  if (kerb) {
    white(b);
    b.box(u - half - 0.25, u + half + 0.25, y, y + kerb, w - half - 0.25, w + half + 0.25, 'xXzZY');
  }
  const base = corners(u, w, half * Math.SQRT2, 4, Math.PI / 4), top = [u, y + kerb + h, w];
  base.forEach((p, i) => {
    const q = base[(i + 1) % 4], len = half * 2, slope = Math.hypot(half, h);
    b.use(C.blue, ROOF, { night: 0.2 });
    b.face([[p[0], y + kerb, p[1]], [q[0], y + kerb, q[1]], top], null, [[0, 0], [len, 0], [half, slope]]);
    white(b);
    b.beam([p[0], y + kerb, p[1]], top, Math.min(0.3, half * 0.07));
  });
  b.use(C.gold, KIND.gold, { night: 0.3 });
  b.tube([u, y + kerb + h - 0.2, w], [u, y + kerb + h + half * 0.35, w], half * 0.05, 0.03, 4, false);
}

// ---------- the terrace ----------

// The front steps, the end steps and the back steps: [side, middle, half width].
const STAIRS = [['front', 0, 17], ['right', 0, 8], ['left', 0, 8], ['back', 0, 10]];
const RUN = 0.36, RISE = 0.155;

// Where a place on a terrace edge is. side: which edge, s along it, out: metres away from it.
function edgeAt(side, s, out) {
  if (side === 'front') return [s, HW + out];
  if (side === 'back') return [-s, -HW - out];
  if (side === 'right') return [HU + out, -s];
  return [-HU - out, s];
}
const edgeLen = (side) => (side === 'front' || side === 'back' ? HU : HW);

// How many steps a stair needs to get down to the ground.
function flight(ground, side, mid) {
  let g = ground(...toWorld(...edgeAt(side, mid, 6)));
  for (let k = 0; k < 2; k++) g = ground(...toWorld(...edgeAt(side, mid, Math.max(0.5, ((F - g) / RISE) * RUN))));
  const n = Math.max(1, Math.ceil((F - g) / RISE));
  return { n, low: F - n * RISE, run: n * RUN };
}

// A hand rail down a flight, on posts that start `foot` above the steps.
function rail(b, at, s, run, low, foot = 0) {
  b.use(C.dark, KIND.steel);
  b.beam(at(s, 0, F + 1.1), at(s, run, low + 1.1), 0.09);
  const n = Math.max(1, Math.round(run / 2));
  for (let i = 0; i <= n; i++) {
    const o = (run * i) / n, y = F - (i / n) * (F - low);
    b.beam(at(s, o, y + foot - 0.15), at(s, o, y + 1.1), 0.07);
  }
}

function stairs(b, ground) {
  for (const [side, mid, half] of STAIRS) {
    const { n, low, run } = flight(ground, side, mid);
    const at = (s, out, y) => { const [u, w] = edgeAt(side, s, out); return [u, y, w]; };
    const l = mid - half, r = mid + half;
    for (let i = 0; i < n; i++) {
      const y = F - i * RISE, o0 = i * RUN, o1 = o0 + RUN;
      b.use(C.pave, PAVE, { night: 0.15 });
      b.face([at(l, o1, y), at(r, o1, y), at(r, o0, y), at(l, o0, y)]);
      white(b, C.white, 0.3);
      b.face([at(l, o1, y - RISE), at(r, o1, y - RISE), at(r, o1, y), at(l, o1, y)]);
    }
    // Hand rails that split the wide front steps.
    if (side === 'front') {
      for (const s of [-5.8, 5.8]) rail(b, at, s, run, low);
    }
    // Sloping cheek walls with a rail on both sides.
    for (const s of [l - 0.5, r + 0.5]) {
      const thick = 0.45;
      white(b, C.warm);
      for (const [a, flip] of [[s - thick, false], [s + thick, true]]) {
        const pts = [at(a, 0, low - 2), at(a, run, low - 2), at(a, run, low + 0.5), at(a, 0, F + 0.5)];
        b.face(flip ? pts : pts.reverse());
      }
      white(b);
      b.face([at(s - thick, run, low + 0.5), at(s + thick, run, low + 0.5), at(s + thick, 0, F + 0.5), at(s - thick, 0, F + 0.5)]);
      b.face([at(s - thick, run, low - 2), at(s + thick, run, low - 2), at(s + thick, run, low + 0.5), at(s - thick, run, low + 0.5)]);
      rail(b, at, s, run, low, 0.5);
    }
  }
}

// The walls under the terrace, with a row of arches wherever they are tall enough.
function podium(b, ground) {
  const [front, right, back, left] = sidesOf(-HU, HU, -HW, HW);
  for (const [side, map] of [['front', front], ['right', right], ['back', back], ['left', left]]) {
    const step = 6.9, n = Math.round(map.len / step), w = map.len / n;
    const stair = STAIRS.find((s) => s[0] === side);
    for (let k = 0; k < n; k++) {
      const s0 = k * w, s1 = s0 + w;
      const g = Math.min(...[0, 0.5, 1].map((t) => { const p = map(s0 + w * t, 0); return ground(...toWorld(p[0], p[2])); }));
      const behind = stair && Math.abs((s0 + s1) / 2 - map.len / 2) < stair[2] + 1;
      if (F - g > 3.6 && !behind) {
        const top = F - 0.6, y0 = Math.max(g, top - 5.4);
        white(b, C.shade);
        if (y0 > g - 2) rect(b, map, s0, s1, g - 2, y0);
        arched(b, map, y0, top, 1, { s0, s1, wide: 0.66, sill: 0.15, head: 0.5, depth: 1, color: C.warm, n: 4, edge: 0, point: 0.9 });
        white(b, C.white, 0.18);
        ledge(b, map, s0 + 0.05, s0 + 0.75, g - 2, top, 0.3, 'fe');
      } else {
        white(b, C.warm);
        rect(b, map, s0, s1, g - 2, F - 0.6);
      }
    }
    white(b, C.white, 0.2);
    ledge(b, map, -0.35, map.len + 0.35, F - 0.6, F, 0.4);
  }
  b.use(C.pave, PAVE, { night: 0.12 });
  b.face([[-HU, F, HW], [HU, F, HW], [HU, F, -HW], [-HU, F, -HW]]);
}

// A rail along the edge of the terrace, open where the steps are.
function railings(b) {
  for (const side of ['front', 'right', 'back', 'left']) {
    const half = edgeLen(side), stair = STAIRS.find((s) => s[0] === side);
    for (const [from, to] of [[-half + 0.2, stair[1] - stair[2] - 0.5], [stair[1] + stair[2] + 0.5, half - 0.2]]) {
      const a = edgeAt(side, from, -0.15), z = edgeAt(side, to, -0.15);
      white(b, C.white, 0.2);
      b.beam([a[0], F + 1.05, a[1]], [z[0], F + 1.05, z[1]], 0.22, 0.14);
      b.beam([a[0], F + 0.12, a[1]], [z[0], F + 0.12, z[1]], 0.3, 0.2);
      const n = Math.round((to - from) / 1.6);
      for (let i = 0; i <= n; i++) {
        const [u, w] = edgeAt(side, from + ((to - from) * i) / n, -0.15);
        b.box(u - 0.09, u + 0.09, F + 0.2, F + 1, w - 0.09, w + 0.09, 'xXzZ');
      }
    }
  }
}

// ---------- the walks round the terrace ----------

// Rows of the arcades: [from, to], looking inwards to the hall, and how deep behind.
const WALKS = [
  [[48, -35.2], [-48, -35.2]],
  [[-57.4, -26], [-57.4, -9.5]], [[-57.4, 9.5], [-57.4, 26]],
  [[57.4, 26], [57.4, 9.5]], [[57.4, -9.5], [57.4, -26]],
];
const WALK_TOP = F + 5.8;
const bays = (map) => Math.max(1, Math.round(map.len / 4.4));

// Round a wall the other way: the map that looks to the back of it, d metres behind.
const behind = (map, d) => wall([map(map.len, 0, d)[0], map(map.len, 0, d)[2]], [map(0, 0, d)[0], map(0, 0, d)[2]]);

function walks(b) {
  for (const [p, q] of WALKS) {
    const front = wall(p, q), n = bays(front), w = front.len / n;
    const maps = [front, behind(front, 3.6)];
    for (const map of maps) {
      for (let k = 0; k <= n; k++) {
        const [u, , v] = map(Math.max(0.3, Math.min(map.len - 0.3, k * w)), 0, 0.3);
        white(b, C.white, 0.25);
        b.tube([u, F, v], [u, F + 3.1, v], 0.24, 0.2, 6, false);
        b.box(u - 0.34, u + 0.34, F + 3.1, F + 3.35, v - 0.34, v + 0.34, 'xXzZy');
      }
      for (let k = 0; k < n; k++) {
        const c = (k + 0.5) * w;
        white(b, C.white, 0.15);
        spandrel(b, map, c, w / 2 - 0.3, F + 3.35, 1.5, k * w, (k + 1) * w, WALK_TOP - 0.6, { n: 4 });
        white(b, C.warm, 0.2);
        reveal(b, map, c, w / 2 - 0.3, F + 3.35, F + 3.35, 1.5, 0.5, 4);
      }
      b.use(C.blue, ROOF, { night: 0.2 });
      ledge(b, map, -0.3, map.len + 0.3, WALK_TOP - 0.6, WALK_TOP, 0.3, 'fu');
      white(b);
      ledge(b, map, -0.3, map.len + 0.3, WALK_TOP - 0.75, WALK_TOP - 0.6, 0.35, 'fd');
    }
    const c = [front(0, 0), front(front.len, 0), front(front.len, 0, 3.6), front(0, 0, 3.6)];
    white(b, C.shade);
    b.face(c.map(([u, , v]) => [u, WALK_TOP - 0.02, v]));
    white(b, C.warm, 0.35);
    b.face(c.map(([u, , v]) => [u, WALK_TOP - 0.7, v]).reverse());
    // Ends.
    for (const [s, flip] of [[0, false], [front.len, true]]) {
      const pts = [front(s, WALK_TOP - 0.7, 0), front(s, WALK_TOP - 0.7, 3.6), front(s, WALK_TOP, 3.6), front(s, WALK_TOP, 0)];
      white(b);
      b.face(flip ? pts.reverse() : pts);
    }
    // Small blue pyramids along the roof.
    for (let k = 0; k < n; k += 2) {
      const [u, , v] = front((k + 0.5) * w, 0, 1.8);
      pyramid(b, u, v, 1.3, WALK_TOP, 1.7, 0.25);
    }
  }
}

// ---------- the prayer hall ----------

const HALL = 30.5; // half the side of the square hall

// The wide flat roof: a thick white slab with a blue edge, sticking out all round.
function eave(b, u0, u1, w0, w1, y, thick, out) {
  const [a, z, c, d] = [u0 - out, u1 + out, w0 - out, w1 + out];
  white(b, C.warm, 0.3);
  b.box(a, z, y, y + thick, c, d, 'y');
  white(b, C.shade);
  b.box(a, z, y, y + thick, c, d, 'Y');
  for (const map of sidesOf(a, z, c, d)) {
    white(b, C.white, 0.22);
    rect(b, map, 0, map.len, y, y + thick * 0.55);
    b.use(C.blue, BAND, { night: 0.25 });
    const h = thick * 0.45;
    b.face([map(0, y + thick * 0.55), map(map.len, y + thick * 0.55), map(map.len, y + thick), map(0, y + thick)], null, [[0, 0], [map.len / h, 0], [map.len / h, 1], [0, 1]]);
  }
  // Beams under the overhang.
  white(b, C.white, 0.35);
  for (const map of sidesOf(u0, u1, w0, w1)) {
    const n = Math.round(map.len / 5);
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * map.len;
      ledge(b, map, s - 0.18, s + 0.18, y - 0.45, y, out - 0.3, 'fde');
    }
  }
}

function hall(b) {
  sidesOf(-HALL, HALL, -HALL, HALL).forEach((map, side) => {
    const L = map.len, pier = 4, n = 7, w = (L - 2 * pier) / n;
    // Seven tall lattice screens between white fins; on the front the middle one has the doors.
    arched(b, map, F, EAVE - 3.2, n, { s0: pier, s1: L - pier, wide: 0.74, sill: 0.7, head: 0.9, depth: 1.3, n: 5, edge: 0.32 });
    for (let k = 0; k <= n; k++) {
      const s = pier + k * w;
      white(b, C.white, 0.3);
      ledge(b, map, s - 0.35, s + 0.35, F, EAVE, 1.1, 'fe');
    }
    for (const [s0, s1] of [[0, pier], [L - pier, L]]) {
      white(b);
      rect(b, map, s0, s1, F, EAVE - 3.2);
      // A tall slot in each corner pier.
      b.use(C.screen, SCREEN, { night: 0.1 });
      const c = (s0 + s1) / 2;
      sheet(b, map, loop(c, 0.6, F + 3, EAVE - 8, 1.4, 3), -0.06);
      white(b, C.warm, 0.2);
      rim(b, map, c, 0.6, F + 3, EAVE - 8, 1.4, 0.3, 0.12, 3);
    }
    white(b);
    rect(b, map, 0, L, EAVE - 3.2, EAVE);
    b.use(C.blue, BAND, { night: 0.3 });
    b.face([map(1, EAVE - 2.6, -0.06), map(L - 1, EAVE - 2.6, -0.06), map(L - 1, EAVE - 1, -0.06), map(1, EAVE - 1, -0.06)], null, [[0, 0], [(L - 2) / 1.6, 0], [(L - 2) / 1.6, 1], [0, 1]]);
    // The doors, under a flat canopy.
    if (side === 0 || side === 1 || side === 3) doors(b, map, side === 0 ? 3 : 1);
  });
  eave(b, -HALL, HALL, -HALL, HALL, EAVE, 2.2, 4.6);
}

// Wooden doors in front of the lattice, under a white canopy.
function doors(b, map, count) {
  const w = (map.len - 8) / 7;
  for (let k = 0; k < count; k++) {
    const c = map.len / 2 + (k - (count - 1) / 2) * w, a = w * 0.33;
    white(b, C.white, 0.3);
    for (const x of [c - a - 0.2, c + a + 0.2]) b.beam(map(x, F, -0.1), map(x, F + 4.4, -0.1), 0.4);
    b.beam(map(c - a - 0.4, F + 4.5, -0.1), map(c + a + 0.4, F + 4.5, -0.1), 0.5, 0.35);
    b.use(C.wood, DOOR, { night: 0.2 });
    rect(b, map, c - a, c + a, F, F + 4.3, 0.15);
    white(b, C.warm, 0.4);
    b.face([map(c - w * 0.45, F + 4.9, -2.6), map(c + w * 0.45, F + 4.9, -2.6), map(c + w * 0.45, F + 4.9, 0.2), map(c - w * 0.45, F + 4.9, 0.2)].reverse());
    b.use(C.blue, ROOF, { night: 0.2 });
    ledge(b, map, c - w * 0.45, c + w * 0.45, F + 4.9, F + 5.3, 2.6, 'fue');
    b.use(C.lamp, KIND.paint, { glow: 0.6 });
    const [u, y, v] = map(c, F + 4.75, -1.4);
    b.box(u - 0.35, u + 0.35, y, y + 0.12, v - 0.35, v + 0.35, 'xXyzZ');
  }
}

// ---------- the side wings ----------

const WING_TOP = 19.6;

function wings(b) {
  for (const s of [-1, 1]) {
    const u0 = s < 0 ? -50.5 : HALL, u1 = s < 0 ? -HALL : 50.5;
    const [front, right, back, left] = sidesOf(u0, u1, -28.5, 28.5);
    const outer = s < 0 ? left : right;
    for (const map of [front, back, outer]) {
      const n = map === outer ? 9 : 3;
      arched(b, map, F, WING_TOP - 1.8, n, { wide: 0.68, sill: 0.8, head: 0.7, depth: 0.8, n: 4, edge: 0.22 });
      white(b);
      rect(b, map, 0, map.len, WING_TOP - 1.8, WING_TOP);
      for (let k = 0; k <= n; k++) {
        const c = Math.max(0.3, Math.min(map.len - 0.3, (k * map.len) / n));
        white(b, C.white, 0.3);
        ledge(b, map, c - 0.28, c + 0.28, F, WING_TOP, 0.6, 'fe');
      }
    }
    // A door in the middle of the end.
    b.use(C.wood, DOOR, { night: 0.2 });
    rect(b, outer, outer.len / 2 - 1.6, outer.len / 2 + 1.6, F, F + 3.6, -0.02);
    eave(b, u0, u1, -28.5, 28.5, WING_TOP, 1.3, 2.4);
    // Blue pyramids over the roof.
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 5; j++) pyramid(b, s * (35.6 + i * 10), -22.8 + j * 11.4, 4.3, WING_TOP + 1.3, 5.4);
    }
  }
}

// The low porches at the front and the back of the hall.
function porches(b) {
  for (const s of [1, -1]) {
    const w0 = s > 0 ? HALL : -34.6, w1 = s > 0 ? 34.6 : -HALL;
    const [front, right, back, left] = sidesOf(-50.5, 50.5, w0, w1);
    const face = s > 0 ? front : back;
    // Only the wings are covered; the middle stays open to the doors.
    for (const [a, z] of [[0, 20], [face.len - 20, face.len]]) {
      for (let k = 0; k <= 4; k++) {
        const [u, , v] = face(a + 0.3 + ((z - a - 0.6) * k) / 4, 0, 0.35);
        white(b, C.white, 0.3);
        b.tube([u, F, v], [u, F + 6.2, v], 0.26, 0.22, 6, false);
      }
      white(b);
      ledge(b, face, a, z, F + 6.2, F + 6.9, 0.15, 'fude');
      const top = [face(a, F + 6.9, 0), face(z, F + 6.9, 0), face(z, F + 6.9, 6.4), face(a, F + 6.9, 6.4)];
      white(b, C.shade);
      b.face(top);
      white(b, C.warm, 0.35);
      b.face(top.map(([u, , v]) => [u, F + 6.2, v]).reverse());
      for (let k = 0; k < 4; k++) {
        const [u, , v] = face(a + 2.5 + k * 5, 0, 2.6);
        pyramid(b, u, v, 1.9, F + 6.9, 2.4, 0.3);
      }
    }
  }
}

// ---------- the drum and the dome ----------

function drum(b) {
  // A sixteen-sided storey with pairs of screens and small blue caps on its corners.
  const low = corners(0, 0, 31.5, 16, Math.PI / 16);
  prism(b, low, (map) => {
    arched(b, map, TIER, DRUM - 1.4, 2, { wide: 0.64, sill: 1.6, head: 0.9, depth: 0.7, n: 4, edge: 0.25 });
    white(b, C.white, 0.35);
    ledge(b, map, -0.3, 0.55, TIER, DRUM - 1.4, 0.7, 'fe');
    ledge(b, map, -0.3, map.len + 0.3, DRUM - 1.4, DRUM - 0.5, 0.9, 'fud');
    b.use(C.blue, BAND, { night: 0.3 });
    rect(b, map, 0, map.len, DRUM - 0.5, DRUM, -0.5);
    white(b);
    b.face([map(0, DRUM, -0.5), map(map.len, DRUM, -0.5), map(map.len, DRUM, 0.3), map(0, DRUM, 0.3)]);
  });
  white(b, C.shade);
  lid(b, low, DRUM);
  for (const [u, w] of corners(0, 0, 30.6, 16, Math.PI / 16)) pyramid(b, u, w, 1.25, DRUM, 3.4, 1);
  // The round drum with its ring of narrow windows.
  const top = SPRING - 2.4;
  prism(b, corners(0, 0, 25.4, 40, 0), (map) => {
    arched(b, map, DRUM, top, 1, { wide: 0.56, sill: 2.4, head: 1.2, depth: 0.6, n: 3, edge: 0.2, point: 1 });
    white(b, C.white, 0.4);
    ledge(b, map, -0.05, 0.5, DRUM, top, 0.45, 'fe');
    b.use(C.blue, BAND, { night: 0.35 });
    b.face([map(0, top), map(map.len, top), map(map.len, top + 1.2), map(0, top + 1.2)], null, [[0, 0], [map.len / 1.2, 0], [map.len / 1.2, 1], [0, 1]]);
  });
  white(b, C.white, 0.45);
  spin(b, 0, 0, [[25.4, top + 1.2], [26.9, top + 1.7], [26.9, top + 2.1], [25.2, top + 2.2], [25, SPRING + 0.1]], 80, { soft: false });
}

function dome(b) {
  b.use(C.blue, DOME, { night: 0.55 });
  spin(b, 0, 0, GREAT, 72, { cells: CELLS });
  // The gold spike: a neck, balls and the crescent.
  b.use(C.gold, KIND.gold, { night: 0.5 });
  spin(b, 0, 0, [[1.25, APEX - 0.3], [1.3, APEX + 0.35], [0.55, APEX + 0.9], [0.4, APEX + 1.7]], 16);
  b.tube([0, APEX + 1, 0], [0, TIP - 1.6, 0], 0.28, 0.12, 8, false);
  for (const [y, r] of [[APEX + 2.6, 1.15], [APEX + 4.7, 0.75], [APEX + 6.2, 0.45]]) {
    spin(b, 0, 0, [[0.1, y - r], [r * 0.75, y - r * 0.65], [r, y], [r * 0.75, y + r * 0.65], [0.1, y + r]], 12);
  }
  let last = null;
  for (let i = 0; i <= 8; i++) {
    const q = Math.PI * (0.7 + (i / 8) * 1.6), t = 0.3 * Math.sin((i / 8) * Math.PI) + 0.05;
    const p = [Math.cos(q) * 1.15 * COS, TIP - 1.15 + Math.sin(q) * 1.15, -Math.cos(q) * 1.15 * SIN];
    if (last) b.beam(last, p, t, t);
    last = p;
  }
}

// ---------- the minarets ----------

// A round balcony on corbels with a rail.
function balcony(b, u, w, y, r, out) {
  white(b, C.white, 0.45);
  spin(b, u, w, [[r, y - 3.2], [r + out * 0.25, y - 2], [r + out * 0.6, y - 1], [r + out, y - 0.35], [r + out, y + 0.15], [r - 0.3, y + 0.15]], 16, { soft: false });
  b.use(C.blue, ROOF, { night: 0.3 });
  spin(b, u, w, [[r + out - 0.1, y + 0.15], [r + out - 0.1, y + 0.55]], 16, { soft: false });
  white(b, C.white, 0.45);
  for (const [pu, pw] of corners(u, w, r + out - 0.18, 16)) b.tube([pu, y + 0.5, pw], [pu, y + 1.35, pw], 0.07, 0.07, 4, false);
  spin(b, u, w, [[r + out - 0.04, y + 1.35], [r + out - 0.04, y + 1.55], [r + out - 0.32, y + 1.55]], 16, { soft: false });
}

// A white fluted shaft, narrower to the top.
function shaft(b, u, w, y0, y1, r0, r1, night) {
  white(b, C.white, night);
  spin(b, u, w, [[r0, y0], [r1, y1]], 32, { soft: false, star: 0.1 });
}

// Narrow windows up a shaft, on the four sides.
function slits(b, u, w, y0, y1, r0, r1, step) {
  b.use(C.screen, SCREEN, { night: 0.1 });
  for (let y = y0, k = 0; y < y1; y += step, k++) {
    const r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0) + 0.03;
    for (let i = 0; i < 4; i++) {
      const q = (i / 4) * Math.PI * 2 + (k % 2 ? Math.PI / 4 : 0);
      const map = wall([u + Math.cos(q) * r + Math.sin(q), w + Math.sin(q) * r - Math.cos(q)], [u + Math.cos(q) * r - Math.sin(q), w + Math.sin(q) * r + Math.cos(q)]);
      sheet(b, map, loop(map.len / 2, 0.28, y, y + 1.8, 0.45, 2), -0.02);
    }
  }
}

function minaret(b, u, w) {
  // A square foot with a screen on each side and a small blue cap.
  for (const map of sidesOf(u - 4.3, u + 4.3, w - 4.3, w + 4.3)) {
    arched(b, map, F, F + 11, 1, { wide: 0.55, sill: 0.4, head: 1.2, depth: 0.5, n: 4, edge: 0.25 });
    white(b, C.white, 0.4);
    ledge(b, map, -0.35, map.len + 0.35, F + 11, F + 12, 0.45, 'fud');
  }
  white(b, C.shade);
  b.box(u - 4.3, u + 4.3, F, F + 12, w - 4.3, w + 4.3, 'Y');
  b.use(C.blue, ROOF, { night: 0.3 });
  spin(b, u, w, [[5, F + 12], [3.5, F + 14.6]], 8, { soft: false });
  shaft(b, u, w, F + 12, 71, 3.3, 2.75, 0.4);
  slits(b, u, w, F + 19, 64, 3.2, 2.85, 9);
  balcony(b, u, w, 73.5, 2.75, 1.9);
  shaft(b, u, w, 73.6, 103, 2.45, 1.95, 0.45);
  slits(b, u, w, 80, 97, 2.35, 2.1, 9);
  balcony(b, u, w, 105, 1.95, 1.55);
  shaft(b, u, w, 105.1, 115, 1.7, 1.55, 0.5);
  white(b, C.white, 0.5);
  spin(b, u, w, [[1.55, 113.4], [2.5, 114.6], [2.5, 115.3], [2.1, 115.4]], 16, { soft: false });
  // The long blue point.
  b.use(C.blue, ROOF, { night: 0.45 });
  spin(b, u, w, [[2.25, 115.4], [2.3, 117.5], [1.95, 121], [1.3, 128], [0.75, 134], [0.24, SPIRE - 4]], 16, { cells: 8 });
  white(b, C.white, 0.5);
  spin(b, u, w, [[2.34, 117.2], [2.34, 117.9]], 16, { soft: false });
  b.use(C.gold, KIND.gold, { night: 0.5 });
  b.tube([u, SPIRE - 4.2, w], [u, SPIRE, w], 0.2, 0.04, 6, false);
  for (const [y, r] of [[SPIRE - 3.2, 0.55], [SPIRE - 2, 0.35]]) {
    b.tube([u, y - r, w], [u, y, w], 0.08, r, 6, false);
    b.tube([u, y, w], [u, y + r, w], r, 0.08, 6, false);
  }
}

// Lamps on the terrace.
function lamps(b) {
  for (const [u, w] of [[-44, 37], [-30, 37], [30, 37], [44, 37], [-59.4, 0], [59.4, 0], [-20, -38], [20, -38]]) {
    b.use(C.dark, KIND.steel);
    b.tube([u, F, w], [u, F + 3.2, w], 0.1, 0.07, 6, false);
    b.use(C.lamp, KIND.paint, { glow: 0.85 });
    b.tube([u, F + 3.2, w], [u, F + 3.7, w], 0.2, 0.3, 8);
  }
}

// ---------- near, far and solids ----------

function near(b, { ground }) {
  b.move = move;
  podium(b, ground);
  stairs(b, ground);
  railings(b);
  walks(b);
  porches(b);
  hall(b);
  wings(b);
  drum(b);
  dome(b);
  for (const [u, w] of MINARETS) minaret(b, u, w);
  lamps(b);
  b.move = null;
}

// Far away: flat walls with the screens drawn on as dark pointed shapes.
function farWindows(b, map, y0, y1, count, wide = 0.66) {
  white(b);
  rect(b, map, 0, map.len, y0, y1);
  b.use(C.screen, KIND.paint, { night: 0.1 });
  const w = map.len / count, h = y1 - y0;
  for (let k = 0; k < count; k++) {
    const c = (k + 0.5) * w, a = (w * wide) / 2;
    sheet(b, map, [[c - a, y0 + h * 0.08], [c + a, y0 + h * 0.08], [c + a, y0 + h * 0.7], [c, y0 + h * 0.9], [c - a, y0 + h * 0.7]], -0.5);
  }
}

function farRoof(b, u0, u1, w0, w1, y, thick, out) {
  white(b, C.white, 0.22);
  b.box(u0 - out, u1 + out, y, y + thick, w0 - out, w1 + out, 'xXzZy');
  white(b, C.shade);
  b.box(u0 - out, u1 + out, y, y + thick, w0 - out, w1 + out, 'Y');
}

function farPyramid(b, u, w, half, y, h) {
  b.use(C.blue, ROOF, { night: 0.2 });
  b.tube([u, y, w], [u, y + h, w], half * 1.3, 0.05, 4, false);
}

function far(b, { ground }) {
  b.move = move;
  const g = Math.min(ground(...toWorld(HU, HW)), ground(...toWorld(-HU, HW)), ground(...toWorld(HU, -HW))) - 2;
  for (const map of sidesOf(-HU, HU, -HW, HW)) {
    white(b, C.warm);
    rect(b, map, 0, map.len, g, F);
  }
  b.use(C.pave, PAVE, { night: 0.12 });
  b.face([[-HU, F, HW], [HU, F, HW], [HU, F, -HW], [-HU, F, -HW]]);
  // Hall and wings.
  for (const map of sidesOf(-HALL, HALL, -HALL, HALL)) farWindows(b, map, F, EAVE, 7);
  farRoof(b, -HALL, HALL, -HALL, HALL, EAVE, 2.2, 4.6);
  for (const s of [-1, 1]) {
    const u0 = s < 0 ? -50.5 : HALL, u1 = s < 0 ? -HALL : 50.5;
    const [front, right, back, left] = sidesOf(u0, u1, -28.5, 28.5);
    farWindows(b, front, F, WING_TOP, 3);
    farWindows(b, back, F, WING_TOP, 3);
    farWindows(b, s < 0 ? left : right, F, WING_TOP, 9);
    farRoof(b, u0, u1, -28.5, 28.5, WING_TOP, 1.3, 2.4);
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 5; j++) farPyramid(b, s * (35.6 + i * 10), -22.8 + j * 11.4, 4.3, WING_TOP + 1.3, 6);
    }
    for (const w of [-37, 37]) {
      b.use(C.blue, KIND.paint, { night: 0.2 });
      b.box(-32, 32, WALK_TOP - 0.6, WALK_TOP, w - 1.8, w + 1.8);
    }
    b.use(C.blue, KIND.paint, { night: 0.2 });
    b.box(s * 57.4, s * 61, WALK_TOP - 0.6, WALK_TOP, -26, 26);
    white(b);
    for (const w of [-26, -13, 13, 26]) b.box(s * 58.6, s * 59.4, F, WALK_TOP - 0.6, w - 0.4, w + 0.4, 'xXzZ');
  }
  // Drum and dome.
  prism(b, corners(0, 0, 31.5, 16, Math.PI / 16), (map) => farWindows(b, map, TIER, DRUM, 2));
  white(b, C.shade);
  lid(b, corners(0, 0, 31.5, 16, Math.PI / 16), DRUM);
  prism(b, corners(0, 0, 25.4, 20, 0), (map) => farWindows(b, map, DRUM, SPRING, 2, 0.5));
  b.use(C.blue, DOME, { night: 0.55 });
  spin(b, 0, 0, bulb(25.6, SPRING, APEX, 1), 28, { cells: CELLS });
  b.use(C.gold, KIND.gold, { night: 0.5 });
  b.tube([0, APEX - 0.5, 0], [0, APEX + 4, 0], 1.1, 0.5, 4, false);
  b.tube([0, APEX + 4, 0], [0, TIP, 0], 0.5, 0.2, 4, false);
  // Minarets.
  for (const [u, w] of MINARETS) {
    for (const map of sidesOf(u - 4.3, u + 4.3, w - 4.3, w + 4.3)) {
      white(b);
      rect(b, map, 0, map.len, F, F + 12);
    }
    white(b, C.white, 0.45);
    b.tube([u, F + 12, w], [u, 73, w], 3.2, 2.6, 8, false);
    b.tube([u, 71, w], [u, 74.5, w], 2.7, 4.6, 8);
    b.tube([u, 74.5, w], [u, 104, w], 2.4, 1.9, 8, false);
    b.tube([u, 102.5, w], [u, 106, w], 1.9, 3.4, 8);
    b.tube([u, 106, w], [u, 115.4, w], 1.7, 1.6, 8, false);
    b.use(C.blue, ROOF, { night: 0.45 });
    spin(b, u, w, [[2.3, 115.4], [1.95, 121], [0.75, 134], [0.24, SPIRE - 4]], 8, { cells: 8 });
    b.use(C.gold, KIND.gold, { night: 0.5 });
    b.tube([u, SPIRE - 4.2, w], [u, SPIRE, w], 0.3, 0.1, 4, false);
  }
  b.move = null;
}

function solids({ wall: block, floor, ground }) {
  const ring = (pts, y0, y1, closed = true) => block(pts.map(([u, w]) => toWorld(u, w)), y0, y1, closed);
  const rectRing = (u0, u1, w0, w1, y0, y1) => ring([[u0, w0], [u1, w0], [u1, w1], [u0, w1]], y0, y1);
  const slab = (pts) => floor(pts.map(([u, y, w]) => { const [x, z] = toWorld(u, w); return [x, y, z]; }));
  slab([[-HU, F, HW], [HU, F, HW], [HU, F, -HW], [-HU, F, -HW]]);
  // The edge of the terrace, open at the four stairs, and the stairs themselves.
  for (const [side, mid, half] of STAIRS) {
    const edge = edgeLen(side), { low, run } = flight(ground, side, mid);
    const l = mid - half, r = mid + half;
    ring([edgeAt(side, -edge, 0), edgeAt(side, l, 0)], -20, F + 1.1, false);
    ring([edgeAt(side, r, 0), edgeAt(side, edge, 0)], -20, F + 1.1, false);
    slab([[l, 0, F], [r, 0, F], [r, run, low], [l, run, low]].map(([s, out, y]) => { const [u, w] = edgeAt(side, s, out); return [u, y, w]; }));
    for (const s of [l - 0.5, r + 0.5]) ring([edgeAt(side, s, 0), edgeAt(side, s, run)], low - 2, F + 1.1, false);
  }
  // Hall and wings, closed.
  ring([[-50.5, -28.5], [-HALL, -28.5], [-HALL, -HALL], [HALL, -HALL], [HALL, -28.5], [50.5, -28.5], [50.5, 28.5], [HALL, 28.5], [HALL, HALL], [-HALL, HALL], [-HALL, 28.5], [-50.5, 28.5]], F - 1, F + 20);
  const post = (u, w, r) => rectRing(u - r, u + r, w - r, w + r, F, F + 3);
  for (const [u, w] of MINARETS) rectRing(u - 4.3, u + 4.3, w - 4.3, w + 4.3, F - 1, F + 12);
  for (const [p, q] of WALKS) {
    const front = wall(p, q), n = bays(front);
    for (const map of [front, behind(front, 3.6)]) {
      for (let k = 0; k <= n; k++) {
        const [u, , v] = map(Math.max(0.3, Math.min(map.len - 0.3, (k * map.len) / n)), 0, 0.3);
        post(u, v, 0.26);
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 4; k++) for (const u of [-50.2, 30.8]) post(u + (19.4 * k) / 4, s * 34.25, 0.28);
  }
}

// ---------- the surfaces of its own ----------

const paint = /* glsl */ `
  int kind = int(vInfo.x + 0.5);
  vec2 w2 = fwidth(vM);
  float wide2 = max(w2.x, w2.y);
  if (kind == ${WHITE}) {
    // White concrete in large panels, a little streaked by rain.
    vec2 g = vM / vec2(2.4, 1.3), gw = w2 / vec2(2.4, 1.3);
    float joint = 1.0 - band(g.x, 0.005, 1.0, gw.x) * band(g.y, 0.01, 1.0, gw.y);
    float tone = mix(hash(vec3(floor(g), 2.0)), 0.5, smoothstep(0.25, 0.9, max(gw.x, gw.y)));
    float streak = texture2D(uNoise, vec2(vM.x * 0.14, vM.y * 0.012)).g - 0.5;
    float grain = (texture2D(uNoise, vM * 1.7).r - 0.5) * (1.0 - smoothstep(0.01, 0.05, wide2));
    diffuseColor.rgb = lin(vPaint.rgb) * (0.96 + tone * 0.07 + streak * 0.09 + grain * 0.1) * (1.0 - joint * 0.16);
    gloss = 0.05;
  } else if (kind == ${DOME}) {
    // Blue enamel triangles under a net of white ribbons. x counts round the dome, y up it.
    vec2 p = vec2(vM.x, vM.y / 1.5);
    float aw = max(w2.x, w2.y);
    vec3 d = vec3(p.x + p.y, p.x - p.y, p.y * 2.0);
    float dw = max(fwidth(d.x), fwidth(d.y));
    float far = smoothstep(0.12, 0.45, dw);
    vec3 e = abs(fract(d + 0.5) - 0.5);
    float white1 = max(once(e.x, -1.0, 0.055, dw), once(e.y, -1.0, 0.055, dw));
    float thin = once(e.z, -1.0, 0.022, dw);
    vec2 cell = fract(d.xy) - 0.5;
    float star = once(max(abs(cell.x), abs(cell.y)), -1.0, 0.13, dw);
    float inset = once(max(abs(cell.x), abs(cell.y)), 0.25, 0.29, dw);
    float odd = mod(floor(d.x) + floor(d.y) + floor(d.z), 2.0);
    vec3 blue = lin(vPaint.rgb);
    vec3 pale = lin(vec3(0.80, 0.84, 0.86));
    vec3 col = mix(blue * 0.78, blue * 1.25, odd);
    col = mix(col, pale, clamp(white1 + thin * 0.6 + star + inset * 0.7, 0.0, 1.0));
    col = mix(col, blue * 1.18 + pale * 0.14, far);
    // A wide band of writing round the foot, and a star round the tip.
    float band_ = once(vM.y, 0.55, 2.3, aw);
    if (band_ > 0.0) {
      float x = vM.x * 2.2, y = (vM.y - 0.55) / 1.75;
      float k = floor(x), r = hash(vec3(k, 1.0, 5.0)), f = fract(x) - 0.5;
      float xw = w2.x * 2.2, yw = w2.y / 1.75;
      float ink = once(f, -0.1, 0.1, xw) * once(y, 0.25, 0.45 + r * 0.35, yw);
      ink += once(y - sin(x * 3.6) * 0.06, 0.24, 0.34, yw);
      ink += once(length(vec2(f / 2.2, (y - 0.56 - r * 0.1) * 0.8)), 0.08, 0.14, max(xw, yw)) * step(r, 0.55);
      ink = mix(clamp(ink, 0.0, 1.0), 0.34, smoothstep(0.08, 0.3, max(xw, yw)));
      float inner = once(y, 0.12, 0.88, yw);
      vec3 ground_ = mix(pale, blue * 0.6, inner);
      col = mix(col, mix(ground_, pale, ink * inner), band_);
    }
    col = mix(col, pale, once(vM.y, 2.5, 2.75, aw) + once(vM.y, 0.2, 0.4, aw));
    float point = 1.0 - abs(fract(vM.x / 4.0) - 0.5) * 2.0;
    float up = vM.y - ${CROWN.toFixed(2)} + point * point * 3.2;
    col = mix(col, blue * 0.68, once(up, 0.0, 99.0, aw));
    col = mix(col, pale, clamp(once(up, 0.0, 0.45, aw) + once(up, 1.0, 1.25, aw) + once(up, 4.6, 5.0, aw), 0.0, 1.0));
    float petal = abs(fract(vM.x / 2.0) - 0.5) * 2.0;
    col = mix(col, pale, once(up - petal * 1.6, 2.2, 2.9, aw));
    float panel = texture2D(uNoise, vM * 0.37).g - 0.5;
    diffuseColor.rgb = col * (0.95 + panel * 0.12);
    gloss = 0.42;
  } else if (kind == ${SCREEN}) {
    // Aluminium lattice of eight-pointed stars in front of blue glass.
    vec2 q = vM / 1.15, qw = w2 / 1.15;
    float wq = max(qw.x, qw.y);
    vec2 f = fract(q) - 0.5;
    float boxd = max(abs(f.x), abs(f.y)), dia = (abs(f.x) + abs(f.y)) * 0.707;
    float star = min(boxd, dia);
    float lines = once(star, 0.3, 0.36, wq) + once(length(f), 0.11, 0.16, wq);
    lines += once(min(abs(f.x), abs(f.y)), -1.0, 0.025, wq) * step(0.34, boxd);
    lines += once(abs(abs(f.x) - abs(f.y)), -1.0, 0.035, wq) * step(0.34, star);
    lines += once(boxd, 0.475, 0.6, wq);
    // Heavier bars every few metres.
    vec2 g = vM / vec2(1.95, 3.45), gw = w2 / vec2(1.95, 3.45);
    float frame_ = 1.0 - band(g.x, 0.035, 1.0, gw.x) * band(g.y, 0.022, 1.0, gw.y);
    lines = clamp(lines, 0.0, 1.0);
    lines = mix(lines, 0.3, smoothstep(0.12, 0.4, wq));
    float cover = max(lines, frame_);
    vec3 pane = lin(vPaint.rgb) * (0.75 + texture2D(uNoise, vM * 0.09).g * 0.5);
    diffuseColor.rgb = mix(pane, lin(vec3(0.38, 0.53, 0.70)), cover);
    gloss = mix(0.75, 0.2, cover);
    float lit = 0.6 + 0.4 * texture2D(uNoise, vM * 0.031).r;
    glow += (1.0 - cover) * uNight * vec3(0.55, 0.75, 1.0) * 0.16 * lit;
    glow += cover * diffuseColor.rgb * uNight * 0.12;
  } else if (kind == ${ROOF}) {
    // Blue enamel plates cut in triangles.
    vec2 p = vM / vec2(1.3, 1.1);
    vec3 d = vec3(p.x + p.y * 0.5, p.x - p.y * 0.5, p.y);
    float dw = max(fwidth(d.x), fwidth(d.y));
    vec3 e = abs(fract(d + 0.5) - 0.5);
    float line = max(max(once(e.x, -1.0, 0.035, dw), once(e.y, -1.0, 0.035, dw)), once(e.z, -1.0, 0.035, dw));
    float odd = mod(floor(d.x) + floor(d.y) + floor(d.z), 2.0);
    float far = smoothstep(0.15, 0.5, dw);
    vec3 blue = lin(vPaint.rgb);
    vec3 col = blue * mix(0.82 + odd * 0.36, 1.0, far);
    diffuseColor.rgb = mix(col, lin(vec3(0.66, 0.74, 0.82)), line * (1.0 - far) * 0.75);
    gloss = 0.4;
  } else if (kind == ${PAVE}) {
    // Terrace slabs with darker lines every few metres.
    vec2 g = vM / 0.9, gw = w2 / 0.9;
    float joint = 1.0 - band(g.x, 0.016, 1.0, gw.x) * band(g.y, 0.016, 1.0, gw.y);
    float tone = mix(hash(vec3(floor(g), 8.0)), 0.5, smoothstep(0.3, 1.0, max(gw.x, gw.y)));
    vec2 h = vM / 6.3, hw = w2 / 6.3;
    float border = 1.0 - band(h.x, 0.07, 1.0, hw.x) * band(h.y, 0.07, 1.0, hw.y);
    vec3 col = lin(vPaint.rgb) * (0.9 + tone * 0.13) * (1.0 - joint * 0.25);
    col = mix(col, lin(vec3(0.36, 0.45, 0.55)), border * 0.55);
    diffuseColor.rgb = col * (0.94 + (texture2D(uNoise, vM * 0.9).r - 0.5) * 0.2);
    gloss = 0.14 * (1.0 - joint);
  } else if (kind == ${BAND}) {
    // White writing on blue between two white lines. x counts in band heights.
    float x = vM.x * 2.6, y = vM.y, xw = w2.x * 2.6, yw = w2.y;
    float k = floor(x), r = hash(vec3(k, 4.0, 2.0)), f = fract(x) - 0.5;
    float ink = once(f, -0.1, 0.1, xw) * once(y, 0.3, 0.45 + r * 0.35, yw) * step(0.25, r);
    ink += once(y - sin(x * 4.1) * 0.05, 0.27, 0.37, yw);
    ink += once(length(vec2(f / 2.6, y - 0.58)), 0.075, 0.125, max(xw, yw)) * step(r, 0.45);
    ink = mix(clamp(ink, 0.0, 1.0), 0.3, smoothstep(0.1, 0.35, max(xw, yw)));
    float edge = once(y, 0.04, 0.11, yw) + once(y, 0.89, 0.96, yw);
    diffuseColor.rgb = mix(lin(vPaint.rgb), lin(vec3(0.83, 0.85, 0.85)), clamp(ink + edge, 0.0, 1.0));
    gloss = 0.3;
  } else if (kind == ${DOOR}) {
    vec2 g = vM / vec2(0.8, 1.05), gw = w2 / vec2(0.8, 1.05);
    float frame_ = 1.0 - band(g.x, 0.09, 1.0, gw.x) * band(g.y, 0.07, 1.0, gw.y);
    vec2 f = fract(g) - 0.5;
    float carve = once(abs(f.x) + abs(f.y), 0.22, 0.3, max(gw.x, gw.y));
    diffuseColor.rgb = lin(vPaint.rgb) * (1.0 + frame_ * 0.5) * (1.0 - carve * 0.35);
    gloss = 0.25;
  }
  // Blue-white floodlight. The night value of a piece says how near the lamps are.
  if (kind != ${SCREEN}) glow += diffuseColor.rgb * vec3(0.34, 0.62, 1.25) * uNight * (0.12 + vInfo.y / 255.0 * 1.15);
`;

export default { id: 'bluemosque', near, far, solids, paint, surfaces: ['steel', 'paint', 'gold'] };
