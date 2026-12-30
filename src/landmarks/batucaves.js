// Batu Caves: the golden statue of Lord Murugan, 272 painted steps up a limestone cliff,
// the gate at their foot and the Temple Cave at the top.
//
// Everything is laid out in the frame of the staircase: a = metres to the right when you look up
// the steps, y = height, b = metres towards the viewer (so the steps climb towards minus b).

import { KIND } from '../world/build.js';

const FOOT = [-11, -1.35], RIGHT = [0.852, 0.5235], FRONT = [-0.5235, 0.852];
const world = (a, y, b) => [FOOT[0] + a * RIGHT[0] + b * FRONT[0], y, FOOT[1] + a * RIGHT[1] + b * FRONT[1]];
const turned = (n) => [n[0] * RIGHT[0] + n[2] * FRONT[0], n[1], n[0] * RIGHT[1] + n[2] * FRONT[1]];
const landOf = (ground) => (a, b) => { const p = world(a, 0, b); return ground(p[0], p[2]); };

// ---------- the stairs in numbers ----------

const P = -2.1; // the square at the foot
const RISE = 0.165, TREAD = 0.24, PER = 16, FLIGHTS = 17;
const REST = (77.7 - 272 * TREAD) / 16; // landing between two flights
const RUN = PER * TREAD + REST;
const TOP = P + 272 * RISE; // the cave floor
const END = 77.7; // how far back the last step is
const WIDE = 7; // half width of the steps
const MOUTH = 83, MW = 12.5, MH = 20; // cave mouth: how far back, half width, height

// Height of the stairs t metres behind the first step.
function stairY(t) {
  if (t <= 0) return P;
  const i = Math.min(FLIGHTS - 1, Math.floor(t / RUN));
  return P + i * PER * RISE + Math.min(PER, (t - i * RUN) / TREAD) * RISE;
}

// The statue stands right of the foot of the stairs.
const SA = 13.24, SB = -4.62;

const SURF = { riser: 20, rock: 21, cave: 22, lamp: 23, sky: 24, paving: 25, leaf: 26, ground: 27 };

// ---------- small helpers ----------

const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const add = (p, q) => [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
const mul = (p, k) => [p[0] * k, p[1] * k, p[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (p) => { const l = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / l, p[1] / l, p[2] / l]; };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (t) => { const v = clamp(t); return v * v * (3 - 2 * v); };
const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const blend = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];

function chance(seed) {
  let s = seed;
  return () => ((s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
}

function hash2(i, j) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Soft random numbers between 0 and 1 over a plane.
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
}

// Reads a value from a list of [x, value] pairs.
function along(table, x) {
  if (x <= table[0][0]) return table[0].slice(1);
  for (let i = 1; i < table.length; i++) {
    const p = table[i - 1], q = table[i];
    if (x <= q[0]) return p.slice(1).map((v, k) => lerp(v, q[k + 1], (x - p[0]) / (q[0] - p[0])));
  }
  return table[table.length - 1].slice(1);
}

// Gives the corners of the last piece their own colours: [r, g, b, light].
function tintLast(b, colours) {
  const start = b.paint.length - colours.length * 4;
  colours.forEach((c, i) => {
    for (let k = 0; k < 4; k++) b.paint[start + i * 4 + k] = Math.round(clamp(c[k] ?? 0, 0, 255));
  });
}

// ---------- round shapes ----------

// One outline around an upright body. fold changes the radius with the angle (0 = front).
function ring(a, y, b, rx, rz, n, fold) {
  return Array.from({ length: n }, (_, i) => {
    const q = (i / n) * Math.PI * 2, k = fold ? fold(q, y) : 1;
    return [a + rx * k * Math.sin(q), y, b + rz * k * Math.cos(q)];
  });
}

// Joins rings (going upwards) with smooth normals.
function loft(o, rings) {
  const n = rings[0].length, last = rings.length - 1;
  const normal = (r, i) => {
    const around = sub(rings[r][(i + 1) % n], rings[r][(i + n - 1) % n]);
    const up = sub(rings[Math.min(last, r + 1)][i], rings[Math.max(0, r - 1)][i]);
    return turned(unit(cross(around, up)));
  };
  for (let r = 1; r <= last; r++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      o.face([rings[r - 1][i], rings[r - 1][j], rings[r][j], rings[r][i]], [normal(r - 1, i), normal(r - 1, j), normal(r, j), normal(r, i)]);
    }
  }
}

// A jewel or bead: eight flat sides that shade as if round.
function gem(o, [a, y, b], rx, ry, rz) {
  const pts = [[a + rx, y, b], [a, y, b + rz], [a - rx, y, b], [a, y, b - rz], [a, y + ry, b], [a, y - ry, b]];
  const out = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, 1, 0], [0, -1, 0]].map(turned);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    for (const f of [[j, i, 4], [i, j, 5]]) o.face(f.map((k) => pts[k]), f.map((k) => out[k]));
  }
}

function ball(o, [a, y, b], rx, ry, rz, n = 10, m = 5) {
  const rings = [];
  for (let j = 0; j <= m; j++) {
    const q = -Math.PI / 2 + (Math.PI * j) / m, k = Math.max(0.03, Math.cos(q));
    rings.push(ring(a, y + ry * Math.sin(q), b, rx * k, rz * k, n));
  }
  loft(o, rings);
}

// A tube along a bent line, with its own radius at every point.
function sweep(o, path, radii, sides = 10) {
  let u = null;
  const rings = path.map((p, i) => {
    const t = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    if (!u) u = unit(cross(Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1], t));
    else u = unit(sub(u, mul(t, u[0] * t[0] + u[1] * t[1] + u[2] * t[2])));
    const v = cross(t, u), r = Array.isArray(radii) ? radii[i] : radii;
    return Array.from({ length: sides }, (_, k) => {
      const q = (k / sides) * Math.PI * 2;
      return add(p, add(mul(u, Math.cos(q) * r), mul(v, Math.sin(q) * r)));
    });
  });
  loft(o, rings);
}

// A ring of metal around a part. axis is 'y' (flat), 'z' (facing the viewer).
function hoop(o, [a, y, b], radius, thick, axis = 'y', n = 20, sides = 6, ry = radius) {
  const path = [];
  for (let i = 0; i <= n; i++) {
    const q = (i / n) * Math.PI * 2;
    path.push(axis === 'y' ? [a + radius * Math.sin(q), y, b + ry * Math.cos(q)] : [a + radius * Math.sin(q), y + ry * Math.cos(q), b]);
  }
  sweep(o, path, thick, sides);
}

// ---------- the statue ----------

const GOLD = 0xd2a236, DEEP = 0xa97c24, BRIGHT = 0xe0b84e, RED = 0x8f3f2a;

// height, half width, half depth
const TORSO = [[20.6, 2.35, 1.45], [22, 2.2, 1.36], [24, 2.55, 1.56], [25.6, 3.05, 1.8], [27, 3.35, 1.9], [28.3, 3.5, 1.65], [29.2, 3.05, 1.38], [29.9, 1.7, 1.12], [30.5, 1.05, 0.98]];
const DHOTI = [[5.4, 2.55, 1.62], [8, 2.35, 1.55], [11.5, 2.5, 1.68], [15, 2.85, 1.92], [17.5, 3.02, 2.02], [19.7, 2.6, 1.72]];

const chest = (a, y) => { const [rx, rz] = along(TORSO, y); return rz * Math.sqrt(Math.max(0.05, 1 - (a / rx) ** 2)); };
const cloth = (a, y) => { const [rx, rz] = along(y > 20 ? TORSO : DHOTI, y); return rz * Math.sqrt(Math.max(0.05, 1 - (a / rx) ** 2)); };
const S = (a, y, b) => [SA + a, y, SB + b];
const gold = (o, hex = GOLD) => o.use(hex, KIND.gold, { night: 0.42 });

function pedestal(o, ground) {
  const land = landOf(ground);
  const low = Math.min(land(SA - 5.5, SB + 5.5), land(SA + 5.5, SB + 5.5), P) - 1.5;
  const tier = (half, y0, y1, hex, kind = KIND.stone) => {
    o.use(hex, kind, { night: 0.2 }).box(SA - half, SA + half, y0, y1, SB - half, SB + half, 'xXzZY');
  };
  tier(5.5, low, -0.7, 0xc9bfa8);
  tier(5.65, -0.9, -0.6, 0x9b4a36, KIND.plain);
  tier(4.9, -0.6, 0.7, 0xd8cfb8);
  tier(5.05, 0.55, 0.85, 0xc79a3a, KIND.gold);
  tier(4.3, 0.85, 1.85, 0xd2c8b0);
  // A wreath of lotus leaves under the feet.
  gold(o, DEEP);
  loft(o, [ring(SA, 1.85, SB, 3.7, 3.2, 40), ring(SA, 2.6, SB + 0.1, 4.1, 3.5, 40, (q) => 1 + 0.07 * Math.abs(Math.sin(q * 10)))]);
  gold(o, BRIGHT);
  loft(o, [ring(SA, 2.6, SB + 0.1, 4.1, 3.5, 40, (q) => 1 + 0.07 * Math.abs(Math.sin(q * 10))), ring(SA, 2.62, SB, 0.1, 0.1, 40)]);
  // Steps of the altar in front, with lamps.
  o.use(0x9b4a36, KIND.plain, { night: 0.2 }).box(SA - 2.2, SA + 2.2, P - 0.3, -1.45, SB + 5.5, SB + 6.3);
  o.use(0xffc56a, SURF.lamp);
  for (const a of [-4.6, -3.2, 3.2, 4.6]) ball(o, S(a, -0.35, 5.3), 0.22, 0.22, 0.22, 8, 4);
}

function legs(o) {
  for (const s of [-1, 1]) {
    gold(o);
    const foot = (y, rx, rz, b) => ring(SA + s * 1.3, y, SB + b, rx, rz, 16);
    loft(o, [foot(2.6, 0.9, 1.75, 0.85), foot(3.0, 0.92, 1.7, 0.82), foot(3.45, 0.75, 1.25, 0.45), foot(3.75, 0.6, 0.75, 0.1), foot(5.6, 0.68, 0.75, 0)]);
    for (let i = 0; i < 4; i++) ball(o, S(s * (0.8 + i * 0.36), 2.85, 2.45 - i * 0.05), 0.2, 0.2, 0.34, 6, 3);
    gold(o, BRIGHT);
    hoop(o, S(s * 1.3, 4.15, 0), 0.76, 0.17, 'y', 14, 5, 0.82);
  }
}

// The long folded cloth from the belt to the ankles.
function dhoti(o) {
  // Many fine folds, and a shallow groove between the two legs.
  const fold = (q, y) => {
    const front = Math.atan2(Math.sin(q), Math.abs(Math.cos(q))); // angle away from front or back
    const split = y < 13 ? 0.2 * Math.min(1, (13 - y) / 5) * Math.exp(-((front / 0.2) ** 2)) : 0;
    return 1 + 0.04 * Math.sin(q * 14 + y * 0.22) * Math.min(1, (20 - y) / 6) - split;
  };
  const band = (y0, y1, hex, grow) => {
    gold(o, hex);
    loft(o, [y0, y1].map((y) => { const [rx, rz] = along(DHOTI, y); return ring(SA, y, SB, rx + grow, rz + grow, 38, fold); }));
  };
  band(4.3, 4.75, BRIGHT, 0.3);
  band(4.75, 5.2, RED, 0.2);
  band(5.2, 5.55, BRIGHT, 0.14);
  gold(o, 0xd8a832);
  loft(o, [5.4, 8, 11.5, 13, 15, 17.5, 19.7].map((y) => { const [rx, rz] = along(DHOTI, y); return ring(SA, y, SB, rx, rz, 40, fold); }));
  // Under side of the hem, so you cannot look up inside.
  gold(o, DEEP);
  o.face(ring(SA, 4.35, SB, 2.75, 1.85, 24).reverse());

  // The pleats hanging in front.
  const rows = [19.6, 17, 14, 11, 8.5, 7].map((y, j) => {
    const w = 0.75 + j * 0.2;
    return Array.from({ length: 11 }, (_, i) => {
      const a = -w + (w * 2 * i) / 10;
      return S(a, y - (j === 5 ? Math.abs(a) * -0.5 : 0), cloth(a, y) + 0.22 + (i % 2) * 0.28);
    });
  });
  for (let j = 1; j < rows.length; j++) {
    for (let i = 0; i < 10; i++) {
      gold(o, i === 0 || i === 9 ? DEEP : i % 2 ? BRIGHT : GOLD);
      o.face([rows[j][i], rows[j][i + 1], rows[j - 1][i + 1], rows[j - 1][i]]);
    }
  }
  gold(o, RED);
  sweep(o, rows[5].map((p) => add(p, [0, 0, 0.05])), 0.14, 5);
}

function belt(o) {
  gold(o, DEEP);
  loft(o, [ring(SA, 19.2, SB, 2.72, 1.85, 40), ring(SA, 19.45, SB, 3.02, 2.12, 40), ring(SA, 19.6, SB, 2.9, 2.0, 40)]);
  gold(o, BRIGHT);
  loft(o, [ring(SA, 19.6, SB, 2.9, 2.0, 40), ring(SA, 20.55, SB, 2.82, 1.92, 40)]);
  gold(o, DEEP);
  loft(o, [ring(SA, 20.55, SB, 2.82, 1.92, 40), ring(SA, 20.75, SB, 2.98, 2.05, 40), ring(SA, 21.05, SB, 2.4, 1.52, 40)]);
  for (let i = -5; i <= 5; i++) {
    const q = i * 0.27;
    gold(o, i % 2 ? RED : BRIGHT);
    gem(o, S(2.9 * Math.sin(q), 20.08, 2.0 * Math.cos(q)), 0.24, 0.34, 0.2);
  }
  gold(o, BRIGHT);
  ball(o, S(0, 20.0, 2.15), 0.95, 1.0, 0.32, 16, 5);
  gold(o, RED);
  gem(o, S(0, 20.0, 2.45), 0.36, 0.4, 0.2);
  // Sashes hanging at the sides.
  for (const s of [-1, 1]) {
    const path = [19.4, 17, 14.5, 12.5].map((y, i) => S(s * (2.55 + i * 0.22), y, 1.1 + i * 0.05));
    gold(o, DEEP);
    sweep(o, path, [0.34, 0.3, 0.34, 0.45], 6);
    gold(o, BRIGHT);
    ball(o, add(path[3], [0, -0.35, 0]), 0.4, 0.55, 0.4, 7, 3);
  }
}

