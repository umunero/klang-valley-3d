// Salak Tinggi (KT4) on its own: the platforms lie under a long roof of grey standing seams that rises and falls like a wave (a crest at both ends
// and one or more between, a low trough in between), on white round columns. Looked at in photos only (the platform seen from the side and from
// the bridge over it): the real shell is much bigger and has a lip that curls up at the ends; here it is a plain arch with the wave along it.
// Everything else is the look of the line (klia.js).

import { KIND } from '../../world/build.js';
import { FLOOR, STAIR } from '../../../shared/station.js';
import KT from './klia.js';
import { towards } from './shahalam.js';

const WHITE = 0xeceeee, SHEET = 0x79838a, EDGE = 0x767e83, UNDER = 0xe1e4e6, LAMP = 0xfff6e4;
const CREST = 2.4; // how high the shell stands over its edges at a crest
const WAVE = 46; // about how long one wave is, in metres

const spread = (from, to, step) => {
  const n = Math.max(1, Math.round((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};

export default {
  ...KT,
  codes: ['KT4'],
  shell: {
    ...KT.shell,
    *roof(t) {
      const { b, L, posts, plain, wall } = t;
      const stretches = [];
      for (const u of posts) {
        const last = stretches.at(-1);
        if (last && u - last.at(-1) < 15) last.push(u);
        else stretches.push([u]);
      }
      const lo = FLOOR + 3.5, T = 0.22;
      for (const [i, p] of L.platforms.entries()) {
        const island = p.edges[0] >= 0 && p.edges[1] >= 0, track = p.edges[1] >= 0 ? 1 : -1;
        const busy = L.stairs.filter((q) => q.platform === i).map((q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)]);
        // From the outer edge of the shell to the other, at u (as the deck of the other stations).
        const edges = (u) => (island ? [p.a(u) - 0.3, p.b(u) + 0.3] : track > 0 ? [p.a(u) - 0.35, p.b(u) + 1.1] : [p.a(u) - 1.1, p.b(u) + 0.35]);
        for (const list of stretches) {
          yield;
          const from = list[0] - 2, to = list.at(-1) + 2, span = to - from, waves = Math.max(1, Math.round(span / WAVE));
          // How high the shell stands over its edges at u: a crest at both ends, a trough between.
          const rise = (u) => CREST * (0.5 + 0.5 * Math.cos((2 * Math.PI * waves * (u - from)) / span));
          const us = spread(from, to, plain ? 6 : 3), ss = Array.from({ length: plain ? 5 : 7 }, (_, j) => j / (plain ? 4 : 6));
          // A point under the shell at u, s across (0 at one edge, 1 at the other).
          const at = (u, s, up = 0) => {
            const [a, c] = edges(u);
            return [u, lo + rise(u) * (1 - (2 * s - 1) ** 2) + up, a + (c - a) * s];
          };
          // The sheet: top with the seams, soffit in a light colour.
          b.use(SHEET, KIND.ribs, { night: 0.08 });
          for (let k = 1; k < us.length; k++) {
            for (let j = 1; j < ss.length; j++) {
              towards(b, [at(us[k - 1], ss[j - 1], T), at(us[k], ss[j - 1], T), at(us[k], ss[j], T), at(us[k - 1], ss[j], T)], [0, 1, 0]);
            }
            yield;
          }
          b.use(UNDER, 0, { night: 0.5, lit: 0.34 });
          for (let k = 1; k < us.length; k++) {
            for (let j = 1; j < ss.length; j++) {
              towards(b, [at(us[k - 1], ss[j - 1]), at(us[k], ss[j - 1]), at(us[k], ss[j]), at(us[k - 1], ss[j])], [0, -1, 0]);
            }
          }
          // The thin edge all around.
          b.use(EDGE, KIND.paint, { night: 0.25 });
          for (let k = 1; k < us.length; k++) {
            for (const [s, n] of [[0, -1], [1, 1]]) {
              towards(b, [at(us[k - 1], s), at(us[k], s), at(us[k], s, T), at(us[k - 1], s, T)], [0, 0, n]);
            }
          }
          for (const [u, n] of [[from, -1], [to, 1]]) {
            for (let j = 1; j < ss.length; j++) towards(b, [at(u, ss[j - 1]), at(u, ss[j]), at(u, ss[j], T), at(u, ss[j - 1], T)], [n, 0, 0]);
          }
          // Columns: white and round, where the usual posts stand; they reach up to the shell.
          for (const u of list) {
            yield;
            const [a, c] = [p.a(u), p.b(u)], m = (a + c) / 2, stairs = busy.some(([x, y]) => u > x - 0.6 && u < y + 0.6);
            const where = island ? (stairs ? [m - STAIR / 2 - 0.3, m + STAIR / 2 + 0.3] : [m]) : [track > 0 ? a + 0.3 : c - 0.3];
            b.use(WHITE, KIND.steel, { night: 0.4 });
            for (const v of where) {
              const [e0, e1] = edges(u), top = at(u, (v - e0) / (e1 - e0))[1];
              b.tube([u, FLOOR, v], [u, top - 0.1, v], 0.19, 0.17, plain ? 6 : 12, false);
              wall(u - 0.19, v, u + 0.19, v, FLOOR, FLOOR + 2.5);
            }
          }
          // Long white lamps under the shell.
          b.use(LAMP, 0, { glow: 0.9 });
          for (let u = from + 1.5; u < to - 2; u += 3.6) {
            const [e0, e1] = edges(u + 0.75);
            for (const s of island ? [0.25, 0.75] : [0.5]) {
              const y = at(u + 0.75, s)[1] - 0.06, v = e0 + (e1 - e0) * s;
              b.box(u, u + 1.5, y - 0.05, y, v - 0.07, v + 0.07, 'yxXzZ');
            }
          }
        }
      }
    },
  },
};
