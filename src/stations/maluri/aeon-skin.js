// Tools for dressing the two wings of AEON Maluri: a skin that follows the ground along every wall of an outline, openings and canopies in it, a
// lattice of diagonal bands, and the name in plain block letters made of flat pieces (so that it is sharp from afar and glows at night, and takes
// no room in the picture of the boards). The wrap() of the lead (wrap.js) starts every band at one height; here each piece starts at the ground
// beside it, because the real site slopes by 5 to 7 metres.
// A place on the ground is [x, z], a point [x, y, z]; "s" is metres along a wall, "o" metres out of it.

import { KIND } from '../../world/build.js';
import { DOWN, UP, flat, front, mix } from '../../world/fronts.js';

const area = (ring) => ring.reduce((s, [x, z], i) => { const [p, q] = ring[(i + 1) % ring.length]; return s + (x * q - p * z) / 2; }, 0);

export class Skin {
  // ring: the corners of the building, as the map has them. off: how far in front of its walls the skin stands.
  constructor(t, ring, { off = 0.45, base = 0 } = {}) {
    const n = ring.length, sign = area(ring) >= 0 ? 1 : -1;
    Object.assign(this, { t, ring, off, n, base });
    this.sides = ring.map((p, i) => { const w = front(p, ring[(i + 1) % n]); return sign > 0 ? w : { ...w, out: w.out.map((v) => -v) }; });
  }

  // The corner of the outer skin at the end of wall i - 1 and the start of wall i, pushed out by o and met. Sharp corners are cut at 3 times.
  corner(i, o) {
    const { sides, ring, n } = this, [n0, n1] = [sides[(i + n - 1) % n].out, sides[i % n].out], k = Math.max(0.3, 1 + n0[0] * n1[0] + n0[2] * n1[2]);
    return [ring[i % n][0] + ((n0[0] + n1[0]) * o) / k, ring[i % n][1] + ((n0[2] + n1[2]) * o) / k];
  }

  // How far the skin of wall i reaches along it, from the start to the end: s of its two ends, in metres along the wall of the map (before the start
  // is negative). At a corner that sticks out it reaches round it, at a notch it goes on a little past the end of the wall.
  reach(i, o = this.off) {
    const w = this.sides[i], p = this.corner(i, o), q = this.corner(i + 1, o), a = w.along, from = this.ring[i % this.n], to = this.ring[(i + 1) % this.n];
    return [(p[0] - from[0]) * a[0] + (p[1] - from[1]) * a[2], w.long + (q[0] - to[0]) * a[0] + (q[1] - to[1]) * a[2]];
  }

  // The point s metres along wall i, y up, o metres out of the wall of the map.
  at(i, s, y, o = this.off) {
    return this.sides[i].at(s, y, o);
  }

  // The ground in front of wall i at s.
  ground(i, s, o = this.off) {
    const [x, , z] = this.at(i, s, 0, o);
    return this.t.ground(x, z);
  }

  // A stretch of wall i, from s0 to s1, in bands from the bottom up: { up (above the ground there) or to (in the world), color or color(n),
  // kind, night, lit, glow, out (how far it stands out, with its edges closed), panel (not used) }. start: where the first band begins, { up } or { to }
  // (it begins below the ground by default). Panels about `panel` metres wide, on weak devices three times that.
  run(i, s0, s1, bands, { panel = 5.5, start = null } = {}) {
    const { t, sides } = this, { b } = t, w = sides[i], last = bands.at(-1), [r0, r1] = this.reach(i);
    if (s0 <= 0) s0 = r0; // a stretch that starts or ends at a corner goes right round it
    if (s1 >= w.long) s1 = r1;
    const n = Math.max(1, Math.round((s1 - s0) / (t.plain ? panel * 3 : panel)));
    for (let k = 0; k < n; k++) {
      const a = mix(s0, s1, k / n), c = mix(s0, s1, (k + 1) / n), ga = this.ground(i, a), gc = this.ground(i, c);
      let la = start ? start.to ?? ga + start.up : ga - 0.45, lc = start ? start.to ?? gc + start.up : gc - 0.45;
      for (const band of bands) {
        const { color, kind = KIND.panel, night = 0.25, lit = 0, glow = 0, out = 0 } = band, o = this.off + out;
        const ha = band.to ?? ga + band.up, hc = band.to ?? gc + band.up;
        b.use(typeof color === 'function' ? color(this.base + i * 7 + k) : color, kind, { night, lit, glow });
        flat(b, [this.at(i, a, la, o), this.at(i, c, lc, o), this.at(i, c, hc, o), this.at(i, a, ha, o)], w.out, [[a, la], [c, lc], [c, hc], [a, ha]]);
        if (out > 0.02 || band === last) {
          flat(b, [this.at(i, a, ha, o), this.at(i, c, hc, o), this.at(i, c, hc, 0), this.at(i, a, ha, 0)], UP);
          if (out > 0.02) flat(b, [this.at(i, a, la, o), this.at(i, c, lc, o), this.at(i, c, lc, 0), this.at(i, a, la, 0)], DOWN);
        }
        la = ha;
        lc = hc;
      }
    }
  }

