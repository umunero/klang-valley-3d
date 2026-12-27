// The look of the KL Monorail: every station of the line that has no file of its own (MR1 to MR3 and MR7 to MR11). Hang Tuah and Imbi have files of their
// own for what one sees from the street, and take the ticket hall, the platforms and the vault from here, in their colours (`monorail()` below). Bukit
// Bintang is its brother: green name plates, cream steel, red and cream slanted posts, black steel under the hall.
// Made after photos of Titiwangsa, Chow Kit and Raja Chulan, see docs/handover/lines-monorail.md. How a look is written: README.md here.
//
// The ticket hall is a roofed deck, open to the sides. In the game it is a room under the platforms, so the walls are a railing of mesh, glass and cream
// steel, and the ceiling shows cream beams and the pale underside of the deck. Seen from the street the station is a black steel deck on piers, a long
// vault on white bows with red and cream posts in pairs, and ways down with round roofs.
//
// Places are along the platform (u), up from the rails (y) and across it (v), as in src/stations/README.md.

import { FLOOR } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { lid } from '../monorail/lid.js';
import { standing } from '../parts.js';
import { COUNTER, columns, ends, gates, guide, tickets, together } from './parts.js';

const GREEN = 0x2e8b57, CREAM = 0xdcd3bd, BEAM = 0xf2ebd9, PLASTER = 0xd8ceb6, DECK = 0xc3c8ca, DARK = 0x2b2f33, STEEL = 0xbfc6ca, MESH = 0x4b5256;
const GLASS = 0xa9c8d0, LAMP = 0xfff4dc, RED = 0xa8202a, SHEET = 0xe6e1d0, DUCT = 0xb7bcbd;
const BLACK = 0x2a2d30, GREY = 0x939ba0, WHITE = 0xf2f2ee, TIN = 0xaeb6ba, PALE = 0xdadddb, POST = 0xc23a2b, TUBE = 0xe9e6dc;
const HALL = { night: 0.8 }, PLATFORM = { night: 0.6 };
const range = (from, to, step) => Array.from({ length: Math.max(0, Math.ceil((to - from) / step - 1e-9)) }, (_, i) => from + i * step);

// What is built at the end walls is the flow of `ends()` in parts.js: an office with glass on all sides, a map on a red foot and the adverts.
// The file adds a slim red panel at the side of the office.
const OFFICE = { kind: 'booth', sign: 'office', base: 0xa9bcc3, w: 3.6 };
const MACHINES = { kind: 'cabinet', body: 0xe9ecec, trim: 0xd4501f, dark: 0x1d2024, screen: 0x8fd0ff, back: PLASTER, band: RED, sign: 'tickets' };
const MAP = { kind: 'stand', plinth: RED, frame: 0xe8ecee };
const usualEnds = ends({ counter: OFFICE, map: MAP, adverts: true });

// ---------- the roof, the deck and the ways, seen from the street ----------

