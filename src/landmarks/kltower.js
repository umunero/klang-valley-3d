// KL Tower (Menara Kuala Lumpur), 421 m to the tip, on Bukit Nanas. Origin in the middle of the shaft.
// From the ground up: a forecourt, a round entrance building with a wide star-shaped roof, a ribbed
// concrete shaft, a ring of pointed vaults, the glazed head with its open deck, and a red and white mast.

import { KIND } from '../world/build.js';

// own surfaces, see paint below
const SHAFT = 20, CLAD = 21, GLAZE = 22, VAULT = 23, MAST = 24, LAMP = 25, PAVE = 26, LOBBY = 27, SOFFIT = 28;

const CONCRETE = 0xc0b9aa, WHITE = 0xdedbd2, CREAM = 0xd2ccbb, GOLD = 0xb89d68, GLASS = 0x3a5263;
const SHADE = 0xaaa596, DARK = 0x2a3238, STEEL = 0xaeb4b8, STONE = 0xaaa294, GRANITE = 0x8d867b, RED = 0xa8463b;

const RAD = Math.PI / 180, TURN = Math.PI * 2;
const FLOOR = 2.4; // the entrance floor, above the highest ground under the building
const DOOR = 163 * RAD; // compass direction of the main entrance

// The roof of the entrance building, from OpenStreetMap: three squares turned against each other.
const STAR = [
  [-16, -25.3], [-18.4, -16.6], [-27, -13.8], [-24.6, -5.2], [-30.7, 1.5], [-24.2, 7.8], [-26.2, 16.7], [-17.3, 18.9],
  [-14.6, 27.6], [-5.8, 25], [0.9, 31.2], [7.3, 24.6], [16.2, 26.7], [18.4, 17.7], [27.2, 15], [24.6, 6.3],
  [30.7, -0.4], [24.1, -6.6], [26.1, -15.4], [17.4, -17.6], [14.6, -26.1], [5.9, -23.8], [-0.8, -29.7], [-7.2, -23.5],
];

// Radius of the shaft at different heights. It flares out at the foot.
const PROFILE = [
  [13.4, FLOOR - 1], [12.9, 9], [11.5, 16], [10.3, 23], [9.45, 31], [8.95, 40], [8.7, 55], [8.55, 80],
  [8.3, 160], [8.05, 225], [7.75, 250.5],
];

// A point at compass angle t (0 north, clockwise), r from the middle.
const polar = (t, r, y) => [Math.sin(t) * r, y, -Math.cos(t) * r];
const out = (t) => [Math.sin(t), 0, -Math.cos(t)];

// Turns a round profile, rows of [radius, height] read from the outside bottom upwards.
// units: how many paint panels fit once around.
function lathe(b, rows, sides, units = sides) {
  for (let k = 1; k < rows.length; k++) {
    const [r0, y0] = rows[k - 1], [r1, y1] = rows[k];
    const len = Math.hypot(r1 - r0, y1 - y0);
    const nr = (y1 - y0) / len, ny = (r0 - r1) / len;
    const flat = Math.abs(y1 - y0) < 0.05;
    for (let i = 0; i < sides; i++) {
      const t0 = (i / sides) * TURN, t1 = ((i + 1) / sides) * TURN;
      const n0 = [Math.sin(t0) * nr, ny, -Math.cos(t0) * nr], n1 = [Math.sin(t1) * nr, ny, -Math.cos(t1) * nr];
      const u0 = (i / sides) * units, u1 = ((i + 1) / sides) * units;
      const v0 = flat ? r0 : y0, v1 = flat ? r1 : y1;
      b.face(
        [polar(t1, r0, y0), polar(t0, r0, y0), polar(t0, r1, y1), polar(t1, r1, y1)],
        [n1, n0, n0, n1],
        [[u1, v0], [u0, v0], [u0, v1], [u1, v1]],
      );
    }
  }
}

// Builds with x along the wall and z straight out, at compass angle t.
function turned(b, t, make) {
  const c = Math.cos(t), s = Math.sin(t);
  b.move = (x, y, z) => [s * z - c * x, y, -c * z - s * x];
  make();
  b.move = null;
}

// A triangle that faces towards ref, whatever order its corners came in.
function tri(b, p, q, r, ref, uvs) {
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
  const d = (u[1] * v[2] - u[2] * v[1]) * ref[0] + (u[2] * v[0] - u[0] * v[2]) * ref[1] + (u[0] * v[1] - u[1] * v[0]) * ref[2];
  if (d >= 0) b.face([p, q, r], null, uvs);
  else b.face([p, r, q], null, uvs && [uvs[0], uvs[2], uvs[1]]);
}

// ---------- shaft ----------

function radiusAt(y) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [r0, y0] = PROFILE[i - 1], [r1, y1] = PROFILE[i];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return PROFILE[PROFILE.length - 1][0];
}

const RIBS = 36;
// One rib of the cross section: [share of the rib's width, depth]. The groove comes first.
const RIB = [[0, -0.26], [0.2, -0.26], [0.3, 0], [0.9, 0], [1, -0.26]];

function shaft(b) {
  b.use(CONCRETE, SHAFT);
  for (let k = 1; k < PROFILE.length; k++) {
    const [r0, y0] = PROFILE[k - 1], [r1, y1] = PROFILE[k];
    for (let i = 0; i < RIBS; i++) {
      for (let j = 1; j < RIB.length; j++) {
        const [fa, da] = RIB[j - 1], [fb, db] = RIB[j];
        const ta = ((i + fa) / RIBS) * TURN, tb = ((i + fb) / RIBS) * TURN;
        const smooth = da === db ? [out(tb), out(ta), out(ta), out(tb)] : null;
        b.face(
          [polar(tb, r0 + db, y0), polar(ta, r0 + da, y0), polar(ta, r1 + da, y1), polar(tb, r1 + db, y1)],
          smooth,
          [[tb * 8.5, y0], [ta * 8.5, y0], [ta * 8.5, y1], [tb * 8.5, y1]],
        );
      }
    }
  }
}

// A flat plate on the face of one rib.
function plate(b, t, r0, r1, y0, y1, w) {
  const a = w / 2 / r0;
  b.face([polar(t + a, r0, y0), polar(t - a, r0, y0), polar(t - a, r1, y1), polar(t + a, r1, y1)]);
}

// Small windows of the stairs, one above the other, on two sides.
function windows(b) {
  for (const way of [DOOR, DOOR + Math.PI]) {
    const t = ((Math.round((way / TURN) * RIBS - 0.6) + 0.6) / RIBS) * TURN;
    for (let y = 34; y < 244; y += 8) {
      const r0 = radiusAt(y - 0.25), r1 = radiusAt(y + 1.85);
      b.use(WHITE, KIND.concrete);
      plate(b, t, r0 + 0.05, r1 + 0.05, y - 0.25, y + 1.85, 0.86);
      b.use(DARK, KIND.glass, { night: 0.02 });
      plate(b, t, r0 + 0.09, r1 + 0.09, y, y + 1.6, 0.6);
    }
  }
}

