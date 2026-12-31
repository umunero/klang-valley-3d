// Unpacks a tile file. All positions are metres from the north-west corner of the tile.

import { AREA, PITCHED } from '../../shared/kinds.js';
import { TILE } from '../../shared/geo.js';
import { settle } from '../../shared/grounds.js';
import { mendLinks } from '../../shared/links.js';
import { mend } from '../../shared/stations.js';
import { closeEnds } from './ends.js';
import { leaveStreets } from './feet.js';
import { level } from './levels.js';
import { reachRoads } from './stairs.js';

// An opening in the ground, as makeTile() notes it for the grass. The files have some over the tracks, from a time when these were see-through places in the picture of
// the ground. Now the tracks tell where the ground is cut open, see openGround() in src/transit/track.js.
export const HOLE = 99;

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

// terrain: the heights of the land, see closeEnds().
export function decode(t, tx, tz, terrain) {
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
  while (r.more()) {
    const area = { kind: r.next(), rings: r.rings() };
    if (area.kind !== HOLE) tile.areas.push(area);
  }
  settle(tile); // before mend(): what somebody says there by hand has the last word
  r = reader(t.w);
  while (r.more()) tile.rivers.push({ width: r.next() / 10, pts: r.points(r.next()) });
  return leaveStreets(reachRoads(closeEnds(level(mendLinks(mend(tile))), terrain), terrain), terrain);
}

// Is this a sports field that gets white lines? Areas are cut 4 m outside of the tile: not a field then.
export const isField = ({ kind, rings: [r] }) => (kind === AREA.pitch || kind === AREA.court) && r.length >= 8 && r.length <= 12 && r.every((v) => v > -3.8 && v < TILE + 3.8);

// Water, and what the picture of the ground shows on top of it, such as a square
const isWet = ({ kind }) => kind >= AREA.water;

const CLOSE = 16; // metres: what is closer than this to the edge of a tile matters on the other side too

// The space that a line takes: [x0, x1, z0, z1]
function extent(pts) {
  const box = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < pts.length; i += 2) {
    box[0] = Math.min(box[0], pts[i]);
    box[1] = Math.max(box[1], pts[i]);
    box[2] = Math.min(box[2], pts[i + 1]);
    box[3] = Math.max(box[3], pts[i + 1]);
  }
  return box;
}

// The part of a tile that its neighbours need: houses, roads, whole sports fields and water close to the edge.
export function rimOf({ ox, oz, buildings, roads, areas, rivers }) {
  const close = (pts) => {
    const [x0, x1, z0, z1] = extent(pts);
    return x0 < CLOSE || z0 < CLOSE || x1 > TILE - CLOSE || z1 > TILE - CLOSE;
  };
  return { ox, oz, buildings: buildings.filter((b) => close(b.rings[0])), roads: roads.filter((e) => close(e.pts)), areas: areas.filter((a) => (isField(a) || isWet(a)) && close(a.rings[0])), rivers: rivers.filter((r) => close(r.pts)) };
}

// What lies in the tiles around and reaches into a tile: houses, roads (or only the grass beside them) and
// sports fields that are whole there. And the water at its edge, as those tiles have it: areas and rivers, with dx, dz, the corner of
// their tile seen from this one. around: these tiles, or their rims.
export function beyond(around, { ox, oz }) {
  const buildings = [], roads = [], fields = [], areas = [], rivers = [];
  for (const t of around) {
    const dx = t.ox - ox, dz = t.oz - oz;
    const reaches = (pts) => {
      const [x0, x1, z0, z1] = extent(pts);
      return x1 + dx > -CLOSE && x0 + dx < TILE + CLOSE && z1 + dz > -CLOSE && z0 + dz < TILE + CLOSE;
    };
    const moved = (pts) => pts.map((v, i) => v + (i % 2 ? dz : dx));
    for (const b of t.buildings) if (reaches(b.rings[0])) buildings.push({ ...b, rings: b.rings.map(moved), ...(b.whole ? { whole: moved(b.whole) } : {}) });
    for (const e of t.roads) if (reaches(e.pts)) roads.push({ ...e, pts: moved(e.pts) });
    for (const a of t.areas) {
      if (!reaches(a.rings[0])) continue;
      if (isField(a)) fields.push({ ...a, rings: a.rings.map(moved) });
      if (isWet(a)) areas.push({ ...a, rings: a.rings.map(moved), dx, dz });
    }
    for (const r of t.rivers) if (reaches(r.pts)) rivers.push({ ...r, pts: moved(r.pts), dx, dz });
  }
  return { buildings, roads, fields, areas, rivers };
}