function torso(o) {
  gold(o);
  const shape = (q, y) => 1 + (y > 25 && y < 28 ? 0.05 * Math.exp(-(((Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) - 0.55) / 0.35) ** 2)) : 0);
  loft(o, [20.6, 22, 24, 25.6, 26.3, 27, 27.7, 28.3, 29.2, 29.9, 30.5].map((y) => { const [rx, rz] = along(TORSO, y); return ring(SA, y, SB, rx, rz, 30, shape); }));
  loft(o, [ring(SA, 30.2, SB + 0.05, 1.05, 1.0, 20), ring(SA, 31.3, SB + 0.1, 0.98, 0.95, 20)]);
  // Sacred thread from the left shoulder to the right hip.
  gold(o, BRIGHT);
  const thread = [[2.3, 29.1], [1.5, 27.6], [0.5, 25.6], [-0.6, 23.6], [-1.6, 22], [-2.1, 21.2]];
  sweep(o, thread.map(([a, y]) => S(a, y, chest(a, y) + 0.08)), 0.09, 5);
}

// Strings of jewels lying on the chest.
function necklaces(o) {
  const arc = (w, top, low, thick, hex) => {
    gold(o, hex);
    const path = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 7 - 1, a = w * u, y = top - (top - low) * (1 - u * u);
      path.push(S(a, y, chest(a, y) + thick * 0.6));
    }
    sweep(o, path, thick, 6);
    return path;
  };
  arc(1.05, 30.35, 29.45, 0.17, BRIGHT);
  arc(1.55, 30.0, 28.5, 0.2, DEEP);
  const wide = arc(2.15, 29.65, 27.1, 0.26, BRIGHT);
  wide.forEach((p, i) => {
    if (i > 2 && i < 12) { gold(o, i % 2 ? RED : GOLD); gem(o, add(p, [0, -0.38, 0.05]), 0.2, 0.3, 0.18); }
  });
  gold(o, BRIGHT);
  ball(o, S(0, 26.35, chest(0, 26.35) + 0.2), 0.55, 0.7, 0.24, 10, 5);
  gold(o, RED);
  gem(o, S(0, 26.35, chest(0, 26.35) + 0.42), 0.22, 0.26, 0.14);
}

// The long flower garland hanging from the shoulders.
function garland(o) {
  const half = [[2.35, 29.35], [2.5, 27.6], [2.45, 25.4], [2.3, 23], [2.1, 20.8], [1.85, 18], [1.45, 15.6], [0.8, 14.1], [0, 13.6]];
  const line = [...half.map(([a, y]) => [-a, y]), ...half.slice(0, -1).reverse()];
  const pts = line.map(([a, y]) => S(a, y, cloth(a, y) + (y < 19.5 ? 0.75 : y < 21.5 ? 0.85 : 0.45)));
  pts.unshift(S(-1.9, 29.9, 0.3));
  pts.push(S(1.9, 29.9, 0.3));
  let n = 0;
  for (let i = 1; i < pts.length; i++) {
    const long = Math.hypot(...sub(pts[i], pts[i - 1]));
    const parts = Math.max(1, Math.round(long / 1.1));
    for (let k = 0; k < parts; k++) {
      const p = blend(pts[i - 1], pts[i], k / parts), q = blend(pts[i - 1], pts[i], (k + 1) / parts);
      gold(o, [BRIGHT, 0xc4682a, BRIGHT, 0xd9d0a8, BRIGHT, RED][n++ % 6]);
      sweep(o, [p, blend(p, q, 0.5), q], [0.3, 0.55, 0.3], 7);
    }
  }
  gold(o, DEEP);
  sweep(o, [S(0, 13.3, cloth(0, 13.3) + 0.8), S(0, 12.3, cloth(0, 12.3) + 0.7), S(0, 11.2, cloth(0, 11.2) + 0.65)], [0.2, 0.45, 0.12], 8);
}

function arms(o) {
  const limb = (path, radii) => { gold(o); sweep(o, path.map((p) => S(...p)), radii, 16); };
  const band = (p, q, r, t = 0.5) => {
    const c = S(...blend(p, q, t)), d = unit(sub(q, p));
    gold(o, BRIGHT);
    sweep(o, [add(c, mul(d, -0.28)), add(c, mul(d, -0.1)), add(c, mul(d, 0.1)), add(c, mul(d, 0.28))], [r * 0.9, r + 0.14, r + 0.14, r * 0.9], 16);
  };
  // Right arm: lifted, holding the spear.
  const rs = [-3.25, 28.45, 0], re = [-4.75, 23.6, 0.15], rh = [-5.25, 26.0, 1.95];
  limb([[-2.5, 28.7, 0], rs, [-4.15, 26.4, 0.02], re], [1.05, 1.08, 0.82, 0.66]);
  gold(o);
  ball(o, S(...re), 0.68, 0.68, 0.68, 10, 5);
  limb([re, [-4.95, 24.35, 0.75], [-5.12, 25.3, 1.45], rh], [0.64, 0.68, 0.5, 0.4]);
  band(rs, re, 0.9, 0.42);
  band(re, rh, 0.45, 0.82);
  // Left arm: the hand rests on the hip.
  const ls = [3.25, 28.45, 0], le = [5.45, 23.9, -0.3], lh = [3.35, 21.25, 0.95];
  limb([[2.5, 28.7, 0], ls, [4.45, 26.3, -0.15], le], [1.05, 1.08, 0.82, 0.66]);
  gold(o);
  ball(o, S(...le), 0.68, 0.68, 0.68, 10, 5);
  limb([le, [4.9, 22.95, 0.1], [4.0, 21.85, 0.7], lh], [0.64, 0.66, 0.5, 0.4]);
  band(ls, le, 0.9, 0.42);
  band(le, lh, 0.45, 0.82);

  // Shoulder ornaments.
  for (const s of [-1, 1]) {
    gold(o, BRIGHT);
    ball(o, S(s * 3.2, 29.35, 0.05), 0.85, 0.45, 1.0, 12, 5);
    gold(o, DEEP);
    gem(o, S(s * 3.35, 29.72, 0.05), 0.4, 0.45, 0.4);
  }
  // Right fist around the spear shaft.
  gold(o);
  ball(o, S(-5.3, 26.3, 2.05), 0.55, 0.66, 0.58, 12, 6);
  for (let i = 0; i < 4; i++) sweep(o, [S(-5.62, 25.95 + i * 0.27, 2.1), S(-5.4, 25.95 + i * 0.27, 2.62), S(-4.95, 25.95 + i * 0.27, 2.48)], [0.14, 0.15, 0.12], 6);
  // Left hand, fingers pointing down over the hip.
  ball(o, S(3.2, 21.0, 1.25), 0.46, 0.58, 0.4, 10, 5);
  for (let i = 0; i < 4; i++) sweep(o, [S(3.05 - i * 0.24, 21.1 - i * 0.1, 1.5), S(2.75 - i * 0.24, 20.45 - i * 0.1, 1.85), S(2.6 - i * 0.24, 19.9 - i * 0.1, 1.95)], [0.15, 0.13, 0.1], 6);
}

// The spear, taller than the crown.
function vel(o) {
  const a = -5.3, b = 2.05;
  gold(o, BRIGHT);
  sweep(o, [S(a, 2.3, b), S(a, 36.6, b)], 0.2, 10);
  gold(o, DEEP);
  for (const y of [3.0, 23.5, 29, 35.3]) ball(o, S(a, y, b), 0.36, 0.26, 0.36, 8, 4);
  gold(o, BRIGHT);
  ball(o, S(a, 36.7, b), 0.55, 0.45, 0.55, 10, 5);
  // Leaf shaped blade: cross sections shaped like a flat diamond.
  const blade = [[37.0, 0.2, 0.2], [37.45, 0.85, 0.24], [38.05, 1.22, 0.26], [38.7, 1.08, 0.22], [39.4, 0.66, 0.17], [40.1, 0.28, 0.1], [40.6, 0.02, 0.02]];
  const rings = blade.map(([y, w, t]) => [S(a, y, b + t), S(a + w, y, b), S(a, y, b - t), S(a - w, y, b)]);
  gold(o, 0xe6c766);
  o.skin(rings);
  gold(o, DEEP);
  sweep(o, [S(a, 37.2, b + 0.22), S(a, 38.1, b + 0.3), S(a, 39.9, b + 0.12)], [0.08, 0.1, 0.03], 5);
}

function head(o) {
  // height, half width, half depth
  const shape = [[30.75, 0.35, 0.5], [30.9, 0.8, 1.0], [31.2, 1.12, 1.3], [31.7, 1.38, 1.46], [32.35, 1.52, 1.56], [33.0, 1.55, 1.56], [33.6, 1.5, 1.5], [34.1, 1.36, 1.36], [34.5, 1.0, 1.0]];
  const face = (a, y) => { const [rx, rz] = along(shape, y); return 0.15 + rz * Math.sqrt(Math.max(0, 1 - (a / rx) ** 2)); };
  gold(o, 0xd9ac44);
  loft(o, shape.map(([y, rx, rz]) => ring(SA, y, SB + 0.15, rx, rz, 32)));
  // Nose.
  sweep(o, [S(0, 32.75, face(0, 32.75) - 0.1), S(0, 32.3, face(0, 32.3) + 0.12), S(0, 31.95, face(0, 31.95) + 0.3), S(0, 31.82, face(0, 31.8) + 0.05)], [0.12, 0.16, 0.25, 0.1], 10);
  for (const s of [-1, 1]) {
    o.use(0xd9d2bc, KIND.paint, { night: 0.35 });
    ball(o, S(s * 0.6, 32.48, face(0.6, 32.48) - 0.05), 0.34, 0.17, 0.14, 10, 4);
    o.use(0x241a12, KIND.paint);
    gem(o, S(s * 0.57, 32.47, face(0.57, 32.47) + 0.08), 0.15, 0.15, 0.08);
    // Eyelids and brows.
    const arc = (y, lift, w, thick) => [-1, -0.5, 0, 0.5, 1].map((u) => {
      const a = s * (0.6 + u * w), h = y + lift * (1 - u * u);
      return S(a, h, face(Math.abs(a), h) + 0.04);
    });
    gold(o, DEEP);
    sweep(o, arc(32.56, 0.14, 0.38, 0), 0.06, 5);
    o.use(0x6a4a1c, KIND.gold, { night: 0.3 });
    sweep(o, arc(32.88, 0.16, 0.48, 0), 0.07, 5);
    // Ears with big round ornaments.
    gold(o);
    ball(o, S(s * 1.57, 32.25, 0.1), 0.2, 0.62, 0.34, 10, 6);
    gold(o, BRIGHT);
    hoop(o, S(s * 1.82, 31.2, 0.55), 0.45, 0.15, 'z', 14, 5);
    gold(o, RED);
    gem(o, S(s * 1.82, 31.2, 0.55), 0.28, 0.28, 0.24);
  }
  // Lips.
  o.use(0xa4503a, KIND.paint, { night: 0.3 });
  sweep(o, [-0.46, -0.22, 0, 0.22, 0.46].map((a, i) => S(a, [31.36, 31.38, 31.34, 31.38, 31.36][i], face(a, 31.36) + 0.03)), [0.04, 0.12, 0.13, 0.12, 0.04], 8);
  // Holy ash and a red mark on the forehead.
  o.use(0xe4dfcf, KIND.paint, { night: 0.3 });
  for (const y of [33.14, 33.36, 33.58]) sweep(o, [-0.7, -0.35, 0, 0.35, 0.7].map((a) => S(a, y, face(a, y) + 0.02)), 0.045, 4);
  o.use(0xa83a24, KIND.paint, { night: 0.3 });
  gem(o, S(0, 33.36, face(0, 33.36) + 0.07), 0.15, 0.26, 0.08);
  // Hair down to the shoulders.
  gold(o, DEEP);
  ball(o, S(0, 32.2, -0.75), 1.85, 2.0, 1.1, 18, 8);
  for (const s of [-1, 1]) ball(o, S(s * 1.45, 30.8, -0.55), 0.75, 1.3, 0.75, 8, 5);
}

// The tall crown with rings.
function crown(o) {
  const shape = [[33.75, 1.66], [33.9, 1.92], [34.3, 1.92], [34.4, 1.58], [34.9, 1.72], [35.02, 1.4], [35.55, 1.52], [35.68, 1.18], [36.2, 1.28], [36.33, 0.95], [36.85, 1.04], [36.98, 0.72], [37.5, 0.8], [37.68, 0.46], [37.95, 0.66], [38.3, 0.6], [38.5, 0.22], [38.75, 0.3], [39.15, 0.03]];
  for (let i = 1; i < shape.length; i++) {
    const [y0, r0] = shape[i - 1], [y1, r1] = shape[i];
    gold(o, r1 < r0 - 0.15 ? DEEP : BRIGHT);
    loft(o, [ring(SA, y0, SB, r0, r0, 22), ring(SA, y1, SB, r1, r1, 22)]);
  }
  // Jewels around the rings.
  for (const [y, r, n] of [[34.1, 1.95, 16], [34.72, 1.68, 14], [35.4, 1.5, 12], [36.05, 1.27, 10]]) {
    for (let i = 0; i < n; i++) {
      const q = (i / n) * Math.PI * 2;
      gold(o, i % 2 ? RED : 0xead080);
      gem(o, S(r * Math.sin(q), y, r * Math.cos(q)), 0.17, 0.22, 0.17);
    }
  }
  // Front crest and wings at the sides: flat pointed plates.
  const plate = (pts, b0, b1, hex) => {
    gold(o, hex);
    const front = pts.map(([a, y]) => S(a, y, b1)), back = pts.map(([a, y]) => S(a, y, b0));
    o.face(front);
    o.face([...back].reverse());
    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length;
      o.face([front[i], back[i], back[j], front[j]]);
    }
  };
  plate([[-1.15, 33.85], [1.15, 33.85], [1.55, 34.7], [0.75, 34.95], [0, 36.0], [-0.75, 34.95], [-1.55, 34.7]], 1.7, 2.02, BRIGHT);
  gold(o, RED);
  gem(o, S(0, 34.6, 2.08), 0.4, 0.5, 0.18);
  for (const s of [-1, 1]) {
    const wing = [[1.6, 33.3], [2.35, 33.7], [2.6, 34.7], [2.05, 34.35], [1.85, 34.9], [1.55, 34.3]].map(([a, y]) => [s * a, y]);
    plate(s > 0 ? wing : wing.reverse(), -0.05, 0.25, GOLD);
  }
}

