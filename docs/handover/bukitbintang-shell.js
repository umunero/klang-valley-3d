// The monorail station as people see it from the street: the low shell of dark grey metal over the platforms, and the deck with
// its ribs. A start only: sizes from chapter 7 of docs/handover/bukitbintang.md, without the small parts.
// Places: along the platform to the north, up from the rails, across it to the east.

import { FLOOR } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';

const DARK = 0x97999b, EDGE = 0x3f434c, PALE = 0xd9d8d2, CREAM = 0xcfc8b8, RED = 0xb5402f, BROWN = 0x4a443c, LAMP = 0xfff4dd;
const MID = -0.07, mix = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
// Both fronts are narrower and higher at the sides than the long middle, and the ridge is highest there.
const ENDS = [-33.6, 37.5], WIDE = [-24, 29.8], N = 12;
const front = (u) => (u < WIDE[0] ? (WIDE[0] - u) / (WIDE[0] - ENDS[0]) : u > WIDE[1] ? (u - WIDE[1]) / (ENDS[1] - WIDE[1]) : 0);
const half = (u) => mix(11.75, 9.15, front(u)), side = (u) => mix(3.45, 4.05, front(u)), ridge = (u) => 5.75 + 2.4 * Math.cos(((u - 2) / 35.6) * (Math.PI / 2));
const roofAt = (u, v) => side(u) + (ridge(u) - side(u)) * (1 - Math.min(1, ((v - MID) / half(u)) ** 2));
const bow = (u, lower = 0) => Array.from({ length: N + 1 }, (_, i) => { const v = MID + half(u) * ((2 * i) / N - 1); return [u, roofAt(u, v) - lower, v]; });

export const shell = {
  high: (u, v) => roofAt(u, v) - 0.4 - FLOOR,

  *roof({ b, L, plain }) {
    const us = Array.from({ length: 19 }, (_, i) => mix(...ENDS, i / 18)), top = us.map((u) => bow(u)), under = us.map((u) => bow(u, 0.25));
    const uvs = (r, i) => [[us[r - 1], i * 2], [us[r - 1], i * 2 + 2], [us[r], i * 2 + 2], [us[r], i * 2]];
    b.use(DARK, KIND.ribs, { night: 0.06 }).skin(top, { closed: false, uvs });
    b.use(PALE, KIND.ribs, { night: 0.5 }).skin([...under].reverse(), { closed: false, uvs: (r, i) => uvs(us.length - r, i) });
    yield;
    b.use(EDGE, KIND.paint, { night: 0.2 });
    for (let r = 1; r < us.length; r++) for (const [i, k] of [[0, -1], [N, 1]]) {
      const q = [under[r - 1][i], under[r][i], top[r][i], top[r - 1][i]];
      b.face(k < 0 ? q.reverse() : q);
    }
    for (const [r, k] of [[0, -1], [us.length - 1, 1]]) for (let i = 0; i < N; i++) {
      const q = [under[r][i], under[r][i + 1], top[r][i + 1], top[r][i]];
      b.face(k < 0 ? q : q.reverse());
    }
    // White bows, on slanted posts in pairs whose lower part is red.
    for (let u = -24; u <= 28; u += plain ? 13 : 6.5) {
      yield;
      b.use(0xf0f0ec, KIND.paint, { night: 0.45 });
      const q = bow(u, 0.42);
      for (let i = 1; i <= N; i++) b.beam(q[i - 1], q[i], 0.14, 0.24);
      for (const v of [L.v0 + 0.25, L.v1 - 0.25]) for (const k of [-1, 1]) {
        const to = [u + k * 1.6, roofAt(u + k * 1.6, v * 1.12) - 0.3, v * 1.12], foot = [u, FLOOR, v], knee = foot.map((p, i) => mix(p, to[i], 0.4));
        b.use(RED, KIND.paint, { night: 0.45 }).tube(foot, knee, 0.13, 0.13, plain ? 5 : 8, false);
        b.use(CREAM, KIND.paint, { night: 0.45 }).tube(knee, to, 0.11, 0.11, plain ? 5 : 8, false);
      }
    }
    b.use(LAMP, 0, { glow: 0.9 });
    for (let u = -25; u < 25; u += 5) for (const v of [L.v0 + 2.2, L.v1 - 2.2]) b.box(u, u + 2, 4, 4.06, v - 0.06, v + 0.06);
  },

  // A flat spine 7 m wide, and on both sides a rib every 4.38 m that rises to the outer edge.
  *deck({ b, L, plain }) {
    const y = L.hall.y, U = 30.6;
    b.use(BROWN, KIND.concrete, { night: 0.3 }).box(-U, U, y - 0.25, y - 0.02, L.v0, L.v1, 'xXyzZ');
    b.box(-U, U, y - 1.2, y - 0.25, MID - 3.5, MID + 3.5, 'xXyzZ');
    yield;
    for (let i = 0; i < 15; i += plain ? 2 : 1) {
      const u = -U + 0.25 + i * ((2 * U - 0.5) / 14);
      for (const [from, to] of [[MID - 3.5, L.v0], [MID + 3.5, L.v1]]) {
        const s = Math.sign(to - from), side = [[from, y - 1.2], [to, y - 0.4], [to, y - 0.25], [from, y - 0.25]];
        for (const k of [-1, 1]) { const q = side.map(([v, h]) => [u + k * 0.25, h, v]); b.face(k * s > 0 ? q.reverse() : q); }
        const low = [[u - 0.25, y - 1.2, from], [u + 0.25, y - 1.2, from], [u + 0.25, y - 0.4, to], [u - 0.25, y - 0.4, to]];
        b.face(s > 0 ? low : low.reverse());
      }
    }
    b.use(0xe6cf7e, KIND.paint, { night: 0.35 });
    for (const v of [L.v0 - 0.02, L.v1 + 0.02]) b.box(-U, U, y - 0.42, y, v - 0.03, v + 0.03);
    b.use(0x8f8c84, KIND.concrete, { night: 0.2 }).box(-L.hall.u, L.hall.u, -2, -1.6, L.v0, L.v1, 'xXzZ');
    b.use(LAMP, 0, { glow: 0.9 });
    for (let u = -28; u < 29; u += 5.75) for (const v of [MID - 3.2, MID + 3.2]) b.box(u, u + 0.5, y - 1.25, y - 1.2, v - 0.25, v + 0.25);
  },
};
