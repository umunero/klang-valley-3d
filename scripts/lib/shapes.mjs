// Polygon helpers for the data scripts. A ring is a flat array [x, z, x, z, ...] without a repeated end point.

export function ringArea(r) {
  let a = 0;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1];
  return a / 2;
}

export function centroid(r) {
  let a = 0, x = 0, z = 0;
  const ox = r[0], oz = r[1];
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const c = (r[j] - ox) * (r[i + 1] - oz) - (r[i] - ox) * (r[j + 1] - oz);
    a += c;
    x += (r[j] + r[i] - 2 * ox) * c;
    z += (r[j + 1] + r[i + 1] - 2 * oz) * c;
  }
  if (Math.abs(a) < 1e-6) return [ox, oz];
  return [ox + x / (3 * a), oz + z / (3 * a)];
}

export function bounds(r) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < r.length; i += 2) {
    if (r[i] < x0) x0 = r[i];
    if (r[i] > x1) x1 = r[i];
    if (r[i + 1] < z0) z0 = r[i + 1];
    if (r[i + 1] > z1) z1 = r[i + 1];
  }
  return [x0, z0, x1, z1];
}

export function inRing(r, x, z) {
  let hit = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const zi = r[i + 1], zj = r[j + 1];
    if (zi > z !== zj > z && x < ((r[j] - r[i]) * (z - zi)) / (zj - zi) + r[i]) hit = !hit;
  }
  return hit;
}

export const inRings = (rings, x, z) => rings.reduce((hit, r) => hit !== inRing(r, x, z), false);

// Drops repeated points and points that sit on a straight line between their neighbours.
export function clean(r, tol = 0.15) {
  let pts = [];
  for (let i = 0; i < r.length; i += 2) {
    const n = pts.length;
    if (n && Math.hypot(r[i] - pts[n - 2], r[i + 1] - pts[n - 1]) < 0.05) continue;
    pts.push(r[i], r[i + 1]);
  }
  const n0 = pts.length;
  if (n0 > 2 && Math.hypot(pts[0] - pts[n0 - 2], pts[1] - pts[n0 - 1]) < 0.05) pts.length -= 2;
  for (let pass = 0; pass < 2; pass++) {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n; i += 2) {
      const m = out.length;
      const ax = m ? out[m - 2] : pts[(i - 2 + n) % n], az = m ? out[m - 1] : pts[(i - 1 + n) % n];
      const cx = pts[(i + 2) % n], cz = pts[(i + 3) % n];
      const dx = cx - ax, dz = cz - az;
      const len = Math.hypot(dx, dz);
      const off = len < 1e-6 ? 0 : Math.abs(dx * (pts[i + 1] - az) - dz * (pts[i] - ax)) / len;
      if (off < tol && n - (i - m) > 6) continue;
      out.push(pts[i], pts[i + 1]);
    }
    pts = out;
  }
  return pts;
}

function clipSide(r, axis, limit, keepLess) {
  const out = [];
  const inside = (v) => (keepLess ? v <= limit : v >= limit);
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const a = r[j + axis], c = r[i + axis];
    if (inside(a) !== inside(c)) {
      const t = (limit - a) / (c - a);
      out.push(r[j] + (r[i] - r[j]) * t, r[j + 1] + (r[i + 1] - r[j + 1]) * t);
    }
    if (inside(c)) out.push(r[i], r[i + 1]);
  }
  return out;
}

export function clipRing(r, x0, z0, x1, z1) {
  let out = clipSide(r, 0, x0, false);
  if (out.length) out = clipSide(out, 0, x1, true);
  if (out.length) out = clipSide(out, 1, z0, false);
  if (out.length) out = clipSide(out, 1, z1, true);
  return out.length >= 6 ? out : null;
}

