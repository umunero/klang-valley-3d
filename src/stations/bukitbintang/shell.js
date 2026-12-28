// The monorail station of Bukit Bintang as people see it from the street and from the platform: the low shell of dark grey metal over
// the platforms, the deck with its ribs below the hall, and the two ways down to the street, C in the east and A in the west.
// It is the `shell` of the station for src/transit/stations.js, see src/stations/README.md. Sizes from chapter 7 of
// docs/handover/bukitbintang.md. Places are along the platform to the north (u), up from the rails (y) and across it to the east (v).
//
// What it leaves out: the columns (`legs: false`). The three that are left stand inside the two long boxes, which `boxes` builds.

import { FLOOR } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { flat } from '../../world/fronts.js';
import { boardAcross, standing } from '../parts.js';
import { bar } from './helpers.js';

const DARK = 0x97999b, EDGE = 0x3f434c, PALE = 0xd9d8d2, CREAM = 0xcfc8b8, RED = 0xb5402f, WHITE = 0xf0f0ec, LAMP = 0xfff4dd;
const BROWN = 0x4a443c, FASCIA = 0x77726a, STRIP = 0xe6cf7e, TUBE = 0xe9e6dc;
const CAGE = 0xe0722a, CAGE_HALF = 0.32, FOOT = 0.64, LEAN = 1.2; // the orange cage round the foot of a post, where it stands on the platform, how far it leans
const MID = -0.07, clamp = (k) => Math.max(0, Math.min(1, k)), mix = (a, b, k) => a + (b - a) * clamp(k);

// ---------- the roof ----------

// Both fronts are narrower and higher at the sides than the long middle, and the ridge is highest in the middle.
export const ROOF_ENDS = [-33.6, 37.5], WIDE = [-24, 29.8];
const front = (u) => (u < WIDE[0] ? (WIDE[0] - u) / (WIDE[0] - ROOF_ENDS[0]) : u > WIDE[1] ? (u - WIDE[1]) / (ROOF_ENDS[1] - WIDE[1]) : 0);
const half = (u) => mix(11.75, 9.15, front(u)), side = (u) => mix(3.45, 4.05, front(u));
const ridge = (u) => 5.75 + 2.4 * Math.cos(((u - 2) / 35.6) * (Math.PI / 2));
// The top of the roof above the rails, across the track a flat curve.
export const roofAt = (u, v) => side(u) + (ridge(u) - side(u)) * (1 - Math.min(1, ((v - MID) / half(u)) ** 2));

// ---------- the deck ----------

// 61.2 m long and 18.6 m wide as the real one, which lies 2 m further north than the middle of the hall (corners in chapter 7.3).
export const DECK = [-28.5, 32.7];
const deckSides = (L) => [L.v0 - 1.05, L.v1 + 0.4];

// ---------- the ways down ----------

const WAY = 1.6, ARCH = 2.1; // half the width of the walkway, and of the round roof over it

// A round roof from `from` to `to` along x, its feet 2.7 m over the floor, which falls by `drop` over `run` metres from x = `top`. `rise`: how much
// higher its middle is. Outside the ribbed metal, inside pale.
export function arch(o, { from, to, top, run, drop, color, plain, rise = 1.25 }) {
  const { b } = o, n = plain ? 5 : 10, floor = (x) => -Math.max(0, ((x - top) / run) * drop);
  const ring = (x, up) => Array.from({ length: n + 1 }, (_, i) => { const q = Math.PI * (i / n); return [x, floor(x) + 2.7 + Math.sin(q) * (rise + up), -Math.cos(q) * (ARCH + up)]; });
  const cuts = [from, ...(top > from && top < to ? [top] : []), to], outer = cuts.map((x) => ring(x, 0.08)), inner = cuts.map((x) => ring(x, 0));
  const uvs = (r, i) => [[cuts[r - 1], i * 0.5], [cuts[r - 1], i * 0.5 + 0.5], [cuts[r], i * 0.5 + 0.5], [cuts[r], i * 0.5]];
  for (let r = 1; r < cuts.length; r++) {
    for (let i = 0; i < n; i++) {
      const dir = [0, Math.sin(Math.PI * ((i + 0.5) / n)) + 0.05, -Math.cos(Math.PI * ((i + 0.5) / n))];
      b.use(color, KIND.ribs, { night: 0.25 });
      flat(b, [outer[r - 1][i], outer[r - 1][i + 1], outer[r][i + 1], outer[r][i]], dir, uvs(r, i));
      b.use(0xe8eae8, 0, { night: 0.5, lit: 0.08 });
      flat(b, [inner[r - 1][i], inner[r - 1][i + 1], inner[r][i + 1], inner[r][i]], dir.map((d) => -d));
    }
  }
}

