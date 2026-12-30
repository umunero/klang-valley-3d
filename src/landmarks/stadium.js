// Bukit Jalil National Stadium (1998, renewed 2017). An oval bowl with two tiers of seats
// under a membrane roof that hangs like a spoked wheel: a steel ring on slanting columns outside,
// two cable rings held apart by short masts around the opening. Outside a skin of upright
// aluminium slats with coloured light at night. Plan from OpenStreetMap.

import { KIND, triangles } from '../world/build.js';

// own surfaces, see paint below
const ROOF = 20, SEATS = 21, FIELD = 22, SLATS = 23, LAMP = 24, SCREEN = 25, GLAZE = 26, DECKS = 27;

const WHITE = 0xd9d8d1, ALU = 0xc3c7c8, STEEL = 0xaeb4b8, CONCRETE = 0xaca79b, PALE = 0xbeb9ac;
const DARK = 0x23282b, SHUTTER = 0x4c5356, RAIL = 0x8e9497, NAVY = 0x25385a, MAROON = 0x6e2b2b;

// One row per roof field, clockwise from north: the radial cable's outer and inner end, then
// the middle of the field's scalloped outer and inner edge. All as x, z.
const FIELDS = [
  [-0.6, -143.2, 11, -139.4, -1, -77.1, 3.1, -76.7], [23.7, -140.1, 33.1, -134, 7.2, -75.7, 10.6, -74.4], [44.5, -133, 53.2, -124.5, 13.9, -72.7, 17.2, -70.5],
  [64.2, -119.6, 70, -110, 20.2, -68, 23.7, -64], [79.2, -103.6, 84, -92.4, 26.9, -59.9, 30.4, -54], [92.9, -84.2, 94.7, -73.2, 33.3, -47.8, 35.3, -42.1],
  [100.6, -64.5, 102, -53.3, 36.9, -36.2, 38.5, -30.2], [107.2, -43.4, 107.4, -31.9, 39.5, -24.1, 40.4, -18], [111.3, -21.2, 109.6, -10.3, 41, -11.9, 41.6, -5.9],
  [111.7, 0.4, 109, 10.8, 41.7, 0.1, 41.4, 6], [111.1, 21.7, 106.9, 31.9, 40.9, 11.9, 40.4, 17.8], [107.4, 43.1, 102.3, 52.3, 39.4, 23.6, 38.4, 29.6],
  [102.2, 63.3, 94.7, 72.8, 36.8, 35.5, 35.1, 41.6], [92.2, 84.9, 84.2, 92.1, 32.6, 47.4, 29.8, 53.5], [80.1, 102, 69.6, 109.3, 26.1, 59.1, 23, 63.7],
  [62.4, 119.7, 51.6, 123.7, 19.1, 67.6, 16.2, 70.1], [43.7, 132.2, 31, 134.6, 12.8, 71.9, 9.4, 73.7], [19.8, 141, 8.8, 139.9, 5.6, 74.5, 1.9, 75.3],
  [-2.4, 143, -13.3, 139.1, -1.9, 75.6, -5.7, 75.4], [-25.5, 139.7, -34.7, 133.3, -9.3, 74.5, -12.9, 73.6], [-45.6, 131.3, -53.9, 123, -16.1, 71.7, -19.3, 69.8],
  [-65, 119.1, -71.2, 109.2, -21.9, 67.2, -25.4, 63.3], [-81, 102.9, -85.2, 91.6, -28.2, 58.9, -31.7, 53.3], [-93, 83.3, -95.8, 72.2, -34.2, 47.2, -36.6, 41.4],
  [-102.6, 63.2, -103.6, 52.1, -38.4, 35.3, -40.2, 29.5], [-108.9, 42.7, -109.2, 31.3, -41.4, 23.5, -42.7, 17.6], [-112.4, 20.6, -110.8, 10, -43.6, 11.6, -44.4, 5.7],
  [-113.1, -0.5, -110.4, -11, -44.6, -0.2, -44.5, -6.2], [-112, -21.9, -107.7, -32.1, -44, -12.2, -43.5, -18.3], [-107.4, -43.3, -102.9, -53, -42.5, -24.3, -41.4, -30.5],
  [-102.4, -64.1, -96, -73.6, -39.9, -36.6, -38.4, -42.9], [-92.5, -84.6, -85.7, -92.3, -36, -49, -33.3, -54.4], [-81.9, -102.2, -71.7, -109.3, -30.4, -59.6, -26.8, -64.4],
  [-65.2, -119.9, -53.8, -124.4, -22.7, -68.8, -19.5, -71.2], [-44.9, -132.5, -33.2, -134.6, -16, -73.3, -12.4, -74.9], [-23, -140.6, -11.8, -140.1, -8.6, -76.2, -4.8, -76.9],
];

// The stair blocks around the outside.
const STAIRS = [
  [[-82.6, 140.4], [-75, 128.1], [-71.5, 130.2], [-75.6, 136.8], [-79.1, 142.5]],
  [[-66.2, 136.6], [-56.3, 141.7], [-47.1, 145.6], [-46.7, 144.4], [-44.7, 139.3], [-52.8, 135.4], [-62.3, 130.5], [-64.7, 134.2]],
  [[-13.4, 153.2], [-5.9, 153.2], [3.7, 153.2], [3.7, 152.1], [3.7, 149.2], [-13.4, 149.1], [-13.4, 152]],
  [[35.2, 145.7], [43, 142.7], [53.9, 136], [53.2, 134.6], [51.1, 130.7], [42.1, 136.1], [32.9, 139.7], [34.5, 143.9]],
  [[70.4, 116], [79.6, 105.4], [88, 93.2], [91, 94.9], [93.7, 96.4], [87.7, 106], [80.8, 114.8], [75.1, 120.5], [73.2, 118.8]],
  [[98.8, 73.5], [102.8, 64.3], [105.8, 54.1], [108.3, 54.5], [111, 55.1], [108.3, 65.8], [103.7, 75.7], [101.1, 74.5]],
  [[118.3, 12], [118.4, -2.5], [118.4, -16.9], [115.1, -16.9], [113.4, -16.9], [113.3, 12], [114.9, 12]],
  [[110.7, -59.7], [108.1, -69.2], [104.3, -79.3], [101.7, -78.1], [100.3, -77.4], [103.8, -68.1], [106.6, -58], [108.3, -58.7]],
  [[93.3, -100.6], [74.8, -123.8], [72.7, -122.2], [71, -120.8], [89.5, -97.6], [90.9, -98.7]],
  [[32.8, -143.8], [51.3, -135.4], [52.2, -137.4], [53.5, -140.1], [35, -148.6], [34, -146.3]],
  [[-16.4, -151.4], [-0.2, -151.8], [-0.2, -153.5], [-0.3, -156.4], [-8.4, -156.2], [-16.6, -156], [-16.5, -154.4]],
  [[-65.1, -139.7], [-47.2, -148.9], [-46.4, -147.3], [-43.9, -142.5], [-61.8, -133.3], [-64.6, -138.7]],
  [[-82.9, -145.3], [-82.3, -144.3], [-75.3, -132.7], [-71.8, -134.8], [-72.3, -135.7], [-75.4, -140.8], [-79.4, -147.4]],
];

// The covered footway that bends around the north side.
const WALKWAY = [
  [166.4, 46], [143.5, 26.6], [139.6, 17.6], [141.1, 1.2], [140.9, -13.5], [138.8, -31.2], [134.6, -50.5], [129.2, -68.1], [123, -83.9], [114.4, -102.8], [105.7, -117], [96.4, -128.6], [80.2, -143.5],
  [60, -156.5], [42.2, -164.4], [25.4, -170], [9.3, -172.5], [-8.4, -172.9], [-28.7, -170.4], [-38.5, -169.3], [-54.1, -171.7], [-63, -177.7], [-70.7, -189.5], [-73, -196.1], [-72.6, -202.1], [-92.5, -171],
  [-100.3, -157.5], [-109.9, -138.9], [-122.6, -114.6], [-132.8, -93], [-142, -68.9], [-148.6, -48.5], [-151.5, -39.4], [-159.2, -41.9], [-151.4, -67.3], [-139.7, -96], [-130.4, -117.6], [-118.3, -142.4],
  [-108.8, -158.6], [-95.1, -182], [-82.7, -200.8], [-72.9, -213.9], [-55.6, -235.4], [-39.8, -253.5], [-22.7, -270.7], [-7.3, -285.4], [10, -300.7], [28.1, -314.9], [42.4, -325.8], [55.4, -333.8],
  [76.3, -347.4], [82.3, -341.1], [61.9, -328.7], [40.6, -313.9], [20.5, -298.6], [2.8, -283.2], [-13.9, -267.9], [-30.8, -251], [-51, -228.2], [-60.8, -215.5], [-64.5, -206.7], [-65.4, -197.3],
  [-62.8, -188.9], [-57.3, -182.6], [-50.3, -178.7], [-41.5, -177.3], [-26.3, -178.5], [-12.3, -180.3], [6.7, -180.4], [27.4, -176.8], [42.3, -172], [54.1, -167.6], [65.6, -162], [77.2, -154.6],
  [104.3, -131.9], [113.8, -119.7], [121, -108.4], [127.9, -100.5], [137, -95], [145.7, -90.3], [159.4, -84.6], [166.8, -73.7], [159.6, -76.3], [145.8, -81.8], [136.2, -86.8], [128.4, -90.4],
  [135, -76.3], [139.3, -63.6], [143.1, -49.1], [146.6, -33.2], [148.3, -19.6], [149.5, -9.5], [149.1, 5.7], [147.5, 16.7], [151.3, 23.4], [167.7, 37.8], [172.6, 43.6],
];

const PITCH = [-1.4, 1.2]; // middle of the pitch and the running track
const N = 72; // pieces round the bowl, two per roof field
const RING_Y = 38.5, INNER_Y = 32.2, MAST_Y = 42.5;
const TUNNELS = [43, 64]; // the pieces with a way in from outside: south-west and north-west
const CUT = 7; // rows of the lower tier left out above a tunnel
const LOWER = { rows: 22, rise: 0.473, u1: 0.4 }, UPPER = { rows: 19, rise: 0.718, u0: 0.48, u1: 0.855 };
const WALL_U = 0.93, BACK_U = 0.885, DECK_U = 1.03;

const lerp = (a, b, t) => a + (b - a) * t;
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Halfway between b and c on a smooth curve through a, b, c, d.
const between = (a, b, c, d) => [0, 1].map((k) => (9 * (b[k] + c[k]) - a[k] - d[k]) / 16);

// The plan: per piece the point on the outer ring, on the front of the seats and at the roof opening.
const BOWL = (() => {
  const outer = [], front = [], inner = [], around = [0];
  const A = FIELDS.map((f) => [f[0], f[1]]);
  for (let k = 0; k < 36; k++) {
    outer.push(A[k], between(A[(k + 35) % 36], A[k], A[(k + 1) % 36], A[(k + 2) % 36]));
    inner.push([FIELDS[k][4], FIELDS[k][5]], [FIELDS[k][6], FIELDS[k][7]]);
  }
  // The front of the seats: a rounded oval that just clears the running track.
  const inside = (p) => Math.abs((p[0] - PITCH[0]) / 51) ** 2.35 + Math.abs((p[1] - PITCH[1]) / 93) ** 2.35 < 1;
  for (let i = 0; i < N; i++) {
    let lo = 0, hi = 1;
    for (let n = 0; n < 24; n++) {
      const t = (lo + hi) / 2;
      if (inside(lerp2(inner[i], outer[i], t))) lo = t;
      else hi = t;
    }
    front.push(lerp2(inner[i], outer[i], lo));
    around.push(around[i] + dist(outer[i], outer[(i + 1) % N]));
  }
  return { outer, front, inner, around };
})();

