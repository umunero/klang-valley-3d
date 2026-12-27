// The shapes of the road vehicles. Forward is +x, the right side is +z, the wheels stand on y = 0 and
// the origin is in the middle. Every vehicle comes in three versions: 0 near (see-through windows and
// an inside), 1 middle and 2 far (windows only painted).

import { Build, KIND, triangles } from '../world/build.js';

// Surfaces of our own, painted by carPaint() below.
const K = { paint: 20, head: 21, tail: 22, stop: 23, left: 24, right: 25, plate: 26, dark: 27, tyre: 28, metal: 29, trim: 30, inside: 31, cloth: 32, sign: 33, lamp: 34, helmet: 35, lit: 36 };

// What a vertex belongs to, so the graphics card can move it.
const PART = { body: 0, rear: 1, front: 2, steering: 3, driver: 4, fork: 5 };

const PAINT = { hex: 0xffffff, kind: K.paint, tint: 1 }; // takes the colour of the car
const WHITE = { hex: 0xdedbd2, kind: K.paint };
const TRIM = { hex: 0x1d1f22, kind: K.trim };
const GLOSSY = { hex: 0x0f1113, kind: K.dark }; // black pillars
const GLASS = { hex: 0x243039, kind: KIND.glass, glow: 0.08, see: true };
const BLIND = { hex: 0x222c34, kind: K.dark }; // a window that only looks like one
const VISOR = { hex: 0x34454f, kind: K.dark };
const INSIDE = { hex: 0x2a2c30, kind: K.inside };
const SEAT = { hex: 0x3a3c43, kind: K.inside };
const SKIN = { hex: 0x9a6b4c, kind: K.inside };
const HAIR = { hex: 0x17120f, kind: K.inside };
const SHIRT = { hex: 0x6f7c8c, kind: K.cloth };
const PANTS = { hex: 0x2c3240, kind: K.inside };
const HELMET = { hex: 0x8b8f94, kind: K.helmet };
const TYRE = { hex: 0x222224, kind: K.tyre };
const RIM = { hex: 0xaeb4b8, kind: K.metal };
const CHROME = { hex: 0xb9bec2, kind: K.metal };
const HEAD = { hex: 0xc3cbd0, kind: K.head };
const TAIL = { hex: 0x8c201c, kind: K.tail };
const STOP = { hex: 0x74201c, kind: K.stop };
const TURN_L = { hex: 0xb8741f, kind: K.left };
const TURN_R = { hex: 0xb8741f, kind: K.right };
const PLATE = { hex: 0x121315, kind: K.plate };
const REVERSE = { hex: 0xc9ccca, kind: K.metal };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const soft = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Draws into a Build (and a second one for see-through glass), at any place and direction.
export class Pen {
  constructor(solid = new Build(), glass = new Build()) {
    this.b = solid;
    this.g = glass;
    this.b.more = [0, 0, 0, 0];
    this.g.more = [0, 0, 0, 0];
    this.place();
    this.part(PART.body);
  }

  // Where the next vehicle stands. Only used to show several side by side.
  place(x = 0, y = 0, z = 0, turn = 0) {
    this.o = [x, y, z];
    this.c = Math.cos(turn);
    this.s = Math.sin(turn);
    return this;
  }

  // What the next pieces belong to, and the point they turn around.
  part(kind, x = 0, y = 0, z = 0) {
    this.now = [x, y, z, kind];
    return this;
  }

  spin(v) {
    return [v[0] * this.c - v[2] * this.s, v[1], v[0] * this.s + v[2] * this.c];
  }

  move(p) {
    const q = this.spin(p);
    return [q[0] + this.o[0], q[1] + this.o[1], q[2] + this.o[2]];
  }

  // A flat piece. n: one direction or one per corner. uv: one pair per corner, else metres.
  face(mat, pts, n = null, uv = null) {
    const b = mat.see ? this.g : this.b;
    b.use(mat.hex, mat.kind, mat);
    const a = this.now;
    if (a[3]) {
      const q = this.move([a[0], a[1], a[2]]);
      b.more = [q[0], q[1], q[2], a[3]];
    } else b.more = [0, 0, 0, 0];
    let normal = n;
    if (!normal) normal = normalOf(pts);
    normal = Array.isArray(normal[0]) ? normal.map((v) => this.spin(v)) : this.spin(normal);
    const coords = uv ?? pts.map((p) => {
      const f = Array.isArray(n?.[0]) ? n[0] : n ?? normalOf(pts);
      const ax = Math.abs(f[0]), ay = Math.abs(f[1]), az = Math.abs(f[2]);
      return ay >= ax && ay >= az ? [p[0], p[2]] : ax >= az ? [p[2], p[1]] : [p[0], p[1]];
    });
    b.face(pts.map((p) => this.move(p)), normal, coords);
    return this;
  }

  // A flat piece that must look towards out. The corners may go either way round.
  look(mat, pts, out, uv = null) {
    let n = normalOf(pts);
    if (dot(n, out) < 0) {
      pts = [...pts].reverse();
      if (uv) uv = [...uv].reverse();
      n = [-n[0], -n[1], -n[2]];
    }
    return this.face(mat, pts, n, uv);
  }

  // sides: x X y Y z Z, as in Build.box.
  box(mat, x0, x1, y0, y1, z0, z1, sides = 'xXyYzZ') {
    const p = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0];
    if (sides.includes('X')) this.look(mat, [p(1, 0, 0), p(1, 0, 1), p(1, 1, 1), p(1, 1, 0)], [1, 0, 0]);
    if (sides.includes('x')) this.look(mat, [p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)], [-1, 0, 0]);
    if (sides.includes('Y')) this.look(mat, [p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)], [0, 1, 0]);
    if (sides.includes('y')) this.look(mat, [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)], [0, -1, 0]);
    if (sides.includes('Z')) this.look(mat, [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)], [0, 0, 1]);
    if (sides.includes('z')) this.look(mat, [p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0)], [0, 0, -1]);
    return this;
  }

  // Joins rings of points (all as long) into a smooth closed skin, lids on both ends.
  skin(mat, rings, { caps = true, closed = true } = {}) {
    const n = rings[0].length, m = closed ? n : n - 1;
    const centres = rings.map((r) => r.reduce((s, p) => add(s, p, 1 / n), [0, 0, 0]));
    const axis = sub(centres[centres.length - 1], centres[0]);
    const normal = (r, i) => {
      const du = sub(rings[r][closed ? (i + 1) % n : Math.min(n - 1, i + 1)], rings[r][closed ? (i + n - 1) % n : Math.max(0, i - 1)]);
      const dv = sub(rings[Math.min(rings.length - 1, r + 1)][i], rings[Math.max(0, r - 1)][i]);
      let v = unit(cross(du, dv));
      if (dot(v, sub(rings[r][i], centres[r])) < 0) v = [-v[0], -v[1], -v[2]];
      return v;
    };
    for (let r = 1; r < rings.length; r++) {
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % n;
        let pts = [rings[r - 1][i], rings[r - 1][j], rings[r][j], rings[r][i]];
        let ns = [normal(r - 1, i), normal(r - 1, j), normal(r, j), normal(r, i)];
        const out = add(add(ns[0], ns[1]), add(ns[2], ns[3]));
        if (dot(normalOf(pts), out) < 0) {
          pts = pts.reverse();
          ns = ns.reverse();
        }
        this.face(mat, pts, ns);
      }
    }
    if (caps) {
      this.look(mat, rings[0], [-axis[0], -axis[1], -axis[2]]);
      this.look(mat, rings[rings.length - 1], axis);
    }
    return this;
  }

  // A round bar between two points.
  tube(mat, a, b, r0, r1 = r0, sides = 6, caps = true) {
    const w = unit(sub(b, a));
    const u = unit(cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], w));
    const v = cross(w, u);
    const ring = (c, r) => Array.from({ length: sides }, (_, i) => {
      const t = (i / sides) * Math.PI * 2;
      return add(add(c, u, Math.cos(t) * r), v, Math.sin(t) * r);
    });
    return this.skin(mat, [ring(a, r0), ring(b, r1)], { caps });
  }

  // A rounded lump along x: rings [x, y, half height, half width], squarer the lower round is.
  pod(mat, z, rings, sides = 8, round = 0.6) {
    const sq = (v) => Math.sign(v) * Math.abs(v) ** round;
    return this.skin(mat, rings.map(([x, y, h, w]) => Array.from({ length: sides }, (_, i) => {
      const t = ((i + 0.5) / sides) * Math.PI * 2;
      return [x, y + sq(Math.sin(t)) * h, z + sq(Math.cos(t)) * w];
    })));
  }
}

function normalOf(p) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    x += (a[1] - b[1]) * (a[2] + b[2]);
    y += (a[2] - b[2]) * (a[0] + b[0]);
    z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return unit([x, y, z]);
}

// The value of a line of points [x, y] at x.
function at(keys, x) {
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [b, vb] = keys[i];
    if (x <= b) {
      const [a, va] = keys[i - 1];
      return va + ((vb - va) * (x - a)) / (b - a || 1);
    }
  }
  return keys[keys.length - 1][1];
}

// ---------- wheels ----------

// side: +1 right, -1 left. The wheel stands on the ground with its middle at (x, r, z). spokes: 0 for a steel wheel with a cap.
function wheel(pen, lod, x, z, r, wide, side, front, spokes = 5, sides = 18) {
  const half = wide / 2;
  pen.part(front ? PART.front : PART.rear, x, r, z);
  const n = lod === 0 ? sides : lod === 1 ? 9 : 6;
  const p = (rad, off, i) => {
    const t = ((i + 0.5) / n) * Math.PI * 2;
    return [x + Math.cos(t) * rad, r + Math.sin(t) * rad, z + side * off];
  };
  // A band between two circles. tilt: how much it looks sideways, the rest looks outwards.
  const band = (mat, r0, o0, r1, o1) => {
    for (let i = 0; i < n; i++) {
      const pts = [p(r0, o0, i), p(r0, o0, i + 1), p(r1, o1, i + 1), p(r1, o1, i)];
      let along = o1 - o0, away = r0 - r1; // direction of the normal: outwards, sideways
      const k = Math.hypot(along, away) || 1;
      along /= k;
      away /= k;
      const nrm = [0, 1, 1, 0].map((e) => {
        const t = ((i + e + 0.5) / n) * Math.PI * 2;
        return [Math.cos(t) * along, Math.sin(t) * along, side * away];
      });
      const flip = dot(normalOf(pts), add(nrm[0], nrm[2])) < 0;
      pen.face(mat, flip ? [...pts].reverse() : pts, flip ? [...nrm].reverse() : nrm);
    }
  };
  const disc = (mat, rad, off, out) => pen.look(mat, Array.from({ length: n }, (_, i) => p(rad, off, i)), [0, 0, side * out]);
  if (lod === 2) {
    disc(TYRE, r * 1.04, half * 0.9, 1);
  } else if (lod === 1) {
    band(TYRE, r * 0.63, half, r, half * 0.75);
    band(TYRE, r, half * 0.75, r, -half);
    disc(RIM, r * 0.63, half * 0.96, 1);
  } else {
    // The tyre: inner wall, shoulder, tread, shoulder, outer wall
    band(TYRE, r * 0.62, -half, r * 0.93, -half);
    band(TYRE, r * 0.93, -half, r, -half * 0.7);
    band(TYRE, r, -half * 0.7, r, half * 0.7);
    band(TYRE, r, half * 0.7, r * 0.93, half);
    band(TYRE, r * 0.93, half, r * 0.66, half * 0.92);
    if (!spokes) {
      // The cap: a lip, a ring with slots that lean, and the middle that bulges a little. Two segments of the wheel make one slot.
      band(RIM, r * 0.66, half * 0.92, r * 0.62, half);
      band(RIM, r * 0.62, half, r * 0.55, half * 0.98);
      for (let i = 0; i < n; i++) pen.look(i % 2 ? RIM : TRIM, [p(r * 0.55, half * 0.98, i), p(r * 0.55, half * 0.98, i + 1), p(r * 0.41, half, i + 1 + side), p(r * 0.41, half, i + side)], [0, 0, side]);
      band(RIM, r * 0.41, half, r * 0.2, half * 1.08);
      disc(RIM, r * 0.2, half * 1.08, 1);
      disc(TRIM, r * 0.62, -half, -1);
      pen.part(PART.body);
      return;
    }
    // The rim: lip, the dark inside of it, spokes and the cap in the middle
    band(RIM, r * 0.66, half * 0.92, r * 0.58, half * 0.82);
    band(TRIM, r * 0.58, half * 0.82, r * 0.54, half * 0.15);
    disc(TRIM, r * 0.54, half * 0.15, 1);
    disc(TRIM, r * 0.62, -half, -1);
    for (let k = 0; k < spokes; k++) {
      const t = (k / spokes) * Math.PI * 2 + 0.3;
      const q = (rad, off, w) => [x + Math.cos(t) * rad - Math.sin(t) * w, r + Math.sin(t) * rad + Math.cos(t) * w, z + side * off];
      const w0 = r * 0.11, w1 = r * 0.075;
      pen.look(RIM, [q(r * 0.1, half * 0.9, -w0), q(r * 0.59, half * 0.78, -w1), q(r * 0.59, half * 0.78, w1), q(r * 0.1, half * 0.9, w0)], [0, 0, side]);
      for (const e of [-1, 1]) {
        const tip = [-Math.sin(t) * e, Math.cos(t) * e, 0];
        pen.look(TRIM, [q(r * 0.12, half * 0.9, e * w0), q(r * 0.58, half * 0.78, e * w1), q(r * 0.56, half * 0.2, e * w1), q(r * 0.14, half * 0.2, e * w0)], tip);
      }
    }
    for (let i = 0; i < n; i += 2) pen.look(CHROME, [p(r * 0.17, half * 0.9, i), p(r * 0.17, half * 0.9, i + 2), [x, r, z + side * half]], [0, 0, side]);
  }
  pen.part(PART.body);
}

// ---------- people in the vehicles ----------

function ball(pen, mat, x, y, z, rx, ry, rz, n = 8, rows = 5) {
  const rings = [];
  for (let j = 0; j <= rows; j++) {
    const a = (j / rows - 0.5) * Math.PI * 0.94;
    const c = Math.cos(a);
    rings.push(Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2;
      return [x + Math.cos(t) * c * rx, y + Math.sin(a) * ry, z + Math.sin(t) * c * rz];
    }));
  }
  return pen.skin(mat, rings);
}

// Oval rings stacked from the hips to the shoulders.
function trunk(pen, mat, z, rings, n = 8) {
  return pen.skin(mat, rings.map(([x, y, deep, wide]) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return [x + Math.cos(t) * deep, y, z + Math.sin(t) * wide];
  })));
}

const limb = (pen, mat, a, b, r0, r1) => pen.tube(mat, a, b, r0, r1, 6);

// Someone sitting behind a steering wheel: hips at (x, y), head at headY.
function driver(pen, x, y, headY, z, hand, wheelR = 0.18) {
  pen.part(PART.driver);
  const sh = headY - 0.2;
  trunk(pen, SHIRT, z, [[x + 0.04, y, 0.13, 0.17], [x - 0.02, y + (sh - y) * 0.5, 0.11, 0.16], [x - 0.06, sh - 0.03, 0.12, 0.21], [x - 0.05, sh + 0.05, 0.07, 0.12]]);
  limb(pen, SKIN, [x - 0.04, sh + 0.02, z], [x - 0.02, headY - 0.05, z], 0.05, 0.048);
  ball(pen, SKIN, x - 0.005, headY, z, 0.095, 0.115, 0.082, 8, 5);
  ball(pen, HAIR, x - 0.03, headY + 0.03, z, 0.102, 0.105, 0.092, 8, 4);
  for (const s of [-1, 1]) {
    const shoulder = [x - 0.05, sh - 0.05, z + s * 0.2], grip = [hand[0], hand[1] + 0.04, z + s * wheelR * 0.9];
    const elbow = add(mix3(shoulder, grip, 0.45), [0, -0.12, s * 0.05]);
    limb(pen, SHIRT, shoulder, elbow, 0.055, 0.042);
    limb(pen, SKIN, elbow, grip, 0.038, 0.026);
    limb(pen, PANTS, [x + 0.03, y + 0.02, z + s * 0.1], [x + 0.42, y + 0.08, z + s * 0.12], 0.085, 0.062);
  }
  pen.part(PART.body);
}

function steeringWheel(pen, c, r, tilt = 0.42) {
  pen.part(PART.steering, ...c);
  const n = 12, up = [Math.sin(tilt), Math.cos(tilt), 0];
  const rings = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const out = add([0, 0, Math.cos(t)], up, Math.sin(t));
    rings.push(Array.from({ length: 4 }, (_, k) => {
      const a = (k / 4) * Math.PI * 2;
      return add(add(c, out, r + Math.cos(a) * 0.017), [Math.cos(tilt), -Math.sin(tilt), 0], Math.sin(a) * 0.017);
    }));
  }
  for (let i = 1; i <= n; i++) pen.skin(TRIM, [rings[i - 1], rings[i]], { caps: false });
  pen.box(TRIM, c[0] - 0.02, c[0] + 0.02, c[1] - 0.03, c[1] + 0.02, c[2] - r + 0.01, c[2] + r - 0.01);
  pen.part(PART.body);
  pen.tube(TRIM, c, add(c, [0.22, -0.1, 0]), 0.035, 0.035, 5);
}

// ---------- cars ----------

