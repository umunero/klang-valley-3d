// The shape of the avatar: one skin in one piece, made of tubes. Every corner knows two bones and how much it follows the second one,
// so the skin bends at shoulders, elbows, hips and knees without a seam. The numbers are those of the standing body, see rig.js.
// x is forward, y up, z to the right. A tube is a list of rings [x, y, z, a, b]: a is the radius along the front, b along the side.

import { B } from './rig.js';

export const FINE = 0, PLAIN = 1;
// What a corner is painted as. The colours of each draft are in avatar.js.
export const SLOT = { skin: 0, hair: 1, top: 2, bottom: 3, shoe: 4, sole: 5, trim: 6, bag: 7, dark: 8, accent: 9, top2: 10, light: 11 };
// Add this to a slot to say "the same colour, but the print goes round this part on its own": SLEEVE round an arm, COLLAR round the neck
// (a shirt has one print, but its cells must run round every part without a seam, see avatar.js)
export const SLEEVE = 12, COLLAR = 24;
const { skin: SKIN, hair: HAIR, top: TOP, bottom: BOTTOM, shoe: SHOE, sole: SOLE, trim: TRIM, bag: BAG, dark: DARK, accent: ACCENT, top2: TOP2 } = SLOT;

const PI = Math.PI;
const smooth01 = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// Which bones a point follows, along a chain of joints. u grows along the chain; cuts say where the joints are, half how far each reaches.
function chain(bones, cuts, half) {
  return (u) => {
    let i = 0;
    while (i < cuts.length && u > cuts[i] + half[i]) i++;
    if (i < cuts.length && u > cuts[i] - half[i]) return [bones[i], bones[i + 1], smooth01((u - (cuts[i] - half[i])) / (2 * half[i]))];
    return [bones[i], bones[i], 0];
  };
}
const down = (f) => (x, y) => f(-y);
const along = (f) => (x) => f(x);
const LEG = (k) => down(chain([B.hips, B[`thigh${k}`], B[`shin${k}`], B[`foot${k}`]], [-0.95, -0.49, -0.085], [0.05, 0.07, 0.045]));
const ARM = (k) => down(chain([B[`uarm${k}`], B[`farm${k}`], B[`hand${k}`]], [-1.105, -0.855], [0.07, 0.04]));
const TORSO = down(chain([B.head, B.chest, B.spine, B.hips], [-1.53, -1.22, -1.02], [0.05, 0.08, 0.08]));
const NECK = down(chain([B.head, B.chest], [-1.5], [0.05]));
const FOOT = (k) => along(chain([B[`foot${k}`], B[`toe${k}`]], [0.135], [0.035]));
const bone = (b) => () => [b, b, 0];

// A table of numbers by height, with the numbers in between worked out.
function at(table, y) {
  if (y <= table[0][0]) return table[0].slice(1);
  for (let i = 1; i < table.length; i++) {
    if (y <= table[i][0]) {
      const [y0, y1] = [table[i - 1][0], table[i][0]], t = (y - y0) / (y1 - y0);
      return table[i].slice(1).map((v, k) => lerp(table[i - 1][k + 1], v, t));
    }
  }
  return table.at(-1).slice(1);
}

class Mesh {
  constructor(level) {
    this.level = level;
    this.pos = [];
    this.nor = [];
    this.skin = [];
    this.idx = [];
  }

