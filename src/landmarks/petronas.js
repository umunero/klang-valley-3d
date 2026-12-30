// Petronas Twin Towers, 452 m. Origin between the two towers, positions from OpenStreetMap.
// Each tower: an eight-pointed star with round lobes, stepping in five times under a steel
// pinnacle. Two round side towers, a two-storey skybridge on a two-legged arch.

import { KIND } from '../world/build.js';

// own surfaces, see paint below
const WALL = 20, METAL = 21, CURTAIN = 22;

const STEEL = 0xb3babd, STEEL_FLAT = 0x9fa7aa, TRIM = 0xbcc1c2, DARK = 0x4a5254;
const GRANITE = 0xa59a8f, GRANITE_DARK = 0x6f6963, STONE = 0x9b958b, GLASS = 0x2e4446;

const RAD = Math.PI / 180;
const TURN = -3; // the star points stand a little off north, degrees
const LOBBY = 22, FLOOR = 4.25; // the four tall floors at the bottom, then all floors alike
const LOBE = 6; // flat pieces per round lobe

// floor: the height of the entrance floor. open: directions (degrees) not covered by the mall.
// way: the star point with the main entrance, on the side away from the other buildings.
const TOWERS = [
  { x: -40.9, z: 34.6, floor: 0.6, steps: 7, open: [120, 265], way: TURN + 180 },
  { x: 40.5, z: -34.8, floor: -0.15, steps: 5, open: [195, 325], way: TURN + 270 },
];
const SIDES = [
  { x: -65.5, z: -0.7, tower: 0, floor: -0.3, steps: 6 },
  { x: 8.1, z: -63.3, tower: 1, floor: -0.7, steps: 3 },
];

// The steps of a tower: from y0 to y1, R to the star points, M to the lobes, top: how far it leans in.
const TIERS = [
  { y0: LOBBY, y1: 240, R: 29, M: 27.4, top: 1 },
  { y0: 241, y1: 295, R: 27, M: 25.2, top: 0.962 },
  { y0: 296, y1: 325, R: 24.2, M: 22.5, top: 0.955 },
  { y0: 326, y1: 355, R: 19.2, M: 17.55, top: 0.94 },
  { y0: 356, y1: 370, R: 12.9, M: 11.9, top: 0.91 },
];

// The floor plan around (0, 0): two squares turned against each other, a round lobe in each of the
// eight inner corners. n pieces per lobe. Returns corner points, and for every side between two of
// them its directions at both ends, whether it is round, and the metres walked so far.
function plan(R, M, n) {
  const pts = [], round = [], centres = [];
  const a = R * 0.8306, side = R * 0.157; // where the lobe leaves the edge of the square
  const c = (M * M - a * a - side * side) / (2 * (M - a)), r = M - c;
  const half = Math.atan2(side, a - c);
  for (let k = 0; k < 8; k++) {
    const f = (TURN + 22.5 - 45 * k) * RAD, cf = Math.cos(f), sf = Math.sin(f);
    const tip = f + 22.5 * RAD;
    pts.push([R * Math.cos(tip), R * Math.sin(tip)]);
    round.push(false);
    centres.push(null);
    for (let i = 0; i <= n; i++) {
      const q = half - (2 * half * i) / n;
      const u = c + r * Math.cos(q), v = r * Math.sin(q);
      pts.push([u * cf - v * sf, u * sf + v * cf]);
      round.push(i < n);
      centres.push([c * cf, c * sf]);
    }
  }
  const normals = [], along = [0];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    along.push(along[i] + l);
    if (round[i]) {
      const o = centres[i];
      normals.push([p, q].map((t) => [(t[0] - o[0]) / r, 0, (t[1] - o[1]) / r]));
    } else {
      const flat = [-(q[1] - p[1]) / l, 0, (q[0] - p[0]) / l];
      normals.push([flat, flat]);
    }
  }
  return { pts, round, normals, along, R, M, n };
}

// A round plan for the side towers, with the same fields.
function circle(r, n) {
  const pts = [], round = [], normals = [], along = [0];
  const at = (i) => [Math.cos((-i / n) * Math.PI * 2), Math.sin((-i / n) * Math.PI * 2)];
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1);
    pts.push([a[0] * r, a[1] * r]);
    round.push(true);
    normals.push([[a[0], 0, a[1]], [b[0], 0, b[1]]]);
    along.push(along[i] + (Math.PI * 2 * r) / n);
  }
  return { pts, round, normals, along, R: r, M: r, n };
}

// One band of wall all round a plan: from (scale s0, height y0) to (s1, y1). Going up or inwards
// makes it face outwards. look(round) sets the colour.
function ring(b, c, P, s0, y0, s1, y1, look) {
  const n = P.pts.length;
  const upright = Math.abs(y1 - y0) > Math.abs(s1 - s0) * P.R * 2.5;
  for (let i = 0; i < n; i++) {
    const p = P.pts[i], q = P.pts[(i + 1) % n];
    const at = (t, s, y) => [c.x + t[0] * s, y, c.z + t[1] * s];
    const [na, nb] = P.normals[i];
    look(P.round[i]);
    const u0 = P.along[i], u1 = P.along[i + 1];
    b.face(
      [at(p, s0, y0), at(q, s0, y0), at(q, s1, y1), at(p, s1, y1)],
      upright ? [na, nb, nb, na] : null,
      [[u0, y0], [u1, y0], [u1, y1], [u0, y1]],
    );
  }
}

