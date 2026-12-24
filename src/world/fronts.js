// Helpers for buildings that stand at an angle: long fronts, sloping pieces and curved roofs, built with
// Build (build.js). Nothing here needs three.js. A place on the ground is [x, z], a point is [x, y, z].

import { cross, triangles } from './build.js';

export const UP = [0, 1, 0], DOWN = [0, -1, 0];
export const mix = (a, b, t) => a + (b - a) * t;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const back = (v) => [-v[0], -v[1], -v[2]];
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return l > 1e-6 ? [v[0] / l, v[1] / l, v[2] / l] : null; };

// The middle of an outline.
export const middle = (ring) => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];

// A straight front between two places. at(s, y, o) is a point on it: s metres along, y up, o metres out.
// Out is to the left when walking from the first place to the second (seen from above, with north at the top).
export function front(from, to) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / long, dz = (to[1] - from[1]) / long;
  return { long, along: [dx, 0, dz], out: [dz, 0, -dx], at: (s, y, o = 0) => [from[0] + dx * s + dz * o, y, from[1] + dz * s - dx * o] };
}

// A flat piece that looks towards `to`, whatever the order of its corners.
export function flat(b, points, to, uvs = null) {
  const n = [0, 0, 0];
  for (let i = 2; i < points.length; i++) {
    const c = cross(minus(points[i - 1], points[0]), minus(points[i], points[0]));
    for (let k = 0; k < 3; k++) n[k] += c[k];
  }
  if (dot(n, to) >= 0) b.face(points, null, uvs);
  else b.face([...points].reverse(), null, uvs && [...uvs].reverse());
}

// A curved piece of nu by nv parts: at(u, v) gives its points, u and v from 0 to 1. It looks towards `to`,
// a direction or a function of u and v. uv(u, v) gives the metres on the surface.
export function sheet(b, nu, nv, at, to, uv = null) {
  const points = [], dirs = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) points.push(at(i / nu, j / nv));
  const id = (i, j) => j * (nu + 1) + i;
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const across = minus(points[id(Math.min(nu, i + 1), j)], points[id(Math.max(0, i - 1), j)]);
      const along = minus(points[id(i, Math.min(nv, j + 1))], points[id(i, Math.max(0, j - 1))]);
      const want = typeof to === 'function' ? to(i / nu, j / nv) : to;
      const n = unit(cross(across, along)) ?? unit(want);
      dirs.push(dot(n, want) < 0 ? back(n) : n);
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      const p = c.map(([k, l]) => points[id(k, l)]);
      const n = cross(minus(p[2], p[0]), minus(p[3], p[1]));
      if (dot(n, dirs[id(i, j)]) + dot(n, dirs[id(i + 1, j + 1)]) < 0) c.reverse();
      b.face(c.map(([k, l]) => points[id(k, l)]), c.map(([k, l]) => dirs[id(k, l)]), uv && c.map(([k, l]) => uv(k / nu, l / nv)));
    }
  }
}

// A level or sloping area with any outline. high: its height, or how it changes with x and z.
export function area(b, ring, high, to) {
  const y = typeof high === 'function' ? high : () => high;
  for (const t of triangles(ring)) flat(b, t.map((i) => [ring[i][0], y(...ring[i]), ring[i][1]]), to);
}

// An upright wall between two places, looking away from the place `inside`. low, top: one height, or one for each end.
export function wall(b, p, q, low, top, inside, uvs = null) {
  const to = [(p[0] + q[0]) / 2 - inside[0], 0, (p[1] + q[1]) / 2 - inside[1]];
  const [l0, l1] = Array.isArray(low) ? low : [low, low], [t0, t1] = Array.isArray(top) ? top : [top, top];
  flat(b, [[p[0], l0, p[1]], [q[0], l1, q[1]], [q[0], t1, q[1]], [p[0], t0, p[1]]], to, uvs);
}

// A box along a front, without its back. ends: with its two short sides.
export function slab(b, w, s0, s1, y0, y1, o0, o1, ends = true) {
  const c = w.at;
  flat(b, [c(s0, y0, o1), c(s1, y0, o1), c(s1, y1, o1), c(s0, y1, o1)], w.out, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]]);
  flat(b, [c(s0, y1, o0), c(s1, y1, o0), c(s1, y1, o1), c(s0, y1, o1)], UP);
  flat(b, [c(s0, y0, o0), c(s1, y0, o0), c(s1, y0, o1), c(s0, y0, o1)], DOWN);
  if (!ends) return;
  flat(b, [c(s0, y0, o0), c(s0, y0, o1), c(s0, y1, o1), c(s0, y1, o0)], back(w.along));
  flat(b, [c(s1, y0, o0), c(s1, y0, o1), c(s1, y1, o1), c(s1, y1, o0)], w.along);
}