  // path: rings [x, y, z, a, b]. skin: [bone, other bone, share] or a function of the middle of a ring (and of the corner: x, y, z, px, py, pz). window: half the angle of a hole in
  // front that follows the rings (a face in a scarf). dent: how far to sink the tube into what is under it at an angle and height (a face
  // in a scarf, with soft edges). floor: how low the tube goes at every angle (a hair line). soft: [x, y, z, share]: the shading leans towards that
  // direction (what the tube lies on, like lips on a face), so that no edge of light shows where the tube meets it.
  tube(path, { sides = 12, slot = SKIN, skin = bone(B.hips), ref, round = 1, fine = false, caps = 'both', thin = true, window = null, floor = null, closed = false, dent = null, soft = null } = {}) {
    const plain = this.level === PLAIN;
    if (plain && fine) return;
    let pts = path, n;
    if (plain) {
      sides = Math.max(5, Math.round(sides * 0.55));
      if (thin && pts.length > 5) pts = pts.filter((_, i) => i === 0 || i === pts.length - 1 || i % 2 === 1);
    }
    n = pts.length;
    const wide = plain ? 1 / Math.sqrt(Math.sin((2 * PI) / sides) / ((2 * PI) / sides)) : 1;
    const base = this.pos.length / 3, first = this.idx.length;
    const weight = typeof skin === 'function' ? skin : () => skin;
    const frames = [];
    let px = 0, py = 0, pz = 0;
    for (let i = 0; i < n; i++) {
      const q = pts[Math.min(n - 1, i + 1)], o = pts[Math.max(0, i - 1)];
      let tx = q[0] - o[0], ty = q[1] - o[1], tz = q[2] - o[2];
      const l = Math.hypot(tx, ty, tz) || 1;
      tx /= l; ty /= l; tz /= l;
      // The first U comes from ref, the others are carried along the path without a twist
      let r = i ? [px, py, pz] : ref;
      if (!r) r = Math.abs(ty) >= Math.abs(tx) && Math.abs(ty) >= Math.abs(tz) ? [1, 0, 0] : [0, 1, 0];
      const d = r[0] * tx + r[1] * ty + r[2] * tz;
      let ux = r[0] - d * tx, uy = r[1] - d * ty, uz = r[2] - d * tz;
      const ul = Math.hypot(ux, uy, uz);
      if (ul < 1e-4) [ux, uy, uz] = Math.abs(tx) < 0.9 ? [1 - tx * tx, -tx * ty, -tx * tz] : [-ty * tx, 1 - ty * ty, -ty * tz];
      const ul2 = Math.hypot(ux, uy, uz) || 1;
      ux /= ul2; uy /= ul2; uz /= ul2;
      [px, py, pz] = [ux, uy, uz];
      // V = T x U
      frames.push([tx, ty, tz, ux, uy, uz, ty * uz - tz * uy, tz * ux - tx * uz, tx * uy - ty * ux]);
    }
    const out = []; // which way each corner looks away from the middle of its ring (for corners that end up on no face that has an area)
    for (let i = 0; i < n; i++) {
      const [x, y, z, a0, b0] = pts[i], [, , , ux, uy, uz, vx, vy, vz] = frames[i];
      const hole = window ? window(y) : 0;
      for (let j = 0; j < sides; j++) {
        let th = (j / sides) * 2 * PI;
        if (th > PI) th -= 2 * PI;
        if (hole > 0 && Math.abs(th) < hole) th = th < 0 ? -hole : hole;
        let c = Math.cos(th), s = Math.sin(th);
        if (round !== 1) [c, s] = [Math.sign(c) * Math.abs(c) ** round, Math.sign(s) * Math.abs(s) ** round];
        const inset = dent ? dent(th, y) : 0, a = a0 * wide - inset, b = b0 * wide - inset;
        let px = x + ux * a * c + vx * b * s, py = y + uy * a * c + vy * b * s, pz = z + uz * a * c + vz * b * s;
        if (floor) {
          const f = floor(th);
          if (y < f) {
            // Higher up the tube, the same way round
            let k = i;
            while (k < n - 1 && pts[k + 1][1] < f) k++;
            const [x1, y1, z1, a1, b1] = pts[k], [x2, y2, z2, a2, b2] = pts[Math.min(n - 1, k + 1)], t = y2 > y1 ? Math.min(1, Math.max(0, (f - y1) / (y2 - y1))) : 0;
            const aa = lerp(a1, a2, t) * wide, bb = lerp(b1, b2, t) * wide;
            px = lerp(x1, x2, t) + ux * aa * c + vx * bb * s;
            py = f;
            pz = lerp(z1, z2, t) + uz * aa * c + vz * bb * s;
          }
        }
        const w = weight(x, y, z, px, py, pz); // the middle of the ring, then the corner
        this.pos.push(px, py, pz);
        this.nor.push(0, 0, 0);
        this.skin.push(w[0], w[1], Math.round(w[2] * 255), slot);
        out.push(ux * c + vx * s, uy * c + vy * s, uz * c + vz * s);
      }
    }
    // Faces
    const rings = closed ? n : n - 1;
    for (let i = 0; i < rings; i++) {
      const i1 = (i + 1) % n;
      const h0 = window ? window(pts[i][1]) : 0, h1 = window ? window(pts[i1][1]) : 0;
      for (let j = 0; j < sides; j++) {
        const j1 = (j + 1) % sides;
        if (window) {
          let m = ((j + 0.5) / sides) * 2 * PI;
          if (m > PI) m -= 2 * PI;
          if (Math.abs(m) < (h0 + h1) / 2) continue;
        }
        const A = base + i * sides + j, Bq = base + i * sides + j1, C = base + i1 * sides + j, D = base + i1 * sides + j1;
        this.face(A, Bq, C);
        this.face(Bq, D, C);
      }
    }
    // Flat lids on the ends
    if (!closed && caps !== 'none') {
      for (const [ring, flip] of [[0, true], [n - 1, false]]) {
        if ((caps === 'start' && ring) || (caps === 'end' && !ring)) continue;
        const [x, y, z] = pts[ring], f = frames[ring], m = this.pos.length / 3, w = weight(x, y, z);
        const nx = (flip ? -1 : 1) * f[0], ny = (flip ? -1 : 1) * f[1], nz = (flip ? -1 : 1) * f[2];
        this.pos.push(x, y, z);
        this.nor.push(nx, ny, nz);
        this.skin.push(w[0], w[1], Math.round(w[2] * 255), slot);
        for (let j = 0; j < sides; j++) {
          const v = (base + ring * sides + j) * 3;
          this.pos.push(this.pos[v], this.pos[v + 1], this.pos[v + 2]);
          this.nor.push(nx, ny, nz);
          this.skin.push(w[0], w[1], Math.round(w[2] * 255), slot);
        }
        for (let j = 0; j < sides; j++) {
          const j1 = (j + 1) % sides;
          if (flip) this.idx.push(m, m + 1 + j1, m + 1 + j);
          else this.idx.push(m, m + 1 + j, m + 1 + j1);
        }
      }
    }
    // Smooth directions, from the faces around each corner (not for the lids: they have their own)
    const { pos, nor, idx } = this;
    for (let f = first; f < idx.length; f += 3) {
      const a = idx[f] * 3, b = idx[f + 1] * 3, c = idx[f + 2] * 3;
      if (idx[f] >= base + n * sides || idx[f + 1] >= base + n * sides || idx[f + 2] >= base + n * sides) continue;
      const e1 = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], e2 = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
      const nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
      for (const k of [a, b, c]) {
        nor[k] += nx;
        nor[k + 1] += ny;
        nor[k + 2] += nz;
      }
    }
    // (where a hem is pulled up onto a line, a whole row of corners has only faces without an area: they look outwards)
    for (let v = base; v < base + n * sides; v++) {
      const o = v * 3, k = (v - base) * 3;
      if (nor[o] * nor[o] + nor[o + 1] * nor[o + 1] + nor[o + 2] * nor[o + 2] < 1e-14) { nor[o] = out[k]; nor[o + 1] = out[k + 1]; nor[o + 2] = out[k + 2]; }
    }
    if (soft) {
      const [sx, sy, sz, share] = soft;
      for (let v = base; v < base + n * sides; v++) {
        const o = v * 3, l = Math.hypot(nor[o], nor[o + 1], nor[o + 2]) || 1;
        nor[o] = (nor[o] / l) * (1 - share) + sx * share;
        nor[o + 1] = (nor[o + 1] / l) * (1 - share) + sy * share;
        nor[o + 2] = (nor[o + 2] / l) * (1 - share) + sz * share;
      }
    }
  }

  face(a, b, c) {
    this.idx.push(a, b, c);
  }

  // How much the radii of a tube with so many sides grow at the plain level, where fewer sides would make it thinner
  grow(sides) {
    if (this.level !== PLAIN) return 1;
    const n = Math.max(5, Math.round(sides * 0.55));
    return 1 / Math.sqrt(Math.sin((2 * PI) / n) / ((2 * PI) / n));
  }

  // A ball: a tube with a round profile. a: forward, h: up, b: sideways.
  ball(x, y, z, a, h, b, o = {}) {
    const rows = o.rows ?? 5, path = [];
    for (let i = 0; i <= rows; i++) {
      const t = PI * (i / rows), s = Math.max(0.05, Math.sin(t));
      path.push([x, y + Math.cos(t) * h, z, a * s, b * s]);
    }
    this.tube(path, { sides: 8, caps: 'none', thin: false, ...o });
  }

  done() {
    const { pos, nor, skin, idx } = this;
    const count = pos.length / 3, small = new Int8Array(count * 4);
    for (let i = 0; i < count; i++) {
      const x = nor[i * 3], y = nor[i * 3 + 1], z = nor[i * 3 + 2], l = Math.hypot(x, y, z) || 1;
      small[i * 4] = Math.round((x / l) * 127);
      small[i * 4 + 1] = Math.round((y / l) * 127);
      small[i * 4 + 2] = Math.round((z / l) * 127);
    }
    return { pos: Float32Array.from(pos), nor: small, skin: Uint8Array.from(skin), idx: count < 65536 ? Uint16Array.from(idx) : Uint32Array.from(idx), triangles: idx.length / 3 };
  }
}