// Several bands after each other: rows of [metres outside the plan, height].
function profile(b, c, P, rows, look) {
  for (let i = 1; i < rows.length; i++) {
    const [o0, y0] = rows[i - 1], [o1, y1] = rows[i];
    ring(b, c, P, 1 + o0 / P.R, y0, 1 + o1 / P.R, y1, look);
  }
}

const one = (b, hex, kind, light) => () => b.use(hex, kind, light);
const skinLook = (b) => (round) => b.use(round ? STEEL : STEEL_FLAT, WALL);

// ---------- one tower above the lobby ----------

function shaft(b, c, n, rich) {
  const plans = TIERS.map((t) => plan(t.R, t.M, n));
  const metal = one(b, TRIM, METAL);
  TIERS.forEach((t, k) => {
    const P = plans[k], last = k === TIERS.length - 1;
    ring(b, c, P, 1, t.y0, t.top, t.y1, skinLook(b));
    // The ledge on top of the step, with a bright steel rim.
    const s = t.top, o = (m) => s + m / t.R;
    const next = last ? null : plans[k + 1];
    const inner = next ? (next.R / t.R) * 0.99 : 0.55;
    if (!rich) {
      ring(b, c, P, s, t.y1, inner, t.y1 + 1, metal);
      return;
    }
    ring(b, c, P, o(0), t.y1 - 1.4, o(0.75), t.y1 - 0.7, metal);
    ring(b, c, P, o(0.75), t.y1 - 0.7, o(0.75), t.y1 + 0.5, metal);
    ring(b, c, P, o(0.75), t.y1 + 0.5, o(-0.1), t.y1 + 1, metal);
    ring(b, c, P, o(-0.1), t.y1 + 1, inner, t.y1 + 1, one(b, DARK, KIND.plain));
    crown(b, c, P, o(0.35), t.y1 + 0.6, last ? 9 : 4.6 - k * 0.3, last ? 2.2 : 0.5);
  });
}

// Small steel points standing on a ledge, at the star points and the lobes.
function crown(b, c, P, s, y, high, lean) {
  const per = P.pts.length / 8;
  b.use(TRIM, METAL);
  for (let k = 0; k < 8; k++) {
    for (const [i, h, w] of [[k * per, high, 0.55], [k * per + 1 + P.n / 2, high * 0.65, 0.4]]) {
      const [x, z] = P.pts[i], tip = s - lean / P.R;
      b.tube([c.x + x * s, y, c.z + z * s], [c.x + x * tip, y + h, c.z + z * tip], w, 0.06, 4, false);
    }
  }
}

// The steel cone of rings, the ring ball and the mast.
function pinnacle(b, c, rich) {
  const at = (y) => [c.x, y, c.z];
  // radius of the cone at a height
  const R = [[371, 8], [380, 7], [390, 5.2], [400, 3.6], [410, 2.3]];
  const wide = (y) => {
    const i = Math.max(1, R.findIndex((r) => r[0] >= y));
    const [a, ra] = R[i - 1], [z, rz] = R[i];
    return ra + ((rz - ra) * (y - a)) / (z - a);
  };
  if (rich) {
    b.use(0x565f63, METAL);
    for (let i = 1; i < R.length; i++) b.tube(at(R[i - 1][0]), at(R[i][0]), R[i - 1][1] * 0.66, R[i][1] * 0.66, 16, false);
    b.use(TRIM, METAL);
    for (let y = 372; y < 409.5; y += 2.15) b.tube(at(y), at(y + 0.85), wide(y), wide(y + 0.85) * 0.95, 18, true);
    for (let k = 0; k < 8; k++) {
      const q = (TURN + 45 * k) * RAD;
      for (let i = 1; i < R.length; i++) {
        const p = (j, more) => [c.x + Math.cos(q) * (R[j][1] + more), R[j][0], c.z + Math.sin(q) * (R[j][1] + more)];
        b.beam(p(i - 1, 0.05), p(i, 0.05), 0.28);
      }
    }
    // shaft below the ball
    b.tube(at(409.5), at(421.6), 1.5, 0.85, 12);
    for (const y of [411.5, 415, 418.5]) b.tube(at(y), at(y + 0.45), 2.1 - (y - 411.5) * 0.09, undefined, 16);
    // the ring ball: 14 rings around a core
    b.tube(at(421.6), at(428.4), 0.8, 0.6, 10);
    for (let i = 0; i < 14; i++) {
      const y = 422.15 + (i * 5.7) / 13, r = Math.sqrt(Math.max(0.4, 9.6 - (y - 425) ** 2));
      b.tube(at(y - 0.1), at(y + 0.12), r, r, 18);
    }
    b.tube(at(428.4), at(443), 0.55, 0.32, 8);
    for (const [y, r] of [[428.6, 1.4], [431, 0.95], [436, 0.8], [443, 0.7]]) b.tube(at(y), at(y + 0.3), r, r, 12);
    b.tube(at(443.3), at(451.4), 0.22, 0.08, 6);
  } else {
    // a little darker: the gaps between the rings are not there
    b.use(0x969da0, METAL);
    for (let i = 1; i < R.length; i++) b.tube(at(R[i - 1][0]), at(R[i][0]), R[i - 1][1] * 0.92, R[i][1] * 0.92, 8, false);
    b.use(TRIM, METAL).tube(at(410), at(422), 1.3, 0.9, 5, false);
    b.tube(at(422), at(425), 1.2, 3, 8, false);
    b.tube(at(425), at(428), 3, 1.2, 8, false);
    b.tube(at(428), at(451.4), 0.7, 0.2, 4, false);
  }
  b.use(0xff6a52, KIND.plain, { glow: 1 }).tube(at(451.4), at(451.9), 0.14, 0.1, 6);
}