// Points of a cross section of the right side, from under the car up to the middle of the roof.
function section(spec, x) {
  const w = at(spec.width, x);
  let top = at(spec.top, x), belt = Math.min(at(spec.belt, x), top - 0.015), low = at(spec.sill, x);
  let arch = false;
  const ra = spec.r + spec.gap;
  for (const a of spec.axles) {
    const d = Math.abs(x - a);
    if (d >= ra) continue;
    const h = spec.r + Math.sqrt(ra * ra - d * d);
    if (h > low) {
      low = h;
      arch = true;
    }
  }
  const middle = Math.max(spec.mid, low + 0.06);
  const shoulder = Math.max(belt - 0.11, middle + 0.02);
  belt = Math.max(belt, shoulder + 0.035);
  top = Math.max(top, belt + 0.015);
  const cab = soft(0.07, 0.3, top - belt);
  const half = spec.width.reduce((m, k) => Math.max(m, k[1]), 0);
  const roof = (spec.roof * w) / half, base = w * 0.9, edge = top - 0.085;
  const flat = [0.87, 0.74, 0.58, 0.42, 0.23, 0].map((k, i) => [w * k, mix(belt, top, [0.25, 0.55, 0.77, 0.9, 0.97, 1][i])]);
  const high = [[base, belt + 0.03], [mix(base, roof, 0.52) + 0.01, mix(belt, edge, 0.52)], [roof, edge], [roof - 0.07, top - 0.024], [roof * 0.52, top - 0.006], [0, top]];
  return [
    [w * (arch ? 0.975 : 0.88), low],
    [w * (arch ? 1.004 : 0.977), low + (arch ? 0.04 : 0.08)],
    [w, middle],
    [w * 0.987, shoulder],
    [w * 0.945, belt],
    ...flat.map(([z, y], i) => [mix(z, high[i][0], cab), mix(y, high[i][1], cab)]),
  ];
}

const inside = (range, x) => range && x > range[0] && x < range[1];

function stations(spec, lod) {
  const lo = -spec.len / 2, hi = spec.len / 2;
  const list = [lo, hi];
  const ra = spec.r + spec.gap;
  const angles = lod === 0 ? [0, 0.2, 0.5, 0.95, Math.PI / 2] : lod === 1 ? [0.08, 0.85, Math.PI / 2] : [];
  for (const a of spec.axles) for (const t of angles) list.push(a + Math.cos(t) * ra, a - Math.cos(t) * ra);
  const windows = [...spec.screen, ...spec.rear, ...spec.side];
  if (lod === 0) {
    list.push(...spec.top.map((k) => k[0]), ...spec.width.map((k) => k[0]), ...windows, ...spec.pillars.flat(), ...spec.cuts);
    if (spec.bed) list.push(...spec.bed);
  } else if (lod === 1) {
    list.push(...windows, lo + 0.14, hi - 0.14, hi - 0.45, ...spec.roofline);
    if (spec.bed) list.push(...spec.bed);
  } else {
    list.push(spec.screen[0], spec.screen[1], spec.rear[1], hi - 0.3);
    if (spec.bed) list.push(spec.bed[1]);
  }
  list.sort((a, b) => a - b);
  const min = lod === 2 ? 0.16 : lod === 1 ? 0.09 : 0.022;
  const out = [list[0]];
  for (const x of list) if (x - out[out.length - 1] > min && hi - x > min) out.push(x);
  out.push(hi);
  return out;
}

// The smooth shell of a car, cut into pieces of paint, trim and glass.
function shell(pen, spec, lod) {
  const xs = stations(spec, lod);
  const cols = lod === 0 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : lod === 1 ? [0, 2, 4, 5, 7, 8, 10] : [0, 4, 7, 10];
  const secs = xs.map((x) => section(spec, x));
  const point = (i, j, s) => [xs[i], secs[i][j][1], s * secs[i][j][0]];
  // Smooth directions. A crease keeps the two sides apart.
  const creaseX = new Set([spec.screen[1], spec.rear[0], ...(spec.bed ? [spec.bed[1]] : [])].map((v) => v.toFixed(2)));
  const normal = (i, k, di, dk) => {
    const hard = creaseX.has(xs[i].toFixed(2));
    const i0 = hard && di === 0 ? i : Math.max(0, i - 1), i1 = hard && di === 1 ? i : Math.min(xs.length - 1, i + 1);
    const j = cols[k];
    const keep = j === 4 || j === 1; // the edge under the windows and above the sill
    const k0 = keep && dk === 0 ? k : Math.max(0, k - 1), k1 = keep && dk === 1 ? k : Math.min(cols.length - 1, k + 1);
    const du = sub(point(i1, j, 1), point(i0, j, 1));
    let dv = sub(point(i, cols[k1], 1), point(i, cols[k0], 1));
    if (j === 10) dv = [0, 0, -1];
    return unit(cross(du, dv));
  };
  // The door gap nearest to a piece. Its whole piece must count from the same gap.
  const nearest = (x) => spec.cuts.reduce((best, c) => (Math.abs(x - c) < Math.abs(x - best) ? c : best), 99);
  const [screenTop, cowl] = spec.screen, [rearLow, rearTop] = spec.rear;
  pen.ends = [];
  pen.sheets = {};
  const keep = (pts) => pen.ends.push([pts[0], pts[1], pts[2]], [pts[0], pts[2], pts[3]]);

  for (let i = 0; i < xs.length - 1; i++) {
    const xm = (xs[i] + xs[i + 1]) / 2;
    const gap = nearest(xm);
    const bed = inside(spec.bed, xm);
    const windows = inside(spec.side, xm), pillar = spec.pillars.some((p) => inside(p, xm));
    const glazed = (xm > screenTop && xm < cowl) || (xm > rearLow && xm < rearTop);
    const bonnet = xm > cowl && xm < spec.len / 2 - 0.16, boot = spec.boot && inside(spec.boot, xm);
    for (let k = 0; k < cols.length - 1; k++) {
      const jm = (cols[k] + cols[k + 1]) / 2;
      if (bed && jm > 4) continue;
      let mat = PAINT, seam = false;
      if (jm < 1.2 && (spec.cladding || jm < 1)) mat = TRIM;
      else if (jm < 4) seam = jm > 1;
      else if (jm < 5) {
        if (windows) mat = lod === 2 ? PAINT : TRIM;
      } else if (jm < 7) {
        if (windows) mat = pillar ? GLOSSY : lod === 0 ? GLASS : BLIND;
      } else if (jm > 8 || (lod > 0 && jm > 7.9)) {
        if (glazed) mat = lod === 0 ? GLASS : BLIND;
      }
      if (spec.upper && mat === PAINT && jm > 4) mat = spec.upper;
      for (const s of [1, -1]) {
        const ids = [[i, k, 1, 1], [i + 1, k, 0, 1], [i + 1, k + 1, 0, 0], [i, k + 1, 1, 0]];
        const pts = ids.map(([a, b]) => point(a, cols[b], s));
        const ns = ids.map(([a, b, di, dk]) => {
          const n = normal(a, b, di, dk);
          return [n[0], n[1], n[2] * s];
        });
        const uv = ids.map(([a, b]) => {
          const j = cols[b], y = secs[a][j][1];
          if (seam && lod === 0) return [xs[a] - gap, y];
          if ((bonnet || boot) && jm > 4 && jm < 6 && lod === 0) return [(j - 5) * 0.11 || 0, y];
          return [9, y];
        });
        if (s < 0) {
          pts.reverse();
          ns.reverse();
          uv.reverse();
        }
        pen.face(mat, pts, ns, uv);
        if (Math.abs(xm) > spec.len / 2 - 0.7) keep(pts);
        // The same piece seen from inside, so the other side of the car is not see-through.
        if (lod === 0 && jm > 4 && !mat.see && inside(spec.cabin, xm)) {
          const back = pts.map((p, m) => add(p, ns[m], -0.022)).reverse();
          pen.face(INSIDE, back, ns.map((n) => [-n[0], -n[1], -n[2]]).reverse());
        }
      }
    }
    // Under the car, and the roof of the wheel arches
    if (lod < 2) pen.look(TRIM, [point(i, 0, 1), point(i, 0, -1), point(i + 1, 0, -1), point(i + 1, 0, 1)], [0, -1, 0]);
  }

  // The two ends
  for (const [i, e] of [[0, -1], [xs.length - 1, 1]]) {
    for (let k = 0; k < cols.length - 1; k++) {
      const j = cols[k], j1 = cols[k + 1];
      const pts = [point(i, j, 1), point(i, j, -1), point(i, j1, -1), point(i, j1, 1)];
      if (pts[2][1] - pts[0][1] < 0.004) continue;
      const mat = j < 1 ? TRIM : spec.upper && j >= 4 ? spec.upper : PAINT;
      pen.look(mat, pts, [e, 0, 0], pts.map((p) => [9, p[1]]));
      keep(pts);
    }
  }
}

// How far out the body is at x, at height y.
function halfAt(spec, x, y) {
  const p = section(spec, x);
  if (y > p[p.length - 1][1]) return 0;
  if (y <= p[0][1]) return p[0][0];
  for (let i = 1; i < p.length; i++) {
    if (y <= p[i][1]) return mix(p[i - 1][0], p[i][0], (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1));
  }
  return 0;
}

// How far forward (end = 1) or back (end = -1) the body reaches at height y and z from the
// middle: found on the triangles of the body just made, so lamps and plates lie right on it.
function skinX(pen, spec, end, z, y) {
  const t = (pen.sheets[end] ??= sheet(pen.ends, end));
  for (let tries = 0; tries < 8; tries++) {
    let best = -99;
    for (let i = 0; i < t.length; i += 14) {
      if (z < t[i] || z > t[i + 1] || y < t[i + 2] || y > t[i + 3]) continue;
      const dz = z - t[i + 6], dy = y - t[i + 5], det = t[i + 13];
      const u = (dz * t[i + 11] - t[i + 12] * dy) / det;
      const v = (t[i + 9] * dy - dz * t[i + 8]) / det;
      if (u < -0.001 || v < -0.001 || u + v > 1.001) continue;
      best = Math.max(best, end * (t[i + 4] + u * t[i + 7] + v * t[i + 10]));
    }
    if (best > -99) return end * best;
    z *= 0.97; // just past the edge of the body: look a little further in
    y -= 0.004;
  }
  return end * (spec.len / 2 - 0.3);
}

// The triangles of one end as one list of numbers, 14 for each: the frame around it (z, y), the first
// corner, the ways to the other two, and twice its area. That is much faster to search.
function sheet(all, end) {
  const list = [];
  for (const [a, b, c] of all) {
    if (a[0] * end < 0) continue;
    const det = (b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1]);
    if (Math.abs(det) < 1e-9) continue;
    for (const k of [2, 1]) {
      const low = Math.min(a[k], b[k], c[k]), high = Math.max(a[k], b[k], c[k]), more = (high - low) * 0.01 + 1e-6;
      list.push(low - more, high + more);
    }
    list.push(a[0], a[1], a[2]);
    for (const p of [b, c]) list.push(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
    list.push(det);
  }
  return Float64Array.from(list);
}

// A lamp, grille or plate that follows the curve of an end. It bends where the body bends.
function patch(pen, spec, lod, end, mat, z0, z1, y0, y1, out = 0.014, uv = null) {
  if (z0 > z1) [z0, z1] = [z1, z0];
  const tip = end * spec.len / 2;
  const bends = lod === 0 ? spec.width.map((k) => k[0]).filter((x) => end * x > spec.len / 2 - 0.35) : [];
  // The places across one row. Every row has as many, so rows can be joined.
  const across = (y) => {
    // Lamps get narrower where the corner turns away, so they stay on the end of the car.
    const limit = halfAt(spec, tip - end * 0.15, y);
    const clip = (z) => Math.max(Math.max(z0, -limit), Math.min(Math.min(z1, limit), z));
    const list = [clip(z0), clip(z1)];
    for (const x of bends) {
      const z = halfAt(spec, x, y);
      list.push(clip(z), clip(-z));
    }
    list.sort((a, b) => a - b);
    // Half way points too: the body also folds between two ridges.
    return bends.length ? list.flatMap((z, i) => (i ? [(list[i - 1] + z) / 2, z] : [z])) : list;
  };
  const corner = (z, y) => [skinX(pen, spec, end, z, y) + end * out, y, z];
  const normal = (z, y) => {
    const d = (skinX(pen, spec, end, z + 0.012, y) - skinX(pen, spec, end, z - 0.012, y)) / 0.024;
    return unit([end, 0, -end * Math.max(-3, Math.min(3, d))]);
  };
  // Text reads from the left of someone who looks at this end. A negative uv counts the other
  // way, so a pair of lamps looks mirrored.
  const u = (z) => (end > 0 ? (z1 - z) / (z1 - z0) : (z - z0) / (z1 - z0));
  const v = (z) => (uv < 0 ? -uv - u(z) : u(z) + uv);
  const tall = (y) => (y - y0) / (y1 - y0);
  const count = lod === 0 ? Math.max(1, Math.round((y1 - y0) / 0.075)) : 1;
  let low = y0, under = across(y0);
  for (let j = 1; j <= count; j++) {
    const high = mix(y0, y1, j / count), over = across(high);
    for (let i = 1; i < under.length; i++) {
      const list = [[under[i - 1], low], [under[i], low], [over[i], high], [over[i - 1], high]];
      if (under[i] - under[i - 1] < 0.004 && over[i] - over[i - 1] < 0.004) continue;
      let pts = list.map(([z, y]) => corner(z, y));
      let ns = list.map(([z, y]) => normal(z, y));
      let coords = uv === null ? null : list.map(([z, y]) => [v(z), tall(y)]);
      if (end > 0) {
        pts = pts.reverse();
        ns = ns.reverse();
        coords = coords?.reverse();
      }
      pen.face(mat, pts, ns, coords);
    }
    low = high;
    under = over;
  }
}

// Lamps, grille, bumpers and number plates at both ends.
function ends(pen, spec, lod) {
  const f = spec.front, r = spec.back;
  const P = (end, mat, z0, z1, y0, y1, out, uv) => patch(pen, spec, lod, end, mat, z0, z1, y0, y1, out, uv);
  const w = spec.width.reduce((m, k) => Math.max(m, k[1]), 0);
  for (const s of [-1, 1]) {
    const span = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    if (lod === 0) {
      P(1, GLOSSY, ...span(w * f.lampIn - 0.018, w * 0.915), f.lamp[0] - 0.012, f.lamp[1] + 0.012, 0.018);
      P(-1, GLOSSY, ...span(w * r.lampIn - 0.012, w * 0.92), r.lamp[0] - 0.01, r.lamp[1] + 0.01, 0.018);
    }
    P(1, HEAD, ...span(w * f.lampIn, w * 0.915), f.lamp[0], f.lamp[1], 0.027, s > 0 ? 0.001 : -1.001);
    P(-1, TAIL, ...span(w * r.lampIn, w * 0.92), r.lamp[0], r.lamp[1], 0.027, s > 0 ? -1.001 : 0.001);
    if (lod === 2) continue;
    P(1, s > 0 ? TURN_R : TURN_L, ...span(w * 0.74, w * 0.915), f.lamp[0] - 0.05, f.lamp[0] - 0.014, 0.022);
    P(-1, s > 0 ? TURN_R : TURN_L, ...span(w * r.lampIn, w * 0.92), r.lamp[0] - 0.06, r.lamp[0] - 0.012, 0.022);
    if (lod === 0) {
      P(1, CHROME, ...span(w * f.lampIn, w * 0.89), f.lamp[1] + 0.001, f.lamp[1] + 0.012, 0.03);
      P(1, TRIM, ...span(w * 0.62, w * 0.84), f.low[0] + 0.02, f.low[0] + 0.12, 0.022);
      P(1, HEAD, ...span(w * 0.66, w * 0.8), f.low[0] + 0.05, f.low[0] + 0.09, 0.028);
      P(-1, REVERSE, ...span(w * r.lampIn + 0.02, w * r.lampIn + 0.14), r.lamp[0] + 0.02, r.lamp[0] + 0.07, 0.032);
      P(-1, STOP, ...span(w * 0.55, w * 0.82), r.low + 0.02, r.low + 0.065, 0.017);
    }
  }
  if (lod === 2) return;
  const gw = w * f.grilleW;
  P(1, TRIM, -gw, gw, f.grille[0], f.grille[1], 0.015);
  if (lod === 0) {
    P(1, CHROME, -gw, gw, f.grille[1] - 0.026, f.grille[1] - 0.008, 0.022);
    for (let k = 1; k < 3; k++) {
      const y = mix(f.grille[0], f.grille[1], k / 3.4);
      P(1, CHROME, -gw * 0.86, gw * 0.86, y, y + 0.008, 0.02);
    }
    P(-1, CHROME, -0.34, 0.34, r.plate + 0.09, r.plate + 0.108, 0.018);
  }
  P(1, TRIM, -w * 0.55, w * 0.55, f.low[0], f.low[1], 0.015);
  P(-1, TRIM, -w * 0.6, w * 0.6, spec.sill[0][1] + 0.004, r.low, 0.015);
  P(1, PLATE, -0.21, 0.21, f.plate - 0.062, f.plate + 0.062, 0.03, 0.001);
  P(-1, PLATE, -0.22, 0.22, r.plate - 0.075, r.plate + 0.075, 0.026, 0.001);
}

function mirrors(pen, spec, lod) {
  if (lod === 2) return;
  const x = spec.screen[1] - 0.17, y = at(spec.belt, x) + 0.09, w = at(spec.width, x);
  for (const s of [-1, 1]) {
    const z = s * (w + 0.085);
    if (lod === 1) {
      pen.box(PAINT, x - 0.06, x + 0.06, y - 0.06, y + 0.06, z - 0.09, z + 0.09);
      continue;
    }
    pen.pod(PAINT, z, [[x - 0.055, y, 0.066, 0.096], [x - 0.01, y, 0.074, 0.104], [x + 0.05, y - 0.005, 0.055, 0.088], [x + 0.078, y - 0.01, 0.022, 0.05]], 8);
    pen.box(GLOSSY, x - 0.062, x - 0.052, y - 0.05, y + 0.05, z - 0.078, z + 0.078, 'x');
    pen.tube(TRIM, [x + 0.01, y - 0.05, s * (w - 0.1)], [x, y - 0.035, z - s * 0.04], 0.028, 0.022, 5);
  }
}

