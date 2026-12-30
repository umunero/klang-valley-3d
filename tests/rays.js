// What a ray meets on its way through a place. For panggong.test.js: raysOf(faces) takes triangles as scripts/stations/faces.js wants them, and gives
// meets(eye, dir): a list of [how far in lengths of dir, the triangle, is it seen from its front], near ones first. For corners.test.js and road-rails.test.js: hollows().

import { cross, dot, minus } from '../scripts/stations/faces.js';

export function raysOf(faces) {
  // A tree of boxes: each holds up to 6 triangles, or two smaller boxes.
  const box = (list) => {
    const low = [0, 1, 2].map((k) => list.reduce((v, t) => Math.min(v, t.low[k]), Infinity)), top = [0, 1, 2].map((k) => list.reduce((v, t) => Math.max(v, t.top[k]), -Infinity));
    if (list.length <= 6) return { low, top, list };
    const wide = minus(top, low), k = wide.indexOf(Math.max(...wide)), sorted = [...list].sort((a, b) => a.low[k] + a.top[k] - b.low[k] - b.top[k]), half = sorted.length >> 1;
    return { low, top, two: [box(sorted.slice(0, half)), box(sorted.slice(half))] };
  };
  const all = box(faces);
  return (eye, dir) => {
    const met = [], open = [all];
    while (open.length) {
      const { low, top, list, two } = open.pop();
      let from = 0, to = Infinity;
      for (let k = 0; k < 3; k++) {
        const a = (low[k] - 1e-6 - eye[k]) / dir[k], b = (top[k] + 1e-6 - eye[k]) / dir[k];
        from = Math.max(from, Math.min(a, b));
        to = Math.min(to, Math.max(a, b));
      }
      if (from > to) continue;
      if (two) open.push(...two);
      else {
        for (const t of list) {
          const h = cross(dir, t.g), a = dot(t.e, h), s = minus(eye, t.pts[0]), u = dot(s, h) / a, q = cross(s, t.e), v = dot(dir, q) / a, far = dot(t.g, q) / a;
          if (Math.abs(a) > 1e-12 && u >= 0 && v >= 0 && u + v <= 1 && far > 1e-4) met.push([far, t, a > 0]);
        }
      }
    }
    return met.sort((a, b) => a[0] - b[0]);
  };
}

// What does a look from a place in a direction meet first? If that is the back of something, one looks into a thing that is open there. Returns how far it is then, else 0
function backs({ pos, idx }) {
  const all = Array.from({ length: idx.length / 3 }, (_, i) => [0, 1, 2].flatMap((k) => [...pos.subarray(idx[i * 3 + k] * 3, idx[i * 3 + k] * 3 + 3)]));
  return (x, y, z, dx, dy, dz) => {
    let far = Infinity, back = false;
    for (const [px, py, pz, qx, qy, qz, rx, ry, rz] of all) {
      const ux = qx - px, uy = qy - py, uz = qz - pz, vx = rx - px, vy = ry - py, vz = rz - pz, hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; // as Möller and Trumbore do it
      if (Math.abs(det) < 1e-9) continue;
      const sx = x - px, sy = y - py, sz = z - pz, u = (sx * hx + sy * hy + sz * hz) / det, cx = sy * uz - sz * uy, cy = sz * ux - sx * uz, cz = sx * uy - sy * ux, v = (dx * cx + dy * cy + dz * cz) / det;
      const t = u < 0 || u > 1 || v < 0 || u + v > 1 ? 0 : (vx * cx + vy * cy + vz * cz) / det;
      if (t > 1e-3 && t < far + (det > 0 ? 1e-4 : -1e-4)) [far, back] = [t, det < 0]; // two faces back to back hide each other
    }
    return back ? far : 0;
  };
}

// Looks from the eyes to the places, both lists of [x, y, z]. Returns where such a look ends in something hollow that counts(x, z)
export function hollows(mesh, eyes, places, counts) {
  const back = backs(mesh), found = [], beside = [[0.012, 0, 0], [-0.012, 0, 0], [0, 0.012, 0], [0, -0.012, 0], [0, 0, 0.012], [0, 0, -0.012]];
  for (const eye of eyes) {
    if ([[0.01, 1, 0.02], [1, 0.01, 0.02], [-1, 0.01, 0.03], [0.02, 0.01, 1], [0.03, 0.01, -1]].some((way) => back(...eye, ...way))) continue; // in the solid part of a ramp
    for (const place of places) {
      const to = place.map((v, j) => v - eye[j]), far = back(...eye, ...to), at = eye.map((v, j) => v + to[j] * far);
      if (far && counts(at[0], at[2]) && beside.every((by) => back(...eye, ...to.map((v, j) => v + by[j])))) found.push(at); // not just along an edge
    }
  }
  return found;
}