// Where a white round column carries the landing of a way, and under a long bridge a second one in the middle: [along, across].
export const supports = ({ start: [u, vS], corner: [, vC] }) => (Math.abs(vC - vS) > 9 ? [[u, vC], [u, (vS + vC) / 2]] : [[u, vC]]);

// One way from the hall to the street: the covered bridge over the street, a landing, and the stairs along the platform. `e.shape` has its
// places in station coordinates: start (at the wall of the hall), corner, top of the stairs, the way they lead (`step`), and the run and drop.
// The stairs leave the landing towards +u (`dir` 1, as at Bukit Bintang), towards -u (-1), or straight on, away from the hall (0, the bridge
// goes on as the stairs): the roof, the walls and the front over the stairs follow `step`, and the parapet of the bridge is open on that side.
export function* way(t, e, tint, rise = 1.25) {
  const { L, plain } = t, { shape, drop, side } = e, y = L.hall.y, run = shape.run, n = plain ? 5 : 10;
  const [u0, vS] = shape.start, [cu, vC] = shape.corner, span = Math.abs(vC - vS), north = -side;
  const [sx, sz] = shape.step, dir = sx, top = Math.hypot(shape.top[0] - cu, shape.top[1] - vC); // top: from the middle of the landing to the head of the stairs
  const cap = (o, x, low, color, to) => {
    o.b.use(color, KIND.paint, { night: 0.4 });
    flat(o.b, Array.from({ length: n + 1 }, (_, i) => { const q = Math.PI * (i / n); return [x, low + 2.7 + Math.sin(q) * (rise + 0.08), -Math.cos(q) * (ARCH + 0.08)]; }), [to, 0, 0]);
  };
  // The bridge, from the wall of the hall out over the street: x runs outwards, z is to the north when `side` is -1.
  standing(t, u0, y, vS, (side * Math.PI) / 2, (o) => {
    const { b: c } = o, end = span + WAY, open = dir * north; // `open`: the side of the landing (z = open * WAY) where the stairs leave; +u is z = north * WAY
    c.use(0xb9b6ae, KIND.concrete, { night: 0.3 }).box(0, end, -0.42, -0.02, -WAY - 0.15, WAY + 0.15, 'xXyzZ');
    c.use(0x8a8f92, KIND.steel, { night: 0.3 }).box(0, end, -0.1, 0, -WAY, WAY, 'Y');
    c.use(0xdadddc, KIND.panel, { night: 0.35 });
    if (dir) {
      c.box(0.1, end, 0, 0.95, -open * WAY - 0.04, -open * WAY + 0.04, 'xXyYzZ'); // the side away from the stairs
      c.box(0.1, span - WAY, 0, 0.95, open * WAY - 0.04, open * WAY + 0.04, 'xXyYzZ'); // the other, open where the stairs begin
      c.box(end - 0.04, end, 0, 0.95, -WAY, WAY, 'xXyYzZ');
    } else for (const k of [-1, 1]) c.box(0.1, end, 0, 0.95, k * WAY - 0.04, k * WAY + 0.04, 'xXyYzZ'); // straight on: both sides go on as the walls of the stairs, the end is open
    c.use(CREAM, KIND.paint, { night: 0.45 });
    for (let x = 0.4; x < end - 0.2; x += plain ? 6.4 : 3.2) for (const k of [-1, 1]) {
      if (dir && k === open && x > span - WAY - 0.1) continue; // no post where the stairs begin
      c.tube([x, 0, k * (ARCH - 0.1)], [x, 2.78, k * (ARCH - 0.1)], 0.06, 0.06, plain ? 4 : 6, false);
    }
    arch(o, { from: 0, to: dir ? end + 0.4 : end, top: 1e4, run: 1, drop: 0, color: tint, plain, rise });
    if (dir) cap(o, end + 0.41, 0, 0xdfe2e0, 1);
  });
  yield;
  // The stairs: x runs down them from the middle of the landing along `step`, z is to the left of that. A slab below the steps, side walls with
  // a rail, the round roof over them, and at the foot a front with the name of the station.
  standing(t, cu, y, vC, Math.atan2(sz, sx), (o) => {
    const { b: c } = o, w = WAY;
    c.use(0xb9b6ae, KIND.concrete, { night: 0.25 });
    flat(c, [[top, -0.42, -w], [top + run, -drop - 0.3, -w], [top + run, -drop - 0.3, w], [top, -0.42, w]], [0, -1, 0]);
    for (const k of [-1, 1]) {
      const z = k * w, f = [[top, -0.42, z], [top + run, -drop - 0.5, z], [top + run, -drop + 0.95, z], [top, 0.95, z]];
      c.use(0xdadddc, KIND.panel, { night: 0.35 });
      flat(c, f, [0, 0, k]);
      flat(c, f.map(([p, q, r]) => [p, q, r - k * 0.09]), [0, 0, -k]);
      c.use(0xb4bbc0, KIND.steel, { night: 0.3 }).beam([top, 0.99, z - k * 0.05], [top + run, -drop + 0.99, z - k * 0.05], 0.11, 0.08);
    }
    c.use(CREAM, KIND.paint, { night: 0.45 });
    for (let x = top + 0.4; x < top + run - 0.2; x += plain ? 6.8 : 3.4) for (const k of [-1, 1]) c.tube([x, -((x - top) / run) * drop, k * (ARCH - 0.1)], [x, -((x - top) / run) * drop + 2.78, k * (ARCH - 0.1)], 0.06, 0.06, plain ? 4 : 6, false);
    arch(o, { from: WAY, to: top + run + 0.7, top, run, drop, color: tint, plain, rise });
    const foot = top + run + 0.72;
    cap(o, foot, -drop, 0x5fa52a, 1);
    boardAcross(o, 'mono', foot + 0.03, -drop + 2.8, 0, 3.6, 0.46, 1);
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

export const shell = {
  high: (u, v) => roofAt(u, v) - 0.4 - FLOOR,
  legs: false,

  *roof({ b, L, plain, wall }) {
    const rings = plain ? 9 : 15, N = plain ? 6 : 10, M = plain ? 6 : 8, sides = plain ? 4 : 6;
    const us = Array.from({ length: rings }, (_, i) => mix(...ROOF_ENDS, i / (rings - 1)));
    const bow = (u, lower = 0, n = N) => Array.from({ length: n + 1 }, (_, i) => { const v = MID + half(u) * ((2 * i) / n - 1); return [u, roofAt(u, v) - lower, v]; });
    const top = us.map((u) => bow(u)), under = us.map((u) => bow(u, 0.25));
    const uvs = (r, i) => [[us[r - 1], i * 2], [us[r - 1], i * 2 + 2], [us[r], i * 2 + 2], [us[r], i * 2]];
    b.use(DARK, KIND.ribs, { night: 0.06 }).skin(top, { closed: false, uvs });
    b.use(PALE, KIND.ribs, { night: 0.5 }).skin([...under].reverse(), { closed: false, uvs: (r, i) => uvs(us.length - r, i) });
    yield;
    // A pale line along the west half.
    const line = us.map((u) => [-0.4, 0.4].map((d) => { const v = MID - half(u) * 0.5 + d; return [u, roofAt(u, v) + 0.03, v]; }));
    b.use(0xdcddd8, KIND.paint, { night: 0.1 }).skin(line.slice(1, -1), { closed: false });
    // The edge of the roof, dark.
    b.use(EDGE, KIND.paint, { night: 0.2 });
    for (let r = 1; r < us.length; r++) for (const [i, k] of [[0, -1], [N, 1]]) {
      const q = [under[r - 1][i], under[r][i], top[r][i], top[r - 1][i]];
      b.face(k < 0 ? q.reverse() : q);
    }
    for (const [r, k] of [[0, -1], [us.length - 1, 1]]) for (let i = 0; i < N; i++) {
      const q = [under[r][i], under[r][i + 1], top[r][i + 1], top[r][i]];
      b.face(k < 0 ? q : q.reverse());
    }
    // White bows, on slanted posts in pairs whose lower part is red. As in the photos the feet stand on the platform, two thirds of the way from
    // the wall at the back to the track, each in an orange cage, and the posts lean out over the wall as they go up. People walk round them.
    const [left, right] = L.platforms;
    for (let u = -24; u <= 28; u += plain ? 13 : 6.5) {
      yield;
      b.use(WHITE, KIND.paint, { night: 0.45 });
      const q = bow(u, 0.42, M);
      // Only the two ends of a bow are closed: between them one piece covers the end of the next.
      for (let i = 1; i <= M; i++) if (i === 1 || i === M) b.beam(q[i - 1], q[i], 0.14, 0.24); else bar(b, q[i - 1], q[i], 0.14, 0.24);
      for (const [back, edge, out] of [[left.a(u), left.b(u), -1], [right.b(u), right.a(u), 1]]) {
        const v = back + (edge - back) * FOOT, top = v + out * LEAN;
        for (const k of [-1, 1]) {
          const to = [u + k * 1.6, roofAt(u + k * 1.6, top) - 0.3, top], foot = [u, FLOOR, v], knee = foot.map((p, i) => mix(p, to[i], 0.4));
          if (!plain) b.use(RED, KIND.paint, { night: 0.45 }).tube(foot, knee, 0.13, 0.13, sides, false);
          b.use(CREAM, KIND.paint, { night: 0.45 }).tube(plain ? foot : knee, to, 0.11, 0.11, sides, false);
        }
        if (!plain) b.use(CAGE, KIND.paint, { night: 0.4 }).box(u - CAGE_HALF, u + CAGE_HALF, FLOOR, FLOOR + 0.4, v - CAGE_HALF, v + CAGE_HALF, 'xXYzZ');
        // One walks round the cage and round the posts, which lean out over it at the height of somebody's chest. All in one rectangle: in a corner between
        // them, or at a slanting side, the arrow of the guide would lead people into a dead end.
        const high = 1.4 / (roofAt(u, top) - 0.3 - FLOOR), wide = 1.6 * high + 0.13, near = -out * CAGE_HALF, far = out * (LEAN * high + 0.13);
        for (const [a, c, d, f] of [[-wide, near, wide, near], [wide, near, wide, far], [wide, far, -wide, far], [-wide, far, -wide, near]]) wall(u + a, v + c, u + d, v + f, FLOOR - 0.2, FLOOR + 3);
      }
    }
    // Lamps under the roof, above the platforms.
    b.use(LAMP, 0, { glow: 0.9 });
    for (let u = -25; u < 25; u += plain ? 10 : 5) for (const v of [L.v0 + 2.2, L.v1 - 2.2]) b.box(u, u + 2, roofAt(u + 1, v) - 0.34, roofAt(u + 1, v) - 0.28, v - 0.06, v + 0.06, 'y');
  },

  // A flat spine 7 m wide below the hall, and on both sides a rib every 4.38 m that rises to the outer edge.
  *deck({ b, L, plain }) {
    const y = L.hall.y, [D0, D1] = DECK, [V0, V1] = deckSides(L), U = L.hall.u, ribs = 15;
    b.use(BROWN, KIND.concrete, { night: 0.3 }).box(D0, D1, y - 0.25, y - 0.02, V0 + 0.3, V1 - 0.3, 'xXy'); // between its two rims, see below: in one place they flicker
    b.box(D0, D1, y - 1.1, y - 0.25, MID - 3.5, MID + 3.5, 'xXyzZ');
    // Beyond the platform the floor of the deck has a top, so that one does not look through it.
    b.use(0xa7a39a, KIND.concrete, { night: 0.3 });
    for (const [from, to] of [[D0, -L.long], [L.long, D1]]) b.box(from, to, y - 0.05, y - 0.02, V0, V1, 'Y');
    yield;
    for (let i = 0; i < ribs; i += plain ? 2 : 1) {
      const u = D0 + 0.25 + i * ((D1 - D0 - 0.5) / (ribs - 1));
      b.use(BROWN, KIND.concrete, { night: 0.3 });
      for (const [from, to] of [[MID - 3.5, V0], [MID + 3.5, V1]]) {
        const s = Math.sign(to - from), outline = [[from, y - 1.1], [to, y - 0.4], [to, y - 0.25], [from, y - 0.25]];
        for (const k of [-1, 1]) flat(b, outline.map(([v, h]) => [u + k * 0.25, h, v]), [k, 0, 0]);
        flat(b, [[u - 0.25, y - 1.1, from], [u + 0.25, y - 1.1, from], [u + 0.25, y - 0.4, to], [u - 0.25, y - 0.4, to]], [0, -1, -s * 0.2]);
      }
    }
    yield;
    // The rim of the deck along both sides, with a cream line on it, and the band across the ceiling of the hall that the usual deck has.
    const across = (v0, v1, y0, y1, faces) => b.box(D0, D1, y0, y1, Math.min(v0, v1), Math.max(v0, v1), faces);
    b.use(FASCIA, KIND.concrete, { night: 0.3 });
    for (const [v, k] of [[V0, 1], [V1, -1]]) across(v, v + k * 0.3, y - 0.95, y + 0.02, 'xXyYzZ');
    b.use(STRIP, KIND.paint, { night: 0.35 });
    for (const [v, k] of [[V0, -1], [V1, 1]]) across(v + k * 0.02, v + k * 0.04, y - 0.24, y + 0.02, 'xXyYzZ');
    b.use(0xb9b6ae, KIND.concrete, { night: 0.2 }).box(-U - 0.01, U + 0.01, -2, -1.6, L.v0, L.v1, 'xXzZ'); // 1 cm before the ends of the lid: in one place they flicker
    // Square lamps along the edges of the spine.
    b.use(LAMP, 0, { glow: 0.9 });
    for (let u = D0 + 2.5; u < D1 - 1; u += plain ? 11.5 : 5.75) for (const v of [MID - 3.2, MID + 3.2]) b.box(u, u + 0.5, y - 1.14, y - 1.1, v - 0.25, v + 0.25, 'y');
  },

  *ways(t) {
    const tints = [0xa3a9b3, 0xc3c9cc]; // C in the east: silver ribbed, A in the west: pale
    for (const e of t.exits) {
      yield* way(t, e, e.side > 0 ? tints[0] : tints[1]);
      yield;
    }
  },
};