function fittings(pen, spec) {
  // Door handles
  for (let i = 1; i < spec.cuts.length; i++) {
    const x = spec.cuts[i] + 0.14, y = at(spec.belt, x) - 0.125;
    for (const s of [-1, 1]) {
      const z = section(spec, x)[3][0] * s;
      pen.box(spec.handles ?? PAINT, x, x + 0.15, y, y + 0.034, z - 0.006, z + s * 0.026);
      pen.box(TRIM, x + 0.015, x + 0.135, y - 0.012, y, z - 0.004, z + s * 0.012);
    }
  }
  // Wipers lying on the windscreen
  const [top, cowl] = spec.screen;
  const on = (x, z) => [x, at(spec.top, x) + 0.012, z];
  for (const [z0, z1] of [[0.55, 0.06], [0.0, -0.5]]) {
    pen.tube(TRIM, on(cowl - 0.02, z0), on(cowl - 0.14, z1), 0.008, 0.008, 4, false);
    pen.tube(TRIM, on(cowl - 0.09, z1 + (z0 - z1) * 0.72), on(cowl - 0.14, z1 - 0.02), 0.013, 0.011, 4, false);
  }
  // Scuttle, the little aerial on the roof, the exhaust
  pen.box(TRIM, cowl - 0.02, cowl + 0.07, at(spec.top, cowl) - 0.02, at(spec.top, cowl) + 0.006, -at(spec.width, cowl) * 0.72, at(spec.width, cowl) * 0.72, 'Y');
  const rx = spec.rear[1] + 0.2, ry = at(spec.top, rx);
  pen.pod(TRIM, 0, [[rx - 0.11, ry + 0.025, 0.028, 0.026], [rx - 0.02, ry + 0.012, 0.018, 0.022], [rx + 0.13, ry - 0.004, 0.005, 0.008]], 6);
  pen.tube(RIM, [-spec.len / 2 + 0.22, spec.sill[0][1] - 0.05, 0.42], [-spec.len / 2 + 0.01, spec.sill[0][1] - 0.05, 0.42], 0.034, 0.034, 8);
  // The third brake light above the rear window
  const bx = spec.rear[1] + 0.035, by = at(spec.top, bx);
  pen.box(STOP, bx - 0.04, bx + 0.02, by - 0.012, by + 0.016, -0.14, 0.14, 'xY');
  if (spec.rails) {
    for (const s of [-1, 1]) {
      const z = s * (spec.roof - 0.1);
      const x0 = spec.rear[1] + 0.25, x1 = spec.screen[0] - 0.1;
      pen.tube(spec.rails, [x0, at(spec.top, x0) + 0.045, z], [x1, at(spec.top, x1) + 0.035, z], 0.022, 0.022, 6);
      for (const x of [x0 + 0.1, x1 - 0.1]) pen.box(TRIM, x - 0.05, x + 0.05, at(spec.top, x) - 0.03, at(spec.top, x) + 0.045, z - 0.018, z + 0.018, 'xXzZ');
    }
  }
}

// Dashboard, seats, steering wheel and driver.
function cabin(pen, spec) {
  const [back, front] = spec.cabin;
  const floor = spec.sill[2][1] + 0.1;
  const belt = (x) => at(spec.belt, x);
  const side = (x) => section(spec, x)[4][0] - 0.055;
  const steps = 5;
  for (let i = 0; i < steps; i++) {
    const a = mix(back, front, i / steps), b = mix(back, front, (i + 1) / steps);
    for (const s of [-1, 1]) {
      pen.look(INSIDE, [[a, floor, s * side(a)], [b, floor, s * side(b)], [b, belt(b) + 0.01, s * side(b)], [a, belt(a) + 0.01, s * side(a)]], [0, 0, -s]);
      pen.look(TRIM, [[a, belt(a) + 0.01, s * side(a)], [b, belt(b) + 0.01, s * side(b)], [b, belt(b) + 0.012, s * (side(b) + 0.06)], [a, belt(a) + 0.012, s * (side(a) + 0.06)]], [0, 1, 0]);
    }
    pen.look(INSIDE, [[a, floor, -side(a)], [b, floor, -side(b)], [b, floor, side(b)], [a, floor, side(a)]], [0, 1, 0]);
  }
  // Dashboard under the windscreen, the wall behind the last seat
  const d = front - 0.03, db = d - 0.36, zd = side(db);
  const top = belt(d) - 0.005;
  pen.box(TRIM, db, d, top - 0.2, top, -zd, zd, 'xY');
  pen.box(INSIDE, db + 0.04, d, floor, top - 0.2, -zd, zd, 'x');
  pen.box(TRIM, db - 0.05, db + 0.1, top - 0.02, top + 0.055, spec.seatZ - 0.17, spec.seatZ + 0.17, 'xYzZ');
  pen.box(GLOSSY, db - 0.012, db, top - 0.15, top - 0.04, -0.14, 0.14, 'x');
  pen.box(INSIDE, back - 0.02, back, floor, belt(back), -side(back), side(back), 'X');
  pen.box(SEAT, back, back + 0.28, belt(back) - 0.07, belt(back) - 0.05, -side(back), side(back), 'Y');
  const sx = spec.seat, sz = spec.seatZ, hip = floor + 0.2;
  for (const s of [-1, 1]) seat(pen, sx, floor, belt(sx), s * sz, 0.46);
  for (const bx of spec.rows) seat(pen, bx, floor, belt(bx), 0, side(bx) * 2 - 0.1, spec.roof * 0.62);
  const head = Math.min(at(spec.top, sx) - 0.21, belt(sx) + 0.32);
  const hub = [sx + 0.46, belt(sx) - 0.035, sz];
  steeringWheel(pen, hub, 0.175);
  driver(pen, sx + 0.02, hip + 0.06, head, sz, hub);
  // The mirror in the middle
  const mx = spec.screen[0] + 0.06;
  pen.box(TRIM, mx - 0.015, mx + 0.015, at(spec.top, mx) - 0.115, at(spec.top, mx) - 0.065, -0.085, 0.085);
}

function seat(pen, x, floor, belt, z, wide, rests = 0) {
  const w = wide / 2;
  pen.box(SEAT, x - 0.02, x + 0.46, floor + 0.1, floor + 0.23, z - w, z + w, 'XYzZ');
  // The back leans a little.
  const low = [x + 0.02, floor + 0.2], high = [x - 0.17, belt + 0.11];
  const ring = ([px, py], wz, t) => [[px - t, py, z - wz], [px + t, py, z - wz], [px + t, py, z + wz], [px - t, py, z + wz]];
  pen.skin(SEAT, [ring(low, w, 0.07), ring([x - 0.1, belt - 0.02], w * 0.98, 0.065), ring(high, w * 0.82, 0.045)]);
  for (const hz of rests ? [z - rests * 0.75, z + rests * 0.75] : [z]) {
    pen.pod(SEAT, hz, [[high[0] - 0.05, high[1] + 0.09, 0.05, 0.1], [high[0], high[1] + 0.1, 0.085, 0.13], [high[0] + 0.045, high[1] + 0.09, 0.05, 0.1]], 8);
  }
}

function car(pen, spec, lod) {
  shell(pen, spec, lod);
  ends(pen, spec, lod);
  mirrors(pen, spec, lod);
  const half = at(spec.width, spec.axles[0]);
  for (const [i, x] of spec.axles.entries()) {
    for (const s of [-1, 1]) {
      wheel(pen, lod, x, s * (half - spec.tyre / 2 - 0.015), spec.r, spec.tyre, s, i === 0, spec.spokes);
      if (lod === 0) {
        // A dark wall deep in the wheel arch
        const z = s * (half - spec.tyre - 0.09), ra = spec.r + spec.gap;
        pen.look(TRIM, [[x - ra, 0.2, z], [x + ra, 0.2, z], [x + ra, spec.r + ra * 0.45, z], [x + ra * 0.6, spec.r + ra * 0.85, z], [x - ra * 0.6, spec.r + ra * 0.85, z], [x - ra, spec.r + ra * 0.45, z]], [0, 0, s]);
      }
    }
  }
  if (spec.bed) bed(pen, spec, lod);
  if (lod === 0) {
    fittings(pen, spec);
    cabin(pen, spec);
  }
  spec.extra?.(pen, lod);
}

// The open back of a pickup.
function bed(pen, spec, lod) {
  const [x0, x1] = spec.bed;
  const y = at(spec.belt, x0), floor = 0.74;
  const w = (x) => section(spec, x)[4][0];
  const n = 4;
  for (let i = 0; i < n; i++) {
    const a = mix(x0, x1, i / n), b = mix(x0, x1, (i + 1) / n);
    for (const s of [-1, 1]) {
      pen.look(TRIM, [[a, y, s * w(a)], [b, y, s * w(b)], [b, y, s * (w(b) - 0.08)], [a, y, s * (w(a) - 0.08)]], [0, 1, 0]);
      pen.look(TRIM, [[a, floor, s * (w(a) - 0.08)], [b, floor, s * (w(b) - 0.08)], [b, y, s * (w(b) - 0.08)], [a, y, s * (w(a) - 0.08)]], [0, 0, -s]);
    }
    pen.look(TRIM, [[a, floor, -w(a)], [b, floor, -w(b)], [b, floor, w(b)], [a, floor, w(a)]], [0, 1, 0]);
  }
  pen.box(TRIM, x0, x0 + 0.07, floor, y, -w(x0), w(x0), 'XY');
  // Front wall of the bed and the back of the cab above it
  pen.box(PAINT, x1 - 0.02, x1, floor, y, -w(x1), w(x1), 'x');
  if (lod === 0) for (let z = -0.6; z <= 0.61; z += 0.3) pen.box(TRIM, x0 + 0.08, x1 - 0.03, floor, floor + 0.025, z - 0.045, z + 0.045, 'YzZ');
}

// ---------- the car models ----------

// Plan of the right side: how far out the body is along its length.
const plan = (len, w, nose = 0.7, tail = 0.8) => {
  const a = -len / 2, b = len / 2;
  return [[a, w * tail], [a + 0.06, w * (tail + 0.1)], [a + 0.2, w * 0.955], [a + 0.5, w * 0.99], [a + 1.0, w], [b - 1.1, w], [b - 0.6, w * 0.98], [b - 0.3, w * 0.945], [b - 0.14, w * 0.885], [b - 0.05, w * (nose + 0.09)], [b, w * nose]];
};

const HATCH = {
  len: 3.9, r: 0.295, gap: 0.05, tyre: 0.19, axles: [1.19, -1.31], mid: 0.6, roof: 0.64,
  width: plan(3.9, 0.87, 0.72, 0.82),
  top: [[-1.95, 1.04], [-1.91, 1.11], [-1.8, 1.29], [-1.66, 1.43], [-1.45, 1.48], [-1.0, 1.51], [-0.45, 1.515], [0.05, 1.49], [0.34, 1.445], [0.62, 1.285], [1.1, 0.985], [1.4, 0.915], [1.72, 0.85], [1.87, 0.8], [1.95, 0.74]],
  belt: [[-1.95, 1.05], [-1.5, 1.05], [-0.2, 0.97], [1.1, 0.92], [1.6, 0.83], [1.95, 0.71]],
  sill: [[-1.95, 0.36], [-1.75, 0.27], [-1.0, 0.21], [1.0, 0.21], [1.75, 0.23], [1.95, 0.29]],
  screen: [0.36, 1.1], rear: [-1.9, -1.66], side: [-1.55, 1.02], pillars: [[-0.27, -0.17], [-1.2, -1.12]],
  cuts: [0.95, -0.22, -1.15], cabin: [-1.62, 1.1], seat: -0.05, seatZ: 0.39, rows: [-0.98],
  roofline: [-1.45, -0.45],
  front: { lamp: [0.59, 0.7], lampIn: 0.46, grille: [0.52, 0.64], grilleW: 0.42, low: [0.31, 0.47], plate: 0.45 },
  back: { lamp: [0.86, 1.02], lampIn: 0.7, plate: 0.78, low: 0.55 },
};

const SEDAN = {
  len: 4.3, r: 0.3, gap: 0.05, tyre: 0.19, axles: [1.38, -1.19], mid: 0.6, roof: 0.6,
  width: plan(4.3, 0.845, 0.72, 0.8),
  top: [[-2.15, 0.98], [-2.11, 1.04], [-1.98, 1.07], [-1.7, 1.085], [-1.46, 1.1], [-1.15, 1.29], [-0.85, 1.425], [-0.55, 1.475], [-0.15, 1.49], [0.22, 1.47], [0.47, 1.42], [0.75, 1.265], [1.22, 0.965], [1.55, 0.9], [1.92, 0.84], [2.07, 0.79], [2.15, 0.73]],
  belt: [[-2.15, 1.01], [-1.7, 1.03], [-0.2, 0.96], [1.22, 0.9], [1.75, 0.83], [2.15, 0.7]],
  sill: [[-2.15, 0.38], [-1.9, 0.26], [-1.0, 0.21], [1.0, 0.21], [1.9, 0.23], [2.15, 0.29]],
  screen: [0.47, 1.22], rear: [-1.46, -0.88], side: [-1.2, 1.13], pillars: [[-0.12, -0.02], [-0.99, -0.92]],
  cuts: [1.06, -0.07, -0.94], cabin: [-1.38, 1.22], seat: 0.03, seatZ: 0.38, rows: [-0.82],
  boot: [-2.0, -1.46], roofline: [-1.98, -0.55, 0.1],
  front: { lamp: [0.58, 0.69], lampIn: 0.45, grille: [0.51, 0.65], grilleW: 0.4, low: [0.31, 0.46], plate: 0.43 },
  back: { lamp: [0.79, 0.93], lampIn: 0.55, plate: 0.8, low: 0.52 },
};

const SUV = {
  len: 4.4, r: 0.355, gap: 0.065, tyre: 0.225, axles: [1.38, -1.27], mid: 0.72, roof: 0.68, spokes: 6,
  width: plan(4.4, 0.92, 0.75, 0.84),
  top: [[-2.2, 1.1], [-2.17, 1.22], [-2.03, 1.52], [-1.85, 1.61], [-1.4, 1.65], [-0.6, 1.66], [0.1, 1.645], [0.42, 1.59], [0.7, 1.43], [1.16, 1.14], [1.5, 1.09], [1.9, 1.03], [2.1, 0.97], [2.2, 0.88]],
  belt: [[-2.2, 1.21], [-1.6, 1.18], [-0.2, 1.1], [1.16, 1.07], [1.9, 0.98], [2.2, 0.84]],
  sill: [[-2.2, 0.46], [-1.9, 0.36], [-1.0, 0.33], [1.0, 0.33], [1.9, 0.36], [2.2, 0.43]],
  screen: [0.42, 1.16], rear: [-2.13, -1.91], side: [-1.76, 1.08], pillars: [[-0.15, -0.05], [-1.2, -1.1]],
  cuts: [1.0, -0.1, -1.12], cabin: [-1.9, 1.16], seat: -0.02, seatZ: 0.41, rows: [-0.95],
  cladding: true, rails: CHROME, roofline: [-1.85, -0.6],
  front: { lamp: [0.73, 0.84], lampIn: 0.5, grille: [0.66, 0.84], grilleW: 0.45, low: [0.45, 0.6], plate: 0.57 },
  back: { lamp: [0.93, 1.08], lampIn: 0.7, plate: 0.9, low: 0.68 },
};

const MPV = {
  len: 4.6, r: 0.32, gap: 0.055, tyre: 0.2, axles: [1.52, -1.23], mid: 0.66, roof: 0.7,
  width: plan(4.6, 0.89, 0.72, 0.85),
  top: [[-2.3, 1.08], [-2.27, 1.22], [-2.14, 1.56], [-2.0, 1.66], [-1.6, 1.7], [-0.4, 1.7], [0.4, 1.66], [0.7, 1.6], [1.0, 1.45], [1.64, 1.045], [1.9, 0.97], [2.15, 0.88], [2.25, 0.82], [2.3, 0.76]],
  belt: [[-2.3, 1.15], [-1.9, 1.13], [-0.2, 1.02], [1.64, 0.98], [2.0, 0.86], [2.3, 0.72]],
  sill: [[-2.3, 0.42], [-2.05, 0.3], [-1.0, 0.25], [1.2, 0.25], [2.05, 0.27], [2.3, 0.33]],
  screen: [0.7, 1.64], rear: [-2.23, -2.03], side: [-1.93, 1.55], pillars: [[0.2, 0.31], [-0.87, -0.76]],
  cuts: [1.42, 0.25, -0.81], cabin: [-2.0, 1.64], seat: 0.42, seatZ: 0.4, rows: [-0.55, -1.4],
  rails: TRIM, roofline: [-2.0, -0.4],
  front: { lamp: [0.6, 0.71], lampIn: 0.46, grille: [0.56, 0.72], grilleW: 0.44, low: [0.35, 0.51], plate: 0.49 },
  back: { lamp: [0.9, 1.08], lampIn: 0.72, plate: 0.86, low: 0.6 },
};

const PICKUP = {
  len: 5.3, r: 0.39, gap: 0.07, tyre: 0.25, axles: [1.72, -1.38], mid: 0.82, roof: 0.68, spokes: 6,
  width: plan(5.3, 0.93, 0.75, 0.9),
  top: [[-2.65, 1.2], [-1.15, 1.2], [-1.09, 1.45], [-1.02, 1.7], [-0.9, 1.775], [-0.35, 1.8], [0.3, 1.78], [0.6, 1.7], [1.27, 1.28], [1.6, 1.235], [2.2, 1.16], [2.5, 1.09], [2.65, 0.99]],
  belt: [[-2.65, 1.19], [-1.15, 1.19], [0, 1.17], [1.27, 1.17], [2.2, 1.07], [2.65, 0.95]],
  sill: [[-2.65, 0.54], [-2.2, 0.44], [-1.0, 0.4], [1.0, 0.4], [2.3, 0.44], [2.65, 0.52]],
  screen: [0.6, 1.27], rear: [-1.11, -0.97], side: [-0.93, 1.18], pillars: [[0.0, 0.11]],
  cuts: [1.12, 0.05, -0.92], cabin: [-0.99, 1.27], seat: 0.06, seatZ: 0.41, rows: [-0.6],
  bed: [-2.6, -1.15], cladding: true, handles: CHROME, roofline: [-1.02, -0.35],
  front: { lamp: [0.82, 0.93], lampIn: 0.52, grille: [0.72, 0.96], grilleW: 0.46, low: [0.53, 0.68], plate: 0.63 },
  back: { lamp: [0.85, 1.13], lampIn: 0.84, plate: 0.8, low: 0.66 },
};

