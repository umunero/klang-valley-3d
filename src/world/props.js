// Simple solid shapes with a colour and night light per point.

import * as THREE from 'three';

export class Solid {
  constructor() {
    this.pos = [];
    this.dir = [];
    this.paint = [];
    this.idx = [];
    this.color = [128, 128, 128, 0];
  }

  // Sets the colour for everything added next. Glow is how bright it shines at night, 0 to 1.
  use(hex, glow = 0) {
    this.color = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255, glow * 255];
    return this;
  }

  face(points, normal) {
    const n = this.pos.length / 3;
    if (!normal) {
      const [a, b, c] = points;
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...normal) || 1;
      normal = normal.map((x) => x / l);
    }
    for (const p of points) {
      this.pos.push(...p);
      this.dir.push(...normal);
      this.paint.push(...this.color);
    }
    for (let i = 2; i < points.length; i++) this.idx.push(n, n + i - 1, n + i);
    return this;
  }

  // A box from corner to corner. at(x, y, z) can bend or turn it.
  box(x0, y0, z0, x1, y1, z1, at = (x, y, z) => [x, y, z]) {
    const p = (x, y, z) => at(x ? x1 : x0, y ? y1 : y0, z ? z1 : z0);
    this.face([p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)]);
    this.face([p(1, 0, 0), p(0, 0, 0), p(0, 1, 0), p(1, 1, 0)]);
    this.face([p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1)]);
    this.face([p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)]);
    this.face([p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0)]);
    this.face([p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)]);
    return this;
  }

  // A round pipe or cone between two points.
  tube(a, b, r0, r1 = r0, sides = 8, caps = true) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...d) || 1;
    const w = d.map((v) => v / l);
    const t = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let u = [t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]];
    const ul = Math.hypot(...u);
    u = u.map((v) => v / ul);
    const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
    const n = this.pos.length / 3;
    for (let i = 0; i <= sides; i++) {
      const q = (i / sides) * Math.PI * 2, c = Math.cos(q), s = Math.sin(q);
      const o = u.map((x, k) => x * c + v[k] * s);
      this.pos.push(...a.map((x, k) => x + o[k] * r0), ...b.map((x, k) => x + o[k] * r1));
      this.dir.push(...o, ...o);
      this.paint.push(...this.color, ...this.color);
      if (i) {
        const k = n + i * 2;
        this.idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
      }
    }
    if (caps) {
      const ring = (c, r, flip) => {
        const pts = [];
        for (let i = 0; i < sides; i++) {
          const q = ((flip ? sides - i : i) / sides) * Math.PI * 2;
          pts.push(c.map((x, k) => x + (u[k] * Math.cos(q) + v[k] * Math.sin(q)) * r));
        }
        this.face(pts, flip ? w.map((x) => -x) : w);
      };
      if (r0 > 0.01) ring(a, r0, true);
      if (r1 > 0.01) ring(b, r1, false);
    }
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.dir, 3));
    g.setAttribute('aPaint', new THREE.BufferAttribute(Uint8Array.from(this.paint), 4, true));
    g.setIndex(this.idx);
    return g;
  }
}