// A point of the bowl: piece i, u from the front of the seats (0) to the outer ring (1).
function P(i, u, y) {
  const k = ((i % N) + N) % N;
  const f = BOWL.front[k], o = BOWL.outer[k];
  return [f[0] + (o[0] - f[0]) * u, y, f[1] + (o[1] - f[1]) * u];
}

// The heights that follow the lie of the land: the pitch has to be above all the ground inside.
function levels(ground) {
  let top = 0;
  for (let i = 0; i < N; i++) {
    for (const t of [0.25, 0.5, 0.75, 1]) {
      const q = lerp2(PITCH, BOWL.front[i], t);
      top = Math.max(top, ground(q[0], q[1]));
    }
  }
  const p = top + 0.15;
  return { p, H0: p + 1.5, W: p + 11.9, U0: p + 15.3, U1: p + 15.3 + UPPER.rows * UPPER.rise, deck: p + 6.4 };
}

// One face all the way across piece i, from profile point [u, y] to the next. Going up and
// outwards it looks at the pitch or the sky, going down it looks outwards.
function strip(b, i, a, c, uvs = null) {
  b.face([P(i, a[0], a[1]), P(i + 1, a[0], a[1]), P(i + 1, c[0], c[1]), P(i, c[0], c[1])], null, uvs);
}
// Metres round the stadium along and height up, for upright walls.
const wallUv = (i, y0, y1) => [[BOWL.around[i], y0], [BOWL.around[i + 1], y0], [BOWL.around[i + 1], y1], [BOWL.around[i], y1]];
// An upright wall at u that looks outwards.
function outWall(b, i, u, y0, y1) {
  b.face([P(i + 1, u, y0), P(i, u, y0), P(i, u, y1), P(i + 1, u, y1)], null, [[BOWL.around[i + 1], y0], [BOWL.around[i], y0], [BOWL.around[i], y1], [BOWL.around[i + 1], y1]]);
}

// ---------- the bowl ----------

// Seats use uv: how many roof fields round, and the row number (upper tier from 40).
function tier(b, i, u0, u1, y0, rows, rise, first, skip = 0) {
  const f0 = i / 2, f1 = (i + 1) / 2;
  b.use(0xffffff, SEATS, { night: 0.9 });
  for (let r = skip; r < rows; r++) {
    const a = u0 + ((u1 - u0) * r) / rows, c = u0 + ((u1 - u0) * (r + 1)) / rows, y = y0 + rise * r, v = first + r;
    strip(b, i, [a, y], [a, y + rise], [[f0, v], [f1, v], [f1, v + 0.45], [f0, v + 0.45]]);
    strip(b, i, [a, y + rise], [c, y + rise], [[f0, v + 0.45], [f1, v + 0.45], [f1, v + 1], [f0, v + 1]]);
  }
}

// A thin handrail with a glass pane below it, along piece i or only from t0 to t1 of it.
function balustrade(b, glass, i, u, y, t0 = 0, t1 = 1) {
  const p = P(i, u, y), q = P(i + 1, u, y);
  const at = (t, up) => [lerp(p[0], q[0], t), y + up, lerp(p[2], q[2], t)];
  b.use(RAIL, KIND.steel);
  b.beam(at(t0, 1.1), at(t1, 1.1), 0.09);
  glass.use(0x6f8590);
  glass.face([at(t0, 0.1), at(t1, 0.1), at(t1, 1), at(t0, 1)]);
}

// The parts of the deck's edge in piece i that stay railed: bridges and stairs cut gaps in it.
function railed(i, joins) {
  const p = P(i, DECK_U, 0), q = P(i + 1, DECK_U, 0);
  const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz);
  let parts = [[0, 1]];
  for (const h of joins) {
    const t = ((h[0] - p[0]) * dx + (h[1] - p[2]) * dz) / (l * l);
    if (Math.abs((h[0] - p[0]) * dz - (h[1] - p[2]) * dx) / l > 2.5) continue;
    const a = t - 1.9 / l, c = t + 1.9 / l;
    parts = parts.flatMap(([u, v]) => [[u, Math.min(v, a)], [Math.max(u, c), v]]).filter(([u, v]) => v - u > 0.02);
  }
  return parts;
}

function bowl(b, glass, L) {
  for (let i = 0; i < N; i++) {
    const tunnel = TUNNELS.includes(i);
    if (!tunnel) {
      // The wall round the track: advertising boards under a concrete coping.
      b.use([NAVY, MAROON, 0x1f5a4c, NAVY][i % 4], KIND.panel, { night: 0.35 });
      strip(b, i, [0, L.p - 0.05], [0, L.p + 1], wallUv(i, 0, 1.05));
      b.use(PALE, KIND.concrete, { night: 0.3 });
      strip(b, i, [0, L.p + 1], [0, L.H0], wallUv(i, 1, 1.5));
    }
    tier(b, i, 0, LOWER.u1, L.H0, LOWER.rows, LOWER.rise, 0, tunnel ? CUT : 0);
    // The walkway between the tiers, its back wall with dark ways out.
    b.use(CONCRETE, KIND.concrete, { night: 0.35 });
    strip(b, i, [LOWER.u1, L.W], [UPPER.u0, L.W]);
    b.use(PALE, KIND.concrete, { night: 0.3 });
    strip(b, i, [UPPER.u0, L.W], [UPPER.u0, L.U0], wallUv(i, 0, 3.4));
    if (i % 2 === 0) {
      const u = UPPER.u0 - 0.001, at = (t, y) => { const a = P(i, u, y), c = P(i + 1, u, y); return [lerp(a[0], c[0], t), y, lerp(a[2], c[2], t)]; };
      b.use(PALE, KIND.plain);
      b.face([at(0.26, L.W), at(0.74, L.W), at(0.74, L.W + 2.75), at(0.26, L.W + 2.75)]);
      const u2 = u - 0.001, in2 = (t, y) => { const a = P(i, u2, y), c = P(i + 1, u2, y); return [lerp(a[0], c[0], t), y, lerp(a[2], c[2], t)]; };
      b.use(DARK, KIND.plain, { night: 0.12 });
      b.face([in2(0.3, L.W), in2(0.7, L.W), in2(0.7, L.W + 2.45), in2(0.3, L.W + 2.45)]);
    }
    tier(b, i, UPPER.u0, UPPER.u1, L.U0, UPPER.rows, UPPER.rise, 40);
    balustrade(b, glass, i, LOWER.u1 - 0.002, L.W - 0.05);
    balustrade(b, glass, i, UPPER.u0 - 0.003, L.U0);
    // The gallery behind the last row and its back wall.
    b.use(CONCRETE, KIND.concrete, { night: 0.3 });
    strip(b, i, [UPPER.u1, L.U1], [BACK_U, L.U1]);
    b.use(PALE, KIND.concrete, { night: 0.25 });
    strip(b, i, [BACK_U - 0.006, L.U1], [BACK_U - 0.006, L.U1 + 1.2], wallUv(i, 0, 1.2));
    strip(b, i, [BACK_U - 0.006, L.U1 + 1.2], [BACK_U, L.U1 + 1.2]);
    // The back of the upper tier, seen from outside: floors, columns and dark openings.
    b.use(0xb3aea2, DECKS, { night: 0.12 });
    outWall(b, i, BACK_U, L.deck, L.U1 + 1.2);
  }
  // Ends of the rows beside the tunnels, the tunnels themselves.
  for (const i of TUNNELS) tunnelRoom(b, L, i);
}

// Sides and ceiling of a way in: the cut rows on both sides, then walls out to the gate.
function tunnelRoom(b, L, i) {
  const uc = (LOWER.u1 * CUT) / LOWER.rows, yc = L.H0 + LOWER.rise * CUT;
  const side = (a, u0, u1, y0, y1, flip) => {
    const pts = [P(a, u0, y0), P(a, u1, y0), P(a, u1, y1), P(a, u0, y1)];
    const uvs = [[u0 * 55, y0], [u1 * 55, y0], [u1 * 55, y1], [u0 * 55, y1]];
    b.face(flip ? pts.reverse() : pts, null, flip ? uvs.reverse() : uvs);
  };
  b.use(0x8f8a7f, KIND.concrete, { night: 0.45 });
  for (let r = 0; r < CUT; r++) {
    const u0 = (LOWER.u1 * r) / LOWER.rows, u1 = (LOWER.u1 * (r + 1)) / LOWER.rows, top = L.H0 + LOWER.rise * (r + 1);
    side(i, u0, u1, L.p - 0.6, top, false);
    side(i + 1, u0, u1, L.p - 0.6, top, true);
  }
  side(i, uc, WALL_U, L.p - 3.5, yc, false);
  side(i + 1, uc, WALL_U, L.p - 3.5, yc, true);
  b.use(0x8a867d, KIND.concrete, { night: 0.3 });
  b.face([P(i, uc, yc), P(i, WALL_U, yc), P(i + 1, WALL_U, yc), P(i + 1, uc, yc)]);
  // A frame round the mouth on the pitch side.
  b.use(MAROON, KIND.panel, { night: 0.45 });
  for (const a of [i, i + 1]) b.beam(P(a, 0.004, L.p), P(a, 0.004, L.H0 + 0.4), 0.55);
  b.beam(P(i, uc, yc + 0.3), P(i + 1, uc, yc + 0.3), 0.6, 0.6);
  for (const a of [i, i + 1]) {
    for (let r = 0; r < CUT; r++) b.beam(P(a, (LOWER.u1 * r) / LOWER.rows, L.H0 + LOWER.rise * (r + 1)), P(a, (LOWER.u1 * (r + 1)) / LOWER.rows, L.H0 + LOWER.rise * (r + 1)), 0.3);
  }
  // Lamps under the ceiling.
  b.use(0xfff2d0, KIND.plain, { glow: 0.75 });
  for (const u of [0.25, 0.45, 0.65, 0.85]) {
    const a = P(i, u, yc - 0.06), c = P(i + 1, u, yc - 0.06), q = (t) => [lerp(a[0], c[0], t), yc - 0.06, lerp(a[2], c[2], t)];
    b.beam(q(0.4), q(0.6), 0.25, 0.08);
  }
}

// Height of a tunnel floor at u: it climbs from the ground outside to the pitch.
function tunnelFloor(L, ground, i) {
  const a = P(i, DECK_U + 0.02, 0), c = P(i + 1, DECK_U + 0.02, 0);
  const low = ground((a[0] + c[0]) / 2, (a[2] + c[2]) / 2) + 0.06;
  return [[DECK_U + 0.02, low], [0.35, L.p], [0, L.p]];
}

// ---------- the field ----------