function statue(o, ground) {
  pedestal(o, ground);
  legs(o);
  dhoti(o);
  belt(o);
  torso(o);
  necklaces(o);
  garland(o);
  arms(o);
  vel(o);
  head(o);
  crown(o);
}

// A few simple shapes that keep the outline from far away.
function statueFar(o) {
  o.use(0xd2c8b0, KIND.stone, { night: 0.2 }).box(SA - 5.2, SA + 5.2, P - 3, 2.6, SB - 5.2, SB + 5.2, 'xXzZY');
  const body = (list, n = 8) => loft(o, list.map(([y, rx, rz]) => ring(SA, y, SB, rx, rz, n)));
  gold(o, 0xd5a634);
  body([[2.6, 2.3, 1.4], [5.4, 2.7, 1.7], [11, 2.4, 1.65], [17.5, 3.05, 2.05], [19.7, 2.9, 2.0], [21, 2.4, 1.5], [24, 2.55, 1.56], [27, 3.4, 1.9], [28.6, 3.7, 1.6], [30.2, 1.1, 1.0], [31.2, 1.3, 1.4], [33, 1.6, 1.6], [34, 1.9, 1.9], [36, 1.25, 1.25], [38, 0.7, 0.7], [39.1, 0.1, 0.1]]);
  const limb = (path, radii) => sweep(o, path.map((p) => S(...p)), radii, 5);
  limb([[-3, 28.5, 0], [-4.7, 23.6, 0.2], [-5.25, 26, 1.9]], [1.1, 0.7, 0.5]);
  limb([[3, 28.5, 0], [5.4, 23.9, -0.3], [3.3, 21.2, 1]], [1.1, 0.7, 0.5]);
  limb([[-5.3, 2.3, 2.05], [-5.3, 37, 2.05]], 0.25);
  gold(o, 0xe6c766);
  o.skin([[37.0, 0.2], [38.2, 1.2], [40.6, 0.05]].map(([y, w]) => [S(-5.3, y, 2.3), S(-5.3 + w, y, 2.05), S(-5.3, y, 1.8), S(-5.3 - w, y, 2.05)]));
  gold(o, 0xc4682a);
  limb([[-2.4, 29, 1.2], [-2.2, 22, 2], [0, 14, 2.6], [2.2, 22, 2], [2.4, 29, 1.2]], 0.45);
}

// ---------- the stairs ----------

const POSTS = [0xb04a38, 0xd0a32e, 0x2f7f86, 0xb04a38, 0xd0a32e, 0x4c7a3a];

// Each step has one riser (painted by the shader) and one tread.
function steps(o) {
  for (let i = 0; i < 272; i++) {
    const f = Math.floor(i / PER), k = i % PER, t = f * RUN + k * TREAD, y = P + i * RISE;
    const deep = k === PER - 1 && f < FLIGHTS - 1 ? TREAD + REST : TREAD;
    o.use(0xffffff, SURF.riser, { night: 0.5 });
    o.face([[-WIDE, y, -t], [WIDE, y, -t], [WIDE, y + RISE, -t], [-WIDE, y + RISE, -t]], null, [[-WIDE, i + 0.02], [WIDE, i + 0.02], [WIDE, i + 0.98], [-WIDE, i + 0.98]]);
    o.use(k === PER - 1 || k === 0 ? 0x8f8a80 : 0x9d988d, KIND.concrete, { night: 0.3 });
    o.face([[-WIDE, y + RISE, -t], [WIDE, y + RISE, -t], [WIDE, y + RISE, -t - deep], [-WIDE, y + RISE, -t - deep]]);
  }
}

// The stair line cut into straight pieces: flights and landings, as [t0, y0, t1, y1].
function pieces() {
  const out = [];
  for (let f = 0; f < FLIGHTS; f++) {
    const t = f * RUN, y = P + f * PER * RISE, t1 = t + PER * TREAD, y1 = y + PER * RISE;
    out.push([t, y + RISE, t1, y1 + RISE]);
    if (f < FLIGHTS - 1) out.push([t1, y1 + RISE, t + RUN, y1 + RISE]);
  }
  return out;
}

// A sloping bar without end caps.
function bar(o, a, t0, y0, t1, y1, w, h) {
  const x0 = a - w / 2, x1 = a + w / 2;
  o.face([[x0, y0 + h, -t0], [x1, y0 + h, -t0], [x1, y1 + h, -t1], [x0, y1 + h, -t1]]);
  o.face([[x1, y0, -t0], [x1, y1, -t1], [x1, y1 + h, -t1], [x1, y0 + h, -t0]]);
  o.face([[x0, y1, -t1], [x0, y0, -t0], [x0, y0 + h, -t0], [x0, y1 + h, -t1]]);
}

function sideWalls(o) {
  for (const [t0, y0, t1, y1] of pieces()) {
    for (const s of [-1, 1]) {
      const a = s * (WIDE + 0.3);
      o.use(0xcfc6b2, KIND.concrete, { night: 0.3 });
      bar(o, a, t0, y0 - 2.6, t1, y1 - 2.6, 0.6, 2.95);
      o.use(0xa4503c, KIND.paint, { night: 0.32 });
      bar(o, a, t0, y0 + 0.35, t1, y1 + 0.35, 0.74, 0.14);
    }
  }
}

function railings(o) {
  const lines = [-7.3, -3.5, 0, 3.5, 7.3];
  lines.forEach((a, n) => {
    const outer = n === 0 || n === 4, lift = outer ? 0.45 : 0;
    for (const [t0, y0, t1, y1] of pieces()) {
      o.use(outer ? 0xd0a32e : 0xd9d6cc, KIND.steel, { night: 0.2 });
      bar(o, a, t0, y0 + lift + 0.98, t1, y1 + lift + 0.98, 0.11, 0.09);
      if (outer) {
        o.use(0xd9d6cc, KIND.steel, { night: 0.16 });
        bar(o, a, t0, y0 + lift + 0.52, t1, y1 + lift + 0.52, 0.06, 0.05);
      }
      const count = t1 - t0 > 2 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const t = t0 + ((t1 - t0) * i) / count + 0.06, y = y0 + ((y1 - y0) * i) / count + lift;
        o.use(POSTS[(n + Math.floor(t / RUN)) % POSTS.length], KIND.paint, { night: 0.18 });
        o.box(a - 0.07, a + 0.07, y - 0.15, y + 1.14, -t - 0.07, -t + 0.07, 'xXzZ');
      }
    }
  });
}

// Lamp posts on the side walls.
function stairLamps(o) {
  for (let f = 2; f < FLIGHTS; f += 4) {
    const t = f * RUN - REST / 2, y = stairY(t) + 0.4;
    for (const s of [-1, 1]) {
      const a = s * (WIDE + 0.45);
      o.use(0x3f4a46, KIND.steel).box(a - 0.07, a + 0.07, y, y + 3.1, -t - 0.07, -t + 0.07, 'xXzZ');
      o.use(0xffd9a0, SURF.lamp);
      ball(o, [a, y + 3.3, -t], 0.25, 0.28, 0.25, 8, 4);
    }
  }
}

// ---------- the square ----------

const LEFT_EDGE = -8, RIGHT_EDGE = 19, FRONT_EDGE = 8.6;

// Wide steps from the square down to where the land catches up with them, as [b0, y0, b1, y1].
function frontSteps(land) {
  const out = [];
  let b = FRONT_EDGE, y = P, n = 0;
  while (n++ < 90 && y > Math.min(land(LEFT_EDGE, b), land(6, b), land(RIGHT_EDGE, b)) - 0.2) {
    const flat = n % 24 === 0 ? 1.5 : 0.225;
    out.push([b, y, b + flat, y - RISE]);
    b += flat;
    y -= RISE;
  }
  return out;
}

function square(o, ground) {
  const land = landOf(ground);
  o.use(0x9f9a8f, SURF.paving, { night: 0.45 });
  o.face([[LEFT_EDGE, P, FRONT_EDGE], [RIGHT_EDGE, P, FRONT_EDGE], [RIGHT_EDGE, P, 0], [LEFT_EDGE, P, 0]]);
  // Behind the statue the paving follows the land up.
  const high = (a, b) => Math.max(P, land(a, b) + 0.08);
  const as = [7.6, 11, 14.5, 17, 19], bs = [-15, -12, -9, -6, -3, 0];
  for (let j = 1; j < bs.length; j++) {
    for (let i = 1; i < as.length; i++) {
      o.face([[as[i - 1], high(as[i - 1], bs[j]), bs[j]], [as[i], high(as[i], bs[j]), bs[j]], [as[i], high(as[i], bs[j - 1]), bs[j - 1]], [as[i - 1], high(as[i - 1], bs[j - 1]), bs[j - 1]]]);
    }
  }
  o.use(0xb4ad9e, KIND.concrete, { night: 0.14 });
  for (let i = 1; i < as.length; i++) o.face([[as[i - 1], P, 0], [as[i], P, 0], [as[i], high(as[i], 0), 0], [as[i - 1], high(as[i - 1], 0), 0]]);

  const list = frontSteps(land);
  for (const [b0, y0, b1, y1] of list) {
    o.use(0xaca79a, KIND.concrete, { night: 0.5 });
    o.face([[LEFT_EDGE, y1, b0], [RIGHT_EDGE, y1, b0], [RIGHT_EDGE, y0, b0], [LEFT_EDGE, y0, b0]]);
    o.use(0xd8d2c2, KIND.paint, { night: 0.5 });
    o.face([[LEFT_EDGE, y1, b1], [RIGHT_EDGE, y1, b1], [RIGHT_EDGE, y1, b0], [LEFT_EDGE, y1, b0]]);
  }
  // Paving lying on the land in front of the steps.
  const end = list.length ? list[list.length - 1][2] : FRONT_EDGE;
  const lay = (a, b) => [a, land(a, b) + 0.1, b];
  o.use(0x9f9a8f, SURF.paving, { night: 0.35 });
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 6; i++) {
      const a0 = lerp(LEFT_EDGE, RIGHT_EDGE, i / 6), a1 = lerp(LEFT_EDGE, RIGHT_EDGE, (i + 1) / 6);
      const b0 = end - 1 + j * 4.5, b1 = b0 + 4.5;
      o.face([lay(a0, b1), lay(a1, b1), lay(a1, b0), lay(a0, b0)]);
    }
  }
  // Walls that hold up the sides of the square and its steps.
  const edge = [[-0.4, P], [FRONT_EDGE, P], ...list.filter((_, i) => i % 8 === 7).map(([, , b1, y1]) => [b1, y1])];
  const last = list[list.length - 1];
  if (last) edge.push([last[2], last[3]]);
  for (let i = 1; i < edge.length; i++) {
    const [b0, y0] = edge[i - 1], [b1, y1] = edge[i];
    for (const a of [LEFT_EDGE, RIGHT_EDGE]) {
      const low0 = Math.min(land(a, b0), y0) - 2, low1 = Math.min(land(a, b1), y1) - 2;
      const pts = [[a, low0, b0], [a, low1, b1], [a, y1 + 0.2, b1], [a, y0 + 0.2, b0]];
      o.use(0xc6bfae, KIND.stone, { night: 0.2 });
      o.face(a < 0 ? pts : [pts[1], pts[0], pts[3], pts[2]]);
      o.face(a < 0 ? [pts[1], pts[0], pts[3], pts[2]] : pts);
      o.use(0xa4503c, KIND.paint, { night: 0.1 });
      o.beam([a, y0 + 1.1, b0], [a, y1 + 1.1, b1], 0.12);
      o.use(0xd9d6cc, KIND.paint, { night: 0.1 });
      for (let k = 0; k < 2; k++) {
        const b = lerp(b0, b1, k / 2), y = lerp(y0, y1, k / 2);
        o.box(a - 0.08, a + 0.08, y, y + 1.1, b - 0.08, b + 0.08, 'xXzZ');
      }
    }
  }
  // Middle handrails down the front steps.
  for (const a of [-1.2, 8.5]) {
    for (const [b0, y0, b1, y1] of list.filter((_, i) => i % 9 === 0)) {
      o.use(0xc7c9c8, KIND.steel);
      o.box(a - 0.05, a + 0.05, y1 - 0.2, y1 + 0.98, b1 - 0.05, b1 + 0.05, 'xXzZ');
      const next = list.find((s) => s[0] >= b0 + 9 * 0.25 - 0.01);
      if (next) o.beam([a, y1 + 0.98, b1], [a, next[3] + 0.98, next[2]], 0.07);
    }
  }
}

function pigeon(o, a, y, b, turn, dark) {
  const c = Math.cos(turn), s = Math.sin(turn);
  const p = (x, h, z) => [a + x * c - z * s, y + h, b + x * s + z * c];
  o.use(dark ? 0x6b707a : 0x9498a0, KIND.plain);
  const nose = p(0.14, 0.17, 0), tail = p(-0.25, 0.13, 0), up = p(0, 0.25, 0), low = p(0, 0.07, 0), l = p(0, 0.15, -0.1), r = p(0, 0.15, 0.1);
  for (const [u, v, w] of [[nose, up, l], [nose, r, up], [nose, l, low], [nose, low, r], [tail, l, up], [tail, up, r], [tail, low, l], [tail, r, low]]) o.face([u, v, w]);
  o.use(0xa8605a, KIND.plain);
  o.face([p(0.02, 0, 0), p(-0.02, 0.1, -0.03), p(-0.02, 0.1, 0.03)]);
  o.use(0x4a5a60, KIND.plain);
  const head = p(0.16, 0.33, 0), beak = p(0.25, 0.29, 0), n0 = p(0.1, 0.21, -0.045), n1 = p(0.1, 0.21, 0.045);
  for (const [u, v, w] of [[head, n0, beak], [head, beak, n1], [head, n1, n0], [beak, n0, n1]]) o.face([u, v, w]);
}

function pigeons(o) {
  const rnd = chance(91);
  for (let i = 0; i < 30; i++) {
    const flock = i < 21 ? [-1.5, 7.4, 3.6, 2.2] : [13, 7.5, 5, 2.2];
    pigeon(o, flock[0] + (rnd() - 0.5) * 2 * flock[2], P, flock[1] - 0.8 + (rnd() - 0.5) * 2 * flock[3], rnd() * 7, rnd() < 0.5);
  }
}