// The taxi is the sedan with a white top and a sign on the roof.
const TAXI = {
  ...SEDAN,
  upper: WHITE,
  extra(pen, lod) {
    const y = at(SEDAN.top, -0.12);
    if (lod === 2) return pen.box(WHITE, -0.22, -0.02, y - 0.01, y + 0.15, -0.3, 0.3, 'xXYzZ');
    pen.pod({ hex: 0xe2d9b4, kind: K.paint }, 0, [[-0.22, y + 0.072, 0.05, 0.27], [-0.18, y + 0.082, 0.075, 0.31], [-0.06, y + 0.082, 0.075, 0.31], [-0.02, y + 0.072, 0.05, 0.27]], 8, 0.35);
    pen.box(TRIM, -0.19, -0.05, y - 0.012, y + 0.015, -0.24, 0.24, 'xXzZ');
    const sign = { hex: 0x22262b, kind: K.sign };
    for (const e of [-1, 1]) {
      const x = -0.12 + e * 0.104;
      const uv = e > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [1, 1], [0, 1]];
      pen.face(sign, [[x, y + 0.045, e * 0.22], [x, y + 0.045, -e * 0.22], [x, y + 0.122, -e * 0.22], [x, y + 0.122, e * 0.22]], [e, 0, 0], uv);
    }
  },
};

// ---------- the Perodua Kancil ----------

// The first Kancil, built from 1994 to 1997. Length, width, height, wheelbase and tyres are those of Perodua, all other places were
// measured on photos of real cars, see docs/handover/kancil.md. One knows this car by its windows, lamps and bumpers, so it does not get the
// smooth shell of the others. It is put together from panels that share their edges:
//   a ribbon that runs from the front bumper over bonnet, windscreen, roof and tail down to the rear bumper,
//   the two sides, which fill the outline that the ribbon leaves, and a bumper at each end.
// The last number of a row says how far away it is still used: 0 near, 1 middle, 2 far.
const KANCIL = {
  len: 3.365, wide: 1.405, r: 0.261, tyre: 0.155, axles: [1.07, -1.21],
  // The driver, and the lower edge of the windows
  seat: -0.1, seatZ: 0.32, belt: [[-1.4, 0.91], [-0.5, 0.905], [-0.12, 0.892], [0.654, 0.88]],
  // Half the width along the car, and how much of it is left at a height
  width: [[-1.45, 0.676], [-1.2, 0.694], [-0.8, 0.7], [-0.3, 0.7025], [0.3, 0.7025], [0.8, 0.699], [1.1, 0.69], [1.3, 0.672], [1.42, 0.642]],
  lean: [[0.24, 0.95], [0.305, 0.967], [0.36, 0.978], [0.46, 0.992], [0.536, 0.9985], [0.605, 1], [0.72, 0.988], [0.81, 0.97], [0.885, 0.9495], [1.35, 0.783]],
  // Every row of the ribbon: its middle (x, y), the end of its flat part (x, y, z), where that part folds (a share of z),
  // and where it meets the side of the car (x, y).
  ribbon: [
    // the nose with the lamps
    [1.59, 0.545, 1.5, 0.545, 0.6, 0.617, 1.4, 0.545, 2], [1.569, 0.672, 1.5, 0.672, 0.6, 0.617, 1.4, 0.672, 0], [1.561, 0.7, 1.497, 0.7, 0.6, 0.617, 1.4, 0.7, 1],
    [1.545, 0.737, 1.478, 0.73, 0.597, 0.617, 1.387, 0.716, 0], [1.5, 0.775, 1.43, 0.757, 0.589, 0.64, 1.345, 0.738, 2],
    // the bonnet
    [1.3, 0.845, 1.25, 0.816, 0.571, 0.68, 1.2, 0.785, 0], [1.08, 0.908, 1.04, 0.88, 0.552, 0.72, 1, 0.838, 1], [0.885, 0.933, 0.82, 0.917, 0.535, 0.76, 0.8, 0.87, 1],
    // the windscreen and its pillars
    [0.8, 0.918, 0.75, 0.922, 0.59, 0.88, 0.654, 0.88, 2], [0.729, 0.968, 0.684, 0.9686, 0.5756, 0.88, 0.609, 0.965, 0], [0.552, 1.093, 0.519, 1.085, 0.5396, 0.88, 0.481, 1.055, 1],
    [0.422, 1.185, 0.398, 1.1703, 0.5132, 0.88, 0.363, 1.149, 0], [0.269, 1.293, 0.255, 1.2712, 0.482, 0.88, 0.243, 1.23, 0], [0.21, 1.335, 0.2, 1.31, 0.47, 0.86, 0.171, 1.266, 2],
    // the roof
    [0.07, 1.368, 0.07, 1.343, 0.47, 0.82, 0.074, 1.29, 0], [-0.084, 1.39, -0.084, 1.362, 0.47, 0.82, -0.084, 1.306, 1], [-0.29, 1.405, -0.29, 1.374, 0.47, 0.82, -0.276, 1.3175, 0],
    [-0.6, 1.415, -0.6, 1.381, 0.47, 0.82, -0.514, 1.328, 2], [-1, 1.4145, -0.98, 1.382, 0.465, 0.82, -0.995, 1.326, 1],
    [-1.17, 1.407, -1.13, 1.375, 0.452, 0.82, -1.075, 1.338, 0], [-1.25, 1.384, -1.205, 1.362, 0.442, 0.82, -1.125, 1.3455, 0],
    // the tail with its lamps and its window, whose sides have to be straight
    [-1.293, 1.345, -1.24, 1.337, 0.438, 0.82, -1.156, 1.35, 1], [-1.32, 1.3, -1.27, 1.3, 0.435, 0.83, -1.188, 1.3, 2], [-1.36, 1.235, -1.31, 1.235, 0.453, 0.84, -1.229, 1.235, 0],
    [-1.445, 1.09, -1.3884, 1.09, 0.4932, 0.86, -1.305, 1.09, 0], [-1.516, 0.95, -1.464, 0.95, 0.532, 0.87, -1.37, 0.95, 0], [-1.546, 0.885, -1.494, 0.885, 0.55, 0.88, -1.393, 0.885, 2],
    [-1.573, 0.81, -1.521, 0.81, 0.575, 0.87, -1.408, 0.81, 1], [-1.588, 0.72, -1.538, 0.72, 0.578, 0.865, -1.42, 0.72, 1],
    [-1.598, 0.605, -1.548, 0.605, 0.578, 0.865, -1.438, 0.605, 1], [-1.6, 0.545, -1.55, 0.545, 0.578, 0.865, -1.44, 0.545, 2],
  ],
  // Lines on the sides (x, y): the gaps in front of the front door, between the doors and behind the rear door
  doors: [[[0.654, 0.88], [0.662, 0.605], [0.663, 0.305]], [[-0.276, 0.8955], [-0.276, 0.305]], [[-1.178, 0.91], [-1.1, 0.589], [-0.988, 0.536], [-0.921, 0.46], [-0.878, 0.353], [-0.856, 0.305]]],
  behind: [[-1.178, 0.91], [-1.117, 1.094], [-1.069, 1.236], [-1.035, 1.311]], // the same gap beside the window
  arches: [
    [[0.735, 0.25, 1], [0.7496, 0.3627, 0], [0.7956, 0.4606, 1], [0.8638, 0.5352, 0], [0.9554, 0.588, 1], [1.07, 0.609, 1], [1.1735, 0.592, 0], [1.2636, 0.545, 1]],
    [[-0.891, 0.237, 1], [-0.893, 0.305, 0], [-0.905, 0.36, 0], [-0.959, 0.46, 1], [-1.037, 0.53, 0], [-1.1, 0.5615, 1], [-1.144, 0.564, 0], [-1.374, 0.564, 1], [-1.403, 0.545, 1]],
  ],
  // The windows of the doors, and the black corner that carries the mirror
  windows: [
    [[0.513, 0.8825, 2], [0.494, 1, 1], [0.36, 1.097, 0], [0.241, 1.18, 1], [0.145, 1.241, 0], [0.073, 1.264, 2], [-0.084, 1.279, 0], [-0.256, 1.288, 2], [-0.216, 0.8945, 2]],
    [[-0.334, 0.898, 2], [-0.341, 1.294, 2], [-1.014, 1.29, 2], [-1.132, 0.91, 2]],
  ],
  corner: [[0.654, 0.88], [0.604, 0.959], [0.494, 1], [0.513, 0.8825]],
};

const mirror = ([x, y, z]) => [x, y, -z];
const turnOver = ([first, ...rest]) => [first, ...rest.reverse()]; // a piece seen from its other side: the other way round, from the same corner
const curve = (a, b, c, t) => mix3(mix3(a, b, t), mix3(b, c, t), t);
// Which way a flat piece looks, and how big it is: twice its area.
const spread = (p) => p.reduce((n, _, i) => (i > 1 ? add(n, cross(sub(p[i - 1], p[0]), sub(p[i], p[0]))) : n), [0, 0, 0]);

// Pieces of a body that share their corners. Where two of them meet at a small angle they look the same way there, so the light runs on
// from one to the next. Only the right side is made, the left side is its mirror image.
class Panels {
  constructor() {
    this.faces = [];
    this.gaps = []; // pairs of points: the lines between doors, lids and wings
    this.lines = new Map(); // which of them a corner lies on
  }

  // One flat piece, its corners counter-clockwise as seen from outside.
  add(mat, pts, uv = null) {
    const real = pts.map((p, i) => Math.hypot(...sub(p, pts[(i + 1) % pts.length])) > 1e-4);
    if (real.includes(false)) [pts, uv] = [pts.filter((_, i) => real[i]), uv?.filter((_, i) => real[i])];
    const n = spread(pts);
    if (pts.length < 3 || Math.hypot(...n) < 1e-6) return;
    this.faces.push({ mat, pts, uv, n, to: unit(n) }, { mat: mat.twin ?? mat, pts: turnOver(pts.map(mirror)), uv: uv && turnOver(uv), n: mirror(n), to: unit(mirror(n)) });
  }

  // Rows of points from the middle of the car to its side. what(row, column): the surface of a piece, or nothing for a hole.
  net(rows, what) {
    for (let r = 1; r < rows.length; r++) {
      for (let c = 1; c < rows[r].length; c++) {
        const mat = what(r, c);
        if (mat) this.add(mat, [rows[r - 1][c - 1], rows[r][c - 1], rows[r][c], rows[r - 1][c]]);
      }
    }
  }

  // An outline on the side of the car. cuts: [0, x] or [1, y], where it may fold.
  side(mat, ring, cuts = []) {
    let parts = [ring];
    for (const [k, v] of cuts) parts = parts.flatMap((part) => cut(part, k, v));
    for (const part of parts) {
      for (const t of triangles(part)) {
        const [a, b, c] = t.map((i) => part[i]);
        this.add(mat, (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [a, b, c] : [a, c, b]);
      }
    }
  }

  // The pieces around every corner.
  meet() {
    this.at = new Map();
    for (const f of this.faces) {
      for (const p of f.pts) {
        const k = spot(p);
        if (!this.at.has(k)) this.at.set(k, []);
        this.at.get(k).push(f);
      }
    }
  }

  // Which way a corner looks. to: only pieces that look nearly there count.
  way(p, to = null) {
    return unit(this.at.get(spot(p)).reduce((n, f) => (!to || dot(f.to, to) > 0.4 ? add(n, f.n) : n), [0, 0, 0]));
  }

  // The gaps that a corner lies on.
  touched(p) {
    const k = spot([p[0], p[1], Math.abs(p[2])]);
    if (!this.lines.has(k)) this.lines.set(k, this.gaps.filter(([a, b]) => away(p, a, b) < 2e-4));
    return this.lines.get(k);
  }

  // How far each corner of a piece is from the gap that it touches, see K.paint. A piece shows only one: rather one that runs along its
  // edge than one that ends at a corner, and of two edges the shorter one, or the lines beside a door would stop above the sill.
  marks(pts) {
    let best = pts.map(() => 9), least = Infinity;
    const all = pts.map((p) => this.touched(p));
    for (const gap of new Set(all.flat())) {
      const edge = all.filter((gaps) => gaps.includes(gap)).length > 1, far = pts.map((p) => away(p, ...gap, edge));
      const rank = far.reduce((s, v) => s + v, 0) * (edge ? -1 : 1);
      if (rank < least) [best, least] = [far, rank];
    }
    return pts.map((p, i) => [best[i], p[1]]);
  }

  draw(pen) {
    this.meet();
    for (const { mat, pts, uv, to } of this.faces) pen.face(mat, pts, pts.map((p) => this.way(p, to)), uv ?? (mat === PAINT ? this.marks(pts) : null));
  }
}
const spot = (p) => p.map((v) => Math.round(v * 4096.3)).join();
// How far a point of either side is from the line between two points of the right side. on: the line runs on beyond both of them.
const away = ([x, y, z], a, b, on = false) => {
  const p = [x, y, Math.abs(z)], w = sub(b, a), t = dot(sub(p, a), w) / dot(w, w);
  return Math.hypot(...sub(p, add(a, w, on ? t : clamp01(t))));
};
// Cuts an outline where its number k is v, into the parts below and above.
function cut(ring, k, v) {
  const low = [], high = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    if (a[k] <= v + 1e-9) low.push(a);
    if (a[k] >= v - 1e-9) high.push(a);
    if ((a[k] - v) * (b[k] - v) < 0 && Math.abs(a[k] - v) > 1e-9 && Math.abs(b[k] - v) > 1e-9) {
      const p = mix3(a, b, (v - a[k]) / (b[k] - a[k]));
      low.push(p);
      high.push(p);
    }
  });
  return [low, high].filter((part) => part.length > 2);
}

// A rectangle with rounded corners, counter-clockwise.
const rounded = (x0, x1, y0, y1, r) => [[x1, y0, 1, -1], [x1, y1, 1, 1], [x0, y1, -1, 1], [x0, y0, -1, -1]].flatMap(([x, y, a, b]) => {
  const p = [x - a * r, y], q = [x, y - b * r], m = [x - a * r * 0.3, y - b * r * 0.3];
  return a === b ? [q, m, p] : [p, m, q];
});

const DASH = { hex: 0x7f8385, kind: K.inside };
const BLINK = { ...TURN_R, twin: TURN_L };
const LINING = 0.008; // the lining lies this deep behind the paint; deeper its pieces would turn over where the roof bends sharply

// The bumpers of the Kancil, front and rear, both told from below.
// bend: the edge from the middle to the wheel (x, z), how far it looks ahead there and not aside, and where the upper edge goes into
// the body (x, z). levels: a height, and how far the bumper steps back there, ahead and aside. arch: the edge at the wheel, as the middle
// and the two radii of an ellipse. hole: the air intake in front, the place of the number plate behind.
const BUMPERS = [
  {
    end: 1, arch: [1.07, 0.335, 0.348], hole: { z: 0.374, low: 0.32, high: 0.482, narrow: 0.048, deep: 0.045, mat: TRIM }, lamp: { z: 0.585, y: 0.482 },
    bend: [
      [1.6825, 0, 1, 1.575, 0, 2], [1.679, 0.19, 1, 1.565, 0.19, 0], [1.668, 0.374, 1, 1.54, 0.37, 1], [1.664, 0.433, 1, 1.53, 0.42, 1], [1.634, 0.585, 0.85, 1.475, 0.56, 2],
      [1.598, 0.632, 0.6, 1.45, 0.6, 0], [1.535, 0.662, 0.3, 1.42, 0.625, 1], [1.45, 0.676, 0.1, 1.38, 0.635, 0], [1.24, 0.683, 0, 1.25, 0.672, 2],
    ],
    levels: [[0.25, 0.085, 0.033, 2], [0.32, 0.063, 0.016, 1], [0.36, 0.032, 0.008, 0], [0.428, 0, 0, 1], [0.482, 0, 0, 2], [0.505, 0.003, 0.001, 0], [0.535, 0.036, 0.007, 0], [0.552, 0.1, 0.02, 2]],
  },
  {
    end: -1, arch: [-1.21, -0.3435, 0.3435], hole: { z: 0.34, low: 0.325, high: 0.462, narrow: 0, deep: 0.02, mat: PAINT },
    bend: [
      [-1.6825, 0, 1, -1.585, 0, 2], [-1.67, 0.34, 1, -1.56, 0.34, 0], [-1.655, 0.48, 0.95, -1.545, 0.46, 1], [-1.62, 0.585, 0.8, -1.51, 0.565, 2],
      [-1.565, 0.643, 0.5, -1.46, 0.61, 0], [-1.49, 0.671, 0.15, -1.42, 0.63, 0], [-1.38, 0.683, 0, -1.4, 0.674, 2],
    ],
    levels: [[0.265, 0.07, 0.03, 2], [0.325, 0.032, 0.012, 1], [0.4, 0, 0, 1], [0.462, 0, 0, 0], [0.505, 0.003, 0.001, 2], [0.535, 0.034, 0.007, 0], [0.552, 0.1, 0.02, 2]],
  },
];

const backwards = (line) => [...line].reverse();
const aside = (line, out) => line.map((p) => add(p, [0, 0, 1], out)); // a line on the right side, moved outwards
const block = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const onKancil = ([x, y]) => [x, y, at(KANCIL.width, x) * at(KANCIL.lean, y)]; // a place on the right side
const onRibbon = ([mx, my, kx, ky, kz], a) => [mix(mx, kx, a * a), mix(my, ky, a * a), kz * a]; // a place on the flat part of a row, a: 0 middle, 1 edge