// ---------- the lobby: four tall floors ----------

function lobby(b, c) {
  const P = plan(29, 27.4, LOBE), F = c.floor;
  const inset = (m) => -29 * 0.14 + m; // metres outside the plan, for the glass line
  const granite = one(b, GRANITE, KIND.tile, { night: 0.25 });
  const steel = one(b, TRIM, KIND.steel, { night: 0.3 });
  // granite skirting, then glass up to the shaft
  profile(b, c, P, [[inset(0.25), F - 1], [inset(0.25), F + 0.55], [inset(0), F + 0.55]], granite);
  profile(b, c, P, [[inset(0), F + 0.55], [inset(0), 19.4]], one(b, GLASS, CURTAIN));
  // a steel rail on the glass behind the columns
  const rail = F + 12.6;
  profile(b, c, P, [[inset(0), rail], [inset(0.35), rail], [inset(0.35), rail + 0.35], [inset(0), rail + 0.35]], steel);
  // canopy all round, with a lit underside
  const edge = 2.2, y = F + 5.2;
  profile(b, c, P, [[inset(0), y], [edge, y]], one(b, 0xd8d5cc, KIND.panel, { night: 0.55 }));
  profile(b, c, P, [[edge, y], [edge, y + 0.45], [inset(0), y + 0.8]], steel);
  // soffit and the deep steel band that carries the shaft
  profile(b, c, P, [[inset(0), 19.4], [0.35, 19.4]], one(b, 0xbdb8ae, KIND.panel, { night: 0.5 }));
  const band = one(b, TRIM, METAL);
  profile(b, c, P, [[0.35, 19.4], [0.35, 20.2], [0.8, 20.5], [0.8, 21.3], [0.35, 21.6], [0.35, 22], [0, 22]], band);
  columns(b, c, F);
  plinth(b, c, plan(29, 27.4, 2), F, c.steps);
  doors(b, c, P, 1 + inset(0) / 29, F);
  porch(b, c, F);
}

// The main entrance: a deep canopy on two thin posts, lamp posts beside it.
const PORCH = { from: 23.5, to: 37, w: 6.5 };

// local a runs across the way in, o out from the middle of the tower
function porchMove(c) {
  const nx = Math.cos(c.way * RAD), nz = Math.sin(c.way * RAD);
  return (a, y, o) => [c.x + nx * o + nz * a, y, c.z + nz * o - nx * a];
}

// Where the two posts and the four lamps stand: [a, o, half width].
const porchPosts = () => {
  const { to, w } = PORCH;
  return [[-w + 0.6, to - 0.8, 0.25], [w - 0.6, to - 0.8, 0.25], ...[-w - 1.6, w + 1.6].flatMap((a) => [[a, to - 4.5, 0.15], [a, to - 0.5, 0.15]])];
};

function porch(b, c, F) {
  b.move = porchMove(c);
  const { from, to, w } = PORCH, y = F + 6.3;
  b.use(0xd8d5cc, KIND.panel, { night: 0.7 }).box(-w, w, y, y + 0.1, from, to, 'y');
  b.use(TRIM, KIND.steel, { night: 0.3 }).box(-w, w, y + 0.1, y + 0.55, from, to, 'xXZY');
  b.box(-w - 0.25, w + 0.25, y - 0.12, y + 0.18, to - 0.1, to + 0.25);
  for (let a = -w + 2.6; a < w; a += 2.6) b.box(a - 0.07, a + 0.07, y - 0.16, y, from, to - 0.1, 'xXyZ');
  for (const a of [-w + 0.6, w - 0.6]) {
    b.tube([a, F - 2.5, to - 0.8], [a, y, to - 0.8], 0.2, 0.2, 10, false);
    b.tube([a, y + 0.5, to - 0.8], [a * 0.7, y + 4.6, from + 4.5], 0.07, 0.07, 5, false);
  }
  for (const [a, o] of porchPosts().slice(2)) {
    b.use(DARK, KIND.steel).tube([a, F - 2.5, o], [a, F + 1, o], 0.11, 0.09, 8, false);
    b.use(0xfff0d0, KIND.plain, { night: 1 }).tube([a, F + 1, o], [a, F + 1.25, o], 0.14, 0.14, 8);
  }
  b.move = null;
}

