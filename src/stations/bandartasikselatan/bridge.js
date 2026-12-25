// The covered bridges of Bandar Tasik Selatan: glass walls on a low panel, a ceiling under a white roof, and posts every 2.6 m. A bridge is a polyline
// [x, z, metres above the ground] (the lines of `links` in shared/stations.js); its corners are mitred, so the walls meet without a gap. Nothing here
// needs three.js. The shapes are only as far as the photos and the map let us see them (docs/places/bandartasikselatan.md): the colours and the 3.2 m
// width are estimates.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat, mix } from '../../world/fronts.js';
import { LAMP, board } from '../parts.js';

export const HALF = 1.75; // the glass walls stand this far from the middle of the bridge

export const LOOK = {
  panel: 0xc3c8cb, post: 0xeceeee, glass: 0xa9c8d0, ceiling: 0xdfe3e4, roof: 0xeceeef, edge: 0x7d858b, frame: 0x6e767c,
};

const unit = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };

// The points of a bridge as the world has them: the ground under them and the floor, a direction along and the offset sideways at each.
export function plan(t, line, { trimFrom = 0, trimTo = 0 } = {}) {
  const pts = line.map(([x, z, h]) => ({ x, z, y: t.ground(x, z) + h }));
  const seg = (i) => unit(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
  const len = (i) => Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
  // Cut a piece off the first or the last end (the footbridge of KLIA Transit ends at the wall of the other bridge).
  const cut = (from, to, d) => {
    const l = len(from < to ? from : to), k = Math.min(0.95, d / l), a = pts[from], c = pts[to];
    Object.assign(a, { x: mix(a.x, c.x, k), z: mix(a.z, c.z, k), y: mix(a.y, c.y, k) });
  };
  if (trimFrom) cut(0, 1, trimFrom);
  if (trimTo) cut(pts.length - 1, pts.length - 2, trimTo);
  pts.forEach((p, i) => {
    const before = i ? seg(i - 1) : null, after = i < pts.length - 1 ? seg(i) : null;
    const [dx, dz] = before && after ? unit(before[0] + after[0], before[1] + after[1]) : before ?? after;
    const [sx, sz] = after ?? before; // one of the pieces, for the length of the mitre
    p.n = [dz, -dx]; // to the left when walking along
    p.mitre = 1 / Math.max(0.5, p.n[0] * sz - p.n[1] * sx);
  });
  return pts;
}

// A place on the bridge at piece i, a part s (0 to 1) of the way along it, o metres to the left and h metres over the floor.
export function at(pts, i, s, o, h) {
  const a = pts[i], c = pts[i + 1];
  const x = mix(a.x, c.x, s), z = mix(a.z, c.z, s), y = mix(a.y, c.y, s);
  const nx = mix(a.n[0] * a.mitre, c.n[0] * c.mitre, s), nz = mix(a.n[1] * a.mitre, c.n[1] * c.mitre, s);
  return [x + nx * o, y + h, z + nz * o];
}

// gaps: [x, z, radius, side] where one wall is left open for another bridge (side 1: left, -1: right).
export function* bridge(t, line, look = LOOK, { gaps = [], trimFrom = 0, trimTo = 0, roof = true } = {}) {
  const { b, g, plain } = t, pts = plan(t, line, { trimFrom, trimTo });
  const shut = (p, side) => !gaps.some(([x, z, r, k]) => k === side && Math.hypot(p[0] - x, p[2] - z) < r);
  for (let i = 0; i + 1 < pts.length; i++) {
    yield;
    const a = pts[i], c = pts[i + 1], long = Math.hypot(c.x - a.x, c.z - a.z), count = Math.max(1, Math.round(long / (plain ? 5.2 : 2.6)));
    for (let j = 0; j < count; j++) {
      const s0 = j / count, s1 = (j + 1) / count;
      const P = (s, o, h) => at(pts, i, s, o, h);
      for (const k of [-1, 1]) {
        // k = 1: the left wall. Panels below, glass above; the panel looks both ways, the glass out.
        const out = [pts[i].n[0] * k, 0, pts[i].n[1] * k], inward = [-out[0], 0, -out[2]];
        if (shut(P((s0 + s1) / 2, k * HALF, 0), k)) {
          b.use(look.panel, KIND.panel, { night: 0.35 });
          const low = [P(s0, k * HALF, -0.45), P(s1, k * HALF, -0.45), P(s1, k * HALF, 0.95), P(s0, k * HALF, 0.95)];
          flat(b, low, out);
          flat(b, low, inward);
          g.use(look.glass, KIND.glass, { glow: 0.03 });
          const up = [P(s0, k * HALF, 0.95), P(s1, k * HALF, 0.95), P(s1, k * HALF, 2.75), P(s0, k * HALF, 2.75)];
          flat(g, up, out);
          if (!plain) flat(g, up, inward);
        }
      }
      // Under the floor, the ceiling, the roof with a ridge, and the dark edges.
      b.use(look.frame, KIND.paint, { night: 0.2 });
      flat(b, [P(s0, -HALF - 0.1, -0.5), P(s1, -HALF - 0.1, -0.5), P(s1, HALF + 0.1, -0.5), P(s0, HALF + 0.1, -0.5)], DOWN);
      if (!roof) continue;
      b.use(look.ceiling, KIND.paint, { night: 0.5, lit: 0.12 });
      flat(b, [P(s0, -HALF, 2.8), P(s1, -HALF, 2.8), P(s1, HALF, 2.8), P(s0, HALF, 2.8)], DOWN);
      b.use(look.roof, KIND.ribs, { night: 0.08 });
      flat(b, [P(s0, -HALF - 0.25, 2.92), P(s1, -HALF - 0.25, 2.92), P(s1, 0, 3.3), P(s0, 0, 3.3)], UP);
      flat(b, [P(s0, 0, 3.3), P(s1, 0, 3.3), P(s1, HALF + 0.25, 2.92), P(s0, HALF + 0.25, 2.92)], UP);
      if (!plain) {
        b.use(look.edge, KIND.paint, { night: 0.2 });
        for (const k of [-1, 1]) {
          const q = [P(s0, k * (HALF + 0.25), 2.8), P(s1, k * (HALF + 0.25), 2.8), P(s1, k * (HALF + 0.25), 2.92), P(s0, k * (HALF + 0.25), 2.92)];
          flat(b, q, [pts[i].n[0] * k, 0, pts[i].n[1] * k]);
        }
        if (j % 2 === 0) {
          b.use(LAMP, 0, { glow: 0.9 });
          flat(b, [P(s0 + 0.3 / count, -0.12, 2.78), P(s1 - 0.3 / count, -0.12, 2.78), P(s1 - 0.3 / count, 0.12, 2.78), P(s0 + 0.3 / count, 0.12, 2.78)], DOWN);
        }
      }
    }
    // Posts at the ends of the bays: steel, with a beam across at the top.
    b.use(look.post, KIND.steel, { night: 0.4 });
    for (let j = i ? 1 : 0; j <= count; j++) {
      const s = j / count;
      for (const k of [-1, 1]) if (shut(at(pts, i, s, k * HALF, 0), k)) b.beam(at(pts, i, s, k * HALF, -0.45), at(pts, i, s, k * HALF, 2.85), 0.1, 0.14);
      if (!plain) b.beam(at(pts, i, s, -HALF, 2.85), at(pts, i, s, HALF, 2.85), 0.09, 0.12);
    }
  }
}

// A pier: a round column under the bridge with a cap across it; two columns with a beam between them (`apart` > 0) where a path runs below. lines: all the
// pieces of the bridge, to find the floor above the pier.
export function piers(t, list, lines) {
  const { b, plain, wall } = t, all = lines.map((line) => plan(t, line));
  for (const [x, z, apart] of list) {
    let best = null;
    for (const pts of all) {
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], c = pts[i + 1], dx = c.x - a.x, dz = c.z - a.z, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))), d = Math.hypot(a.x + dx * k - x, a.z + dz * k - z);
        if (!best || d < best.d) best = { d, y: mix(a.y, c.y, k), dir: unit(dx, dz) };
      }
    }
    const { y, dir: [ax, az] } = best;
    const spots = apart ? [-apart, apart].map((o) => [x - az * o, z + ax * o]) : [[x, z]];
    b.use(0xb9b6ae, KIND.concrete, { night: 0.25 });
    for (const [px, pz] of spots) {
      const g = t.ground(px, pz);
      b.tube([px, g - 0.4, pz], [px, y - 0.75, pz], 0.5, 0.5, plain ? 6 : 12, false);
      for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) wall(px + p * 0.42, pz + q * 0.42, px + q * 0.42, pz - p * 0.42, g - 0.4, y - 0.7);
    }
    b.beam([x - az * (apart + 1.9), y - 0.5, z + ax * (apart + 1.9)], [x + az * (apart + 1.9), y - 0.5, z - ax * (apart + 1.9)], 0.9, 0.5);
  }
}