// ---------- the body: what stays bare ----------

// The head, from the crown down: y, front, back, half the width. The face looks along x.
const SKULL = [[1.505, 0.05, 0.012, 0.016], [1.515, 0.074, 0.03, 0.037], [1.53, 0.0865, 0.048, 0.052], [1.55, 0.0865, 0.066, 0.064], [1.575, 0.091, 0.082, 0.071], [1.6, 0.097, 0.092, 0.0765], [1.63, 0.1, 0.097, 0.0765], [1.66, 0.099, 0.099, 0.0755], [1.69, 0.094, 0.098, 0.073], [1.715, 0.084, 0.088, 0.066], [1.733, 0.062, 0.064, 0.052], [1.745, 0.026, 0.028, 0.028]];
const jawOf = (jaw, y) => lerp(jaw, 1, smooth01((y - 1.52) / 0.1));
const skull = (grow = 0, y0 = 0, y1 = 9, jaw = 1) => SKULL.filter(([y]) => y >= y0 && y <= y1).map(([y, f, b, h]) => [(f - b) / 2, y, 0, (f + b) / 2 + grow, h * jawOf(jaw, y) + grow]);
const skullRing = (y, grow = 0, jaw = 1) => {
  const [f, b, h] = at(SKULL, y);
  return [(f - b) / 2, y, 0, (f + b) / 2 + grow, h * jawOf(jaw, y) + grow];
};
// Half the width of the head at a height, and how far forward the face is at a height and a distance from the middle
const skullHalf = (y) => at(SKULL, y)[2];
const faceX = (y, z, jaw = 1) => {
  const [f, b, h] = at(SKULL, y), hh = h * jawOf(jaw, y);
  return (f - b) / 2 + ((f + b) / 2) * Math.sqrt(Math.max(0, 1 - (z / hh) ** 2));
};