// What all parts of the Kancil need: the rows and lines that are used at this distance, and the lists that take the pieces.
function kancilFrame(lod) {
  const kept = (list) => list.filter((p) => p.at(-1) >= lod), ribbon = kept(KANCIL.ribbon), row = (x) => ribbon.findIndex((r) => r[0] === x);
  const rows = ribbon.map((r) => {
    const middle = onRibbon(r, 0), fold = r[5], edge = onRibbon(r, 1), side = onKancil(r.slice(6));
    if (lod === 2) return [middle, edge, side];
    if (lod === 1) return [middle, onRibbon(r, fold), edge, side];
    const corner = [mix(r[2], r[6], 0.15), mix(r[3], r[7], 0.2), side[2]];
    return [middle, onRibbon(r, fold / 2), onRibbon(r, fold), edge, curve(edge, corner, side, 1 / 3), curve(edge, corner, side, 2 / 3), side];
  });
  return {
    lod, near: lod === 0, kept, ribbon, row, rows, rim: rows.map((r) => r.at(-1)), body: new Panels(), black: new Panels(), glass: new Panels(),
    // The rows where the windscreen begins and ends, and the rear window
    foot: row(0.8), top: row(0.21), high: row(-1.32), low: row(-1.546),
    arches: KANCIL.arches.map((line) => kept(line).map(onKancil)), windows: KANCIL.windows.map((line) => kept(line).map(onKancil)), corner: KANCIL.corner.map(onKancil),
  };
}

function kancilBody({ lod, near, row, rows, rim, foot, top, high, low, arches, windows, corner, body }) {
  const flat = 3 - lod; // so many pieces lie across the flat part of a row
  body.net(rows, (r, c) => {
    const y = (rows[r - 1][0][1] + rows[r][0][1]) / 2;
    if (c <= flat && ((r > foot && r <= top) || (r > high && r <= low))) return near ? null : BLIND;
    if (lod < 2 && c <= flat && r === foot) return TRIM;
    if (lod < 2 && c >= flat && r > low && y > 0.605 && y < 0.81) return y > 0.72 ? BLINK : TAIL;
    return PAINT;
  });
  if (lod === 2) return; // the sides wait for the bumpers
  const bends = near ? [0.36, 0.46, 0.536, 0.605, 0.72, 0.81, 0.885] : [0.605, 0.885], cuts = bends.map((y) => [1, y]);
  if (lod === 1) {
    body.side(PAINT, [...rim, ...backwards(arches[1]), ...arches[0]], cuts);
    return;
  }
  // Doors, wings and the frames of the windows. Their lines get a point wherever the side folds.
  const bent = (line) => line.flatMap((b, i) => {
    const a = line[i - 1] ?? b, more = bends.filter((y) => (y - a[1]) * (y - b[1]) < 0).sort((p, q) => (p - q) * (b[1] - a[1]));
    return [...more.map((y) => [mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])), y]), b];
  }).map(onKancil);
  const [front, middle, last] = KANCIL.doors.map(bent), behind = KANCIL.behind.map(onKancil), sill = onKancil([-0.276, 0.2412]), [w0, w1] = windows;
  const head = row(-0.29), rear = row(-1), upper = [...rim.slice(foot, head + 1), middle[0]];
  body.side(PAINT, [...front, ...backwards(middle), w0.at(-1), w0[0]], cuts);
  body.side(PAINT, [...middle, ...backwards(last), w1.at(-1), w1[0]], cuts);
  body.side(PAINT, [...front, middle.at(-1), sill, ...arches[0], ...rim.slice(0, foot)], [[0, 1.07], ...cuts]);
  body.side(PAINT, [middle.at(-1), ...backwards(last), ...behind.slice(1), ...rim.slice(rear), ...backwards(arches[1]), sill], cuts);
  body.side(PAINT, [...upper, ...backwards(w0).slice(0, -1), corner[1]]);
  body.side(PAINT, [middle[0], ...rim.slice(head, rear + 1), ...backwards(behind), ...backwards(w1)]);
  body.side(TRIM, corner);
  const lines = [
    front, middle, last, [front.at(-1), middle.at(-1), last.at(-1)], upper, rim.slice(head, rear + 1), [...behind, rim[rear]], // the doors
    rim.slice(row(-1.293), row(-1.573) + 1), rows.slice(2, row(0.885) + 1).map((r) => r[3]), rows[1].slice(0, 3), // tailgate and bonnet
  ];
  body.gaps = lines.flatMap((line) => line.slice(1).map((p, i) => [line[i], p]));
}

// The bumpers, and what is dark behind and below them: the wheel arches and the floor.
function kancilBumpers(pen, { lod, near, kept, rim, foot, low, arches, body }) {
  const dark = (pts, out) => {
    const real = pts.filter((p, k) => spot(p) !== spot(pts[(k + 1) % pts.length]));
    if (real.length > 2) pen.look(TRIM, real, out);
  };
  const across = (line, out) => line.slice(1).forEach((p, k) => dark([line[k], p, mirror(p), mirror(line[k])], out([line[k][0], line[k][1], 0])));
  const tips = BUMPERS.map(({ end, arch: [x0, a, b], hole, lamp, bend, levels }, i) => {
    const edge = bend.map(([x, z]) => [x, z]).sort((p, q) => p[0] - q[0]), points = kept(bend);
    const rise = kept(levels).map(([y, less, narrow]) => points.map(([x, z, front, tx, tz], j) => {
      if (y > 0.55) return [tx, y, tz];
      const stop = x0 + a * Math.sqrt(1 - ((y - KANCIL.r) / b) ** 2), px = x - end * less * front;
      if (j === points.length - 1 || (px - stop) * end < 0) return [stop, y, at(edge, stop) - narrow];
      return [px, y, z - narrow * (1 - front) - (z === hole.z ? hole.narrow * clamp01((hole.high - y) / (hole.high - hole.low)) : 0)];
    }));
    // Seen from outside the pieces go up in front and down behind.
    const net = (part, what) => (end > 0 ? body.net(part, what) : body.net(backwards(part), (r, c) => what(part.length - r, c)));
    net(rise, (r, c) => {
      const y0 = rise[r - 1][0][1], y1 = rise[r][0][1], z = points[c][1];
      if (lod < 2 && y0 >= hole.low && y1 <= hole.high && z <= hole.z) return near ? null : hole.mat;
      return lod < 2 && lamp && y1 === lamp.y && z === lamp.z ? BLINK : PAINT;
    });
    if (near) {
      const n = points.filter((p) => p[1] <= hole.z).length, inside = rise.filter((r) => r[0][1] >= hole.low && r[0][1] <= hole.high).map((r) => r.slice(0, n));
      const deep = inside.map((r) => r.map((p) => add(p, [-end * hole.deep, 0, 0])));
      net([inside[0], ...deep, inside.at(-1)], () => hole.mat);
      for (let r = 1; r < inside.length; r++) {
        const wall = [inside[r - 1][n - 1], inside[r][n - 1], deep[r][n - 1], deep[r - 1][n - 1]];
        body.add(hole.mat, end > 0 ? backwards(wall) : wall);
      }
    }
    // Where it ends at the wheel, with the little corner that it leaves to the wing
    const tip = rise.slice(0, -1).map((r) => r.at(-1)), wing = lod < 2 ? arches[i].at(-1) : i ? rim.at(-1) : rim[0];
    body.side(PAINT, [wing, rise.at(-1).at(-1), tip.at(-1)]);
    if (lod === 2) return tip;
    across(rise[0], () => [0, -1, 0]);
    const line = [...arches[i], ...backwards(tip)], axle = [x0, KANCIL.r, 0];
    across(line, (p) => sub(axle, p));
    for (const s of [-1, 1]) dark(line.map(([x, y]) => [x, y, s * 0.42]), [0, 0, s]);
    return tip;
  });
  if (lod < 2) {
    dark([arches[0][0], arches[1][0], mirror(arches[1][0]), mirror(arches[0][0])], [0, -1, 0]);
    return;
  }
  // From far away the side is one piece above the lower edge of the windows and one below it, without wheel arches.
  body.side(PAINT, rim.slice(foot, low + 1));
  body.side(PAINT, [...rim.slice(low), ...backwards(tips[1]), ...tips[0], ...rim.slice(0, foot + 1)]);
}

// The windows. Near by one looks through them: a ring of rubber, the glass a little deeper, and a lining around it.
function kancilWindows(pen, { lod, near, rows, foot, top, high, low, windows, corner, body, black, glass }) {
  if (!near) {
    for (const ring of windows) black.add(BLIND, aside(ring, 0.014));
    if (lod === 1) black.add(TRIM, aside(corner, 0.016));
    return;
  }
  // The rubber along a ring. count: so many of its points get one, the rest is the mirror image.
  const rubber = (ring, count, wide) => {
    const n = unit(spread(ring)), all = ring.length, inner = ring.map((p, i) => {
      const [a, b] = [unit(cross(n, sub(p, ring[(i + all - 1) % all]))), unit(cross(n, sub(ring[(i + 1) % all], p)))], m = unit(add(a, b));
      return add(add(p, m, wide / Math.max(0.5, dot(m, a))), n, -0.007);
    });
    const deep = ring.map((p) => add(p, body.way(p), -LINING));
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % all;
      black.add(TRIM, [ring[i], ring[j], inner[j], inner[i]]);
      black.add(TRIM, [inner[i], inner[j], deep[j], deep[i]]);
    }
    return inner;
  };
  // Windscreen and rear window, with round corners cut out of the last pieces of the ribbon
  for (const [i0, i1] of [[foot, top], [high, low]]) {
    const a = rows[i0], b = rows[i1], edge = backwards(rows.slice(i0 + 1, i1).map((r) => r[3])), arc = (from, tip, to) => [curve(from, tip, to, 1 / 3), curve(from, tip, to, 2 / 3)];
    const arc0 = arc(b[2], b[3], edge[0]), arc1 = arc(edge.at(-1), a[3], a[2]);
    body.add(PAINT, [b[3], edge[0], ...backwards(arc0), b[2]]);
    body.add(PAINT, [a[3], a[2], ...backwards(arc1), edge.at(-1)]);
    body.meet();
    const half = [b[0], b[1], b[2], ...arc0, ...edge, ...arc1, a[2], a[1], a[0]], n = half.length - 1;
    const inner = rubber([...half, ...backwards(half.slice(1, -1)).map(mirror)], n, 0.022);
    for (let i = 0; i < 5; i++) glass.add(GLASS, [inner[i], inner[i + 1], inner[n - 1 - i], inner[n - i]]); // from the middle to the straight edge
  }
  for (const ring of windows) glass.add(GLASS, rubber(ring, ring.length, 0.013));
  black.add(TRIM, [[-0.87, 0.907], [-0.854, 0.907], [-0.857, 1.2905], [-0.885, 1.2905]].map(onKancil)); // the upright in the last window
  for (const { pts, to } of body.faces) {
    if (pts.some(([x, y]) => x > 0.81 || y < 0.879)) continue;
    pen.face(INSIDE, turnOver(pts.map((p) => add(p, body.way(p), -LINING))), turnOver(pts.map((p) => body.way(p, to).map((v) => -v))));
  }
}

// Lamps, plates, strips, handles and mirrors.
function kancilOutside(pen, { lod, near, rows, low, body, black, glass }) {
  pen.ends = [...body.faces, ...glass.faces].flatMap(({ pts }) => pts.slice(2).map((p, i) => [pts[0], pts[i + 1], p])).filter((t) => Math.abs(t[0][0]) > 1);
  pen.sheets = {};
  // What lies on the body at one end: places are [z, y].
  const lay = (end, mat, ring, out, uv = null) => {
    let pts = ring.map(([z, y]) => [skinX(pen, KANCIL, end, z, y) + end * out, y, z]);
    if (dot(spread(pts), [end, 0, 0]) < 0) [pts, uv] = [backwards(pts), uv && backwards(uv)];
    black.add(mat, pts, uv);
  };
  const lens = near ? rounded(0.374, 0.596, 0.566, 0.699, 0.028) : block(0.37, 0.6, 0.56, 0.7);
  if (near) lay(1, TRIM, rounded(0.364, 0.606, 0.556, 0.708, 0.034), 0.004);
  if (near) lay(-1, REVERSE, block(0.516, 0.593, 0.677, 0.726), 0.004);
  lay(1, HEAD, lens, near ? 0.008 : 0.015, lens.map(([z, y]) => [(0.6 - z) / 0.23, (y - 0.56) / 0.14]));
  if (lod === 2) {
    // The tail lamps lie flat beside the edge.
    const tail = (a, y) => mix3(...[rows[low], rows.at(-1)].map((r) => mix3(r[0], r[1], a)), (0.885 - y) / 0.34);
    black.add(TAIL, block(0.86, 1.06, 0.605, 0.81).map(([a, y]) => add(tail(a, y), [-0.015, 0, 0])));
    return;
  }
  // The slot between the head lamps, and the number plates
  const slot = near ? [0, 0.185, 0.3] : [0, 0.3];
  for (let i = 1; i < slot.length; i++) lay(1, TRIM, block(slot[i - 1], slot[i], 0.592, 0.643), near ? 0.004 : 0.012);
  for (const [end, x, y, h] of [[1, near ? 1.672 : 1.69, 0.384, 0.054], [-1, near ? 1.676 : 1.69, 0.393, 0.056]]) {
    const p = [[end * x, y - h, -0.25], [end * x, y - h, 0.25], [end * x, y + h, 0.25], [end * x, y + h, -0.25]];
    pen.look(PLATE, p, [end, 0, 0], p.map(([, py, pz]) => [0.501 - end * pz * 2, (py - y + h) / h / 2]));
    if (near) pen.box(TRIM, end * (x - 0.007) - 0.006, end * (x - 0.007) + 0.006, y - h - 0.004, y + h + 0.004, -0.254, 0.254);
  }
  // On the sides: places are [x, y]. A piece that stands out has walls all around.
  const lump = (mat, ring, out) => {
    const cover = aside(ring.map(onKancil), out), foot = aside(ring.map(onKancil), -0.003);
    black.add(mat, cover);
    if (near) for (let i = 0; i < ring.length; i++) black.add(mat, [foot[i], foot[(i + 1) % ring.length], cover[(i + 1) % ring.length], cover[i]]);
  };
  lump(TRIM, [[-0.975, 0.53], [-0.284, 0.53], [-0.284, 0.59], [-1.09, 0.59]], 0.013);
  lump(TRIM, block(-0.268, 0.652, 0.53, 0.59), 0.013);
  if (near) {
    lump(TRIM, block(0.672, 0.8, 0.53, 0.59), 0.013);
    for (const [x, y] of [[-1.076, 0.788], [-0.181, 0.778]]) {
      black.add(TRIM, aside(block(x, x + 0.134, y, y + 0.055).map(onKancil), 0.003));
      lump(TRIM, block(x + 0.006, x + 0.128, y + 0.028, y + 0.052), 0.018);
    }
    lump(BLINK, block(0.871, 0.93, 0.707, 0.749), 0.009);
  }
  for (const s of [-1, 1]) {
    const z = s * 0.8;
    if (!near) {
      pen.box(TRIM, 0.52, 0.62, 0.9, 1.01, z - 0.07, z + 0.07);
      continue;
    }
    pen.pod(TRIM, z, [[0.515, 0.955, 0.052, 0.066], [0.55, 0.955, 0.056, 0.072], [0.6, 0.952, 0.044, 0.062], [0.63, 0.948, 0.02, 0.036]], 8);
    pen.box(GLOSSY, 0.512, 0.52, 0.922, 0.988, z - 0.042, z + 0.042, 'x');
    pen.tube(TRIM, [0.585, 0.93, s * 0.64], [0.57, 0.94, s * 0.745], 0.026, 0.02, 5);
  }
}

// What one only sees near by: wipers, aerial, exhaust, the third brake lamp, the flap for the petrol and the round badge.
function kancilSmall(pen, { ribbon, foot }) {
  const rod = (a, b, r = 0.007, r1 = r) => pen.tube(TRIM, a, b, r, r1, 4), tail = (z, y, out) => [skinX(pen, KANCIL, -1, z, y) - out, y, z];
  // The glass of the windscreen begins at the row "foot", the blades rest at the next one.
  for (const a of [0.72, -0.04]) {
    const [tip, end] = [a - 0.76, a - 0.04].map((v) => add(onRibbon(ribbon[foot + 1], v), [0.01, 0.012, 0]));
    rod(add(onRibbon(ribbon[foot], a), [0.01, 0, 0]), add(mix3(tip, end, 0.45), [0.01, 0.012, 0]));
    rod(tip, end);
  }
  rod(tail(0.05, 0.82, 0.02), tail(-0.16, 0.945, 0.024));
  rod(tail(0.03, 0.915, 0.014), tail(-0.36, 0.955, 0.014));
  rod([0.15, 1.325, 0.475], [-0.13, 1.6, 0.5], 0.005, 0.003);
  pen.tube(TRIM, [-1.4, 0.236, 0.42], [-1.65, 0.236, 0.42], 0.02, 0.02, 6);
  pen.box(TRIM, -1.48, -1.45, 0.885, 0.978, -0.09, 0.09, 'xXzZ');
  pen.look(STOP, [[-1.482, 0.895, -0.08], [-1.482, 0.895, 0.08], [-1.482, 0.968, 0.08], [-1.482, 0.968, -0.08]], [-1, 0, 0]);
  const left = (p) => add(mirror(onKancil(p)), [0, 0, -0.003]), flap = block(-1.395, -1.265, 0.735, 0.865).map(left), middle = left([-1.33, 0.8]);
  for (let i = 0; i < 4; i++) pen.look(PAINT, [flap[i], flap[(i + 1) % 4], middle], [0, 0, -1], [[0, 0.8], [0, 0.8], [0.065, 0.8]]);
  const nose = skinX(pen, KANCIL, 1, 0, 0.617), ring = (out) => Array.from({ length: 12 }, (_, i) => [nose + out, 0.617 + Math.sin((i / 6) * Math.PI) * 0.046, Math.cos((i / 6) * Math.PI) * 0.046]);
  pen.skin(CHROME, [ring(0), ring(0.012)]);
}