// Where the sixteen granite columns stand.
function posts() {
  const out = [];
  for (let k = 0; k < 8; k++) {
    for (const [deg, r] of [[TURN + 45 * k, 29 - 1.2], [TURN + 22.5 + 45 * k, 27.4 - 1.15]]) out.push([r * Math.cos(deg * RAD), r * Math.sin(deg * RAD)]);
  }
  return out;
}

function columns(b, c, F) {
  for (const [x, z] of posts()) {
    const at = (y) => [c.x + x, y, c.z + z];
    b.use(GRANITE_DARK, KIND.tile, { night: 0.2 }).tube(at(F - 0.5), at(F + 1.1), 1, 1, 12);
    b.use(GRANITE, KIND.tile, { night: 0.35 }).tube(at(F + 1.1), at(18.6), 0.72, 0.72, 12, false);
    b.use(TRIM, KIND.steel, { night: 0.3 }).tube(at(F + 1.1), at(F + 1.3), 0.84, 0.84, 12, false);
    b.tube(at(18.6), at(19.4), 0.74, 1.05, 12, false);
  }
}

// Broad shallow steps around the foot, down to where the land is.
function plinth(b, c, P, F, n) {
  const rows = [[1.2 + n * 0.36, -4]];
  for (let i = n; i >= 0; i--) rows.push([1.2 + i * 0.36, F - i * 0.16], [1.2 + (i - 1) * 0.36, F - i * 0.16]);
  rows[rows.length - 1] = [-P.R * 0.16, F];
  profile(b, c, P, rows, one(b, STONE, KIND.stone, { night: 0.12 }));
}

// Glass doors in steel frames on the straight stretches of glass that face the open side.
function doors(b, c, P, s, F) {
  for (let i = 0; i < P.pts.length; i++) {
    if (P.round[i]) continue;
    const p = P.pts[i], q = P.pts[(i + 1) % P.pts.length];
    const n = P.normals[i][0], deg = (Math.atan2(n[2], n[0]) / RAD + 360) % 360;
    if (deg < c.open[0] || deg > c.open[1]) continue;
    door(b, c.x + ((p[0] + q[0]) / 2) * s, c.z + ((p[1] + q[1]) / 2) * s, n[0], n[2], F);
  }
}

// A double door at (x, z), looking along (nx, nz).
function door(b, x, z, nx, nz, F) {
  b.move = (a, y, o) => [x + nz * a + nx * o, y, z - nx * a + nz * o];
  b.use(0x1d2b2e, KIND.glass, { night: 0.5 });
  b.face([[-1.9, F, 0.06], [1.9, F, 0.06], [1.9, F + 2.7, 0.06], [-1.9, F + 2.7, 0.06]]);
  b.use(TRIM, KIND.steel, { night: 0.35 });
  for (const a of [-1.9, -0.95, 0, 0.95, 1.9]) b.box(a - 0.06, a + 0.06, F, F + 2.7, 0.02, 0.16, 'xXZY');
  for (const y of [F + 2.7, F + 3.6]) b.box(-2.05, 2.05, y, y + 0.14, 0.02, 0.2, 'xXyYZ');
  for (const a of [-1.08, -0.82, 0.82, 1.08]) b.box(a - 0.03, a + 0.03, F + 0.85, F + 1.65, 0.2, 0.26, 'xXyYZ');
  b.box(-2.05, -1.93, F + 2.84, F + 3.6, 0.02, 0.16, 'xXZ').box(1.93, 2.05, F + 2.84, F + 3.6, 0.02, 0.16, 'xXZ');
  b.use(0xd9d4c8, KIND.plain, { night: 0.8 });
  b.face([[-1.93, F + 2.84, 0.05], [1.93, F + 2.84, 0.05], [1.93, F + 3.6, 0.05], [-1.93, F + 3.6, 0.05]]);
  b.move = null;
}

// Thin round sun shades around the floors just above the lobby.
function shades(b, c) {
  const P = plan(29, 27.4, LOBE);
  const look = one(b, 0xd0d3d2, METAL);
  for (let i = 0; i < 12; i++) {
    const y = LOBBY + FLOOR * (i + 0.78);
    profile(b, c, P, [[0, y], [0.62, y + 0.04], [0.62, y + 0.2], [0, y + 0.3]], look);
  }
}

// ---------- the round side towers ----------

const SIDE_R = 11.4;
const SIDE_STEPS = [[12, 166, SIDE_R], [167, 175.5, 10.2], [176.5, 181.5, 8.4]];