// ---------- vaults under the head ----------

const NICHES = 24;
// Rows of vaults: from y0 to y1, set back to r0 below, reaching out to r1 above.
const TIERS = [
  { y0: 250, y1: 256.5, r0: 7.6, r1: 9.7 },
  { y0: 256.5, y1: 263, r0: 9.5, r1: 11.7 },
  { y0: 263, y1: 269.5, r0: 11.5, r1: 13.9 },
  { y0: 269.5, y1: 276, r0: 13.7, r1: 16.2 },
];

function vaults(b) {
  TIERS.forEach((T, row) => {
    const { y0, y1, r0, r1 } = T;
    const spring = y0 + 1.7, apex = y1 - 0.55, h = apex - spring;
    for (let i = 0; i < NICHES; i++) {
      const a0 = ((i + (row % 2) / 2) / NICHES) * TURN, a1 = a0 + TURN / NICHES, am = (a0 + a1) / 2;
      
      // The pointed arch: from one foot up to the tip and down to the other.
      const arch = [], N2 = 4;
      for (let j = 0; j <= N2 * 2; j++) {
        const s = j <= N2 ? j / N2 : (2 * N2 - j) / N2;
        const t = a0 + ((a1 - a0) * j) / (N2 * 2);
        arch.push({ t, y: spring + h * s ** 0.62 });
      }
      const at = (p, r, lift = 0) => polar(p.t, r, p.y + lift);
      const uv = (p, lift = 0) => [p.t * r1, p.y + lift];
      const back = polar(am, r0, spring + h * 0.45);
      // every face of the hollow looks towards a point in its mouth
      const mouth = polar(am, r1, spring + h * 0.2);
      const to = (p) => [mouth[0] - p[0], mouth[1] - p[1], mouth[2] - p[2]];
      // the inner edge of the gilded rim
      const rim = (p) => ({ t: am + (p.t - am) * 0.84, y: p.y - 0.34 });
      const c0 = polar(a0, r0, y0), c1 = polar(a1, r0, y0);
      const s0 = at(arch[0], r1), s1 = at(arch[N2 * 2], r1);
      b.use(SHADE, VAULT, { tint: 0.8 });
      tri(b, c0, c1, back, to(back));
      b.use(WHITE, VAULT, { tint: 0.55 });
      tri(b, c0, s0, back, to(back));
      tri(b, c1, s1, back, to(back));
      for (let j = 0; j < N2 * 2; j++) {
        const p = arch[j], q = arch[j + 1];
        // the hollow behind the arch
        b.use(j % 2 ? CREAM : SHADE, VAULT, { tint: j % 2 ? 0.95 : 0.7 });
        tri(b, back, at(p, r1), at(q, r1), to(back), [[am * r1, back[1]], uv(p), uv(q)]);
        // the wall above the arch
        b.use(WHITE, VAULT, { tint: 0.3 });
        b.face([at(q, r1), at(p, r1), polar(p.t, r1, y1), polar(q.t, r1, y1)], null,
          [uv(q), uv(p), [p.t * r1, y1], [q.t * r1, y1]]);
        // a gilded rim along the arch
        b.use(GOLD, KIND.gold, { night: 0.55 });
        b.face([at(rim(q), r1 + 0.07), at(rim(p), r1 + 0.07), at(p, r1 + 0.07), at(q, r1 + 0.07)]);
      }
      // a hanging drop between two arches
      const f = a0, tip = polar(f, r1 - 0.05, spring - 1.5);
      const ring = [polar(f, r1 + 0.3, spring), polar(f + 0.3 / r1, r1, spring), polar(f, r1 - 0.3, spring), polar(f - 0.3 / r1, r1, spring)];
      b.use(WHITE, VAULT, { tint: 0.9 });
      for (let j = 0; j < 4; j++) {
        const p = ring[j], q = ring[(j + 1) % 4];
        const mid = [(p[0] + q[0]) / 2 - tip[0], -0.1, (p[2] + q[2]) / 2 - tip[2]];
        tri(b, tip, p, q, mid);
      }
    }
    // the thin ledge each row ends with
    b.use(WHITE, CLAD, { tint: 0.35 });
    lathe(b, [[r1 - 0.2, y1 - 0.18], [r1 + 0.28, y1 - 0.18], [r1 + 0.28, y1 + 0.18], [r1 - 0.35, y1 + 0.18]], 48, 48);
  });
}

// ---------- head ----------

const SIDES = 64;

// A white ring that juts out: from the wall at r0, out to r, back in to r1.
function collar(b, r0, y0, r, y1, r1, glow = 0.22, hex = WHITE) {
  b.use(hex, CLAD, { tint: glow * 0.6 });
  lathe(b, [[r0, y0], [r - 0.15, y0]], SIDES, 72); // underside
  b.use(hex, CLAD, { tint: glow });
  lathe(b, [[r - 0.15, y0], [r, y0 + 0.15], [r, y1 - 0.15], [r - 0.15, y1]], SIDES, 72);
  b.use(hex, CLAD);
  lathe(b, [[r - 0.15, y1], [r1, y1]], SIDES, 72);
  b.use(GOLD, KIND.gold, { night: 0.5 });
  lathe(b, [[r + 0.04, y0 + 0.34], [r + 0.04, y0 + 0.55]], SIDES);
}

// A band of glass, leaning out from r0 to r1, with thin upright fins.
function band(b, r0, y0, r1, y1, panes) {
  b.use(GLASS, GLAZE);
  lathe(b, [[r0, y0], [r1, y1]], SIDES, panes);
  b.use(STEEL, KIND.steel);
  for (let i = 0; i < panes / 2; i++) {
    const t = ((i * 2) / panes) * TURN;
    b.beam(polar(t, r0 + 0.1, y0), polar(t, r1 + 0.1, y1), 0.14, 0.14);
  }
}

// A plain round storey with small square windows.
function storey(b, r, y0, y1, panes, hex = CREAM) {
  b.use(hex, CLAD, { tint: 0.28 });
  lathe(b, [[r, y0], [r, y0 + 1.6]], SIDES, panes);
  b.use(GLASS, GLAZE);
  lathe(b, [[r, y0 + 1.6], [r, y0 + 3.9]], SIDES, panes * 2);
  b.use(hex, CLAD, { tint: 0.18 });
  lathe(b, [[r, y0 + 3.9], [r, y1]], SIDES, panes);
}

