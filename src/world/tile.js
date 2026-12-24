// Unpacks a tile file. All positions are metres from the north-west corner of the tile.

import { PITCHED } from '../../shared/kinds.js';
import { TILE } from '../../shared/geo.js';
import { mend } from '../../shared/stations.js';

function reader(a) {
  let i = 0;
  const points = (n) => {
    const out = new Float32Array(n * 2);
    let x = 0, z = 0;
    for (let k = 0; k < n; k++) {
      out[k * 2] = (x += a[i++]) / 10;
      out[k * 2 + 1] = (z += a[i++]) / 10;
    }
    return out;
  };
  return {
    more: () => i < a.length,
    next: () => a[i++],
    points,
    rings: () => {
      const out = new Array(a[i++]);
      for (let k = 0; k < out.length; k++) out[k] = points(a[i++]);
      return out;
    },
  };
}

export function decode(t, tx, tz) {
  const tile = { tx, tz, ox: tx * TILE, oz: tz * TILE, names: t.n, buildings: [], roads: [], areas: [], rivers: [], trees: t.t, columns: t.c, places: t.p };
  let r = reader(t.b);
  while (r.more()) {
    const code = r.next();
    const h = r.next() / 10, min = r.next() / 10;
    tile.buildings.push({ style: code & 15, pitched: (code & PITCHED) > 0, h, min, rings: r.rings() });
  }
  r = reader(t.r);
  while (r.more()) {
    const e = {
      cls: r.next(), flags: r.next(), name: r.next(), width: r.next() / 10, lanes: r.next(),
      a: r.next(), b: r.next(), ta: r.next() / 10, tb: r.next() / 10, n: r.next(),
    };
    e.pts = r.points(e.n);
    e.lift = null;
    if (e.flags & 64) {
      e.lift = new Float32Array(e.n);
      let h = 0;
      for (let k = 0; k < e.n; k++) e.lift[k] = (h += r.next()) / 10;
    }
    tile.roads.push(e);
  }
  r = reader(t.a);
  while (r.more()) tile.areas.push({ kind: r.next(), rings: r.rings() });
  r = reader(t.w);
  while (r.more()) tile.rivers.push({ width: r.next() / 10, pts: r.points(r.next()) });
  return mend(tile);
}
