// Builds solid things out of flat pieces: stations, trains, landmarks. Every piece has a colour,
// a kind of surface (tiles, concrete, steel ...) and its own light. The material that draws them
// is richMaterial in materials.js. Nothing here needs three.js, so it also runs in the background;
// built.js turns the result into something to draw.

import earcut from 'earcut';

// 20 to 99 belong to the landmarks and what else has surfaces of its own. From slots to shell: only in trains, see trainSurfaces() in transit/trains.js.
export const KIND = { plain: 0, tile: 1, ribs: 2, concrete: 3, bumps: 4, steel: 5, panel: 6, louver: 7, ballast: 8, glass: 9, cloth: 10, paint: 11, stone: 12, tower: 13, gold: 14, screen: 15, signal: 16, jet: 17,
  slots: 20, dots: 21, cells: 22, mesh: 23, fabric: 24, warning: 25, vinyl: 26, shell: 27, brick: 100, clay: 101, plaster: 102, mosaic: 103, room: 104, peeled: 105 };

const ROOFED = 128; // added to the kind of surface, see richMaterial in materials.js

export class Build {
  constructor() {
    this.pos = [];
    this.dir = [];
    this.paint = [];
    this.info = [];
    this.uv = [];
    this.idx = [];
    this.move = null; // (x, y, z) => [x, y, z], where the pieces really go
    this.more = null; // extra numbers per point, see trains
    this.extra = [];
    this.always = 0; // the least light everything gets, for rooms below the ground
    this.roofed = false; // under a roof, but above the ground: the light of the day is not blue there
    this.use(0x888888);
  }