// A thin railing round a roof: rail on posts.
function rail(b, r, y, posts, sides = SIDES) {
  b.use(STEEL, KIND.steel);
  lathe(b, [[r - 0.07, y + 1.05], [r + 0.07, y + 1.05], [r + 0.07, y + 1.17], [r - 0.07, y + 1.17], [r - 0.07, y + 1.05]], sides);
  for (let i = 0; i < posts; i++) {
    const t = (i / posts) * TURN;
    b.beam(polar(t, r, y), polar(t, r, y + 1.07), 0.09, 0.09);
  }
}

// A white dish aerial looking out from the roof.
function dish(b, t, r, y, size) {
  b.use(WHITE, KIND.paint);
  const at = polar(t, r, y + size + 0.3), front = polar(t, r + size * 0.45, y + size + 0.3);
  b.tube(at, front, size * 0.3, size, 12, false);
  b.tube(front, at, size, size * 0.3, 12, false);
  b.use(STEEL, KIND.steel);
  b.beam(polar(t, r - 0.2, y), at, 0.16);
}

// Two glass boxes that hang out from the open deck.
function skyBox(b, glass, t) {
  const y = 300, z0 = 21.8, z1 = 26.6;
  turned(b, t, () => {
    b.use(WHITE, KIND.paint, { night: 0.5 });
    for (const x of [-2.1, 2.1]) {
      b.box(x - 0.18, x + 0.18, y - 0.45, y + 0.08, z0, z1);
      b.box(x - 0.14, x + 0.14, y + 3.2, y + 3.48, z0, z1);
      b.box(x - 0.13, x + 0.13, y, y + 3.3, z1 - 0.26, z1);
      b.beam([x, y - 3.2, 22.7], [x, y - 0.3, z1 - 0.5], 0.3);
    }
    b.box(-2.1, 2.1, y - 0.45, y, z1 - 0.3, z1 + 0.06);
    b.box(-2.1, 2.1, y + 3.2, y + 3.48, z1 - 0.3, z1);
    b.box(-2.1, 2.1, y + 3.3, y + 3.4, z0, z1 - 0.3, 'Yy');
  });
  turned(glass, t, () => {
    glass.use(0x2b4652);
    glass.face([[-2, y, z1 - 0.12], [2, y, z1 - 0.12], [2, y + 3.2, z1 - 0.12], [-2, y + 3.2, z1 - 0.12]]);
    for (const x of [-2.04, 2.04]) glass.face([[x, y, z0], [x, y, z1], [x, y + 3.2, z1], [x, y + 3.2, z0]]);
    glass.face([[-2, y + 0.03, z0], [2, y + 0.03, z0], [2, y + 0.03, z1], [-2, y + 0.03, z1]]);
  });
}

function head(b, glass) {
  // collar where the vaults start
  collar(b, 7.6, 249.2, 8.5, 250.2, 7.4, 0.5);
  vaults(b);
  // observation floors
  collar(b, 15.6, 276, 17.1, 277.4, 16.1, 0.55);
  band(b, 16.2, 277.4, 16.8, 281.6, 72);
  collar(b, 16.6, 281.6, 18, 283.3, 17.1, 0.35);
  band(b, 17.2, 283.3, 19.6, 289.6, 80);
  collar(b, 19.3, 289.6, 20.7, 291.2, 19.7, 0.4);
  band(b, 19.8, 291.2, 21.8, 296.4, 88);
  // the widest ring, carrying the open deck
  b.use(WHITE, CLAD, { tint: 0.5 });
  lathe(b, [[21.6, 296.4], [22.75, 297.1]], SIDES, 72);
  b.use(WHITE, CLAD, { tint: 0.22 });
  lathe(b, [[22.75, 297.1], [22.75, 299.7], [22.45, 300]], SIDES, 72);
  b.use(GOLD, KIND.gold, { night: 0.6 });
  lathe(b, [[22.8, 297.35], [22.8, 297.75]], SIDES);
  b.use(DARK, KIND.glass);
  lathe(b, [[22.79, 298.4], [22.79, 299.2]], SIDES);
  b.use(GRANITE, KIND.tile, { night: 0.12 });
  lathe(b, [[22.45, 300], [17, 300]], SIDES);
  rail(b, 22.2, 300, 64);
  glass.use(0x30474f);
  lathe(glass, [[22.2, 300.06], [22.2, 301.04]], SIDES);
  for (const t of [200 * RAD, 20 * RAD]) skyBox(b, glass, t);
  // glazed drum on the deck
  b.use(CREAM, CLAD, { tint: 0.35 });
  lathe(b, [[17.3, 300], [17.3, 300.5]], SIDES, 72);
  band(b, 17.3, 300.5, 17.7, 306.6, 64);
  collar(b, 17.5, 306.6, 19.6, 308.4, 17.2, 0.6);
  b.use(GRANITE, KIND.concrete);
  lathe(b, [[17.2, 308.4], [15.2, 308.8]], SIDES);
  // technical floors, each smaller than the one below
  storey(b, 15.4, 308.8, 314.6, 40);
  collar(b, 15.2, 314.6, 16.5, 315.9, 14.6, 0.35);
  b.use(GRANITE, KIND.concrete);
  lathe(b, [[14.6, 315.9], [11.2, 316.4]], SIDES);
  rail(b, 16.1, 315.9, 40);
  storey(b, 11.2, 316.4, 322.6, 30, WHITE);
  collar(b, 11, 322.6, 12.4, 324, 10.4, 0.45);
  b.use(GRANITE, KIND.concrete);
  lathe(b, [[10.4, 324], [7.4, 324.4]], SIDES);
  rail(b, 12, 324, 30, 32);
  storey(b, 7.5, 324.4, 330.6, 20);
  collar(b, 7.3, 330.6, 8.4, 331.8, 6.9, 0.55);
  b.use(WHITE, CLAD, { tint: 0.2 });
  lathe(b, [[6.9, 331.8], [5.1, 333.6], [5.1, 335.6]], 32, 24);
  b.use(GRANITE, KIND.concrete);
  lathe(b, [[5.1, 335.6], [0, 336]], 32);
  rail(b, 8, 331.8, 20, 32);
  // aerials and boxes on the roofs
  [15, 100, 190, 285].forEach((d, i) => dish(b, d * RAD, 14.6, 315.9, i % 2 ? 0.9 : 1.3));
  [60, 150, 240, 330].forEach((d) => dish(b, d * RAD, 10.4, 324, 0.8));
  // flat aerials and thin rods clipped to the roof railings
  for (const [r, y, n, h] of [[16.1, 316.4, 18, 2.2], [12, 324.4, 12, 2.4], [8, 332.2, 10, 2]]) {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TURN + r;
      b.use(0xc9c7bf, KIND.paint);
      if (i % 3) turned(b, t, () => b.box(-0.22, 0.22, y, y + h, r + 0.06, r + 0.3));
      else b.beam(polar(t, r, y), polar(t, r, y + h + 2.2), 0.13);
    }
  }
  b.use(STEEL, KIND.louver);
  for (let i = 0; i < 8; i++) {
    turned(b, (i / 8) * TURN + 0.4, () => b.box(-1.1, 1.1, 316, 317.7, 12, 13.6));
  }
  b.use(WHITE, KIND.paint);
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * TURN + 0.1;
    b.beam(polar(t, 6.4, 332), polar(t, 6.4, 335.4 + (i % 3)), 0.14);
  }
}