// Joins ways that share their end points into rings. Pieces outside the map data are missing, so some
// lines stay open: their loose ends are joined to the closest other one that is at most gap metres away.
// What still has a loose end then is left out, like a river with only one bank on the map.
export function joinRings(ways, region, gap) {
  const rings = [], open = [];
  for (const w of ways) {
    if (w.length < 2) continue;
    if (w[0] === w[w.length - 1]) rings.push(w.slice(0, -1));
    else open.push(w);
  }
  const ends = new Map();
  const add = (k, i) => (ends.get(k) ?? ends.set(k, []).get(k)).push(i);
  open.forEach((w, i) => {
    add(w[0], i);
    add(w[w.length - 1], i);
  });
  const used = new Uint8Array(open.length), lines = [];
  for (let i = 0; i < open.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    let line = [...open[i]];
    // To one end, then to the other.
    for (let side = 0; side < 2 && line[0] !== line[line.length - 1]; side++) {
      for (;;) {
        const tip = line[line.length - 1], next = ends.get(tip).find((k) => !used[k]);
        if (next === undefined) break;
        used[next] = 1;
        const w = open[next];
        if (w[0] === tip) for (let k = 1; k < w.length; k++) line.push(w[k]);
        else for (let k = w.length - 2; k >= 0; k--) line.push(w[k]);
        if (tip !== line[0] && line[line.length - 1] === line[0]) break;
      }
      line = line.reverse();
    }
    if (line[0] === line[line.length - 1]) rings.push(line.slice(0, -1));
    else lines.push(line);
  }

  // Loose ends: number 2i is the start of line i, 2i + 1 its end.
  const { x, z } = region, tip = (e) => (e & 1 ? lines[e >> 1][lines[e >> 1].length - 1] : lines[e >> 1][0]);
  const pairs = [];
  for (let e = 0; e < lines.length * 2; e++) {
    for (let f = e + 1; f < lines.length * 2; f++) {
      const d = Math.hypot(x[tip(e)] - x[tip(f)], z[tip(e)] - z[tip(f)]);
      if (d <= gap) pairs.push([d, e, f]);
    }
  }
  const mate = new Int32Array(lines.length * 2).fill(-1);
  for (const [, e, f] of pairs.sort((p, q) => p[0] - q[0])) {
    if (mate[e] >= 0 || mate[f] >= 0) continue;
    mate[e] = f;
    mate[f] = e;
  }
  const seen = new Uint8Array(lines.length);
  for (let i = 0; i < lines.length; i++) {
    if (seen[i]) continue;
    const ring = [];
    let e = i * 2; // we come in at this end of a line
    while (e >= 0 && !seen[e >> 1]) {
      seen[e >> 1] = 1;
      ring.push(...(e & 1 ? [...lines[e >> 1]].reverse() : lines[e >> 1]));
      e = mate[e ^ 1];
    }
    if (e === i * 2 && ring.length >= 3) rings.push(ring);
  }
  return rings;
}

export function toRing(region, nodes) {
  const n = nodes.length > 1 && nodes[0] === nodes[nodes.length - 1] ? nodes.length - 1 : nodes.length;
  const r = new Array(n * 2);
  for (let i = 0; i < n; i++) {
    r[i * 2] = region.x[nodes[i]];
    r[i * 2 + 1] = region.z[nodes[i]];
  }
  return r;
}

// A grid of buckets for quickly finding the shapes near a point.
export class Buckets {
  constructor(size) {
    this.size = size;
    this.map = new Map();
  }
  add(item, x0, z0, x1, z1) {
    const s = this.size;
    for (let i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) {
      for (let j = Math.floor(z0 / s); j <= Math.floor(z1 / s); j++) {
        const k = i * 100003 + j;
        const list = this.map.get(k);
        if (list) list.push(item);
        else this.map.set(k, [item]);
      }
    }
  }
  at(x, z) {
    return this.map.get(Math.floor(x / this.size) * 100003 + Math.floor(z / this.size)) ?? [];
  }
  // Every item in the buckets touched by a box, without repeats.
  in(x0, z0, x1, z1) {
    const s = this.size;
    const out = new Set();
    for (let i = Math.floor(x0 / s); i <= Math.floor(x1 / s); i++) {
      for (let j = Math.floor(z0 / s); j <= Math.floor(z1 / s); j++) {
        for (const item of this.map.get(i * 100003 + j) ?? []) out.add(item);
      }
    }
    return out;
  }
}

// Distance from a point to a segment, and how far along the segment the nearest point is (0..1).
export function toSegment(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  return [Math.hypot(ax + t * dx - x, az + t * dz - z), t];
}

// Where two segments cross, as the fraction along the first one, or -1.
export function crossing(ax, az, bx, bz, cx, cz, dx, dz) {
  const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz;
  const den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-9) return -1;
  const t = ((cx - ax) * sz - (cz - az) * sx) / den;
  const u = ((cx - ax) * rz - (cz - az) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
}