function field(b, glass, L) {
  const flat = [...BOWL.front].reverse();
  b.use(0x3f7a35, FIELD, { night: 0.8 });
  b.face(flat.map((f) => [f[0], L.p, f[1]]), [0, 1, 0], flat.map((f) => [f[0] - PITCH[0], f[1] - PITCH[1]]));
  const [cx, cz] = PITCH;
  // Goals with their nets.
  for (const s of [-1, 1]) {
    const z = cz + s * 52.5, back = z + s * 2;
    b.use(0xdedcd4, KIND.paint, { night: 0.7 });
    for (const x of [cx - 3.66, cx + 3.66]) {
      b.tube([x, L.p, z], [x, L.p + 2.44, z], 0.07, 0.07, 6);
      b.beam([x, L.p + 2.44, z], [x, L.p + 2, back], 0.05);
      b.beam([x, L.p + 2, back], [x, L.p, back], 0.05);
      b.beam([x, L.p + 0.05, z], [x, L.p + 0.05, back], 0.05);
    }
    b.tube([cx - 3.73, L.p + 2.44, z], [cx + 3.73, L.p + 2.44, z], 0.07, 0.07, 6);
    b.beam([cx - 3.66, L.p + 2, back], [cx + 3.66, L.p + 2, back], 0.05);
    glass.use(0xaaaaa4);
    glass.face([[cx - 3.66, L.p, back], [cx + 3.66, L.p, back], [cx + 3.66, L.p + 2, back], [cx - 3.66, L.p + 2, back]]);
    glass.face([[cx - 3.66, L.p + 2.44, z], [cx + 3.66, L.p + 2.44, z], [cx + 3.66, L.p + 2, back], [cx - 3.66, L.p + 2, back]]);
    b.use(0x8a8f8c, KIND.plain);
    for (let k = -2; k <= 2; k++) b.beam([cx + k * 1.22, L.p, back + s * 0.01], [cx + k * 1.05, L.p + 2, back + s * 0.01], 0.012);
    // Corner flags.
    for (const x of [cx - 34, cx + 34]) {
      b.use(0xd8d4c8, KIND.paint);
      b.tube([x, L.p, z], [x, L.p + 1.5, z], 0.03, 0.03, 4, false);
      b.use(0xb8892a, KIND.cloth);
      b.face([[x, L.p + 1.2, z], [x + 0.4, L.p + 1.33, z], [x, L.p + 1.5, z]]);
      b.face([[x, L.p + 1.5, z], [x + 0.4, L.p + 1.33, z], [x, L.p + 1.2, z]]);
    }
  }
  // Two dugouts on the west side, between the track and the wall.
  for (const z of [cz - 11, cz + 11]) dugout(b, glass, cx - 47.6, z, L.p);
}

function dugout(b, glass, x, z, y) {
  const arc = [[x + 0.9, y + 2], [x + 0.2, y + 2.25], [x - 0.7, y + 2.05], [x - 1.2, y + 1.4], [x - 1.35, y]];
  glass.use(0x56707c);
  for (let k = 1; k < arc.length; k++) {
    glass.face([[arc[k - 1][0], arc[k - 1][1], z - 4], [arc[k - 1][0], arc[k - 1][1], z + 4], [arc[k][0], arc[k][1], z + 4], [arc[k][0], arc[k][1], z - 4]]);
  }
  b.use(STEEL, KIND.steel);
  for (const dz of [-4, -1.33, 1.33, 4]) for (let k = 1; k < arc.length; k++) b.beam([arc[k - 1][0], arc[k - 1][1], z + dz], [arc[k][0], arc[k][1], z + dz], 0.07);
  b.use(NAVY, KIND.cloth, { night: 0.4 });
  for (let k = 0; k < 10; k++) {
    const q = z - 3.6 + k * 0.8;
    b.box(x - 0.7, x - 0.25, y + 0.42, y + 0.5, q - 0.28, q + 0.28, 'XY');
    b.box(x - 0.8, x - 0.7, y + 0.5, y + 1.15, q - 0.28, q + 0.28, 'XY');
  }
}

// ---------- the roof ----------

// A curve from a over the point m (in the middle) to c.
function curve(a, m, c, s) {
  const p = [2 * m[0] - (a[0] + c[0]) / 2, 2 * m[1] - (a[1] + c[1]) / 2];
  return [0, 1].map((k) => (1 - s) * (1 - s) * a[k] + 2 * s * (1 - s) * p[k] + s * s * c[k]);
}
// Height of a radial cable, t from the inner ring (0) to the outer (1).
const cableY = (t) => lerp(INNER_Y, RING_Y + 0.1, t) - Math.sin(Math.PI * t) * 0.9;

// The cloth of one field, a saddle: s from one cable to the next, t from inside to outside.
function membrane(k) {
  const f = FIELDS[k], g = FIELDS[(k + 1) % 36];
  return (s, t) => {
    const out = curve([f[0], f[1]], [f[2], f[3]], [g[0], g[1]], s);
    const inn = curve([f[4], f[5]], [f[6], f[7]], [g[4], g[5]], s);
    // nearly level at the inner ring, sagging most half way out
    const dip = 0.25 + 0.9 * t + 1.2 * Math.sin(Math.PI * t);
    return [lerp(inn[0], out[0], t), cableY(t) - dip * 4 * s * (1 - s), lerp(inn[1], out[1], t)];
  };
}

function normalAt(at, s, t) {
  const e = 0.02;
  const a = at(Math.max(0, s - e), t), c = at(Math.min(1, s + e), t), d = at(s, Math.max(0, t - e)), h = at(s, Math.min(1, t + e));
  const u = c.map((v, k) => v - a[k]), v = h.map((q, k) => q - d[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1) || 1;
  return n.map((q) => q / l);
}

function cloth(b, ns, nt) {
  for (let k = 0; k < 36; k++) {
    const at = membrane(k);
    for (const under of [false, true]) {
      b.use(under ? 0xd2d0c6 : WHITE, ROOF, { tint: under ? 1 : 0 });
      for (let j = 0; j < nt; j++) {
        for (let i = 0; i < ns; i++) {
          const c = [[i / ns, j / nt], [(i + 1) / ns, j / nt], [(i + 1) / ns, (j + 1) / nt], [i / ns, (j + 1) / nt]];
          const pts = c.map(([s, t]) => { const p = at(s, t); if (under) p[1] -= 0.07; return p; });
          const nor = c.map(([s, t]) => normalAt(at, s, t).map((v) => (under ? -v : v)));
          const uvs = c.map(([s, t]) => [s * lerp(7, 21, t), t * 68]);
          // In this order the piece looks up, so the underside is turned round.
          if (under) { pts.reverse(); nor.reverse(); uvs.reverse(); }
          b.face(pts, nor, uvs);
        }
      }
    }
  }
}

// A cable: a three-sided rod, cheap because there are hundreds.
const wire = (b, a, c, r) => b.tube(a, c, r, r, 3, false);

function rigging(b) {
  const anchor = (k) => { const f = FIELDS[k % 36]; return [f[0], f[1]]; };
  const inner = (k) => { const f = FIELDS[k % 36]; return [f[4], f[5]]; };
  for (let k = 0; k < 36; k++) {
    const a = anchor(k), c = inner(k);
    const on = (t, up) => [lerp(c[0], a[0], t), cableY(t) + up, lerp(c[1], a[1], t)];
    // Lower radial cable with the seam it holds, and the upper one to the head of the mast.
    b.use(0x9da2a2, KIND.steel);
    for (let j = 0; j < 3; j++) wire(b, on(j / 3, 0.12), on((j + 1) / 3, 0.12), 0.14);
    b.use(STEEL, KIND.steel);
    wire(b, [c[0], MAST_Y, c[1]], [a[0], RING_Y + 0.8, a[1]], 0.1);
    b.tube([c[0], INNER_Y - 0.3, c[1]], [c[0], MAST_Y + 0.4, c[1]], 0.3, 0.24, 6);
    // Two thin hangers between the upper and the lower cable.
    for (const t of [0.45]) wire(b, on(t, 0.1), [lerp(c[0], a[0], t), lerp(MAST_Y, RING_Y + 0.8, t), lerp(c[1], a[1], t)], 0.05);
  }
  // The two inner rings and the membrane's edge cables.
  for (let k = 0; k < 36; k++) {
    const at = membrane(k);
    b.use(STEEL, KIND.steel);
    b.tube([inner(k)[0], MAST_Y, inner(k)[1]], [inner(k + 1)[0], MAST_Y, inner(k + 1)[1]], 0.22, 0.22, 5, false);
    const lift = (p) => [p[0], p[1] + 0.08, p[2]];
    for (let j = 0; j < 4; j++) {
      b.tube(lift(at(j / 4, 0)), lift(at((j + 1) / 4, 0)), 0.32, 0.32, 4, false);
      wire(b, lift(at(j / 4, 1)), lift(at((j + 1) / 4, 1)), 0.13);
    }
  }
}

// A walkway hung under the inner edge, with the floodlights on it.
function catwalk(b) {
  const pts = [];
  for (let k = 0; k < 36; k++) {
    const at = membrane(k);
    pts.push(at(0, 0.035), at(0.5, 0.035));
  }
  const inPlan = (p, m) => {
    const l = Math.hypot(p[0] - PITCH[0], p[2] - PITCH[1]);
    return [p[0] + ((p[0] - PITCH[0]) / l) * m, p[2] + ((p[2] - PITCH[1]) / l) * m];
  };
  const Y = 30.8;
  for (let i = 0; i < N; i++) {
    const p = pts[i], q = pts[(i + 1) % N];
    const a = inPlan(p, -0.2), c = inPlan(q, -0.2), d = inPlan(q, 1.5), e = inPlan(p, 1.5);
    b.use(0x767b7c, KIND.ribs);
    b.face([[a[0], Y, a[1]], [e[0], Y, e[1]], [d[0], Y, d[1]], [c[0], Y, c[1]]], [0, -1, 0]);
    b.face([[a[0], Y + 0.05, a[1]], [c[0], Y + 0.05, c[1]], [d[0], Y + 0.05, d[1]], [e[0], Y + 0.05, e[1]]], [0, 1, 0]);
    b.use(RAIL, KIND.steel);
    wire(b, [a[0], Y + 1.05, a[1]], [c[0], Y + 1.05, c[1]], 0.05);
    wire(b, [a[0], Y, a[1]], [a[0], p[1] - 0.1, a[1]], 0.06);
    // A bank of lamps, tipped down towards the grass.
    const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, tx = (c[0] - a[0]) / l, tz = (c[1] - a[1]) / l;
    const ix = -tz, iz = tx; // points inwards
    const w = Math.min(1.7, l * 0.4);
    const quad = (off, y0, y1) => [[m[0] - tx * w + ix * (off + 0.35), y0, m[1] - tz * w + iz * (off + 0.35)], [m[0] + tx * w + ix * (off + 0.35), y0, m[1] + tz * w + iz * (off + 0.35)],
      [m[0] + tx * w + ix * off, y1, m[1] + tz * w + iz * off], [m[0] - tx * w + ix * off, y1, m[1] - tz * w + iz * off]];
    b.use(0x3c4245, KIND.steel);
    b.face(quad(-0.03, Y - 1.35, Y - 0.1).reverse());
    b.use(0xc9ccc6, LAMP);
    b.face(quad(0.03, Y - 1.35, Y - 0.1), null, [[0, 0], [w * 2, 0], [w * 2, 1.35], [0, 1.35]]);
  }
}

// ---------- the ring and its columns ----------

function ringAndColumns(b, L, ground, sides, columnSides) {
  const n = sides === 8 ? N : 36, step = N / n;
  const at = (i) => { const p = BOWL.outer[((i % N) + N) % N]; return [p[0], RING_Y, p[1]]; };
  // Round steel tube of the compression ring, mitred at every corner.
  const frame = (i) => {
    const a = at(i - step), c = at(i + step), l = Math.hypot(c[0] - a[0], c[2] - a[2]);
    const out = [(c[2] - a[2]) / l, -(c[0] - a[0]) / l];
    const dir = (k) => { const q = (k / sides) * Math.PI * 2; return [out[0] * Math.cos(q), Math.sin(q), out[1] * Math.cos(q)]; };
    const p = at(i);
    return Array.from({ length: sides }, (_, k) => ({ n: dir(k), p: dir(k).map((v, j) => p[j] + v * 1.15) }));
  };
  b.use(0xc6c9c8, KIND.paint, { night: 0.35 });
  for (let i = 0; i < N; i += step) {
    const a = frame(i), c = frame(i + step);
    for (let k = 0; k < sides; k++) {
      const m = (k + 1) % sides;
      b.face([a[k].p, c[k].p, c[m].p, a[m].p], [a[k].n, c[k].n, c[m].n, a[m].n]);
    }
  }
  // Slanting concrete columns, wider at the foot.
  for (let i = 0; i < N; i += 2) {
    const foot = P(i, 0.955, 0), head = P(i, 1, RING_Y - 0.8);
    foot[1] = ground(foot[0], foot[2]) - 2;
    const rx = head[0] - foot[0], rz = head[2] - foot[2], l = Math.hypot(rx, rz) || 1, out = [rx / l, rz / l];
    const box = (c, deep, wide) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([d, w]) => [c[0] + out[0] * d * deep - out[1] * w * wide, c[1], c[2] + out[1] * d * deep + out[0] * w * wide]);
    const lo = box(foot, 1.15, 0.6), hi = box(head, 0.65, 0.45);
    b.use(PALE, KIND.concrete, { night: 0.4 });
    for (let k = 0; k < columnSides; k++) {
      const m = (k + 1) % 4;
      b.face([lo[m], lo[k], hi[k], hi[m]]);
    }
    if (columnSides === 4) {
      // Steel shoe that holds the ring, and a tie back to the top of the stand.
      b.use(STEEL, KIND.steel);
      b.box(head[0] - 0.7, head[0] + 0.7, RING_Y - 1.5, RING_Y - 0.7, head[2] - 0.7, head[2] + 0.7);
      b.beam(P(i, 0.99, L.U1 + 0.9), P(i, BACK_U, L.U1 + 0.9), 0.45, 0.6);
      b.beam(P(i, BACK_U, L.deck + 8), P(i, 0.997, RING_Y - 1.6), 0.3);
    }
  }
}