// ---------- mast ----------

const BAND = 86 / 11; // red and white in turn, red at both ends
const paintAt = (y) => (Math.floor((y - 335) / BAND + 0.001) % 2 ? WHITE : RED);
const halfAt = (y) => 3 - ((y - 336) / 40) * 1.7; // half width of the lattice

// The heights where something changes: every few metres and at every colour change.
function cuts(y0, y1, per) {
  const list = [];
  for (let y = y0; y < y1 - 0.01;) {
    const edge = 335 + (Math.floor((y - 335) / BAND + 0.001) + 1) * BAND;
    const next = Math.min(y1, edge, y + BAND / per);
    list.push([y, next]);
    y = next;
  }
  return list;
}

function lamp(b, p, s = 0.55) {
  b.use(0xd24534, LAMP, { tint: 1 });
  b.box(p[0] - s, p[0] + s, p[1] - s, p[1] + s, p[2] - s, p[2] + s);
}

function mast(b) {
  const corner = (i, y) => polar((i / 4) * TURN + 0.4, halfAt(y) * 1.2, y);
  cuts(336, 374, 2).forEach(([y0, y1]) => {
    b.use(paintAt(y0), MAST);
    for (let i = 0; i < 4; i++) {
      b.beam(corner(i, y0), corner(i, y1), 0.36);
      b.beam(corner(i, y0), corner(i + 1, y1), 0.15);
      b.beam(corner(i + 1, y0), corner(i, y1), 0.15);
      b.beam(corner(i, y1), corner(i + 1, y1), 0.18);
    }
    b.tube([0, y0, 0], [0, y1, 0], 0.75, 0.75, 10, false); // ladder and cable shaft
  });
  // two tubes above, thinner and thinner
  for (const [y0, y1, r0, r1] of [[374, 397, 1.15, 0.95], [397, 419, 0.6, 0.34]]) {
    for (const [a, c] of cuts(y0, y1, 1)) {
      b.use(paintAt(a), MAST);
      const at = (y) => r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
      b.tube([0, a, 0], [0, c, 0], at(a), at(c), 12, false);
    }
  }
  // platforms with rails
  for (const [y, r] of [[350, 3.6], [374, 2.6], [397, 1.8], [411, 1.1]]) {
    b.use(STEEL, KIND.steel);
    b.tube([0, y, 0], [0, y + 0.25, 0], r, r, 12);
    rail(b, r - 0.1, y + 0.25, 6, 12);
  }
  // flat aerials in rows around the mast
  b.use(0xc9c7bf, KIND.paint);
  for (const [y, n, r, h] of [[354, 8, 3.2, 3], [364, 8, 2.6, 3], [377.5, 6, 1.7, 3.4], [383, 6, 1.7, 3.4], [400, 4, 1.05, 2.6]]) {
    for (let i = 0; i < n; i++) {
      turned(b, (i / n) * TURN + 0.2, () => b.box(-0.26, 0.26, y, y + h, r - 0.12, r + 0.12));
    }
  }
  b.use(STEEL, KIND.steel);
  b.tube([0, 419, 0], [0, 421, 0], 0.12, 0.04, 6);
  lamp(b, [0, 419.4, 0]);
  for (const [y, r] of [[351.2, 3.7], [375.2, 2.7], [398.2, 1.9]]) {
    for (let i = 0; i < 4; i++) lamp(b, polar((i / 4) * TURN, r, y), 0.4);
  }
}

// ---------- entrance building ----------

const DRUM = 20.6, PLINTH = 27;

function plinth(b, ground) {
  const n = 72;
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * TURN, t1 = ((i + 1) / n) * TURN;
    const p = polar(t0, PLINTH, 0), q = polar(t1, PLINTH, 0);
    const g0 = ground(p[0], p[2]) - 1.5, g1 = ground(q[0], q[2]) - 1.5;
    b.use(STONE, KIND.stone, { night: 0.1 });
    b.face([[q[0], Math.min(g1, FLOOR - 0.5), q[2]], [p[0], Math.min(g0, FLOOR - 0.5), p[2]], [p[0], FLOOR - 0.25, p[2]], [q[0], FLOOR - 0.25, q[2]]],
      null, [[t1 * PLINTH, g1], [t0 * PLINTH, g0], [t0 * PLINTH, FLOOR - 0.25], [t1 * PLINTH, FLOOR - 0.25]]);
    // windows of the floor below, where the ground falls away
    const drop = FLOOR - Math.max(g0, g1) - 1.5;
    if (drop > 2.6 && i % 2 === 0) {
      b.use(DARK, KIND.glass, { night: 0.35 });
      const a = 0.35 / PLINTH, mid = (t0 + t1) / 2;
      b.face([polar(mid + a * 2.5, PLINTH + 0.05, FLOOR - 2.3), polar(mid - a * 2.5, PLINTH + 0.05, FLOOR - 2.3), polar(mid - a * 2.5, PLINTH + 0.05, FLOOR - 0.9), polar(mid + a * 2.5, PLINTH + 0.05, FLOOR - 0.9)]);
    }
  }
  b.use(CREAM, KIND.concrete, { night: 0.1 });
  lathe(b, [[PLINTH, FLOOR - 0.25], [PLINTH + 0.18, FLOOR - 0.25], [PLINTH + 0.18, FLOOR + 0.02], [PLINTH - 0.4, FLOOR + 0.02]], 72);
  b.use(GRANITE, KIND.tile, { night: 0.2 });
  lathe(b, [[PLINTH - 0.4, FLOOR], [DRUM - 0.4, FLOOR]], 72);
  // railing where it is a long way down
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * TURN, t1 = ((i + 1) / n) * TURN, r = PLINTH - 0.15;
    if (!needsRail(ground, (t0 + t1) / 2)) continue;
    b.use(STEEL, KIND.steel);
    b.beam(polar(t0, r, FLOOR + 1.1), polar(t1, r, FLOOR + 1.1), 0.09);
    b.beam(polar(t0, r, FLOOR + 0.55), polar(t1, r, FLOOR + 0.55), 0.05);
    b.beam(polar(t0, r, FLOOR), polar(t0, r, FLOOR + 1.1), 0.07);
  }
}

// Half the opening in the railing at the main stairs, as an angle.
const GAP = Math.asin(7.6 / PLINTH);
const needsRail = (ground, t) => {
  if (Math.abs(Math.atan2(Math.sin(t - DOOR), Math.cos(t - DOOR))) < GAP) return false;
  const p = polar(t, PLINTH + 0.5, 0);
  return ground(p[0], p[2]) < FLOOR - 0.6;
};

