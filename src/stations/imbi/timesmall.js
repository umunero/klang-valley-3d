// Berjaya Times Square: the mall under the two towers. Walls, roofs and the round things on the roof of the front block.
// The front on Jalan Imbi has its own file (timesfront.js). See docs/places/timessquare.md.

import { KIND } from '../../world/build.js';
import { UP, area, mix, wall } from '../../world/fronts.js';
import { C, footAt, pier, rect, sheet } from './timesparts.js';
import { DRUMS, PARTS, at, inside, middle } from './timesplan.js';

const PIECE = 7; // the longest piece of a wall, so that its foot follows the land

// What the walls of a part are made of: dark windows in bands, brown or salmon; the glass bulge is black glass.
function paint(b, kind) {
  if (kind === 'glass') b.use(C.black, KIND.glass, { night: 0.3 });
  else b.use(kind === 'salmon' ? C.salmon : C.stone, KIND.tower, { night: 0.2 });
}

// A box on a roof, with its sides along the frame.
function block(b, u0, u1, v0, v1, y0, y1) {
  const ring = rect(u0, u1, v0, v1), mid = [(ring[0][0] + ring[2][0]) / 2, (ring[0][1] + ring[2][1]) / 2];
  ring.forEach((p, i) => wall(b, p, ring[(i + 1) % 4], y0, y1, mid));
  area(b, ring, y1, UP);
}

export function* podium(t, lv) {
  const { b, plain } = t;
  for (const p of PARTS) {
    const own = lv.of(p);
    for (const side of lv.sides(p)) {
      if (p.id === 'front' && side.i === 0) continue; // the front on Jalan Imbi
      for (const run of side.runs) {
        paint(b, p.kind);
        const n = Math.max(1, Math.ceil((run.s1 - run.s0) / PIECE));
        for (let k = 0; k < n; k++) {
          const s0 = mix(run.s0, run.s1, k / n), s1 = mix(run.s0, run.s1, (k + 1) / n);
          sheet(b, side.w, s0, s1, run.y || [footAt(t, side.w, s0) - 0.4, footAt(t, side.w, s1) - 0.4], own.roof, 0, own.ys);
        }
        // A low wall round the roof.
        if (!plain) {
          b.use(C.roof, KIND.concrete, { night: 0.2 });
          pier(b, side.w, run.s0, run.s1, own.roof, own.roof + 0.9, -0.3, 0, 0);
        }
      }
    }
    b.use(C.roof, KIND.concrete, { night: 0.2 });
    area(b, p.poly.map(([u, v]) => at(u, v)), own.roof, UP);
    yield;
  }
  if (plain) return;
  // Plant rooms on the roofs, by the middle of the bigger parts.
  b.use(0x8e9296, KIND.panel, { night: 0.25 });
  for (const p of PARTS) {
    if (p.id === 'front' || p.id === 'glass') continue;
    const [u, v] = middle(p.poly), own = lv.of(p), boxes = [[-9, 9, -4, 4, 3.6], [11, 17, 3, 9, 2.6]];
    for (const [a, c, d, e, h] of boxes) if ([[a, d], [c, d], [c, e], [a, e]].every(([x, y]) => inside(p.poly, u + x, v + y))) block(b, u + a, u + c, v + d, v + e, own.roof, own.roof + h);
  }
  // The two round things on the roof of the front block, the first with a pointed roof.
  const own = lv.of(PARTS[0]);
  for (const [u, v, r, high, point] of DRUMS) {
    const [x, z] = at(u, v), y = own.roof;
    paint(b, 'stone');
    b.tube([x, y, z], [x, y + high, z], r, r, 14, true);
    if (point) b.use(0x5b4a40, KIND.stone, { night: 0.3 }).tube([x, y + high, z], [x, y + high + 2.4, z], r + 0.5, 0.2, 14, false);
  }
}