// ---------- outside ----------

// Lower and upper edge of the slat skin at a corner of the bowl: it waves once per roof field.
const skinLow = (L, i) => L.deck + 3.1 + (i % 2) * 1.3;
const skinHigh = (L, i) => (i % 2 ? L.U1 - 0.6 : L.U1 - 3.2);
const skinU = (y, L) => lerp(0.932, 0.957, Math.max(0, Math.min(1, (y - L.deck - 3) / 20)));

function facade(b, L, fins) {
  const top = (i) => skinHigh(L, i % N), low = (i) => skinLow(L, i % N);
  for (let i = 0; i < N; i++) {
    const j = i + 1;
    const lo = [P(j, skinU(low(j), L), low(j)), P(i, skinU(low(i), L), low(i))];
    const hi = [P(i, skinU(top(i), L), top(i)), P(j, skinU(top(j), L), top(j))];
    const u0 = BOWL.around[i], u1 = BOWL.around[j];
    b.use(ALU, SLATS);
    b.face([...lo, ...hi], null, [[u1, low(j)], [u0, low(i)], [u0, top(i)], [u1, top(j)]]);
    // Edges of the skin and the narrow roof over the gap behind it.
    b.use(0xd2d3cf, KIND.paint, { night: 0.1 });
    b.beam(hi[0], hi[1], 0.5, 0.35);
    b.beam(lo[1], lo[0], 0.4, 0.3);
    b.use(SHUTTER, KIND.ribs);
    b.face([P(i, BACK_U, top(i) - 0.2), P(j, BACK_U, top(j) - 0.2), P(j, skinU(top(j), L), top(j) - 0.2), P(i, skinU(top(i), L), top(i) - 0.2)], [0, 1, 0]);
    if (!fins) continue;
    // Upright blades standing out from the skin.
    const count = Math.max(1, Math.round((u1 - u0) / 3));
    for (let f = 0; f < count; f++) {
      const t = (f + 0.5) / count, y0 = lerp(low(i), low(j), t) - 0.35, y1 = lerp(top(i), top(j), t) + 0.45;
      fin(b, i, t, y0, y1, L, u0 + (u1 - u0) * t);
    }
  }
}

function fin(b, i, t, y0, y1, L, along) {
  const at = (y, out, side) => {
    const a = P(i, skinU(y, L), y), c = P(i + 1, skinU(y, L), y);
    const l = Math.hypot(c[0] - a[0], c[2] - a[2]), tx = (c[0] - a[0]) / l, tz = (c[2] - a[2]) / l;
    return [lerp(a[0], c[0], t) + tz * out + tx * side, y, lerp(a[2], c[2], t) - tx * out + tz * side];
  };
  const w = 0.09, d = 0.62;
  const uv = (s) => [[along + s, y0], [along - s, y0], [along - s, y1], [along + s, y1]];
  b.use(0xd4d6d3, SLATS, { tint: 1 });
  b.face([at(y0, d, w), at(y0, d, -w), at(y1, d, -w), at(y1, d, w)], null, uv(0.05));
  b.face([at(y0, 0, w), at(y0, d, w), at(y1, d, w), at(y1, 0, w)], null, uv(0.02));
  b.face([at(y0, d, -w), at(y0, 0, -w), at(y1, 0, -w), at(y1, d, -w)], null, uv(-0.02));
}

function concourse(b, glass, L, ground) {
  const joins = flights().map((s) => s.join.h);
  for (let i = 0; i < N; i++) {
    const j = i + 1, D = L.deck;
    const a = P(i, WALL_U, 0), c = P(j, WALL_U, 0);
    const g = Math.min(ground(a[0], a[2]), ground(c[0], c[2])) - 2;
    const tunnel = TUNNELS.includes(i);
    const at = (u, t, y) => { const p = P(i, u, y), q = P(j, u, y); return [lerp(p[0], q[0], t), y, lerp(p[2], q[2], t)]; };
    // Deck: top, edge, underside.
    b.use(0x97938a, KIND.concrete, { night: 0.3 });
    strip(b, i, [BACK_U, D], [DECK_U, D]);
    b.use(PALE, KIND.concrete, { night: 0.45 });
    outWall(b, i, DECK_U, D - 0.75, D);
    b.use(0x8f8b82, KIND.concrete, { night: 0.45 });
    strip(b, i, [DECK_U, D - 0.75], [WALL_U, D - 0.75]);
    for (const [t0, t1] of railed(i, joins)) balustrade(b, glass, i, DECK_U - 0.003, D, t0, t1);
    // Glass doors of the upper concourse, on the deck.
    b.use(0x2c3941, GLAZE);
    outWall(b, i, WALL_U - 0.004, D, skinLow(L, i % N) + 1.4);
    // Ground floor wall with a gate in every other piece.
    b.use(0xa59f92, KIND.concrete, { night: 0.55 });
    outWall(b, i, WALL_U, tunnel ? L.H0 + LOWER.rise * CUT : g, D - 0.75);
    if (tunnel) {
      portal(b, L, i, g);
      continue;
    }
    const mid = ground((a[0] + c[0]) / 2, (a[2] + c[2]) / 2);
    if (i % 2 === 0 && mid + 3.6 < D - 0.75) {
      const face = (u, t0, t1, y0, y1) => b.face([at(u, t1, y0), at(u, t0, y0), at(u, t0, y1), at(u, t1, y1)]);
      b.use(PALE, KIND.plain);
      face(WALL_U + 0.001, 0.2, 0.8, g, mid + 3.3);
      b.use(SHUTTER, KIND.ribs, { night: 0.1 });
      face(WALL_U + 0.002, 0.24, 0.76, g, mid + 3);
      b.use([0x8e2f2a, 0x2d4a75, 0x2f6a4a, 0xa97c22][(i >> 1) % 4], KIND.panel, { night: 0.5 });
      face(WALL_U + 0.003, 0.4, 0.6, mid + 3.45, mid + 4.3);
      // A small canopy over the gate with a lamp under it.
      b.use(0x9aa0a2, KIND.steel);
      b.face([at(WALL_U, 0.18, mid + 3.35), at(WALL_U + 0.03, 0.18, mid + 3.2), at(WALL_U + 0.03, 0.82, mid + 3.2), at(WALL_U, 0.82, mid + 3.35)], [0, 1, 0]);
      b.use(0xffe9bd, KIND.plain, { glow: 0.55 });
      b.beam(at(WALL_U + 0.006, 0.45, mid + 3.15), at(WALL_U + 0.006, 0.55, mid + 3.15), 0.3, 0.1);
    }
    // Round posts that carry the edge of the deck.
    if (i % 2 === 1) {
      const p = P(i, 1.012, 0);
      b.use(PALE, KIND.concrete, { night: 0.6 });
      b.tube([p[0], ground(p[0], p[2]) - 1, p[2]], [p[0], D - 0.75, p[2]], 0.4, 0.4, 8, false);
    }
  }
}

// Concrete frame around the mouth of a tunnel.
function portal(b, L, i, g) {
  const yc = L.H0 + LOWER.rise * CUT;
  b.use(0x8b3a2e, KIND.panel, { night: 0.55 });
  const a = P(i, WALL_U + 0.006, yc), c = P(i + 1, WALL_U + 0.006, yc);
  b.beam([a[0], yc + 0.25, a[2]], [c[0], yc + 0.25, c[2]], 0.7, 0.7);
  b.use(PALE, KIND.concrete, { night: 0.4 });
  for (const p of [a, c]) b.beam([p[0], g, p[2]], [p[0], yc + 0.6, p[2]], 0.8, 0.8);
}

// The floor of the tunnels from outside to the pitch.
function tunnelFloors(b, L, ground) {
  b.use(0x6f6c66, KIND.concrete, { night: 0.45 });
  for (const i of TUNNELS) {
    const line = tunnelFloor(L, ground, i);
    for (let k = 1; k < line.length; k++) {
      const [u0, y0] = line[k], [u1, y1] = line[k - 1];
      b.face([P(i, u0, y0 + 0.02), P(i + 1, u0, y0 + 0.02), P(i + 1, u1, y1 + 0.02), P(i, u1, y1 + 0.02)]);
    }
  }
}

// ---------- stairs up to the deck ----------

// The closest point of the deck's edge.
function nearDeck(m) {
  let best = null;
  for (let i = 0; i < N; i++) {
    const p = P(i, DECK_U - 0.008, 0), q = P(i + 1, DECK_U - 0.008, 0);
    const dx = q[0] - p[0], dz = q[2] - p[2];
    const t = Math.max(0, Math.min(1, ((m[0] - p[0]) * dx + (m[1] - p[2]) * dz) / (dx * dx + dz * dz)));
    const h = [p[0] + dx * t, p[2] + dz * t], d = dist(h, m);
    if (!best || d < best.d) best = { d, h, i };
  }
  return best;
}