// Glass walls, columns and the two roofs.
function hall(b) {
  b.use(GRANITE, KIND.tile, { night: 0.2 });
  lathe(b, [[DRUM + 0.12, FLOOR], [DRUM + 0.12, FLOOR + 0.35], [DRUM, FLOOR + 0.35]], 64);
  b.use(GLASS, LOBBY);
  lathe(b, [[DRUM, FLOOR + 0.35], [DRUM, 7.8]], 64, 80);
  b.use(STEEL, KIND.steel);
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * TURN;
    b.beam(polar(t, DRUM + 0.14, FLOOR + 0.3), polar(t, DRUM + 0.14, 7.8), 0.16, 0.16);
  }
  // round columns under the edge of the roof
  for (let i = 0; i < 24; i++) {
    const t = DOOR + ((i + 0.5) / 24) * TURN;
    if (i === 0 || i === 23) continue; // the doors are here
    const p = polar(t, 24.2, FLOOR), q = polar(t, 24.2, 7.8);
    b.use(WHITE, KIND.concrete, { night: 0.3 });
    b.tube(p, q, 0.42, 0.42, 14, false);
    b.use(GRANITE, KIND.tile, { night: 0.2 });
    b.tube(p, [p[0], FLOOR + 0.3, p[2]], 0.6, 0.6, 14);
    b.tube([q[0], 7.45, q[2]], q, 0.44, 0.7, 14, false);
  }
  // the wide star roof
  const n = STAR.length;
  for (let i = 0; i < n; i++) {
    const p = STAR[i], q = STAR[(i + 1) % n];
    const ip = inward(p, DRUM - 0.3), iq = inward(q, DRUM - 0.3);
    b.use(CREAM, SOFFIT);
    b.face([[ip[0], 7.8, ip[1]], [iq[0], 7.8, iq[1]], [q[0], 7.8, q[1]], [p[0], 7.8, p[1]]], null,
      [[i, DRUM], [i + 1, DRUM], [i + 1, Math.hypot(...q)], [i, Math.hypot(...p)]]);
    // edge: white, gilded line, dark slot, white
    const edge = (y0, y1) => b.face([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], null,
      [[(i + 1) * 4, y0], [i * 4, y0], [i * 4, y1], [(i + 1) * 4, y1]]);
    b.use(WHITE, CLAD, { tint: 0.14 });
    edge(7.8, 8.25);
    b.use(GOLD, KIND.gold, { night: 0.45 });
    edge(8.25, 8.45);
    b.use(WHITE, CLAD, { tint: 0.08 });
    edge(8.45, 9.25);
    b.use(STONE, KIND.concrete);
    const jp = inward(p, 19), jq = inward(q, 19);
    b.face([[p[0], 9.2, p[1]], [q[0], 9.2, q[1]], [jq[0], 9.3, jq[1]], [jp[0], 9.3, jp[1]]]);
  }
  // upper floor and the slope up to the shaft
  b.use(GLASS, LOBBY);
  lathe(b, [[19.2, 9.25], [19.2, 11.4]], 64, 64);
  b.use(WHITE, CLAD, { tint: 0.14 });
  lathe(b, [[19.2, 11.4], [22.4, 11.4], [22.6, 11.6], [22.6, 12.3], [22.2, 12.5]], 64, 48);
  b.use(GOLD, KIND.gold, { night: 0.45 });
  lathe(b, [[22.65, 11.75], [22.65, 11.95]], 64);
  b.use(0x8f9a9a, KIND.ribs, { night: 0.08 });
  lathe(b, [[22.2, 12.5], [11.2, 15.6]], 64, 250);
  b.use(WHITE, KIND.concrete, { night: 0.15 });
  for (let i = 0; i < 24; i++) {
    const t = DOOR + (i / 24) * TURN;
    b.beam(polar(t, 22.3, 12.55), polar(t, 11.5, 15.6), 0.35, 0.25);
  }
  lathe(b, [[11.9, 15.2], [11.9, 16.1], [11.1, 16.3]], 64);
}

// The point on the way from a star corner to the middle, r away from it.
const inward = (p, r) => {
  const l = Math.hypot(...p);
  return [(p[0] / l) * r, (p[1] / l) * r];
};

// Letters five dots wide and seven high, a row of bits each.
const FONT = {
  A: [14, 17, 17, 31, 17, 17, 17], E: [31, 16, 16, 30, 16, 16, 31], K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17], U: [17, 17, 17, 17, 17, 17, 14],
};

function write(b, text, y, z, dot) {
  let x = (-(text.length * 6 - 1) * dot) / 2;
  for (const letter of text) {
    (FONT[letter] ?? []).forEach((bits, row) => {
      for (let c = 0; c < 5; c++) {
        if (!(bits & (16 >> c))) continue;
        let e = c;
        while (e < 4 && bits & (16 >> (e + 1))) e++;
        const x0 = x + c * dot, x1 = x + (e + 1) * dot, y1 = y - row * dot;
        b.face([[x0, y1 - dot, z], [x1, y1 - dot, z], [x1, y1, z], [x0, y1, z]]);
        c = e;
      }
    });
    x += 6 * dot;
  }
}