// ---------- the gate ----------

const PAINTS = [0x4f7fa6, 0xc9798c, 0x5f9a7e, 0xd0a94a, 0xa8503f, 0x7d67a0];
const CREAM = 0xdcd5c4;

// A guardian standing on a column of the gate.
function guardian(o, a, y, b, n) {
  const skin = n % 2 ? 0xc99a72 : 0x6d8fb0;
  o.use(0xd0a94a, KIND.gold, { night: 0.3 }).box(a - 0.34, a + 0.34, y - 0.12, y + 0.08, b - 0.2, b + 0.2, 'xXzZY');
  for (const s of [-1, 1]) {
    o.use(skin, KIND.paint, { night: 0.28 }).tube([a + s * 0.17, y, b], [a + s * 0.13, y + 0.7, b], 0.08, 0.12, 5, false);
    o.tube([a + s * 0.27, y + 1.28, b], [a + s * 0.45, y + 0.95, b + 0.03], 0.09, 0.07, 4, false);
    o.tube([a + s * 0.45, y + 0.95, b + 0.03], [a + s * (n % 2 ? 0.3 : 0.5), y + 1.25, b + 0.2], 0.07, 0.05, 4, false);
  }
  o.use(PAINTS[n % PAINTS.length], KIND.paint, { night: 0.28 });
  loft(o, [ring(a, y + 0.42, b, 0.3, 0.2, 8), ring(a, y + 0.82, b, 0.2, 0.15, 8)]);
  o.use(skin, KIND.paint, { night: 0.28 });
  loft(o, [ring(a, y + 0.82, b, 0.18, 0.13, 8), ring(a, y + 1.3, b, 0.29, 0.16, 8), ring(a, y + 1.4, b, 0.08, 0.08, 8)]);
  ball(o, [a, y + 1.57, b], 0.15, 0.18, 0.15, 6, 3);
  o.use(0xc9a040, KIND.gold, { night: 0.35 });
  o.tube([a, y + 1.7, b], [a, y + 2.08, b], 0.17, 0.03, 6, false);
  gem(o, [a, y + 1.24, b + 0.2], 0.19, 0.1, 0.06);
}

// A small painted figure in a niche.
function figure(o, a, y, b, h, n) {
  o.use(PAINTS[n % PAINTS.length], KIND.paint, { night: 0.25 });
  loft(o, [ring(a, y, b, h * 0.2, h * 0.15, 5), ring(a, y + h * 0.35, b, h * 0.13, h * 0.1, 5), ring(a, y + h * 0.66, b, h * 0.19, h * 0.11, 5)]);
  o.use(n % 3 ? 0xc99a72 : 0x6d8fb0, KIND.paint, { night: 0.25 });
  gem(o, [a, y + h * 0.77, b], h * 0.13, h * 0.13, h * 0.11);
  o.use(0xc9a040, KIND.gold, { night: 0.3 });
  o.tube([a, y + h * 0.86, b], [a, y + h * 1.04, b], h * 0.09, 0.01, 5, false);
}

function finial(o, a, y, b, h) {
  o.use(0xc9a040, KIND.gold, { night: 0.35 });
  const rows = [[0, 0.16], [0.12, 0.3], [0.32, 0.3], [0.42, 0.1], [0.58, 0.19], [0.72, 0.07], [1, 0.01]];
  loft(o, rows.map(([v, r]) => ring(a, y + v * h, b, r * h * 0.6, r * h * 0.6, 6)));
}

function dome(o, a, y, b, r, hex) {
  const big = r > 0.5;
  o.use(hex, KIND.paint, { night: 0.22 });
  const rows = [[0, 0.82], [0.2, 1.05], [0.55, 0.98], [0.9, 0.55], [1.1, 0.08]];
  loft(o, rows.map(([v, k]) => ring(a, y + v * r, b, r * k, r * k, big ? 14 : 6)));
  if (big) finial(o, a, y + r * 1.08, b, r * 0.9);
  else {
    o.use(0xc9a040, KIND.gold, { night: 0.35 });
    o.tube([a, y + r * 1.05, b], [a, y + r * 2, b], r * 0.18, 0.01, 4, false);
  }
}

// One storey of a temple tower: wall with niches and figures, then a painted ledge.
// plain: the small shrines in the cave, with figures on the front only.
function storey(o, a, b, y, half, deep, h, n, plain = false) {
  o.use(CREAM, KIND.paint, { night: 0.22 }).box(a - half, a + half, y, y + h * 0.74, b - deep, b + deep, 'xXzZ');
  const count = Math.max(2, Math.round(half * 1.25));
  for (const s of plain ? [1] : [-1, 1]) {
    const face = b + s * deep;
    for (let i = 0; i < count; i++) {
      const x = a - half + ((i + 0.5) * half * 2) / count, w = (half / count) * 0.62;
      o.use(PAINTS[(i + n) % PAINTS.length], KIND.paint, { night: 0.2 });
      o.box(x - w, x + w, y + 0.08, y + h * 0.62, face, face + s * 0.06, s > 0 ? 'xXZY' : 'xXzY');
      // behind, only the lowest storey has figures
      if (s > 0 || n === 0) figure(o, x, y + 0.1, face + s * 0.22, h * 0.56, i * 2 + n + (s > 0 ? 0 : 3));
    }
    for (let i = 0; i <= count; i++) {
      const x = a - half + (i * half * 2) / count;
      o.use(0xc7bfae, KIND.paint, { night: 0.22 }).box(x - 0.09, x + 0.09, y, y + h * 0.72, face, face + s * 0.16, s > 0 ? 'xXZ' : 'xXz');
    }
  }
  const ledge = (grow, y0, y1, hex) => {
    o.use(hex, KIND.paint, { night: 0.22 }).box(a - half - grow, a + half + grow, y0, y1, b - deep - grow, b + deep + grow, 'xXzZyY');
  };
  ledge(0.22, y + h * 0.72, y + h * 0.8, PAINTS[(n + 4) % PAINTS.length]);
  ledge(0.38, y + h * 0.8, y + h * 0.92, CREAM);
  ledge(0.2, y + h * 0.92, y + h, PAINTS[(n + 2) % PAINTS.length]);
  for (let i = 0; i <= count; i++) {
    const x = a - half + (i * half * 2) / count;
    o.use(i % 2 ? 0xd0a94a : CREAM, KIND.paint, { night: 0.22 });
    for (const s of plain ? [1] : [-1, 1]) gem(o, [x, y + h * 0.9, b + s * (deep + 0.38)], 0.15, 0.22, 0.12);
  }
  for (const s of n > 2 && !plain ? [] : [-1, 1]) for (const t of plain || n > 0 ? [1] : [-1, 1]) dome(o, a + s * (half - 0.05), y + h, b + t * (deep - 0.1), 0.34, PAINTS[(n + 1) % PAINTS.length]);
}

// Long barrel roof on top of a tower.
function barrel(o, a, b, y, half, r, hex) {
  const n = 10;
  const rings = [];
  for (let i = 0; i <= n; i++) {
    const q = (i / n) * Math.PI;
    rings.push([Math.cos(q) * r, y + Math.pow(Math.sin(q), 0.8) * r * 1.2]);
  }
  o.use(hex, KIND.ribs, { night: 0.22 });
  for (let i = 1; i <= n; i++) {
    const [z0, y0] = rings[i - 1], [z1, y1] = rings[i];
    o.face([[a - half, y0, b + z0], [a + half, y0, b + z0], [a + half, y1, b + z1], [a - half, y1, b + z1]]);
  }
  for (const s of [-1, 1]) {
    const end = rings.map(([z, h]) => [a + s * half, h, b + z]);
    o.use(CREAM, KIND.paint, { night: 0.22 });
    o.face(s > 0 ? end : [...end].reverse());
    o.use(0xc9a040, KIND.gold, { night: 0.3 });
    sweep(o, end.map((p) => add(p, [s * 0.04, 0, 0])), 0.13, 5);
  }
  for (let i = 0; i < 5; i++) finial(o, a - half * 0.82 + i * half * 0.41, y + r * 1.15, b, 1.0);
}

function peacock(o, a, y, b, turn) {
  const s = turn;
  const at = (x, h, z) => [a + x * s, y + h, b + z];
  // Tail spread out behind, painted on both sides.
  const spot = (q, r, z = -0.3) => at(Math.cos(q) * r * 1.05, 0.85 + Math.sin(q) * r, z);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const q0 = -0.35 + (i / n) * 3.84, q1 = -0.35 + ((i + 1) / n) * 3.84, qm = (q0 + q1) / 2;
    o.use(i % 2 ? 0x2f7a6a : 0x3a8a58, KIND.paint, { night: 0.22 });
    const tip = [spot(0, 0), spot(s > 0 ? q0 : q1, 1.55), spot(qm, 1.72), spot(s > 0 ? q1 : q0, 1.55)];
    o.face(tip);
    o.face(tip.map((p) => [p[0], p[1], p[2] - 0.05]).reverse());
    o.use(0xc9a040, KIND.paint, { night: 0.22 });
    gem(o, spot(qm, 1.32, -0.26), 0.16, 0.2, 0.05);
    o.use(0x274a86, KIND.paint, { night: 0.22 });
    gem(o, spot(qm, 1.32, -0.2), 0.08, 0.1, 0.05);
  }
  o.use(0x25599a, KIND.paint, { night: 0.25 });
  ball(o, at(0, 0.68, 0.1), 0.34, 0.4, 0.55, 8, 4);
  sweep(o, [at(0, 0.82, 0.42), at(0, 1.18, 0.66), at(0, 1.55, 0.62), at(0, 1.78, 0.68)], [0.2, 0.12, 0.09, 0.09], 6);
  ball(o, at(0, 1.82, 0.74), 0.12, 0.12, 0.16, 6, 3);
  o.use(0xd0a94a, KIND.paint);
  o.tube(at(0, 1.8, 0.86), at(0, 1.74, 1.08), 0.06, 0.01, 5, false);
  for (const x of [-0.1, 0, 0.1]) o.tube(at(0, 1.9, 0.72), at(x, 2.17, 0.66), 0.018, 0.05, 4, false);
  for (const x of [-0.14, 0.14]) o.tube(at(x, 0, 0.12), at(x, 0.4, 0.08), 0.05, 0.05, 5, false);
}

// Columns: middle, half width.
const PIERS = [[-7.1, 0.65], [-3.7, 0.45], [3.7, 0.45], [7.1, 0.65]];
const G0 = 1.5, G1 = 4.3; // back and front of the gate
const BEAM = P + 6.2;

function gate(o) {
  for (const [a, w] of PIERS) {
    o.use(CREAM, KIND.paint, { night: 0.28 }).box(a - w, a + w, P, BEAM, G0, G1, 'xXzZ');
    const band = (y0, y1, grow, hex) => o.use(hex, KIND.paint, { night: 0.25 }).box(a - w - grow, a + w + grow, y0, y1, G0 - grow, G1 + grow, 'xXzZyY');
    band(P, P + 0.8, 0.16, 0x8d857a);
    band(P + 0.8, P + 1.05, 0.22, 0xa8503f);
    band(P + 3.7, P + 3.9, 0.12, 0x4f7fa6);
    band(P + 4.1, P + 4.45, 0.2, 0xd0a94a);
    for (const s of [-1, 1]) {
      // half round columns and a painted panel on both faces
      const z = s > 0 ? G1 : G0;
      for (const x of [a - w + 0.14, a + w - 0.14]) {
        o.use(0xc9798c, KIND.paint, { night: 0.28 }).tube([x, P + 1.05, z + s * 0.1], [x, P + 3.7, z + s * 0.1], 0.13, 0.11, 10, false);
      }
      o.use(0x5f9a7e, KIND.paint, { night: 0.25 }).box(a - w * 0.45, a + w * 0.45, P + 1.4, P + 3.3, z, z + s * 0.05, s > 0 ? 'xXZY' : 'xXzY');
      guardian(o, a, P + 1.42, z + s * 0.26, Math.round(a + 9));
    }
  }
  // Arches with scalloped edges over the three ways through.
  for (const [x0, x1, low, high] of [[-6.45, -4.15, 3.7, 5.2], [-3.25, 3.25, 4.2, 5.95], [4.15, 6.45, 3.7, 5.2]]) {
    const n = 10, mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1;
      pts.push([mid + u * half, P + low + (high - low) * Math.sqrt(Math.max(0, 1 - u * u)) - (i % 2) * 0.12]);
    }
    for (let i = 1; i <= n; i++) {
      const [a0, y0] = pts[i - 1], [a1, y1] = pts[i];
      o.use(i % 2 ? CREAM : 0xd9cfae, KIND.paint, { night: 0.3 });
      o.face([[a0, y0, G1], [a1, y1, G1], [a1, BEAM, G1], [a0, BEAM, G1]]);
      o.face([[a1, y1, G0], [a0, y0, G0], [a0, BEAM, G0], [a1, BEAM, G0]]);
      o.use(0x4f7fa6, KIND.paint, { night: 0.35 });
      o.face([[a0, y0, G0], [a1, y1, G0], [a1, y1, G1], [a0, y0, G1]]);
    }
    o.use(0xa8503f, KIND.paint, { night: 0.3 });
    sweep(o, pts.map(([a, y]) => [a, y + 0.14, G1 + 0.06]), 0.11, 4);
  }
  // The beam over the columns.
  const slab = (half, y0, y1, grow, hex) => o.use(hex, KIND.paint, { night: 0.26 }).box(-half, half, y0, y1, G0 - grow, G1 + grow, 'xXzZyY');
  slab(7.95, BEAM, BEAM + 0.3, 0.1, 0x4f7fa6);
  slab(7.85, BEAM + 0.3, BEAM + 1.05, 0.02, CREAM);
  slab(8.1, BEAM + 1.05, BEAM + 1.25, 0.25, 0xa8503f);
  slab(8.35, BEAM + 1.25, BEAM + 1.55, 0.45, CREAM);
  for (let i = 0; i < 19; i++) {
    const a = -7.5 + i * 0.833;
    o.use(PAINTS[i % PAINTS.length], KIND.paint, { night: 0.28 });
    for (const z of [G1 + 0.04, G0 - 0.04]) gem(o, [a, BEAM + 0.67, z], 0.2, 0.3, 0.12);
  }
  // The tower.
  const mid = (G0 + G1) / 2;
  let y = BEAM + 1.55;
  [[4.7, 1.3, 2.25], [3.8, 1.1, 2.0], [2.95, 0.9, 1.75]].forEach(([half, deep, h], i) => {
    storey(o, 0, mid, y, half, deep, h, i);
    y += h;
  });
  o.use(CREAM, KIND.paint, { night: 0.22 }).box(-2.35, 2.35, y, y + 0.5, mid - 0.75, mid + 0.75, 'xXzZ');
  barrel(o, 0, mid, y + 0.5, 2.6, 1.05, 0xa8503f);
  for (const s of [-1, 1]) {
    storey(o, s * 5.75, mid, BEAM + 1.55, 0.9, 0.85, 1.6, s + 4);
    dome(o, s * 5.75, BEAM + 3.15, mid, 0.85, 0x5f9a7e);
    peacock(o, s * 7.55, BEAM + 1.55, G1 - 0.35, s);
    // lamps on the columns
    o.use(0xffd9a0, SURF.lamp);
    gem(o, [s * 3.7, P + 5.15, G1 + 0.45], 0.2, 0.28, 0.2);
    gem(o, [s * 7.1, P + 5.15, G1 + 0.45], 0.2, 0.28, 0.2);
  }
}