  // A flat piece on the skin with any outline: pts [s, y] (y a number), o metres in front of it.
  poly(i, pts, color, kind = KIND.paint, { o = 0.04, night = 0.25, lit = 0, glow = 0 } = {}) {
    const { b } = this.t;
    b.use(color, kind, { night, lit, glow });
    flat(b, pts.map(([s, y]) => this.at(i, s, y, this.off + o)), this.sides[i].out, pts);
  }

  // The same for a rectangle: s0 to s1, from y0 to y1 (a number, or { up }: the height above the ground there).
  strip(i, s0, s1, y0, y1, color, kind = KIND.paint, opts = {}) {
    const ya = (s, y) => (y.up !== undefined ? this.ground(i, s) + y.up : y);
    this.poly(i, [[s0, ya(s0, y0)], [s1, ya(s1, y0)], [s1, ya(s1, y1)], [s0, ya(s0, y1)]], color, kind, opts);
  }

  // A dark opening in the wall: the back of it, the two sides and the soffit. The skin is not made there (run() around it).
  hole(i, s0, s1, y0, y1, color = 0x17191c, { depth = 0.38, night = 0.25, lit = 0.05 } = {}) {
    const { b } = this.t, w = this.sides[i], back = this.off - depth, P = (s, y, o) => this.at(i, s, y, o);
    b.use(color, KIND.paint, { night, lit });
    const ya = (s) => (typeof y0 === 'function' ? y0(s) : y0), yb = (s) => (typeof y1 === 'function' ? y1(s) : y1);
    flat(b, [P(s0, ya(s0), back), P(s1, ya(s1), back), P(s1, yb(s1), back), P(s0, yb(s0), back)], w.out);
    flat(b, [P(s0, ya(s0), back), P(s0, ya(s0), this.off), P(s0, yb(s0), this.off), P(s0, yb(s0), back)], w.along);
    flat(b, [P(s1, ya(s1), back), P(s1, ya(s1), this.off), P(s1, yb(s1), this.off), P(s1, yb(s1), back)], w.along.map((v) => -v));
    flat(b, [P(s0, yb(s0), back), P(s1, yb(s1), back), P(s1, yb(s1), this.off), P(s0, yb(s0), this.off)], DOWN);
  }

  // A slab that stands out of the wall (a canopy, a ledge): s0 to s1, y0 to y1, from o0 to o1 out of the wall of the map.
  slab(i, s0, s1, y0, y1, o0, o1, color, kind = KIND.panel, { night = 0.4, lit = 0.05, glow = 0, under = null } = {}) {
    const { b } = this.t, w = this.sides[i], c = (s, y, o) => w.at(s, y, o);
    b.use(color, kind, { night, lit, glow });
    flat(b, [c(s0, y0, o1), c(s1, y0, o1), c(s1, y1, o1), c(s0, y1, o1)], w.out, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]]);
    flat(b, [c(s0, y1, o0), c(s1, y1, o0), c(s1, y1, o1), c(s0, y1, o1)], UP);
    if (under !== null) b.use(under, KIND.plain, { night: 0.5, lit: 0.12 });
    flat(b, [c(s0, y0, o0), c(s1, y0, o0), c(s1, y0, o1), c(s0, y0, o1)], DOWN);
    b.use(color, kind, { night, lit, glow });
    flat(b, [c(s0, y0, o0), c(s0, y0, o1), c(s0, y1, o1), c(s0, y1, o0)], w.along.map((v) => -v));
    flat(b, [c(s1, y0, o0), c(s1, y0, o1), c(s1, y1, o1), c(s1, y1, o0)], w.along);
  }
}

// Cuts a flat outline of [u, v] points to the part where keep(u, v) is not below 0 (a half plane): one step of the cut of Sutherland and Hodgman.
export function cut(poly, keep) {
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], a = keep(...p), c = keep(...q);
    if (a >= 0) out.push(p);
    if (a >= 0 !== c >= 0) { const k = a / (a - c); out.push([mix(p[0], q[0], k), mix(p[1], q[1], k)]); }
  });
  return out;
}

// Diagonal bands over a rectangle of w by h (u along, v up), both ways, as flat outlines [u, v] that the caller puts on a wall. period: the distance
// between two bands along u. wide: how wide a band is, across. Bands are cut to the rectangle.
export function lattice(w, h, period, wide, shift = 0) {
  const out = [], half = (wide * Math.SQRT2) / 2, rect = [[0, 0], [w, 0], [w, h], [0, h]];
  for (let c = -h + shift; c < w + h; c += period) {
    for (const dir of [1, -1]) {
      // The band: dir * (u - c0) - v within half of 0, for dir 1 from the left foot, for -1 from the right foot.
      const centre = dir > 0 ? c : c + h;
      let poly = cut(rect, (u, v) => half - (v - dir * (u - centre)));
      poly = poly.length ? cut(poly, (u, v) => half + (v - dir * (u - centre))) : poly;
      if (poly.length >= 3) out.push(poly);
    }
  }
  return out;
}

