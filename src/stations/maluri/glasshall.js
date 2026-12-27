// The hall at the top of the long escalator, in the building of Entrance C: there people turn into the covered way to the LRT. Looked at on 27 December
// 2026 on a photo of 2019 (KL Walk Guide, see docs/places/maluri.md): panes from the floor to a white ceiling, in a grid of dark steel with one thick
// beam across, steel rails before them, grey granite, a white frame round the way out, and beside it a thick column of pale panels that leans.
// No photo shows its wall at the escalator and its south-east end. The panes and their grid belong to the outside, see link.js.

import { toWorld } from '../../../shared/station.js';
import { DOOR, LIT, side } from '../../transit/walks/draw.js';
import { KIND } from '../../world/build.js';
import { DOWN, UP, flat } from '../../world/fronts.js';
import { LAMP } from '../parts.js';
import { BAND, COLUMN, DEEP, END, RAIL, TOWER, WIDE, inFrame, inverse, opening, world } from './building.js';

export const GRANITE = 0x8f8d89;
const WHITE = 0xeff0ee, PALE = 0xc9cbca, JOINT = 0x1d1e1f, STEEL = 0x848a8e;

// A rail before panes, from place to place: people hold on to it, and walk no farther. to: the way to where they are.
export function rail({ b, plain }, y, [x0, z0], [x1, z1], [nx, nz]) {
  const long = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(long / (plain ? 2.9 : 1.45))), at = (k, h, off = 0) => [x0 + (x1 - x0) * k + nx * off, h, z0 + (z1 - z0) * k + nz * off];
  b.use(STEEL, KIND.steel, { lit: LIT });
  b.beam(at(0, y + 0.92, 0.07), at(1, y + 0.92, 0.07), 0.045);
  if (!plain) b.beam(at(0, y + 0.11, 0.05), at(1, y + 0.11, 0.05), 0.03);
  for (let i = 0; i <= n; i++) b.beam(at(i / n, y), at(i / n, y + 0.98), 0.09, 0.02);
}