export function head(m, look) {
  const k = look.face ?? {};
  m.tube(skull(0, 0, 9, k.jaw ?? 1), { sides: 22, slot: SKIN, skin: bone(B.head), thin: false });
  // The neck goes up into the head
  const nk = k.neck ?? 1;
  m.tube([[-0.024, 1.42, 0, 0.057 * nk, 0.06 * nk], [-0.018, 1.465, 0, 0.054 * nk, 0.057 * nk], [-0.009, 1.5, 0, 0.051 * nk, 0.054 * nk], [-0.002, 1.54, 0, 0.049, 0.051]], { sides: 12, slot: SKIN, skin: NECK, caps: 'start' });
  // Nose: bridge, tip, and the wings
  const nose = k.nose ?? 1;
  m.tube([[0.087, 1.655, 0, 0.007, 0.0075], [0.096, 1.63, 0, 0.0095 * nose, 0.0095], [0.1055, 1.605, 0, 0.012 * nose, 0.0115], [0.1035, 1.591, 0, 0.0085 * nose, 0.011]], { sides: 8, slot: SKIN, skin: bone(B.head), caps: 'end', thin: false, ref: [1, 0, 0] });
  m.ball(0.094, 1.594, 0, 0.0085, 0.0085, 0.0165 * (k.wings ?? 1), { slot: SKIN, skin: bone(B.head), rows: 3 });
  // Lips. They lie on the face, follow its curve, stand out 3 mm or so (more than 4 mm and the sun from above lights their top edge like a
  // shelf, and the face looks angry) and get thinner towards the corners of the mouth, where they meet at the line. Each lip is sunk 2 mm
  // into the skin, so that there is no gap, and its shading looks the same way as the skin, so that no edge of light shows along it.
  const lip = k.lips ?? 1, jaw = k.jaw ?? 1;
  // (nine places along each lip, so that the upper lip can have a bow: two soft peaks and a dip in the middle; the corners of the mouth go up a little: a smile)
  const ZS = [-0.027, -0.0205, -0.0135, -0.0055, 0, 0.0055, 0.0135, 0.0205, 0.027], UP = [0.3, 0.62, 0.88, 1, 0.9, 1, 0.88, 0.62, 0.3], LOW = [0.3, 0.62, 0.88, 0.98, 1, 0.98, 0.88, 0.62, 0.3], SINK = 0.002, LEAN = [0.984, -0.18, 0];
  const wide = m.grow(8); // (at the plain level the tube grows, and the lips would stand out more)
  const smile = (z) => (k.smile ?? 0) * (z / 0.027) ** 2;
  const lips = (mid, tall, out, shape) => ZS.map((z, i) => { const f = shape[i]; const y = mid(f) + smile(z), a = SINK + out * lip * f; return [faceX(y, z, jaw) + out * lip * f - a * wide, y, z, a, tall * f]; });
  const lay = { sides: 8, slot: SKIN, skin: bone(B.head), caps: 'both', thin: false, ref: LEAN, soft: [...LEAN, 0.75] };
  m.tube(lips((f) => 1.565 + 0.0062 * f, 0.0062, 0.0034, UP), lay);
  m.tube(lips((f) => 1.567 - 0.0082 * f, 0.0082, 0.0032, LOW), lay);
  // Ears
  if (look.ears !== false) for (const s of [-1, 1]) {
    const e = k.ears ?? 1;
    m.tube([[-0.006, 1.595, s * 0.0775, 0.006 * e, 0.0025], [-0.007, 1.612, s * 0.0795, 0.016 * e, 0.006], [-0.008, 1.633, s * 0.0815, 0.0175 * e, 0.0065], [-0.01, 1.652, s * 0.083, 0.012 * e, 0.0045], [-0.012, 1.662, s * 0.0825, 0.004, 0.002]], { sides: 7, slot: SKIN, skin: bone(B.head), caps: 'none', fine: true });
  }
}