// The porch with the name, glass doors and the stairs down to the forecourt.
function entrance(b, ground) {
  const foot = polar(DOOR, 32.4, 0), low = Math.min(ground(foot[0], foot[2]), FLOOR - 0.6);
  turned(b, DOOR, () => {
    // porch: two stone piers and the sign across them
    b.use(STONE, KIND.stone, { night: 0.35 });
    for (const x of [-8.4, 7.2]) b.box(x, x + 1.2, FLOOR, 5.9, 20, 26.8);
    b.use(WHITE, CLAD, { tint: 0.12 });
    b.box(-8.6, 8.6, 5.9, 7.75, 20, 27.1);
    b.use(GOLD, KIND.gold, { night: 0.5 });
    b.box(-8.62, 8.62, 5.86, 6.08, 26.9, 27.16);
    b.use(0x23343c, KIND.paint);
    b.face([[-8, 6.25, 27.13], [8, 6.25, 27.13], [8, 7.55, 27.13], [-8, 7.55, 27.13]]);
    b.use(0xe2cf96, LAMP, { tint: 0.22 });
    write(b, 'MENARA KUALA LUMPUR', 7.3, 27.17, 0.114);
    // flat lamps under the porch
    b.use(0xf1e7cf, LAMP, { tint: 0.6 });
    for (let x = -5; x <= 5; x += 2.5) b.box(x - 0.25, x + 0.25, 5.84, 5.9, 23.6, 24.1);
    // the wall with the doors
    b.use(GLASS, LOBBY);
    b.face([[-7.2, FLOOR, 21.3], [7.2, FLOOR, 21.3], [7.2, 5.9, 21.3], [-7.2, 5.9, 21.3]], null,
      [[0, FLOOR], [8, FLOOR], [8, 5.9], [0, 5.9]]);
    b.use(STEEL, KIND.steel);
    for (const x of [-4.6, 0, 4.6]) {
      b.box(x - 1.3, x + 1.3, FLOOR + 2.5, FLOOR + 2.66, 21.3, 21.5);
      for (const e of [-1.3, -0.05, 1.21]) b.box(x + e, x + e + 0.09, FLOOR, FLOOR + 2.5, 21.3, 21.46);
      for (const e of [-0.3, 0.22]) b.box(x + e, x + e + 0.08, FLOOR + 0.85, FLOOR + 1.55, 21.46, 21.56);
    }
    // stairs
    const rise = FLOOR - low, steps = Math.max(3, Math.round(rise / 0.16)), tread = 5.2 / steps;
    for (let i = 0; i < steps; i++) {
      const z = PLINTH + i * tread, y = FLOOR - ((i + 1) * rise) / steps;
      b.use(0xa8a297, KIND.tile, { night: 0.7 });
      b.box(-7, 7, y - 0.3, y, z, z + tread, 'Y');
      b.use(STONE, KIND.concrete, { night: 0.6 });
      b.face([[-7, y, z], [7, y, z], [7, y + rise / steps, z], [-7, y + rise / steps, z]]);
    }
    // side walls of the stairs and hand rails
    for (const x of [-7.7, -0.1, 7.1]) {
      const end = PLINTH + 5.4, side = x !== -0.1;
      if (side) {
        b.use(STONE, KIND.stone, { night: 0.15 });
        const top = [[x, FLOOR + 0.1, PLINTH], [x, low + 0.35, end]], bot = low - 1.5;
        const [a, c] = top;
        b.face([[x, bot, PLINTH], [x, bot, end], c, a]);
        b.face([[x + 0.6, bot, end], [x + 0.6, bot, PLINTH], [x + 0.6, a[1], a[2]], [x + 0.6, c[1], c[2]]]);
        b.face([a, c, [x + 0.6, c[1], c[2]], [x + 0.6, a[1], a[2]]]);
        b.face([[x, bot, end], [x + 0.6, bot, end], [x + 0.6, c[1], end], [x, c[1], end]]);
      }
      const rx = x + (side ? 0.3 : 0);
      b.use(STEEL, KIND.steel);
      b.beam([rx, FLOOR + 1, PLINTH], [rx, low + 1, PLINTH + 5.2], 0.09);
      for (const f of [0, 0.5, 1]) {
        const z = PLINTH + 0.1 + f * 5, y = FLOOR - f * rise;
        b.beam([rx, y - 0.1, z], [rx, y + 1, z], 0.08);
      }
    }
  });
}

// A paved ring that follows the slope of the hill, with lamps.
const KERB = [38.1, 38.5, 0.42]; // the low kerb round its outside: from where to where, and how high
const onHill = (ground) => (t, r, up = 0.1) => {
  const p = polar(t, r, 0);
  return [p[0], ground(p[0], p[2]) + up, p[2]];
};
function forecourt(b, ground) {
  const n = 72, rings = [PLINTH - 0.2, 30, 33, 36, KERB[1]], at = onHill(ground), [r0, r1, up] = KERB;
  for (let i = 0; i < n; i++) {
    const t0 = (i / n) * TURN, t1 = ((i + 1) / n) * TURN;
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1], c = rings[k];
      b.use(k === 3 ? GRANITE : STONE, PAVE, { night: 0.14 });
      b.face([at(t0, a), at(t1, a), at(t1, c), at(t0, c)], null, [[t0 * 33, a], [t1 * 33, a], [t1 * 33, c], [t0 * 33, c]]);
    }
    b.use(CREAM, KIND.concrete);
    b.face([at(t1, r1, -0.4), at(t0, r1, -0.4), at(t0, r1, up), at(t1, r1, up)]);
    b.face([at(t0, r0, 0), at(t1, r0, 0), at(t1, r0, up), at(t0, r0, up)]);
    b.face([at(t1, r1, up), at(t0, r1, up), at(t0, r0, up), at(t1, r0, up)]);
  }
  for (const t of lampAngles()) {
    const p = at(t, 36, 0), y = p[1];
    b.use(0x4a5458, KIND.steel);
    b.tube([p[0], y - 0.3, p[2]], [p[0], y + 0.5, p[2]], 0.22, 0.16, 8);
    b.tube([p[0], y + 0.5, p[2]], [p[0], y + 4.2, p[2]], 0.09, 0.07, 8, false);
    b.tube([p[0], y + 4.62, p[2]], [p[0], y + 4.8, p[2]], 0.34, 0.08, 8);
    b.use(0xf0e2bd, LAMP, { tint: 0.75 });
    b.tube([p[0], y + 4.2, p[2]], [p[0], y + 4.62, p[2]], 0.17, 0.27, 8);
  }
}

// Every 22.5 degrees, none in front of the stairs.
const lampAngles = () => Array.from({ length: 16 }, (_, i) => DOOR + ((i + 0.5) / 16) * TURN);

// ---------- far away ----------