function squareFar(o, land) {
  const list = frontSteps(land);
  const [, , end, low] = list.length ? list[list.length - 1] : [0, 0, FRONT_EDGE, P];
  o.use(0xaaa598, KIND.concrete, { night: 0.4 });
  o.face([[LEFT_EDGE, P, FRONT_EDGE], [RIGHT_EDGE, P, FRONT_EDGE], [RIGHT_EDGE, P, 0], [LEFT_EDGE, P, 0]]);
  o.face([[LEFT_EDGE, low + 0.2, end], [RIGHT_EDGE, low + 0.2, end], [RIGHT_EDGE, P, FRONT_EDGE], [LEFT_EDGE, P, FRONT_EDGE]]);
  o.use(0xc6bfae, KIND.stone, { night: 0.2 });
  for (const s of [LEFT_EDGE, RIGHT_EDGE]) {
    const pts = [[s, P - 2, FRONT_EDGE], [s, Math.min(low, land(s, end)) - 2, end], [s, low + 0.2, end], [s, P, FRONT_EDGE]];
    o.face(s < 0 ? pts : [...pts].reverse());
  }
}

function gateFar(o) {
  for (const [a, w] of PIERS) o.use(CREAM, KIND.paint, { night: 0.28 }).box(a - w, a + w, P - 2, BEAM, G0, G1, 'xXzZ');
  o.use(0xcfc3ac, KIND.paint, { night: 0.26 }).box(-8.2, 8.2, BEAM - 0.4, BEAM + 1.55, G0, G1);
  o.use(0x4f7fa6, KIND.paint, { night: 0.26 }).box(-8.3, 8.3, BEAM, BEAM + 0.3, G1, G1 + 0.2, 'Z');
  o.use(0xa8503f, KIND.paint, { night: 0.26 }).box(-8.4, 8.4, BEAM + 1.05, BEAM + 1.3, G1, G1 + 0.3, 'xXZY');
  let y = BEAM + 1.55;
  for (const [half, deep, h, hex] of [[4.8, 1.6, 2.25, 0xc4b4a0], [3.9, 1.4, 2.0, 0xb9a0a0], [3.0, 1.2, 1.75, 0xa8b0a8], [2.5, 1.0, 1.6, 0xa8503f]]) {
    o.use(hex, KIND.paint, { night: 0.24 }).box(-half, half, y, y + h, 2.9 - deep, 2.9 + deep, 'xXzZY');
    y += h;
  }
}

// ---------- the cliff ----------

// How far back the rock face stands, and how high it reaches, left to right.
const FACE = [[-90, 110], [-72, 72], [-58, 60], [-46, 68], [-34, 62], [-24, 76], [-14, 83], [14, 83], [24, 74], [33, 63], [44, 70], [56, 61], [72, 80], [90, 112]];
const CREST = [[-90, 70], [-70, 88], [-55, 108], [-40, 103], [-26, 112], [-12, 100], [2, 104], [15, 97], [27, 103], [38, 90], [52, 95], [68, 80], [90, 62]];
const mouthX = (n) => Array.from({ length: n + 1 }, (_, k) => -MW * Math.cos((Math.PI * k) / n));
const OUTER = [15, 17.5, 20, 22.8, 25.6, 28.5, 31.5, 35, 38.5, 42, 46, 50, 54, 59, 64.5, 70, 76, 83, 90];

const NEAR_ROCK = { cols: [...[...OUTER].reverse().map((a) => -a), ...mouthX(20), ...OUTER], lower: 12, mid: 5, upper: 24, back: [0, 1, 2, 3, 4, 5, 6, 7] };
const FAR_SIDE = [15, 22.8, 28.5, 35, 42, 50, 56, 64.5, 76, 90];
const FAR_ROCK = { cols: [...[...FAR_SIDE].reverse().map((a) => -a), ...mouthX(6), ...FAR_SIDE], lower: 3, mid: 2, upper: 6, back: [1, 3, 5, 7] };

// The arch of the cave mouth.
const arch = (a) => TOP + MH * Math.pow(Math.max(0, 1 - (a / MW) ** 2), 0.35);

// One upright line of points over the rock, from its foot to where it sinks into the hill behind.
function rockColumn(a, land, size) {
  const side = Math.abs(a), tf = along(FACE, a)[0];
  const rough = smooth((side - 12.5) / 9); // the rock is calm around the mouth
  const free = smooth((side - 9) / 14); // 0 = under the stairs, 1 = bare cliff
  // where the rock dives into the hill at both ends, unevenly
  const fadeAt = (y) => smooth((side - 56 + (noise(y * 0.07, a * 0.05 + 4) - 0.5) * 24 * (1 - smooth((side - 70) / 13))) / 30);
  const flute = (y) => rough * ((noise(a * 0.13, y * 0.014) - 0.5) * 13 + (noise(a * 0.36 + 7, y * 0.045) - 0.5) * 5);
  const ledge = (y) => (noise(a * 0.05 + 3, y * 0.17) - 0.5) * 5 * rough;
  const sink = (y, t, k) => lerp(y, Math.min(y, land(a, -t) - 4), k);
  const pts = [];
  const hump = smooth((side - 46) / 14);
  const put = (t, y, part, k = fadeAt(y) ** 2) => {
    const lump = part === 'low' ? 0 : hump * ((noise(a * 0.085, t * 0.075 + y * 0.03) - 0.5) * 15 + (noise(a * 0.21 + 9, y * 0.12) - 0.5) * 6);
    pts.push({ a: a + Math.sign(a) * lump * 0.75 * smooth((90 - side) / 8), y: sink(y + lump * 0.5, t, k), t: t - lump * 0.4, part });
  };
  const footY = land(a, -(tf - 17)) - 4;
  for (let j = 0; j <= size.lower; j++) {
    const v = j / size.lower;
    let ts = lerp(9, END, Math.min(1, v / 0.85)), ys = stairY(ts) - 2.1;
    if (v > 0.85) { const s = (v - 0.85) / 0.15; ts = lerp(END, tf, s); ys = lerp(TOP - 2.1, TOP - 0.1, s); }
    const yc = lerp(footY, TOP, v ** 0.9);
    const tc = tf - 17 * (1 - v) ** 1.5 - (j < size.lower ? flute(yc) * 0.8 + ledge(yc) * 0.6 : flute(TOP));
    put(lerp(ts, tc, free), lerp(ys, yc, free), 'low');
  }
  const ya = side <= MW + 0.01 ? arch(a) : TOP + 13 + noise(a * 0.2, 5) * 8;
  for (let j = 1; j <= size.mid; j++) {
    const y = lerp(TOP, ya, j / size.mid);
    put(tf - flute(y), y, 'mid');
  }
  const bumps = (noise(a * 0.11, 3.3) - 0.5) * 12 + (noise(a * 0.31, 9) - 0.5) * 6;
  const crest = lerp(along(CREST, a)[0] + bumps, land(a, -tf) + 8, fadeAt(80));
  for (let j = 1; j <= size.upper; j++) {
    const v = j / size.upper, y = lerp(ya, crest, v);
    const brow = side < 17 ? 3.2 * Math.sin(Math.PI * Math.min(1, v / 0.22)) : 0;
    put(tf + 8 * v * v - flute(y) - ledge(y) * Math.min(1, v * 5) - brow, y, 'up');
  }
  const last = pts[pts.length - 1];
  const back = [[last.t + 5, crest + 2.4], [Math.max(last.t + 11, tf + 18), crest + 2], [Math.max(last.t + 17, tf + 32), crest], [tf + 48, crest - 4], [tf + 62, crest - 9], [Math.max(158, tf + 74), crest - 16], [Math.max(176, tf + 86), crest - 26], [200, land(a, -200) - 8]];
  back.forEach(([t, y], i) => {
    if (!size.back.includes(i)) return;
    const k = i < back.length - 1 ? 1 : 0;
    // no lower than the roof of the cave over the hall
    const yy = y + k * (noise(a * 0.12 + 5, i * 2.3) - 0.5) * (i > 3 ? 16 : 9);
    put(t + k * (noise(a * 0.09, i * 3.1) - 0.5) * 11, yy, 'cap', fadeAt(y));
  });
  return pts;
}

// The whole rock as a grid of points (local), with a hole for the mouth.
function rockGrid(size, land, fine) {
  const grid = size.cols.map((a) => rockColumn(a, land, size));
  const mouthRow = size.lower + size.mid;
  return grid.map((col, c) => col.map((p, r) => {
    const edge = Math.abs(p.a) <= MW + 0.01 && r >= size.lower && r <= mouthRow;
    const k = edge || !fine ? 0 : 1;
    const da = k * (hash2(c, r) - 0.5) * (Math.abs(p.a) > 14 ? 1.5 : 0);
    const dt = k * (hash2(r + 50, c) - 0.5) * (Math.abs(p.a) > 10 && r !== size.lower ? 2.4 : 0);
    const dy = k * (hash2(c + 90, r + 17) - 0.5) * (Math.abs(p.a) > 14 ? 1.1 : 0);
    return [p.a + da, p.y + dy, -(p.t + dt)];
  }));
}

const ROCK = [rgb(0xbdb9ae), rgb(0x8f8b82), rgb(0xae9c7e), rgb(0x55673a), rgb(0x34442a)];

function rockColour(p, n, wild) {
  let c = blend(ROCK[0], ROCK[1], smooth((noise(p[0] * 0.09, p[1] * 0.05) - 0.35) * 2.4));
  c = blend(c, ROCK[2], smooth((noise(p[0] * 0.045 + 9, p[1] * 0.07 + p[2] * 0.02) - 0.62) * 4));
  // plants grow where the rock is flat enough to hold earth
  const flat = smooth((n[1] - 0.34 + (noise(p[0] * 0.13, p[2] * 0.13 + p[1] * 0.1) - 0.5) * 0.35) * 3.6);
  const green = blend(ROCK[3], ROCK[4], noise(p[0] * 0.21, p[2] * 0.21));
  const patch = smooth((noise(p[0] * 0.07 + 31, p[1] * 0.11) - 0.66) * 5) * 0.85;
  // the sides and the back of the hill are forest with a little bare rock
  const forest = wild * (0.2 + 0.8 * smooth((noise(p[0] * 0.08 + 3, p[2] * 0.06 + p[1] * 0.09) - 0.34) * 3.2));
  return blend(c, green, Math.max(flat, patch, forest));
}

// How strongly the lamps at the foot light a point of the rock (0 to 255). Only used at night.
function floodLight(p) {
  const near = Math.exp(-((p[0] / 34) ** 2)), low = smooth((TOP + 52 - p[1]) / 60);
  return 255 * (0.1 + 0.8 * near * low + 0.15 * low);
}

// Returns the grid and the smooth direction at every point, for planting.
function rock(o, size, land, fine) {
  const grid = rockGrid(size, land, fine);
  const rows = grid[0].length, cols = grid.length;
  const hole = (c, r) => r >= size.lower && r < size.lower + size.mid && Math.abs(size.cols[c]) <= MW + 0.01 && Math.abs(size.cols[c + 1]) <= MW + 0.01;
  const normals = grid.map((col) => col.map(() => [0, 0, 0]));
  const quads = [];
  for (let c = 0; c < cols - 1; c++) {
    for (let r = 0; r < rows - 1; r++) {
      if (hole(c, r)) continue;
      const ids = [[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]];
      const pts = ids.map(([i, j]) => grid[i][j]);
      const n = cross(sub(pts[2], pts[0]), sub(pts[3], pts[1]));
      if (Math.hypot(...n) < 0.01) continue;
      const u = unit(n);
      for (const [i, j] of ids) normals[i][j] = add(normals[i][j], n);
      quads.push({ ids, pts, n: u, c, r });
    }
  }
  const capFrom = size.lower + size.mid + size.upper;
  // The surface is unrolled sideways along one row, so the streaks run straight down.
  const mid = size.lower + size.mid + Math.floor(size.upper / 2);
  const run = [0];
  for (let c = 1; c < cols; c++) run.push(run[c - 1] + Math.hypot(grid[c][mid][0] - grid[c - 1][mid][0], grid[c][mid][2] - grid[c - 1][mid][2]));
  for (const q of quads) {
    const ns = q.ids.map(([i, j]) => unit(add(mul(unit(normals[i][j]), 0.4), mul(q.n, 0.6))));
    const cap = q.r >= capFrom;
    const side = !cap && q.pts.every((p) => Math.abs(p[0]) > 56);
    const lay = Math.abs(q.n[1]) > 0.55 ? (p) => [p[0], p[2]] : Math.abs(q.n[0]) > Math.abs(q.n[2]) ? (p) => [p[2], p[1]] : (p) => [p[0], p[1]];
    const uv = q.pts.map((p, k) => (cap || side ? lay(p) : [run[q.ids[k][0]], p[1]]));
    o.use(0xffffff, SURF.rock);
    o.face(q.pts, ns.map(turned), uv);
    tintLast(o, q.pts.map((p, i) => [...rockColour(p, unit(normals[q.ids[i][0]][q.ids[i][1]]), cap ? 1 : smooth((Math.abs(p[0]) - 56) / 16)), floodLight(p)]));
  }
  return { grid, normals: normals.map((col) => col.map(unit)) };
}

// ---------- plants ----------

const ICO = (() => {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  return { v, f };
})();
const LEAVES = [0x4a5e2e, 0x5b7038, 0x3a4c27, 0x52672f, 0x66763c];