// Doors, floor, the wall and the shelf at the back, the dashboard, the seats. Over the rear wheels the floor is higher.
function kancilInside(pen, { rows, foot, body }) {
  const { seat: sx, seatZ: sz } = KANCIL, belt = (x) => at(KANCIL.belt, x) + 0.012, wall = (x) => onKancil([x, 0.885])[2] - 0.055;
  const steps = [[-1.4, 0.62], [-0.86, 0.33], [0.1, 0.33], [0.73, 0.33]]; // where the floor begins, and how high it is
  for (let i = 1; i < steps.length; i++) {
    const [a, floor] = steps[i - 1], b = steps[i][0], za = wall(a), zb = wall(b);
    for (const s of [-1, 1]) {
      pen.look(INSIDE, [[a, floor, s * za], [b, floor, s * zb], [b, belt(b), s * zb], [a, belt(a), s * za]], [0, 0, -s]);
      pen.look(INSIDE, [[a, belt(a), s * za], [b, belt(b), s * zb], [b, belt(b), s * (zb + 0.042)], [a, belt(a), s * (za + 0.042)]], [0, 1, 0]);
    }
    pen.look(INSIDE, [[a, floor, -za], [b, floor, -zb], [b, floor, zb], [a, floor, za]], [0, 1, 0]);
  }
  const end = steps[0][0], z = wall(0.5), hub = [sx + 0.42, 0.85, sz];
  pen.box(INSIDE, end - 0.02, end, 0.62, belt(end), -wall(end), wall(end), 'X');
  pen.box(SEAT, end, -1.12, 0.86, 0.87, -wall(end), wall(end), 'XY');
  pen.box(INSIDE, -0.88, -0.86, 0.33, 0.62, -wall(-0.86), wall(-0.86), 'X');
  pen.box(DASH, 0.47, 0.7, 0.68, 0.872, -z, z, 'xY');
  pen.box(INSIDE, 0.52, 0.7, 0.33, 0.68, -z, z, 'x');
  pen.box(GLOSSY, 0.46, 0.47, 0.72, 0.83, -0.12, 0.12, 'x');
  pen.box(DASH, 0.44, 0.58, 0.8, 0.925, sz - 0.17, sz + 0.17, 'xXYyzZ'); // the instruments
  pen.box(GLOSSY, 0.436, 0.44, 0.815, 0.912, sz - 0.15, sz + 0.15, 'x');
  // From the dashboard to the lower edge of the windscreen
  const sill = rows[foot].map((p) => add(p, body.way(p), -LINING));
  for (let i = 1; i < sill.length; i++) {
    const a = sill[i - 1], b = sill[i];
    for (const s of [-1, 1]) pen.look(DASH, [[0.7, 0.872, s * a[2]], [0.7, 0.872, s * b[2]], [b[0], b[1], s * b[2]], [a[0], a[1], s * a[2]]], [-1, 1, 0]);
  }
  for (const s of [-1, 1]) seat(pen, sx, 0.33, 0.89, s * sz, 0.46);
  seat(pen, -0.9, 0.33, 0.9, 0, wall(-0.9) * 2 - 0.1, 0.34);
  steeringWheel(pen, hub, 0.175);
  driver(pen, sx + 0.02, 0.59, 1.18, sz, hub);
  pen.box(TRIM, 0.225, 0.255, 1.2, 1.25, -0.085, 0.085); // the mirror in the middle
}

function kancil(pen, lod) {
  const parts = kancilFrame(lod);
  kancilBody(parts);
  kancilBumpers(pen, parts);
  // From far away there are no wheel arches, so the wheels stand a little further out.
  for (const [i, x] of KANCIL.axles.entries()) for (const s of [-1, 1]) wheel(pen, lod, x, s * (lod === 2 ? 0.64 : 0.5975), KANCIL.r, KANCIL.tyre, s, i === 0, 0, 16);
  parts.body.meet();
  kancilWindows(pen, parts);
  kancilOutside(pen, parts);
  for (const list of [parts.body, parts.black, parts.glass]) list.draw(pen);
  if (lod > 0) return;
  kancilSmall(pen, parts);
  kancilInside(pen, parts);
}

// ---------- bus and lorry ----------

// A tall box-shaped body with rounded corners: outline points go round it, levels go up.
function outline(x0, x1, w, round, cuts, lod) {
  const pts = [];
  const arc = lod === 0 ? 4 : lod === 1 ? 2 : 1;
  const xs = (list) => list.filter((v) => v > x0 + round + 0.01 && v < x1 - round - 0.01);
  const corner = (cx, cz, from) => {
    for (let i = 0; i <= arc; i++) {
      const t = from - (i / arc) * (Math.PI / 2);
      pts.push({ x: cx + Math.cos(t) * round, z: cz + Math.sin(t) * round, n: [Math.cos(t), 0, Math.sin(t)] });
    }
  };
  // right side forwards, front to the left, left side backwards, back to the right
  for (const x of [x0 + round, ...xs(cuts.right).sort((a, b) => a - b), x1 - round]) pts.push({ x, z: w, n: [0, 0, 1], side: 'right' });
  corner(x1 - round, w - round, Math.PI / 2);
  pts.push({ x: x1, z: 0, n: [1, 0, 0] });
  corner(x1 - round, -w + round, 0);
  for (const x of [x1 - round, ...xs(cuts.left).sort((a, b) => b - a), x0 + round]) pts.push({ x, z: -w, n: [0, 0, -1], side: 'left' });
  corner(x0 + round, -w + round, -Math.PI / 2);
  pts.push({ x: x0, z: 0, n: [-1, 0, 0] });
  corner(x0 + round, w - round, -Math.PI);
  return pts;
}

// levels: [height, how far in]. mat(x, z, y0, y1) says what a piece is made of, or null.
function walls(pen, pts, levels, mat, { low = () => -9, lining = null } = {}) {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (Math.hypot(a.x - b.x, a.z - b.z) < 0.004) continue;
    const xm = (a.x + b.x) / 2, zm = (a.z + b.z) / 2;
    for (let k = 1; k < levels.length; k++) {
      const [y0, in0] = levels[k - 1], [y1, in1] = levels[k];
      const m = mat(xm, zm, y0, y1);
      if (!m) continue;
      const ya = Math.max(y0, low(a.x)), yb = Math.max(y0, low(b.x));
      if (ya >= y1 && yb >= y1) continue;
      const p = (q, y, inset) => [q.x - q.n[0] * inset, y, q.z - q.n[2] * inset];
      const slope = (in1 - in0) / (y1 - y0);
      const n = (q) => unit([q.n[0], slope, q.n[2]]);
      const quad = [p(a, Math.min(ya, y1), in0), p(b, Math.min(yb, y1), in0), p(b, y1, in1), p(a, y1, in1)];
      const ns = [n(a), n(b), n(b), n(a)];
      const uv = quad.map((q) => [9, q[1]]);
      // The outline runs so that this order looks outwards.
      pen.face(m, quad, ns, uv);
      if (lining && !m.see && zm * zm > 0.3) {
        const back = quad.map((q, j) => [q[0] - ns[j][0] * 0.05, q[1], q[2] - ns[j][2] * 0.05]);
        pen.face(lining, back.reverse(), ns.map((v) => [-v[0], -v[1], -v[2]]).reverse());
      }
    }
  }
}

function lid(pen, pts, y, inset, mat, up = 1) {
  const ring = pts.filter((p, i) => Math.hypot(p.x - pts[(i + 1) % pts.length].x, p.z - pts[(i + 1) % pts.length].z) > 0.004).map((p) => [p.x - p.n[0] * inset, y, p.z - p.n[2] * inset]);
  pen.look(mat, ring, [0, up, 0]);
}

const arches = (axles, r, gap) => (x) => {
  const ra = r + gap;
  for (const a of axles) {
    const d = Math.abs(x - a);
    if (d < ra) return r + Math.sqrt(ra * ra - d * d);
  }
  return -9;
};

const archCuts = (axles, r, gap, lod) => {
  if (lod === 2) return [];
  const ra = r + gap, out = [];
  for (const a of axles) for (const t of lod === 0 ? [0.02, 0.4, 0.8, 1.2, Math.PI / 2] : [0.1, Math.PI / 2]) out.push(a + Math.cos(t) * ra, a - Math.cos(t) * ra);
  return out;
};

const RED = { hex: 0x9c2b27, kind: K.paint };
const BLUE = { hex: 0x274a80, kind: K.paint };
const ROOF = { hex: 0xc6c8c6, kind: K.paint };
const WELL = { hex: 0x151618, kind: K.trim };

const BUS = { len: 12, wide: 2.55, r: 0.48, axles: [3.4, -2.75], tyre: 0.3, doors: [[3.95, 5.15], [-0.65, 0.65]] };

function bus(pen, lod) {
  const { r, axles } = BUS;
  const X = 6, W = 1.265;
  const panes = [-5.55, -4.1, -2.65, -1.2, 0.2, 1.55, 2.9, 4.05, 5.45];
  const posts = (lod === 0 ? panes : [-5.55, -1.2, 2.9, 5.45]).map((x) => [x - 0.055, x + 0.055]);
  const doors = BUS.doors;
  const inDoor = (x, z) => z < -1 && doors.some(([a, b]) => x > a && x < b);
  const cuts = {
    right: [...posts.flat(), ...archCuts(axles, r, 0.09, lod), -3.9, -1.6],
    left: [...posts.flat(), ...archCuts(axles, r, 0.09, lod), ...doors.flatMap(([a, b]) => [a, a + 0.07, (a + b) / 2 - 0.035, (a + b) / 2 + 0.035, b - 0.07, b])],
  };
  if (lod === 2) {
    cuts.right = [];
    cuts.left = doors.flat();
  }
  const pts = outline(-X, X, W, 0.32, cuts, lod);
  const levels = lod === 0 ? [[0.34, 0.03], [0.56, 0], [1.08, 0], [1.24, 0], [1.34, 0], [2.42, 0], [2.5, 0], [2.78, 0.015], [2.98, 0.08], [3.09, 0.22]]
    : lod === 1 ? [[0.34, 0.02], [0.56, 0], [1.08, 0], [1.34, 0], [2.42, 0], [2.78, 0], [3.09, 0.2]]
      : [[0.34, 0], [1.08, 0], [1.34, 0], [2.42, 0], [3.09, 0.15]];
  const glass = lod === 0 ? GLASS : BLIND;
  const mat = (x, z, y0) => {
    const front = x > X - 0.32, rear = x < -X + 0.32, side = Math.abs(z) > 0.95 && !front && !rear;
    if (inDoor(x, z) && y0 < 2.4) {
      const d = doors.find(([a, b]) => x > a && x < b);
      const frame = x < d[0] + 0.07 || x > d[1] - 0.07 || Math.abs(x - (d[0] + d[1]) / 2) < 0.04;
      return lod === 2 ? BLIND : frame || y0 < 0.5 || y0 >= 2.42 ? TRIM : glass;
    }
    if (front) {
      if (y0 >= 1.08 && y0 < 2.5) return glass;
      if (y0 >= 2.5 && y0 < 2.78) return TRIM;
    }
    if (rear && y0 >= 1.34 && y0 < 2.42 && Math.abs(z) < 1.05) return BLIND;
    if (side && y0 >= 1.34 && y0 < 2.42) {
      if (lod === 2) return BLIND;
      return posts.some(([a, b]) => x > a && x < b) ? GLOSSY : glass;
    }
    if (lod === 2) return y0 < 1.08 ? RED : WHITE;
    if (y0 < 0.5) return TRIM;
    if (y0 < 1.07) return RED;
    if (y0 < 1.2) return BLUE;
    if (side && y0 >= 2.42 && y0 < 2.45) return TRIM;
    return WHITE;
  };
  const low = arches(axles, r, 0.09);
  walls(pen, pts, levels, mat, { low: lod === 2 ? () => -9 : low, lining: lod === 0 ? { hex: 0x8b8d8a, kind: K.lit } : null });
  lid(pen, pts, 3.09, 0.22, ROOF);
  if (lod < 2) lid(pen, pts, 0.34, 0.03, WELL, -1);
  // Air conditioning on the roof
  if (lod > 0) pen.box(ROOF, -3, 1.5, 3.09, 3.24, -0.85, 0.85, 'xXYzZ');
  else {
    pen.pod(ROOF, 0, [[-3.3, 3.11, 0.04, 0.7], [-2.9, 3.14, 0.09, 0.86], [0.9, 3.14, 0.09, 0.86], [1.5, 3.11, 0.04, 0.7]], 8, 0.4);
    pen.box(TRIM, -2.4, -1.2, 3.22, 3.235, -0.6, 0.6, 'Y');
    pen.box(TRIM, -0.6, 0.6, 3.22, 3.235, -0.6, 0.6, 'Y');
  }
  // Destination sign, lamps, plates and the engine flap
  const sign = { hex: 0x0d0e10, kind: K.sign };
  const board = (x, e, y0, y1, w, uv) => pen.face(sign, [[x, y0, e * w], [x, y0, -e * w], [x, y1, -e * w], [x, y1, e * w]], [e, 0, 0], [[uv, 0], [uv + 1, 0], [uv + 1, 1], [uv, 1]]);
  if (lod < 2) {
    board(X + 0.012, 1, 2.52, 2.76, 0.62, 10);
    board(-X - 0.012, -1, 2.55, 2.75, 0.3, 20);
  }
  for (const s of [-1, 1]) {
    pen.box(HEAD, X, X + 0.015, 0.74, 0.92, s * 0.62 - 0.19, s * 0.62 + 0.19, 'X');
    if (lod === 2) {
      pen.box(TAIL, -X - 0.015, -X, 0.85, 1.35, s * 0.92 - 0.09, s * 0.92 + 0.09, 'x');
      continue;
    }
    pen.box(s > 0 ? TURN_R : TURN_L, X, X + 0.02, 0.76, 0.9, s * 0.92 - 0.055, s * 0.92 + 0.055, 'X');
    pen.box(TAIL, -X - 0.015, -X, 0.85, 1.25, s * 0.92 - 0.09, s * 0.92 + 0.09, 'x');
    pen.box(s > 0 ? TURN_R : TURN_L, -X - 0.02, -X, 1.27, 1.45, s * 0.92 - 0.09, s * 0.92 + 0.09, 'x');
    pen.box(STOP, -X - 0.02, -X, 2.55, 2.65, s * 0.8 - 0.1, s * 0.8 + 0.1, 'x');
  }
  if (lod < 2) {
    plate(pen, X + 0.022, 1, 0.64, 0);
    plate(pen, -X - 0.022, -1, 0.74, 0);
    pen.box(TRIM, X, X + 0.012, 0.42, 0.56, -0.9, 0.9, 'X');
    pen.box(TRIM, -X - 0.012, -X, 0.62, 1.04, -0.75, 0.75, 'x');
    if (lod === 0) for (let y = 0.9; y < 1.04; y += 0.035) pen.box(CHROME, -X - 0.018, -X, y, y + 0.008, -0.65, 0.65, 'x');
    // Big mirrors that hang forward
    for (const s of [-1, 1]) {
      const root = [X - 0.25, 2.45, s * (W - 0.05)], end = [X + 0.22, 2.12, s * (W + 0.2)];
      pen.tube(TRIM, root, [X + 0.2, 2.5, s * (W + 0.17)], 0.025, 0.025, 5);
      pen.tube(TRIM, [X + 0.2, 2.5, s * (W + 0.17)], end, 0.025, 0.025, 5);
      pen.pod(TRIM, end[2], [[end[0] - 0.05, 1.96, 0.18, 0.08], [end[0] + 0.02, 1.96, 0.2, 0.09], [end[0] + 0.07, 1.96, 0.14, 0.06]], 8, 0.4);
    }
  }
  for (const [i, x] of axles.entries()) {
    for (const s of [-1, 1]) {
      wheel(pen, lod, x, s * (W - 0.2), r, BUS.tyre, s, i === 0, 6, 14);
      if (lod === 0) pen.box(WELL, x - r - 0.09, x + r + 0.09, 0.34, 2 * r + 0.1, s * (W - 0.42) - 0.004, s * (W - 0.42), s > 0 ? 'Z' : 'z');
    }
  }
  if (lod === 0) busInside(pen, W, X);
}

function busInside(pen, W, X) {
  const floor = 0.42, z = W - 0.06;
  // Buses are lit inside at night.
  pen.box({ hex: 0x55585c, kind: K.lit }, -X + 0.1, X - 0.1, floor - 0.02, floor, -z, z, 'Y');
  pen.box({ hex: 0xb9bab6, kind: K.lit }, -X + 0.15, X - 0.15, 2.72, 2.74, -z + 0.1, z - 0.1, 'y');
  for (const s of [-1, 1]) pen.box({ hex: 0xd9d8d0, kind: K.lamp }, -5.4, 4.8, 2.7, 2.72, s * 0.55 - 0.08, s * 0.55 + 0.08, 'y');
  const blue = { hex: 0x2f4a7a, kind: K.lit };
  const rail = { hex: 0xc9a227, kind: K.lit };
  for (let x = -5.1; x < 3; x += 0.92) {
    for (const s of [-1, 1]) {
      if (s < 0 && x > -1.3 && x < 0.9) continue;
      const high = x < -2 ? 0.28 : 0;
      pen.box(blue, x, x + 0.42, floor + high + 0.4, floor + high + 0.5, s * 0.72 - 0.44, s * 0.72 + 0.44, 'XYzZ');
      pen.box(blue, x - 0.07, x + 0.03, floor + high + 0.4, floor + high + 1.1, s * 0.72 - 0.44, s * 0.72 + 0.44, 'xXYzZ');
    }
  }
  for (const x of [-4.2, -2.3, -0.75, 0.75, 2.4, 3.85]) for (const s of [-1, 1]) pen.tube(rail, [x, floor, s * 0.3], [x, 2.72, s * 0.3], 0.018, 0.018, 4, false);
  for (const s of [-1, 1]) pen.tube(rail, [-4.6, 2.28, s * 0.35], [3.2, 2.28, s * 0.35], 0.017, 0.017, 4, false);
  // Driver's place on the right
  pen.box(TRIM, X - 0.75, X - 0.2, floor, 1.22, 0.1, z, 'xYzZ');
  seat(pen, 4.55, floor + 0.3, 1.55, 0.72, 0.5);
  const hub = [5.02, 1.45, 0.72];
  steeringWheel(pen, hub, 0.24, 1.0);
  driver(pen, 4.57, floor + 0.6, 2.0, 0.72, hub, 0.24);
  pen.box(TRIM, 4.2, 4.24, floor, 1.6, 0.15, z, 'xXY');
}

// A number plate that is flat on an end.
function plate(pen, x, e, y, z, w = 0.22, h = 0.066) {
  pen.face(PLATE, [[x, y - h, z + e * w], [x, y - h, z - e * w], [x, y + h, z - e * w], [x, y + h, z + e * w]], [e, 0, 0], [[0.001, 0], [1.001, 0], [1.001, 1], [0.001, 1]]);
}