const shellOf = (S) => ({
  // One vault over both platforms: a skin of tin, pale inside, on white bows. The posts stand outside the back of each platform, in pairs that lean
  // together at a bow, red below and cream above.
  *roof({ b, L, plain }) {
    const long = L.long - 0.5, w0 = L.v0 - 0.9, w1 = L.v1 + 0.9, m = (w0 + w1) / 2, half = (w1 - w0) / 2;
    const base = FLOOR + 3.05, rise = Math.min(3.3, half * 0.34), R = (half * half + rise * rise) / (2 * rise), cut = R - rise, N = plain ? 8 : 12;
    const arch = (u, lift = 0) => Array.from({ length: N + 1 }, (_, k) => {
      const z = m + half * ((2 * k) / N - 1);
      return [u, base + Math.sqrt(R * R - (z - m) ** 2) - cut + lift, z];
    });
    const rings = Math.ceil((2 * long) / (plain ? 9 : 6.6)), us = Array.from({ length: rings + 1 }, (_, i) => -long + (2 * long * i) / rings);
    const inner = us.map((u) => arch(u)), outer = us.map((u) => arch(u, 0.2));
    let len = [0];
    for (let k = 1; k <= N; k++) len.push(len[k - 1] + Math.hypot(inner[0][k][1] - inner[0][k - 1][1], inner[0][k][2] - inner[0][k - 1][2]));
    const uvs = (r, k) => [[us[r - 1], len[k]], [us[r - 1], len[k + 1]], [us[r], len[k + 1]], [us[r], len[k]]];
    b.use(S.roof, KIND.ribs, { night: 0.06 }).skin(outer, { closed: false, uvs });
    b.use(S.vault, KIND.ribs, { night: 0.55 }).skin([...inner].reverse(), { closed: false, uvs: (r, k) => uvs(us.length - r, k) });
    b.use(GREY, KIND.paint, { night: 0.3 });
    for (const [r, flip] of [[0, false], [us.length - 1, true]]) for (let k = 0; k < N; k++) {
      const q = [inner[r][k], inner[r][k + 1], outer[r][k + 1], outer[r][k]];
      b.face(flip ? q.reverse() : q);
    }
    for (const [k, flip] of [[0, true], [N, false]]) for (let r = 1; r < us.length; r++) {
      const q = [inner[r - 1][k], inner[r][k], outer[r][k], outer[r - 1][k]];
      b.face(flip ? q.reverse() : q);
    }
    yield;
    // White bows under the skin.
    const M = plain ? 6 : 8, bow = (u) => Array.from({ length: M + 1 }, (_, k) => {
      const z = m + half * ((2 * k) / M - 1);
      return [u, base + Math.sqrt(R * R - (z - m) ** 2) - cut - 0.12, z];
    });
    b.use(S.bow, KIND.paint, { night: 0.45 });
    for (const u of range(-22.5, 22.6, plain ? 9 : 4.5)) {
      const q = bow(u);
      for (let k = 1; k <= M; k++) b.beam(q[k - 1], q[k], 0.12, 0.2);
    }
    yield;
    // The posts: from the edge of the platform up and out to the eave, in pairs.
    const sides = plain ? 4 : 6, eaves = [[L.v0 - 0.04, w0 + 0.05, -1], [L.v1 + 0.04, w1 - 0.05, 1]];
    for (const u of range(-22.5, 22.6, 9)) for (const [v, to, k] of eaves) for (const d of [-0.9, 0.9]) {
      const foot = [u + d, FLOOR - 0.15, v], top = [u, base - 0.14, to], knee = foot.map((c, i) => c + (top[i] - c) * 0.42);
      if (!plain) b.use(S.post, KIND.paint, { night: 0.45 }).tube(foot, knee, 0.12, 0.12, sides, false);
      b.use(S.head, KIND.paint, { night: 0.45 }).tube(plain ? foot : knee, top, 0.1, 0.1, sides, false);
    }
    yield;
    // Tube lamps under the roof, above the platforms.
    b.use(LAMP, 0, { glow: 0.9 });
    for (const q of L.platforms) for (let u = -25; u < 25; u += plain ? 18 : 9) {
      const v = (q.a(u) + q.b(u)) / 2, h = base + Math.sqrt(R * R - (v - m) ** 2) - cut - 0.2;
      b.box(u, u + 2, h - 0.06, h, v - 0.06, v + 0.06, 'y');
    }
  },

  // A box of black steel under the hall and the platforms with a truss on each side, a green band along its top, and ribs below.
  *deck({ b, L, plain, color }) {
    const y = L.hall.y, U = L.long - 1, V0 = L.v0 - 1.0, V1 = L.v1 + 0.5, low = y - 1.9;
    lid(b, L);
    b.use(BLACK, KIND.paint, { night: 0.25 }).box(-U, U, low, y - 0.02, V0, V1, 'xXyzZ');
    b.use(0x5b6065, KIND.paint, { night: 0.25 });
    for (const [from, to] of [[-U, -L.hall.u], [L.hall.u, U]]) b.box(from, to, y - 0.05, y - 0.02, V0, V1, 'Y');
    yield;
    // The trusses: a chord above and below, and diagonals between them.
    const step = plain ? 6.4 : 3.2;
    for (const v of [V0 - 0.08, V1 + 0.08]) {
      b.use(BLACK, KIND.paint, { night: 0.3 });
      b.beam([-U, y - 0.2, v], [U, y - 0.2, v], 0.16, 0.2);
      b.beam([-U, low + 0.15, v], [U, low + 0.15, v], 0.16, 0.2);
      for (let u = -U; u < U - 0.1; u += step) {
        b.beam([u, low + 0.15, v], [u + step / 2, y - 0.2, v], 0.1, 0.14);
        b.beam([u + step / 2, y - 0.2, v], [u + step, low + 0.15, v], 0.1, 0.14);
      }
      b.use(GREEN, KIND.paint, { night: 0.4 }).box(-U, U, y - 0.62, y - 0.3, v + (v < 0 ? -0.07 : 0.07) - 0.01, v + (v < 0 ? -0.07 : 0.07) + 0.01, 'xXyYzZ');
    }
    yield;
    // Ribs across below, and lamps.
    b.use(BLACK, KIND.paint, { night: 0.25 });
    const ribs = range(-U + 1.3, U, plain ? 6.4 : 3.2);
    for (const u of ribs) b.box(u - 0.07, u + 0.07, low - 0.22, low, V0 + 0.2, V1 - 0.2, 'xXyzZ');
    b.use(LAMP, 0, { glow: 0.85 });
    for (const u of ribs.filter((r, i) => i % 2 === 1 && r + 0.8 < U - 0.2)) for (const v of [V0 + 2.2, V1 - 2.2]) b.box(u - 0.8, u + 0.8, low - 0.24, low - 0.22, v - 0.1, v + 0.1, 'y'); // every second rib has a lamp: it hangs on it
  },

  // The ways down: a covered bridge from the hall over the street, a landing, and the stairs. Every one has a round roof.
  *ways(t) {
    for (const e of t.exits) {
      yield* way(t, e, S);
      yield;
    }
  },
});

