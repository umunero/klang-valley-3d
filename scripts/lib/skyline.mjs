// Tall buildings that stay visible from far away, as simple boxes: eight numbers for each, for public/data/skyline.bin.

const TALL = 40, LEAST = 60; // metres, and square metres of ground
const dm = (v) => Math.round(v * 10);

export function skylineOf(buildings) {
  const out = [];
  for (const b of buildings) {
    if (b.h < TALL || b.area < LEAST) continue;
    const r = b.rings[0];
    let best = [Infinity];
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const a = Math.atan2(r[i + 1] - r[j + 1], r[i] - r[j]), c = Math.cos(a), s = Math.sin(a);
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (let k = 0; k < r.length; k += 2) {
        const u = r[k] * c + r[k + 1] * s, v = -r[k] * s + r[k + 1] * c;
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      }
      const size = (u1 - u0) * (v1 - v0);
      if (size < best[0]) best = [size, u1 - u0, v1 - v0, a, ((u0 + u1) / 2) * c - ((v0 + v1) / 2) * s, ((u0 + u1) / 2) * s + ((v0 + v1) / 2) * c];
    }
    const [box, w, d, a, x, z] = best;
    const fill = Math.sqrt(Math.min(1, b.area / box)); // slimmer than the box when the shape is not a plain block
    out.push(Math.round(x), Math.round(z), dm(w * fill), dm(d * fill), Math.round(a * 100), Math.round(b.h), Math.round(b.min), b.kind);
  }
  return out;
}