export function* glassHall(t, leg) {
  const { b, plain } = t, { frame, y, high } = leg, top = y + high, legs = t.s.passage.plan.legs, [up, bridge] = ['up', 'bridge'].map((id) => legs.find((l) => l.id === id));
  const at = (a, c) => inFrame(frame, world(a, c)), [head] = inverse(toWorld(up.frame, up.long, 0)), { way, held, hole } = opening(bridge), front = WIDE - DEEP;
  const way2 = (a, c) => { const [p, q] = [at(0, 0), at(a, c)]; return [q[0] - p[0], 0, q[1] - p[1]]; }, [se, wsw] = [way2(1, 0), way2(0, 1)], back = (d) => d.map((n) => -n); // the axes of the building, in the frame of the piece
  // A sheet with its corners as [a, c, height]
  const sheet = (corners, to) => { const q = corners.map(([a, c, h]) => { const [u, v] = at(a, c); return [u, h, v]; }); flat(b, q, to); return q; };
  const upright = (a0, c0, a1, c1, lo, hi, to) => sheet([[a0, c0, lo], [a1, c1, lo], [a1, c1, hi], [a0, c0, hi]], to);
  const solid = (...corners) => { for (let i = 1; i < corners.length; i++) t.wall(...at(...corners[i - 1]), ...at(...corners[i]), y - 0.4, top); };

  b.use(GRANITE, KIND.tile, { lit: LIT });
  const level = (h) => [[head, 0.06, h], [END, 0.06, h], [END, WIDE, h], [head, WIDE, h]]; // a little behind the dark wall along the road, or its edge shines through there
  t.floor(sheet(level(y), UP));
  b.use(WHITE, KIND.panel, { lit: 0.78 });
  t.floor(sheet(level(top), DOWN));
  yield;
  // White panels at the head of the escalator, on both sides of its opening, and towards the road as far as the building is dark there.
  side(t, at(head, 0.02), at(head, WIDE), y, top, { hex: WHITE, gaps: [[-1, 1].map((k) => inverse(toWorld(up.frame, up.long, k * up.half))[1] - 0.02)] });
  side(t, at(head, 0.12), at(TOWER, 0.12), y, top, { hex: WHITE });
  yield;

  // The frame round the way out: a post on the far side, on the near side panels as far as the column, and a band over both. In it one walks through.
  const [near, far] = way, last = hole[1], lintel = y + Math.max(bridge.high, DOOR), lit = { lit: LIT };
  b.use(WHITE, KIND.panel, lit);
  upright(COLUMN.foot[1] - 0.3, front, near, front, y, lintel, back(wsw));
  upright(near, front, near, WIDE, y, lintel, se);
  upright(far, front, last, front, y, lintel, back(wsw));
  upright(far, front, far, WIDE, y, lintel, back(se));
  upright(last, front, last, WIDE, y, y + BAND, se);
  upright(COLUMN.foot[1], front, last, front, lintel, y + BAND, back(wsw));
  sheet([[near, front, lintel], [far, front, lintel], [far, WIDE, lintel], [near, WIDE, lintel]], DOWN);
  b.use(JOINT, KIND.paint, { lit: 0.4 });
  upright(COLUMN.foot[1], front - 0.004, last, front - 0.004, lintel - 0.012, lintel + 0.012, back(wsw));
  yield;
  // The column: a front that gets narrower and leans, one side of it, and a black joint after every metre.
  const n = plain ? 1 : 4, edge = (h) => { const k = (h - y) / high; return [0, 1].map((i) => COLUMN.foot[i] + (COLUMN.top[i] - COLUMN.foot[i]) * k); }, face = front - 0.03;
  for (let i = 0; i < n; i++) {
    const [lo, hi] = [y + (high * i) / n, y + (high * (i + 1)) / n], gap = i < n - 1 ? 0.028 : 0;
    for (const [from, to, color, kind, light] of [[lo, hi - gap, PALE, KIND.paint, LIT * 0.94], [hi - gap, hi, JOINT, KIND.paint, 0.4]]) {
      if (to - from < 0.01) continue;
      const [[p, q], [r, s]] = [edge(from), edge(to)];
      b.use(color, kind, { lit: light });
      sheet([[p, face, from], [q, face, from], [s, face, to], [r, face, to]], back(wsw));
      sheet([[p, face, from], [p, WIDE, from], [r, WIDE, to], [r, face, to]], back(se));
      sheet([[q, face, from], [q, front, from], [s, front, to], [s, face, to]], se);
      if (to > y + BAND) sheet([[q, face, from], [q, WIDE, from], [s, WIDE, to], [s, face, to]], se);
    }
  }
  // A line of shadow where it meets the panels beside it, as on the photo
  b.use(JOINT, KIND.paint, { lit: 0.4 });
  const [[, e0], [, e1]] = [edge(y), edge(top)];
  sheet([[e0, face - 0.003, y], [e0 + 0.025, face - 0.003, y], [e1 + 0.025, face - 0.003, top], [e1, face - 0.003, top]], back(wsw));
  yield;

  // Rails before the panes, and where people cannot walk on: up to where the rail of the covered way begins, see bridge.js.
  const inside = RAIL + 0.12, runs = [[[TOWER, RAIL], [END - RAIL, RAIL], wsw], [[END - RAIL, RAIL], [END - RAIL, WIDE - RAIL], back(se)], [[END - RAIL, WIDE - RAIL], [last, WIDE - RAIL], back(wsw)],
    [[COLUMN.foot[0], WIDE - RAIL], [head, WIDE - RAIL], back(wsw)]];
  for (const [p, q, to] of runs) rail(t, y, at(...p), at(...q), [to[0], to[2]]);
  solid([TOWER, 0.12], [TOWER, inside], [END - inside, inside], [END - inside, WIDE - inside], [last, WIDE - inside], [last, front], [far, front], held[1]);
  solid(held[0], [near, face], [COLUMN.foot[0], face], [COLUMN.foot[0], WIDE - inside], [head, WIDE - inside]);
  yield;
  b.use(LAMP, 0, { glow: 0.95 });
  for (let a = head + 2; a < END - 1; a += plain ? 4.8 : 2.4) for (const c of [3.2, 7.6, 12]) sheet([[a - 0.05, c - 0.9, top - 0.02], [a + 0.05, c - 0.9, top - 0.02], [a + 0.05, c + 0.9, top - 0.02], [a - 0.05, c + 0.9, top - 0.02]], DOWN);
}