const WAY = 1.6, ARCH = 2.1; // half the width of the walkway, and of the round roof over it

// A round roof from `from` to `to` along x. Its feet are 2.7 m over the floor, which falls by `drop` over `run` metres from x = `top`.
// Outside the ribbed metal, inside pale.
function arch(o, { from, to, top, run, drop, plain, S }) {
  const { b } = o, n = plain ? 4 : 8, floor = (x) => -Math.max(0, ((x - top) / run) * drop);
  const ring = (x, up) => Array.from({ length: n + 1 }, (_, i) => { const q = Math.PI * (i / n); return [x, floor(x) + 2.7 + Math.sin(q) * (1.25 + up), -Math.cos(q) * (ARCH + up)]; });
  const cuts = [from, ...(top > from && top < to ? [top] : []), to], outer = cuts.map((x) => ring(x, 0.08)), inner = cuts.map((x) => ring(x, 0));
  const uvs = (r, i) => [[cuts[r - 1], i * 0.5], [cuts[r - 1], i * 0.5 + 0.5], [cuts[r], i * 0.5 + 0.5], [cuts[r], i * 0.5]];
  for (let r = 1; r < cuts.length; r++) {
    for (let i = 0; i < n; i++) {
      const dir = [0, Math.sin(Math.PI * ((i + 0.5) / n)) + 0.05, -Math.cos(Math.PI * ((i + 0.5) / n))];
      b.use(S.way, S.wayKind, { night: 0.25 });
      flat(b, [outer[r - 1][i], outer[r - 1][i + 1], outer[r][i + 1], outer[r][i]], dir, uvs(r, i));
      b.use(S.wayInner, 0, { night: 0.5, lit: 0.08 });
      flat(b, [inner[r - 1][i], inner[r - 1][i + 1], inner[r][i + 1], inner[r][i]], dir.map((d) => -d));
    }
  }
}

// The posts of a way: a white round column under the landing, and under a long bridge another one in the middle: [along, across].
const supports = ({ start: [u, vS], corner: [, vC] }) => (Math.abs(vC - vS) > 9 ? [[u, vC], [u, (vS + vC) / 2]] : [[u, vC]]);