const LORRY = { len: 7, wide: 2.2, r: 0.41, axles: [2.52, -1.75], tyre: 0.24 };
const BOX = { hex: 0xd6d5cf, kind: KIND.ribs };
const STEEL = { hex: 0x8d9296, kind: K.metal };
const CHASSIS = { hex: 0x232528, kind: K.trim };

function lorry(pen, lod) {
  const { r, axles } = LORRY;
  const x0 = 1.72, x1 = 3.5, W = 1.02;
  const cuts = [...(lod === 0 ? [2.14, 2.22, 3.02, 3.1] : [2.14, 3.1]), ...archCuts([axles[0]], r, 0.08, lod)];
  const pts = outline(x0, x1, W, 0.2, { right: lod === 2 ? [] : cuts, left: lod === 2 ? [] : cuts }, lod);
  const levels = lod === 0 ? [[0.62, 0.03], [0.74, 0], [1.02, 0], [1.5, 0], [1.6, 0], [2.24, 0.04], [2.36, 0.07], [2.46, 0.2]]
    : lod === 1 ? [[0.62, 0.02], [1.02, 0], [1.6, 0], [2.24, 0.04], [2.46, 0.2]] : [[0.62, 0], [1.6, 0], [2.24, 0], [2.46, 0.15]];
  const glass = lod === 0 ? GLASS : BLIND;
  const mat = (x, z, y0) => {
    const front = x > x1 - 0.2;
    if (front && y0 >= 1.5 && y0 < 2.24) return glass;
    if (front && y0 < 1.02 && lod < 2) return TRIM;
    if (Math.abs(z) > 0.8 && x > 2.14 && x < 3.1 && y0 >= 1.6 && y0 < 2.24) return x < 2.22 || x > 3.02 ? (lod === 2 ? BLIND : TRIM) : glass;
    if (y0 < 0.7) return TRIM;
    return PAINT;
  };
  walls(pen, pts, levels, mat, { low: lod === 2 ? () => -9 : arches([axles[0]], r, 0.08), lining: lod === 0 ? INSIDE : null });
  lid(pen, pts, 2.46, 0.2, PAINT);
  if (lod < 2) lid(pen, pts, 0.62, 0.03, WELL, -1);
  // The cargo box and its frame
  const bx0 = -3.5, bx1 = 1.58, y0 = 1.12, y1 = 3.1, w = 1.1;
  pen.box(BOX, bx0, bx1, y0, y1, -w, w, 'xXzZ');
  pen.box({ hex: 0xc9cac6, kind: K.paint }, bx0, bx1, y1 - 0.01, y1, -w, w, 'Y');
  if (lod < 2) pen.box(CHASSIS, bx0, bx1, y0, y0 + 0.01, -w, w, 'y');
  if (lod < 2) {
    for (const s of [-1, 1]) {
      for (const y of [y0 + 0.04, y1 - 0.04]) pen.box(STEEL, bx0 - 0.02, bx1 + 0.02, y - 0.055, y + 0.055, s * w - 0.018, s * w + 0.018);
      for (const x of [bx0 + 0.03, bx1 - 0.03]) pen.box(STEEL, x - 0.05, x + 0.05, y0, y1, s * w - 0.022, s * w + 0.022);
      pen.box(STEEL, bx0 - 0.015, bx0, y0, y1, s * 0.52 - 0.02, s * 0.52 + 0.02, 'xzZ');
      pen.box(STEEL, bx0 - 0.015, bx0, y1 - 0.07, y1, -w, w, 'xy');
    }
    pen.box(CHASSIS, bx0 - 0.008, bx0, y0 + 0.08, y1 - 0.08, -0.012, 0.012, 'xzZ');
    if (lod === 0) for (const z of [-0.3, 0.3]) pen.box(CHROME, bx0 - 0.04, bx0 - 0.012, 1.45, 1.52, z - 0.14, z + 0.14);
    // Rails under the box, tank, side guards, mud flaps
    for (const s of [-1, 1]) {
      pen.box(CHASSIS, bx0 + 0.15, 3.1, 0.66, 0.86, s * 0.45 - 0.05, s * 0.45 + 0.05);
      for (const y of [0.55, 0.82]) pen.box(STEEL, -0.7, 1.2, y, y + 0.07, s * 1.04 - 0.02, s * 1.04 + 0.02);
      for (const x of [-0.6, 0.3, 1.1]) pen.box(CHASSIS, x - 0.03, x + 0.03, 0.55, 1.12, s * 1.0 - 0.02, s * 1.0 + 0.02, 'xXzZ');
      pen.box(TRIM, -2.35, -2.32, 0.28, 0.95, s * 0.82 - 0.24, s * 0.82 + 0.24);
      pen.box(CHASSIS, axles[1] - 0.55, axles[1] + 0.55, 0.92, 0.96, s * 0.85 - 0.24, s * 0.85 + 0.24);
    }
    pen.tube(STEEL, [1.15, 0.64, -0.72], [0.3, 0.64, -0.72], 0.24, 0.24, 10);
    for (let z = -0.6; z < 0.7; z += 0.6) pen.box(CHASSIS, x0 - 0.1, x0, 0.9, 1.12, z - 0.04, z + 0.04);
  }
  pen.box(CHASSIS, -3.0, 1.7, 0.72, 1.12, -0.45, 0.45, 'xXzZ');
  if (lod < 2) pen.box(CHASSIS, bx0, bx0 + 0.1, 0.5, 0.68, -1.0, 1.0);
  for (const s of [-1, 1]) {
    pen.box(TAIL, bx0 - 0.015, bx0, 0.54, 0.65, s * 0.72 - 0.13, s * 0.72 + 0.13, 'x');
    pen.box(HEAD, x1, x1 + 0.015, 0.8, 0.95, s * 0.66 - 0.13, s * 0.66 + 0.13, 'X');
    if (lod === 2) continue;
    pen.box(s > 0 ? TURN_R : TURN_L, bx0 - 0.015, bx0, 0.54, 0.65, s * 0.92 - 0.06, s * 0.92 + 0.06, 'x');
    pen.box(s > 0 ? TURN_R : TURN_L, x1 - 0.01, x1 + 0.012, 0.8, 0.95, s * 0.86 - 0.055, s * 0.86 + 0.055, 'X');
  }
  if (lod < 2) {
    plate(pen, x1 + 0.03, 1, 0.72, 0);
    plate(pen, bx0 - 0.02, -1, 0.86, 0);
    pen.box(TRIM, x1, x1 + 0.014, 1.12, 1.36, -0.52, 0.52, 'X');
    if (lod === 0) for (let y = 1.16; y < 1.34; y += 0.055) pen.box(CHROME, x1, x1 + 0.02, y, y + 0.012, -0.46, 0.46, 'X');
    for (const s of [-1, 1]) {
      pen.tube(TRIM, [3.3, 1.62, s * (W - 0.02)], [3.46, 1.95, s * (W + 0.2)], 0.022, 0.022, 5);
      pen.box(TRIM, 3.42, 3.5, 1.72, 2.12, s * (W + 0.2) - 0.075, s * (W + 0.2) + 0.075);
      pen.box(CHASSIS, 2.2, 2.8, 0.5, 0.6, s * 0.99 - 0.08, s * 0.99 + 0.04);
    }
  }
  for (const s of [-1, 1]) {
    wheel(pen, lod, axles[0], s * 0.89, r, LORRY.tyre, s, true, 6);
    wheel(pen, lod, axles[1], s * 0.94, r, LORRY.tyre, s, false, 6);
    if (lod === 0) wheel(pen, 1, axles[1], s * 0.67, r, 0.22, s, false);
  }
  if (lod === 0) {
    pen.box(INSIDE, x0 + 0.1, x1 - 0.1, 1.04, 1.06, -0.94, 0.94, 'Y');
    pen.box(TRIM, x1 - 0.45, x1 - 0.06, 1.1, 1.54, -0.92, 0.92, 'xY');
    pen.box(INSIDE, x0 + 0.06, x0 + 0.08, 1.06, 2.36, -0.94, 0.94, 'X');
    for (const s of [-1, 1]) seat(pen, 2.28, 1.05, 1.6, s * 0.56, 0.48);
    const hub = [2.88, 1.6, 0.56];
    steeringWheel(pen, hub, 0.21, 0.9);
    driver(pen, 2.3, 1.34, 2.08, 0.56, hub, 0.21);
  }
}

// ---------- motorbikes ----------

// A common Malaysian underbone motorbike, the rider on it, and for delivery a box behind.
function bike(pen, lod, delivery) {
  const r = 0.29, fx = 0.66, bx = -0.6;
  const body = delivery ? { hex: 0x34373c, kind: K.paint } : PAINT;
  if (lod === 2) {
    for (const x of [fx, bx]) pen.box(TYRE, x - r * 0.9, x + r * 0.9, 0.02, r * 2, -0.04, 0.04, 'zZ');
    pen.box(body, -0.9, 0.05, 0.5, 0.8, -0.14, 0.14, 'xXYzZ');
    pen.box(body, 0.36, 0.55, 0.36, 0.98, -0.16, 0.16, 'xXYzZ');
    pen.box(HEAD, 0.55, 0.62, 0.85, 0.96, -0.06, 0.06, 'X');
    pen.box(TAIL, -0.94, -0.9, 0.72, 0.82, -0.06, 0.06, 'x');
    if (delivery) pen.box(PAINT, -1.0, -0.5, 0.86, 1.34, -0.25, 0.25, 'xXYzZ');
    return rider(pen, lod, delivery);
  }
  const n = lod === 0 ? 8 : 5;
  const tube = (mat, a, b, r0, r1 = r0, sides = n) => pen.tube(mat, a, b, r0, r1, lod === 0 ? sides : 4, lod === 0);
  // A wheel with a thin tyre
  const spoked = (x, front) => {
    pen.part(front ? PART.front : PART.rear, x, r, 0);
    const m = lod === 0 ? 18 : 9;
    const ring = (rad, z, i) => {
      const t = (i / m) * Math.PI * 2;
      return [x + Math.cos(t) * rad, r + Math.sin(t) * rad, z];
    };
    const prof = [[r - 0.075, -0.02], [r - 0.02, -0.042], [r, -0.018], [r, 0.018], [r - 0.02, 0.042], [r - 0.075, 0.02]];
    for (let i = 0; i < m; i++) {
      for (let k = 0; k < prof.length; k++) {
        const [ra, za] = prof[k], [rb, zb] = prof[(k + 1) % prof.length];
        const mid = ((i + 0.5) / m) * Math.PI * 2;
        const hint = k === 5 ? [-Math.cos(mid), -Math.sin(mid), 0] : [Math.cos(mid) * (k === 2 ? 1 : 0.3), Math.sin(mid) * (k === 2 ? 1 : 0.3), (za + zb) * 20];
        pen.look(k === 5 ? RIM : TYRE, [ring(ra, za, i), ring(ra, za, i + 1), ring(rb, zb, i + 1), ring(rb, zb, i)], hint);
      }
    }
    for (let k = 0; k < 5; k++) {
      const t = (k / 5) * Math.PI * 2;
      for (const s of [-1, 1]) {
        const q = (rad, w) => [x + Math.cos(t) * rad - Math.sin(t) * w, r + Math.sin(t) * rad + Math.cos(t) * w, s * 0.014];
        pen.look(RIM, [q(0.03, -0.018), q(r - 0.07, -0.011), q(r - 0.07, 0.011), q(0.03, 0.018)], [0, 0, s]);
      }
    }
    pen.tube(TRIM, [x, r, -0.07], [x, r, 0.07], 0.06, 0.06, 8);
    pen.part(PART.body);
  };
  spoked(fx, true);
  spoked(bx, false);

  // Everything that turns with the handlebar
  pen.part(PART.fork, 0.5, 0.75, 0);
  for (const s of [-1, 1]) tube(CHROME, [fx, r, s * 0.075], [0.47, 0.86, s * 0.075], 0.022);
  {
    // Mudguard over the front wheel
    const arc = lod === 0 ? 6 : 3;
    const guard = (i, z, rad) => {
      const t = 0.35 + (i / arc) * 1.9;
      return [fx + Math.cos(t) * rad, r + Math.sin(t) * rad, z];
    };
    for (let i = 0; i < arc; i++) {
      const t = 0.35 + ((i + 0.5) / arc) * 1.9, up = [Math.cos(t), Math.sin(t), 0];
      pen.look(body, [guard(i, -0.07, r + 0.035), guard(i + 1, -0.07, r + 0.035), guard(i + 1, 0.07, r + 0.035), guard(i, 0.07, r + 0.035)], up);
      pen.look(TRIM, [guard(i, -0.07, r + 0.03), guard(i + 1, -0.07, r + 0.03), guard(i + 1, 0.07, r + 0.03), guard(i, 0.07, r + 0.03)], [-up[0], -up[1], 0]);
    }
  }
  pen.pod(body, 0, [[0.36, 0.93, 0.06, 0.09], [0.45, 0.93, 0.095, 0.14], [0.55, 0.91, 0.085, 0.12], [0.6, 0.9, 0.05, 0.08]], lod === 0 ? 8 : 4, 0.7);
  pen.pod(HEAD, 0, [[0.598, 0.9, 0.042, 0.065], [0.622, 0.9, 0.028, 0.045]], lod === 0 ? 8 : 4, 0.8);
  tube(TRIM, [0.42, 0.98, -0.33], [0.42, 0.98, 0.33], 0.018);
  if (lod === 0) {
    for (const s of [-1, 1]) {
      tube(TRIM, [0.42, 0.98, s * 0.26], [0.42, 0.98, s * 0.37], 0.027);
      tube(CHROME, [0.43, 0.99, s * 0.24], [0.39, 1.12, s * 0.33], 0.009);
      pen.pod(TRIM, s * 0.34, [[0.37, 1.13, 0.035, 0.055], [0.395, 1.13, 0.043, 0.065], [0.42, 1.13, 0.028, 0.045]], 8, 0.8);
      pen.pod(s > 0 ? TURN_R : TURN_L, s * 0.18, [[0.47, 0.9, 0.028, 0.03], [0.54, 0.9, 0.022, 0.026]], 6, 0.8);
    }
    plate(pen, 0.665, 1, 0.74, 0, 0.085, 0.03);
    tube(TRIM, [0.55, 0.75, 0], [0.66, 0.74, 0], 0.01);
  }
  pen.part(PART.body);

  // Leg shield, frame, engine, body panels, seat
  const shield = [[0.5, 0.86, 0.13], [0.43, 0.68, 0.2], [0.34, 0.47, 0.19], [0.27, 0.36, 0.12]];
  for (let i = 1; i < shield.length; i++) {
    const [ax, ay, aw] = shield[i - 1], [cx, cy, cw] = shield[i];
    for (const e of [1, -1]) {
      const d = e > 0 ? 0 : -0.035;
      pen.look(e > 0 ? body : TRIM, [[ax + d - 0.04, ay, -aw], [ax + d, ay, 0], [cx + d, cy, 0], [cx + d - 0.04, cy, -cw]], [e, 0.3 * e, 0]);
      pen.look(e > 0 ? body : TRIM, [[ax + d, ay, 0], [ax + d - 0.04, ay, aw], [cx + d - 0.04, cy, cw], [cx + d, cy, 0]], [e, 0.3 * e, 0]);
    }
  }
  tube(TRIM, [0.46, 0.8, 0], [0.12, 0.4, 0], 0.045);
  tube(TRIM, [0.12, 0.4, 0], [-0.3, 0.55, 0], 0.045);
  pen.box(CHASSIS, -0.14, 0.2, 0.23, 0.43, -0.11, 0.11);
  tube(STEEL, [0.14, 0.37, 0], [0.34, 0.33, 0], 0.075);
  pen.pod(body, 0, [[-0.92, 0.77, 0.028, 0.035], [-0.72, 0.72, 0.07, 0.11], [-0.45, 0.66, 0.13, 0.15], [-0.12, 0.62, 0.14, 0.15], [0.06, 0.6, 0.085, 0.09]], lod === 0 ? 10 : lod === 1 ? 6 : 4, 0.7);
  pen.pod(TRIM, 0, [[-0.7, 0.8, 0.025, 0.07], [-0.42, 0.79, 0.04, 0.12], [-0.1, 0.76, 0.04, 0.12], [0.06, 0.74, 0.022, 0.06]], lod === 0 ? 10 : 4, 0.75);
  pen.box(TAIL, -0.95, -0.91, 0.74, 0.81, -0.06, 0.06, 'xyYzZ');
  {
    for (const s of [-1, 1]) {
      tube(CHASSIS, [bx, r, s * 0.085], [-0.08, 0.38, s * 0.085], 0.028);
      tube(STEEL, [bx + 0.02, r + 0.04, s * 0.11], [-0.48, 0.66, s * 0.12], 0.022);
      pen.box(s > 0 ? TURN_R : TURN_L, -0.91, -0.86, 0.66, 0.71, s * 0.11 - 0.025, s * 0.11 + 0.025);
    }
    pen.pod(body, 0, [[-0.93, 0.6, 0.015, 0.06], [-0.78, 0.63, 0.012, 0.085]], 6, 0.6);
    plate(pen, -0.945, -1, 0.56, 0, 0.09, 0.055);
    tube(STEEL, [0.1, 0.27, 0.13], [-0.3, 0.27, 0.16], 0.026);
    tube(CHASSIS, [-0.3, 0.27, 0.16], [-0.82, 0.36, 0.17], 0.045, 0.055);
    for (const s of [-1, 1]) tube(TRIM, [0.16, 0.3, s * 0.1], [0.18, 0.29, s * 0.25], 0.018);
    if (lod === 0) {
      tube(CHROME, [-0.6, 0.79, -0.13], [-0.88, 0.81, -0.1], 0.013);
      tube(CHROME, [-0.6, 0.79, 0.13], [-0.88, 0.81, 0.1], 0.013);
      tube(CHROME, [-0.88, 0.81, -0.1], [-0.88, 0.81, 0.1], 0.013);
    }
  }
  if (delivery) carrier(pen, lod);
  rider(pen, lod, delivery);
}