// Where each flight starts and ends, worked out from its outline.
function flights() {
  return STAIRS.map((pts) => {
    const c = [0, 1].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
    let xx = 0, zz = 0, xz = 0;
    for (const p of pts) { xx += (p[0] - c[0]) ** 2; zz += (p[1] - c[1]) ** 2; xz += (p[0] - c[0]) * (p[1] - c[1]); }
    const a = 0.5 * Math.atan2(2 * xz, xx - zz);
    let e = [Math.cos(a), Math.sin(a)];
    const span = (d) => pts.map((p) => (p[0] - c[0]) * d[0] + (p[1] - c[1]) * d[1]);
    const long = span(e), lo = Math.min(...long), hi = Math.max(...long);
    const across = span([-e[1], e[0]]);
    const half = Math.max(2, Math.min(3.2, (Math.max(...across) - Math.min(...across)) / 2 - 0.2));
    let from = lo, to = hi;
    // Climb towards the nearer main axis, so both sides of the stadium look alike.
    const end = (s) => [c[0] + e[0] * s, c[1] + e[1] * s];
    if (Math.min(Math.abs(end(lo)[0]), Math.abs(end(lo)[1])) < Math.min(Math.abs(end(hi)[0]), Math.abs(end(hi)[1]))) {
      e = [-e[0], -e[1]];
      [from, to] = [-hi, -lo];
    }
    const at = (s, w) => [c[0] + e[0] * s - e[1] * w, c[1] + e[1] * s + e[0] * w];
    const landing = to - 3.6;
    // The bridge leaves the landing straight ahead (side 0) or over one of its sides.
    const centre = at(landing + 1.8, 0);
    const near = nearDeck(centre);
    const ahead = (near.h[0] - centre[0]) * e[0] + (near.h[1] - centre[1]) * e[1];
    const across2 = (near.h[1] - centre[1]) * e[0] - (near.h[0] - centre[0]) * e[1];
    const side = ahead > Math.abs(across2) ? 0 : Math.sign(across2);
    const m = side ? at(landing + 1.8, side * half) : at(to, 0);
    return { at, from, to, landing, half, side, mid: m, join: nearDeck(m) };
  });
}

function stairs(b, L, ground) {
  const D = L.deck;
  for (const s of flights()) {
    const { at, from, to, landing, half } = s;
    const p3 = (q, y) => [q[0], y, q[1]];
    const foot = at(from, 0), g0 = ground(foot[0], foot[1]);
    const n = Math.max(8, Math.round((D - g0) / 0.23)), run = (landing - from) / n, rise = (D - g0) / n;
    b.use(0xb0aba0, KIND.concrete, { night: 0.3 });
    for (let k = 0; k < n; k++) {
      const a = from + run * k, c = a + run, y0 = g0 + rise * k, y1 = y0 + rise;
      b.face([p3(at(a, -half), y0), p3(at(a, -half), y1), p3(at(a, half), y1), p3(at(a, half), y0)]);
      b.face([p3(at(a, -half), y1), p3(at(c, -half), y1), p3(at(c, half), y1), p3(at(a, half), y1)]);
    }
    b.face([p3(at(landing, -half), D), p3(at(to, -half), D), p3(at(to, half), D), p3(at(landing, half), D)]);
    // The underside of the flight.
    b.use(0x8f8b82, KIND.concrete, { night: 0.3 });
    b.face([p3(at(from, -half), g0 - 1), p3(at(from, half), g0 - 1), p3(at(landing, half), D - 0.6), p3(at(landing, -half), D - 0.6)]);
    b.face([p3(at(landing, -half), D - 0.6), p3(at(landing, half), D - 0.6), p3(at(to, half), D - 0.6), p3(at(to, -half), D - 0.6)]);
    // Sloping side beams that rise as parapets, with a steel handrail.
    for (const w of [-half - 0.25, half]) {
      const line = [[from, g0], [landing, D], [to, D]];
      if (s.side && Math.sign(w) === s.side) line.pop();
      for (let k = 1; k < line.length; k++) {
        const [a, ya] = line[k - 1], [c, yc] = line[k];
        b.use(0xbab5a8, KIND.concrete, { night: 0.3 });
        b.face([p3(at(c, w), yc - 0.75), p3(at(a, w), ya - 0.75), p3(at(a, w), ya + 0.95), p3(at(c, w), yc + 0.95)]);
        b.face([p3(at(a, w + 0.25), ya - 0.75), p3(at(c, w + 0.25), yc - 0.75), p3(at(c, w + 0.25), yc + 0.95), p3(at(a, w + 0.25), ya + 0.95)]);
        b.face([p3(at(a, w), ya + 0.95), p3(at(a, w + 0.25), ya + 0.95), p3(at(c, w + 0.25), yc + 0.95), p3(at(c, w), yc + 0.95)]);
        b.use(RAIL, KIND.steel);
        wire(b, p3(at(a, w + 0.125), ya + 1.15), p3(at(c, w + 0.125), yc + 1.15), 0.05);
      }
      b.use(0xbab5a8, KIND.concrete);
      b.face([p3(at(from, w + 0.25), g0 - 0.75), p3(at(from, w), g0 - 0.75), p3(at(from, w), g0 + 0.95), p3(at(from, w + 0.25), g0 + 0.95)]);
    }
    // Posts under the upper half.
    b.use(PALE, KIND.concrete, { night: 0.3 });
    for (const q of [lerp(from, landing, 0.62), landing + 0.5]) {
      const m = at(q, 0), top = q > landing ? D - 0.6 : lerp(g0, D, 0.62) - 0.7;
      b.tube([m[0], ground(m[0], m[1]) - 1, m[1]], [m[0], top, m[1]], 0.45, 0.45, 8, false);
    }
    // The end of the landing.
    b.use(0xbab5a8, KIND.concrete, { night: 0.3 });
    if (s.side) b.face([p3(at(to, -half - 0.25), D - 0.75), p3(at(to, half + 0.25), D - 0.75), p3(at(to, half + 0.25), D + 0.95), p3(at(to, -half - 0.25), D + 0.95)]);
    bridge(b, L, ground, s);
  }
}

function bridgeEnds({ mid, join }) {
  const dx = join.h[0] - mid[0], dz = join.h[1] - mid[1], l = Math.hypot(dx, dz) || 1;
  const n = [-dz / l * 1.8, dx / l * 1.8];
  const side = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k];
  return { length: l, a: side(mid, 1), c: side(join.h, 1), d: side(join.h, -1), e: side(mid, -1) };
}

function bridge(b, L, ground, s) {
  if (s.join.d < 1) return;
  const D = L.deck, { a, c, d, e, length } = bridgeEnds(s);
  const p3 = (q, y) => [q[0], y, q[1]];
  b.use(0xa29e93, KIND.concrete, { night: 0.3 });
  b.face([p3(a, D + 0.01), p3(c, D + 0.01), p3(d, D + 0.01), p3(e, D + 0.01)], [0, 1, 0]);
  b.face([p3(a, D - 0.6), p3(e, D - 0.6), p3(d, D - 0.6), p3(c, D - 0.6)], [0, -1, 0]);
  b.use(RAIL, KIND.steel);
  for (const [p, q] of [[a, c], [e, d]]) {
    b.beam(p3(p, D + 1.1), p3(q, D + 1.1), 0.09);
    b.beam(p3(p, D - 0.3), p3(q, D - 0.3), 0.2, 0.6);
    b.beam(p3(p, D), p3(p, D + 1.1), 0.07);
  }
  if (length > 5) {
    const m = [(s.mid[0] + s.join.h[0]) / 2, (s.mid[1] + s.join.h[1]) / 2];
    b.use(PALE, KIND.concrete);
    b.tube([m[0], ground(m[0], m[1]) - 1, m[1]], [m[0], D - 0.5, m[1]], 0.4, 0.4, 8, false);
  }
}

// ---------- the west entrance ----------

const HALL = { x0: -124, x1: -108, z0: -19, z1: 19, high: 13.5 };

function hallFloor(ground) {
  let top = -99;
  for (let z = HALL.z0; z <= HALL.z1; z += 4) top = Math.max(top, ground(HALL.x0, z));
  return top + 0.25;
}

// Block letters, 5 wide and 7 high, one number per row.
const FONT = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], D: [30, 17, 17, 17, 17, 17, 30], I: [31, 4, 4, 4, 4, 4, 31],
  J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 25, 21, 19, 19, 17], O: [14, 17, 17, 17, 17, 17, 14], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
};

// Text on a wall that looks west, centred on z = mid, its foot at y.
function sign(b, text, x, y, mid, dot) {
  let z = mid - (text.length * 6 - 1) * dot / 2;
  for (const ch of text) {
    const rows = FONT[ch];
    rows?.forEach((bits, r) => {
      // Join neighbouring dots of a row into one bar.
      for (let c = 0; c < 5; c++) {
        if (!(bits & (16 >> c))) continue;
        let e = c;
        while (e < 4 && bits & (16 >> (e + 1))) e++;
        const z0 = z + c * dot, z1 = z + (e + 1) * dot, y1 = y + (7 - r) * dot, y0 = y1 - dot;
        b.face([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]]);
        c = e;
      }
    });
    z += 6 * dot;
  }
}

function entrance(b, glass, L, ground) {
  const { x0, x1, z0, z1, high } = HALL;
  const f = hallFloor(ground), top = f + high, low = ground(x0, z0) - 3;
  // Glass walls between stone piers.
  b.use(0x33444f, GLAZE);
  b.face([[x0, f, z0], [x0, f, z1], [x0, top, z1], [x0, top, z0]], null, [[0, 0], [z1 - z0, 0], [z1 - z0, high], [0, high]]);
  b.face([[x1, f, z0], [x0, f, z0], [x0, top, z0], [x1, top, z0]], null, [[0, 0], [x1 - x0, 0], [x1 - x0, high], [0, high]]);
  b.face([[x0, f, z1], [x1, f, z1], [x1, top, z1], [x0, top, z1]], null, [[0, 0], [x1 - x0, 0], [x1 - x0, high], [0, high]]);
  b.use(0x8d887d, KIND.stone, { night: 0.2 });
  b.box(x0 - 0.15, x1, low, f + 0.1, z0 - 0.15, z1 + 0.15, 'xzZ');
  for (const z of [z0, -9.5, 9.5, z1]) b.box(x0 - 0.5, x0 + 0.3, f, top, z - 0.55, z + 0.55, 'xzZ');
  // Flat roof that reaches out, with the name on its edge.
  b.use(0xd4d3cc, KIND.panel, { night: 0.15 });
  b.box(x0 - 1.4, x1, top, top + 2.1, z0 - 1.2, z1 + 1.2, 'xXzZY');
  b.use(0x9a9a94, KIND.plain, { night: 0.5 });
  b.face([[x0 - 1.4, top, z0 - 1.2], [x1, top, z0 - 1.2], [x1, top, z1 + 1.2], [x0 - 1.4, top, z1 + 1.2]]);
  b.use(0x1d2f52, KIND.paint, { night: 0.7 });
  sign(b, 'STADIUM NASIONAL BUKIT JALIL', x0 - 1.44, top + 0.5, 0, 0.19);
  // Porch over the doors on thin columns.
  b.use(0xc9ccca, KIND.steel);
  b.box(x0 - 7, x0, f + 4.4, f + 4.85, -12, 12, 'xzZY');
  b.use(0xb9b8b0, KIND.plain, { night: 0.55 });
  b.face([[x0 - 7, f + 4.4, -12], [x0, f + 4.4, -12], [x0, f + 4.4, 12], [x0 - 7, f + 4.4, 12]]);
  b.use(STEEL, KIND.steel);
  for (const z of [-11.4, -3.8, 3.8, 11.4]) b.tube([x0 - 6.4, f, z], [x0 - 6.4, f + 4.4, z], 0.16, 0.16, 8, false);
  // Doors in steel frames, lit from inside.
  for (let k = -5; k < 5; k++) {
    const z = k * 1.7 + 0.85;
    b.use(0xc6c9c8, KIND.steel);
    b.box(x0 - 0.12, x0, f, f + 2.7, z - 0.82, z + 0.82, 'xzZY');
    b.use(0x3a4a50, KIND.glass, { night: 0.45 });
    for (const side of [-0.4, 0.4]) b.face([[x0 - 0.14, f + 0.1, z + side - 0.34], [x0 - 0.14, f + 0.1, z + side + 0.34], [x0 - 0.14, f + 2.45, z + side + 0.34], [x0 - 0.14, f + 2.45, z + side - 0.34]]);
  }
  // Steps down to the forecourt.
  b.use(0xaaa598, KIND.stone, { night: 0.25 });
  b.box(x0 - 8, x0, low, f, -15, 15, 'zZY');
  const g = ground(x0 - 11, 0);
  const n = Math.max(2, Math.round((f - g) / 0.16));
  b.steps(x0 - 8 - n * 0.34, x0 - 8, g, f, -15, 15, 0.16);
  const side = (z) => [[x0 - 8 - n * 0.34, g - 1, z], [x0 - 8, g - 1, z], [x0 - 8, f, z]];
  b.face(side(15));
  b.face(side(-15).reverse());
}