// One way from the hall to the street. `e.shape` has its places in station coordinates: start (at the wall of the hall), corner, top of the stairs,
// the direction of the stairs (step) and their run; `e.drop` is how far they go down. The bridge runs along v, the stairs along any way.
function* way(t, e, S) {
  const { L, plain } = t, { shape, drop } = e, y = L.hall.y, [u0, vS] = shape.start, vC = shape.corner[1], span = Math.abs(vC - vS), run = shape.run;
  const [sx, sz] = shape.step, head = Math.sign(vC - vS), n = plain ? 4 : 8, top = Math.hypot(shape.top[0] - u0, shape.top[1] - vC);
  const straight = Math.abs(sz) > 0.9, right = -sx * head; // the stairs leave to the right of the bridge, when this is above 0
  const cap = (o, x, low, color) => {
    o.b.use(color, KIND.paint, { night: 0.4 });
    flat(o.b, Array.from({ length: n + 1 }, (_, i) => { const q = Math.PI * (i / n); return [x, low + 2.7 + Math.sin(q) * 1.33, -Math.cos(q) * (ARCH + 0.08)]; }), [1, 0, 0]);
  };
  // The bridge from the wall of the hall out over the street: x runs outwards, z is to the right.
  standing(t, u0, y, vS, head * (Math.PI / 2), (o) => {
    const { b: c } = o, end = span + WAY;
    c.use(0xb9b6ae, KIND.concrete, { night: 0.3 }).box(0, end, -0.42, -0.02, -WAY - 0.15, WAY + 0.15, 'xXyzZ');
    c.use(0xc7c9ca, KIND.tile, { night: 0.75 }).box(0, end, -0.1, 0, -WAY, WAY, 'Y');
    c.use(PALE, KIND.panel, { night: 0.35 });
    for (const k of [-1, 1]) {
      const open = !straight && k * right > 0; // where the stairs leave there is no panel
      c.box(0.1, open ? span - WAY : end, 0, 0.95, k * WAY - 0.04, k * WAY + 0.04, 'xXyYzZ');
    }
    if (!straight) c.box(end - 0.04, end, 0, 0.95, -WAY, WAY, 'xXyYzZ');
    c.use(CREAM, KIND.paint, { night: 0.45 });
    for (let x = 0.4; x < end - 0.2; x += plain ? 6.4 : 3.2) for (const k of [-1, 1]) c.tube([x, 0, k * (ARCH - 0.1)], [x, 2.78, k * (ARCH - 0.1)], 0.06, 0.06, plain ? 4 : 6, false);
    arch(o, { from: 0, to: end + 0.4, top: 1e4, run: 1, drop: 0, plain, S });
    if (!straight) cap(o, end + 0.41, 0, 0xdfe2e0);
  });
  yield;
  // The stairs: x runs down them from the middle of the landing, z is to the right. A slab below the steps, side walls with a rail, the round roof.
  standing(t, u0, y, vC, Math.atan2(sz, sx), (o) => {
    const { b: c } = o, w = WAY;
    c.use(0xb9b6ae, KIND.concrete, { night: 0.25 });
    flat(c, [[top, -0.42, -w], [top + run, -drop - 0.3, -w], [top + run, -drop - 0.3, w], [top, -0.42, w]], [0, -1, 0]);
    for (const k of [-1, 1]) {
      const z = k * w, f = [[top, -0.42, z], [top + run, -drop - 0.5, z], [top + run, -drop + 0.95, z], [top, 0.95, z]];
      c.use(PALE, KIND.panel, { night: 0.35 });
      flat(c, f, [0, 0, k]);
      flat(c, f.map(([p, q, r]) => [p, q, r - k * 0.09]), [0, 0, -k]);
      c.use(0xb4bbc0, KIND.steel, { night: 0.3 }).beam([top, 0.99, z - k * 0.05], [top + run, -drop + 0.99, z - k * 0.05], 0.11, 0.08);
    }
    c.use(CREAM, KIND.paint, { night: 0.45 });
    for (let x = top + 0.4; x < top + run - 0.2; x += plain ? 6.8 : 3.4) for (const k of [-1, 1]) c.tube([x, -((x - top) / run) * drop, k * (ARCH - 0.1)], [x, -((x - top) / run) * drop + 2.78, k * (ARCH - 0.1)], 0.06, 0.06, plain ? 4 : 6, false);
    arch(o, { from: straight ? 0 : WAY, to: top + run + 0.7, top, run, drop, plain, S });
  });
  yield;
  // A white round column under the landing, and under a long bridge another one in the middle.
  for (const [u, v] of supports(shape)) {
    standing(t, u, y, v, 0, (o) => {
      const low = t.ground(u, v) - y - 0.3;
      o.b.use(TUBE, KIND.concrete, { night: 0.2 }).tube([0, low, 0], [0, -0.9, 0], 0.46, 0.46, plain ? 8 : 14, false);
      o.b.box(-1.7, 1.7, -0.95, -0.42, -0.48, 0.48, 'xXyYzZ'); // the head is a T
      for (const [a, c, d, f] of [[-0.42, -0.42, 0.42, -0.42], [0.42, -0.42, 0.42, 0.42], [0.42, 0.42, -0.42, 0.42], [-0.42, 0.42, -0.42, -0.42]]) o.wall(a, c, d, f, low, -0.9);
    });
  }
}

