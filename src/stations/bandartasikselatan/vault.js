// Barrel vaults over the platforms of the two stations of Bandar Tasik Selatan: over the LRT platform a white vault of corrugated sheet on steel arches, over the
// platforms of KLIA Transit grey ones on white round columns. Each stands only beyond the ticket hall, which is a bridge over the tracks. Nothing here needs three.js.
// `shell.roof` of a file: roof: vault({ ... }). Places: u along the platforms, v across, y up from the rails (as in shared/station.js).

import { FLOOR, STAIR } from '../../../shared/station.js';
import { KIND } from '../../world/build.js';
import { LAMP } from '../parts.js';

// look: top, under (colours of the sheet), arch (colour of the steel), columns, band (a stripe on each column, or null), spring (height of the foot of the arch over the platform),
// rise (how much higher its crown is), every (metres between two arches), reach (how far it stands over the track, from the edge of the platform), lamps (a colour or null).
export const vault = (look) => function* roof(t) {
  const { b, L, posts, plain, wall } = t;
  const { top, under, arch, columns, band = null, spring = 3.3, rise = 1.9, every = 7.5, reach = 1.3, thick = 0.11, round = true } = look;
  const away = Math.max(...L.stairs.map((q) => Math.abs(q.u1))) - 1, first = -L.long + 1.5, last = L.long - 1.5;
  const N = plain ? 4 : 8;
  for (const [pi, p] of L.platforms.entries()) {
    const island = p.edges[0] >= 0 && p.edges[1] >= 0, track = p.edges[1] >= 0 ? 1 : -1;
    const busy = L.stairs.filter((q) => q.platform === pi).map((q) => [Math.min(q.u0, q.u1), Math.max(q.u0, q.u1)]);
    // From the outer foot of the arch to the other, at u: over an island a little beyond both edges, at a side platform from the back wall to a little over the track.
    const span = (u) => {
      const a = p.a(u), c = p.b(u);
      if (island) return [a - 0.5, c + 0.5];
      return track > 0 ? [a - 0.2, c + reach] : [a - reach, c + 0.2];
    };
    const at = (u, k) => {
      const [v0, v1] = span(u);
      return [u, FLOOR + spring + rise * Math.sin(Math.PI * k) ** 0.8, v0 + (v1 - v0) * k];
    };
    for (const [from, to] of [[first, -away], [away, last]]) {
      yield;
      const n = Math.max(1, Math.round((to - from) / (plain ? 15 : every))), us = Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
      const rings = us.map((u) => Array.from({ length: N + 1 }, (_, k) => at(u, k / N)));
      const lift = rings.map((r) => r.map(([x, y, z]) => [x, y + 0.1, z]));
      const uv = (r, k) => [[k * 1.2, us[r - 1]], [k * 1.2 + 1.2, us[r - 1]], [k * 1.2 + 1.2, us[r]], [k * 1.2, us[r]]].map(([v, u]) => [u, v]);
      b.use(top, KIND.ribs, { night: 0.07 }).skin(lift, { closed: false, uvs: uv });
      b.use(under, KIND.ribs, { night: 0.45, lit: 0.3 }).skin([...rings].reverse(), { closed: false });
      // The arches under the sheet: a steel tube on each, every `every` metres, and at both ends.
      b.use(arch, KIND.steel, { night: 0.4 });
      for (let i = 0; i <= n; i++) {
        yield;
        for (let k = 0; k < N; k++) {
          const q = rings[i][k], r = rings[i][k + 1];
          b.beam([q[0], q[1] - 0.06, q[2]], [r[0], r[1] - 0.06, r[2]], thick, thick + 0.03);
        }
      }
      // Columns where the usual posts stand: round, with a stripe. At an island in the middle (two beside the stairs), at a side platform at the back wall.
      for (const u of posts.filter((x) => x >= from - 0.5 && x <= to + 0.5)) {
        const [v0, v1] = span(u), a = p.a(u), c = p.b(u), m = (a + c) / 2, stairs = busy.some(([x, y]) => u > x - 0.6 && u < y + 0.6);
        const at2 = island ? (stairs ? [m - STAIR / 2 - 0.3, m + STAIR / 2 + 0.3] : [m]) : [track > 0 ? a + 0.3 : c - 0.3];
        for (const v of at2) {
          const crown = FLOOR + spring + rise * Math.sin(Math.PI * ((v - v0) / (v1 - v0))) ** 0.8;
          b.use(columns, KIND.paint, { night: 0.5 }).tube([u, FLOOR, v], [u, crown - 0.1, v], 0.17, 0.15, plain ? 6 : round ? 12 : 4, false);
          if (band && !plain) b.use(band, KIND.paint, { night: 0.5 }).tube([u, FLOOR + 1.0, v], [u, FLOOR + 1.35, v], 0.175, 0.175, 12, false);
          wall(u - 0.17, v, u + 0.17, v, FLOOR, FLOOR + 2.5);
          wall(u, v - 0.17, u, v + 0.17, FLOOR, FLOOR + 2.5);
        }
      }
      if (look.lamps && !plain) {
        b.use(LAMP, 0, { glow: 0.9 });
        for (let u = from + 2; u < to - 2; u += 4.5) {
          const [v0, v1] = span(u), vm = (v0 + v1) / 2, y = at(u, 0.5)[1];
          b.box(u, u + 1.4, y - 0.14, y - 0.07, vm - 0.07, vm + 0.07, 'yxXzZ');
        }
      }
    }
  }
};