// A flag flying to the south-east: red and white stripes, blue corner with a yellow mark.
function flag(b, x, top, z) {
  // A point of the cloth, a along it from the pole and d down from the top.
  const at = (a, d, off = 0) => [x + a * 0.9 - off * 0.42, top - d - a * 0.12, z + a * 0.42 + off * 0.9];
  const both = (a0, a1, d0, d1, off) => {
    for (const s of off ? [-off, off] : [0]) {
      const pts = [at(a0, d1, s), at(a1, d1, s), at(a1, d0, s), at(a0, d0, s)];
      b.face(s > 0 || !off ? pts : pts.reverse());
      if (!off) b.face([...pts].reverse());
    }
  };
  for (let s = 0; s < 6; s++) {
    b.use(s % 2 ? 0xd8d5ca : 0x9c2f2c, KIND.cloth, { night: 0.3 });
    both(0, 1.9, s * 0.18, (s + 1) * 0.18, 0);
  }
  b.use(0x1f2f66, KIND.cloth, { night: 0.3 });
  both(0, 0.9, 0, 0.54, 0.012);
  b.use(0xc9a227, KIND.cloth, { night: 0.3 });
  both(0.3, 0.6, 0.13, 0.41, 0.024);
}

// Round garden with flag poles in front of the entrance.
function forecourt(b, ground) {
  const cx = -143.4, cz = -2.4, r = 9.5;
  const y = ground(cx, cz) + 0.55;
  const ring = (k, rad, h) => [cx + Math.cos((k / 32) * Math.PI * 2) * rad, h, cz - Math.sin((k / 32) * Math.PI * 2) * rad];
  for (let k = 0; k < 32; k++) {
    b.use(0xb4afa3, KIND.stone, { night: 0.25 });
    b.face([ring(k, r, y - 2), ring(k + 1, r, y - 2), ring(k + 1, r, y), ring(k, r, y)]);
    b.face([ring(k, r, y), ring(k + 1, r, y), ring(k + 1, r - 0.6, y), ring(k, r - 0.6, y)], [0, 1, 0]);
    b.use(0x4f6b38, KIND.cloth, { night: 0.15 });
    b.face([ring(k, r - 0.6, y - 0.05), ring(k + 1, r - 0.6, y - 0.05), [cx, y + 0.25, cz]]);
  }
  for (let k = -3; k <= 3; k++) {
    const x = cx + Math.abs(k) * 0.5, z = cz + k * 2.2, high = k === 0 ? 9 : 7.5;
    b.use(0xc7cacb, KIND.steel);
    b.tube([x, y, z], [x, y + high, z], 0.09, 0.05, 6);
    flag(b, x, y + high, z);
  }
}