// The insulated box of a delivery rider, in the colour of the company.
function carrier(pen, lod) {
  const x0 = -1.0, x1 = -0.5, y0 = 0.86, y1 = 1.34, w = 0.25;
  const ring = (y, k) => [[x0 + k, y, -w + k], [x1 - k, y, -w + k], [x1 - k, y, w - k], [x0 + k, y, w - k]];
  pen.skin(PAINT, [ring(y0, 0.02), ring(y0 + 0.03, 0), ring(y1 - 0.03, 0), ring(y1, 0.025)], { caps: true });
  const grey = { hex: 0xb8bcbc, kind: K.metal };
  pen.box(grey, x0 - 0.006, x1 + 0.006, y0 + 0.1, y0 + 0.14, -w - 0.006, w + 0.006, 'xXzZ');
  pen.box(TRIM, x0 - 0.008, x1 + 0.008, y1 - 0.12, y1 - 0.105, -w - 0.008, w + 0.008, 'xXzZ');
  pen.box(CHASSIS, -0.92, -0.55, y0 - 0.07, y0, -0.12, 0.12);
}

function rider(pen, lod, delivery) {
  pen.part(PART.driver);
  const jacket = delivery ? PAINT : SHIRT;
  if (lod === 2) {
    pen.box(jacket, -0.26, 0.04, 0.86, 1.36, -0.19, 0.19, 'xXYzZ');
    pen.box(HELMET, -0.08, 0.18, 1.36, 1.63, -0.13, 0.13, 'xXYzZ');
    pen.box(PANTS, -0.2, 0.3, 0.45, 0.86, -0.19, 0.19, 'xXzZ');
    pen.part(PART.body);
    return;
  }
  const near = lod === 0, n = near ? 8 : 5;
  trunk(pen, jacket, 0, [[-0.22, 0.83, 0.12, 0.15], [-0.17, 1.02, 0.11, 0.15], [-0.1, 1.22, 0.125, 0.2], [-0.06, 1.34, 0.085, 0.14]], n);
  const tube = (mat, a, b, r0, r1) => pen.tube(mat, a, b, r0, r1, near ? 6 : 4, false);
  tube(SKIN, [-0.05, 1.33, 0], [-0.02, 1.42, 0], 0.055, 0.052);
  ball(pen, HELMET, 0.015, 1.5, 0, 0.14, 0.14, 0.128, near ? 12 : 6, near ? 7 : 3);
  if (near) {
    // Visor over the face
    for (let i = -3; i < 3; i++) {
      const p = (k, y, rad) => [0.015 + Math.cos(k * 0.36) * rad, y, Math.sin(k * 0.36) * rad * 0.93];
      const low = (k) => 1.442 + Math.abs(k) * 0.006;
      pen.look(VISOR, [p(i, low(i), 0.144), p(i + 1, low(i + 1), 0.144), p(i + 1, 1.508, 0.15), p(i, 1.508, 0.15)], [1, 0, 0]);
      pen.look(VISOR, [p(i, 1.508, 0.15), p(i + 1, 1.508, 0.15), p(i + 1, 1.556, 0.136), p(i, 1.556, 0.136)], [1, 0.3, 0]);
    }
    ball(pen, SKIN, 0.075, 1.43, 0, 0.05, 0.035, 0.055, 6, 3);
  }
  for (const s of [-1, 1]) {
    const shoulder = [-0.09, 1.25, s * 0.19], elbow = [0.13, 1.08, s * 0.29], hand = [0.41, 0.99, s * 0.29];
    tube(jacket, shoulder, elbow, 0.062, 0.046);
    tube(jacket, elbow, hand, 0.045, 0.032);
    const hip = [-0.18, 0.86, s * 0.095], knee = [0.19, 0.76, s * 0.17], foot = [0.19, 0.37, s * 0.2];
    tube(PANTS, hip, knee, 0.085, 0.062);
    tube(PANTS, knee, foot, 0.06, 0.045);
    if (near) {
      ball(pen, SKIN, hand[0] + 0.015, hand[1], hand[2], 0.04, 0.032, 0.04, 6, 3);
      ball(pen, PANTS, knee[0], knee[1], knee[2], 0.064, 0.064, 0.064, 6, 3);
      ball(pen, jacket, elbow[0], elbow[1], elbow[2], 0.047, 0.047, 0.047, 6, 3);
    }
    pen.pod(CHASSIS, s * 0.2, [[0.12, 0.335, 0.035, 0.05], [0.27, 0.32, 0.03, 0.05]], near ? 6 : 4, 0.7);
  }
  pen.part(PART.body);
}

// ---------- the list ----------

const SILVER = 0xaab0b3, WHITE_CAR = 0xe4e2dc, GREY = 0x62676c, BLACK = 0x17191c, DARK_RED = 0x6e1d22, DEEP_BLUE = 0x1f3a63;
// How common the colours are, out of a hundred.
const COMMON_COLORS = [[WHITE_CAR, 31], [SILVER, 20], [GREY, 16], [BLACK, 14], [DARK_RED, 7], [DEEP_BLUE, 6], [0x9b2a22, 3], [0xc4b59a, 1], [0x3d5a4a, 1], [0x6d8fb0, 1]];
// White, silver, red, three blues and violet were colours of the real Kancil. The numbers and how common they are: estimates.
const KANCIL_COLORS = [[WHITE_CAR, 25], [SILVER, 20], [0xa3201f, 20], [0x1d4f8c, 12], [0x2b3f73, 10], [0x5f9fa8, 8], [0x4a3a63, 5]];
const list = (...colors) => colors.map((c) => [c, 1]);

const model = (id, spec, height, more) => ({
  id,
  length: spec.len,
  width: spec.wide ?? Math.round(Math.max(...spec.width.map((k) => k[1])) * 200) / 100,
  height,
  radius: spec.r,
  front: spec.axles[0],
  rear: spec.axles[1],
  wheelbase: Math.round((spec.axles[0] - spec.axles[1]) * 100) / 100,
  colors: COMMON_COLORS,
  leans: false,
  ...more,
});

const sitting = (spec, y) => ({ eye: { x: spec.seat + 0.04, y, z: spec.seatZ }, make: (pen, lod) => car(pen, spec, lod) });
const BIKE = { len: 1.95, r: 0.29, wide: 0.7, axles: [0.66, -0.6] };

export const MODELS = {
  hatch: model('hatch', HATCH, 1.52, sitting(HATCH, 1.26)),
  sedan: model('sedan', SEDAN, 1.49, sitting(SEDAN, 1.23)),
  suv: model('suv', SUV, 1.67, sitting(SUV, 1.42)),
  mpv: model('mpv', MPV, 1.71, sitting(MPV, 1.36)),
  pickup: model('pickup', PICKUP, 1.8, sitting(PICKUP, 1.52)),
  taxi: model('taxi', SEDAN, 1.65, { ...sitting(SEDAN, 1.23), make: (pen, lod) => car(pen, TAXI, lod), colors: list(0x9e2a27, 0x2a5796) }),
  bus: model('bus', BUS, 3.24, { eye: { x: 4.6, y: 2.02, z: 0.72 }, make: bus, colors: list(WHITE_CAR) }),
  lorry: model('lorry', LORRY, 3.1, { eye: { x: 2.34, y: 2.1, z: 0.56 }, make: lorry, colors: [[WHITE_CAR, 6], [0x2b4f86, 2], [0x9b2a22, 1], [0xc9a227, 1]] }),
  bike: model('bike', BIKE, 1.65, { eye: { x: 0.08, y: 1.52, z: 0 }, make: (pen, lod) => bike(pen, lod, false), leans: true, colors: [[0x8e2320, 3], [0x1d3f7a, 3], [BLACK, 4], [SILVER, 2], [WHITE_CAR, 1]] }),
  delivery: model('delivery', BIKE, 1.65, { eye: { x: 0.08, y: 1.52, z: 0 }, make: (pen, lod) => bike(pen, lod, true), leans: true, colors: list(0x2f8f52, 0xc9406f) }),
  kancil: model('kancil', KANCIL, 1.42, { ...sitting(KANCIL, 1.17), make: kancil, colors: KANCIL_COLORS }),
};

export const MODEL_IDS = Object.keys(MODELS);

// A colour for a car of this model, r from 0 to 1.
export function colorFor(id, r) {
  const colors = MODELS[id].colors;
  let left = r * colors.reduce((s, c) => s + c[1], 0);
  for (const [color, n] of colors) if ((left -= n) <= 0) return color;
  return colors[0][0];
}

// The shape of one model, as plain lists. lod: 0 near, 1 middle, 2 far.
export function carShape({ id, lod }) {
  const pen = new Pen();
  MODELS[id].make(pen, lod);
  return { solid: pen.b.data(), glass: pen.g.idx.length ? pen.g.data() : null };
}

// ---------- how the surfaces look ----------

const LETTERS = '0123456789ABCDEFHIJKLMNPQRSTUVWXYas';
// Five by five dots for each letter.
const DOTS = [
  '.###.#..##.#.#.##..#.###.', '..#...##....#....#...###.', '####.....#.###.#....#####', '####.....#.###.....#####.', '#..#.#..#.#####...#....#.',
  '######....####.....#####.', '.###.#....####.#...#.###.', '#####....#...#...#....#..', '.###.#...#.###.#...#.###.', '.###.#...#.####....#.###.',
  '.###.#...#######...##...#', '####.#...#####.#...#####.', '.#####....#....#.....####', '####.#...##...##...#####.', '######....####.#....#####',
  '######....####.#....#....', '#...##...#######...##...#', '.###...#....#....#...###.', '..###...#....#.#..#..##..', '#..#.#.#..##...#.#..#..#.',
  '#....#....#....#....#####', '#...###.###.#.##...##...#', '#...###..##.#.##..###...#', '####.#...#####.#....#....', '.###.#...##.#.##..#..##.#',
  '####.#...#####.#..#.#...#', '.#####.....###.....#####.', '#####..#....#....#....#..', '#...##...##...##...#.###.', '#...##...##...#.#.#...#..',
  '#...##...##.#.###.###...#', '#...#.#.#...#...#.#.#...#', '#...#.#.#...#....#....#..',
  '......###....#.####.#.##.', '......####.##....##.####.',
];
const bits = DOTS.map((d) => [...d].reduce((v, ch, i) => (ch === '#' ? v | (1 << i) : v), 0));
const G = (ch) => LETTERS.indexOf(ch);

// Functions the paint needs; goes above the main part of the shader.
export const CAR_GLSL = /* glsl */ `
const int FONT[${bits.length}] = int[${bits.length}](${bits.join(', ')});
// 1 where the letter has a dot. q: place in the letter, 0 to 1 from the bottom left.
float letter(int c, vec2 q) {
  if (c < 0 || q.x < 0.0 || q.x >= 1.0 || q.y < 0.0 || q.y >= 1.0) return 0.0;
  ivec2 i = ivec2(int(q.x * 5.0), 4 - int(q.y * 5.0));
  return float((FONT[c] >> (i.y * 5 + i.x)) & 1);
}
float pick(float seed, float k, float n) { return floor(hash(vec3(seed, k, 4.7)) * n * 0.999); }
// A Malaysian number plate: two or three letters and four numbers.
float plateText(vec2 uv, float seed) {
  float x = (uv.x - 0.04) / 0.92 * 8.0;
  int k = int(floor(x));
  if (k < 0 || k > 7 || k == 3) return 0.0;
  int c;
  if (k == 0) c = pick(seed, 0.0, 3.0) > 0.5 ? ${G('W')} : ${G('V')};
  else if (k < 3) c = ${G('A')} + int(pick(seed, float(k), ${G('Y') - G('A') + 1}.0));
  else c = int(pick(seed, float(k), 10.0));
  return letter(c, vec2((fract(x) - 0.08) / 0.84, (uv.y - 0.17) / 0.66));
}
// The signs: 0 taxi, 1 bus with its route, 2 the route alone.
float signText(vec2 uv, int what, float seed) {
  int n = what == 0 ? 5 : what == 1 ? 7 : 3;
  float x = (uv.x - 0.05) / 0.9 * float(n);
  int k = int(floor(x));
  if (k < 0 || k >= n) return 0.0;
  int route[3] = int[3](int(1.0 + pick(seed, 1.0, 8.0)), int(pick(seed, 2.0, 10.0)), int(pick(seed, 3.0, 10.0)));
  int c = -1;
  if (what == 0) { int word[5] = int[5](${[...'TEKSI'].map(G).join(', ')}); c = word[k]; }
  else if (what == 1) { if (k < 3) { int word[3] = int[3](${[...'Bas'].map(G).join(', ')}); c = word[k]; } else if (k > 3) c = route[k - 4]; }
  else c = route[k];
  return letter(c, vec2((fract(x) - 0.08) / 0.84, (uv.y - 0.2) / 0.6));
}
`;

// state: GLSL for (brake 0..1, indicator -1 0 1, lamps 0..1, number of the car).
export const carPaint = (state) => `
{
  int k = int(vInfo.x + 0.5);
  if (k >= ${K.paint}) {
    vec4 car = ${state};
    car.w = floor(car.w + 0.5); // whole again: tiny errors on the way here would give every dot another letter or another shirt
    vec3 base = lin(vPaint.rgb);
    diffuseColor.rgb = base;
    float dark = max(uNight, 0.0);
    if (k == ${K.paint}) {
      // Clear coat, the gaps of doors and bonnet, road dust low down.
      float fw = fwidth(vM.x) + 1e-4;
      float gap = (1.0 - smoothstep(0.0035, 0.0035 + fw, abs(vM.x))) * clamp(0.012 / fw, 0.0, 1.0);
      float dust = 1.0 - smoothstep(0.2, 0.66, vM.y);
      diffuseColor.rgb = mix(base, vec3(0.13, 0.105, 0.08), dust * 0.32) * (1.0 - gap * 0.82);
      gloss = 0.36 * (1.0 - dust * 0.6) * (1.0 - gap);
    } else if (k == ${K.head}) {
      // A dark lens with a bright reflector and a round lamp in it.
      vec2 q = fract(vM);
      float eye = 1.0 - smoothstep(0.7, 1.0, length((q - vec2(0.34, 0.5)) * vec2(5.0, 2.4)));
      diffuseColor.rgb = base * mix(0.34 + 0.6 * smoothstep(0.1, 0.55, q.y) * (1.0 - smoothstep(0.75, 1.0, q.y)), 0.95, eye);
      gloss = 0.8;
      glow += vec3(1.0, 0.94, 0.82) * car.z * (0.12 + 1.6 * dark + eye * 2.0 * dark);
    } else if (k == ${K.tail} || k == ${K.stop}) {
      gloss = 0.55;
      float run = k == ${K.tail} ? car.z * (0.06 + 0.55 * dark) : 0.0;
      glow += vec3(1.0, 0.045, 0.02) * (run + car.x * 1.9);
    } else if (k == ${K.left} || k == ${K.right}) {
      gloss = 0.5;
      float on = step(0.5, car.y * (k == ${K.left} ? -1.0 : 1.0)) * step(fract(uTime * 1.5), 0.5);
      glow += vec3(1.0, 0.46, 0.02) * on * 2.4;
    } else if (k == ${K.plate}) {
      float seed = car.w + floor(vM.x / 10.0);
      vec2 uv = vec2(mod(vM.x, 10.0), vM.y);
      float far = smoothstep(0.5, 1.4, fwidth(uv.x) * 48.0);
      float ink = mix(plateText(uv, seed), 0.11, far);
      diffuseColor.rgb = mix(base, vec3(0.62), ink);
      glow += diffuseColor.rgb * car.z * dark * 0.25;
      gloss = 0.12;
    } else if (k == ${K.dark}) {
      diffuseColor.rgb = base * 0.6;
      gloss = vPaint.r < 0.1 ? 0.2 : 0.62;
    } else if (k == ${K.tyre}) {
      gloss = 0.015;
    } else if (k == ${K.metal}) {
      gloss = 0.5;
    } else if (k == ${K.trim}) {
      gloss = 0.07;
    } else if (k == ${K.inside}) {
      diffuseColor.rgb = base * 0.85;
      gloss = 0.0;
    } else if (k == ${K.cloth} || k == ${K.helmet}) {
      // Shirts and helmets differ from car to car.
      vec3 tone[6] = vec3[6](vec3(1.0), vec3(1.5, 1.45, 1.35), vec3(0.45, 0.55, 0.9), vec3(1.2, 0.45, 0.4), vec3(0.3, 0.3, 0.32), vec3(0.65, 0.95, 0.7));
      // Helmet colours are never near a skin colour, or the rider looks bare headed.
      vec3 lid[6] = vec3[6](vec3(0.78, 0.79, 0.77), vec3(0.015, 0.017, 0.022), vec3(0.42, 0.015, 0.012),
        vec3(0.02, 0.07, 0.32), vec3(0.75, 0.48, 0.01), vec3(0.16, 0.19, 0.22));
      diffuseColor.rgb = k == ${K.helmet} ? lid[int(mod(floor(car.w / 6.0) + car.w, 6.0))] : base * tone[int(mod(car.w, 6.0))];
      gloss = k == ${K.helmet} ? 0.45 : 0.0;
    } else if (k == ${K.sign}) {
      int what = int(vM.x / 10.0 + 0.001);
      float ink = signText(vec2(vM.x - float(what) * 10.0, vM.y), what, car.w);
      vec3 led = what == 0 ? vec3(0.9, 0.78, 0.25) : vec3(1.0, 0.55, 0.08);
      diffuseColor.rgb = mix(base, led * 0.4, ink);
      glow += led * ink * (0.35 + 0.8 * dark) + (what == 0 ? vec3(0.1, 0.08, 0.02) * car.z * dark : vec3(0.0));
      gloss = 0.3 * (1.0 - ink);
    } else if (k == ${K.lit}) {
      glow += base * car.z * dark * 0.55;
      gloss = 0.0;
    } else if (k == ${K.lamp}) {
      glow += vec3(0.95, 0.97, 1.0) * car.z * dark * 0.9;
      gloss = 0.0;
    }
  }
}
`;