// A ragged clump of leaves: points pushed far out and pulled far in, darker underneath.
function bush(o, c, r, tall, rnd) {
  const q = rnd() * 6.3, p = rnd() * 6.3;
  const spun = ICO.v.map(([x, y, z]) => {
    const y1 = y * Math.cos(p) - z * Math.sin(p), z1 = y * Math.sin(p) + z * Math.cos(p);
    return [x * Math.cos(q) + z1 * Math.sin(q), y1, z1 * Math.cos(q) - x * Math.sin(q)];
  });
  const pts = spun.map((d) => {
    const k = rnd() < 0.5 ? 0.62 + rnd() * 0.25 : 1.05 + rnd() * 0.4;
    return [c[0] + d[0] * r * k, c[1] + d[1] * r * tall * k, c[2] + d[2] * r * k];
  });
  const leaf = rgb(LEAVES[Math.floor(rnd() * LEAVES.length)]);
  o.use(0xffffff, SURF.leaf, { night: 0.04 });
  for (const f of ICO.f) {
    o.face(f.map((i) => pts[i]), f.map((i) => turned(unit(add(spun[i], [0, 0.45, 0])))));
    tintLast(o, f.map((i) => [...mul(leaf, 0.72 + 0.4 * clamp(spun[i][1] + 0.5)), 0]));
  }
}

function tree(o, p, h, rnd) {
  o.use(0x5c4c3a, KIND.plain).tube([p[0], p[1] - 1.5, p[2]], [p[0], p[1] + h * 0.6, p[2]], 0.35, 0.2, 5, false);
  bush(o, [p[0], p[1] + h * 0.78, p[2]], h * 0.32, 0.85, rnd);
  bush(o, [p[0] + h * 0.22, p[1] + h * 0.62, p[2] + 0.4], h * 0.22, 0.8, rnd);
  bush(o, [p[0] - h * 0.2, p[1] + h * 0.68, p[2] - 0.3], h * 0.24, 0.8, rnd);
}

// Where the plants may not stand: in front of the cave mouth and over the stairs.
const blocked = (p) => (Math.abs(p[0]) < 14 && p[1] < TOP + 24) || (Math.abs(p[0]) < 10.5 && -p[2] < END + 4);

function plants(o, size, { grid, normals }, land) {
  const rnd = chance(5);
  const crestRow = size.lower + size.mid + size.upper;
  for (let c = 1; c < grid.length - 1; c++) {
    for (let r = 1; r < grid[c].length - 2; r++) {
      const p = grid[c][r], n = normals[c][r];
      if (blocked(p) || p[1] < land(p[0], p[2]) + 0.5) continue;
      const crest = r === crestRow || (r === crestRow + 2 && c % 6 === 0);
      const onLedge = n[1] > 0.3;
      const spot = noise(p[0] * 0.07 + 31, p[1] * 0.11) > 0.68;
      if (crest) {
        bush(o, add(p, [(rnd() - 0.5) * 3, 0.4, (rnd() - 0.5) * 2]), 1.7 + rnd() * 1.9, 0.8, rnd);
      } else if ((onLedge && rnd() < 0.09) || (spot && rnd() < 0.1) || (r < size.lower * 0.6 && rnd() < 0.08)) {
        bush(o, add(p, mul(n, 0.5)), 0.8 + rnd() * 1.5, 0.75, rnd);
      }
    }
  }
  // Trees along the top and down the sides.
  for (let c = 3; c < grid.length - 2; c += 5) {
    const p = grid[c][crestRow + 1 + (c % 3)];
    if (p[1] > land(p[0], p[2]) + 2) tree(o, p, 4 + rnd() * 4.5, rnd);
  }
  // Big crowns of jungle on the sides of the hill.
  for (const [c, r] of [[3, 14], [5, 27], [7, 20], [9, 33], [2, 36], [6, 41], [4, 22], [10, 45]]) {
    for (const col of [c, grid.length - 1 - c]) {
      const p = grid[col][r];
      if (p[1] > land(p[0], p[2]) + 1) bush(o, add(p, mul(normals[col][r], 1.2)), 2.8 + rnd() * 1.8, 0.8, rnd);
    }
  }
  // Bushes beside the stairs, hiding the edge of the rock.
  for (let t = 10; t < END; t += 3.9) {
    for (const s of [-1, 1]) {
      const a = s * (9 + rnd() * 2.6);
      if (s > 0 && t < 14) continue;
      bush(o, [a, stairY(t) - 1.2 + rnd() * 0.8, -t - rnd()], 0.8 + rnd() * 1.0, 0.8, rnd);
    }
  }
}

// Trees on the open ground between the stairs and the rock: a, metres back.
const GROVE = [[24, 14], [31, 27], [22, 38], [38, 42], [-16, 22], [-24, 34], [-14, 46], [-30, 48], [19, 56]];

function grove(o, land) {
  const rnd = chance(29);
  for (const [a, t] of GROVE) {
    const p = [a, land(a, -t), -t];
    tree(o, p, 6 + rnd() * 4, rnd);
  }
}

// Creepers hanging down from ledges.
function vines(o, size, { grid, normals }) {
  const rnd = chance(17);
  for (let i = 0; i < 34; i++) {
    const c = 1 + Math.floor(rnd() * (grid.length - 2)), r = size.lower + size.mid + 4 + Math.floor(rnd() * (size.upper - 4));
    const p = grid[c][r], n = normals[c][r];
    if (blocked(p) || n[2] < 0.3) continue;
    const top = add(p, mul(n, 0.5)), long = 3 + rnd() * 8, w = 0.25 + rnd() * 0.5;
    o.use(LEAVES[i % LEAVES.length], SURF.leaf);
    let y = top[1], a = top[0];
    for (let k = 0; k < 4; k++) {
      const a1 = a + (rnd() - 0.5) * 0.9, y1 = y - long / 4, w0 = w * (1 - k / 4.5), w1 = w * (1 - (k + 1) / 4.5);
      const z0 = top[2] + k * 0.14, z1 = top[2] + (k + 1) * 0.14;
      o.face([[a1 - w1, y1, z1], [a1 + w1, y1, z1], [a + w0, y, z0], [a - w0, y, z0]]);
      a = a1;
      y = y1;
    }
  }
}

// A hanging or standing point of limestone.
function spike(o, p, r, long, hex, lit = 0) {
  o.use(hex, SURF.cave, { glow: lit });
  o.tube(p, [p[0], p[1] - long * 0.55, p[2]], r, r * 0.45, 6, false);
  o.tube([p[0], p[1] - long * 0.55, p[2]], [p[0], p[1] - long, p[2]], r * 0.45, 0.02, 6, false);
}

// Drips of rock around the mouth and on overhangs.
function drips(o, { grid }, size) {
  const rnd = chance(23);
  const row = size.lower + size.mid;
  for (let c = 0; c < grid.length; c++) {
    const a = grid[c][row][0];
    if (Math.abs(a) > 11.8) continue;
    if (rnd() < 0.6) spike(o, add(grid[c][row], [0, 0.5, 0.2]), 0.35 + rnd() * 0.5, 1.2 + rnd() * 3.2, 0x8a847a);
  }
  for (let i = 0; i < 18; i++) {
    const c = 1 + Math.floor(rnd() * (grid.length - 2)), r = row + 2 + Math.floor(rnd() * (size.upper - 3));
    const p = grid[c][r];
    if (Math.abs(p[0]) > 60) continue;
    spike(o, add(p, [0, 0.4, 0.6]), 0.5 + rnd() * 0.8, 2.5 + rnd() * 5, i % 3 ? 0x9d988d : 0x776f62);
  }
}

// ---------- the Temple Cave ----------

// The hall turns a little to the right of the stairs.
const BEND = 0.41, BC = Math.cos(BEND), BS = Math.sin(BEND);
const hall = (x, y, d) => [x * BC + d * BS, y, -MOUTH + x * BS - d * BC];

// depth, half width, height
const HALL = [[4, 14.5, 22], [9, 18, 28], [15, 21, 34], [21, 22, 38], [27, 22, 40], [33, 21, 40], [39, 20, 39], [45, 18, 36], [50, 16, 33], [55, 13.5, 27], [60, 9.5, 20], [63, 3, 9]];
const HOLE = [7, 8]; // hall pieces with the opening in the roof
const HOLE_K = [8, 12];

const LAMPS = [[-12, 7], [13, 9], [-17, 21], [18, 23], [-16, 35], [15, 38], [-9, 52], [9, 53], [8, 27], [8, 33]];

// Colour and own light of a point on the cave wall, floor or roof.
function caveLight(p, base) {
  let warm = 0;
  for (const [x, d] of LAMPS) {
    const l = hall(x, TOP + 4, d);
    warm += 1 / (1 + (Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) / 6) ** 2);
  }
  const shaft = hall(1, 0, 50);
  const day = Math.exp(-((Math.hypot(p[0] - shaft[0], p[2] - shaft[2]) / 9) ** 2)) * (p[1] < TOP + 4 ? 1 : 0.45);
  let c = blend(base, rgb(0xb98452), clamp(warm * 0.5, 0, 0.7));
  c = blend(c, rgb(0xd5d8d2), day * 0.75);
  return [c[0], c[1], c[2], 255 * clamp(warm * 0.09 + day * 0.2, 0, 0.3)];
}

function caveBase(p) {
  let c = blend(rgb(0x3e3b35), rgb(0x77705f), smooth((noise(p[0] * 0.17 + p[2] * 0.13, p[1] * 0.11) - 0.3) * 2.2));
  c = blend(c, rgb(0x54604a), smooth((noise(p[2] * 0.09 + 17, p[1] * 0.08 + p[0] * 0.05) - 0.6) * 4));
  return blend(c, rgb(0x8c6c48), smooth((noise(p[0] * 0.07 + 40, p[2] * 0.09) - 0.66) * 4));
}

function caveFace(o, pts) {
  o.use(0xffffff, SURF.cave, { lit: 0.1 });
  o.face(pts, null, pts.map((p) => [p[2] + p[0] * 0.45, p[1]]));
  tintLast(o, pts.map((p) => caveLight(p, caveBase(p))));
}

// Rings of the hall wall, from the mouth inwards. ring 0 is the edge of the mouth in the cliff.
function hallRings(size, grid) {
  const row = size.lower + size.mid;
  const first = [], n = 20;
  size.cols.forEach((a, c) => { if (Math.abs(a) <= MW + 0.01) first.push(grid[c][row]); });
  const rings = [first];
  HALL.forEach(([d, w, h], i) => {
    rings.push(Array.from({ length: n + 1 }, (_, k) => {
      const q = (Math.PI * k) / n, floor = k === 0 || k === n;
      const bump = noise(k * 0.8 + i * 0.13, i * 0.9) - 0.5, lump = noise(i * 1.7, k * 1.3 + 4) - 0.5;
      const jag = hash2(i * 7 + 3, k * 5) - 0.5;
      const x = -w * Math.cos(q) * (1 + bump * 0.3 + jag * 0.14);
      const y = floor ? TOP : TOP + h * Math.pow(Math.sin(q), 0.7) * (1 + lump * 0.26 + jag * 0.13);
      return hall(x, y, d + (floor ? 0 : lump * 4 + jag * 2.5));
    }));
  });
  return rings;
}

function cave(o, rings) {
  const n = rings[0].length - 1;
  const open = (r, k) => HOLE.includes(r) && k >= HOLE_K[0] && k < HOLE_K[1];
  for (let r = 1; r < rings.length; r++) {
    for (let k = 0; k < n; k++) {
      if (!open(r - 1, k)) caveFace(o, [rings[r - 1][k], rings[r][k], rings[r][k + 1], rings[r - 1][k + 1]]);
    }
    // the floor, cut across so the light can change over it
    const a = rings[r - 1][0], b = rings[r - 1][n], c = rings[r][n], d = rings[r][0];
    for (let i = 0; i < 6; i++) {
      const pts = [blend(a, b, i / 6), blend(a, b, (i + 1) / 6), blend(d, c, (i + 1) / 6), blend(d, c, i / 6)];
      o.use(0xffffff, SURF.ground, { lit: 0.08 });
      o.face(pts);
      tintLast(o, pts.map((p) => caveLight(p, blend(rgb(0x55514a), rgb(0x777064), noise(p[0] * 0.23, p[2] * 0.23)))));
    }
  }
  // the back wall
  const end = rings[rings.length - 1];
  caveFace(o, [end[0], ...end.slice(1).reverse()]);
  shaft(o, rings);
}

// The opening in the roof where daylight falls in.
function shaft(o, rings) {
  const i0 = HOLE[0], i1 = HOLE[HOLE.length - 1] + 1, [k0, k1] = HOLE_K;
  const loop = [];
  for (let k = k0; k <= k1; k++) loop.push(rings[i0][k]);
  for (let i = i0 + 1; i < i1; i++) loop.push(rings[i][k1]);
  for (let k = k1; k >= k0; k--) loop.push(rings[i1][k]);
  for (let i = i1 - 1; i > i0; i--) loop.push(rings[i][k0]);
  const mid = mul(loop.reduce(add, [0, 0, 0]), 1 / loop.length);
  const high = loop.map((p, i) => [lerp(mid[0], p[0], 0.62) + (hash2(i, 3) - 0.5) * 2, TOP + 45, lerp(mid[2], p[2], 0.62) + (hash2(i, 8) - 0.5) * 2]);
  for (let i = 0; i < loop.length; i++) {
    const j = (i + 1) % loop.length;
    const pts = [loop[j], loop[i], high[i], high[j]];
    o.use(0xffffff, SURF.cave, { lit: 0.2 });
    o.face(pts);
    tintLast(o, pts.map((p) => (p[1] > TOP + 42 ? [196, 190, 166, 70] : blend(caveBase(p), [160, 152, 130], 0.3).concat(14))));
  }
  o.use(0xbfd4ee, SURF.sky);
  o.face([...high].reverse());
  // green hanging in from the edge
  const rnd = chance(41);
  for (const p of high) bush(o, blend(p, mid, 0.04), 1.1 + rnd(), 1.4, rnd);
}