// The roof of the covered footway, on thin posts.
function walkway(b, ground, posts) {
  const at = (p, up) => [p[0], ground(p[0], p[1]) + up, p[1]];
  for (const tri of triangles(WALKWAY)) {
    const [p, q, r] = tri.map((i) => WALKWAY[i]);
    // Turn every triangle so that it looks up.
    const up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0;
    const list = up ? [p, q, r] : [p, r, q];
    b.use(0x8d9798, KIND.ribs);
    b.face(list.map((v) => at(v, 4.3)));
    b.use(0x8c8d88, KIND.plain, { night: 0.4 });
    b.face([...list].reverse().map((v) => at(v, 4.15)));
  }
  const flip = WALKWAY.reduce((sum, p, i) => { const q = WALKWAY[(i + 1) % WALKWAY.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) < 0;
  b.use(0xbfc1bd, KIND.paint);
  for (let i = 0; i < WALKWAY.length; i++) {
    let p = WALKWAY[i], q = WALKWAY[(i + 1) % WALKWAY.length];
    if (!flip) [p, q] = [q, p];
    b.face([at(p, 4.05), at(q, 4.05), at(q, 4.4), at(p, 4.4)]);
  }
  if (!posts) return;
  // A post every 18 m along both edges.
  b.use(STEEL, KIND.steel);
  let run = 8;
  for (let i = 0; i < WALKWAY.length; i++) {
    const p = WALKWAY[i], q = WALKWAY[(i + 1) % WALKWAY.length], l = dist(p, q);
    for (; run < l; run += 18) {
      const m = lerp2(p, q, run / l);
      b.tube(at(m, -0.3), at(m, 4.1), 0.13, 0.13, 4, false);
    }
    run -= l;
  }
}

// ---------- video screens ----------

function screens(b, L) {
  for (const [i, s] of [[0, -1], [36, 1]]) {
    const p = P(i, 0.77, 0), x = p[0], z = p[2], w = 10, y0 = 28.2, y1 = 34.4;
    const face = z - s * 0.55;
    b.use(0x676d70, KIND.steel);
    b.box(x - w - 0.4, x + w + 0.4, y0 - 0.4, y1 + 0.4, z - 0.5, z + 0.5);
    b.use(0x101820, SCREEN);
    const xs = s < 0 ? [x - w, x + w] : [x + w, x - w];
    b.face([[xs[0], y0, face], [xs[1], y0, face], [xs[1], y1, face], [xs[0], y1, face]], null, [[0, 0], [w * 2, 0], [w * 2, y1 - y0], [0, y1 - y0]]);
    b.use(STEEL, KIND.steel);
    for (const dx of [-7, 7]) {
      b.tube([x + dx, L.U0, z + s * 0.2], [x + dx, y0 - 0.3, z + s * 0.2], 0.3, 0.3, 6, false);
      b.beam([x + dx, y1, z], [x + dx, cableY(0.83) - 0.4, z], 0.2);
    }
  }
}

// ---------- far away ----------

function farModel(b, ground) {
  const L = levels(ground);
  cloth(b, 2, 2);
  ringAndColumns(b, L, ground, 4, 2);
  // Bowl, stand back, slat skin and ground floor with half the pieces.
  const half = (i) => (i * 2) % N;
  const F = (i, u, y) => P(half(i), u, y);
  const band = (i, a, c, uvs) => b.face([F(i, a[0], a[1]), F(i + 1, a[0], a[1]), F(i + 1, c[0], c[1]), F(i, c[0], c[1])], null, uvs);
  for (let i = 0; i < 36; i++) {
    const seat = (a, c, v0, v1) => band(i, a, c, [[i, v0], [i + 1, v0], [i + 1, v1], [i, v1]]);
    b.use(PALE, KIND.concrete, { night: 0.3 });
    band(i, [0, L.p], [0, L.H0]);
    b.use(0xffffff, SEATS, { night: 0.9 });
    seat([0, L.H0], [LOWER.u1, L.W], 0, LOWER.rows);
    seat([UPPER.u0, L.U0], [UPPER.u1, L.U1], 40, 40 + UPPER.rows);
    b.use(PALE, KIND.concrete, { night: 0.3 });
    band(i, [LOWER.u1, L.W], [UPPER.u0, L.W]);
    band(i, [UPPER.u0, L.W], [UPPER.u0, L.U0]);
    band(i, [UPPER.u1, L.U1], [BACK_U, L.U1 + 1.2]);
    const u0 = BOWL.around[half(i)], u1 = u0 + dist(BOWL.outer[half(i)], BOWL.outer[half(i + 1)]);
    const out = (u, y0, y1, ua = u0, ub = u1) => b.face([F(i + 1, u, y0), F(i, u, y0), F(i, u, y1), F(i + 1, u, y1)], null, [[ub, y0], [ua, y0], [ua, y1], [ub, y1]]);
    b.use(0xb3aea2, DECKS, { night: 0.12 });
    out(BACK_U, L.deck, L.U1 + 1.2);
    b.use(0x2c3941, GLAZE);
    out(WALL_U, L.deck, L.deck + 4);
    b.use(0xa59f92, KIND.concrete, { night: 0.28 });
    out(WALL_U + 0.01, -5, L.deck);
    b.use(PALE, KIND.concrete, { night: 0.2 });
    out(DECK_U, L.deck - 0.75, L.deck);
    band(i, [WALL_U, L.deck], [DECK_U, L.deck]);
  }
  b.use(ALU, SLATS);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, u0 = BOWL.around[i], u1 = BOWL.around[i + 1];
    b.face([P(j, 0.945, skinLow(L, j)), P(i, 0.945, skinLow(L, i)), P(i, 0.96, skinHigh(L, i)), P(j, 0.96, skinHigh(L, j))], null,
      [[u1, skinLow(L, j)], [u0, skinLow(L, i)], [u0, skinHigh(L, i)], [u1, skinHigh(L, j)]]);
  }
  const flat = [...BOWL.front].reverse().filter((_, i) => i % 2 === 0);
  b.use(0x3f7a35, FIELD, { night: 0.8 });
  b.face(flat.map((f) => [f[0], L.p, f[1]]), [0, 1, 0], flat.map((f) => [f[0] - PITCH[0], f[1] - PITCH[1]]));
  // Masts and upper cables.
  b.use(STEEL, KIND.steel);
  for (const f of FIELDS) {
    for (const [p, q] of [[[f[4], INNER_Y, f[5]], [f[4], MAST_Y, f[5]]], [[f[4], MAST_Y, f[5]], [f[0], RING_Y + 0.8, f[1]]]]) {
      const w = [0.35, 0, 0];
      b.face([p.map((v, k) => v - w[k]), p.map((v, k) => v + w[k]), q.map((v, k) => v + w[k]), q.map((v, k) => v - w[k])]);
      b.face([q.map((v, k) => v - w[k]), q.map((v, k) => v + w[k]), p.map((v, k) => v + w[k]), p.map((v, k) => v - w[k])]);
    }
  }
  // The floodlights round the opening.
  b.use(0xc9ccc6, LAMP);
  for (let k = 0; k < 36; k++) {
    const at = membrane(k), p = at(0.2, 0.01), q = at(0.8, 0.01);
    b.face([[p[0], 29.6, p[2]], [q[0], 29.6, q[2]], [q[0], 30.9, q[2]], [p[0], 30.9, p[2]]], null, [[0, 0], [8, 0], [8, 1.35], [0, 1.35]]);
    b.face([[q[0], 29.6, q[2]], [p[0], 29.6, p[2]], [p[0], 30.9, p[2]], [q[0], 30.9, q[2]]], null, [[0, 0], [8, 0], [8, 1.35], [0, 1.35]]);
  }
  // Screens and entrance hall.
  for (const i of [0, 36]) {
    const p = P(i, 0.77, 0);
    b.use(0x2a3440, KIND.plain, { night: 0.6 });
    b.box(p[0] - 10, p[0] + 10, 28.2, 34.4, p[2] - 0.5, p[2] + 0.5, 'zZ');
  }
  const f = hallFloor(ground);
  b.use(0x33444f, GLAZE);
  b.box(HALL.x0, HALL.x1, f - 2, f + HALL.high, HALL.z0, HALL.z1, 'xzZ');
  b.use(0xd4d3cc, KIND.panel, { night: 0.15 });
  b.box(HALL.x0 - 1.4, HALL.x1, f + HALL.high, f + HALL.high + 2.1, HALL.z0 - 1.2, HALL.z1 + 1.2, 'xXzZY');
}

// ---------- what people bump into ----------

function solids({ wall, floor, ground }) {
  const L = levels(ground);
  const xz = (i, u) => { const p = P(i, u, 0); return [p[0], p[2]]; };
  floor(BOWL.front.map((f) => [f[0], L.p, f[1]]));
  for (let i = 0; i < N; i++) {
    const j = i + 1;
    if (!TUNNELS.includes(i)) {
      wall([xz(i, 0), xz(j, 0)], L.p - 3, L.p + 4, false);
      wall([xz(i, WALL_U), xz(j, WALL_U)], -8, L.deck - 1.5, false);
      wall([xz(i, WALL_U), xz(j, WALL_U)], L.deck - 0.2, L.deck + 3, false);
    }
    floor([[...xz(i, WALL_U)], [...xz(i, DECK_U)], [...xz(j, DECK_U)], [...xz(j, WALL_U)]].map(([x, z]) => [x, L.deck, z]));
  }
  // Tunnels: a floor that climbs to the pitch, walls on both sides.
  for (const i of TUNNELS) {
    const line = tunnelFloor(L, ground, i);
    for (let k = 1; k < line.length; k++) {
      const [u0, y0] = line[k - 1], [u1, y1] = line[k];
      floor([[i, u0, y0], [i + 1, u0, y0], [i + 1, u1, y1], [i, u1, y1]].map(([a, u, y]) => { const p = P(a, u, y); return [p[0], y, p[2]]; }));
    }
    for (const k of [i, i + 1]) wall([xz(k, 0), xz(k, WALL_U)], -8, L.H0 + 3, false);
  }
  // Columns.
  for (let i = 0; i < N; i += 2) {
    const [x, z] = xz(i, 0.957);
    wall([[x - 0.8, z - 0.8], [x + 0.8, z - 0.8], [x + 0.8, z + 0.8], [x - 0.8, z + 0.8]], -8, L.deck - 1.5);
  }
  // Stairs, their walls, the bridges, and the railing of the deck between them.
  const list = flights();
  for (const s of list) {
    const { at, from, to, landing, half } = s;
    const foot = at(from, 0), g0 = ground(foot[0], foot[1]);
    const flat = (pts, ys) => floor(pts.map((p, k) => [p[0], ys[k], p[1]]));
    flat([at(from, -half), at(from, half), at(landing, half), at(landing, -half)], [g0, g0, L.deck, L.deck]);
    flat([at(landing, -half), at(landing, half), at(to, half), at(to, -half)], [L.deck, L.deck, L.deck, L.deck]);
    const { a, c, d, e } = bridgeEnds(s);
    if (s.join.d >= 1) {
      flat([a, c, d, e], [L.deck, L.deck, L.deck, L.deck]);
      for (const line of [[a, c], [e, d]]) wall(line, L.deck - 0.2, L.deck + 1.1, false);
    }
    // Both sides of the landing, except where the bridge leaves.
    for (const w of [-half - 0.1, half + 0.1]) {
      if (!s.side || Math.sign(w) !== s.side) wall([at(landing, w), at(to, w)], L.deck - 0.2, L.deck + 1.1, false);
    }
    for (const w of [-half - 0.1, half + 0.1]) {
      for (let k = 0; k < 4; k++) {
        const q0 = from + ((landing - from) * k) / 4, q1 = from + ((landing - from) * (k + 1)) / 4;
        const y0 = lerp(g0, L.deck, k / 4), y1 = lerp(g0, L.deck, (k + 1) / 4);
        wall([at(q0, w), at(q1, w)], y0 - 1.2, y1 + 0.7, false);
      }
    }
    // The far end of the landing.
    if (s.side) wall([at(to, -half), at(to, half)], L.deck - 0.2, L.deck + 1.1, false);
  }
  // The deck railing, open where a bridge joins.
  const joins = list.map((s) => s.join.h);
  for (let i = 0; i < N; i++) {
    const p = xz(i, DECK_U), q = xz(i + 1, DECK_U);
    for (const [t0, t1] of railed(i, joins)) wall([lerp2(p, q, t0), lerp2(p, q, t1)], L.deck - 0.2, L.deck + 1.1, false);
  }
  // Entrance hall with its steps, and the round garden.
  const f = hallFloor(ground), g = ground(HALL.x0 - 11, 0), n = Math.max(2, Math.round((f - g) / 0.16));
  wall([[HALL.x0, HALL.z0], [HALL.x1, HALL.z0], [HALL.x1, HALL.z1], [HALL.x0, HALL.z1]], -8, L.deck - 1.5);
  floor([[HALL.x0, f, -15], [HALL.x0 - 8, f, -15], [HALL.x0 - 8, f, 15], [HALL.x0, f, 15]]);
  floor([[HALL.x0 - 8, f, -15], [HALL.x0 - 8 - n * 0.34, g, -15], [HALL.x0 - 8 - n * 0.34, g, 15], [HALL.x0 - 8, f, 15]]);
  const round = Array.from({ length: 16 }, (_, k) => [-143.4 + Math.cos((k / 16) * Math.PI * 2) * 9.5, -2.4 + Math.sin((k / 16) * Math.PI * 2) * 9.5]);
  wall(round, -8, ground(-143.4, -2.4) + 1);
}

export default {
  id: 'stadium',
  surfaces: ['ribs', 'concrete', 'steel', 'panel', 'glass', 'cloth', 'paint', 'stone'],

  near(b, { ground, glass }) {
    const L = levels(ground);
    bowl(b, glass, L);
    field(b, glass, L);
    cloth(b, 6, 7);
    rigging(b);
    catwalk(b);
    ringAndColumns(b, L, ground, 8, 4);
    facade(b, L, true);
    concourse(b, glass, L, ground);
    tunnelFloors(b, L, ground);
    stairs(b, L, ground);
    entrance(b, glass, L, ground);
    forecourt(b, ground);
    walkway(b, ground, true);
    screens(b, L);
  },

  far(b, { ground }) {
    farModel(b, ground);
  },

  solids,

  paint: /* glsl */ `
  int own = int(vInfo.x + 0.5);
  if (own >= 20) {
    vec2 w = max(fwidth(vM), 0.0004);
    vec3 base = lin(vPaint.rgb);
    float wide = max(w.x, w.y);
    vec4 nz = texture2D(uNoise, vM * 0.07), fine = texture2D(uNoise, vM * 0.8);
    if (own == 20) {
      // roof cloth: welded seams, light dirt in the folds; from below the sun shines through
      float seam = band(vM.y / 4.2, 0.0, 0.035, w.y / 4.2);
      float run = texture2D(uNoise, vec2(vM.x * 0.11, vM.y * 0.012)).g;
      vec3 col = base * (0.9 + run * 0.14 + (nz.b - 0.5) * 0.09) * (1.0 - seam * 0.13);
      diffuseColor.rgb = col;
      if (vInfo.w > 127.0) {
        glow += col * vec3(0.95, 0.98, 1.04) * ((1.0 - uNight) * (0.33 + 0.05 * sin(vM.y * 0.09)) + uNight * 0.24);
        gloss = 0.0;
      } else {
        glow += col * uNight * vec3(0.8, 0.86, 1.0) * 0.3;
        gloss = 0.12;
      }
    } else if (own == 21) {
      // seats in yellow and black tiger stripes, with stair aisles and ways out
      float X = vM.x * 15.0, Y = vM.y;
      // height within the tier, 0 at the front row and 1 at the back
      float h = Y < 30.0 ? Y / 22.0 : (Y - 40.0) / 19.0;
      float warp = texture2D(uNoise, vec2(X * 0.004, Y * 0.011)).g - 0.5;
      // slashes that bend half way up, with a little raggedness row by row
      float q = X / 12.5 + abs(h - 0.5) * 1.1 + warp * 0.3 + (hash(vec3(floor(Y), floor(X / 12.5), 5.0)) - 0.5) * 0.05;
      float id = floor(q + 0.5);
      float upward = step(0.5, fract(id * 0.5));
      float taper = mix(h, 1.0 - h, upward);
      float thick = 0.52 * (1.0 - taper * (0.86 + 0.14 * hash(vec3(id, 9.0, 2.0))));
      float black = band(q + thick * 0.5, 0.0, thick, max(fwidth(X) / 12.5, 0.001));
      vec3 col = mix(lin(vec3(0.94, 0.73, 0.12)), lin(vec3(0.12, 0.12, 0.13)), black);
      // single seats close by
      float near = 1.0 - smoothstep(0.02, 0.09, fwidth(vM.x) * 15.0);
      float gap = 1.0 - band(X / 0.55, 0.1, 0.92, fwidth(X) / 0.55);
      col *= 1.0 - gap * 0.45 * near;
      col *= 0.88 + 0.24 * mix(0.5, hash(vec3(floor(X / 0.55), floor(Y), 2.0)), near);
      // the lower part of every step is bare concrete
      float bare = 1.0 - band(Y, 0.16, 0.45, fwidth(Y)) - band(Y, 0.64, 1.0, fwidth(Y));
      col = mix(col, lin(vec3(0.47, 0.46, 0.43)) * (0.9 + 0.2 * nz.g), clamp(bare, 0.0, 1.0) * 0.8);
      // stair aisles between the blocks
      float fw = max(fwidth(vM.x), 0.0005);
      float aisle = band(vM.x, 0.0, 0.075, fw);
      vec3 stair = lin(vec3(0.6, 0.59, 0.55)) * (0.82 + 0.25 * band(Y * 2.0, 0.0, 0.5, fwidth(Y) * 2.0));
      col = mix(col, stair, aisle);
      // dark mouths where people come in, every second block
      float yr = Y < 30.0 ? Y - 13.0 : Y - 46.0;
      float inX = band(vM.x / 2.0 - 0.25, 0.0, 0.085, fw / 2.0);
      float mouth = inX * once(yr, 0.0, 5.0, fwidth(Y));
      float rim = band(vM.x / 2.0 - 0.238, 0.0, 0.11, fw / 2.0) * once(yr, -0.6, 5.7, fwidth(Y));
      col = mix(col, stair, rim);
      col = mix(col, vec3(0.012), mouth);
      diffuseColor.rgb = col;
      gloss = 0.06;
    } else if (own == 22) {
      // the field: running track, grass with mowing stripes, the lines of the game
      vec2 p = vM, a = abs(p);
      float fx = max(fwidth(p.x), 0.001), fy = max(fwidth(p.y), 0.001), f = max(fx, fy);
      float d = length(vec2(p.x, max(a.y - 42.2, 0.0)));
      vec4 grain = texture2D(uNoise, p * 0.6), patchy = texture2D(uNoise, p * 0.035);
      float mow = band(p.y / 11.0, 0.0, 0.5, fy / 11.0);
      vec3 grass = lin(vec3(0.27, 0.44, 0.17)) * (0.84 + 0.28 * mow) * (0.9 + (grain.g - 0.5) * 0.28 + (patchy.g - 0.5) * 0.24);
      vec3 red = lin(vec3(0.63, 0.25, 0.2)) * (0.92 + (grain.r - 0.5) * 0.3 + (patchy.b - 0.5) * 0.14);
      vec3 white = lin(vec3(0.87, 0.87, 0.83));
      vec3 col = grass;
      // ends inside the track: a red border, the high jump fan in the north, javelin run-ups
      float ends = step(54.5, a.y);
      col = mix(col, red, once(d, 33.6, 36.5, f) * ends);
      float fan = once(length(p - vec2(0.0, -57.0)), -1.0, 17.0, f) * once(p.y, -90.0, -57.0, fy);
      col = mix(col, red, fan);
      col = mix(col, red, once(p.x, -2.0, 2.0, fx) * once(p.y, 55.5, 72.0, fy));
      col = mix(col, white, once(a.x, 2.0, 2.08, fx) * once(p.y, 55.5, 72.0, fy));
      // shot circles
      float shot = length(vec2(a.x - 16.0, a.y - 62.0));
      col = mix(col, lin(vec3(0.6, 0.6, 0.58)), once(shot, -1.0, 1.1, f));
      col = mix(col, white, once(shot, 1.1, 1.22, f));
      // long jump run-ups beside the straights
      float jump = once(a.x, 35.0, 36.3, fx) * once(a.y, -1.0, 40.0, fy);
      col = mix(col, red, jump);
      col = mix(col, lin(vec3(0.76, 0.68, 0.5)) * (0.85 + 0.3 * grain.g), once(a.x, 34.6, 36.4, fx) * once(a.y, 6.0, 16.0, fy));
      // eight lanes
      float lanes = once(d, 36.5, 46.3, f);
      col = mix(col, red, lanes);
      float k = (d - 36.5) / 1.22;
      float line = band(k + 0.035, 0.0, 0.07, f / 1.22) * once(d, 36.4, 46.35, f);
      // finish line and the starting marks
      line = max(line, lanes * once(p.y, 33.0, 33.12, fy) * step(p.x, 0.0));
      line = max(line, lanes * once(p.y, -30.0, -29.92, fy) * step(0.0, p.x));
      col = mix(col, white, line);
      // apron outside the track
      vec3 apron = lin(vec3(0.35, 0.43, 0.3)) * (0.9 + (grain.g - 0.5) * 0.24);
      col = mix(col, apron, once(d, 46.45, 200.0, f));
      // football lines
      float t = 0.09;
      float inX = once(a.x, -1.0, 34.0 + t, fx), inY = once(a.y, -1.0, 52.5 + t, fy);
      float m = max(once(a.x, 34.0 - t, 34.0 + t, fx) * inY, once(a.y, 52.5 - t, 52.5 + t, fy) * inX);
      m = max(m, once(p.y, -t, t, fy) * inX);
      float r = length(p);
      m = max(m, once(r, 9.15 - t, 9.15 + t, f));
      m = max(m, once(r, -1.0, 0.25, f));
      m = max(m, once(a.x, 20.16 - t, 20.16 + t, fx) * once(a.y, 36.0, 52.5, fy));
      m = max(m, once(a.y, 36.0 - t, 36.0 + t, fy) * once(a.x, -1.0, 20.16, fx));
      m = max(m, once(a.x, 9.16 - t, 9.16 + t, fx) * once(a.y, 47.0, 52.5, fy));
      m = max(m, once(a.y, 47.0 - t, 47.0 + t, fy) * once(a.x, -1.0, 9.16, fx));
      float spot = length(vec2(p.x, a.y - 41.5));
      m = max(m, once(spot, -1.0, 0.22, f));
      m = max(m, once(spot, 9.15 - t, 9.15 + t, f) * step(a.y, 36.0));
      float corner = length(a - vec2(34.0, 52.5));
      m = max(m, once(corner, 1.0 - t, 1.0 + t, f) * step(a.x, 34.0) * step(a.y, 52.5));
      col = mix(col, white, m);
      diffuseColor.rgb = col;
      // floodlights keep the field bright after dark
      glow += col * uNight * 0.85;
      gloss = 0.0;
    } else if (own == 23) {
      // aluminium slats; after dark slow waves of coloured light run along them
      float s = vM.x / 0.46, sw = w.x / 0.46;
      float blade = vInfo.w > 127.0 ? 1.0 : band(s, 0.0, 0.6, sw);
      float far = smoothstep(0.35, 1.2, sw);
      float tone = mix(hash(vec3(floor(s), 4.0, 2.0)), 0.5, far);
      float joint = band(vM.y / 5.2, 0.0, 0.012, w.y / 5.2);
      diffuseColor.rgb = base * (0.45 + 0.55 * blade) * (0.93 + tone * 0.12 + (nz.g - 0.5) * 0.1) * (1.0 - joint * 0.35);
      gloss = 0.3 * blade;
      float k = fract(vM.x / 260.0 + sin(vM.y * 0.11 + vM.x * 0.021) * 0.07 - uTime * 0.018) * 4.0;
      vec3 c0 = vec3(0.75, 0.04, 0.05), c1 = vec3(0.62, 0.6, 0.56), c2 = vec3(0.03, 0.09, 0.62), c3 = vec3(0.9, 0.55, 0.02);
      float f = smoothstep(0.7, 1.0, fract(k));
      vec3 led = k < 1.0 ? mix(c0, c1, f) : k < 2.0 ? mix(c1, c2, f) : k < 3.0 ? mix(c2, c3, f) : mix(c3, c0, f);
      float along = vInfo.w > 127.0 ? 0.75 : 0.12 + 0.3 * (1.0 - blade);
      glow += led * uNight * along * (0.8 + 0.2 * sin(vM.y * 0.5 + vM.x * 0.07));
    } else if (own == 24) {
      // floodlights: rows of lenses, blazing at night
      vec2 g = vM / vec2(0.5, 0.45);
      float lens = 1.0 - smoothstep(0.26, 0.42, length(fract(g) - 0.5));
      lens = mix(lens, 0.45, smoothstep(0.2, 0.7, max(w.x / 0.5, w.y / 0.45)));
      diffuseColor.rgb = base * (0.25 + 0.6 * lens);
      glow += vec3(1.0, 0.96, 0.86) * uNight * (0.6 + 3.4 * lens);
      gloss = 0.2;
    } else if (own == 25) {
      // video screen: a score board
      vec2 p = vM;
      vec3 col = vec3(0.012, 0.03, 0.09) + vec3(0.0, 0.02, 0.05) * (p.y / 6.6);
      float head = once(p.y, 5.0, 6.2, w.y) * once(p.x, 0.6, 19.4, w.x);
      col = mix(col, vec3(0.75, 0.5, 0.02), head);
      col = mix(col, vec3(0.02), head * band(p.x / 0.8, 0.0, 0.62, w.x / 0.8) * once(p.y, 5.25, 5.95, w.y) * once(p.x, 5.0, 15.0, w.x));
      // two teams and two big noughts
      for (int i = 0; i < 2; i++) {
        float cx = i == 0 ? 7.4 : 12.6;
        vec2 q = abs(p - vec2(cx, 2.7));
        float zero = once(q.x, -1.0, 1.1, w.x) * once(q.y, -1.0, 1.7, w.y) * (1.0 - once(q.x, -1.0, 0.5, w.x) * once(q.y, -1.0, 1.05, w.y));
        col = mix(col, vec3(0.8), zero);
        float fx = i == 0 ? 2.9 : 17.1;
        vec2 e = abs(p - vec2(fx, 3.0));
        col = mix(col, i == 0 ? vec3(0.7, 0.42, 0.01) : vec3(0.5, 0.03, 0.03), once(e.x, -1.0, 1.7, w.x) * once(e.y, -1.0, 1.1, w.y));
        col = mix(col, vec3(0.6), once(e.x, -1.0, 1.7, w.x) * once(p.y, 0.8, 1.35, w.y) * band(p.x / 0.5, 0.0, 0.7, w.x / 0.5));
      }
      col = mix(col, vec3(0.8), once(abs(p.x - 10.0), -1.0, 0.5, w.x) * once(abs(p.y - 2.7), -1.0, 0.18, w.y));
      vec2 dot_ = fract(p / 0.12) - 0.5;
      col *= mix(0.6 + 0.8 * (1.0 - smoothstep(0.3, 0.5, length(dot_))), 1.0, smoothstep(0.2, 0.7, wide / 0.12));
      diffuseColor.rgb = col * 0.25;
      glow += col * (0.55 + uNight * 0.55);
      gloss = 0.1;
    } else if (own == 26) {
      // glass walls in steel frames, warm light inside after dark
      vec2 g = vM / vec2(1.5, 3.4), gw = w / vec2(1.5, 3.4);
      float far = smoothstep(0.35, 1.0, max(gw.x, gw.y));
      float frame = 1.0 - band(g.x, 0.045, 1.0, gw.x) * band(g.y, 0.05, 1.0, gw.y);
      float room = mix(hash(vec3(floor(g), 7.0)), 0.5, far);
      vec3 pane = base * (0.6 + 0.3 * mix(hash(vec3(floor(g), 1.0)), 0.5, far));
      diffuseColor.rgb = mix(pane, lin(vec3(0.62, 0.65, 0.66)), frame);
      gloss = 0.75 * (1.0 - frame) + 0.2 * frame;
      glow += (1.0 - frame) * uNight * vec3(1.0, 0.82, 0.56) * (0.13 + 0.05 * room + 0.1 * (1.0 - fract(g.y)));
    } else if (own == 27) {
      // back of the upper stand: floor slabs, posts and dark openings between them
      float fy = vM.y / 4.1, fx = vM.x / 5.6, wy = w.y / 4.1, wx = w.x / 5.6;
      float open = band(fy, 0.22, 0.82, wy) * band(fx, 0.09, 1.0, wx);
      float rail = band(fy, 0.22, 0.27, wy) + band(fy, 0.46, 0.49, wy);
      vec3 col = base * (0.84 + 0.24 * texture2D(uNoise, vec2(vM.x * 0.13, vM.y * 0.02)).g);
      vec3 hole = vec3(0.028, 0.032, 0.036) * (0.7 + 0.6 * band(fx * 3.0, 0.0, 0.5, wx * 3.0));
      diffuseColor.rgb = mix(col, mix(hole, col * 0.8, clamp(rail, 0.0, 1.0)), open);
      glow += open * uNight * vec3(1.0, 0.82, 0.55) * 0.09 * step(0.35, hash(vec3(floor(fx), floor(fy), 3.0)));
    }
  }
  `,
};