// One hand, hanging with the palm to the leg and the thumb forward. s: -1 for the left, 1 for the right.
export function hand(m, s, look) {
  const k = s < 0 ? 'L' : 'R', z0 = s * 0.19 * (look.fig?.arm ?? 1), w = look.hand ?? 1;
  const arm = ARM(k), fingers = down(chain([B[`hand${k}`], B[`fing${k}`], B[`find${k}`]], [-0.768, -0.715], [0.014, 0.01]));
  // Wrist and palm
  m.tube([[0, 0.9, z0, 0.027, 0.024], [0, 0.86, z0, 0.027 * w, 0.0235], [0.001, 0.828, z0, 0.036 * w, 0.0195], [0.003, 0.795, z0, 0.04 * w, 0.0185], [0.003, 0.768, z0, 0.0405 * w, 0.0165], [0.003, 0.757, z0, 0.037 * w, 0.011]], { sides: 8, slot: SKIN, skin: arm, caps: 'none', round: 0.9 });
  if (this_plain(m)) {
    // For weak devices fingers are one block
    m.tube([[0.003, 0.77, z0 - s * 0.003, 0.04, 0.014], [0.003, 0.73, z0 - s * 0.01, 0.038, 0.011], [0.002, 0.69, z0 - s * 0.016, 0.031, 0.009], [0.002, 0.676, z0 - s * 0.017, 0.02, 0.006]], { sides: 7, slot: SKIN, skin: fingers, caps: 'end', round: 0.8 });
  } else {
    // Four fingers: index in front, little finger behind
    for (const [x, len, r] of [[0.0295, 0.075, 0.0088], [0.0105, 0.083, 0.0092], [-0.0095, 0.077, 0.0088], [-0.0275, 0.062, 0.0078]]) {
      const zz = z0 - s * 0.0015;
      m.tube([[x, 0.77, zz, r * 1.05, r * 0.96], [x, 0.765 - len * 0.5, zz - s * 0.0015, r * 0.94, r * 0.86], [x, 0.765 - len * 0.78, zz - s * 0.003, r * 0.86, r * 0.8], [x, 0.765 - len * 0.97, zz - s * 0.004, r * 0.66, r * 0.62], [x, 0.765 - len, zz - s * 0.004, r * 0.3, r * 0.3]], { sides: 6, slot: SKIN, skin: fingers, caps: 'none', thin: false, ref: [1, 0, 0] });
    }
    // The thumb
    const thumb = along(chain([B[`hand${k}`], B[`thumb${k}`]], [0.021], [0.012]));
    m.tube([[0.021, 0.832, z0 - s * 0.012, 0.013, 0.013], [0.032, 0.815, z0 - s * 0.013, 0.0125, 0.0115], [0.0475, 0.79, z0 - s * 0.0135, 0.0105, 0.0098], [0.059, 0.768, z0 - s * 0.0135, 0.0088, 0.0082], [0.0615, 0.755, z0 - s * 0.0135, 0.0045, 0.004]], { sides: 6, slot: SKIN, skin: (x, y) => (x < 0.03 ? [B[`hand${k}`], B[`thumb${k}`], Math.min(1, Math.max(0, (x - 0.021) / 0.02))] : [B[`thumb${k}`], B[`thumb${k}`], 0]), caps: 'none', thin: false, ref: [0, 0, 1] });
  }
}
const this_plain = (m) => m.level === PLAIN;

export { skull, skullRing, skullHalf, faceX, Mesh, chain, down, along, bone, at, LEG, ARM, TORSO, NECK, FOOT, SKIN, HAIR, TOP, BOTTOM, SHOE, SOLE, TRIM, BAG, DARK, ACCENT, TOP2, smooth01, lerp };