function stalactites(o, rings) {
  const rnd = chance(61);
  const n = rings[0].length - 1;
  for (let i = 0; i < 52; i++) {
    const r = 1 + Math.floor(rnd() * (rings.length - 3)), k = 3 + Math.floor(rnd() * (n - 6));
    if ((HOLE.includes(r) || HOLE.includes(r - 1)) && k >= HOLE_K[0] - 1 && k <= HOLE_K[1]) continue;
    const u = rnd(), v = rnd();
    const p = blend(blend(rings[r][k], rings[r][k + 1], u), blend(rings[r + 1][k], rings[r + 1][k + 1], u), v);
    const long = 1.5 + rnd() ** 2 * 7;
    spike(o, add(p, [0, 0.9, 0]), 0.35 + long * 0.14, long + 0.6, i % 4 ? 0x5f584d : 0x8a7a62, 0.03);
  }
  // lumpy columns of stone grown up along the walls
  for (let i = 0; i < 11; i++) {
    const r = 1 + (i % 9), left = i % 2;
    const foot = blend(rings[r][left ? 0 : n], rings[r + 1][left ? 0 : n], rnd());
    const mid = blend(foot, rings[r][n / 2], 0.015 + rnd() * 0.04);
    const tall = 2.5 + rnd() ** 2 * 11, wide = 0.7 + tall * 0.16;
    o.use(i % 3 ? 0x655d50 : 0x85775f, SURF.cave, { glow: 0.05 });
    const rows = [[0, 1.25], [0.25, 0.75], [0.4, 0.85], [0.65, 0.5], [1, 0.12]];
    loft(o, rows.map(([v, k]) => ring(mid[0], TOP - 0.2 + v * tall, mid[2], wide * k, wide * k, 6, (q) => 0.8 + 0.4 * hash2(i, Math.round(q * 3)))));
  }
}

// A small painted shrine: platform, pillars, roof and tower.
function shrine(o, half, deep, tiers) {
  o.use(0xb4ab9a, KIND.stone, { lit: 0.22 }).box(-half - 0.8, half + 0.8, TOP, TOP + 0.55, -deep - 0.8, deep + 0.8, 'xXzZY');
  o.use(0xa8503f, KIND.paint, { lit: 0.22 }).box(-half - 0.85, half + 0.85, TOP + 0.55, TOP + 0.75, -deep - 0.85, deep + 0.85, 'xXzZY');
  const roof = TOP + 4.3;
  for (let i = 0; i <= 3; i++) {
    for (const z of [-deep, deep]) {
      const x = -half + (i * half * 2) / 3;
      o.use(i % 2 ? 0xc9798c : 0x4f7fa6, KIND.paint, { lit: 0.25 }).tube([x, TOP + 0.75, z], [x, roof, z], 0.22, 0.18, 6, false);
      o.use(0xd0a94a, KIND.paint, { lit: 0.25 }).box(x - 0.3, x + 0.3, roof - 0.35, roof, z - 0.3, z + 0.3, 'xXzZy');
    }
  }
  // the inner room with a golden figure
  o.use(0xd8cfbc, KIND.paint, { lit: 0.18 }).box(-half * 0.55, half * 0.55, TOP + 0.75, roof, -deep * 0.9, -deep * 0.3, 'xXzZ');
  o.use(0x3a2a22, KIND.paint, { lit: 0.2 }).box(-0.8, 0.8, TOP + 0.75, TOP + 3.3, -deep * 0.3, -deep * 0.3 + 0.05, 'Z');
  o.use(0xe0b84e, KIND.gold, { lit: 0.5 });
  loft(o, [[0.8, 0.45], [1.4, 0.28], [2.0, 0.36], [2.25, 0.14], [2.45, 0.2], [2.95, 0.02]].map(([h, r]) => ring(0, TOP + h, -deep * 0.2, r, r * 0.6, 10)));
  o.use(0xffb95c, SURF.lamp);
  for (const x of [-half * 0.75, -1.3, 1.3, half * 0.75]) ball(o, [x, TOP + 3.3, deep - 0.3], 0.16, 0.2, 0.16, 8, 4);
  for (const [grow, y0, y1, hex] of [[0.3, 0, 0.35, 0xd0a94a], [0.55, 0.35, 0.65, CREAM], [0.3, 0.65, 0.95, 0x5f9a7e]]) {
    o.use(hex, KIND.paint, { lit: 0.24 }).box(-half - grow, half + grow, roof + y0, roof + y1, -deep - grow, deep + grow, 'xXzZyY');
  }
  let y = roof + 0.95, w = half * 0.8, d = deep * 0.75;
  for (let t = 0; t < tiers; t++) {
    storey(o, 0, 0, y, w, d, 1.7, t + 2, true);
    y += 1.7;
    w *= 0.76;
    d *= 0.76;
  }
  dome(o, 0, y, 0, w * 0.75, 0xa8503f);
}

// Draws with its own frame: x right, z towards the cave mouth.
function inHall(o, x, d, turn, draw) {
  const before = o.move, c = Math.cos(turn), s = Math.sin(turn);
  o.move = (px, py, pz) => before(...hall(x + px * c + pz * s, py, d + px * s - pz * c));
  draw();
  o.move = before;
}

function caveTemple(o) {
  // smooth shapes need the frame's own directions, so these keep flat facets
  inHall(o, 8, 30, 0, () => shrine(o, 4.2, 2.6, 2));
  inHall(o, -11, 44, 0, () => shrine(o, 2.4, 1.6, 1));
}

// Inner steps up to the open rear cave.
const REAR = { x: 1, d0: 51, d1: 57.5, rise: 2.4, half: 4.5 };

function rearSteps(o) {
  const { x, d0, d1, rise, half } = REAR;
  const count = Math.round(rise / RISE), run = (d1 - d0) / count;
  inHall(o, x, 0, 0, () => {
    for (let i = 0; i < count; i++) {
      const y = TOP + i * (rise / count), z = -(d0 + i * run);
      o.use(i % 3 === 0 ? 0xa8503f : 0x8d877b, KIND.concrete, { lit: 0.16 });
      o.face([[-half, y, z], [half, y, z], [half, y + rise / count, z], [-half, y + rise / count, z]]);
      o.use(0x9d988d, KIND.concrete, { lit: 0.14 });
      o.face([[-half, y + rise / count, z], [half, y + rise / count, z], [half, y + rise / count, z - run], [-half, y + rise / count, z - run]]);
    }
    o.use(0x9d988d, KIND.concrete, { lit: 0.14 }).box(-half, half, TOP, TOP + rise, -d1 - 3, -d1, 'xXY');
    o.use(0xd0a32e, KIND.paint, { lit: 0.2 });
    for (const a of [-half, 0, half]) {
      o.beam([a, TOP + 1.05, -d0], [a, TOP + rise + 1.05, -d1], 0.09);
      for (let i = 0; i <= 3; i++) o.box(a - 0.06, a + 0.06, TOP + (rise * i) / 3, TOP + (rise * i) / 3 + 1.05, -d0 - ((d1 - d0) * i) / 3 - 0.06, -d0 - ((d1 - d0) * i) / 3 + 0.06, 'xXzZ');
    }
  });
}

function caveLamps(o) {
  for (const [x, d] of LAMPS.slice(0, 8)) {
    const [a, , b] = hall(x, 0, d);
    o.use(0x4a453e, KIND.steel, { lit: 0.2 }).box(a - 0.07, a + 0.07, TOP, TOP + 3.3, b - 0.07, b + 0.07, 'xXzZ');
    o.use(0xffc97a, SURF.lamp);
    gem(o, [a, TOP + 3.55, b], 0.38, 0.44, 0.38);
  }
}

// The terrace at the head of the stairs, in front of the mouth.
function terrace(o) {
  o.use(0x9d978a, SURF.paving, { night: 0.2 });
  o.face([[-MW, TOP, -END], [MW, TOP, -END], [MW, TOP, -MOUTH], [-MW, TOP, -MOUTH]]);
  o.use(0xcfc6b2, KIND.concrete, { night: 0.18 });
  for (const s of [-1, 1]) {
    o.box(s * (WIDE + 0.6), s * MW, TOP - 3, TOP, -MOUTH, -END, 'xXZ');
    o.use(0xa4503c, KIND.paint, { night: 0.2 });
    o.beam([s * WIDE, TOP + 1.1, -END], [s * MW, TOP + 1.1, -END], 0.12);
    o.beam([s * MW, TOP + 1.1, -END], [s * MW, TOP + 1.1, -MOUTH], 0.12);
    o.use(0xd9d6cc, KIND.paint, { night: 0.2 });
    for (let i = 0; i <= 4; i++) {
      const a = s * lerp(WIDE + 0.5, MW, i / 4), b = -lerp(END, MOUTH, i / 4);
      o.box(a - 0.07, a + 0.07, TOP, TOP + 1.1, -END - 0.07, -END + 0.07, 'xXzZ');
      o.box(s * MW - 0.07, s * MW + 0.07, TOP, TOP + 1.1, b - 0.07, b + 0.07, 'xXzZ');
    }
    // gold lamps beside the mouth
    o.use(0xc9a040, KIND.gold, { night: 0.3 });
    loft(o, [[0, 0.5], [0.3, 0.2], [1.6, 0.14], [1.9, 0.55], [2.05, 0.5]].map(([h, r]) => ring(s * 11.2, TOP + h, -END - 2.6, r, r, 10)));
    o.use(0xffc56a, SURF.lamp);
    ball(o, [s * 11.2, TOP + 2.35, -END - 2.6], 0.26, 0.4, 0.26, 8, 4);
  }
}

// ---------- far version ----------

function stairsFar(o) {
  for (let f = 0; f < FLIGHTS; f++) {
    const t = f * RUN, y = P + f * PER * RISE, t1 = t + PER * TREAD, y1 = y + PER * RISE;
    o.use(0xffffff, SURF.riser, { night: 0.5 });
    o.face([[-WIDE, y + 0.1, -t], [WIDE, y + 0.1, -t], [WIDE, y1 + 0.1, -t1], [-WIDE, y1 + 0.1, -t1]], null, [[-WIDE, f * PER], [WIDE, f * PER], [WIDE, f * PER + PER], [-WIDE, f * PER + PER]]);
    o.use(0x9d988d, KIND.concrete, { night: 0.12 });
    o.face([[-WIDE, y1 + 0.1, -t1], [WIDE, y1 + 0.1, -t1], [WIDE, y1 + 0.1, -t - RUN], [-WIDE, y1 + 0.1, -t - RUN]]);
  }
  for (const s of [-1, 1]) {
    o.use(0xcfc6b2, KIND.concrete, { night: 0.14 });
    bar(o, s * (WIDE + 0.3), 0, P - 2, END, TOP - 2, 0.6, 3.2);
  }
}

// A dark hole where the cave is.
function mouthFar(o, size, grid) {
  const row = size.lower + size.mid;
  const front = [];
  size.cols.forEach((a, c) => { if (Math.abs(a) <= MW + 0.01) front.push(grid[c][row]); });
  const deep = front.map((p) => [p[0] * 0.7 + 3, lerp(TOP, p[1], 0.75), p[2] - 16]);
  o.use(0x55483a, KIND.plain, { night: 0.35 });
  for (let k = 1; k < front.length; k++) o.face([front[k - 1], deep[k - 1], deep[k], front[k]]);
  o.use(0x342c23, KIND.plain, { night: 0.55 });
  o.face([deep[0], ...deep.slice(1).reverse()]);
  o.use(0x7c756a, KIND.plain, { night: 0.2 });
  o.face([front[0], front[front.length - 1], deep[deep.length - 1], deep[0]]);
}

function plantsFar(o, size, { grid }, land) {
  const rnd = chance(5);
  const crestRow = size.lower + size.mid + size.upper;
  for (let c = 1; c < grid.length - 1; c++) {
    const p = grid[c][crestRow + (c % 2)];
    if (p[1] > land(p[0], p[2]) + 1) bush(o, add(p, [(rnd() - 0.5) * 4, 0.5, (rnd() - 0.5) * 3]), 2.5 + rnd() * 2.5, 0.8, rnd);
  }
  // and a few clumps on the face, where the near one has most of them
  for (let i = 0; i < 18; i++) {
    const c = 1 + Math.floor(rnd() * (grid.length - 2)), r = 1 + Math.floor(rnd() * (crestRow - 1));
    const p = grid[c][r];
    if (!blocked(p) && p[1] > land(p[0], p[2]) + 1) bush(o, add(p, [0, 0, 1]), 1.8 + rnd() * 2, 0.75, rnd);
  }
  for (let t = 18; t < END; t += 15) {
    for (const s of [-1, 1]) bush(o, [s * (11 + rnd() * 3), stairY(t) - 1, -t], 2 + rnd() * 1.5, 0.75, rnd);
  }
}

// ---------- what people bump into and walk on ----------

function stairSolids(wall, floor) {
  const at = (a, t, y) => { const p = world(a, y, -t); return [p[0], y, p[2]]; };
  const flat = (a0, a1, t0, y0, t1, y1) => floor([at(a0, t0, y0), at(a1, t0, y0), at(a1, t1, y1), at(a0, t1, y1)]);
  const line = (a, t0, t1) => [at(a, t0, 0), at(a, t1, 0)].map((p) => [p[0], p[2]]);
  for (let f = 0; f < FLIGHTS; f++) {
    const t = f * RUN, y = P + f * PER * RISE, y1 = y + PER * RISE;
    const t1 = t + PER * TREAD - 0.12;
    flat(-WIDE, WIDE, t - 0.12, y, t1, y1);
    if (f < FLIGHTS - 1) flat(-WIDE, WIDE, t1, y1, t + RUN - 0.12, y1);
    const next = Math.min(END, t + RUN);
    for (const a of [-WIDE - 0.15, WIDE + 0.15]) wall(line(a, t, next), y - 3, y1 + 1.3, false);
    for (const a of [-3.5, 0, 3.5]) wall(line(a, t + (f ? 0 : 0.2), next), y + 0.2, y1 + 1.05, false);
  }
}

