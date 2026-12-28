// Published heights of towers, each with its source: scripts/heights/towers.json. They count more than any measuring.
//   { "name", "x", "z", "kind": "office", "flat", "condo" (a hotel) or "civic", "floors" or "metres", "source": a link }
// x, z is the middle (centroid) of the outline in the map, to 0.6 m. After a change: npm run data:heights

import { readFileSync } from 'node:fs';
import { STYLE } from '../../shared/kinds.js';
import { FLOOR } from './measure.mjs';
import { inRings } from './shapes.mjs';

export const PUBLISHED = JSON.parse(readFileSync(new URL('../heights/towers.json', import.meta.url)))
  .map(({ kind, metres, floors, ...t }) => ({ ...t, kind: STYLE[kind], h: metres ?? Math.round((floors * FLOOR[STYLE[kind]] + 0.4) * 10) / 10 }));

// The building that is meant: the one with this outline. cut: measure-heights.mjs has already put new towers on lower parts. If this is one of them, the tower
// on it is meant, and of two the one that got this height before, or else the highest.
export function meant({ x, z, h }, buckets, cut) {
  const b = buckets.at(x, z).find((q) => !q.min && q.kind !== STYLE.canopy && Math.hypot(q.cx - x, q.cz - z) < 0.6);
  if (!b || b.known || !cut) return b;
  const on = [...buckets.in(...b.box)].filter((q) => q !== b && !q.min && q.h > b.h && q.area > 150 && inRings(b.rings, q.cx, q.cz)).sort((p, q) => q.h - p.h);
  return on.find((q) => q.known && Math.abs(q.h - h) < 0.06) ?? on[0] ?? b;
}