// The letters of the name, as outlines in units of the height of the letters: [u, v] with 0, 0 at the foot of the left side.
const K = 0.23; // the width of a stroke
function glyph(ch, sides) {
  if (ch === 'A') {
    const w = 0.78, xl = (v) => K + (w / 2 - K / 2) * v, xr = (v) => w - K - (w / 2 - K / 2) * v, v1 = 0.2, v2 = 0.2 + 0.7 * K;
    return { w, polys: [[[0, 0], [K, 0], [w / 2 + K / 2, 1], [w / 2 - K / 2, 1]], [[w - K, 0], [w, 0], [w / 2 + K / 2, 1], [w / 2 - K / 2, 1]], [[xl(v1), v1], [xr(v1), v1], [xr(v2), v2], [xl(v2), v2]]] };
  }
  if (ch === 'E') {
    const w = 0.54;
    return { w, polys: [[[0, 0], [K, 0], [K, 1], [0, 1]], [[K, 1 - K], [w, 1 - K], [w, 1], [K, 1]], [[K, 0.5 - K / 2], [w - 0.07, 0.5 - K / 2], [w - 0.07, 0.5 + K / 2], [K, 0.5 + K / 2]], [[K, 0], [w, 0], [w, K], [K, K]]] };
  }
  if (ch === 'O') {
    const w = 0.78, polys = [], n = sides, point = (i, rx, ry) => { const a = (i / n) * Math.PI * 2 + Math.PI / n; return [w / 2 + Math.cos(a) * rx, 0.5 + Math.sin(a) * ry]; };
    for (let i = 0; i < n; i++) polys.push([point(i, w / 2 + 0.02, 0.51), point(i + 1, w / 2 + 0.02, 0.51), point(i + 1, w / 2 - K, 0.5 - K), point(i, w / 2 - K, 0.5 - K)]);
    return { w, polys };
  }
  // N
  const w = 0.7;
  return { w, polys: [[[0, 0], [K, 0], [K, 1], [0, 1]], [[w - K, 0], [w, 0], [w, 1], [w - K, 1]], [[0, 1], [K * 1.2, 1], [w, 0], [w - K * 1.2, 0]]] };
}

// A word of plain block capitals made of flat pieces. at(u, v): the point u metres from the left and v up as the reader sees it, o is in it already;
// out: the way it looks. h: the height of the letters. Gives its width in metres. Only A, E, O and N are made: the name of the mall.
export function word(b, at, out, text, h, { color = 0xc4177c, night = 1, lit = 0.12, glow = 0.06, plain = false, gap = 0.13 } = {}) {
  const made = [...text].map((ch) => glyph(ch, plain ? 8 : 14));
  const total = made.reduce((s, g) => s + g.w, 0) + gap * (made.length - 1);
  b.use(color, KIND.paint, { night, lit, glow });
  let u = 0;
  for (const g of made) {
    for (const poly of g.polys) flat(b, poly.map(([x, y]) => at((u + x) * h, y * h)), out);
    u += g.w + gap;
  }
  return total * h;
}

// The width of a word in metres, for placing it.
export const widthOf = (text, h, gap = 0.13) => ([...text].reduce((s, ch) => s + (ch === 'E' ? 0.54 : ch === 'N' ? 0.7 : 0.78), 0) + gap * (text.length - 1)) * h;

// Whether a place is inside an outline (even-odd), and at least `room` metres from every wall of it.
export function inside(ring, x, z, room = 0) {
  let odd = false, near = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j], [bx, bz] = ring[i];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
    const dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    near = Math.min(near, Math.hypot(ax + dx * k - x, az + dz * k - z));
  }
  return odd && near >= room;
}

// Rows of dark panels on a roof: from a place and the way of its rows, `rows` of `count` arrays, each `w` along and `d` across, `gap` apart.
// Only arrays that lie wholly inside the outline are made.
export function arrays(t, ring, y, [x0, z0], [ux, uz], { rows = 3, count = 3, w = 14, d = 5.5, gap = 3.5, room = 2.5 } = {}) {
  const { b } = t, vx = -uz, vz = ux;
  b.use(0x1f2d49, KIND.glass, { night: 0.1 });
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < count; c++) {
      const u0 = c * (w + gap), v0 = r * (d + gap);
      const p = [[u0, v0], [u0 + w, v0], [u0 + w, v0 + d], [u0, v0 + d]].map(([u, v]) => [x0 + ux * u + vx * v, z0 + uz * u + vz * v]);
      if (p.every(([x, z]) => inside(ring, x, z, room))) flat(t.b, p.map(([x, z]) => [x, y, z]), UP);
    }
  }
}