function caveSolids(wall, floor, rings) {
  const flatAt = (p) => [world(p[0], TOP, p[2])[0], world(p[0], TOP, p[2])[2]];
  const up = (a, y, b) => { const p = world(a, y, b); return [p[0], y, p[2]]; };
  floor([up(-MW, TOP, -END + 0.12), up(MW, TOP, -END + 0.12), up(MW, TOP, -MOUTH - 0.6), up(-MW, TOP, -MOUTH - 0.6)]);
  for (const s of [-1, 1]) {
    wall([[s * (WIDE + 0.15), -END], [s * MW, -END], [s * MW, -MOUTH]].map(([a, b]) => flatAt([a, 0, b])), TOP - 8, TOP + 1.2, false);
  }
  const n = rings[0].length - 1;
  for (let r = 1; r < rings.length; r++) {
    const q = [rings[r - 1][0], rings[r - 1][n], rings[r][n], rings[r][0]];
    floor(q.map((p) => up(p[0], TOP, p[2])));
    wall([flatAt(q[0]), flatAt(q[3])], TOP - 4, TOP + 12, false);
    wall([flatAt(q[1]), flatAt(q[2])], TOP - 4, TOP + 12, false);
  }
  const end = rings[rings.length - 1];
  wall([flatAt(end[0]), flatAt(end[n])], TOP - 4, TOP + 12, false);
  // rear steps and the ledge behind them
  const { x, d0, d1, rise, half } = REAR;
  const h = (px, y, d) => { const p = hall(px, y, d); return up(p[0], y, p[2]); };
  floor([h(x - half, TOP, d0), h(x + half, TOP, d0), h(x + half, TOP + rise, d1), h(x - half, TOP + rise, d1)]);
  floor([h(x - half, TOP + rise, d1), h(x + half, TOP + rise, d1), h(x + half, TOP + rise, d1 + 3), h(x - half, TOP + rise, d1 + 3)]);
  for (const s of [-half, half]) wall([flatAt(hall(x + s, 0, d0 + 1.5)), flatAt(hall(x + s, 0, d1 + 3))], TOP - 1, TOP + 1.4, false);
  // shrines
  for (const [cx, cd, hx, hd] of [[8, 30, 5, 3.4], [-11, 44, 3.4, 2.6]]) {
    wall([[cx - hx, cd - hd], [cx + hx, cd - hd], [cx + hx, cd + hd], [cx - hx, cd + hd]].map(([px, d]) => flatAt(hall(px, 0, d))), TOP - 1, TOP + 4);
  }
}

// Walls along the foot of the rock, so nobody walks into the hill.
function rockSolids(wall, land) {
  for (const s of [-1, 1]) {
    const line = [[s * (WIDE + 0.6), -19], [s * 14, -22]];
    for (const a of OUTER.filter((v) => v >= 20 && v <= 76)) {
      const col = rockColumn(s * a, land, NEAR_ROCK);
      const p = col.find((q) => q.y > land(s * a, -q.t) + 1.2);
      if (p) line.push([s * a, -p.t]);
    }
    for (let i = 1; i < line.length; i++) {
      const [a0, b0] = line[i - 1], [a1, b1] = line[i];
      const low = Math.min(land(a0, b0), land(a1, b1)), high = Math.max(land(a0, b0), land(a1, b1));
      const q = world(a0, 0, b0), r = world(a1, 0, b1);
      wall([[q[0], q[2]], [r[0], r[2]]], low - 4, Math.min(high + 7, TOP - 2), false);
    }
  }
}

function solids({ wall, floor, ground }) {
  const land = landOf(ground);
  const at = (a, y, b) => { const p = world(a, y, b); return [p[0], y, p[2]]; };
  const xz = (list) => list.map(([a, b]) => { const p = world(a, 0, b); return [p[0], p[2]]; });
  const boxWall = (a0, a1, b0, b1, y0, y1) => wall(xz([[a0, b0], [a1, b0], [a1, b1], [a0, b1]]), y0, y1);
  // the square and the steps down from it
  floor([at(LEFT_EDGE, P, FRONT_EDGE), at(RIGHT_EDGE, P, FRONT_EDGE), at(RIGHT_EDGE, P, 0), at(LEFT_EDGE, P, 0)]);
  const list = frontSteps(land);
  for (const [b0, y0, b1, y1] of list) floor([at(LEFT_EDGE, y0, b0), at(RIGHT_EDGE, y0, b0), at(RIGHT_EDGE, y1, b1), at(LEFT_EDGE, y1, b1)]);
  const last = list[list.length - 1] ?? [FRONT_EDGE, P, FRONT_EDGE, P];
  const edge = [[0, P], [FRONT_EDGE, P], ...list.filter((_, i) => i % 8 === 7).map(([, , b1, y1]) => [b1, y1]), [last[2], last[3]]];
  for (let i = 1; i < edge.length; i++) {
    const [b0] = edge[i - 1], [b1, y1] = edge[i];
    for (const a of [LEFT_EDGE, RIGHT_EDGE]) wall(xz([[a, b0], [a, b1]]), Math.min(land(a, b1), y1) - 3, y1 - 0.1, false);
  }
  boxWall(SA - 5.6, SA + 5.6, SB - 5.6, SB + 5.6, P - 3, 2.6);
  for (const [a, w] of PIERS) boxWall(a - w - 0.15, a + w + 0.15, G0 - 0.15, G1 + 0.15, P - 2, BEAM);
  stairSolids(wall, floor);
  const rock = rockGrid(NEAR_ROCK, land, true);
  caveSolids(wall, floor, hallRings(NEAR_ROCK, rock));
  rockSolids(wall, land);
}

// ---------- the model ----------

const paint = /* glsl */ `
{
  int own = int(vInfo.x + 0.5);
  if (own == 20) {
    // painted step fronts: bands of colour, shifted in the two middle lanes, with simple patterns
    float i = floor(vM.y), up = fract(vM.y);
    float lane = clamp(floor((vM.x + 7.0) / 3.5), 0.0, 3.0);
    float row = i + (lane > 0.5 && lane < 2.5 ? 3.0 : 0.0);
    float k = mod(floor(row / 5.0), 8.0), part = mod(row, 5.0);
    vec3 col = k < 0.5 ? vec3(0.87, 0.70, 0.20) : k < 1.5 ? vec3(0.84, 0.46, 0.18) : k < 2.5 ? vec3(0.79, 0.33, 0.52)
      : k < 3.5 ? vec3(0.68, 0.22, 0.20) : k < 4.5 ? vec3(0.45, 0.29, 0.58) : k < 5.5 ? vec3(0.19, 0.38, 0.66)
      : k < 6.5 ? vec3(0.13, 0.58, 0.60) : vec3(0.31, 0.56, 0.25);
    float x = (vM.x + 7.0) / 0.875, wx = fwidth(x);
    if (part > 1.5 && part < 2.5) col = mix(col, vec3(0.88, 0.85, 0.74), band(x, 0.3, 0.7, wx) * 0.85);
    if (part > 0.5 && part < 1.5 || part > 2.5 && part < 3.5) col = mix(col, col * 0.7, band(x, 0.4, 0.6, wx));
    if (part > 3.5) col = mix(col, vec3(0.90, 0.78, 0.30), 0.35 * band(x * 2.0, 0.0, 0.5, wx * 2.0));
    col = mix(col, vec3(0.80, 0.78, 0.72), once(up, 0.84, 1.2, fwidth(vM.y)) * 0.85);
    float edge = min(min(abs(vM.x + 3.5), abs(vM.x)), abs(vM.x - 3.5));
    col *= 0.8 + 0.2 * smoothstep(0.05, 0.3, edge);
    vec4 dirt = texture2D(uNoise, vec2(vM.x * 0.11, vM.y * 0.023));
    diffuseColor.rgb = lin(col) * (0.8 + 0.4 * dirt.g);
    gloss = 0.05;
  }
  if (own == 21) {
    // limestone: dark water streaks running down, rusty and white patches, bedding
    vec2 p = vM;
    vec4 wide = texture2D(uNoise, p * 0.0071 + 0.13);
    float bend = (texture2D(uNoise, p * 0.023).b - 0.5) * 1.2;
    float s1 = texture2D(uNoise, vec2((p.x + bend) * 0.0131, p.y * 0.0017)).g;
    float s2 = texture2D(uNoise, vec2((p.x + bend) * 0.043 + 0.31, p.y * 0.0034 + 0.2)).g;
    float s3 = texture2D(uNoise, vec2((p.x + bend) * 0.119 + 0.7, p.y * 0.0071)).g;
    float green = smoothstep(0.0, 0.06, vPaint.g - vPaint.r);
    vec3 col = diffuseColor.rgb;
    float top = smoothstep(0.42, 0.62, texture2D(uNoise, p * 0.0113 + 0.4).g);
    float dark = smoothstep(0.50, 0.72, s1 * 0.55 + s2 * 0.3 + s3 * 0.15) * (1.0 - green);
    col = mix(col, lin(vec3(0.21, 0.22, 0.21)), dark * (0.45 + 0.45 * top));
    float white = smoothstep(0.58, 0.76, 1.0 - s2 * 0.5 - s3 * 0.2 - wide.g * 0.3) * (1.0 - green);
    col = mix(col, lin(vec3(0.84, 0.82, 0.77)), white * 0.6);
    float rust = smoothstep(0.60, 0.80, wide.b * 0.65 + s2 * 0.35) * (1.0 - dark) * (1.0 - green);
    col = mix(col, lin(vec3(0.66, 0.50, 0.33)), rust * 0.6);
    float fine = texture2D(uNoise, p * 0.09).r, mid = texture2D(uNoise, p * 0.021).g;
    float pit = smoothstep(0.66, 0.8, texture2D(uNoise, p * vec2(0.075, 0.045)).b);
    float far = smoothstep(0.1, 0.8, max(fwidth(p.x), fwidth(p.y)));
    float close = 1.0 - smoothstep(0.02, 0.2, max(fwidth(p.x), fwidth(p.y)));
    col *= 1.0 + (texture2D(uNoise, p * 0.43).r - 0.5) * 0.5 * close;
    col *= (0.66 + 0.34 * mid + 0.42 * mix(fine, 0.5, far)) * (1.0 - 0.3 * pit * (1.0 - green));
    float crown = texture2D(uNoise, p * 0.0093 + 0.6).g, clump = texture2D(uNoise, p * 0.031 + 0.2).g;
    float leaf = texture2D(uNoise, p * 0.11).r;
    col *= mix(1.0, 0.1 + 0.8 * crown + 0.55 * clump + 0.45 * mix(leaf, 0.5, far), green);
    diffuseColor.rgb = col;
    gloss = 0.02;
    // the point's own light is kept for the night: take away the all day share and add it back after dark
    glow += col * vPaint.a * (vec3(1.0, 0.76, 0.5) * uNight * 0.85 - 2.4);
  }
  if (own == 22) {
    // damp rock inside the cave
    float s = texture2D(uNoise, vec2(vM.x * 0.055, vM.y * 0.0045)).g;
    float m = texture2D(uNoise, vM * 0.019).b, f = texture2D(uNoise, vM * 0.11).r;
    float g = texture2D(uNoise, vM * 0.041 + 0.5).g;
    diffuseColor.rgb *= (0.35 + 0.45 * m + 0.45 * f + 0.35 * g) * mix(1.0, 0.72, smoothstep(0.45, 0.75, s));
    gloss = 0.03;
  }
  if (own == 23) glow += diffuseColor.rgb * (0.35 + uNight * 2.6);
  if (own == 24) {
    float cloud = texture2D(uNoise, vM * 0.05).b;
    glow += mix(mix(vec3(0.55, 0.72, 1.0), vec3(1.1), cloud) * 1.2, vec3(0.012, 0.018, 0.04), uNight);
    diffuseColor.rgb = vec3(0.0);
    gloss = 0.0;
  }
  if (own == 25) {
    // square stone paving
    vec2 g = vM / 0.75, gw = fwidth(g);
    float far = smoothstep(0.3, 1.0, max(gw.x, gw.y));
    float tone = mix(hash(vec3(floor(g), 4.0)), 0.5, far);
    float joint = 1.0 - band(g.x, 0.025, 1.0, gw.x) * band(g.y, 0.025, 1.0, gw.y);
    vec2 big = vM / 6.0;
    float line = 1.0 - band(big.x, 0.05, 1.0, fwidth(big.x)) * band(big.y, 0.05, 1.0, fwidth(big.y));
    float worn = texture2D(uNoise, vM * 0.027).b;
    diffuseColor.rgb = lin(vPaint.rgb) * (0.82 + 0.2 * tone + 0.24 * (worn - 0.5)) * (1.0 - 0.35 * joint) * (1.0 - 0.28 * line);
    gloss = 0.05;
  }
  if (own == 27) {
    // worn floor of the cave: large uneven slabs, damp patches
    vec2 g = vM / 1.6 + (texture2D(uNoise, vM * 0.02).gb - 0.5) * 1.6, gw = fwidth(vM / 1.6);
    float joint = 1.0 - band(g.x, 0.012, 1.0, gw.x) * band(g.y, 0.012, 1.0, gw.y);
    float damp = smoothstep(0.52, 0.70, texture2D(uNoise, vM * 0.013 + 0.2).g);
    float grain = texture2D(uNoise, vM * 0.09).r, blot = texture2D(uNoise, vM * 0.031).b;
    diffuseColor.rgb *= (0.55 + 0.5 * blot + 0.4 * grain) * (1.0 - 0.25 * joint) * (1.0 - 0.45 * damp);
    gloss = 0.04 + 0.2 * damp;
  }
  if (own == 26) {
    float l = texture2D(uNoise, vM * 0.13).r, m = texture2D(uNoise, vM * 0.041).g;
    diffuseColor.rgb *= 0.35 + 1.0 * l + 0.45 * m;
    gloss = 0.0;
  }
}
`;

export default {
  id: 'batucaves',
  surfaces: ['ribs', 'concrete', 'steel', 'paint', 'stone', 'gold'],
  near(b, { ground }) {
    b.move = world;
    const land = landOf(ground);
    statue(b, ground);
    steps(b);
    sideWalls(b);
    railings(b);
    stairLamps(b);
    square(b, ground);
    pigeons(b);
    gate(b);
    terrace(b);
    const cliff = rock(b, NEAR_ROCK, land, true);
    plants(b, NEAR_ROCK, cliff, land);
    grove(b, land);
    vines(b, NEAR_ROCK, cliff);
    drips(b, cliff, NEAR_ROCK);
    const rings = hallRings(NEAR_ROCK, cliff.grid);
    cave(b, rings);
    stalactites(b, rings);
    caveTemple(b);
    rearSteps(b);
    caveLamps(b);
    b.move = null;
  },
  far(b, { ground }) {
    b.move = world;
    const land = landOf(ground);
    statueFar(b);
    squareFar(b, land);
    stairsFar(b);
    gateFar(b);
    const cliff = rock(b, FAR_ROCK, land, false);
    mouthFar(b, FAR_ROCK, cliff.grid);
    plantsFar(b, FAR_ROCK, cliff, land);
    b.move = null;
  },
  solids,
  paint,
};