function farTower(b, ground) {
  b.use(CONCRETE, SHAFT);
  lathe(b, [[13.4, FLOOR], [11.3, 16], [9.4, 31], [8.6, 55], [8.45, 100], [8.25, 180], [7.7, 250]], 16, 53);
  // vaults: a pointed zigzag of light and shade on each row
  TIERS.forEach(({ y0, y1, r0, r1 }, row) => {
    for (let i = 0; i < NICHES; i++) {
      const a0 = ((i + (row % 2) / 2) / NICHES) * TURN, a1 = a0 + TURN / NICHES, am = (a0 + a1) / 2;
      const tip = polar(am, r1, y1 - 0.5);
      const c0 = polar(a0, r0, y0), c1 = polar(a1, r0, y0), t0 = polar(a0, r1, y1), t1 = polar(a1, r1, y1);
      b.use(SHADE, VAULT, { tint: 0.6 });
      tri(b, c0, c1, tip, out(am));
      b.use(WHITE, VAULT, { tint: 0.35 });
      tri(b, c0, t0, tip, out(am));
      tri(b, c1, t1, tip, out(am));
      tri(b, t0, t1, tip, out(am));
    }
  });
  const n = 18;
  const ring = (rows, hex, kind, light, units = n) => {
    b.use(hex, kind, light);
    lathe(b, rows, n, units);
  };
  const white = (rows, tint = 0.3) => ring(rows, WHITE, CLAD, { tint }, 72);
  white([[15.6, 276], [17.1, 276], [17.1, 277.4], [16.2, 277.4]], 0.55);
  ring([[16.2, 277.4], [16.8, 281.6]], GLASS, GLAZE, {}, 72);
  white([[16.8, 281.6], [18, 281.6], [18, 283.3], [17.2, 283.3]]);
  ring([[17.2, 283.3], [19.6, 289.6]], GLASS, GLAZE, {}, 80);
  white([[19.6, 289.6], [20.7, 289.6], [20.7, 291.2], [19.8, 291.2]], 0.4);
  ring([[19.8, 291.2], [21.8, 296.4]], GLASS, GLAZE, {}, 88);
  white([[21.8, 296.4], [22.75, 297.1], [22.75, 300], [17.3, 300]], 0.3);
  ring([[17.3, 300], [17.7, 306.6]], GLASS, GLAZE, {}, 64);
  white([[17.7, 306.6], [19.6, 306.6], [19.6, 308.4], [15.4, 308.8]], 0.55);
  // the three small storeys, each with its band of windows
  const small = (r, y0, y1, units) => {
    ring([[r, y0], [r, y0 + 1.6]], CREAM, CLAD, { tint: 0.3 }, units);
    ring([[r, y0 + 1.6], [r, y0 + 3.9]], GLASS, GLAZE, {}, units * 2);
    ring([[r, y0 + 3.9], [r, y1]], CREAM, CLAD, { tint: 0.2 }, units);
  };
  small(15.4, 308.8, 314.6, 40);
  white([[16.5, 314.6], [16.5, 315.9], [11.2, 316.4]]);
  small(11.2, 316.4, 322.6, 30);
  white([[12.4, 322.6], [12.4, 324], [7.5, 324.4]], 0.45);
  small(7.5, 324.4, 330.6, 20);
  white([[7.5, 330.6], [8.4, 331.8], [5.1, 333.6], [5.1, 336], [0, 336]], 0.4);
  // mast
  for (const [a, c] of cuts(336, 421, 1)) {
    b.use(paintAt(a), MAST);
    const r = a < 374 ? halfAt(a) : a < 397 ? 1.1 : 0.55;
    b.tube([0, a, 0], [0, c, 0], r, r, 6, false);
  }
  for (const y of [351, 375, 398, 419.5]) lamp(b, [0, y, 0], y > 400 ? 0.6 : 0.9);
  // entrance building
  b.use(STONE, KIND.stone);
  lathe(b, [[PLINTH, Math.min(-4, ground(PLINTH, 0) - 1)], [PLINTH, FLOOR], [DRUM, FLOOR]], 24);
  b.use(GLASS, LOBBY);
  lathe(b, [[DRUM, FLOOR], [DRUM, 7.8]], 24, 80);
  b.use(WHITE, CLAD, { tint: 0.14 });
  for (let i = 0; i < STAR.length; i++) {
    const p = STAR[i], q = STAR[(i + 1) % STAR.length];
    b.face([[p[0], 7.8, p[1]], [q[0], 7.8, q[1]], [q[0], 9.25, q[1]], [p[0], 9.25, p[1]]]);
    b.face([[p[0], 9.25, p[1]], [q[0], 9.25, q[1]], [0, 9.3, 0]]);
  }
  ring([[19.2, 9.3], [19.2, 11.4]], GLASS, LOBBY, {}, 64);
  white([[19.2, 11.4], [22.6, 11.4], [22.6, 12.5]], 0.14);
  ring([[22.6, 12.5], [11, 15.7]], 0x8f9a9a, KIND.ribs, {}, 250);
}

// ---------- the model ----------

