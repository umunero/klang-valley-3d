// The shapes of the road vehicles. Forward is +x, the right side is +z, the wheels stand on y = 0 and
// the origin is in the middle. Every vehicle comes in three versions: 0 near (see-through windows and
// an inside), 1 middle and 2 far (windows only painted).

import { Build, KIND, triangles } from '../world/build.js';

// Surfaces of our own, painted by carPaint() below.
const K = { paint: 20, head: 21, tail: 22, stop: 23, left: 24, right: 25, plate: 26, dark: 27, tyre: 28, metal: 29, trim: 30, inside: 31, cloth: 32, sign: 33, lamp: 34, helmet: 35, lit: 36, clear: 37, fins: 38, deep: 39, steel: 40, cast: 41, vinyl: 42, weave: 43 };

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
const PRESSED = { hex: 0xb7bbbe, kind: K.steel }; // the rim of a wheel: pressed steel under silver paint
const CHROME = { hex: 0xb9bec2, kind: K.metal };
const HEAD = { hex: 0xc3cbd0, kind: K.head };
const TAIL = { hex: 0x8c201c, kind: K.tail };
const STOP = { hex: 0x74201c, kind: K.stop };
const TURN_L = { hex: 0xb8741f, kind: K.left };
const TURN_R = { hex: 0xb8741f, kind: K.right };
const PLATE = { hex: 0x121315, kind: K.plate };
const MATT = { hex: 0x0c0d0e, kind: K.trim }; // the edges of a plate
const REVERSE = { hex: 0xc9ccca, kind: K.metal };
const CLEAR = { hex: 0xc3cbd0, kind: K.clear }; // the cover of a lamp that is never on
// What lies in an opening carries its own shade, because the soft shade in corners is not there on every device: the first number of uv, 0 in the light to 1 where none gets in.
const DEEP = { hex: 0x1d1f22, kind: K.deep };
const SHADED = { hex: 0xffffff, kind: K.deep, tint: 1 }; // paint there. It has the metal of the paint around it, but no shine: on a strip of 4 mm the sun would be a row of white dots
const ROLL = [0, 0.8]; // the shade on paint that turns into an opening, from its outer to its inner side: further in the car itself hides the sky. Silver paint would have a bright blue line there
const BAR = { hex: 0x414448, kind: K.deep }; // black plastic that the sun has bleached a little
const FINS = { hex: 0x3c3f42, kind: K.fins }; // the radiator behind the openings in front
const SHADY = new Set([K.deep, K.cast, K.vinyl, K.weave]); // these surfaces carry their shade themselves, see Pen.shaded()
export const carriesShade = (mat) => mat.shady || SHADY.has(mat.kind);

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
    this.bowls = []; // the reflectors of the head lamps: x, y, z, half the width, half the height, how far their cover reaches as a share of that, and whether it is clear (2 and more: see sagalamps.js)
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

  // What the next pieces are. Only carparts.js listens, to know what moves on its own.
  name() {
    return this;
  }

  spin(v) {
    return [v[0] * this.c - v[2] * this.s, v[1], v[0] * this.s + v[2] * this.c];
  }

  // The uv of a surface that carries its own shade (one of SHADY, or it says so itself), if nobody gave it one. open: it always lies in the light. this.dim: how little light gets to a place that looks in a direction, 0 in the light to 1 where there is none.
  shaded(mat, pts, n, uv) {
    if (uv || !carriesShade(mat) || !(this.dim || mat.open)) return uv;
    if (!this.dim) return pts.map((p) => [0, p[1]]);
    const way = n ?? normalOf(pts), own = Array.isArray(way[0]);
    return pts.map((p, i) => [this.dim(p, own ? way[i] : way), p[1]]);
  }

  move(p) {
    const q = this.spin(p);
    return [q[0] + this.o[0], q[1] + this.o[1], q[2] + this.o[2]];
  }

  // A flat piece. n: one direction or one per corner. uv: one pair per corner, else metres. For paint the second one is the height: dust lies low down.
  face(mat, pts, n = null, uv = null) {
    const b = mat.see ? this.g : this.b;
    uv = this.shaded(mat, pts, n, uv);
    b.use(mat.hex, mat.kind, mat);
    const a = this.now;
    if (a[3]) {
      const q = this.move([a[0], a[1], a[2]]);
      b.more = [q[0], q[1], q[2], a[3]];
    } else b.more = [0, 0, 0, 0];
    if (mat.kind === K.head || mat.kind === K.clear) {
      // The middle of the reflector that belongs to this part of the cover, and its size instead of uv, see lampInside(). A round lens that lies on the cover
      // comes with a uv of its own. It may be cut at a fold of the nose, and all its parts belong to the reflector.
      const mid = pts.reduce((s, p) => add(s, p, 1 / pts.length), [0, 0, 0]), side = Math.sign(mid[2]) || 1, least = uv ? 1 : 0;
      const bowl = this.bowls.find(([x, y, z, w, h, reach = 1.1]) => Math.abs(mid[0] - x) < 0.35 && Math.abs(mid[1] - y) < h * Math.max(reach, least) && Math.abs(Math.abs(mid[2]) - z) < w * Math.max(reach, least));
      if (bowl) {
        const [x, y, z, w, h, , clear] = bowl;
        b.more = [...this.move([x, y, z * side]), this.keeps ? a[3] : 0]; // keeps: the parts of carparts.js, where a lamp can be taken out
        uv = pts.map(() => [w + Number(clear ?? 0), h]);
      }
    }
    let normal = n;
    if (!normal) normal = normalOf(pts);
    normal = Array.isArray(normal[0]) ? normal.map((v) => this.spin(v)) : this.spin(normal);
    const coords = uv ?? pts.map((p) => {
      const f = Array.isArray(n?.[0]) ? n[0] : n ?? normalOf(pts);
      const ax = Math.abs(f[0]), ay = Math.abs(f[1]), az = Math.abs(f[2]);
      return ay >= ax && ay >= az ? [p[0], mat.kind === K.paint ? p[1] : p[2]] : ax >= az ? [p[2], p[1]] : [p[0], p[1]];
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

  // Joins rings of points (all as long) into a smooth closed skin, lids on both ends. caps: false without lids, -1 only at the first ring, 1 only at the last one.
  // of(ring, point): a surface of its own for each piece, told by where it begins. hollow: the rings have hollows, so not every place looks away from their middle.
  skin(mat, rings, { caps = true, closed = true, of = null, hollow = false } = {}) {
    const n = rings[0].length, m = closed ? n : n - 1;
    const centres = rings.map((r) => r.reduce((s, p) => add(s, p, 1 / n), [0, 0, 0]));
    const axis = sub(centres[centres.length - 1], centres[0]);
    const square = (r, i) => {
      const du = sub(rings[r][closed ? (i + 1) % n : Math.min(n - 1, i + 1)], rings[r][closed ? (i + n - 1) % n : Math.max(0, i - 1)]);
      const dv = sub(rings[Math.min(rings.length - 1, r + 1)][i], rings[Math.max(0, r - 1)][i]);
      return unit(cross(du, dv));
    };
    const sense = hollow && rings.map((ring, r) => ring.reduce((s, p, i) => s + dot(square(r, i), sub(p, centres[r])), 0));
    const normal = (r, i) => {
      const v = square(r, i);
      return (sense ? sense[r] : dot(v, sub(rings[r][i], centres[r]))) < 0 ? [-v[0], -v[1], -v[2]] : v;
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
        this.face(of ? of(r - 1, i) : mat, pts, ns);
      }
    }
    if (caps && caps !== 1) this.look(mat, rings[0], [-axis[0], -axis[1], -axis[2]]);
    if (caps && caps !== -1) this.look(mat, rings[rings.length - 1], axis);
    return this;
  }

  // A round bar between two points. caps: see skin().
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

  // A rounded lump along x: rings [x, y, half height, half width], squarer the lower round is. sweep: how much further back it is, on one metre of z.
  pod(mat, z, rings, sides = 8, round = 0.6, sweep = 0) {
    const sq = (v) => Math.sign(v) * Math.abs(v) ** round;
    return this.skin(mat, rings.map(([x, y, h, w]) => Array.from({ length: sides }, (_, i) => {
      const t = ((i + 0.5) / sides) * Math.PI * 2;
      return [x - sweep * sq(Math.cos(t)) * w, y + sq(Math.sin(t)) * h, z + sq(Math.cos(t)) * w];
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

// side: +1 right, -1 left. The wheel stands on the ground with its middle at (x, r, z). spokes: how many, or a function that draws a steel wheel and its cap.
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
  // A turned piece from its outer edge inwards: places (distance from the middle, how far out). The light runs smoothly over its bends.
  const lathe = (mat, line) => {
    const flat = line.slice(1).map(([rad, off], k) => unit([off - line[k][1], line[k][0] - rad, 0])), bent = line.map((_, k) => unit(add(flat[Math.max(0, k - 1)], flat[Math.min(flat.length - 1, k)])));
    for (let k = 1; k < line.length; k++) for (let i = 0; i < n; i++) {
      const at = [[k - 1, i], [k - 1, i + 1], [k, i + 1], [k, i]], pts = at.map(([j, e]) => p(...line[j], e)), nrm = at.map(([j, e]) => { const t = ((e + 0.5) / n) * Math.PI * 2; return [Math.cos(t) * bent[j][0], Math.sin(t) * bent[j][0], side * bent[j][1]]; });
      const flip = dot(normalOf(pts), add(nrm[0], nrm[2])) < 0;
      pen.face(mat, flip ? pts.reverse() : pts, flip ? nrm.reverse() : nrm);
    }
  };
  const disc = (mat, rad, off, out) => pen.look(mat, Array.from({ length: n }, (_, i) => p(rad, off, i)), [0, 0, side * out]);
  if (lod === 2) {
    disc(TYRE, r * 1.04, half * 0.9, 1);
  } else if (lod === 1) {
    disc(TYRE, r, -half, -1);
    band(TYRE, r, -half, r, half * 0.75);
    band(TYRE, r, half * 0.75, r * 0.63, half);
    disc(RIM, r * 0.63, half * 0.96, 1);
  } else {
    // The tyre: inner wall, shoulder, tread, shoulder, outer wall
    band(TYRE, r * 0.62, -half, r * 0.93, -half);
    band(TYRE, r * 0.93, -half, r, -half * 0.7);
    band(TYRE, r, -half * 0.7, r, half * 0.7);
    band(TYRE, r, half * 0.7, r * 0.93, half);
    band(TYRE, r * 0.93, half, r * 0.65, half * 0.91);
    if (spokes instanceof Function) {
      // All sizes are shares of the radius and of half the width. A slot is a sixteenth of the round, lean: so many sixteenths does it lean.
      spokes({
        side,
        band: (mat, r0, o0, r1, o1) => band(mat, r * r0, half * o0, r * r1, half * o1),
        disc: (mat, rad, off) => disc(mat, r * rad, half * off, 1),
        // A flat piece: every corner with its distance from the middle, its place on the round, and how far out it lies.
        piece: (mat, ring) => pen.look(mat, ring.map(([rad, t, off]) => [x + Math.cos(t) * rad * r, r + Math.sin(t) * rad * r, z + side * half * off]), [0, 0, side]),
        slots: (r0, o0, r1, o1, lean = 0) => {
          const one = n / 16;
          for (let i = 0; i < n; i++) pen.look(Math.floor(i / one) % 2 ? RIM : TRIM, [p(r * r0, half * o0, i), p(r * r0, half * o0, i + 1), p(r * r1, half * o1, i + 1 + side * lean * one), p(r * r1, half * o1, i + side * lean * one)], [0, 0, side]);
        },
        lathe: (mat, line) => lathe(mat, line.map(([rad, off]) => [r * rad, half * off])),
        // Slots that go through the metal: each is so many of the n pieces long, with an edge that turns inwards all around. deep: how far in the dark behind it lies.
        holes: (mat, r0, o0, r1, o1, deep) => {
          const place = (e, i, d = 0) => p(r * [r0, r1][e], half * ([o0, o1][e] - d), i), long = n / 16;
          for (let i = 0; i < n; i++) {
            const open = Math.floor(i / long) % 2 === 0;
            pen.look(open ? TRIM : mat, [place(0, i, open ? deep : 0), place(0, i + 1, open ? deep : 0), place(1, i + 1, open ? deep : 0), place(1, i, open ? deep : 0)], [0, 0, side]);
            if (!open) continue;
            for (const e of [0, 1]) pen.look(mat, [place(e, i), place(e, i + 1), place(e, i + 1, deep), place(e, i, deep)], sub([x, r, z], p(r, 0, i + 0.5)).map((v, k) => (k === 2 ? 0 : v * (e ? -1 : 1))));
            for (const [edge, way] of [[i, 1], [i + 1, -1]]) if ((edge / long) % 1 === 0) pen.look(mat, [place(0, edge), place(1, edge), place(1, edge, deep), place(0, edge, deep)], sub(p(r, 0, edge + way), p(r, 0, edge)));
          }
        },
      });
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

const limb = (pen, mat, a, b, r0, r1, caps = true) => pen.tube(mat, a, b, r0, r1, 6, caps);

// Someone sitting behind a steering wheel: hips at (x, y), head at headY. What ends inside the body has no lid there.
function driver(pen, x, y, headY, z, hand, wheelR = 0.18) {
  pen.part(PART.driver);
  const sh = headY - 0.2;
  trunk(pen, SHIRT, z, [[x + 0.04, y, 0.13, 0.17], [x - 0.02, y + (sh - y) * 0.5, 0.11, 0.16], [x - 0.06, sh - 0.03, 0.12, 0.21], [x - 0.05, sh + 0.05, 0.07, 0.12]]);
  limb(pen, SKIN, [x - 0.04, sh + 0.02, z], [x - 0.02, headY - 0.05, z], 0.05, 0.048, false);
  ball(pen, SKIN, x - 0.005, headY, z, 0.095, 0.115, 0.082, 8, 5);
  ball(pen, HAIR, x - 0.03, headY + 0.03, z, 0.102, 0.105, 0.092, 8, 4);
  for (const s of [-1, 1]) {
    const shoulder = [x - 0.05, sh - 0.05, z + s * 0.2], grip = [hand[0], hand[1] + 0.04, z + s * wheelR * 0.9];
    const elbow = add(mix3(shoulder, grip, 0.45), [0, -0.12, s * 0.05]);
    limb(pen, SHIRT, shoulder, elbow, 0.055, 0.042);
    limb(pen, SKIN, elbow, grip, 0.038, 0.026);
    limb(pen, PANTS, [x + 0.03, y + 0.02, z + s * 0.1], [x + 0.42, y + 0.08, z + s * 0.12], 0.085, 0.062, 1);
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
  pen.bowls = [[spec.len / 2 - 0.1, (f.lamp[0] + f.lamp[1]) / 2, w * (f.lampIn + 0.915) / 2, w * (0.915 - f.lampIn) / 2, (f.lamp[1] - f.lamp[0]) / 2]];
  for (const s of [-1, 1]) {
    const span = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    if (lod === 0) {
      P(1, GLOSSY, ...span(w * f.lampIn - 0.018, w * 0.915), f.lamp[0] - 0.012, f.lamp[1] + 0.012, 0.018);
      P(-1, GLOSSY, ...span(w * r.lampIn - 0.012, w * 0.92), r.lamp[0] - 0.01, r.lamp[1] + 0.01, 0.018);
    }
    P(1, HEAD, ...span(w * f.lampIn, w * 0.915), f.lamp[0], f.lamp[1], 0.027);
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
  P(1, PLATE, -0.21, 0.21, f.plate - 0.062, f.plate + 0.062, 0.03);
  P(-1, PLATE, -0.22, 0.22, r.plate - 0.075, r.plate + 0.075, 0.026);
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
    pen.pod(SEAT, hz, [[high[0] - 0.05, high[1] + 0.09, 0.05, 0.1], [high[0], high[1] + 0.1, 0.085, 0.13], [high[0] + 0.045, high[1] + 0.09, 0.05, 0.1]], 12);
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

// ---------- old cars of Malaysia ----------

// One knows these cars by their windows, lamps and bumpers, so they do not get the smooth shell of the others. They are put together from panels
// that share their edges:
//   a ribbon that runs from the front bumper over bonnet, windscreen, roof and tail down to the rear bumper,
//   the two sides, which fill the outline that the ribbon leaves, and a bumper at each end.
// Every car has a table of places that were measured on photos of real cars, and a few functions for what only this car has. The last number of a
// row or a place says how far away it is still used: 0 near, 1 middle, 2 far.

const mirror = ([x, y, z]) => [x, y, -z];
const turnOver = ([first, ...rest]) => [first, ...rest.reverse()]; // a piece seen from its other side: the other way round, from the same corner
const curve = (a, b, c, t) => mix3(mix3(a, b, t), mix3(b, c, t), t);
// Which way a flat piece looks, and how big it is: twice its area.
const spread = (p) => p.reduce((n, _, i) => (i > 1 ? add(n, cross(sub(p[i - 1], p[0]), sub(p[i], p[0]))) : n), [0, 0, 0]);

// How flat a piece with four corners is when it is cut from its first corner to its third: 1 flat, 0 folded by 90 degrees, less: turned over.
const foldOf = ([a, b, c, d]) => dot(unit(spread([a, b, c])), unit(spread([a, c, d])));

// Pieces of a body that share their corners. Where two of them meet at a small angle they look the same way there, so the light runs on
// from one to the next. Only the right side is made, the left side is its mirror image.
const wordOf = (sharp, p) => (typeof sharp === 'function' ? sharp(p) : sharp || '');
class Panels {
  constructor(skin = false) {
    this.skin = skin; // is it the body itself, or something that lies on it?
    this.faces = [];
    this.rail = []; // the edge of the ribbon where the sides begin, see between()
    this.ends = new Map();
    this.gaps = []; // pairs of points: the lines between doors, lids and wings
    this.fine = false; // its gaps are drawn narrower and black: then the distances to them are told below 0, and longer than they are
    this.lines = new Map(); // which of them a corner lies on
    this.true = null; // which way the body itself looks at a place on its right side. Then the light on the sides follows that, not their few big pieces, see frameOf().
    this.holes = []; // see open()
  }

  // One flat piece, its corners counter-clockwise as seen from outside. sharp: the light does not run on from it to its neighbours. A word: only to those with the same word. A function gives the word of each corner.
  // like: a splinter gets its light from the pieces that look this way.
  add(mat, pts, uv = null, sharp = false, like = null) {
    const real = pts.map((p, i) => Math.hypot(...sub(p, pts[(i + 1) % pts.length])) > 1e-4);
    if (real.includes(false)) [pts, uv] = [pts.filter((_, i) => real[i]), uv?.filter((_, i) => real[i])];
    // A piece with four corners is drawn as two triangles from its first corner on. Where one of them would turn over it begins one corner later. A piece of the body
    // also does so where they are folded sharply and from the next corner on it is nearly flat: else one of them may look at the ground, and one looks through it into
    // the car. What lies on the body has to follow its folds.
    if (pts.length === 4) {
      const later = [...pts.slice(1), pts[0]], one = foldOf(pts);
      if (one < 0 || (this.skin && one < 0.5 && foldOf(later) > 0.7)) [pts, uv] = [later, uv && [...uv.slice(1), uv[0]]];
    }
    const n = spread(pts);
    if (pts.length < 3 || Math.hypot(...n) < 1e-6) return;
    const to = like ?? unit(n);
    this.faces.push({ mat, pts, uv, n, to, sharp, like }, { mat: mat.twin ?? mat, pts: turnOver(pts.map(mirror)), uv: uv && turnOver(uv), n: mirror(n), to: mirror(to), sharp });
  }

  // Rows of points from the middle of the car to its side. what(row, column): the surface of a piece, or nothing for a hole. sharp: the same for its light, see add().
  net(rows, what, sharp = () => false) {
    for (let r = 1; r < rows.length; r++) {
      for (let c = 1; c < rows[r].length; c++) {
        const mat = what(r, c);
        if (mat) this.add(mat, [rows[r - 1][c - 1], rows[r][c - 1], rows[r][c], rows[r - 1][c]], null, sharp(r, c));
      }
    }
  }

  // An outline on the side of the car. cuts: where it may fold, see cut(). The last thing of a cut may say which parts it is for. sharp: which parts are.
  side(mat, ring, cuts = [], sharp = () => false) {
    let parts = [ring.filter((p, i) => spot(p) !== spot(ring[(i + 1) % ring.length]))];
    for (const [along, v, more, these = () => true] of cuts) parts = parts.flatMap((part) => (these(part) ? cut(part, along, v, more) : [part]));
    for (const part of parts) {
      const own = sharp(part);
      for (const t of outer(part)) {
        const [a, b, c] = t.map((i) => part[i].slice(0, 3));
        this.add(mat, (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [a, b, c] : [a, c, b], null, own);
      }
    }
  }

  // The pieces around every corner. Those with a word meet only each other.
  meet() {
    this.at = new Map();
    for (const f of this.faces) {
      if (f.sharp === true) continue;
      for (const p of f.pts) {
        const k = spot(p) + wordOf(f.sharp, p);
        if (!this.at.has(k)) this.at.set(k, []);
        this.at.get(k).push(f);
      }
    }
  }

  // A cut of the side may end in the middle of an edge of the ribbon: the two corners of that edge, and how far on the way from one to the other.
  between(p) {
    const k = spot(p), { rail } = this;
    if (!this.ends.has(k)) {
      const i = rail.findIndex((b, j) => j && away(p, rail[j - 1], b) < 2e-4), [a, b] = [rail[i - 1], rail[i]].map((q) => (q && p[2] < 0 ? mirror(q) : q));
      this.ends.set(k, i > 0 && spot(a) !== k && spot(b) !== k ? [a, b, Math.hypot(...sub(p, a)) / Math.hypot(...sub(b, a))] : null);
    }
    return this.ends.get(k);
  }

  // Which way a corner looks. to: only pieces that look nearly there count, but at the end of a step all, see bumpersOf(). word: only pieces with this word, see add(). In the middle of an edge of the
  // ribbon it looks where the ribbon looks there, or one would see a crease.
  way(p, to = null, word = '') {
    const edge = !word && this.between(p);
    if (edge) return unit(mix3(this.way(edge[0], to), this.way(edge[1], to), edge[2]));
    return unit(this.at.get(spot(p) + word).reduce((n, f) => (!to || word === 'end' || dot(f.to, to) > 0.4 ? add(n, f.round ? this.own(p, Math.hypot(...f.n)) : f.n) : n), [0, 0, 0]));
  }

  // The way the body itself looks at a place on a side, as long as told
  own([x, y, z], long) {
    const n = this.true([x, y]).map((v) => v * long);
    return z < 0 ? mirror(n) : n;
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
    return pts.map((p, i) => [this.fine && least < Infinity ? Math.max(-9, -1.45 * best[i] - 1e-5) : best[i], p[1]]);
  }

  // Where gaps run along two edges of a piece of paint, it shows only one of them, and the other line is half as wide as the rest. So a piece with four corners is
  // cut in two between them, and a triangle takes the other diagonal together with the one behind its third edge. Then each has one gap. Where a gap runs across a piece
  // with four corners, that is cut in two along it, or the line would not be drawn at all.
  turn() {
    const gap = (a, b) => this.touched(a).some((line) => this.touched(b).includes(line)), along = (pts) => pts.map((p, i) => gap(p, pts[(i + 1) % pts.length]));
    const two = (pts) => along(pts).filter(Boolean).length > 1, plain = ({ mat, pts, uv, sharp }, corners) => mat === PAINT && pts.length === corners && !uv && !sharp;
    // The right side only, add() makes the left one again
    const right = this.faces.filter((_, i) => i % 2 === 0).flatMap((f) => {
      if (!plain(f, 4)) return [f];
      const [a, b, c, d] = f.pts, on = along(f.pts);
      if (gap(b, d)) return [[b, c, d], [b, d, a]].map((pts) => ({ ...f, pts }));
      if (!two(f.pts) && !gap(a, c)) return [f];
      if (gap(a, c)) return [[a, b, c], [a, c, d]].map((pts) => ({ ...f, pts }));
      return ((on[0] && on[1]) || (on[2] && on[3]) ? [[b, c, d], [b, d, a]] : [[a, b, c], [a, c, d]]).map((pts) => ({ ...f, pts }));
    });
    for (const f of right) {
      if (!plain(f, 3) || !two(f.pts)) continue;
      const free = along(f.pts).indexOf(false), [c, a, b] = [0, 1, 2].map((k) => f.pts[(free + k) % 3]), ends = [a, c].map(spot); // no gap from c to a
      const behind = right.find((t) => t !== f && plain(t, 3) && ends.every((k) => t.pts.some((p) => spot(p) === k))), d = behind?.pts.find((p) => !ends.includes(spot(p)));
      if (!d) continue;
      // Not where the other diagonal would lie outside of both, or where they would have two gaps again
      const both = [[a, b, d], [b, c, d]];
      if (both.every((pts) => dot(unit(spread(pts)), unit(f.n)) > 0.9 && !two(pts))) [f.pts, behind.pts] = both;
    }
    // Where that does not help, as above the sill, where a strip has gaps on three sides: a new point on the third edge, halfway between both gaps, and the pieces on
    // both sides of that edge are cut in two. It looks between the two ends of the edge, so shape and light stay as they were. Nobody sees it on 3 cm.
    const parted = (f, a, b, c) => {
      const ends = [a, c].map(spot), behind = right.find((t) => t !== f && plain(t, 3) && ends.every((k) => t.pts.some((p) => spot(p) === k)));
      if (!behind) return;
      const near = Math.hypot(...sub(a, b)), t = near / (near + Math.hypot(...sub(c, b))), m = mix3(a, c, t);
      this.ends.set(spot(m), [a, c, t]).set(spot(mirror(m)), [mirror(a), mirror(c), t]);
      for (const piece of [f, behind]) {
        const [i, j] = ends.map((k) => piece.pts.findIndex((p) => spot(p) === k)), put = (k) => piece.pts.map((p, n) => (n === k ? m : p));
        right.push({ ...piece, pts: put(i) });
        piece.pts = put(j);
      }
    };
    for (const f of [...right]) {
      if (!plain(f, 3) || !two(f.pts)) continue;
      const free = along(f.pts).indexOf(false), [c, a, b] = [0, 1, 2].map((k) => f.pts[(free + k) % 3]);
      if (free >= 0 && Math.min(Math.hypot(...sub(a, b)), Math.hypot(...sub(b, c))) > 0.03) parted(f, a, b, c);
    }
    this.faces = [];
    for (const { mat, pts, uv, sharp, round, like } of right) {
      const n = this.faces.length;
      this.add(mat, pts, uv, sharp, like);
      if (round) for (const f of this.faces.slice(n)) f.round = true;
    }
  }

  // An opening in the paint at one end of the car (1 in front, -1 behind), for the near shape: the paint inside of an outline is left out, all around it keeps its shape and its light.
  //   ring: the outline on the right side, places are [z, y]. The left side gets the same. It may go over the middle of the car.
  //   parts: the outline has to be convex. If it is not, the numbers of its corners in convex parts, which touch each other.
  //   made(edges): draws what one sees in it, once the paint is drawn. edges: all pieces of the outline on the right side, in its order, each as long as it lies on one piece of paint: its number, and
  //   for both ends the place p, which way the paint looks there, n, and the way into the opening, into. So the edge of the opening can go on from the paint without a gap, see rim(). As seen from
  //   outside the second end comes counter-clockwise after the first one.
  open(end, ring, made, parts = [ring.map((_, i) => i)]) {
    // As seen from outside, counter-clockwise
    let flat = ring.map(([z, y]) => [-end * z, y]), order = ring.map((_, i) => i), first = 0;
    if (flat.reduce((sum, [u, v], i) => { const [a, b] = flat[(i + 1) % flat.length]; return sum + u * b - a * v; }, 0) < 0) [flat, order, first] = [backwards(flat), backwards(order), 1];
    const many = flat.length, side = flat.map(([u, v], i) => { const [a, b] = flat[(i + 1) % many], far = Math.hypot(a - u, b - v); return [(v - b) / far, (a - u) / far]; });
    // At a corner the way into the opening is that of both edges, and longer, so that a line beside the outline is as far from one as from the other
    const inner = side.map((b, i) => { const a = side[(i + many - 1) % many], k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; });
    const into = ({ p, n }, i) => {
      const at = [-end * p[2], p[1]], corner = [i, (i + 1) % many].find((k) => Math.hypot(at[0] - flat[k][0], at[1] - flat[k][1]) < 1e-5);
      const [u, v] = Math.abs(p[2]) < 1e-6 ? [0, 1 / side[i][1]] : corner === undefined ? side[i] : inner[corner]; // in the middle of the car it meets its mirror image
      return [(end * u * n[2] - v * n[1]) / n[0], v, -end * u]; // along the paint
    };
    this.holes.push({
      end, made, ring, edges: [], into, name: (i) => order[(i + first) % many], box: [0, 1].flatMap((k) => [Math.min(...flat.map((p) => p[k])), Math.max(...flat.map((p) => p[k]))]),
      parts: parts.map((part) => { const own = order.map((k, i) => [k, i]).filter(([k]) => part.includes(k)).map(([, i]) => i); return { ring: own.map((i) => flat[i]), edge: own.map((i, k) => (own[(k + 1) % own.length] === (i + 1) % many ? i : -1)) }; }),
    });
  }

  draw(pen) {
    this.meet();
    const fresh = [], pieces = this.faces.map(({ mat, pts, uv, to, sharp }, i) => { // fresh: the corners that the outlines of openings make in the paint
      const dirs = pts.map((p) => (sharp === true ? to : this.way(p, to, wordOf(sharp, p)))), marks = uv ?? (mat === PAINT ? this.marks(pts) : null);
      const holes = mat === PAINT ? this.holes.filter(({ end, box: [u0, u1, v0, v1] }) => to[0] * end > 0.1 && [u0, -u1].some((u) => pts.some((p) => -end * p[2] > u) && pts.some((p) => -end * p[2] < u + u1 - u0)) && pts.some((p) => p[1] > v0) && pts.some((p) => p[1] < v1)) : [];
      const whole = pts.slice(2).map((_, k) => [0, k + 1, k + 2].map((c) => ({ p: pts[c], n: dirs[c], uv: marks?.[c] }))), all = { mat, pts, uv, dirs, marks, whole, left: whole };
      if (!holes.length) return all;
      all.cut = true;
      if (i % 2) return all; // the left side is the mirror image, see add()
      for (const { end, edges, parts, into, name } of holes) for (const { ring, edge } of parts) all.left = all.left.flatMap((piece) => {
        const cutOut = without(piece, ring, ([, y, z]) => [-end * z, y]);
        for (const [k, a, b] of cutOut?.edges ?? []) if (edge[k] >= 0) edges.push({ nr: name(edge[k]), ends: [a, b].map((c) => ({ p: c.p, n: unit(c.n), into: into(c, edge[k]) })) });
        return cutOut ? cutOut.left : [piece];
      });
      for (const { p } of all.left.flat()) if (!pts.includes(p)) fresh.push(p);
      return all;
    });
    pieces.forEach(({ mat, pts, uv, dirs, marks, whole, cut: isCut }, i) => {
      // An outline may end on the edge of a piece that it does not cut. That gets a corner there as well, or one would see through single dots of the edge.
      const right = pieces[i - (i % 2)], own = (right.sewn ??= fresh.length && ![K.head, K.clear].includes(mat.kind) ? right.left.flatMap((piece) => sewn(piece, fresh)).filter(wideEnough) : right.left);
      if (!isCut && own.length === whole.length) pen.face(mat, pts, dirs, marks);
      else if (i % 2 === 0) for (const piece of own) { const places = piece.map((c) => c.p); twice(pen, mat, places, piece.map((c) => unit(c.n)), !marks || uv || whole.includes(piece) ? marks && piece.map((c) => c.uv) : this.marks(places)); } // a part may touch another gap than the whole piece did
    });
    for (const { made, ring, edges } of this.holes) {
      const far = ({ nr, ends: [{ p }] }) => Math.hypot(p[2] - ring[nr][0], p[1] - ring[nr][1]), gap = (a, b) => Math.hypot(...sub(a.p, b.p)), tiny = ({ ends }) => gap(...ends) < 2e-4;
      // Where a corner of the outline lies nearly on the edge of a piece of paint, a tiny piece is left between both. Its neighbour takes its place.
      for (const { nr, ends } of edges.filter(tiny)) for (const other of edges) if (other.nr === nr && !tiny(other)) for (const i of [0, 1]) if (gap(other.ends[i], ends[1 - i]) < 1e-6) other.ends[i] = ends[i];
      made(edges.filter((e) => !tiny(e)).sort((a, b) => a.nr - b.nr || far(a) - far(b)));
    }
  }
}
// A piece of the right side and its mirror image
const twice = (pen, mat, pts, dirs, uv = null) => { pen.face(mat, pts, dirs, uv); pen.face(mat.twin ?? mat, turnOver(pts.map(mirror)), turnOver(dirs.map(mirror)), uv && turnOver(uv)); };

// Not for a splinter, thinner than a fiftieth of a millimetre
const wideEnough = (piece) => { const pts = piece.map(({ p }) => p); return Math.hypot(...spread(pts)) > 2e-5 * Math.max(...pts.map((p, i) => Math.hypot(...sub(p, pts[(i + 1) % 3])))); };
// A triangle, cut so that it has a corner at each of these places that lies on its edges. Its corners are { p, n, uv }.
function sewn(piece, places) {
  const box = [0, 1, 2].map((k) => [Math.min(...piece.map(({ p }) => p[k])) - 2e-5, Math.max(...piece.map(({ p }) => p[k])) + 2e-5]), near = places.filter((q) => box.every(([a, b], k) => q[k] > a && q[k] < b));
  for (const q of near) for (let k = 0; k < 3; k++) {
    const [a, b, c] = [0, 1, 2].map((n) => piece[(k + n) % 3]), way = sub(b.p, a.p), t = dot(sub(q, a.p), way) / dot(way, way);
    if (t <= 0 || t >= 1 || Math.hypot(...sub(q, mix3(a.p, b.p, t))) > 2e-5 || [a, b].some(({ p }) => Math.hypot(...sub(q, p)) < 1e-6)) continue;
    const corner = { p: q, n: mix3(a.n, b.n, t), uv: a.uv && [0, 1].map((n) => mix(a.uv[n], b.uv[n], t)) };
    return [[a, corner, c], [corner, b, c]].flatMap((part) => sewn(part, near.filter((p) => p !== q)));
  }
  return [piece];
}

// A triangle without what lies inside of a convex outline. Its corners are { p, n, uv }, flat(p): where a place lies in the plane of the outline. Both go round counter-clockwise there.
// left: the triangles that are left. edges: the parts of the outline that lie on it, each with the number of its edge and both ends. Nothing if the outline does not touch the triangle.
function without(piece, ring, flat) {
  const side = (a, b, c) => { const v = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), far = Math.hypot(b[0] - a[0], b[1] - a[1]); return Math.abs(v) < 1e-7 * far ? 0 : v / far; };
  const share = (a, b, t) => ({ p: mix3(a.p, b.p, t), n: mix3(a.n, b.n, t), uv: [mix(a.uv[0], b.uv[0], t), mix(a.uv[1], b.uv[1], t)] }), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // What both share: the triangle is cut at one edge of the outline after the other. on: the edge of the outline that begins at a corner, or -1
  let both = piece.map((c) => ({ ...c, on: -1 }));
  for (let i = 0; i < ring.length && both.length; i++) {
    const out = both.map((c) => side(ring[i], ring[(i + 1) % ring.length], flat(c.p)));
    both = both.flatMap((c, k) => {
      const next = (k + 1) % both.length, [a, b] = [out[k], out[next]], middle = () => share(c, both[next], a / (a - b));
      if (a >= 0) return b < 0 ? [c, { ...middle(), on: i }] : [a || b ? c : { ...c, on: i }];
      return b > 0 ? [{ ...middle(), on: c.on }] : [];
    });
  }
  both = both.filter((c, k) => far(flat(c.p), flat(both[(k + 1) % both.length].p)) > 1e-6);
  const at = both.map((c) => flat(c.p)), size = at.reduce((sum, [u, v], i) => { const [a, b] = at[(i + 1) % at.length]; return sum + u * b - a * v; }, 0), many = both.length;
  if (many < 3 || size < 1e-7) return null;
  // Where it touches the edge of the triangle: how far on the way round, 0 to 3
  const tri = piece.map((c) => flat(c.p)), round = at.map((q) => {
    const corner = tri.findIndex((t) => far(t, q) < 1e-6), edge = corner < 0 ? tri.findIndex((t, i) => !side(t, tri[(i + 1) % 3], q)) : corner;
    return corner < 0 && edge >= 0 ? edge + far(tri[edge], q) / far(tri[edge], tri[(edge + 1) % 3]) : edge;
  });
  const touch = round.flatMap((v, k) => (v >= 0 ? [k] : [])), left = [];
  const add3 = (list) => { const flats = list.map((c) => flat(c.p)); for (const t of triangles(flats)) { const [a, b, c] = t.map((k) => flats[k]), s = side(a, b, c); if (s) left.push((s > 0 ? t : [t[0], t[2], t[1]]).map((k) => list[k])); } };
  // From one of these places to the next: along the edge of the triangle, and back along the outline
  touch.forEach((k, n) => {
    const to = touch[(n + 1) % touch.length], steps = (to - k + many) % many || many, inner = Array.from({ length: steps - 1 }, (_, i) => both[(k + i + 1) % many]), end = round[to] > round[k] ? round[to] : round[to] + 3, corners = [];
    for (let c = Math.floor(round[k]) + 1; c < end - 1e-9; c++) corners.push(piece[c % 3]);
    if (inner.length || corners.length) add3([both[k], ...corners, ...(steps === many ? [both[k]] : [both[to]]), ...backwards(inner)]);
  });
  if (!touch.length) { // all of it lies inside: a cut leads from a corner to the outline
    const k = at.reduce((best, q, i) => (far(q, tri[0]) < far(at[best], tri[0]) ? i : best), 0);
    add3([...piece, piece[0], both[k], ...backwards([...both.slice(k + 1), ...both.slice(0, k)]), both[k]]);
  }
  return { left, edges: both.flatMap((c, k) => (c.on < 0 ? [] : [[c.on, c, both[(k + 1) % many]]])) };
}

// A bar across an opening, on both sides of the car. line: places from the middle outwards. form: its outline from above to below, each corner with how far ahead of the line and how far above it that is,
// where it looks there, ahead and up, and how deep it lies in the shade, see DEEP. The same place twice, looking another way: a sharp edge.
function slat(pen, mat, line, form) {
  const ahead = line.map((p, i) => { const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]; return i ? unit([b[2] - a[2], 0, a[0] - b[0]]) : [1, 0, 0]; });
  const at2 = (i, k) => add(line[i], [form[k][0], form[k][1], 0]), way = (i, k) => unit(add([0, form[k][3], 0], ahead[i], form[k][2]));
  const shade = (k) => [form[k][4] ?? 0, 0];
  for (let k = 1; k < form.length; k++) if ([0, 1].some((n) => form[k][n] !== form[k - 1][n])) for (let i = 1; i < line.length; i++) twice(pen, mat, [at2(i, k), at2(i - 1, k), at2(i - 1, k - 1), at2(i, k - 1)], [way(i, k), way(i - 1, k), way(i - 1, k - 1), way(i, k - 1)], [shade(k), shade(k), shade(k - 1), shade(k - 1)]);
}

// The edge of an opening, see Panels.open(): strips along its outline, from the paint inwards. steps: where the next line runs, how far into the opening and how far back, or back to which x. mat: what the
// strip up to there is made of. look: how much it looks into the opening at its first and at its second line, 0 is ahead like the paint. So a strip from 0 to 1 is round. For paint less than 1: what looks
// away from the viewer would mirror the whole sky. shade: how deep the two lines lie in the shade, see DEEP. mat and shade may be functions of the number of the edge. skip(nr): the line stays where it is
// there, only its end goes along with that of the next edge. high(x, z): no place lies higher. Gives back the last line, in pieces like the edges.
function rim(pen, edges, steps, high = () => 9) {
  const same = (a, b) => Math.hypot(...sub(a, b)) < 1e-6, way = ({ n, into }, t) => unit(mix3(n, unit(into), t));
  return steps.reduce((line, { mat, wide, deep = 0, x = null, look, shade = [0, 0], skip = () => false }) => {
    const goes = edges.filter(({ nr }) => !skip(nr)).flatMap(({ ends }) => ends.map(({ p }) => p));
    const next = edges.map(({ nr, ends }, i) => ends.map(({ p, into }, k) => {
      if (skip(nr) && !goes.some((q) => same(p, q))) return line[i][k];
      const q = add(p, into, wide), at = x instanceof Function ? x(q) : x ?? q[0] - Math.sign(p[0]) * deep;
      return [at, Math.min(q[1], high(at, q[2])), q[2]];
    }));
    // In a sharp corner the line beside a short piece would run backwards. There it begins where both sides meet.
    const reach = edges.map(({ ends }) => ends.map(({ into }) => Math.hypot(...into)));
    const back = () => edges.findIndex(({ ends: [a, b] }, i) => { const [p, q] = next[i]; return !same(p, q) && (q[1] - p[1]) * (b.p[1] - a.p[1]) + (q[2] - p[2]) * (b.p[2] - a.p[2]) <= 0; });
    for (let i = back(), tries = 0; i >= 0 && tries < 50; i = back(), tries++) {
      const from = reach[i][0] > reach[i][1] ? 0 : 1, to = edges[i].ends[1 - from].p, [place, far] = [next[i][from], reach[i][from]];
      edges.forEach(({ ends }, k) => ends.forEach(({ p }, j) => { if (same(p, to)) [next[k][j], reach[k][j]] = [place, far]; }));
    }
    edges.forEach(({ nr, ends: [a, b] }, i) => {
      const [stuff, dark] = [mat, shade].map((v) => (v instanceof Function ? v(nr) : v));
      const all = [[line[i][0], a, 0], [line[i][1], b, 0], [next[i][1], b, 1], [next[i][0], a, 1]], own = all.filter(([p], k) => !same(p, all[(k + 1) % 4][0])), pts = own.map(([p]) => p);
      if (own.length > 2 && Math.hypot(...spread(pts)) > 1e-7) twice(pen, stuff, pts, own.map(([, end, k]) => way(end, look[k])), own.map(([[, y],, k]) => (stuff === PAINT ? [9, y] : [dark[k], 0])));
    });
    return next;
  }, edges.map(({ ends }) => ends.map(({ p }) => p)));
}

// What lies between two lines that run beside each other from the middle of the car outwards. out: where it looks.
function between(pen, mat, a, b, out, shade) {
  for (let i = 0, j = 0; i < a.length - 1 || j < b.length - 1;) {
    const first = j === b.length - 1 || (i < a.length - 1 && a[i + 1][2] < b[j + 1][2]), pts = first ? [a[i], a[i + 1], b[j]] : [a[i], b[j + 1], b[j]];
    twice(pen, mat, dot(spread(pts), out) > 0 ? pts : backwards(pts), Array(3).fill(out), Array(3).fill([shade, 0]));
    if (first) i++; else j++;
  }
}

// A shape that stands out of the body on both sides of its middle, smooth all over: rings say which points belong to each of its pieces. shades: how deep each point lies in the shade, for what
// is made of BAR or DEEP.
function relief(pen, mat, points, rings, shades = null) {
  const ways = points.map(() => [0, 0, 0]);
  for (const ring of rings) { const way = unit(spread(ring.map((i) => points[i]))); for (const i of ring) ways[i] = add(ways[i], way); }
  points.forEach((p, i) => { if (Math.abs(p[2]) < 1e-6) ways[i][2] = 0; });
  for (const ring of rings) twice(pen, mat, ring.map((i) => points[i]), ring.map((i) => unit(ways[i])), mat.kind === K.paint ? ring.map((i) => [9, points[i][1]]) : shades && ring.map((i) => [shades[i], 0])); // 9: no dark line, see K.paint
}
// The forms of the bars, see slat(): a thick one, a slim one, a half round one, a wide flat one, and the half round one closed behind, for a grille that one looks into from above, over the bonnet.
const THICK = [[-0.05, 0.007, 0, 1, 0.9], [-0.017, 0.009, 0.5, 1, 0.45], [-0.01, 0.001, 1, 0, 0], [-0.02, -0.008, 0.5, -1, 0.6]], SLIM = [[-0.026, 0.0035, 0.2, 1, 0.75], [-0.009, 0.002, 1, 0.5, 0.05], [-0.022, -0.004, 0.5, -1, 0.7]];
const HALF = [[-0.012, 0.0058, 0.3, 1], [-0.003, -0.0022, 1, 0.1], [-0.01, -0.0055, 0.3, -1]], WIDE = [[-0.03, 0.0115, 0.2, 1, 0.5], [-0.006, 0.0105, 0.7, 0.7, 0.05], [-0.006, -0.0105, 1, -0.1, 0], [-0.03, -0.0115, 0.4, -1, 0.6]];
const CLOSED = [...HALF, [-0.01, -0.0055, -1, 0], [-0.012, 0.0058, -1, 0]];

// Which way each edge of an outline looks, away from what lies inside: aside and up
function waysOut(ring) {
  const next = (i) => ring[(i + 1) % ring.length], turn = Math.sign(ring.reduce((sum, [z, y], i) => sum + z * next(i)[1] - y * next(i)[0], 0));
  return ring.map(([z, y], i) => { const [z1, y1] = next(i), far = turn * Math.hypot(z1 - z, y1 - y); return [(y1 - y) / far, (z - z1) / far]; });
}

// The edge of an opening in the front, see rim(): so wide and so deep the paint turns into it. Paint that bends away has no shine there, or the sun would be a row of dots on it.
//   dark: the numbers of the edges without a line of paint, true for all. Behind the lower edge of a number plate it would be a row of dots, and the edge of the bonnet has a dark line already.
//   up: how much each edge looks down, 0 for the lower one and 1 for the upper one.
function turned(ring, dark, [wide, deep]) {
  const up = waysOut(ring).map(([, y]) => 0.5 + y / 2), kind = (nr) => (dark === true || dark.includes(nr) ? 2 : up[nr] > 0.82 ? 1 : 0);
  return { up, roll: { mat: (nr) => (kind(nr) > 1 ? DEEP : SHADED), wide, deep, look: [0, 0.57], shade: (nr) => [ROLL, [0.4, 0.85], [0.3, 0.7]][kind(nr)], skip: (nr) => kind(nr) > 1 } };
}

// An opening in the front that goes in like the real one, near by: the paint turns into it all around, from there black walls go back, and at their end stands the radiator. See Panels.open().
//   panels: the list that holds the paint. skin(z, y): how far ahead that lies. ring, parts: the outline. roll, dark: see turned(). high: see rim().
//   back(z): how far back the radiator stands. folds: how far from the middle it bends, and the bars with it. ground: what stands there, if it is not the radiator.
//   bars: each with its height, or a function that tells it for each place, its form, its surface, and how deep it lies, see slat(). They end in the wall of the opening. made(edges): draws what else is in it.
function mouth(pen, panels, skin, ring, { back, folds = [], roll = [0.004, 0.007], ground = FINS, dark = [], bars = [], parts, high, made = () => {} }) {
  const { up, roll: first } = turned(ring, dark, roll), next = (i) => ring[(i + 1) % ring.length], [zs, ys] = [0, 1].map((k) => ring.map((p) => p[k])), [end, low, top] = [Math.max(...zs), Math.min(...ys), Math.max(...ys)];
  const start = Math.max(0, Math.min(...zs)), columns = [start, ...folds.filter((z) => z > start && z < end), end];
  const across = (y) => ring.flatMap(([z, h], i) => { const [z1, h1] = next(i); return h !== h1 && (h - y) * (h1 - y) <= 0 ? [mix(z, z1, (y - h) / (h1 - h))] : []; }); // where a line at this height meets the outline
  const over = (z) => (high ? Math.min(top, high(back(z), z) + 0.002) : top);
  // Where the outline slants at its outer end the radiator has no more corner there, which would stand out of what lies beside the opening.
  const slants = ring.flatMap((p) => ring.flatMap((q) => {
    const far = Math.hypot(q[0] - p[0], q[1] - p[1]), [a, b] = [(q[1] - p[1]) / far, (p[0] - q[0]) / far], out = ([z, y]) => (z - p[0]) * a + (y - p[1]) * b;
    if (!(far > 0.03 && a > (b > 0 ? 0.02 : 0.2) && Math.abs(b) > 0.1 && ring.every((r) => out(r) < 1e-6))) return [];
    const more = Math.max(0, ...ring.map(([z, y]) => out([z, Math.min(y, over(z))]))); // where the upper wall slopes, its corner comes straight down
    return [(r) => out(r) - more];
  }));
  panels.open(1, ring, (edges) => {
    pen.name('under');
    rim(pen, edges, [first, { mat: DEEP, wide: 0.004, x: ([, , z]) => back(z), look: [1, 1], shade: (nr) => [mix(0.3, 0.7, up[nr]), mix(0.92, 0.96, up[nr])] }], high);
    columns.slice(1).forEach((b, i) => {
      const a = columns[i], quad = slants.reduce((part, far) => cut(part, far, 0).find((half) => half.every((p) => far(p) < 1e-3)) ?? part, [[b, low], [a, low], [a, over(a)], [b, over(b)]]);
      twice(pen, ground, quad.map(([z, y]) => [back(z), y, z]), quad.map(() => [1, 0, 0]), quad.map(([z, y]) => (ground === FINS ? [z, y] : [0.95, 0])));
    });
    for (const [line, form, mat = BAR, deep = 0] of bars) {
      const height = line instanceof Function ? line : () => line;
      let [from, far] = [start, end];
      for (let i = 0; i < 9; i++) [from, far] = [start && Math.min(...across(height(from))) + 0.003, Math.max(...across(height(far))) - 0.003];
      slat(pen, mat, [from, ...columns.filter((z) => z > from + 0.01 && z < far - 0.01), far].map((z) => [skin(z, height(z)) - deep, height(z), z]), form);
    }
    made(edges);
    pen.name(panels.skin ? 'body' : undefined);
  }, parts);
}

// Right below the edge of the bonnet the upper wall of an opening slopes down, because the edge below that does so too, see coversOf() in carparts.js. seam(z): how high the bonnet ends. For high in mouth().
const under = (skin, seam, slope = 0.7) => (x, z) => seam(z) - 0.0005 - slope * (skin(z, seam(z)) - x);
const along = (line) => (z) => at(line, z); // the height of a line [z, y] at a place
const edgesOf = (rows, n = 4) => rows.slice(0, 2).map((row) => row.slice(0, n).map(([, y, z]) => [z, y])); // of a grille that is a field of the ribbon: its lower and its upper line
// The outline of a grille between two lines that run from the middle outwards, each with as many places [z, y], and its convex parts, see mouth().
const gape = (low, top) => { const n = low.length, m = 2 * n + 1; return { ring: [[-0.1, low[0][1]], ...low, ...backwards(top), [-0.1, top[0][1]]], parts: low.map((_, i) => [i, i + 1, m - 1 - i, m - i]) }; };

// A flat piece that follows the front on both sides of the car: bent at the folds, so far from the middle. on([z, y]): the place there. uv: the marks of each corner.
function pane(pen, mat, ring, folds, on, uv) {
  for (const part of folds.reduce((all, z) => all.flatMap((piece) => cut(piece, (p) => p[0], z)), [ring])) {
    const places = part.map(([z, y]) => [z, y]), pts = places.map(on), way = unit(spread(pts)), [list, marks] = way[0] < 0 ? [backwards(pts), backwards(places)] : [pts, places];
    twice(pen, mat, list, list.map(() => (way[0] < 0 ? way.map((v) => -v) : way)), marks.map(uv));
  }
}

// A raised strip, as of a bright frame, between two lines with as many places. on([z, y, out]): the place there. high: so far it stands out in its middle.
function strip(pen, mat, on, a, b, high = 0.008) {
  const n = a.length, line = (share, out) => a.map(([z, y], i) => on([mix(z, b[i][0], share), mix(y, b[i][1], share), out])), band = (from) => a.slice(1).map((_, i) => [i, i + n, i + n + 1, i + 1].map((k) => k + from));
  relief(pen, mat, [...line(0, 0.001), ...line(0.5, high), ...line(1, 0.001)], [...band(0), ...band(n)]);
}

// A hollow in the paint, as for a fog lamp: its black floor follows the paint, so deep behind it. shade: how deep that lies in the shade, see DEEP. The rest as in mouth().
//   made(on): draws what lies in it. on([z, y, out]): the place so far in front of the floor.
function nook(pen, panels, skin, ring, { deep = 0.018, folds = [], roll = [0.003, 0.005], dark = [], shade = 0.35, made = () => {} }) {
  const { up, roll: first } = turned(ring, dark, roll), on = ([z, y, out = 0]) => [skin(z, y) - deep + out, y, z];
  panels.open(1, ring, (edges) => {
    pen.name('under');
    rim(pen, edges, [first, { mat: DEEP, wide: 0.004, x: ([, y, z]) => skin(z, y) - deep - 0.006, look: [1, 1], shade: (nr) => [mix(0.2, 0.6, up[nr]), mix(0.5, 0.8, up[nr])] }]); // a little further than the floor, which is flat from fold to fold
    pane(pen, DEEP, ring, folds, on, () => [shade, 0]);
    made(on);
    pen.name(panels.skin ? 'body' : undefined);
  });
}

// A round lamp in such a hollow: a ring that stands out, and in it the glass. on: see nook(). z, y, r: its middle and its size. n: so many corners. Its reflector is one of the bowls of the car.
function fogLamp(pen, on, z, y, r, n = 12, mat = BAR) {
  const circle = (share, out) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return on([z + Math.cos(t) * r * share, y + Math.sin(t) * r * share, out]); }), glass = backwards(circle(1, 0.007)), way = unit(spread(glass));
  relief(pen, mat, [...circle(1.27, 0), ...circle(1, 0.009)], Array.from({ length: n }, (_, i) => [i, n + i, n + ((i + 1) % n), (i + 1) % n]), Array.from({ length: 2 * n }, (_, i) => (i < n ? 0.5 : 0)));
  twice(pen, HEAD, glass, glass.map(() => way), glass.map(() => [0.5, 0.5]));
}

// A lamp that lies a little back in the paint: a black frame slants back to its glass. ring: its outline, which has to be convex. deep, wide: so far back and so wide is the frame. uv: see K.head.
function socket(pen, panels, mat, ring, { deep = 0.01, wide = 0.006, uv = null } = {}) {
  panels.open(1, ring, (edges) => {
    pen.name('under');
    rim(pen, edges, [{ mat: DEEP, wide, deep, look: [0.45, 0.65], shade: [0.1, 0.55] }]);
    const ends = edges.flatMap((e) => e.ends), gap = ({ p }, [z, y]) => Math.hypot(p[2] - z, p[1] - y);
    let glass = ring.map((q) => ends.reduce((a, b) => (gap(b, q) < gap(a, q) ? b : a))).map(({ p, into }) => { const [x, y, z] = add(p, into, wide - 0.001); return [x - deep + 0.0005, y, z]; }), marks = uv && ring.map(uv);
    if (spread(glass)[0] < 0) [glass, marks] = [backwards(glass), marks && backwards(marks)];
    const ahead = unit(spread(glass));
    twice(pen, mat, glass, glass.map(() => ahead), marks);
    pen.name(panels.skin ? 'body' : undefined);
  });
}

// An oval badge that stands out: a round ring, and what it holds bulges out a little. on([z, y, out]): the place there. y: its middle. a, b: half its width and half its height.
// free: it hangs before an opening. Then it has a back, or from the side one would look into it. n: so many pieces has one half.
function emblem(pen, on, y, a, b, free = true, n = 6) {
  const oval = (share, out) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n - 0.5) * Math.PI; return on([a * share * Math.cos(t), y + b * share * Math.sin(t), out]); }), band = (from) => Array.from({ length: n }, (_, i) => [i, i + n + 1, i + n + 2, i + 1].map((k) => k + from));
  relief(pen, CHROME, [...oval(1, 0.002), ...oval(0.86, 0.0135), ...oval(0.7, 0.0105)], [...band(0), ...band(n + 1)]);
  relief(pen, DULL, [...oval(0.7, 0.0105), on([0, y, 0.0135])], Array.from({ length: n }, (_, i) => [i, n + 1, i + 1]));
  if (free) twice(pen, BLACK, oval(1, 0.002), oval(1, 0.002).map(() => [-1, 0, 0]));
}
const spot = (p) => p.map((v) => Math.round(v * 4096.3)).join();
// How far a point of either side is from the line between two points of the right side. on: the line runs on beyond both of them.
const away = ([x, y, z], a, b, on = false) => {
  const p = [x, y, Math.abs(z)], w = sub(b, a), t = dot(sub(p, a), w) / dot(w, w);
  return Math.hypot(...sub(p, add(a, w, on ? t : clamp01(t))));
};
// An outline on the side in triangles. Two of them that share an edge could also be cut the other way: the way that lies further out is
// better, because the side of a car is round, and the other way would be a dent.
function outer(part) {
  const flat = part.map(([x, y,, bent = 0]) => [x, y + bent]), list = triangles(flat);
  const area = (i, j, k) => (flat[j][0] - flat[i][0]) * (flat[k][1] - flat[i][1]) - (flat[j][1] - flat[i][1]) * (flat[k][0] - flat[i][0]);
  const long = (i, j) => Math.hypot(flat[i][0] - flat[j][0], flat[i][1] - flat[j][1]), thin = (i, j, k) => Math.abs(area(i, j, k)) < 0.005 * Math.max(long(i, j), long(j, k), long(k, i));
  for (let turned = true; turned;) {
    turned = false;
    for (const s of list) {
      for (const t of list) {
        const [p, more] = s.filter((i) => !t.includes(i)), [q] = t.filter((i) => !s.includes(i));
        if (p === undefined || more !== undefined) continue;
        const [a, b] = s.filter((i) => i !== p), [pa, pb, qa, qb] = [area(p, q, a), area(p, q, b), area(a, b, p), area(a, b, q)];
        // Not where the other way would leave the outline or make a piece as thin as a hair
        if (pa * pb >= 0 || qa * qb >= 0 || thin(p, q, a) || thin(p, q, b)) continue;
        const now = mix(part[a][2], part[b][2], pa / (pa - pb)), then = mix(part[p][2], part[q][2], qa / (qa - qb));
        if (then < now + 1e-4) continue;
        [s[0], s[1], s[2], t[0], t[1], t[2], turned] = [p, q, a, p, q, b, true];
      }
    }
  }
  return list;
}
// Cuts an outline where along(point) is v, into the parts below and above. more: points on the line between both ends, in their order, where it follows the body,
// or a function that finds them for an outline.
// For the cut into triangles each part is bent in a little there (the fourth number of a point): three points of one line would make a ledge.
function cut(ring, along, v, more = []) {
  const low = [], high = [], side = (p) => (Math.abs(along(p) - v) > 3e-4 ? Math.sign(along(p) - v) : 0), places = more instanceof Function ? more(ring) : more;
  // The outline goes over the line here, to a: 1 above it or -1 below it. The part that it leaves goes on along the line.
  const over = (p, a) => {
    const far = (q) => Math.hypot(q[0] - p[0], q[1] - p[1]), on = places.length && far(places[0]) > far(places.at(-1)) ? backwards(places) : places, bent = on.map((q) => [...q, -a * (more instanceof Function ? 1e-4 : 1e-3) * (9 - q[0] ** 2)]);
    low.push(p, ...(a > 0 ? bent : []));
    high.push(p, ...(a > 0 ? [] : bent));
  };
  // The outline runs along the line here and goes back to the side s where it came from: the other part has nothing to do with it.
  const next = (i, step) => { let n = 1; while (n < ring.length && !side(ring.at((i + n * step) % ring.length))) n++; return i + n * step; };
  const only = (i, s) => !side(ring[i]) && next(i, 1) - next(i, -1) > 2 && [1, -1].every((step) => side(ring.at(next(i, step) % ring.length)) === s);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], from = side(a), to = side(b), before = side(ring.at(i - 1));
    if (!from && before * to < 0) over(a, to);
    else if (from <= 0 && !only(i, 1)) low.push(a);
    if (from > 0 || (!from && before * to >= 0 && !only(i, -1))) high.push(a);
    if (from * to < 0) over(mix3(a, b, (v - along(a)) / (along(b) - along(a))), to);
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

const backwards = (line) => [...line].reverse();
const aside = (line, out) => line.map((p) => add(p, [0, 0, 1], out)); // a line on the right side, moved outwards
const block = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// Where a place on the side is, seen from the hub of the front wheel (0) or the rear wheel (1): how far away, and at which angle, from the side of the doors over the wheel.
const around = ({ axles, r }, i, [x, y]) => {
  const ahead = (axles[i] - x) * (i ? -1 : 1), up = y - r;
  return [Math.hypot(ahead, up), (Math.atan2(up, ahead) * 180) / Math.PI];
};
// Points on the line of a cut, for cut(): those of a list that lie inside the part that is cut
const within = (places) => (part) => places.filter(([x, y]) => part.reduce((odd, [x0, y0], i) => {
  const [x1, y1] = part[(i + 1) % part.length];
  return y0 > y !== y1 > y && x < x0 + ((y - y0) / (y1 - y0)) * (x1 - x0) ? !odd : odd;
}, false));
// A place on the flat part of a row of the ribbon, a: 0 middle, 1 the right edge, -1 the left edge. bow: how late it bends back. Two numbers: along the car, and up.
const onRibbon = ([mx, my, kx, ky, kz], a, bow) => [mix(mx, kx, Math.abs(a) ** (bow[0] ?? bow)), mix(my, ky, Math.abs(a) ** (bow[1] ?? bow)), kz * a];
const bowOf = ({ bow }, x) => (bow instanceof Function ? bow(x) : bow);

// What all parts of a car need: the rows and lines that are used at this distance, and the lists that take the pieces.
//   width: half the width along the car. lean: how much of it is left at a height. tilt: how much the widest line sinks towards the front, on one
//   metre. level(x, y): at which of these heights a place is, where that is not simply y + tilt * x. pinch(x, y): how much narrower the car is at a place, as a share. flares: how much wider it is around the wheels, front and rear, as a share: high up to
//   the distance "crest" from the hub, and nothing from "edge" on. All three by the angle, see around(). turns: at which angles both lines get a point.
//   ribbon: every row with its middle (x, y), the end of its flat part (x, y, z), where that part folds (a share of z), and where it meets the
//   side of the car (x, y). A row may also say where the corner between both is pulled to (x, y, z), or 0: both are so near that there is no round corner. bow: one number for all rows, or a function of x.
//   shares: rows whose two points on the round corner do not lie at one and two thirds of it: the row, and how far on the way from the flat part to the side each of them is. So the seam
//   of a bonnet that runs through such a point can be straight.
//   rows: the places along the middle where bonnet, windscreen, roof and rear window begin or end.
//   opens: what moves in the shape for moving cars, see carparts.js. bonnet, lid (tailgate or boot lid): rows of the ribbon from the hinge to the free edge, each with the
//   last column that belongs to it from there on (3: the flat part, 6: to the side of the car). hatch: the lid opens into the cabin. small: there is only a small lid in front that opens so far, with two bottles below it, because the engine is under the seats. side: it turns around its right edge.
//   A row of the lid with true behind its column: from there to the next row the edge runs slantwise out to that column.
//   With a bed, see bedOf(), the lid is a tailgate that folds down, and its rows are told from below.
//   vault: the windscreen is not flat from below to above but follows the rows of the ribbon in between.
//   calm: in the middle distance the light on the sides follows the body, not the few big pieces, which would look like dents.
//   whole: every dark line is as wide on one side of its gap as on the other, see Panels.turn(). look([x, y]): which way its sides look there, if their light should follow that and not the flat pieces they are made of.
const levelOf = ({ level, tilt }) => level ?? ((x, y) => y + tilt * x);
function frameOf(spec, lod) {
  const level = levelOf(spec), { width, lean, pinch, rows: marks, flares = [], joints = [[], []] } = spec, kept = (list) => list.filter((p) => p.at(-1) >= lod), ribbon = kept(spec.ribbon);
  // A place on the right side
  const on = ([x, y]) => {
    const wider = flares.reduce((sum, { crest, edge, high }, i) => {
      const [far, turn] = around(spec, i, [x, y]), end = at(edge, turn);
      return sum + at(high, turn) * clamp01((end - far) / (end - at(crest, turn)));
    }, 0);
    return [x, y, Math.min(spec.wide / 2, at(width, x) * at(lean, level(x, y)) * (1 - pinch(x, y) + wider))];
  };
  // The first row at a place or behind it, and the last one that is not behind it
  const row = (x) => ribbon.findIndex((r) => r[0] <= x), until = (x) => ribbon.findIndex((r) => r[0] < x) - 1;
  const rows = ribbon.map((r) => {
    const bow = bowOf(spec, r[0]), middle = onRibbon(r, 0, bow), fold = r[5], edge = onRibbon(r, 1, bow), side = on(r.slice(6, 8));
    if (lod === 2) return [middle, edge, side];
    if (lod === 1) return [middle, onRibbon(r, fold, bow), edge, side];
    const corner = r.length > 9 ? r.slice(8, 11) : [mix(r[2], r[6], 0.15), mix(r[3], r[7], 0.2), side[2]];
    if (r.length === 10) return [middle, onRibbon(r, fold / 2, bow), onRibbon(r, fold, bow), edge, side, side, side];
    const [, first, second] = spec.shares?.find(([x]) => x === r[0]) ?? [0, 1 / 3, 2 / 3];
    return [middle, onRibbon(r, fold / 2, bow), onRibbon(r, fold, bow), edge, curve(edge, corner, side, first), curve(edge, corner, side, second), side];
  });
  return {
    spec, lod, near: lod === 0, flat: 3 - lod, kept, on, ribbon, row, rows, rim: rows.map((r) => r.at(-1)), body: Object.assign(new Panels(true), { fine: !!spec.dressed }), black: new Panels(), glass: new Panels(),
    front: row(marks.front), begin: row(marks.begin), foot: row(marks.foot), top: row(marks.top), head: row(marks.head), rear: row(marks.rear), high: until(marks.high), low: row(marks.low),
    arches: spec.arches.map((line) => kept(line).map(on)), windows: spec.windows.map((line, i) => [...kept(line), ...(i ? [] : kept(spec.step ?? []))].map(on)), step: kept(spec.step ?? []).length, corner: kept(spec.corner.map((p) => (p.length > 2 ? p : [...p, 1]))).map(on),
    joints: joints.map((line) => kept(line).map(on)),
  };
}

// Which way the body looks at a place of its side.
const trueOf = (on) => ([x, y]) => unit([on([x - 0.04, y])[2] - on([x + 0.04, y])[2], on([x, y - 0.04])[2] - on([x, y + 0.04])[2], 0.08]);

// The ribbon and the sides.
//   skin(parts, row, column): the surface of a piece of the ribbon. bends: heights where the sides fold, at x = 0, pillar: and behind the doors. waist: the same for the middle distance, also as places (x, y),
//   each with the places in between where the line follows the body. splits: where the front and the rear wing are cut upright, in front before
//   the folds and behind after them. The other way round there is a dent of 1 to 3 cm. wing: the folds of the front wing, if it does not have all of them. hind: the same for the rear wing.
//   doors: the gaps in front of the front door, between the doors and behind the rear door. behind: the same gap beside the window.
//   sill: the lower edge of the car from the gap between the doors on to the front. seams(parts): the lines around bonnet and boot.
//   round: places where the folds of the rear wing follow the body, like those of the waist. hem: the same for its lower edge, from the back on.
//   step: the lower edge of the front window is not straight: places on it from its rear end on. The glass is cut from the first of them, the inner corner of the step.
//   framed: the frames of the door windows are black. Then the windows meet at the gap between the doors, and "behind" is the rear edge of the last one
//   and ends at one of its points. bordered: the rear window is a part of the ribbon with a black edge all around, or with one of this surface.
//   tip: so many points of the gap in front of the front door lie beside the black corner, and the door does not touch them.
//   spare: so many of the highest folds the front door does not have, because they would cross the lower edge of its window at a very small angle.
//   coupe: there are no rear doors. The third line of the doors and "behind" are then no gaps, the side is only put together there, and the last window is fixed.
//   ends: the front door ends at this height, above the wheel, at a point of the gap between the doors, which goes on further down. third: there is a window behind the rear door, the
//   last of the windows, told from its lower front corner up. This is the row of the ribbon to which the side is put together behind it. slide: the rear door slides, see carparts.js.
//   groove: a dent along both doors, whose lines have a slope of their own: their heights at x = 0 from above, and from the front where it begins, is deep, is not deep any more, and ends.
//   joints: the lines between bumper and wing, from the ribbon down to the wheel arch, in front and at the back. A bumper that is joined takes them.
//   A split may also tell the heights where it follows the body.
//   sail: the black corner goes on over the front wing. Its edge there, from the foot of the windscreen down to the second point of the gap in front of the door.
function panelsOf(parts) {
  const { spec, lod, near, flat, on, row, rows, rim, begin, foot, top, head, rear, high, low, arches, windows, corner, joints, body } = parts;
  const open = spec.bed && [lod === 2 ? low : row(spec.bed.from), row(spec.bed.to)];
  body.net(rows, (r, c) => {
    if (open && c <= flat && r > open[0] && r <= open[1]) return null; // the bed, see bedOf()
    if (spec.bordered && lod < 2 && c <= flat && r > high && r <= low) {
      const own = spec.bordered !== true && spec.bordered;
      if (near || own) return c === flat || r === high + 1 || r === low ? own || GLOSSY : near ? GLASS : BLIND;
      return c === flat ? TRIM : BLIND;
    }
    if (c <= flat && ((r > foot && r <= top) || (r > high && r <= low))) return near ? null : BLIND;
    return lod < 2 ? spec.skin(parts, r, c) : PAINT;
  });
  if (near && spec.more) body.net(spec.more(parts), () => PAINT);
  if (lod === 2) return; // the sides wait for the bumpers
  body.rail = spec.joints ? [arches[0].at(-1), ...backwards(joints[0]), ...rim, ...joints[1], arches[1].at(-1)] : rim;
  const told = levelOf(spec), height = (p) => told(p[0], p[1]);
  // Where the flare around a wheel is highest, seen from the hub, and where it ends. simple: at which angles this line gets a point.
  const arc = (i, name, turns) => {
    const line = spec.flares[i][name], far = (p) => { const [d, turn] = around(spec, i, p); return d / at(line, turn); };
    return [far, 1, turns.map((turn) => { const a = (turn * Math.PI) / 180, d = at(line, turn); return on([spec.axles[i] - (i ? -1 : 1) * Math.cos(a) * d, spec.r + Math.sin(a) * d]); })];
  };
  if (lod === 1) {
    const before = body.faces.length;
    body.side(PAINT, [...rim, ...joints[1], ...backwards(arches[1]), ...arches[0], ...backwards(joints[0])], [
      ...spec.waist.map(([v, ...places]) => [height, v, places.map((x) => on(Array.isArray(x) ? x : [x, v - spec.tilt * x]))]),
      ...(spec.flares ?? []).flatMap(({ simple }, i) => (simple ? [arc(i, 'crest', simple)] : [])),
    ]);
    if (spec.calm) {
      body.true = trueOf(on);
      for (const f of body.faces.slice(before)) f.round = true;
    }
    return;
  }
  // Doors, wings and the frames of the windows. Their lines get a point wherever the side folds.
  const folds = (list) => list.map((v) => (Array.isArray(v) ? v : [height, v])), post = (spec.post ?? []).map(on), cuts = folds(spec.bends), split = (list) => list.map((v) => {
    const [x, ...heights] = [v].flat();
    return [(p) => p[0], x, heights.map((y) => on([x, y]))];
  });
  const bent = (line) => line.flatMap((b, i) => {
    const a = line[i - 1] ?? b, h0 = height(a), h1 = height(b), more = spec.bends.filter((v) => (v - h0) * (v - h1) < 0).sort((p, q) => (p - q) * (h1 - h0));
    const place = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], find = (v, from = 0, to = 1) => { const t = (from + to) / 2; return to - from < 1e-5 ? t : (height(place(t)) - v) * (h1 - h0) < 0 ? find(v, t, to) : find(v, from, t); };
    return [...more.map((v) => place(spec.level ? find(v) : (v - h0) / (h1 - h0))), b];
  }).map(on);
  const [front, middle, last] = spec.doors.map(bent), behind = spec.behind.map(on), sill = spec.sill.map(on), [w0, w1] = windows;
  const above = spec.ends === undefined ? middle.length - 1 : middle.findIndex((p) => Math.abs(p[1] - spec.ends) < 1e-6), beside = middle.slice(0, above + 1); // the part of the gap beside the front door
  const last0 = w0.length - 1 - parts.step, roof = rim.slice(begin, head + 1), bow = (s) => post.map((p, i) => [...p, s * 0.001 * (i + 1) * (post.length - i)]), upper = [...roof, ...backwards(bow(1)), middle[0]], { framed, tip = 0, groove, flares } = spec; // bow: see cut()
  // Around a wheel the paint is cut where the flare ends, and inside of that where it is highest. Only what lies outside gets the other cuts. feet: at these x the
  // sill below a door is cut upright before, because each line may cross a part only twice. A door has none.
  const flared = (i, list, feet = []) => {
    if (!flares) return list;
    const [edge, crest] = ['edge', 'crest'].map((name) => {
      const [far, one, places] = arc(i, name, flares[i].turns[name]);
      return [far, one, within(places)];
    });
    const outside = (part) => part.every((p) => edge[0](p) > 0.98), round = (part) => !feet.length || part.some((p) => (p[0] - feet.at(-1)) * (i ? -1 : 1) > 1e-3);
    return [...feet.map((x) => [(p) => p[0], x]), [...edge, round], [...crest, (part) => round(part) && !outside(part)], ...list.map(([along, v, more = [], these = outside]) => [along, v, more, (part) => outside(part) && these(part)])];
  };
  // Where these cuts meet the lower edge of a door
  const feet = [0, 1].map((i) => (flares?.[i].feet ?? []).map((x) => { const a = middle.at(-1), b = [front, last][i].at(-1); return on([x, mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]))]); }));
  // The groove: its middle line goes from gap to gap. Between its ends an upper and a lower line leave it.
  const level = (p) => p[1] - groove.slope * p[0], grooves = [];
  if (groove) {
    const { lines: [high, deep, low], places: [a, b, c, d] } = groove, place = (v) => (x) => on([x, v + groove.slope * x]);
    const beside = (v) => (p) => (level(p) - at([[d - 0.2, 2 * deep - v], [d, deep], [c, v], [b, v], [a, deep], [a + 0.2, 2 * deep - v]], p[0])) * (v > deep ? 1 : -1);
    grooves.push([level, deep, within([a, b, c, d].map(place(deep)))]);
    for (const v of [high, low]) grooves.push([beside(v), 0, within([b, c].map(place(v))), (part) => part.every((p) => (level(p) - deep) * (v - deep) > -1e-6)]);
    grooves.inside = (part) => [high, low].every((v) => part.every((p) => beside(v)(p) < 1e-3));
  }
  const doors = [[...front.slice(tip), ...feet[0], ...backwards(beside), ...w0.slice(last0), w0[0], ...(tip ? [] : [corner[0]])], [...middle, ...feet[1], ...backwards(last), w1.at(-1), w1[0]]];
  const sides = body.faces.length;
  let long = 0; // where the pieces behind the front door begin
  doors.forEach((door, i) => { if (i) long = body.faces.length; body.side(PAINT, door, flared(i, [...grooves, ...(i ? cuts : cuts.slice(0, cuts.length - (spec.spare ?? 0)))]), grooves.inside); });
  const sail = (spec.sail ?? []).map(on), wing = [front[0], ...sail, ...front.slice(1), ...feet[0], ...middle.slice(above), ...sill, ...arches[0], ...backwards(joints[0]), ...rim.slice(0, begin)];
  body.side(PAINT, wing, flared(0, [...split(spec.splits[0]), ...folds(spec.wing ?? spec.bends)], flares?.[0].feet));
  const round = (spec.hind ?? spec.bends).map((v) => [height, v, (spec.round?.find(([h]) => h === v) ?? []).slice(1).map((x) => on([x, v - spec.tilt * x]))]); // the rear wing
  // A third window behind the rear door: the side around it is in three parts, before it, over and behind it, and below it.
  const w2 = windows[2], under = w2 && row(spec.third);
  if (w2) {
    body.side(PAINT, [...behind, rim[rear], w2[1], w2[0]], folds(spec.pillar));
    body.side(PAINT, [...rim.slice(rear, under + 1), w2.at(-1), ...backwards(w2.slice(1, -1))], folds(spec.pillar));
  }
  const tail = [middle.at(-1), ...feet[1], ...backwards(last), ...(w2 ? [w2[0], w2.at(-1), ...rim.slice(under)] : [...behind.slice(1), ...rim.slice(rear)]), ...(spec.hem ?? []).map(on), ...joints[1], ...backwards(arches[1]), sill[0]];
  body.side(PAINT, tail, flared(1, [...round, ...folds(spec.pillar), ...split(spec.splits[1])], flares?.[1].feet));
  if (spec.coupe) {
    // One long side without a gap: its light follows the body, as in the middle distance.
    body.true = trueOf(on);
    for (const f of body.faces.slice(long)) f.round = true;
  }
  body.side(PAINT, [...(framed ? roof : upper), ...backwards(w0.slice(1, last0 + (framed ? 0 : 1))), corner[1], corner[0]]);
  body.side(PAINT, framed ? [...rim.slice(head, rear + 1), ...backwards(w1.slice(1, w1.findIndex((p) => spot(p) === spot(behind.at(-1))) + 1))] : [middle[0], ...bow(-1), ...rim.slice(head, rear + 1), ...backwards(behind), ...backwards(w1)]);
  if (spec.look) {
    // All sides are lit as the curve of the body itself, not as the flat pieces that follow it
    body.true = spec.look;
    for (const f of body.faces.slice(sides)) f.round = true;
  }
  body.side(TRIM, corner);
  if (sail.length) body.side(TRIM, [front[0], ...sail, front[1]], folds(spec.wing));
  const lines = [
    ...(spec.coupe ? [front, middle, [front.at(-1), ...feet[0], middle.at(-1)], upper] : [front, middle, last, [front.at(-1), ...feet[0], middle[above]], [middle.at(-1), ...feet[1], last.at(-1)], ...(spec.eaves ? [...spec.eaves(parts), [rim[head], ...backwards(post), middle[0]], [...behind, rim[rear]]] : framed ? [] : [upper, rim.slice(head, rear + 1), [...behind, rim[rear]]])]), // the doors
    ...spec.seams(parts),
  ];
  body.gaps = lines.flatMap((line) => line.slice(1).map((p, i) => [line[i], p]));
}

// The bumpers, and what is dark behind and below them: the wheel arches and the floor. Both bumpers are told from below.
//   bend: the edge from the middle to the wheel (x, z), how far it looks ahead there and not aside, and where the upper edge goes into the
//   body (x, z). If they are not the same everywhere: how much the lower heights are those at the wheel, how high the upper edge is, and how far
//   the edge looks aside.
//   levels: a height, or how far below the upper edge, and how far the bumper steps back there, ahead and aside. Two numbers in place of one: at the end of the
//   car and at the wheel. A function in their place tells for each place of bend where the level lies. wheel(y): where it ends at the wheel. hole: the air intake or the place of the number plate, deep: so far it goes in
//   near by, own: near by its paint is whole, and the car cuts its opening itself, see mouth(). lamp: an indicator, own: the same for that, see socket().
//   joined: its upper edge is the first or last row of the ribbon and runs on over the joint to the wheel arch. So bend has as many points as both, and one more.
//   zip: the corners of that edge lie elsewhere than those of the line below it. Near by each of them meets the nearest one on the other line, not the one with the same number: pieces that run
//     aslant would be a dark crease. Where both lines go well together it is smoother without.
//   ledge: so far from the middle the bumper is a step below the tailgate: the paint between the last two levels has a light of its own, which runs on along the step.
//   fade: at its outer end that light runs on into the corner of the bumper, instead of ending there.
//   crease: the level where a step ends that runs along the whole bumper. Its paint has a light of its own, so its two edges stay sharp all the way.
//   lip: near by the lowest strip is black. It looks down, and as paint its edge caught the sky: a row of light dots.
//   groove: near by a dark line runs along this level, as along the gap of a door. The strip of paint right below it looks down: it has no shine, or it is a row of light dots.
//   black: the strip right below this level is black.
function bumpersOf(pen, { spec, lod, near, kept, on, rows, rim, foot, low, arches, joints, body }) {
  const dark = (pts, out) => {
    const real = pts.filter((p, k) => spot(p) !== spot(pts[(k + 1) % pts.length]));
    if (real.length > 2) pen.look(TRIM, real, out);
  };
  const across = (line, out) => line.slice(1).forEach((p, k) => dark([line[k], p, mirror(p), mirror(line[k])], out([line[k][0], line[k][1], 0])));
  const tips = spec.bumpers.map(({ end, wheel: stopAt, hole, lamp, joined, zip, ledge, fade, crease, lip, groove, black, bend, levels }, i) => {
    const step = fade ? (p) => (Math.abs(p[2]) < ledge - 0.02 ? 'ledge' : Math.abs(p[2]) < ledge + 0.02 ? 'end' : '') : 'ledge', next = fade && kept(bend)[1 + kept(bend).findIndex((p) => p[1] === ledge)]?.[1];
    const seam = joined && [...rows.at(i ? -1 : 0), ...joints[i], arches[i].at(-1)];
    const edge = bend.map(([x, z]) => [x, z]).sort((p, q) => p[0] - q[0]), points = kept(bend), all = kept(levels);
    const rise = all.map(([h, less, narrow], k) => points.map((point, j) => {
      if (h instanceof Function) return h(j);
      const [x, z, front, tx, tz, share = 0, upper = all.at(-1)[0], aside = 1 - front] = point.slice(0, -1);
      if (k === all.length - 1) return seam ? seam[j] : [tx, upper, tz];
      const both = (v, t = share) => (Array.isArray(v) ? mix(v[0], v[1], t) : v); // at the end of the car and at the wheel
      const y = h < 0 ? upper + h : both(h, lod === 2 && k === 0 ? 1 : share), stop = stopAt(y), px = x - end * both(less) * front;
      if (j === points.length - 1 || (px - stop) * end < 0) return [stop, y, at(edge, stop) - both(narrow, 1)];
      return [px, y, z - both(narrow) * aside - (z === hole?.z ? hole.narrow * clamp01((hole.high - y) / (hole.high - hole.low)) : 0)];
    }));
    if (near && groove) { const line = rise[all.findIndex(([h]) => h === groove)]; body.gaps.push(...line.slice(1).map((p, k) => [line[k], p])); }
    // Along some levels the paint folds sharply only in one part. There every corner decides once for the pieces all around it, or the light would have an edge across the
    // bumper that the bumper itself has not. Only near: in the simple shapes a level is too coarse for it.
    const cells = rise.slice(1).map((row, r) => row.slice(1).map((_, c) => spread([rise[r][c], rise[r][c + 1], row[c + 1], row[c]]))), turns = new Map();
    for (let r = 1; near && r < cells.length; r++) {
      const folds = cells[r].map((n, c) => (Math.min(Math.hypot(...n), Math.hypot(...cells[r - 1][c])) > 1e-5 ? dot(unit(n), unit(cells[r - 1][c])) : null)), real = folds.filter((v) => v !== null);
      if (real.every((v) => v < 0.4) || real.every((v) => v >= 0.4)) continue;
      rise[r].forEach((p, c) => {
        const own = [folds[c - 1], folds[c]].filter((v) => v !== null && v !== undefined), sharp = own.reduce((n, v) => n + v, 0) < 0.4 * own.length;
        if (sharp || own.some((v) => v < 0.4)) for (const q of [p, mirror(p)]) turns.set(spot(q), sharp ? 'fold' : 'end');
      });
    }
    // Seen from outside the pieces go up in front and down behind.
    const net = (part, what, sharp) => (end > 0 ? body.net(part, what, sharp) : body.net(backwards(part), (r, c) => what(part.length - r, c), sharp && ((r, c) => sharp(part.length - r, c))));
    const surface = (r, c) => {
      const y0 = rise[r - 1][0][1], y1 = rise[r][0][1], z = points[c][1];
      if (lod < 2 && hole && y0 >= hole.low && y1 <= hole.high && z <= hole.z) return near && hole.own ? PAINT : near && hole.deep ? null : hole.mat;
      if (near && lip && r === 1) return TRIM;
      if (near && groove && all[r][0] === groove) return SHADED;
      if (black && all[r][0] === black) return TRIM;
      return lod < 2 && lamp && !(near && lamp.own) && y1 === lamp.y && z === lamp.z ? BLINK : PAINT;
    };
    const folded = (r, c) => {
      if (crease && all[r][0] === crease) return 'crease';
      if (r === rise.length - 1 && (points[c][1] <= ledge || points[c][1] === next)) return step;
      const [under, over] = [r - 1, r].map((k) => rise[k].slice(c - 1, c + 1).flatMap((p) => [spot(p), spot(mirror(p))]));
      if (crease || ![...under, ...over].some((k) => turns.has(k))) return false;
      return (p) => { const k = spot(p), word = turns.get(k) ?? ''; return word === 'fold' && !under.includes(k) ? '' : word; };
    };
    const top = rise.length - 1, sew = near && zip;
    net(sew ? rise.slice(0, -1) : rise, surface, folded);
    if (sew) {
      const [a, b] = [rise[top - 1], rise[top]], gap = (p, q) => Math.hypot(...sub(p, q)), of = (c) => cells[top - 1][c - 1]; // of: which way a whole column looks
      // The shortest joins from the middle to the wheel, but no piece may turn over: it would lie on the wing. way[i][j]: the best way to join the first corners of both lines, and its last piece.
      const way = a.map(() => []);
      a.forEach((_, i) => b.forEach((_, j) => {
        const ways = [i && { last: way[i - 1][j], piece: [a[i - 1], b[j], a[i]], c: i }, j && { last: way[i][j - 1], piece: [a[i], b[j - 1], b[j]], c: j }].filter(Boolean); // c: the column of its edge
        for (const w of ways) w.long = w.last.long + gap(a[i], b[j]) + (dot(spread(w.piece), of(w.c)) < 0 ? 0 : 9);
        way[i][j] = ways.sort((v, w) => v.long - w.long)[0] ?? { long: 0 };
      }));
      const strip = [];
      for (let w = way.at(-1).at(-1); w.piece; w = w.last) strip.unshift(w);
      for (const { piece, c } of strip) {
        // A splinter looks anywhere. It gets the light of its whole column.
        const thin = Math.hypot(...spread(piece)) < 0.05 * Math.max(...piece.map((p, k) => gap(p, piece[(k + 1) % 3]))) ** 2;
        body.add(PAINT, end > 0 ? piece : turnOver(piece), null, folded(top, c), thin ? unit(of(c)).map((v) => -end * v) : null);
      }
    }
    if (near && hole?.deep) {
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
    const line = [...arches[i], ...backwards(tip)], axle = [spec.axles[i], spec.r, 0];
    const inside = i && spec.bed ? spec.bed.boxes + 0.01 : 0.42;
    // Under a bed they end at the boxes over the wheels.
    if (i && spec.bed) for (const s of [-1, 1]) line.slice(1).forEach((p, k) => dark([line[k], p, [p[0], p[1], inside], [line[k][0], line[k][1], inside]].map(([x, y, z]) => [x, y, s * z]), sub(axle, [line[k][0], line[k][1], 0])));
    else across(line, (p) => sub(axle, p));
    for (const s of [-1, 1]) dark(line.map(([x, y]) => [x, y, s * inside]), [0, 0, s]);
    dark([line[0], line.at(-1), mirror(line.at(-1)), mirror(line[0])].map(([x, y, z]) => [x, y, Math.sign(z) * 0.42]), [0, -1, 0]);
    return tip;
  });
  if (lod < 2) {
    dark([arches[0][0], arches[1][0], mirror(arches[1][0]), mirror(arches[0][0])], [0, -1, 0]);
    return;
  }
  // From far away the side is one piece above the lower edge of the windows and one below it, without wheel arches. shoulder: places on that edge, from the back on, where it follows the body.
  const shoulder = (spec.shoulder ?? []).map(on);
  body.side(PAINT, [...rim.slice(foot, low + 1), ...shoulder]);
  body.side(PAINT, [...rim.slice(low), ...backwards(tips[1]), ...tips[0], ...rim.slice(0, foot + 1), ...backwards(shoulder)]);
}

// The open bed of a pick-up, in the colour of the car: the back of the cabin, the sides, the floor, and the inner side of the tailgate.
//   bed: from and to which row of the ribbon it goes, how high its floor is, and the boxes over the wheels: how far from the middle they begin, and how high they are.
function bedOf(pen, { spec, lod, near, flat, on, high: high0, low, rows, row }) {
  const { from, to, floor, boxes, high } = spec.bed, [a, b] = [lod === 2 ? low : row(from), row(to)], down = (p, y = floor) => [p[0], y, p[2]];
  const plain = (pts) => pts.map((p) => [1, p[1]]), both = (pts, out) => { pen.look(PAINT, pts, out, plain(pts)); pen.look(PAINT, pts.map(mirror), mirror(out), plain(pts)); }; // without a dark line at the edges
  pen.name('inside');
  const edge = rows.slice(a, b + 1).map((r) => r[flat]);
  if (lod === 2) pen.look(PAINT, [edge[0], mirror(edge[0]), down(mirror(edge[0])), down(edge[0])], [-1, 0, 0], plain([edge[0], edge[0], down(edge[0]), down(edge[0])]));
  else for (let c = 1; c <= flat; c++) both([rows[a][c - 1], rows[a][c], down(rows[a][c]), down(rows[a][c - 1])], [-1, 0, 0]);
  // Where the boxes over the wheels stand, the sides end at them.
  const box = spec.arches[1], [x0, x1] = [box.at(-1)[0] - 0.09, box[0][0] + 0.03], cuts = lod === 2 ? [] : [x1, x0];
  const wall = [...edge, ...cuts.map((x) => { const i = edge.findIndex((p) => p[0] < x), [p, q] = [edge[i - 1], edge[i]]; return mix3(p, q, (x - p[0]) / (q[0] - p[0])); })].sort((p, q) => q[0] - p[0]);
  for (let i = 1; i < wall.length; i++) {
    const [p, q] = [wall[i - 1], wall[i]], m = (p[0] + q[0]) / 2, low = cuts.length && m > x0 && m < x1 ? high : floor;
    both([p, q, down(q, low), down(p, low)], [0, 0, -1]);
  }
  // Between the boxes the floor is narrower, or one would see it above the wheels.
  const parts = lod === 2 ? [[edge[0], edge.at(-1)]] : [[edge[0], wall.find((p) => p[0] === x1)], [[x1, 0, boxes], [x0, 0, boxes]], [wall.find((p) => p[0] === x0), edge.at(-1)]];
  for (const [p, q] of parts) { const piece = [p, q, mirror(q), mirror(p)].map((v) => down(v)); pen.look(PAINT, piece, [0, 1, 0], plain(piece)); }
  if (lod < 2) {
    const wide = edge[0][2] + 0.01;
    for (const s of [-1, 1]) pen.box(PAINT, x0, x1, floor, high, s > 0 ? boxes : -wide, s > 0 ? wide : -boxes, `xXY${s > 0 ? 'z' : 'Z'}`);
  }
  // The ribs of the floor
  if (near) for (let z = -0.45; z < 0.5; z += 0.15) pen.look(DULL, [[rows[b][0][0] + 0.02, floor + 0.004, z - 0.012], [rows[a][0][0] - 0.03, floor + 0.004, z - 0.012], [rows[a][0][0] - 0.03, floor + 0.004, z + 0.012], [rows[b][0][0] + 0.02, floor + 0.004, z + 0.012]], [0, 1, 0]);
  // Seen from the seats: the lining between the rear window and the sides, and below it
  if (near) {
    const rest = rows.slice(high0, low + 1).map((r) => add(r[flat], [0.03, 0, -0.004])), ends = [add(rest[0], [0, 0.012, 0]), ...rest], foot = [spec.cabin.floor[0][0], spec.cabin.shelf[1], ends.at(-1)[2]], line = [...ends, foot];
    const out = line.map(([, y]) => add(on([spec.cabin.shelf[0] + 0.012, y]), [0, 0, -0.008])), sheet = (pts) => { for (const s of [1, -1]) pen.look(INSIDE, pts.map(([x, y, z]) => [x, y, s * z]), [1, 0, -0.5 * s]); };
    for (let i = 1; i < line.length; i++) sheet([line[i - 1], out[i - 1], out[i], line[i]]);
    sheet([ends.at(-1), foot, [foot[0], foot[1], 0], [ends.at(-1)[0], rows[low][0][1], 0]]);
  }
  const last = rows.at(-1)[flat], sill = last[1], x = edge.at(-1)[0];
  if (near) both([[x, floor, 0], [x, floor, last[2]], [x, sill, last[2]], [x, sill, 0]], [1, 0, 0]);
  pen.name('gate');
  both([rows[b][0], ...rows[b].slice(1, flat + 1), [x, near ? sill : floor, last[2]], [x, near ? sill : floor, 0]], [1, 0, 0]);
  pen.name();
}

// The windows. Near by one looks through them: a ring of rubber, the glass a little deeper, and a lining around it.
//   windows, corner: the rings of the door windows, and the black corner that carries the mirror. panes: how far in front of the body the windows lie further away. They are cut so
//   that they follow a side that is very round, or the paint would come through. rubber: how wide it is, around windscreen and
//   rear window and at the doors. bar: the upright in the last window, if there is one. lined(place): is the lining needed there?
// tight: how far both corners of windscreen and rear window are round, at the paint and at the glass, for a car whose windows are nearly square there. bowed() makes them so: half of an outline, whose fourth place from either end is a corner.
export const bowed = (half, round) => half.flatMap((p, i) => {
  if (i !== 3 && i !== half.length - 4) return [p];
  const [a, b] = [half[i - 1], half[i + 1]].map((q) => add(p, unit(sub(q, p)), round));
  return [a, curve(a, p, b, 0.25), curve(a, p, b, 0.5), curve(a, p, b, 0.75), b];
});
function windowsOf(pen, { spec, lod, near, on, rows, foot, top, high, low, windows, step, corner, body, black, glass }) {
  // A ring inside another one, so far away from it
  const inset = (ring, wide, deep) => {
    const n = unit(spread(ring)), all = ring.length;
    return ring.map((p, i) => {
      const [a, b] = [unit(cross(n, sub(p, ring[(i + all - 1) % all]))), unit(cross(n, sub(ring[(i + 1) % all], p)))], m = unit(add(a, b));
      return add(add(p, m, wide / Math.max(0.5, dot(m, a))), n, -deep);
    });
  };
  // A window with a step is cut from its inner corner, or a piece of glass would lie outside
  const from = (ring, pts) => (step && ring === windows[0] ? [...pts.slice(-step), ...pts.slice(0, -step)] : pts);
  if (!near) {
    const { panes } = spec;
    for (const ring of windows) {
      const frame = lod === 1 && spec.framed;
      if (frame) black.add(TRIM, aside(ring, 0.017));
      if (panes) black.side(BLIND, aside(ring, panes[lod - 1]));
      else black.add(BLIND, from(ring, aside(frame ? inset(ring, spec.rubber[1], 0) : ring, frame ? 0.021 : 0.014)));
    }
    if (lod === 1) black.add(TRIM, aside(corner, (panes?.[0] ?? 0.014) + 0.002));
    return;
  }
  // The rubber along a ring. count: so many of its points get one, the rest is the mirror image.
  const gum = spec.gum ?? TRIM, rubber = (ring, count, wide, inner = inset(ring, wide, 0.007)) => {
    const all = ring.length, deep = ring.map((p) => add(p, body.way(p), -LINING));
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % all;
      black.add(gum, [ring[i], ring[j], inner[j], inner[i]]);
      black.add(gum, [inner[i], inner[j], deep[j], deep[i]]);
    }
    return inner;
  };
  // Windscreen and rear window, with round corners cut out of the last pieces of the ribbon
  for (const [i0, i1] of spec.bordered ? [[foot, top]] : [[foot, top], [high, low]]) {
    const a = rows[i0], b = rows[i1], edge = backwards(rows.slice(i0 + 1, i1).map((r) => r[3])), arc = (from, tip, to) => [curve(from, tip, to, 1 / 3), curve(from, tip, to, 2 / 3)];
    if (spec.tight) {
      // Its corners are nearly square, and its edges are curved: the glass reaches out to every place on them
      const all = (half) => [...half, ...backwards(half.slice(1, -1)).map(mirror)], square = [b[0], b[1], b[2], b[3], ...edge, a[3], a[2], a[1], a[0]], half = bowed(square, spec.tight[0]), n = half.length - 1;
      body.add(PAINT, [b[3], ...backwards(half.slice(3, 8))]);
      body.add(i0 === foot ? TRIM : PAINT, [a[3], ...backwards(half.slice(n - 7, n - 2))]); // below the windscreen all is black
      body.meet();
      const inner = rubber(all(half), n, spec.rubber[0], all(bowed(inset(all(square), spec.rubber[0], 0.007).slice(0, square.length), spec.tight[1])));
      for (let i = 0; i < 7; i++) glass.add(GLASS, [inner[i], inner[i + 1], inner[n - 1 - i], inner[n - i]]);
      glass.add(GLASS, inner.slice(7, n - 6));
      continue;
    }
    const arc0 = arc(b[2], b[3], edge[0]), arc1 = arc(edge.at(-1), a[3], a[2]);
    body.add(PAINT, [b[3], edge[0], ...backwards(arc0), b[2]]);
    body.add(PAINT, [a[3], a[2], ...backwards(arc1), edge.at(-1)]);
    body.meet();
    const half = [b[0], b[1], b[2], ...arc0, ...edge, ...arc1, a[2], a[1], a[0]], n = half.length - 1;
    const inner = rubber([...half, ...backwards(half.slice(1, -1)).map(mirror)], n, spec.rubber[0]);
    if (!spec.vault) {
      for (let i = 0; i < 5; i++) glass.add(GLASS, [inner[i], inner[i + 1], inner[n - 1 - i], inner[n - i]]); // from the middle to the straight edge
      continue;
    }
    // Row by row down the glass: its middle, its fold and its edge, a little deeper than the body like the rest of it
    const way = unit([...spread([a[0], a[2], b[2], b[0]]).slice(0, 2), 0]), deep = backwards(rows.slice(i0 + 1, i1)).map((r) => r.slice(0, 3).map((p) => add(p, way, way[1] > 0 ? -0.007 : 0.007))), many = deep.length;
    const net = [inner.slice(0, 3), ...deep, [inner[n], inner[n - 1], inner[n - 2]]];
    for (let r = 1; r < net.length; r++) for (const c of [1, 2]) glass.add(GLASS, [net[r - 1][c - 1], net[r - 1][c], net[r][c], net[r][c - 1]]);
    for (let r = 1; r < many; r++) glass.add(GLASS, [deep[r - 1][2], inner[4 + r], inner[5 + r], deep[r][2]]);
    for (const ring of [[deep[0][2], inner[2], inner[3], inner[4], inner[5]], [deep.at(-1)[2], inner[4 + many], inner[5 + many], inner[6 + many], inner[7 + many]]]) glass.add(GLASS, ring);
  }
  for (const ring of windows) {
    const pane = from(ring, rubber(ring, ring.length, spec.rubber[1]));
    if (!spec.tight) { glass.add(GLASS, pane); continue; }
    // A side window that is curved from below to above: one piece above the other
    const ys = pane.map((p) => p[1]), low = Math.min(...ys), many = Math.ceil((Math.max(...ys) - low) / 0.06);
    let rest = [pane];
    for (let i = 1; i < many; i++) rest = [...rest.slice(0, -1), ...cut(rest.at(-1), (p) => p[1], low + (i * (Math.max(...ys) - low)) / many)];
    for (const part of rest) glass.side(GLASS, part);
  }
  if (spec.bar) {
    const [a, b, c, d] = spec.bar, many = spec.tight ? 6 : 1, place = (p, q, i) => p.map((v, k) => mix(v, q[k], i / many));
    for (let i = 0; i < many; i++) black.add(TRIM, (many > 1 ? [place(a, d, i), place(b, c, i), place(b, c, i + 1), place(a, d, i + 1)] : spec.bar).map(([x, y, deep = 0]) => add(on([x, y]), [0, 0, -deep])));
  }
  for (const { mat, pts, to } of body.faces) {
    if (mat === GLASS || !pts.every(spec.lined)) continue;
    const inner = pts.map((p) => add(p, body.way(p), -LINING)), dirs = pts.map((p) => body.way(p, to).map((v) => -v)), all = pts.map((_, i) => i);
    // Where a piece is narrower than the lining is deep, parts of it turn over. Its neighbours meet there, and it is left out.
    const parts = all.slice(2).map((i) => [0, i - 1, i]), good = parts.filter(([a, b, c]) => dot(cross(sub(inner[b], inner[a]), sub(inner[c], inner[a])), add(add(dirs[a], dirs[b]), dirs[c])) < 0);
    for (const part of good.length === parts.length ? [all] : good) pen.face(spec.lining ?? INSIDE, turnOver(part.map((i) => inner[i])), turnOver(part.map((i) => dirs[i])));
  }
}

// Lamps, plates, strips, handles and mirrors. Every car has its own, see outside(pen, parts, tools) in its table.
function outsideOf(pen, parts) {
  const { spec, near, on, body, black, glass } = parts;
  pen.ends = [...body.faces, ...glass.faces].flatMap(({ pts }) => pts.slice(2).map((p, i) => [pts[0], pts[i + 1], p])).filter((t) => Math.abs(t[0][0]) > 1);
  pen.sheets = {};
  // What lies on the body at one end: places are [z, y]. Four of them are drawn as two triangles. Over a fold of the body the line between these should lie on the fold: it
  // runs from the first place to the third, but where the places have to be turned round (in front those that begin at the lower inner corner) from the last to the second.
  const lay = (end, mat, ring, out, uv = null) => {
    let pts = ring.map(([z, y]) => [skinX(pen, spec, end, z, y) + end * out, y, z]);
    if (dot(spread(pts), [end, 0, 0]) < 0) [pts, uv] = [backwards(pts), uv && backwards(uv)];
    black.add(mat, pts, uv);
  };
  // A number plate at one end, h: half its height. back: how much further back its lower edge is. w: half its width. All plates are blank, see carPaint().
  const plate = (end, x, y, h, back = 0, w = 0.25) => {
    const p = [[end * (x - back), y - h, -w], [end * (x - back), y - h, w], [end * x, y + h, w], [end * x, y + h, -w]];
    pen.look(PLATE, p, [end, 0, 0]);
    if (near && !back) pen.box(TRIM, end * (x - 0.007) - 0.006, end * (x - 0.007) + 0.006, y - h - 0.004, y + h + 0.004, -w - 0.004, w + 0.004);
    if (!near || !back) return;
    const frame = p.map(([px, py, pz], i) => [px - end * 0.004, py + (i < 2 ? -0.004 : 0.004), pz * 1.016]);
    for (const way of [end, -end]) pen.look(TRIM, frame.map((q, i) => (way !== end && i < 2 ? add(q, [way, 0, 0], 0.001) : q)), [way, 0, 0]);
  };
  // A number plate that is one thin sheet without a frame. x: how far out its face is, at its lower and at its upper edge. free: one also sees its back
  const sheet = (end, x, y, h, free = false, w = 0.25) => {
    const ring = (deep) => [[0, -w], [0, w], [1, w], [1, -w]].map(([up, z]) => [end * (x[up] - deep), y + (up ? h : -h), z]), face = ring(0), back = ring(0.004);
    pen.look(PLATE, face, [end, 0, 0]);
    if (!near) return;
    // Its thin edges are plain black: with the shine of the plate they are rows of light dots from a few metres away
    face.forEach((p, i) => { const j = (i + 1) % 4; pen.look(MATT, [p, face[j], back[j], back[i]], [[0, -1, 0], [0, 0, 1], [0, 1, 0], [0, 0, -1]][i]); });
    if (free) pen.look(PLATE, back, [-end, 0, 0]);
  };
  // On the sides: places are [x, y]. A piece that stands out has walls all around. soft: they are lit nearly like the door, the lower one a little darker. Otherwise the edge of a slim moulding,
  // which looks up at the sky, is a row of bright dots from a few metres away.
  const lump = (mat, ring, out, soft = false) => {
    const cover = aside(ring.map(on), out), foot = aside(ring.map(on), -0.003);
    black.add(mat, cover);
    if (!near) return;
    const [right, left] = black.faces.slice(-2);
    for (let i = 0; i < ring.length; i++) {
      black.add(mat, [foot[i], foot[(i + 1) % ring.length], cover[(i + 1) % ring.length], cover[i]], null, soft);
      if (soft) black.faces.slice(-2).forEach((f, k) => { f.to = unit(add([right, left][k].to, f.to, f.to[1] < 0 ? 0.15 : 0.06)); });
    }
  };
  // The mirrors at the front doors. rings: their shape, see Pen.pod. arm: from the door to the mirror. tall: half the height of the glass.
  // sweep: how much further back they are at the outer end, on one metre. foot: what the arm is made of.
  const mirrors = (z, rings, [from, to], mat = TRIM, tall = 0.033, sweep = 0, foot = mat) => {
    pen.name('mirror', from);
    const [[x, y]] = rings, [h, w] = [2, 3].map((k) => Math.max(...rings.map((r) => r[k])));
    for (const s of [-1, 1]) {
      if (!near) {
        pen.box(mat, x + 0.005, Math.min(x + 0.105, rings.at(-1)[0] - 0.005), y - h + 0.001, y + h - 0.001, s * z - w + 0.002, s * z + w - 0.002);
        continue;
      }
      pen.pod(mat, s * z, rings, 16, 0.6, s * sweep);
      pen.look(GLOSSY, block(0.03 - w, w - 0.03, -tall, tall).map(([dz, dy]) => [x - 0.003 - s * sweep * dz, y + dy, s * z + dz]), [-1, 0, 0]);
      pen.tube(foot, [from[0], from[1], s * from[2]], [to[0], to[1], s * to[2]], 0.026, 0.02, 5);
    }
  };
  spec.outside(pen, parts, { lay, plate, sheet, lump, mirrors });
}

// Small things that several cars have.
const rod = (pen, a, b, r = 0.007, r1 = r) => pen.tube(TRIM, a, b, r, r1, 4);
// Two wipers. places: where they turn, as a share of the row "foot" of the ribbon, where the glass begins. blade: how far away from there it begins
// and ends. up: how high it rests, 0 at that row, 1 at the next one.
function wipers(pen, { spec, ribbon, foot }, places, blade = [0.04, 0.76], up = 1) {
  const rest = ribbon[foot].map((v, i) => mix(v, ribbon[foot + 1][i], up)), bow = bowOf(spec, rest[0]);
  for (const a of places) {
    const root = onRibbon(ribbon[foot], a, bow), [end, tip] = blade.map((v) => add(onRibbon(rest, a - v, bow), [0.01, 0.012, 0]));
    pen.name('wiper', Object.assign(root, { end, tip })); // for carparts.js also where the blade begins and ends
    rod(pen, add(root, [0.01, 0, 0]), add(mix3(tip, end, 0.45), [0.01, 0.012, 0]));
    rod(pen, tip, end);
  }
  pen.name();
}
// The flap for the petrol: its outline (x, y), its middle, how far that is from the edge, and on which side it is, 1 right, -1 left.
//   round: where the wing is round, the flap is lit like the wing so far around each corner. Otherwise each of its pieces would be lit for itself.
function petrol(pen, { on }, ring, centre, far, side = -1, round = 0) {
  const place = ([x, y]) => [x, y, side * (on([x, y])[2] + 0.003)];
  const lit = ([x, y]) => unit([on([x - round, y])[2] - on([x + round, y])[2], on([x, y - round])[2] - on([x, y + round])[2], side * 2 * round]);
  pen.name('flap', { ring, centre, side });
  ring.forEach((p, i) => {
    const piece = [p, ring[(i + 1) % ring.length], centre], seen = side > 0 ? piece : backwards(piece);
    pen.face(PAINT, seen.map(place), round ? seen.map(lit) : null, seen.map((q) => [q === centre ? far : 0, 0.8]));
  });
  pen.name();
}

// Where the paint of the right side really lies. Its pieces are flat, so that is not exactly where the table says.
const paintOf = (body) => {
  const pieces = body.faces.filter(({ mat, pts }) => mat === PAINT && pts[0][2] > 0).flatMap(({ pts }) => pts.slice(2).map((p, i) => [pts[0], pts[i + 1], p]));
  return ([x, y]) => [x, y, Math.max(...pieces.map(([a, b, c]) => {
    const [bx, by, cx, cy, px, py] = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], x - a[0], y - a[1]], u = (px * cy - cx * py) / (bx * cy - cx * by), v = (bx * py - px * by) / (bx * cy - cx * by);
    return u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6 ? a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]) : 0;
  }))];
};

// The handles of newer cars: a bar over a round bowl, both in the colour of the car. The upper half of the bowl looks down, the lower half looks up. A dark line around the bar.
function grips(pen, { on, body, black }, lump, places) {
  const door = paintOf(body);
  for (const [x, y] of places) {
    const bar = (more) => [[x - 0.119, y - 0.007 - more], [x + 0.106, y - 0.011 - more], [x + 0.106 + more, y + 0.004], [x + 0.106, y + 0.018 + more], [x - 0.119, y + 0.022 + more], [x - 0.119 - more, y + 0.008]];
    black.add(TRIM, aside(bar(0.005).map(door), 0.002));
    lump(PAINT, bar(0).filter((_, i) => i % 3 !== 2), 0.022 + door([x, y])[2] - on([x, y])[2]);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
      const rim = [i, i + 1].map((k) => (k * Math.PI) / 4).map((t) => [...door([x + Math.cos(t) * 0.052, y + Math.sin(t) * 0.055]), Math.cos(t) * -0.75, Math.sin(t) * -0.75, 0.66]), piece = [...rim, [...door([x, y]), 0, 0, 1]];
      if (s < 0) piece.reverse();
      pen.face(PAINT, piece.map(([px, py, pz]) => [px, py, s * (pz + 0.004)]), piece.map(([,,, nx, ny, nz]) => [nx, ny, s * nz]), piece.map(([, py]) => [9, py]));
    }
  }
}

// Simple alloy wheels: spokes, dark between them, and four bolts. Those of the left side are the same part, so they are turned, not mirrored.
//   r: the wheel with its tyre. hub, rim: how far from the middle the spokes begin and end. inner, outer: from which angle to which one each of them goes there. bolts: how far out they are.
function spokes({ r, count, hub, rim, inner, outer, bolts }) {
  return ({ band, disc, piece, side }) => {
    const metal = (ring, mat = RIM) => piece(mat, ring.map(([rad, turn, off = 0.9]) => { const t = (turn * Math.PI) / 180; return [rad / r, side > 0 ? t : Math.PI - t, off]; }));
    band(RIM, 0.69, 0.92, 0.655, 1);
    band(RIM, 0.655, 1, 0.61, 0.9);
    disc(TRIM, 0.61, 0.52);
    const step = 360 / count, middle = hub - 0.012;
    for (let i = 0; i < count; i++) {
      const a = i * step;
      metal([[hub, a + inner[0]], [rim, a + outer[0]], [rim, a + outer[1]], [hub, a + inner[1]]]);
      metal([[middle, a], [hub, a + inner[0]], [hub, a + inner[1]], [middle, a + step]]);
    }
    metal(Array.from({ length: count }, (_, i) => [middle, i * step]));
    for (let i = 0; i < 4; i++) metal([0, 90, 180, 270].map((t) => { const [u, v] = [bolts + 0.01 * Math.cos((t * Math.PI) / 180), 0.01 * Math.sin((t * Math.PI) / 180)]; return [Math.hypot(u, v), 65 + i * 90 + (Math.atan2(v, u) * 180) / Math.PI, 0.93]; }), TRIM);
    metal(Array.from({ length: 8 }, (_, i) => [0.022, i * 45, 0.94]), CHROME);
  };
}

// Handles that are a flap in an oval bowl: one reaches below it. The bowl is dark, the flap has the colour of the car.
function flaps(pen, { on, body, black }, lump, places, long = 0.083) {
  const door = paintOf(body), oval = (x, y, a, b, from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n).map((t) => [x + Math.cos(t) * a, y + Math.sin(t) * b]);
  for (const [x, y] of places) {
    black.add(TRIM, aside(oval(x, y, long, 0.043, 0, Math.PI * 1.8, 9).map(door), 0.002));
    lump(PAINT, oval(x, y - 0.008, long - 0.004, 0.045, 0, Math.PI, 6), 0.012 + door([x, y])[2] - on([x, y])[2]);
  }
}

// Shapes that several cars put on their ends with lay(), so far in front of the body: places are [z, y].
function drawing(lay, out) {
  const round = (z, y, a, b, n) => Array.from({ length: n }, (_, i) => [z + Math.cos((i / n) * Math.PI * 2) * a, y + Math.sin((i / n) * Math.PI * 2) * b]);
  // What lies over a fold of the body is cut there, or the body comes through it. zs: at a distance z from the middle, or along a line between two places. ys: at a height y.
  const beside = ([z0, y0], [z1, y1]) => ([z, y]) => ((z1 - z0) * (y - y0) - (y1 - y0) * (z - z0)) / Math.hypot(z1 - z0, y1 - y0);
  const bent = (end, mat, ring, zs, ys = [], far = out, uv = null) => {
    let parts = [ring];
    for (const [along, v] of [...zs.map((z) => (Array.isArray(z) ? [beside(...z), 0] : [(p) => p[0], z])), ...ys.map((y) => [(p) => p[1], y])]) parts = parts.flatMap((part) => cut(part, along, v));
    for (const part of parts) lay(end, mat, part, far, uv && part.map(uv));
  };
  // A slim bar along a line, told by its lower edge
  const bar = (mat, line, wide, far) => line.slice(1).forEach(([z, y], i) => lay(1, mat, [line[i], [z, y], [z, y + wide], [line[i][0], line[i][1] + wide]], far));
  // Half of an oval badge, its rim and its field
  const badge = (end, y, far, folds = end < 0 ? [0.985, 1.036] : []) => {
    const half = (a, b) => [[0, y - b], ...[-60, -30, 0, 30, 60].map((t) => (t * Math.PI) / 180).map((t) => [Math.cos(t) * a, y + Math.sin(t) * b]), [0, y + b]];
    bent(end, DULL, half(0.066, 0.05), [], folds, far);
    bent(end, CHROME, half(0.053, 0.038), [], folds, far + 0.002);
  };
  return { round, bent, bar, badge };
}

// The spoiler: the roof goes on over the rear window to a thin edge, dark below, or of another surface. At its ends it comes down to the window like a visor.
//   lid: the row of the ribbon where it begins. lines: its rear edge from the middle to the end, and where its lower side meets the tailgate.
function spoiler(black, near, lid, lines, below = TRIM) {
  const along = (z) => { const i = Math.max(1, lid.findIndex((p) => p[2] >= z)); return mix3(lid[i - 1], lid[i], (z - lid[i - 1][2]) / (lid[i][2] - lid[i - 1][2])); };
  const [edge, foot] = lines.map((line) => line.map((p) => add(p, [0, 0.003, 0]))), end = edge.at(-1), corner = lid[near ? 3 : 2];
  const over = near ? [[along(0), edge[0], edge[1], along(0.25)], [along(0.25), edge[1], edge[2], along(0.45)], [along(0.45), edge[2], corner], [corner, edge[2], edge[3]], [corner, edge[3], end]] : [[along(0), edge[0], edge[2], corner], [corner, edge[2], end]];
  const under = near ? [[edge[0], foot[0], foot[1], edge[1]], [edge[1], foot[1], foot[2], edge[2]], [edge[2], foot[2], end, edge[3]]] : [[edge[0], foot[0], end, edge[2]]];
  for (const [mat, rings] of [[PAINT, over], [below, under]]) for (const ring of rings) black.add(mat, ring);
}

// The rear window of a car whose frame there has the colour of the car: round corners, and a dark edge all around. Places on its net are [row, column], also
// between two of them.
function rearGlass({ black, rows, high, low }) {
  const n = low - high - 2, net = ([a, b]) => {
    const i = Math.min(n - 1, Math.floor(a)), j = Math.min(1, Math.floor(b)), [p, q] = [i, i + 1].map((k) => mix3(rows[high + 1 + k][j], rows[high + 1 + k][j + 1], b - j));
    return mix3(p, q, a - i);
  };
  const ring = [[0, 0], [0, 1], [0, 1.7], [0.12, 1.92], [0.4, 2], ...Array.from({ length: n - 1 }, (_, i) => [i + 1, 2]), [n - 0.35, 2], [n - 0.1, 1.93], [n, 1.75], [n, 1], [n, 0]];
  const inner = ring.map(([a, b]) => [Math.min(n - 0.1, Math.max(0.1, a)), Math.min(1.94, b * 0.985)]);
  // The outer edge lies on that of the glass, the rest 3 mm behind it. Only the corners stand out all over.
  const piece = (mat, places) => {
    const pts = places.map(net), way = unit(spread(pts)), back = way[0] < 0 ? 1 : -1, out = pts.map((p, k) => add(p, way, back * (mat === TRIM && (places[k][1] === 2 || places[k][0] % n === 0) ? 0 : 0.003)));
    black.add(mat, back > 0 ? out : backwards(out));
  };
  ring.slice(1).forEach((p, i) => piece(TRIM, [ring[i], p, inner[i + 1], inner[i]]));
  for (const [i, corner] of [[2, [0, 2]], [ring.length - 6, [n, 2]]]) piece(PAINT, [ring[i], ring[i + 1], ring[i + 2], corner]);
}

// The floor, the lining of the doors, the wall and the shelf behind the seats. Over the rear wheels the floor is higher.
//   wall(x): at which height the doors are as far apart as the lining. floor: where it begins and how high it is. shelf: its front edge and its height.
function roomOf(pen, { spec, on }, lining = INSIDE, ground = INSIDE, soft = SEAT) {
  const { wall: side, floor: steps, shelf } = spec.cabin, belt = (x) => at(spec.belt, x) + 0.012, wall = (x) => on([x, side(x)])[2] - 0.055, [[end, high], [step]] = steps;
  for (let i = 1; i < steps.length; i++) {
    const [a, floor] = steps[i - 1], b = steps[i][0], za = wall(a), zb = wall(b);
    pen.name('wall');
    for (const s of [-1, 1]) {
      pen.look(lining, [[a, floor, s * za], [b, floor, s * zb], [b, belt(b), s * zb], [a, belt(a), s * za]], [0, 0, -s]);
      pen.look(lining, [[a, belt(a), s * za], [b, belt(b), s * zb], [b, belt(b), s * (zb + 0.042)], [a, belt(a), s * (za + 0.042)]], [0, 1, 0]);
    }
    pen.name(i === 1 ? 'raised' : 'inside');
    pen.look(ground, [[a, floor, -za], [b, floor, -zb], [b, floor, zb], [a, floor, za]], [0, 1, 0]);
  }
  pen.name('back').box(lining, end - 0.02, end, high, belt(end), -wall(end), wall(end), 'X');
  pen.name('raised').box(ground, step - 0.02, step, steps.at(-1)[1], high, -wall(step), wall(step), 'X');
  pen.name('inside').box(soft, end, shelf[0], shelf[1] - 0.01, shelf[1], -wall(end), wall(end), 'XY');
  return { belt, wall, floor: steps.at(-1)[1] };
}
// From the dashboard, whose top ends at (x, y), to the lower edge of the windscreen, or from the shelf at the back to that of the rear window. row: where the glass begins.
function ledge(pen, { rows, foot, body }, mat, x, y, row = foot) {
  const sill = rows[row].map((p) => add(p, body.way(p), -LINING));
  for (let i = 1; i < sill.length; i++) {
    const a = sill[i - 1], b = sill[i];
    for (const s of [-1, 1]) pen.look(mat, [[x, y, s * a[2]], [x, y, s * b[2]], [b[0], b[1], s * b[2]], [a[0], a[1], s * a[2]]], [row === foot ? -1 : 1, 1, 0]);
  }
}

// What a car has inside: the room, the dashboard, the seats, the driver.
//   bench: where the rear seat stands, or null without one, and the height of its back. dash: the upper rear edge of the dashboard. wheel, hips, head: how high they are. mirror: the one in the middle (x, y).
function insideOf(pen, parts) {
  const { spec } = parts, { seat: sx, seatZ: sz, cabin: { bench, dash: [dx, dy], wheel: hubY, hips, head, mirror: [mx, my] } } = spec, { wall, floor: ground } = roomOf(pen, parts), z = wall(dx + 0.03), hub = [sx + 0.42, hubY, sz];
  pen.box(DASH, dx, dx + 0.23, dy - 0.192, dy, -z, z, 'xY');
  pen.box(INSIDE, dx + 0.05, dx + 0.23, ground, dy - 0.192, -z, z, 'x');
  pen.box(GLOSSY, dx - 0.01, dx, dy - 0.152, dy - 0.042, -0.12, 0.12, 'x');
  pen.box(DASH, dx - 0.03, dx + 0.11, dy - 0.072, dy + 0.053, sz - 0.17, sz + 0.17, 'xXYyzZ'); // the instruments
  pen.box(GLOSSY, dx - 0.034, dx - 0.03, dy - 0.057, dy + 0.04, sz - 0.15, sz + 0.15, 'x');
  ledge(pen, parts, DASH, dx + 0.23, dy);
  for (const s of [-1, 1]) seat(pen, sx, ground, bench[1] - 0.01, s * sz, 0.46);
  if (bench[0] !== null) seat(pen, bench[0], ground, bench[1], 0, wall(bench[0]) * 2 - 0.1, 0.34);
  steeringWheel(pen, hub, 0.175);
  driver(pen, sx + 0.02, hips, head, sz, hub);
  pen.box(TRIM, mx - 0.015, mx + 0.015, my - 0.025, my + 0.025, -0.085, 0.085);
  pen.name();
}

// A whole car from its table.
export function known(pen, spec, lod) {
  const parts = frameOf(spec, lod);
  pen.bowls = spec.bowls;
  panelsOf(parts);
  pen.name('under');
  bumpersOf(pen, parts);
  pen.name();
  // From far away there are no wheel arches, so the wheels stand a little further out.
  for (const [i, x] of spec.axles.entries()) for (const s of [-1, 1]) wheel(pen, lod, x, s * (spec.track[i] + (lod === 2 ? 0.0425 : 0)), spec.r, spec.tyre, s, i === 0, spec.cap, 32);
  if (spec.whole && lod === 0) parts.body.turn();
  parts.body.meet();
  windowsOf(pen, parts);
  outsideOf(pen, parts);
  if (spec.bed) bedOf(pen, parts);
  pen.name('body');
  parts.body.draw(pen);
  pen.name();
  for (const list of [parts.black, parts.glass]) list.draw(pen);
  if (lod > 0) return parts;
  spec.small(pen, parts);
  (spec.inside ?? insideOf)(pen, parts);
  return parts;
}

// ---------- the Perodua Kancil ----------

// The first Kancil, built from 1994 to 1997. Length, width, height, wheelbase and tyres are those of Perodua, all other places were
// measured on photos of real cars, see docs/handover/kancil.md.
const KANCIL = {
  bowls: [[1.535, 0.632, 0.485, 0.111, 0.0665]],
  len: 3.365, wide: 1.405, r: 0.261, tyre: 0.155, axles: [1.07, -1.21], track: [0.5975, 0.5975],
  // The driver, and the lower edge of the windows
  seat: -0.1, seatZ: 0.32, belt: [[-1.4, 0.91], [-0.5, 0.905], [-0.12, 0.892], [0.654, 0.88]],
  width: [[-1.45, 0.676], [-1.2, 0.694], [-0.8, 0.7], [-0.3, 0.7025], [0.3, 0.7025], [0.8, 0.699], [1.1, 0.69], [1.3, 0.672], [1.42, 0.642]],
  lean: [[0.24, 0.95], [0.305, 0.967], [0.36, 0.978], [0.46, 0.992], [0.536, 0.9985], [0.605, 1], [0.72, 0.988], [0.81, 0.97], [0.885, 0.9495], [1.35, 0.783]],
  tilt: 0, pinch: () => 0, bow: 2,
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
  rows: { begin: 0.8, foot: 0.8, top: 0.21, head: -0.29, rear: -1, high: -1.32, low: -1.546 }, whole: true,
  bends: [0.36, 0.46, 0.536, 0.605, 0.72, 0.81, 0.885], pillar: [], waist: [[0.605], [0.885]], splits: [[1.07], []],
  doors: [[[0.654, 0.88], [0.662, 0.605], [0.663, 0.305]], [[-0.276, 0.8955], [-0.276, 0.305]], [[-1.178, 0.91], [-1.1, 0.589], [-0.988, 0.536], [-0.921, 0.46], [-0.878, 0.353], [-0.856, 0.305]]],
  behind: [[-1.178, 0.91], [-1.117, 1.094], [-1.069, 1.236], [-1.035, 1.311]], sill: [[-0.276, 0.2412]],
  arches: [
    [[0.735, 0.25, 1], [0.7496, 0.3627, 0], [0.7956, 0.4606, 1], [0.8638, 0.5352, 0], [0.9554, 0.588, 1], [1.07, 0.609, 1], [1.1735, 0.592, 0], [1.2636, 0.545, 1]],
    [[-0.891, 0.237, 1], [-0.893, 0.305, 0], [-0.905, 0.36, 0], [-0.959, 0.46, 1], [-1.037, 0.53, 0], [-1.1, 0.5615, 1], [-1.144, 0.564, 0], [-1.374, 0.564, 1], [-1.403, 0.545, 1]],
  ],
  opens: { bonnet: [[0.885, 3], [1.569]], lid: [[-1.293, 6], [-1.573, 2], [-1.6]], hatch: true },
  windows: [
    [[0.513, 0.8825, 2], [0.494, 1, 1], [0.36, 1.097, 0], [0.241, 1.18, 1], [0.145, 1.241, 0], [0.073, 1.264, 2], [-0.084, 1.279, 0], [-0.256, 1.288, 2], [-0.216, 0.8945, 2]],
    [[-0.334, 0.898, 2], [-0.341, 1.294, 2], [-1.014, 1.29, 2], [-1.132, 0.91, 2]],
  ],
  corner: [[0.654, 0.88], [0.604, 0.959], [0.494, 1], [0.513, 0.8825]], rubber: [0.022, 0.013], bar: [[-0.87, 0.907], [-0.854, 0.907], [-0.857, 1.2905], [-0.885, 1.2905]],
  lined: ([x, y]) => x <= 0.81 && y >= 0.879,
  bumpers: [
    {
      end: 1, wheel: (y) => 1.07 + 0.335 * Math.sqrt(1 - ((y - 0.261) / 0.348) ** 2), hole: { z: 0.374, low: 0.32, high: 0.482, narrow: 0.048, own: true, mat: TRIM }, lamp: { z: 0.585, y: 0.482, own: true },
      bend: [
        [1.6825, 0, 1, 1.575, 0, 2], [1.679, 0.19, 1, 1.565, 0.19, 0], [1.668, 0.374, 1, 1.54, 0.37, 1], [1.664, 0.433, 1, 1.53, 0.42, 1], [1.634, 0.585, 0.85, 1.475, 0.56, 2],
        [1.598, 0.632, 0.6, 1.45, 0.6, 0], [1.535, 0.662, 0.3, 1.42, 0.625, 1], [1.45, 0.676, 0.1, 1.38, 0.635, 0], [1.24, 0.683, 0, 1.25, 0.672, 2],
      ],
      levels: [[0.25, 0.085, 0.033, 2], [0.32, 0.063, 0.016, 1], [0.36, 0.032, 0.008, 0], [0.428, 0, 0, 1], [0.482, 0, 0, 2], [0.505, 0.003, 0.001, 0], [0.535, 0.036, 0.007, 0], [0.552, 0.1, 0.02, 2]],
    },
    {
      end: -1, wheel: (y) => -1.21 - 0.3435 * Math.sqrt(1 - ((y - 0.261) / 0.3435) ** 2), hole: { z: 0.34, low: 0.325, high: 0.462, narrow: 0, deep: 0.02, mat: PAINT },
      bend: [
        [-1.6825, 0, 1, -1.585, 0, 2], [-1.67, 0.34, 1, -1.56, 0.34, 0], [-1.655, 0.48, 0.95, -1.545, 0.46, 1], [-1.62, 0.585, 0.8, -1.51, 0.565, 2],
        [-1.565, 0.643, 0.5, -1.46, 0.61, 0], [-1.49, 0.671, 0.15, -1.42, 0.63, 0], [-1.38, 0.683, 0, -1.4, 0.674, 2],
      ],
      levels: [[0.265, 0.07, 0.03, 2], [0.325, 0.032, 0.012, 1], [0.4, 0, 0, 1], [0.462, 0, 0, 0], [0.505, 0.003, 0.001, 2], [0.535, 0.034, 0.007, 0], [0.552, 0.1, 0.02, 2]],
    },
  ],
  cabin: { wall: () => 0.885, floor: [[-1.4, 0.62], [-0.86, 0.33], [0.1, 0.33], [0.73, 0.33]], shelf: [-1.12, 0.87], bench: [-0.9, 0.9], dash: [0.47, 0.872], wheel: 0.85, hips: 0.59, head: 1.18, mirror: [0.24, 1.225] },
  skin: ({ rows, foot, low, flat }, r, c) => {
    const y = (rows[r - 1][0][1] + rows[r][0][1]) / 2;
    if (c <= flat && r === foot) return TRIM;
    if (c >= flat && r > low && y > 0.605 && y < 0.81) return y > 0.72 ? BLINK : TAIL;
    return PAINT;
  },
  seams: ({ rows, rim, row }) => [rim.slice(row(-1.293), row(-1.573) + 1), rows.slice(2, row(0.885) + 1).map((r) => r[3]), rows[1].slice(0, 3)], // tailgate and bonnet
  // The cap of the wheels: a lip, a ring with slots that lean, and the middle that bulges a little
  cap: ({ band, disc, slots }) => {
    band(RIM, 0.66, 0.92, 0.62, 1);
    band(RIM, 0.62, 1, 0.55, 0.98);
    slots(0.55, 0.98, 0.41, 1, 1);
    band(RIM, 0.41, 1, 0.2, 1.08);
    disc(RIM, 0.2, 1.08);
  },
  outside: kancilOutside,
  small: kancilSmall,
};

function kancilOutside(pen, { lod, near, on, rows, low, body, black }, { lay, plate, lump, mirrors }) {
  const lens = near ? rounded(0.374, 0.596, 0.566, 0.699, 0.028) : block(0.37, 0.6, 0.56, 0.7);
  if (near) lay(1, TRIM, rounded(0.364, 0.606, 0.556, 0.708, 0.034), 0.004);
  if (near) lay(-1, CLEAR, block(0.516, 0.593, 0.677, 0.726), 0.004);
  lay(1, HEAD, lens, near ? 0.008 : 0.015, lens.map(([z, y]) => [(0.6 - z) / 0.23, (y - 0.56) / 0.14]));
  if (lod === 2) {
    // The tail lamps lie flat beside the edge.
    const tail = (a, y) => mix3(...[rows[low], rows.at(-1)].map((r) => mix3(r[0], r[1], a)), (0.885 - y) / 0.34);
    black.add(TAIL, block(0.86, 1.06, 0.605, 0.81).map(([a, y]) => add(tail(a, y), [-0.015, 0, 0])));
    return;
  }
  // The slot between the head lamps, and the number plates
  if (near) kancilFront(pen, body);
  else lay(1, TRIM, block(0, 0.3, 0.592, 0.643), 0.012);
  plate(1, near ? 1.672 : 1.69, 0.384, 0.054);
  plate(-1, near ? 1.676 : 1.69, 0.393, 0.056);
  lump(TRIM, [[-0.975, 0.53], [-0.284, 0.53], [-0.284, 0.59], [-1.09, 0.59]], 0.013);
  lump(TRIM, block(-0.268, 0.652, 0.53, 0.59), 0.013);
  if (near) {
    lump(TRIM, block(0.672, 0.8, 0.53, 0.59), 0.013);
    for (const [x, y] of [[-1.076, 0.788], [-0.181, 0.778]]) {
      black.add(TRIM, aside(block(x, x + 0.134, y, y + 0.055).map(on), 0.003));
      lump(TRIM, block(x + 0.006, x + 0.128, y + 0.028, y + 0.052), 0.018);
    }
    lump(BLINK, block(0.871, 0.93, 0.707, 0.749), 0.009);
  }
  mirrors(0.8, [[0.515, 0.955, 0.052, 0.066], [0.55, 0.955, 0.056, 0.072], [0.6, 0.952, 0.044, 0.062], [0.63, 0.948, 0.02, 0.036]], [[0.585, 0.93, 0.64], [0.57, 0.94, 0.745]]);
}

// Near by: slats in the slot, and a round badge in its middle. In the bumper the radiator behind the number plate, and the indicators.
function kancilFront(pen, body) {
  const skin = (z, y) => skinX(pen, KANCIL, 1, z, y), nose = skin(0, 0.617);
  mouth(pen, body, skin, [[-0.1, 0.592], [0.299, 0.592], [0.306, 0.599], [0.306, 0.636], [0.299, 0.643], [-0.1, 0.643]], { back: () => 1.53, folds: [0.185], bars: [0.605, 0.6175, 0.63].map((y) => [y, SLIM]) });
  mouth(pen, body, skin, [[-0.1, 0.32], [0.326, 0.32], [0.374, 0.482], [-0.1, 0.482]], { back: () => 1.575, folds: [0.19], bars: [[0.384, THICK]] });
  socket(pen, body, BLINK, block(0.433, 0.585, 0.428, 0.482));
  emblem(pen, ([z, y, out]) => [nose + out, y, z], 0.617, 0.046, 0.046);
}

// What one only sees near by: wipers, aerial, exhaust, the third brake lamp and the flap for the petrol.
function kancilSmall(pen, parts) {
  const tail = (z, y, out) => [skinX(pen, KANCIL, -1, z, y) - out, y, z];
  wipers(pen, parts, [0.72, -0.04]);
  rod(pen, tail(0.05, 0.82, 0.02), tail(-0.16, 0.945, 0.024));
  rod(pen, tail(0.03, 0.915, 0.014), tail(-0.36, 0.955, 0.014));
  rod(pen, [0.15, 1.325, 0.475], [-0.13, 1.6, 0.5], 0.005, 0.003);
  pen.tube(TRIM, [-1.4, 0.236, 0.42], [-1.65, 0.236, 0.42], 0.02, 0.02, 6);
  pen.box(TRIM, -1.48, -1.45, 0.885, 0.978, -0.09, 0.09, 'xXzZ');
  pen.look(STOP, [[-1.482, 0.895, -0.08], [-1.482, 0.895, 0.08], [-1.482, 0.968, 0.08], [-1.482, 0.968, -0.08]], [-1, 0, 0]);
  petrol(pen, parts, block(-1.395, -1.265, 0.735, 0.865), [-1.33, 0.8], 0.065);
}

// ---------- the first Proton Saga ----------

// The saloon of 1985. Length, width, height, wheelbase and tyres are those of the catalogues, all other places were measured on photos of real
// cars, see docs/handover/saga.md.
const SAGA = {
  bowls: [[1.97, 0.662, 0.521, 0.129, 0.055, 1]],
  len: 4.28, wide: 1.635, r: 0.289, tyre: 0.155, axles: [1.29, -1.09], track: [0.695, 0.67],
  seat: 0, seatZ: 0.34, belt: [[-1.4, 0.93], [-1.043, 0.92], [-0.133, 0.886], [0.65, 0.86]],
  width: [
    [-1.95, 0.739], [-1.86, 0.751], [-1.567, 0.77], [-1.307, 0.783], [-1.05, 0.797], [-0.613, 0.802], [-0.23, 0.805], [0.017, 0.805], [0.27, 0.802],
    [0.53, 0.798], [0.787, 0.794], [1.02, 0.79], [1.3, 0.779], [1.548, 0.764], [1.7, 0.748], [1.814, 0.734], [1.87, 0.7235], [1.91, 0.714],
  ],
  lean: [[0.248, 0.895], [0.308, 0.918], [0.468, 0.972], [0.568, 0.997], [0.638, 1], [0.718, 0.989], [0.778, 0.973], [0.818, 0.957], [0.863, 0.932], [0.913, 0.9], [1.294, 0.645], [1.36, 0.605]],
  tilt: 0.032, bow: 3,
  // narrower at both ends of the roof and beside the bonnet
  pinch: (x, y) => at([[-1, 0.035], [-0.6, 0], [-0.1, 0], [0.25, 0.035]], x) * clamp01((y - 0.88) / 0.42) + at([[1.1, 0], [1.6, 0.031], [1.91, 0.034]], x) * clamp01((y - 0.56) / 0.17),
  ribbon: [
    // the nose: a black strip, a ledge, and the lamps, whose edge goes round the corner
    [2.033, 0.53, 1.979, 0.527, 0.62, 0.628, 1.7, 0.527, 2], [2.047, 0.592, 1.98, 0.592, 0.62, 0.628, 1.907, 0.588, 1], [2.03, 0.6, 1.957, 0.6, 0.65, 0.599, 1.907, 0.595, 0],
    // the bonnet
    [1.955, 0.7245, 1.912, 0.723, 0.65, 0.599, 1.831, 0.7305, 2], [1.91, 0.75, 1.868, 0.748, 0.65, 0.62, 1.76, 0.743, 0], [1.728, 0.791, 1.6, 0.798, 0.66, 0.66, 1.55, 0.7684, 1],
    [1.433, 0.849, 1.32, 0.847, 0.665, 0.72, 1.26, 0.799, 0], [1.04, 0.922, 0.845, 0.904, 0.66, 0.78, 0.841, 0.831, 1],
    // the windscreen and its pillars, whose sides have to be straight
    [0.9, 0.912, 0.818, 0.906, 0.683, 0.88, 0.8, 0.9, 2], [0.836, 0.966, 0.751, 0.9533, 0.6591, 0.88, 0.735, 0.947, 0], [0.7, 1.066, 0.6171, 1.0478, 0.6114, 0.88, 0.6, 1.044, 1],
    [0.532, 1.18, 0.4553, 1.1621, 0.5537, 0.88, 0.445, 1.155, 0], [0.385, 1.276, 0.3158, 1.2606, 0.5039, 0.88, 0.305, 1.254, 0], [0.325, 1.312, 0.26, 1.3, 0.484, 0.86, 0.242, 1.294, 1],
    // the roof
    [0.22, 1.3395, 0.19, 1.322, 0.475, 0.82, 0.185, 1.305, 2], [0.01, 1.356, 0.01, 1.336, 0.47, 0.82, 0.002, 1.3165, 0], [-0.24, 1.36, -0.24, 1.3425, 0.47, 0.82, -0.237, 1.323, 1],
    [-0.51, 1.36, -0.51, 1.342, 0.47, 0.82, -0.51, 1.323, 0], [-0.75, 1.3555, -0.73, 1.339, 0.47, 0.82, -0.7, 1.32, 0], [-0.9, 1.3485, -0.85, 1.3325, 0.47, 0.82, -0.774, 1.312, 2],
    // the rear window
    [-0.985, 1.327, -0.935, 1.315, 0.485, 0.83, -0.9, 1.298, 1], [-1.055, 1.278, -1.0058, 1.2655, 0.5071, 0.84, -0.965, 1.25, 0], [-1.195, 1.18, -1.1474, 1.1665, 0.5512, 0.85, -1.105, 1.15, 0],
    [-1.359, 1.065, -1.3126, 1.051, 0.6026, 0.86, -1.275, 1.03, 0], [-1.452, 1, -1.407, 0.985, 0.632, 0.87, -1.39, 0.96, 2],
    // the boot and its lid, which reaches down to the lamps
    [-1.492, 0.9985, -1.447, 0.9855, 0.625, 0.88, -1.43, 0.9605, 0], [-1.7, 0.9995, -1.7, 0.993, 0.62, 0.89, -1.7, 0.963, 0], [-1.985, 0.9945, -1.966, 0.9895, 0.622, 0.9, -1.92, 0.962, 2],
    [-2.045, 0.847, -2.019, 0.847, 0.622, 0.9, -1.9, 0.846, 0],
    // the lamps with the black panel between them, and the edge below
    [-2.0455, 0.837, -2.031, 0.837, 0.655, 0.97, -1.925, 0.835, 1], [-2.052, 0.713, -2.043, 0.713, 0.655, 0.97, -1.878, 0.706, 1], [-2.0525, 0.67, -2.036, 0.67, 0.655, 0.97, -1.862, 0.666, 0],
    [-2.053, 0.615, -2.026, 0.615, 0.655, 0.97, -1.85, 0.612, 2],
  ],
  rows: { front: 1.955, begin: 1.04, foot: 0.9, top: 0.325, head: -0.24, rear: -0.9, high: -0.985, low: -1.452 }, whole: true,
  bends: [0.468, 0.568, 0.638, 0.718, 0.778, 0.818], pillar: [0.875], waist: [[0.722, 1.3, 0.5, -0.2, -0.9], [0.863, 0.4, -0.3, -1.1]], splits: [[0.811, 1.26], [-1.39]],
  doors: [
    [[0.841, 0.831], [0.859, 0.667], [0.865, 0.56], [0.858, 0.494], [0.826, 0.343], [0.811, 0.303]], [[-0.172, 0.872], [-0.157, 0.661], [-0.155, 0.587], [-0.16, 0.47], [-0.173, 0.306]],
    [[-1.141, 0.898], [-1.098, 0.787], [-1.046, 0.646], [-1.02, 0.624], [-0.9, 0.62], [-0.814, 0.585], [-0.771, 0.512], [-0.72, 0.342], [-0.703, 0.309]],
  ],
  behind: [[-1.141, 0.898], [-1.155, 0.956], [-1.144, 0.978]], sill: [[-0.16, 0.236], [0.811, 0.2405]],
  arches: [
    [[0.886, 0.246, 1], [0.916, 0.338, 0], [0.951, 0.439, 1], [0.99, 0.546, 0], [1.02, 0.611, 1], [1.088, 0.645, 0], [1.164, 0.652, 1], [1.354, 0.652, 1], [1.503, 0.632, 1], [1.545, 0.601, 0], [1.584, 0.54, 1]],
    [[-0.722, 0.255, 1], [-0.751, 0.377, 0], [-0.774, 0.458, 1], [-0.799, 0.517, 0], [-0.835, 0.56, 1], [-0.87, 0.585, 0], [-0.907, 0.594, 1], [-1.305, 0.607, 1]],
  ],
  opens: { bonnet: [[1.04, 6], [1.955]], lid: [[-1.492, 3], [-2.045]] },
  windows: [
    [[0.65, 0.86, 2], [0.648, 0.98, 1], [0.452, 1.125, 0], [0.325, 1.22, 1], [0.24, 1.278, 0], [0.18, 1.301, 2], [0.099, 1.307, 0], [-0.2, 1.314, 2], [-0.133, 0.886, 2]],
    [[-0.216, 0.8895, 2], [-0.261, 1.311, 2], [-0.731, 1.311, 2], [-0.895, 1.165, 0], [-0.996, 1.063, 1], [-1.046, 1.001, 0], [-1.058, 0.971, 0], [-1.043, 0.92, 2]],
  ],
  corner: [[0.772, 0.84], [0.725, 0.917], [0.648, 0.98], [0.65, 0.86]], rubber: [0.028, 0.022], bar: [[-0.674, 0.905], [-0.654, 0.905], [-0.637, 1.295], [-0.65, 1.295]],
  lined: ([x, y]) => x < 0.845 && x > -1.44 && y + x * 0.032 > 0.857,
  bumpers: [
    {
      end: 1, wheel: (y) => 1.29 + 0.357 * Math.sqrt(1 - ((y - 0.289) / 0.45) ** 2), hole: { z: 0.407, low: 0.355, high: 0.425, narrow: 0.034, own: true, mat: TRIM }, lamp: { z: 0.61, y: 0.4855, own: true },
      bend: [
        [2.14, 0, 1, 2.028, 0, 0, 0.547, 0, 2], [2.133, 0.22, 1, 2.024, 0.22, 0, 0.547, 0, 0], [2.104, 0.407, 0.97, 2.006, 0.407, 0, 0.547, 0, 1], [2.092, 0.455, 0.93, 2, 0.455, 0, 0.547, 0, 1],
        [2.068, 0.61, 0.93, 1.976, 0.605, 0, 0.547, 0.14, 2], [2.045, 0.672, 0.86, 1.94, 0.655, 0, 0.546, 0.45, 0], [1.99, 0.712, 0.67, 1.845, 0.668, 0.05, 0.545, 0.74, 1], [1.9, 0.742, 0.55, 1.79, 0.705, 0.25, 0.543, 0.88, 0],
        [1.6, 0.777, 0, 1.584, 0.76, 1, 0.538, 1, 2],
      ],
      levels: [
        [0.283, 0.205, [0.072, 0.079], 2], [[0.355, 0.34], 0.125, [0.085, 0.06], 0], [[0.425, 0.392], 0.025, [0.015, 0.028], 1], [[0.437, 0.41], 0.021, [0.008, 0.018], 0], [[0.4855, 0.465], 0, 0, 2], [[0.525, 0.507], 0, 0, 0],
        [-0.001, 0.02, 0.008, 0], [0.547, 0, 0, 2],
      ],
    },
    {
      end: -1, wheel: (y) => at([[0.325, -1.47], [0.426, -1.423], [0.472, -1.398], [0.527, -1.364], [0.605, -1.307]], y),
      bend: [
        [-2.14, 0, 1, -2.045, 0, 0, 0.668, 0, 2], [-2.128, 0.5, 1, -2.036, 0.5, 0, 0.667, 0, 1], [-2.115, 0.655, 0.98, -2.015, 0.635, 0, 0.665, 0.2, 2], [-2.088, 0.705, 0.9, -1.985, 0.68, 0, 0.664, 0.5, 0],
        [-2.035, 0.74, 0.8, -1.92, 0.71, 0, 0.663, 0.7, 1], [-1.87, 0.766, 0.3, -1.85, 0.738, 0.2, 0.658, 0.9, 0], [-1.81, 0.768, 0, -1.8, 0.742, 0.3, 0.63, 1, 0], [-1.31, 0.781, 0, -1.306, 0.77, 1, 0.606, 1, 2],
      ],
      levels: [
        [[0.41, 0.325], 0.145, 0.085, 2], [[0.498, 0.425], 0.085, 0.045, 0], [[0.593, 0.52], 0, 0.004, 1], [-0.035, 0, 0, 2], [-0.006, 0.018, 0.008, 0], [0.668, 0, 0, 2],
      ],
    },
  ],
  cabin: { wall: (x) => at(SAGA.belt, x) + 0.012, floor: [[-1.38, 0.615], [-0.71, 0.3], [0.2, 0.3], [0.836, 0.3]], shelf: [-1.08, 0.94], bench: [-0.73, 0.9], dash: [0.56, 0.86], wheel: 0.83, hips: 0.55, head: 1.13, mirror: [0.33, 1.2] },
  skin: ({ rows, flat, front, foot, low }, r, c) => {
    if (c <= flat && r === foot) return TRIM; // below the windscreen, where the wipers rest
    if (r === 1 || (r === front && c >= flat)) return TRIM; // the strip, and what is around the lamps
    const y = (rows[r - 1][0][1] + rows[r][0][1]) / 2;
    if (r > low && y > 0.713 && y < 0.837) return c === 1 ? TRIM : c < flat ? TAIL : BLINK;
    return PAINT;
  },
  seams: ({ rows, rim, row, front, begin }) => {
    const high = row(-1.492), low = row(-2.045); // the boot lid
    return [rim.slice(front, begin + 1), rows[front], rows[high].slice(0, 4), rows.slice(high, low + 1).map((r) => r[3]), rows[low].slice(0, 4)];
  },
  // Steel wheels: the rolled edge, the deep ring behind it, a disc with eight slots, and in its middle a cap in the colour of the car
  cap: ({ band, disc, lathe, holes }) => {
    lathe(PRESSED, [[0.662, 0.89], [0.646, 0.985], [0.61, 0.94], [0.58, 0.52], [0.53, 0.5], [0.46, 0.74]]);
    holes(PRESSED, 0.46, 0.74, 0.355, 0.82, 0.3);
    band(PAINT, 0.355, 0.82, 0.31, 1);
    disc(PAINT, 0.31, 1);
    disc(TRIM, 0.09, 1.02);
  },
  outside: sagaOutside,
  small: sagaSmall,
  inside: sagaInside,
  lining: { hex: 0xa79f8e, kind: K.inside }, // of the roof and its pillars: light vinyl
};

// The panel between the head lamps stands a little in front of them.
const sagaPanel = (z, y, out = 0) => [1.978 + (0.7225 - y) * 0.504 - z * z * 0.055 + out, y, z];

// dressed: the car of 1990 on the page that shows one car, see sagaskin.js. It has another panel between the lamps, other strips and handles, all made there.
function sagaOutside(pen, { spec: { dressed }, lod, near, on, ribbon, rows, front, body, black }, { lay, sheet, lump, mirrors }) {
  // The lamps. The two numbers of a place say which part of the glass it is, see K.head.
  const lens = (ring, out) => lay(1, HEAD, ring, out, ring.map(([z, y]) => [(0.7 - z) / 0.32, (y - 0.6) / 0.124]));
  if (lod === 2) {
    lens(block(0.385, 0.62, 0.6, 0.724), 0.012);
    lay(-1, TAIL, block(0.34, 0.64, 0.71, 0.84), 0.015);
    return;
  }
  // Glass over a part of one piece of the body: a0 to a1 of the way outwards
  const glass = (c, a0, a1, u0, u1) => {
    const [low, high] = [rows[front - 1], rows[front]], place = (a, t) => mix3(mix3(low[c - 1], high[c - 1], t), mix3(low[c], high[c], t), a);
    const lamp = [place(a0, 0.06), place(a0, 0.95), place(a1, 0.95), place(a1, 0.06)], out = unit(spread(lamp));
    black.add(HEAD, lamp.map((p) => add(p, out, near ? 0.005 : 0.01)), [[u0, 0.06], [u0, 0.95], [u1, 0.95], [u1, 0.06]]);
  };
  // The head lamps go a little round the corner, then come the clear ones. Beside the open grille of the dressed car a black frame closes the nose; the glass begins on it
  if (near) {
    // Those of the dressed car are drawn in sagalamps.js. Here only the skin of its nose is closed behind them
    if (dressed) {
      const [low, high] = [rows[front - 1], rows[front]].map((r) => [mix3(r[1], r[2], (0.349 - r[1][2]) / (r[2][2] - r[1][2])), r[2], r[3]]);
      for (const i of [1, 2]) pen.ends.push([low[i - 1], low[i], high[i]], [low[i - 1], high[i], high[i - 1]]);
    } else {
      lens([[0.65, 0.607], [0.65, 0.717], ...rounded(0.392, 0.65, 0.607, 0.717, 0.014).slice(6)], 0.005);
      glass(4, 0, 1, 0.156, 0.02);
      glass(5, 0.15, 1, 0.85, 0.85);
      glass(6, 0, 0.8, 0.85, 0.85);
    }
  } else {
    glass(2, 0, 1, 0.95, 0.05);
    glass(3, 0, 1, 0.85, 0.85);
  }
  // The panel between the lamps, the dark gap above it, and its slots. A piece of it: from the middle outwards, and up.
  const piece = (mat, z0, z1, y0, y1, out = 0, z2 = z0) => black.add(mat, [sagaPanel(z0, y0, out), sagaPanel(z2, y1, out), sagaPanel(z1, y1, out), sagaPanel(z1, y0, out)]);
  const edge = [0.591, 0.7225].map((y) => [skinX(pen, SAGA, 1, 0.38, y), y, 0.38]);
  if (!dressed) {
    piece(PAINT, 0, 0.36, 0.591, 0.7225);
    black.add(PAINT, [sagaPanel(0.36, 0.591), sagaPanel(0.36, 0.7225), edge[1], edge[0]]);
  }
  black.add(TRIM, [sagaPanel(0, 0.7225), rows[front][0], onRibbon(ribbon[front], 0.38 / ribbon[front][4], SAGA.bow), sagaPanel(dressed ? 0.3705 : 0.36, 0.7225)]);
  if (near) sagaFront(pen, body, black, rows.slice(front - 1, front + 1), dressed);
  else {
    piece(TRIM, 0.03, 0.352, 0.605, 0.6525, 0.004);
    lay(1, TRIM, block(0.2, 0.38, 0.355, 0.42), 0.012); // the opening below the bumper
  }
  // The number plates: in front upright, on two blocks of rubber at the bumper, at the back flat on the black panel
  if (!dressed) sheet(1, [near ? 2.146 : 2.091, 2.146], 0.425, 0.06, true); // further away it leans back, or one would see behind it
  if (near && !dressed) for (const z of [-0.12, 0.12]) pen.box(TRIM, skinX(pen, SAGA, 1, z, 0.455) - 0.01, 2.143, 0.443, 0.468, z - 0.018, z + 0.018, 'yYzZ');
  if (!dressed) sheet(-1, near ? [0.725, 0.835].map((y) => 0.004 - skinX(pen, SAGA, -1, 0, y)) : [2.07, 2.07], 0.78, 0.055);
  if (near && !dressed) lay(-1, CLEAR, block(0.328, 0.397, 0.717, 0.833), 0.004);
  else if (!near) lay(-1, TAIL, block(0.4, 0.63, 0.713, 0.837), 0.012);
  // Black strips: from the nose to the wheel, below the windows, along the doors and the wings
  const far = near ? 0.004 : 0.016, stripe = (...ring) => black.add(TRIM, aside(ring.map(on), far));
  if (!dressed) {
    stripe([-0.166, 0.8676], [0.766, 0.8361], [0.755, 0.864], [-0.17, 0.8951]);
    stripe([-1.137, 0.904], [-0.178, 0.868], [-0.182, 0.8955], [-1.143, 0.9315]);
    if (near) stripe([-1.144, 0.978], [-0.8, 1.286], [-0.808, 1.295], [-1.152, 0.987]);
    stripe([1.585, 0.545], [1.84, 0.545], [1.9, 0.592], [1.551, 0.6]);
    lump(TRIM, [[-0.145, 0.606], [0.85, 0.592], [0.85, 0.621], [-0.145, 0.635]], 0.0125);
    lump(TRIM, [[-1.018, 0.626], [-0.168, 0.607], [-0.168, 0.636], [-1.032, 0.655]], 0.0125);
    lump(TRIM, [[-1.843, 0.659], [-1.048, 0.629], [-1.065, 0.657], [-1.848, 0.689]], 0.0125);
  }
  if (near && !dressed) {
    lump(TRIM, [[0.869, 0.588], [1.004, 0.588], [1.021, 0.617], [0.869, 0.618]], 0.0125);
    lump(BLINK, block(1.564, 1.676, 0.565, 0.587), 0.012);
    // The handles: a frame with a bowl in the colour of the car and a dark grip above it
    for (const [x, y] of SAGA_HANDLES.at) {
      lump(PAINT, block(x, x + 0.148, y, y + 0.079), 0.005);
      black.add(TRIM, aside(block(x + 0.003, x + 0.145, y + 0.036, y + 0.068).map(on), 0.0065));
    }
    black.add(CHROME, aside(Array.from({ length: 6 }, (_, i) => on([SAGA_HANDLES.lock[0] + Math.cos((i / 3) * Math.PI) * 0.011, SAGA_HANDLES.lock[1] + Math.sin((i / 3) * Math.PI) * 0.011])), 0.004));
  }
  mirrors(SAGA_MIRRORS.z, SAGA_MIRRORS.rings, SAGA_MIRRORS.arm);
}
const SAGA_MIRRORS = { z: 0.845, rings: [[0.565, 0.922, 0.05, 0.078], [0.6, 0.922, 0.055, 0.09], [0.65, 0.918, 0.044, 0.08], [0.685, 0.914, 0.02, 0.05]], arm: [[0.672, 0.89, 0.7], [0.64, 0.905, 0.775]] }; // those at the doors, see mirrors()
const SAGA_HANDLES = { at: [[-0.985, 0.777], [-0.096, 0.751]], lock: [-0.072, 0.715] }; // the lower rear corner of each handle, 148 by 79 mm, and the lock below that of the front door
const BADGE = { hex: 0x1d3468, kind: K.paint };

// Near by: two slots in the panel on each side of the badge, the radiator in the opening of the bumper, and the indicators. nose: the rows of the ribbon behind the panel.
function sagaFront(pen, body, black, nose, dressed) {
  const skin = (z, y) => skinX(pen, SAGA, 1, z, y), panel = (z, y) => mix(sagaPanel(0, y)[0], sagaPanel(0.36, y)[0], z / 0.36), edge = ([a, b, c]) => [[-0.1, a[1]], [b[2], b[1]], [0.356, mix(b[1], c[1], (0.356 - b[2]) / (c[2] - b[2]))]];
  if (!dressed) body.open(1, [...edge(nose[0]), ...backwards(edge(nose[1]))], () => {}); // the panel hides the nose of the body, and through its slots one looks further in. The ledge below it stays.
  if (!dressed) for (const ring of [[[0.031, 0.6315], [0.352, 0.6315], [0.352, 0.6525], [0.041, 0.6525]], [[0.017, 0.605], [0.351, 0.605], [0.351, 0.625], [0.026, 0.625]]]) mouth(pen, black, panel, ring, { back: () => 1.975, roll: [0.0025, 0.004] });
  // That of the dressed car lies in the panel below the bumper, and its indicators in a hollow with a round edge, see sagabumper.js
  if (dressed) {
    mouth(pen, body, skin, [[-0.1, 0.3245], [0.3995, 0.3245], [0.4062, 0.3258], [0.4116, 0.3295], [0.4152, 0.335], [0.4165, 0.3415], [0.4165, 0.4065], [-0.1, 0.4065]], { back: () => 1.9, folds: [0.22], bars: [[0.352, SLIM]] });
    nook(pen, body, skin, rounded(0.4545, 0.6195, 0.429, 0.4835, 0.012), { deep: 0.011, folds: [0.5, 0.61], roll: [0.0045, 0.005] });
  } else {
    mouth(pen, body, skin, [[-0.1, 0.355], [0.362, 0.355], [0.371, 0.364], [0.401, 0.418], [0.396, 0.425], [-0.1, 0.425]], { back: () => 1.94, folds: [0.22], bars: [[0.392, THICK]] });
    socket(pen, body, BLINK, block(0.459, 0.606, 0.4405, 0.482));
  }
  if (dressed) return; // its badge is in sagaskin.js
  // The badge: a rhombus of chrome with a blue field
  relief(pen, CHROME, [[0, 0.595, 0.001], [0.0445, 0.682, 0.001], [0, 0.719, 0.001], [0, 0.608, 0.009], [0.0375, 0.6815, 0.009], [0, 0.712, 0.009]].map((p) => sagaPanel(...p)), [[0, 3, 4, 1], [1, 4, 5, 2], [3, 5, 4]]);
  relief(pen, BADGE, [[0, 0.658, 0.01], [0.029, 0.668, 0.01], [0.034, 0.6835, 0.01], [0, 0.7095, 0.01]].map((p) => sagaPanel(...p)), [[0, 3, 2, 1]]);
}

// What one only sees near by: wipers, aerial, exhaust, mud flaps, the flap for the petrol and the lock of the boot.
function sagaSmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04]);
  if (!parts.spec.dressed) {
    // The aerial: a foot of rubber on the edge of the roof, and two tubes that slide into each other
    pen.tube(TRIM, [0.2075, 1.3105, 0.4577], [0.195, 1.34, 0.4605], 0.0127, 0.007, 8, 1);
    rod(pen, [0.2, 1.335, 0.46], [0.046, 1.492, 0.4765], 0.0036, 0.0036);
    rod(pen, [0.046, 1.492, 0.4765], [-0.08, 1.62, 0.49], 0.0023, 0.0023);
    pen.tube(TRIM, [-1.6, 0.35, 0.4], [-1.995, 0.355, 0.4], 0.02, 0.02, 6);
    // The mud flaps behind the wheels are thin wedges
    for (const s of [-1, 1]) for (const [x0, y0, x1, y1] of [[-1.36, 0.42, -1.485, 0.19], [0.93, 0.4, 0.885, 0.18]]) {
      for (const way of [-1, 1]) pen.look(TRIM, [[x0 + way * 0.002, y0, s * 0.56], [x0, y0, s * 0.745], [x1, y1, s * 0.73], [x1, y1, s * 0.56]], [way, 0, 0]);
    }
  }
  petrol(pen, parts, Array.from({ length: 12 }, (_, i) => [-1.282 + Math.cos((i / 6) * Math.PI) * 0.0665, 0.816 + Math.sin((i / 6) * Math.PI) * 0.0665]), [-1.282, 0.816], 0.065);
  const x = skinX(pen, SAGA, -1, 0, 0.898);
  if (!parts.spec.dressed) pen.tube(CHROME, [x + 0.005, 0.898, 0], [x - 0.006, 0.898, 0], 0.011, 0.011, 6);
}

// The inside. Nobody measured it, see docs/handover/saga.md: a slanted dashboard with straight faces and a wheel with two spokes are known from texts, the rest is how such a car was built then.
const COCOA = { hex: 0x3b2f26, kind: K.vinyl }, FAWN = { hex: 0x76634f, kind: K.vinyl }, CREAM = { hex: 0xb9b1a0, kind: K.vinyl }; // vinyl: the dashboard, the edges of seats and doors, the roof
const TWEED = { hex: 0x9a8267, kind: K.weave }, CARPET = { hex: 0x3b2e24, kind: K.weave };
const SOOT = { hex: 0x1a1a1b, kind: K.vinyl }; // black plastic
// How little light gets to a place in there: it comes in through the windows, so it gets darker towards the floor, and most of all where the feet are.
const sagaDim = ([x, y], [, up]) => clamp01(0.05 + 0.6 * (1 - soft(0.24, 0.95, y)) + 0.24 * soft(0.5, 0.72, x) * (1 - soft(0.55, 0.84, y)) - 0.26 * Math.min(0, up));
// A ring of places [x, y, how round the corner is]
const eased = (ring) => ring.flatMap(([x, y, r], i) => {
  if (!r) return [[x, y]];
  const [a, b] = [ring.at(i - 1), ring[(i + 1) % ring.length]].map(([px, py]) => { const far = Math.hypot(px - x, py - y), t = Math.min(r, far / 2) / far; return [mix(x, px, t), mix(y, py, t)]; });
  return [a, [(a[0] + b[0] + x * 2) / 4, (a[1] + b[1] + y * 2) / 4], b];
});
// What has the same outline all the way across the car, from z0 to z1
const beam = (pen, mat, ring, z0, z1, caps = true) => pen.skin(mat, [z0, z1].map((z) => eased(ring).map(([x, y]) => [x, y, z])), { caps });
// One cushion: rings from its lower or rear end on. Each is [x, y] of its middle, half its width, and how thick its edges, its middle and its back are. way: where its front looks.
const SWELL = [[-1, -0.4, 0], [-1, 0.55, 0], [-0.9, 1, 0], [-0.7, 0.94, 0], [-0.6, 0, 1], [0, 0, 1.12], [0.6, 0, 1], [0.7, 0.94, 0], [0.9, 1, 0], [1, 0.55, 0], [1, -0.4, 0], [0.86, 0, 0], [-0.86, 0, 0]];
const cushion = (pen, z, way, rings, caps = 1) => pen.skin(FAWN, rings.map(([x, y, w, edge, mid, back]) => SWELL.map(([a, b, c]) => {
  const out = b || c ? edge * b + mid * c : -back;
  return [x + way[0] * out, y + way[1] * out, z + a * w];
})), { caps, hollow: true, of: (r, i) => (r > 0 && r < rings.length - 2 && (i === 4 || i === 5) ? TWEED : FAWN) });

function sagaInside(pen, parts) {
  const { spec } = parts, { seat: sx, seatZ: sz, cabin: { wheel: hubY, hips, head, mirror: [mx, my] } } = spec;
  pen.dim = sagaDim;
  const { wall, floor } = roomOf(pen, parts, FAWN, CARPET, COCOA), z = wall(0.6), hub = [sx + 0.42, hubY, sz];
  // The dashboard: a padded beam from door to door, only the instruments interrupt it. Below it on the left a tray and the glove box, in the middle what stands between both seats,
  // on the right the panel below the wheel.
  const [a, b] = [sz - 0.205, sz + 0.205];
  for (const [z0, z1] of [[-z, a], [b, z]]) beam(pen, COCOA, [[0.8, 0.868, 0], [0.584, 0.864, 0.022], [0.564, 0.8, 0.012], [0.59, 0.742, 0.014], [0.8, 0.736, 0]], z0, z1);
  ledge(pen, parts, COCOA, 0.8, 0.868);
  pen.look(SOOT, [[0.61, 0.668, -z], [0.79, 0.668, -z], [0.79, 0.668, -0.14], [0.61, 0.668, -0.14]], [0, 1, 0]);
  pen.look(SOOT, [[0.79, 0.668, -z], [0.79, 0.74, -z], [0.79, 0.74, -0.14], [0.79, 0.668, -0.14]], [-1, 0, 0]);
  beam(pen, COCOA, [[0.632, 0.66, 0], [0.63, 0.692, 0.005], [0.609, 0.692, 0.006], [0.607, 0.66, 0]], -z, -0.14, false);
  beam(pen, COCOA, [[0.8, 0.667, 0], [0.607, 0.667, 0], [0.655, 0.545, 0.02], [0.8, 0.54, 0]], -z, -0.14);
  beam(pen, COCOA, [[0.8, 0.74, 0], [0.586, 0.742, 0.008], [0.612, 0.55, 0.016], [0.69, 0.515, 0], [0.8, 0.515, 0]], -0.14, 0.14);
  beam(pen, COCOA, [[0.8, 0.738, 0], [0.626, 0.738, 0], [0.668, 0.575, 0.03], [0.8, 0.565, 0]], 0.14, z);
  pen.box(CARPET, 0.8, 0.81, floor, 0.86, -z, z, 'x');
  // On the middle: the levers of the heater, the radio, the ashtray
  const face = (y, out = 0) => mix(0.612, 0.586, (y - 0.55) / 0.192) - 0.002 - out, plain = (mat, y0, y1, z0, z1, out = 0) => pen.look(mat, [[face(y0, out), y0, z0], [face(y0, out), y0, z1], [face(y1, out), y1, z1], [face(y1, out), y1, z0]], [-1, 0, 0]);
  plain(SOOT, 0.683, 0.732, -0.118, 0.118);
  plain(GLOSSY, 0.622, 0.674, -0.092, 0.092);
  plain(SOOT, 0.565, 0.61, -0.07, 0.07);
  // The vents: two in the middle, one at each end
  const front = (y) => mix(0.59, 0.564, (y - 0.742) / 0.058);
  for (const [a, b] of [[-0.112, -0.006], [0.006, 0.112], [-z + 0.025, -z + 0.125], [z - 0.125, z - 0.025]]) pen.look(SOOT, [[front(0.752) - 0.002, 0.752, a], [front(0.752) - 0.002, 0.752, b], [front(0.797) - 0.002, 0.797, b], [front(0.797) - 0.002, 0.797, a]], [-1, 0, 0]);
  // The hood over the instruments, and the instruments deep in it
  const hood = eased([[0.8, 0.858, 0], [0.742, 0.905, 0.03], [0.65, 0.926, 0.03], [0.545, 0.918, 0]]), under = [[0.572, 0.768], [0.598, 0.736], [0.8, 0.736]];
  pen.skin(COCOA, [a, b].map((v) => hood.map(([x, y]) => [x, y, v])), { caps: false, closed: false });
  pen.look(COCOA, [[0.572, 0.768, a], [0.598, 0.736, a], [0.598, 0.736, b], [0.572, 0.768, b]], [-1, -0.5, 0]);
  for (const [v, s] of [[a, -1], [b, 1]]) pen.look(COCOA, [...hood, ...under].map(([x, y]) => [x, y, v]), [0, 0, s]);
  const [rim, deep] = [[[0.545, 0.918], [0.572, 0.768]], [[0.612, 0.9], [0.624, 0.79]]].map(([p, q], i) => { const n = i * 0.018; return [[...p, a + n], [...p, b - n], [...q, b - n], [...q, a + n]]; });
  rim.forEach((p, i) => { const j = (i + 1) % 4; pen.look(SOOT, [p, rim[j], deep[j], deep[i]], [[0, -1, 0], [0, 0, -1], [0, 1, 0], [0, 0, 1]][i]); });
  pen.look(GLOSSY, deep, [-1, 0, 0]);
  // The seats. Those in front have a head rest of their own, the bench has none.
  const lean = unit([0.93, 0.36, 0]), flat = unit([-0.12, 1, 0]);
  for (const s of [-1, 1]) {
    cushion(pen, s * sz, flat, [[sx - 0.02, 0.405, 0.215, 0.03, 0.03, 0.05], [sx + 0.02, 0.408, 0.235, 0.085, 0.05, 0.05], [sx + 0.36, 0.43, 0.24, 0.085, 0.065, 0.06], [sx + 0.455, 0.42, 0.235, 0.045, 0.045, 0.06], [sx + 0.475, 0.395, 0.215, 0.005, 0.005, 0.03]]);
    cushion(pen, s * sz, lean, [[sx + 0.005, 0.44, 0.2, 0.03, 0.03, 0.04], [sx - 0.01, 0.49, 0.235, 0.095, 0.05, 0.055], [sx - 0.08, 0.68, 0.24, 0.09, 0.06, 0.055], [sx - 0.155, 0.91, 0.205, 0.05, 0.04, 0.04], [sx - 0.17, 0.965, 0.175, 0.005, 0.005, 0.012]]);
    pen.skin(FAWN, [[-0.19, 1.0, 0.1, 0.02], [-0.198, 1.02, 0.128, 0.037], [-0.216, 1.095, 0.122, 0.034], [-0.224, 1.122, 0.09, 0.012]].map(([x, y, w, t]) => [[-0.8, 1], [0.8, 1], [1, 0.4], [1, -0.4], [0.8, -1], [-0.8, -1], [-1, -0.4], [-1, 0.4]].map(([u, v]) => [sx + x + lean[0] * v * t, y + lean[1] * v * t, s * sz + u * w])));
  }
  for (const s of [-1, 1]) for (const w of [-0.05, 0.05]) pen.tube(CHROME, [sx - 0.165, 0.94, s * sz + w], [sx - 0.196, 1.02, s * sz + w], 0.0045, 0.0045, 4, false);
  const wide = wall(-0.7) - 0.045;
  cushion(pen, 0, flat, [[-0.72, 0.4, wide - 0.02, 0.05, 0.05, 0.09], [-0.68, 0.41, wide, 0.1, 0.085, 0.1], [-0.3, 0.44, wide, 0.1, 0.09, 0.13], [-0.215, 0.425, wide - 0.01, 0.05, 0.05, 0.12], [-0.195, 0.39, wide - 0.03, 0.005, 0.005, 0.08]]);
  cushion(pen, 0, lean, [[-0.7, 0.46, wide - 0.02, 0.03, 0.03, 0.03], [-0.715, 0.52, wide, 0.09, 0.07, 0.04], [-0.82, 0.78, wide, 0.085, 0.07, 0.04], [-0.868, 0.91, wide - 0.02, 0.045, 0.04, 0.03], [-0.875, 0.94, wide - 0.05, 0.005, 0.005, 0.01]]);
  sagaWheel(pen, hub);
  driver(pen, sx + 0.02, hips, head, sz, hub);
  pen.box(SOOT, mx - 0.012, mx + 0.015, my - 0.028, my + 0.028, -0.095, 0.095);
  pen.tube(SOOT, [mx + 0.01, my + 0.02, 0], [mx + 0.01, my + 0.088, 0], 0.006, 0.006, 4, false);
  // The sun visors, folded up
  for (const s of [-1, 1]) {
    const [near, far] = [0.12, 0.42].map((v) => [[0.36, 1.226], [0.215, 1.262], [0.215, 1.274], [0.36, 1.238]].map(([x, y]) => [x, y, s * v]));
    for (const [i, way] of [[0, [0, -1, 0]], [1, [-1, 0, 0]], [2, [0, 1, 0]]]) pen.look(CREAM, [near[i], near[i + 1], far[i + 1], far[i]], way);
    pen.look(CREAM, near, [0, 0, -s]).look(CREAM, far, [0, 0, s]);
  }
  // From the shelf behind the seats to the rear window
  pen.name('wall');
  ledge(pen, parts, COCOA, spec.cabin.floor[0][0], spec.cabin.shelf[1], parts.low);
  pen.name();
  pen.dim = null;
}

// A thin rim, a padded middle and two broad spokes, at about eight and four o'clock. Places on it: to the right, up, and towards the driver.
function sagaWheel(pen, c) {
  const tilt = 0.42, r = 0.183, n = 20, place = (u, v, w = 0) => [c[0] + Math.sin(tilt) * v - Math.cos(tilt) * w, c[1] + Math.cos(tilt) * v + Math.sin(tilt) * w, c[2] + u];
  pen.part(PART.steering, ...c);
  const round = Array.from({ length: n + 1 }, (_, i) => (i / n) * Math.PI * 2).map((t) => Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * Math.PI * 2, d = r + Math.cos(a) * 0.0125; return place(Math.cos(t) * d, Math.sin(t) * d, Math.sin(a) * 0.0125); }));
  for (let i = 1; i <= n; i++) pen.skin(SOOT, [round[i - 1], round[i]], { caps: false });
  const pad = (k, w) => eased([[-0.092, -0.058, 0.03], [0.092, -0.058, 0.03], [0.078, 0.04, 0.03], [-0.078, 0.04, 0.03]]).map(([u, v]) => place(u * k, (v + 0.009) * k - 0.009, w));
  pen.skin(COCOA, [pad(0.9, -0.012), pad(1, 0.004), pad(0.97, 0.024), pad(0.84, 0.032)], { caps: true });
  for (const s of [-1, 1]) {
    const bar = (u, v, half, w, thick) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => place(s * (u + a * half * 0.5), v + a * half * 0.87, w + b * thick));
    pen.skin(COCOA, [bar(0.07, -0.032, 0.031, 0.006, 0.009), bar(0.158, -0.092, 0.021, 0, 0.007)], { caps: false });
  }
  pen.part(PART.body);
  pen.tube(COCOA, place(0, 0, -0.012), add(c, [0.18, -0.085, 0]), 0.034, 0.042, 8);
}

// ---------- the first Proton Wira ----------

// The saloon of 1993. Length, width, height, wheelbase and tyres are those of the catalogues, all other places were measured on photos of real
// cars, see docs/handover/wira.md.
const WIRA = {
  bowls: [[2.06, 0.607, 0.49, 0.164, 0.05, 1]],
  len: 4.36, wide: 1.69, r: 0.288, tyre: 0.185, axles: [1.37, -1.13], track: [0.725, 0.73],
  seat: -0.02, seatZ: 0.35, belt: [[-1.4, 0.93], [-1.117, 0.918], [-0.178, 0.897], [0.74, 0.8765]],
  width: [
    [-1.97, 0.7665], [-1.88, 0.7847], [-1.78, 0.8019], [-1.68, 0.813], [-1.58, 0.8222], [-1.48, 0.8282], [-1.38, 0.8302], [-1.08, 0.8272], [-0.78, 0.8267],
    [-0.18, 0.8282], [0.42, 0.8297], [0.92, 0.8308], [1.35, 0.8343], [1.57, 0.8328], [1.64, 0.8262], [1.68, 0.8171], [1.72, 0.8049], [1.75, 0.7938],
  ],
  lean: [
    [0.285, 0.9457], [0.299, 0.949], [0.349, 0.956], [0.403, 0.983], [0.453, 0.998], [0.51, 1], [0.69, 1], [0.75, 0.993], [0.8, 0.979], [0.85, 0.951],
    [0.875, 0.931], [0.9, 0.9], [0.929, 0.871], [1.083, 0.799], [1.22, 0.7233], [1.313, 0.6536], [1.355, 0.623],
  ],
  tilt: 0.0235, bow: 2.3,
  // narrower beside the bonnet and towards the tail, and more so beside the rear window and the boot lid
  pinch: (x, y) => at([[-1.98, 0.03], [-1.12, 0.028], [-0.98, 0.02], [-0.78, 0], [0.62, 0], [0.92, 0.016], [1.42, 0.03]], x) * clamp01((y - 0.74) / 0.16)
    + at([[-1.98, 0.06], [-1.48, 0.04], [-1.12, 0.017], [-0.98, 0.005], [-0.9, 0]], x) * clamp01((y - 0.87) / 0.045),
  ribbon: [
    // the nose: the panel with the slots and the lamps, which are pulled far back at the corner
    [2.165, 0.552, 1.936, 0.547, 0.6581, 0.646, 1.763, 0.576, 1.975, 0.55, 0.7604, 2],
    [2.128, 0.648, 1.92, 0.68, 0.6581, 0.646, 1.767, 0.594, 1.898, 0.691, 0.7401, 2],
    // the bonnet
    [2.077, 0.688, 1.875, 0.716, 0.6703, 0.65, 1.725, 0.632, 1.82, 0.716, 0.7533, 0],
    [1.88, 0.763, 1.72, 0.761, 0.6855, 0.665, 1.65, 0.651, 1.692, 0.757, 0.7513, 1],
    [1.52, 0.842, 1.4, 0.822, 0.7118, 0.654, 1.34, 0.755, 1.376, 0.801, 0.7675, 0],
    [1.163, 0.897, 0.982, 0.881, 0.7148, 0.666, 0.897, 0.852, 1],
    // the windscreen and its pillars, whose sides have to be straight
    [1.08, 0.907, 0.932, 0.9, 0.7128, 0.668, 0.903, 0.893, 2],
    [0.99, 0.963, 0.844, 0.9597, 0.6852, 0.68, 0.812, 0.9557, 0],
    [0.79, 1.0845, 0.6678, 1.0791, 0.6299, 0.739, 0.6358, 1.0751, 1],
    [0.5755, 1.2105, 0.4624, 1.2184, 0.5654, 0.824, 0.4304, 1.2144, 0],
    [0.391, 1.309, 0.345, 1.298, 0.5285, 0.862, 0.313, 1.298, 1],
    // the roof
    [0.3, 1.339, 0.26, 1.323, 0.486, 0.854, 0.23, 1.32, 2],
    [0.12, 1.3665, 0.11, 1.348, 0.4809, 0.842, 0.1, 1.34, 0],
    [-0.24, 1.385, -0.24, 1.366, 0.4759, 0.851, -0.25, 1.357, 1],
    [-0.54, 1.3835, -0.54, 1.366, 0.4759, 0.851, -0.54, 1.358, 0],
    [-0.83, 1.3705, -0.79, 1.355, 0.4809, 0.863, -0.75, 1.349, 2],
    [-1.01, 1.346, -0.91, 1.332, 0.4961, 0.878, -0.86, 1.336, 0],
    // the rear window
    [-1.088, 1.325, -0.977, 1.297, 0.5133, 0.868, -0.932, 1.303, 1],
    [-1.281, 1.1906, -1.149, 1.1582, 0.5679, 0.82, -1.104, 1.1542, 0],
    [-1.485, 1.052, -1.3124, 1.0263, 0.6196, 0.752, -1.2674, 1.02234, 0],
    [-1.592, 0.972, -1.407, 0.95, 0.6496, 0.842, -1.375, 0.932, 2],
    // the boot
    [-1.622, 0.963, -1.445, 0.937, 0.651, 0.809, -1.425, 0.9, 0],
    [-1.84, 0.942, -1.74, 0.924, 0.644, 0.786, -1.71, 0.88, 0],
    [-2.092, 0.926, -2.05, 0.917, 0.6348, 0.638, -1.965, 0.872, -2.056, 0.922, 0.731, 2],
    // the lamps, amber above red, with the place of the number plate between them, and the gap above the bumper
    [-2.164, 0.84, -2.116, 0.841, 0.6277, 0.526, -1.998, 0.776, -2.132, 0.838, 0.7472, 1],
    [-2.16, 0.745, -2.125, 0.746, 0.6277, 0.526, -1.983, 0.75, -2.148, 0.748, 0.7756, 1],
    [-2.13, 0.628, -2.092, 0.627, 0.6277, 0.526, -1.98, 0.631, -2.119, 0.628, 0.7573, 0],
    [-2.125, 0.612, -2.089, 0.607, 0.6277, 0.526, -1.955, 0.602, -2.106, 0.605, 0.7816, 1],
    [-2.116, 0.594, -2.08, 0.588, 0.6277, 0.526, -1.945, 0.586, -2.096, 0.586, 0.7786, 2],
  ],
  rows: { front: 2.128, begin: 1.163, foot: 1.08, top: 0.391, head: -0.24, rear: -0.83, high: -1.088, low: -1.592 }, whole: true,
  bends: [0.349, 0.403, 0.453, 0.69, 0.75, 0.8, 0.85], pillar: [0.9], waist: [[0.735, 1.35, 0.5, -0.2, -0.9], [0.875, 0.4, -0.3, -1.05]], splits: [[0.897, 1.502], [-1.437, -1.74]],
  wing: [0.349, 0.403, 0.453, 0.75, 0.8, 0.85], // a fold at 0.69 would touch the top of the wheel arch
  round: [[0.69, -1.437, -1.74], [0.75, -1.437, -1.74], [0.8, -1.437, -1.74], [0.85, -1.437]], hem: [[-1.74, 0.585], [-1.437, 0.582]],
  doors: [
    [[0.897, 0.852], [0.917, 0.813], [0.927, 0.72], [0.924, 0.575], [0.918, 0.468], [0.897, 0.291]], [[-0.178, 0.897], [-0.169, 0.8], [-0.162, 0.66], [-0.161, 0.522], [-0.168, 0.4], [-0.18, 0.291]],
    [[-1.117, 0.918], [-1.11, 0.8], [-1.086, 0.728], [-1.047, 0.686], [-0.988, 0.65], [-0.925, 0.611], [-0.862, 0.557], [-0.813, 0.497], [-0.783, 0.428], [-0.752, 0.31], [-0.725, 0.291]],
  ],
  framed: true, behind: [[-1.117, 0.918], [-1.08, 1.026], [-0.98, 1.139], [-0.88, 1.237], [-0.83, 1.275]], sill: [[-0.18, 0.2475], [0.897, 0.2475]],
  arches: [
    [[1.004, 0.252, 1], [1.008, 0.324, 0], [1.025, 0.41, 1], [1.057, 0.486, 0], [1.107, 0.557, 1], [1.175, 0.6125, 0], [1.26, 0.647, 1], [1.35, 0.658, 0], [1.431, 0.653, 1], [1.502, 0.632, 0], [1.601, 0.582, 1]],
    [[-0.783, 0.25, 1], [-0.788, 0.333, 0], [-0.809, 0.418, 1], [-0.849, 0.49, 0], [-0.907, 0.553, 1], [-0.984, 0.6, 0], [-1.056, 0.623, 1], [-1.132, 0.63, 0], [-1.208, 0.618, 1], [-1.319, 0.58, 1]],
  ],
  opens: { bonnet: [[1.163, 3], [2.128]], lid: [[-1.622, 3], [-2.144]] },
  windows: [
    [[0.74, 0.8765, 2], [0.74, 0.973, 1], [0.52, 1.138, 0], [0.42, 1.207, 1], [0.32, 1.264, 0], [0.22, 1.293, 1], [0.02, 1.316, 0], [-0.256, 1.3245, 2], [-0.178, 0.897, 2]],
    [[-0.178, 0.897, 2], [-0.256, 1.3245, 2], [-0.68, 1.313, 1], [-0.78, 1.294, 0], [-0.83, 1.275, 1], [-0.88, 1.237, 0], [-0.98, 1.139, 0], [-1.08, 1.026, 1], [-1.117, 0.918, 2], [-0.78, 0.911, 0]],
  ],
  corner: [[0.865, 0.874], [0.82, 0.907], [0.74, 0.973], [0.74, 0.8765]], rubber: [0.028, 0.035], bar: [[-0.813, 0.93], [-0.792, 0.93], [-0.817, 1.262], [-0.833, 1.25]],
  lined: ([x, y]) => x < 0.94 && x > -1.43 && y + x * 0.0235 > (x > 0.6 ? 0.86 : 0.889),
  bumpers: [
    {
      end: 1, joined: true, wheel: (y) => at([[0.255, 1.742], [0.315, 1.736], [0.392, 1.718], [0.477, 1.686], [0.54, 1.646], [0.582, 1.601]], y), hole: { z: 0.6429, low: 0.33, high: 0.465, narrow: 0.02, own: true, mat: TRIM },
      bend: [[2.177, 0, 1, 0, 0, 0, 0, 0, 2], [2.165, 0.3037, 1, 0, 0, 0, 0, 0, 0], [2.142, 0.5366, 0.97, 0, 0, 0, 0, 0.1, 1], [2.083, 0.6429, 0.8, 0, 0, 0.2, 0, 0.5, 2], [2.004, 0.7138, 0.65, 0, 0, 0.4, 0, 0.75, 0], [1.865, 0.7816, 0.5, 0, 0, 0.6, 0, 0.87, 0], [1.77, 0.807, 0.3, 0, 0, 0.8, 0, 0.95, 1], [1.62, 0.8353, 0, 0, 0, 1, 0, 1, 2]],
      levels: [[[0.25, 0.256], 0.069, [0.03, 0.035], 2], [[0.305, 0.31], 0.045, 0.018, 0], [[0.33, 0.34], 0.037, [0.012, 0.014], 1], [0.465, 0.022, [0.004, 0.002], 1], [0.5, 0, 0, 2], [0.53, 0.006, 0.002, 0], [0.55, 0, 0, 2]],
    },
    {
      end: -1, wheel: (y) => at([[0.29, -1.534], [0.355, -1.51], [0.414, -1.482], [0.486, -1.433], [0.551, -1.37], [0.58, -1.319]], y),
      bend: [[-2.175, 0, 1, -2.095, 0, 0, 0.6, 0, 2], [-2.171, 0.3544, 1, -2.088, 0.3544, 0, 0.6, 0, 0], [-2.165, 0.5569, 0.97, -2.073, 0.5467, 0, 0.597, 0.1, 1], [-2.158, 0.6683, 0.9, -2.065, 0.6328, 0.1, 0.594, 0.35, 1], [-2.12, 0.7442, 0.75, -2.03, 0.6784, 0.3, 0.59, 0.6, 2], [-2.03, 0.7948, 0.5, -1.97, 0.7391, 0.5, 0.588, 0.85, 0], [-1.84, 0.8222, 0.2, -1.84, 0.7816, 0.8, 0.586, 1, 0], [-1.38, 0.8363, 0, -1.319, 0.82959, 1, 0.58, 1, 2]],
      levels: [[[0.272, 0.29], 0.115, [0.04, 0.035], 2], [[0.325, 0.335], 0.08, 0.025, 0], [0.42, 0.025, 0.007, 0], [0.505, 0, 0, 2], [0.55, 0.008, 0.0035, 0], [0.6, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(WIRA.belt, x) + 0.012, floor: [[-1.4, 0.62], [-0.76, 0.3], [0.2, 0.3], [0.9, 0.3]], shelf: [-1.15, 0.94], bench: [-0.775, 0.91], dash: [0.62, 0.885], wheel: 0.84, hips: 0.55, head: 1.14, mirror: [0.42, 1.21] },
  skin: ({ rows, flat, front, foot, low, body }, r, c) => {
    if (c <= flat && r === foot) return TRIM; // below the windscreen, where the wipers rest
    if (r === front && c >= flat) return TRIM; // what is around the lamps
    const y = (rows[r - 1][0][1] + rows[r][0][1]) / 2;
    if (r <= low || y > 0.84) return PAINT;
    if (y < 0.612) return TRIM; // the gap above the bumper
    if (y < 0.628) return PAINT;
    if (flat === 3 && c < flat) return null; // near by the number plate lies in a hollow
    if (flat === 3 && c === flat && y > 0.745) { // and the lamps have a round corner beside it
      const [edge, line] = [rows[r - 1], rows[r]], under = mix3(edge[2], line[2], 0.41), beside = mix3(edge[2], edge[3], 0.17);
      body.add(PAINT, [edge[2], under, beside]);
      body.add(BLINK, [line[3], edge[3], beside, under, line[2]]);
      return null;
    }
    return c >= flat ? (y > 0.745 ? BLINK : TAIL) : PAINT;
  },
  seams: ({ rows, rim, row, on, front, begin, top, high, arches }) => {
    const lid = row(-1.622), edge = row(-2.144); // the boot lid
    return [
      rows[front].slice(0, 4), rows.slice(front, begin + 1).map((r) => r[3]), rows[begin].slice(0, 4), [arches[0].at(-1), rim[0]], [rim.at(-1), ...WIRA.hem.map(on), arches[1].at(-1)], rim.slice(top, high + 1),
      rows[lid].slice(0, 4), rows.slice(lid, edge + 1).map((r) => r[3]),
    ];
  },
  // The wheels of the XLi: a lip, a disc with five holes near the edge, and four bolts
  cap: ({ band, disc, piece }) => {
    band(RIM, 0.66, 0.92, 0.625, 0.97);
    band(RIM, 0.625, 0.97, 0.605, 0.8);
    band(RIM, 0.605, 0.8, 0.2, 0.87);
    disc(RIM, 0.2, 0.87);
    for (let i = 0; i < 5; i++) piece(TRIM, [[0.435, -0.23], [0.592, -0.34], [0.6, 0], [0.592, 0.34], [0.435, 0.23]].map(([rad, t]) => [rad, t + i * Math.PI * 0.4 + 0.3, 0.92 - rad * 0.17]));
    for (let i = 0; i < 4; i++) piece(TRIM, [[0.14, 0], [0.1875, -0.26], [0.235, 0], [0.1875, 0.26]].map(([rad, t]) => [rad, t + (i + 0.5) * Math.PI * 0.5, 0.9 - rad * 0.08]));
  },
  outside: wiraOutside,
  small: wiraSmall,
};

function wiraOutside(pen, { lod, near, on, rows, row, front, body, black }, { lay, plate, lump, mirrors }) {
  // The lamps. The two numbers of a place say which part of the glass it is, see K.head.
  const lens = (ring, out) => lay(1, HEAD, ring, out, ring.map(([z, y]) => [0.34 + (z - 0.5) * 1.8, (y - 0.555) / 0.11]));
  if (lod === 2) {
    lens(block(0.335, 0.655, 0.557, 0.665), 0.012);
    lay(-1, TAIL, block(0.34, 0.625, 0.63, 0.84), 0.015);
    return;
  }
  const out = near ? 0.004 : 0.008;
  // A piece over a part of the body between two rows: a0 to a1 of the way outwards in one column, t0 to t1 of the way from the first row to the second
  const over = (mat, [low, high], c, a0, a1, t0, t1, far = out, uv = null) => {
    const place = (a, t) => mix3(mix3(low[c - 1], high[c - 1], t), mix3(low[c], high[c], t), a);
    const ring = [place(a0, t0), place(a0, t1), place(a1, t1), place(a1, t0)], way = unit(spread(ring));
    black.add(mat, ring.map((p) => add(p, way, far)), uv);
  };
  // What lies over a fold of the body is cut there.
  const bent = (end, mat, ring, folds, far) => folds.reduce((parts, z) => parts.flatMap((part) => cut(part, (p) => p[0], z)), [ring]).forEach((part) => lay(end, mat, part, far));
  const oval = (x0, x1, y0, y1) => Array.from({ length: 8 }, (_, i) => {
    const t = ((i + 0.5) / 4) * Math.PI, round = (v) => Math.sign(v) * Math.abs(v) ** 0.7;
    return [(x0 + x1) / 2 + (round(Math.cos(t)) * (x1 - x0)) / 2, (y0 + y1) / 2 + (round(Math.sin(t)) * (y1 - y0)) / 2];
  });

  // The head lamps, wide and slim with a dark rim, and round the corner the amber indicator behind the same glass, whose tip is clear
  const nose = [rows[front - 1], rows[front]], clear = Array(4).fill([0.85, 0.5]);
  if (near) {
    lay(1, TRIM, [[0.4252, 0.552], [0.4252, 0.659], [0.355, 0.645], [0.325, 0.623], [0.3159, 0.595], [0.3215, 0.567], [0.3463, 0.554]], 0.002);
    lens([[0.4252, 0.566], [0.4252, 0.647], [0.359, 0.634], [0.3291, 0.604], [0.3362, 0.581], [0.3615, 0.568]], 0.004);
    over(HEAD, nose, 3, 0, 0.965, 0.1, 0.87, out, [[0.21, 0.08], [0.21, 0.85], [0.61, 0.95], [0.61, 0.05]]);
    over(BLINK, nose, 4, 0.08, 1, 0.07, 0.87);
    over(BLINK, nose, 5, 0, 1, 0.07, 0.87);
    over(HEAD, nose, 6, 0, 0.88, 0.07, 0.87, out, clear);
  } else {
    lens([[0.4252, 0.566], [0.4252, 0.647], [0.345, 0.628], [0.331, 0.598], [0.345, 0.572]], 0.006);
    over(HEAD, nose, 2, 0, 0.965, 0.1, 0.87, 0.006, [[0.21, 0.08], [0.21, 0.85], [0.61, 0.95], [0.61, 0.05]]);
    over(BLINK, nose, 3, 0.03, 0.54, 0.07, 0.87);
    over(HEAD, nose, 3, 0.54, 0.93, 0.07, 0.87, out, clear);
  }
  // Two slots on each side of the badge, a shield of chrome with a blue field
  if (near) wiraFront(pen, body);
  else {
    lay(1, TRIM, [[0.1, 0.6035], [0.31, 0.606], [0.317, 0.629], [0.085, 0.631]], 0.005);
    lay(1, TRIM, [[0.04, 0.562], [0.3, 0.567], [0.307, 0.59], [0.055, 0.59]], 0.005);
  }

  // The opening of the bumper: an upright beside the plate, two bars, and a panel with small holes at its outer end
  const end = (y) => mix(0.617, 0.6411, clamp01((y - 0.332) / 0.133)); // the opening is a little narrower below
  const lip = ([z, y], far = 0) => [at([[0, 2.177], [0.3038, 2.165], [0.5366, 2.142], [end(y), 2.083]], z) - mix(0.037, 0.022, clamp01((y - 0.335) / 0.13)) * at([[0.3038, 1], [0.5366, 0.97], [end(y), 0.8]], z) + far, y, z];
  const ahead = (mat, ring, far) => black.add(mat, backwards(ring).map((p) => lip(p, far))), inwards = (z0, z1, y0, y1, far) => black.add(SHADED, [lip([z0, y0], -far), lip([z1, y1], -far), lip([z1, y1], -0.002), lip([z0, y0], -0.002)], [[0.8, 0], [0.8, 0], [0.1, 0], [0.1, 0]]);
  if (!near) bent(1, PAINT, [[0.492, 0.33], [end(0.33), 0.33], [end(0.465), 0.465], [0.492, 0.465]], [0.5366], 0.008);
  else {
    ahead(PAINT, block(0.2936, 0.3088, 0.33, 0.465), -0.002);
    inwards(0.3088, 0.3088, 0.465, 0.33, 0.045);
    for (const y of [0.376, 0.418]) for (const [z0, z1] of [[0.3088, 0.4252], [0.4252, 0.492]]) {
      ahead(PAINT, block(z0, z1, y - 0.006, y + 0.006), -0.002);
      inwards(z0, z1, y + 0.006, y + 0.006, 0.045);
    }
    for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) {
      const z = 0.5505 + i * 0.017 + (r % 2) * 0.0085, y = 0.366 + r * 0.0175;
      lay(1, TRIM, [[z, y - 0.0068], [z + 0.0052, y], [z, y + 0.0068], [z - 0.0052, y]], 0.002);
    }
  }
  plate(1, 2.162, 0.405, 0.055, 0.012, 0.29);
  // A clear lamp at each corner of the bumper, and the pads
  const side = [[0.7817, 0.425], [0.7725, 0.447], [0.7513, 0.452], [0.726, 0.434], [0.7148, 0.396], [0.7209, 0.37], [0.7462, 0.37], [0.7705, 0.392]];
  if (near) lay(1, TRIM, side, 0.005);
  lay(1, HEAD, near ? side.map(([z, y]) => [mix(0.7483, z, 0.87), mix(0.411, y, 0.9)]) : [side[0], side[2], side[4], side[6]], 0.008, clear.concat(near ? clear : []));
  if (near) {
    bent(1, TRIM, oval(0.601, 0.718, 0.489, 0.53), [0.6429], 0.006);
    bent(1, PAINT, oval(0.6045, 0.7145, 0.492, 0.527), [0.6429], 0.01);
    bent(-1, TRIM, [[0, 0.483], [0.5, 0.483], [0.507, 0.49], [0.507, 0.515], [0.5, 0.522], [0, 0.522]], [0.3544], 0.006);
    bent(-1, PAINT, [[0, 0.4865], [0.498, 0.4865], [0.503, 0.492], [0.503, 0.513], [0.498, 0.5185], [0, 0.5185]], [0.3544], 0.01);
    bent(-1, TRIM, oval(0.6885, 0.7867, 0.489, 0.527), [0.7442], 0.006);
    bent(-1, PAINT, oval(0.692, 0.7832, 0.4925, 0.5235), [0.7442], 0.01);
  }

  // The back: amber above red. The gap of the boot lid goes through the lamps, and the number plate lies in a hollow between them.
  const [edge, line, foot] = rows.slice(row(-2.144)); // the upper edge of the lamps, where red begins, and their lower edge
  if (near) {
    const top = [0, 1, 2].map((k) => mix3(edge[k], line[k], 0.41)), [high, low] = [top, foot].map((r, i) => r.slice(0, 3).map((p) => add(p, [i ? 0.02 : 0.036, 0, 0])));
    for (const k of [0, 1]) {
      black.add(PAINT, [edge[k], top[k], top[k + 1], edge[k + 1]]);
      black.add(PAINT, [top[k], high[k], high[k + 1], top[k + 1]]);
      black.add(PAINT, [high[k], low[k], low[k + 1], high[k + 1]]);
      black.add(PAINT, [low[k], foot[k], foot[k + 1], low[k + 1]]);
    }
    black.add(PAINT, [high[2], low[2], foot[2], line[2], top[2]]);
    lay(-1, TRIM, [[0.6187, 0.747], [0.6287, 0.747], [0.6327, 0.838], [0.6227, 0.838]], 0.004);
    lay(-1, TRIM, [[0.4818, 0.742], [0.6287, 0.742], [0.6287, 0.748], [0.4818, 0.748]], 0.004);
    lay(-1, TRIM, [[0.4755, 0.628], [0.4835, 0.628], [0.4965, 0.742], [0.4885, 0.742]], 0.004);
    lay(-1, CLEAR, block(0.3473, 0.395, 0.677, 0.706), 0.004);
  }
  plate(-1, near ? 2.131 : 2.17, 0.71, 0.055, 0, 0.29);

  // Strips on the doors, the side lamp and the handles: ovals with a grip above and a dark bowl below
  lump(PAINT, [[-0.161, 0.493], [0.886, 0.493], [0.886, 0.514], [-0.161, 0.514]], near ? 0.013 : 0.012);
  lump(PAINT, [[-0.797, 0.5], [-0.171, 0.5], [-0.171, 0.522], [-0.797, 0.522]], near ? 0.013 : 0.011);
  if (near) {
    black.add(BLINK, aside(oval(1.005, 1.091, 0.6375, 0.684).map(on), 0.006));
    for (const [x, y] of [[-0.9195, 0.8065], [-0.0285, 0.793]]) {
      black.add(TRIM, aside(oval(x - 0.1, x + 0.1, y - 0.04, y + 0.04).map(on), 0.003));
      black.add(PAINT, aside(oval(x - 0.0955, x + 0.0955, y - 0.0365, y + 0.0365).map(on), 0.006));
      black.add(TRIM, aside([[x - 0.05, y - 0.002], [x - 0.045, y - 0.02], [x - 0.02, y - 0.0315], [x + 0.05, y - 0.0315], [x + 0.075, y - 0.02], [x + 0.085, y - 0.002]].map(on), 0.0085));
    }
  }
  mirrors(0.8475, [[0.65, 0.966, 0.0631, 0.0915], [0.669, 0.966, 0.068, 0.0963], [0.704, 0.963, 0.0665, 0.0944], [0.725, 0.958, 0.033, 0.047]], [[0.805, 0.905, 0.71], [0.715, 0.925, 0.8]], PAINT, 0.051, 0.32);
}

// Near by: two slots on each side of the badge, and the radiator in the opening of the bumper
function wiraFront(pen, body) {
  const skin = (z, y) => skinX(pen, WIRA, 1, z, y), on = ([z, y, out]) => [skin(z, y) + out, y, z];
  for (const ring of [[[0.069, 0.6035], [0.2886, 0.605], [0.3037, 0.609], [0.317, 0.629], [0.1296, 0.631], [0.0972, 0.623]], [[0.0273, 0.562], [0.255, 0.5645], [0.2935, 0.572], [0.3078, 0.588], [0.3027, 0.59], [0.0618, 0.59], [0.038, 0.574]]]) mouth(pen, body, skin, ring, { back: (z) => 2.099 - 0.048 * z, roll: [0.003, 0.005] });
  mouth(pen, body, skin, [[-0.1, 0.3335], [0.484, 0.3335], [0.492, 0.3415], [0.492, 0.457], [0.484, 0.465], [-0.1, 0.465]], { back: (z) => at([[0, 2.094], [0.28, 2.09], [0.3037, 2.055], [0.492, 2.035]], z), folds: [0.28, 0.3037], dark: [4] });
  // The badge: a shield of chrome with a blue field
  const outer = [[0, 0.568], [0.0142, 0.572], [0.0284, 0.5825], [0.0375, 0.595], [0.0486, 0.622], [0.0405, 0.631], [0.024, 0.6395], [0, 0.6405]], inner = [[0, 0.574], [0.012, 0.5775], [0.0245, 0.587], [0.0325, 0.598], [0.0425, 0.621], [0.036, 0.627], [0.022, 0.6335], [0, 0.6345]];
  relief(pen, CHROME, [...outer.map((p) => on([...p, 0.001])), ...inner.map((p) => on([...p, 0.01]))], outer.slice(1).map((_, i) => [i, i + 8, i + 9, i + 1]));
  relief(pen, BADGE, inner.map((p) => on([...p, 0.0095])), [turnOver(inner.map((_, i) => i))]);
}

// What one only sees near by: wipers, aerial, exhaust, mud flaps, the flap for the petrol and the lock of the boot.
function wiraSmall(pen, parts) {
  wipers(pen, parts, [0.78, 0.04], [0.245, 0.91], 0.3);
  rod(pen, [0.32, 1.325, 0.53], [0.06, 1.62, 0.55], 0.005, 0.003);
  // The exhaust in a dark cut-out of the bumper, on the left
  const low = ([z, y]) => [skinX(pen, WIRA, -1, z, y) - 0.004, y, z];
  for (const ring of [[[-0.625, 0.285], [-0.42, 0.285], [-0.435, 0.33], [-0.61, 0.33]], [[-0.61, 0.33], [-0.435, 0.33], [-0.49, 0.363], [-0.56, 0.363]]]) pen.look(TRIM, ring.map(low), [-1, 0, 0]);
  pen.tube(CHROME, [-1.9, 0.305, -0.5366], [-2.13, 0.305, -0.5366], 0.03, 0.03, 6, false);
  pen.look(TRIM, Array.from({ length: 6 }, (_, i) => [-2.127, 0.305 + Math.sin((i * Math.PI) / 3) * 0.03, -0.5366 + Math.cos((i * Math.PI) / 3) * 0.03]), [-1, 0, 0]);
  // The mud flaps behind the wheels are thin wedges
  for (const s of [-1, 1]) for (const [x0, y0, x1, y1] of [[-1.4, 0.42, -1.525, 0.19], [1.01, 0.4, 0.965, 0.18]]) {
    for (const way of [-1, 1]) pen.look(TRIM, [[x0 + way * 0.002, y0, s * 0.58], [x0, y0, s * 0.775], [x1, y1, s * 0.76], [x1, y1, s * 0.58]], [way, 0, 0]);
  }
  petrol(pen, parts, rounded(-1.437, -1.262, 0.719, 0.872, 0.036), [-1.35, 0.7955], 0.0765, 1, 0.03);
  const x = skinX(pen, WIRA, -1, 0, 0.876);
  pen.tube(CHROME, [x + 0.005, 0.876, 0], [x - 0.006, 0.876, 0], 0.013, 0.013, 6);
}
// ---------- the first Perodua Myvi ----------

// The hatchback of 2005, as the 1.3 with spoiler, fog lamps and alloy wheels. Length, width, height, wheelbase, track and tyres are those of Perodua, all
// other places were measured on photos of real cars, see docs/handover/myvi.md.
const MYVI = {
  bowls: [[1.6, 0.7725, 0.619, 0.062, 0.062, 4, true], [1.74, 0.374, 0.556, 0.034, 0.034, 2.5, true], [-1.68, 0.965, 0.64, 0.04, 0.04, 0.9, true], [-1.68, 0.862, 0.644, 0.041, 0.041, 0.9, true]],
  len: 3.72, wide: 1.665, r: 0.2915, tyre: 0.175, axles: [1.145, -1.295], track: [0.7275, 0.7325],
  seat: -0.1, seatZ: 0.35, belt: [[-1.475, 1.0488], [-1.133, 1.0448], [-0.317, 1.0166], [0.58, 0.9752]],
  width: [[-1.635, 0.7121], [-1.475, 0.7526], [-1.275, 0.7801], [-0.975, 0.7878], [-0.275, 0.8256], [0.425, 0.8261], [0.745, 0.8195], [1.025, 0.8041], [1.325, 0.7742], [1.505, 0.7468]],
  lean: [[0.3, 0.956], [0.41, 0.9694], [0.5, 0.9839], [0.65, 1], [0.8, 0.9928], [0.9, 0.9723], [0.95, 0.9504], [1, 0.9139], [1.1, 0.8929], [1.28, 0.8365], [1.4, 0.7875], [1.5, 0.7375]],
  tilt: 0.035,
  // wider at the shoulder behind, narrower beside the windscreen, and the groove in the doors
  pinch: (x, y) => 0.6121 * Math.max(0, y - 1.11) * Math.max(0, x + 0.175) - 0.0238 * clamp01((-x - 0.575) / 0.6) * Math.max(0, 1 - Math.abs(y + 0.035 * x - 1.03) / 0.12)
    + 0.0145 * at([[0.348, 0], [0.393, 1], [0.405, 0]], y + 0.018 * x) * at([[-0.79, 0], [-0.735, 1], [0.605, 1], [0.655, 0]], x),
  flares: [
    { crest: [[0, 0.41], [40, 0.435], [70, 0.443], [122.37, 0.4333]], edge: [[-6.808, 0.47334], [0.565, 0.47002], [40, 0.495], [90, 0.508], [110, 0.525], [125.83, 0.5859]], high: [[-9, 0.0126], [4, 0.0252], [90, 0.0445], [124, 0.0826]], turns: { crest: [12, 32, 52, 72, 92, 108], edge: [10.803, 50, 68, 90, 107] }, feet: [0.675] },
    { crest: [[-7.499, 0.42867], [2.163, 0.4253], [60, 0.432], [100, 0.44], [123.61, 0.4661]], edge: [[-6.606, 0.49831], [1.817, 0.49525], [90, 0.5], [100, 0.512], [110, 0.53], [123.28, 0.5777]], high: [[-9, 0.031], [4, 0.0616], [90, 0.059], [124, 0.1166]], turns: { crest: [15, 34, 52, 90, 107], edge: [13.544, 52.137, 68, 97, 111] }, feet: [-0.8, -0.87], simple: [36, 71, 104] },
  ],
  groove: { slope: -0.018, lines: [0.405, 0.393, 0.348], places: [0.655, 0.605, -0.735, -0.79] },
  bow: (x) => (x < -1.799 ? [5, 20] : 2.3), // the lower edge of the tailgate goes up late
  ribbon: [
    // the bonnet, and beside it the head lamps, which reach far around the corner
    [1.81, 0.6959, 1.759, 0.6878, 0.455, 0.846, 1.488, 0.7665, 1.706, 0.6707, 0.66, 2],
    [1.777, 0.7765, 1.698, 0.7786, 0.454, 0.793, 1.463, 0.7907, 1.56, 0.7856, 0.655, 1],
    [1.725, 0.8582, 1.617, 0.8451, 0.505, 0.713, 1.425, 0.8189, 1.55, 0.8471, 0.645, 0],
    [1.638, 0.9076, 1.516, 0.8925, 0.57, 0.737, 1.332, 0.8522, 1.45, 0.8875, 0.68, 1],
    [1.525, 0.9581, 1.395, 0.9187, 0.65, 0.746, 1.284, 0.8845, 1.345, 0.9076, 0.705, 0],
    [1.425, 0.9934, 1.335, 0.9228, 0.655, 0.794, 1.27, 0.9006, 1.31, 0.9157, 0.695, 2],
    [1.225, 1.0267, 1.187, 0.9661, 0.674, 0.868, 1.125, 0.9329, 0],
    [1.164, 1.0267, 1.026, 1.0065, 0.686, 0.882, 0.915, 0.9631, 1],
    // the windscreen and its pillars, whose sides have to be straight
    [1.115, 1.0539, 0.925, 1.0287, 0.668, 0.838, 0.8, 0.9823, 2],
    [1, 1.1215, 0.8284, 1.0902, 0.6559, 0.838, 0.751, 1.0559, 0, 0],
    [0.877, 1.19, 0.7254, 1.1559, 0.6429, 0.837, 0.688, 1.1295, 0, 1],
    [0.757, 1.2556, 0.625, 1.2199, 0.6303, 0.837, 0.615, 1.2112, 0, 0],
    [0.575, 1.3514, 0.4742, 1.316, 0.6113, 0.836, 0.46, 1.309, 0, 0],
    [0.341, 1.4654, 0.281, 1.4391, 0.587, 0.835, 0.233, 1.423, 2],
    // the roof
    [-0.045, 1.5425, -0.065, 1.5178, 0.535, 0.822, -0.075, 1.4906, 1],
    [-0.405, 1.5506, -0.405, 1.5304, 0.52, 0.827, -0.394, 1.4996, 1],
    [-0.955, 1.537, -0.925, 1.5168, 0.515, 0.835, -0.835, 1.488, 2],
    [-1.175, 1.5168, -1.175, 1.4966, 0.515, 0.835, -1.226, 1.4502, 0],
    [-1.305, 1.5037, -1.285, 1.4825, 0.515, 0.835, -1.313, 1.422, 1],
    [-1.41, 1.4936, -1.385, 1.4654, 0.512, 0.84, -1.343, 1.4205, 0],
    // the tailgate with the rear window
    [-1.535, 1.4442, -1.491, 1.4311, 0.51, 0.843, -1.375, 1.4119, 2],
    [-1.574, 1.3968, -1.518, 1.3948, 0.518, 0.849, -1.425, 1.3716, 0],
    // beside it the tail lamps, red above and clear below
    [-1.675, 1.2566, -1.618, 1.2566, 0.552, 0.824, -1.564, 1.19, -1.588, 1.2314, 0.601, 1],
    [-1.722, 1.1628, -1.664, 1.1628, 0.564, 0.816, -1.565, 1.1547, -1.648, 1.1598, 0.63, 0],
    [-1.75, 1.069, -1.687, 1.069, 0.569, 0.808, -1.585, 1.069, -1.672, 1.069, 0.64, 0],
    [-1.765, 1.0317, -1.697, 1.0246, 0.571, 0.806, -1.593, 1.0125, -1.682, 1.0206, 0.648, 2],
    [-1.797, 0.8068, -1.717, 0.827, 0.579, 0.829, -1.609, 0.8582, -1.695, 0.8421, 0.665, 0],
    [-1.8, 0.6293, -1.715, 0.7715, 0.579, 0.869, -1.617, 0.8391, -1.697, 0.7917, 0.66, 2],
  ],
  rows: { begin: 1.115, foot: 1.115, top: 0.341, head: -0.405, rear: -1.305, high: -1.535, low: -1.765 }, bordered: true, whole: true,
  bends: [0.65, 0.8, 0.9, 0.95, 1.0052], wing: [0.9, 0.95], spare: 1, pillar: [1.11, 1.3], waist: [[0.74, 1.145, 0.745, 0.2, [0.05, 0.63], [-0.89, 0.52], [-1.22, 0.825]], [0.9, 0.95, 0.4, -0.3, -1, -1.4]], splits: [[[1.145, 0.86, 0.91]], []],
  round: [[0.8, -1.4], [0.9, -1.4], [0.95, -1.4], [1.0052, -1.4]],
  tip: 1,
  doors: [
    [[0.8, 0.9823], [0.7296, 0.98], [0.738, 0.9379], [0.76, 0.7564], [0.758, 0.6565], [0.75042, 0.58705], [0.747, 0.5557], [0.71, 0.354], [0.708, 0.3147], [0.69, 0.296]],
    [[-0.317, 1.0166], [-0.29, 0.9066], [-0.273, 0.8068], [-0.261, 0.6555], [-0.267, 0.5042], [-0.27267, 0.40991], [-0.27339, 0.39792], [-0.27609, 0.35297], [-0.279, 0.3046]],
    [[-1.266, 1.0206], [-1.223, 0.8028], [-1.21835, 0.78511], [-1.21, 0.7533], [-1.19678, 0.71567], [-1.193, 0.7049], [-1.1291, 0.6663], [-1.013, 0.585], [-0.9377, 0.474], [-0.927, 0.4034], [-0.913, 0.3378], [-0.88, 0.3076]],
  ],
  behind: [[-1.266, 1.0206], [-1.27112, 1.04969], [-1.28968, 1.15514], [-1.32333, 1.34632], [-1.326, 1.3615], [-1.328, 1.3998]], sill: [[-0.28, 0.2239]],
  arches: [
    [[0.809, 0.237, 1], [0.812, 0.358, 0], [0.8335, 0.4518, 1], [0.873, 0.5406, 0], [0.915, 0.592, 1], [0.97, 0.6323, 0], [1.035, 0.6596, 0], [1.13, 0.6747, 1], [1.216, 0.6656, 0], [1.281, 0.6485, 1], [1.349, 0.6212, 1]],
    [[-0.943, 0.237, 1], [-0.95, 0.353, 0], [-0.972, 0.4407, 1], [-1.017, 0.5244, 0], [-1.06, 0.5698, 0], [-1.11, 0.6061, 1], [-1.195, 0.6414, 0], [-1.301, 0.6555, 1], [-1.415, 0.6354, 0], [-1.48, 0.6061, 1]],
  ],
  joints: [[[1.377, 0.6575, 0]], [[-1.612, 0.7745, 1], [-1.553, 0.6797, 0]]],
  opens: { bonnet: [[1.164, 3], [1.81]], lid: [[-1.41, 3], [-1.8]], hatch: true },
  windows: [
    [[0.58, 0.9752, 2], [0.567, 1.2031, 1], [0.494, 1.2637, 0], [0.278, 1.3695, 1], [0.145, 1.4159, 0], [-0.035, 1.4507, 2], [-0.315, 1.4694, 2], [-0.239, 1.0226, 2]],
    [[-0.39, 1.0256, 2], [-0.453, 1.4694, 2], [-0.825, 1.4583, 0], [-1.075, 1.4331, 1], [-1.248, 1.4058, 0], [-1.279, 1.3776, 2], [-1.202, 1.185, 0], [-1.133, 1.0448, 2]],
  ],
  corner: [[0.8, 0.9823], [0.684, 1.1043, 0], [0.567, 1.2031], [0.58, 0.9752], [0.7296, 0.98, 0]], panes: [0.02, 0.012], shoulder: [[-0.5, 1.03]], rubber: [0.022, 0.02], bar: [[-1.032, 1.0438, 0.004], [-1.077, 1.4311, 0.004], [-1.095, 1.428, 0.004], [-1.055, 1.0448, 0.004]],
  lined: ([x, y]) => x < 0.94 && x > -1.72 && y + x * 0.035 > 0.945,
  bumpers: [
    {
      end: 1, joined: true, wheel: (y) => at([[0.2138, 1.491], [0.2945, 1.502], [0.352, 1.496], [0.4125, 1.487], [0.473, 1.469], [0.5305, 1.439], [0.5799, 1.397], [0.6212, 1.349]], y), lip: true, hole: { z: 0.48, low: 0.3278, high: 0.4437, narrow: 0, own: true, mat: TRIM },
      bend: [[1.86, 0, 1, 0, 0, 0, 2], [1.852, 0.1925, 1, 0, 0, 0, 0], [1.818, 0.385, 0.97, 0, 0, 1, 1], [1.785, 0.48, 0.92, 0, 0, 1, 2], [1.682, 0.651, 0.68, 0, 0, 1, 0], [1.605, 0.728, 0.48, 0, 0, 1, 0], [1.53, 0.778, 0.28, 0, 0, 1, 1], [1.465, 0.815, 0.05, 0, 0, 1, 0], [1.345, 0.8325, 0, 0, 0, 1, 2]],
      levels: [[[0.2521, 0.2138], 0.035, [0.02, 0.03], 2], [[0.2585, 0.2215], 0.0155, [0.009, 0.013], 0], [[0.283, 0.248], 0.0105, [0.006, 0.009], 0], [[0.289, 0.254], 0.021, [0.012, 0.017], 0], [0.3278, 0, 0, 1], [0.4437, 0, 0, 1], [0.6051, 0, 0, 2], [0.7, 0, 0, 2]],
    },
    {
      end: -1, joined: true, ledge: 0.5, wheel: (y) => at([[0.2461, -1.645], [0.2915, -1.64], [0.351, -1.631], [0.4095, -1.62], [0.4679, -1.6], [0.5224, -1.569], [0.5708, -1.526], [0.6061, -1.48]], y),
      bend: [[-1.86, 0, 1, 0, 0, 0, 2], [-1.85, 0.25, 1, 0, 0, 1, 0], [-1.791, 0.5, 0.97, 0, 0, 1, 1], [-1.76, 0.585, 0.9, 0, 0, 1, 2], [-1.73, 0.645, 0.75, 0, 0, 1, 0], [-1.695, 0.71, 0.55, 0, 0, 1, 0], [-1.665, 0.76, 0.3, 0, 0, 1, 1], [-1.625, 0.808, 0.1, 0, 0, 1, 1], [-1.575, 0.824, 0, 0, 0, 1, 0], [-1.475, 0.8325, 0, 0, 0, 1, 2]],
      levels: [[[0.2824, 0.2642], 0.004, 0.004, 2], [0.3227, 0, 0, 0], [[0.3288, 0.3772], [0, 0.012], 0.008, 0], [[0.3389, 0.3933], 0, 0, 1], [0.595, 0.008, 0.004, 2], [0.65, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(MYVI.belt, x) + 0.012, floor: [[-1.5, 0.69], [-0.9, 0.32], [0.2, 0.32], [0.78, 0.32]], shelf: [-1.25, 0.96], bench: [-0.92, 0.98], dash: [0.56, 0.98], wheel: 0.95, hips: 0.66, head: 1.26, mirror: [0.36, 1.36] },
  skin: ({ rows, row, flat, foot, body }, r, c) => {
    if (c <= flat) return r === foot ? TRIM : PAINT; // below the windscreen, where the wipers rest
    const front = r <= row(1.425), cell = [rows[r - 1][c - 1], rows[r][c - 1], rows[r][c], rows[r - 1][c]];
    // Near by the glass is dark along its edge, further away only below and above.
    const rim = ([i, j]) => i === 0 || i === row(1.425) || j === flat || j === rows[0].length - 1, corners = [[r - 1, c - 1], [r, c - 1], [r, c], [r - 1, c]];
    if (front) body.add(HEAD, cell, cell.map(([, y], i) => [0.95, flat < 3 ? at([[0.67, 0.08], [0.7725, 0.5], [0.8425, 0.8], [0.93, 0.95]], y) : rim(corners[i]) ? 0 : 0.6]));
    if (front) return null;
    return r <= row(-1.675) ? PAINT : r <= row(-1.765) ? TAIL : CLEAR;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lamp = row(1.425), lid = row(1.164), roof = row(-1.41), high = row(-1.675), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], k(0, lid), rows[lid].slice(0, 4), rim.slice(0, lamp + 1), rows[lamp].slice(3), [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      rows[roof].slice(0, 4), k(roof, end), rows[end], rim.slice(high), rows[high].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // the tailgate, the tail lamps, and the rear bumper
    ];
  },
  // Alloy wheels: five broad spokes that lean, dark behind them, and four bolts. Those of the left side are the same part, so they are turned, not mirrored.
  cap: ({ band, disc, piece, side }) => {
    const metal = (ring) => piece(RIM, ring.map(([rad, t, off = 0.9]) => [rad / 0.2915, side > 0 ? t : Math.PI - t, off]));
    band(RIM, 0.69, 0.92, 0.655, 1);
    band(RIM, 0.655, 1, 0.62, 0.9);
    disc(TRIM, 0.62, 0.55);
    // An opening goes from 25 to 34 degrees near the middle and from 26 to 63 degrees outside. One edge has a bright bevel.
    const a = (turn, i) => ((turn + i * 72) * Math.PI) / 180;
    for (let i = 0; i < 5; i++) {
      metal([[0.092, a(34, i)], [0.173, a(63, i)], [0.171, a(98, i)], [0.086, a(97, i)]]);
      metal([[0.171, a(26, i)], [0.173, a(63, i)], [0.184, a(63, i)], [0.184, a(44, i)], [0.184, a(26, i)]]);
      metal([[0.173, a(63, i)], [0.171, a(98, i)], [0.184, a(98, i)], [0.184, a(80, i)], [0.184, a(63, i)]]);
      metal([[0.092, a(34, i)], [0.094, a(29, i), 0.7], [0.169, a(59.5, i), 0.7], [0.173, a(63, i)]]);
    }
    metal(Array.from({ length: 5 }, (_, i) => [[0.086, a(25, i)], [0.092, a(34, i)]]).flat());
    for (let i = 0; i < 4; i++) {
      const t = ((55 + i * 90) * Math.PI) / 180;
      piece(TRIM, [[0.032, 0], [0.05, -0.36], [0.068, 0], [0.05, 0.36]].map(([rad, d]) => [rad / 0.2915, side > 0 ? t + d : Math.PI - t - d, 0.92]));
    }
  },
  outside: myviOutside,
  small: myviSmall,
};

// The spoiler: its rear edge from the middle to the end, and where its lower side meets the tailgate.
const SPOILER = [[[-1.702, 1.4715, 0], [-1.644, 1.4695, 0.25], [-1.615, 1.46, 0.45], [-1.58, 1.445, 0.497], [-1.517, 1.409, 0.517]], [[-1.548, 1.434, 0], [-1.532, 1.4285, 0.25], [-1.522, 1.419, 0.43]]];
const DULL = { hex: 0x7b8186, kind: K.metal }; // chrome that mirrors something dark
const REFLECTOR = { hex: 0x8c201c, kind: K.metal }; // as red as a tail lamp, but without a light of its own

function myviOutside(pen, { lod, near, on, row, rows, black, body }, { lay, plate, lump, mirrors }) {
  const around = (z, y, rad, n = 8) => Array.from({ length: n }, (_, i) => [z + Math.cos(((i + 0.5) / n) * Math.PI * 2) * rad, y + Math.sin(((i + 0.5) / n) * Math.PI * 2) * rad]);
  if (lod === 2) {
    lay(1, HEAD, [[0.47, 0.71], [0.7, 0.77], [0.69, 0.88], [0.54, 0.87]], 0.03, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(-1, TAIL, [[0.57, 1.035], [0.67, 1.03], [0.63, 1.2], [0.56, 1.25]], 0.02);
    return;
  }
  const out = near ? 0.004 : 0.01;
  // A round piece that follows the body: triangles around its middle. uv: how far out the pattern of the lamp goes there, see K.head.
  const disc = (end, mat, z, y, rad, n, far, uv = null) => {
    const ring = around(z, y, rad, n);
    ring.forEach((p, i) => lay(end, mat, [p, ring[(i + 1) % n], [z, y]], far, uv && [p, ring[(i + 1) % n], [z, y]].map(([a, b]) => [0.34 + ((a - z) / rad) * uv, 0.5 + ((b - y) / rad) * uv * 2])));
  };
  // What lies over a fold of the body is cut there: at a distance z from the middle, or at a height y.
  const bent = (end, mat, ring, zs, ys = [], far = out) => {
    let parts = [ring];
    for (const [k, v] of [...zs.map((z) => [0, z]), ...ys.map((y) => [1, y])]) parts = parts.flatMap((part) => cut(part, (p) => p[k], v));
    for (const part of parts) lay(end, mat, part, far);
  };

  // The grille is black, slim, and wider above. Its upper edge is that of the bonnet, so a part of it lies on the bonnet's lowest strip.
  const [middle, half, fold] = rows[0].map((p) => p[1]), seam = (z) => at([[0, middle], [rows[0][1][2], half], [rows[0][2][2], fold]], z);
  if (near) myviGrille(pen, body, seam, rows[0][2][2], mix(0.1925, rows[0][1][2], (0.6215 - 0.6051) / (rows[0][1][1] - 0.6051)));
  else lay(1, TRIM, [[0, 0.611], [0.3, 0.63], [0.385, 0.692], [0, middle]], out);

  // The bumper: at both ends of the opening a clear fog lamp
  const fog = [[0.48, 0.4437], [0.619, 0.3812], [0.651, 0.3096], [0.487, 0.3116]];
  if (near) myviOpening(pen, body);
  else lay(1, HEAD, fog, out, fog.map(([z, y]) => [clamp01(0.34 + (z - 0.546) * 4.5), clamp01(0.5 + (y - 0.37) * 9)]));
  // Its lower edge meets the opening. Near by the frame of the plate does that.
  plate(1, near ? 1.875 : 1.867, near ? 0.502 : 0.5, near ? 0.055 : 0.057, near ? -0.009 : 0);
  if (near) { // its frame goes back to the bumper
    pen.look(TRIM, [[1.871, 0.561, -0.254], [1.871, 0.561, 0.254], [1.838, 0.561, 0.254], [1.838, 0.561, -0.254]], [0, 1, 0]);
    for (const s of [-1, 1]) pen.look(TRIM, [[1.88, 0.443, s * 0.254], [1.871, 0.561, s * 0.254], [1.838, 0.561, s * 0.254], [1.838, 0.443, s * 0.254]], [0, 0, s]);
  }
  // In the head lamp the indicator in the lower inner corner; its round reflector is one of the bowls. The tail lamps are red above. Below, behind clear glass, the indicator and the reversing lamp
  if (near) {
    disc(1, BLINK, 0.475, 0.727, 0.028, 12, 0.008);
    disc(-1, CLEAR, 0.64, 0.965, 0.044, 12, 0.007);
    disc(-1, BLINK, 0.64, 0.965, 0.028, 8, 0.011);
    disc(-1, CLEAR, 0.644, 0.862, 0.045, 12, 0.007);
  } else for (const [end, z, y, rad] of [[1, 0.475, 0.727, 0.03], [-1, 0.64, 0.965, 0.042]]) lay(end, BLINK, around(z, y, rad, 4), 0.012);
  bent(-1, REFLECTOR, [[0.494, 0.343], [0.655, 0.348], [0.645, 0.3695], [0.566, 0.379], [0.494, 0.385]], near ? [0.585] : [], [], near ? 0.006 : 0.012);
  plate(-1, near ? 1.803 : 1.8, 0.829, 0.055);
  if (near) {
    // Above the plate a panel stands out, more at its lower edge
    const panel = [[0, 1.0246, 0.003], [0.235, 1.0246, 0.003], [0.357, 1.0246, 0.003], [0.333, 0.9107, 0.02], [0.235, 0.9107, 0.02], [0, 0.9107, 0.02]].map(([z, y, far]) => [skinX(pen, MYVI, -1, z, y) - far, y, z]);
    const under = panel.slice(3).map(([, y, z]) => [skinX(pen, MYVI, -1, z, y), y, z]);
    black.add(PAINT, [panel[0], panel[5], panel[4], panel[1]]);
    black.add(PAINT, [panel[1], panel[4], panel[3], panel[2]]);
    black.add(PAINT, [panel[5], under[2], under[1], panel[4]]);
    black.add(PAINT, [panel[4], under[1], under[0], panel[3]]);
    black.add(PAINT, [panel[2], panel[3], under[0]]);
    const badge = (mat, ring, far) => black.add(mat, ring.map(([z, y]) => [skinX(pen, MYVI, -1, z, y) - mix(0.003, 0.02, (1.0246 - y) / 0.1139) - far, y, z]));
    badge(DULL, [[0, 0.937], [0.03, 0.943], [0.0525, 0.969], [0.03, 0.995], [0, 1.001]], 0.004);
    badge(CHROME, [[0, 0.946], [0.022, 0.95], [0.04, 0.969], [0.022, 0.988], [0, 0.992]], 0.006);
  }

  spoiler(black, near, rows[row(near ? -1.41 : -1.305)], SPOILER);

  if (near) grips(pen, { on, body, black }, lump, [[-0.144, 0.8794], [-1.0675, 0.9036]]);
  mirrors(0.815, [[0.45, 1.08, 0.066, 0.07], [0.475, 1.08, 0.073, 0.076], [0.545, 1.077, 0.068, 0.072], [0.6, 1.07, 0.042, 0.05]], [[0.62, 1.03, 0.72], [0.56, 1.05, 0.77]], PAINT, 0.05, 0.25, TRIM);
  // Around the outer corner of the mirrors runs a clear strip.
  const strip = [[0.5994, 0.8307], [0.5913, 0.863], [0.5407, 0.8824], [0.5004, 0.888]];
  if (near) for (const s of [-1, 1]) for (let i = 1; i < strip.length; i++) {
    const [[x0, z0], [x1, z1]] = [strip[i - 1], strip[i]];
    pen.look(REVERSE, [[x0, 1.058, s * z0], [x1, 1.058, s * z1], [x1, 1.098, s * z1], [x0, 1.098, s * z0]], [z1 - z0, 0, s * (x0 - x1)]);
  }
}

// The slim grille between bumper and bonnet: one opening in the paint of both. In the bumper it is a slot with a bar of chrome in it. What lies on the lowest strip of the bonnet moves with that, so it is no
// slot: something black, a little deeper than the paint. seam(z): the lower edge of the bonnet. fold: how far out both meet. bend: how far out the paint of the bumper is folded below the slot. A corner of
// the slot lies there, or a splinter of paint would be left between the fold and the outline.
function myviGrille(pen, body, seam, fold, bend) {
  const skin = (z, y) => skinX(pen, MYVI, 1, z, y), top = (z) => [skin(z, seam(z)), seam(z), z], back = ([, , z]) => skin(z, seam(z) - 0.002) - 0.022, columns = [0, 0.1925, fold], roll = { mat: SHADED, wide: 0.003, deep: 0.0045, look: [0, 0.57], shade: ROLL };
  const ring = [[-0.1, 0.611], [0, 0.611], [bend, 0.6215], [0.27, 0.6273], [0.313, 0.6337], [0.337, 0.643], [0.355, 0.656], [fold, seam(fold)], [0.41, 0.708], [0.385, 0.715], [0.28, 0.7105], [0.1908, 0.7055], [0, 0.7005], [-0.1, 0.7005]];
  body.open(1, ring, (edges) => {
    pen.name('bonnet');
    const line = rim(pen, edges.filter(({ nr }) => nr > 6), [{ ...roll, shade: [0.4, 0.85] }]).flat().sort((a, b) => a[2] - b[2]).filter((q, i, list) => !i || q[2] - list[i - 1][2] > 1e-5);
    between(pen, DEEP, columns.map(top), line, unit([0.9, 0.44, 0]), 0.3);
    pen.name('under');
    rim(pen, edges.filter(({ nr }) => nr < 7), [roll, { mat: DEEP, wide: 0.011, deep: 0.004, look: [0.2, 0.45], shade: [0, 0.3] }, { mat: DEEP, wide: 0.012, x: back, look: [1, 1], shade: [0.3, 0.9] }], (x, z) => seam(z) - 0.0005 - 0.55 * (skin(z, seam(z)) - x)); // below the edge of the bumper, which slopes down under the bonnet
    for (const [a, b] of [[0, 1], [1, 2]].map((pair) => pair.map((i) => columns[i]))) {
      const deep = (z, y, more = 0) => [back([0, 0, z]) + more, y, z];
      twice(pen, DEEP, [top(a), top(b), deep(b, seam(b) - 0.013), deep(a, seam(a) - 0.013)], Array(4).fill(unit([0.4, -0.9, 0])), [[0.6, 0], [0.6, 0], [0.95, 0], [0.95, 0]]);
      twice(pen, FINS, [deep(b, 0.606), deep(a, 0.606), deep(a, seam(a) - 0.013), deep(b, seam(b) - 0.013)], Array(4).fill([1, 0, 0]), [[9, 0.606], [9, 0.606], [9, seam(a) - 0.013], [9, seam(b) - 0.013]]); // only tubes, no fins
    }
    // The bar is half round. Its end bends back into the edge of the slot.
    slat(pen, CHROME, [[0, 0.658, 0], [0.1925, 0.664, 0], [0.338, 0.6724, 0], [0.363, 0.6742, 0.009]].map(([z, y, deep]) => [skin(z, y) - deep, y, z]), HALF);
    pen.name('body');
  }, [[0, 1, 12, 13], [1, 2, 11, 12], [2, 3, 4, 5, 6, 7, 9, 10, 11], [7, 8, 9]]);

  // On the edge of the bonnet a chrome wing with a ridge along it, and on that an oval badge: a round ring, and what it holds bulges out a little
  const on = ([z, y, out]) => [skin(z, y) + out, y, z], wing = [[0, 0.7065, 0], [0.014, 0.711, 0], [0.03, 0.734, 0], [0.075, 0.7455, 0], [0.185, 0.7575, 0], [0, 0.738, 0.008], [0.03, 0.7465, 0.0075], [0.075, 0.752, 0.006], [0.1838, 0.7605, 0.002], [0, 0.759, 0], [0.075, 0.759, 0], [0.182, 0.7635, 0]].map(on);
  relief(pen, DULL, wing, [[0, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 8, 4]]);
  relief(pen, CHROME, wing, [[6, 5, 9, 10, 7], [7, 10, 11, 8]]);
  emblem(pen, on, 0.7458, 0.031, 0.0153, false);
}

// The wide opening of the bumper: two thick bars and the radiator behind them, and at each end a fog lamp in a black socket. The paint turns inwards all around.
function myviOpening(pen, body) {
  const skin = (z, y) => skinX(pen, MYVI, 1, z, y), BACK = 1.742, cover = (z) => skin(z, 0.36) - 0.0185, ring = [[-0.1, 0.3278], [0.4685, 0.3278], [0.483, 0.3116], [0.64, 0.3098], [0.65, 0.3165], [0.642, 0.3399], [0.629, 0.3645], [0.608, 0.3885], [0.531, 0.4316], [0.48, 0.4437], [-0.1, 0.4437]];
  body.open(1, ring, (edges) => {
    const from = (a, b) => edges.filter(({ nr }) => nr >= a && nr <= b), roll = { mat: SHADED, wide: 0.004, deep: 0.007, look: [0, 0.57], shade: ROLL }, wall = (from, to) => ({ mat: DEEP, wide: 0.004, x: BACK, look: [1, 1], shade: [from, to] });
    // Below: paint and the floor. Around the lamp: paint and a frame that slants back to the glass. Above it is black from the start: behind the lower edge of the
    // plate a line of paint would be a row of dots.
    const frame = { mat: DEEP, wide: 0.0125, x: ([, , z]) => cover(z) - 0.0005, look: [0.45, 0.65], shade: [0.1, 0.5] };
    rim(pen, from(0, 0), [roll, wall(0.3, 0.92)]);
    rim(pen, from(1, 6), [roll, frame]);
    rim(pen, from(7, 8), [{ ...roll, shade: [0.4, 0.85] }, frame]);
    rim(pen, from(9, 9), [{ ...roll, mat: DEEP, shade: [0.3, 0.7] }, wall(0.7, 0.96)]);
    // The glass of the lamp, a little larger than the frame leaves free
    const glass = [...[2, 3, 4, 5, 6, 7, 8].map((k) => from(k, k)[0].ends[1]), from(8, 8).at(-1).ends[0]].map(({ p, into }) => { const [, y, z] = add(p, into, 0.011); return [cover(z), y, z]; }), ahead = unit(spread(glass)), flip = ahead[0] < 0;
    twice(pen, HEAD, flip ? backwards(glass) : glass, glass.map(() => (flip ? ahead.map((v) => -v) : ahead)), glass.map(() => [0, 0]));
    // The post between the opening and the lamp
    const post = [[0.4695, null], [0.4695, 0.0072], [0.4845, 0.0072], [0.501, 0.0168]].map(([z, deep], i) => [i < 2 ? 0.326 : 0.3135, 0.441].map((y) => [deep === null ? BACK : skin(z, y) - deep, y, z]));
    post.slice(1).forEach(([a, b], i) => { const [c, d] = post[i]; twice(pen, i ? BAR : DEEP, [a, c, d, b], Array(4).fill([[0, 0, -1], [0.92, 0, 0.38], [0.6, 0, 0.8]][i]), [[[0.4, 0], [0.95, 0], [0.95, 0], [0.4, 0]], null, null][i] ?? Array(4).fill([0.15 * i, 0])); });
    for (const y of [0.358, 0.398]) slat(pen, BAR, [0, 0.1925, 0.385, 0.472].map((z) => [skin(z, y), y, z]), THICK); // from below nobody looks at them
    twice(pen, FINS, [[BACK, 0.31, 0.5], [BACK, 0.31, 0], [BACK, 0.46, 0], [BACK, 0.46, 0.5]], Array(4).fill([1, 0, 0]), [[0.5, 0.31], [0, 0.31], [0, 0.46], [0.5, 0.46]]);
  }, [[0, 1, 9, 10], [1, 2, 3, 4, 5, 6, 7, 8, 9]]);
}

// What one only sees near by: wipers, aerial, the name, the flap for the petrol and those for the tow hook.
function myviSmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04]);
  petrol(pen, parts, Array.from({ length: 12 }, (_, i) => [-1.405 + Math.cos((i / 6) * Math.PI) * 0.075, 0.891 + Math.sin((i / 6) * Math.PI) * 0.0735]), [-1.405, 0.891], 0.072, -1, 0.03);
  const back = (z, y, out = 0) => [skinX(pen, MYVI, -1, z, y) - out, y, z];
  // Round covers for the tow hook, with a dark line around: in front on the right, at the back on the left
  for (const [end, z, y, rad] of [[1, 0.42, 0.521, 0.024], [-1, -0.48, 0.538, 0.0275]]) {
    const place = (a) => { const p = [z + Math.cos(a) * rad, y + Math.sin(a) * rad]; return [skinX(pen, MYVI, end, ...p) + end * 0.003, p[1], p[0]]; }, centre = [skinX(pen, MYVI, end, z, y) + end * 0.003, y, z];
    for (let i = 0; i < 12; i++) {
      const piece = [place((i * Math.PI) / 6), place(((i + 1) * Math.PI) / 6), centre];
      pen.look(PAINT, piece, [end, 0, 0], piece.map((p) => [p === centre ? rad : 0.0012, p[1]]));
    }
  }
  // Below the panel the plate lies in a hollow: its lower edge looks up, and its sides look inwards.
  for (const [way, ring] of [[[-0.5, 0.86, 0], [[0, 0.741], [0, 0.722], [0.231, 0.726], [0.246, 0.743]]], [[-0.7, 0, -0.7], [[0.333, 0.9107], [0.312, 0.9107], [0.246, 0.743], [0.262, 0.748]]], [[-0.7, 0, -0.7], [[0.262, 0.748], [0.246, 0.743], [0.231, 0.726]]]]) for (const s of [-1, 1]) {
    const pts = ring.map(([z, y]) => back(s * z, y, 0.003));
    pen.face(PAINT, dot(spread(pts), [-1, 0, 0]) < 0 ? backwards(pts) : pts, pts.map(() => [way[0], way[1], s * way[2]]), pts.map(() => [9, 0.8]));
  }
  // The name on the tailgate, in letters that lean
  const stroke = (a, b, wide = 0.0075) => {
    const [z0, y0, z1, y1] = [...a, ...b], [dz, dy] = Math.abs(z1 - z0) > Math.abs(y1 - y0) ? [0, wide / 2] : [wide / 2, 0];
    pen.look(CHROME, [back(z0 - dz, y0 - dy, 0.006), back(z1 - dz, y1 - dy, 0.006), back(z1 + dz, y1 + dy, 0.006), back(z0 + dz, y0 + dy, 0.006)], [-1, 0, 0]);
  };
  for (const [a, b] of [[[0.347, 0.732], [0.37, 0.764]], [[0.37, 0.762], [0.383, 0.739]], [[0.383, 0.739], [0.418, 0.7605]], [[0.4, 0.732], [0.422, 0.764]],
    [[0.436, 0.759], [0.445, 0.742]], [[0.429, 0.732], [0.462, 0.759]], [[0.467, 0.759], [0.475, 0.733]], [[0.475, 0.733], [0.498, 0.759]], [[0.504, 0.732], [0.516, 0.758]], [[0.52, 0.764], [0.523, 0.77]]]) stroke(a, b);
  // The wiper of the rear window
  rod(pen, back(0.19, 0.988, 0.012), back(0.1, 1.074, 0.024), 0.011, 0.007);
  rod(pen, back(0.128, 1.069, 0.016), back(-0.31, 1.087, 0.014), 0.007);
  pen.tube(TRIM, [-1.1, 1.515, 0], [-1.135, 1.56, 0], 0.032, 0.009, 4);
  pen.tube(TRIM, [-1.13, 1.553, 0], [-1.257, 1.676, 0], 0.006, 0.004, 4);
  for (const s of [-1, 1]) pen.look(TRIM, [[1.31, 1.005, s * 0.247], [1.31, 1.005, s * 0.275], [1.275, 1.015, s * 0.27], [1.275, 1.015, s * 0.252]], [0.5, 1, 0]); // where water comes out for the windscreen
}
// ---------- the first Perodua Bezza ----------

// The saloon of 2016 to 2019, as the 1.3 with fog lamps and alloy wheels. Length, width, height, wheelbase and tyres are those of the data sheets, all other
// places were measured on a drawing of Getoutlines, see docs/handover/bezza.md.
const BEZZA = {
  bowls: [[1.88, 0.745, 0.56, 0.085, 0.058, 1.5, true], [1.96, 0.41, 0.607, 0.043, 0.043, 1.2, true]],
  len: 4.17, wide: 1.62, r: 0.2915, tyre: 0.175, axles: [1.335, -1.12], track: [0.7125, 0.7],
  seat: 0.05, seatZ: 0.35, belt: [[-1.06, 1.1], [-0.222, 1.045], [-0.055, 1.028], [0.86, 0.94]],
  width: [[-1.95, 0.715], [-1.8, 0.744], [-1.65, 0.766], [-1.45, 0.784], [-1.12, 0.797], [-0.7, 0.804], [-0.2, 0.808], [0.4, 0.808], [0.8, 0.806], [1.1, 0.803], [1.335, 0.8], [1.5, 0.792], [1.65, 0.772], [1.8, 0.735]],
  lean: [[0.25, 0.945], [0.35, 0.965], [0.45, 0.982], [0.55, 0.994], [0.65, 1], [0.8, 0.997], [0.9, 0.984], [0.96, 0.95], [1.01, 0.912], [1.1, 0.868], [1.2, 0.818], [1.3, 0.767], [1.4, 0.716], [1.48, 0.672]],
  tilt: 0.092, bow: (x) => (x < -2.04 ? [5, 20] : 2.3), // the lower edge of the boot lid goes up late
  // narrower above the wheels, towards the lamps
  pinch: (x, y) => at([[-1.9, 0.07], [-1.6, 0.05], [-1.2, 0.012], [-0.9, 0], [0.95, 0], [1.3, 0.02], [1.55, 0.055], [1.8, 0.07]], x) * clamp01((y - 0.6) / 0.15),
  ribbon: [
    // the grille, and beside it the head lamps, which reach far around the corner
    [2.055, 0.605, 1.975, 0.635, 0.455, 0.6, 1.725, 0.725, 1.87, 0.63, 0.735, 2],
    [2.02, 0.757, 1.985, 0.767, 0.36, 0.6, 1.695, 0.75, 1.86, 0.7, 0.75, 2],
    // the bonnet
    [1.93, 0.828, 1.93, 0.783, 0.425, 0.65, 1.665, 0.777, 1.835, 0.755, 0.755, 1],
    [1.83, 0.882, 1.86, 0.803, 0.5, 0.68, 1.64, 0.8, 1.795, 0.795, 0.75, 0],
    [1.73, 0.92, 1.78, 0.82, 0.575, 0.7, 1.618, 0.82, 1.73, 0.82, 0.74, 1],
    [1.62, 0.95, 1.71, 0.838, 0.648, 0.78, 1.6, 0.842, 1.655, 0.845, 0.715, 1],
    [1.5, 0.98, 1.6, 0.9, 0.658, 0.78, 1.5, 0.857, 1.56, 0.885, 0.705, 0],
    [1.38, 1.005, 1.45, 0.934, 0.663, 0.8, 1.36, 0.879, 1.4, 0.92, 0.715, 1],
    [1.24, 1.031, 1.22, 1.018, 0.65, 0.83, 1.17, 0.903, 1.205, 0.985, 0.72, 0],
    // the windscreen and its pillars, whose sides have to be straight
    [1.15, 1.052, 1.07, 1.05, 0.64, 0.85, 1.115, 0.912, 1.085, 1.0, 0.7, 2],
    [1.02, 1.123, 0.948, 1.12, 0.616, 0.85, 1.02, 0.999, 0, 0],
    [0.86, 1.217, 0.796, 1.2085, 0.588, 0.85, 0.9, 1.11, 0, 1],
    [0.7, 1.305, 0.65, 1.2935, 0.5611, 0.85, 0.74, 1.215, 0, 0],
    [0.58, 1.37, 0.541, 1.357, 0.541, 0.85, 0.6, 1.293, 0, 0],
    [0.49, 1.415, 0.456, 1.402, 0.525, 0.85, 0.48, 1.352, 2],
    // the roof
    [0.2, 1.495, 0.2, 1.475, 0.49, 0.84, 0.22, 1.438, 1],
    [-0.25, 1.525, -0.25, 1.508, 0.475, 0.84, -0.175, 1.474, 1],
    [-0.5, 1.521, -0.5, 1.502, 0.475, 0.84, -0.5, 1.468, 0],
    [-0.78, 1.502, -0.76, 1.483, 0.482, 0.845, -0.72, 1.449, 2],
    [-0.9, 1.482, -0.88, 1.463, 0.49, 0.855, -0.86, 1.432, 0],
    // the rear window
    [-0.985, 1.461, -0.965, 1.437, 0.503, 0.86, -0.95, 1.405, 1],
    [-1.2, 1.37, -1.17, 1.347, 0.536, 0.85, -1.15, 1.314, 0],
    [-1.43, 1.273, -1.39, 1.25, 0.572, 0.85, -1.365, 1.216, 0],
    [-1.665, 1.173, -1.6, 1.158, 0.607, 0.86, -1.57, 1.122, 2],
    // the boot
    [-1.69, 1.17, -1.63, 1.154, 0.607, 0.82, -1.585, 1.09, -1.62, 1.135, 0.675, 0],
    [-1.9, 1.15, -1.82, 1.14, 0.601, 0.82, -1.592, 1.065, -1.78, 1.12, 0.69, 0],
    [-1.98, 1.143, -1.905, 1.13, 0.595, 0.82, -1.596, 1.05, -1.84, 1.112, 0.695, 1],
    [-2.0, 1.09, -1.925, 1.082, 0.583, 0.8, -1.6, 1.035, -1.865, 1.09, 0.725, 2],
    // the lamps, and between them a strip of chrome
    [-2.005, 1.036, -1.94, 1.034, 0.56, 0.8, -1.64, 1, -1.885, 1.035, 0.74, 0],
    [-1.985, 0.985, -1.945, 0.982, 0.535, 0.8, -1.7, 0.948, -1.91, 0.975, 0.745, 1],
    [-2.045, 0.66, -1.985, 0.81, 0.45, 0.75, -1.785, 0.875, -1.93, 0.825, 0.74, 2],
  ],
  rows: { begin: 1.15, foot: 1.15, top: 0.49, head: -0.25, rear: -0.78, high: -0.985, low: -1.665 }, whole: true, calm: true,
  bends: [0.47, 0.7, 0.82, 0.9, 0.96], wing: [0.82, 0.9, 0.96], pillar: [1.1, 1.2], waist: [[0.72, 1.3, 0.7, 0.1, -0.5], [0.92, 1.1, 0.5, -0.2, -0.8, -1.3]], splits: [[1.335], [-1.2, -1.35, -1.5]],
  round: [[0.7, -1.2, -1.35, -1.5], [0.82, -1.2, -1.35, -1.5], [0.9, -1.2, -1.35, -1.5], [0.96, -1.2, -1.35, -1.5]],
  tip: 1,
  doors: [
    [[1.115, 0.912], [0.94, 0.929], [0.945, 0.85], [0.946, 0.7], [0.943, 0.6], [0.935, 0.48], [0.921, 0.38], [0.9, 0.325], [0.87, 0.302]],
    [[-0.135, 1.0365], [-0.128, 0.93], [-0.125, 0.8], [-0.125, 0.65], [-0.128, 0.5], [-0.136, 0.4], [-0.15, 0.312]],
    [[-1.128, 1.105], [-1.1, 1], [-1.055, 0.9], [-1, 0.81], [-0.95, 0.738], [-0.9, 0.67], [-0.8, 0.55], [-0.74, 0.475], [-0.7, 0.42], [-0.66, 0.365], [-0.62, 0.335], [-0.58, 0.32]],
  ],
  behind: [[-1.128, 1.105], [-1.137, 1.15], [-1.13, 1.2], [-1.1, 1.235], [-1, 1.315], [-0.9, 1.385], [-0.8, 1.43]], sill: [[-0.15, 0.222]],
  arches: [
    [[0.98, 0.207, 1], [0.993, 0.35, 0], [1.01, 0.43, 1], [1.045, 0.505, 0], [1.1, 0.572, 1], [1.17, 0.62, 0], [1.25, 0.65, 1], [1.335, 0.659, 0], [1.42, 0.65, 1], [1.5, 0.62, 0], [1.56, 0.585, 1]],
    [[-0.775, 0.237, 1], [-0.785, 0.38, 0], [-0.805, 0.455, 1], [-0.845, 0.53, 0], [-0.9, 0.585, 1], [-0.98, 0.633, 0], [-1.05, 0.652, 1], [-1.12, 0.657, 0], [-1.21, 0.645, 1], [-1.31, 0.605, 1]],
  ],
  joints: [[[1.64, 0.655, 0]], [[-1.705, 0.765, 1], [-1.63, 0.715, 0], [-1.375, 0.655, 0]]],
  opens: { bonnet: [[1.24, 3], [2.02]], lid: [[-1.69, 3], [-2.045]] },
  windows: [
    [[0.86, 0.94, 2], [0.86, 1.1, 1], [0.78, 1.148, 0], [0.6, 1.248, 1], [0.4, 1.34, 0], [0.2, 1.396, 1], [0, 1.424, 0], [-0.095, 1.432, 2], [-0.055, 1.028, 2]],
    [[-0.222, 1.045, 2], [-0.242, 1.435, 2], [-0.5, 1.428, 0], [-0.76, 1.398, 1], [-0.9, 1.332, 0], [-1.05, 1.22, 2], [-1.087, 1.165, 0], [-1.06, 1.1, 2]],
  ],
  corner: [[1.115, 0.912], [0.99, 1, 0], [0.86, 1.1], [0.86, 0.94], [0.94, 0.929, 0]], panes: [0.02, 0.012], shoulder: [[-0.5, 1.07]], rubber: [0.022, 0.02],
  bar: [[-0.777, 1.085, 0.004], [-0.757, 1.084, 0.004], [-0.757, 1.397, 0.004], [-0.777, 1.392, 0.004]],
  lined: ([x, y]) => x < 1.12 && x > -1.6 && y + x * 0.092 > 0.985,
  bumpers: [
    {
      end: 1, joined: true, wheel: (y) => at([[0.25, 1.685], [0.32, 1.682], [0.4, 1.67], [0.48, 1.64], [0.53, 1.61], [0.585, 1.56]], y), hole: { z: 0.4, low: 0.295, high: 0.45, narrow: 0, own: true, mat: TRIM },
      bend: [[2.085, 0, 1, 0, 0, 0, 2], [2.078, 0.2, 1, 0, 0, 0, 0], [2.05, 0.4, 0.97, 0, 0, 0.4, 1], [1.995, 0.56, 0.9, 0, 0, 0.8, 2], [1.925, 0.665, 0.7, 0, 0, 1, 0], [1.855, 0.72, 0.5, 0, 0, 1, 0], [1.77, 0.757, 0.28, 0, 0, 1, 1], [1.67, 0.788, 0.05, 0, 0, 1, 0], [1.55, 0.8, 0, 0, 0, 1, 2]],
      levels: [[[0.232, 0.256], 0.022, [0.02, 0.03], 2], [0.295, 0.022, [0.01, 0.012], 1], [0.45, 0.004, 0.002, 1], [0.565, 0, 0, 2], [0.65, 0, 0, 2]],
    },
    {
      end: -1, joined: true, ledge: 0.4, wheel: (y) => at([[0.3, -1.475], [0.35, -1.47], [0.42, -1.452], [0.5, -1.412], [0.56, -1.37], [0.605, -1.31]], y), hole: { z: 0.5, low: 0.38, high: 0.48, narrow: 0, mat: TRIM },
      bend: [[-2.085, 0, 1, 0, 0, 0, 2], [-2.08, 0.2, 1, 0, 0, 0, 0], [-2.063, 0.38, 0.97, 0, 0, 0.1, 1], [-2.035, 0.5, 0.92, 0, 0, 0.2, 2], [-1.98, 0.61, 0.75, 0, 0, 0.6, 0], [-1.92, 0.68, 0.55, 0, 0, 0.9, 0], [-1.86, 0.722, 0.35, 0, 0, 1, 1], [-1.77, 0.76, 0.2, 0, 0, 1, 1], [-1.68, 0.78, 0.1, 0, 0, 1, 0], [-1.5, 0.798, 0, 0, 0, 1, 0], [-1.3, 0.8, 0, 0, 0, 1, 2]],
      levels: [[[0.385, 0.302], 0.035, [0.02, 0.025], 2], [[0.475, 0.4], 0.008, 0.005, 1], [[0.632, 0.58], 0, 0, 2], [0.66, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(BEZZA.belt, x) + 0.012, floor: [[-1.4, 0.66], [-0.78, 0.31], [0.2, 0.31], [0.92, 0.31]], shelf: [-1.12, 1.03], bench: [-0.76, 1], dash: [0.7, 0.965], wheel: 0.93, hips: 0.62, head: 1.23, mirror: [0.48, 1.34] },
  skin: ({ row, flat, foot, near }, r, c) => {
    const strip = row(-2.0) + (flat < 3 ? 1 : 2);
    if (c <= flat) return r === foot || (r === 1 && !near) ? TRIM : flat === 3 && r === strip ? CHROME : PAINT; // the grille, below the windscreen, and the strip on the boot lid
    if (r <= row(1.62)) return HEAD;
    return r <= row(-2.0) ? PAINT : TAIL;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lamp = row(1.62), lid = row(1.24), boot = row(-1.69), high = row(-2.0), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], k(0, lid), rows[lid].slice(0, 4), rows[1].slice(0, 4), rim.slice(0, lamp + 1), rows[lamp].slice(3), [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      rows[boot].slice(0, 4), k(boot, end), rows[end], rim.slice(high), rows[high].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // boot lid, tail lamps, and the rear bumper
    ];
  },
  // Alloy wheels: five straight spokes and five bent ones, dark behind them, and four bolts. Those of the left side are the same part, so they are turned, not mirrored.
  cap: ({ band, disc, piece, side }) => {
    const metal = (ring, mat = RIM) => piece(mat, ring.map(([rad, turn, off = 0.9]) => { const t = (turn * Math.PI) / 180; return [rad / 0.2915, side > 0 ? t : Math.PI - t, off]; }));
    band(RIM, 0.72, 0.92, 0.69, 1);
    band(RIM, 0.69, 1, 0.64, 0.9);
    band(TRIM, 0.64, 0.9, 0.63, 0.5);
    disc(TRIM, 0.63, 0.5);
    for (let i = 0; i < 5; i++) {
      const a = i * 72;
      metal([[0.048, a + 158], [0.187, a + 172], [0.187, a + 180], [0.048, a + 194]]);
      metal([[0.048, a + 122], [0.109, a + 109], [0.114, a + 130], [0.057, a + 159], [0.048, a + 158]]);
      metal([[0.109, a + 109], [0.187, a + 135.5], [0.187, a + 141], [0.114, a + 130]]);
    }
    metal(Array.from({ length: 10 }, (_, i) => [0.05, i * 36]));
    for (let i = 0; i < 4; i++) metal([0, 90, 180, 270].map((t) => { const [u, v] = [0.051 + 0.011 * Math.cos((t * Math.PI) / 180), 0.011 * Math.sin((t * Math.PI) / 180)]; return [Math.hypot(u, v), i * 90 + (Math.atan2(v, u) * 180) / Math.PI, 0.93]; }), TRIM);
    metal(Array.from({ length: 8 }, (_, i) => [0.024, i * 45, 0.94]), CHROME);
  },
  outside: bezzaOutside,
  small: bezzaSmall,
};

function bezzaOutside(pen, { lod, near, on, rows, row, black, body }, { lay, plate, lump, mirrors }) {
  if (lod === 2) {
    lay(1, HEAD, [[0.44, 0.66], [0.7, 0.75], [0.7, 0.82], [0.4, 0.765]], 0.015, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [[0, 0.61], [0.42, 0.7], [0, 0.745]], 0.02);
    lay(-1, TAIL, [[0.51, 0.88], [0.7, 0.9], [0.6, 1.05]], 0.026);
    return;
  }
  const out = near ? 0.004 : 0.01;
  const { round, bent, badge } = drawing(lay, out);

  // The front: the grille, and in the bumper a dark field at each end of the opening, with a round fog lamp in it
  if (near) bezzaFront(pen, body, rows);
  else {
    const eye = ([z, y]) => [clamp01(0.34 + (z - 0.607) * 4.5), clamp01(0.5 + (y - 0.41) * 9)];
    bent(1, TRIM, [[0.398, 0.295], [0.61, 0.337], [0.704, 0.482], [0.398, 0.45]], [0.56], [], 0.014);
    lay(1, HEAD, round(0.607, 0.41, 0.05, 0.05, 4), 0.026, round(0.607, 0.41, 0.05, 0.05, 4).map(eye));
  }
  plate(1, 2.097, 0.505, 0.055);

  // The back: the clear bar of the lamps, the badge in the strip, the plate, and red reflectors in the dark field of the bumper
  const strip = row(-2.0) + (near ? 2 : 1), [above, below] = [rows[strip - 1], rows[strip]];
  for (const c of near ? [4, 5] : []) {
    const ring = [above[c - 1], below[c - 1], below[c], above[c]], way = unit(spread(ring));
    black.add(c === 4 ? CLEAR : BLINK, ring.map((p) => add(p, way, 0.004)));
  }
  // The indicators: in front near the inner end of the lamps, at the back in the outer half of the clear bar
  bent(1, BLINK, round(0.452, 0.705, 0.022, 0.022, near ? 10 : 4), [], [], near ? 0.008 : 0.012);
  if (!near) lay(-1, BLINK, round(0.655, 0.985, 0.04, 0.026, 4), 0.026);
  if (near) bent(-1, TRIM, [[0.485, 0.475], [0.6, 0.468], [0.655, 0.445], [0.675, 0.41], [0.675, 0.375], [0.485, 0.385]], [0.55, 0.61, 0.645], [0.43], 0.006);
  if (near) badge(-1, 1.012, 0.007);
  plate(-1, near ? 2.01 : 2.018, 0.86, 0.055, -0.02);
  if (near) bent(-1, REFLECTOR, [[0.385, 0.435], [0.6, 0.435], [0.62, 0.446], [0.56, 0.464], [0.385, 0.468]], [0.5, 0.55, 0.61], [], 0.0095);

  if (near) grips(pen, { on, body, black }, lump, [[0.045, 0.9], [-0.89, 0.987]]);
  mirrors(0.868, [[0.765, 1.05, 0.074, 0.105], [0.79, 1.052, 0.078, 0.111], [0.86, 1.05, 0.071, 0.102], [0.905, 1.04, 0.045, 0.067]], [[0.86, 0.96, 0.735], [0.83, 0.985, 0.81]], PAINT, 0.058, 0.2, TRIM);
}

// Near by: the grille with a bar of chrome and a darker one, which rise towards the lamps, and the badge on them. In the bumper two bars and the radiator, and beside it the fog lamps.
function bezzaFront(pen, body, rows) {
  const skin = (z, y) => skinX(pen, BEZZA, 1, z, y), [sill, seam] = edgesOf(rows);
  mouth(pen, body, skin, gape(sill, seam).ring, {
    parts: gape(sill, seam).parts, dark: true, back: (z) => skin(z, 0.68) - 0.045, folds: [0.216, 0.36], high: under(skin, along(seam), 0.9),
    bars: [[along([[0, 0.712], [0.216, 0.717], [0.36, 0.742]]), HALF, CHROME, 0.004], [along([[0, 0.659], [0.216, 0.665], [0.36, 0.683], [0.42, 0.7]]), HALF, DULL, 0.004]],
    made: () => emblem(pen, ([z, y, out]) => [skin(z, y) + out, y, z], 0.683, 0.062, 0.047),
  });
  mouth(pen, body, skin, block(-0.1, 0.398, 0.295, 0.45), { dark: [1, 2], back: (z) => skin(z, 0.37) - 0.065, folds: [0.2], bars: [[0.348, THICK], [0.406, THICK]] });
  nook(pen, body, skin, [[0.398, 0.295], [0.48, 0.302], [0.65, 0.353], [0.704, 0.482], [0.5, 0.468], [0.398, 0.45]], {
    folds: [0.56, 0.665], dark: [5], made: (on) => {
      fogLamp(pen, on, 0.607, 0.41, 0.045);
      for (const y of [0.348, 0.406]) slat(pen, BAR, [[0.402, y, 0.012], [0.545, y + 0.02, 0.012]].map(on), HALF);
    },
  });
}

// What one only sees near by: wipers, the fin of the aerial, and the flap for the petrol.
function bezzaSmall(pen, parts) {
  wipers(pen, parts, [0.76, 0.02]);
  petrol(pen, parts, rounded(-1.358, -1.135, 0.758, 0.937, 0.04), [-1.2465, 0.8475], 0.0895, -1, 0.03);
  const ridge = [[-0.785, 1.505], [-0.85, 1.531], [-0.92, 1.54], [-0.962, 1.533]], foot = [[-0.785, 1.5, 0], [-0.86, 1.488, 0.026], [-0.93, 1.474, 0.034], [-0.958, 1.466, 0.034], [-0.96, 1.466, 0]];
  for (const s of [-1, 1]) {
    const top = ridge.map(([x, y]) => [x, y, 0]), low = foot.map(([x, y, z]) => [x, y, z * s]);
    for (let i = 1; i < ridge.length; i++) pen.look(GLOSSY, [top[i - 1], top[i], low[i], low[i - 1]], [0, 0.4, s]);
    pen.look(GLOSSY, [top[3], low[3], low[4]], [-1, 0, 0]);
  }
}

// ---------- the first Perodua Axia ----------

// The hatchback of 2014, as the Standard G with alloy wheels. Length, width, height, wheelbase and tyres are those of the data sheets, all other places were
// measured on a drawing of Getoutlines, see docs/handover/axia.md.
const AXIA = {
  bowls: [[1.55, 0.79, 0.625, 0.08, 0.06, 1.5, true], [-1.66, 0.925, 0.605, 0.045, 0.03, 0.9, true], [-1.68, 0.853, 0.6, 0.045, 0.03, 0.9, true]],
  len: 3.64, wide: 1.62, r: 0.2915, tyre: 0.175, axles: [1.153, -1.302], track: [0.7125, 0.7075],
  seat: -0.05, seatZ: 0.35, belt: [[-1.2, 1.1], [-0.985, 1.085], [-0.41, 1.05], [-0.255, 1.035], [0.63, 0.945]],
  width: [[-1.7, 0.7], [-1.675, 0.713], [-1.56, 0.752], [-1.45, 0.785], [-1.3, 0.8], [-1, 0.805], [-0.3, 0.81], [0.5, 0.81], [0.9, 0.807], [1.153, 0.8], [1.3, 0.796], [1.4, 0.783], [1.487, 0.75], [1.6, 0.7]],
  lean: [[0.25, 0.945], [0.35, 0.973], [0.45, 0.987], [0.55, 0.996], [0.65, 1], [0.8, 0.992], [0.9, 0.972], [0.96, 0.948], [1.01, 0.92], [1.08, 0.882], [1.18, 0.846], [1.28, 0.802], [1.38, 0.752], [1.45, 0.71], [1.5, 0.66]],
  tilt: 0.06, bow: (x) => (x < -1.788 ? [5, 20] : 2.3), // the lower edge of the tailgate goes up late
  // narrower above the wheels, towards the lamps
  pinch: (x, y) => at([[-1.6, 0.035], [-1.2, 0.01], [-0.9, 0], [0.95, 0], [1.25, 0.015], [1.45, 0.03]], x) * clamp01((y - 0.75) / 0.15),
  ribbon: [
    // the grille, and beside it the head lamps, which reach far around the corner
    [1.785, 0.625, 1.7, 0.648, 0.575, 0.76, 1.487, 0.768, 1.62, 0.705, 0.69, 2],
    [1.745, 0.777, 1.7, 0.775, 0.44, 0.7, 1.475, 0.785, 1.6, 0.76, 0.69, 2],
    // the bonnet
    [1.69, 0.83, 1.615, 0.843, 0.52, 0.72, 1.452, 0.812, 1.55, 0.835, 0.67, 1],
    [1.6, 0.893, 1.5, 0.902, 0.6, 0.76, 1.41, 0.868, 1.46, 0.892, 0.68, 0],
    [1.48, 0.942, 1.36, 0.937, 0.67, 0.8, 1.35, 0.928, 1.355, 0.934, 0.69, 1],
    [1.32, 0.982, 1.24, 0.968, 0.672, 0.82, 1.2, 0.945, 1.22, 0.962, 0.7, 0],
    [1.17, 1.008, 1.1, 1, 0.67, 0.84, 1.03, 0.975, 1.07, 0.995, 0.705, 1],
    [1.02, 1.03, 0.98, 1.03, 0.66, 0.85, 0.87, 1.03, 0.92, 1.035, 0.7, 0],
    // the windscreen and its pillars, whose sides have to be straight
    [0.97, 1.053, 0.9, 1.058, 0.64, 0.85, 0.745, 1.085, 2],
    [0.86, 1.1155, 0.785, 1.1193, 0.6194, 0.85, 0.66, 1.142, 0, 0],
    [0.72, 1.1951, 0.665, 1.183, 0.598, 0.85, 0.56, 1.207, 0, 1],
    [0.58, 1.2747, 0.535, 1.2522, 0.5747, 0.85, 0.455, 1.268, 0, 0],
    [0.45, 1.3486, 0.41, 1.3186, 0.5524, 0.85, 0.355, 1.32, 0, 0],
    [0.32, 1.4225, 0.285, 1.385, 0.53, 0.85, 0.25, 1.363, 2],
    // the roof
    [0, 1.485, 0, 1.462, 0.52, 0.84, 0, 1.42, 1],
    [-0.37, 1.51, -0.37, 1.488, 0.512, 0.84, -0.37, 1.439, 2],
    [-0.7, 1.503, -0.7, 1.482, 0.512, 0.84, -0.7, 1.43, 0],
    [-1.05, 1.479, -1.05, 1.457, 0.515, 0.84, -1.05, 1.409, 1],
    [-1.2, 1.463, -1.2, 1.44, 0.518, 0.845, -1.19, 1.383, 0],
    // the tailgate with the rear window
    [-1.33, 1.447, -1.34, 1.412, 0.53, 0.85, -1.285, 1.352, 1],
    [-1.47, 1.42, -1.38, 1.355, 0.578, 0.85, -1.325, 1.295, 2],
    [-1.49, 1.378, -1.405, 1.312, 0.6, 0.82, -1.35, 1.255, 1],
    [-1.565, 1.262, -1.445, 1.24, 0.628, 0.85, -1.39, 1.185, 0],
    [-1.64, 1.147, -1.505, 1.133, 0.658, 0.87, -1.45, 1.09, 0],
    [-1.71, 1.018, -1.56, 1.035, 0.688, 0.87, -1.535, 1.01, 1],
    // beside it the tail lamps, which reach around the corner
    [-1.752, 0.962, -1.645, 0.995, 0.58, 0.8, -1.565, 1.005, -1.61, 1.01, 0.665, 2],
    [-1.78, 0.88, -1.72, 0.93, 0.552, 0.8, -1.605, 0.93, -1.69, 0.93, 0.68, 0],
    [-1.785, 0.78, -1.74, 0.815, 0.53, 0.8, -1.645, 0.845, -1.715, 0.825, 0.68, 0],
    [-1.79, 0.602, -1.757, 0.7, 0.508, 0.85, -1.675, 0.78, -1.728, 0.725, 0.64, 2],
  ],
  rows: { begin: 0.97, foot: 0.97, top: 0.32, head: -0.37, rear: -1.2, high: -1.47, low: -1.752 }, bordered: PAINT, whole: true, calm: true,
  bends: [0.455, 0.68, 0.82, 0.9, 0.95], wing: [0.82, 0.9, 0.95], pillar: [1.16, 1.25], waist: [[0.66, [1.3, 0.72], [1.15, 0.74], [0.95, 0.7], 0, -0.6], [0.92, 0.95, 0.4, -0.3, -0.9, -1.3]], splits: [[1.153], [-1.35]],
  round: [[0.68, -1.4], [0.82, -1.35, -1.45], [0.9, -1.35, -1.45]],
  tip: 1,
  doors: [
    [[0.745, 1.085], [0.744, 0.917], [0.75, 0.8], [0.755, 0.68], [0.755, 0.5], [0.749, 0.4], [0.735, 0.35], [0.712, 0.318], [0.68, 0.302]],
    [[-0.328, 1.042], [-0.318, 0.9], [-0.312, 0.75], [-0.31, 0.6], [-0.314, 0.5], [-0.322, 0.4], [-0.336, 0.302]],
    [[-1.325, 1.09], [-1.315, 1.0], [-1.282, 0.93], [-1.25, 0.87], [-1.2, 0.785], [-1.15, 0.71], [-1.05, 0.6], [-0.95, 0.487], [-0.85, 0.372], [-0.8, 0.328], [-0.75, 0.307], [-0.68, 0.302]],
  ],
  behind: [[-1.325, 1.09], [-1.312, 1.15], [-1.255, 1.29], [-1.215, 1.36]], sill: [[-0.336, 0.2]],
  arches: [
    [[0.8, 0.2, 1], [0.803, 0.32, 0], [0.82, 0.4, 1], [0.85, 0.487, 0], [0.888, 0.552, 1], [0.94, 0.6, 0], [1, 0.632, 1], [1.08, 0.655, 0], [1.153, 0.661, 1], [1.24, 0.65, 0], [1.31, 0.625, 1], [1.37, 0.592, 1]],
    [[-0.952, 0.2, 1], [-0.955, 0.32, 0], [-0.972, 0.4, 1], [-1, 0.462, 0], [-1.035, 0.513, 1], [-1.09, 0.562, 0], [-1.15, 0.598, 1], [-1.22, 0.62, 0], [-1.302, 0.628, 1], [-1.38, 0.619, 0], [-1.45, 0.595, 1], [-1.51, 0.56, 1]],
  ],
  joints: [[[1.43, 0.682, 0]], [[-1.6, 0.685, 0]]],
  opens: { bonnet: [[1.02, 3], [1.745]], lid: [[-1.33, 3], [-1.79]], hatch: true },
  windows: [
    [[0.63, 0.945, 2], [0.63, 1.127, 1], [0.5, 1.197, 0], [0.4, 1.247, 1], [0.3, 1.294, 0], [0.18, 1.337, 1], [0, 1.374, 0], [-0.13, 1.387, 1], [-0.29, 1.387, 2], [-0.255, 1.035, 2]],
    [[-0.41, 1.05, 2], [-0.43, 1.387, 2], [-0.7, 1.381, 0], [-1.1, 1.364, 1], [-1.155, 1.335, 0], [-1.226, 1.205, 2], [-1.2, 1.167, 0], [-0.985, 1.085, 2]],
  ],
  corner: [[0.745, 1.085], [0.69, 1.101, 0], [0.63, 1.127], [0.63, 0.945], [0.744, 0.917]], sail: [[0.85, 1], [0.889, 0.963], [0.886, 0.945], [0.86, 0.927], [0.8, 0.917]], panes: [0.02, 0.012], shoulder: [[-0.5, 1.055]], rubber: [0.022, 0.02],
  bar: [[-0.99, 1.086, 0.004], [-0.97, 1.084, 0.004], [-0.975, 1.369, 0.004], [-0.995, 1.368, 0.004]],
  lined: ([x, y]) => x < 0.96 && x > -1.66 && y + x * 0.06 > (x > 0.6 ? 0.92 : 0.975),
  bumpers: [
    {
      end: 1, joined: true, wheel: (y) => at([[0.25, 1.5], [0.32, 1.497], [0.4, 1.482], [0.5, 1.442], [0.55, 1.41], [0.592, 1.37]], y), hole: { z: 0.47, low: 0.29, high: 0.475, narrow: 0.075, own: true, mat: TRIM },
      bend: [[1.816, 0, 1, 0, 0, 0, 2], [1.807, 0.235, 1, 0, 0, 0, 0], [1.775, 0.47, 0.97, 0, 0, 0.3, 1], [1.722, 0.6, 0.88, 0, 0, 0.6, 2], [1.66, 0.68, 0.7, 0, 0, 1, 0], [1.6, 0.722, 0.5, 0, 0, 1, 0], [1.53, 0.76, 0.25, 0, 0, 1, 1], [1.45, 0.785, 0.05, 0, 0, 1, 0], [1.36, 0.797, 0, 0, 0, 1, 2]],
      levels: [[[0.245, 0.262], 0.022, [0.02, 0.025], 2], [0.29, 0, [0.01, 0.01], 1], [0.475, 0.008, 0.002, 1], [0.575, 0.006, 0, 2], [0.65, 0, 0, 2]],
    },
    {
      end: -1, joined: true, ledge: 0.4, wheel: (y) => at([[0.27, -1.65], [0.3, -1.645], [0.37, -1.63], [0.44, -1.605], [0.5, -1.57], [0.56, -1.51]], y),
      bend: [[-1.82, 0, 1, 0, 0, 0, 2], [-1.817, 0.155, 1, 0, 0, 0, 0], [-1.81, 0.31, 0.99, 0, 0, 0, 1], [-1.79, 0.53, 0.95, 0, 0, 0.3, 2], [-1.767, 0.63, 0.8, 0, 0, 0.6, 0], [-1.742, 0.69, 0.6, 0, 0, 0.9, 0], [-1.7, 0.737, 0.35, 0, 0, 1, 1], [-1.62, 0.782, 0.1, 0, 0, 1, 0], [-1.5, 0.797, 0, 0, 0, 1, 2]],
      levels: [[[0.3, 0.275], 0.022, [0.02, 0.025], 2], [[0.38, 0.36], 0.006, 0.006, 0], [0.5, 0.006, 0.004, 1], [0.56, 0, 0, 2], [0.62, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(AXIA.belt, x) + 0.012, floor: [[-1.5, 0.66], [-0.9, 0.31], [0.2, 0.31], [0.74, 0.31]], shelf: [-1.25, 1], bench: [-0.92, 0.95], dash: [0.5, 0.95], wheel: 0.94, hips: 0.63, head: 1.23, mirror: [0.33, 1.33] },
  skin: ({ row, flat, foot, near }, r, c) => {
    if (c <= flat) return r === foot || (r === 1 && !near) ? TRIM : PAINT; // the grille, which is an opening near by, and below the windscreen
    return r <= row(1.48) ? HEAD : r <= row(-1.71) ? PAINT : TAIL;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lamp = row(1.48), lid = row(1.02), roof = row(-1.33), high = row(-1.71), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], k(0, lid), rows[lid].slice(0, 4), rows[1].slice(0, 4), rim.slice(0, lamp + 1), rows[lamp].slice(3), [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      rows[roof].slice(0, 4), k(roof, end), rows[end], rim.slice(high), rows[high].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // the tailgate, the tail lamps, and the rear bumper
    ];
  },
  // Alloy wheels: eight spokes, dark between them, and four bolts. Those of the left side are the same part, so they are turned, not mirrored.
  cap: ({ band, disc, piece, side }) => {
    const metal = (ring, mat = RIM) => piece(mat, ring.map(([rad, turn, off = 0.9]) => { const t = (turn * Math.PI) / 180; return [rad / 0.2915, side > 0 ? t : Math.PI - t, off]; }));
    band(RIM, 0.69, 0.92, 0.655, 1);
    band(RIM, 0.655, 1, 0.61, 0.9);
    disc(TRIM, 0.61, 0.52);
    for (let i = 0; i < 8; i++) {
      const a = i * 45;
      metal([[0.1, a + 13], [0.18, a + 18], [0.18, a + 27], [0.1, a + 32]]);
      metal([[0.078, a], [0.1, a + 13], [0.1, a + 32], [0.078, a + 45]]);
    }
    metal(Array.from({ length: 8 }, (_, i) => [0.078, i * 45]));
    for (let i = 0; i < 4; i++) metal([0, 90, 180, 270].map((t) => { const [u, v] = [0.054 + 0.012 * Math.cos((t * Math.PI) / 180), 0.012 * Math.sin((t * Math.PI) / 180)]; return [Math.hypot(u, v), 65 + i * 90 + (Math.atan2(v, u) * 180) / Math.PI, 0.93]; }), TRIM);
    metal(Array.from({ length: 8 }, (_, i) => [0.027, i * 45, 0.94]), CHROME);
  },
  outside: axiaOutside,
  small: axiaSmall,
};

function axiaOutside(pen, parts, { lay, plate, lump, mirrors }) {
  const { lod, near, on, rows, black, body } = parts;
  if (lod === 2) {
    lay(1, HEAD, [[0.56, 0.665], [0.7, 0.784], [0.67, 0.9], [0.46, 0.776]], 0.015, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [[0, 0.632], [0.55, 0.65], [0.43, 0.77], [0, 0.77]], 0.02);
    lay(-1, TAIL, [[0.52, 0.74], [0.7, 0.84], [0.62, 1.01]], 0.017);
    return;
  }
  const out = near ? 0.004 : 0.01, { round, bent, badge } = drawing(lay, out);

  if (near) rearGlass(parts);

  // The front. In the bumper there is a dark hollow at each side of the opening.
  if (near) axiaFront(pen, body, rows);
  else bent(1, TRIM, [[0.552, 0.375], [0.58, 0.352], [0.712, 0.425], [0.735, 0.565], [0.62, 0.48]], [0.6], [], 0.012);
  plate(1, 1.8245, 0.528, 0.055); // it hangs over the edge of the opening: a strip of paint that is only millimetres wide would be a row of dots

  // The indicators: in front in the upper outer corner of the lamps, at the back in the upper half of the clear field, above the reversing lamp
  bent(1, BLINK, round(0.655, 0.862, 0.024, 0.024, near ? 10 : 4), [], [], near ? 0.008 : 0.014);
  const clear = [[[0.572, 0.898], [0.658, 0.9], [0.658, 0.968], [0.585, 0.955]], [[0.558, 0.818], [0.645, 0.822], [0.656, 0.85], [0.658, 0.893], [0.571, 0.891]]];
  bent(-1, BLINK, clear[0], near ? [0.6, 0.63] : [], near ? [0.93] : [], near ? 0.007 : 0.02);
  if (near) bent(-1, CLEAR, clear[1], [0.6, 0.63], [], 0.007);
  // Red reflectors in the bumper, dark around
  bent(-1, TRIM, [[0.515, 0.48], [0.57, 0.365], [0.705, 0.365], [0.728, 0.485]], near ? [0.53, 0.63, 0.69] : [], [], near ? 0.004 : 0.012);
  bent(-1, REFLECTOR, [[0.53, 0.472], [0.578, 0.376], [0.698, 0.376], [0.717, 0.476]], near ? [0.63, 0.69] : [], [], near ? 0.007 : 0.016);
  if (near) for (const [a, b, c, d] of [[[0, 0.512], [0.3, 0.512], [0.305, 0.504], [0, 0.504]], [[0.3, 0.512], [0.468, 0.325], [0.458, 0.325], [0.292, 0.504]]]) bent(-1, TRIM, [a, b, c, d], [0.155, 0.31], [0.38, 0.5], 0.005); // the edge of the hollow for the plate
  // The high brake lamp behind the upper edge of the glass
  if (near) for (const [mat, wide, a, b, far] of [[TRIM, 0.108, 1.314, 1.356, 0.006], [REFLECTOR, 0.095, 1.322, 1.34, 0.009]]) lay(-1, mat, [[0, a], [wide, a], [wide, b], [0, b]], far);
  if (near) badge(-1, 0.925, 0.007);
  plate(-1, near ? 1.824 : 1.828, 0.44, 0.055, -0.002);

  // A small indicator on the front wings
  if (near) lump(BLINK, Array.from({ length: 8 }, (_, i) => [0.822 + Math.cos((i / 4) * Math.PI) * 0.032, 0.747 + Math.sin((i / 4) * Math.PI) * 0.018]), 0.008);
  if (near) grips(pen, { on, body, black }, lump, [[-0.139, 0.893], [-1.075, 0.961]]);
  mirrors(0.885, [[0.52, 1.045, 0.07, 0.1], [0.55, 1.045, 0.076, 0.111], [0.64, 1.043, 0.07, 0.1], [0.7, 1.035, 0.044, 0.062]], [[0.665, 0.955, 0.735], [0.64, 0.985, 0.82]], PAINT, 0.056, 0.2, TRIM);
}

// Near by: the grille with three slim bars and the badge on them, in the bumper two bars and the radiator, and at each side a hollow with two bars
function axiaFront(pen, body, rows) {
  const skin = (z, y) => skinX(pen, AXIA, 1, z, y), [sill, seam] = edgesOf(rows);
  mouth(pen, body, skin, gape(sill, seam).ring, {
    parts: gape(sill, seam).parts, dark: true, back: along([[0, 1.713], [0.3, 1.699], [0.44, 1.675], [0.575, 1.65]]), folds: [0.3, 0.44], high: under(skin, along(seam), 0.8),
    bars: [0.662, 0.7, 0.738].map((y) => [y, HALF, BAR, 0.004]), made: () => emblem(pen, ([z, y, out]) => [skin(z, y) + out, y, z], 0.702, 0.062, 0.047),
  });
  mouth(pen, body, skin, [[-0.1, 0.29], [0.395, 0.29], [0.47, 0.475], [-0.1, 0.475]], { dark: [2], back: (z) => skin(z, 0.38) - 0.07, folds: [0.235], bars: [[0.348, THICK], [0.413, THICK]] });
  nook(pen, body, skin, [[0.552, 0.375], [0.58, 0.352], [0.68, 0.39], [0.712, 0.425], [0.73, 0.5], [0.735, 0.565], [0.69, 0.555], [0.62, 0.48]], {
    folds: [0.6, 0.68], made: (on) => { for (const line of [[[0.583, 0.418], [0.6, 0.4213], [0.68, 0.437], [0.708, 0.447]], [[0.619, 0.466], [0.68, 0.482], [0.718, 0.492]]]) slat(pen, BAR, line.map(([z, y]) => on([z, y, 0.012])), HALF); },
  });
}

// What one only sees near by: wipers, the aerial, the flap for the petrol, and at the back the dark edge of the glass, the brake lamp behind it and the wiper.
function axiaSmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04]);
  const flap = rounded(-1.537, -1.33, 0.73, 0.883, 0.03), up = flap.findIndex(([x, y], i) => y === 0.883 && flap[(i + 1) % flap.length][1] === 0.883);
  flap.splice(up + 1, 0, [-1.4335, 0.883]); // the wing is round there
  petrol(pen, parts, flap, [-1.4335, 0.8065], 0.0765, -1, 0.03);
  const back = (z, y, out = 0) => [skinX(pen, AXIA, -1, z, y) - out, y, z];
  rod(pen, back(0.11, 0.955, 0.012), back(0.055, 1.022, 0.024), 0.011, 0.007);
  rod(pen, back(0.075, 1.02, 0.016), back(-0.31, 1.055, 0.014), 0.007);
  pen.tube(TRIM, [-1.07, 1.474, 0], [-1.115, 1.502, 0], 0.028, 0.009, 4);
  pen.tube(TRIM, [-1.108, 1.497, 0], [-1.235, 1.628, 0], 0.006, 0.004, 4);
}

// ---------- Perodua Viva ----------

// The hatchback of 2007. Length, width, height and wheelbase are those of the data sheets, all other places were measured on a drawing of Getoutlines, see
// docs/handover/viva.md.
const VIVA = {
  bowls: [[1.5, 0.762, 0.55, 0.075, 0.07, 1.5, true], [-1.6, 1.1, 0.585, 0.035, 0.05, 0.9, true], [-1.62, 0.87, 0.615, 0.04, 0.05, 0.9, true]],
  len: 3.575, wide: 1.475, r: 0.2686, tyre: 0.165, axles: [1.127, -1.263], track: [0.6475, 0.6425],
  seat: -0.05, seatZ: 0.33, belt: [[-1.215, 1.03], [-0.87, 1.005], [-0.345, 0.975], [-0.21, 0.965], [0.74, 0.885]],
  width: [[-1.7, 0.63], [-1.6, 0.67], [-1.5, 0.705], [-1.42, 0.721], [-1.3, 0.731], [-1.1, 0.737], [-0.3, 0.7375], [0.5, 0.7375], [0.9, 0.737], [1.127, 0.733], [1.3, 0.72], [1.4, 0.704], [1.485, 0.68], [1.6, 0.64]],
  lean: [[0.14, 0.92], [0.28, 0.956], [0.35, 0.976], [0.45, 0.994], [0.55, 1], [0.7, 1], [0.8, 0.985], [0.89, 0.96], [1, 0.93], [1.15, 0.872], [1.3, 0.81], [1.43, 0.75], [1.475, 0.715]],
  tilt: 0.06, bow: 2.3, vault: true,
  // narrower above the wheels, towards the lamps
  pinch: (x, y) => at([[-1.6, 0.02], [-1.2, 0.005], [-0.9, 0], [0.95, 0], [1.25, 0.015], [1.45, 0.03]], x) * clamp01((y - 0.72) / 0.15),
  ribbon: [
    // the grille, and beside it the head lamps, which reach far around the corner
    [1.7, 0.63, 1.665, 0.638, 0.36, 0.7, 1.485, 0.692, 1.615, 0.655, 0.655, 2],
    [1.65, 0.757, 1.595, 0.757, 0.4, 0.7, 1.462, 0.728, 1.565, 0.745, 0.655, 2],
    // the bonnet
    [1.578, 0.828, 1.52, 0.815, 0.455, 0.74, 1.435, 0.775, 1.5, 0.807, 0.64, 1],
    [1.5, 0.87, 1.45, 0.85, 0.515, 0.76, 1.41, 0.815, 1.435, 0.842, 0.645, 0],
    [1.42, 0.903, 1.385, 0.868, 0.575, 0.78, 1.38, 0.85, 1.38, 0.865, 0.645, 1],
    [1.3, 0.95, 1.25, 0.905, 0.598, 0.8, 1.21, 0.872, 1.23, 0.897, 0.665, 0],
    [1.17, 0.978, 1.09, 0.952, 0.602, 0.83, 1.03, 0.915, 1.06, 0.945, 0.665, 0],
    [1.07, 0.985, 0.98, 0.982, 0.604, 0.85, 0.9, 0.965, 0.94, 0.98, 0.65, 1],
    // the windscreen and its pillars, whose sides have to be straight
    [1.025, 0.982, 0.9, 1.005, 0.605, 0.85, 0.8, 0.985, 2],
    [0.866, 1.088, 0.77, 1.082, 0.586, 0.85, 0.69, 1.087, 0, 0],
    [0.697, 1.195, 0.627, 1.1667, 0.5651, 0.85, 0.585, 1.168, 0, 0],
    [0.535, 1.29, 0.484, 1.2514, 0.5442, 0.85, 0.45, 1.252, 0, 0],
    [0.402, 1.361, 0.3605, 1.3246, 0.5262, 0.85, 0.325, 1.323, 0, 0],
    [0.285, 1.42, 0.25, 1.39, 0.51, 0.85, 0.2, 1.385, 2],
    // the roof
    [0, 1.49, 0, 1.468, 0.485, 0.84, 0, 1.446, 1],
    [-0.33, 1.512, -0.33, 1.492, 0.47, 0.84, -0.33, 1.467, 2],
    [-0.6, 1.513, -0.6, 1.494, 0.465, 0.84, -0.6, 1.471, 0],
    [-0.9, 1.5, -0.9, 1.483, 0.465, 0.84, -0.9, 1.461, 0],
    [-1.1, 1.483, -1.1, 1.466, 0.47, 0.84, -1.14, 1.434, 0],
    // the tailgate with the rear window. Its upper edge lies below the spoiler.
    [-1.27, 1.463, -1.29, 1.435, 0.478, 0.85, -1.27, 1.405, 1],
    [-1.405, 1.412, -1.375, 1.392, 0.487, 0.86, -1.335, 1.376, 2],
    // beside it the tail lamps, high and narrow
    [-1.448, 1.393, -1.402, 1.37, 0.497, 0.86, -1.362, 1.348, -1.38, 1.358, 0.54, 1],
    [-1.505, 1.32, -1.455, 1.3, 0.508, 0.86, -1.395, 1.28, -1.425, 1.292, 0.557, 0],
    [-1.555, 1.24, -1.503, 1.22, 0.521, 0.86, -1.43, 1.195, -1.465, 1.21, 0.58, 0],
    [-1.605, 1.148, -1.552, 1.128, 0.535, 0.87, -1.467, 1.105, -1.51, 1.12, 0.605, 0],
    [-1.65, 1.055, -1.593, 1.04, 0.546, 0.87, -1.497, 1.03, -1.555, 1.036, 0.625, 1],
    [-1.685, 1.012, -1.607, 1, 0.55, 0.87, -1.502, 0.98, -1.565, 0.995, 0.635, 2],
    [-1.7, 0.9, -1.638, 0.885, 0.555, 0.87, -1.503, 0.87, -1.59, 0.88, 0.66, 0],
    [-1.71, 0.767, -1.655, 0.767, 0.553, 0.87, -1.502, 0.766, -1.605, 0.767, 0.67, 1],
    // the wing below them
    [-1.72, 0.64, -1.665, 0.645, 0.545, 0.87, -1.465, 0.655, -1.6, 0.65, 0.675, 0],
    [-1.72, 0.578, -1.668, 0.58, 0.52, 0.87, -1.442, 0.59, -1.59, 0.584, 0.675, 2],
  ],
  rows: { begin: 1.025, foot: 1.025, top: 0.285, head: -0.33, rear: -1.1, high: -1.405, low: -1.685 }, bordered: PAINT, whole: true, calm: true,
  bends: [0.46, 0.68, 0.8, 0.89], wing: [0.8, 0.89], pillar: [1.05, 1.15, 1.27], waist: [[0.7811, 1.127, 0.5, -0.3, -1.1], [0.9, 0.95, 0.4, -0.3, -0.9, -1.3]], splits: [[1.127], [-1.33]],
  round: [[0.68, -1.38], [0.8, -1.33, -1.43], [0.89, -1.33, -1.43]],
  tip: 1,
  doors: [
    [[0.8, 0.985], [0.746, 0.872], [0.755, 0.75], [0.757, 0.68], [0.747, 0.58], [0.735, 0.5], [0.72, 0.38], [0.707, 0.32], [0.685, 0.29]],
    [[-0.28, 0.97], [-0.27, 0.88], [-0.264, 0.75], [-0.263, 0.6], [-0.267, 0.45], [-0.275, 0.36], [-0.285, 0.292]],
    [[-1.235, 1.02], [-1.222, 0.95], [-1.21, 0.85], [-1.195, 0.76], [-1.175, 0.695], [-1.14, 0.635], [-1.06, 0.575], [-0.99, 0.505], [-0.937, 0.42], [-0.912, 0.335], [-0.88, 0.3]],
  ],
  behind: [[-1.235, 1.02], [-1.242, 1.07], [-1.212, 1.215], [-1.18, 1.35]], sill: [[-0.285, 0.21]],
  arches: [
    [[0.79, 0.21, 1], [0.79, 0.3, 0], [0.81, 0.4, 1], [0.85, 0.49, 0], [0.9, 0.55, 1], [0.95, 0.584, 0], [1, 0.606, 1], [1.06, 0.619, 0], [1.127, 0.623, 1], [1.2, 0.611, 0], [1.27, 0.583, 1], [1.33, 0.547, 1]],
    [[-0.94, 0.21, 1], [-0.945, 0.32, 0], [-0.97, 0.42, 1], [-1.02, 0.5, 0], [-1.06, 0.545, 1], [-1.11, 0.58, 0], [-1.17, 0.6, 1], [-1.263, 0.611, 1], [-1.35, 0.602, 0], [-1.42, 0.572, 1]],
  ],
  joints: [[[1.41, 0.622, 0]], []],
  opens: { bonnet: [[1.07, 3], [1.65]], lid: [[-1.27, 3], [-1.72]], hatch: true },
  windows: [
    [[0.74, 0.885, 2], [0.722, 1.036, 1], [0.6, 1.136, 0], [0.5, 1.202, 1], [0.4, 1.26, 0], [0.3, 1.313, 1], [0.2, 1.356, 0], [0.08, 1.392, 1], [-0.08, 1.42, 0], [-0.29, 1.434, 2], [-0.21, 0.965, 2]],
    [[-0.345, 0.975, 2], [-0.365, 1.436, 2], [-0.7, 1.428, 0], [-1.06, 1.402, 1], [-1.125, 1.375, 0], [-1.152, 1.335, 2], [-1.185, 1.2, 0], [-1.213, 1.065, 1], [-1.21, 1.03, 2], [-0.87, 1.005, 0]],
  ],
  corner: [[0.8, 0.985], [0.762, 1.008, 0], [0.722, 1.036], [0.74, 0.885], [0.746, 0.872]], panes: [0.02, 0.012], shoulder: [[-0.5, 0.985]], rubber: [0.022, 0.02],
  bar: [[-0.893, 1.011, 0.004], [-0.867, 1.01, 0.004], [-0.867, 1.416, 0.004], [-0.893, 1.414, 0.004]],
  lined: ([x, y]) => x < 1 && x > -1.62 && y + x * 0.06 > (x > 0.6 ? 0.86 : 0.885),
  bumpers: [
    {
      end: 1, joined: true, wheel: (y) => at([[0.21, 1.45], [0.27, 1.45], [0.35, 1.43], [0.44, 1.4], [0.5, 1.365], [0.547, 1.33]], y), hole: { z: 0.47, low: 0.3, high: 0.46, narrow: 0.08, own: true, mat: TRIM },
      bend: [[1.7875, 0, 1, 0, 0, 0, 2], [1.778, 0.235, 1, 0, 0, 0, 0], [1.74, 0.47, 0.97, 0, 0, 0.3, 1], [1.69, 0.57, 0.88, 0, 0, 0.6, 2], [1.64, 0.63, 0.7, 0, 0, 1, 0], [1.585, 0.67, 0.5, 0, 0, 1, 0], [1.51, 0.698, 0.25, 0, 0, 1, 1], [1.42, 0.713, 0.05, 0, 0, 1, 0], [1.33, 0.722, 0, 0, 0, 1, 2]],
      levels: [[0.21, 0.06, [0.05, 0.03], 2], [0.27, 0.02, [0.015, 0.012], 0], [0.3, 0.012, [0.01, 0.008], 1], [0.39, 0.008, 0.005, 0], [0.46, 0.004, 0.002, 1], [[0.56, 0.535], 0, 0, 2], [0.65, 0, 0, 2]],
    },
    {
      end: -1, joined: true, ledge: 0.4, wheel: (y) => at([[0.255, -1.572], [0.33, -1.57], [0.41, -1.55], [0.5, -1.5], [0.572, -1.42]], y),
      bend: [[-1.7875, 0, 1, 0, 0, 0, 2], [-1.784, 0.225, 1, 0, 0, 0, 0], [-1.775, 0.42, 0.97, 0, 0, 0.6, 1], [-1.75, 0.55, 0.9, 0, 0, 1, 2], [-1.71, 0.63, 0.7, 0, 0, 1, 0], [-1.65, 0.68, 0.4, 0, 0, 1, 1], [-1.56, 0.708, 0.1, 0, 0, 1, 0], [-1.42, 0.724, 0, 0, 0, 1, 2]],
      levels: [[[0.285, 0.258], 0.012, [0.02, 0.03], 2], [0.34, 0.003, [0.004, 0.012], 0], [0.45, 0, [0.002, 0.003], 1], [0.51, 0, 0.001, 0], [0.555, 0, 0, 2], [0.62, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(VIVA.belt, x) + 0.012, floor: [[-1.45, 0.64], [-0.88, 0.3], [0.2, 0.3], [0.74, 0.3]], shelf: [-1.2, 0.95], bench: [-0.88, 0.92], dash: [0.52, 0.9], wheel: 0.9, hips: 0.6, head: 1.2, mirror: [0.33, 1.31] },
  skin: ({ row, flat, foot, near }, r, c) => {
    if (c <= flat) return r === foot || (r === 1 && !near) ? TRIM : PAINT; // the grille, which is an opening near by, and below the windscreen
    return r <= row(1.42) ? HEAD : r <= row(-1.4) || r > row(-1.71) ? PAINT : TAIL;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lamp = row(1.42), lid = row(1.07), roof = row(-1.27), high = row(-1.4), low = row(-1.71), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], k(0, lid), rows[lid].slice(0, 4), rows[1].slice(0, 4), rim.slice(0, lamp + 1), rows[lamp].slice(3), [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      rows[roof].slice(0, 4), k(roof, end), rows[end], rim.slice(high, low + 1), rows[high].slice(3), rows[low].slice(3), [rim[end], arches[1].at(-1)], // the tailgate, the tail lamps, and the rear bumper
    ];
  },
  cap: spokes({ r: 0.2686, count: 7, hub: 0.072, rim: 0.166, inner: [13, 39], outer: [17, 35], bolts: 0.043 }),
  outside: vivaOutside,
  small: vivaSmall,
};

// The spoiler over the rear window
const VIVA_SPOILER = [[[-1.56, 1.44, 0], [-1.548, 1.438, 0.25], [-1.52, 1.43, 0.42], [-1.47, 1.41, 0.468], [-1.4, 1.38, 0.493]], [[-1.43, 1.395, 0], [-1.425, 1.392, 0.25], [-1.415, 1.385, 0.4]]];

function vivaOutside(pen, parts, { lay, plate, lump, mirrors }) {
  const { lod, near, on, row, rows, black, body } = parts;
  if (lod === 2) {
    lay(1, HEAD, [[0.39, 0.655], [0.65, 0.73], [0.61, 0.85], [0.43, 0.754]], 0.015, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [[0, 0.64], [0.35, 0.645], [0.39, 0.75], [0, 0.75]], 0.02);
    lay(-1, TAIL, [[0.555, 1.0], [0.655, 0.985], [0.52, 1.36]], 0.012);
    return;
  }
  const out = near ? 0.004 : 0.01, { round, bent, badge } = drawing(lay, out);
  if (near) rearGlass(parts);

  // The front. In the bumper there is a dark hollow at each side of the opening.
  if (near) vivaFront(pen, body, rows);
  else bent(1, TRIM, [[0.49, 0.325], [0.648, 0.335], [0.605, 0.435], [0.53, 0.457]], [0.57], [], 0.012);
  plate(1, 1.796, 0.512, 0.055);

  // The indicators: in front in the inner corner of the lamps, at the back between the brake lamp and the reversing lamp
  bent(1, BLINK, round(0.44, 0.71, 0.026, 0.026, near ? 10 : 4), [], [], near ? 0.008 : 0.014);
  bent(-1, BLINK, [[0.57, 0.95], [0.645, 0.955], [0.63, 1.035], [0.565, 1.03]], near ? [0.6] : [], near ? [1] : [], near ? 0.007 : 0.02);
  if (near) bent(-1, CLEAR, [[0.575, 0.79], [0.665, 0.79], [0.65, 0.945], [0.572, 0.94]], [0.6, 0.63], [0.88], 0.007);
  // The hollow for the plate in the tailgate, with an edge above it
  bent(-1, TRIM, [[0, 0.668], [0.27, 0.668], [0.3, 0.71], [0.34, 0.875], [0, 0.89]], near ? [rows.at(-1)[1][2]] : [], near ? [0.767] : [], near ? 0.004 : 0.01);
  if (near) {
    const fold = rows.at(-1)[1][2], line = (y, far) => [0, fold, 0.336].map((z) => [skinX(pen, VIVA, -1, z, y) - far, y, z]), [top, edge, foot] = [line(0.889, 0.004), line(0.846, 0.018), line(0.846, 0.003)];
    for (const i of [1, 2]) {
      black.add(PAINT, [top[i - 1], edge[i - 1], edge[i], top[i]]);
      black.add(TRIM, [edge[i - 1], foot[i - 1], foot[i], edge[i]]);
    }
    black.add(PAINT, [top[2], edge[2], foot[2]]);
  }
  plate(-1, near ? 1.729 : 1.733, 0.75, 0.055, -0.002);
  if (near) badge(-1, 0.955, 0.007);
  spoiler(black, near, rows[row(-1.27)], VIVA_SPOILER);

  if (near) lump(BLINK, Array.from({ length: 8 }, (_, i) => [0.845 + Math.cos((i / 4) * Math.PI) * 0.042, 0.758 + Math.sin((i / 4) * Math.PI) * 0.015]), 0.008);
  if (near) flaps(pen, { on, body, black }, lump, [[-0.097, 0.8], [-1.043, 0.838]]);
  mirrors(0.8, [[0.6, 1.035, 0.06, 0.09], [0.63, 1.035, 0.066, 0.1], [0.71, 1.033, 0.06, 0.09], [0.77, 1.025, 0.038, 0.055]], [[0.745, 0.955, 0.685], [0.72, 0.975, 0.745]], PAINT, 0.048, 0.2, TRIM);
}

// Near by: the grille with a bar, and above it a painted panel, which hangs down behind the badge. In the bumper a painted bar with the radiator behind it, and at each side a hollow.
function vivaFront(pen, body, rows) {
  const skin = (z, y) => skinX(pen, VIVA, 1, z, y), sill = edgesOf(rows)[0], panel = [[0, 0.7], [0.08, 0.705], [0.2, 0.725], [0.391, 0.735]];
  mouth(pen, body, skin, gape(sill, panel).ring, { parts: gape(sill, panel).parts, dark: [0, 1, 2, 3, 4], back: along([[0, 1.622], [0.2, 1.614], [0.3, 1.606], [0.4, 1.575]]), folds: [0.2, 0.3],
    bars: [[along([[0, 0.672], [0.252, 0.676], [0.4, 0.68]]), HALF, DULL, 0.004]], made: () => emblem(pen, ([z, y, out]) => [skin(z, y) + out, y, z], 0.716, 0.056, 0.041) });
  mouth(pen, body, skin, [[-0.1, 0.3], [0.39, 0.3], [0.47, 0.46], [-0.1, 0.46]], { dark: [2], back: (z) => skin(z, 0.38) - 0.07, folds: [0.235], bars: [[0.386, WIDE, SHADED]] });
  nook(pen, body, skin, [[0.49, 0.325], [0.62, 0.325], [0.648, 0.335], [0.64, 0.39], [0.605, 0.435], [0.53, 0.457]], { folds: [0.57] });
}

// What one only sees near by: wipers, the aerial, the flap for the petrol and the wiper at the back.
function vivaSmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04], [0.04, 0.76], 0.65);
  petrol(pen, parts, rounded(-1.43, -1.27, 0.71, 0.86, 0.03), [-1.35, 0.785], 0.075, -1, 0.03);
  const back = (z, y, out = 0) => [skinX(pen, VIVA, -1, z, y) - out, y, z];
  rod(pen, back(0.2, 0.96, 0.012), back(0.1, 1.05, 0.024), 0.011, 0.007);
  rod(pen, back(0.12, 1.05, 0.016), back(-0.42, 1.065, 0.014), 0.007);
  pen.tube(TRIM, [0.17, 1.44, 0], [0.13, 1.475, 0], 0.024, 0.009, 4);
  pen.tube(TRIM, [0.135, 1.47, 0], [-0.06, 1.62, 0], 0.005, 0.003, 4);
}

// ---------- Proton Savvy ----------

// The hatchback of 2005. Length, width, height, wheelbase and tyres are those of the data sheets, all other places were measured on a drawing of Getoutlines, see
// docs/handover/savvy.md.
const SAVVY = {
  bowls: [[1.65, 0.712, 0.535, 0.07, 0.062, 1.5, true], [1.77, 0.345, 0.455, 0.045, 0.045, 1.2, true], [-1.68, 0.78, 0.64, 0.04, 0.04, 0.9, true], [-1.74, 0.755, 0.53, 0.04, 0.04, 0.9, true]],
  len: 3.71, wide: 1.643, r: 0.277, tyre: 0.165, axles: [1.1, -1.295], track: [0.715, 0.715],
  seat: -0.08, seatZ: 0.35, belt: [[-1.145, 1.024], [-0.39, 1.002], [-0.25, 0.995], [-0.07, 0.917], [0.585, 0.89]],
  width: [[-1.75, 0.66], [-1.6, 0.745], [-1.45, 0.782], [-1.295, 0.795], [-1, 0.8], [0.5, 0.8], [0.9, 0.798], [1.1, 0.792], [1.3, 0.772], [1.46, 0.725], [1.6, 0.67], [1.7, 0.6]],
  lean: [[0.12, 0.93], [0.28, 0.968], [0.4, 0.985], [0.55, 0.996], [0.65, 1], [0.78, 0.99], [0.84, 0.983], [0.88, 0.965], [0.96, 0.93], [1.07, 0.875], [1.225, 0.8125], [1.35, 0.75], [1.4, 0.715]],
  tilt: 0.05, bow: 2.3, vault: true,
  // wider around the wheels
  pinch: (x, y) => -0.045 * Math.max(...SAVVY.axles.map((a) => clamp01((0.47 - Math.hypot(x - a, y - 0.24)) / 0.1))) * clamp01((y - 0.2) / 0.12),
  ribbon: [
    // the nose with the grille, and beside it the head lamps
    [1.825, 0.568, 1.79, 0.606, 0.375, 0.75, 1.46, 0.765, 1.64, 0.63, 0.685, 2],
    [1.785, 0.715, 1.745, 0.715, 0.385, 0.75, 1.46, 0.785, 1.61, 0.705, 0.69, 2],
    [1.685, 0.79, 1.655, 0.795, 0.4, 0.75, 1.462, 0.81, 1.59, 0.8, 0.675, 1],
    // the bonnet, which begins further in. The strip beside it belongs to the wing.
    [1.64, 0.808, 1.58, 0.817, 0.52, 0.78, 1.4, 0.818, 1.5, 0.822, 0.7, 0],
    [1.5, 0.855, 1.47, 0.836, 0.6, 0.8, 1.32, 0.828, 1.41, 0.84, 0.725, 1],
    [1.3, 0.91, 1.25, 0.87, 0.655, 0.82, 1.15, 0.846, 1.2, 0.865, 0.745, 0],
    [1.15, 0.944, 1.02, 0.9, 0.682, 0.84, 0.97, 0.864, 0.99, 0.887, 0.752, 0],
    [1.06, 0.948, 0.88, 0.917, 0.69, 0.85, 0.8, 0.88, 0.835, 0.905, 0.75, 1],
    // the windscreen and its pillars
    [1.03, 0.95, 0.83, 0.925, 0.68, 0.85, 0.65, 1.025, 2],
    [0.87, 1.038, 0.715, 1.028, 0.648, 0.85, 0.585, 1.075, 0, 0],
    [0.7, 1.134, 0.59, 1.122, 0.622, 0.85, 0.49, 1.142, 0, 0],
    [0.53, 1.23, 0.46, 1.21, 0.598, 0.85, 0.385, 1.207, 0, 0],
    [0.39, 1.309, 0.335, 1.282, 0.575, 0.85, 0.28, 1.267, 0, 0],
    [0.25, 1.388, 0.215, 1.34, 0.553, 0.85, 0.16, 1.323, 2],
    // the roof
    [0, 1.446, 0, 1.402, 0.54, 0.84, 0, 1.366, 1],
    [-0.4, 1.478, -0.4, 1.436, 0.53, 0.84, -0.393, 1.394, 2],
    [-0.7, 1.468, -0.7, 1.426, 0.53, 0.84, -0.7, 1.383, 0],
    [-0.95, 1.445, -0.95, 1.405, 0.53, 0.84, -0.95, 1.349, 0],
    [-1.08, 1.43, -1.08, 1.39, 0.53, 0.84, -1.085, 1.305, 1],
    // the tailgate with the rear window
    [-1.25, 1.405, -1.25, 1.362, 0.535, 0.88, -1.2, 1.28, 1],
    [-1.32, 1.388, -1.3, 1.318, 0.553, 0.93, -1.255, 1.235, 2],
    [-1.36, 1.366, -1.335, 1.284, 0.572, 0.93, -1.295, 1.195, 1],
    [-1.46, 1.278, -1.42, 1.18, 0.6, 0.9, -1.375, 1.105, 0],
    [-1.56, 1.172, -1.5, 1.08, 0.625, 0.87, -1.445, 1.015, 0],
    [-1.65, 1.052, -1.563, 0.99, 0.645, 0.845, -1.505, 0.94, 1],
    [-1.7, 0.985, -1.585, 0.93, 0.66, 0.845, -1.53, 0.9, 2],
    // beside its lower part the tail lamps, which reach far in
    [-1.773, 0.87, -1.612, 0.87, 0.688, 0.86, -1.553, 0.862, 0],
    [-1.785, 0.853, -1.72, 0.852, 0.462, 0.86, -1.565, 0.845, -1.62, 0.85, 0.735, 1],
    [-1.808, 0.76, -1.755, 0.757, 0.408, 0.86, -1.578, 0.818, -1.675, 0.76, 0.74, 0],
    [-1.828, 0.664, -1.785, 0.664, 0.355, 0.86, -1.605, 0.775, -1.755, 0.63, 0.72, 2],
  ],
  rows: { begin: 1.03, foot: 1.03, top: 0.25, head: -0.4, rear: -1.08, high: -1.32, low: -1.7 }, bordered: PAINT, whole: true, calm: true,
  bends: [0.47, 0.65, 0.7667, 0.87], wing: [0.7667, 0.87], pillar: [1.05, 1.18], waist: [[0.838, 1.1, 0.5, -0.3, -1.1]], splits: [[1.1], [-1.35]],
  round: [[0.65, -1.45], [0.7667, -1.35, -1.46], [0.87, -1.35, -1.46]],
  tip: 1,
  doors: [
    [[0.65, 1.025], [0.655, 0.885], [0.66, 0.75], [0.66, 0.65], [0.656, 0.5], [0.65, 0.36], [0.635, 0.33]],
    [[-0.358, 1.001], [-0.35, 0.85], [-0.345, 0.7], [-0.343, 0.55], [-0.343, 0.42], [-0.343, 0.33]],
    [[-1.235, 1.02], [-1.256, 0.96], [-1.268, 0.88], [-1.27, 0.76], [-1.262, 0.72], [-1.24, 0.693], [-1.15, 0.65], [-1.05, 0.59], [-0.98, 0.52], [-0.93, 0.43], [-0.9, 0.365], [-0.87, 0.34], [-0.82, 0.33]],
  ],
  behind: [[-1.235, 1.02], [-1.2, 1.085], [-1.15, 1.185], [-1.113, 1.262]], sill: [[-0.343, 0.2]],
  arches: [
    [[0.79, 0.2, 1], [0.79, 0.3, 0], [0.8, 0.385, 1], [0.83, 0.46, 0], [0.875, 0.525, 1], [0.93, 0.568, 0], [1, 0.598, 1], [1.1, 0.609, 1], [1.22, 0.592, 1], [1.28, 0.563, 0], [1.34, 0.52, 1]],
    [[-0.97, 0.2, 1], [-0.975, 0.3, 0], [-0.987, 0.37, 1], [-1.015, 0.435, 0], [-1.06, 0.495, 1], [-1.12, 0.545, 0], [-1.2, 0.575, 1], [-1.28, 0.584, 0], [-1.35, 0.579, 1], [-1.41, 0.562, 1]],
  ],
  joints: [[[1.41, 0.64, 0]], [[-1.6, 0.665, 1], [-1.535, 0.612, 0]]],
  opens: { bonnet: [[1.06, 3], [1.685]], lid: [[-1.25, 3], [-1.828]], hatch: true },
  // The lower edge of the windows makes a step in the front door.
  step: [[-0.25, 0.995, 1], [-0.07, 0.917, 1]],
  windows: [
    [[0.585, 0.89, 2], [0.58, 1.035, 1], [0.45, 1.125, 0], [0.35, 1.19, 0], [0.25, 1.247, 1], [0.15, 1.293, 0], [0.08, 1.318, 1], [-0.05, 1.343, 0], [-0.2, 1.354, 0], [-0.375, 1.36, 2], [-0.337, 0.999, 2]],
    [[-0.385, 1.002, 2], [-0.423, 1.36, 2], [-0.65, 1.353, 0], [-0.9, 1.32, 0], [-1.02, 1.297, 0], [-1.065, 1.268, 2], [-1.1, 1.2, 0], [-1.16, 1.065, 1], [-1.145, 1.024, 2]],
  ],
  corner: [[0.65, 1.025], [0.615, 1.034, 0], [0.58, 1.035], [0.585, 0.89], [0.655, 0.885]], sail: [[0.75, 0.892], [0.7, 0.8865]], panes: [0.02, 0.012], shoulder: [[-0.5, 1.0]], rubber: [0.022, 0.02],
  lined: ([x, y]) => x < 1 && x > -1.68 && y + x * 0.05 > (x > 0.5 ? 0.86 : 0.868),
  bumpers: [
    {
      end: 1, joined: true, crease: 0.425, wheel: (y) => at([[0.215, 1.425], [0.33, 1.425], [0.4, 1.41], [0.46, 1.385], [0.52, 1.34]], y), hole: { z: 0.34, low: 0.29, high: 0.415, narrow: 0.05, own: true, mat: TRIM },
      bend: [[1.855, 0, 1, 0, 0, 0, 2], [1.85, 0.17, 1, 0, 0, 0, 0], [1.835, 0.34, 0.99, 0, 0, 0, 1], [1.79, 0.52, 0.92, 0, 0, 0.3, 2], [1.715, 0.635, 0.75, 0, 0, 0.7, 0], [1.63, 0.69, 0.5, 0, 0, 1, 0], [1.53, 0.735, 0.25, 0, 0, 1, 1], [1.43, 0.775, 0.05, 0, 0, 1, 0], [1.34, 0.797, 0, 0, 0, 1, 2]],
      levels: [[0.215, 0.05, [0.04, 0.03], 2], [0.25, 0.018, [0.015, 0.01], 0], [0.29, 0.03, 0.014, 1], [0.415, 0.03, 0.014, 1], [0.425, 0, 0, 0], [[0.54, 0.5], 0, 0, 2], [0.7, 0, 0, 2]],
    },
    {
      end: -1, joined: true, zip: true, ledge: 0.31, wheel: (y) => at([[0.26, -1.617], [0.32, -1.61], [0.39, -1.59], [0.46, -1.55], [0.51, -1.5], [0.562, -1.41]], y), hole: { z: 0.305, low: 0.45, high: 0.585, narrow: 0, deep: 0.02, mat: TRIM },
      bend: [[-1.855, 0, 1, 0, 0, 0, 2], [-1.853, 0.15, 1, 0, 0, 0, 0], [-1.845, 0.305, 0.99, 0, 0, 0, 1], [-1.822, 0.4, 0.95, 0, 0, 0.3, 2], [-1.766, 0.57, 0.85, 0, 0, 0.7, 0], [-1.715, 0.665, 0.65, 0, 0, 1, 0], [-1.67, 0.712, 0.4, 0, 0, 1, 1], [-1.6, 0.752, 0.2, 0, 0, 1, 1], [-1.5, 0.788, 0.05, 0, 0, 1, 0], [-1.41, 0.812, 0, 0, 0, 1, 2]],
      levels: [[[0.248, 0.255], 0.055, [0.07, 0.05], 2], [0.32, 0.028, [0.03, 0.02], 0], [0.39, 0, 0.004, 0], [0.45, 0, 0, 1], [[0.585, 0.51], 0, 0, 1], [[0.64, 0.535], 0, 0, 2], [0.75, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(SAVVY.belt, x) + 0.012, floor: [[-1.45, 0.62], [-0.9, 0.29], [0.2, 0.29], [0.65, 0.29]], shelf: [-1.2, 0.95], bench: [-0.9, 0.91], dash: [0.45, 0.9], wheel: 0.89, hips: 0.58, head: 1.18, mirror: [0.27, 1.28] },
  skin: ({ row, flat, foot, near }, r, c) => {
    if (c <= flat) return r === foot || (r === 1 && !near) ? TRIM : PAINT; // the grille, which is an opening near by, and below the windscreen
    return r <= row(1.685) ? HEAD : r > row(-1.785) ? TAIL : PAINT;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lamp = row(1.685), lid = row(1.06), roof = row(-1.25), high = row(-1.785), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], k(0, lid), rows[lid].slice(0, 4), rows[lamp], rim.slice(0, lamp + 1), [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      rows[roof].slice(0, 4), k(roof, end), rows[end], rim.slice(high), rows[high].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // the tailgate, the tail lamps, and the rear bumper
    ];
  },
  cap: spokes({ r: 0.277, count: 5, hub: 0.07, rim: 0.17, inner: [14, 58], outer: [9, 63], bolts: 0.042 }),
  outside: savvyOutside,
  small: savvySmall,
};

function savvyOutside(pen, parts, { lay, plate, lump, mirrors }) {
  const { lod, near, on, rows, body, black } = parts;
  if (lod === 2) {
    lay(1, HEAD, [[0.4, 0.62], [0.62, 0.7], [0.62, 0.745], [0.4, 0.71]], 0.015, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [[0, 0.58], [0.36, 0.62], [0.36, 0.71], [0, 0.71]], 0.02);
    lay(-1, TAIL, [[0.39, 0.68], [0.7, 0.8], [0.47, 0.84]], 0.012);
    return;
  }
  const out = near ? 0.004 : 0.01, { round, bent, badge } = drawing(lay, out);
  if (near) rearGlass(parts);
  if (near) savvyFront(pen, body, rows, round);
  else bent(1, HEAD, round(0.455, 0.345, 0.047, 0.045, 4), [], [], 0.012, ([z, y]) => [0.34 + (z - 0.455) * 5, 0.5 + (y - 0.345) * 10]);
  plate(1, near ? 1.8645 : 1.861, 0.49, 0.055);
  // The indicators are in the outer corner of the head lamps
  bent(1, BLINK, round(0.645, 0.763, 0.02, 0.022, near ? 10 : 4), [], [], near ? 0.008 : 0.014);
  // At the back: the indicator outside, the reversing lamp further in, and a dark hollow in the lower part of the bumper
  bent(-1, BLINK, round(0.64, 0.78, 0.036, 0.04, near ? 12 : 4), [], [], near ? 0.007 : 0.02);
  if (near) bent(-1, CLEAR, round(0.53, 0.755, 0.036, 0.04, 12), [], [], 0.007);
  bent(-1, TRIM, [[0, 0.262], [0.54, 0.262], [0.54, 0.345], [0.515, 0.372], [0, 0.372]], near ? [0.15, 0.29, 0.37] : [0.29, 0.37], near ? [0.32] : [], near ? 0.006 : 0.008);
  plate(-1, near ? 1.848 : 1.862, 0.515, 0.055);
  if (near) badge(-1, 0.92, 0.007);
  if (near) flaps(pen, { on, body, black }, lump, [[-0.198, 0.83], [-1.12, 0.848]], 0.07);
  if (near) lump(BLINK, Array.from({ length: 8 }, (_, i) => [0.72 + Math.cos((i / 4) * Math.PI) * 0.03, 0.72 + Math.sin((i / 4) * Math.PI) * 0.014]), 0.008);
  mirrors(0.86, [[0.53, 0.955, 0.056, 0.08], [0.56, 0.955, 0.066, 0.094], [0.65, 0.953, 0.06, 0.088], [0.71, 0.945, 0.036, 0.05]], [[0.665, 0.91, 0.755], [0.65, 0.93, 0.8]], PAINT, 0.046, 0.2, TRIM);
}

// Near by: the grille with two bars and a brighter one along its lower edge. The nose comes down into it like a V, with the badge on it. In the bumper a bar with the radiator behind it, and at each side
// a round fog lamp.
function savvyFront(pen, body, rows, round) {
  const skin = (z, y) => skinX(pen, SAVVY, 1, z, y), [sill, seam] = edgesOf(rows), top = [[0.014, 0.6], [0.088, 0.715], ...seam.slice(2)];
  mouth(pen, body, skin, gape(sill, top).ring, {
    parts: gape(sill, top).parts, dark: [0, 1, 2, 3, 4], back: (z) => skin(z, 0.71) - 0.06, folds: [0.141, 0.285],
    bars: [[along([[0, 0.578], [0.141, 0.592], [0.28, 0.6], [0.355, 0.612]]), HALF, DULL], [0.645, HALF, BAR, 0.004], [0.68, HALF, BAR, 0.004]],
    made: () => emblem(pen, ([z, y, out]) => [skin(z, y) + out, y, z], 0.675, 0.062, 0.047),
  });
  mouth(pen, body, skin, [[-0.1, 0.29], [0.29, 0.29], [0.34, 0.415], [-0.1, 0.415]], { back: (z) => skin(z, 0.35) - 0.065, folds: [0.17], bars: [[0.352, THICK]] });
  socket(pen, body, HEAD, round(0.455, 0.345, 0.058, 0.056, 12), { deep: 0.014, wide: 0.01, uv: ([z, y]) => [0.34 + (z - 0.455) * 5, 0.5 + (y - 0.345) * 10] });
}

// What one only sees near by: wipers, the round flap for the petrol and the wiper at the back.
function savvySmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04], [0.04, 0.76], 0.65);
  petrol(pen, parts, Array.from({ length: 16 }, (_, i) => [-1.41 + Math.cos((i / 8) * Math.PI) * 0.085, 0.825 + Math.sin((i / 8) * Math.PI) * 0.083]), [-1.41, 0.825], 0.082, -1, 0.03);
  const back = (z, y, out = 0) => [skinX(pen, SAVVY, -1, z, y) - out, y, z];
  rod(pen, back(0, 0.975, 0.012), back(-0.06, 1.045, 0.022), 0.011, 0.007);
  rod(pen, back(-0.04, 1.045, 0.016), back(-0.4, 1.06, 0.014), 0.007);
}

// ---------- Proton Gen-2 ----------

// The first form, from 2004 on. Length, width, height, wheelbase and tyres are those of the data sheets, all other places were measured on two drawings of Getoutlines,
// see docs/handover/gen2.md.
const GEN2 = {
  bowls: [[1.95, 0.65, 0.625, 0.066, 0.062, 0.5], [2.0, 0.643, 0.49, 0.038, 0.036, 0.5], [2.09, 0.34, 0.6, 0.046, 0.046, 1.2, true], [-1.98, 0.9, 0.62, 0.045, 0.045, 0.9, true], [-2, 0.815, 0.62, 0.036, 0.036, 0.9, true]],
  len: 4.31, wide: 1.725, r: 0.298, tyre: 0.195, axles: [1.285, -1.315], track: [0.735, 0.735],
  seat: -0.12, seatZ: 0.36, belt: [[-1.205, 0.995], [-0.315, 0.948], [-0.21, 0.925], [0.515, 0.915], [0.8, 0.872]],
  width: [[-1.95, 0.61], [-1.8, 0.735], [-1.7, 0.792], [-1.6, 0.825], [-1.5, 0.844], [-1.315, 0.856], [-1, 0.86], [1, 0.86], [1.285, 0.857], [1.45, 0.848], [1.6, 0.825], [1.72, 0.79], [1.84, 0.735], [1.96, 0.66]],
  lean: [[0.12, 0.93], [0.3, 0.97], [0.42, 0.988], [0.55, 1], [0.672, 1], [0.75, 0.985], [0.81, 0.965], [0.88, 0.925], [0.936, 0.887], [1.05, 0.795], [1.2, 0.705], [1.33, 0.625], [1.38, 0.595]],
  tilt: 0.045, bow: 2.3, vault: true,
  // the front wings are flatter at the top, and the body is a little wider around the wheels
  pinch: (x, y) => 0.06 * clamp01((x - 0.9) / 0.3) * clamp01((y + 0.045 * x - 0.76) / 0.1),
  ribbon: [
    // the nose with the grille, and beside it the head lamps, which reach far back
    [2.125, 0.57, 2.068, 0.57, 0.3, 0.75, 1.935, 0.585, 2.01, 0.572, 0.6, 2],
    [2.075, 0.645, 2.03, 0.64, 0.345, 0.75, 1.86, 0.655, 1.965, 0.645, 0.62, 0],
    [2.015, 0.705, 1.975, 0.705, 0.395, 0.75, 1.785, 0.73, 1.89, 0.722, 0.64, 2],
    // the bonnet, narrow in front. The broad strip beside it belongs to the wing.
    [1.915, 0.765, 1.87, 0.76, 0.41, 0.8, 1.7, 0.753, 0],
    [1.715, 0.828, 1.68, 0.817, 0.44, 0.82, 1.55, 0.796, 1],
    [1.515, 0.867, 1.47, 0.858, 0.49, 0.83, 1.36, 0.843, 0],
    [1.315, 0.902, 1.25, 0.892, 0.55, 0.84, 1.16, 0.872, 0],
    [1.1, 0.924, 1, 0.915, 0.625, 0.85, 0.95, 0.893, 1],
    // the windscreen and its pillars
    [0.995, 0.93, 0.835, 0.933, 0.665, 0.85, 0.81, 0.897, 2],
    [0.815, 1.047, 0.715, 1.03, 0.632, 0.85, 0.715, 0.988, 0, 0],
    [0.615, 1.167, 0.55, 1.14, 0.59, 0.85, 0.54, 1.103, 0, 0],
    [0.44, 1.259, 0.4, 1.227, 0.548, 0.85, 0.385, 1.194, 0, 0],
    [0.29, 1.332, 0.245, 1.3, 0.515, 0.85, 0.2, 1.281, 2],
    // the roof
    [0.015, 1.402, 0.015, 1.36, 0.498, 0.84, 0.015, 1.33, 1],
    [-0.3, 1.434, -0.3, 1.391, 0.49, 0.84, -0.307, 1.36, 2],
    [-0.585, 1.43, -0.585, 1.386, 0.49, 0.84, -0.585, 1.35, 0],
    [-0.785, 1.415, -0.785, 1.367, 0.493, 0.84, -0.785, 1.322, 1],
    [-0.95, 1.389, -0.95, 1.342, 0.5, 0.84, -0.96, 1.28, 0],
    [-1.03, 1.368, -1.01, 1.327, 0.505, 0.86, -1.085, 1.237, 1],
    // the tailgate, which lies nearly flat, with the rear window
    [-1.065, 1.357, -1.04, 1.318, 0.508, 0.88, -1.14, 1.218, 0],
    [-1.095, 1.349, -1.07, 1.309, 0.512, 0.92, -1.18, 1.201, 2],
    [-1.135, 1.337, -1.115, 1.297, 0.516, 0.92, -1.215, 1.187, 1],
    [-1.285, 1.293, -1.245, 1.258, 0.528, 0.92, -1.32, 1.137, 0],
    [-1.485, 1.227, -1.44, 1.194, 0.545, 0.91, -1.45, 1.07, 0],
    [-1.775, 1.122, -1.7, 1.08, 0.565, 0.88, -1.6, 0.975, 0],
    [-1.87, 1.084, -1.78, 1.05, 0.569, 0.88, -1.63, 0.953, 1],
    [-1.905, 1.071, -1.81, 1.042, 0.57, 0.88, -1.645, 0.938, 2],
    [-1.985, 1.049, -1.9, 1.018, 0.573, 0.86, -1.665, 0.922, -1.82, 0.99, 0.7, 0],
    [-2.055, 1.039, -1.955, 1.0, 0.57, 0.86, -1.677, 0.905, -1.86, 0.968, 0.692, 0],
    // beside its lower part the tail lamps, which taper off to a point on the side
    [-2.085, 1.012, -1.985, 0.983, 0.555, 0.86, -1.68, 0.8856, -1.86, 0.955, 0.69, 1],
    [-2.07, 0.9, -2, 0.895, 0.53, 0.86, -1.69, 0.86, -1.88, 0.88, 0.71, 0],
    [-2.08, 0.82, -2.02, 0.82, 0.515, 0.86, -1.72, 0.83, -1.9, 0.815, 0.705, 0],
    [-2.105, 0.7, -2.052, 0.735, 0.5, 0.86, -1.8, 0.8, -1.94, 0.77, 0.67, 2],
  ],
  rows: { begin: 0.995, foot: 0.995, top: 0.29, head: -0.3, rear: -1.03, high: -1.095, low: -1.905 }, bordered: PAINT, whole: true, calm: true,
  bends: [0.5, 0.672, 0.81, 0.88], wing: [0.81, 0.88], pillar: [1.05, 1.14], waist: [[0.81, 1.2, 0.5, -0.3, -1.2]], splits: [[1.285], [-1.45]],
  round: [[0.672, -1.55], [0.81, -1.4, -1.55], [0.88, -1.4, -1.55]],
  tip: 1,
  doors: [
    [[0.81, 0.897], [0.816, 0.875], [0.83, 0.83], [0.84, 0.75], [0.843, 0.65], [0.838, 0.5], [0.83, 0.4], [0.81, 0.325]],
    [[-0.25, 0.945], [-0.245, 0.85], [-0.243, 0.7], [-0.243, 0.55], [-0.243, 0.42], [-0.243, 0.32]],
    [[-1.255, 0.99], [-1.225, 0.95], [-1.185, 0.9], [-1.145, 0.84], [-1.085, 0.75], [-1.035, 0.685], [-0.985, 0.605], [-0.915, 0.52], [-0.835, 0.42], [-0.785, 0.37], [-0.735, 0.333], [-0.7, 0.325]],
  ],
  behind: [[-1.255, 0.99], [-1.278, 1.04], [-1.275, 1.085], [-1.235, 1.14], [-1.17, 1.187]], sill: [[-0.243, 0.2]],
  arches: [
    [[0.897, 0.2, 1], [0.905, 0.31, 0], [0.925, 0.385, 1], [0.965, 0.475, 0], [1.015, 0.55, 1], [1.06, 0.597, 0], [1.12, 0.632, 1], [1.2, 0.66, 0], [1.285, 0.669, 1], [1.385, 0.654, 0], [1.465, 0.626, 1], [1.545, 0.572, 1]],
    [[-0.935, 0.2, 1], [-0.94, 0.3, 0], [-0.955, 0.38, 1], [-0.985, 0.465, 0], [-1.025, 0.53, 1], [-1.085, 0.59, 0], [-1.155, 0.63, 1], [-1.235, 0.656, 0], [-1.315, 0.665, 1], [-1.395, 0.653, 0], [-1.475, 0.625, 1]],
  ],
  joints: [[[1.73, 0.578, 0]], [[-1.745, 0.7, 1], [-1.585, 0.682, 0]]],
  opens: { bonnet: [[1.1, 3], [2.015]], lid: [[-1.065, 3], [-2.105]], hatch: true },
  windows: [
    [[0.515, 0.915, 2], [0.51, 1.06, 1], [0.415, 1.13, 0], [0.315, 1.185, 0], [0.215, 1.232, 1], [0.115, 1.27, 0], [0.015, 1.295, 1], [-0.085, 1.315, 0], [-0.165, 1.324, 0], [-0.27, 1.325, 2], [-0.21, 0.945, 2]],
    [[-0.315, 0.955, 2], [-0.345, 1.325, 2], [-0.585, 1.318, 0], [-0.785, 1.288, 0], [-0.93, 1.25, 1], [-1.085, 1.198, 0], [-1.14, 1.165, 0], [-1.185, 1.13, 2], [-1.218, 1.09, 0], [-1.225, 1.05, 1], [-1.205, 0.995, 2]],
  ],
  corner: [[0.81, 0.897], [0.7, 0.96, 0], [0.51, 1.06], [0.515, 0.915], [0.816, 0.875]], sail: [], panes: [0.02, 0.012], bar: [[-1.02, 0.986, 0.004], [-1.0, 0.985, 0.004], [-1.0, 1.225, 0.004], [-1.02, 1.218, 0.004]], shoulder: [[-0.5, 0.965]], rubber: [0.022, 0.02],
  lined: ([x, y]) => x < 0.87 && x > -1.88 && y + x * 0.045 > 0.885,
  bumpers: [
    {
      end: 1, joined: true, wheel: (y) => at([[0.215, 1.66], [0.36, 1.66], [0.43, 1.635], [0.5, 1.595], [0.555, 1.56]], y), hole: { z: 0.34, low: 0.25, high: 0.375, narrow: 0.07, own: true, mat: TRIM },
      bend: [[2.155, 0, 1, 0, 0, 0, 2], [2.15, 0.19, 1, 0, 0, 0, 0], [2.133, 0.34, 0.99, 0, 0, 0, 1], [2.09, 0.48, 0.92, 0, 0, 0.3, 2], [2.03, 0.595, 0.75, 0, 0, 0.7, 0], [1.965, 0.68, 0.5, 0, 0, 1, 0], [1.88, 0.745, 0.25, 0, 0, 1, 1], [1.73, 0.812, 0.05, 0, 0, 1, 0], [1.545, 0.848, 0, 0, 0, 1, 2]],
      levels: [[0.215, 0.06, [0.05, 0.03], 2], [0.25, 0.03, [0.02, 0.01], 1], [0.375, 0.008, 0, 1], [0.41, 0, 0, 0], [[0.52, 0.5], 0, 0, 2], [0.7, 0, 0, 2]],
    },
    {
      end: -1, joined: true, ledge: 0.31, wheel: (y) => at([[0.27, -1.68], [0.3, -1.675], [0.39, -1.66], [0.47, -1.63], [0.54, -1.585], [0.6, -1.52]], y), hole: { z: 0.31, low: 0.285, high: 0.35, narrow: 0, deep: 0.02, mat: TRIM },
      bend: [[-2.15, 0, 1, 0, 0, 0, 2], [-2.147, 0.16, 1, 0, 0, 0, 0], [-2.135, 0.31, 0.99, 0, 0, 0, 1], [-2.1, 0.45, 0.95, 0, 0, 0.3, 2], [-2.04, 0.56, 0.85, 0, 0, 0.7, 0], [-1.97, 0.64, 0.65, 0, 0, 1, 0], [-1.86, 0.725, 0.4, 0, 0, 1, 1], [-1.745, 0.785, 0.2, 0, 0, 1, 1], [-1.6, 0.828, 0.05, 0, 0, 1, 0], [-1.475, 0.85, 0, 0, 0, 1, 2]],
      levels: [[[0.262, 0.3], 0.12, [0.07, 0.045], 2], [[0.285, 0.31], 0.1, [0.055, 0.035], 0], [0.35, 0.06, [0.03, 0.02], 1], [[0.49, 0.47], 0.05, [0.02, 0.015], 0], [[0.515, 0.49], 0.004, 0, 1], [[0.67, 0.6], 0, 0, 2], [0.75, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(GEN2.belt, x) + 0.012, floor: [[-1.65, 0.7], [-0.92, 0.27], [0.2, 0.27], [0.74, 0.27]], shelf: [-1.35, 0.94], bench: [-0.91, 0.88], dash: [0.5, 0.88], wheel: 0.87, hips: 0.52, head: 1.13, mirror: [0.33, 1.245] },
  skin: ({ row, flat, foot }, r, c) => {
    if (c <= flat) return r === foot ? TRIM : PAINT; // below the windscreen
    return r <= row(2.015) ? HEAD : r > row(-2.085) ? TAIL : PAINT;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lamp = row(2.015), lid = row(1.1), roof = row(-1.065), high = row(-2.085), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], k(0, lid), rows[lid].slice(0, 4), rows[lamp].slice(3), rim.slice(0, lamp + 1), [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      rows[roof].slice(0, 4), k(roof, end), rows[end], rim.slice(high), rows[high].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // the tailgate, the tail lamps, and the rear bumper
    ];
  },
  cap: spokes({ r: 0.298, count: 5, hub: 0.075, rim: 0.188, inner: [12, 60], outer: [8, 64], bolts: 0.044 }),
  outside: gen2Outside,
  small: gen2Small,
};

function gen2Outside(pen, parts, { lay, plate, lump, mirrors }) {
  const { lod, near, on, body, black } = parts;
  const grille = [[0, 0.576], [0.07, 0.582], [0.2, 0.603], [0.285, 0.628], [0.325, 0.685], [0, 0.685]];
  if (lod === 2) {
    lay(1, HEAD, [[0.36, 0.585], [0.62, 0.6], [0.64, 0.69], [0.43, 0.69]], 0.012, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [grille[0], grille[4], grille[5]], 0.015);
    lay(-1, TAIL, [[0.53, 0.78], [0.68, 0.8], [0.66, 0.94], [0.56, 0.96]], 0.012);
    return;
  }
  const out = near ? 0.004 : 0.01, { round, bent, badge } = drawing(lay, out);
  if (near) rearGlass(parts);
  if (near) gen2Front(pen, body, grille, round);
  else bent(1, TRIM, grille, [0.15], [], 0.014);
  // Two round reflectors in each head lamp, the outer one twice as big
  if (near) for (const [z, y, w, h, n] of [[0.625, 0.65, 0.066, 0.062, 18], [0.49, 0.643, 0.038, 0.036, 12]]) {
    bent(1, DULL, round(z, y, w + 0.007, h + 0.007, n), [[[0.606, 0.585], [0.643, 0.715]]], [0.649], 0.008);
    bent(1, HEAD, round(z, y, w, h, n), [[[0.606, 0.585], [0.643, 0.715]]], [0.649], 0.013, ([a, b]) => [0.34 + (a - z) * 5, 0.5 + (b - y) * 10]);
  }
  bent(1, BLINK, round(0.4, 0.607, 0.024, 0.022, near ? 10 : 4), [], [], near ? 0.01 : 0.014);
  plate(1, near ? 2.1645 : 2.166, 0.46, 0.055);
  if (!near) bent(1, HEAD, round(0.6, 0.34, 0.048, 0.047, 4), [], [], 0.012, ([z, y]) => [0.34 + (z - 0.6) * 5, 0.5 + (y - 0.34) * 10]);
  // At the back: the indicator above, the reversing lamp below it
  bent(-1, BLINK, round(0.62, 0.9, 0.04, 0.036, near ? 12 : 4), [], near ? [0.895] : [], near ? 0.009 : 0.02);
  if (near) bent(-1, CLEAR, round(0.62, 0.815, 0.032, 0.03, 12), [], [], 0.007);
  plate(-1, near ? 2.1 : 2.108, 0.8, 0.055);
  if (near) badge(-1, 0.954, 0.009);
  if (near) flaps(pen, { on, body, black }, lump, [[-0.1, 0.845], [-1.02, 0.865]], 0.08);
  if (near) lump(BLINK, Array.from({ length: 8 }, (_, i) => [0.93 + Math.cos((i / 4) * Math.PI) * 0.03, 0.7 + Math.sin((i / 4) * Math.PI) * 0.014]), 0.008);
  mirrors(0.83, [[0.4, 0.985, 0.045, 0.07], [0.43, 0.985, 0.054, 0.085], [0.5, 0.983, 0.05, 0.078], [0.55, 0.975, 0.03, 0.045]], [[0.55, 0.945, 0.735], [0.5, 0.965, 0.785]], PAINT, 0.04, 0.2, TRIM);
}

// Near by: the grille with two bright bars and the badge on them. In the bumper a bar with the radiator behind it, and at each side a round fog lamp with a dark slit below it.
function gen2Front(pen, body, grille, round) {
  const skin = (z, y) => skinX(pen, GEN2, 1, z, y);
  mouth(pen, body, skin, [[-0.1, 0.576], ...grille.slice(0, -1), [-0.1, 0.685]], {
    back: along([[0, 1.994], [0.122, 1.992], [0.245, 1.984], [0.325, 1.981]]), folds: [0.122, 0.245], high: under(skin, () => 0.705, 1.7), bars: [[0.62, CLOSED, DULL, 0.004], [0.654, CLOSED, DULL, 0.004]],
    made: () => emblem(pen, ([z, y, out]) => [skin(z, y) + out, y, z], 0.634, 0.062, 0.047),
  });
  mouth(pen, body, skin, [[-0.1, 0.25], [0.27, 0.25], [0.34, 0.375], [-0.1, 0.375]], { back: (z) => skin(z, 0.31) - 0.07, folds: [0.19], bars: [[0.313, THICK]] });
  socket(pen, body, HEAD, round(0.6, 0.34, 0.059, 0.058, 12), { deep: 0.014, wide: 0.01, uv: ([z, y]) => [0.34 + (z - 0.6) * 5, 0.5 + (y - 0.34) * 10] });
  nook(pen, body, skin, [[0.42, 0.252], [0.56, 0.258], [0.62, 0.275], [0.43, 0.275]], { deep: 0.012, folds: [0.48, 0.56], dark: true });
}

// What one only sees near by: wipers and the flap for the petrol.
function gen2Small(pen, parts) {
  wipers(pen, parts, [0.72, -0.04], [0.04, 0.76], 0.65);
  petrol(pen, parts, rounded(-1.53, -1.36, 0.82, 0.96, 0.03), [-1.445, 0.89], 0.08, -1, 0.03);
}

// ---------- Proton Waja ----------

// The saloon with the V in its grille, sold as Impian in Britain. Length, width, height, wheelbase and tyres are those of the data sheets, all other places were measured
// on a drawing of Getoutlines, see docs/handover/waja.md.
const WAJA = {
  bowls: [[2.07, 0.705, 0.56, 0.095, 0.055, 1.5, true], [2.12, 0.411, 0.588, 0.022, 0.022, 1.2, true]],
  len: 4.465, wide: 1.74, r: 0.298, tyre: 0.195, axles: [1.378, -1.222], track: [0.745, 0.745],
  seat: -0.06, seatZ: 0.37, belt: [[-1.06, 1.0], [-0.225, 0.99], [-0.13, 0.988], [0.6, 0.978], [0.86, 0.9]],
  width: [[-2.05, 0.765], [-1.95, 0.8], [-1.8, 0.829], [-1.6, 0.846], [-1.3, 0.859], [-1, 0.862], [1.1, 0.862], [1.4, 0.858], [1.65, 0.844], [1.8, 0.82], [1.93, 0.775], [2.02, 0.732]],
  lean: [[0.2, 0.935], [0.35, 0.97], [0.5, 0.99], [0.62, 1], [0.76, 1], [0.86, 0.988], [0.91, 0.968], [0.95, 0.945], [0.985, 0.915], [1.03, 0.862], [1.1, 0.812], [1.21, 0.752], [1.3, 0.703], [1.36, 0.657], [1.39, 0.62]],
  tilt: 0.02, bow: 2.3, vault: true, pinch: () => 0,
  ribbon: [
    // the grille, and beside it the head lamps
    [2.192, 0.62, 2.165, 0.62, 0.36, 0.65, 2.01, 0.632, 2.105, 0.62, 0.68, 2],
    [2.165, 0.705, 2.135, 0.703, 0.378, 0.65, 1.97, 0.7, 2.065, 0.702, 0.7, 0],
    [2.088, 0.775, 2.06, 0.775, 0.4, 0.65, 1.93, 0.768, 2.005, 0.773, 0.7, 2],
    // the bonnet, which is as wide as both lamps
    [2.04, 0.798, 1.955, 0.788, 0.645, 0.8, 1.9, 0.775, 0],
    [1.948, 0.822, 1.87, 0.806, 0.688, 0.82, 1.83, 0.789, 1],
    [1.748, 0.858, 1.72, 0.841, 0.707, 0.84, 1.7, 0.815, 0],
    [1.548, 0.889, 1.54, 0.864, 0.717, 0.85, 1.5, 0.842, 1],
    [1.3, 0.93, 1.29, 0.896, 0.724, 0.85, 1.26, 0.866, 0],
    [1.065, 0.965, 0.99, 0.941, 0.71, 0.85, 0.935, 0.888, 1],
    // the windscreen and its pillars
    [1.043, 0.968, 0.948, 0.96, 0.695, 0.85, 0.858, 0.93, 0.905, 0.953, 0.765, 2],
    [0.848, 1.078, 0.75, 1.079, 0.652, 0.85, 0.7, 1.04, 0, 0],
    [0.64, 1.195, 0.548, 1.199, 0.606, 0.85, 0.51, 1.16, 0, 0],
    [0.53, 1.257, 0.43, 1.263, 0.572, 0.85, 0.385, 1.232, 0, 0],
    [0.418, 1.32, 0.313, 1.32, 0.53, 0.85, 0.26, 1.294, 2],
    // the roof
    [0.148, 1.392, 0.148, 1.365, 0.512, 0.84, 0.148, 1.336, 1],
    [-0.26, 1.42, -0.26, 1.387, 0.5, 0.84, -0.258, 1.366, 1],
    [-0.55, 1.42, -0.55, 1.387, 0.495, 0.84, -0.55, 1.36, 0],
    [-0.85, 1.42, -0.85, 1.383, 0.495, 0.85, -0.845, 1.353, 2],
    [-0.99, 1.398, -0.975, 1.36, 0.498, 0.86, -0.95, 1.328, 0],
    // the rear window
    [-1.122, 1.345, -1.06, 1.332, 0.505, 0.86, -1.04, 1.275, 1],
    [-1.3, 1.26, -1.24, 1.243, 0.552, 0.86, -1.21, 1.14, -1.23, 1.205, 0.648, 0],
    [-1.49, 1.169, -1.42, 1.149, 0.6, 0.86, -1.36, 1.026, -1.4, 1.108, 0.69, 0],
    [-1.672, 1.083, -1.6, 1.058, 0.645, 0.86, -1.5, 0.973, -1.565, 1.03, 0.714, 2],
    // the boot
    [-1.7, 1.078, -1.64, 1.053, 0.645, 0.84, -1.57, 0.969, -1.63, 1.027, 0.716, 0],
    [-1.9, 1.07, -1.87, 1.037, 0.643, 0.84, -1.75, 0.965, -1.82, 1.013, 0.72, 1],
    [-2.08, 1.058, -2.05, 1.028, 0.638, 0.84, -1.95, 0.95, -2.01, 1.003, 0.71, 0],
    [-2.165, 1.045, -2.11, 1.02, 0.632, 0.84, -2.035, 0.937, -2.075, 0.99, 0.7, 2],
    // the lamps, whose inner edge is an arc
    [-2.17, 0.985, -2.115, 0.968, 0.615, 0.84, -2.045, 0.93, -2.085, 0.95, 0.705, 0],
    [-2.172, 0.93, -2.118, 0.925, 0.59, 0.84, -2.05, 0.9235, -2.09, 0.925, 0.705, 1],
    [-2.174, 0.84, -2.142, 0.84, 0.478, 0.84, -2.038, 0.8474, -2.1, 0.843, 0.715, 0],
    [-2.176, 0.7, -2.153, 0.7, 0.408, 0.84, -2.02, 0.71, -2.11, 0.702, 0.71, 2],
  ],
  rows: { begin: 1.043, foot: 1.043, top: 0.418, head: -0.26, rear: -0.85, high: -1.122, low: -1.672 }, whole: true, calm: true,
  bends: [0.5, 0.8066, 0.886, 0.9631], wing: [0.8066, 0.886], pillar: [1.06, 1.2], waist: [[0.8066, 1.2, 0.5, -0.3, -1.2]], splits: [[1.378], [-1.25, -1.6, -1.85]],
  round: [[0.8066, -1.25, -1.6, -1.85], [0.886, -1.25, -1.6, -1.85], [0.9631, -1.25]],
  tip: 1,
  doors: [
    [[0.858, 0.93], [0.868, 0.918], [0.898, 0.887], [0.913, 0.85], [0.928, 0.8], [0.932, 0.65], [0.926, 0.5], [0.918, 0.4], [0.9, 0.365]],
    [[-0.195, 0.988], [-0.177, 0.87], [-0.173, 0.7], [-0.172, 0.5], [-0.172, 0.36]],
    [[-1.097, 0.985], [-1.122, 0.945], [-1.142, 0.9], [-1.15, 0.85], [-1.157, 0.78], [-1.147, 0.745], [-1.122, 0.72], [-1.052, 0.695], [-0.982, 0.655], [-0.922, 0.61], [-0.852, 0.53], [-0.817, 0.45], [-0.797, 0.385], [-0.777, 0.362]],
  ],
  behind: [[-1.097, 0.985], [-1.082, 1.03], [-1.052, 1.08], [-1.002, 1.15], [-0.952, 1.222], [-0.905, 1.29], [-0.875, 1.325]], sill: [[-0.172, 0.25]],
  arches: [
    [[1.003, 0.25, 1], [1.01, 0.35, 0], [1.028, 0.45, 1], [1.068, 0.54, 0], [1.128, 0.615, 1], [1.198, 0.66, 0], [1.298, 0.692, 1], [1.378, 0.702, 0], [1.468, 0.695, 1], [1.548, 0.67, 0], [1.6, 0.638, 0], [1.645, 0.603, 1]],
    [[-0.84, 0.25, 1], [-0.842, 0.35, 0], [-0.852, 0.42, 1], [-0.882, 0.51, 0], [-0.932, 0.58, 1], [-1.002, 0.637, 0], [-1.082, 0.67, 1], [-1.172, 0.687, 0], [-1.222, 0.69, 1], [-1.302, 0.682, 0], [-1.352, 0.665, 1]],
  ],
  joints: [[[1.83, 0.615, 0]], [[-1.95, 0.69, 1], [-1.8, 0.684, 0], [-1.58, 0.677, 0]]],
  opens: { bonnet: [[1.065, 3], [2.04, 4, true], [2.088]], lid: [[-1.7, 3], [-2.176]] },
  windows: [
    [[0.6, 0.978, 2], [0.598, 1.083, 1], [0.498, 1.145, 0], [0.398, 1.2, 0], [0.298, 1.253, 1], [0.198, 1.295, 0], [0.098, 1.321, 1], [-0.02, 1.34, 0], [-0.212, 1.346, 2], [-0.13, 0.988, 2]],
    [[-0.225, 0.99, 2], [-0.282, 1.343, 2], [-0.55, 1.341, 0], [-0.775, 1.335, 1], [-0.825, 1.318, 0], [-0.865, 1.287, 2], [-0.935, 1.19, 0], [-1.0, 1.1, 1], [-1.05, 1.03, 0], [-1.06, 1.0, 2]],
  ],
  corner: [[0.858, 0.93], [0.74, 1.0, 0], [0.598, 1.083], [0.6, 0.978], [0.868, 0.918, 0]], panes: [0.02, 0.012], shoulder: [[-0.5, 0.985]], rubber: [0.016, 0.014],
  bar: [[-0.954, 0.996, 0.004], [-0.934, 0.995, 0.004], [-0.934, 1.19, 0.004], [-0.954, 1.163, 0.004]],
  lined: ([x, y]) => x < 0.95 && x > -1.6 && y + x * 0.02 > 0.94,
  bumpers: [
    {
      end: 1, joined: true, zip: true, wheel: (y) => at([[0.25, 1.755], [0.35, 1.753], [0.45, 1.738], [0.55, 1.69], [0.603, 1.65]], y), hole: { z: 0.5, low: 0.32, high: 0.48, narrow: 0.17, own: true, mat: TRIM },
      bend: [[2.2325, 0, 1, 0, 0, 0, 2], [2.225, 0.24, 1, 0, 0, 0, 0], [2.187, 0.5, 0.94, 0, 0, 0.4, 2], [2.14, 0.61, 0.85, 0, 0, 0.8, 1], [2.09, 0.685, 0.65, 0, 0, 1, 0], [2.03, 0.74, 0.45, 0, 0, 1, 0], [1.94, 0.79, 0.25, 0, 0, 1, 1], [1.82, 0.83, 0.05, 0, 0, 1, 0], [1.645, 0.85, 0, 0, 0, 1, 2]],
      levels: [[[0.287, 0.25], 0.1, [0.05, 0.03], 2], [0.32, 0.07, [0.03, 0.02], 1], [0.48, 0.012, 0.004, 1], [[0.575, 0.565], 0, 0, 2], [0.65, 0, 0, 2]],
    },
    {
      end: -1, joined: true, zip: true, ledge: 0.4, wheel: (y) => at([[0.35, -1.602], [0.42, -1.582], [0.5, -1.552], [0.55, -1.522], [0.62, -1.452], [0.655, -1.38]], y),
      bend: [[-2.2325, 0, 1, 0, 0, 0, 2], [-2.227, 0.22, 1, 0, 0, 0, 0], [-2.21, 0.4, 0.97, 0, 0, 0.1, 1], [-2.18, 0.55, 0.92, 0, 0, 0.2, 2], [-2.13, 0.67, 0.75, 0, 0, 0.6, 0], [-2.07, 0.745, 0.55, 0, 0, 0.9, 0], [-2, 0.79, 0.35, 0, 0, 1, 1], [-1.9, 0.825, 0.2, 0, 0, 1, 1], [-1.78, 0.847, 0.1, 0, 0, 1, 0], [-1.58, 0.856, 0, 0, 0, 1, 0], [-1.352, 0.862, 0, 0, 0, 1, 2]],
      levels: [[[0.378, 0.348], 0.1, [0.04, 0.025], 2], [[0.45, 0.42], 0.06, [0.02, 0.015], 1], [[0.65, 0.63], 0, 0, 1], [[0.672, 0.648], 0.004, 0.002, 2], [0.71, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(WAJA.belt, x) + 0.012, floor: [[-1.45, 0.72], [-0.83, 0.31], [0.2, 0.31], [0.84, 0.31]], shelf: [-1.25, 0.96], bench: [-0.82, 0.93], dash: [0.6, 0.915], wheel: 0.9, hips: 0.55, head: 1.16, mirror: [0.38, 1.25] },
  skin: ({ row, flat, foot, near }, r, c) => {
    const lamp = row(2.088);
    if (c <= flat) return r === foot || (r <= lamp && !near) ? TRIM : PAINT; // the grille, which is an opening near by, and below the windscreen
    return r <= lamp ? HEAD : r > row(-2.172) ? TAIL : PAINT;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lamp = row(2.088), lid = row(1.065), boot = row(-1.7), high = row(-2.172), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], rows[lamp], [rows[lamp][4], ...k(lamp + 1, lid)], rows[lid].slice(0, 4), rim.slice(0, lamp + 1), [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      rows[boot].slice(0, 4), k(boot, end), rows[end], rim.slice(high), rows[high].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // boot lid, tail lamps, and the rear bumper
    ];
  },
  cap: spokes({ r: 0.298, count: 6, hub: 0.07, rim: 0.188, inner: [12, 48], outer: [8, 52], bolts: 0.044 }),
  outside: wajaOutside,
  small: wajaSmall,
};

function wajaOutside(pen, parts, { lay, plate, lump, mirrors }) {
  const { lod, near, on, rows, body, black } = parts;
  if (lod === 2) {
    lay(1, HEAD, [[0.4, 0.65], [0.68, 0.65], [0.68, 0.755], [0.42, 0.755]], 0.012, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [[0, 0.64], [0.35, 0.64], [0.36, 0.77]], 0.012);
    lay(-1, TAIL, [[0.44, 0.73], [0.7, 0.73], [0.69, 0.91], [0.58, 0.91]], 0.012);
    return;
  }
  const out = near ? 0.004 : 0.01, { bent } = drawing(lay, out);
  if (near) wajaFront(pen, body, rows);
  else {
    bent(1, PAINT, [[0, 0.655], [0.05, 0.672], [0.092, 0.735], [0.135, 0.774], [0, 0.774]], [], [], 0.014); // the V in the grille
    bent(1, BLINK, [[0.53, 0.443], [0.69, 0.443], [0.712, 0.503], [0.56, 0.503]], [0.61], [], 0.024);
  }
  plate(1, near ? 2.2425 : 2.244, 0.522, 0.055);
  // At the back: a clear lamp inside and the indicator outside, the plate in its hollow with a bright strip above it, and a third brake lamp at the edge of the lid
  bent(-1, BLINK, [[0.655, 0.752], [0.735, 0.752], [0.735, 0.84], [0.655, 0.84]], near ? [0.7] : [], [], near ? 0.007 : 0.012);
  if (near) {
    bent(-1, CLEAR, [[0.555, 0.752], [0.648, 0.752], [0.648, 0.84], [0.585, 0.818]], [0.6], [], 0.007);
    for (const [mat, wide, y, half, far] of [[TRIM, 0.31, 0.945, 0.003, 0.004], [TRIM, 0.25, 0.732, 0.003, 0.004], [CHROME, 0.29, 0.915, 0.007, 0.006]]) bent(-1, mat, [[0, y - half], [wide, y - half], [wide, y + half], [0, y + half]], [0.15], [0.93], far);
    bent(-1, STOP, [[0, 0.998], [0.074, 0.998], [0.074, 1.022], [0, 1.022]], [], [], 0.006);
  }
  plate(-1, near ? 2.185 : 2.188, 0.825, 0.055);
  // The fixed pane behind the rear door
  const pane = [[-1.09, 1.0], [-1.268, 1.0], [-1.283, 1.018], [-1.272, 1.04], [-1.205, 1.097], [-1.1, 1.18], [-1.0, 1.257], [-0.93, 1.3], [-0.915, 1.29], [-0.96, 1.222], [-1.01, 1.15], [-1.06, 1.08], [-1.088, 1.03]];
  if (near) {
    const mid = pane.reduce((sum, p) => [sum[0] + p[0] / pane.length, sum[1] + p[1] / pane.length], [0, 0]);
    const edge = aside(pane.map(on), 0.004), glass = aside(pane.map(([x, y]) => on([mix(x, mid[0], 0.1), mix(y, mid[1], 0.1)])), 0.004);
    edge.forEach((p, i) => { const j = (i + 1) % edge.length; black.add(TRIM, turnOver([p, edge[j], glass[j], glass[i]])); });
    black.side(BLIND, glass);
  } else black.side(BLIND, aside([pane[0], pane[2], pane[5], pane[7], pane[10]].map(on), 0.014));
  // The mouldings on the doors, and the indicator on the front wing
  if (near) {
    lump(PAINT, [[0.888, 0.598], [0.888, 0.622], [-0.158, 0.642], [-0.158, 0.602]], 0.008, true);
    lump(PAINT, [[-0.188, 0.603], [-0.188, 0.643], [-0.862, 0.66], [-0.876, 0.638], [-0.866, 0.616]], 0.008, true);
    lump(BLINK, Array.from({ length: 8 }, (_, i) => [1.013 + Math.cos((i / 4) * Math.PI) * 0.034, 0.611 + Math.sin((i / 4) * Math.PI) * 0.014]), 0.008);
    flaps(pen, { on, body, black }, lump, [[-0.018, 0.868], [-0.96, 0.895]], 0.09);
  }
  mirrors(0.845, [[0.49, 1.035, 0.05, 0.085], [0.52, 1.035, 0.055, 0.1], [0.59, 1.03, 0.048, 0.09], [0.635, 1.02, 0.026, 0.055]], [[0.61, 0.975, 0.79], [0.57, 0.998, 0.825]], PAINT, 0.04, 0.2, TRIM);
}

// Near by: the grille with five bars, below them a bright one. The bonnet goes on in it like a V with a bright edge, and the badge sits in its tip. In the bumper two bars with the radiator behind them, and at
// each side a hollow with the indicator and a small fog lamp.
function wajaFront(pen, body, rows) {
  const skin = (z, y) => skinX(pen, WAJA, 1, z, y), on = ([z, y, out]) => [skin(z, y) + out, y, z], tip = [[0, 0.655], [0.05, 0.672], [0.092, 0.735], [0.135, 0.775]];
  mouth(pen, body, skin, [[-0.1, 0.62], [0, 0.62], ...rows.slice(0, 3).map((row) => [row[3][2], row[3][1]]), ...backwards(tip), [-0.1, 0.655]], {
    parts: [[0, 1, 8, 9], [1, 2, 7, 8], [2, 3, 5, 6, 7], [3, 4, 5]], dark: true, back: along([[0, 2.067], [0.123, 2.0655], [0.246, 2.06], [0.4, 2.042]]), folds: [0.123, 0.246], high: under(skin, () => 0.775, 1.7),
    bars: [[0.636, CLOSED, CHROME], ...[0.66, 0.684, 0.708, 0.732, 0.755].map((y) => [y, CLOSED, DULL, 0.006])],
    made: () => { strip(pen, CHROME, on, tip, [[0, 0.669], [0.041, 0.6838], [0.0813, 0.7446], [0.1144, 0.775]]); emblem(pen, on, 0.727, 0.054, 0.04); },
  });
  mouth(pen, body, skin, [[-0.1, 0.32], [0.33, 0.32], [0.5, 0.48], [-0.1, 0.48]], { dark: [2], back: (z) => skin(z, 0.4) - 0.075, folds: [0.24], bars: [[0.373, THICK], [0.426, THICK]] });
  nook(pen, body, skin, [[0.5, 0.378], [0.64, 0.378], [0.688, 0.44], [0.712, 0.503], [0.56, 0.503], [0.527, 0.44]], {
    folds: [0.61, 0.685], made: (at0) => {
      pane(pen, BLINK, [[0.538, 0.451], [0.6865, 0.451], [0.7045, 0.497], [0.5625, 0.497]], [0.61, 0.685], ([z, y]) => at0([z, y, 0.01]), () => [0.5, 0.5]);
      fogLamp(pen, at0, 0.588, 0.411, 0.022, 10);
    },
  });
}

// What one only sees near by: wipers, the flap for the petrol and the exhaust.
function wajaSmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04], [0.04, 0.76], 0.65);
  petrol(pen, parts, rounded(-1.512, -1.342, 0.757, 0.912, 0.04), [-1.427, 0.835], 0.078, -1, 0.03);
  pen.tube(CHROME, [-1.95, 0.355, -0.49], [-2.16, 0.355, -0.49], 0.028, 0.028, 8);
}

// ---------- Proton Inspira ----------

// The saloon of 2010 to 2015. Length, width, height and wheelbase are those of the data sheets, all other places were measured on a picture of three sides, see
// Near by: the grille in a frame of chrome, with a bright bar and the badge on it. In the bumper two bars with the radiator behind them, and at each side a hollow with two bars and a round fog lamp.
function inspiraFront(pen, body, sill) {
  const skin = (z, y) => skinX(pen, INSPIRA, 1, z, y), on = ([z, y, out]) => [skin(z, y) + out, y, z];
  // The frame hides the edge of the opening, so that needs only a few corners
  const frame = [[[0, 0.554], [0.148, 0.556], [0.297, 0.562], [0.333, 0.594], [0.362, 0.67], [0.3, 0.681], [0.148, 0.691], [0, 0.694]], [[0, 0.565], [0.148, 0.567], [0.29, 0.573], [0.323, 0.602], [0.347, 0.664], [0.297, 0.67], [0.148, 0.68], [0, 0.683]]];
  mouth(pen, body, skin, [[-0.1, sill[0][1]], ...sill, [0.328, 0.598], [0.3545, 0.667], [0, 0.69], [-0.1, 0.69]], {
    dark: true, back: along([[0, 2.223], [0.148, 2.216], [0.297, 2.211], [0.3545, 2.199]]), folds: [0.148, 0.297], high: under(skin, along([[0, 0.7], [0.1523, 0.6988], [0.3045, 0.6943], [0.435, 0.687]]), 1.1),
    bars: [[along([[0, 0.621], [0.148, 0.624], [0.33, 0.634]]), HALF, DULL, 0.002]],
    made: () => { strip(pen, CHROME, on, ...frame); emblem(pen, on, 0.625, 0.062, 0.047); },
  });
  mouth(pen, body, skin, [[-0.1, 0.265], [0.255, 0.265], [0.285, 0.39], [-0.1, 0.39]], { dark: [2], back: (z) => skin(z, 0.33) - 0.055, bars: [[0.307, THICK], [0.348, THICK]] });
  nook(pen, body, skin, [[0.42, 0.265], [0.7, 0.265], [0.7, 0.3], [0.66, 0.39], [0.425, 0.39]], {
    folds: [0.46, 0.61], made: (at0) => {
      fogLamp(pen, at0, 0.585, 0.338, 0.04);
      for (const y of [0.307, 0.35]) slat(pen, BAR, [[0.427, y, 0.012], [0.46, y, 0.012], [0.546, y, 0.012]].map(at0), HALF);
    },
  });
}

// docs/handover/inspira.md.
const INSPIRA = {
  bowls: [[2.0, 0.681, 0.655, 0.066, 0.05, 0.5], [2.08, 0.66, 0.55, 0.034, 0.032, 0.5], [2.13, 0.345, 0.585, 0.044, 0.044, 1.2, true]],
  len: 4.57, wide: 1.76, r: 0.326, tyre: 0.205, axles: [1.3175, -1.3175], track: [0.762, 0.762],
  seat: -0.1, seatZ: 0.37, belt: [[-1.24, 1.085], [-0.345, 1.04], [-0.235, 1.035], [0.54, 1.0], [0.84, 0.94]],
  width: [[-2.05, 0.68], [-1.97, 0.735], [-1.87, 0.782], [-1.75, 0.82], [-1.6, 0.851], [-1.45, 0.87], [-1.3175, 0.876], [-1, 0.87], [1, 0.87], [1.3175, 0.876], [1.45, 0.87], [1.6, 0.85], [1.765, 0.812], [1.87, 0.775], [2.0, 0.7]],
  lean: [[0.23, 0.945], [0.3, 0.965], [0.45, 0.988], [0.6, 1], [0.78, 1], [0.859, 0.99], [0.92, 0.972], [0.97, 0.95], [1.03, 0.92], [1.1, 0.872], [1.2, 0.8], [1.3, 0.728], [1.38, 0.668], [1.43, 0.636]],
  tilt: 0.045, bow: 2.3, vault: true, pinch: () => 0,
  ribbon: [
    // the nose with the grille, and beside it the head lamps, which reach far back
    [2.275, 0.55, 2.2, 0.592, 0.42, 0.7, 1.87, 0.655, 2.03, 0.627, 0.745, 2],
    [2.268, 0.625, 2.19, 0.64, 0.427, 0.7, 1.815, 0.715, 1.985, 0.685, 0.75, 0],
    [2.25, 0.7, 2.165, 0.687, 0.435, 0.7, 1.765, 0.7796, 1.92, 0.757, 0.725, 2],
    // the bonnet, which goes over the lamps
    [2.17, 0.757, 1.9, 0.774, 0.685, 0.92, 1.72, 0.796, 0],
    [2.03, 0.832, 1.76, 0.812, 0.708, 0.88, 1.64, 0.812, 1],
    [1.82, 0.885, 1.62, 0.85, 0.718, 0.84, 1.51, 0.835, 0],
    [1.6, 0.931, 1.45, 0.88, 0.725, 0.85, 1.35, 0.862, 1],
    [1.385, 0.96, 1.25, 0.91, 0.728, 0.85, 1.18, 0.89, 0],
    [1.17, 0.988, 1.03, 0.944, 0.722, 0.85, 0.99, 0.92, 1],
    // the windscreen and its pillars
    [1.09, 0.998, 0.945, 0.985, 0.71, 0.85, 0.84, 0.965, 0.89, 0.978, 0.765, 2],
    [0.87, 1.12, 0.76, 1.112, 0.682, 0.85, 0.69, 1.09, 0, 0],
    [0.66, 1.234, 0.55, 1.223, 0.64, 0.85, 0.5, 1.215, 0, 0],
    [0.45, 1.325, 0.34, 1.313, 0.6, 0.85, 0.29, 1.318, 0, 0],
    [0.24, 1.4, 0.13, 1.382, 0.56, 0.85, 0.09, 1.386, 2],
    // the roof
    [0, 1.452, 0, 1.422, 0.545, 0.84, 0, 1.408, 1],
    [-0.28, 1.485, -0.28, 1.456, 0.54, 0.84, -0.28, 1.437, 1],
    [-0.6, 1.49, -0.6, 1.458, 0.535, 0.84, -0.6, 1.441, 0],
    [-0.9, 1.466, -0.9, 1.43, 0.53, 0.85, -0.89, 1.418, 2],
    [-1.04, 1.448, -1.02, 1.405, 0.53, 0.86, -1.0, 1.396, 0],
    // the rear window
    [-1.17, 1.407, -1.12, 1.385, 0.533, 0.86, -1.12, 1.355, 1],
    [-1.37, 1.32, -1.31, 1.295, 0.575, 0.86, -1.3, 1.235, -1.31, 1.276, 0.65, 0],
    [-1.56, 1.225, -1.49, 1.197, 0.605, 0.86, -1.45, 1.115, -1.475, 1.166, 0.695, 0],
    [-1.73, 1.135, -1.67, 1.11, 0.63, 0.86, -1.6, 1.04, -1.64, 1.085, 0.72, 2],
    // the boot, with a lip at its end
    [-1.77, 1.122, -1.71, 1.1, 0.632, 0.84, -1.66, 1.03, -1.69, 1.075, 0.722, 0],
    [-1.95, 1.108, -1.9, 1.083, 0.625, 0.84, -1.79, 1.01, -1.85, 1.056, 0.72, 0],
    [-2.1, 1.103, -2.03, 1.078, 0.615, 0.84, -1.87, 0.992, -1.95, 1.042, 0.712, 0],
    [-2.165, 1.11, -2.1, 1.082, 0.605, 0.84, -1.895, 0.982, -2.0, 1.03, 0.706, 2],
    // the lamps
    [-2.168, 1.055, -2.09, 1.02, 0.597, 0.84, -1.885, 0.962, -2.0, 1.008, 0.712, 1],
    [-2.172, 0.95, -2.1, 0.94, 0.58, 0.84, -1.875, 0.93, -2.0, 0.945, 0.728, 0],
    [-2.178, 0.86, -2.105, 0.86, 0.567, 0.84, -1.87, 0.90515, -2.0, 0.885, 0.735, 1],
    [-2.19, 0.6, -2.16, 0.605, 0.51, 0.84, -1.875, 0.87, -2.05, 0.73, 0.73, 2],
  ],
  rows: { begin: 1.09, foot: 1.09, top: 0.24, head: -0.28, rear: -0.9, high: -1.17, low: -1.73 }, whole: true, calm: true,
  bends: [0.45, 0.821, 0.859, 0.95], wing: [0.859, 0.95], pillar: [1.09, 1.2], waist: [[0.821, 1.2, 0.5, -0.3, -1.2]], splits: [[1.3175], [-1.45, -1.65]],
  round: [[0.821, -1.35, -1.45, -1.6, -1.75], [0.859, -1.35, -1.45, -1.6, -1.75], [0.95, -1.35, -1.45, -1.6]],
  tip: 1,
  doors: [
    [[0.84, 0.965], [0.832, 0.94], [0.812, 0.87], [0.812, 0.8], [0.82, 0.7], [0.82, 0.55], [0.815, 0.4], [0.8, 0.28]],
    [[-0.292, 1.037], [-0.28, 0.87], [-0.277, 0.7], [-0.277, 0.5], [-0.277, 0.28]],
    [[-1.285, 1.045], [-1.25, 0.96], [-1.21, 0.88], [-1.16, 0.81], [-1.1, 0.735], [-1.03, 0.65], [-0.965, 0.55], [-0.915, 0.45], [-0.84, 0.365], [-0.77, 0.31], [-0.7, 0.285]],
  ],
  behind: [[-1.285, 1.045], [-1.308, 1.115], [-1.292, 1.17], [-1.225, 1.245], [-1.11, 1.325], [-0.985, 1.38], [-0.92, 1.402]], sill: [[-0.277, 0.185]],
  arches: [
    [[0.945, 0.185, 1], [0.948, 0.3, 0], [0.962, 0.4, 1], [0.99, 0.5, 0], [1.04, 0.595, 1], [1.105, 0.67, 0], [1.2, 0.718, 1], [1.3175, 0.735, 0], [1.41, 0.724, 1], [1.49, 0.695, 0], [1.56, 0.65, 1]],
    [[-0.955, 0.185, 1], [-0.957, 0.33, 0], [-0.972, 0.43, 1], [-1.0, 0.52, 0], [-1.05, 0.6, 1], [-1.12, 0.66, 0], [-1.21, 0.702, 1], [-1.3175, 0.715, 0], [-1.41, 0.702, 1], [-1.5, 0.66, 0], [-1.57, 0.6, 1], [-1.625, 0.535, 1]],
  ],
  joints: [[[1.72, 0.652, 0]], [[-1.865, 0.79, 0], [-1.8, 0.68, 1], [-1.71, 0.585, 0]]],
  opens: { bonnet: [[1.17, 3], [2.17, 4, true], [2.25]], lid: [[-1.77, 3], [-2.19]] },
  windows: [
    [[0.54, 1.0, 2], [0.55, 1.15, 1], [0.45, 1.213, 0], [0.35, 1.262, 0], [0.25, 1.302, 1], [0.15, 1.335, 0], [0.05, 1.36, 1], [-0.05, 1.38, 0], [-0.15, 1.393, 0], [-0.265, 1.402, 2], [-0.235, 1.035, 2]],
    [[-0.345, 1.04, 2], [-0.365, 1.405, 2], [-0.55, 1.405, 0], [-0.7, 1.395, 1], [-0.85, 1.372, 0], [-0.98, 1.33, 1], [-1.09, 1.273, 0], [-1.185, 1.208, 2], [-1.235, 1.16, 0], [-1.25, 1.12, 1], [-1.24, 1.085, 2]],
  ],
  corner: [[0.84, 0.965], [0.71, 1.055, 0], [0.55, 1.15], [0.54, 1.0], [0.832, 0.94, 0]], panes: [0.02, 0.012], shoulder: [[-0.5, 1.045]], rubber: [0.02, 0.016],
  bar: [[-0.995, 1.075, 0.004], [-0.97, 1.074, 0.004], [-0.97, 1.333, 0.004], [-0.995, 1.322, 0.004]],
  lined: ([x, y]) => x < 0.96 && x > -1.7 && y + x * 0.045 > 0.975,
  bumpers: [
    {
      end: 1, joined: true, wheel: (y) => at([[0.185, 1.702], [0.35, 1.692], [0.45, 1.675], [0.53, 1.645], [0.6, 1.605], [0.65, 1.56]], y), hole: { z: 0.285, low: 0.265, high: 0.39, narrow: 0.03, own: true, mat: TRIM },
      bend: [[2.285, 0, 1, 0, 0, 0, 2], [2.268, 0.285, 1, 0, 0, 0, 0], [2.215, 0.46, 0.92, 0, 0, 0.2, 1], [2.13, 0.61, 0.75, 0, 0, 0.5, 2], [2.04, 0.705, 0.5, 0, 0, 0.8, 0], [1.95, 0.765, 0.3, 0, 0, 1, 0], [1.86, 0.803, 0.12, 0, 0, 1, 1], [1.73, 0.838, 0, 0, 0, 1, 0], [1.56, 0.862, 0, 0, 0, 1, 2]],
      levels: [[[0.195, 0.185], 0.05, [0.03, 0.02], 2], [0.215, 0.01, [0.008, 0.004], 0], [0.265, 0.02, [0.012, 0.006], 1], [0.39, 0.012, 0.004, 1], [[0.52, 0.51], 0, 0, 2], [0.7, 0, 0, 2]],
    },
    {
      end: -1, joined: true, zip: true, ledge: 0.51, fade: true, wheel: (y) => at([[0.205, -1.695], [0.35, -1.688], [0.43, -1.67], [0.49, -1.65], [0.535, -1.625]], y), hole: { z: 0.75, low: 0.25, high: 0.345, narrow: 0, mat: TRIM },
      bend: [[-2.285, 0, 1, 0, 0, 0, 2], [-2.278, 0.25, 1, 0, 0, 0, 0], [-2.245, 0.51, 0.93, 0, 0, 0.15, 1], [-2.2, 0.6, 0.85, 0, 0, 0.3, 2], [-2.13, 0.69, 0.65, 0, 0, 0.6, 0], [-2.05, 0.75, 0.4, 0, 0, 0.8, 1], [-1.96, 0.79, 0.25, 0, 0, 0.9, 0], [-1.88, 0.815, 0.12, 0, 0, 1, 0], [-1.8, 0.832, 0.05, 0, 0, 1, 1], [-1.72, 0.846, 0, 0, 0, 1, 0], [-1.625, 0.858, 0, 0, 0, 1, 2]],
      levels: [[[0.25, 0.205], 0.06, [0.04, 0.025], 2], [[0.345, 0.34], 0.015, [0.01, 0.006], 1], [[0.55, 0.47], 0, 0, 2], [0.9, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(INSPIRA.belt, x) + 0.012, floor: [[-1.5, 0.77], [-0.94, 0.3], [0.2, 0.3], [0.8, 0.3]], shelf: [-1.35, 1.03], bench: [-0.93, 0.98], dash: [0.58, 0.95], wheel: 0.94, hips: 0.58, head: 1.2, mirror: [0.33, 1.315] },
  skin: ({ row, flat, foot }, r, c) => {
    if (c <= flat) return r === foot ? TRIM : PAINT; // below the windscreen
    return r <= row(2.25) ? HEAD : r > row(-2.168) && r <= row(-2.178) ? TAIL : PAINT;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lamp = row(2.25), lid = row(1.17), boot = row(-1.77), high = row(-2.168), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], k(0, lamp), rows[lamp], [rows[lamp][4], ...k(lamp + 1, lid)], rows[lid].slice(0, 4), rim.slice(0, lamp + 1), [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      rows[boot].slice(0, 4), k(boot, end), rows[end], rim.slice(high), rows[high].slice(3), rows[row(-2.178)].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // boot lid, tail lamps, and the rear bumper
    ];
  },
  cap: spokes({ r: 0.326, count: 14, hub: 0.075, rim: 0.197, inner: [3, 22.7], outer: [7, 18.7], bolts: 0.05 }),
  outside: inspiraOutside,
  small: inspiraSmall,
};
function inspiraOutside(pen, parts, { lay, plate, lump, mirrors }) {
  const { lod, near, on, body, black } = parts;
  const grille = [[0, 0.565], [0.29, 0.573], [0.325, 0.6], [0.347, 0.668], [0, 0.688]];
  if (lod === 2) {
    lay(1, HEAD, [[0.46, 0.61], [0.72, 0.615], [0.72, 0.75], [0.45, 0.685]], 0.012, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [[0, 0.565], [0.31, 0.575], [0.34, 0.675], [0, 0.688]], 0.014);
    lay(-1, TAIL, [[0.57, 0.86], [0.765, 0.9], [0.6, 1.02]], 0.012);
    return;
  }
  const out = near ? 0.004 : 0.01, { round, bent, badge } = drawing(lay, out);
  if (near) inspiraFront(pen, body, edgesOf(parts.rows, 3)[0]);
  else {
    for (const [ring, fold] of [[grille, 0.3], [[[0.42, 0.268], [0.7, 0.268], [0.7, 0.3], [0.67, 0.385], [0.645, 0.4], [0.425, 0.4]], 0.61]]) bent(1, TRIM, ring, [fold], [], 0.014); // the grille, and the dark hollows beside the intake with the round fog lamps
    bent(1, HEAD, round(0.585, 0.338, 0.044, 0.044, 4), [0.61], [], 0.02, ([z, y]) => [0.34 + (z - 0.585) * 5, 0.5 + (y - 0.338) * 10]);
  }
  // In each head lamp a big and a small reflector, and the indicator at its inner end
  bent(1, BLINK, [[0.436, 0.67], [0.452, 0.622], [0.505, 0.614], [0.505, 0.692]], [], near ? [0.64] : [], near ? 0.006 : 0.014);
  if (near) for (const [z, y, w, h, n, folds] of [[0.655, 0.681, 0.066, 0.05, 12, [0.608, [[0.611, 0.668], [0.733, 0.693]]]], [0.55, 0.66, 0.034, 0.032, 8, [[[0.427, 0.64], [0.611, 0.668]]]]]) {
    bent(1, DULL, round(z, y, w + 0.006, h + 0.006, n), folds, [], 0.008);
    bent(1, HEAD, round(z, y, w, h, n), folds, [], 0.013, ([a, b]) => [0.34 + (a - z) * 5, 0.5 + (b - y) * 10]);
  }
  plate(1, near ? 2.295 : 2.29, 0.443, 0.055); // over the edge of the opening, as on the Axia
  if (!near) bent(1, TRIM, [[0, 0.265], [0.25, 0.265], [0.285, 0.39], [0, 0.39]], [], [], 0.014);
  // At the back: the lamps go on over the lid, each half with a round red one, inside a clear one and outside the indicator. Below them a bright strip.
  bent(-1, TAIL, [[0.355, 0.94], [0.375, 0.9], [0.42, 0.86], [0.564, 0.86], [0.591, 1.014], [0.49, 0.985], [0.37, 0.957]], near ? [0.49] : [], near ? [0.95] : [], near ? 0.006 : 0.009);
  bent(-1, BLINK, [[0.715, 0.9], [0.742, 0.9], [0.722, 0.985], [0.7, 0.985]], [], [], near ? 0.006 : 0.012);
  if (near) {
    bent(-1, TAIL, round(0.655, 0.945, 0.038, 0.043, 8), [], [0.95], 0.009);
    bent(-1, DULL, round(0.535, 0.932, 0.046, 0.05, 8), [], [0.95], 0.01);
    bent(-1, TAIL, round(0.535, 0.932, 0.04, 0.044, 10), [], [0.95], 0.013);
    // on the lid: a bright round piece instead of a reflector under glass, which could not move with it
    bent(-1, CHROME, round(0.442, 0.918, 0.04, 0.042, 8), [], [0.95], 0.011);
    bent(-1, CHROME, [[0, 0.632], [0.5, 0.632], [0.505, 0.65], [0, 0.65]], [0.21, 0.43], [], 0.007);
    bent(-1, STOP, [[0, 1.032], [0.14, 1.032], [0.14, 1.05], [0, 1.05]], [], [], 0.006);
    badge(-1, 0.915, 0.009);
    bent(-1, TRIM, [[0, 0.33], [0.29, 0.33], [0.385, 0.485], [0, 0.485]], [0.25], [0.345], 0.005);
    bent(-1, TAIL, [[0.52, 0.305], [0.67, 0.305], [0.67, 0.332], [0.52, 0.332]], [0.6], [], 0.006);
  }
  plate(-1, near ? 2.295 : 2.29, 0.405, 0.055);
  // The pillar between the doors is black
  if (near) for (const ring of [[[-0.236, 1.045], [-0.266, 1.398], [-0.2775, 1.398], [-0.2775, 1.045]], [[-0.3015, 1.05], [-0.3015, 1.402], [-0.364, 1.402], [-0.344, 1.05]]]) black.side(TRIM, aside(ring.map(on), 0.003));
  if (near) lump(BLINK, [[0.873, 0.721], [0.955, 0.718], [0.958, 0.744], [0.876, 0.748]], 0.006);
  if (near) grips(pen, { on, body, black }, lump, [[-0.11, 0.885], [-1.06, 0.928]]);
  mirrors(0.885, [[0.545, 1.075, 0.06, 0.075], [0.575, 1.075, 0.068, 0.088], [0.65, 1.072, 0.062, 0.082], [0.71, 1.06, 0.035, 0.05]], [[0.68, 1.0, 0.77], [0.63, 1.025, 0.84]], PAINT, 0.05, 0.2, TRIM);
}
function inspiraSmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04], [0.04, 0.76], 0.5);
  petrol(pen, parts, rounded(-1.533, -1.387, 0.87, 1.02, 0.07), [-1.46, 0.945], 0.073, -1, 0.03);
  pen.tube(CHROME, [-1.95, 0.24, 0.545], [-2.2, 0.24, 0.545], 0.036, 0.036, 10);
}

// ---------- Perodua Kenari ----------

// The tall one with a tailgate that opens to the side. Length, width, height and wheelbase are those of the data sheets, all other places were measured on a small
// drawing of Getoutlines, see docs/handover/kenari.md.
const KENARI = {
  bowls: [[1.6, 0.717, 0.572, 0.078, 0.074, 0.8], [1.63, 0.713, 0.412, 0.06, 0.06, 0.8]],
  len: 3.46, wide: 1.475, r: 0.2686, tyre: 0.165, axles: [1.133, -1.227], track: [0.65, 0.65],
  seat: -0.06, seatZ: 0.33, belt: [[-1.0, 1.045], [-0.285, 1.022], [-0.19, 1.018], [0.69, 0.985], [0.805, 0.95]],
  width: [[-1.66, 0.668], [-1.6, 0.685], [-1.5, 0.707], [-1.4, 0.72], [-1.227, 0.729], [-1, 0.7315], [1, 0.7315], [1.133, 0.729], [1.3, 0.717], [1.42, 0.7], [1.5, 0.683], [1.6, 0.645]],
  lean: [[0.262, 0.955], [0.32, 0.975], [0.45, 0.995], [0.55, 1], [0.8, 1], [0.8975, 0.985], [1, 0.962], [1.1, 0.935], [1.2, 0.905], [1.3, 0.873], [1.4, 0.838], [1.5, 0.798], [1.57, 0.752], [1.61, 0.715]],
  tilt: 0.035, bow: 2.3, vault: true, pinch: () => 0,
  ribbon: [
    // the grille, and beside it the head lamps
    [1.66, 0.625, 1.645, 0.625, 0.34, 0.7, 1.5, 0.62, 1.61, 0.623, 0.655, 2],
    [1.645, 0.8, 1.62, 0.802, 0.36, 0.7, 1.5, 0.845, 1.58, 0.825, 0.65, 2],
    // the bonnet
    [1.605, 0.847, 1.555, 0.847, 0.56, 0.8, 1.46, 0.864, 1.52, 0.857, 0.645, 1],
    [1.53, 0.897, 1.47, 0.874, 0.612, 0.82, 1.4, 0.876, 0],
    [1.4, 0.945, 1.35, 0.907, 0.624, 0.84, 1.3, 0.895, 1],
    [1.25, 0.993, 1.22, 0.948, 0.632, 0.85, 1.18, 0.926, 0],
    [1.12, 1.02, 1.08, 0.987, 0.636, 0.85, 1.03, 0.962, 1],
    // the windscreen and its pillars
    [1.02, 1.027, 0.93, 1.045, 0.63, 0.85, 0.805, 1.002, 0.86, 1.03, 0.68, 2],
    [0.8, 1.2, 0.72, 1.215, 0.602, 0.85, 0.66, 1.187, 0, 0],
    [0.6, 1.378, 0.54, 1.377, 0.565, 0.85, 0.5, 1.348, 0, 0],
    [0.44, 1.52, 0.39, 1.508, 0.532, 0.85, 0.345, 1.48, 2],
    // the roof
    [0.25, 1.597, 0.22, 1.567, 0.515, 0.84, 0.2, 1.54, 1],
    [-0.23, 1.645, -0.23, 1.606, 0.5, 0.84, -0.255, 1.574, 2],
    [-0.6, 1.657, -0.6, 1.613, 0.5, 0.84, -0.6, 1.58, 0],
    [-1.0, 1.654, -1.0, 1.61, 0.5, 0.84, -1.0, 1.58, 2],
    [-1.2, 1.643, -1.2, 1.603, 0.503, 0.84, -1.2, 1.573, 0],
    [-1.34, 1.622, -1.33, 1.588, 0.5, 0.85, -1.32, 1.558, 1],
    // the tailgate with the rear window, below the spoiler
    [-1.435, 1.578, -1.405, 1.56, 0.485, 0.86, -1.4, 1.537, -1.405, 1.55, 0.53, 2],
    [-1.458, 1.55, -1.427, 1.532, 0.488, 0.86, -1.412, 1.51, -1.42, 1.523, 0.537, 1],
    // beside it the tail lamps, high and narrow
    [-1.518, 1.43, -1.482, 1.412, 0.502, 0.86, -1.448, 1.392, -1.468, 1.404, 0.558, 0],
    [-1.567, 1.31, -1.527, 1.294, 0.518, 0.86, -1.48, 1.274, -1.508, 1.286, 0.583, 0],
    [-1.606, 1.19, -1.566, 1.177, 0.532, 0.86, -1.506, 1.16, -1.543, 1.17, 0.607, 0],
    [-1.63, 1.105, -1.59, 1.095, 0.54, 0.87, -1.518, 1.084, -1.565, 1.09, 0.622, 1],
    [-1.637, 1.068, -1.597, 1.058, 0.544, 0.87, -1.523, 1.048, -1.572, 1.053, 0.628, 2],
    [-1.645, 0.95, -1.612, 0.946, 0.554, 0.87, -1.54, 0.942, -1.587, 0.944, 0.645, 0],
    [-1.6455, 0.86, -1.615, 0.861, 0.558, 0.87, -1.56, 0.862, -1.594, 0.861, 0.653, 1],
    // the wing below them
    [-1.646, 0.75, -1.614, 0.751, 0.56, 0.87, -1.556, 0.752, -1.594, 0.751, 0.66, 0],
    [-1.6465, 0.645, -1.612, 0.646, 0.558, 0.87, -1.55, 0.648, -1.588, 0.647, 0.665, 2],
  ],
  rows: { begin: 1.02, foot: 1.02, top: 0.44, head: -0.23, rear: -1.0, high: -1.435, low: -1.637 }, bordered: PAINT, whole: true, calm: true,
  bends: [0.5, 0.72, 0.8074, 0.8975], wing: [0.8074, 0.8975], pillar: [1.1, 1.22, 1.38], waist: [[0.8074, 1.133, 0.5, -0.3, -1.1]], splits: [[1.133], [-1.3]],
  round: [[0.72, -1.3, -1.45], [0.8074, -1.3, -1.42], [0.8975, -1.3, -1.42]],
  tip: 1,
  doors: [
    [[0.805, 1.002], [0.722, 0.935], [0.715, 0.8], [0.715, 0.6], [0.712, 0.45], [0.702, 0.36], [0.682, 0.32]],
    [[-0.24, 1.02], [-0.235, 0.9], [-0.232, 0.75], [-0.232, 0.6], [-0.235, 0.45], [-0.248, 0.362], [-0.255, 0.325]],
    [[-1.035, 1.04], [-1.052, 0.95], [-1.062, 0.85], [-1.06, 0.72], [-1.045, 0.66], [-0.98, 0.59], [-0.92, 0.525], [-0.875, 0.46], [-0.84, 0.38], [-0.825, 0.345], [-0.79, 0.325]],
  ],
  behind: [[-1.035, 1.04], [-1.026, 1.15], [-1.008, 1.35], [-0.99, 1.55]], sill: [[-0.255, 0.23]],
  arches: [
    [[0.8, 0.23, 1], [0.804, 0.34, 0], [0.823, 0.43, 1], [0.86, 0.51, 0], [0.92, 0.584, 1], [0.985, 0.63, 0], [1.06, 0.653, 1], [1.133, 0.662, 0], [1.22, 0.65, 1], [1.29, 0.622, 0], [1.34, 0.596, 1]],
    [[-0.905, 0.23, 1], [-0.91, 0.35, 0], [-0.932, 0.43, 1], [-0.975, 0.5, 0], [-1.035, 0.56, 1], [-1.12, 0.602, 0], [-1.227, 0.615, 1], [-1.31, 0.606, 0], [-1.365, 0.588, 1]],
  ],
  joints: [[[1.43, 0.61, 0]], [[-1.47, 0.62, 0]]],
  opens: { bonnet: [[1.12, 3], [1.605, 4, true], [1.645]], lid: [[-1.435, 3], [-1.6465]], hatch: true, side: true },
  windows: [
    [[0.69, 0.985, 2], [0.675, 1.132, 1], [0.62, 1.195, 0], [0.52, 1.293, 0], [0.42, 1.385, 1], [0.33, 1.448, 0], [0.24, 1.487, 1], [0.1, 1.51, 0], [-0.05, 1.525, 0], [-0.225, 1.535, 2], [-0.19, 1.018, 2]],
    [[-0.285, 1.022, 2], [-0.32, 1.54, 2], [-0.6, 1.545, 0], [-0.925, 1.545, 1], [-0.948, 1.52, 2], [-0.985, 1.12, 1], [-0.99, 1.045, 2]],
  ],
  corner: [[0.805, 1.002], [0.745, 1.065, 0], [0.675, 1.132], [0.69, 0.985], [0.722, 0.935]], panes: [0.02, 0.012], shoulder: [[-0.5, 0.97]], rubber: [0.022, 0.02],
  lined: ([x, y]) => x < 0.98 && x > -1.58 && y + x * 0.035 > (x < -1.1 ? 0.88 : 0.945),
  bumpers: [
    {
      end: 1, joined: true, wheel: (y) => at([[0.25, 1.44], [0.35, 1.435], [0.42, 1.422], [0.5, 1.4], [0.596, 1.34]], y), hole: { z: 0.73, low: 0.535, high: 0.608, narrow: 0, mat: TRIM },
      bend: [[1.73, 0, 1, 0, 0, 0, 2], [1.727, 0.25, 1, 0, 0, 0, 0], [1.71, 0.41, 0.97, 0, 0, 0.2, 1], [1.672, 0.54, 0.85, 0, 0, 0.5, 2], [1.63, 0.61, 0.65, 0, 0, 0.8, 0], [1.575, 0.66, 0.4, 0, 0, 1, 0], [1.51, 0.692, 0.2, 0, 0, 1, 1], [1.43, 0.71, 0.05, 0, 0, 1, 0], [1.34, 0.722, 0, 0, 0, 1, 2]],
      levels: [[0.25, 0.03, [0.03, 0.015], 2], [0.29, 0, 0, 0], [0.33, 0.012, [0.008, 0.004], 1], [0.535, 0.004, 0, 1], [[0.608, 0.59], 0.002, 0, 1], [0.66, 0, 0, 2]],
    },
    {
      end: -1, joined: true, ledge: 1, wheel: (y) => at([[0.255, -1.525], [0.35, -1.515], [0.43, -1.49], [0.5, -1.455], [0.588, -1.365]], y), hole: { z: 0.73, low: 0.565, high: 0.62, narrow: 0, mat: TRIM },
      bend: [[-1.73, 0, 1, 0, 0, 0, 2], [-1.728, 0.25, 1, 0, 0, 0, 0], [-1.715, 0.42, 0.97, 0, 0, 0.2, 1], [-1.685, 0.55, 0.85, 0, 0, 0.5, 2], [-1.65, 0.62, 0.65, 0, 0, 0.8, 0], [-1.605, 0.662, 0.4, 0, 0, 1, 0], [-1.55, 0.69, 0.2, 0, 0, 1, 1], [-1.47, 0.709, 0.05, 0, 0, 1, 0], [-1.365, 0.722, 0, 0, 0, 1, 2]],
      levels: [[0.255, 0.03, [0.03, 0.015], 2], [0.3, 0, 0, 0], [0.345, 0.012, [0.008, 0.004], 1], [[0.565, 0.53], 0.004, 0, 1], [[0.62, 0.58], 0.006, 0, 1], [0.66, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(KENARI.belt, x) + 0.012, floor: [[-1.4, 0.66], [-0.86, 0.3], [0.2, 0.3], [0.7, 0.3]], shelf: [-1.15, 0.97], bench: [-0.86, 0.98], dash: [0.5, 0.965], wheel: 0.96, hips: 0.63, head: 1.25, mirror: [0.38, 1.42] },
  skin: ({ row, flat, foot, near }, r, c) => {
    if (c <= flat) return r === foot || (r === 1 && !near) ? TRIM : PAINT; // the grille, which is an opening near by, and below the windscreen
    return r === 1 ? HEAD : r <= row(-1.458) || r > row(-1.6455) ? PAINT : TAIL;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lid = row(1.12), high = row(-1.435), lamp = row(-1.458), low = row(-1.6455), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], rows[1], [rows[1][4], ...k(2, lid)], rows[lid].slice(0, 4), rim.slice(0, 2), [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      rows[high].slice(0, 4), k(high, end), rows[end], rim.slice(lamp, low + 1), rows[lamp].slice(3), rows[low].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // the tailgate, the tail lamps, and the rear bumper
    ];
  },
  cap: spokes({ r: 0.2686, count: 6, hub: 0.066, rim: 0.166, inner: [12, 48], outer: [15, 45], bolts: 0.043 }),
  outside: kenariOutside,
  small: kenariSmall,
};

// Near by: the grille with two bars and the badge on them. The black band along the bumper stands out. Below it are an opening with two bars and the radiator behind them, and at each side a hollow with the
// indicator in it.
function kenariFront(pen, body, rows) {
  const skin = (z, y) => skinX(pen, KENARI, 1, z, y), [sill, seam] = edgesOf(rows), n = KENARI.bumpers[0].bend.length;
  mouth(pen, body, skin, gape(sill, seam).ring, {
    parts: gape(sill, seam).parts, dark: true, back: along([[0, 1.606], [0.122, 1.604], [0.245, 1.595], [0.36, 1.583]]), folds: [0.122, 0.245], high: under(skin, along(seam), 0.5),
    bars: [[0.675, HALF, DULL, 0.004], [0.728, HALF, DULL, 0.004]], made: () => emblem(pen, ([z, y, out]) => [skin(z, y) + out, y, z], 0.735, 0.062, 0.047),
  });
  mouth(pen, body, skin, [[-0.1, 0.36], [0.375, 0.36], [0.385, 0.535], [-0.1, 0.535]], { dark: [2], back: (z) => skin(z, 0.45) - 0.07, folds: [0.25], bars: [[0.388, THICK], [0.448, THICK]] });
  nook(pen, body, skin, [[0.45, 0.37], [0.52, 0.38], [0.6, 0.43], [0.622, 0.535], [0.445, 0.535]], {
    folds: [0.54, 0.61], dark: [3], made: (on) => pane(pen, BLINK, [[0.457, 0.466], [0.5965, 0.466], [0.6105, 0.527], [0.4535, 0.527]], [0.54], ([z, y]) => on([z, y, 0.011]), () => [0.5, 0.5]),
  });
  // The band, from the middle to the wheel: its lower edge, two lines further out, its upper edge
  const line = KENARI.bumpers[0].bend.map(([x, z, ahead,,, share], i) => [x - 0.003 * ahead, z, unit([ahead, 0, 1 - ahead]), mix(0.608, 0.59, share), i === n - 1 ? 0 : 1]);
  const run = (height, out) => line.map(([x, z, way, top, on]) => { const [a,, b] = way; return [x + a * out * on, height(top), z + b * out * on]; });
  relief(pen, TRIM, [...run(() => 0.535, 0), ...run(() => 0.545, 0.01), ...run((top) => top - 0.012, 0.01), ...run((top) => top, 0)], [0, n, 2 * n].flatMap((from) => line.slice(1).map((_, i) => [i, i + n, i + n + 1, i + 1].map((k) => k + from))));
}

// The spoiler over the rear window. It stands on the roof, not on the tailgate.
const KENARI_SPOILER = [[[-1.565, 1.655, 0], [-1.558, 1.653, 0.25], [-1.54, 1.645, 0.4], [-1.5, 1.625, 0.47], [-1.42, 1.585, 0.495]], [[-1.455, 1.59, 0], [-1.45, 1.588, 0.25], [-1.435, 1.582, 0.4]]];

function kenariOutside(pen, parts, { lay, plate, lump, mirrors }) {
  const { lod, near, on, row, rows, black, body } = parts;
  if (lod === 2) {
    lay(1, HEAD, [[0.35, 0.645], [0.65, 0.645], [0.64, 0.79], [0.36, 0.785]], 0.012, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [[0, 0.635], [0.34, 0.635], [0.34, 0.785], [0, 0.785]], 0.012);
    drawing(lay, 0.012).bent(-1, TAIL, [[0.56, 0.87], [0.65, 0.87], [0.52, 1.49]], [], [1.055]);
    return;
  }
  const out = near ? 0.004 : 0.01, { round, bent } = drawing(lay, out);
  if (near) rearGlass(parts);
  // Two round reflectors in each head lamp
  if (near) {
    kenariFront(pen, body, rows);
    for (const [z, y, w, h, n] of [[0.572, 0.717, 0.078, 0.074, 16], [0.412, 0.713, 0.06, 0.06, 12]]) {
      bent(1, DULL, round(z, y, w + 0.006, h + 0.006, n), [0.521, 0.63], [], 0.006);
      bent(1, HEAD, round(z, y, w, h, n), [0.521, 0.63], [], 0.01, ([a, b]) => [0.34 + (a - z) * 5, 0.5 + (b - y) * 10]);
    }
  }
  // The bumper: a wide opening, and a dark hollow with the indicator at each side
  else {
    bent(1, TRIM, [[0, 0.36], [0.375, 0.36], [0.385, 0.525], [0, 0.525]], [], [], 0.012);
    bent(1, TRIM, [[0.45, 0.37], [0.52, 0.38], [0.6, 0.43], [0.62, 0.525], [0.445, 0.525]], [0.54], [], 0.012);
    bent(1, BLINK, [[0.46, 0.468], [0.605, 0.468], [0.612, 0.518], [0.458, 0.518]], [0.54], [], 0.02);
  }
  plate(1, near ? 1.742 : 1.744, 0.468, 0.055);
  // At the back: the indicator and the reversing lamp in the lower part of the tail lamps, and the plate in a hollow of the bumper
  bent(-1, BLINK, [[0.572, 0.99], [0.645, 0.99], [0.632, 1.045], [0.565, 1.045]], near ? [0.6] : [], [], near ? 0.007 : 0.016);
  if (near) bent(-1, CLEAR, [[0.575, 0.89], [0.655, 0.89], [0.65, 0.975], [0.573, 0.975]], [0.6, 0.63], [0.95], 0.007);
  bent(-1, TRIM, [[0, 0.375], [0.31, 0.375], [0.345, 0.535], [0, 0.535]], near ? [0.25] : [], [], near ? 0.004 : 0.012);
  plate(-1, near ? 1.742 : 1.744, 0.46, 0.055);
  if (near) {
    bent(-1, TAIL, [[0.43, 0.41], [0.52, 0.42], [0.6, 0.455], [0.615, 0.52], [0.43, 0.52]], [0.55], [], 0.006);
    // The handle is on the left only, because the tailgate turns around its right edge
    const at0 = (z, y, far) => [skinX(pen, KENARI, -1, z, y) - far, y, z];
    for (const [mat, z0, z1, y0, y1, far] of [[TRIM, -0.5, -0.345, 0.87, 0.945, 0.004], [PAINT, -0.492, -0.353, 0.9, 0.937, 0.012]]) pen.look(mat, [at0(z0, y0, far), at0(z1, y0, far), at0(z1, y1, far), at0(z0, y1, far)], [-1, 0, 0]);
  }
  pen.name('inside'); // it belongs to the body, not to the tailgate
  const wing = new Panels();
  spoiler(wing, near, rows[row(-1.34)], KENARI_SPOILER);
  wing.draw(pen);
  pen.name();
  // The small third window
  const pane = [[-1.075, 1.082], [-1.215, 1.085], [-1.3, 1.112], [-1.335, 1.155], [-1.342, 1.25], [-1.322, 1.4], [-1.292, 1.488], [-1.25, 1.52], [-1.045, 1.526]];
  if (near) {
    const mid = pane.reduce((sum, p) => [sum[0] + p[0] / pane.length, sum[1] + p[1] / pane.length], [0, 0]);
    const edge = aside(pane.map(on), 0.0045), glass = aside(pane.map(([x, y]) => on([mix(x, mid[0], 0.12), mix(y, mid[1], 0.08)])), 0.0045);
    edge.forEach((p, i) => { const j = (i + 1) % edge.length; black.add(TRIM, turnOver([p, edge[j], glass[j], glass[i]])); });
    black.side(BLIND, glass, [[(p) => p[0], -1.25]]);
  } else black.side(BLIND, aside([pane[0], pane[2], pane[4], pane[7], pane[8]].map(on), 0.014));
  // The black strips along the sides, from bumper to bumper
  if (near) {
    lump(TRIM, [[0.862, 0.556], [0.862, 0.613], [0.727, 0.613], [0.727, 0.556]], 0.005);
    lump(TRIM, [[0.703, 0.556], [0.703, 0.613], [-0.22, 0.616], [-0.22, 0.558]], 0.005);
    lump(TRIM, [[-0.244, 0.558], [-0.244, 0.616], [-0.98, 0.62], [-0.935, 0.562]], 0.005);
    lump(BLINK, Array.from({ length: 8 }, (_, i) => [0.888 + Math.cos((i / 4) * Math.PI) * 0.036, 0.772 + Math.sin((i / 4) * Math.PI) * 0.018]), 0.006);
    flaps(pen, { on, body, black }, lump, [[-0.07, 0.885], [-0.89, 0.92]], 0.08);
  } else black.side(TRIM, aside([[0.86, 0.558], [0.86, 0.613], [-0.96, 0.62], [-0.93, 0.56]].map(on), 0.012));
  mirrors(0.79, [[0.44, 1.095, 0.055, 0.075], [0.47, 1.095, 0.062, 0.085], [0.55, 1.09, 0.055, 0.078], [0.62, 1.08, 0.032, 0.045]], [[0.62, 1.03, 0.69], [0.57, 1.05, 0.745]], PAINT, 0.045, 0.2, TRIM);
}
function kenariSmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04], [0.04, 0.76], 0.5);
  petrol(pen, parts, rounded(-1.415, -1.24, 0.72, 0.87, 0.03), [-1.33, 0.795], 0.075, -1, 0.03);
  const back = (z, y, far = 0) => [skinX(pen, KENARI, -1, z, y) - far, y, z];
  rod(pen, back(-0.04, 1.045, 0.012), back(0.05, 1.12, 0.02), 0.011, 0.007);
  rod(pen, back(0.03, 1.11, 0.014), back(0.32, 1.17, 0.014), 0.007);
  pen.tube(CHROME, [-1.6, 0.262, 0.425], [-1.735, 0.262, 0.425], 0.022, 0.022, 8);
}

// ---------- Proton Satria Neo ----------

// The hatchback with three doors of 2006. Length, width, height, wheelbase and tyres are those of the data sheets, all other places were measured on a drawing of
// Near by: the badge on the painted nose. In the bumper two bars with the radiator behind them, and at each side a hollow with a round fog lamp and a dark opening below it.
function neoFront(pen, body) {
  const skin = (z, y) => skinX(pen, NEO, 1, z, y);
  mouth(pen, body, skin, [[-0.1, 0.25], [0.27, 0.25], [0.33, 0.45], [-0.1, 0.45]], {
    dark: [2], back: (z) => skin(z, 0.33) - 0.075, bars: [[0.297, THICK], [0.345, THICK]], made: () => emblem(pen, ([z, y, out]) => [skin(z, y) + out, y, z], 0.695, 0.062, 0.047, false),
  });
  nook(pen, body, skin, [[0.41, 0.32], [0.61, 0.335], [0.645, 0.37], [0.655, 0.43], [0.435, 0.43]], { folds: [0.49, 0.625], made: (on) => fogLamp(pen, on, 0.537, 0.38, 0.032) });
  nook(pen, body, skin, [[0.4, 0.225], [0.57, 0.225], [0.65, 0.27], [0.66, 0.29], [0.38, 0.282]], { deep: 0.014, folds: [0.49, 0.625] });
}

// Getoutlines, which is too short in front of and behind the wheels, see docs/handover/satria-neo.md.
const NEO = {
  bowls: [[1.82, 0.708, 0.482, 0.05, 0.045, 0.9], [1.74, 0.736, 0.63, 0.062, 0.05, 0.9], [1.87, 0.38, 0.535, 0.032, 0.032, 1.2, true]],
  len: 3.905, wide: 1.71, r: 0.3007, tyre: 0.195, axles: [1.1115, -1.3285], track: [0.735, 0.735],
  seat: -0.24, seatZ: 0.36, belt: [[-1.42, 1.068], [-0.7, 1.036], [-0.555, 1.025], [0.495, 0.982], [0.64, 0.95]],
  width: [[-1.95, 0.665], [-1.85, 0.742], [-1.75, 0.79], [-1.65, 0.82], [-1.5, 0.845], [-1.3285, 0.855], [-1.05, 0.85], [0.85, 0.85], [1.1115, 0.855], [1.3, 0.85], [1.45, 0.832], [1.6, 0.798], [1.7, 0.762], [1.8, 0.715], [1.95, 0.6]],
  lean: [[0.262, 0.93], [0.35, 0.965], [0.47, 0.993], [0.56, 1], [0.66, 0.99], [0.7969, 0.962], [0.878, 0.918], [0.96, 0.862], [1.02, 0.818], [1.08, 0.772], [1.17, 0.708], [1.27, 0.642], [1.33, 0.6], [1.38, 0.55]],
  tilt: 0.045, bow: 2.3, vault: true, pinch: () => 0,
  ribbon: [
    // the nose, in the colour of the car, and beside it the head lamps
    [1.925, 0.648, 1.875, 0.655, 0.42, 0.7, 1.665, 0.722, 1.81, 0.668, 0.665, 2],
    [1.862, 0.745, 1.825, 0.75, 0.435, 0.7, 1.612, 0.80546, 1.735, 0.81, 0.69, 2],
    // the bonnet
    [1.79, 0.783, 1.735, 0.802, 0.58, 0.78, 1.56, 0.816, 1.66, 0.816, 0.7, 1],
    [1.66, 0.822, 1.61, 0.84, 0.625, 0.82, 1.48, 0.832, 0],
    [1.5, 0.862, 1.46, 0.876, 0.642, 0.84, 1.36, 0.846, 1],
    [1.3, 0.905, 1.27, 0.912, 0.652, 0.85, 1.18, 0.868, 0],
    [1.1, 0.94, 1.08, 0.942, 0.658, 0.85, 1.0, 0.89, 0],
    [0.92, 0.968, 0.91, 0.965, 0.66, 0.85, 0.83, 0.915, 1],
    // the windscreen and its pillars
    [0.81, 0.982, 0.71, 0.99, 0.645, 0.85, 0.64, 0.95, 0.67, 0.982, 0.682, 2],
    [0.6, 1.08, 0.53, 1.085, 0.592, 0.85, 0.49, 1.06, 0, 0],
    [0.4, 1.178, 0.34, 1.175, 0.545, 0.85, 0.29, 1.158, 0, 0],
    [0.2, 1.273, 0.14, 1.264, 0.5, 0.85, 0.08, 1.254, 0, 0],
    [0.02, 1.35, -0.03, 1.332, 0.455, 0.85, -0.07, 1.314, 2],
    // the roof
    [-0.2, 1.404, -0.21, 1.374, 0.442, 0.84, -0.23, 1.346, 1],
    [-0.4, 1.418, -0.4, 1.387, 0.437, 0.84, -0.42, 1.358, 0],
    [-0.62, 1.42, -0.62, 1.388, 0.435, 0.84, -0.62, 1.358, 2],
    [-0.94, 1.407, -0.94, 1.373, 0.435, 0.84, -0.94, 1.343, 0],
    [-1.24, 1.37, -1.235, 1.342, 0.458, 0.85, -1.22, 1.305, 2],
    // the tailgate with the rear window, below the spoiler
    [-1.33, 1.333, -1.305, 1.317, 0.47, 0.86, -1.285, 1.272, -1.295, 1.297, 0.508, 2],
    [-1.36, 1.317, -1.335, 1.3, 0.477, 0.86, -1.315, 1.25, -1.325, 1.277, 0.524, 1],
    [-1.47, 1.258, -1.44, 1.24, 0.503, 0.86, -1.42, 1.183, -1.43, 1.213, 0.566, 0],
    [-1.58, 1.196, -1.545, 1.178, 0.538, 0.86, -1.52, 1.122, -1.532, 1.152, 0.602, 0],
    [-1.68, 1.132, -1.64, 1.115, 0.571, 0.86, -1.6, 1.07, -1.62, 1.095, 0.634, 0],
    [-1.765, 1.063, -1.72, 1.05, 0.598, 0.87, -1.65, 1.02, -1.685, 1.037, 0.663, 1],
    [-1.79, 1.043, -1.745, 1.03, 0.605, 0.87, -1.66, 1.0, -1.703, 1.017, 0.674, 2],
    // beside it the tail lamps
    [-1.865, 0.965, -1.822, 0.96, 0.585, 0.87, -1.665, 0.9529, -1.765, 0.962, 0.692, 1],
    [-1.887, 0.88, -1.845, 0.88, 0.553, 0.87, -1.715, 0.88, -1.8, 0.881, 0.722, 0],
    [-1.892, 0.8, -1.856, 0.8, 0.548, 0.87, -1.765, 0.81, -1.82, 0.802, 0.742, 1],
    [-1.9, 0.69, -1.868, 0.69, 0.53, 0.87, -1.68, 0.7356, -1.8, 0.71, 0.766, 2],
  ],
  rows: { begin: 0.81, foot: 0.81, top: 0.02, head: -0.62, rear: -1.24, high: -1.33, low: -1.79 }, bordered: PAINT, whole: true, calm: true, coupe: true,
  bends: [0.47, 0.66, 0.7969, 0.878], wing: [0.7969, 0.878], pillar: [1.02, 1.12, 1.22], waist: [[0.7969, 1.1115, 0.5, -0.3, -0.9, -1.3285]], splits: [[1.1115], [-1.5]],
  round: [[0.66, -1.5, -1.6], [0.7969, -1.5, -1.64], [0.878, -1.5, -1.6]],
  tip: 1,
  // The first two are the gaps of the door. The third is no gap: only there the side is put together, and "behind" the rear window too.
  doors: [
    [[0.64, 0.95], [0.655, 0.905], [0.668, 0.82], [0.676, 0.68], [0.676, 0.56], [0.668, 0.44], [0.655, 0.35], [0.638, 0.312]],
    [[-0.637, 1.031], [-0.662, 0.95], [-0.677, 0.89], [-0.681, 0.8], [-0.677, 0.65], [-0.667, 0.55], [-0.656, 0.45], [-0.645, 0.37], [-0.625, 0.322]],
    [[-1.42, 1.068], [-1.37, 0.95], [-1.27, 0.85], [-1.14, 0.75], [-1.04, 0.66], [-0.97, 0.57], [-0.92, 0.45], [-0.895, 0.37], [-0.875, 0.327]],
  ],
  behind: [[-1.42, 1.068], [-1.405, 1.11], [-1.34, 1.18], [-1.27, 1.245]], sill: [[-0.625, 0.212]],
  arches: [
    [[0.742, 0.212, 1], [0.747, 0.32, 0], [0.763, 0.41, 1], [0.8, 0.5, 0], [0.857, 0.573, 1], [0.93, 0.63, 0], [1.02, 0.665, 1], [1.1115, 0.677, 0], [1.2, 0.665, 1], [1.3, 0.628, 0], [1.39, 0.57, 1]],
    [[-0.957, 0.212, 1], [-0.96, 0.33, 0], [-0.98, 0.43, 1], [-1.02, 0.515, 0], [-1.08, 0.59, 1], [-1.16, 0.645, 0], [-1.24, 0.672, 1], [-1.3285, 0.683, 0], [-1.42, 0.672, 1], [-1.48, 0.648, 0], [-1.53, 0.62, 1]],
  ],
  joints: [[[1.51, 0.636, 0]], [[-1.6, 0.695, 0]]],
  opens: { bonnet: [[0.92, 3], [1.79, 4, true], [1.862]], lid: [[-1.24, 3], [-1.9]], hatch: true },
  windows: [
    [[0.495, 0.982, 2], [0.485, 1.02, 1], [0.4, 1.068, 0], [0.3, 1.12, 0], [0.2, 1.168, 1], [0.1, 1.213, 0], [0, 1.252, 1], [-0.1, 1.29, 0], [-0.25, 1.319, 1], [-0.4, 1.328, 0], [-0.555, 1.33, 2], [-0.555, 1.025, 2]],
    [[-0.715, 1.037, 2], [-0.703, 1.29, 2], [-0.82, 1.293, 0], [-1.0, 1.28, 1], [-1.12, 1.258, 0], [-1.2, 1.215, 1], [-1.29, 1.155, 0], [-1.36, 1.097, 2], [-1.368, 1.066, 2]],
  ],
  corner: [[0.64, 0.95], [0.565, 0.988, 0], [0.485, 1.02], [0.495, 0.982], [0.655, 0.905]], panes: [0.02, 0.012], shoulder: [[-0.5, 0.96]], rubber: [0.022, 0.02],
  lined: ([x, y]) => x < 0.8 && x > -1.76 && y + x * 0.045 > (x < -1.3 ? 0.88 : 0.945),
  bumpers: [
    {
      end: 1, joined: true, zip: true, wheel: (y) => at([[0.2, 1.505], [0.3, 1.5], [0.4, 1.485], [0.5, 1.45], [0.57, 1.39]], y), hole: { z: 0.33, low: 0.25, high: 0.45, narrow: 0.06, own: true, mat: TRIM },
      bend: [[1.9525, 0, 1, 0, 0, 0, 2], [1.941, 0.33, 1, 0, 0, 0, 0], [1.91, 0.49, 0.96, 0, 0, 0.2, 1], [1.85, 0.625, 0.82, 0, 0, 0.5, 2], [1.785, 0.703, 0.6, 0, 0, 0.8, 0], [1.71, 0.758, 0.35, 0, 0, 1, 0], [1.62, 0.803, 0.15, 0, 0, 1, 1], [1.5, 0.838, 0.05, 0, 0, 1, 0], [1.39, 0.85, 0, 0, 0, 1, 2]],
      levels: [[[0.21, 0.2], 0.08, [0.04, 0.025], 2], [0.25, 0.025, [0.015, 0.01], 1], [0.45, 0, 0, 1], [[0.6, 0.545], 0.004, 0, 1], [0.7, 0, 0, 2]],
    },
    {
      end: -1, joined: true, zip: true, ledge: 0.5, fade: true, wheel: (y) => at([[0.258, -1.7], [0.38, -1.68], [0.465, -1.65], [0.55, -1.6], [0.62, -1.53]], y),
      bend: [[-1.9525, 0, 1, 0, 0, 0, 2], [-1.948, 0.28, 1, 0, 0, 0, 0], [-1.923, 0.5, 0.96, 0, 0, 0.2, 1], [-1.88, 0.645, 0.82, 0, 0, 0.5, 2], [-1.835, 0.717, 0.6, 0, 0, 0.8, 0], [-1.775, 0.77, 0.35, 0, 0, 1, 0], [-1.7, 0.808, 0.15, 0, 0, 1, 1], [-1.6, 0.836, 0.05, 0, 0, 1, 0], [-1.53, 0.846, 0, 0, 0, 1, 2]],
      levels: [[[0.262, 0.255], 0.1, [0.045, 0.03], 2], [0.31, 0.045, [0.025, 0.012], 0], [0.37, 0.018, [0.008, 0.004], 1], [0.5, 0, 0, 2], [[0.65, 0.59], 0.004, 0, 1], [0.7, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(NEO.belt, x) + 0.012, floor: [[-1.5, 0.7], [-0.9, 0.29], [0.2, 0.29], [0.56, 0.29]], shelf: [-1.4, 1.0], bench: [-0.95, 0.9], dash: [0.34, 0.92], wheel: 0.89, hips: 0.51, head: 1.13, mirror: [0.12, 1.255] },
  skin: ({ row, flat, foot }, r, c) => {
    if (c <= flat) return r === foot ? TRIM : PAINT; // below the windscreen
    return r === 1 ? HEAD : r > row(-1.865) && r <= row(-1.892) ? TAIL : PAINT;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lid = row(0.92), hinge = row(-1.24), lamp = row(-1.865), low = row(-1.892), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0].slice(3), rows[1], [rows[1][4], ...k(2, lid)], rows[lid].slice(0, 4), rim.slice(0, 2), [rows[0][3], rows[1][3]], [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      rows[hinge].slice(0, 4), k(hinge, end), rows[end], rim.slice(lamp, low + 1), rows[lamp].slice(3), rows[low].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // the tailgate, the tail lamps, and the rear bumper
    ];
  },
  cap: spokes({ r: 0.3007, count: 10, hub: 0.068, rim: 0.2, inner: [6, 30], outer: [9, 27], bolts: 0.046 }),
  outside: neoOutside,
  small: neoSmall,
};

const NEO_SPOILER = [[[-1.5, 1.377, 0], [-1.492, 1.374, 0.25], [-1.468, 1.364, 0.37], [-1.42, 1.338, 0.45], [-1.33, 1.299, 0.477]], [[-1.397, 1.293, 0], [-1.385, 1.291, 0.25], [-1.374, 1.286, 0.37]]];

function neoOutside(pen, parts, { lay, plate, lump, mirrors }) {
  const { lod, near, on, row, rows, black, body } = parts;
  if (lod === 2) {
    lay(1, HEAD, [[0.44, 0.665], [0.66, 0.7], [0.66, 0.79], [0.46, 0.745]], 0.012, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [[0, 0.26], [0.3, 0.26], [0.37, 0.45], [0, 0.45]], 0.012);
    lay(-1, TAIL, [[0.56, 0.81], [0.72, 0.81], [0.64, 0.95]], 0.012);
    return;
  }
  const out = near ? 0.004 : 0.01, { round, bent, badge } = drawing(lay, out);
  if (near) rearGlass(parts);
  if (near) {
    neoFront(pen, body);
    // Two round reflectors in each head lamp
    for (const [z, y, w, h, n] of [[0.63, 0.736, 0.062, 0.05, 14], [0.482, 0.708, 0.05, 0.045, 12]]) {
      bent(1, DULL, round(z, y, w + 0.005, h + 0.005, n), [0.575, 0.676], [], 0.006);
      bent(1, HEAD, round(z, y, w, h, n), [0.575, 0.676], [], 0.01, ([a, b]) => [0.34 + (a - z) * 5, 0.5 + (b - y) * 10]);
    }
  } else for (const [ring, folds, far] of [[[[0, 0.255], [0.29, 0.255], [0.345, 0.45], [0, 0.45]], [], 0.01], [[[0.41, 0.32], [0.61, 0.335], [0.645, 0.37], [0.655, 0.43], [0.435, 0.43]], [0.49, 0.625], 0.012]]) bent(1, TRIM, ring, folds, [], far); // the openings in the bumper
  plate(1, near ? 1.966 : 1.97, 0.43, 0.055);
  // An amber strip between the two
  bent(1, BLINK, [[0.541, 0.677], [0.563, 0.682], [0.566, 0.755], [0.543, 0.752]], [], [], near ? 0.008 : 0.014);
  // The back: the plate in a hollow of the tailgate, round lamps inside the tail lamps, and a dark line across the bumper
  bent(-1, TRIM, [[0, 0.79], [0.315, 0.79], [0.35, 0.93], [0.325, 0.95], [0, 0.95]], near ? [0.28] : [], near ? [0.88] : [], near ? 0.004 : 0.012);
  plate(-1, near ? 1.902 : 1.906, 0.872, 0.055);
  if (!near) bent(-1, BLINK, [[0.615, 0.885], [0.665, 0.885], [0.665, 0.93], [0.615, 0.93]], [], [], 0.014);
  if (near) {
    badge(-1, 0.992, 0.007);
    bent(-1, BLINK, round(0.64, 0.905, 0.034, 0.032, 10), [0.6, 0.65], [0.88], 0.007);
    bent(-1, CLEAR, round(0.625, 0.838, 0.03, 0.026, 10), [0.6, 0.65], [], 0.007);
    bent(-1, TRIM, [[0, 0.493], [0.68, 0.493], [0.68, 0.5], [0, 0.5]], [0.28, 0.5, 0.645], [], 0.004);
  }
  spoiler(black, near, rows[row(-1.24)], NEO_SPOILER, PAINT);
  // A moulding in the colour of the car along the door
  if (near) {
    lump(PAINT, [[0.655, 0.546], [0.655, 0.592], [-0.65, 0.61], [-0.645, 0.562]], 0.008, true);
    lump(PAINT, [[-0.69, 0.562], [-0.695, 0.61], [-0.95, 0.614], [-0.925, 0.565]], 0.008, true);
    lump(BLINK, Array.from({ length: 8 }, (_, i) => [0.775 + Math.cos((i / 4) * Math.PI) * 0.044, 0.78 + Math.sin((i / 4) * Math.PI) * 0.02]), 0.008);
    grips(pen, { on, body, black }, lump, [[-0.505, 0.882]]);
  }
  mirrors(0.77, [[0.24, 1.055, 0.055, 0.06], [0.27, 1.055, 0.062, 0.07], [0.37, 1.052, 0.056, 0.062], [0.46, 1.04, 0.032, 0.038]], [[0.47, 0.985, 0.66], [0.4, 1.005, 0.72]], PAINT, 0.045, 0.2, TRIM);
}
function neoSmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04], [0.04, 0.76], 0.65);
  petrol(pen, parts, Array.from({ length: 16 }, (_, i) => [-1.5 + Math.cos((i / 8) * Math.PI) * 0.078, 0.835 + Math.sin((i / 8) * Math.PI) * 0.075]), [-1.5, 0.835], 0.075, -1, 0.03);
  const back = (z, y, far = 0) => [skinX(pen, NEO, -1, z, y) - far, y, z];
  rod(pen, back(0, 1.035, 0.012), back(-0.05, 1.085, 0.022), 0.011, 0.007);
  rod(pen, back(-0.03, 1.08, 0.016), back(-0.36, 1.095, 0.014), 0.007);
  pen.tube(CHROME, [-1.8, 0.275, 0], [-1.945, 0.275, 0], 0.036, 0.036, 10);
  pen.tube(TRIM, [0.0, 1.352, 0], [-0.04, 1.392, 0], 0.022, 0.008, 4);
  pen.tube(TRIM, [-0.035, 1.388, 0], [-0.15, 1.455, 0], 0.005, 0.003, 4);
}

// ---------- Perodua Rusa ----------

// The van of 1996. Length, width, height, wheelbase and tyres are those of the data sheets, all other places were measured on a small drawing of Getoutlines, see
// docs/handover/rusa.md. One sits over the front wheels, so its front doors end above them, and its rear doors slide.
const RUSA = {
  bowls: [[1.73, 0.768, 0.53, 0.19, 0.075, 1.2]],
  len: 3.88, wide: 1.56, r: 0.3073, tyre: 0.185, axles: [0.845, -1.235], track: [0.67, 0.665],
  seat: 0.62, seatZ: 0.36, belt: [[-1.5, 1.178], [1.2, 1.175], [1.43, 1.16]],
  width: [[-1.94, 0.7], [-1.8, 0.757], [-1.7, 0.772], [-1.5, 0.78], [1.42, 0.78], [1.55, 0.774], [1.66, 0.755], [1.73, 0.725], [1.8, 0.67]],
  lean: [[0.31, 0.975], [0.45, 0.99], [0.6, 1], [0.8, 1], [0.89, 0.994], [1.02, 0.977], [1.1, 0.96], [1.16, 0.943], [1.2, 0.925], [1.3, 0.885], [1.4, 0.842], [1.5, 0.8], [1.6, 0.76], [1.7, 0.726], [1.75, 0.69]],
  tilt: 0, bow: 2.3, vault: true, pinch: () => 0,
  ribbon: [
    // the nose, and beside it the head lamps
    [1.81, 0.668, 1.785, 0.668, 0.352, 0.72, 1.7, 0.7, 1.765, 0.672, 0.7, 2],
    [1.798, 0.722, 1.773, 0.724, 0.312, 0.72, 1.697, 0.75, 1.757, 0.73, 0.701, 0],
    [1.788, 0.8, 1.763, 0.803, 0.316, 0.72, 1.691, 0.822, 1.746, 0.808, 0.702, 0],
    [1.778, 0.86, 1.752, 0.866, 0.364, 0.72, 1.685, 0.88, 1.735, 0.874, 0.703, 1],
    // the small lid below the windscreen
    [1.742, 0.96, 1.717, 0.964, 0.605, 0.8, 1.605, 1.02, 1.665, 0.985, 0.705, 1],
    [1.705, 1.045, 1.67, 1.05, 0.632, 0.84, 1.54, 1.09, 1],
    // the windscreen and its pillars
    [1.62, 1.145, 1.565, 1.153, 0.636, 0.85, 1.43, 1.16, 1.51, 1.165, 0.7, 2],
    [1.46, 1.293, 1.405, 1.292, 0.622, 0.85, 1.28, 1.352, 0, 0],
    [1.25, 1.464, 1.195, 1.456, 0.597, 0.85, 1.06, 1.503, 0, 0],
    [0.99, 1.628, 0.95, 1.614, 0.555, 0.85, 0.84, 1.622, 2],
    // the roof
    [0.75, 1.745, 0.73, 1.718, 0.51, 0.84, 0.65, 1.678, 1],
    [0.5, 1.797, 0.49, 1.76, 0.5, 0.84, 0.46, 1.695, 0],
    [0.3, 1.815, 0.3, 1.776, 0.495, 0.84, 0.3, 1.704, 2],
    [-0.2, 1.838, -0.2, 1.797, 0.49, 0.84, -0.2, 1.714, 0],
    [-0.69, 1.845, -0.69, 1.803, 0.49, 0.84, -0.69, 1.72, 2],
    [-1.05, 1.835, -1.05, 1.793, 0.49, 0.84, -1.05, 1.714, 0],
    [-1.38, 1.807, -1.375, 1.768, 0.492, 0.84, -1.35, 1.69, 0],
    [-1.54, 1.787, -1.53, 1.753, 0.5, 0.85, -1.49, 1.665, 1],
    // the tailgate with the rear window, below the spoiler
    [-1.625, 1.742, -1.6, 1.722, 0.514, 0.86, -1.545, 1.635, -1.58, 1.68, 0.565, 2],
    [-1.645, 1.702, -1.62, 1.686, 0.526, 0.86, -1.56, 1.6, -1.598, 1.645, 0.582, 1],
    [-1.72, 1.54, -1.69, 1.528, 0.573, 0.86, -1.612, 1.48, -1.658, 1.505, 0.625, 0],
    [-1.775, 1.39, -1.741, 1.381, 0.607, 0.86, -1.653, 1.355, -1.708, 1.37, 0.655, 0],
    [-1.812, 1.25, -1.777, 1.243, 0.633, 0.87, -1.684, 1.232, -1.744, 1.238, 0.683, 1],
    [-1.828, 1.17, -1.793, 1.165, 0.643, 0.87, -1.695, 1.16, -1.76, 1.163, 0.702, 2],
    // beside it the tail lamps, which go on over the tailgate
    [-1.857, 1.02, -1.824, 1.02, 0.632, 0.87, -1.7, 1.02, -1.787, 1.02, 0.728, 1],
    [-1.872, 0.89, -1.844, 0.89, 0.628, 0.87, -1.702, 0.89, -1.804, 0.89, 0.738, 0],
    [-1.8735, 0.74, -1.846, 0.74, 0.628, 0.87, -1.705, 0.74, -1.806, 0.74, 0.742, 1],
    [-1.875, 0.55, -1.846, 0.55, 0.625, 0.87, -1.705, 0.55, -1.806, 0.55, 0.743, 2],
  ],
  rows: { begin: 1.62, foot: 1.62, top: 0.99, head: 0.3, rear: -0.69, high: -1.625, low: -1.828 }, bordered: PAINT, whole: true, calm: true,
  bends: [0.45, 0.55, 0.74, 0.89, 1.02], wing: [0.74, 0.89, 1.02], pillar: [1.3, 1.45, 1.58], waist: [[0.74, 0.845, -0.3, -1.235]], splits: [[0.845], []],
  tip: 1,
  // The gap between the doors goes further down than the front door, which ends at this height.
  doors: [
    [[1.43, 1.16], [1.433, 1.1], [1.433, 0.95], [1.43, 0.8], [1.424, 0.73], [1.4, 0.695]],
    [[0.3, 1.175], [0.3, 0.95], [0.3, 0.8], [0.3, 0.695], [0.3, 0.55], [0.3, 0.38], [0.303, 0.33]],
    [[-0.69, 1.177], [-0.69, 0.95], [-0.69, 0.8], [-0.69, 0.695], [-0.69, 0.55], [-0.69, 0.38], [-0.687, 0.33]],
  ],
  ends: 0.695, slide: { out: 0.11, back: 0.84 },
  behind: [[-0.69, 1.177], [-0.69, 1.3], [-0.69, 1.5], [-0.69, 1.64]], sill: [[0.303, 0.29]],
  arches: [
    [[0.492, 0.29, 1], [0.495, 0.38, 0], [0.513, 0.46, 1], [0.557, 0.54, 0], [0.625, 0.605, 1], [0.72, 0.645, 0], [0.845, 0.657, 1], [0.96, 0.64, 0], [1.06, 0.59, 1], [1.14, 0.51, 1]],
    [[-0.882, 0.29, 1], [-0.885, 0.39, 0], [-0.905, 0.47, 1], [-0.95, 0.55, 0], [-1.02, 0.61, 1], [-1.12, 0.647, 0], [-1.235, 0.657, 1], [-1.34, 0.64, 0], [-1.42, 0.595, 1], [-1.47, 0.55, 1]],
  ],
  joints: [[[1.45, 0.56, 0]], [[-1.6, 0.55, 0]]],
  opens: { bonnet: [[1.705, 3], [1.742, 4, true], [1.778]], lid: [[-1.54, 3], [-1.875]], hatch: true, small: 1.35 },
  windows: [
    [[1.2, 1.175, 2], [1.2, 1.325, 1], [1.1, 1.4, 0], [1.0, 1.466, 1], [0.9, 1.53, 0], [0.8, 1.583, 1], [0.7, 1.618, 0], [0.6, 1.638, 1], [0.42, 1.65, 2], [0.42, 1.175, 2]],
    [[0.2, 1.176, 2], [0.2, 1.655, 2], [-0.2, 1.665, 0], [-0.58, 1.668, 2], [-0.58, 1.177, 2]],
    [[-0.785, 1.185, 2], [-0.765, 1.665, 2], [-1.15, 1.662, 0], [-1.28, 1.642, 1], [-1.375, 1.59, 0], [-1.435, 1.51, 2], [-1.47, 1.4, 0], [-1.48, 1.3, 1], [-1.47, 1.225, 0], [-1.44, 1.19, 2]],
  ],
  third: -1.828, corner: [[1.43, 1.16], [1.32, 1.24, 0], [1.2, 1.325], [1.2, 1.175], [1.433, 1.1]], panes: [0.02, 0.012], shoulder: [[-0.5, 1.02]], rubber: [0.024, 0.022],
  lined: ([x, y]) => x < 1.6 && x > -1.8 && y > 1.04,
  bumpers: [
    {
      end: 1, joined: true, zip: true, wheel: (y) => at([[0.3, 1.212], [0.4, 1.198], [0.51, 1.14]], y), hole: { z: 0.6, low: 0.425, high: 0.58, narrow: 0, own: true, mat: TRIM },
      bend: [[1.94, 0, 1, 0, 0, 0, 2], [1.935, 0.34, 1, 0, 0, 0, 0], [1.912, 0.6, 0.96, 0, 0, 0.1, 1], [1.87, 0.69, 0.8, 0, 0, 0.3, 2], [1.81, 0.735, 0.5, 0, 0, 0.5, 0], [1.72, 0.762, 0.25, 0, 0, 0.8, 0], [1.6, 0.777, 0.1, 0, 0, 1, 1], [1.45, 0.78, 0, 0, 0, 1, 0], [1.14, 0.78, 0, 0, 0, 1, 2]],
      levels: [[[0.31, 0.3], 0.02, [0.03, 0.015], 2], [0.335, 0, [0.01, 0.005], 0], [0.4, 0, 0, 2], [[0.425, 0.41], 0.045, 0, 1], [[0.58, 0.47], 0.045, 0, 1], [0.7, 0, 0, 2]],
    },
    {
      end: -1, joined: true, zip: true, ledge: 1, wheel: (y) => at([[0.3, -1.575], [0.4, -1.555], [0.48, -1.52], [0.55, -1.47]], y),
      bend: [[-1.94, 0, 1, 0, 0, 0, 2], [-1.938, 0.32, 1, 0, 0, 0, 0], [-1.925, 0.54, 0.96, 0, 0, 0.1, 1], [-1.89, 0.67, 0.8, 0, 0, 0.3, 2], [-1.84, 0.725, 0.5, 0, 0, 0.5, 0], [-1.78, 0.757, 0.25, 0, 0, 0.8, 0], [-1.7, 0.773, 0.1, 0, 0, 1, 1], [-1.6, 0.779, 0, 0, 0, 1, 0], [-1.47, 0.78, 0, 0, 0, 1, 2]],
      levels: [[[0.33, 0.3], 0.04, [0.03, 0.015], 1], [0.375, 0, [0.008, 0.004], 2], [[0.515, 0.505], 0, 0, 1], [0.7, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(RUSA.belt, x) + 0.012, floor: [[-1.6, 0.72], [-0.85, 0.68], [0.3, 0.68], [1.2, 0.68]], shelf: [-1.55, 0.95], bench: [-0.75, 1.24], dash: [1.12, 1.1], wheel: 1.13, hips: 0.92, head: 1.5, mirror: [0.92, 1.57] },
  skin: ({ row, flat }, r, c) => {
    if (c <= flat) return PAINT; // there is no grille between the lamps, it sits in the bumper
    return r > 0 && r <= row(1.778) ? HEAD : r > row(-1.857) && r <= row(-1.8735) ? TAIL : PAINT;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lens = row(1.778), lid = row(1.705), hinge = row(-1.54), lamp = row(-1.857), low = row(-1.8735), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], rows[lens], k(0, lens), [rows[lens][4], ...k(lens + 1, lid)], rows[lid].slice(0, 4), rim.slice(0, lens + 1), [rim[0], ...joints[0], arches[0].at(-1)], // the small lid, head lamps, and the front bumper
      rows[hinge].slice(0, 4), k(hinge, end), rows[end], rim.slice(lamp, low + 1), rows[lamp].slice(3), rows[low].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // the tailgate, the tail lamps, and the rear bumper
    ];
  },
  cap: spokes({ r: 0.3073, count: 5, hub: 0.075, rim: 0.18, inner: [14, 58], outer: [11, 61], bolts: 0.05 }),
  outside: rusaOutside,
  small: rusaSmall,
};

const RUSA_SPOILER = [[[-1.672, 1.8, 0], [-1.668, 1.798, 0.25], [-1.655, 1.79, 0.38], [-1.635, 1.77, 0.45], [-1.606, 1.71, 0.518]], [[-1.59, 1.735, 0], [-1.59, 1.735, 0.25], [-1.585, 1.73, 0.38]]];

function rusaOutside(pen, parts, { lay, plate, lump, mirrors }) {
  const { lod, near, on, row, rows, black, body } = parts;
  if (lod === 2) {
    lay(1, HEAD, [[0.33, 0.69], [0.68, 0.69], [0.68, 0.83], [0.36, 0.82]], 0.018, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [[0, 0.43], [0.6, 0.43], [0.6, 0.57], [0, 0.57]], 0.012);
    lay(-1, TAIL, [[0.45, 0.76], [0.62, 0.76], [0.62, 1.0], [0.48, 0.95]], 0.012);
    return;
  }
  const out = near ? 0.004 : 0.01, { bent } = drawing(lay, out);
  if (near) rearGlass(parts);
  // The front. The indicators sit in the bumper, under the lamps.
  if (near) rusaFront(pen, body);
  else bent(1, BLINK, [[0.42, 0.605], [0.58, 0.605], [0.58, 0.645], [0.43, 0.645]], [], [], 0.016);
  plate(1, near ? 1.946 : 1.951, 0.366, 0.053);
  // The back: lamps that go on over the tailgate, and the plate in a hollow between them
  bent(-1, TAIL, [[0.45, 0.76], [0.618, 0.76], [0.618, 1.005], [0.56, 0.985], [0.475, 0.92], [0.45, 0.87]], near ? [0.546] : [0.546], near ? [0.89] : [], near ? 0.006 : 0.013);
  bent(-1, BLINK, [[0.645, 0.76], [0.722, 0.76], [0.722, 0.87], [0.645, 0.87]], [], [], near ? 0.01 : 0.016);
  if (near) bent(-1, CHROME, [[0.46, 0.775], [0.605, 0.775], [0.605, 0.815], [0.455, 0.815]], [0.546], [], 0.009);
  bent(-1, TRIM, [[0, 0.785], [0.275, 0.785], [0.305, 0.82], [0.305, 0.915], [0.28, 0.95], [0, 0.95]], near ? [0.273] : [], near ? [0.89] : [], near ? 0.004 : 0.012);
  plate(-1, near ? 1.885 : 1.888, 0.862, 0.055);
  spoiler(black, near, rows[row(-1.54)], RUSA_SPOILER);
  // The black strip along the doors, and the rail in which the rear door slides
  const strip = (x0, x1) => (near ? lump(TRIM, [[x0, 0.712], [x0, 0.752], [x1, 0.752], [x1, 0.712]], 0.006) : null);
  if (near) {
    strip(1.41, 0.315);
    strip(0.285, -0.675);
    strip(-0.705, -1.66);
    black.side(TRIM, aside([[-0.7, 0.862], [-0.7, 0.918], [-1.46, 0.918], [-1.475, 0.89], [-1.46, 0.862]].map(on), 0.003));
    flaps(pen, { on, body, black }, lump, [[0.45, 1.05], [0.12, 1.05]], 0.08);
  } else {
    black.side(TRIM, aside([[1.42, 0.71], [1.42, 0.755], [-1.66, 0.755], [-1.66, 0.71]].map(on), 0.012));
    black.side(TRIM, aside([[-0.7, 0.862], [-0.7, 0.918], [-1.47, 0.918], [-1.47, 0.862]].map(on), 0.012));
  }
  mirrors(0.85, [[1.25, 1.21, 0.068, 0.078], [1.28, 1.21, 0.075, 0.088], [1.35, 1.205, 0.066, 0.078], [1.4, 1.195, 0.035, 0.045]], [[1.33, 1.17, 0.73], [1.32, 1.185, 0.79]], PAINT, 0.05, 0.2, TRIM);
}

// Near by: the opening in the bumper with three bars and the radiator behind them, the indicators above it, the badge, and in front of all that the round bar of chrome
function rusaFront(pen, body) {
  const skin = (z, y) => skinX(pen, RUSA, 1, z, y);
  mouth(pen, body, skin, [[-0.1, 0.425], [0.34, 0.425], [0.6, 0.4235], [0.6, 0.569], [0.34, 0.58], [-0.1, 0.58]], { // along the folds of the paint
    back: (z) => skin(z, 0.5) - 0.07, folds: [0.34], bars: [0.46, 0.502, 0.544].map((y) => [y, THICK]), made: () => emblem(pen, ([z, y, out]) => [skin(z, y) + out, y, z], 0.768, 0.062, 0.047, false),
  });
  socket(pen, body, BLINK, [[0.42, 0.605], [0.58, 0.605], [0.58, 0.645], [0.43, 0.645]]);
  const [a, b, c] = [[1.92, 0.632, 0.33], [1.914, 0.708, 0.32], [1.912, 0.715, 0.225]], half = [[1.9, 0.4, 0.33], [1.92, 0.45, 0.33], ...[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => mix3(mix3(a, b, t), mix3(b, c, t), t))], line = [...half, ...backwards(half.map(mirror))];
  pen.skin(CHROME, line.map((p, i) => {
    const way = unit(sub(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)])), u = unit(cross(way, [1, 0, 0])), v = cross(u, way);
    return Array.from({ length: 10 }, (_, k) => add(add(p, u, Math.cos((k / 5) * Math.PI) * 0.017), v, Math.sin((k / 5) * Math.PI) * 0.017));
  }), { caps: false });
}

function rusaSmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04], [0.04, 0.76], 0.5);
  petrol(pen, parts, rounded(-1.66, -1.53, 0.96, 1.09, 0.025), [-1.595, 1.025], 0.06, 1, 0.03);
  const back = (z, y, far = 0) => [skinX(pen, RUSA, -1, z, y) - far, y, z];
  rod(pen, back(0, 1.135, 0.012), back(-0.05, 1.22, 0.02), 0.011, 0.007);
  rod(pen, back(-0.03, 1.21, 0.014), back(-0.4, 1.25, 0.014), 0.007);
  pen.tube(CHROME, [-1.75, 0.285, 0.45], [-1.92, 0.285, 0.45], 0.022, 0.022, 8);
}

// ---------- Proton Arena ----------

// The pick-up of 2002, in Australia the Jumbuck. Length, width, height, wheelbase and tyres are those of the data sheets, all other places were measured on a drawing of Getoutlines, see
// Near by: the grille between the lamps in three openings, with two painted bars between them that lean outwards, and the badge in the middle. In the bumper two bars with the radiator behind them, and in
// its corners the fog lamps.
function arenaFront(pen, body, round) {
  const skin = (z, y) => skinX(pen, ARENA, 1, z, y), grille = { back: along([[0, 2.137], [0.115, 2.134], [0.231, 2.129], [0.315, 2.122]]), high: under(skin, () => 0.703, 0.9) };
  mouth(pen, body, skin, [[-0.1, 0.605], [0.066, 0.605], [0.106, 0.683], [-0.1, 0.683]], { ...grille, dark: [0], made: () => emblem(pen, ([z, y, out]) => [skin(z, y) + out, y, z], 0.65, 0.056, 0.042) });
  mouth(pen, body, skin, [[0.104, 0.605], [0.117, 0.605], [0.234, 0.603], [0.285, 0.6015], [0.301, 0.65], [0.315, 0.683], [0.1475, 0.683]], { ...grille, folds: [0.231], dark: [0, 1, 2], bars: [[0.632, HALF, DULL, 0.004], [0.658, HALF, DULL, 0.004]] });
  mouth(pen, body, skin, [[-0.1, 0.365], [0.58, 0.365], [0.6, 0.5], [-0.1, 0.5]], { back: (z) => skin(z, 0.44) - 0.07, folds: [0.33], bars: [[0.41, THICK], [0.455, THICK]] });
  socket(pen, body, HEAD, round(0.715, 0.44, 0.042, 0.046, 12), { deep: 0.012, wide: 0.007 });
}

// docs/handover/arena.md. Two doors, two seats, and behind the cabin an open bed whose tailgate folds down.
const ARENA = {
  bowls: [[2.0, 0.655, 0.56, 0.17, 0.05, 1], [2.04, 0.44, 0.715, 0.033, 0.036, 1.2, true]],
  len: 4.455, wide: 1.69, r: 0.3015, tyre: 0.185, axles: [1.3845, -1.2155], track: [0.7125, 0.7125],
  seat: -0.02, seatZ: 0.35, belt: [[-2.1, 0.942], [-0.36, 0.942], [-0.24, 0.938], [-0.108, 0.932], [0.74, 0.92], [0.9, 0.905]],
  width: [[-2.2, 0.7], [-2.16, 0.765], [-2.1, 0.803], [-2.0, 0.825], [-1.8, 0.84], [-1.5, 0.845], [1.3845, 0.843], [1.6, 0.838], [1.7, 0.828], [1.8, 0.808], [1.9, 0.782], [2.0, 0.745], [2.1, 0.69]],
  lean: [[0.29, 0.94], [0.35, 0.955], [0.47, 0.99], [0.56, 1], [0.74, 1], [0.77, 0.995], [0.82, 0.982], [0.88, 0.96], [0.93, 0.928], [0.975, 0.9], [1.09, 0.858], [1.2, 0.805], [1.3, 0.733], [1.366, 0.655], [1.4, 0.61]],
  tilt: 0, bow: 2.3, vault: true, pinch: () => 0,
  ribbon: [
    // the nose, and beside it the head lamps
    [2.186, 0.605, 2.158, 0.6, 0.335, 0.7, 1.8, 0.605, 2.02, 0.6, 0.77, 2],
    [2.184, 0.65, 2.15, 0.652, 0.33, 0.7, 1.787, 0.632, 2.0, 0.655, 0.768, 0],
    [2.165, 0.703, 2.118, 0.702, 0.43, 0.72, 1.784, 0.655, 1.955, 0.728, 0.74, 1],
    // the bonnet
    [2.115, 0.753, 2.035, 0.738, 0.55, 0.75, 1.775, 0.722, 1.9, 0.752, 0.735, 0],
    [2.0, 0.8, 1.92, 0.768, 0.64, 0.8, 1.71, 0.77, 1.81, 0.775, 0.745, 1],
    [1.8, 0.847, 1.73, 0.812, 0.675, 0.82, 1.6, 0.8, 0],
    [1.5, 0.896, 1.43, 0.865, 0.7, 0.84, 1.36, 0.838, 1],
    [1.17, 0.942, 1.06, 0.913, 0.712, 0.85, 0.98, 0.882, 1],
    // the windscreen and its pillars
    [1.1, 0.945, 0.98, 0.928, 0.712, 0.85, 0.9, 0.905, 0.94, 0.925, 0.748, 2],
    [0.94, 1.04, 0.835, 1.02, 0.682, 0.85, 0.795, 1.013, 0, 0],
    [0.75, 1.15, 0.65, 1.142, 0.63, 0.85, 0.61, 1.142, 1],
    [0.57, 1.253, 0.48, 1.249, 0.58, 0.85, 0.44, 1.249, 0, 0],
    [0.43, 1.332, 0.36, 1.322, 0.54, 0.85, 0.32, 1.312, 2],
    // the roof
    [0.33, 1.373, 0.28, 1.352, 0.512, 0.84, 0.2, 1.343, 0],
    [0.1, 1.403, 0.09, 1.379, 0.5, 0.84, 0.05, 1.36, 0],
    [-0.245, 1.418, -0.245, 1.392, 0.495, 0.84, -0.245, 1.366, 1],
    [-0.395, 1.42, -0.395, 1.394, 0.495, 0.84, -0.395, 1.366, 0],
    // the back of the cabin: its window stands upright, and the sides run on behind it down to the edge of the bed
    [-0.43, 1.408, -0.43, 1.376, 0.512, 0.86, -0.43, 1.35, 2],
    [-0.455, 1.305, -0.455, 1.285, 0.545, 0.86, -0.462, 1.27, 0],
    [-0.483, 1.205, -0.483, 1.185, 0.578, 0.86, -0.492, 1.17, 0],
    [-0.51, 1.105, -0.51, 1.088, 0.61, 0.86, -0.528, 1.08, 0],
    [-0.54, 1.0, -0.54, 1.0, 0.637, 0.86, -0.572, 1.012, 2],
    [-0.545, 0.982, -0.545, 0.975, 0.66, 0.86, -0.61, 0.99, 1],
    // the edges of the bed, up to the tailgate
    [-0.6, 0.98, -0.6, 0.98, 0.66, 0.86, -0.665, 0.982, 0],
    [-1.2, 0.975, -1.2, 0.975, 0.66, 0.86, -1.2, 0.973, 0],
    [-2.07, 0.975, -2.07, 0.975, 0.655, 0.86, -2.02, 0.97, 2],
    // the tailgate, and beside it the tail lamps
    [-2.12, 0.972, -2.12, 0.972, 0.652, 0.86, -2.055, 0.952, -2.1, 0.965, 0.735, 0],
    [-2.148, 0.935, -2.146, 0.935, 0.65, 0.86, -2.07, 0.925, -2.13, 0.932, 0.752, 0],
    [-2.162, 0.9, -2.158, 0.9, 0.648, 0.86, -2.08, 0.9, -2.142, 0.9, 0.765, 1],
    [-2.166, 0.76, -2.162, 0.76, 0.645, 0.86, -2.08, 0.76, -2.146, 0.76, 0.785, 0],
    [-2.167, 0.625, -2.163, 0.625, 0.643, 0.86, -2.08, 0.625, -2.146, 0.625, 0.785, 1],
    [-2.168, 0.605, -2.164, 0.605, 0.643, 0.86, -2.07, 0.605, -2.146, 0.605, 0.785, 2],
  ],
  rows: { begin: 1.1, foot: 1.1, top: 0.43, head: -0.245, rear: -0.395, high: -0.43, low: -0.54 }, whole: true, calm: true, coupe: true,
  bed: { from: -0.545, to: -2.07, floor: 0.59, boxes: 0.56, high: 0.7 },
  bends: [0.4, 0.47, 0.74, 0.82, 0.88], wing: [0.74, 0.82], pillar: [0.99, 1.05, 1.18, 1.28], waist: [[0.86, 1.2, 0.5, -0.3, -1.2155, -1.8], [1.142, -0.2]], splits: [[1.3845], [-1.75]],
  round: [[0.74, -1.5, -1.75, -1.95], [0.82, -1.5, -1.75, -1.95], [0.88, -1.5, -1.75, -1.95]],
  tip: 1,
  // The first two are the gaps of the door. The third is no gap: only there the side is put together, and "behind" the last window too.
  doors: [
    [[0.9, 0.905], [0.922, 0.865], [0.936, 0.8], [0.943, 0.7], [0.943, 0.55], [0.938, 0.43], [0.93, 0.37], [0.918, 0.335]],
    [[-0.172, 0.935], [-0.158, 0.85], [-0.15, 0.76], [-0.148, 0.66], [-0.15, 0.55], [-0.155, 0.45], [-0.163, 0.37], [-0.17, 0.335]],
    [[-0.36, 0.942], [-0.36, 0.8], [-0.36, 0.6], [-0.36, 0.45], [-0.36, 0.335]],
  ],
  behind: [[-0.36, 0.942], [-0.38, 1.05], [-0.387, 1.18], [-0.39, 1.28]], sill: [[-0.17, 0.265]],
  arches: [
    [[1.005, 0.265, 1], [1.01, 0.35, 0], [1.03, 0.44, 1], [1.07, 0.53, 0], [1.135, 0.607, 1], [1.21, 0.66, 0], [1.3, 0.692, 1], [1.3845, 0.7, 0], [1.48, 0.69, 1], [1.565, 0.658, 0], [1.645, 0.605, 1]],
    [[-0.862, 0.265, 1], [-0.864, 0.34, 0], [-0.88, 0.42, 1], [-0.92, 0.508, 0], [-0.98, 0.582, 1], [-1.06, 0.638, 0], [-1.14, 0.666, 1], [-1.2155, 0.675, 0], [-1.3, 0.666, 1], [-1.38, 0.64, 0], [-1.445, 0.605, 1]],
  ],
  joints: [[[1.72, 0.605, 0]], [[-1.75, 0.605, 0]]],
  opens: { bonnet: [[1.17, 3], [2.0, 4, true], [2.165]], lid: [[-2.168, 3], [-2.07]] }, shares: [[2.115, 0.2, 2 / 3]],
  windows: [
    [[0.74, 0.92, 2], [0.74, 0.985, 1], [0.6, 1.082, 0], [0.45, 1.178, 1], [0.32, 1.25, 0], [0.22, 1.29, 0], [0.1, 1.312, 1], [-0.188, 1.324, 2], [-0.108, 0.932, 2]],
    [[-0.202, 0.955, 2], [-0.264, 1.306, 2], [-0.328, 1.306, 1], [-0.342, 1.285, 2], [-0.332, 1.24, 0], [-0.3, 1.11, 1], [-0.272, 1.01, 0], [-0.25, 0.957, 2]],
  ],
  corner: [[0.9, 0.905], [0.82, 0.945, 0], [0.74, 0.985], [0.74, 0.92], [0.922, 0.865]], panes: [0.02, 0.012], shoulder: [[-0.4, 0.93]], rubber: [0.024, 0.017],
  lined: ([x, y, z]) => x < 1.02 && x > (y > 1.25 && Math.abs(z) < 0.56 ? -0.46 : -0.42) && y > (x > 0.7 ? 0.9 : 0.915),
  bumpers: [
    {
      end: 1, joined: true, zip: true, wheel: (y) => at([[0.27, 1.735], [0.36, 1.732], [0.45, 1.715], [0.53, 1.685], [0.6, 1.645]], y), hole: { z: 0.6, low: 0.365, high: 0.5, narrow: 0.02, own: true, mat: TRIM },
      bend: [[2.2275, 0, 1, 0, 0, 0, 2], [2.217, 0.33, 1, 0, 0, 0, 0], [2.15, 0.6, 0.96, 0, 0, 0.1, 1], [2.085, 0.69, 0.82, 0, 0, 0.3, 2], [2.01, 0.745, 0.6, 0, 0, 0.5, 0], [1.92, 0.785, 0.35, 0, 0, 0.8, 0], [1.82, 0.812, 0.15, 0, 0, 1, 1], [1.735, 0.828, 0.05, 0, 0, 1, 0], [1.645, 0.838, 0, 0, 0, 1, 2]],
      levels: [[[0.275, 0.27], 0.12, [0.045, 0.02], 2], [0.31, 0.065, [0.025, 0.012], 0], [0.365, 0.02, [0.01, 0.006], 1], [0.5, 0, 0, 2], [0.565, 0, 0, 1], [0.7, 0, 0, 2]],
    },
    {
      end: -1, joined: true, zip: true, ledge: 0.5, fade: true, wheel: (y) => at([[0.29, -1.575], [0.38, -1.565], [0.46, -1.54], [0.54, -1.495], [0.605, -1.445]], y),
      bend: [[-2.2275, 0, 1, 0, 0, 0, 2], [-2.224, 0.3, 1, 0, 0, 0, 0], [-2.208, 0.5, 0.96, 0, 0, 0.1, 1], [-2.165, 0.67, 0.82, 0, 0, 0.3, 2], [-2.115, 0.745, 0.6, 0, 0, 0.5, 0], [-2.04, 0.795, 0.35, 0, 0, 0.8, 0], [-1.93, 0.825, 0.15, 0, 0, 1, 1], [-1.75, 0.841, 0.05, 0, 0, 1, 0], [-1.445, 0.845, 0, 0, 0, 1, 2]],
      levels: [[[0.325, 0.29], 0.1, [0.04, 0.02], 2], [0.375, 0.04, [0.02, 0.01], 1], [0.46, 0, 0, 0], [[0.565, 0.55], 0, 0, 2], [0.7, 0, 0, 2]],
    },
  ],
  cabin: { wall: (x) => at(ARENA.belt, x) + 0.012, floor: [[-0.43, 0.32], [-0.36, 0.3], [0.2, 0.3], [0.88, 0.3]], shelf: [-0.38, 0.93], bench: [null, 0.92], dash: [0.6, 0.905], wheel: 0.86, hips: 0.55, head: 1.15, mirror: [0.4, 1.24] },
  skin: ({ row, flat, foot }, r, c) => {
    if (c <= flat) return r === foot ? TRIM : PAINT; // below the windscreen
    return r <= row(2.165) ? HEAD : r > row(-2.162) && r <= row(-2.167) ? TAIL : PAINT;
  },
  seams: ({ rows, rim, row, joints, arches }) => {
    const lens = row(2.165), lid = row(1.17), top = row(-2.07), lamp = row(-2.162), low = row(-2.167), end = rows.length - 1, k = (from, to) => rows.slice(from, to + 1).map((r) => r[3]);
    return [
      rows[0], rows[lens], k(0, lens), [rows[lens][4], rows[lens + 1][4], ...k(lens + 2, lid)], rows[lid].slice(0, 4), rim.slice(0, lens + 1), [rim[0], ...joints[0], arches[0].at(-1)], // bonnet, head lamps, and the front bumper
      k(top, end), rows[end], rim.slice(lamp, low + 1), rows[lamp].slice(3), rows[low].slice(3), [rim[end], ...joints[1], arches[1].at(-1)], // the tailgate, the tail lamps, and the rear bumper
    ];
  },
  cap: spokes({ r: 0.3015, count: 6, hub: 0.07, rim: 0.2, inner: [24, 36], outer: [10, 50], bolts: 0.052 }),
  outside: arenaOutside,
  small: arenaSmall,
};

function arenaOutside(pen, parts, { lay, plate, lump, mirrors }) {
  const { lod, near, on, black, body } = parts;
  if (lod === 2) {
    lay(1, HEAD, [[0.36, 0.605], [0.72, 0.605], [0.72, 0.69], [0.42, 0.7]], 0.018, [[0.1, 0.2], [0.6, 0.4], [0.6, 0.8], [0.1, 0.8]]);
    lay(1, TRIM, [[0, 0.37], [0.58, 0.37], [0.6, 0.5], [0, 0.5]], 0.012);
    lay(-1, TAIL, [[0.665, 0.63], [0.74, 0.63], [0.74, 0.89], [0.665, 0.89]], 0.026);
    return;
  }
  const out = near ? 0.004 : 0.01, { round, bent } = drawing(lay, out);
  if (near) arenaFront(pen, body, round);
  else lay(1, TRIM, [[0, 0.61], [0.285, 0.61], [0.315, 0.683], [0, 0.683]], 0.011); // the grille between the lamps
  // The indicators sit in the inner ends of the lamps
  bent(1, BLINK, [[0.365, 0.612], [0.42, 0.612], [0.45, 0.688], [0.41, 0.688]], [], near ? [0.652] : [], near ? 0.006 : 0.014);
  plate(1, near ? 2.231 : 2.232, 0.44, 0.055);
  // The back: two round lamps and two small ones in each tail lamp, the frame on the tailgate with its handle, and the plate on the bumper
  bent(-1, BLINK, near ? round(0.712, 0.842, 0.043, 0.04, 12) : [[0.675, 0.81], [0.745, 0.81], [0.745, 0.875], [0.675, 0.875]], near ? [0.69] : [], [], near ? 0.007 : 0.014);
  if (near) {
    bent(-1, CLEAR, round(0.712, 0.775, 0.036, 0.016, 10), [0.69], [0.76], 0.007);
    bent(-1, STOP, round(0.712, 0.705, 0.043, 0.04, 12), [0.69], [], 0.007);
    for (const [a, b, c, d] of [[0, 0.707, 0.52, 0.713], [0.145, 0.867, 0.52, 0.873]]) bent(-1, TRIM, [[a, b], [c, b], [c, d], [a, d]], [0.215, 0.43], [], 0.004);
    bent(-1, TRIM, [[0.514, 0.713], [0.52, 0.713], [0.52, 0.867], [0.514, 0.867]], [], [0.76], 0.004);
    bent(-1, TRIM, [[0, 0.742], [0.012, 0.742], [0.151, 0.873], [0.139, 0.873], [0, 0.752]], [], [0.76], 0.004);
    bent(-1, TRIM, [[0, 0.832], [0.045, 0.832], [0.075, 0.862], [0.075, 0.892], [0, 0.892]], [], [], 0.008);
  } else bent(-1, TRIM, [[0, 0.832], [0.075, 0.862], [0.075, 0.892], [0, 0.892]], [], [], 0.012);
  plate(-1, near ? 2.234 : 2.236, 0.475, 0.055);
  if (near) pen.box(STOP, -0.442, -0.42, 1.362, 1.384, -0.13, 0.13, 'xyYzZ');
  // The strip along the door in the colour of the car, the indicator on the wing, and the handle
  if (near) {
    lump(BLINK, Array.from({ length: 10 }, (_, i) => [1.065 + Math.cos((i / 5) * Math.PI) * 0.046, 0.76 + Math.sin((i / 5) * Math.PI) * 0.023]), 0.006);
    flaps(pen, { on, body, black }, lump, [[0.012, 0.806]], 0.1);
  }
  mirrors(0.8, [[0.6, 1.0, 0.055, 0.06], [0.63, 1.0, 0.062, 0.07], [0.73, 0.997, 0.056, 0.062], [0.81, 0.985, 0.032, 0.038]], [[0.8, 0.94, 0.7], [0.75, 0.96, 0.76]], PAINT, 0.045, 0.2, TRIM);
}
function arenaSmall(pen, parts) {
  wipers(pen, parts, [0.72, -0.04], [0.04, 0.76], 0.5);
  petrol(pen, parts, rounded(-1.83, -1.67, 0.72, 0.87, 0.03), [-1.75, 0.795], 0.075, 1, 0.03);
  pen.tube(CHROME, [-2.05, 0.29, 0.45], [-2.2, 0.29, 0.45], 0.024, 0.024, 8);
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
  pen.face(PLATE, [[x, y - h, z + e * w], [x, y - h, z - e * w], [x, y + h, z - e * w], [x, y + h, z + e * w]], [e, 0, 0]);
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
// White, blue, bronze and blue-green are colours that the photos show on old Sagas. The numbers and how common they are: estimates.
const SAGA_COLORS = [[WHITE_CAR, 40], [0x2f6284, 20], [0x5c5346, 20], [0x3a585c, 20]];
// The first Wira was black. Silver, blue and dark blue are colours that photos show on others. The numbers and how common they are: estimates.
const WIRA_COLORS = [[BLACK, 30], [SILVER, 30], [0x24508c, 20], [0x1c2744, 20]];
// The first Myvi was red. Silver, black, orange and gold are others of the seven colours of 2005. The numbers and how common they are: estimates.
const MYVI_COLORS = [[0xa3171d, 30], [SILVER, 30], [BLACK, 15], [0xd0691f, 10], [0xb8a178, 15]];
// Silver, grey, white, red and blue: estimates.
const BEZZA_COLORS = [[WHITE_CAR, 30], [SILVER, 30], [GREY, 20], [0x1f4d8a, 10], [0x7d1a1e, 10]];
// Those of the Standard G: midnight blue, ebony black, glittering silver, cherry blossom, lemongrass green and ivory white
const AXIA_COLORS = [[WHITE_CAR, 30], [SILVER, 25], [0x1b2a4a, 15], [BLACK, 15], [0x8a2f4f, 7], [0x9aa53a, 8]];
// The colours of 2007: ivory white, glittering silver, passion red, pearl jade, tropical green, and from September on ebony black and sapphire blue. The numbers and how common they are: estimates.
const VIVA_COLORS = [[WHITE_CAR, 25], [SILVER, 30], [0xa3201f, 12], [0x9fb5a6, 8], [0x3f7f4c, 7], [BLACK, 10], [0x24508c, 8]];
// Orange and silver are colours that the maker named in 2007. The others, the numbers and how common they are: estimates.
const GEN2_COLORS = [[SILVER, 35], [BLACK, 15], [0x9b2a22, 15], [0x24508c, 10], [0x5d6266, 15], [WHITE_CAR, 10]];
const KENARI_COLORS = [[SILVER, 30], [0x8d1f24, 15], [0xb9a273, 15], [WHITE_CAR, 15], [0x2f4a78, 15], [BLACK, 10]];
const NEO_COLORS = [[0x9c1f22, 25], [0xc4561f, 15], [SILVER, 20], [WHITE_CAR, 15], [0x24407e, 15], [BLACK, 10]];
const ARENA_COLORS = [[WHITE_CAR, 30], [SILVER, 30], [0x9c1f22, 15], [0x1f3f86, 15], [0x17191c, 10]];
const RUSA_COLORS = [[WHITE_CAR, 25], [SILVER, 25], [0x2f5a4a, 15], [0x8d1f24, 15], [0xb9a273, 20]];
const INSPIRA_COLORS = [[SILVER, 25], [0x7d1a24, 25], [WHITE_CAR, 25], [BLACK, 15], [0x5a4a40, 5], [0x6b6e70, 5]];
const WAJA_COLORS = [[SILVER, 40], [BLACK, 15], [0x7a2a26, 10], [0x2b4468, 15], [0x8c8672, 10], [WHITE_CAR, 10]];
const SAVVY_COLORS = [[SILVER, 30], [WHITE_CAR, 20], [0xd0691f, 15], [BLACK, 10], [0x24508c, 10], [0x9b2a22, 15]];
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

// These are plain paint, without metal in it. Every other colour is metallic.
export const SOLID = new Set([WHITE_CAR, 0x9b2a22, 0xa3201f, 0x9e2a27, 0x2a5796, 0x2b4f86, 0xc9a227, 0x2f8f52, 0xc9406f]);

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
  myvi: model('myvi', MYVI, 1.55, { ...sitting(MYVI, 1.25), make: (pen, lod) => known(pen, MYVI, lod), colors: MYVI_COLORS }),
  waja: model('waja', WAJA, 1.42, { ...sitting(WAJA, 1.16), make: (pen, lod) => known(pen, WAJA, lod), colors: WAJA_COLORS }),
  inspira: model('inspira', INSPIRA, 1.49, { ...sitting(INSPIRA, 1.2), make: (pen, lod) => known(pen, INSPIRA, lod), colors: INSPIRA_COLORS }),
  kenari: model('kenari', KENARI, 1.657, { ...sitting(KENARI, 1.25), make: (pen, lod) => known(pen, KENARI, lod), colors: KENARI_COLORS }),
  neo: model('neo', NEO, 1.42, { ...sitting(NEO, 1.13), make: (pen, lod) => known(pen, NEO, lod), colors: NEO_COLORS }),
  rusa: model('rusa', RUSA, 1.845, { ...sitting(RUSA, 1.46), make: (pen, lod) => known(pen, RUSA, lod), colors: RUSA_COLORS }),
  arena: model('arena', ARENA, 1.42, { ...sitting(ARENA, 1.15), make: (pen, lod) => known(pen, ARENA, lod), colors: ARENA_COLORS }),
  gen2: model('gen2', GEN2, 1.435, { ...sitting(GEN2, 1.13), make: (pen, lod) => known(pen, GEN2, lod), colors: GEN2_COLORS }),
  savvy: model('savvy', SAVVY, 1.48, { ...sitting(SAVVY, 1.18), make: (pen, lod) => known(pen, SAVVY, lod), colors: SAVVY_COLORS }),
  viva: model('viva', VIVA, 1.53, { ...sitting(VIVA, 1.2), make: (pen, lod) => known(pen, VIVA, lod), colors: VIVA_COLORS }),
  axia: model('axia', AXIA, 1.51, { ...sitting(AXIA, 1.23), make: (pen, lod) => known(pen, AXIA, lod), colors: AXIA_COLORS }),
  bezza: model('bezza', BEZZA, 1.525, { ...sitting(BEZZA, 1.23), make: (pen, lod) => known(pen, BEZZA, lod), colors: BEZZA_COLORS }),
  wira: model('wira', WIRA, 1.385, { ...sitting(WIRA, 1.13), make: (pen, lod) => known(pen, WIRA, lod), colors: WIRA_COLORS }),
  saga: model('saga', SAGA, 1.36, { ...sitting(SAGA, 1.12), make: (pen, lod) => known(pen, SAGA, lod), colors: SAGA_COLORS }),
  kancil: model('kancil', KANCIL, 1.42, { ...sitting(KANCIL, 1.17), make: (pen, lod) => known(pen, KANCIL, lod), colors: KANCIL_COLORS }),
};

export const MODEL_IDS = Object.keys(MODELS);
// The tables of the cars whose doors, windows and lids can move, see carparts.js.
export const KNOWN = { kancil: KANCIL, saga: SAGA, wira: WIRA, myvi: MYVI, bezza: BEZZA, axia: AXIA, viva: VIVA, savvy: SAVVY, gen2: GEN2, waja: WAJA, inspira: INSPIRA, kenari: KENARI, neo: NEO, rusa: RUSA, arena: ARENA };
// What carparts.js needs to build what lies behind doors and lids
export { PAINT, TYRE, TRIM, INSIDE, SEAT, RIM, CHROME, GLOSSY, GLASS, FINS, PART, LINING, add, sub, cross, dot, unit, mix, mix3, at, spread, cut, backwards };
export { BLINK, DEEP, MATT, PLATE, SAGA_HANDLES, SAGA_MIRRORS, SHADED, SOOT, clamp01, eased, sagaPanel, soft }; // for sagaparts.js, sagacabin.js and sagaskin.js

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

// Functions the paint needs; goes above the main part of the shader, below CAR_TOP or PLAIN_TOP of carshine.js.
export const CAR_GLSL = /* glsl */ `
const int WORDS[17] = int[17](${[...'TUBELESS RADIAL  '].map(G).join(', ')});
const int FONT[${bits.length}] = int[${bits.length}](${bits.join(', ')});
// Dust of the road on the paint: how much at this height, 1 right at the road, and the colour of the paint with so much of it.
float dustAt(float y) { return 1.0 - smoothstep(0.2, 0.66, y); }
vec3 dusty(vec3 paint, float dust) { return mix(paint, vec3(0.13, 0.105, 0.08), dust * 0.32); }
// 1 where the letter has a dot. q: place in the letter, 0 to 1 from the bottom left.
float letter(int c, vec2 q) {
  if (c < 0 || q.x < 0.0 || q.x >= 1.0 || q.y < 0.0 || q.y >= 1.0) return 0.0;
  ivec2 i = ivec2(int(q.x * 5.0), 4 - int(q.y * 5.0));
  return float((FONT[c] >> (i.y * 5 + i.x)) & 1);
}
// How bright the rubber is. q: the place from the axle, 1 is the radius.
float tyre(vec3 q) {
  float far = length(q.xy), way = atan(q.y, q.x) * 0.15915, w = fwidth(far) + 0.001;
  if (far > 0.94) {
    // The tread: three grooves around it, and cuts across that lie differently on both sides.
    float side = abs(q.z - floor(q.z / 0.16 + 0.5) * 0.16), wz = fwidth(q.z) + 0.001;
    float around = far > 0.985 ? 1.0 - smoothstep(0.018, 0.018 + wz, side) : 0.0;
    float turn = (atan(q.y, q.x) + q.z * 0.7) * 11.459, ws = length(vec2(dFdx(q.x), dFdy(q.x))) * 12.0 + length(vec2(dFdx(q.y), dFdy(q.y))) * 12.0;
    float cut = 1.0 - smoothstep(0.1, 0.1 + ws + 0.01, abs(fract(turn + 0.5 * step(0.0, q.z)) - 0.5));
    return mix(1.15 - 0.75 * max(around, cut), 0.85, smoothstep(0.3, 1.0, max(ws, wz * 20.0)));
  }
  // The wall: fine rings, and raised letters two times around.
  float ring = once(far, 0.905, 0.915, w) + once(far, 0.735, 0.745, w) - once(far, 0.915, 0.925, w) * 0.7;
  float text = (q.z > 0.0 ? -way : way) * 2.0 + 0.25;
  float x = (fract(text) - 0.5) * 34.0 + 8.0;
  int k = int(floor(x));
  float ink = k < 0 || k > 14 ? 0.0 : letter(WORDS[k], vec2(fract(x) * 1.2, (far - 0.79) / 0.07));
  return 1.0 + (ring * 0.7 + ink * 1.1) * (1.0 - smoothstep(0.012, 0.03, w));
}
float pick(float seed, float k, float n) { return floor(hash(vec3(seed, k, 4.7)) * n * 0.999); }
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

// The distance to the gap is counted from this number at the edges of doors and lids, see lined() in carparts.js.
export const EDGE = -20;

// state: GLSL for (brake 0..1, indicator -1 0 1, lamps 0..1, number of the car). metallic: GLSL for 1 where the paint is metallic, else 0.
// What shines is only named here, carLight() in carshine.js does the rest.
// skin: GLSL for the place on the car in metres. For what turns with a wheel it is the place from its axle, and 1 is the radius of the wheel.
export const carPaint = (state, metallic, skin) => `
{
  int k = int(vInfo.x + 0.5);
  if (k >= ${K.paint}) {
    vec4 car = ${state};
    car.w = floor(car.w + 0.5); // whole again: tiny errors on the way here would give every dot another letter or another shirt
    vec3 base = lin(vPaint.rgb);
    diffuseColor.rgb = base;
    float dark = max(uNight, 0.0);
    if (k == ${K.paint}) {
      // Clear coat, the gaps of doors and bonnet, road dust low down. The edge of what opens begins darker than the gap, because the sun may shine straight on it, and all
      // of it is dark where one looks along it: else single light dots of it are seen through the gap when all is shut.
      bool edge = vM.x < ${EDGE / 2}.0;
      float fw = fwidth(vM.x) + 1e-4;
      float gap = (1.0 - smoothstep(0.0035, 0.0035 + fw, edge ? vM.x - (${EDGE}.0) : abs(vM.x))) * clamp(0.012 / fw, 0.0, 1.0);
      if (edge) gap = max(gap, 1.0 - smoothstep(0.1, 0.3, abs(dot(normalize(vNormal), normalize(vViewPosition)))));
      float dust = dustAt(vM.y);
      diffuseColor.rgb = dusty(base, dust) * (1.0 - gap * (edge ? 0.97 : vM.x < 0.0 ? 0.93 : 0.82));
      coat = (1.0 - dust * 0.45) * (1.0 - gap);
      flake = ${metallic} * vInfo.w / 255.0 * (1.0 - gap);
    } else if (k == ${K.head}) {
      // What lies behind the covers, reflector and bulb, is worked out in lampInside().
      diffuseColor.rgb = base;
      coat = 1.0;
      lens = 1.0;
      burn = vec3(1.0, 0.94, 0.82) * car.z * (0.12 + 1.6 * dark);
    } else if (k == ${K.clear}) {
      diffuseColor.rgb = base;
      coat = 1.0;
      lens = 1.0;
    } else if (k == ${K.tail} || k == ${K.stop}) {
      coat = 1.0;
      lens = 1.0;
      diffuseColor.rgb = base;
      float run = k == ${K.tail} ? car.z * (0.06 + 0.55 * dark) : 0.0;
      burn = vec3(1.0, 0.045, 0.02) * (run + car.x * 1.9);
    } else if (k == ${K.left} || k == ${K.right}) {
      coat = 1.0;
      lens = 1.0;
      diffuseColor.rgb = base;
      float on = step(0.5, car.y * (k == ${K.left} ? -1.0 : 1.0)) * step(fract(uTime * 1.5), 0.5);
      burn = vec3(1.0, 0.46, 0.02) * on * 2.4;
    } else if (k == ${K.plate}) {
      // Blank: the owner wants neither words nor numbers on the plates.
      diffuseColor.rgb = base;
      glow += diffuseColor.rgb * car.z * dark * 0.25;
      coat = 0.4;
    } else if (k == ${K.dark}) {
      diffuseColor.rgb = base * 0.6;
      coat = vPaint.r < 0.1 ? 0.5 : 1.0;
    } else if (k == ${K.tyre}) {
      diffuseColor.rgb = base * tyre(${skin});
      gloss = 0.05;
    } else if (k == ${K.metal}) {
      mirror = 0.8;
    } else if (k == ${K.steel}) {
      // Silver over steel: it mirrors softly, and it is darker down in the ring and at the slots, where little light gets in.
      float rr = length(${skin}.xy), deep = smoothstep(0.62, 0.575, rr) * smoothstep(0.46, 0.53, rr);
      diffuseColor.rgb = base * (1.0 - 0.3 * deep);
      mirror = 0.8;
      flake = 0.3;
    } else if (k == ${K.trim}) {
      gloss = 0.07;
    } else if (k == ${K.deep}) {
      // Paint there (own) is as dark as the paint around it, with its metal and its dust, but without its clear coat: on an edge of a few millimetres the sun in the coat would be a row of white dots.
      float left = 1.0 - clamp(vM.x, 0.0, 1.0), own = vInfo.w / 255.0;
      diffuseColor.rgb = dusty(base, dustAt(${skin}.y) * own) * left * (1.0 - 0.2 * own);
      gloss = 0.07 * left;
      flake = ${metallic} * own;
    } else if (k == ${K.cast} || k == ${K.vinyl} || k == ${K.weave}) {
      // In the cabin and under the bonnet. What lies there carries its shade itself, as in the openings above: vM.x, 0 in the light to 1 where none gets in.
      vec3 q = ${skin};
      float left = 1.0 - clamp(vM.x, 0.0, 1.0), near = 1.0 - smoothstep(0.0008, 0.004, fwidth(q.x) + fwidth(q.y) + fwidth(q.z));
      float grain = (texture2D(uNoise, (q.xy + q.z * vec2(0.63, 0.41)) * (k == ${K.cast} ? 5.0 : 23.0)).r - 0.5) * near;
      if (k == ${K.cast}) {
        // Metal as it came out of the mould, or painted: black paint has a shine of its own
        diffuseColor.rgb = base * left * (1.0 + grain * 0.7);
        mirror = 0.42;
        coat = 0.3 * left * (1.0 - smoothstep(0.02, 0.1, base.g));
      } else if (k == ${K.vinyl}) {
        diffuseColor.rgb = base * left * (1.0 + grain * 0.25);
        coat = 0.05 * left;
      } else {
        // Cloth: a fine weave, and a darker line every 21 mm along the car
        float line = smoothstep(0.4, 0.5, abs(fract(q.z / 0.021) - 0.5)) * (1.0 - smoothstep(0.003, 0.009, fwidth(q.z)));
        diffuseColor.rgb = base * left * (1.0 + grain * 0.9) * (1.0 - 0.3 * line);
      }
    } else if (k == ${K.fins}) {
      // A radiator: flat tubes across the car, 9 mm from one to the next, and between them thin sheet that runs up and down. From further away one only sees the tubes, then an even grey.
      vec2 q = vM / vec2(0.0032, 0.009), w = fwidth(q);
      float up = fract(q.y), wave = abs(up - 0.5) * 2.0, tube = smoothstep(0.62 - w.y, 0.62 + w.y, wave);
      float sheet = smoothstep(0.25, 0.75, abs(fract(q.x + wave * 0.5) - 0.5) * 2.0);
      sheet = mix(sheet, 0.5, smoothstep(0.15, 0.5, w.x));
      tube = mix(tube, 0.38, smoothstep(0.25, 0.7, w.y));
      diffuseColor.rgb = base * mix(0.18 + 0.24 * sheet, 0.75, tube);
      gloss = 0.0;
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
      diffuseColor.rgb = base * mix(0.4, 1.0, dark); // by day little light gets into a bus
      glow += base * car.z * dark * 0.55;
      gloss = 0.0;
    } else if (k == ${K.lamp}) {
      glow += vec3(0.95, 0.97, 1.0) * car.z * dark * 0.9;
      gloss = 0.0;
    }
  }
}
`;

// For the vehicles of public transport, see src/transit/road/.
export { K, ball, driver, limb, seat, steeringWheel, trunk, wheel };
