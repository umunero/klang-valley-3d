// What a ray meets on its way through a place, for panggong.test.js: raysOf(faces) takes triangles as scripts/stations/faces.js wants them, and gives
// meets(eye, dir): a list of [how far in lengths of dir, the triangle, is it seen from its front], near ones first.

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