export default {
  id: 'kltower',
  surfaces: ['tile', 'ribs', 'concrete', 'steel', 'louver', 'glass', 'paint', 'stone', 'gold'],

  near(b, { ground, glass }) {
    plinth(b, ground);
    hall(b);
    entrance(b, ground);
    forecourt(b, ground);
    shaft(b);
    windows(b);
    head(b, glass);
    mast(b);
  },

  far(b, { ground }) {
    farTower(b, ground);
  },

  solids({ wall, floor, ground }) {
    // the glass hall (nobody goes in), and the platform around it
    wall(Array.from({ length: 32 }, (_, i) => polar((i / 32) * TURN, DRUM + 0.2, 0)).map((p) => [p[0], p[2]]), FLOOR - 4, FLOOR + 6);
    for (let i = 0; i < 36; i++) {
      const t0 = (i / 36) * TURN, t1 = ((i + 1) / 36) * TURN;
      floor([polar(t0, DRUM, FLOOR), polar(t0, PLINTH, FLOOR), polar(t1, PLINTH, FLOOR), polar(t1, DRUM, FLOOR)]);
    }
    // the kerb round the forecourt: one steps over it
    const at = onHill(ground), [r0, r1, up] = KERB;
    for (let i = 0; i < 72; i++) {
      const t0 = (i / 72) * TURN, t1 = ((i + 1) / 72) * TURN;
      floor([at(t0, r0, up), at(t0, r1, up), at(t1, r1, up), at(t1, r0, up)]);
    }
    // the edge of the platform where it is high above the ground
    for (let i = 0; i < 72; i++) {
      const t0 = (i / 72) * TURN, t1 = ((i + 1) / 72) * TURN;
      if (!needsRail(ground, (t0 + t1) / 2)) continue;
      const p = polar(t0, PLINTH, 0), q = polar(t1, PLINTH, 0);
      wall([[p[0], p[2]], [q[0], q[2]]], Math.min(ground(p[0], p[2]), ground(q[0], q[2])) - 2, FLOOR + 1.1, false);
    }
    // the stairs, one slope, with their side walls
    const c = Math.cos(DOOR), s = Math.sin(DOOR);
    const put = (x, z) => [s * z - c * x, -c * z - s * x];
    const foot = put(0, 32.4), low = Math.min(ground(foot[0], foot[1]), FLOOR - 0.6);
    const corner = (x, z, y) => [put(x, z)[0], y, put(x, z)[1]];
    floor([corner(-7.2, PLINTH - 0.4, FLOOR), corner(-7.2, PLINTH + 5.2, low), corner(7.2, PLINTH + 5.2, low), corner(7.2, PLINTH - 0.4, FLOOR)]);
    for (const x of [-7.4, 7.4]) wall([put(x, PLINTH), put(x, PLINTH + 5.4)], low - 2, FLOOR + 1, false);
    // porch piers and columns
    const square = (x, z, a, d) => [put(x - a, z - d), put(x + a, z - d), put(x + a, z + d), put(x - a, z + d)];
    for (const x of [-7.8, 7.8]) wall(square(x, 23.4, 0.6, 3.4), FLOOR, 6);
    for (let i = 1; i < 23; i++) {
      const p = polar(DOOR + ((i + 0.5) / 24) * TURN, 24.2, 0);
      wall([[p[0] - 0.4, p[2] - 0.4], [p[0] + 0.4, p[2] - 0.4], [p[0] + 0.4, p[2] + 0.4], [p[0] - 0.4, p[2] + 0.4]], FLOOR, FLOOR + 4);
    }
    // lamp posts on the forecourt
    for (const t of lampAngles()) {
      const p = polar(t, 36, 0), y = ground(p[0], p[2]);
      wall([[p[0] - 0.2, p[2] - 0.2], [p[0] + 0.2, p[2] - 0.2], [p[0] + 0.2, p[2] + 0.2], [p[0] - 0.2, p[2] + 0.2]], y - 1, y + 4);
    }
  },

  // u is metres round the shaft and on stone, and counts panels on cladding and glass. v is height.
  // tint sets how strongly a part is lit gold at night.
  paint: `{
    int mine = int(vInfo.x + 0.5);
    float lit = vInfo.w / 255.0;
    vec2 fw = max(fwidth(vM), 0.0004);
    vec3 gold = vec3(1.0, 0.55, 0.17);
    if (mine == 20) {
      // cast concrete: a joint at every lift, stains running down, fine upright lines
      float y = vM.y;
      float joint = band(y / 4.2, 0.0, 0.025, fw.y / 4.2);
      float tone = mix(hash(vec3(floor(y / 4.2), 2.0, 7.0)), 0.5, smoothstep(1.0, 3.0, fw.y));
      float streak = texture2D(uNoise, vec2(vM.x * 0.11, y * 0.004)).g;
      float blot = texture2D(uNoise, vec2(vM.x * 0.017, y * 0.011)).b;
      float line = band(vM.x / 0.37, 0.0, 0.16, fw.x / 0.37);
      diffuseColor.rgb *= (0.9 + 0.17 * streak + (tone - 0.5) * 0.1 + (blot - 0.5) * 0.14) * (1.0 - joint * 0.3) * (1.0 - line * 0.08);
      // lit from the foot, and from under the head
      float up = 0.75 * exp(-max(y - 14.0, 0.0) / 75.0) + 0.09 + 0.45 * smoothstep(195.0, 250.0, y);
      glow += diffuseColor.rgb * vec3(1.0, 0.8, 0.55) * up * uNight;
    }
    if (mine == 21) {
      // cladding panels
      float joint = 1.0 - band(vM.x, 0.02, 1.0, fw.x) * band(vM.y / 1.5, 0.03, 1.0, fw.y / 1.5);
      float tone = mix(hash(vec3(floor(vM.x), floor(vM.y / 1.5), 4.0)), 0.5, smoothstep(0.3, 1.0, fw.x));
      gloss = 0.2;
      diffuseColor.rgb *= (0.94 + 0.1 * tone) * (1.0 - joint * 0.3);
      glow += diffuseColor.rgb * gold * lit * 1.5 * uNight;
    }
    if (mine == 22) {
      // glazing of the head: blue-grey panes in light frames
      float frame = max(1.0 - band(vM.x, 0.04, 0.96, fw.x), band(vM.y / 2.1, 0.0, 0.045, fw.y / 2.1));
      float away = smoothstep(0.3, 1.0, fw.x);
      float r = mix(hash(vec3(floor(vM.x), floor(vM.y / 2.1), 11.0)), 0.5, away);
      float room = mix(hash(vec3(floor(vM.x / 3.0), floor(vM.y / 6.0), 5.0)), 0.5, away);
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.75 + 0.5 * r), lin(vec3(0.68, 0.7, 0.71)), frame * 0.75);
      gloss = mix(0.9, 0.3, frame);
      float on = mix(0.45 + 0.55 * step(room, 0.75), 0.86, away);
      glow += (1.0 - frame) * uNight * vec3(1.0, 0.64, 0.28) * on * (0.3 + 0.2 * r);
      glow += frame * uNight * gold * 0.16;
    }
    if (mine == 23) {
      // the vaults: small eight-pointed stars in the plaster, with bits of glass that catch the light
      vec2 q = fract(vM / 0.85) - 0.5;
      float star = min(max(abs(q.x), abs(q.y)), (abs(q.x) + abs(q.y)) * 0.707);
      float near = 1.0 - smoothstep(0.12, 0.5, max(fw.x, fw.y));
      float line = (1.0 - smoothstep(0.02, 0.06, abs(star - 0.3))) * near;
      float spark = step(0.9, hash(vec3(floor(vM * 5.0), 3.0))) * near;
      diffuseColor.rgb *= 1.0 - line * 0.3;
      diffuseColor.rgb += spark * 0.18;
      gloss = 0.24 + spark * 0.6;
      glow += diffuseColor.rgb * gold * lit * 2.1 * uNight;
    }
    if (mine == 24) {
      gloss = 0.22;
      glow += diffuseColor.rgb * vec3(1.0, 0.82, 0.66) * 0.35 * uNight;
    }
    if (mine == 25) glow += lin(vPaint.rgb) * (uNight * 5.0 * lit + 0.12);
    if (mine == 26) {
      // paving slabs laid in rings
      vec2 g = vec2(vM.x / 1.2 + mod(floor(vM.y / 0.9), 2.0) * 0.5, vM.y / 0.9), gw = fw / vec2(1.2, 0.9);
      float joint = 1.0 - band(g.x, 0.012, 1.0, gw.x) * band(g.y, 0.016, 1.0, gw.y);
      float tone = mix(hash(vec3(floor(g), 13.0)), 0.5, smoothstep(0.3, 1.0, max(gw.x, gw.y)));
      diffuseColor.rgb *= (0.86 + 0.2 * tone) * (1.0 - joint * 0.3);
    }
    if (mine == 27) {
      // shop-front glass of the entrance building, warmly lit inside
      float frame = max(1.0 - band(vM.x, 0.03, 0.97, fw.x), band((vM.y - 2.4) / 3.0, 0.0, 0.03, fw.y / 3.0));
      float r = mix(hash(vec3(floor(vM.x), floor((vM.y - 2.4) / 3.0), 17.0)), 0.5, smoothstep(0.3, 1.0, fw.x));
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.7 + 0.45 * r), lin(vec3(0.6, 0.62, 0.62)), frame * 0.8);
      gloss = mix(0.85, 0.3, frame);
      glow += (1.0 - frame) * uNight * vec3(1.0, 0.76, 0.46) * (0.22 + 0.3 * r);
    }
    if (mine == 28) {
      // the ceiling of the roof: boards and round lamps
      float board = band(vM.y / 0.6, 0.0, 0.05, fw.y / 0.6);
      diffuseColor.rgb *= 1.0 - board * 0.25;
      vec2 c = vec2((fract(vM.x * 2.0) - 0.5) * 3.2, (fract(vM.y / 2.4) - 0.5) * 2.4);
      float dot1 = (1.0 - smoothstep(0.13, 0.19, length(c))) * step(21.5, vM.y);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.7), dot1);
      glow += (dot1 * 2.6 + 0.16 * diffuseColor.rgb) * vec3(1.0, 0.82, 0.55) * uNight;
    }
  }`,
};