function sideTower(b, c, rich) {
  const n = rich ? 32 : 12, F = c.floor;
  for (const [i, [y0, y1, r]] of SIDE_STEPS.entries()) {
    const P = circle(r, n), next = SIDE_STEPS[i + 1]?.[2] ?? 5.6;
    ring(b, c, P, 1, y0, 1, y1, skinLook(b));
    const metal = one(b, TRIM, METAL);
    if (rich) {
      profile(b, c, P, [[0, y1 - 0.8], [0.55, y1 - 0.4], [0.55, y1 + 0.5], [-0.1, y1 + 1]], metal);
      ring(b, c, P, 1 - 0.1 / r, y1 + 1, (next - 0.2) / r, y1 + 1, one(b, DARK, KIND.plain));
    } else {
      ring(b, c, P, 1, y1, (next - 0.2) / r, y1 + 1, metal);
    }
  }
  const cap = circle(5.6, n);
  ring(b, c, cap, 1, 182.5, 1, 184.4, one(b, TRIM, METAL));
  ring(b, c, cap, 1, 184.4, 0.1, 186, one(b, 0x9aa1a4, METAL));
  const P = circle(SIDE_R, n);
  if (!rich) {
    ring(b, c, P, 1, -3, 1, 12, one(b, GLASS, CURTAIN));
    return;
  }
  profile(b, c, P, [[-0.55, F - 1], [-0.55, F + 0.6], [-0.8, F + 0.6]], one(b, GRANITE, KIND.tile, { night: 0.25 }));
  profile(b, c, P, [[-0.8, F + 0.6], [-0.8, 11]], one(b, GLASS, CURTAIN));
  profile(b, c, P, [[-0.8, F + 5.2], [1.4, F + 5.2], [1.4, F + 5.6], [-0.8, F + 5.9]], one(b, TRIM, KIND.steel, { night: 0.45 }));
  profile(b, c, P, [[-0.8, 11], [0.45, 11], [0.45, 11.9], [0, 12]], one(b, TRIM, METAL));
  // the entrance looks away from the tower
  const t = TOWERS[c.tower], l = Math.hypot(c.x - t.x, c.z - t.z);
  const nx = (c.x - t.x) / l, nz = (c.z - t.z) / l;
  for (let i = 0; i < 14; i++) {
    const q = ((i + 0.5) / 14) * Math.PI * 2;
    if (Math.cos(q) * nx + Math.sin(q) * nz > 0.96) continue; // leave the door free
    const at = (y) => [c.x + Math.cos(q) * 10.9, y, c.z + Math.sin(q) * 10.9];
    b.use(GRANITE, KIND.tile, { night: 0.35 }).tube(at(F - 0.5), at(11), 0.38, 0.38, 10, false);
  }
  for (let i = 0; i < 6; i++) {
    const y = 12 + FLOOR * (i + 0.78);
    profile(b, c, P, [[0, y], [0.5, y + 0.04], [0.5, y + 0.2], [0, y + 0.3]], one(b, 0xd0d3d2, METAL));
  }
  plinth(b, c, circle(SIDE_R, 24), F, c.steps);
  door(b, c.x + nx * 10.7, c.z + nz * 10.7, nx, nz, F);
}

// The wide neck between a side tower and its tower.
function neckFrame(c) {
  const t = TOWERS[c.tower], l = Math.hypot(t.x - c.x, t.z - c.z);
  const dx = (t.x - c.x) / l, dz = (t.z - c.z) / l;
  return (u, y, v) => [c.x + dx * u - dz * v, y, c.z + dz * u + dx * v];
}