// What a station may change: the outside of the vault (`roof`), its bows (`bow`), the lower and the upper part of the posts (`post`, `head`), the round
// roofs of the ways down (`way`, its kind of surface `wayKind` and the colour under it `wayInner`), the squares between the black tiles of the platform
// (`squares`) and the plaster of the stairwells (`stairs`). A file for single stations calls `monorail()` with its own: monorail-teal.js,
// monorail-tunsambanthan.js, monorail-amber.js, and ../imbi.js and ../hangtuah.js.
const STYLE = { roof: TIN, vault: 0xeeece4, bow: WHITE, post: POST, head: CREAM, way: TIN, wayKind: KIND.ribs, wayInner: 0xe8eae8, squares: 0xd9ccaa, stairs: 0xd9cfb4, floor: 0xc7c9ca };

export const monorail = (style = {}) => {
  const S = { ...STYLE, ...style };
  // The look itself is not indented one step more, so that the change against the file before round 3 stays small.
  return {
  lines: ['MR'],
  signs: { back: '#2e8b57', ink: '#ffffff', soft: '#d3e8da' }, // green plates with white words
  escalator: 0xb8bfc3,
  seat: 0xaeb6ba,
  boards: {
    office: { text: 'Customer Service', sub: 'Khidmat Pelanggan', back: '#2e8b57', ink: '#ffffff', w: 512, h: 96 },
    tickets: { text: 'Mesin Tiket', sub: 'Ticket Machine', back: '#f1f3f2', ink: '#1b1e22', w: 512, h: 64 },
  },

  inside: {
    floor: S.floor, // big tiles
    stairs: S.stairs, // the cream plaster of the stairwells

    // Slim round steel columns in a row beside the middle of the hall (the photos of Chow Kit and Titiwangsa show them near the gates), and the yellow
    // tactile path from every gate to the foot of every stair.
    more: together(
      columns({ kind: 'round', color: 0xb9bfc2, foot: 0x4b5256, wide: 0.3, every: 10.5, rows: [0.42] }),
      guide({ color: 0xf2c200, pattern: 'ribs' }),
    ),

    // The underside of the roof sheets: folded metal in pale cream, cream beams across (they stop at the opening of a stair, the sheets leave it free), a
    // duct and a conduit along the hall and plain tube lamps under some of the beams.
    *ceiling({ b, plain }, { x0, x1, z0, z1, high, holes }) {
      const cuts = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].sort((p, q) => p - q);
      const sheet = (u0, u1, za, zb) => b.face([[u0, high, za], [u1, high, za], [u1, high, zb], [u0, high, zb]], null, [[za, u0], [za, u1], [zb, u1], [zb, u0]]);
      b.use(SHEET, KIND.ribs, { night: 0.5 });
      for (let i = 1; i < cuts.length; i++) {
        const [u0, u1] = [cuts[i - 1], cuts[i]], mid = (u0 + u1) / 2;
        let z = z0;
        for (const h of holes.filter((q) => mid > q[0] && mid < q[1]).sort((p, q) => p[2] - q[2])) {
          if (h[2] > z + 0.02) sheet(u0, u1, z, h[2]);
          z = h[3];
        }
        if (z < z1 - 0.02) sheet(u0, u1, z, z1);
      }
      yield;
      const near = (x, z, m) => holes.some((h) => x > h[0] - m && x < h[1] + m && z > h[2] - m && z < h[3] + m);
      const step = plain ? 5.4 : 2.7;
      let n = 0;
      for (let x = x0 + 0.9; x < x1 - 0.4; x += step, n++) {
        const parts = [];
        let z = z0;
        for (const h of holes.filter((q) => x + 0.1 > q[0] && x - 0.1 < q[1]).sort((p, q) => p[2] - q[2])) {
          if (h[2] > z + 0.3) parts.push([z, h[2]]);
          z = Math.max(z, h[3]);
        }
        if (z1 > z + 0.3) parts.push([z, z1]);
        b.use(BEAM, KIND.paint, { night: 0.7 });
        for (const [za, zb] of parts) b.box(x - 0.1, x + 0.1, high - 0.4, high, za === z0 ? za - 0.015 : za, zb === z1 ? zb + 0.015 : zb, 'xXyzZ'); // the ends at the walls go 1.5 cm into them
        if (n % 2) continue;
        for (const f of [0.25, 0.75]) {
          const lz = z0 + (z1 - z0) * f;
          if (!near(x, lz, 0.8)) b.use(LAMP, 0, { glow: 0.85 }).box(x - 0.6, x + 0.6, high - 0.44, high - 0.4, lz - 0.06, lz + 0.06, 'y');
        }
      }
      if (plain) return;
      const zm = (z0 + z1) / 2;
      if (near(x0, zm - 0.2, 0.1) || near(x1, zm + 0.5, 0.1) || holes.some((h) => h[2] < zm + 0.5 && h[3] > zm - 0.2)) return;
      b.use(DUCT, KIND.steel, HALL).tube([x0 + 0.2, high - 0.5, zm], [x1 - 0.2, high - 0.5, zm], 0.1, 0.1, 8, false);
      b.use(0x9aa0a3, KIND.steel, HALL).tube([x0 + 0.2, high - 0.46, zm + 0.34], [x1 - 0.2, high - 0.46, zm + 0.34], 0.045, 0.045, 6, false);
    },

    // The long sides: a low panel of mesh with a rail, glass above it between cream posts, and braces in some of the bays. A doorway has two
    // posts and a dark lintel. The end walls are plain plaster.
    *walls({ b, g, color, plain }, { wide, high, door, end }) {
      const x = wide / 2;
      if (door) {
        b.use(BEAM, KIND.paint, HALL);
        for (const k of [-1, 1]) b.box(k * x - 0.07, k * x + 0.07, 0, high, -0.03, 0.15, 'xXzZ'); // 1 cm out of the frame
        b.use(DARK, KIND.paint, HALL).box(-x, x, door, high, 0, 0.12, 'zZ'); // no underside: the frame below has one
        b.use(color, KIND.paint, HALL).box(-x, x, door, door + 0.07, -0.02, 0.14, 'yzZ');
        return;
      }
      if (end) {
        b.use(PLASTER, KIND.panel, HALL).box(-x, x, 0, high, 0, 0.12, 'xXzZ');
        b.use(DARK, KIND.paint, HALL).box(-x, x, 0, 0.14, -0.01, 0.13, 'zZ');
        return;
      }
      b.use(MESH, KIND.steel, HALL).box(-x, x, 0, 1.05, 0, 0.12, 'YzZ');
      b.use(STEEL, KIND.steel, HALL).box(-x, x, 1.05, 1.1, -0.01, 0.13, 'yYzZ');
      b.use(DARK, KIND.paint, HALL).box(-x, x, high - 0.3, high, 0, 0.12, 'yzZ');
      g.use(GLASS, KIND.glass, { glow: 0.04 }).face([[-x, 1.1, 0.06], [x, 1.1, 0.06], [x, high - 0.3, 0.06], [-x, high - 0.3, 0.06]]);
      const bays = Math.max(1, Math.round(wide / 2.4));
      b.use(BEAM, KIND.paint, HALL);
      for (let i = 1; i < bays; i++) {
        const p = -x + (wide * i) / bays;
        b.box(p - 0.05, p + 0.05, 0, high - 0.3, -0.02, 0.14, 'xXzZ'); // 1 cm out of the rail and the lintel
      }
      if (plain) return;
      for (let i = 0; i < bays; i += 3) {
        const [p, q] = [-x + (wide * i) / bays, -x + (wide * (i + 1)) / bays];
        b.beam([p, 1.1, 0.06], [q, high - 0.3, 0.06], 0.05, 0.1).beam([p, high - 0.3, 0.06], [q, 1.1, 0.06], 0.05, 0.1);
      }
    },

    // Flaps in red, steel posts, railings of bars at the sides.
    gates: gates('flap', { body: 0xb9c0c3, top: 0x202427, wing: RED, plate: 0xf2c417, fence: 'bars', rail: 0xaab2b6 }),

    // Before the gates: two white machines with an orange front, under a red band.
    tickets: tickets(MACHINES),

    *ends(t, facts) {
      yield* usualEnds(t, facts);
      const { n, wide, deep } = facts, d = COUNTER.booth;
      if (n || wide <= 8 || deep < d + 0.1) return; // the office is at the widest place only
      const [r0, r1] = [-wide / 2 + 0.15 + OFFICE.w + 0.04, -wide / 2 + 0.15 + OFFICE.w + 0.52]; // a red panel beside its front, from the floor to the band
      t.b.use(RED, KIND.paint, HALL).box(r0, r1, 0, 2.95, d - 0.2, d - 0.08, 'xXYzZ');
      t.stand(r0, r1, d - 0.2, d - 0.08, 2.95);
    },
  },

  platform: {
    floor: 0x474b50, // black tiles; in the light of the game dark grey

    // The back: a low panel of dark mesh, clear glass over it between cream posts, a steel rail on top.
    *back({ b, g }, { wide }) {
      const x = wide / 2, n = Math.round(wide / 2.25);
      b.use(MESH, KIND.steel, PLATFORM).box(-x, x, 0, 0.5, -0.05, 0.05, 'YzZ');
      b.use(STEEL, KIND.steel, PLATFORM).beam([-x, 1.3, 0], [x, 1.3, 0], 0.07, 0.07); // the name board of the stands (usual code) has its foot at 1.38 m
      g.use(GLASS, KIND.glass, { glow: 0.03 }).face([[-x, 0.5, 0], [x, 0.5, 0], [x, 1.28, 0], [-x, 1.28, 0]]);
      b.use(BEAM, KIND.paint, PLATFORM);
      for (let i = 0; i <= n; i++) {
        const p = -x + (wide * i) / n;
        b.box(p - 0.045, p + 0.045, 0, 1.3, -0.06, 0.06, 'xXYzZ'); // 1 cm out of the mesh, no common plane
      }
    },

    // Squares between the black tiles (the photos show cream and orange ones, about 0.6 m wide), in rows that are shifted by half a step, but not on the stairs.
    *more({ b, s, plain }, { p, end, level }) {
      if (plain) return;
      const holes = s.L.stairs.filter((q) => q.platform === level).map((q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1), q.v]);
      const A = p.edges[0] >= 0 ? 0.8 : 0, B = p.edges[1] >= 0 ? 0.8 : 0;
      b.use(S.squares, KIND.tile, PLATFORM);
      for (const [i, u] of range(-end + 1.2, end - 0.8, 1.8).entries()) {
        const a = p.a(u) + A + 0.6, c = p.b(u) - B - 0.6, rows = Math.max(1, Math.floor((c - a) / 1.3));
        for (let j = 0; j <= rows; j++) {
          const v = a + ((c - a) * j) / rows, x = u + (j % 2 ? 0.9 : 0);
          if (holes.some(([x0, x1, z]) => x > x0 - 0.5 && x < x1 + 0.5 && Math.abs(v - z) < 1.9)) continue;
          if ((i + j) % 2 === 0) b.box(x - 0.28, x + 0.28, 0.012, 0.012, v - 0.28, v + 0.28, 'Y');
        }
      }
    },
  },

  shell: shellOf(S),
  };
};

export default monorail();