// A sign that hangs under the roof across the bridge, in piece i of `line`, a part s (0 to 1) of the way along it. `ahead` is read by people who walk
// along the line, `behind` by people who come the other way (a name of a board, or null for a side that stays bare). The boards are 2.2 m wide, 0.45 m high.
export function hang(t, line, i, s, ahead, behind, { w = 2.2, h = 0.45, drop = 0.75 } = {}) {
  const { b } = t, pts = plan(t, line), [dx, dz] = unit(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z), [nx, nz] = [dz, -dx];
  const P = (o, y, d = 0) => { const [x, py, z] = at(pts, i, s, 0, y); return [x + nx * o + dx * d, py, z + nz * o + dz * d]; };
  const y1 = 2.8 - drop, y0 = y1 - h;
  b.use(0x3b4046, KIND.steel, { night: 0.5 });
  for (const k of [-1, 1]) b.beam(P(k * (w / 2 - 0.12), 2.8), P(k * (w / 2 - 0.12), y1), 0.04, 0.04);
  for (const y of [y0, y1]) b.beam(P(-w / 2, y), P(w / 2, y), 0.05, 0.05);
  if (ahead) board(t, ahead, [P(w / 2, y0, -0.03), P(-w / 2, y0, -0.03), P(-w / 2, y1, -0.03), P(w / 2, y1, -0.03)]);
  if (behind) board(t, behind, [P(-w / 2, y0, 0.03), P(w / 2, y0, 0.03), P(w / 2, y1, 0.03), P(-w / 2, y1, 0.03)]);
}