function neck(b, c, rich) {
  b.move = neckFrame(c);
  const u0 = 1, u1 = 24, w = 10.4, F = c.floor;
  // the two flanks, from height y0 to y1, v metres from the middle line
  const flanks = (y0, y1, v) => {
    b.face([[u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v]], null, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
    b.face([[u1, y0, -v], [u0, y0, -v], [u0, y1, -v], [u1, y1, -v]], null, [[u1, y0], [u0, y0], [u0, y1], [u1, y1]]);
  };
  b.use(STEEL_FLAT, WALL);
  flanks(rich ? 12 : -3, 175, w);
  b.use(DARK, KIND.plain).box(u0, u1, 174, 175, -w, w, 'Y');
  if (rich) {
    // lobby like that of the side tower: granite foot, glass, canopy
    b.use(GRANITE, KIND.tile, { night: 0.25 });
    flanks(F - 1, F + 0.58, w - 0.35);
    b.box(u0, u1, F + 0.5, F + 0.58, -w + 0.35, w - 0.35, 'Y');
    b.use(GLASS, CURTAIN);
    flanks(F + 0.58, 11, w - 0.6);
    for (const s of [-1, 1]) {
      b.use(TRIM, KIND.steel, { night: 0.45 }).box(u0, u1, F + 5.23, F + 5.57, s * (w - 0.7), s * (w + 1.2), 'zZyY');
      b.use(TRIM, METAL);
      b.box(u0, u1, 11.03, 11.97, s * (w - 0.7), s * (w + 0.45), 'zZyY');
      b.box(u0, u1, 174, 175.8, s * (w - 0.35), s * (w + 0.35), 'zZYy');
      for (let i = 0; i < 6; i++) {
        const y = 12 + FLOOR * (i + 0.78);
        b.box(u0, u1, y + 0.02, y + 0.22, s * (w - 0.1), s * (w + 0.5), 'zZyY');
      }
      b.use(GRANITE, KIND.tile, { night: 0.35 });
      for (const u of [13.5, 18]) b.tube([u, F - 0.5, s * (w + 0.1)], [u, 11, s * (w + 0.1)], 0.38, 0.38, 10, false);
    }
  }
  b.move = null;
}

// ---------- skybridge ----------

// local x runs along the bridge from its middle towards tower 1, z across it
const BRIDGE = { x: -0.1, z: 2.2, dx: -0.761, dz: 0.649, wall: 27.6 }; // wall: metres from the middle to each tower
const bridgeMove = (x, y, z) => [BRIDGE.x + BRIDGE.dx * x - BRIDGE.dz * z, y, BRIDGE.z + BRIDGE.dz * x + BRIDGE.dx * z];

function bridge(b, rich) {
  b.move = bridgeMove;
  const L = 31, W = 2.75, night = { night: 0.3 };
  const glassRow = (y0, y1, w) => {
    b.use(GLASS, CURTAIN);
    b.face([[-L, y0, w], [L, y0, w], [L, y1, w], [-L, y1, w]]);
    b.face([[L, y0, -w], [-L, y0, -w], [-L, y1, -w], [L, y1, -w]]);
  };
  const slab = (y0, y1, w) => b.use(TRIM, METAL).box(-L, L, y0, y1, -w, w, 'zZyY');
  slab(170.3, 171.4, W);
  glassRow(171.4, 174.2, W - 0.25);
  slab(174.2, 175.3, W);
  glassRow(175.3, 178.3, W - 0.25);
  slab(178.3, 179.1, W + 0.1);
  if (!rich) {
    b.use(STEEL_FLAT, METAL, night).box(-L, L, 179.1, 180, -W + 0.6, W - 0.6, 'zZY');
  } else {
    // keel below, curved roof above
    b.use(0x8f969a, METAL);
    b.face([[-L, 169.7, 1.5], [L, 169.7, 1.5], [L, 170.3, W], [-L, 170.3, W]]);
    b.face([[L, 169.7, -1.5], [-L, 169.7, -1.5], [-L, 170.3, -W], [L, 170.3, -W]]);
    b.face([[-L, 169.7, -1.5], [L, 169.7, -1.5], [L, 169.7, 1.5], [-L, 169.7, 1.5]]);
    b.use(STEEL_FLAT, METAL);
    const roof = [[W + 0.1, 179.1], [1.9, 179.75], [0, 180], [-1.9, 179.75], [-W - 0.1, 179.1]];
    for (let i = 1; i < roof.length; i++) {
      const [z0, y0] = roof[i - 1], [z1, y1] = roof[i];
      b.face([[-L, y0, z0], [L, y0, z0], [L, y1, z1], [-L, y1, z1]]);
    }
    b.use(TRIM, METAL);
    for (let x = -28; x <= 28; x += 3.5) {
      for (const s of [-1, 1]) b.box(x - 0.09, x + 0.09, 171.4, 178.3, s * (W - 0.3), s * (W + 0.02), 'xXzZ');
      b.box(x - 0.12, x + 0.12, 169.62, 169.75, -1.5, 1.5, 'xXy');
    }
    // wider porches where it meets the towers
    for (const s of [-1, 1]) {
      const x0 = s * (BRIDGE.wall - 2.4), x1 = s * (BRIDGE.wall + 2.5);
      b.use(TRIM, METAL).box(x0, x1, 169.4, 171.5, -W - 0.7, W + 0.7);
      b.box(x0, x1, 178.2, 180.4, -W - 0.7, W + 0.7);
      b.box(x0, x1, 174.2, 175.3, -W - 0.35, W + 0.35, 'xXzZyY');
      for (const z of [-W - 0.45, -1.1, 1.1, W + 0.45]) b.box(x0 + s * 0.1, x0 + s * 0.5, 171.5, 178.2, z - 0.14, z + 0.14, 'xXzZ');
    }
  }
  // the arch: two round legs from the middle down to both towers at level 29
  const sides = rich ? 14 : 5;
  b.use(TRIM, METAL);
  for (const s of [-1, 1]) {
    const w = BRIDGE.wall;
    b.tube([s * (w - 0.95), 121, 0], [s * 0.9, 167.6, 0], 0.72, 0.72, sides, false);
    if (rich) {
      // the socket it stands in, on a bracket in the tower wall
      b.tube([s * (w + 0.3), 118, 0], [s * (w - 1.25), 121.6, 0], 1.25, 0.95, 14);
      b.box(s * (w - 1.3), s * (w + 1.5), 115.8, 119.2, -1.3, 1.3);
    }
  }
  if (rich) {
    b.tube([0, 166.6, 0], [0, 168.7, 0], 1.5, 1.5, 16);
    b.tube([0, 168.7, 0], [0, 169.7, 0], 0.7, 0.9, 12);
    for (const s of [-1, 1]) b.tube([s * 0.7, 167.3, 0], [s * 7, 169.7, 0], 0.3, 0.3, 8, false);
  } else {
    b.tube([0, 166.6, 0], [0, 169.7, 0], 1.2, 1.2, 6, false);
  }
  b.move = null;
}

// ---------- people ----------

// Corners of a plan, m metres outside it.
const corners = (c, P, m) => P.pts.map(([x, z]) => [c.x + x * (1 + m / P.R), c.z + z * (1 + m / P.R)]);

// Floor of the steps as one slope all round, and the flat landing inside.
function walk(floor, c, P, F, n, inner) {
  const out = corners(c, P, 1.2 + n * 0.36), mid = corners(c, P, 1.2), back = corners(c, P, inner);
  const low = F - (n + 0.5) * 0.16;
  for (let i = 0; i < P.pts.length; i++) {
    const j = (i + 1) % P.pts.length;
    floor([[out[i][0], low, out[i][1]], [out[j][0], low, out[j][1]], [mid[j][0], F, mid[j][1]], [mid[i][0], F, mid[i][1]]]);
    floor([[mid[i][0], F, mid[i][1]], [mid[j][0], F, mid[j][1]], [back[j][0], F, back[j][1]], [back[i][0], F, back[i][1]]]);
  }
}

export default {
  id: 'petronas',
  surfaces: ['tile', 'steel', 'panel', 'glass', 'stone'],

  near(b) {
    for (const c of TOWERS) {
      lobby(b, c);
      shades(b, c);
      shaft(b, c, LOBE, true);
      pinnacle(b, c, true);
    }
    for (const c of SIDES) {
      sideTower(b, c, true);
      neck(b, c, true);
    }
    bridge(b, true);
  },

  far(b) {
    for (const c of TOWERS) {
      const P = plan(29, 27.4, 2);
      ring(b, c, P, 1, -3, 1, 19.4, one(b, 0x596563, CURTAIN)); // lighter: stands in for the columns too
      ring(b, c, P, 1, 19.4, 1, LOBBY, one(b, TRIM, METAL));
      shaft(b, c, 2, false);
      pinnacle(b, c, false);
    }
    for (const c of SIDES) {
      sideTower(b, c, false);
      neck(b, c, false);
    }
    bridge(b, false);
  },

  solids({ wall, floor }) {
    const P = plan(29, 27.4, 2);
    for (const c of TOWERS) {
      wall(corners(c, P, -29 * 0.14 + 0.25), -4, 40);
      for (const [x, z] of posts()) {
        const r = 0.85;
        wall([[c.x + x - r, c.z + z], [c.x + x, c.z + z - r], [c.x + x + r, c.z + z], [c.x + x, c.z + z + r]], -4, 18);
      }
      walk(floor, c, P, c.floor, c.steps, -29 * 0.15);
      const m = porchMove(c), at = (a, o) => [m(a, 0, o)[0], m(a, 0, o)[2]];
      for (const [a, o, r] of porchPosts()) wall([at(a - r, o), at(a, o - r), at(a + r, o), at(a, o + r)], -4, 3);
    }
    for (const c of SIDES) {
      const S = circle(SIDE_R, 20);
      wall(corners(c, S, -0.4), -4, 40);
      walk(floor, c, S, c.floor, c.steps, -1);
      const m = neckFrame(c);
      wall([[1, -10.4], [24, -10.4], [24, 10.4], [1, 10.4]].map(([u, v]) => [m(u, 0, v)[0], m(u, 0, v)[2]]), -4, 40);
    }
  },

  paintTop: /* glsl */ `
  // Bright upright streaks where the round steel throws the sun at the viewer.
  float petronasGlint(vec3 n, vec3 dir, vec3 sun) {
    vec2 r = reflect(dir, n).xz, s = sun.xz;
    float g = dot(r, s) / max(length(r) * length(s), 1e-4);
    return pow(max(g, 0.0), 14.0) * (1.0 - uNight);
  }
  // Floodlights stand on the ground and on every step of the tower.
  float petronasFlood(float y) {
    float base = y < 240.0 ? 0.0 : y < 295.0 ? 241.0 : y < 325.0 ? 296.0 : y < 355.0 ? 326.0 : y < 370.0 ? 356.0 : 371.0;
    return 0.72 + 0.7 * exp(-max(y - base, 0.0) / 16.0) + 0.5 * smoothstep(300.0, 380.0, y);
  }
  `,

  paint: /* glsl */ `
  int own = int(vInfo.x + 0.5);
  if (own >= 20 && own <= 22) {
    vec2 w = max(fwidth(vM), 0.0004);
    vec3 metal = lin(vPaint.rgb);
    vec3 dir = normalize(vFar);
    vec3 nw = normalize(transpose(mat3(viewMatrix)) * normalize(vNormal));
    float glint = petronasGlint(nw, dir, uSun);
    float flood = petronasFlood(at.y);
    vec3 cold = vec3(0.80, 0.90, 1.0);
    float brush = texture2D(uNoise, vec2(vM.x * 0.23, vM.y * 0.011)).g;
    // stainless steel mirrors bright and dull parts of the surroundings in upright streaks
    vec2 seen2 = reflect(dir, nw).xz;
    float sheen = 0.68 + 0.64 * texture2D(uNoise, seen2 / max(length(seen2), 1e-3) * 0.62 + 0.13).a;
    if (own == 20) {
      // one floor: steel spandrel, sun shade, green-grey glass, a second shade, steel head
      float fl = (vM.y - 22.0) / 4.25, wf = w.y / 4.25;
      float u = vM.x / 1.45, wu = w.x / 1.45;
      float far = smoothstep(0.4, 1.3, max(wf, wu));
      float glass = band(fl, 0.44, 0.955, wf);
      float tube = band(fl, 0.375, 0.445, wf) + band(fl, 0.765, 0.825, wf);
      float under = band(fl, 0.32, 0.375, wf) + band(fl, 0.70, 0.765, wf);
      float post = band(u, 0.0, 0.07, wu) * glass;
      float seam = band(u, 0.0, 0.022, wu) * (1.0 - glass);
      float r = mix(hash(vec3(floor(u), floor(fl), 3.0)), 0.5, far);
      // every few floors a plant floor with slats, as on the real tower
      float plant = step(abs(mod(floor(fl) + 2.0, 37.0) - 1.0), 0.5);
      vec3 steel = metal * sheen * (0.94 + 0.08 * brush + (r - 0.5) * 0.10) * (1.0 - 0.35 * seam);
      vec3 pane = lin(vec3(0.19, 0.26, 0.24)) * (0.75 + 0.55 * r);
      float open = glass * (1.0 - post) * (1.0 - tube) * (1.0 - plant);
      vec3 col = mix(steel, pane, open);
      col = mix(col, metal * sheen * 1.18, tube);
      col *= 1.0 - under * 0.42;
      col *= 1.0 - plant * glass * 0.45 * band(vM.y / 0.45, 0.0, 0.5, w.y / 0.45);
      diffuseColor.rgb = col;
      gloss = mix(0.52, 0.56, open);
      glow += metal * glint * (1.0 - open * 0.7) * (0.30 + 0.5 * tube) * (0.9 + 0.2 * brush);
      // night: steel washed cold white, many windows lit
      vec2 room = vec2(floor(vM.x / 5.8), floor(fl));
      float lit = mix(step(hash(vec3(room, 11.0)), 0.2), 0.2, far);
      vec3 lamp = mix(vec3(1.0, 0.90, 0.72), cold, mix(hash(vec3(room, 5.0)), 0.5, far));
      glow += uNight * flood * cold * col * (1.0 - open) * 1.35;
      glow += uNight * open * (lit * lamp * 0.3 + cold * 0.095 * flood);
      glow += uNight * cold * tube * 0.22 * flood;
    } else if (own == 21) {
      float seam = band(vM.x / 1.45, 0.0, 0.025, w.x / 1.45);
      diffuseColor.rgb = metal * sheen * (0.94 + 0.10 * brush) * (1.0 - 0.25 * seam);
      gloss = 0.55;
      glow += metal * glint * 0.42;
      glow += uNight * cold * metal * (flood * 0.95 + 0.3 * smoothstep(365.0, 410.0, at.y));
    } else {
      // tall glass of the lobby and the bridge, on thin steel frames
      vec2 g = vec2(vM.x / 1.8, vM.y / 2.75), gw = w / vec2(1.8, 2.75);
      float frame = max(band(g.x, 0.0, 0.045, gw.x), band(g.y, 0.0, 0.04, gw.y));
      float far = smoothstep(0.35, 1.2, max(gw.x, gw.y));
      float r = mix(hash(vec3(floor(g), 4.0)), 0.5, far);
      vec3 pane = metal * (0.6 + 0.35 * r);
      diffuseColor.rgb = mix(pane, lin(vec3(0.66, 0.69, 0.70)), frame);
      gloss = mix(0.62, 0.4, frame);
      // at night: lit ceilings, floor edges and the columns inside show through; the frames stay dark
      float bridgeUp = step(150.0, vM.y);
      float storey = mix(vM.y / 5.5, (vM.y - 171.4) / 3.9, bridgeUp);
      float sw = w.y / mix(5.5, 3.9, bridgeUp);
      float ceiling = mix(smoothstep(0.45, 0.85, fract(storey)), 0.35, far);
      float slab = band(storey, 0.9, 1.0, sw);
      float inside = band(vM.x / 7.3, 0.0, 0.11, w.x / 7.3) * (1.0 - bridgeUp);
      float warm = (0.045 + 0.34 * ceiling) * (0.65 + 0.7 * r) * (1.0 - 0.8 * slab) * (1.0 - 0.7 * inside);
      glow += uNight * (1.0 - frame) * vec3(1.0, 0.82, 0.55) * warm;
      glow += uNight * frame * cold * 0.035;
    }
  }
  `,
};