  // glow: 1 is a lamp. night: light of nearby lamps after dark. lit: light that is always on.
  use(hex, kind = 0, { glow = 0, night = 0, lit = 0, tint = 0 } = {}) {
    this.color = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255, Math.round(glow * 255)];
    this.sort = [kind + (this.roofed ? ROOFED : 0), Math.round(night * 255), Math.round(Math.max(lit, this.always) * 255), Math.round(tint * 255)];
    return this;
  }

  // A flat piece with any number of corners, counter-clockwise when seen from the front.
  // This runs for a hundred thousand pieces while the city starts, so it makes as few lists as it can.
  face(points, normal = null, uvs = null) {
    const { pos, dir, paint, info, uv, idx, extra, color, sort, more } = this, n = pos.length / 3;
    const real = this.move ? points.map((p) => this.move(p[0], p[1], p[2])) : points;
    const own = normal !== null && Array.isArray(normal[0]); // every corner has its own direction
    const flat = uvs && (normal || this.move) ? null : across(points);
    const one = own ? null : (normal ?? (this.move ? across(real) : flat));
    let side = 0; // which two numbers of a place are its place in the picture
    if (!uvs) {
      const ax = Math.abs(flat[0]), ay = Math.abs(flat[1]), az = Math.abs(flat[2]);
      side = ay >= ax && ay >= az ? 1 : ax >= az ? 2 : 3;
    }
    for (let i = 0; i < points.length; i++) {
      const p = real[i], q = points[i], d = own ? normal[i] : one;
      pos.push(p[0], p[1], p[2]);
      dir.push(d[0] * 127, d[1] * 127, d[2] * 127, 0);
      paint.push(color[0], color[1], color[2], color[3]);
      info.push(sort[0], sort[1], sort[2], sort[3]);
      if (more) extra.push(more[0], more[1], more[2], more[3]);
      if (side === 0) uv.push(uvs[i][0], uvs[i][1]);
      else if (side === 1) uv.push(q[0], q[2]);
      else if (side === 2) uv.push(q[2], q[1]);
      else uv.push(q[0], q[1]);
      if (i > 1) idx.push(n, n + i - 1, n + i);
    }
    return this;
  }

  // sides: which of the faces to make, as letters: x X y Y z Z (small is the low side).
  box(x0, x1, y0, y1, z0, z1, sides = 'xXyYzZ') {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    if (sides.includes('Z')) this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]);
    if (sides.includes('z')) this.face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]);
    if (sides.includes('X')) this.face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]);
    if (sides.includes('x')) this.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]);
    if (sides.includes('Y')) this.face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
    if (sides.includes('y')) this.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]);
    return this;
  }

  // A square beam between two points.
  beam(a, b, w, h = w) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...d) || 1;
    const f = d.map((v) => v / l);
    const up = Math.abs(f[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    let s = cross(f, up);
    const sl = Math.hypot(...s);
    s = s.map((v) => (v / sl) * (w / 2));
    const t = cross(s.map((v) => (v * 2) / w), f).map((v) => v * (h / 2));
    const p = (e, i, j) => e.map((v, k) => v + s[k] * i + t[k] * j);
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) {
      const [q, r] = [c[i], c[(i + 1) % 4]];
      this.face([p(a, ...r), p(a, ...q), p(b, ...q), p(b, ...r)], null, [[0, 0], [0, w], [l, w], [l, 0]]);
    }
    this.face(c.map((q) => p(a, ...q)));
    this.face([...c].reverse().map((q) => p(b, ...q)));
    return this;
  }

  // A round post, pipe or cone.
  tube(a, b, r0, r1 = r0, sides = 10, caps = true) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...d) || 1;
    const w = d.map((v) => v / l);
    let u = cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], w);
    const ul = Math.hypot(...u);
    u = u.map((v) => v / ul);
    const v = cross(w, u);
    const o = (i) => { const q = (i / sides) * Math.PI * 2; return u.map((x, k) => x * Math.cos(q) + v[k] * Math.sin(q)); };
    const zero = this.move ? this.move(0, 0, 0) : null;
    const turn = (n) => (this.move ? this.move(...n).map((x, k) => x - zero[k]) : n);
    for (let i = 0; i < sides; i++) {
      const p = o(i), q = o(i + 1);
      const at = (e, n, r) => e.map((x, k) => x + n[k] * r);
      const np = turn(p), nq = turn(q);
      const c = (r0 * Math.PI * 2) / sides;
      this.face([at(a, p, r0), at(a, q, r0), at(b, q, r1), at(b, p, r1)], [np, nq, nq, np], [[i * c, 0], [(i + 1) * c, 0], [(i + 1) * c, l], [i * c, l]]);
    }
    if (caps) {
      const ring = (e, r) => Array.from({ length: sides }, (_, i) => e.map((x, k) => x + o(i)[k] * r));
      if (r0 > 0.01) this.face(ring(a, r0).reverse());
      if (r1 > 0.01) this.face(ring(b, r1));
    }
    return this;
  }

  // Joins outlines (lists of points, all the same length) into a skin.
  skin(rings, { closed = true, smooth = false, uvs = null } = {}) {
    const n = rings[0].length, m = closed ? n : n - 1;
    for (let r = 1; r < rings.length; r++) {
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % n;
        const a = rings[r - 1][i], b = rings[r - 1][j], c = rings[r][j], d = rings[r][i];
        this.face([a, b, c, d], smooth ? smooth(r, i, j) : null, uvs ? uvs(r, i) : null);
      }
    }
    return this;
  }

  // Steps from (x0, y0) up or down to (x1, y1), between z0 and z1.
  steps(x0, x1, y0, y1, z0, z1, high = 0.17) {
    const n = Math.max(1, Math.round(Math.abs(y1 - y0) / high));
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n;
      const up = y1 > y0;
      const h = y0 + ((y1 - y0) * (up ? i + 1 : i)) / n, l = y0 + ((y1 - y0) * (up ? i : i + 1)) / n;
      this.box(a, b, l, h, z0, z1, 'Y');
      const e = up ? a : b;
      const front = up ? x1 > x0 : x1 < x0; // which way the riser looks
      if (front) this.face([[e, l, z0], [e, l, z1], [e, h, z1], [e, h, z0]]);
      else this.face([[e, l, z1], [e, l, z0], [e, h, z0], [e, h, z1]]);
    }
    return this;
  }

  // For a thing with several surfaces, each with a program of its own. Every triangle that goes through the height y is cut there, and all of them are
  // put in the order of which(kind, above): 0, 1, 2 ... geometryOf() makes a group of each. In pieces, like lists().
  *divide(y, which) {
    const { pos, dir, paint, info, uv, extra, idx } = this, NEAR = 1e-4, rows = [];
    const between = (a, b) => {
      if (pos[a * 3 + 1] > pos[b * 3 + 1]) [a, b] = [b, a]; // from below, so that two pieces side by side get the very same corner
      const n = pos.length / 3, t = (y - pos[a * 3 + 1]) / (pos[b * 3 + 1] - pos[a * 3 + 1]);
      for (const [list, many] of [[pos, 3], [dir, 4], [paint, 4], [info, 4], [uv, 2], [extra, 4]]) {
        if (list.length) for (let k = 0; k < many; k++) list.push(list[a * many + k] + (list[b * many + k] - list[a * many + k]) * t);
      }
      pos[n * 3 + 1] = y;
      return n;
    };
    const put = (above, a, b, c) => (rows[which(info[a * 4] % ROOFED, above)] ??= []).push(a, b, c);
    for (let i = 0, end = idx.length; i < end; i += 3) {
      if (i % 15000 === 14997) yield;
      let a = idx[i], b = idx[i + 1], c = idx[i + 2], ya = pos[a * 3 + 1] - y, yb = pos[b * 3 + 1] - y, yc = pos[c * 3 + 1] - y;
      if (Math.min(ya, yb, yc) > -NEAR) put(true, a, b, c);
      else if (Math.max(ya, yb, yc) < NEAR) put(false, a, b, c);
      else {
        // Turned round until a and b lie on two sides. m and o: where the height is reached between them, and on the way to c
        while (ya * yb > 0 || Math.min(Math.abs(ya), Math.abs(yb)) < NEAR) [a, b, c, ya, yb, yc] = [b, c, a, yb, yc, ya];
        const m = between(a, b), like = Math.abs(yc) < NEAR ? 0 : yc * ya > 0 ? 1 : -1, o = like ? between(c, like > 0 ? b : a) : c;
        put(ya > 0, a, m, o);
        put(yb > 0, m, b, o);
        if (like > 0) put(ya > 0, a, o, c); else if (like < 0) put(yb > 0, o, b, c);
      }
    }
    this.idx = [];
    this.groups = Array.from(rows, (row) => row?.length ?? 0);
    for (const row of rows) for (const n of row ?? []) this.idx.push(n);
  }

  // Everything as plain lists of numbers. In pieces, because somebody may be playing: long lists take a while.
  *lists() {
    const out = { pos: new Float32Array(this.pos), groups: this.groups };
    yield;
    out.dir = new Int8Array(this.dir);
    yield;
    out.paint = new Uint8Array(this.paint);
    yield;
    out.info = new Uint8Array(this.info);
    yield;
    out.uv = new Float32Array(this.uv);
    out.more = this.extra.length ? new Float32Array(this.extra) : null;
    yield;
    out.idx = this.pos.length / 3 > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx);
    return out;
  }

  // The same at once.
  data() {
    const lists = this.lists();
    for (;;) {
      const { done, value } = lists.next();
      if (done) return value;
    }
  }
}

// Cuts a flat outline of [x, z] points into triangles: lists of three point numbers.
export function triangles(ring) {
  const cut = earcut(ring.flatMap(([x, z]) => [x, z]));
  return Array.from({ length: cut.length / 3 }, (_, i) => [cut[i * 3], cut[i * 3 + 1], cut[i * 3 + 2]]);
}

export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// The direction a flat piece looks. Works for any number of corners.
function across(p) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    x += (a[1] - b[1]) * (a[2] + b[2]);
    y += (a[2] - b[2]) * (a[0] + b[0]);
    z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}
